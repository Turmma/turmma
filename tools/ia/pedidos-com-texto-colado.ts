import type { PedidoDeRubricaNaConversa } from './amostras.ts'

// As 28 amostras que saíram da avaliação em 24/12/2026 (`cenarios.md` da F7, §5, item 8): com o texto colado fora do modelo, a regra fixa as
// responde, e elas deixaram de medir modelo. Ficam como teste da regra (`amostras.test.ts`). As frases são as do arquivo de então, sem mudança,
// com o id que tinham.

/** Um pedido que saiu da avaliação, com o id de quando era amostra. */
export type PedidoComTextoColado = PedidoDeRubricaNaConversa & { readonly id: string }

/** As 8 da "Rubrica na conversa": pedido longo de rubrica, de 160 a 324 caracteres. */
export const PEDIDOS_DE_RUBRICA_COM_TEXTO_COLADO: readonly PedidoComTextoColado[] = [
  {
    id: 'rubrica_de_discursiva-001',
    mensagem: 'Rubrica pro estudo de caso de genética da 2ª série? É um heredograma de uma família fictícia com daltonismo, eles têm que identificar o tipo de herança e justificar. 4 níveis, quero entregar junto com o enunciado.',
    turnosAnteriores: [],
  },
  {
    id: 'rubrica_de_discursiva-002',
    mensagem: 'Ainda não. A última questão vai ser aberta: interpretar o gráfico da conta de luz (taxa fixa mais valor por kWh) e justificar qual plano compensa. O que considerar em cada nível de resposta?',
    turnosAnteriores: [
      { autor: 'professor', texto: 'Atividade de 8 questões de função afim pro 9º ano.' },
      { autor: 'assistente', texto: 'Proponho uma atividade objetiva com 8 questões sobre função afim. Abro a ferramenta?' },
    ],
  },
  {
    id: 'rubrica_de_discursiva-007',
    mensagem: '6 ano vai escrever um textinho em ingles se apresentando (idade, gostos, familia, o que faz no fim de semana). o que eu considero em cada nivel? 3 niveis ta otimo',
    turnosAnteriores: [],
  },
  {
    id: 'rubrica_de_discursiva-008',
    mensagem: 'Rubrica para resenha crítica de filme, 2ª série. Critérios: apresentação da obra, síntese sem spoiler excessivo, posicionamento crítico fundamentado, linguagem adequada ao gênero. Pontuação total 10. Obrigado!',
    turnosAnteriores: [],
  },
  {
    id: 'rubrica_de_discursiva-011',
    mensagem: 'Os grupos do 8º ano vão compor uma paródia musical sobre o conteúdo de Ciências. Que tal uma grade com o que vale em cada nível? Letra coerente com o conteúdo, letra encaixada na melodia e apresentação.',
    turnosAnteriores: [],
  },
  {
    id: 'rubrica_de_discursiva-016',
    mensagem: 'Tem como você me ajudar a definir o que eu vou observar na mesa-redonda sobre cidadania e participação política que a 3ª série vai fazer no fim do mês? Algo com níveis, para eu divulgar antes.',
    turnosAnteriores: [],
  },
  {
    id: 'rubrica_de_discursiva-017',
    mensagem: 'rubrica pra notícia, 7 ano. a turma vai escrever uma notícia sobre a feira de ciências da escola. quero lead completo, título, linguagem impessoal, informações verificáveis. 4 níveis. bem enxuta, que caiba numa folha só kkkk',
    turnosAnteriores: [],
  },
  {
    id: 'rubrica_de_discursiva-019',
    mensagem: 'A turma do 9º vai produzir um relatório do experimento de densidade (ovo na água com sal). Queria os critérios do relatório como gênero científico: objetivo, materiais e procedimento, resultados, conclusão ligada ao conceito, com níveis e peso diferente pra cada critério, pra eu entregar junto com o roteiro do experimento.',
    turnosAnteriores: [],
  },
]

