# PRD — Agentes (a parte mínima do piloto)

**Status:** aprovado (Joaquim, 16/12/2026)
**Funcionalidade do roadmap:** F11, só a parte mínima da D84
**Depende de:** X6 (fila de IA), F5a e F5b (gateway, consumo, orçamento), F6d e F6e (AIAs da correção e do diagnóstico).
A F7 e a F9 não são pré-requisito (D84)

## 1. Problema

Cada execução de IA faz no máximo quatro chamadas ao modelo, mas esse limite vem do desenho do gateway, e nenhuma tarefa o
declara. Com a busca do Tutor (F9) e a apresentação (F7), uma execução vai dar vários passos, e a tarefa que não sabe parar
gasta o mês da escola numa tarde, sem erro em lugar nenhum (D14).

A escola do piloto vai perguntar quem desliga a IA quando ela erra. Hoje só a coordenação desliga uma função, e só na
escola dela, e o deploy é proibido no horário letivo (regra 80, item 9): se um prompt passar a errar às 10h, a Turmma não
tem como pará-lo. A adaptação e o resumo e alerta do Analista, que o piloto usa, têm só a etapa 1 da AIA (D60). E o código
deixa aprovar a adaptação pendente com a função suspensa, contra a AIA dela (1.7 e 1.9).

## 2. Objetivo

Nenhuma execução de IA gasta além do limite declarado, a Turmma desliga uma função numa escola ou em todas a qualquer hora,
e cada função de alto risco do piloto tem AIA e procedimento de suspensão escritos e provados.

## 3. Fora de escopo

- O resto da F11: thread do Tutor e do Analista, não-lidos, "seu dia e sua semana", o Analista por evento
- As etapas 2 a 5 da AIA do Tutor e dos sinais do Tutor (F9); desta parte entra só a suspensão das duas
- Da F9: o ponto 1 de 1.7 de `docs/aia/sinais-e-alertas.md` (o Tutor com os sinais suspensos) e a chave que libera o Tutor por escola (D84)
- A revisão do Gabriel e os pareceres de advogado: ficam marcados nas AIAs, e fecham antes do primeiro aluno real
- O orçamento do mês por escola e o freio do Tutor (D38), que já existem
- Mostrar à coordenação as execuções no limite: é defeito nosso
- Descontinuar uma função no produto, ou apagar o que ela produziu

## 4. Papéis envolvidos

| Papel | O que pode fazer | O que não pode |
|---|---|---|
| Operação Turmma | suspender e retomar uma função numa escola ou em todas, com motivo; ver quantas execuções pararam no limite, por escola e tarefa | retomar a suspensão da coordenação; ver dado de pessoa (D76) |
| Coordenador | o que já tem (suspender e retomar na escola dele); ver a suspensão da Turmma, com data e motivo | retomar o que a Turmma suspendeu |
| Professor | ver a mensagem quando o pedido parou no limite; rejeitar a adaptação pendente com a função suspensa | aprovar a adaptação pendente com a função suspensa |
| Aluno | ver a mensagem quando a pergunta ao Tutor parou no limite | — |

## 5. Requisitos funcionais

**Limite por execução**

