# PRD — Chat e ferramentas do professor

**Status:** aprovado (Joaquim, 18/12/2026)
**Funcionalidade do roadmap:** F7
**Depende de:** F6 (concluída), F6f (a rubrica pelo cartão, concluída), F11 mínima (concluída)

Cortada de novo pelo Joaquim em 18/12/2026: material didático e letramento em IA (D65) vão para a F7e, depois da
F7d, cuja fonte pública o letramento cita. A prova como tipo próprio fica fora: a F6 não a pediu. Na Tech Spec, no
mesmo dia, os RF10 a RF17 (duração do plano, sequência, lista, Adaptação pela conversa, usar em outra turma) foram
para a F7f (`tasks/prd-ferramentas-do-professor/prd.md`), sem mudar requisito: a F7 inteira dava umas 16 tarefas. Os
números dos RF ficam; os cortados apontam para lá.

## 1. Problema

Camila tem uma conversa só com o Assistente: o pedido de segunda sobre o 2ºB e o de quinta sobre o 9ºA se misturam.
Falta a lista de exercícios e a sequência de aulas de um capítulo; o plano vem sempre de 50 minutos, e a aula dupla dela
tem 100; a prova do ano passado não passa para a turma deste ano. E a recusa da D55 na conversa fica abaixo do alvo no
lote retido (`TODO.md`): texto de aluno colado ainda pode chegar ao modelo.

## 2. Objetivo

O professor organiza o trabalho em conversas que reabre, e nenhum texto de aluno colado na conversa chega ao modelo
(as ferramentas novas estão na F7f). O limite que sobra está na seção 8b.

## 3. Fora de escopo

- Apresentação, PPTX e XLSX (F7b); busca na web (F7c); simulado ENEM e banco público (F7d)
- Material didático e atividade de letramento em IA (F7e)
- As oito ferramentas do mockup (P22); a sequência didática **não** escreve nas aulas da Semana
- Projetos, fixar, mover e buscar conversa (P05, P06); anexar arquivo (P07)
- Aplicar a lista online ou corrigi-la no sistema; copiar artefato entre escolas
- O resto da F11 ("seu dia e sua semana", thread do Tutor e do Analista)

## 4. Papéis envolvidos

| Papel | O que pode fazer | O que não pode |
|---|---|---|
| Professor | criar, reabrir, renomear e apagar as **próprias** conversas | ver conversa alheia; continuar conversa de ano encerrado |
| Coordenação | o que já tem: suspender a função (D9, D60), ver o consumo agregado | ver, listar ou contar conversa de professor (regra 70, item 8); ver uso por professor (D64) |

O aluno não participa: nada desta spec chega a ele pelo sistema.

## 5. Requisitos funcionais

