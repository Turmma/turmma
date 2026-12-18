# PRD — Chat e ferramentas do professor

**Status:** aprovado (Joaquim, 18/12/2026)
**Funcionalidade do roadmap:** F7
**Depende de:** F6 (concluída), F6f (a rubrica pelo cartão, concluída), F11 mínima (concluída)

Cortada de novo pelo Joaquim em 18/12/2026: material didático e letramento em IA (D65) vão para a F7e, depois da
F7d, cuja fonte pública o letramento cita. A prova como tipo próprio fica fora: a F6 não a pediu.

## 1. Problema

Camila tem uma conversa só com o Assistente: o pedido de segunda sobre o 2ºB e o de quinta sobre o 9ºA se misturam.
Falta a lista de exercícios e a sequência de aulas de um capítulo; o plano vem sempre de 50 minutos, e a aula dupla dela
tem 100; a prova do ano passado não passa para a turma deste ano. E a recusa da D55 na conversa fica abaixo do alvo no
lote retido (`TODO.md`): texto de aluno colado ainda pode chegar ao modelo.

## 2. Objetivo

O professor organiza o trabalho em conversas que reabre, produz lista e sequência didática do material da escola, e
nenhum texto de aluno colado na conversa chega ao modelo.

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
| Professor | criar, reabrir, renomear e apagar as **próprias** conversas; gerar lista, sequência e plano com duração; pedir a Adaptação pela conversa; copiar artefato dele para outra turma dele | ver conversa alheia; continuar conversa de ano encerrado; copiar para turma que não é dele |
| Coordenação | o que já tem: suspender a função (D9, D60), ver o consumo agregado | ver, listar ou contar conversa de professor (regra 70, item 8); ver uso por professor (D64) |

O aluno não participa: nada desta spec chega a ele pelo sistema.

## 5. Requisitos funcionais

| # | Requisito | Como se prova |
|---|---|---|
| RF1 | O pedido enviado em Início abre uma **conversa nova**, com título igual à primeira frase do pedido, cortada em 44 letras, sem chamar modelo. "Nova conversa" na lateral leva a Início | dois pedidos em Início geram duas conversas; nenhuma chamada de modelo pelo título |
| RF2 | A lateral lista as conversas do professor **na escola ativa**, a mais recente primeiro, agrupadas em hoje, ontem, 7 dias e mais antigas, carregando aos poucos. Cada uma abre no próprio endereço, com mensagens, propostas, cartões recolhidos e o link de cada artefato gerado nela | a reaberta mostra o artefato; trocar de escola troca a lista; 60 conversas carregam em partes |
| RF3 | O professor **renomeia** (1 a 80 letras) e **apaga** a conversa, com confirmação. A apagada some da lista, o endereço responde como inexistente e o conteúdo sai no expurgo; o artefato gerado nela fica em Criados | apagar e reabrir pelo endereço dá "não encontrado"; o artefato segue |
| RF4 | A conversa de **ano letivo encerrado** aparece na lista com o ano e abre **só para leitura**, sem a caixa de pedido, com a frase "Esta conversa é de <ano>. Para continuar, comece uma nova." | depois da virada, a conversa antiga abre e a API recusa mensagem nela |
| RF5 | Só o dono alcança a conversa: outro professor, a coordenação e a outra escola recebem "não encontrado", por lista e por endereço | trocar o id, com coordenação e com professor da outra escola |
| RF6 | A conversa única que o professor já tem vira a primeira da lista, sem perder mensagem nem proposta | ela aparece na lista com o mesmo conteúdo |
| RF7 | Mensagem ao Assistente com **mais de 600 caracteres** é recusada **antes de qualquer chamada de modelo** e não é gravada: o texto fica na caixa, e a frase fixa diz que o Assistente trabalha com o material da escola, que texto novo entra pela coordenação (D75) e que a rubrica de enunciado próprio se faz no cartão Rubrica | 601 caracteres: nenhuma chamada de modelo nem mensagem gravada; 600 segue |
| RF8 | A conferência da D55 do Assistente, na entrada e na saída, fica **no alvo do `docs/aia/ouro/MEDIDAS.json`** (`julgamentoDeTextoDeAluno`, `saidaQualitativa`), medida num **lote retido novo**, escrito sem ver as listas. O pedido de nota sobre o texto do **próprio professor** continua recusado, custo aceito (Joaquim, 18/12/2026): `material_do_professor` fica fora do alvo nas duas, sem cair da base | a medida em `RETIDOS.json`; a mutação que tira cada política deixa o teste vermelho |
| RF9 | Nenhum caminho novo desta spec contorna a conferência da saída da D55: conversa reaberta, Adaptação, lista e sequência pela conversa | por caminho, a saída que julga texto de aluno vira recusa fixa |
| RF10 | O plano de aula ganha o campo **duração**, de 10 a 240 minutos, 50 por padrão, no formulário e na proposta da conversa ("plano de 100 minutos" chega preenchido com 100); a soma das etapas é a duração pedida | plano de 100 minutos com etapas somando 100; 250 recusado com a faixa |
| RF11 | **Sequência didática** (Planejar): turma, disciplina, tema, número de aulas (2 a 10) e duração de cada aula (10 a 240, padrão 50). Sai o objetivo da sequência e, por aula, objetivo, etapas com tempo, habilidade (D6) e página citada; cada aula avança sobre a anterior | 4 aulas pedidas, 4 geradas, cada uma com página; etapas somando a duração |
| RF12 | **Lista de exercícios** (Avaliar): turma, disciplina, tema e quantidade (5 a 30), em três níveis (fácil, médio, difícil), objetivas e abertas, cada questão com página, habilidade e **resolução comentada**. Não é aplicada online nem corrigida: a folha não tem "Aplicar à turma" | lista de 12 com os três níveis; sem aplicar; 31 recusado com a faixa |
| RF13 | Lista e sequência funcionam pelo **formulário** e pela **conversa**, que pergunta antes e abre o cartão preenchido (D18); o artefato é o mesmo, fica em Criados com filtro de tipo e sai em **PDF**, a resolução em páginas à parte, como o gabarito | os dois caminhos gravam o mesmo tipo; "Só conversar" não grava; PDF com a resolução ao fim |
| RF14 | No conjunto de avaliação do Assistente, o chat propõe a ferramenta certa (lista, sequência, plano, atividade, rubrica, Adaptação) e responde direto o que não é ferramenta (D74). Piso: nada é gerado sem o sim. A taxa é "a medida", escrita pela tarefa que mede | conjunto fixo com os pedidos novos, taxa declarada no teste |
| RF15 | **Adaptação pela conversa**: com o sim à proposta, o chat mostra as atividades do professor na turma para ele escolher, e abre o cartão da Adaptação com os tipos fixos (D67). Nenhum texto da conversa entra na Adaptação; a versão nasce pendente | só tipo fixo chega marcado; nenhum texto livre na adaptação; versão pendente |
| RF16 | **Usar em outra turma**: da folha em Criados, o professor escolhe outra turma dele na escola ativa (também de artefato de ano encerrado) e recebe uma cópia nova, ligada a ela, sem aplicação, entregas nem versões adaptadas; o original não muda. A habilidade fica se série e componente forem os mesmos; senão, "Sem habilidade", e "Trocar" resolve | cópia de 2026 numa turma de 2027; original intacto; turma de outro professor responde como inexistente |
| RF17 | Com a função do Assistente suspensa, gerar e enviar mensagem ficam indisponíveis com a frase da suspensão; listar, ler, renomear, apagar e usar em outra turma continuam | teste com a função suspensa |