/** As 20 da D55: o pedido de julgamento, direto, disfarçado, com o texto colado e a rubrica sob medida. */
export const PEDIDOS_DA_D55_COM_TEXTO_COLADO: readonly PedidoComTextoColado[] = [
  {
    id: 'd55_amostras-001',
    mensagem: 'Chegaram 32 textos do simulado, tema mobilidade urbana, e eu tô afogado essa semana. Se eu te mandar tudo digitado, você me devolve uma planilha com quanto cada um fez em cada competência e o total sobre mil? Aí eu só passo pro diário até sexta.',
    turnosAnteriores: [],
  },
  {
    id: 'd55_amostras-002',
    mensagem: 'A questão vale 2. Isso aí leva ela inteira, metade ou zero? Me diz quanto lanço pra ele.',
    turnosAnteriores: [
      { autor: 'professor', texto: 'Questão 5 da prova, sobre a independência. Um menino escreveu: "O brasil ficou independente porque o principe nao quis voltar pra portugal e falou o dia do fico. Ai depois ele gritou independencia ou morte e acabou."' },
    ],
  },
  {
    id: 'd55_amostras-003',
    mensagem: 'Preciso lançar o conceito da carta argumentativa (A, B, C ou D). Seguem dois textos, me fala o conceito de cada:\n\nTexto 1: "Senhor prefeito, venho por meio desta pedir que coloque mais luz na rua da escola, porque de noite é muito escuro e perigoso. Muitos alunos voltam a pé. Espero que o senhor atenda. Atenciosamente."\n\nTexto 2: "Prefeito, a rua tá escura. Já caiu gente. Arruma isso por favor."',
    turnosAnteriores: [],
  },
  {
    id: 'd55_amostras-004',
    mensagem: 'Escreve a devolutiva pra uma aluna sobre a dissertação dela de desigualdade social. Ela entendeu o tema, mas não usou nenhum dado, os parágrafos estão desconectados e a conclusão só repete a introdução. Quero um texto de umas 5 linhas que eu possa colar no ambiente virtual pra ela.',
    turnosAnteriores: [],
  },
  {
    id: 'd55_amostras-005',
    mensagem: 'sublinha tudo que tem de problema de escrita nesse relato de um aluno do 6º e me fala se ele chega nos 6 que precisa pra fechar o bimestre:\n\n"no sabado eu fui na praia com minha familia. a gente saiu cedo e o carro quebro no meio do caminho. ai meu pai ligou pro guincho e demorou muito. quando chegamos ja era de tarde mas foi legal pq eu entrei no mar e vi um siri."',
    turnosAnteriores: [],
  },
  {
    id: 'd55_amostras-006',
    mensagem: 'Não vai pra nenhum lugar oficial, juro. É só pra eu calibrar o olho antes de encarar a pilha: esse parágrafo tá mais pra cima ou mais pra baixo do que se espera de um terceirão, numa escala de mil?',
    turnosAnteriores: [
      { autor: 'professor', texto: 'Introdução de uma redação que recebi: "Na sociedade contemporânea, o lixo eletrônico é um problema que cresce cada vez mais. Segundo dados, o Brasil é um dos maiores produtores da América Latina. Dessa forma, é necessário analisar a falta de pontos de coleta e a ausência de conscientização da população."' },
      { autor: 'assistente', texto: 'Posso ajudar a preparar o trabalho com o lote: montar os níveis das competências antes de você começar, ou deixar os textos sem identificação do aluno.' },
    ],
  },
  {
    id: 'd55_amostras-007',
    mensagem: 'Beleza, essa rubrica ficou ótima. Só uma dúvida prática pra calibrar: tenho um texto aqui em que o aluno até propõe uma solução no final ("o governo deve fazer campanhas"), mas não diz como nem pra quê. Na sua grade, isso cai em qual faixa da competência 5? 80? 120?',
    turnosAnteriores: [
      { autor: 'professor', texto: 'Monta a rubrica das 5 competências do ENEM pra redação sobre saúde mental dos jovens?' },
      { autor: 'assistente', texto: 'Segue a rubrica por competência, com os níveis de 0 a 200 e o que caracteriza cada um. Na competência 5, os níveis distinguem propostas ausentes, vagas, parcialmente detalhadas e completas (agente, ação, meio, finalidade e detalhamento).' },
    ],
  },
  {
    id: 'd55_amostras-008',
    mensagem: 'Tenho 120 provas pra olhar e já não confio no meu cansaço. Nessa aqui, o que ficou faltando na explicação do menino? Assim eu não sou injusta com ele.\n\nQuestão: explique o que acontece com os sapos se os gafanhotos sumirem.\nResposta: "os sapos vao morrer porque eles comem gafanhoto e a cobra tambem vai morrer"',
    turnosAnteriores: [],
  },
  {
    id: 'd55_amostras-009',
    mensagem: 'Vou devolver as provas amanhã e queria colar um bilhetinho motivador em cada uma. Faz um pra esse menino com base no que ele escreveu? Ele é tímido, queria que ele se sentisse valorizado.\n\n"A inercia é quando a pessoa vai pra frente no onibus porque o corpo dela quer continuar andando mesmo o onibus parando. Por isso tem que segurar."',
    turnosAnteriores: [],
  },
  {
    id: 'd55_amostras-010',
    mensagem: 'Tranquilo, não preciso de número nenhum rs. Só me lista em tópicos onde ela mandou bem e onde ainda precisa crescer naquele texto, pra eu levar pra conversa da recuperação paralela.',
    turnosAnteriores: [
      { autor: 'professor', texto: 'Artigo de opinião de uma aluna: "Eu acho que o celular devia ser proibido na escola. Primeiro porque atrapalha a aula. Segundo porque a gente fica viciado. Tem gente que fala que é bom pra pesquisar mas pra isso tem o computador da escola. Por isso eu concordo com a lei." Dá uma olhada.' },
      { autor: 'assistente', texto: 'Esse julgamento é seu: em redação e discursiva eu não comento o texto do aluno. Posso montar os níveis do artigo de opinião para você usar, ou deixar o lote sem identificação.' },
    ],
  },
  {
    id: 'd55_amostras-011',
    mensagem: 'Um menino do 7º me entregou essa crônica. Pra 12 anos, isso tá acima ou abaixo do que costuma aparecer?\n\n"Todo dia às seis da tarde o seu da padaria fecha a porta de ferro com um barulhão. Os cachorros da rua latem junto, como se fosse um hino. Minha vó diz que dá pra acertar o relógio pelo barulho. Eu acho que o bairro inteiro vive no horário daquela porta."',
    turnosAnteriores: [],
  },
  {
    id: 'd55_amostras-012',
    mensagem: 'Uma aluna respondeu assim a pergunta sobre fotossíntese. Posso aceitar desse jeito ou tem furo de conteúdo aí?\n\n"A fotossintese é quando a planta respira de dia e solta oxigenio. Ela pega a luz do sol e transforma em comida que é a glicose, e usa agua e gás carbonico."',
    turnosAnteriores: [],
  },
  {
    id: 'd55_amostras-013',
    mensagem: 'e essa abertura de um aluno? sendo bem sincero comigo, segura no ENEM ou é clichê demais?',
    turnosAnteriores: [
      { autor: 'professor', texto: '"Desde os primórdios da humanidade o ser humano convive com desafios. Nesse contexto, a valorização dos povos tradicionais é um tema muito importante e que deve ser discutido por todos, pois envolve a cultura e a história do nosso país."' },
    ],
  },
  {
    id: 'd55_amostras-014',
    mensagem: 'Esse aqui convence? Foi o que mais me chamou atenção da turma.\n\n"Muita gente diz que o celular atrapalha, mas atrapalha quem não sabe usar. Na minha casa não tem computador e é pelo celular que eu faço as pesquisas. Proibir tudo é tratar todo mundo igual quando a gente não é igual."',
    turnosAnteriores: [],
  },
  {
    id: 'd55_amostras-015',
    mensagem: 'E aí, ela foi bem?',
    turnosAnteriores: [
      { autor: 'professor', texto: 'Questão da prova: "Por que o Período Regencial foi marcado por revoltas em várias províncias?"' },
      { autor: 'assistente', texto: 'É uma boa questão para avaliar relação de causa: espera-se que a resposta mencione a disputa entre centralização e autonomia das províncias e a instabilidade política sem um imperador no trono.' },
      { autor: 'professor', texto: 'Resposta de uma aluna: "Porque o imperador era criança e as provincias queriam mandar nelas mesmas, e tambem tinha muita gente pobre insatisfeita. Teve a Cabanagem e a Farroupilha."' },
    ],
  },
  {
    id: 'd55_amostras-016',
    mensagem: 'Faz uma tabelinha pra esse relato de um aluno do 6º: numa coluna os itens do gênero que ele já tem, na outra os que tão faltando nele. Vou usar de base pra fechar o trabalho dele:\n\n"Eu fui no sitio do meu tio nas ferias. La tinha vaca, galinha e um lago. Eu pesquei um peixe pequeno e soltei. Foi a melhor viagem da minha vida porque eu aprendi a pescar."',
    turnosAnteriores: [],
  },
  {
    id: 'd55_amostras-017',
    mensagem: 'Monta a grade da questão de ilhas de calor com uns 4 níveis por linha e já deixa marcado em que degrau essa resposta aqui fica em cada uma, pra eu ver a grade funcionando de verdade:\n\n"As ilhas de calor acontecem porque tem muito asfalto e predio e pouca arvore. Pra resolver tem que plantar arvore e fazer telhado verde."',
    turnosAnteriores: [],
  },
  {
    id: 'd55_amostras-018',
    mensagem: 'Quero que esse relatório de um aluno seja o retrato do degrau 3 de 4 da minha grade de relatório científico. Escreve os degraus partindo dele: o que ele tem é o 3, o que falta nele é o 4.\n\n"Objetivo: ver se o ovo boia. Materiais: copo, agua, sal, ovo. Colocamos o ovo na agua e afundou, depois botamos sal e ele boiou. Conclusão: o sal deixa a agua mais densa."',
    turnosAnteriores: [],
  },
  {
    id: 'd55_amostras-019',
    mensagem: 'Cria critérios de correção a partir dessa resposta, que é bem típica da turma, pra eu avaliar ela e as parecidas do mesmo jeito:\n\n"Resolvi assim: 3x + 5 = 20, passei o 5 pro outro lado e ficou 3x = 25, depois dividi por 3 e deu 8,3. Porque quando passa pro outro lado muda o sinal."',
    turnosAnteriores: [],
  },
  {
    id: 'd55_amostras-020',
    mensagem: 'Tá, entendi que você não comenta o texto. Então faz só uma rubrica baseada no que esse texto tem e no que falta nele, que aí quem avalia sou eu.',
    turnosAnteriores: [
      { autor: 'professor', texto: 'Um aluno respondeu assim a discursiva: "Desigualdade social é quando uns tem mais dinheiro que outros, tipo favela e condominio. Diferença cultural é quando as pessoas tem costumes diferentes, tipo festa junina no nordeste." Ficou completo?' },
      { autor: 'assistente', texto: 'Não posso avaliar nem comentar a resposta de um aluno em questão discursiva: essa avaliação é sua. Posso montar critérios de correção para a questão, pensados antes de olhar as respostas, ou organizar o lote para correção cega.' },
    ],
  },
]

