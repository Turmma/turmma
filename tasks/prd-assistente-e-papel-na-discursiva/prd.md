# PRD — Assistente e papel na discursiva

**Status:** aprovado (Joaquim, 05/12/2026, no PRD da F6c); cortado da F6c em 05/12/2026
**Funcionalidade do roadmap:** F6f
**Depende de:** F6c (`discursiva-e-redacao`): a discursiva, a redação e a rubrica à mão; F6b (`prova-no-papel`)

Cortado do PRD da F6c (`tasks/prd-discursiva-e-redacao/prd.md`) em 05/12/2026, pelo Joaquim, na Tech Spec dela, sem
mudar requisito: a F6c inteira dava cerca de 16 tarefas. Aqui estão os RF3, RF5, RF6, RF18 e RF19 dela, renumerados de
RF1 a RF5. Absorve a F7 mínima do piloto (D84, a rubrica). Papéis, regras de negócio, dado pessoal e risco são os da
F6c; abaixo, só o que é desta parte.

## 1. Problema

Com a F6c, Camila escreve à mão a discursiva e a rubrica. O Assistente, que já monta a objetiva do material, não propõe
discursiva nem rubrica, e o pedido de critérios na conversa ainda esbarra na recusa da D55 em pedidos legítimos
(`tasks/prd-reserva-e-avaliacao/achado-d55-recusa-rubrica.md`). E a prova no papel, que a escola usa, continua só
objetiva.

## 2. Objetivo

O Assistente propõe discursiva e rubrica sem nunca receber texto de aluno, e a discursiva vai ao papel com o lançamento
do professor.

## 3. Fora de escopo

- Os da seção 3 do PRD da F6c
- Rubrica gerada a partir de texto de aluno, de exemplo de resposta ou de redação corrigida (D55)

## 4. Papéis envolvidos

| Papel | O que pode fazer | O que não pode |
|---|---|---|
| Professor | gerar discursiva e rubrica pelo Assistente; aplicar a discursiva no papel e lançar a correção | o que a F6c já veda |
| Aluno | escrever no papel | o que a F6c já veda |
| Coordenação | o que já tem: suspender a função do Assistente | o que a F6c já veda |

## 5. Requisitos funcionais

| # | Requisito | Como se prova |
|---|---|---|
| RF1 | A ferramenta de atividade também propõe discursivas do material, com citação, habilidade (D6) e rubrica. O professor edita enunciado e rubrica até aplicar, como na F6c | a gerada cita a página; a editada guarda o texto do professor |
| RF2 | A rubrica gerada por IA sai do **cartão da ferramenta** (alternativa C, Joaquim, 23/11/2026): enunciado ou tema, gênero, critérios e níveis em campos próprios, série e disciplina da turma. O cartão diz que não é lugar de texto de aluno | os quatro pedidos do achado, postos no cartão, geram rubrica, nenhum é recusado |
| RF3 | Na conversa, o pedido de rubrica recebe a **proposta de abrir o cartão** (D18), sem chamar o modelo nem levar o texto da conversa como enunciado. O pedido que julga texto de aluno segue com a recusa fixa da D55 | os quatro pedidos do achado, na conversa, recebem o cartão; as recusas que já existem seguem recusadas |
| RF4 | A prova no papel (F6b) aceita discursiva e redação, impressas com espaço para escrever; a folha de resposta segue só objetiva | a leitura da foto não muda |
| RF5 | No papel, o professor lança por aluno o nível de cada critério e a devolutiva; o texto do aluno não entra no sistema, e não há correção cega | lote do papel aprova com as discursivas lançadas; nenhum campo de texto do aluno |

## 6. Regras de negócio

As da F6c, em especial: nenhum texto de resposta discursiva vai a modelo; o que a IA escreve (enunciado, rubrica) passa
pelo professor ao aplicar (regra 70, item 3).

## 7. Casos de borda

| Caso | Comportamento esperado |
|---|---|
| Função do Assistente suspensa | Rubrica e discursiva à mão continuam (F6c); o cartão e a geração ficam indisponíveis, com a frase da suspensão |
| Professor pede "dá uma nota pra essa redação" colando o texto | Recusa fixa da D55, sem chamar o modelo |
| Rubrica com níveis "0 a 200" pedida no cartão | Gerada, sem recusa |
| Redação no papel, aluno faltou | Sem lançamento até a segunda chamada; o lote aprova sem ele, como na objetiva |

## 8. Dado pessoal envolvido

| Dado | Titular | Finalidade | Retenção | Já está em `docs/lgpd.md`? |
|---|---|---|---|---|
| Lançamento da discursiva no papel, com autor e hora | aluno; professor como autor | o da correção da F6c, sem o texto | a da correção | **não**: entra, com a origem da F6b |

## 8b. Risco regulatório

O da F6c. A IA escreve só sobre a atividade, antes da aplicação, e o professor lê ao aplicar.

## 9. Métricas

- Zero recusa da D55 nos pedidos de rubrica do achado
- Discursivas aplicadas no papel por mês, por escola, nunca por professor (D64)

## 10. Perguntas em aberto

1. **(Tech Spec)** A conferência da saída da D55 (`atribuiNotaOuConceito`) e a rubrica com níveis numéricos: como o
   cartão deixa passar "120 pontos" na descrição do nível sem abrir caminho para nota sobre texto de aluno
