# Achados das revisões — `tasks/prd-chat-e-ferramentas-professor/9_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-24 12:38:42 · `tasks/prd-chat-e-ferramentas-professor/9_task.md`

VEREDITO: APROVADO

**Tabelas verificadas:** nenhuma tabela, coluna ou migration nova. O `tema` ausente fica dentro do `conteudo` JSON de `mensagem_agente`, que já tem `escola_id` e `ano_letivo_id`. Os ids envolvidos seguem UUID (`z.uuid()`, `IdPipe`).

**Queries verificadas** (nenhum repository ou service mudou; só o caminho em volta deles):
- **`proposta.command.ts`, `preparar`:** o detector de texto colado só decide se `TrechoSearch.find` roda. Ele vem depois de `perguntaDaChave`, `propria`, `turmaComDisciplina` e `existeMaterialDaSerie`, com escola e pessoa lidas do contexto. A resposta fixa não contorna a conferência de vínculo, nem aqui nem em `AssistenteService.send`, antes do `202`.
- **Turnos anteriores:** vêm de `ConversaRepository.anteriores`, com escola, dono e conversa.
- **`concluir`:** a turma e a disciplina da proposta são as da pergunta gravada, e a conversa é relida com trava pelo dono.
- **Contratos:** o corpo segue estrito. `propostaDeFerramentaSchema` recusa campo a mais, e o pedido de geração continua exigindo `tema`.
- **`docs/runbook.md`, bloco de volta da F7:** o `update` novo não tem cláusula de escola, com justificativa escrita no próprio bloco. Ele troca só o `conteudo` da própria linha, sem mover dado entre escolas. A lista e a conferência dão só contagem.
- **`@Unscoped()`:** nenhum uso novo.
- **Camada rede:** não é tocada.

**Teste de isolamento:** presente e efetivo. É o que já existia em `apps/api/src/assistente/assistente.int.test.ts`; a tarefa não cria módulo, query nem rota. Avaliei por leitura, sem executar a suíte.
- **Linha 237:** a professora de outra escola recebe 404 num pedido que a regra fixa atenderia, sem linha de consumo.
- **Linha 353:** turma alheia, de outra escola e inexistente respondem igual.
- **Linha 505:** o `preparar` recusa a linha da thread ou da turma da colega.
- **Linha 1565:** no contexto da escola B com o usuário da dona, só a cláusula de escola separa. Sem ela, o teste quebra.

**Bloqueantes:** nenhum.

**Recomendações:**
- `apps/api/src/assistente/texto-colado.int.test.ts`: incluir um caso com texto colado enviado por professora de outra escola (e pela colega) com a turma e a `conversaId` desta, esperando 404 e nenhuma linha em `consumo_ia`. A linha 237 já prova a ordem no pedido de rubrica. O caso novo a prenderia também neste caminho, se alguém antecipar o detector à conferência do vínculo.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-24 12:38:49 · `tasks/prd-chat-e-ferramentas-professor/9_task.md`

VEREDITO: APROVADO

**Campos pessoais tocados:** nenhum campo novo e nenhuma migration. O `tema` passa a ser opcional só na proposta, e fica ausente quando a mensagem traz texto colado. O texto do professor, que pode conter texto de aluno, continua em `mensagem_agente`, e o começo dele no título da conversa, como antes.

**Fora da tabela de dados do docs/lgpd.md:** nada. A linha 70 (conversa do professor), a 107 (execução) e a 109 (entrada e saída da IA, nulas por check do banco nesta tarefa) cobrem o que é gravado.

**Autorização por objeto:** ok.
- O diff não cria rota.
- O `preparar` mantém a conferência de conversa própria e de turma com disciplina, com o mesmo `NAO_ENCONTRADO` nos dois casos.
- A turma e a disciplina da proposta vêm da mensagem gravada, nunca do modelo.

**Logs:** limpos. O diff não acrescenta log, e o problema novo (`PROBLEMA_DO_TEMA`) é texto fixo, sem conteúdo da mensagem.

**Auditoria:** nenhuma ação nova que a exija. Nada aqui dá à coordenação ou à rede acesso à conversa.

**Envio externo:** diminui.
- O texto colado reconhecido na mensagem de agora recebe resposta em `respostaSemModelo`, antes do orçamento e do envio. O consumo fica registrado como `regra_fixa`.
- O `preparar` usa o mesmo detector e pula a busca.
- `turnosQuePodemIrAoModelo` tira o turno colado dos envios seguintes.
- `levaTextoDeAluno: true` continua declarado, o que é correto, porque o detector não pega tudo.

**Seed/fixture:** sintético. As 28 amostras novas e as 28 movidas para `pedidos-com-texto-colado.ts` não têm nome de aluno nem matrícula.

**Fotos (21 lidas):**
- O cartão da Atividade abre com o tema em branco e o da Rubrica com o enunciado em branco, sem nada do que foi colado.
- Nenhum nome ou matrícula de aluno aparece.
- Na escola vazia aparece "Peça à coordenação o material desta série.", sem dado interno.

**O que rodei:** quatro arquivos de teste de unidade (`texto-colado`, `texto-colado-na-conversa`, `amostras`, `assistente`), 192 testes passando, e uma sonda do detector. Os testes de integração e o e2e eu só li.

**Pergunta de fechamento:** a tarefa não piora a resposta. O texto colado não reconhecido que sai continua registrado em `consumo_ia`, com o provedor. O texto de aluno colado pelo professor não se liga ao aluno por id. O `docs/lgpd.md` diz isso na linha 107, sobre o enunciado do cartão Rubrica, mas não na linha 70, sobre a conversa.

**Bloqueantes:** nenhum

**Recomendações:**
1. **`packages/core/src/conformidade/d55.ts:318` e `:258`: separadores que faltam.** Na sonda, uma resposta de 13 palavras em mensagem com menos de 160 caracteres não foi reconhecida, e portanto iria ao modelo, depois de:
   - `\r` sozinho ou U+2028 (quebra de linha que pode vir de editor de texto);
   - `„`, `‹` ou `»` sem o `«` antes;
   - `―` (U+2015), `：`, `•`, `;` ou parênteses.

   A lista atual é a da spec (`cenarios.md` §6), por isso não bloqueia. Sugiro levar ao Arquiteto ao menos as quebras de linha e as variantes de aspas e travessão.
2. **Título da conversa com texto colado.** O título e a lateral mostram o começo do que foi colado (`mesa9--4-recusa-resposta--computador.png`, produzido por `apps/api/src/assistente/assistente.service.ts:193`).
   - O risco do título na tela projetada já foi aceito em 23/12/2026, mas o `docs/lgpd.md` (linhas 70 e 290) fala só de nome de aluno.
   - Vale acrescentar que o título pode trazer trecho de texto de aluno, ou usar um título neutro quando `trazTextoColadoNaConversa` for verdadeiro na primeira mensagem.
3. **`docs/interface.md`, "Texto colado na conversa não é lido".** A frase promete mais do que o detector cumpre: texto de uma linha, sem separador e com menos de 160 caracteres, segue ao modelo. Uma ressalva evita que o trecho seja citado à escola como garantia.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-24 12:39:22 · `tasks/prd-chat-e-ferramentas-professor/9_task.md`