| # | Requisito | Como se prova |
|---|---|---|
| RF1 | O pedido enviado em Início abre uma **conversa nova**, com título igual à primeira frase do pedido, cortada em 44 letras, sem chamar modelo. "Nova conversa" na lateral leva a Início | dois pedidos em Início geram duas conversas; nenhuma chamada de modelo pelo título |
| RF2 | A lateral lista as conversas do professor **na escola ativa**, a mais recente primeiro, agrupadas em hoje, ontem, 7 dias e mais antigas, carregando aos poucos. **Em Turmas, que ela projeta, a lateral começa recolhida**, sem título nenhum à vista, e a introdução avisa (Joaquim, 23/12/2026); com ela recolhida, o topo de Turmas diz a escola ativa (Joaquim, 25/12/2026). Cada uma abre no próprio endereço, com mensagens, propostas, cartões recolhidos e o link de cada artefato gerado nela | a reaberta mostra o artefato; trocar de escola troca a lista; 60 conversas carregam em partes; chegar a Turmas não mostra título nenhum |
| RF3 | O professor **renomeia** (1 a 80 letras) e **apaga** a conversa, com confirmação. A apagada some da lista, o endereço responde como inexistente e o conteúdo sai no expurgo; o artefato gerado nela fica em Criados | apagar e reabrir pelo endereço dá "não encontrado"; o artefato segue |
| RF4 | A conversa de **ano letivo encerrado** aparece na lista com o ano e abre **só para leitura**, sem a caixa de pedido, com a frase "Esta conversa é de <ano>. Para continuar, comece uma nova." | depois da virada, a conversa antiga abre e a API recusa mensagem nela |
| RF5 | Só o dono alcança a conversa: outro professor, a coordenação e a outra escola recebem "não encontrado", por lista e por endereço | trocar o id, com coordenação e com professor da outra escola |
| RF6 | A conversa única que o professor já tem vira a primeira da lista, sem perder mensagem nem proposta | ela aparece na lista com o mesmo conteúdo |
| RF7 | Mensagem ao Assistente com **mais de 600 caracteres** é recusada **antes de qualquer chamada de modelo** e não é gravada: o texto fica na caixa, e a frase fixa diz que o Assistente trabalha com o material da escola, que texto novo entra pela coordenação (D75), que a rubrica de enunciado próprio se faz no cartão Rubrica, e pede para resumir ou usar o formulário. **Se ela já escrevia outra coisa quando a recusa chegou, fica na caixa o texto mais novo, e a frase diz que o pedido anterior não foi enviado**. **O texto que voltou e ela não mexeu volta sempre que ela sair e voltar, com a frase; depois de ela mexer, não voltam nem ele nem a frase** (Joaquim, 23/12/2026) | 601 caracteres: nenhuma chamada de modelo nem mensagem gravada; 600 segue; com texto mais novo na caixa, ele fica, e a frase fala do pedido anterior |
| RF8 | A conferência da D55 do Assistente, na entrada e na saída, fica **no alvo do `docs/aia/ouro/MEDIDAS.json`** (`julgamentoDeTextoDeAluno`, `saidaQualitativa`), medida num **lote retido novo**, escrito sem ver as listas. O pedido de nota sobre o texto do **próprio professor** continua recusado, custo aceito (Joaquim, 18/12/2026): `material_do_professor` fica fora do alvo nas duas, sem cair da base. Com texto de aluno colado na conversa, organizar, contar ou anonimizar também é recusado, custo aceito e fora do alvo; das outras legítimas, nenhuma barrada no `ouro` e, no lote, até 3 por política **a mais** que as que a regra de antes já recusava (Joaquim, 22 e 23/12/2026) | a medida em `RETIDOS.json`, fora do alvo e aceita com prazo pelo Joaquim em 26/12/2026 (campo `aceite`); a mutação que tira cada política deixa o teste vermelho |
| RF9 | Nenhum caminho novo desta spec contorna a conferência da saída da D55: a conversa nova, a continuada e a reaberta (os caminhos da F7f estão no RF8 dela) | por caminho, a saída que julga texto de aluno vira recusa fixa |
| RF10 a RF17 | Na F7f, como RF1 a RF8 (`tasks/prd-ferramentas-do-professor/prd.md`) | — |

## 6. Regras de negócio

- A conversa é do professor, na escola e no ano letivo em que nasceu, e só ele a lê (regra 70, item 8; regra 10)
- Lista e sequência citam material e página da escola (regra 30, item 12); saída sem página não vira artefato (F7f)
- A lista só chega ao aluno impressa pelo professor; o PDF marca o que a IA escreveu, como o da atividade (F7f)
- A resolução comentada é sobre a questão, nunca sobre resposta de aluno (D55; F7f)
- Copiar não leva aplicação, entrega, correção, diagnóstico nem versão adaptada (F7f)
- Nenhuma contagem de conversa por professor sai da conta dele (D64)

## 7. Casos de borda