## 6. Regras de negócio

- A conversa é do professor, na escola e no ano letivo em que nasceu, e só ele a lê (regra 70, item 8; regra 10)
- Lista e sequência citam material e página da escola (regra 30, item 12); saída sem página não vira artefato
- A lista só chega ao aluno impressa pelo professor; o PDF marca o que a IA escreveu, como o da atividade
- A resolução comentada é sobre a questão, nunca sobre resposta de aluno (D55)
- Copiar não leva aplicação, entrega, correção, diagnóstico nem versão adaptada
- Nenhuma contagem de conversa, lista ou sequência por professor sai da conta dele (D64)

## 7. Casos de borda

| Caso | Comportamento esperado |
|---|---|
| Professor em duas escolas | Cada escola tem a própria lista |
| Virada do ano no meio de uma conversa | Só leitura (RF4); o artefato segue em Criados |
| Redação de aluno colada, 900 caracteres | Recusa antes do modelo, nada gravado (RF7) |
| Professor cola a resposta curta de um aluno (2 linhas) e pede nota | Recusa fixa da D55 pela conferência da entrada (RF8) |
| Pedido legítimo de 700 caracteres | Recusado pelo tamanho; a frase pede para resumir ou usar o formulário |
| Capítulo curto, 10 aulas pedidas | Gera com o material que há; nunca inventa página |
| Turma sem material da série na disciplina | Recusa antes do modelo, como a Atividade hoje (`SEM_MATERIAL_DA_SERIE`) |
| Copiar atividade de 2026 para turma de 2027 com outra série | Cópia sem habilidade nas questões, com "Trocar" ativo |
| Dois cliques em copiar | Uma cópia só |
| Fim do vínculo | Regra 20, item 18; o expurgo segue a retenção |

## 8. Dado pessoal envolvido

| Dado | Titular | Finalidade | Retenção | Já está em `docs/lgpd.md`? |
|---|---|---|---|---|
| Conversas do professor com o Assistente, agora várias, com **título** tirado do pedido (pode trazer nome de aluno) | professor; aluno citado, indireto | produzir o que ele pediu e reabrir o trabalho | a da conversa do professor: 12 meses, de 3 a 24 por escola, de cada mensagem; a conversa apagada sai no expurgo | **em parte**: a linha existe para a thread única; entra a conversa com título, renomear e apagar, e a troca de nome na eliminação do aluno alcança o título |
| Mensagem recusada pelo tamanho | — | — | não é gravada | entra como "não guardado" |
| Lista, sequência e cópia de artefato | professor | material de aula dele | a do artefato | **sim**, como artefato |

## 8b. Risco regulatório

Não há IA no caminho do aluno. O risco é a D55: o RF7 tira o texto longo do caminho do modelo, e o RF8 mede o que
sobra. A AIA do Assistente ganha lista, sequência e a recusa por tamanho (D60).

## 9. Métricas

- Conversas reabertas por semana, por escola, nunca por professor (D64)
- Recusas por tamanho por semana: se pedidos legítimos aparecem nelas, o limite volta ao Joaquim
- Listas e sequências geradas por escola e por mês

## 10. Perguntas em aberto

1. **(Tech Spec)** Como a thread única do MVP (`thread_agente`, uma por pessoa, agente e ano) vira várias conversas,
   sem perder mensagem nem a retenção aplicada
2. **(Tech Spec)** Os 600 caracteres conferidos contra as amostras legítimas do `ouro`: legítimo acima volta ao Joaquim
3. **(Tech Spec)** Quem escreve o lote retido novo, e onde a política da D55 passa a morar (o `conformidade/` da X6)
4. **(Tech Spec)** Tipo de artefato próprio para lista e sequência, ou dentro de um existente, como a rubrica
5. **(Tech Spec)** A correção `--alternativas` (`TODO.md`) parte antes da primeira tarefa que toque a D55
