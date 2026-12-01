# PRD — Correção e atenção (F6d: a correção)

**Status:** aprovado (Joaquim, 23/11/2026); cortado em 01/12/2026
**Funcionalidade do roadmap:** F6d
**Depende de:** F6 (`avaliacao-e-correcao`)

Cortado do PRD da F6 em 23/11/2026, sem mudar requisito: a F6 dava 22 a 24 tarefas, e a prova online ficou nela. Aqui
estavam os RF11 a RF20 dela, renumerados de RF1 a RF10. Indicadores, destaques e piso da tela projetada: D88.

**Cortado de novo em 01/12/2026, pelo Joaquim, na Tech Spec, sem mudar requisito:** a F6d inteira dava 14 ou 15 tarefas.
Ficam aqui os destaques, o gabarito corrigido, a contestação e a AIA da correção (os RF1 a RF4 e o antigo RF10, agora
RF5). "Precisam de atenção", a ficha do aluno, a evolução, o piso de Hoje e a AIA do diagnóstico (os antigos RF5 a RF9 e a
outra metade do RF10) são a F6e, `atencao-na-turma` (`tasks/prd-atencao-na-turma/prd.md`).

## 1. Problema

O gabarito escrito pelo modelo, quando errado, corrige errado a turma inteira, e não tem conserto depois da aprovação. O
aluno que discorda da correção só lê "fale com quem dá a aula". E o destaque do lote que compara o aluno com os colegas
("errou o que a turma acertou") é o começo de um ranking (D88).

## 2. Objetivo

O gabarito errado tem conserto, com nova validação registrada. O aluno contesta a questão, e o professor responde.

## 3. Fora de escopo

- A prova online (F6); discursiva e redação (F6c); prova no papel (F6b); `Nota`, média e boletim (F17, D46)
- "Precisam de atenção", ficha do aluno, evolução e piso de Hoje (F6e)
- Anular uma questão, ou aceitar duas alternativas: o gabarito corrigido é sempre uma alternativa
- Recursos, Mural, Frequência e Ranking da turma (sem fase)

## 4. Papéis envolvidos

| Papel | O que pode fazer | O que não pode |
|---|---|---|
| Professor | corrigir gabarito, responder contestação, nas turmas e disciplinas dele | mudar resposta de aluno; aprovar sem abrir os destaques |
| Aluno | ver o resultado aprovado, contestar questão | ver colegas; escrever texto livre na contestação |
| Coordenação | o que já tem: suspender a função | ver contestação de um aluno (fora o arquivo do titular, §8) |

## 5. Requisitos funcionais

| # | Requisito | Como se prova |
|---|---|---|
| RF1 | Destaques do lote pela D88: em branco, fora do histórico (40 pontos), mesma alternativa repetida. Errar o que quase todos acertaram vira "questão que quase todos acertaram" no relatório por questão | aluno que erra só essas não é destacado |
| RF2 | O professor corrige o gabarito de uma questão já corrigida; a turma é recorrigida e o lote volta a "para revisar", com a mudança destacada; o diagnóstico anterior vale até a reaprovação, e o registro anterior fica | nada novo ao aluno antes da reaprovação; dois registros de validação; auditoria |
| RF3 | No resultado aprovado, o aluno contesta uma questão marcando a alternativa que acha certa, sem texto livre, uma vez por questão, no ano letivo da turma | a segunda é recusada; não há campo de texto do aluno |
| RF4 | O professor vê as contestações na atividade e no lote: aceita (leva ao RF2) ou recusa com justificativa, que o aluno lê. Corrigir o gabarito aceita as abertas da questão que marcaram a alternativa nova; as que marcaram outra seguem abertas, para a recusa | o aluno vê a decisão e a justificativa |
| RF5 | Rascunho das etapas 2 a 6 da AIA da correção de objetiva, com o que a F6, a F6b e esta fase construíram; o que depende de advogado fica marcado | etapas preenchidas ou marcadas; `conformidade-reviewer` |

## 6. Regras de negócio

- Sem `Nota`: aprova-se diagnóstico formativo, corrigido pela conta do gabarito (D46)
- O lote aprovado não muda sem nova validação registrada (D56)
- O gabarito corrigido vale para a questão da atividade **em toda turma em que ela foi aplicada**: cada uma é recorrigida e
  ganha o seu lote para revisar, e a aplicação seguinte já usa o gabarito corrigido (Joaquim, 01/12/2026)
- Tudo por escola e ano letivo, em turma e disciplina de vínculo confirmado

## 7. Casos de borda

| Caso | Comportamento esperado |
|---|---|
| Gabarito corrigido com contestações abertas na questão | As que marcaram a alternativa nova viram aceitas; as de outra alternativa seguem abertas, e o professor as responde; o lote volta a "para revisar" |
| Função de correção suspensa | Corrigir o gabarito não recorrige até a função voltar, como o encerrar de hoje |
| A atividade foi aplicada em outra turma, de outro professor | A tela lista as turmas antes de confirmar; cada uma ganha o seu lote para revisar |
| O professor rejeita o lote recorrigido | O aprovado anterior continua valendo, e a atividade oferece corrigir de novo |

## 8. Dado pessoal envolvido

| Dado | Titular | Finalidade | Retenção | Já está em `docs/lgpd.md`? |
|---|---|---|---|---|
| Resposta, tentativa e diagnóstico | aluno | correção e diagnóstico | a do mapa | sim |
| Contestação: questão, a alternativa que o aluno acha certa, decisão e justificativa do professor | aluno; professor como autor | revisão do resultado (LGPD, art. 20) | a do diagnóstico | **não**: entra |
| Gabarito corrigido: questão, alternativa, quem e quando | professor como autor | correção do que a IA escreveu | registro de decisão (vigência + 5 anos), como o lote | **não**: entra |

A justificativa é texto do professor ao aluno, sobre a questão; a tela avisa para não escrever sobre a pessoa.

**A contestação vai nas duas versões do arquivo do titular**, também na da coordenação (titular sem conta ativa), por
exceção declarada, a mesma razão do tempo adicional da F6 (LGPD, art. 18): a questão, a alternativa, a decisão, as datas e a
justificativa, sem quem decidiu (D85). Fora do arquivo, a coordenação não vê contestação (Joaquim, 01/12/2026).

## 8b. Risco regulatório

**Alto** (correção de objetiva). O gabarito e a habilidade escritos pela IA são corrigíveis depois (a habilidade, pela
classificação, desde a `classificacao-bncc`), e o gabarito é contestável pelo aluno, com nova validação registrada (D33,
D56). AIA: RF5.

## 9. Métricas

- Gabaritos corrigidos depois da aprovação e contestações aceitas: medem o gabarito do modelo (etapa 6 da AIA)

## 10. Perguntas respondidas (Joaquim, 01/12/2026, na Tech Spec)

1. Gabarito corrigido numa turma vale para a atividade em toda turma em que ela foi aplicada (§6)
2. A contestação tem um motivo só: "A resposta certa é outra", com a alternativa que o aluno acha certa (de A a D). A
   questão sem resposta certa, ou com duas, espera a anulação de questão, fora desta fase (`TODO.md`); "a leitura da minha
   folha errou" fica de fora, porque o professor não muda a resposta do aluno (§4). Na revisão da spec, o Joaquim trocou os
   três motivos da primeira resposta por este: dois deles não tinham desfecho
3. O limiar da "questão que quase todos acertaram": 90% dos corrigidos, com pelo menos 5 corrigidos (o do código da F6)
4. Corrigir o gabarito aceita só as contestações que marcaram a alternativa nova; as outras seguem abertas, para o
   professor responder (na revisão da spec)