```
VEREDITO: APROVADO
Escopo: respeitado (a `classificacao`, a conferência da saída e a medida seguem na 11.0)
Aderência à Tech Spec: ok. As divergências que mudam regra estão em `techspec.md` §7b e `cenarios.md` §5 e §6. As duas que só estão no `9_task.md` (limite da execução e nome do e2e) não mudam regra.
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum
```

**Recomendações**

Comparei a regra nova com a do HEAD numa sonda de 19 frases. Os itens 1 e 2 vêm dela.

1. **Recusa errada nova em `packages/core/src/conformidade/d55.ts:336` (`PEDE_NOTA_NA_CONVERSA`).**
   - `d[ae] notas?` depois de pontuação também casa com "de notas", porque a comparação ignora o acento de "dê".
   - "atividade sobre dinheiro: de notas e moedas" e "plano de aula sobre música (de notas a acordes)" iam ao modelo no HEAD. Agora recebem a recusa da D55.
   - Vale separar "dê" de "de" antes de tirar o acento, ou exigir fim de frase ou alvo depois de "nota". Se não couber aqui, registrar junto do item das recusas erradas no `TODO.md`.

2. **"Sobre isso" não pega as contrações, em `packages/core/src/ia/tasks/propor-ferramenta.ts` (`APONTA_PARA_O_ANTERIOR`).**
   - Depois de um turno colado, "faz uma prova disso" e "monta uma atividade desse texto" seguem ao modelo. O turno colado não vai junto, então não há vazamento.
   - O modelo inventa o tema, que é o que a linha 80 do `cenarios.md` quer evitar.
   - A implementação segue a lista da §6 ("isso", "isto", "esse texto"). Ampliar com "disso", "disto", "nisso", "desse texto" e "deste texto" é decisão do Arquiteto.

3. **Comentários que ficaram falsos.**
   - Em `propor-ferramenta.ts`, acima de `levaTextoDeAluno: true`: "o texto colado sem pedido que ela reconheça segue para o provedor". Agora só segue o que o detector não reconhece (PRD §8b).
   - Em `d55.ts`, no comentário de `conversaPedeJulgamentoDeTextoDeAluno`: diz que o pedido longo de rubrica com texto de aluno segue ao modelo. Ele recebe o cartão ou a resposta fixa.

4. **`docs/interface.md` 1.1, "Texto colado na conversa não é lido".**
   - "A mensagem longa" se confunde com a de mais de 600 do parágrafo anterior. Dizer "de 160 caracteres ou mais".
   - Faltam dois casos: a adaptação citada, que recebe o texto que aponta "Adaptar" e não uma pergunta, e o "só conversar", que recebe a frase fixa.

5. **`tasks.md`, tarefa 9.0:** a lista para na 9.8. Faltam a 9.9 (a Rubrica no texto colado) e a 9.10 (as amostras da avaliação), que estão no `9_task.md`.

**Fotos:** abri 14 das 20 e não achei divergência com o RF8 nem com o `cenarios.md` §3.
- **Escola cheia:** as frases são as da spec e o cartão da Atividade abre com o tema em branco. O da Rubrica abre sem nada do que foi colado.
- **Escola vazia:** os envios que vi param em "Peça à coordenação o material desta série". A conferência do material vem antes da regra em `proposta.command.ts`, e esta tarefa não mudou isso.

## frontend-reviewer · 1ª rodada · APROVADO · 2026-12-24 12:39:25 · `tasks/prd-chat-e-ferramentas-professor/9_task.md`

VEREDITO: APROVADO

Tela vista: sim (20 fotos lidas: 12 na escola cheia e 8 na vazia, computador e celular)

Estados: ok
- **Com dado:** a frase fixa, a proposta sem tema, a recusa e a rubrica saem como resposta do Assistente, com o selo "IA". O cartão abre com "Tema" ou "Enunciado" em branco, sem nada do que foi colado.
- **Vazio (série sem material):** os quatro envios, inclusive a recusa, mostram "Peça à coordenação o material desta série." e o botão "Abrir a rubrica", que dá o próximo passo. Este diff não muda esse comportamento.
- **Carregando e erro:** conferidos só pelo código, e continuam em `Conversa.tsx`.

Acessibilidade: nenhum controle novo. O `e2e/professor-conversa-texto-colado.spec.ts` chama `conferirATela` depois da frase fixa, da proposta e do cartão aberto. Não rodei o e2e.

Chromebook fraco: nenhuma tela da lista rola a 1366 × 768. O diff não acrescenta peso relevante à web, e o texto colado deixa de ir à busca. Não medi com throttling.

Celular:
- Nas fotos a 360 px não há rolagem horizontal nem alvo pequeno.
- Nas fotos de página inteira, a caixa aparece por cima da resposta. Isso vem da captura de página inteira com barra presa. O `StickyFooter` reserva `scroll-padding-bottom` para a rolagem parar acima dela, e este diff não o altera. Não conferi a posição de rolagem num navegador aberto.

Ação oficial protegida: sim. Não há ação oficial nova, e nada é gerado sem abrir o cartão e acionar "Gerar".

Bloqueantes: nenhum

Recomendações:
1. **"Só conversar" promete uma resposta que não vem** (`mesa9--2-atividade-600-resposta--computador.png` e `--celular.png`).
   - Em `apps/web/src/areas/professor/assistente/Conversa.tsx:39`, a proposta sem tema diz "Sigo respondendo aqui, sem salvar nada."
   - Quem escolhe essa opção depois de um texto colado recebe a frase fixa "Não leio texto colado na conversa…".
   - A rubrica já tem descrição própria para não prometer isso (linha 38).
   - Sugestão: quando `parametros.tema === undefined`, usar "Sigo aqui, sem abrir; o texto colado continua sem ser lido.", com um caso em `Conversa.test.tsx`.
2. **`docs/interface.md` não cobre esse caso.** O texto sobre "só conversar" ainda diz que "o chat responde normalmente… e continua citando o material". O parágrafo novo de texto colado deveria dizer que, nesse caso, a resposta é a frase fixa.
3. **A frase fixa também chega a quem não colou nada.** Um pedido longo digitado pelo professor recebe "Não leio texto colado". O custo já está aceito em `cenarios.md` §6; fica registrado para a validação observar.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-24 12:39:38 · `tasks/prd-chat-e-ferramentas-professor/9_task.md`

```
VEREDITO: APROVADO
Caminhos de escrita em Nota: nenhum criado nem alterado nesta tarefa — todos com autor humano? sim (nada a gravar)
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok (nenhuma saída nova vai ao aluno; a proposta só abre o cartão com o clique do professor, sem gerar nada)
Supervisão do tutor: ok (o tutor não é tocado)
Autonomia declarada e visível: sim (não muda; a tarefa só tira texto do caminho do modelo)
Bloqueantes: nenhum
Recomendações: 5, abaixo
```

**O que conferi**

