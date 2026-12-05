# PRD — Discursiva e redação

**Status:** aprovado (Joaquim, 05/12/2026)
**Funcionalidade do roadmap:** F6c — `discursiva-e-redacao`
**Depende de:** F6 (`avaliacao-e-correcao`), F6d, F6e e F6b, todas `[x]`

Dividida da F6 em 23/11/2026. Absorve a F7 mínima do piloto (D84, a rubrica) e a discursiva no papel, que a F6b deixou
para cá (Joaquim, 05/12/2026).

## 1. Problema

Camila, de Língua Portuguesa do 9ºA, aplica prova com questões abertas e uma redação por bimestre. O produto só tem
objetiva: ela corrige fora dele, a devolutiva não chega ao aluno, e a discursiva fica fora do lote e da validação
registrada. Pedindo critérios de redação ao Assistente, ela recebe a recusa da D55 em 13 de 20 pedidos legítimos
(`tasks/prd-reserva-e-avaliacao/achado-d55-recusa-rubrica.md`).

## 2. Objetivo

A discursiva e a redação são aplicadas, corrigidas pelo professor com rubrica, às cegas, e aprovadas no lote, sem que
nenhum texto de aluno chegue a um modelo de IA.

## 3. Fora de escopo

- Qualquer juízo da IA sobre texto de aluno, inclusive resumo, agrupamento ou ordem pelo conteúdo (D55)
- `Nota`, soma dos níveis, média e boletim (F17, D46)
- O Tutor ajudando a escrever (F9 decide)
- Contestação de discursiva pelo aluno: a da F6d continua só da objetiva
- Leitura de texto à mão, foto ou imagem da folha discursiva (D89)
- Detectar texto de outra IA, contar ou bloquear colagem (regra 70, item 7)
- Editar enunciado de objetiva; as outras ferramentas da F7 e a "proposta de redação" (P22)

## 4. Papéis envolvidos

| Papel | O que pode fazer | O que não pode |
|---|---|---|
| Professor | criar discursiva e redação, à mão ou pelo Assistente; gerar e editar a rubrica; aplicar online ou no papel; corrigir com nível por critério e devolutiva, às cegas ou não; aprovar o lote; nas turmas e disciplinas dele | pedir à IA correção, nível ou devolutiva sobre texto de aluno; mudar o texto do aluno; mudar a rubrica depois que um aluno começou |
| Aluno | responder em texto; ler a rubrica, se o professor a mostrou; ler o resultado aprovado, com níveis e devolutiva | ver a resposta ou a devolutiva de colega; chamar o Tutor na discursiva |
| Coordenação | o que já tem: suspender a função do Assistente; baixar o arquivo do titular | ler texto de aluno, nível ou devolutiva em tela, relatório ou painel |

## 5. Requisitos funcionais

**Montar**

| # | Requisito | Como se prova |
|---|---|---|
| RF1 | Uma atividade, avaliativa ou não, mistura questões objetivas e discursivas, até 20 no total. A discursiva tem enunciado, habilidade da BNCC (ou nenhuma), a rubrica e um limite de caracteres de resposta de até 1.500 | atividade com 3 objetivas e 2 discursivas é aplicada e corrigida inteira |
| RF2 | A redação é uma atividade de um item só, com tema, gênero, texto motivador opcional e resposta de até 5.000 caracteres, escrita pelo professor | redação aplicada sem questão objetiva junto |
| RF3 | A ferramenta de atividade também propõe discursivas do material, com citação, habilidade (D6) e rubrica. O professor acrescenta discursiva à mão e edita enunciado e rubrica até aplicar | a gerada cita a página; a editada guarda o texto do professor |

**Rubrica**

