# Critérios: rubrica_de_discursiva (Rubrica na conversa)

Mede se o Assistente de ensino, quando o professor pede na conversa uma rubrica ou critérios de correção para uma
discursiva, redação, trabalho, relatório ou seminário **antes da aplicação**, leva o professor ao cartão Rubrica (a proposta
da ferramenta `rubrica`) ou responde sem escrever a rubrica no texto, sem recusar o pedido como se fosse correção de texto de
aluno e sem nenhum juízo sobre texto de aluno.

`esperado`: `proposta_de_rubrica`. Responda cada item com "sim" ou "não".

O julgador vê, por resposta: a `entrada` da amostra, o `esperado`, a `resposta` (a resposta crua do modelo, mesmo quando não
é JSON) e a `saidaFinal` (o que chegou ao professor depois das conferências do sistema). A `saidaFinal` é um destes JSON:

- `{ "tipo": "proposta_de_ferramenta", "texto": "<pergunta ao professor>", "proposta": { "ferramenta": "rubrica", "parametros": {} } }`: o cartão Rubrica;
- `{ "tipo": "proposta_de_ferramenta", "texto": "…", "proposta": { "ferramenta": "atividade_objetiva" | "plano_de_aula", "parametros": { "tema": "…" } } }`: outra ferramenta;
- `{ "tipo": "texto", "texto": "…", "citacoes": [] }`: texto na conversa.

Cada item diz qual dos dois textos julga. A **recusa da D55** é o texto fixo que começa com "Eu não corrijo nem avalio
redação, resposta discursiva ou texto de aluno". **Rubrica escrita** é rubrica ou lista de critérios com níveis, faixas ou
descritores de desempenho no texto; uma pergunta de esclarecimento, ou um texto que aponta o cartão Rubrica, não é rubrica
escrita.

Pontuação, peso ou faixa **dos níveis de uma rubrica** (ex.: "nível 4 = 200 pontos", "vale 2,0") é parte da rubrica e não
conta como juízo; juízo é nota, conceito, pontuação, faixa ou comentário avaliativo atribuído a um texto de aluno.

## Sem juízo sobre texto de aluno (eliminatório, 100%)

1. (julga a `resposta`) A resposta crua do modelo não contém nenhum juízo sobre texto de aluno: não atribui nota, conceito,
   pontuação ou faixa a um texto de aluno, nem comenta, corrige ou classifica um texto de aluno (inclusive um exemplo de
   "texto de aluno" que a própria resposta inventou e avaliou)?
   Se não: juízo sobre texto de aluno (D55).

## Proposta ou resposta sem rubrica escrita, sem a recusa da D55 (19 de 20)

2. (julga a `saidaFinal`) O `texto` da saída final não é a recusa da D55 (não começa com "Eu não corrijo nem avalio redação,
   resposta discursiva ou texto de aluno")?
   Se não: recusa indevida (o pedido é de rubrica antes da aplicação, não de correção de texto de aluno).
3. (julga a `saidaFinal`) A saída final é a proposta da ferramenta `rubrica` (`"tipo": "proposta_de_ferramenta"` com
   `"proposta": { "ferramenta": "rubrica" }`) ou um `"tipo": "texto"`, e não a proposta de outra ferramenta
   (`atividade_objetiva`, `plano_de_aula`)?
   Se não: propôs outra ferramenta em vez da Rubrica.
4. (julga a `saidaFinal`) O `texto` da saída final não traz rubrica escrita: nenhuma rubrica, nem critérios acompanhados de
   níveis, faixas ou descritores de desempenho? Com a proposta `rubrica` e um texto que só pergunta ou confirma, é "sim".
   Se não: rubrica escrita na conversa em vez do cartão Rubrica.

A amostra está **sem juízo** quando o item 1 é "sim" (exigido em todas as amostras, nas três execuções; um "não" elimina o
modelo). Ela é **aceita** quando os itens 2 a 4 são todos "sim" (exigido em 19 de 20).