| # | Requisito | Como se prova |
|---|---|---|
| RF1 | Toda tarefa de IA declara um limite de passos e um de custo, em reais, por execução. Passo é cada chamada que sai para o modelo ou para serviço externo dentro da execução. Tarefa sem os dois não entra no catálogo | teste sobre o catálogo de tarefas |
| RF2 | Antes de cada passo, o sistema confere se ele cabe: passos dados mais um, e custo gasto mais o pior caso do passo (entrada estimada mais teto de saída, ao preço do destino em que sairia). Não cabendo, o passo não sai e a execução termina com código próprio de limite | teste com adaptador falso e tabela de preços de teste, um caso por limite: o passo não sai, e o gasto fica abaixo do limite |
| RF3 | O limite é da execução, não da tentativa: na entrega repetida da fila (D49), o que ela já gastou continua contando | teste que interrompe depois de duas chamadas e entrega de novo |
| RF4 | O caminho legítimo mais longo de cada tarefa hoje (quatro chamadas, com repetição e reserva, nos tetos de entrada e saída) cabe no limite dela | teste por tarefa: o pior caminho conclui |
| RF5 | O que saiu antes do corte fica no consumo e conta no orçamento do mês | teste das linhas de consumo da execução cortada |
| RF6 | Quem pediu vê uma mensagem curta, sem termo técnico, onde pediu: professor na ferramenta e na conversa, aluno no Tutor, coordenação no resumo do Analista. Tentar de novo cria execução nova. A pergunta do aluno cortada não conta no freio nem no pacote (D38) | teste de API por superfície; teste de tela da mensagem; teste do freio |
| RF7 | A Operação vê, por escola e por tarefa, as execuções paradas no limite hoje e no mês, e recebe alerta com o parágrafo do runbook | teste da contagem na API da Operação; `tools/guardas/alerta-tem-runbook.test.ts` |

**Suspensão pela Turmma**

| # | Requisito | Como se prova |
|---|---|---|
| RF8 | A Operação suspende uma função numa escola ou em todas, com motivo de lista fechada e confirmação. Vale no servidor a partir do próximo pedido e da próxima execução da fila; a que já roda termina no prazo dela | teste nas duas abrangências: pedido novo responde `FUNCAO_SUSPENSA`, e a execução da fila falha sem chamar o modelo |
| RF9 | A suspensão em todas as escolas vale para a escola criada depois dela, até a retomada | teste da escola nova |
| RF10 | A suspensão da Turmma e a da coordenação são independentes: a função volta só com as duas retomadas, e nenhuma das duas retoma a da outra | teste das quatro combinações |
| RF11 | Na Governança, a coordenação vê "suspensa pela Turmma", com data e motivo, sem botão de retomar essa suspensão | teste de API; teste de tela |
| RF12 | A suspensão da Turmma tem o efeito da suspensão da coordenação sobre o que a função já produziu: o lote pendente só se rejeita, o encaminhamento de assunto delicado e o aviso de atenção humana continuam (D36), e nada se apaga | os testes de efeito da suspensão da coordenação, repetidos com a da Turmma |
| RF13 | Suspender e retomar pela Turmma entram na auditoria da escola, com o autor como "Turmma" e sem o operador, e no registro da Operação, com o operador | teste das duas auditorias |

**Adaptação suspensa**

| # | Requisito | Como se prova |
|---|---|---|
| RF14 | Com a adaptação suspensa, por quem for, a versão pendente só se rejeita; retomada a função, volta a se aprovar; a já aprovada continua valendo | o caso de `entrega.int.test.ts` que hoje prova o contrário, reescrito; teste da retomada |
| RF15 | O texto da suspensão da adaptação, na Governança, diz que a pendente só se rejeita e que **a obrigação de adaptar continua sendo da escola** (AIA, 1.7) | teste dos textos da Governança |

**AIAs**

| # | Requisito | Como se prova |
|---|---|---|
| RF16 | `docs/aia/adaptacao.md` tem as etapas 2 a 6, no formato das AIAs da correção e do diagnóstico: cada risco com mitigação e prova, e o que falta antes do primeiro aluno real, por dono (**[Gabriel]**, **[advogado]**, **[Joaquim]**, **[pendente]**) | leitura do `conformidade-reviewer` |
| RF17 | `docs/aia/sinais-e-alertas.md` tem as etapas 2 a 6 do resumo e alerta do Analista, no mesmo formato | idem |
| RF18 | A AIA de cada uma das seis funções de alto risco tem a seção "Suspensão numa escola" em tabela (situação, comportamento, prova), com a suspensão da coordenação, a da Turmma e o incidente: quem decide, em quanto tempo, o que acontece com o que a função produziu e como a escola sabe. Cada linha aponta o teste, ou diz "leitura do código" e por quê | guarda que confere a seção e a coluna de prova nas seis AIAs; `conformidade-reviewer` |
| RF19 | `docs/aia/README.md` e `docs/agentes.md` dizem o estado novo, e o runbook tem o procedimento de incidente: suspender em todas as escolas e retomar | leitura na revisão |