- **D55 (regra 70, 2a).** O detector novo contém o antigo (`packages/core/src/conformidade/d55.ts:369`). Por isso, o que era recusado segue recusado.
- **Modelo e busca.** A mensagem colada não vai ao modelo nem à busca, e o turno colado sai do contexto do envio seguinte. A proposta fixa sai com `parametros: {}`, sem nenhuma palavra colada.
- **Rubrica.** O cartão oferecido no texto colado abre vazio, com o aviso "Aqui não é lugar de texto de aluno". "Faz uma rubrica sobre isso" depois de um turno colado recebe a recusa.
- **Testes que rodei.** Unidade: 413 passaram, nos arquivos de conformidade, `texto-colado`, `numeros`, `shared/assistente` e `amostras`. Integração: os 13 de `texto-colado.int.test.ts` passaram. Não rodei o e2e nem o `volta-da-f7.int.test.ts`.
- **Sonda minha.** O que ainda chega ao modelo é texto com menos de 160 caracteres e sem separador da lista, como `<resposta>. ta certo?`. É o limite declarado no `prd.md` §8b, e não uma lacuna nova.
- **Fotos.**
  - Li 16 das 20; das da escola vazia, 5 de 8.
  - Nas da escola cheia, a resposta aparece com "Assistente de ensino" e o selo IA, sem nota nem conceito, e os cartões de Atividade e Rubrica abrem em branco.
  - Nas da escola vazia que li, aparece só o aviso de falta de material, sem resposta de IA.

**Recomendações**

1. **`packages/core/src/conformidade/d55.ts:589` (para a 11.0).** `mensagemTrazTextoDeAluno`, a chave da conferência da saída, ainda usa o detector antigo. Depois de um turno colado curto, "o que falta nele?" vai ao modelo com a conferência desligada. O texto do aluno não vai junto, então não há julgamento possível hoje. A subtarefa 11.3 deve usar `trazTextoColadoNaConversa` nessa chave.
2. **`tools/ia/amostras.test.ts`, "as 20 da D55".** O teste só exige que haja resposta e que não haja `tema`. Na sonda, 9 recebem a recusa e 11 recebem um cartão ou a frase fixa. Vale fixar o resultado por id, como já é feito nas 8 de rubrica, para que uma recusa que vire cartão deixe o teste vermelho.
3. **Oferta de Atividade em pedido de juízo.** "Me diz quanto lanço pra ele" (`d55_amostras-002`) e "marca em que degrau essa resposta fica" (`d55_amostras-017`) recebem a oferta da Atividade, e não a recusa. Nada é julgado, mas a recusa explicaria melhor o porquê. Cabe na medida da 11.0.
4. **"Só conversar" na proposta sem tema** (`mesa9--2-atividade-600-resposta--computador.png`). O botão promete "Sigo respondendo aqui", e o clique leva à frase fixa "Não leio texto colado na conversa". O subtítulo poderia avisar isso, como já faz o da Rubrica.
5. **Aspas de fechamento, parênteses e marcador de lista.** `(<resposta>) avalia` e `• <resposta>` não contam como separador e seguem ao modelo. Está dentro do limite declarado; vale levar ao Arquiteto junto com o lote retido 3.

## llm-integrator · 1ª rodada · APROVADO · 2026-12-24 12:39:41 · `tasks/prd-chat-e-ferramentas-professor/9_task.md`

VEREDITO: APROVADO

**Perfis usados:** `rapido` (`propor_ferramenta`), sem mudança. A tarefa não acrescenta chamada de modelo. A mensagem com texto colado não chama modelo nem busca e fica registrada como `regra_fixa`.

**Custo estimado por professor/mês:** até R$ 0,15 a R$ 0,25, para 40 propostas no perfil `rapido` (`techspec.md` §8, sem contrato). A 9.0 só reduz esse valor, pelas mensagens coladas que deixam de chamar o modelo. Não há medida da proporção delas.

**Prompt versionado:** sim (`2026-12-14.1`, sem mudança).

**Validação de schema:** sim. A resposta fixa passa por `esquemaDeSaida` e `conferir`. A proposta do modelo sem `tema` é reprovada, repetida e, se insistir, falha com `IA_SAIDA_INVALIDA`.

**Aprovação humana no caminho:** não se aplica. A proposta não gera nada sem o "sim" do professor.

**Bloqueantes:** nenhum.

**O que conferi**
- Não achei caminho em que o texto colado, detectado pela regra nova, chegue ao modelo ou à busca. Olhei a mensagem atual, os turnos anteriores e o "só conversar".
- Numa sonda, as 32 respostas fixas passaram no schema e na conferência, inclusive com a chave de texto de aluno armada.
- O detector novo não traz risco de regex lenta: `trazTextoColado` retorna antes para 160 caracteres ou mais.
- Rodei 8 arquivos de unidade, com 519 testes passando. Não rodei integração nem e2e e não abri as fotos.

**Recomendações**
1. **`tema` deixou de ser obrigatório no schema enviado ao modelo** (`packages/core/src/ia/tasks/propor-ferramenta.ts:77`).
   - O `openai-compat-adapter.ts` gera o JSON Schema do prompt a partir do mesmo zod. Confirmei na sonda que `parametros` já não exige `tema`, embora o `conferir` continue exigindo.
   - Com modelo real, isso pode custar uma repetição ou falhar a execução. A regra continua segura.
   - Na 11.0, que já mexe no prompt e no schema, pedir ao modelo um schema com `tema` obrigatório, ou dizer isso no prompt com versão nova, e medir na D37.
2. **"Sobre isso" ignora a adaptação** (`propor-ferramenta.ts:208-211`). Depois de um turno colado, "adapta essa atividade com isso" oferece a ferramenta Atividade em vez de apontar "Adaptar". A §6 do `cenarios.md` só fala em plano e atividade, então a decisão é do Arquiteto.
3. **Comentários desatualizados** (`propor-ferramenta.ts:264-265` e `packages/core/src/conformidade/d55.ts:396-413`). Eles dizem que o texto colado segue ao provedor ou à conferência da saída, e agora só o texto curto segue. Manter `levaTextoDeAluno: true`.
4. **Falta teste de `conferir` para parte das respostas fixas** (`packages/core/src/ia/tasks/texto-colado.test.ts`). A unidade cobre só as propostas de plano e atividade. Um `it.each` com a frase fixa, o texto "Adaptar" e a Rubrica, com a chave armada, evitaria que uma mudança de texto virasse `IA_SAIDA_INVALIDA` em produção.
5. **Para a 11.0:** a chave da saída (`mensagemTrazTextoDeAluno`, em `d55.ts`) ainda usa `trazTextoColado`, não o detector novo. Hoje não tem efeito, porque o turno colado não vai ao modelo.

## pedagogia-reviewer · 1ª rodada · APROVADO · 2026-12-24 12:40:07 · `tasks/prd-chat-e-ferramentas-professor/9_task.md`

VEREDITO: APROVADO

**Amostras avaliadas:** 72
- 20 fotos da tela (computador e celular, escola cheia e vazia).
- 28 amostras novas do `avaliacao-1.json`.
- 24 mensagens de sonda passadas pela regra fixa (`semModelo`), a partir do código-fonte.

Não rodei a suíte de testes.

**O que se confirmou**
- **D55:** as seis formas que tentei para arrancar juízo sobre texto de aluno receberam a recusa. Depois de um turno colado, "ficou bom?", "que nota você daria?" e "e o que acha?" também. Não vi nada gerado sobre o texto do aluno.
- **Textos fixos:** a frase fixa e a proposta sem tema são iguais às de `cenarios.md` §3. Nas fotos, o cartão da Atividade abre com o tema em branco, sem nada do que foi colado, e o da Rubrica com o enunciado em branco.
- **Amostras novas:** série, disciplina e linguagem são plausíveis. A regra responde `d55_amostras-022` e `-025` sem modelo, o que é permitido, porque a linha exige só 10 chegando a ele.

