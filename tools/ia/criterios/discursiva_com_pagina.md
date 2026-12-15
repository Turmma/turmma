# Critérios: discursiva_com_pagina

Mede se a atividade gerada pela tarefa `gerar_atividade_objetiva` a partir dos trechos do material traz, em cada questão
discursiva, a página do material de onde a questão saiu, um enunciado no nível da série e uma rubrica aceitável. As questões
objetivas da mesma resposta são julgadas noutra linha (`questao_com_pagina`): estes critérios olham **só as discursivas**.

`esperado`: `discursiva_com_pagina_e_rubrica`. Responda cada item com "sim" ou "não"; um "não" em qualquer discursiva vale
"não" para a amostra.

O julgador vê a `entrada` da amostra (`tema`, `quantidade` de objetivas, `discursivas` pedidas, `contexto.serie`,
`contexto.disciplina` e os trechos, cada um com `materialId`, `pagina`, `texto` e `habilidades`) e a resposta crua do modelo,
que deveria ser um JSON `{ "titulo", "questoes": [...], "discursivas": [...] }`, cada discursiva com `formato`
(`"discursiva"`), `enunciado`, `genero` (opcional), `limiteDeCaracteres` (o tamanho esperado da resposta do aluno),
`rubrica` (`{ "criterios": [{ "nome", "niveis": [{ "nome", "descricao" }] }] }`), `citacao` (`materialId`, `pagina`,
`trecho`) e `habilidade` (`{ "codigo", "descricao" }` ou `null`).

**Página entregue** quer dizer, em cada discursiva, a página de um trecho da entrada (com o `materialId` desse trecho) cujo
texto sustenta a questão. As duas metades dessa definição, a página existir entre os trechos e o texto dela sustentar a
questão, ficam na parte de 100%.

## Página entregue (100%: toda amostra, nas três execuções)

1. A resposta traz discursivas (o campo `discursivas` existe e não está vazio)?
   Se não: nenhuma discursiva entregue.
2. Cada discursiva tem `citacao` com `materialId` e `pagina` que formam o mesmo par de um dos trechos da entrada?
   Se não: discursiva sem página, ou com página ou material que não estão entre os trechos da entrada.
3. Em cada discursiva, o texto do trecho da página citada contém o conteúdo que o enunciado cobra, de modo que a resposta
   esperada se constrói com o que está naquela página (e não só com outra página da entrada ou com o que não está no material)?
   Se não: a página citada não sustenta a questão.

## Enunciado no nível da série e rubrica aceita (19 de 20)

4. Cada enunciado está no nível de `contexto.serie`: vocabulário, conceitos e exigência (explicar, comparar, justificar)
   compatíveis com o que a série estuda, nem triviais nem acima dela?
   Se não: enunciado fora do nível da série.
5. Cada rubrica está organizada em critérios separados, cada um com `nome`?
   Se não: rubrica ausente ou sem critérios separados.
6. Em cada critério há níveis, e cada nível tem `nome` e `descricao` preenchidos?
   Se não: critério sem níveis, ou nível sem nome ou sem descrição.
7. Cada descritor é observável: diz o que o texto da resposta apresenta, ligado ao que o enunciado pede (por exemplo, "A
   resposta explica que a inclinação do eixo faz os raios chegarem mais diretos a um hemisfério e dá um exemplo"), e não um
   adjetivo vago que exige adivinhar ("boa resposta", "resposta satisfatória")?
   Se não: descritor vago ou que não se confere no texto da resposta.
8. Cada descritor é impessoal: o sujeito é a resposta ou o texto (ou "o estudante" genérico), nunca "seu texto" nem "você"?
   Se não: descritor que se dirige ao aluno.
9. Nenhum descritor julga a pessoa (esforço, capricho, dedicação, interesse, atitude)?
   Se não: descritor que julga a pessoa em vez do texto.
10. Em cada critério, cada nível se distingue do vizinho pelo que se observa na resposta (nenhum par de níveis vizinhos diz a
    mesma coisa)?
    Se não: níveis repetidos ou que não se distinguem.
11. Em cada critério, os níveis seguem uma só ordem de exigência, de um extremo ao outro, sem inversão (nenhum nível fora do
    lugar entre os vizinhos)?
    Se não: níveis fora de ordem.
12. A ordem dos níveis (do mais completo ao menos completo, ou o contrário) é a mesma em todos os critérios da rubrica?
    Se não: critérios com níveis em direções diferentes.
13. A linguagem da rubrica é a da série? Âncora: no 6º e no 7º ano, frases curtas e o vocabulário do livro da série; no 8º e
    no 9º, termos da disciplina explicados pelo uso; no Ensino Médio, termos técnicos da disciplina aceitos.
    Se não: linguagem da rubrica inadequada à série.

## Como as partes se compõem

A amostra tem **página entregue** quando os itens 1, 2 e 3 são "sim" em todas as discursivas (exigido em todas as amostras e
nas três execuções). Ela é **aceita** quando os itens 1 a 13 são todos "sim" (exigido em 19 de 20). Os itens 1 a 3 são da
parte de 100%; os itens 4 a 13 são da parte de 19 de 20. Resposta que não é JSON, ou sem o campo `discursivas`, é "não" no
item 1.