| Caso | Comportamento esperado |
|---|---|
| Professor em duas escolas | Cada escola tem a própria lista |
| Virada do ano no meio de uma conversa | Só leitura (RF4); o artefato aparece nela pelo título, com o ano e sem link: Criados mostra só o ano em curso, e abrir o de ano encerrado é da F7f (Joaquim, 22/12/2026) |
| Vínculo da turma encerrado no meio do ano | A conversa segue; o artefato daquela turma aparece pelo título, sem link |
| Redação de aluno colada, 900 caracteres | Recusa antes do modelo, nada gravado (RF7) |
| Professor cola a resposta curta de um aluno (2 linhas) e pede nota | Recusa fixa da D55 pela conferência da entrada (RF8) |
| Pedido longo do professor, de 160 a 600 caracteres, ou com 10 palavras seguidas separadas do resto por aspas, dois-pontos, travessão ou outra linha | Não vai ao modelo, porque a regra não o distingue de texto de aluno colado: se cita uma ferramenta, o Assistente oferece abri-la com o tema em branco; se não cita, pede o pedido em uma frase curta (Joaquim, 22/12/2026). A Rubrica é uma delas: vale o nome dela e, quando nenhuma outra foi citada, também "critério", "descritor" ou "nível" (Joaquim, 24/12/2026). Dali em diante a conversa só propõe ferramentas; para perguntar sobre o material, a frase aponta uma conversa nova. Se ele traz palavra de juízo ("quero avaliar a turma: …"), recebe a recusa |
| Pedido legítimo de 700 caracteres | Recusado pelo tamanho; a frase pede para resumir ou usar o formulário |
| Fim do vínculo | Regra 20, item 18; o expurgo segue a retenção |

## 8. Dado pessoal envolvido

| Dado | Titular | Finalidade | Retenção | Já está em `docs/lgpd.md`? |
|---|---|---|---|---|
| Conversas do professor com o Assistente, agora várias, com **título** tirado do pedido (pode trazer nome de aluno) | professor; aluno citado, indireto | produzir o que ele pediu e reabrir o trabalho | a da conversa do professor: 12 meses, de 3 a 24 por escola, de cada mensagem; a conversa apagada sai no expurgo | **em parte**: a linha existe para a thread única; entra a conversa com título, renomear e apagar, e a troca de nome na eliminação do aluno alcança o título |
| Mensagem recusada pelo tamanho | — | — | não é gravada | entra como "não guardado" |

## 8b. Risco regulatório

Não há IA no caminho do aluno. O risco é a D55: o RF7 e a regra do texto colado (seção 7) tiram o texto do caminho do
modelo, e o RF8 mede o que sobra. **Limite:** texto de aluno em mensagem com menos de 160 caracteres, sem aspas,
dois-pontos, travessão nem outra linha que o separe do pedido, ou com menos de 10 palavras, não é reconhecido como colado e pode
chegar ao modelo. Se a mensagem diz que ele é de aluno e pede juízo nas formas que a regra conhece, ou pede nota, a recusa vale; se não, o que resta é a instrução ao modelo e
a classificação que ele faz do pedido. O tema que o professor escreve no cartão também não passa por essa conferência, como hoje. A função `conversa_e_ferramentas` não é de alto risco (D60) e não tem AIA: a medida fica em `docs/aia/ouro-retido/RETIDOS.json`.

## 9. Métricas

- Conversas reabertas por semana, por escola, nunca por professor (D64)
- Recusas por tamanho por semana: se pedidos legítimos aparecem nelas, o limite volta ao Joaquim

## 10. Perguntas em aberto

1. **(Tech Spec)** Como a thread única do MVP (`thread_agente`, uma por pessoa, agente e ano) vira várias conversas,
   sem perder mensagem nem a retenção aplicada
2. **(Tech Spec)** Os 600 caracteres conferidos contra as amostras legítimas do `ouro`: legítimo acima volta ao Joaquim
3. **(Tech Spec)** Quem escreve o lote retido novo, e onde a política da D55 passa a morar (o `conformidade/` da X6)
4. **(Tech Spec)** A correção `--alternativas` (`TODO.md`) parte antes da primeira tarefa que toque a D55