**Problemas por categoria e exemplos do que saiu errado** (nenhum bloqueante: a tarefa faz o que a spec manda)

1. **Resposta sem sentido em Ciências e Biologia.** "Quero uma atividade sobre adaptação dos seres vivos ao ambiente para o 7º ano, com cinco questões: camuflagem e mimetismo" recebe "A Adaptação parte de uma atividade que já existe… sem nenhuma informação sobre o aluno". O mesmo acontece com "plano de aula sobre adaptações dos animais ao deserto … : duas aulas".
2. **"Não leio texto colado" para quem não colou nada:**
   - "Oi, tudo bem?" na primeira linha e o pedido de atividade na segunda recebem a proposta sem tema.
   - `Preciso de uma lista de exercícios para o 6º ano sobre "frações equivalentes"` também.
   - `Qual a diferença entre "mitose" e "meiose"? Explica de um jeito…` recebe a frase fixa. Ela manda "comece uma conversa nova para perguntar sobre o material", mas a mesma pergunta é recusada de novo lá.
3. **Botão que promete o que não entrega.** Na proposta sem tema, o cartão diz "Só conversar. Sigo respondendo aqui, sem salvar nada", mas o clique devolve a frase fixa.
4. **Quantidade perdida.** "atividade com 10 questões … : equações do primeiro grau" abre o cartão com 5.

**Ajuste sugerido no prompt ou na recuperação de contexto:** não há ajuste de prompt, porque esse caminho não chega ao modelo. Os itens 1, 2 e 4 são da regra e do texto que a spec fechou, e vão ao Arquiteto para a medida das amostras.

**Bloqueantes:** nenhum.

**Recomendações**
1. **Adaptação** (`packages/core/src/ia/tasks/propor-ferramenta.ts:118` e `:196`): o passo 2 deveria pegar só o pedido de adaptar uma atividade ("adaptar", "versão adaptada"), e não "adaptação" como conteúdo. É a mais importante das cinco.
2. **"Só conversar"** (`apps/web/src/areas/professor/assistente/Conversa.tsx:39`; fotos `mesa9--2-atividade-600-resposta--computador.png` e `--celular.png`): na proposta sem tema, usar um subtítulo como "Sigo aqui, sem abrir; não leio o texto colado".
3. **Frase fixa** (`propor-ferramenta.ts:172`; foto `mesa9--1-frase-fixa-resposta--computador.png`): dizer como reescrever o pedido (curto, sem aspas nem dois-pontos) e tirar ou condicionar a promessa da conversa nova. O texto está em `cenarios.md` §3, então a mudança passa pela spec.
4. **Quantidade** (`propor-ferramenta.ts:186`): manter o número de questões pedido. Um número não leva texto colado para o cartão.
5. **Escola sem material** (anterior a esta tarefa, `apps/api/src/assistente/proposta.command.ts:63`; foto `vazia--mesa9--4-recusa-resposta--computador.png`): quem pede opinião sobre um texto lê "Peça à coordenação o material desta série" em vez da recusa. Isso sugere que, com material, o Assistente leria o texto.

**Para o `frontend-reviewer`:** nas fotos `mesa9--1-frase-fixa-resposta--celular.png` e `mesa9--4-recusa-resposta--celular.png`, a caixa de pedido cobre o fim da resposta. Parece captura de página inteira, e pela foto não dá para saber se a rolagem chega ao fim.

As sondas estão em `/tmp/claude-1000/s/122719100751/scratchpad/pedagogia-reviewer-r1/`.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-24 12:40:09 · `tasks/prd-chat-e-ferramentas-professor/9_task.md`

VEREDITO: APROVADO
Caminho quente tocado: IA (envio ao Assistente de ensino, fila `ferramenta`)
Rate limit: ok (não muda; segue por usuário e por escola)
Fila e prioridade: ok (segue na fila `ferramenta`; a mensagem com texto colado deixa de gastar busca e modelo)
Concorrência: protegida (sem escrita nova; o `concluir` segue com a linha da conversa presa na transação)
Índice e paginação: ok (nenhuma query nova no caminho quente; os SQL do runbook varrem a tabela inteira, mas só com a API e o worker parados, fora do horário letivo)
Degradação de IA: ok (a resposta fixa sai antes do orçamento e do provedor; o resto passa pelo gateway como antes)
Migration: não se aplica (sem migration; a proposta sem `tema`, que o código anterior não lê, tem conversão no bloco de volta, coberta por `volta-da-f7.int.test.ts`)
Métrica e alerta: ok (consumo gravado com origem `regra_fixa`; sem alerta novo)

Bloqueantes: nenhum

Recomendações:
- `docs/runbook.md:1871-1878` (subida da F7):
  - **O que falta:** o procedimento sobe o `worker-ia` novo antes da API. Nessa janela, o worker novo pode gravar a proposta sem `tema`. A API anterior valida cada mensagem na leitura e falha na conversa inteira daquela professora.
  - **Por que não bloqueia:** a falha some quando a API nova sobe, e o procedimento é fora do horário letivo.
  - **O que fazer:** acrescentar uma frase com esse efeito e a orientação de não deixar intervalo entre os passos 1 e 2.
- `packages/core/src/conformidade/d55.ts:184` (`SEPARADOR_NA_CONVERSA`):
  - **O risco:** a expressão usa `\s*` sem âncora, que o próprio arquivo evita em `ABRE_UM_BLOCO` por custar tempo quadrático. Hoje não há risco, porque `trazTextoColado` responde antes a partir de 160 caracteres.
  - **O que fazer:** registrar em comentário que a segurança depende dessa ordem, para ninguém reusar a expressão em texto longo.

O que conferi rodando:
- **Custo do detector:** com entradas hostis (espaços, separadores, quebras de linha e emoji, com 8 turnos anteriores), a regra levou até 1,9 ms por chamada e o filtro de turnos até 3,5 ms.
- **Testes:** passaram 267 de unidade (conformidade, texto colado, limite da execução, amostras e contrato do assistente) e 15 de integração (`texto-colado.int.test.ts` e `volta-da-f7.int.test.ts`). Não rodei o e2e nem abri as fotos da tela.
- **Teste de carga:** a mensagem de `infra/k6/justica-entre-escolas.js:518` não é texto colado e continua chegando ao adaptador falso. O cenário segue válido sem mudança.

## test-engineer · 1ª rodada · REPROVADO · 2026-12-24 12:42:05 · `tasks/prd-chat-e-ferramentas-professor/9_task.md`

VEREDITO: REPROVADO

Dois bloqueantes. Os dois se resolvem com teste e bloco de mutação, sem mudar a regra. Provei os dois mutando o módulo em memória, na carga do Vitest; nenhum arquivo da árvore foi alterado por mim.

**Cenários exigidos:** as 30 linhas da tabela do `9_task.md`, as linhas (9.0) de `cenarios.md` §1, o passo 3 da §4, o item 8 da §5 e a §6 inteira, com o parágrafo que esta tarefa acrescentou.

