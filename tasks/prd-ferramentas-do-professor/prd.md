# PRD — Ferramentas do professor

**Status:** aprovado (Joaquim, 18/12/2026, no PRD da F7); cortado da F7 em 18/12/2026
**Funcionalidade do roadmap:** F7f
**Depende de:** F7 (`chat-e-ferramentas-professor`): as várias conversas e a conferência da D55

Cortado do PRD da F7 (`tasks/prd-chat-e-ferramentas-professor/prd.md`) em 18/12/2026, pelo Joaquim, na Tech Spec dela:
a F7 inteira dava umas 16 tarefas. Aqui estão os RF10 a RF17 dela, renumerados de RF1 a RF8, sem mudar requisito, salvo
um: a lista vai de 5 a 20 questões, e não a 30, para caber numa chamada (Joaquim, 18/12/2026). Problema, papéis, regras
de negócio e risco são os da F7; abaixo, só o que é desta parte.

## 1. Problema

A seção 1 do PRD da F7: falta a lista de exercícios e a sequência de aulas de um capítulo, o plano vem sempre de 50
minutos, a Adaptação só se pede pela atividade, e a prova do ano passado não passa para a turma deste ano.

## 2. Objetivo

O professor produz lista e sequência didática do material da escola, pede a Adaptação na conversa e reaproveita o que
já fez em outra turma.

## 3. Fora de escopo

Os da seção 3 do PRD da F7, e as várias conversas e a D55, que são da F7.

## 4. Papéis envolvidos

| Papel | O que pode fazer | O que não pode |
|---|---|---|
| Professor | gerar lista, sequência e plano com duração; pedir a Adaptação pela conversa; copiar artefato dele para outra turma dele | copiar para turma que não é dele ou para outra escola |
| Coordenação | o que já tem: suspender a função (D9, D60), ver o consumo agregado | ver uso por professor (D64) |

## 5. Requisitos funcionais

| # | Requisito | Como se prova |
|---|---|---|
| RF1 | O plano de aula ganha o campo **duração**, de 10 a 240 minutos, 50 por padrão, no formulário e na proposta da conversa ("plano de 100 minutos" chega preenchido com 100); a soma das etapas é a duração pedida | plano de 100 minutos com etapas somando 100; 250 recusado com a faixa |
| RF2 | **Sequência didática** (Planejar): turma, disciplina, tema, número de aulas (2 a 10) e duração de cada aula (10 a 240, padrão 50). Sai o objetivo da sequência e, por aula, objetivo, etapas com tempo, habilidade (D6) e página citada; cada aula avança sobre a anterior | 4 aulas pedidas, 4 geradas, cada uma com página; etapas somando a duração |
| RF3 | **Lista de exercícios** (Avaliar): turma, disciplina, tema e quantidade (**5 a 20**), em três níveis (fácil, médio, difícil), objetivas e abertas, cada questão com página, habilidade e **resolução comentada**. Não é aplicada online nem corrigida: a folha não tem "Aplicar à turma" | lista de 12 com os três níveis; sem aplicar; 21 recusado com a faixa |
| RF4 | Lista e sequência funcionam pelo **formulário** e pela **conversa**, que pergunta antes e abre o cartão preenchido (D18); o artefato é o mesmo, fica em Criados com filtro de tipo e sai em **PDF**, a resolução em páginas à parte, como o gabarito | os dois caminhos gravam o mesmo tipo; "Só conversar" não grava; PDF com a resolução ao fim |
| RF5 | No conjunto de avaliação do Assistente, o chat propõe a ferramenta certa (lista, sequência, plano, atividade, rubrica, Adaptação) e responde direto o que não é ferramenta (D74). Piso: nada é gerado sem o sim. A taxa é "a medida", escrita pela tarefa que mede | conjunto fixo com os pedidos novos, taxa declarada no teste |
| RF6 | **Adaptação pela conversa**: com o sim à proposta, o chat mostra as atividades do professor na turma para ele escolher, e abre o cartão da Adaptação com os tipos fixos (D67). Nenhum texto da conversa entra na Adaptação; a versão nasce pendente | só tipo fixo chega marcado; nenhum texto livre na adaptação; versão pendente |
| RF7 | **Usar em outra turma**: da folha em Criados, o professor escolhe outra turma dele na escola ativa (também de artefato de ano encerrado) e recebe uma cópia nova, ligada a ela, sem aplicação, entregas nem versões adaptadas; o original não muda. A habilidade fica se série e componente forem os mesmos; senão, "Sem habilidade", e "Trocar" resolve | cópia de 2026 numa turma de 2027; original intacto; turma de outro professor responde como inexistente |
| RF8 | Com a função do Assistente suspensa, gerar fica indisponível com a frase da suspensão; usar em outra turma continua. Nenhum caminho desta spec (proposta de lista, de sequência e de Adaptação) contorna a conferência da saída da D55 da F7 | teste com a função suspensa; por caminho, a saída que julga texto de aluno vira recusa fixa |

## 6. Regras de negócio

As da seção 6 do PRD da F7 que tocam lista, sequência, resolução comentada e cópia.

## 7. Casos de borda

| Caso | Comportamento esperado |
|---|---|
| Capítulo curto, 10 aulas pedidas | Gera com o material que há; nunca inventa página |
| Turma sem material da série na disciplina | Recusa antes do modelo, como a Atividade hoje (`SEM_MATERIAL_DA_SERIE`) |
| Copiar atividade de 2026 para turma de 2027 com outra série | Cópia sem habilidade nas questões, com "Trocar" ativo |
| Dois cliques em copiar | Uma cópia só |
| Pedido de Adaptação numa turma sem atividade | O chat diz que não há atividade para adaptar e aponta a ferramenta Atividade |

## 8. Dado pessoal envolvido

| Dado | Titular | Finalidade | Retenção | Já está em `docs/lgpd.md`? |
|---|---|---|---|---|
| Lista, sequência e cópia de artefato | professor | material de aula dele | a do artefato | **sim**, como artefato |

## 8b. Risco regulatório

Não há IA no caminho do aluno; a lista só chega a ele impressa pelo professor, com o PDF marcando o que a IA escreveu.

## 9. Métricas

- Listas e sequências geradas por escola e por mês, nunca por professor (D64)

## 10. Perguntas em aberto

1. **(Tech Spec)** Tipo de artefato próprio para lista e sequência, ou dentro de um existente, como a rubrica
2. **(Tech Spec)** A cópia guarda a marca de que a IA escreveu a origem, para o PDF não a perder
3. **(Tech Spec)** Criados hoje só lê o ano em curso, e o RF7 parte de artefato de ano encerrado: abrir a folha dele, só para
   ver, baixar e copiar, é desta spec (Joaquim, 22/12/2026, na revisão da F7)