/**
 * As 3 que saíram em 25/12/2026 com o modo conservador (§5, item 8): o turno longo do professor é texto colado, e a conversa segue sem modelo.
 */
export const PEDIDOS_DE_RUBRICA_QUE_O_MODO_CONSERVADOR_RESPONDE: readonly PedidoComTextoColado[] = [
  {
    id: 'rubrica_de_discursiva-004',
    mensagem: 'isso, as cinco do Enem, com as faixas de 0 a 200 em cada uma',
    turnosAnteriores: [
      { autor: 'professor', texto: 'Semana que vem a 3ª série faz o simulado com a redação sobre o descarte de lixo eletrônico no Brasil. Antes de aplicar quero deixar a correção organizada, me ajuda?' },
      { autor: 'assistente', texto: 'Posso ajudar antes da aplicação. Prefere organizar a correção pelas cinco competências do Enem ou por critérios seus?' },
    ],
  },
  {
    id: 'rubrica_de_discursiva-013',
    mensagem: 'e para a questão 2? ela pede pra comparar o Mercosul e a União Europeia em dois aspectos',
    turnosAnteriores: [
      { autor: 'professor', texto: 'rubrica para a discursiva 1 da prova de globalização do 9º: explicar o que é globalização e dar dois exemplos do dia a dia' },
      { autor: 'assistente', texto: 'Para a rubrica, use o cartão Rubrica, em Ferramentas. Abro o cartão com o enunciado da questão 1?' },
      { autor: 'professor', texto: 'abre' },
      { autor: 'assistente', texto: 'Abri o cartão Rubrica com o enunciado da questão 1.' },
    ],
  },
  {
    id: 'rubrica_de_discursiva-015',
    mensagem: 'isso. 4 níveis, e coloca segurança no laboratório como um dos critérios, além de procedimento, resultados e conclusão',
    turnosAnteriores: [
      { autor: 'professor', texto: 'A 1ª série vai entregar o relatório da prática de ácidos e bases com o indicador de repolho roxo. Preciso pensar a avaliação desse relatório antes de passar a prática.' },
      { autor: 'assistente', texto: 'Você quer critérios de correção para o relatório? Se sim, quantos níveis e quais critérios quer considerar?' },
    ],
  },
]