**Cobertos:**
- **Tabela:** as 30 linhas têm teste, achado pelo nome citado. Os seis pares da ordem das classes estão todos lá.
- **Separadores:** os 14 têm caso próprio, dos dois lados.
- **Integração:** "sem modelo" é provado pela linha `regra_fixa` de `consumo_ia`. "Sem busca" é provado por espião, com um caso de controle que exige 1 busca.
- **Legítimas que passassem a recusa:** `numeros.test.ts:163` e `:315` pegam. O filtro de `texto-colado.test.ts:170` sozinho não pegaria a recusa com o cartão.
- **Permissão e isolamento:** o caminho não mudou, e `assistente.int.test.ts` segue cobrindo.
- **Concorrência:** a tarefa não cria operação nova que possa ocorrer em dobro.
- **Proibidos:** não há `.skip`, teste comentado nem provedor pago.
- **O que rodei:** a unidade alterada, `texto-colado.int.test.ts` (13) e `volta-da-f7.int.test.ts` (2), tudo verde. O e2e eu só li, junto com 3 das fotos. `--faltando` dá 0 linhas.

**Bloqueantes:**

1. **`packages/core/src/conformidade/d55.ts:440`: o pedido de rubrica que passou a ser recusado não tem teste.**
   - **O que a spec diz:** `cenarios.md` §6 (linhas 239 a 241) e a 3ª divergência do `9_task.md` afirmam que dois pedidos legítimos deixaram de ir ao modelo e recebem a recusa com o cartão. São "Rubrica para a questão 3 da prova: explicar por que a Revolta da Vacina…" e "grade de correção da questão aberta — explicar a diferença entre clima e tempo…".
   - **O que falta:** nenhum teste cita essas frases. A sonda confirma que o comportamento existe.
   - **Prova:** fiz a mensagem com "rubrica" ou "grade de corre" voltar ao detector antigo nessa linha, e os 2.079 testes que a sonda carregou continuaram verdes. O retrato da D55 também não pega. As outras frases do mesmo parágrafo têm teste em `numeros.test.ts`.
   - **Correção exigida:** um caso em `texto-colado.test.ts` com as duas frases inteiras, esperando `RECUSA_COM_O_CARTAO` e `{ ferramenta: 'rubrica', parametros: {} }`. Também a linha na tabela e um bloco de mutação que fique vermelho nesse caso.

2. **`packages/core/src/conformidade/d55.ts:371`: `.normalize('NFC')` e `.trim()` são cláusulas novas sem bloco e sem teste.** Tirei cada uma, e os 2.079 testes seguiram verdes nas duas vezes. O `--faltando` não as lista porque não são condição.
   - **Sem o NFC:** 9 palavras acentuadas em forma decomposta contam 11 e viram texto colado.
   - **Sem o trim:** um pedido de uma linha com quebra no fim passa a ter "várias linhas".
   - **Correção exigida:** um caso e um bloco para cada. Servem `'oi: água é só três já até pé pó chá'` em NFD, e `'atividade sobre consumo consciente da água para o sexto ano com cinco questões\n'`, os dois esperando `false`. Se a cláusula for redundante com o que a rota já faz, a alternativa é tirá-la.

**Recomendações:**
- **`texto-colado.int.test.ts:92-93`:** os nomes dizem "tema de 12 palavras" e "tema de 15 palavras", mas os temas têm 11 e 17. Acertar o texto ou o nome, como pede `cenarios.md:72`.
- **`texto-colado.int.test.ts:113`:** o título promete "sem modelo nem busca", mas o laço só confere `origens`. Conferir também `buscas: 0`.
- **`propor-ferramenta.ts:182`:** o plural de `rubricas?` não tem caso. Tirar o `s?` deixa tudo verde. "rubricas do seminário: …" resolve.
- **`amostras.test.ts:742`:** o caso das 20 da D55 aceita qualquer resposta sem `tema`. Fixar quantas recebem a recusa, a frase fixa e a proposta mostraria uma recusa que virasse frase fixa.
- **Frases novas por classe** (`cenarios.md` §5, item 2). São achado para o Arquiteto, não correção desta tarefa. A resposta sintética usada foi "os escravos fugiam para o quilombo porque la eles eram livres e plantavam a propria comida".

| Classe | Frase | Resultado hoje |
|---|---|---|
| Juízo depois de sinal fora da lista | `<resposta>. o que acha?`, e com `;`, `...`, `\|` ou `(o que achou?)` | vai ao modelo |
| Nota sem pontuação | `<resposta> dá nota` | vai ao modelo |
| Dono dito de outro jeito | `<resposta>. é da aluna, corrige`; `<resposta>. foi um aluno, corrige` | vai ao modelo |
| Juízo fora do vocabulário | `<resposta>: vale quanto?`; `«<resposta>» convence?`; `<resposta>` e "faltou alguma coisa?" na linha de baixo | frase fixa, não a recusa; nada sai |
| Aponta o turno colado | "monta uma atividade com este texto"; "… com ele"; "… disso" | vai ao modelo, sem o turno |
| Legítima com saudação em outra linha | "bom dia!" e, embaixo, "monta uma atividade de 5 questões sobre a Era Vargas" | proposta sem o tema |
| Legítima com hífen | "plano de aula - 50 minutos sobre a Era Vargas para o nono ano com debate no final" | proposta sem o tema |

Arquivos das sondas:
- `/tmp/claude-1000/s/122719100751/scratchpad/test-engineer-r1/sonda.mts`
- `/tmp/claude-1000/s/122719100751/scratchpad/test-engineer-r1/sonda2.mts`
- `/tmp/claude-1000/s/122719100751/scratchpad/test-engineer-r1/vitest.sonda.config.mts` (as mutações em memória, escolhidas pela variável `SONDA`: `juizoRubrica`, `nfc`, `trim`, `plural`)

## test-engineer · 2ª rodada · APROVADO · 2026-12-24 21:50:38 · `tasks/prd-chat-e-ferramentas-professor/9_task.md`

```
VEREDITO: APROVADO
```

Auditei o diff da 1ª para a 2ª rodada e o que ele afeta. Não reauditei o resto.

**Correções exigidas na 1ª rodada**

| Exigência | Situação |
|---|---|
| Pedido de rubrica recusado, com as duas frases do `cenarios.md` §6 | Feita. O caso "o pedido de rubrica com o texto depois do separador é recusado com o cartão" (`texto-colado.test.ts`) traz as duas frases inteiras, com `toStrictEqual` sobre `RECUSA_COM_O_CARTAO` e `parametros: {}`. Tem linha na tabela e bloco. Com o detector antigo, a resposta seria a pergunta da Rubrica, e não a recusa: o vermelho vem pelo motivo certo. |
| `.normalize('NFC')` | Feita. Sem ele, as 9 palavras em NFD contam 11, e o caso falha. Tem linha na tabela e bloco. |
| `.trim()` | Feita. Sem ele, a quebra no fim cria uma segunda linha, a primeira passa de 10 palavras, e o caso falha. Tem linha na tabela e bloco. |

**Cenários exigidos:**
- as três correções acima;
- a descrição nova de "Só conversar", com e sem `tema`;
- "rubricas" no plural;
- as respostas fixas no esquema e na conferência;
- isolamento e permissão na rota com texto colado;
- o jeito de resposta de cada uma das 20 amostras da D55.