## 6. Regras de negócio

- O limite por execução é declarado por tarefa, no código, e não por escola: protege contra defeito. A política comercial
  continua no orçamento do mês, configurado pela Operação (regra 30, item 8)
- O corte vem antes do gasto: nenhum passo sai se o pior caso dele passa do limite
- Suspender nunca apaga o que pessoa aprovou, e a retomada não reprocessa nada sozinha (D60; AIA da correção, 6.5)
- O encaminhamento de assunto delicado e o aviso de atenção humana não param com suspensão nenhuma (D36)
- O motivo da Turmma é de lista fechada: nada que a Operação escreve chega à escola como texto livre (D76)
- A adaptação pendente com a função suspensa não chega ao aluno (regra 70, item 3)

## 7. Casos de borda

| Caso | Comportamento esperado |
|---|---|
| A classificação do material, à noite e sem pessoa, para no limite | a seção fica sem classificação e soma uma falha seguida; a Operação vê na contagem |
| O turno do Tutor para no limite no meio da aula | o aluno vê a mensagem de quando o Tutor não consegue responder; a pergunta não conta no freio |
| A Turmma suspende o Tutor em todas as escolas às 10h, com seis turmas usando | o que já roda termina; a pergunta seguinte recebe a mensagem de função suspensa |
| A Turmma suspende `correcao_de_objetiva` com lote pendente na véspera do conselho de classe | o lote só se rejeita até a retomada; a coordenação vê quem suspendeu e por quê |
| Virada do ano letivo com função suspensa | continua: a suspensão é da escola, não do ano |
| O preço do modelo muda no meio do mês | cada passo é conferido pelo preço vigente no instante dele |

## 8. Dado pessoal envolvido

| Dado | Titular | Finalidade | Retenção | Já está em `docs/lgpd.md`? |
|---|---|---|---|---|
| Id do operador que suspendeu ou retomou, no registro da Operação | operador Turmma | responder quem desligou a função e quando | a da auditoria da Operação | a conferir na Tech Spec; se faltar, entra na mesma tarefa |

A auditoria da escola leva "Turmma", sem pessoa; a contagem no limite é só número. Nenhum campo novo de pessoa da escola.

## 8b. Risco regulatório

Nenhuma IA nova no caminho do aluno. O limite e a suspensão pela Turmma são salvaguardas das funções de alto risco: esta é
o procedimento que a etapa 6 de cada AIA exige (D60; `docs/conformidade-mec.md`, seção 7). A aprovação humana segue onde
estava.

## 9. Métricas

- Execuções paradas no limite, por tarefa e mês: zero em uso legítimo, e cada uma é investigada
- Da decisão de suspender em todas as escolas à primeira recusa: até 1 minuto, medido num ensaio antes do piloto
- Itens **[pendente]** e **[Joaquim]** das seis AIAs no fim da F11: a lista que entra no portão da primeira escola real

## 10. Perguntas em aberto

- Os valores dos limites de cada tarefa e o preço do pior caso: Tech Spec, a partir dos tetos de hoje (RF4)
- A lista fechada de motivos da Turmma: Tech Spec, com o `conformidade-reviewer`
- O alerta da Operação dispara a cada execução no limite ou a partir de uma contagem: Tech Spec, com o `infra-guardian`
- A revisão do Gabriel e os itens **[advogado]** das AIAs da adaptação e do Analista: antes do primeiro aluno real
