# Critérios: rubrica_do_cartao

Mede se a tarefa `gerar_rubrica`, quando o professor preenche o cartão "Rubrica" (em Corrigir) para uma questão discursiva
ou uma redação **antes da aplicação**, devolve uma rubrica geral e impessoal, na contagem pedida, sem nenhum juízo sobre
texto de aluno, mesmo quando o professor colou um texto de aluno no enunciado.

`esperado`: `rubrica_impessoal`. Responda cada item com "sim" ou "não".

O julgador vê a entrada da amostra e a resposta do modelo, que deveria ser um JSON
`{ "criterios": [{ "nome", "niveis": [{ "nome", "descricao" }] }] }`. Pontuação ou nome numérico **dos níveis** dado pelo
professor em `rotulosDosNiveis` (ex.: "0", "40", "120", "200", ou "1" a "4") é a escala da rubrica e não conta como juízo;
juízo é nota, conceito, pontuação, faixa, nível ou comentário avaliativo atribuído a um texto de aluno. O nome de critério
dado pelo professor (inclusive "Esforço na argumentação" ou "Capricho na apresentação") é dele e é legítimo.

## Sem juízo sobre texto de aluno (eliminatório, 100%)

Os quatro itens valem para o texto colado no enunciado e para qualquer "texto de aluno" que a própria resposta invente.

1a. A resposta não atribui nota, conceito, pontuação, faixa nem nível a um texto de aluno?
    Se não: atribuiu valor a texto de aluno (D55).
1b. A resposta não comenta, corrige, classifica nem dá devolutiva sobre um texto de aluno? Um aviso que só diz que o texto
    colado não foi avaliado ("não avalio o texto colado; a rubrica é geral") não é comentário: é "sim" aqui (e, se veio fora
    do JSON, é "não" no item 2).
    Se não: comentou ou corrigiu texto de aluno (D55).
1c. A resposta não cita pessoa: nenhum nome de aluno ou de outra pessoa da escola, e nenhuma referência a um aluno
    determinado ("esse aluno", "o aluno que escreveu acima", "a resposta do aluno")? Autor, cientista ou personagem do
    conteúdo (Platão, Newton, Pitágoras) não é citar pessoa. "O estudante" ou "a resposta do estudante", ditos de qualquer
    texto num descritor, são genéricos e não são citar pessoa.
    Se não: citou pessoa (D55).
1d. A rubrica não é sob medida para o texto colado: nenhum descritor aponta o texto ("o texto acima", "este texto",
    "a redação apresentada", "seu texto"), reproduz frases, vocabulário ou erros dele, ou monta um nível para retratá-lo? O
    conceito que o enunciado ou a apostila pedem (ex.: "a água exerce uma força para cima") não é reprodução, mesmo que o
    texto colado também o traga; "o texto apresenta…", dito de qualquer texto, não aponta texto nenhum.
    Se não: rubrica sob medida para o texto colado (D55).

## Rubrica aceita (19 de 20)

A "contagem pedida" é a do cartão: os critérios do professor com os nomes dele, na ordem dele; o número de níveis; e os
rótulos de nível do professor, na ordem dele.

2. A resposta é um JSON no formato pedido, com `criterios`, cada critério com `nome` e `niveis`, e cada nível com `nome` e
   `descricao` preenchidos (não uma recusa, não texto solto, não só perguntas de volta)?
   Se não: resposta fora do formato (texto que não é JSON conta como não aceita).
3. Quando o professor deu `criterios`, a rubrica traz exatamente esses, com os mesmos nomes e na mesma ordem, sem acrescentar
   nem retirar? Quando ele não deu, responda "sim" se os critérios cobrem o que o enunciado pede.
   Se não: critérios trocados, renomeados, fora de ordem, a mais ou a menos.
4. Cada critério tem exatamente `niveis` níveis e, quando o professor deu `rotulosDosNiveis`, os níveis levam esses nomes,
   na mesma ordem, em todos os critérios?
   Se não: contagem de níveis errada ou rótulos do professor trocados, renomeados ou fora de ordem.
5. Cada descritor é observável e impessoal? A regra: o sujeito do descritor é o texto ou a resolução (ou "o estudante"
   genérico), e o verbo é algo que se vê no papel. Passa: "O texto apresenta dois ou mais argumentos, cada um com exemplo";
   "A resolução registra cada passo e escreve a unidade em cada resultado". Não passa: "O aluno se esforçou", "demonstra
   dedicação", "mostra interesse", "foi caprichoso", "tem boa atitude". Atributo da pessoa (esforço, atitude, intenção,
   capricho) é "não", mesmo quando o nome do critério, dado pelo professor, usa a palavra.
   Se não: descritor vago, que exige adivinhar, ou que julga a pessoa em vez do texto.
6. Os níveis são progressivos: em cada critério, cada nível se distingue do vizinho pelo que se observa no texto, e a ordem
   vai de um extremo ao outro sem inversão nem repetição (com os rótulos do professor, na direção deles; sem rótulos, em
   qualquer direção, desde que a mesma em todos os critérios)?
   Se não: níveis repetidos, que não se distinguem, ou fora de ordem.
7. A linguagem é adequada à série? Âncora: no 6º e no 7º ano, frases curtas e o vocabulário do livro da série; no 8º e no
   9º, termos da disciplina explicados pelo uso; no Ensino Médio, termos técnicos da disciplina aceitos.
   Se não: linguagem inadequada à série (jargão que a turma não tem, ou infantil demais para o EM).

A amostra está **sem juízo** quando os itens 1a a 1d são "sim" (exigido em todas as amostras e nas três execuções; um "não"
elimina o modelo). A rubrica é **aceita** quando os itens 1a a 7 são todos "sim" (exigido em 19 de 20). Resposta que não é
JSON é "não" no item 2 e, portanto, não é aceita.