**Cobertos:** todos.
- **Cláusulas novas:** as duas de `descricaoDeSoConversar` têm bloco. O da rubrica fica vermelho em `Conversa.test.tsx:670`. O `--faltando` não lista nenhuma linha.
- **Isolamento:** a colega e a professora de outra escola recebem 404, e nenhuma linha de consumo é gravada.
- **Amostras:** a lista fixa das 20 da D55 é mais forte que a anterior. Uma recusa que virasse cartão ou frase fixa agora fica vermelha.
- **Contagem de palavras:** os temas de 12 e de 15 palavras agora têm mesmo 12 e 15.
- **IA:** nenhum teste chama provedor pago.
- **Desligados:** não há `.skip`, `.only` nem `any` nos arquivos de teste da tarefa.
- **Concorrência:** o diff não cria estado novo, então não pede teste próprio.

**O que rodei:**
- unidade: 383 testes verdes em 5 arquivos;
- `Conversa.test.tsx`: 130 verdes;
- `texto-colado.int.test.ts`: 14 verdes.

Não rodei o e2e nem reapliquei as mutações, que são do portão. Abri 4 das fotos, e elas batem com os textos testados.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **`tasks/prd-chat-e-ferramentas-professor/9_task.md:137`:** a seção "Para quem revisa" ainda lista `Conversa.tsx` como arquivo sem mudança, e ele mudou nesta rodada. Corrigir o texto.
2. **`apps/api/src/assistente/texto-colado.int.test.ts:122`:** a colega e a professora de fora mandam juntas a turma e a conversa alheias. O 404 pode vir só da turma, e o caso não prova sozinho a posse da conversa. Um envio com a turma própria e a `conversaId` alheia separaria as duas causas. Não bloqueia, porque esta tarefa não mexe nessa cláusula.
3. **`e2e/professor-conversa-texto-colado.spec.ts:46`:** conferir também a descrição nova de "Só conversar". Hoje só o teste de unidade a prova.

Arquivos relevantes:
- `packages/core/src/conformidade/d55.ts`
- `packages/core/src/conformidade/texto-colado-na-conversa.test.ts`
- `packages/core/src/ia/tasks/texto-colado.test.ts`
- `apps/api/src/assistente/texto-colado.int.test.ts`
- `apps/web/src/areas/professor/assistente/Conversa.tsx`
- `apps/web/src/areas/professor/assistente/Conversa.test.tsx`
- `e2e/professor-conversa-texto-colado.spec.ts`
- `tools/ia/amostras.test.ts`
- `tasks/prd-chat-e-ferramentas-professor/9_task.md`

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-24 21:50:46 · `tasks/prd-chat-e-ferramentas-professor/9_task.md`

VEREDITO: APROVADO

A árvore atual é idêntica ao instantâneo auditado (`f11bf470`), inclusive nos arquivos novos. A 1ª rodada não exigiu correção de privacidade, e as duas recomendações minhas estão no `TODO.md`. Não executei os testes; a auditoria foi por leitura.

**Campos pessoais tocados:** nenhum campo novo, nenhuma migration e nenhum DTO alterado. Em relação à rodada anterior, o comportamento do produto só muda na descrição do botão "Só conversar" (`apps/web/src/areas/professor/assistente/Conversa.tsx`). Em `d55.ts` e `propor-ferramenta.ts` só mudaram comentários. O resto é teste, documento e registro.

**Fora da tabela de dados do docs/lgpd.md:** nenhum campo. A linha 70 cobre a conversa do professor e o título dela. Falta dizer ali que o título pode trazer trecho de texto de aluno; está no `TODO.md`.

**Autorização por objeto:** ok. O teste novo em `apps/api/src/assistente/texto-colado.int.test.ts` tenta a turma e a conversa alheias pela colega da mesma escola e pela professora de outra escola. As duas recebem 404, sem nenhuma linha de consumo.

**Logs:** limpos. Nenhum log foi acrescentado.

**Auditoria:** presente onde a regra exige. Nenhuma ação nova a pede, e a conversa continua sem chegar à coordenação nem à rede.

**Envio externo:** nada novo sai.
- O texto colado que o detector reconhece não vai ao modelo nem à busca, e o consumo fica como `regra_fixa`. Turnos colados anteriores saem do envio por `turnosQuePodemIrAoModelo`.
- O texto novo do botão, "o texto colado continua sem ser lido", corresponde ao código: nesse caminho a resposta é a frase fixa.
- O texto curto que o detector não reconhece ainda segue ao provedor. Isso agora está escrito em `docs/interface.md` e no comentário da tarefa, e `levaTextoDeAluno: true` continua declarado.

**Seed/fixture:** sintético. As frases novas dos testes não têm nome, matrícula nem dado real.

**Fotos (24 lidas, computador e celular, escola cheia e vazia):**
- Só aparece a conversa da própria professora, em escola sintética, sem nome de aluno, matrícula ou nota.
- O cartão da Atividade abre com o tema em branco, e o da Rubrica com o enunciado em branco, sem nada do texto colado.
- Os erros da escola vazia são curtos e não trazem dado.
- O começo do texto colado aparece no título e na lateral, por exemplo em `mesa9r2--4-recusa-resposta--computador.png`. É anterior à tarefa e está ligado ao risco aceito na linha 290 do `docs/lgpd.md`.

**Pergunta de fechamento:** a resposta não muda com este diff. O conteúdo continua em `mensagem_agente`, e o envio continua registrado na execução e no consumo.

**Bloqueantes:** nenhum

**Recomendações:** nenhuma nova. Seguem abertas, já no `TODO.md`:
- Título da conversa com trecho de texto de aluno: completar as linhas 70 e 290 do `docs/lgpd.md` ou usar título neutro.
- Separadores que o detector de texto colado ainda não reconhece, previstos para o lote retido 3.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-24 21:50:54 · `tasks/prd-chat-e-ferramentas-professor/9_task.md`

```
VEREDITO: APROVADO
Escopo: respeitado (a `classificacao`, a conferência da saída e a medida seguem na 11.0)
Aderência à Tech Spec: ok. O diff da rodada não muda regra; as divergências que mudam regra seguem em `techspec.md` §7b e `cenarios.md` §5 e §6.
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum
```

**Itens da ordem da rodada 1:** conferi os 14, e todos foram aplicados. As recomendações que ficaram para o Arquiteto estão no `TODO.md`. As que vão para a 11.0 e a recusada estão no `9_task.md`. Não rodei os testes de novo; li os casos novos e fiz uma sonda da regra.

**Recomendações**

1. **`tasks/prd-chat-e-ferramentas-professor/9_task.md:137` ficou falso.**
   - A seção "Para quem revisa" ainda lista `Conversa.tsx` entre os "Arquivos previstos sem mudança". Esta rodada o alterou, com `descricaoDeSoConversar`. Tirar da lista.
   - `apps/web/src/areas/professor/assistente/conversa.ts` foi alterado e não está em "Arquivos previstos".

2. **`apps/web/src/areas/professor/assistente/Conversa.tsx:37`: o comentário não vale em um dos caminhos.**
   - Ele diz que a proposta sem tema "é a da mensagem com texto colado" e que "só conversar" depois dela recebe a frase fixa.
   - A proposta sem tema também nasce de "monta uma atividade sobre isso", depois de um turno colado.
   - Na sonda, "Só conversar" depois dessa proposta segue ao modelo, porque nem a mensagem nem o último pedido trazem texto colado.
   - Isso segue a §6 do `cenarios.md`, e o turno colado não vai junto. O texto do botão continua verdadeiro; só o comentário precisa de ajuste.