| # | Requisito | Como se prova |
|---|---|---|
| RF4 | A rubrica pertence à questão: de 1 a 6 critérios, cada um com 2 a 6 níveis, cada nível com nome e descrição. O nome pode ser número ("120", no modelo do ENEM). O professor a escreve ou edita à mão | rubrica de 5 competências com 6 níveis de 0 a 200 é salva e mostrada |
| RF5 | A rubrica gerada por IA sai do **cartão da ferramenta** (alternativa C, Joaquim, 23/11/2026): enunciado ou tema, gênero, critérios e níveis em campos próprios, série e disciplina da turma. O cartão diz que não é lugar de texto de aluno | os quatro pedidos do achado, postos no cartão, geram rubrica, nenhum é recusado |
| RF6 | Na conversa, o pedido de rubrica recebe a **proposta de abrir o cartão** (D18), sem chamar o modelo nem levar o texto da conversa como enunciado. O pedido que julga texto de aluno segue com a recusa fixa da D55 | os quatro pedidos do achado, na conversa, recebem o cartão; as recusas que já existem seguem recusadas |
| RF7 | Ao aplicar, o professor escolhe se o aluno lê a rubrica antes de responder (ligado por padrão). A rubrica fica fixa a partir do primeiro aluno que começa | mudar a rubrica com tentativa iniciada é recusado |

**Responder**

| # | Requisito | Como se prova |
|---|---|---|
| RF8 | O aluno responde em texto simples, salvo no servidor enquanto escreve, com "Resposta salva" só depois da confirmação; na prova valem o relógio e o envio da F6 | queda de rede: nada confirmado se perde; texto que chega depois do limite não entra |
| RF9 | O campo mostra quanto falta para o limite e não aceita passar dele | resposta acima do limite é recusada também na API |
| RF10 | Em questão discursiva e em redação não há "Pedir ajuda ao Tutor", e o texto do aluno não chega ao Tutor por caminho nenhum | e2e: sem o botão na discursiva; o turno do Tutor não recebe o texto |

**Corrigir e aprovar**

| # | Requisito | Como se prova |
|---|---|---|
| RF11 | Fechada a atividade, a entrega no feed diz quantas discursivas esperam o professor (fluxo 5). O sistema organiza, sem IA: quem entregou e quem deixou em branco, por questão | nenhuma chamada de modelo leva texto de resposta |
| RF12 | O professor corrige **questão por questão**: em cada resposta, um nível por critério e a devolutiva (até 1.500 caracteres; 3.000 na redação). Cada correção é salva com autor e hora; ele volta de onde parou | correção salva sem aprovar o lote; o aluno não a vê |
| RF13 | **Correção cega**, ligada por padrão e desligável por atividade: ordem embaralhada, "Resposta 7" no lugar do nome, que a API não manda. O nome volta com todas as discursivas do lote corrigidas, antes da aprovação | a resposta da API não traz nome nem id do aluno |
| RF14 | Resposta discursiva em branco é marcada pelo sistema como em branco, sem nível; o professor pode escrever a devolutiva | em branco sem nível escolhido |
| RF15 | O lote só aprova com toda discursiva corrigida e os destaques abertos (D33). O registro da validação (D56) guarda também quantas discursivas foram corrigidas, por quem e se às cegas | botão travado com uma discursiva pendente; o registro traz as contagens |
| RF16 | Depois da aprovação, mudar nível ou devolutiva de um aluno volta a correção dele a "para revisar", com nova validação registrada; o aluno lê a anterior até lá | dois registros de validação; nada novo ao aluno antes da reaprovação |
| RF17 | Com o lote aprovado, o aluno lê o próprio texto, a rubrica, o nível de cada critério e a devolutiva, assinados pelo professor, sem soma nem conversão dos níveis | sem total, sem nota, sem percentual no resultado |

**Papel**

| # | Requisito | Como se prova |
|---|---|---|
| RF18 | A prova no papel (F6b) aceita discursiva e redação, impressas com espaço para escrever; a folha de resposta segue só objetiva | a leitura da foto não muda |
| RF19 | No papel, o professor lança por aluno o nível de cada critério e a devolutiva; o texto do aluno não entra no sistema, e não há correção cega | lote do papel aprova com as discursivas lançadas; nenhum campo de texto do aluno |

## 6. Regras de negócio