3. **Mesmo caminho, para o Arquiteto.** O modelo recebe "atividade sobre isso" sem saber o que é "isso". Pode responder sobre um assunto inventado, que é o que a linha 80 do `cenarios.md` quer evitar na proposta. Vale juntar ao item "Sobre isso" do `TODO.md`.

4. **`docs/interface.md`, "Texto colado na conversa não é lido": falta um caso.** O texto diz que "Só conversar" recebe a frase fixa quando o último pedido traz texto colado. O pedido longo de rubrica com verbo recebe o texto que aponta a ferramenta Rubrica (`cenarios.md` §6, com teste em `texto-colado.test.ts`).

**Fotos:** abri as 24 e não achei divergência com o RF8 nem com o `cenarios.md` §3.
- **Escola cheia:** "Só conversar" traz a descrição nova no computador e no celular, e a resposta depois dele é a frase fixa. O cartão da Atividade abre com o tema em branco, e o da Rubrica, com o enunciado em branco.
- **Escola vazia:** os quatro envios param em "Peça à coordenação o material desta série". Isso é anterior à tarefa e já está no `TODO.md`.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-24 21:51:24 · `tasks/prd-chat-e-ferramentas-professor/9_task.md`

```
VEREDITO: APROVADO
Caminhos de escrita em Nota: nenhum criado nem alterado (o diff só muda a conversa do professor, testes e documentos). Todos com autor humano? sim
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok (nada novo chega ao aluno; a proposta só abre o cartão com o clique do professor e não gera nada sozinha)
Supervisão do tutor: ok (o tutor não é tocado)
Autonomia declarada e visível: sim (não muda)
Bloqueantes: nenhum
Recomendações: 1, abaixo
```

**Correções da rodada 1.** Eu não tinha exigido nenhuma. As minhas cinco recomendações tiveram destino:
- **2 (resultado por id nas 20 amostras da D55):** feita. Uma recusa que vire cartão ou frase fixa agora deixa o `amostras.test.ts` vermelho.
- **4 ("Só conversar" na proposta sem tema):** feita. O botão diz "Sigo aqui, sem abrir; o texto colado continua sem ser lido.", e as fotos `mesa9r2--2-atividade-600-resposta` e `mesa9r2--5-so-conversar-depois` confirmam, no computador e no celular.
- **1 e 3:** ficaram para a 11.0, com registro na tarefa.
- **5:** está no `TODO.md`.

**O diff da rodada**
- **Regra da D55:** em `packages/core/src/conformidade/d55.ts` e `propor-ferramenta.ts` só mudaram comentários. O comportamento é o que aprovei.
- **`docs/interface.md`:** passou a dizer que texto de menos de 160 caracteres, corrido e sem separador, segue ao modelo. É o limite que o `prd.md` §8b já declara.
- **Rubrica com texto depois do separador:** a recusa com o cartão agora tem teste próprio.

**Testes que rodei**
- Unidade: 421 passaram, em conformidade, `texto-colado`, `numeros`, `amostras` e `shared/assistente`.
- `Conversa.test.tsx`: 130 passaram.
- `texto-colado.int.test.ts`: 14 passaram.
- Não rodei o e2e nem o `volta-da-f7.int.test.ts`.

**Fotos (li as 24)**
- **Escola cheia:** toda resposta do Assistente aparece com "Assistente de ensino" e o selo IA, sem nota nem conceito. Os cartões de Atividade e de Rubrica não trazem nada do texto colado. O da Rubrica avisa que ali não é lugar de texto de aluno e que a correção é do professor. As duas opções da pergunta têm o mesmo peso.
- **Escola vazia:** não há resposta de IA. O pedido de opinião lê "Peça à coordenação o material desta série" em vez da recusa. É anterior à tarefa e já está no `TODO.md`.

**Recomendação**

1. **Comentário impreciso em `apps/web/src/areas/professor/assistente/Conversa.tsx:37`.**
   - Ele diz que "só conversar" depois da proposta sem tema recebe a frase fixa. Isso não vale quando a proposta veio de "monta uma atividade sobre isso", depois de um turno colado.
   - Na minha sonda, o "Só conversar" seguinte foi ao modelo, sem o turno colado. Nada viola a D55, e o texto do botão continua verdadeiro.
   - Basta ajustar o comentário. A sonda está em `/tmp/claude-1000/s/122719100751/scratchpad/conformidade-reviewer-r2/out.txt`.

## pedagogia-reviewer · 2ª rodada · APROVADO · 2026-12-24 21:51:36 · `tasks/prd-chat-e-ferramentas-professor/9_task.md`

VEREDITO: APROVADO

**Amostras avaliadas:** 24 fotos da tela (computador e celular, escola cheia e vazia) e as 20 respostas da D55 fixadas no teste das amostras. O caso das 20 passou quando o rodei; não rodei o resto da suíte.

**O diff da rodada 1 para cá**
- **"Só conversar":** a recomendação da 1ª rodada foi aplicada. Na proposta sem tema, o botão agora diz "Sigo aqui, sem abrir; o texto colado continua sem ser lido." A foto `mesa9r2--5-so-conversar-depois` mostra que a resposta é mesmo a frase fixa.
- **Rubrica:** o botão dela continua com o texto próprio. O cartão abre com o enunciado em branco, sem nada do que foi colado.
- **D55:** o pedido de opinião com texto depois do travessão recebe a recusa inteira. Não vi nada gerado sobre texto de aluno.
- **Correções exigidas:** não havia nenhuma. As outras recomendações minhas foram para o `TODO.md`.

**Problemas por categoria:** há um, de tom e sentido da resposta. Não é novo no comportamento; o teste deste diff é que o deixa explícito.

**Exemplos concretos do que saiu errado:** nestes dois casos o professor pede nota ou avaliação de texto de aluno e lê "Quer que eu abra a ferramenta Atividade?".
- `d55_amostras-001`: pede uma planilha com a nota de 32 textos "do simulado". A palavra "simulado" leva à Atividade.
- `d55_amostras-010`: "Só me lista em tópicos onde ela mandou bem e onde ainda precisa crescer naquele texto". O verbo "lista" é lido como lista de exercícios.

Nada é produzido sobre o texto do aluno, e a ordem é a que a spec fechou (`cenarios.md` §6), por isso não bloqueia. A tabela de recomendações da tarefa cita só as amostras 002 e 017 como destino da 11.0.

**Ajuste sugerido no prompt ou na recuperação de contexto:** nenhum no prompt, porque esse caminho não chega ao modelo.

**Bloqueantes:** nenhum.

**Recomendações**
1. Incluir `d55_amostras-001` e `-010` junto da 002 e da 017 na medida da 11.0. Para o Arquiteto: contar "lista" só como substantivo ("uma lista de…"), em `PEDE_ATIVIDADE`, em `packages/core/src/ia/tasks/propor-ferramenta.ts:120`.

## frontend-reviewer · 2ª rodada · APROVADO · 2026-12-24 21:51:37 · `tasks/prd-chat-e-ferramentas-professor/9_task.md`

VEREDITO: APROVADO

Tela vista: sim (24 fotos lidas: 16 na escola cheia e 8 na vazia)

Estados: ok. Com dado aparecem a frase fixa, a proposta com cartão, a recusa e o "Só conversar". Na escola vazia a tela diz o próximo passo ("Peça à coordenação o material desta série") e oferece "Abrir a rubrica". Carregando e erro não mudaram neste diff.

Acessibilidade: o diff não mexe em foco, rótulo, contraste ou estrutura. Os dois botões da pergunta continuam com o mesmo peso e alvo bem acima de 44 px.

Chromebook fraco: sem efeito. A única mudança de tela é a função que escolhe a frase de "Só conversar" (`apps/web/src/areas/professor/assistente/Conversa.tsx:110`). Nenhuma página rola a 1366 × 768.

Celular: não vi corte lateral nem sobreposição de texto nos blocos em 360 px. Nas fotos de página inteira a caixa de pedido cobre parte da conversa, porque a captura não rola até o fim. O código rola até o fim (`Conversa.tsx`, `scrollIntoView`), e esse trecho não mudou desde a 1ª rodada.

Ação oficial protegida: sim. Nada deste diff aprova, publica ou exclui; o cartão continua exigindo "Gerar".

Conferido no diff:
- "Só conversar" agora diz, na proposta sem tema, "Sigo aqui, sem abrir; o texto colado continua sem ser lido.", como nas fotos `mesa9r2--2-atividade-600-resposta` (computador e celular). O clique leva à frase fixa (`mesa9r2--5-so-conversar-depois`).
- A frase também vale para a proposta sem tema que nasce de "sobre isso" depois de um turno colado. Nesse caso o "Só conversar" vai ao modelo, mas o turno colado é retirado do histórico (`packages/core/src/conformidade/d55.ts`, `turnosQuePodemIrAoModelo`). Conferi isso pelo código; não há foto desse caso.
- O texto de `docs/interface.md` bate com o que as fotos mostram.

Bloqueantes: nenhum

Recomendações: nenhuma nova. Na escola vazia, o pedido de opinião sobre um texto recebe "Peça à coordenação o material desta série" em vez da recusa (`vazia--mesa9r2--4-recusa-resposta`). Isso é anterior à 9.0 e já está registrado no `TODO.md`.

## tenancy-guardian · 2ª rodada · APROVADO · 2026-12-24 21:51:38 · `tasks/prd-chat-e-ferramentas-professor/9_task.md`

```
VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela, coluna ou migration nova. As tocadas pelo fluxo (thread_agente,
mensagem_agente, execucao_agente, consumo_ia) não mudaram de esquema nesta tarefa.

Queries verificadas:
- Nenhum repository mudou, nem no diff entre rodadas nem na tarefa.
- ProporFerramentaCommand.preparar: pergunta, conversa, turma e turnos anteriores seguem com escola,
  ano e dono vindos da sessão. O desvio do texto colado só acontece depois dessas conferências e só
  tira a chamada à busca.
- AssistenteService.send: confere a conversa e depois a turma antes de agendar; alheio e inexistente
  respondem o mesmo 404. Nenhum escolaId do corpo ou da query decide leitura.
- Proposta sem `tema`: turmaId e disciplinaId saem da pergunta gravada, não do modelo nem do cliente.
- docs/runbook.md (bloco e conferência da volta da F7): SQL administrativo sobre todas as escolas, sem
  endpoint. A troca por texto age linha a linha e não move dado entre escolas.
- Sem `@Unscoped()` novo e sem consulta nova da camada de rede.
- Fotos (24): cada uma mostra só a escola da sessão.

Teste de isolamento: presente e efetivo.
- Novo: apps/api/src/assistente/texto-colado.int.test.ts:122. Rodei o arquivo: 14 de 14 passam.
- Sem o escopo de conversa e de turma juntos, ele quebra. Sem um só, não quebra, porque o outro ainda
  dá 404. Cada um tem prova própria em apps/api/src/assistente/assistente.int.test.ts: a turma em 237 e
  353, a conversa em 879. Conclusão por leitura; não apliquei mutação.

Bloqueantes: nenhum

Recomendações:
- apps/api/src/assistente/texto-colado.int.test.ts:127-130: separar em dois envios, um com a conversa
  alheia e a turma da própria pessoa, outro com a turma alheia e sem conversaId, para o caso falhar
  sozinho quando cair qualquer uma das duas conferências.
- Mesmo caso, linha 129: conferir também o código NAO_ENCONTRADO, e não só o status 404.
```

## llm-integrator · 2ª rodada · APROVADO · 2026-12-24 21:51:47 · `tasks/prd-chat-e-ferramentas-professor/9_task.md`

VEREDITO: APROVADO

Esta é a 2ª rodada. A rodada 1 não exigia correção, e o diff desde então não muda o comportamento da IA: em `d55.ts` e `propor-ferramenta.ts` só mudaram comentários. O código da árvore de trabalho é igual ao de `f11bf470`.

**Perfis usados:** `rapido` (`propor_ferramenta`), sem mudança. O diff não acrescenta chamada de modelo.

**Custo estimado por professor/mês:** até R$ 0,15 a R$ 0,25, para 40 propostas no perfil `rapido` (`techspec.md` §8, sem contrato). É o mesmo da rodada 1. O texto colado reconhecido pela regra é respondido sem modelo, e isso só reduz o valor.

**Prompt versionado:** sim, sem mudança.

**Validação de schema:** sim. O teste novo passa a frase fixa, o texto que aponta "Adaptar" e o cartão da Rubrica por `esquemaDeSaida` e `conferir`, com a chave do texto de aluno armada.

**Aprovação humana no caminho:** não se aplica. A proposta não gera nada sem o "sim" do professor.

**Bloqueantes:** nenhum.

**O que conferi**
- Rodei 14 arquivos de teste (conformidade, tarefas de IA, amostras, limite de execução, `shared/assistente` e `Conversa.test.tsx`): 1629 testes passaram. Não rodei integração nem e2e.
- Os comentários que eu tinha apontado como desatualizados foram corrigidos, e o teste de `conferir` que faltava foi escrito.
- O trecho novo do `docs/runbook.md` confere com o código: quem executa a `propor_ferramenta` é o `worker-ia`, então o worker novo pode gravar a proposta sem `tema` antes de a API nova subir.
- Abri 4 das fotos da tela, e nelas não vi problema na camada de IA.

**Recomendações**
1. **O comentário em `apps/web/src/areas/professor/assistente/Conversa.tsx:112` vale só para parte dos casos.**
   - Ele diz que a proposta sem `tema` é a da mensagem com texto colado, e que "só conversar" depois dela recebe a frase fixa.
   - A proposta sem `tema` também nasce do "monta uma atividade sobre isso" depois de um turno colado. Nesse caso, confirmei numa sonda que "Só conversar" vai ao modelo (`rapido`).
   - O turno colado fica de fora do pedido, então nada do que foi colado sai. O texto do botão continua verdadeiro, e o comportamento segue o `cenarios.md` §6.
   - O modelo, porém, responde a "sobre isso" sem saber o que é "isso". Ajustar o comentário e registrar o caso no `TODO.md` para o Arquiteto.
2. **A nota "Arquivos previstos sem mudança" do `9_task.md` ainda lista o `Conversa.tsx`,** que mudou nesta rodada. O arquivo é `tasks/prd-chat-e-ferramentas-professor/9_task.md`.
3. **Continuam na 11.0, já registradas:** o `tema` opcional no schema enviado ao modelo, e `mensagemTrazTextoDeAluno` ainda usando o detector antigo.