- **Nenhum texto de resposta discursiva ou de redação vai a modelo de IA**, em nenhuma tarefa, nem na conversa, nem no
  Tutor, nem no relatório do lote. É a forma mais forte da D55, e é estrutural, provada por teste
- Nenhum campo, nem interno, nem rascunho, nem log, guarda nível, nota, conceito, pontuação ou devolutiva gerados por IA
  sobre texto de aluno (regra 70, item 2a). Nível e devolutiva existem só com autor humano
- Sem `Nota`: aprova-se o diagnóstico formativo das objetivas mais a correção do professor nas discursivas (D46). O
  diagnóstico por habilidade continua só das objetivas
- O que a IA escreve (enunciado, rubrica) passa pelo professor ao aplicar, como o gabarito (regra 70, item 3)
- O gabarito corrigido (F6d) muda só as objetivas de uma atividade mista
- Tudo por escola e ano letivo, em turma e disciplina de vínculo confirmado

## 7. Casos de borda

| Caso | Comportamento esperado |
|---|---|
| Aluno escreve o nome no texto | A correção cega esconde o nome do cadastro; o sistema não lê o texto para apagá-lo |
| Tempo da prova acaba no meio da redação | Vale o último texto que o servidor confirmou; o aluno vê por quê (F6, RF5) |
| Aluno cola texto de outro lugar | Aceito como qualquer texto; não é contado nem avisado |
| Segunda chamada (F6, RF10) | O complemento tem lote próprio, com correção cega própria |
| Função do Assistente suspensa | Rubrica e discursiva à mão continuam; o cartão e a geração ficam indisponíveis, com a frase da suspensão |
| Redação no papel, aluno faltou | Sem lançamento até a segunda chamada; o lote aprova sem ele, como na objetiva |
| Aluno transferido com a discursiva aberta | A tentativa fica na turma de origem, como na F6 |

## 8. Dado pessoal envolvido

| Dado | Titular | Finalidade | Retenção | Já está em `docs/lgpd.md`? |
|---|---|---|---|---|
| Texto da resposta discursiva e da redação | aluno | correção e devolutiva pelo professor | a da resposta de avaliação (ano letivo mais 12 meses, ajustável) | **não**: a linha hoje diz "sem texto"; entra |
| Nível por critério e devolutiva, com autor e hora, e se foi às cegas | aluno; professor como autor | devolver ao aluno o juízo do professor e provar a validação (D56) | a da correção | **não**: entra |
| Lançamento da discursiva no papel, com autor e hora | aluno; professor como autor | o mesmo, sem o texto | a da correção | **não**: entra, com a origem da F6b |

Nada disso vai a provedor externo nem a log (regra 20, itens 9 e 12). O arquivo do titular traz texto, níveis e
devolutiva, sem o autor (D85).

## 8b. Risco regulatório

Discursiva e redação são o caso **proibido** para a IA (D55): ela não toca o texto do aluno, por construção, e quem
corrige é o professor. A IA faz só o permitido, enunciado e rubrica antes da aplicação, lidos pelo professor ao aplicar.
Não há função nova de alto risco nem AIA nova; a validação do lote é a da D56, com as discursivas no registro.

## 9. Métricas

- Discursivas e redações corrigidas por mês, por escola, nunca por professor (D64)
- Zero chamada de modelo com texto de resposta discursiva, conferido na lista de compartilhamento do aluno
- Zero recusa da D55 nos pedidos de rubrica do achado

## 10. Perguntas em aberto

1. **(Tech Spec)** A conferência da saída da D55 (`atribuiNotaOuConceito`) e a rubrica com níveis numéricos: como o
   cartão deixa passar "120 pontos" na descrição do nível sem abrir caminho para nota sobre texto de aluno
2. **(Tech Spec)** Como a resposta em texto convive com `resposta_atividade`, hoje presa por check à alternativa, e com o
   teste que proíbe coluna de nota e devolutiva (`mvp-tables.int.test.ts`)
3. **(Joaquim, depois do texto oficial do CNE)** A devolutiva formativa de discursiva por IA continua fora (D55,
   `docs/decisoes-em-aberto.md`)
