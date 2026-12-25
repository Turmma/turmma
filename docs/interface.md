# Interface — design, navegação e telas

> O mapa das telas por papel, o comportamento das peças que aparecem em todo lugar (chat,
> ferramenta, a fila "Esperando você", aprovação) **e o design visual**: direção, cor, tipografia,
> movimento, peças e a casca.
>
> As regras que limitam tudo aqui estão em `.claude/rules/50-frontend.md`: computador fraco
> de escola, responsiva até o celular sem depender dele (D51), quatro estados por tela, ação
> oficial que mostra o que vai acontecer.

Legenda: **decidido** vem de decisão registrada (`docs/decisoes.md`). *Proposta* é ponto de
partida para o PRD da funcionalidade, que pode mudar.

**Como este documento se organiza.** A **Parte A** (seções 1 a 7) é o mapa das telas por
papel. A numeração dela não muda, porque tarefas do F1 já citam as seções 1, 2, 3 e 6. A
**Parte B** (seções 8 a 12) é o design. A pele, a navegação e o padrão de página são os da **D80**
(12/10/2026), que revê a D72, a D73 e a D69: o sistema que o Gabriel desenhou em mockup de 04 a
07/10/2026. Desde 30/10/2026, com a X1 a X4 pousadas, o mockup é referência e não alvo (D80 revista): o que vale é
este documento. O produto chega a ele em quatro specs fora da sequência (`ROADMAP.md`): a **X1**
(`pele-e-casca`) troca a pele e a casca, com os itens e as telas de hoje; a **X2**, a **X3** e a
**X4** recompõem as telas da coordenação, do professor e do aluno. Cada seção diz o que já existe
e o que nasce em qual spec ou fase. O que falta decidir está na seção 7.

| Parte | Seção | O que tem |
|---|---|---|
| A | 1 a 5 | Áreas do professor, do aluno, da coordenação, da rede, da família e da operação |
| A | 6 | O que vale em toda tela |
| A | 7 | Em aberto |
| B | 8 | Direção de design: de onde vem, o que tomamos, o que não tomamos, os princípios e a régua |
| B | 9 | Fundamentos visuais: cor, tipografia, forma, ícones, movimento, marca, a onça, tom, tokens |
| B | 10 | Peças: as nossas, o catálogo da X1, o que é proibido, o orçamento |
| B | 11 | A casca, os tipos de página e as telas-chave |
| B | 12 | As telas do MVP de apresentação (A1 a A5) |

---

# Parte A — Navegação e telas

## 1. Área do professor

**Decidido** (D80, 12/10/2026, que revê a D73 e a D69), a partir do mockup de outubro do Gabriel:
quatro lugares, as conversas embaixo e o sino.

```
┌──────────────────────────┬────────────────────────────────────────────────────┐
│ ◉ Turmma               ⇤ │ Turmas                                   (sino: 3) │
│ [ CA  Colégio Aurora ⇅ ] │                                                    │
│                          │                                                    │
│ ▣ INÍCIO                 │                                                    │
│ ▣ TURMAS                 │           conteúdo do lugar selecionado            │
│ ▣ FERRAMENTAS            │                                                    │
│ ▣ CRIADOS                │                                                    │
│ ──────────────────────── │                                                    │
│ ✎ Nova conversa          │                                                    │
│ Hoje                     │                                                    │
│  Prova de estequiometr…  │                                                    │
│ ──────────────────────── │                                                    │
│ (CS) Camila Souza        │                                                    │
│ ⇥ Sair                   │                                                    │
└──────────────────────────┴────────────────────────────────────────────────────┘
```

O desenho desta casca, com medidas e peças, está na seção 11.1. Cada item abaixo diz o que já
existe e onde nasce o que falta: a **X1** troca a pele e a casca com os itens de hoje, e a **X3**
(`telas-do-professor`) traz os lugares.

- **Seletor de escola no topo**, para quem dá aula em mais de uma escola (regra 50, item 13).
  **Trocar de escola troca o token** para a nova escola ativa e descarta o cache da anterior
  inteiro; nenhuma lista junta turmas de duas escolas (regra 10; P30). Existe desde a A1; a X1 só
  troca a moldura
- **Início** é a caixa de pedido do **Assistente de ensino** (D32 revista), com contexto de turma e
  material. Tudo que existe em Ferramentas pode ser pedido por aqui. Existe desde a A2, com o
  rótulo "Nova conversa": a X1 troca o rótulo, no mesmo endereço, e a X3 recompõe a tela, com a
  saudação e os atalhos das ferramentas que existem
- **Turmas** (D69 revista) é a lista das turmas do professor e, dentro dela, a **turma aberta**, com três
  abas: **Hoje, Atividades e Alunos** (D80). A lista existe desde a A1 e a turma aberta, desde a A3; a X3
  (tarefas 9.0 a 13.0) recompôs as duas, e o que está construído é o da seção 1.7. Na turma aberta a
  professora vê o que o Tutor avisou, as atividades aplicadas e os alunos com os acertos de correção
  aprovada, e gera o acesso dos alunos pelo diálogo "Convidar alunos". O desempenho completo por habilidade
  nasce no F6, os sinais do Tutor em modo sala, no F10, e a comparação da série, no F12. Frequência,
  Ranking, Recursos e Mural não entram: continuam sem fase e sem decisão (seção 7). Na A1 a turma já existe
  para o professor ver os alunos e aprovar quem reivindicou o nome (D4, D71 revista)
- **Ferramentas** é o catálogo em quatro categorias (D74, seção 1.2), com os mesmos fluxos em
  formato de formulário para quem não quer conversar. Existe desde a A2; a X3 recompõe o catálogo
  e o formulário
- **Criados** é o que a professora já gerou, por turma, com o estado de cada coisa, e o documento
  aberto em folha (P13). O lugar existe desde a tarefa 5.0 da X3, com a lista e os filtros de tipo,
  turma e estado no endereço. Desde a 6.0 o documento abre como **folha**: o voltar "Voltar para
  Criados", o título, a linha de dados e as ações no alto; três abas no endereço (`?aba=`) —
  Conteúdo, Versões adaptadas (só com versão) e Na turma (só a atividade objetiva) —; e, no
  Conteúdo, a folha de 760 px sobre a `mesa` (sem mesa e sem borda abaixo de 768 px), com o
  interruptor "Gabarito" e a página de origem de cada questão. A assinatura da IA e a situação
  da versão adaptada ficam acima das abas. "Aplicar à turma" e "Encerrar a atividade" moram em
  Na turma, como atos à parte da aprovação da versão adaptada (regra 70, itens 3 e 6).
  **A habilidade de cada questão** (classificacao-bncc, 11.0; RF9) vem na folha como "Habilidade EM13CNT102: texto" com o
  **capítulo** da página que a questão cita ("Capítulo 3 · Reações químicas (Páginas 1 a 3)", ou "Páginas 4 a 6" no bloco de
  páginas; sem seção, nenhuma linha de capítulo), ou como "Sem habilidade". Ao lado, o botão **"Trocar"** (discreto; o leitor
  de tela ouve "Trocar a habilidade da questão N") abre o seletor da 8.0 dentro da linha, com **uma só escolha**: marcar uma
  habilidade troca na hora; "Deixar sem habilidade" tira a da questão; Esc ou "Cancelar" fecham só o seletor e devolvem o foco
  ao "Trocar". A lista traz **as habilidades do capítulo da questão primeiro** e as outras do recorte depois (a série da turma
  e o componente da disciplina); **com a classificação pela IA suspensa, a sugestão da IA não sobe**, só a corrigida pela
  coordenação. Disciplina sem componente: o seletor diz "Esta disciplina não tem componente da BNCC. A questão fica sem
  habilidade." e só "Deixar sem habilidade" vale. **Depois da aplicação, ou com versão adaptada, "Trocar" fica desligado** e a
  linha diz por quê ("Esta atividade já foi aplicada (ou tem versão adaptada). Gere a atividade de novo para mudar a
  habilidade."; na versão adaptada, que ela repete a da origem). As falhas: o `CONFLITO` diz o mesmo texto da aplicação e a
  leitura é refeita; o 429 diz "Muitas alterações seguidas. Tente de novo em N minutos."; o resto, "Não foi possível trocar a
  habilidade. Tente de novo". A troca muda só o artefato da professora, nunca a classificação do material, e o diagnóstico da
  atividade aplicada depois usa a habilidade trocada
- **Conversas**, embaixo dos lugares, lista as conversas do professor, agrupadas por data (hoje,
  ontem, 7 dias, mais antigas), cada uma no próprio endereço. A coordenação nunca vê (regra 70,
  item 8; P06). Desde o F7 (chat-e-ferramentas-professor) cada conversa abre em
  `/professor/conversa/<id>`, com as mensagens, as propostas, o pedido no ar e o cartão dela. A lista
  está na lateral e na gaveta, e em `/professor/conversas` pelo trilho (seção 11.1)
- **O sino "Esperando você"** fica no canto de cima da área de conteúdo e tomou o lugar de "Seu
  time": o que um agente deixa esperando o professor vira item de uma fila só, e o agente continua
  assinando o que fez (seção 1.3). **"Seu time" saiu da lateral na X3** (tarefa 2.0): o pé da
  lista do sino leva às duas telas que ele tinha, **"O que o Assistente fez"** e **"O que o Tutor
  viu"**, nos mesmos endereços de antes. Elas não são lugar da lateral, e o Tutor continua
  à vista do professor, pelo sino, de qualquer tela (regra 70, item 4)
- **O Calendário deixa de ser lugar** (D73 revista). Com a F2b, ele é a visão **Semana**
  de Turmas: aulas, avaliações, entregas e o que o Assistente concluiu, por escola e turma. Deriva
  da estrutura da escola: o professor não monta nem move aula (regra 60, item 8), e só a escola ativa aparece (D87)
- **Meu uso**, o espelho da D45, sai de Turmas e vai para a **conta do professor** (D69 revista): é
  dele primeiro, o que a coordenação vê dele é agregado, e o nominal só abre com auditoria. A tela
  diz isso em português comum. Nasce no F12; a conta já tem "Meus dados", do F3
- **A introdução** (X4, tarefa 10.0) abre na primeira entrada, em tela de foco: quatro passos, todos
  que se pulam, falados pelo Assistente de ensino (com a função e o selo "IA"): ele prepara e a
  professora aprova; só a resposta do Tutor chega ao aluno sem a aprovação dela; a IA não corrige
  redação nem discursiva; e usar ou não a ferramenta não gera número sobre ela. O último passo traz
  "Onde fica cada coisa", lida da navegação do papel. "Rever a introdução" fica no menu da pessoa,
  depois de "Meus dados"; revendo, nada é gravado e todo passo fecha
- **Lugar sem tela não aparece** (D73, que continua valendo). **Projetos** e **Fixados** só entram
  se o `descobrir` do P05 aceitar

### 1.1 Chat e ferramenta são o mesmo motor (D18)

O professor pode escolher a ferramenta no próprio chat: no menu **Ferramenta** da caixa de
pedido, que lê o mesmo catálogo da página (P17), ou digitando `/` (seção 11.5).

Quando ele **não escolheu** e o pedido corresponde a uma ferramenta, o chat pergunta antes
de gerar:

```
Camila:      monta uma prova de estequiometria pro 2ºB, dez questões

Assistente:  Posso fazer isso com a ferramenta Prova, ou só conversar.
             ┌─────────────────────────────┬─────────────────────────────┐
             │ ▦ Usar a ferramenta Prova   │ ◌ Só conversar              │
             │ Salva na biblioteca, liga   │ Respondo aqui, sem salvar   │
             │ ao 2ºB e cita a página.     │ nada.                       │
             └─────────────────────────────┴─────────────────────────────┘
```

As duas opções têm o mesmo peso, e nenhuma é a "certa" (D59). Depois da escolha, o cartão
encolhe para uma linha (P16).

Com o sim, a ferramenta aparece **como cartão dentro da conversa**, já preenchida com o que
foi entendido (turma 2ºB, tema estequiometria, dez questões). O professor ajusta os campos e
gera. O resultado é o mesmo artefato do formulário: salvo, ligado à turma, no calendário,
com a página de origem.

O cartão e o pedido no ar são **de uma conversa só** (F7): abrir outra não os leva junto, e voltar
os traz. O que sai do Início mora em `/professor/conversa`, a conversa que ainda não nasceu: o cartão
aberto por um atalho fica ali, e o pedido enviado passa ao endereço da conversa dele assim que a API
a devolve, sem entrada nova no histórico e sem tirar o foco da caixa. Se a professora já saiu dali ou
mandou outro pedido, o endereço não muda, e o pedido está na conversa que nasceu.

**A geração do cartão também é de uma conversa só** (F7). A mesma ferramenta gerando numa e aberta em outra mostra ali o
formulário; o "Gerando…" e o resultado ficam na conversa em que ela pediu, e a página Ferramentas tem a geração dela. O
cartão de uma conversa que já nasceu gera com o id dela; o de `/conversa` gera sem, e o resultado fica no cartão e em
Criados.

**Quando a API devolve a conversa do pedido com um cartão aberto em `/conversa`**, o cartão que ainda não mandou gerar
passa à conversa que nasceu sem ser montado de novo, com o que ela já digitou, e o que gerar dali em diante é dessa
conversa. O que já mandou gerar (gerando, com resultado ou com falha) **segura o endereço**: a tela não troca, o cartão e o
foco ficam onde estão, e no lugar do pedido e do "pensando" vem a linha "O pedido que você enviou abriu uma conversa, e a
resposta aparece nela." com **Abrir a conversa do pedido** (botão secundário, 44 px), sem assinatura de agente. A linha fica
enquanto o cartão estiver aberto, também com os campos de volta; um pedido novo ou outro cartão ali, em `/professor/conversa`,
e o apagar daquela conversa a tiram, e o que ela faz em outra conversa, não. O pedido enviado dali abre outra conversa e fecha
o cartão. Com o foco dentro do cartão, o que muda na conversa não a rola até o fim. Fechado o cartão, o endereço vira o da
conversa que nasceu, sem entrada nova no histórico, com o foco na caixa. Quem estava no Início volta por "Voltar ao pedido"
ao cartão, com a linha.

**O pedido que a API recusa por tamanho** não entra na conversa. Com a caixa vazia, o texto volta a ela, com a frase em
`role="alert"` na conversa. Se ela já escrevia outra coisa, fica na caixa o texto mais novo, e a frase da conversa é outra:
"O pedido anterior não foi enviado: passou de 600 caracteres. O que você escreveu depois continua na caixa." Enviar o texto
novo a tira. Se o texto novo também passa de 600, as duas frases ficam à vista, a da caixa e a da conversa. **Saindo da conversa
e voltando**, o recusado em que ela não mexeu volta à caixa, com a frase de sempre, quantas vezes for; depois de ela mudar o
texto ou usá-lo num cartão, não voltam nem ele nem a frase, e em `/professor/conversa` a recusa já mexida não conta como pedido:
quem volta vai ao Início, sem "Voltar ao pedido". Com a conversa aberta, nada disso some na primeira tecla. No Início, o
"Voltar ao pedido" sai já na primeira tecla no recusado, porque a conversa não teria o que mostrar; com um cartão aberto lá, ele
fica.

Quando a geração termina, a conversa é lida de novo e ganha **a linha do que foi criado**, assinada pelo Assistente:
"Criado em Criados: <título>", a ferramenta, o aviso "Feito pela IA: revise antes de usar com a turma." (o mesmo em todo
estado do artefato, que a linha não conhece) e **Abrir em Criados**, que leva à folha do artefato. Se ela não acompanha
mais a turma, ficam o título e a ferramenta, sem link, com
"Você não acompanha mais esta turma." (no ano encerrado, o ano, no lugar dessa frase). **Enquanto o cartão está aberto, a linha do que ele gerou fica logo depois
dele**, também quando ela volta a editar os campos; fechado o cartão, vai para o lugar dela na conversa. Assim o resultado não
sai da vista quando a geração termina, e a linha não puxa a rolagem. Para o leitor de tela, cada link diz o título ("Abrir em
Criados: <título>"). **A Adaptação fica de fora:** tem rota própria, não manda o id da conversa e não ganha linha nela.

Com "só conversar", o chat responde normalmente, sem artefato salvo, e continua citando o
material. A exceção é o texto colado (abaixo): a resposta é a frase fixa.

**A caixa tem o limite de 600 caracteres** (F7). Ela não corta o que se cola: a partir de 500 mostra "N de 600 caracteres",
que o leitor de tela ouve só em 500, 550 e 600, e acima de 600 diz a frase do limite em `role="alert"`, sem enviar nem limpar.

**Texto colado na conversa não é lido** (F7; D55). A mensagem de 160 caracteres ou mais, ou com 10 palavras seguidas
separadas do resto por aspas, dois-pontos, travessão ou outra linha, não vai ao modelo nem à busca, e a resposta é do
Assistente, não um erro. O detector não pega tudo: um texto de menos de 160 caracteres escrito corrido, numa linha só e sem
aspas, dois-pontos ou travessão, segue ao modelo como qualquer pedido. **Depois de um texto colado, a conversa inteira segue
sem ler o material, até o fim** (a medida da D55 ficou fora do alvo): nenhuma mensagem dela vai ao modelo nem à busca, e a
seguinte recebe a ferramenta que cita, a Rubrica inclusive, ou a frase fixa. A que aponta "isso" não recebe a Rubrica.
Perguntar sobre o material, só numa conversa nova. Se a mensagem cita uma ferramenta, a pergunta é "Quer que eu abra a
ferramenta <nome>? Não leio texto colado na conversa: escreva o tema no cartão.", e o cartão abre com o tema em branco, sem
nada do que foi colado (o da Rubrica segue com a pergunta dela). Nessa pergunta, "Só conversar" diz "Sigo aqui, sem abrir; o
texto colado continua sem ser lido.". O pedido de adaptação não tem pergunta: recebe o texto que aponta "Adaptar", na
atividade. Sem ferramenta citada: "Não leio texto colado na conversa. Diga em uma frase curta o que você quer preparar, ou
comece uma conversa nova para perguntar sobre o material." É também a resposta a "Só conversar" em qualquer ponto dessa
conversa, salvo quando o último pedido é um pedido de rubrica que a regra já reconhecia antes do texto colado: aí vem o texto
que aponta o cartão. Com pedido de juízo sobre o texto, a recusa de sempre, em qualquer ponto da conversa depois dele.

**Renomear e apagar a conversa** (F7, chat-e-ferramentas-professor). Ficam no cabeçalho dela, em qualquer ano, também com a
função suspensa; abaixo de 768 px, num menu **"Mais ações"**. A conversa que ainda não nasceu (`/professor/conversa`) não os
tem. "Renomear" põe o campo "Nome da conversa" no lugar do título, com "Salvar" e "Cancelar" (Enter e Esc fazem o mesmo),
o aviso "Não escreva nome nem condição de aluno." e o foco de volta ao botão. A aba do navegador nunca diz o título. "Apagar"
abre a confirmação, que diz que não dá para desfazer, que as mensagens saem do sistema nas próximas noites e que o que foi criado
na conversa continua em Criados; apagada, a tela vai ao Início com o aviso "Conversa apagada." e o foco na caixa. Renomear e
gerar pelo cartão numa conversa apagada em outra aba releem a conversa e dizem que ela não existe mais.

**A conversa de ano encerrado só se lê:** no lugar da caixa, "Esta conversa é de <ano>. Para continuar, comece uma nova." e
**Começar uma nova**, com o aviso de que o Assistente é IA e pode errar. A proposta fica sem botão, o cartão aberto sai da tela, e o que foi criado aparece com o título, a
ferramenta e o ano, sem link. Se o ano encerra com a tela aberta, o envio ou o gerar recusado troca a tela para esse estado,
e o texto que ela mandou pela caixa vai à caixa do Início, pela memória da aba, nunca pelo endereço.

Consequências técnicas:

- Cada ferramenta tem **um** contrato de entrada e **um** caso de uso no backend. O chat e o
  formulário chamam o mesmo caso de uso. Não existem dois jeitos de gerar prova
- Detectar a intenção usa perfil `rapido` (regra 30). Gerar a prova usa o perfil da ferramenta
- A pergunta existe para não gastar token gerando o que o professor não pediu
- O detector de intenção distingue o pedido que tem ferramenta, que pergunta antes, do pedido que
  o chat responde direto (D74; P24). Os dois lados entram no conjunto de avaliação do F5 e do F7

**Busca na web** (D68): desligada por padrão. O professor liga por conversa, num controle
dentro da caixa de pedido; a resposta que usa fonte de fora vem rotulada "da web", com o
link, separada de "material da escola, página X". Nada que vem da web entra na base da
escola.

### 1.2 Ferramentas (F7)

**É ferramenta o que entrega um output próprio** — coisa com formato, que fica na biblioteca, sai
em arquivo e pode ser aplicada. **O que o chat já responde** (e-mail, recado, ideia de atividade,
resumo de um texto) **não é ferramenta: é pedido ao Assistente** (D74; P24). A regra decide o que
entra no catálogo daqui para frente. As ferramentas do roteiro, nas quatro categorias. Desde 16/12/2026 a F7 é cortada em
quatro specs: a apresentação e o PPTX e o XLSX são da F7b, e o simulado ENEM da F7d; o resto, da F7 (`ROADMAP.md`):

| Categoria | Ferramentas |
|---|---|
| **Planejar** | Plano de aula e sequência didática |
| **Preparar a aula** | **Apresentação** (roteiro e slides a partir do material) · **Material didático** (resumo, texto de apoio, revisão; fora da primeira entrega) · **Adaptação**, em que o professor escolhe o **tipo de adaptação** e nunca descreve o aluno em texto livre (D35, D67) |
| **Avaliar** | Prova (gabarito, versões) · Atividade e lista · Simulado ENEM a partir do banco público (D21) |
| **Corrigir** | **Correção de objetiva** com diagnóstico por habilidade, que é função do Assistente e nasce da entrega, não de pedido · **Redação e discursiva**: a ferramenta gera **rubrica e critérios** antes da aplicação, organiza o lote e apoia a correção cega, e **a IA não corrige, não avalia, não dá nota nem conceito e não escreve devolutiva** sobre o texto do aluno (D55). Quem escreve a devolutiva é o professor, na tela, com a rubrica ao lado |

O mockup propõe mais oito: planejamento do período, projeto, plano de recuperação, mapa mental,
roteiro de experimento, avaliação diagnóstica, proposta de redação e importar prova (P22). **Elas
não estão no roteiro** nem nas quatro specs da F7 (decisão do Joaquim em 16/12/2026): cada uma passa por `descobrir`,
uma a uma, e a tela mostra só as que existem.

Toda ferramenta produz um **artefato** que fica na biblioteca, ligado à turma e ao
calendário, e toda saída cita material e página. O artefato **exporta em PDF, PowerPoint
(PPTX) e Excel (XLSX)**, conforme o tipo e o que o professor pedir, além da impressão (D67). De
onde vêm as imagens da apresentação está em aberto.

No código, **a ferramenta é dado**: um contrato por ferramenta em `packages/shared`, e o
formulário derivado dele, em vez de uma tela escrita à mão por ferramenta (P23). Entregue no MVP:
a descrição de campos de cada ferramenta sai de `descricaoDaFerramenta`
(`apps/web/src/areas/professor/ferramentas/ferramentas.ts`), e um motor só a desenha
(`apps/web/src/components/ui/ai/schema-form.ts` e `SchemaForm.tsx`). Campos numéricos em sequência
dividem a linha a partir de 640 px. **A Rubrica é a exceção**: pede texto longo e campos que dependem
de outro, e tem formulário próprio (`ferramentas/CartaoDaRubrica.tsx`), com o mesmo ciclo de envio, os
mesmos três estados e o mesmo pedido recolhido; na conversa e em Ferramentas é a mesma peça (D18). A peça é uma; **o que
cada lugar está gerando é dele** (F7): a página Ferramentas não mostra a geração de uma conversa, nem o contrário.

**O cartão Rubrica** (assistente-e-papel-na-discursiva, 9.0; Ferramentas › Corrigir). No alto, três avisos fixos: aqui não é
lugar de texto de aluno; a IA monta a rubrica e não corrige, não avalia nem dá nota; e a rubrica se lê antes de aplicar. Os
campos: a turma e a disciplina (só as confirmadas na escola ativa, D87); o que será avaliado, **Questão discursiva** ou
**Redação**; o enunciado (até 1.200) ou o tema (até 600); o gênero, obrigatório na redação; os critérios (até 6 nomes; sem
nenhum, a IA propõe); os níveis por critério (2 a 6, começando em 4) e, se quiser, o nome de cada um (todos ou nenhum). O texto
da caixa de pedido nunca chega ao enunciado (RF3). O pedido de juízo sobre texto de aluno é recusado em `role="alert"`, com a
frase fixa e o que foi escrito mantido. O resultado mostra o enunciado com a página citada, ou "Rubrica sem página do material".

**A Atividade** (o nome que era "Atividade objetiva") pede também **Discursivas**, de 0 a 3, ao lado de Questões: cada uma conta
por 5 objetivas no limite de 20, e a tela recusa o que passa dizendo até quantas objetivas cabem.

**A página de Ferramentas** (X3, tarefa 7.0) tem uma seção por categoria que tem ferramenta (Planejar, Preparar a aula,
Avaliar e Corrigir, esta com a Rubrica) e um cartão por ferramenta: uma `ListItem` de 108 px no
mínimo, com o ícone ilustrado de 48 px, o nome, o que ela entrega, por inteiro (sem limite de linhas), e, se a função está suspensa na escola, o
selo "Suspensa nesta escola" (a frase da suspensão fica no alto da página; nenhum dos dois diz quem suspendeu). As categorias ficam lado a lado, em 3 colunas a partir
de 1280 px, 2 a partir de 768 e 1 abaixo, e dentro de cada uma os cartões ficam um embaixo do outro: a 1366 × 768 o catálogo não rola.
Dois avisos no alto **não tiram cartão**: a leitura do time que falhou ("Não foi possível conferir…",
com "Tentar de novo") e a professora sem turma confirmada (leva a Turmas). Sem cartão desligado nem "em breve" no lugar do que
não existe.

### 1.3 Esperando você: o que os agentes deixam para o professor (F11)

- **Dois agentes trabalham para o professor: o Assistente de ensino e o Tutor** (D17, D32 revista).
  Corretor, Planejador e Adaptador deixaram de ser agentes: são **funções do Assistente** —
  correção de objetiva, adaptação, e "seu dia e sua semana", que abre o dia com o que já existe e
  só gera plano quando o professor pede
- **"O que o Assistente fez" abre em tela cheia, pelo pé do sino** ("Seu time" deixou de ser grupo
  da lateral na X3, tarefa 2.0) e junta o que as funções fizeram, com filtro: tudo · esperando
  você · correção · adaptação · seu dia (P14). **"O que o Tutor viu" deixou de ser tela**: o
  endereço do pé do sino leva à aba Hoje da turma (seção 1.7), onde o que o Tutor viu mora desde
  a tarefa 10.0
- **Da X3 em diante, o que espera o professor mora no sino** (D80): uma fila só, em que cada item
  diz o que foi feito e **o que está esperando**: "Correção para revisar", com o título da
  atividade e a turma, e na conversa do Assistente: `Corrigi "Atividade de estequiometria" da
  turma 7ºA. O diagnóstico só chega aos alunos depois que você revisar os destaques e aprovar.` Com
  discursivas (discursiva-e-redacao, 14.0), a fala diz quantas esperam a correção da professora, e na
  redação o Assistente não diz que corrigiu: os textos estão na Tech Spec da funcionalidade, §4
  ("Como a contagem chega à fala e à fila"), e o item do sino leva `· N discursivas esperam a sua
  correção` no detalhe. Os
  itens são quatro (correção para revisar, versão adaptada para decidir, pedidos de nome da turma
  e turma para confirmar), sem nome de aluno. O número do sino é o tamanho da fila; sem item, sem
  número. **Nada do que estava em "Seu time" some**
- **O que o Tutor viu no uso da turma** (quem travou e onde, quem pediu resposta pronta, a dúvida
  que se repetiu) **não entra no sino hoje**: ele fica na aba Hoje da turma (seção 1.7), em
  agregado e sem nome, e o sino o recebe no F10, dentro do horário útil da escola (D59)
- **A autonomia é mostrada por função**, em português comum ("corrigir objetiva: faz e avisa;
  diagnóstico ao aluno: espera você"), e a coordenação suspende uma função sem desligar o chat
  (D9 e D60 revistas)
- **O professor com turma nunca abre o produto e encontra só um chat vazio** (regra 50, item 6).
  Com grade (F2, F8), "seu dia" abre o dia com as aulas e as avaliações; antes dela, a primeira
  tela mostra o que já existe na turma e um convite para pedir
- **Abrir um item** leva à tela dele ou abre o detalhe no painel ao lado. A ação de dentro chama o
  mesmo caso de uso da aprovação registrada (regra 70, item 3): não é atalho em volta dela.
  Responder a um agente é pedido novo, pela porta, com perfil e orçamento (regra 30, D14; P29)

### 1.4 Aprovar nota

A ação que não pode virar clique reflexo (regra 50, item 8; regra 70). Entra quando a nota
oficial entrar (D46); até lá, o professor aprova devolutiva e diagnóstico com as mesmas
regras de mostrar antes de confirmar. Em discursiva, a nota e a devolutiva são escritas pelo
professor, sem valor nem texto sugerido pela IA (D55).

- Aprovação individual mostra **aluno, avaliação e valor** antes de confirmar
- Aprovação em lote mostra o resumo e **destaca os casos fora da curva** no topo, só pelo que o
  próprio aluno fez (D88): prova em branco, acerto muito distante do histórico dele, a mesma
  alternativa em todas as questões. Nenhum destaque compara o aluno com os colegas: a questão que
  90% dos corrigidos acertaram (com ao menos 5) diz **"Quase todos acertaram"**, em texto, na linha
  dela no resumo por questão, e nenhum aluno ganha marca por ela
- Rejeitar pede justificativa
- O botão de aprovar o lote fica desabilitado enquanto os destacados não forem abertos (D33)
- A tela **grava o registro da validação**: o que foi apresentado, quais destaques foram
  abertos, quem confirmou e quando (D56). É esse registro que prova, para a escola e para a
  fiscalização, que houve validação qualificada — e não um clique
- **No lote de uma prova avaliativa, a coluna "Saiu da aba"** (D70, D88; seção 1.6) vem ao lado de cada
  aluno, sempre com o aviso fixo acima da lista e da tabela. Não é destaque, não trava o botão de aprovar e
  não muda a ordem. O registro da validação guarda **só que a coluna foi mostrada**, sem a contagem de
  ninguém
- **Corrigir o gabarito** (correcao-e-atencao, 10.0; RF2). Cada linha do resumo por questão tem, junto da letra do
  gabarito, o botão **"Corrigir o gabarito"** (nome acessível "Corrigir o gabarito da questão <n>"). É ação oficial,
  feita por uma pessoa, sem IA. O diálogo mostra a questão **pelo número e pela habilidade** (o enunciado não vem), o
  "Gabarito de agora" e o "Gabarito novo", as turmas em que a atividade foi aplicada (acima de cinco, a contagem e a
  lista recolhida), as quatro alternativas com a de agora desligada e, escolhida outra, quantas contestações abertas
  ela aceita e quantas continuam abertas; das turmas que não são do professor, só a contagem. Enquanto corrige, o botão
  diz **"Corrigindo…"**, o "Cancelar" e as escolhas desligam, o diálogo não fecha pelo Esc, e um pedido só sai. Depois,
  **o resultado por turma em texto** ("7A e 7B: para revisar"; "7A: o resultado aprovado já está neste gabarito";
  "7C e 8A: nada a recorrigir: a prova ainda está aberta ou ninguém fez"; com a função suspensa, "O gabarito fica
  corrigido, e a correção espera a função voltar."). "Esta já é a resposta certa da questão." volta à escolha; o prazo
  estourado e a conexão que cai dizem "Não sabemos se foi salvo. Confira abaixo antes de tentar de novo.", e a tela
  relê. Uma ação cheia por vez, e nenhum texto fala em nota
- **O lote recorrigido** (10.0; RF2) traz no alto, no quadro "O que mudou no gabarito", uma linha por questão
  ("Gabarito corrigido: questão 2, de B para C (Ana, 01/12, 10h40)"). Quando substitui um lote aprovado, "N alunos
  mudaram" vem **recolhido** e abre antes e agora de cada um, em ordem de nome ("antes 3 de 5 · agora 4 de 5"; acima de
  60 alunos, o navegador só desenha as linhas à vista), e, com o lote esperando, "O resultado anterior vale até você
  aprovar.". O lote é outro: os destaques voltam fechados e precisam ser abertos de novo
- **Rejeitar não é o caminho do gabarito errado**: o aviso do diálogo de rejeitar e o do resumo mandam corrigir o
  gabarito da questão, na aba Resumo. A aprovação recusada porque o lote mudou diz "A correção mudou desde que você
  abriu. Confira de novo antes de aprovar." e relê o lote
- **Contestações abertas** (correcao-e-atencao, 11.0; RF4). Na aba Resumo, depois do resumo por questão, uma lista por
  questão com quem contestou e a alternativa que o aluno acha certa ("Ana · acha que a certa é C"), em ordem de nome, e os botões **"Aceitar"** e
  **"Recusar"** do mesmo tamanho. "Aceitar" abre o diálogo de corrigir o gabarito com a alternativa do aluno já
  escolhida; nada é gravado sem o segundo clique. "Recusar" abre o diálogo com o aluno, a questão e a alternativa no
  alto, a justificativa (8 a 500 caracteres, "Escreva sobre a questão, não sobre o aluno. O aluno lê o que você
  escrever.") e a prévia "O aluno vai ler:". "Esta contestação já foi respondida." fecha o diálogo e relê; na resposta
  que se perde, o diálogo fica com o texto e a lista é relida por baixo. Vazio, diz o que aparece ali. Em Atividades da
  turma, a linha diz "N contestações abertas" só quando há. Sem IA, sem ranking e sem contagem por aluno
- **Com a correção de objetiva suspensa na escola**, o lote pendente não se aprova, só se rejeita (D60; AIA da
  correção, 1.7). A tela diz isso no alto, com quem suspendeu (a coordenação), que o lote fica esperando e pode ser
  aprovado quando a função voltar, e com quem falar; o botão de aprovar fica
  desligado, com o motivo ao lado; rejeitar continua. A suspensão que chega com a tela aberta é recusada pela API: a
  tela diz que nada foi aprovado e relê. Em "O que o Assistente fez", a entrega pendente diz que a correção, por ora, só
  pode ser rejeitada

O desenho da tela, com a cor própria da ação oficial, está na seção 11.5.

### 1.5 Modo sala (F10)

- Mostra **sinal, não conversa**: quem travou, quem pediu resposta pronta, dúvida que se
  repetiu (regra 50, item 10)
- Abrir a conversa de um aluno é ação explícita e fica em auditoria. **Essa ação não existe na fatia atual**: a aba
  Hoje da turma mostra sinal, sem abrir conversa (seção 1.7), e o F10 é quem a reabre (regra 70, item 7)
- Sem inferência de estado emocional (regra 70, item 7)
- Com a busca do Tutor ligada, o professor vê o que a turma pesquisou e quais fontes foram
  abertas (D68)

### 1.6 Prova online: saída da aba (D70)

- Antes de começar, o aluno lê que sair da aba da prova é mostrado ao professor
- O professor vê o fato **só no lote**, na coluna "Saiu da aba" (o número de vezes naquela prova), para
  todo aluno, sempre com o aviso fixo acima: "Conta as vezes em que a aba da prova perdeu o foco. Leitor
  de tela, teclado virtual e avisos do sistema também contam. Sozinho, não indica cola." Em tela
  estreita (360 px), a contagem vai dentro do cartão do aluno, com o mesmo rótulo
- **A saída da aba não é destaque**: não entra na lista "Abra estes N antes de aprovar", não trava a
  aprovação, não muda a ordem nem a correção, e nada acontece sozinho com a prova nem com a nota
- Cada saída conta uma vez na tentativa, e o reenvio da mesma saída não soma. Não existe fora de avaliação
  (a atividade sem prova nem tem a coluna), não é somada entre provas, não vira histórico do aluno, não
  aparece para a coordenação, nem em Hoje e Turmas, e o registro da validação não guarda a contagem
- **A prova no papel não tem a coluna** (prova-no-papel, 17.0): não há aba de prova, e a saída da aba é recusada no papel. O lote dela não traz a contagem (a API só a manda na prova online avaliativa), não mostra "Saiu da aba" nem o aviso fixo,
  e o registro da validação não afirma que a coluna foi mostrada (D56); o que o lote do papel mostra a mais é a origem de cada aluno e as questões anuladas (seção 1.9)

### 1.7 Turmas e a turma aberta (X3, tarefas 9.0 a 13.0)

**A lista** (`/professor/turmas`). O `h1` "Turmas" é visível. Os quatro estados: carregando; erro com "Tentar de
novo"; vazio ("A coordenação ainda não alocou você", que diz que quem aloca é a coordenação); e com dado, em
dois grupos:

- **"Confirme suas turmas"**, no alto: uma faixa para cada vínculo que espera a decisão da professora, só o
  pendente, com o texto "Confirme sua turma · 7ºA · Matemática" e dois botões, "Confirmar" (`oficial`) e
  "Contestar" (`secundario`). O vínculo contestado espera a coordenação e sai da faixa. Só uma decisão corre
  por vez, e dois cliques mandam uma só. A professora só confirma: o vínculo é definido pela escola (regra 60,
  item 8a)
- **"Suas turmas"**: a grade de cartões, em 3 colunas a partir de 1024 px, 2 a partir de 640 e 1 abaixo. Um
  cartão por turma **e disciplina** (quem dá duas disciplinas na mesma turma tem dois, e decide cada um à
  parte), com o ladrilho na cor da disciplina, o nome ("7ºA · Matemática") e o estado do vínculo **em texto**
  ("Confirmado por você", "Contestado por você"…). O cartão do vínculo confirmado traz o selo do que espera e
  "Abrir a turma"; o contestado e o encerrado não abrem a turma, e o pendente ainda está na faixa de cima.
  A série não entra no cartão: o vínculo não a traz
- **O selo** diz "3 esperando você" (correções para revisar, versões adaptadas para decidir e pedidos de nome da
  turma), "Em dia", "Lendo o que espera…" (enquanto o sino ainda lê a turma) ou "Não lida". Vem das mesmas leituras do sino, nenhuma a mais. A turma que o sino não leu (a leitura
  falhou, foi recusada, veio truncada ou passou das 12 primeiras) diz "Não lida", nunca "Em dia"; a lida pela
  metade diz "3 ou mais"
- **Contestar** abre num painel ao lado (folha de baixo a 360 px): o motivo em lista fechada, o complemento em
  texto livre com o aviso de não escrever nome de aluno (regra 20) e, antes de enviar, o efeito escrito: a
  coordenação vê, e a turma não abre até ser corrigida. O que a professora está escrevendo mora na página, e a
  releitura da lista não o apaga
- **Depois de confirmar**, o aviso "Turma 7ºA confirmada", com "Gerar o acesso", leva à aba Alunos com o
  diálogo "Convidar alunos" aberto

**A turma aberta** (`/professor/turmas/:turmaId`). Só abre a turma de vínculo confirmado no ano em curso. A de
outro professor, a de outra escola, a pendente e a que não existe respondem a mesma frase ("Esta turma não
está disponível para você agora…"), sem "Tentar de novo" (regra 10, item 6). Se o vínculo acaba com a tela
aberta, a página inteira sai, com um aviso só, assim que a releitura da turma, dos pedidos (Alunos) ou dos
sinais (Hoje, a cada 15 s) deixa de achá-la, e com ela saem os nomes e o link que estivessem na tela (regra 20,
item 18). Só o "não encontrado" tira a página: a releitura que cai por rede ou servidor, com o dado na tela,
não tira.

O topo é o "Voltar para Turmas", o `h1` "Turma 7ºA" com a série embaixo e as três abas, guardadas no endereço
(`?aba=hoje`, `atividades` ou `alunos`). Sem aba, ou com valor que não é de nenhuma (o `visao-geral` de antes),
abre em Hoje; trocar de aba usa `replace`, sem passo no histórico. **A página não rola, rola o painel da aba**
(RF22): do `md` para cima o topo e as abas ficam parados, e só o painel da aba ativa rola por dentro, na altura
que sobra da janela; abaixo de 768 px a página rola inteira. Cada aba é um pedaço baixado só quando se abre, e
a que sai da tela leva consigo as leituras dela. Só valor de lista fechada vai ao endereço (a aba, o painel
aberto, o pedido do diálogo), nunca nome de aluno, token nem código (regra 20, item 9).

**Hoje** é a aba que a professora projeta em sala, e por isso nada nela diz o nome de um aluno: sinal, não
conversa (regra 50, item 10; D34). A **lateral aberta** mostraria, ao lado, os títulos das conversas dela com o Assistente, que
podem trazer o que ela escreveu: por isso, em Turmas, ela **começa recolhida** (11.1).

- No alto, quando o Tutor mandou aluno procurar um adulto (D36), o aviso "3 alunos precisam de um adulto" (com 1
  ou 2, **"Menos de 3 alunos precisam de um adulto"**), com "Aviso mais recente: <hora>", o que fazer, num texto só
  e no plural, e o botão "Ver quem". **Sem nome e sem o que foi dito.** O aviso que chega aos 15 s entra sem piscar,
  sem som e sem mover o foco (`aria-live="polite"`; D59)
- **"Sinais da turma"**: a soma, em falas do Tutor ("8 alunos travaram na questão 3"; com 1 ou 2, **"Menos de 3
  alunos travaram na questão 3"**, e o mesmo em quem pediu a resposta pronta e repetiu a dúvida), sem nome de
  ninguém. Sem sinal, o vazio diz o que o Tutor avisa e quando (regra 50, item 6). Os sinais são relidos a cada
  15 s, só com a aba à vista (não há WebSocket nesta fatia)
- **O piso de 3** (atencao-na-turma, RF4; D88): como a aba é projetada, 1 ou 2 alunos nunca saem em número no
  aviso e nas falas. O número exato fica no painel "Ver quem"
- **"O que o Tutor faz sozinho, e o que você vê aqui"**, recolhido: as funções do Tutor, cada uma com o que faz
  sozinha e o que fica com a professora, o selo "Suspensa nesta escola", o bloco "Quando o Tutor avisa
  você" (travou, pediu a resposta pronta, repetiu a dúvida) e a frase de que a conversa de um aluno não abre
  ali
- **"Acerto por habilidade"** (lê `/evolucao`, que não traz nome nem id de aluno; atencao-na-turma, RF3 e RF4): só de
  correção aprovada, em barras neutras (nenhuma fica vermelha) com o número em texto ("12 de 20") e, embaixo, "N alunos
  abaixo da metade nesta habilidade" ("Nenhum aluno…" no zero; com 1 ou 2, **"Menos de 3 alunos abaixo da metade nesta
  habilidade"**). O apoio da seção diz de onde vem: só das correções aprovadas, a regra do "abaixo da metade" (D88: menos
  da metade das questões da habilidade, em ao menos 2 atividades e 4 questões dela) e que a atividade com menos de 3
  corrigidos não entra na soma. Cada habilidade tem, **recolhido**, **"Atividade a atividade"** (alvo de 44 px; o leitor
  de tela ouve também a habilidade), uma linha por atividade em ordem de data: "Prova de frações, 12/11: 9 de 16" ou
  "…: Menos de 3 alunos corrigidos". A habilidade sem atividade que entre na soma **não desenha barra**: o rótulo,
  "Nenhuma atividade com 3 ou mais alunos corrigidos" e a contagem. Sem lote aprovado, o vazio tracejado diz que o acerto
  aparece depois de a professora aprovar; com lote aprovado só de quem já saiu da turma, outro vazio, "Nenhum aluno que
  está na turma agora tem correção aprovada". A resposta cortada pelo teto diz "Aparecem até 60 habilidades e, em cada
  uma, as 200 atividades mais recentes. Há mais além destas.". Sem média, nota nem ranking (D46, D69). **A questão sem
  habilidade da BNCC** (classificacao-bncc, 12.0; RF7) vem depois das que têm, com o rótulo **"Sem habilidade"**, sem
  código nem descrição inventados, e a segunda linha é **"Esta questão não tem habilidade da BNCC associada."**, sem a
  contagem abaixo da metade, porque não há habilidade a nomear. Ela conta no acerto e nunca se soma a uma habilidade com
  código
- **O nome chega por ação explícita**: "Ver quem" e "Ver o uso do Tutor por aluno" abrem o painel "O que o
  Tutor viu" (`?ver=tutor`), com a atenção humana (o número exato no título, "Um aluno precisa de um adulto" ou
  "2 alunos precisam de um adulto", e o nome e a hora de cada um, sem o que foi dito), os "Sinais por aluno" e o
  "Uso do Tutor pela turma" (as trocas do mês contra o pacote e, por aluno, as trocas de hoje, a última troca e
  em que ele estava), **em ordem de nome** e nunca por recência. Na célula das trocas de hoje, **à parte do "12 de 60"
  e só quando há**, a linha neutra "N perguntas que o Tutor não respondeu hoje" (RF5: a pergunta que o Tutor
  não respondeu, sem o texto e sem o motivo; "1 pergunta…" no singular; com zero, nada; não é troca nem entra no freio). A leitura nominal do uso só existe com o painel
  aberto e sai da memória com ele. **Nenhuma linha, botão ou link leva à conversa de um aluno**
- O endereço antigo do Tutor (`/professor/time/tutor`) leva a Hoje, quando há uma só turma confirmada, ou a
  Turmas

**Atividades** lista as atividades aplicadas à turma, uma linha por atividade, a mais nova primeiro: o ícone da
ferramenta, o título, a situação ("N de M enviaram") e o selo do estado em texto. Os estados são Aberta,
Correção para revisar, Correção aprovada, Correção rejeitada e Sem correção (ninguém abriu a atividade, ou a
função está suspensa na escola). A atividade pode ter discursiva, e a correção dela é da professora, resposta por resposta (D55; Tela "Corrigir", §1.10). Com mais de oito linhas, o filtro "Todas ·
Abertas · Para revisar · Encerradas", que é da aba e não vai ao endereço. A ação da aba, "Aplicar uma
atividade", leva a Criados já filtrado pela turma e pelo tipo; sem atividade, o convite mora no vazio, um só.

- A linha abre o **painel ao lado** (`?atividade=<id>`; folha de baixo a 360 px) com o selo, a situação, a
  turma, quando foi aplicada e encerrada, a frase do que fazer e as ações: "Abrir a atividade", "Revisar a
  correção" (ou "Ver a correção", se já decidida), "Corrigir de novo" (só quando a atividade encerrou sem
  correção que valha) e "Encerrar a atividade" (só na aberta, com a confirmação que diz o que acontece). O id
  de outra turma ou inexistente não abre painel, e a lista segue (regra 10, item 6)
- **O gabarito corrigido depois da correção** (correcao-e-atencao, 10.0): a atividade cujo lote vigente ficou no
  gabarito de antes também oferece "Corrigir de novo", e a frase do painel diz isso e, se o lote já foi aprovado, que é
  ele que os alunos veem até a nova aprovação. Com a correção de objetiva suspensa, o pedido responde que a correção
  continua no gabarito de antes e quando pedir de novo
- **A prova** (avaliacao-e-correcao, 10.0; RF1 a RF3). "Aplicar à turma", com "É avaliativa", pede a **janela**
  ("Abre em", "Fecha em", no horário da escola; o navegador não decide o fuso), a "Duração (minutos)" (de 5 a 300,
  opcional), "Embaralhar questões", "Embaralhar alternativas" e o **"Tempo adicional"** por aluno: uma lista de uma
  coluna em qualquer largura, um seletor por aluno ("Sem tempo adicional", "+25%", "+50%", "+100%"), sem campo de
  motivo (é adaptação, dado sensível). Cada campo tem rótulo e o erro dele (`FormField`); o tempo que não cabe é erro
  do "Fecha em": "O tempo adicional não cabe na janela: com 40 min e +50%, a janela precisa de 60 min." A confirmação
  traz o resumo da prova ("7ºA · abre 24/11 às 10:00 · fecha às 11:40 · 40 min · 2 alunos com tempo adicional": o
  fim leva o dia só quando não é o da abertura, e nunca diz quais alunos). A prática não tem nenhum desses campos, e
  a avaliativa **não aplica sem janela** (a API recusa). No painel, a prova aparece em uma frase, e **"Mudar janela"**
  (horário e duração, com o resumo da janela nova e "Ninguém começou ainda") só existe na aberta que ninguém
  começou; com alguém começado, o botão some e a API responde `PROVA_JA_COMECOU`
- **A prova no papel** (prova-no-papel, 11.0; RF1). Com "É avaliativa", o diálogo pergunta primeiro **"Onde a turma
  faz a prova"**: "No computador" (marcado ao abrir, e é a prova de cima) ou "No papel". A prática não pergunta,
  porque o papel é sempre avaliativa. **No papel** o diálogo pede o dia e o horário ("Abre em", "Fecha em", os mesmos
  campos, no horário da escola), **"Versões"** (de 1 a 4, com o texto "Cada aluno recebe uma versão. Nada no papel diz
  qual.") e "Embaralhar questões" e "Embaralhar alternativas"; **não tem "Duração (minutos)" nem "Tempo adicional"**:
  o tempo é o da sala. Com mais de uma versão, algum embaralhar é obrigatório, porque é ele que faz as versões
  diferirem. O erro de cada campo aparece ao lado dele ("Diga quando a prova abre.", e, no embaralhar, "Com mais de
  uma versão, embaralhe as questões ou as alternativas: é o que faz as versões diferirem."), conferido com a mesma
  regra da API (`camposInvalidosDaProva`). Versões acima das ordens distintas que o embaralhar escolhido dá à
  atividade (só as questões: 1 questão aceita 1 versão, 2 questões aceitam até 2; com as alternativas, sempre cabem
  as 4) são erro do campo "Versões" ("Esta prova tem poucas questões para tantas versões. Embaralhe também as
  alternativas ou escolha menos versões."), antes de o pedido sair (`ordensPossiveis`, Tech Spec §5, passo 1).
  O que o professor escreveu em um modo **fica** ao trocar: voltar a "No computador" devolve a duração e o tempo
  adicional, e o pedido do papel nunca os leva. A confirmação diz "no papel"
  e as versões no resumo ("7ºA · abre 24/11 às 10:00 · fecha às 11:40 · no papel · 3 versões") e o efeito próprio:
  cada aluno ativo da turma recebe uma folha e uma versão do caderno, e ninguém responde pelo sistema. Aplicar de
  novo começa outra vez em "No computador", sem as versões nem o dia de antes. As opções de "Onde a turma faz a
  prova" são `OptionCard` de rádio, em uma coluna em qualquer largura
- **Acompanhar a prova** (avaliacao-e-correcao, 11.0; RF4, RF5, RF10). O painel de uma avaliativa com janela traz a
  seção **"Acompanhar"**: um cartão por aluno da turma, em ordem de nome, com a situação **em texto** ("Não começou",
  "Fazendo · termina às 10:42", "Enviou", "Tempo esgotado"; o horário é o da escola, nunca o do navegador). A leitura
  é uma só (`acompanhamento`), **relida a cada 15 s enquanto a prova está aberta e a janela está à vista**, e mora
  no painel de Atividades: **nunca na aba Hoje**, que a professora projeta em sala. Só situação: nada de saída da
  aba (é do lote, D70 e D88), de percentual de tempo adicional nem de "parado há X min" (regra 70, item 7), e
  "Tempo esgotado" não diz falta nem consequência. Dois alunos com o mesmo nome são dois cartões, "(1 de 2)" e
  "(2 de 2)": o contrato traz o nome, sem matrícula. Com falha e sem leitura, a mensagem com "Tentar de novo"; a
  releitura que falha deixa o último acompanhamento
- **Estender** (RF4). Cada cartão de quem ainda não enviou tem **"Estender"**, e a seção, **"Estender a turma
  toda"**. O diálogo pergunta **"Mais quantos minutos?"** (de 1 a 120), deixa escolher entre o aluno e a turma toda
  e **diz o efeito antes de confirmar**: "Ana Souza termina às 10:52 em vez de 10:42." (no fuso da escola); para
  quem ainda não começou, os minutos a mais; para a turma, o que anda junto, inclusive o fim da janela. A extensão
  fica registrada com o nome da professora, sem motivo. O pedido sai uma vez só (duplo clique) e leva uma `chave`
  por pedido: o reenvio depois da falha repete a chave, e outros minutos ou outro alvo levam outra. A resposta
  troca o limite no cartão sem esperar a releitura, e a leitura que estava no ar é descartada. Alvos de 44 px
- **Segunda chamada** (RF10). Na prova **já encerrada** que não é ela mesma uma segunda chamada, **"Segunda
  chamada"** abre o diálogo: os convocados **por nome**, em lista de **uma coluna** (só quem não começou a prova),
  a janela nova, a duração (a da prova, já preenchida) e o tempo adicional por convocado. A confirmação diz os
  convocados, a janela, a duração e **quantos** têm tempo adicional (nunca quais). Nasce uma aplicação própria, com
  correção em lote próprio; o embaralhamento é o da original
- **Encerrar a prova** diz quantos ainda fazem: "3 alunos ainda estão fazendo. As respostas salvas deles vão para
  a correção." (a contagem é a do acompanhamento, relida na abertura do diálogo; com ninguém fazendo, a frase não
  aparece, e sem a leitura a confirmação segue sem ela)
- **Aprovar não é daqui**: é a tela de revisar, onde cada destaque se abre (seção 11.5). A aba não diz nota,
  média, conceito nem pontuação, e nada ordena por acerto

**Alunos**, de cima para baixo:

- **"Acesso dos alunos"**, um resumo ("Sem acesso ativo", ou "Acesso ativo" com "Vale até 26/10, 10h") e o botão
  "Convidar alunos", que abre o diálogo abaixo
- **"Pedidos de nome"**: cada pedido com o nome, a hora e, se houve, a marca da tentativa com matrícula errada;
  a lista se atualiza sozinha a cada 15 s, com a aba à vista; a professora marca até 40 e aprova (`oficial`) ou
  recusa (`perigo`) depois de revisar a turma, os nomes e o efeito, e cada pedido termina com o resultado em
  texto. Não existe "aprovar todos" (D4)
- **"Precisam de atenção"** (atencao-na-turma, 9.0; RF1; D88): a frase da regra sob o título ("Quem acertou menos da
  metade numa habilidade, em ao menos 2 atividades e 4 questões dela, ou não enviou uma atividade que já encerrou. Das
  correções aprovadas nas suas disciplinas.") e uma lista com um item por aluno, na ordem de nome em que a API manda: o
  nome, que abre a ficha, e, abaixo, cada motivo ("Abaixo da metade em EF07MA01: 3 de 8, em 2 atividades"; "Não enviou: Prova de
  frações"). Sem cor de erro, sem número de posição, sem média e sem ordem por acerto. Com a lista cortada pelo teto,
  uma linha abaixo: "A lista mostra os 200 primeiros alunos em ordem de nome. Há mais alunos que precisam de atenção."
  Os quatro estados são dela e não tiram "Por aluno" da tela: "Carregando quem precisa de atenção…"; "Ninguém precisa
  de atenção agora", com "Quem passar a cumprir a regra acima aparece aqui, com o motivo."; "Não foi possível carregar
  quem precisa de atenção. Tente de novo em instantes." com "Tentar de novo", que leva o foco ao título da seção (a releitura que falha deixa a lista que já
  estava); e com dado. A aprovação de um lote a relê, e os nomes não ficam no cache depois de a aba sair
- **"Por aluno"**: os nomes da turma em ordem de nome (dois alunos de mesmo nome são duas linhas), lidos de cem
  em cem, com "Ver mais", e as colunas "Acertos" ("12 de 20") e "Por habilidade", só de correção aprovada. O
  aluno sem correção aprovada diz "Sem correção aprovada", e não "0 de 0"; a questão sem habilidade entra na coluna "Por
  habilidade" como "Sem habilidade: 1 de 2", depois das que têm código, e **uma nota abaixo da tabela, uma vez só**, diz
  "Sem habilidade: Esta questão não tem habilidade da BNCC associada." (só aparece se alguma linha a tem; classificacao-bncc, 12.0);
  quem saiu da turma (transferido, ou com o acesso desativado) diz "Saiu da turma", sem número. A falha dos acertos não tira os nomes. A lista não
  fica no cache nem em armazenamento do navegador. Cada aluno que **está na turma** tem a coluna **"Ações"**, um menu (`Menu`, nome
  acessível "<nome>: Ações") com **"Gerar senha provisória"**; quem saiu da turma mostra "—" (acesso-e-convites, 12.0; RF13)
- **Não há** ordem por acerto, média, busca por nome, selo de Adaptação por aluno nem "Abrir a conversa"
  (D35, D64, D69); a tabela "Por aluno" não leva situação do aluno nem marca de atenção

**A ficha do aluno** (atencao-na-turma, 10.0; RF2) abre pelo **nome**, em "Precisam de atenção" e em "Por aluno" (também o de quem saiu da turma): um botão
sublinhado de 44 px, com o nome acessível "Abrir a ficha de <nome>". É o painel ao lado (`Sheet`, folha de baixo abaixo de 768 px), com o título "Ficha de
<nome>". O aluno aberto mora no estado da aba, **nunca no endereço**, e a ficha não fica no cache depois de fechar. De cima para baixo:

- a linha de onde vêm os números: "Das correções aprovadas nas suas disciplinas nesta turma, neste ano letivo" (sem o "desde que entrou", que não corta o
  acerto: quem saiu e voltou tem o de antes em "Por habilidade"; o recorte da data é dito só em "O que enviou");
- **"Por que está em atenção"**, com o critério (a frase da regra sem a origem, que a ficha já diz no alto) e um motivo por linha, escrito como na lista; sem motivo, "Nenhum motivo de atenção agora";
- **"Por habilidade"**: "EF07MA01: 3 de 8", a descrição da habilidade e cada atividade ("Prova de frações, 12/11: 2 de 4"); a questão sem habilidade é "Sem
  habilidade", com a explicação; sem correção aprovada, "Sem correção aprovada nas suas disciplinas", sem "0 de 0";
- **"O que enviou"**, com "Atividades desde que entrou na turma, em 02/03.": uma linha por atividade, com "Enviou em 05/11, 10h05", "Enviou" (sem hora, no
  papel e na que o encerramento levou: a tela não inventa a hora), "Não enviou" ou "Ainda aberta, sem envio", e a correção ("Correção aprovada" ou "Sem
  resultado: a correção espera a sua aprovação"); sem nenhuma, "Nenhuma atividade das suas disciplinas desde então";
- **"Contestações"**, como fato e em texto neutro, sem cor de pendência nem de erro: "Lista 1, questão 2: acha que a certa é B" e, abaixo, a situação
  ("Aberta, sem resposta"; "Aceita: o gabarito corrigido está valendo"; "Aceita: a nova correção ainda espera aprovação"; "Aceita, e o gabarito foi corrigido
  de novo depois"; "Recusada"; "Recusada, e depois o gabarito passou a ser a alternativa marcada") com as datas ("· contestada em 13/11, respondida em
  16/11"); sem nenhuma, "Nenhuma contestação";
- com alguma lista cortada pelo teto, no fim: "A ficha mostra até 60 habilidades, as 200 atividades mais recentes em cada lista e até 700 contestações. Há mais
  além destes."

Quem **saiu da turma** mostra só "Saiu da turma". Sem média, colegas, Tutor, nota nem conclusão sobre o aluno. Carregando: "Carregando a ficha…"; a falha,
inclusive a da releitura depois de aprovar um lote, **tira os números** e mostra o erro com "Tentar de novo", com a lista por trás como estava. Ao fechar, o
foco volta ao nome; com o nome fora da tela, ao título da seção de onde a ficha veio. Trocar a escola no seletor (D87) ou a turma fecha a ficha.

**Gerar senha provisória** (acesso-e-convites, 12.0; RF13, RF18) é o mesmo diálogo (520 px) na aba Alunos do professor e na seção "Alunos aprovados" da
coordenação (turma aberta, em Escola › Turmas). Duas etapas, e a pergunta de fechar:

- **Confirmação.** "Confira quem é o aluno antes de gerar a senha provisória." O aluno é lido ao abrir (`GET /v1/usuarios/:id/senha-provisoria`, fora do cache
  de consultas): nome, turma e **matrícula** (a matrícula só aparece aqui, um aluno por vez; regra 20), e a consequência em duas linhas: "A senha atual deixa de
  valer, e o aluno sai da conta em todo lugar." e "A senha provisória vale 24 horas, aparece uma vez só e o aluno a troca na primeira entrada." Enquanto lê:
  "Carregando…" e "Gerar senha provisória" ocupado. Dois alunos de mesmo nome se distinguem pela matrícula. Cancelar não gera nada. O aluno que entra pela conta
  da escola mostra "Este aluno entra pela conta da escola. Não precisa de senha." já aqui, e só "Fechar" (sem "Gerar"). Aluno que saiu da turma (404 na leitura ou
  na geração): o diálogo fecha, a tela diz "Este aluno não está mais na turma. A lista foi atualizada." e a lista é lida de novo.
- **A senha.** "Senha provisória de <nome>", a validade ("Ela vale até 10/11/2026 às 09:30 e aparece uma vez só, aqui"), a senha **grande, em dois grupos** (`ABCD-2345`,
  monoespaçada; para o leitor de tela, "A B C D, 2 3 4 5") e **"Copiar"** ("Senha copiada."; sem área de transferência, "Não foi possível copiar. Anote a senha que
  está na tela."). Falhas no lugar da geração: `CONFLITO` ("Esta senha acabou de ser gerada. Espere alguns segundos para gerar outra.") e 429 ("Muitas tentativas.
  Espere alguns minutos e tente de novo."); o aviso sai na nova tentativa.
- **Fechar sem copiar** pergunta antes ("Fechar sem copiar a senha?", "Voltar à senha" e "Fechar sem copiar", do mesmo tamanho; D59), também com a geração no ar. Copiada, fecha direto.
- **Nada fica**: a senha vive só no estado do diálogo (a mutação sai do cache na hora, `gcTime: 0`), nunca em `localStorage`, `sessionStorage`, endereço, cache de consultas ou
  log; fechar, trocar de aluno ou trocar de sessão a descarta, e a resposta atrasada de uma abertura anterior não chega à seguinte.

**Convidar alunos** é o acesso (gerar, gerar novo, revogar) num diálogo de 520 px, aberto pelo botão da aba
Alunos ou por `?convidar=1`; fechar tira o parâmetro (`replace`). Os passos trocam o conteúdo, e nunca há
diálogo dentro de diálogo:

- sem acesso, **"Gerar acesso"**: a validade (1, 7 ou 30 dias, com 7 já escolhidos) e o que acontece
- depois de gerar, **"Acesso gerado" em tela inteira**, porque é o passo que se projeta: o código da turma em
  dois grupos, grande; o link da sala; "Copiar link", "Compartilhar pelo WhatsApp" (o texto leva só o nome da
  escola e o link) e "Fechar". Fechar sem ter copiado pergunta antes, pelo botão e pelo Esc. **O link e o código
  aparecem uma vez** (regra 20, item 8): a leitura do acesso não os devolve, e abrir o diálogo de novo mostra só
  a validade
- com acesso vigente, até quando vale, "Gerar novo acesso" e "Revogar o acesso", cada um com a pergunta que diz
  o que acontece

O envio é único (dois cliques mandam um pedido só), e a sessão que vence com o diálogo aberto leva embora o
link e o código. O endereço nunca leva token, link nem código.

### 1.8 A Semana: a aba de Turmas com as aulas (F2b, tarefas 6.0 a 8.0)

**As abas.** `/professor/turmas` ganha as `Tabs` **"Turmas · Semana"** (duas, R3), guardadas no endereço (`?ver=semana`; sem o
parâmetro, ou com outro valor, abre Turmas). Trocar de aba usa `replace`, não empilha histórico, e leva **só** o `ver`: o que a
Semana põe no endereço não acompanha a professora à lista. A aba é **sob demanda**: a Semana é um pedaço baixado só quando
aberta, e `GET /v1/semana` só sai com ela à vista; quem só confere as turmas não paga a leitura. O `h1` continua "Turmas". A
altura é a da turma aberta (RF22): do `md` para cima a página não rola e rola o painel da aba (o miolo, `miolo-do-documento.ts`);
a aba Turmas continua a rolar a página. Nenhuma tela calcula a própria altura com `calc(100dvh − …)`.

**A barra da semana.** O `h2` "Semana de 9 a 15 de novembro" (ou "30 de novembro a 6 de dezembro", quando atravessa o mês),
"Semana anterior", "Hoje" e "Semana seguinte" (`Button` secundário compacto), e o filtro "Turma e disciplina" (`Select`, com "Todas as
turmas" e uma opção por vínculo confirmado). A navegação é **presa ao ano letivo**: "Semana anterior" fica desligada na semana que
contém o começo dele e "Semana seguinte" na que contém o fim; quando a pessoa estava no botão e ele se desliga, o foco vai ao título.

**Os dias.** De segunda a domingo, mas sábado e domingo **só quando têm aula**; assim a semana tem de 5 a 7 dias. No computador
(768 px ou mais), **uma coluna por dia**, lado a lado, com o nome do dia e a data ("Terça 10 de novembro"), a palavra **"Hoje"** em
texto no dia de hoje (mais a borda `azul-borda`) e os cartões empilhados por horário, **sem régua de horas** (ela dependeria da
métrica da fonte, D72). Dia sem aula diz "Sem aulas". **Feriado e recesso** mostram o tipo e a descrição ("Feriado · Finados") e o dia
fica sem aula; o **evento** aparece junto das aulas, sem tirar nenhuma. No celular, **um dia por vez**, escolhido no `DaySelector`
(10.2), que abre em hoje (ou no primeiro dia da semana mostrada, quando hoje não está nela).

**O cartão da aula** é um botão: horário ("7h30 às 8h20"), turma, disciplina, sala quando há e o texto da professora **em duas linhas**
(`line-clamp-2`). O nome acessível é só **"Terça, 7h30, 7ºA, Matemática"**; o resto é descrição. A aula de hoje que está no ar leva
**"Agora"** em texto; a que saiu da grade leva **"Fora da grade"**. A aula de hoje ou futura **sem texto** leva o selo **"Falta
preencher"** em cinza (`info`), por aula: **nenhuma conta soma quantas faltam**, em lugar nenhum (D59, D64). A aula passada sem
texto não leva selo. O toque abre a aula (`?aula=`, abaixo).

**Os itens do dia (8.0).** Embaixo dos cartões, o que aconteceu ali naquele dia para a turma e a disciplina da professora: "Atividade
aplicada", "Atividade encerrada" e "Correção do Assistente", com o estado de hoje da correção ("Para revisar", "Aprovada",
"Rejeitada"), nos rótulos de `packages/shared`. Cada item é um link: o painel da atividade (`?aba=atividades&atividade=<id>`) ou a
revisão da correção (o endereço do sino). Sem nota, média, acerto nem nome de aluno. Em **Hoje**, a aba da turma aberta, sai **um link
por vínculo confirmado com disciplina** naquela turma (a turma aberta não tem disciplina, e o filtro é `?turma=<turmaId>.<disciplinaId>`),
cada um levando à Semana já filtrada pela turma e por aquela disciplina. Com um vínculo, o texto é "Ver a semana desta turma"; com dois
ou mais, cada link mostra a disciplina no texto visível, "Ver a semana desta turma · Química" (dois links com o mesmo texto e destinos
diferentes não passam no 2.4.4). Sem vínculo confirmado, ou com a leitura dos vínculos carregando ou em erro, nenhum link, e o Hoje não
ganha estado novo.

**O painel da aula (7.0).** Abre ao lado no computador e como folha de baixo a 360 px (o `Sheet`), por `?aula=<vinculoId>.<data>.<HHMM>`.
Dia, horário, turma, disciplina e sala; o `Textarea` **"O que vou dar"** até o dia da aula e **"O que foi dado"** depois, com o contador
(`aria-live="polite"`, até 500 caracteres) e o aviso de **não escrever nome de aluno**; "Salvar" e "Preparar esta aula". Dois cliques
mandam uma gravação. A falha diz "Não foi possível salvar. Tente de novo em instantes" e **guarda o texto**; a aula que saiu da grade
no meio diz isso, e o texto não foi salvo. "Preparar esta aula" leva ao Início com a turma marcada, sem criar conversa nem escrever o
texto. O foco volta ao cartão ao fechar.

**O endereço** leva só ids e datas, nunca texto de aula nem nome (regra 50, item 7; regra 20, item 9): `?ver=semana`, `?semana=` (a
segunda-feira; data inválida, ou semana que não toca o ano, abre a de hoje), `?turma=<turmaId>.<disciplinaId>` (formato errado é como
sem filtro; turma que não é dela mostra o vazio) e `?aula=`. Trocar de semana ou de filtro tira o `?aula=`.

**Os quatro estados (RF12).** Carregando ("Carregando a semana…"); erro com "Tentar de novo", e o foco vai ao título da semana quando a
nova leitura dá certo; vazio que diz por quê, e **só depois da leitura** (nunca durante o carregamento): "A coordenação ainda não
importou a grade", "O ano letivo ainda não começou", "Semana de recesso", "Sem aulas nesta semana" (com "Ver todas as turmas" quando há
filtro); com dado. Com a grade importada e sem calendário, as aulas aparecem com o aviso "O calendário da escola ainda não foi
importado". Feriado ou evento sem aula não é vazio: a tela mostra os dias com o que cai neles.

**Recomeço.** A chave é `['semana', segunda]`: cada semana é uma consulta, e a resposta lenta de uma não ocupa o lugar da outra. A
troca de escola e a pessoa seguinte na mesma aba esvaziam o cache; nada da escola anterior fica na tela da outra.


### 1.9 Prova no papel (F6b, tarefas 11.0 a 17.0)

A seção 1.8 é da Semana; esta é a das telas da prova no papel (D83, D89), escritas pelo `cenarios.md` §5 e §6. Cada bloco diz a tarefa que o constrói: **o painel é da 12.0**, e o lançamento à mão, a leitura, a
conferência e as duas leituras são das tarefas 13.0, 15.0 e 16.0, que conferem esta seção contra a tela que fizeram e levam a diferença como divergência. Em nenhuma tela a IA lê, corrige ou propõe nota: a leitura da folha é
de visão computacional no navegador, sem IA, e o professor confere (D55, D83). Os textos do papel não dizem "o Assistente corrige": dizem que a correção sai pelo gabarito. O lote (Revisar a correção) é o mesmo da prova online e continua com o selo de IA e a voz do Assistente, porque é entrega da função de correção de objetiva, que aplica o gabarito e a habilidade escritos pelo modelo (Arquiteto, 30/11; `techspec.md` da F6b, §9, triagem, item e).

**O painel no papel** (12.0; RF2, RF4, RF14). Mora no painel ao lado da atividade (Sheet; folha de baixo a 360 px), em Atividades, **no lugar de "Acompanhar"**: a prova no papel não tem relógio de aluno. A seção
**"Prova no papel"** traz, de cima para baixo:

- **A contagem**, "2 lidas · 5 faltam" ("1 falta" no singular), os números de `contagens` da API (a leitura que a API conta por situação; a folha substituída conta uma vez). Sob ela, **"Imprimir cadernos"** (44 px, `primario`), **"Ler folhas"**
  (link de 44 px, `secundario`, só com a prova aberta; leva à tela de leitura, 15.0) e, na prova com discursiva, **"Imprimir as discursivas"** (44 px, `secundario`; ver "A prova com discursiva", abaixo). "Imprimir cadernos" fica desligado quando nenhum aluno tem folha ativa, e o PDF baixa pela sessão, nunca por link.
- **"Encerrar e corrigir"** (17.0; RF15; botão `oficial` de 44 px, no rodapé do painel ao lado, no lugar do "Encerrar a atividade" da prova online). Só com a prova aberta. Abre a confirmação "Encerrar e corrigir", com a
  atividade, a turma, "Com respostas: <n> de <total> alunos", o que acontece ("A leitura das folhas fecha agora: depois disto não dá para ler, lançar à mão nem desfazer a leitura de ninguém. A correção sai pelo gabarito, e fica esperando
  você revisar e aprovar. Os alunos só veem o resultado depois disso.") e, na faixa de aviso, **"<n> alunos ficam sem folha. Eles entram na segunda chamada, se você abrir."** (**"1 aluno fica sem folha. Ele entra…"** no
  singular). O n é **quem tem a folha ainda por ler mais quem entrou depois e nunca teve folha** (`faltam` + `semFolha` de `GET …/papel/folhas`), relido quando a confirmação abre e a cada releitura de 15 s enquanto ela está
  aberta; com ninguém nessa situação, e sem a leitura (a rede falhou), a confirmação não diz a frase, e nunca diz zero. Um pedido só, mesmo com dois cliques; a falha fica na confirmação, em português, e sai ao reabrir. O painel da
  atividade no papel aberta não diz "Os alunos estão respondendo" nem "encerra sozinha" (nada encerra a prova no papel sozinho): diz "A prova é no papel. Depois dela, leia as folhas e encerre: a correção sai pelo gabarito e espera você aprovar." Encerrada, com a correção
  esperando, diz "A correção pelo gabarito espera você. Revise os destaques e aprove antes de os alunos verem o diagnóstico.", e não "O Assistente corrigiu". A situação da atividade, no cartão da lista e no painel, é
  **"Aberta · no papel · 3 de 30 alunos com respostas"** ("Encerrada · no papel · …"; "1 de 1 aluno com respostas"): nem "para a turma", nem "avaliativa" (o papel sempre é), nem "enviaram", porque no papel ninguém envia (correção `textos-do-papel`).
- **"Imprima os cadernos e, depois da prova, leia as folhas."**, o convite, só com a leitura terminada, com alunos e nada lido ainda. **"Esta turma ainda não tem alunos."** quando a lista vem vazia. Carregando
  ("Carregando as folhas da prova…") e erro ("Não foi possível carregar as folhas. Tente de novo." com "Tentar de novo", só quando não há leitura nenhuma: a releitura que falha deixa a última lista) nunca mostram o convite.
- **Um cartão por aluno**, em ordem de nome (nunca de situação), com a situação da folha **em texto**: "Sem folha" (entrou depois da aplicação), "Falta ler", "Lida" e "Lançada à mão". Dois com o mesmo nome ganham
  "(1 de 2)" e "(2 de 2)". Com a prova aberta, quem não tem folha tem **"Imprimir caderno"** (a folha nasce e o PDF dele baixa, e o foco vai ao cartão), e os outros, **"Reimprimir"**, que abre a confirmação
  "A folha atual de <nome> deixa de valer." (`perigo`, o aluno e a prova no resumo) e só então grava o código novo, relê a lista e baixa o PDF daquele aluno. Encerrada a prova, o cartão perde as duas ações e
  o painel perde "Ler folhas" e "Encerrar e corrigir": a API as recusa (RF12). O botão de cada cartão é o `compacto` (nunca abaixo de 24 px, que o e2e mede), e o nome acessível diz o aluno ("Reimprimir a folha de Ana Souza").
- **O PDF** é um por vez (o limite do usuário): enquanto baixa, "Gerando o PDF…" e nenhum botão de imprimir aceita outro clique. O `429` diz de quem é o limite: "Seu PDF ainda está sendo gerado. Espere ele baixar."
  (o do próprio usuário) ou "Muitos PDFs sendo gerados agora. Tente de novo em um minuto." (a escola, ou a instância); qualquer outra falha, "Não foi possível gerar o PDF. Tente de novo."
- **O erro de gravar** (reimprimir; e, nas outras tarefas, desfazer, lançar à mão e confirmar a conferência) diz **"Não foi possível salvar. Tente de novo em instantes."**: no diálogo, quando ele está aberto, e ao
  lado da lista quando não há diálogo. Ao reabrir a confirmação, a falha anterior sai.
- **A prova com discursiva** (assistente-e-papel-na-discursiva; RF4, RF5). **"Imprimir as discursivas"** baixa a folha delas, uma cópia sem nome de ninguém, também com a prova encerrada; divide o "um PDF por vez" com os cadernos.
  Na prova com objetiva, a tela lê o artefato para saber se há discursiva, e o botão entra por último; falhando essa leitura, diz "Não foi possível saber se esta prova tem discursivas. Tente de novo." com "Tentar de novo". Encerrada,
  o cartão de cada aluno do lote diz **"Discursivas: N de M lançadas"** ("1 de 1 lançada"), com os números da API; quem não é do lote não diz nada. Encerrada e com alguém no lote, há **"Lançar as discursivas"**, que abre a tela
  da seção 1.10, Parte D.
- **A prova sem objetiva** (só discursivas, ou a redação) não tem folha a ler: não há "Imprimir cadernos", "Ler folhas", "Lançar à mão", "Reimprimir" nem "Imprimir caderno". "Imprimir as discursivas" é o botão `primario`. A
  contagem é **"1 presente · 2 sem presença marcada"** (quem entrou depois está entre os sem presença), o convite, "Imprima as discursivas e, depois da prova, marque quem esteve presente.", e a situação de cada cartão, **"Presente"**
  ou **"Sem presença marcada"**. Com a prova aberta, cada cartão tem **"Marcar presente"** (44 px; "Marcando…" enquanto grava, sem travar o dos outros; o nome acessível diz o aluno) ou **"Desfazer"** (`compacto`), que confirma antes
  ("<nome> deixa de contar como presente, e sem presença não há discursiva a lançar."). A falha fica no cartão do aluno: "Não foi possível marcar a presença: a prova pode ter sido encerrada." (a API responde que não a encontra) ou a
  do erro de gravar. Gravou ou não, a lista e a atividade são relidas, e o foco vai ao cartão. A situação da atividade diz **"… · no papel · 1 de 3 alunos presentes"**, e a frase do painel aberto, "A prova é no papel. Depois dela,
  marque quem esteve presente e encerre: a correção das discursivas é sua.". O botão do rodapé é **"Encerrar a prova"**, e a confirmação diz "Presentes: <n> de <total> alunos", que a presença fecha e que o Assistente não corrige
  nada, e na faixa de aviso "<n> alunos ficam sem presença marcada. Eles entram na segunda chamada, se você abrir." ("1 aluno fica … Ele entra…"). Encerrada sem ninguém presente: "Nenhum aluno teve a presença marcada: não há
  discursiva para lançar.". Em nenhuma atividade sem objetiva, no papel ou na tela, o texto diz que o Assistente corrige: a correção esperando diz "A correção das discursivas é sua. Aprove antes de os alunos verem o resultado." (D55).
- A lista é relida a cada 15 s com a prova aberta e a janela à vista, e sai da memória com o painel (`gcTime: 0`): voltar da leitura relê as contagens, e a segunda pessoa na mesma aba não lê a lista da anterior (a
  chave leva a pessoa da sessão e a aplicação). O código da folha **nunca aparece na tela**. A tela não diz versão, ordem, nota, conceito nem pontuação.
- **A 1366 × 768** a página não rola: rola o painel ao lado (a turma de 45 alunos cabe por dentro). **A 360 px** não há rolagem horizontal.

**Lançar à mão** (13.0; RF12). Na folha de baixo (painel ao lado no computador), por aluno com folha ativa (`falta`, `lida` ou `manual`), com a prova aberta: **"Lançar à mão"** no cartão, ao lado de "Reimprimir" (o nome acessível diz o
aluno: "Lançar à mão as respostas de Ana Souza"). A folha tem o nome do aluno, a frase "Marque o que o aluno respondeu em cada questão, na ordem do caderno dele." e **uma linha por posição do caderno** ("Questão 1" a "Questão n", com
n as questões da prova), cada uma com A, B, C, D, "Em branco" e "Anulada (conta como erro)" em alvos de 44 px de altura (o círculo tem 24 px). **Nenhuma linha começa marcada** (a não ser o que este painel já gravou para o aluno):
"Em branco" é uma escolha. "Salvar" com linha sem marca não manda nada: diz "Marque uma opção em cada questão.", escreve "falta marcar" na linha e leva o foco à primeira. "Salvar" desliga os botões e as opções ("Salvando…"); "Cancelar", "Fechar" e
Esc continuam livres. Por cima de respostas que já existem, a API recusa (`409`) e a tela pergunta, num diálogo de confirmação: **"<nome> já tem respostas (lida). Trocar pelas suas?"** (ou "(lançada à mão)"; sem a situação na
lista, sem o parêntese), com "Trocar pelas minhas" e "Cancelar" (que deixa a folha aberta, com as marcas). **"Desfazer leitura"**, no cartão de quem tem respostas (lida ou lançada à mão), confirma antes: "As respostas de
<nome> saem. A folha pode ser lida de novo." O erro de salvar e o de desfazer dizem "Não foi possível salvar. Tente de novo em instantes.", na folha ou no diálogo, onde a pessoa está. A folha não lê nada do servidor (a API
não tem leitura das marcas): o "carregando" dela é o salvar. A 360 px a folha rola por dentro, o "Salvar" fica à vista no rodapé, e a página não rola nem de lado.

**A leitura** (15.0; RF5 a RF8, RF14). Tela de foco (`isTelaDeFoco`), na escola ativa: a câmera traseira (parada quando a aba sai da frente) ou "Escolher fotos", com o aviso fixo "Essas fotos têm o nome dos
alunos. Apague-as do aparelho e da nuvem depois da leitura." Pedindo a câmera; "Sem câmera. Escolha as fotos das folhas."; lista não carregada ("Não foi possível carregar a turma. Tente de novo."); lendo; com linhas
(`aria-live="polite"`): "Lida: <nome>", "Enviando: <nome>", "Confira <n> questões", "Não enviada, tentando de novo", "Esta folha não é desta prova.", e as dicas "A folha inteira na foto" e "Mais luz". As contagens locais (lidas, em
conferência, não enviadas) e o painel atendem o RF14, escritas "<n> lidas · <n> em conferência · <n> não enviadas". Os três botões são de 44 px: **"Escolher fotos"**, **"Terminar a leitura"** (com folha em
conferência, enviando, não enviada ou recusada, confirma antes: "As folhas que ainda não foram enviadas ou conferidas precisam ser lidas de novo.", com "Continuar lendo" antes de "Terminar a leitura") e **"Sair"**, sempre à vista (D59); e um
"Voltar" no alto, que passa pela mesma regra do "Terminar a leitura" (com folha pendente, pergunta antes). **"Sair" não pergunta**, de propósito: sair da sessão nunca é mais difícil que entrar (D59), e o aviso do navegador cobre o fechar da aba. A
folha "Não enviada" ou recusada conta como pendente. A "Não enviada" sai de novo sozinha ou lida de novo; a recusada diz "Não foi possível salvar. Escolha a foto desta folha de novo." e só volta pela foto: a câmera não a reenvia. Enquanto o leitor baixa, a tela diz "Preparando a leitura…"; se ele não abrir: "Não foi possível preparar a leitura. Tente de novo.", com "Tentar de novo" e "Recarregar a página" (o navegador pode guardar o `import()` que falhou). Com a câmera ligada e nenhuma linha ainda: "Aponte a câmera para uma folha inteira, com o código à vista." A folha "Enviando" conta como pendente desde a correção `leitura-com-folha-enviando` (regra 80, item 6: terminar descarta o envio que espera vaga). A lista mostra o nome dos
alunos, e a conferência e as duas leituras mostram as marcas de um aluno: a tela de leitura não é para projetar à turma, e em projeção de sala a professora confere o que está na tela antes (AIA da correção, 1.10). A foto escolhida nunca aparece na tela, e a que não é de uma folha da lista diz "Foto <n>: Esta folha não é desta prova." Alvos de 44 px em "Ler folhas".

**A conferência** (16.0; RF8). Na linha da folha com dúvida, o botão **"Conferir"** (nome acessível "Conferir a folha de <nome>", 44 px) abre o painel **"Conferir a folha"**: a primeira linha é o nome ("<nome> · 1 de 2" quando a
folha tem mais de uma dúvida), depois "Veja a linha da folha e escolha o que o aluno marcou nesta questão.", o recorte da linha (nome acessível "Questão 7 da folha de <nome>"; pintado na tela, nunca imagem) e, num grupo "Questão 7", as seis
escolhas, A, B, C, D, "Em branco" e "Anulada (conta como erro)", **nenhuma marcada de saída**, de 44 px, em uma coluna a 360 px e em duas no computador. **"Confirmar"** (44 px, no rodapé) sem escolha diz "Escolha uma opção." e leva o foco à primeira; com a escolha, a
questão confirmada vai com `conferida: true` e as outras com `false`. A folha com duas dúvidas abre a segunda ao confirmar a primeira, sem a escolha nem a imagem da anterior; só a última confirmada manda a folha, e a linha vira "Lida: <nome>". Sem o
recorte (o leitor não o mandou) a tela diz "Não foi possível mostrar a linha desta questão. Escolha a foto desta folha de novo." e não deixa escolher. O erro de gravar diz "Não foi possível salvar. Tente de novo em instantes." no painel, que continua aberto com
a escolha. Foco preso nele e devolvido ao fechar; "Fechar" e o Esc ficam livres, também gravando (D59), e fechar deixa a folha em "Confira <n> questões".

**As duas leituras** (16.0; RF11, `409`). O painel **"Duas leituras"**, que abre sozinho quando a confirmação da conferência recebe o `409` e, na folha que a fila mandou e a API recusou ("Esta folha já foi lida com outras marcas."), só quando a pessoa
toca **"Ver as duas leituras"** (nome acessível "Ver as duas leituras de <nome>", 44 px). Diz "Esta folha já foi lida com outras marcas." e mostra a "Leitura anterior" (as marcas que a API já tem) e a "Leitura nova", cada uma com "Questão <n>: <rótulo>" na posição do
caderno e " · diferente" em texto nas que diferem; **empilhadas a 360 px** e lado a lado no computador. **"Ficar com a anterior"** não manda nada e a linha diz "Leitura anterior mantida: <nome>" (conta como lida); **"Usar a nova"** manda a mesma leitura com
`substituir: true` e a linha vira "Lida: <nome>". Os dois são de 44 px, ficam desligados enquanto salva, e o erro diz "Não foi possível salvar. Tente de novo em instantes.". Sem as marcas da API no `409`, a linha só diz "Esta folha já foi lida com outras marcas." e não abre o painel. Trocar é auditado.

**O lote da prova no papel** (17.0; RF16; é a tela "Revisar a correção" da seção 1.4, com o que o papel acrescenta). Cada aluno diz **como a resposta entrou**, em texto: "lida", **"conferida nas questões 3 e 7"**
(na numeração original, a do lote, e não a do caderno do aluno, em ordem; "conferida na questão 3" quando é uma) ou "lançada à mão". Um aluno é uma origem só (a mão primeiro, depois a conferida, depois a lida, como as contagens do
registro da validação). **"Conferida" diz que a professora resolveu a dúvida na tela, nunca que abriu a foto** (D56; AIA da correção, 1.10), e a frase não é somada por aluno entre provas nem por professor. Na aba Destaques, vem na linha de
cada destaque; na aba Outras, na coluna **"Como entrou"** (na prova online a coluna não existe, e nenhuma dessas frases); no painel do destaque aberto, "Como entrou: lida." (ou a frase do aluno). **Anuladas:** o resumo por
questão ganha a coluna **"Anuladas"**, só quando o lote tem questão anulada, com "2 anuladas" (1 no singular) na questão que tem e "Nenhuma" na que não traz a chave; e a questão anulada, aberta no destaque, diz **"Anulada (conta como
erro)"** e "Errou", nunca "Em branco" nem "Não respondeu". **O padrão de erro** diz só "A mesma alternativa em todas as questões respondidas.", com ou sem questão anulada no lote: a anulada não é alternativa escolhida e não o causa, e nenhuma frase fala da turma (D88). A faixa de números diz "Quem ficou sem folha lida ou lançada não tem correção."
no lugar de "Quem não abriu a atividade não tem correção.". O lote não fala em nota, conceito nem pontuação, e a 360 px a tabela vira lista, com os mesmos rótulos. **O aluno** (10.0 e 18.0) está na seção 2: vê "Prova no papel · <dia>"
no lugar de "Você respondeu" e "Enviada em".

**O gabarito corrigido no lote do papel** (correcao-e-atencao, 10.0) é o da seção 1.4: o botão por questão, o diálogo, o resultado por turma e o quadro "O que mudou no gabarito", com a questão na numeração original, a do lote, e não a do caderno do aluno. A resposta anulada na folha continua anulada, e conta como erro com qualquer gabarito.

### 1.10 Discursiva e redação (F6c, tarefas 11.0 a 15.0)

A seção 1.9 é do papel; esta é a das telas da discursiva e da redação (D55), escritas pelo `cenarios.md` §6. **A tarefa 11.0 constrói o primeiro bloco** (escrever à mão, o editor e o aplicar), **a 12.0 constrói a Parte A**, a do aluno que responde, e **a tarefa 13.0 da F6c constrói a Parte B**, a da professora que corrige questão por questão; **a 14.0 constrói a Parte C**, a de Aprovar com discursivas: o "Faltam N", o diálogo e "Rever correção"; **a 15.0 acrescenta à Parte A o resultado**, o que o aluno lê depois da aprovação; a **Parte D**, o lançamento das discursivas no papel, é da assistente-e-papel-na-discursiva (tarefa 12.0), e **a tarefa 13.0 da assistente-e-papel-na-discursiva acrescenta ao resultado da Parte A o papel**: "Sua resposta está na folha que você entregou.". Em nenhuma tela a IA escreve, corrige, avalia ou propõe nada sobre o texto do aluno: **nenhum campo
de resposta ou de correção vem preenchido**, o documento escrito à mão não leva assinatura nem selo de IA, e o vocabulário de nota (nota, conceito, pontuação) não aparece (D55, regra 70, item 2a). O enunciado e a rubrica podem ser gerados pelo Assistente antes da aplicação (seção 1.2); o documento gerado leva a assinatura e o selo.

**Escrever à mão** (Criados). O botão **"Escrever à mão"** (`secundario`, compacto) fica no cabeçalho de Criados, ao lado dos filtros, e abre o diálogo **"Escrever à mão"** (mesmo `Dialog`, rolando por dentro; a página
não rola a 1366 × 768, e a 360 px não há rolagem de lado). De cima para baixo: o grupo **"O que você vai escrever"** (cartões de opção **"Uma redação"**, que abre marcada, e **"Questões discursivas"**; trocar de um para
o outro zera o que foi escrito), a escolha **"Turma e disciplina"**, o campo **"Título"** (até 160 caracteres), e o formulário da questão (abaixo). A habilidade da BNCC se escolhe depois, no documento criado, e o diálogo
diz isso numa frase. **"Criar"** é o único botão cheio; **"Cancelar"** é `secundario`. A falha de criar fica no diálogo, em `role="alert"`, com "Não foi possível criar a atividade. Tente de novo em instantes.", e **o que
foi escrito fica**. O reenvio do mesmo corpo repete a chave de envio (a API devolve a atividade já gravada, e nunca uma segunda); mudado o título, a turma ou qualquer campo, a chave é outra. Sem turma confirmada, a tela
diz que o vínculo precisa ser confirmado, e "Criar" fica desligado.

**O formulário da questão.** Um `fieldset` por questão, com a legenda "Discursiva 3" (a numeração segue as objetivas) ou "Redação". Cada campo tem rótulo, contador de caracteres quando tem teto (**enunciado** até 1.200;
**tema** da redação até 600; **texto motivador**, só na redação e opcional, até 3.000) e o erro **ao lado do campo**, ligado a ele por `aria-describedby`. Redação tem ainda **"Gênero"** (obrigatório, até 80). O **"Limite
de caracteres da resposta"** vai de 100 a 1.500 na discursiva e de 500 a 5.000 na redação, e a dica do campo diz o intervalo. **A rubrica** é um `fieldset` por critério (1 a 6), com o **"Nome do critério N"** (até 80)
e de 2 a 6 níveis, cada um com **"Nome do nível N do critério M"** (até 40; pode ser um número, como 120) e **"Descrição do nível …"** (até 400). Os controles **"Acrescentar critério"**, **"Acrescentar nível"**,
**"Remover o critério"**, **"Remover o nível"** e **"Remover a discursiva"** têm 44 px no celular e nunca menos de 24 px no computador; no limite, o controle de mais não acrescenta e a tela diz o limite ("A rubrica tem
no máximo 6 critérios."), e o mínimo (um critério, dois níveis) não sai. Os níveis valem na ordem em que a professora os escreve.

**O editor no documento** (Conteúdo do artefato). A leitura mostra cada questão numerada **depois das objetivas**, com o enunciado, o limite de caracteres, a habilidade e a rubrica. Na discursiva gerada, a página do material vem no enunciado (o chip e a miniatura, como na objetiva) e nas fontes; na atividade sem objetiva (o artefato do cartão Rubrica) sem trecho no material, a questão diz **"Rubrica sem página do material"**. A escrita à mão não diz nem uma coisa nem outra, salvo a acrescentada ao artefato do cartão Rubrica, que a tela não distingue da gerada (`cenarios.md` §6 da assistente-e-papel-na-discursiva). O editor não muda a citação: salva de volta a que a geração gravou. **"Editar as discursivas"** (ou "Editar a
redação"; **"Acrescentar discursiva"** na atividade gerada que ainda não tem) abre o formulário no lugar, com **"Salvar"** (o único botão cheio) e **"Cancelar"**. O pedido leva **a lista inteira**, e a resposta volta à
leitura. A falha de salvar diz "Não foi possível salvar as discursivas. Tente de novo em instantes." em `role="alert"`, e **o que foi escrito fica**. Depois que a atividade vai à turma ou ganha versão adaptada, o
documento é só leitura e diz o porquê ("As discursivas e a rubrica não mudam depois que a atividade vai à turma ou ganha versão adaptada. Para mudá-las, escreva outra atividade."); a versão adaptada repete a origem e
diz isso. Se outra aba aplicar a atividade enquanto a professora escreve, o salvar recebe `CONFLITO`: o editor fecha, a leitura é relida e a frase diz que **nada foi salvo e por quê**. O documento escrito à mão diz "Escrita
por você." e "escrito em", no lugar da assinatura do Assistente; o interruptor "Gabarito" só aparece com objetiva. Na versão adaptada que leva discursiva e pediu Linguagem direta, Enunciado simplificado ou Leitura de apoio,
**a tela diz, antes de a professora aprovar**, que essas adaptações mudam só as questões objetivas e que o enunciado e a rubrica ficam como ela escreveu.

**Aplicar com discursiva** (aba "Na turma"). O diálogo **"Aplicar à turma"** ganha, só quando a atividade tem discursiva, dois interruptores de 44 px, **ligados** ao abrir, cada um com o que faz embaixo: **"O aluno lê a
rubrica antes de responder"** e **"Correção cega"**. O resumo antes de confirmar diz "Questões: 3 objetivas e 2 discursivas" (ou "1 redação"), "Rubrica: O aluno a lê antes de responder" e "Correção: Às cegas" (ou "O aluno
não a lê" e "Com o nome do aluno"). O efeito diz que **a correção das discursivas é da professora**, questão por questão. Fechar e abrir de novo devolve os dois interruptores a ligados.

**No papel, com discursiva** (assistente-e-papel-na-discursiva; RF4). "No papel" vale para a avaliativa com discursiva. Escolhido, o interruptor da rubrica passa a ser **"Imprimir a rubrica na folha das discursivas"**, e **não há
"Correção cega"**: no lugar dela, "No papel não há correção às cegas: o aluno escreve o nome na folha, e você lança os níveis pelo nome dele." (o pedido não leva `correcaoCega`). O resumo diz "Rubrica: Sai impressa na folha das
discursivas" (ou "Não sai na folha das discursivas") e "Correção: Com o nome do aluno". Com objetiva e discursiva, o efeito é o do papel mais "As discursivas saem numa folha à parte, e a correção delas é sua: o Assistente não corrige
nem sugere nível.". **Sem objetiva** não há caderno: o diálogo não pede "Versões" nem embaralhar, o resumo diz "no papel" sem contar versão, e o efeito diz que a professora imprime a folha das discursivas, marca quem esteve presente,
encerra e lança. Quem volta a "É prática" vê de novo a rubrica na tela e a correção cega.

**Parte A — o aluno responde** (12.0; `cenarios.md` §6, "Aluno"). A discursiva e a redação são itens da mesma atividade e da mesma prova em foco, **depois das objetivas**, no mapa das questões ("Questão 4 de 6"), com o estado de cada um
("respondida", "sem resposta", "resposta ainda não salva"). Em nenhum item a IA lê, comenta ou sugere nada sobre o texto (D55): **não há "Pedir ajuda ao Tutor" na discursiva** (a objetiva da mesma atividade o mantém), nenhum campo vem
preenchido, e a tela não diz nota, conceito nem pontuação. A rubrica que a professora mostra ao aluno é lida, nunca pontuada na tela.

- **O cartão do item.** Duas colunas a partir de 1024 px, uma só abaixo disso. Na esquerda, o enunciado (na redação, o rótulo **"Tema"**, o **"Gênero:"** e o **"Texto motivador"**, quando há) e a **rubrica recolhível**: o botão
  **"Ver a rubrica"** / **"Esconder a rubrica"** (`aria-expanded`, 44 px) abre os critérios e os níveis como a professora os escreveu, e a rubrica chega **recolhida**. Sem rubrica (a professora não a mostra), não há botão. Na direita,
  o campo **"Sua resposta"** (discursiva) ou **"Sua redação"**, o contador e o estado.
- **O campo.** Não tem `onPaste`: colar não é vedado nem avisado (D57), e o único efeito é o do próprio texto. O limite é o do item (100 a 1.500, ou 500 a 5.000 na redação), **contado por pontos de código** com a mesma função da API
  (`countCaracteres`): o emoji conta 1, e o último caractere além do limite não entra. O contador diz **"Faltam 1.486 caracteres"**, "Falta 1 caractere" e **"Você chegou ao limite de 1.500 caracteres."**.
- **O estado**, em região `role="status"` (na prova em foco, "Salvando…" e "Resposta salva" são anunciados pela faixa do topo, e a falha e o aviso de outra janela têm a região de status deles): **"Salvando o texto…"** enquanto o servidor não confirmou, **"Resposta salva"** **só** com a confirmação do servidor, e nunca sobre o texto
  de outra janela. A falha que não diz se gravou ("Não foi possível confirmar agora se o texto foi salvo, e ele pode ter sido. O texto continua aqui, e a tela tenta de novo sozinha.") deixa o texto na tela, vermelha, com
  **"Tentar salvar agora"** (44 px) e o mapa em "resposta ainda não salva"; o aviso sai quando grava. **A rubrica aberta continua aberta** durante a falha.
- **Quando grava.** Pausa de 3 s, **desde que a gravação anterior tenha 10 s** (a pausa que chega antes espera o intervalo: no máximo 6 por minuto, escrevendo em rajadas ou sem parar); a cada 10 s de quem digita sem parar (5 s no último minuto, **pelo relógio do servidor**, nunca o do computador); e na hora ao sair do campo, ao enviar, em `pagehide` e `visibilitychange` e em "Tentar salvar agora". Depois de uma falha que passa sozinha, nem a pausa nem o intervalo mandam antes de o recuo (2, 4, 8 e 15 s) vencer.
  O espelho da aba recebe o texto a cada segundo de pausa e o devolve no F5 ao mesmo aluno (ver `docs/lgpd.md`).
- **Duas janelas.** A resposta com `sequencia` maior que a mandada é de outra janela: a tela relê o texto, avisa **"Sua resposta foi alterada em outra janela"** na região de estado e **não** diz "Resposta salva".
- **Tempo e encerramento.** `TEMPO_ESGOTADO` (com o limite vencido pelo relógio do servidor) e `ATIVIDADE_ENCERRADA` fecham o campo para escrita e dizem **"Vale o último texto salvo."**; o texto que não chegou ao
  servidor não é dado por salvo, e o envio não o esconde. **A extensão do limite desfaz a recusa por tempo**: o campo volta a aceitar texto, e o texto sobe e fica salvo. O campo é a caixa dos campos do produto (borda de 2 px, fundo `campo`) e, fechado, vira `fundo-suave`.
- **A rubrica e a aprovação.** A rubrica que o aluno lê é a que a professora aplicou: escrita por ela (11.0) ou gerada pelo Assistente (o cartão Rubrica ou "Discursivas" na Atividade, seção 1.2) e revisada por ela. Gerada, ela é saída de IA, e a aprovação registrada dela (regra 70, item 3) é a aplicação feita pela professora.
- **Enviar.** "Enviar a atividade" grava na hora o texto pendente, e com texto ainda não confirmado o envio fica **desligado** e o diálogo diz "Uma resposta ainda não foi salva." Sair nunca é mais difícil que entrar (D59):
  "Sair da prova" grava e sai em um toque.
- **O tamanho.** A 1366 × 768 a página da prova em foco **não rola** (`paginaNaoRola`): o enunciado e a rubrica rolam **por dentro** (grupo "Enunciado e rubrica", com foco e nome) e o campo ocupa o resto da altura, com
  a redação de 5.000 caracteres e a rubrica abertas. A 360 px o cartão é uma coluna, sem rolagem de lado, e os alvos de toque têm 44 px.

**Parte A, o resultado** (15.0; `cenarios.md` §1, RF17, e §6, "Resultado"). Depois que a professora aprova o lote, "Seu resultado" (a tela da atividade, seção 2) leva, **depois** do bloco da correção de objetiva e **fora** dele, a seção das discursivas:
**"Questões discursivas"**, ou **"Sua redação"** quando o único item é a redação. A IA não escreveu nada ali (D55): a seção não leva a assinatura da função nem o selo "IA", e quem assina é a pessoa.

- **O item.** Um por discursiva, na ordem da atividade: o título (**"Discursiva 4"** ou **"Redação"**), o enunciado (na redação, o rótulo **"Tema"**, o **"Gênero:"** e o **"Texto motivador"**, como na prova), **"Seu texto"** com o que o aluno escreveu, a **rubrica**, a
  **devolutiva** e **"Corrigida por <nome>"**. **Na prova no papel** (assistente-e-papel-na-discursiva, 13.0; RF5) o texto do aluno não entra no sistema, e o diagnóstico manda `texto` nulo: a seção passa a **"Sua resposta"** e diz **"Sua resposta está na folha que você entregou."**, sem bloco de texto vazio
  (o `texto` vazio da prova online não é nulo, e segue "Seu texto"). O nível marcado, a devolutiva e **"Corrigida por <nome>"** são os da correção **aprovada**: a versão pendente ou reaberta não vem do servidor, e a tela mostra só a frase da folha. A pessoa que saiu da escola aparece como **"Corrigida por quem dava aula para a turma"**, nunca com um id.
- **A rubrica.** Todos os critérios e todos os níveis, **na ordem em que a professora os escreveu**; o nível que ela marcou em cada critério traz o selo **"Nível marcado"** e a borda escura (a marca é texto e forma, nunca só cor). Nada é somado, convertido, ordenado
  nem comparado: o nível "120" de um critério não é o de outro, e a tela não diz total, soma, média, percentual, "de 1.000", nota, conceito nem pontuação (`VOCABULARIO_DE_NOTA`).
- **Em branco.** A resposta em branco diz **"Você não respondeu esta questão."** no lugar do texto, **sem rubrica** (não há nível a marcar) e com a devolutiva se a professora escreveu uma; sem correção nenhuma, não há "Corrigida por". No papel é a em branco que a professora marcou no lançamento, e ela
  não diz "na folha".
- **Na mista**, o bloco da correção de objetiva segue com a assinatura, "Correção aprovada por …", "Você acertou N de M" e as habilidades, e a seção das discursivas vem abaixo dele. **Na redação (`total = 0`)** o bloco da IA não existe: nada de "0 de 0", resumo de acerto,
  "Acertos por habilidade", "Questão por questão", assinatura ou selo da correção por IA, nem "Correção aprovada por". "Como estou indo" não traz esse lote: a memória do Tutor o manda sem resultado, e a tela mostra só o que tem resumo (o da mista entra, com o total das objetivas).
- **O tamanho.** A 1366 × 768 a página **não rola** (`paginaNaoRola`): a lista das discursivas **rola por dentro** (grupo **"Respostas escritas e corrigidas"**, com nome e foco no teclado), com a redação de 5.000 caracteres e a rubrica de 5 critérios × 6 níveis. **Na mista** o resultado inteiro (o bloco da objetiva e as discursivas) rola por dentro numa região só (grupo **"Objetivas e discursivas"**, com nome e foco), e nenhuma das duas listas rola sozinha: duas rolagens uma dentro da outra, mais a da página, passavam da janela em 340 px. A 360 px é uma coluna, a página
  rola na vertical e nada rola de lado.

**Parte B — a professora corrige** (13.0; `cenarios.md` §6, "Corrigir"). Em Aprovar, a seção **"Questões discursivas"** (só quando a atividade tem discursiva) lista cada questão com "Questão N · \<quantas esperam correção\>" e o link **"Corrigir"** (`aria-label` "Corrigir a questão N", 44 px) para
`/professor/corrigir/<atividade>/<N>`. Na prova **no papel** não há esse link: lá a professora lança por aluno (Parte D). As rotas só respondem com a aplicação **encerrada**; antes disso, ou sendo a questão objetiva, a tela diz **"Esta correção não está disponível"**, com o porquê e o link "Voltar para a correção". Em nenhuma parte a IA lê, resume, avalia ou propõe nada
sobre o texto (D55): **nenhum nível vem marcado e nenhuma devolutiva vem escrita**, a tela não leva selo de IA e não diz nota, conceito nem pontuação.

- **A abertura.** A tela abre na **primeira resposta que espera correção** (com 3 corrigidas, na 4ª); sem nenhuma pendente, na primeira. O endereço colado de novo recomeça assim, sem rascunho: o rascunho só vive na tela aberta, em memória, nunca em `localStorage` nem no endereço.
- **A resposta.** O título é **"Resposta 7"** e a posição, **"7 de 32"**: **na cega nenhum nome nem id de aluno está na árvore, no cache nem no console** (regra 20, item 4), e a frase "Correção às cegas: o nome do aluno aparece quando todas as discursivas da atividade estiverem corrigidas." diz até quando. Quando a
  leitura já traz o nome (correção não cega, ou todas as discursivas corrigidas), ele aparece junto do título. O texto é lido num grupo **"Texto da resposta"** (foco e nome, rola por dentro), com o enunciado (na redação, **"Tema e texto motivador"**, com o gênero) recolhido num `<details>`. A resposta **em branco** diz "Sem resposta: o aluno abriu a prova e não escreveu nada nesta questão.",
  não tem rubrica para marcar e aceita devolutiva.
- **A correção.** O grupo **"Rubrica"** tem **um `fieldset` por critério**, com o nome dele na legenda e um rádio por nível (rótulo inteiro de 44 px, com o nome e a descrição do nível, como a professora os escreveu); **a devolutiva** ("Devolutiva para o aluno") tem contador "120 de 1.500 caracteres" (3.000 na redação),
  contado por pontos de código como a API. **Devolutiva vazia com os níveis marcados avisa e salva**: "Sem devolutiva: o aluno verá só os níveis que você marcou. Você pode salvar assim." (`role="status"`). O botão principal fica desligado enquanto falta um nível, e a barra diz por quê.
- **O rodapé** (preso embaixo, 44 px) tem **"Anterior"**, **"Deixar para depois"** (vai à seguinte sem gravar; o que foi escrito fica no rascunho) e o principal, **"Salvar e ir para a próxima"** (**"Salvar e voltar à correção"** na última, que volta a Aprovar). Ao abrir a seguinte, **o foco vai ao título dela**, e os níveis e o texto da devolutiva da anterior não passam
  para ela. Com o pedido no ar, o rodapé diz "Salvando…" e **nenhum botão leva a outra resposta**; o salvar que responde depois de a professora sair da tela não navega nem escreve no rascunho de ninguém.
- **A falha.** O erro vem em `role="alert"`; a que não diz se gravou ("Não foi possível confirmar se a correção desta resposta foi salva, e ela pode ter sido. O que você marcou e escreveu continua aqui. Salve de novo.") **mantém os níveis e a devolutiva**. O conflito (a correção já foi aprovada) e a resposta que saiu da lista
  ("Esta resposta não está mais na lista. A tela abriu a primeira que espera correção.") têm frase própria, e o foco nunca fica no que sumiu.
- **A correção aprovada** abre **somente leitura** ("Esta correção já foi aprovada. O aluno a lê, e ela não muda por esta tela."), sem botão de salvar.
- **Os estados.** Carregando ("Carregando as respostas…"), **vazio** ("Nenhuma resposta nesta questão", só com a leitura terminada e sem erro, nunca no lugar do erro), erro (a frase do catálogo e "Tentar de novo") e com dado. **A troca de escola (D87)** e o fim da sessão esvaziam o cache, o rascunho e a resposta aberta, e a casca leva a tela embora.
- **O tamanho.** A 1366 × 768 a página **não rola** (`paginaNaoRola`): em duas colunas, o texto da resposta e a rubrica **rolam por dentro**, e o botão fica à vista, com a redação de 5.000 caracteres e a rubrica de 5 critérios × 6 níveis. A 360 px é uma coluna, **só rolagem vertical**, sem rolagem de lado, o rodapé preso e os alvos de 44 px.

**Parte C — a professora aprova e revê** (14.0; `cenarios.md` §1, RF11, RF15 e RF16; Tech Spec §4 e §7b(d)). A tela Aprovar dos lotes com discursiva:

- **"Faltam N discursivas"** (**"Falta 1 discursiva"** no singular) vem **junto do botão travado**, na barra presa, e diz o número que a API manda (`discursivasPendentes`, somadas as questões): a em branco não conta. O porquê do botão desligado cita as duas coisas ("Abra os 2 destaques que faltam e corrija as discursivas que faltam para liberar a aprovação."), o leitor de tela o lê junto do botão (`aria-describedby`), e quem libera é a API (`podeAprovar`). Aprovar que a API recusa com `DISCURSIVAS_PENDENTES` vira aviso calmo, com a tela relida.
- **O diálogo de aprovar** mostra a atividade, a turma, as correções e os destaques abertos e, com discursiva, **quatro linhas lidas da rota, nunca contadas na tela**: "Discursivas corrigidas", "Discursivas em branco", "Correção às cegas" (sim, todas sem o nome do aluno, ou não, ao menos uma com o nome à vista) e "Corrigidas por" (a pessoa que saiu da escola aparece como "pessoa que não está mais na escola", nunca como id). O efeito diz que os níveis e a devolutiva que ela escreveu chegam aos alunos. **A falha que a tela não conhece diz "Não foi possível aprovar. Nada foi publicado. Tente de novo em instantes."** e o lote segue pendente: nada aparece como aprovado antes da resposta.
- **O lote sem objetiva (a redação)** não tem "0 de 0", cartão de acerto médio, aba "Resumo", assinatura de função nem selo de IA: o Assistente não corrigiu nada, e a tela diz "Você corrigiu as discursivas, resposta por resposta. Nada chega aos alunos antes da sua aprovação." O efeito de aprovar não fala em diagnóstico por habilidade, o de encerrar não diz que o Assistente corrige, e o de rejeitar ("Nenhum aluno recebe estas correções.") não fala em diagnóstico, gabarito nem aba Resumo: manda corrigir a resposta em "Questões discursivas", sem rejeitar o lote. A tela é um cartão só, "Discursivas corrigidas" (com as em branco e as da turma hoje), sem abas e sem "Destaques abertos"; o botão conta as discursivas corrigidas ("Aprovar 12 correções") e o diálogo traz só a identificação e as quatro linhas das discursivas. O lote misto segue com a assinatura e o resumo da parte objetiva.
- **"Rever correção"** é a seção do lote **já aprovado** (no papel ela só leva ao lançamento, Parte D): uma linha por questão discursiva ("Questão 3 · Escolher a resposta"), que só lê a lista da questão quando a professora a abre (a lista traz o texto da turma, e a tela não o mostra nem o guarda: `gcTime: 0`). Cada resposta aprovada, ou em branco, tem **"Rever correção"** (`aria-label` "Rever correção de \<nome ou Resposta N\>, questão N", 44 px); a **confirmação** (`oficial`) diz o aluno (ou "Resposta 7", nunca o id), a questão, que ele **segue lendo a versão anterior** e que o lote **volta a esperar a aprovação**, e só depois de "Reabrir a correção" sai o pedido com `reabrir`, que leva a correção como está. O clique duplo manda um pedido só, "Cancelar" não grava nada e devolve o foco ao botão. Reaberta, o lote volta a ser o pendente e a seção "Questões discursivas" mostra o que falta; o aviso diz "Correção reaberta. O aluno segue lendo a versão anterior, e o lote espera a sua aprovação. Corrija a resposta em “Questões discursivas” e aprove de novo."
- **A fala do Assistente e a fila** (§1.4, o sino) dizem quantas discursivas esperam: "Corrigi as questões objetivas de … 3 discursivas esperam a sua correção.", e, na redação, "… encerrou. 25 discursivas esperam a sua correção." O item da fila leva "· N discursivas esperam a sua correção" no detalhe e **não soma no contador**.
- **O tamanho.** A tela Aprovar **rola, como documento de leitura**. A barra com o botão fica presa à janela, com o botão à vista a 1366 × 768 e a 360 px; não há rolagem de lado, e os alvos de toque têm 44 px. Quem prova é o caso "a redação, sem objetiva…" de `e2e/professor-aprovar.spec.ts`, que mede a barra presa e os 44 px (a medida de página que não rola é a da tela Corrigir).

**Parte D — no papel, a professora lança** (assistente-e-papel-na-discursiva, 12.0; RF5; `cenarios.md` §6). Na prova no papel não há texto do aluno no produto: a professora lê a folha e lança, na tela **"Lançar as discursivas"**
(`/professor/lancar-discursivas/<atividade>`), o nível de cada critério e a devolutiva. A IA não participa (D55): nada vem marcado nem escrito pelo sistema. Chega-se a ela por três lugares: **"Lançar as discursivas"** na "Prova no
papel" encerrada (só quando há aluno no lote), o **"Faltam N discursivas"** da barra do Aprovar (ali ele é um link) e o link da seção "Questões discursivas" ou, depois de aprovado, da seção "Rever correção". No Aprovar de uma prova no
papel **não há o link "Corrigir" por questão nem o "Rever correção" por resposta**, e o diálogo de aprovar diz, na linha "Correção às cegas", **"Sem correção cega: no papel você lança pelo nome"**.

- **Quem aparece.** Os alunos do lote (folha lida ou presença marcada), em ordem de nome, com os homônimos distinguidos como no painel. A tela abre no primeiro que ainda tem discursiva sem lançamento; o nome do aluno é o título, com
  "Aluno 2 de 6" ao lado.
- **Cada discursiva** é um cartão com o enunciado recolhido, **um `fieldset` por critério** (um rádio por nível, 44 px), **"Em branco (o aluno não respondeu)"**, que desliga a rubrica, e a **devolutiva** com o contador e o teto do
  formato. Sem devolutiva, a tela avisa que o aluno verá só os níveis marcados, e salva assim mesmo.
- **A barra presa** tem "Anterior", "Deixar para depois" e o botão principal, **"Salvar e ir para o próximo aluno"**, que só liga com todo critério marcado (ou em branco). Sem nada a salvar, ele diz "Ir para o próximo aluno"; no
  último, "Salvar e voltar à correção" (ou "Voltar à correção"), e a barra diz quantos alunos faltam e o próximo passo. O salvar manda só o que mudou, e o foco vai ao nome do aluno seguinte.
- **O erro fica na discursiva** em que aconteceu, com o que foi marcado. Se a aprovação veio no meio, "A correção foi aprovada enquanto você lançava. Reabra para corrigir.", e a tela relê: a discursiva aparece aprovada.
- **A aprovada só se lê**, com **"Rever correção"**: a confirmação diz o aluno e a questão antes, e a reabertura deixa os campos editáveis (o aluno segue lendo a versão anterior até a nova aprovação). Se a correção foi aprovada enquanto ela lançava (`CONFLITO`), a tela diz isso e mostra a discursiva aprovada; reaberta, volta o que a professora tinha marcado, e não a versão que o servidor reabriu, e é isso que o próximo "Salvar" manda.
- **Estados.** Carregando e falha da lista e do aluno, com "Tentar de novo"; a falha de um aluno não prende a professora nele. Sem ninguém no lote, **"Nenhum aluno para lançar"**, com o porquê e o caminho de volta.
- **O tamanho.** A 1366 × 768 a página **não rola**: as discursivas rolam por dentro, com a rubrica 6 × 6. A 360 px é uma coluna, a página rola na vertical e nada rola de lado.

---

## 2. Área do aluno (F9)

Computador da escola em sala; fora da sala, também o celular, quando a escola liga o modo
casa (D19, D51). Nenhum fluxo exige o celular. Login pela conta Google ou Microsoft da
escola, quando existe, ou por escola + matrícula + senha (D48). A mesma área serve do 6º ano
ao 3º do Ensino Médio; a linguagem do tutor e os textos precisam funcionar para um aluno de
11 anos (D43).

**Decidido** (D80): quatro lugares, iguais na lateral e na barra de baixo do celular. Desde a tarefa
2.0 da **X4** (`telas-do-aluno-e-primeiro-acesso`) são três: **Início, Tarefas e Eu**, e o aluno abre
no Início (`/aluno/inicio`). "Avisar um adulto" é o quarto e fica com o F9 (D73): lugar sem tela não
aparece. Os endereços de antes continuam abrindo: `/aluno/tutor` e a conversa dentro de uma tarefa
acendem Início, `/aluno/atividades` é Tarefas, `/aluno/privacidade` acende Eu, e `/aluno/minha-turma`
leva a `/aluno/eu`, sem ficar no histórico. O rodapé fixo da lateral do aluno saiu: "Privacidade" é
uma linha de Eu, e o "Sair" fica à vista na casca em todo lugar e também é uma linha de Eu (D59).

- **Início** é onde o aluno abre (X4, tarefa 3.0): a saudação do Tutor, com a função e o selo "IA",
  a faixa de supervisão, presa, e até três tarefas "Para fazer", cada uma com "Pedir ajuda ao Tutor",
  que leva à conversa daquela tarefa. O Início não mostra o uso do dia, que fica na tela do Tutor
  (regra 80: a leitura do uso iria para a rajada de login), e a avaliação aberta é avisada antes de o
  aluno abrir a tarefa, sem tirar o caminho até o Tutor (D36). A conversa é com o **Tutor**, restrito
  ao conteúdo da turma, citando a página do material. Travado durante avaliação em andamento. Se apresenta pela função, como os outros
  agentes do time (D17, D58); **nunca afirma ser uma pessoa** e, perguntado sobre si, explica o que
  é, como funciona e que pode errar, em linguagem da faixa etária (D65)
- **Pesquisa em fontes aprovadas**, quando a escola liberou e o professor ligou para a turma
  (D68): o Tutor traz a fonte, pede para comparar, pergunta de volta, e não escreve o trabalho.
  A tela diz de onde veio cada informação, e que a pesquisa é vista pelo professor
- **Quanto ainda dá para usar hoje**, do pacote do tutor (D38), mostrado como salvaguarda e
  não como punição, com o ponto de parada visível (D59)
- **O aviso, visível e permanente, de que o professor acompanha o uso do Tutor** (D8). A faixa
  continua presa no alto da conversa e não fecha, mesmo onde o mockup a soltou (D80, item 7)
- **A caixa de escrever nunca some**, nem depois de um assunto delicado: é por ela que a mensagem
  fixa chega, com o caminho para um adulto (D36; D80, item 7)
- **Tarefas** são as atividades e as provas atribuídas pelo professor, em Para fazer, Entregues e
  Corrigidas, e a tarefa aberta, no endereço de Atividades (X4). O desenho das duas está na 11.5
- **A prova online, do lado do aluno** (avaliacao-e-correcao, tarefa 12.0; RF5 a RF8). Na lista, a prova com janela diz **"Abre em
  24/11 às 10:00"** antes de abrir e **"Fechou"** depois (a hora é a da escola; o servidor tem a palavra final), e a linha da prova diz
  **"N respostas ainda não chegaram"** enquanto a fila do app ainda tem escolha a enviar. Abrir a prova que não começou leva a
  **"Antes de começar"**: a duração (**a do aluno, sem a palavra "adicional"**), a hora em que a janela fecha, o aviso de que **sair da aba
  aparece para o professor e que nada acontece com a prova**, e como sair (D70). **Nenhuma questão aparece antes do "Começar"**, e o endereço
  da prova digitado antes de começar leva de volta a "Antes de começar": o aviso não se pula. "Começar" cria a tentativa e abre
  **`/aluno/prova/:id`**, uma **tela de foco, fora da casca** (sem lateral, sem barra de baixo, sem o Tutor, que fica pausado na avaliação). No alto, uma **faixa de uma linha**
  também a 360 px: o relógio ("Faltam 38 min", em minutos inteiros, **contado pelo relógio do servidor**, e não pelo do computador), o
  "Salvando…" ou "Salvo" e o **"Sair da prova", de um clique e sem confirmação** (D59: sair nunca é mais difícil que entrar; o relógio segue, e voltar
  mostra o mesmo). Sem rede, a tela diz **"Sem conexão. Suas respostas ficam guardadas e seguem quando a rede voltar. O tempo continua."**: a resposta
  nunca se perde na queda (regra 80, item 6), a fila segue depois do "Sair", e na volta da rede cada computador espera de 0 a 5 s antes de reenviar, para a
  sala inteira não bater na API no mesmo segundo. O fim (o tempo acabou, a professora encerrou, o aluno enviou) tira a questão da tela e leva o foco
  a um aviso que se lê na hora, com o número das respostas que ainda não chegaram. **A prova embaralhada** (a ordem das questões e das alternativas é a do aluno) mostra as
  letras na ordem que ele vê, e o que a tela manda e o diagnóstico mostram é pelo índice original da alternativa. Acessibilidade: o relógio **não** fica em região viva
  (leria sozinho a cada minuto); o leitor de tela recebe um aviso educado a 10, 5 e 1 min, e o fim é o único aviso imediato
- **A prova no papel, do lado do aluno** (prova-no-papel, tarefa 18.0; RF17; D83). **Antes de a professora aprovar o lote**, a atividade abre em **"Prova no papel · 24/11"**, sem "Começar", sem o aviso
  da aba, sem relógio e sem questão: "Esta prova é feita no papel. Não há o que responder aqui." e "Se você fez a prova, o resultado aparece aqui depois que quem dá a aula aprovar a correção." (sem "na sala", e verdadeiro também para o ausente; correção `textos-do-papel`) Aluno com a folha lida, aluno
  ausente e prova encerrada com o lote pendente veem **a mesma tela**: a leitura da folha é ato da professora, e o aluno não a vê. **O dia é o da janela da aplicação** (`abreEm`, no fuso da escola) e de mais nada: nem a hora
  em que a folha foi lida, nem a versão do caderno, nem o relógio do computador chegam à tela. O endereço da tela de foco (`/aluno/prova/:id`) digitado no papel volta para esta tela, antes e depois da aprovação. **Depois da aprovação**,
  o aluno que teve a folha lida vê **"Seu resultado"** como o da prova online corrigida: o diagnóstico de hoje, por habilidade e questão por questão, **na posição do caderno dele** (a numeração original não aparece); o cartão
  do alto diz **"Prova no papel · 24/11"** no lugar de "Você respondeu" e "Enviada em" e, quando a prova tem discursiva, soma a contagem ao próprio título (**"Prova no papel · 24/11 · 2 discursivas"**, **"… · 1 redação"**; assistente-e-papel-na-discursiva, 13.0), sem linha nova e nunca "0 de 0"; e a questão que a professora anulou diz **"Anulada (conta como erro)"**, nunca "Ficou em branco" (o branco continua dizendo isso). O aluno
  que ficou sem folha lida segue em "Prova no papel · 24/11", sem resultado. A tela não fala em nota nem em versão, e nenhum `comecar` sai: a rota recusa no papel, e só a prova online que ainda não começou o chama
- **Eu** tem as linhas da conta no alto — **Privacidade** ("Meus dados", do F3), **Ajustes** (aparência e tamanho da letra), **Rever a introdução** e **Sair** —, a seção **Conta da escola** (F2c, tarefa 15.0), só quando a escola
  liberou o Google ou a Microsoft, com o botão que liga a conta da escola, e **"Como estou indo"**, só do próprio aluno: uma linha por tarefa de correção aprovada,
  com "N de M certas" e as habilidades a rever (a questão sem habilidade da BNCC conta no "N de M", e **não ganha linha** em
  "Para rever": a API só manda habilidade com código, D66; classificacao-bncc, 12.0); e, com o F9, **o que o Tutor lembra**: tudo que o aluno já fez no sistema —
  atividades, trabalhos, avaliações e sessões (D66) —, que ele consegue ver e contestar. Toma o
  lugar de "Minha turma"
- **Avisar um adulto** é o caminho para avisar sobre algo errado no sistema: o canal de notificação
  do ECA Digital, art. 28 (D61). **Só aparece quando o canal existir** (F9; D73)
- **"Sair" fica sempre à vista**, a um clique e do tamanho dos vizinhos (D59). O mockup tirou o
  menu do aluno; o produto não tira a saída (D80, item 7)
- **Aviso de privacidade em linguagem de faixa etária**: na introdução do aluno, uma vez, com
  "Rever a introdução" (X4), e sempre ao alcance, em Eu

Proibido na tela do aluno: ranking, média da turma que permita deduzir nota de colega, lista
de quem entregou (regra 50, item 9). Proibido também, por lei (Decreto 12.880, arts. 9º e 10;
D59): recompensa por tempo de uso, sequência de dias, pontos, vidas, pódio, recompensa variável,
conteúdo que começa sozinho, rolagem infinita, notificação fora do horário útil, esconder o ponto
de parada, e qualquer caminho de sair, revogar ou ajustar privacidade que seja mais longo que o de
aceitar. Nada disso vem junto com a pele (D80, item 7; seção 10.3).

Fora da sala, o tutor só aparece se a escola ligou o modo casa para aquela turma (D19).
Desligado, a tela explica que o tutor funciona em sala, sem parecer erro.

O que continua valendo do desenho da área, e o que ela **não** herda do professor, está na seção
11.5.

---

## 3. Área da coordenação

**Decidido** (D80): quatro lugares, **Painel · Analista · Escola · Registros**, e o sino. Eles
chegaram com a **X2** (`telas-da-coordenacao`): a lateral não é mais a lista plana de sete itens
(Governança, Agentes, Analista, Estrutura, Professores, Material e Privacidade) que a X1 deixou.
Cada tela dos sete continua no endereço de antes; o que mudou foi o lugar que a acende. O que cada
lugar recebe:

**Painel** é onde a coordenação abre, e a tela que fecha a venda. Recebe os números da Governança
de hoje (A5), que o F12 completa:

- o que espera a coordenação, e o que falta para terminar de montar a escola
- uso de IA por série e disciplina; por professor só com abertura auditada (D45). **Sem
  ranking, sem lista nominal de adoção e sem alerta de professor que não usa** (D64)
- o que a IA gerou e quem aprovou, com o número; notas aprovadas por humano quando a nota
  oficial existir (D46)
- desempenho por série, turma e habilidade
- alertas em agregado, como hipótese com contexto: média fora da curva, habilidade em
  queda, aluno em risco. Nada de ranking de professor
- **"IA do mês: N% do previsto"** (camada-ia, 6.0; RF9 e RF12; D40): uma linha, com a porcentagem do previsto para a IA que a
  escola já usou no mês, **sem real, sem token e sem crédito**, e as trocas dos alunos com o Tutor contra o pacote. A conta é do
  servidor; a tela só a escreve. Os textos, por estado (a Governança diz os mesmos, acima do consumo por função):
  - `definido`: "IA do mês: 62% do previsto."
  - a 80%: "A escola já usou 80% do previsto para a IA neste mês. Nada é cortado."
  - a 100%: "A escola passou do previsto para a IA neste mês. Nada é cortado, e a equipe Turmma vai conversar com vocês se isso se repetir."
  - `sem_orcamento`: "O previsto de IA da escola ainda não foi definido. A equipe Turmma define com vocês."
  - `sem_aluno_ativo`: "A porcentagem aparece quando a escola tiver aluno ativo."
  - `sem_retrato` (o mês fechado antes de a medição existir, e só no `?mes=` da API): "Este mês fechou antes de o previsto de IA ser medido, por isso não há porcentagem."
  - carregando: "Carregando o consumo do mês…"; erro: "Não foi possível carregar." com "Tentar de novo"; a web antiga com a API nova:
    "Atualize a página: esta tela ficou desatualizada em relação ao Turmma.", **sem** "Tentar de novo", que traria a mesma resposta.
  A porcentagem e o aviso são texto, o aviso leva o glifo do alerta (não é só cor), e nada depende de hover. A 360 px a linha quebra, sem rolagem horizontal

**Analista** é o **Analista de desempenho escolar**: resumo de segunda de manhã e alertas na hora,
em agregado; recorte com um professor só conta como nominal (D32 e D45 revistas). Hoje existe o
resumo (A5); a X2 o põe na página de conversa, sem perguntas livres. **A questão sem habilidade da BNCC** (classificacao-bncc,
12.0) é uma barra do recorte (e do dado nominal da turma) com o rótulo "Sem habilidade", depois das que têm código, e embaixo
"Esta questão não tem habilidade da BNCC associada."; o resumo a mede e a mostra, **não a soma a nenhuma habilidade nem a usa
no alerta** (não há habilidade a retomar).

**Escola** tem quatro abas, **Turmas, Professores, Material e Grade e calendário**, que recebem os
itens Estrutura, Professores e Material de hoje; a quarta nasce com o F2 (D73), no endereço
`/coordenacao/grade`, e acende Escola na lateral.

**Grade e calendário** (F2, 14.0) tem três blocos, de cima para baixo: os **modelos das quatro
planilhas** para baixar (alunos, professores, grade e calendário, com o cabeçalho de
`packages/shared` e mais nada); a **grade horária**, uma turma por vez, em tabela com os dias nas
colunas e os horários nas linhas (cabeçalho de coluna e de linha; a tela mostra o nome do professor,
nunca o e-mail), que rola dentro do cartão a 360 px; e o **calendário do ano em curso**, com o
seletor do ano **planejado**, que só se lê. "Importar grade" e "Importar calendário" abrem o painel da
planilha (`?painel=importar-grade` e `?painel=importar-calendario`), o mesmo de "Importar alunos": a
prévia traz os avisos de horário (professor em duas turmas, turma com duas aulas, que gravam assim) e
o que a planilha **tira** do ano, e a grade e o calendário gravam no ano em curso. Cada leitura tem
os quatro estados; o vazio da grade convida a "Baixar modelo".

- **Estrutura**: séries, turmas, listas de nomes, grade horária e calendário importados,
  alocação de professor × turma × disciplina, convites de professor e conexão opcional com
  Google ou Microsoft (F1, F2; D3 revista, D48). É a primeira coisa que a coordenação faz, e
  precisa ser rápida (D24). A escola em si é criada por nós, no painel da operação (A0b, D76) ou
  pelo `ops:escola`, e a coordenação chega por convite (D2). Na A1 entra a parte fina: disciplinas e turmas criadas na tela, lista de nomes
  por turma, alocação e convite ao professor; grade horária e calendário vêm com o F2 (D71
  revista). Na A1 o cadastro e o convite do professor têm tela própria, **Professores**, item da lateral ao lado de
  Estrutura (tarefa 14.0; Tech Spec da A1, seção 9): cadastrar com nome e e-mail, copiar o link que aparece uma vez,
  refazer e revogar. O roteiro da Estrutura e o vazio da Alocação levam a ela. **O envio por e-mail** (acesso-e-convites, 4.0; RF11)
  acrescenta três coisas, sem mudar as de cima: **(1)** cada linha mostra, embaixo da situação do convite, o estado do envio em texto, numa
  região `aria-live="polite"` que já existe na página (a mudança é anunciada sem tirar o foco): "Enviando" (`na_fila` e `enviando`),
  "Enviado em 12/11 às 14:05" (a hora no fuso da escola) e "Não chegou. Corrija o e-mail e reenvie, ou copie o link" (`falhou`, em
  `erro`, sem culpar o professor); o `cancelado` e o convite copiado não dizem nada, porque vale a situação do convite, e o painel do
  professor repete o texto; **(2)** o botão secundário **"Enviar convites"**, ao lado de "Importar professores" e só quando alguém espera o
  convite (pendente ou vencido), abre o diálogo que diz **quantos recebem** ("Enviar o convite por e-mail a 3 professores") e que "os links
  enviados ou copiados antes deixam de valer na hora", com o foco no texto, "Cancelar" do tamanho de "Enviar convites"; depois de enfileirar ele diz
  quantos entraram e sobra "Fechar"; a rede que cai e a cota de 300 convites por hora (429) aparecem dentro do diálogo, com o foco no aviso, e a
  tentativa seguinte apaga o aviso; **(3)** o painel de quem já teve envio ganha **"Reenviar"** (o mesmo diálogo, para uma pessoa: "Um e-mail novo,
  com um link novo, para …") e o aviso de "Refazer convite", que é o "Copiar link", passa a dizer que o link de antes **enviado por e-mail ou
  copiado** deixa de valer; **(4)** o painel do professor `pendente` ou `vencido` ganha **"Corrigir o e-mail"** (19.0; borda "E-mail que volta"),
  secundário, perto de "Reenviar": o diálogo pede o e-mail certo (o de hoje não aparece, porque a lista não traz e-mail) e diz que o link anterior
  deixa de valer; aceito, mostra "E-mail corrigido" e o link uma vez, com "Copiar link" e "Enviar por e-mail" (o diálogo do "Reenviar"). O professor
  continua o mesmo, com as turmas e as aulas; o que já entrou alguma vez não troca de e-mail por ali, e o diálogo diz para revogar e cadastrar o
  certo (textos em `tasks/prd-acesso-e-convites/cenarios.md`, "Telas"). A lista se relê sozinha a cada 5 s enquanto alguma linha está em `na_fila` ou `enviando`, só com a aba à vista, e para
  depois de 5 minutos; um novo "Enviar" ou "Reenviar" recomeça a conta. **"Importar professores"** (F2, 15.0) é um botão
  secundário ao lado de "Cadastrar professor", e também no vazio, que abre o painel `?painel=importar` com a **mesma peça de planilha**
  dos alunos: a prévia vem antes de gravar (até 300 linhas; os erros em frase com o que fazer, e o e-mail repetido, em qualquer caixa,
  é uma pessoa só, com aviso), e quem a planilha traz é cadastrado `pendente`, com o convite em aberto. A gravação não mostra link
  nenhum: o link se pega **depois**, abrindo o professor na lista e usando "Refazer convite" (o `convite/refazer`), que mostra o link
  uma vez, com "Copiar link"; o texto do resultado diz isso. Quem está na escola e não está na planilha **continua**, e só sai com a
  marca de desligar: "Estão na escola, mas não aparecem na planilha", desmarcada, com "Marcar todos para desligar" também desmarcado
  (regra 70; cada gravação desliga **até 100** pessoas: acima disso o rótulo vira "Marcar os primeiros 100 para desligar", a tela diz
  que é para gravar e enviar a planilha de novo, e a lista mostra quem ainda falta), e a marca é rotulada **só com o nome** que a escola já tem, sem e-mail (a API não o manda, E11; Tech Spec, seção 9),
  e só `ativo` e `aceito` são candidatos. Perto de "Gravar professores" uma linha diz o que a marca vai fazer ("1 professor será
  desligado e perde o acesso"). "Cadastrar professor" segue a única ação cheia da tela. Dentro da turma aberta, embaixo da lista
  de nomes, a coordenação também decide os **pedidos de nome** (tarefa 16.0), com a mesma peça do professor: a lista só é
  lida no clique em "Atualizar", porque cada consulta fica na auditoria em nome dela, e a tela diz isso. Os alunos já
  aprovados **não** aparecem na lista de nomes: ficam na seção **"Alunos aprovados"** da turma aberta (acesso-e-convites, 12.0; divergência da
  12.0), lida só no clique em "Mostrar alunos aprovados", porque cada leitura fica na auditoria em nome dela, e a tela diz isso; paginada como os
  pedidos, com nome por linha e o menu da linha com "Gerar senha provisória", na mesma confirmação do professor (nome, turma e matrícula, lidos
  só ao abrir). A contagem de aprovados da F2 (16.0) saiu. A lista de nomes e a escola inteira entram pela **mesma peça de planilha** (F2, 13.0): a coordenação
  escolhe o CSV ou o Excel (.xlsx) pelo botão "Escolher arquivo" (em português, com "Nenhum arquivo escolhido"; o campo do navegador fica escondido, porque ele escreve no idioma do computador), a tela lê o arquivo no navegador e manda o texto à API, e a **prévia** (linhas lidas, com erro e
  com aviso; os erros primeiro, de cem em cem, em frase com o que fazer) vem antes de qualquer gravação. Não há campo para colar
  texto. "Importar alunos" é um botão secundário da aba Turmas e abre um painel lateral; o que a planilha põe em outra turma ou deixa
  de fora chega **desmarcado**, em "Você decide", e só muda quem a coordenação marca (regra 70); cada gravação desliga **até 100** pessoas: com mais candidatos a desligar que isso, o rótulo vira "Marcar os primeiros 100 para desligar", os demais ficam sem marcar até alguém ser desmarcado, e a tela diz que é para gravar e enviar a planilha de novo, porque a prévia seguinte mostra quem ainda falta; perto de "Gravar planilha" uma linha diz o que as marcas escolhidas vão fazer, e o resultado diz quantas linhas ficaram de fora e por quê. O leitor de Excel só é baixado
  quando alguém escolhe um .xlsx, e a gravação, enfileirada, é acompanhada até concluir, sem desistir (regra 80)
  **O componente da BNCC da disciplina** (classificacao-bncc, 1.0; RF1): no painel "Ano letivo e disciplinas", cada disciplina diz, embaixo do nome, "Componente da BNCC: Química" ou
  "Sem componente", e a linha ganha o botão secundário **"Componente"** (ao lado de "Renomear" e "Excluir", com o nome da disciplina no nome acessível, "Componente da BNCC da disciplina
  Química"). Ele abre o diálogo "Componente da BNCC", com um único campo, a `Select` "Componente da BNCC de <disciplina>" (as 14 opções de `COMPONENTES_BNCC` e "Sem componente", que
  apaga), começando no que a disciplina tem hoje e com a dica "Diz quais habilidades da BNCC o material desta disciplina pode ter. Sem componente, o material não é classificado." "Salvar
  componente" vira "Salvando…"; ao salvar, o diálogo fecha, a lista se relê, a seção anuncia "Componente da BNCC de Química: Química." (ou "… apagado.") e o foco volta ao botão da linha, ou ao título
  "Disciplinas" quando a linha sai. O erro fica no diálogo, com a escolha de pé para tentar de novo, e o `NAO_ENCONTRADO` ("Esta disciplina já não existe. A lista foi atualizada.") tira a nova tentativa.
  A disciplina nasce com o componente que o nome diz (a migration e a criação casam "Química", "Português", "Inglês"…), e renomear não o muda. Os quatro estados da seção seguem os de hoje.
- **Material**: **só a coordenação sobe material para a base da escola**; professor e aluno não
  sobem (D75). Fontes com titularidade e licença, upload, estado da ingestão com o que entrou,
  o que falhou, o que está pendente e o que foi recusado por falta de licença (F4,
  D5 revista). **Material tem três abas dentro dela, Materiais, Licenças e Cobertura**, e a aba é o endereço
  (`?aba=licencas` e `?aba=cobertura`; sem o parâmetro abre Materiais). **Licenças** (ingestao-do-material, 6.0; RF16 e RF17)
  é uma tabela com cada licença de material: quem a deu e o que cobre, a **situação em texto e em cor**
  (Vigente, "Vence em dd/mm/aaaa", "Vencida em dd/mm/aaaa", "Começa em dd/mm/aaaa"), a vigência com
  as datas em dd/mm/aaaa e o rótulo de cada uma ("Começa em", "Termina em", ou "Sem data de fim") e
  quantos materiais ela cobre; a 360 px a tabela vira lista. As licenças criadas
  automaticamente, a partir do nome da editora de cada material, vêm com o selo "Criada automaticamente ·
  revise", o documento "não informado" e uma faixa que pede a revisão da vigência. **"Registrar
  licença"** abre um diálogo (licenciante, o que cobre, documento, começo e fim opcional), e o botão
  fica desligado enquanto o pedido corre: a rota não tem idempotência. **"Mudar a vigência"** abre
  um diálogo que diz, **antes de confirmar**, quantos materiais saem da busca do Assistente e do Tutor
  ou voltam a ela, sem reenviar nada. A licença não se exclui. **Nenhum material some para o aluno por
  uma regra da tela:** a situação vem da API, e quem decide é a coordenação, pela vigência. Os quatro
  estados valem para a aba (carregando, erro com "Tentar de novo", vazio que convida a registrar a
  primeira licença, e a tabela)
  **"Enviar material"** (ingestao-do-material, 7.0; RF3, RF14, RF16) é um diálogo que envia **até 20 PDFs de uma vez**, com a mesma disciplina, as
  mesmas **séries** (de uma a sete, marcadas uma a uma; sem série o envio não segue; escola sem nenhuma série vê onde criá-las e um link para Escola), a mesma titularidade e a mesma licença. Cada PDF vira um
  material, com o título tirado do nome do arquivo e editável na lista do lote. O arquivo entra arrastado **ou** pelo botão "Escolher arquivos";
  o que não é PDF ou passa de 20 MB fica de fora, dito pelo nome, e o que excede os 20 do lote também, com o texto dizendo quantos ficaram de fora. **O material de terceiro cita uma licença registrada**
  (só as que valem hoje: a vencida não se escolhe), lida de novo quando o diálogo abre e quando a janela volta ao foco, e a que a pessoa tinha
  escolhido e deixou de valer sai da escolha, com o aviso; **sem licença vigente** o diálogo diz "Registre a licença primeiro" e leva a Licenças.
  O envio é **um arquivo por vez**: o que falha não derruba os outros, o repetido é "já enviado", e o limite de envios (429) e a licença que
  venceu no meio **param** o lote, com os que faltam na lista, a hora em que o envio volta e o botão "Continuar o envio". O resumo do lote
  ("12 de 20 enviados", contando os que já estavam na escola) recebe o foco no fim, e uma região `aria-live` diz a situação de cada arquivo. Sem licença,
  ou sem a declaração, o envio é recusado antes de ler o arquivo, e a recusa entra na tabela e na auditoria, com as séries (`docs/lgpd.md`).
  Cada abertura é um formulário novo; quem fecha o diálogo deixa de enviar os arquivos seguintes
  **O painel do material** (ingestao-do-material, 12.0; RF4, RF6, RF10; `?material=<id>`) abre ao lado, com este desenho de cima para baixo: a **situação** em texto; os **capítulos** que a leitura achou no PDF (cada um com o número que o PDF
  escreve, o título e as páginas, "Capítulo 3 · Frações", "Páginas 12 a 20"; o PDF sem capítulo diz "O PDF não tem capítulos que a leitura reconheça"; o material ainda sendo lido diz "Os capítulos aparecem quando a leitura terminar", e o que falhou
  não tem a seção; a leitura que cai diz "Não foi possível ler os capítulos" com "Tentar de novo"); o que foi declarado ao enviar (disciplina, de quem é, licença, páginas); e o formulário **"Corrigir título e séries"**, com o título e as séries marcadas
  (as mesmas peças do envio), e o botão secundário **"Salvar alterações"**, que só liga quando algo mudou e manda só o que mudou (`PATCH`). Salvar **trava enquanto o pedido está no ar** (o clique duplo manda um só) e **enquanto há edição em leitura**: o
  formulário fica desligado, o painel diz "Espere a edição em processamento terminar." e não oferece "Enviar edição nova". O resultado é dito dentro do painel, e o foco vai para ele: "Alterações salvas. A busca do Assistente e do Tutor já usa as séries novas.",
  ou a falha, com o texto da tela para cada código: a edição em andamento, "Muitas alterações por agora. Tente de novo às HH:MM." (o 429 do `PATCH`, com a hora do `Retry-After`) e "As alterações não foram salvas. Tente de novo em instantes." (o 503). O que a pessoa digitou
  continua no campo, e escrever de novo tira o aviso. No rodapé, **"Enviar edição nova"** (só no material pronto, sem edição em leitura), "Tentar de novo" (só no que falhou) e "Excluir material".
  **"Enviar edição nova"** abre um diálogo com o PDF (escolhido pelo botão, conferido na tela como no envio) e o nome da edição, opcional ("2ª edição"); diz que a disciplina, as séries, de quem é o material e a licença seguem os do material atual, e que
  **a edição anterior sai da busca quando a nova ficar pronta**, até lá continuando a valer. Enviada a edição, o diálogo e o painel fecham e a tela anuncia "Edição enviada…"; a edição é outra linha da lista, lida como qualquer material. A licença vencida
  diz "Atualize a vigência em Licenças e envie de novo", e o 503, "O envio não foi concluído. Tente de novo em instantes." Cada material é um painel novo: o rascunho, o aviso e o foco do anterior não sobram quando a pessoa troca de material com o painel aberto. Corrigir as séries
  relê o resumo do topo.
  **As habilidades da BNCC no painel** (classificacao-bncc, 8.0; RF6, RF12) vêm numa região própria, "Habilidades da BNCC", logo depois dos capítulos, **só no material pronto** (é o que tem o que classificar). Lê o mesmo `GET` dos capítulos e tem os quatro
  estados: "Carregando as habilidades…", "Não foi possível ler as habilidades." com "Tentar de novo", o vazio ("Nenhum capítulo classificado ainda. A classificação roda à noite.") só depois de a leitura terminar, e a lista. **Uma linha por capítulo**, que na tela
  é "Capítulo N · título", o título sozinho quando o PDF não numera, ou "Páginas X a Y" quando é só um bloco de páginas (nunca "trecho" nem "seção"), com as páginas e **a situação em texto**: "Ainda não classificado", "Classificação à noite" (à espera da
  noite), "A IA não achou habilidade neste capítulo", "A classificação não terminou." (com o "Reclassificar" da linha) e, quando a coordenação o deixou sem habilidade, "Sem habilidade neste capítulo, como a coordenação corrigiu". O capítulo classificado não leva selo: as habilidades são
  o que ele mostra, **cada uma com o código e a descrição, e de quem é**: "Sugerida pela IA" ou "Corrigida pela coordenação". Dois avisos no alto: a **função suspensa** ("A classificação pela IA está suspensa na escola. Valem só as habilidades corrigidas pela coordenação."),
  em que a sugestão da IA diz que não vale, o capítulo que a IA não terminou fica só com o aviso e some o "Reclassificar"; e a **disciplina sem componente** ("Defina o componente da BNCC de <disciplina> na Estrutura para classificar este material"), que desliga "Corrigir" e "Reclassificar".
  **"Corrigir as habilidades"** (secundário, um por linha) abre **o seletor de habilidades** dentro da linha: um filtro por código ou texto (sem caixa e sem acento), a lista de caixas de marcar com o código e a descrição, e "N de 5 escolhidas". De 0 a 5: **a sexta fica bloqueada** e o aviso diz "Tire uma
  para escolher outra"; escolher zero é uma correção válida (o capítulo fica sem habilidade). O filtro vem vazio a cada abertura, o foco entra nele, e **Esc ou "Cancelar" fecham só o seletor** (o painel segue) e devolvem o foco ao botão "Corrigir". Diz antes de salvar que **a correção vale no lugar da IA e não é refeita ao reclassificar**
  ("Salvar correção" é secundário; o botão cheio da tela segue sendo um só). O resultado vem pelo mesmo caminho do restante do painel: o 429 diz em quantos minutos tentar de novo, o `CONFLITO` diz "Este material ainda não terminou de processar. Corrija as habilidades quando ele estiver pronto.", e a falha que muda o que a tela sabe (o
  capítulo corrigido por outra pessoa, o material que saiu) **relê a lista**, fecha o editor e leva o foco ao "Corrigir". **"Reclassificar"** (secundário, no alto da região e na linha que não terminou) pede antes a confirmação, que diz **quantos capítulos serão classificados de novo à noite e quantos corrigidos ficam como estão**, com "Confirmar" e "Cancelar"; durante o pedido tudo fica desligado
  ("Pedindo…") e o clique duplo manda um só. O resultado diz o que a API aceitou ("Pedido feito. N capítulos serão classificados de novo à noite; M corrigidos ficam como estão."), com o foco nele. O seletor é uma peça própria, em `components/habilidades/`, que o artefato do professor reaproveita (11.0).
  **O resumo no topo da aba Materiais** (ingestao-do-material, 11.0; RF18) vem antes da tabela, em uma região própria ("Resumo do material"): **uma linha por disciplina e série**, com
  quantos materiais estão **Prontos**, **Processando** e **Com falha**, e quantos envios foram **recusados por licença nos últimos 30 dias** (a recusa por arquivo inválido ou por limite não conta).
  A tabela vira lista a 360 px, e são só contagens: nenhum título, licenciante nem autor. O material **sem série** é a linha **"Sem série"** da disciplina, por último, e dispara o aviso **"Séries atribuídas na migração"**, que pede à coordenação que
  confira a série de cada um (o material de antes da declaração de séries ganhou todas, e o aviso também aparece quando algum tem todas as séries da escola). Os quatro estados valem para o resumo (carregando, erro com "Tentar de novo", vazio que diz o que
  acontece quando o primeiro PDF chega, e a tabela); se a releitura falha com o resumo já na tela, o erro vem ao lado e o número de antes fica. O resumo **não tem laço próprio**: se relê quando a lista mostra que um material mudou de estado (terminou, entrou ou saiu: o envio e a exclusão passam por aí) e quando um envio é recusado. O "Tentar de novo o resumo" é o botão secundário dele, com nome próprio, para não repetir o da lista quando as duas leituras caem juntas.
  **A tabela de materiais mostra 25 por vez**, com "Mostrando 25 de N" e o botão secundário **"Mostrar mais"**, que revela mais 25, anuncia quantos estão à vista e, ao revelar o último, leva o foco ao título da lista.
  Só a coordenação vê o resumo; o professor não alcança a aba.
  **A aba Cobertura** (classificacao-bncc, 13.0; RF19 e RF20; `?aba=cobertura`) mostra, de uma série, as habilidades da BNCC que nenhum material em uso cobre. Sob o título, o subtítulo diz que a lista é por componente (por área, no Ensino Médio) e que **os capítulos são classificados pela IA e a coordenação corrige a classificação em Material** (a saída de IA vem rotulada como IA, regra 70, item 4a). Abre **sem série escolhida**, com a escolha **"Série"** ("Escolha a série"; o Fundamental antes do Médio e o ano em ordem)
  e o convite "Escolha uma série para ver as habilidades que ainda não têm material."; **a série não vai ao endereço e some com a sessão**: a pessoa seguinte do mesmo computador começa sem série. Escolhida, a tela lê a cobertura **daquela série** e só a mostra: trocar de série não deixa a resposta atrasada de uma sob a outra,
  e não há laço de releitura (relê ao escolher e em "Tentar de novo"; a classificação roda à noite). **Um grupo por componente** (por **área** no Ensino Médio: Linguagens, Matemática, Ciências da Natureza, Ciências Humanas), com "N de M habilidades sem material" (ou "Todas as M habilidades têm material"), ao lado
  **"N capítulos ainda sem classificação"** quando há (o capítulo que a IA não terminou ou que ainda não foi à noite não cobre nada, e um aviso diz que a lista pode trazer habilidade que o material já cobre) e, por baixo, cada habilidade sem material com o **código e a descrição**. Com a função suspensa, o aviso "A classificação pela IA está suspensa na escola. Valem só as habilidades
  corrigidas pela coordenação." vem no alto. Os quatro estados: "Carregando a cobertura…"; a falha com "Tentar de novo", que não afirma que não há material; o vazio da série sem material em uso ("Nenhum material desta série ainda. Envie material desta série para ver a cobertura."); e os grupos. **É só leitura** (corrigir e reclassificar são do painel do material), traz só códigos,
  descrições e contagens, **nunca título de material**, e **o professor não a vê** (RF20): a rota pede a permissão de resumir material.

**Registros** tem três abas, **IA, Pedidos e Privacidade**, que recebem a tabela da Governança, o
item Agentes e o item Privacidade de hoje.

- **IA**: o que a IA gerou e quem aprovou, na tabela que hoje está na Governança (regra 70, item
  6). Ao lado, **"Como cada IA trabalha"**: os três agentes e **as funções de cada um**, com o que
  cada função faz sozinha e o que espera aprovação, em português comum (D9 revista). É a tela para
  apontar quando alguém pergunta "o que essa IA faz sozinha?". Cada função de alto risco mostra o
  **resumo da avaliação de impacto**, o que ela **não** faz e o botão de **suspender só aquela
  função**, sem desligar o resto (D60 revista; P19). Depois da tabela, **"Consumo do mês por função"** (camada-ia, 6.0): a linha
  "IA do mês: N% do previsto" do Painel e, por função, a **parte** dela, escrita ao lado do nome: "Assistente de ensino: 41% do que a
  IA trabalhou no mês · 128 execuções". A parte é a fatia da função no trabalho da IA do mês (0 a 100, e a soma fecha em 100 com
  folga de arredondamento; sem trabalho no mês, 0). **Sem token e sem real** (D40). Mês sem execução: "Nenhuma função trabalhou neste mês"
- **Pedidos** e **Privacidade** recebem as quatro abas de "Seus dados e a lei", do F3: os pedidos
  dos titulares numa, e retenção, empresas e incidentes na outra. O que cada uma faz não muda, e é
  o que o item seguinte descreve
- **Privacidade** ("Seus dados e a lei", F3): as abas ficam no endereço, e a coordenação registra e acompanha os **pedidos dos
  titulares** (tarefa 16.0; RF10, RF14 e RF16), lê por quanto tempo a escola guarda cada dado, de onde vem cada prazo e os
  prazos que não mudam (tarefa 6.0; RF20), e quais empresas recebem dado dela, vigentes e passadas, com o que cada uma faz, o
  que recebe, onde processa e o que o contrato diz sobre treinar IA com o dado (tarefa 8.0; RF7), e os incidentes de
  segurança que a afetaram, com todos os campos e a confirmação do recebimento (tarefa 10.0; RF9). **Pedidos** é a aba que
  abre, porque é o que a coordenação faz ali; as outras três seguem. Nenhuma aparece antes da tela dela (D73). **Pedidos**:
  a lista, a mais recente primeiro, com pessoa, turma, pedido, quem pediu, chegada e situação em texto ("Titular eliminado" e
  "Não consta" quando a pessoa já saiu); "Registrar pedido" abre a busca por nome (Enter ou botão, a partir de 3 letras,
  resultado anunciado por `aria-live`, 429 em texto), em que cada pessoa se escolhe pela turma e pela matrícula, e depois a
  confirmação, com a prévia do que a escola guarda e o aviso de homônimo; a eliminação vai em `perigo`, com os 7 dias e o que
  a escola guarda fora do sistema. Uma faixa fixa diz que o aluno que nunca reivindicou o nome está na lista da turma. O
  nome da pessoa abre o **detalhe do pedido** (tarefa 17.0; RF12, RF13, RF13b, RF14 e RF16), uma página do pedido (não um
  diálogo), com o título da aba sem nome: o pedido e a situação em texto, o **prazo** da declaração completa (15 dias da
  chegada: "Faltam N dias, até DD/MM", e o vencido diz há quantos dias, com o ícone), as **empresas** por onde passou dado da
  pessoa e as ações que valem para o tipo e o estado: **Concluir**, **Cancelar eliminação** (o diálogo diz que o acesso volta;
  o botão que fecha é "Manter a eliminação"), **Corrigir nome** (nome atual e novo antes de confirmar, com o aviso do nome
  anterior) e **Baixar a versão da escola** (`oficial`, com a finalidade escolhida da lista, o que o arquivo traz, que fica
  registrado e que se entrega e se apaga do computador). O arquivo em preparação se atualiza a cada 10 s e para com a aba
  escondida. Retenção e empresas são só leitura: o ajuste de prazo e o cadastro da empresa são da operação,
  por comando. **O aviso de incidente** aparece ao entrar, em diálogo, para a
  coordenação da escola afetada; "Ver depois" deixa uma faixa fixa, sem botão de fechar, até a confirmação, e o "Sair" nunca fica
  fora de alcance (D59)

**O sino "Esperando você"** da coordenação (X2, RF4 a RF7; ingestao-do-material, 6.0, RF17) lista seis tipos, e só eles: incidente
sem confirmação, professor que contestou a turma, convite vencido, material que falhou, **licença de material que vence
ou que venceu com material** e turmas sem professor. A licença aparece em dois textos, "Uma licença de material vence em dd/mm"
(de 30 dias antes do fim até o último dia) e "Uma licença de material venceu; os materiais dela saíram da busca" (só se ainda
há material nela), e leva à aba Licenças; **sem licenciante, sem número por pessoa** e sem aviso fora do sino (D59). Cada item leva à
tela que resolve e sai quando o estado muda; sem item, o vazio diz "Tudo em dia". Nenhum item conta por professor (o único número é o
das turmas sem professor), e o que só se lê com leitura auditada (lista de nomes, pedidos de nome, pedidos do titular) não entra (regra 20,
item 10; D45, D64). O sino não pisca, não soa e não relê por tempo.

**A introdução** (X4, tarefa 11.0) abre na primeira entrada, em tela de foco, falada pelo Analista
de desempenho escolar: quatro passos ("Eu ajudo a ler os números de <nome da escola>."; a escola em números
agregados, com professor só em grupo de dois ou mais, D45; dado com nome só abre com motivo, e fica
registrado; e o que a IA nunca faz, com "Onde fica cada coisa"). O último leva ao Painel. O aviso de
incidente aparece por cima dela: "Ver depois" o fecha e a introdução continua. "Rever a introdução"
é a única linha do menu da pessoa da coordenação.

**Fica na fase de cada um, e não aparece antes dela** (D73; D80, item 7): Adaptações, o Dossiê
(Conformidade), os Avisos (Denúncias), Exportar, Auditoria e Configurações da escola.

- **Adaptações**: registro da adaptação necessária por aluno, nunca diagnóstico (D35)
- **Conformidade**: o dossiê da escola em um lugar — declaração de propósito e faixas etárias,
  como o sistema funciona em linguagem simples, conformidade com LGPD e ECA Digital, relatório
  de uso exportável, e o material para conversar com professores e famílias (D61). É a tela
  que a coordenação abre na reunião, e a que responde ao checklist do MEC
- **Denúncias**: o canal de notificação de violação, com o que foi apontado, o que foi feito e
  o recurso, dizendo se a análise foi humana ou automatizada (D61)
- **Exportar**: dado, artefato e histórico de uso em formato aberto, a qualquer momento, sem
  depender de nós (D63)
- **Auditoria**: para qualquer item, o que a IA gerou, quem aprovou e quando
- **Configurações da escola**: política de tutor, modo casa por turma (D19), busca do Tutor em
  fontes aprovadas — liberar na escola e ajustar a lista de fontes (D68) —, retenção

MFA obrigatório para coordenação (F1).

Como os lugares aparecem na lateral está na seção 11.1, e o que continua valendo do desenho da
Governança, na 11.5.

---

## 4. Área da rede (F14)

Consolidado por escola, comparativo e adoção. **Nunca** dado individual de aluno, nunca
conversa de tutor (regra 10, item 8). Os lugares, quando o F14 existir, são Painel, Analista e
Escolas (D80).

## 5. Área da família

Fase posterior (D11). Nota, entrega e alerta, alimentados pelo motor de eventos do F13.

## 5a. Painel da operação Turmma (A0, D76)

Não é área da escola: é a nossa. Só o operador Turmma entra, com conta própria e segundo fator
obrigatório, e nenhuma pessoa de escola alcança estas telas.

**Uma tela só, sem lateral** (D80): uma barra de topo, com a marca, "Operação Turmma" e a conta do
operador com "Sair", e três abas, **Escolas**, **Uso** e **Funções**. Uma linha fixa diz que a operação não vê
dado de aluno nem de professor. A X1 (15.0) trocou a faixa preta do topo pela barra clara, e a X2
põe as abas na página.

- **Aba Escolas**: a lista de redes e escolas, com o estado da primeira coordenação e contagens de
  turmas, alunos e professores ativos do ano em curso. Só número, nunca nome. Os estados são sete, e
  a tela os diz em texto, sem o identificador: sem convite, convite enviado e ainda não aberto,
  vencido, revogado, aceito sem o primeiro acesso, sem coordenação ativa, e ativa. Os textos exatos,
  e os das mensagens de cada ação, estão no cenário W10 da A0b
  (`tasks/prd-apresentacao-painel/cenarios.md`); as ações de cada estado saem da matriz da seção 5
  da Tech Spec da A0b
- **Nova rede** e **nova escola**: nome, tipo de rede e o endereço da escola
- **Convite da coordenação**: cadastrar a primeira coordenadora, copiar o link, revogar e refazer
- **Orçamento de IA** (camada-ia, 7.0; RF7): a ação "Orçamento de IA" fica na linha da rede (coluna Rede, junto do nome dela) e
  na da escola (coluna Escola, junto do nome), na tabela e no cartão do celular; o nome acessível diz de quem é ("Orçamento de
  IA da rede X", "… da escola Y"). O diálogo "Orçamento de IA" mostra, nesta ordem: "Rede X" ou "Escola Y"; o que vale hoje
  ("Vale hoje: R$ 5,00 por aluno, da rede." / "…, da escola." / "Vale hoje: sem valor por aluno."); o campo "Valor por aluno por mês
  (R$)" (em reais, com vírgula; a rede o deixa em branco para não definir valor); na escola, a caixa "Usar o valor da rede" (marcada
  quando a escola não tem valor próprio, e o campo fica desligado); o campo "Teto de segurança (% do orçamento)", com a frase de ajuda
  "Quando o uso do mês passa deste percentual do orçamento, só o trabalho em lote espera; o resto da IA continua." e, no fim, o que
  vale em branco ("Em branco: vale 200%." na rede; "Em branco: vale o da rede ou, sem ele, 200%." na escola). Com os dois campos
  válidos, **antes** de "Salvar orçamento" aparece o antes e o depois ("Antes: R$ 5,00 por aluno, teto 200%. Depois: R$ 4,00 por aluno,
  teto 200%.") e, na rede, quando o orçamento muda, "Muda o orçamento de 3 escolas que usam o valor da rede." (a conta é a de
  `orcamentoDaEscolaNoPainel` e `orcamentoDaRedeNoPainel`, de `packages/shared`, que usam `orcamentoVigente`: a tela não tem conta própria). Valor fora do intervalo: "Use um valor entre R$ 0,01 e
  R$ 100,00."; teto fora: "Use de 100% a 1000%." — cada um embaixo do campo, anunciado (`role="alert"`) e ligado a ele por
  `aria-describedby`, e nada vai à API. Salvo, o diálogo fecha e a tela anuncia "Orçamento salvo."; o 429 diz em quantos minutos tentar
  de novo, e o mesmo botão tenta outra vez. O diálogo lê a lista de redes: carregando ("Carregando o orçamento…"), erro ("Não foi
  possível carregar." com "Tentar de novo") e a web antiga com a API nova ("Atualize a página: esta tela ficou desatualizada em
  relação ao Turmma.", sem "Tentar de novo"). "Salvar orçamento" tem 44 px, a caixa 24 px, e nada depende de hover. A aba Uso abre o
  mesmo diálogo de "Definir orçamento" (camada-ia, 8.0)
- **Aba Uso** (`/operacao/uso`; camada-ia, 8.0; RF11): por escola, o uso de infra (D30) e o de IA contra o valor por aluno (D39).
  No computador, uma tabela com a escola como cabeçalho da linha, o grupo da infra (**Dia** e **Mês**, cada um com requisições, tarefas
  em segundo plano e armazenamento: o último dia fechado e o mês dele até esse dia) e o grupo **"IA (hoje, até agora, e mês)"**, com dez
  colunas: chamadas, tokens e reais de hoje; chamadas, tokens e reais do mês; "Custo por aluno no mês, contra o valor" ("R$ 0,31 de R$ 5,00",
  ou só "R$ 0,31" quando não há valor; "sem aluno ativo" quando não há aluno); "Orçamento do mês" ("62% do orçamento", sempre em texto, nunca só
  cor); as chamadas da reserva no mês; e **"Paradas no limite"** (agentes, 10.0; RF7): "2 hoje · 3 no mês", as execuções de IA cortadas no limite da tarefa ("0 hoje · 0 no mês" quando não houve), com **"Ver por tarefa"** (só com parada no mês; o nome acessível diz a escola, `aria-expanded`), que abre na própria célula, ou no cartão, cada tarefa pelo nome em português ("Atividade objetiva", "Classificação do material"…), com hoje e mês, e nunca a chave. A tabela que passa da largura rola dentro da própria moldura, que então recebe foco. No celular, um
  cartão por escola com os mesmos blocos empilhados (dia, mês e o grupo de IA), sem rolagem horizontal a 360 px. A tela diz os dois períodos:
  "A infra mostra o último dia fechado; a IA mostra hoje, até agora, e o mês corrente." Os números ficam inteiros na linha ("1.234.567",
  "R$ 98.765.432,00" nunca quebram); R$ com vírgula; **nenhuma tela calcula porcentagem**: ela vem da API, e a única conta da tela é o custo por
  aluno (custo do mês ÷ alunos ativos).
  - **Ordem**: "Nome", "Mais uso no mês" e **"Mais custo de IA no mês"**, com `aria-pressed` na escolhida e 44 px; a escolha vai à barra de
    endereço (`?pagina=1&ordem=custo`) e ao pedido. A lista de Escolas não tem a ordem por custo.
  - **Célula sem orçamento**: "sem orçamento definido" com o botão **"Definir orçamento"** (o nome acessível diz a escola), que abre o diálogo
    "Orçamento de IA" da escola da linha (a rede e o orçamento vêm da própria linha do uso; ver a aba Escolas acima). Salvo, a tela anuncia
    "Orçamento salvo." e o foco volta à escola. Escola com valor definido não tem o botão. **"sem aluno ativo"** quando não há aluno ativo
    (a escola em montagem ou na virada do ano letivo), e a porcentagem diz "sem porcentagem".
  - **"Ver meses"** (junto do nome da escola, na tabela e no cartão): abre o diálogo "Meses de IA" com os 12 meses anteriores, do mais recente
    ao mais antigo, o mês por extenso em português ("setembro de 2026"), e em cada um chamadas, tokens, reais, custo por aluno contra o valor,
    a porcentagem e as chamadas da reserva, **pelo retrato** que a medição gravou. O mês fechado antes da medição diz "sem retrato (antes da
    medição)" e mostra só o consumo. Se nenhum dos 12 tem retrato: "Ainda não há mês fechado com retrato." Carregando ("Carregando os
    meses…"); erro ("Não foi possível carregar." com "Tentar de novo"); e a web antiga com a API nova, "Atualize a página", sem "Tentar de
    novo". "Fechar" devolve o foco ao botão que abriu.
  - **Estados da tela**: carregando; vazio ("Nenhuma escola criada ainda." com "Ir para Escolas"); erro ("Não foi possível carregar." do 503, com
    "Tentar de novo"); e a resposta que a web não reconhece, "Atualize a página", sem "Tentar de novo", que traria a mesma resposta. Só número,
    por escola, nunca pessoa (D76)
  - **Só da Operação**: reais e tokens por escola ficam nesta aba, que é do operador da Turmma. A coordenação da escola vê "IA do mês: N% do
    previsto", sem reais nem tokens (6.0, D40: a escola paga por aluno, sem crédito visível). Levar esta tabela, os 12 meses ou o custo por aluno
    à Governança ou ao Painel da escola pede decisão nova, antes de qualquer tela.
- **Aba Funções** (`/operacao/funcoes`; agentes, 12.0; RF8 e RF10): as sete funções de IA, cada uma num cartão, com o estado da suspensão da
  Turmma **em todas as escolas** ("Sem suspensão em todas as escolas", ou "Suspensa em todas as escolas desde 10/12/2026, 23:00", com o motivo
  em português e o apelido de quem operou, que só a Operação lê). No alto, o campo "Buscar escola pelo nome": a API lista 25 escolas por vez e
  não filtra, então a busca percorre as que já leu (sem acento nem caixa, até cinco achadas), diz quantas leu ("Lidas 25 escolas de 40.") e
  "Ler mais escolas" lê as 25 seguintes. Cada achada mostra o nome e a **rede** (o nome da escola não é único). A partir de 768 px as achadas são
  uma caixa **sobre a lista**, com rolagem própria: elas não empurram a lista nem fazem a página rolar. Ali a caixa fecha quando o foco sai da busca
  e no Escape (que devolve o foco ao campo e guarda o termo), e reabre quando o foco volta. Abaixo de 768 px as achadas ficam no fluxo da
  página e não fecham, para o primeiro toque num botão de função não se perder. Com uma escola escolhida, o topo encolhe
  (sem a dica do campo; a leitura e o "Ler mais" só voltam com um termo digitado), o título da lista é "Funções na escola X", com "Rede: Y" e
  "Ver todas as escolas" ao lado, e o foco vai ao título (ao voltar, ao campo). Cada função tem **três linhas**: "Em todas as
  escolas", "Nesta escola" e "Pela coordenação". Cada botão só existe onde há o que fazer: "Suspender" sem suspensão, "Retomar" onde a Turmma
  suspendeu; a linha da coordenação é **só texto** ("Esta tela só mostra: a escola retoma a dela."), sem botão. Os botões de "em todas" esperam a
  contagem de escolas, que a confirmação diz.
  - **Confirmação**: o diálogo diz a função, a abrangência ("Em todas as escolas (37 escolas)" ou "Só na escola X, da rede Y"), o efeito (o mesmo que a escola
    lê em Agentes; em todas, "vale também para as escolas criadas depois") e, ao suspender, o campo obrigatório "Motivo", da lista fechada, em
    português: a chave nunca aparece (a dica do campo diz que o motivo fica na auditoria de cada escola afetada, ou só na da escola). Retomar diz o que volta a funcionar e onde outra suspensão ainda segura a função. Cancelar não manda nada.
  - **Depois de agir**: a tela anuncia ("A função "X" está suspensa em todas as escolas."), a linha troca "Suspender" por "Retomar" (numa escola, o anúncio diz o nome dela e a rede) e o foco volta ao
    botão dela. O 429 diz em quantos minutos tentar de novo, dentro do diálogo; o clique duplo manda um pedido só. Se a suspensão já não existe
    (`NAO_ENCONTRADO`), o diálogo fica com "Essa suspensão já não está em vigor. A lista foi atualizada.", o botão de confirmar sai e "Fechar" fecha.
  - **Estados e celular**: carregando, erro com "Tentar de novo", vazio ("Nenhuma escola criada ainda.", com "Ir para Escolas") e com dado. No celular, um cartão por função
    e a página rola; a partir de 768 px a lista rola por dentro e a página não.

A pele é a mesma do produto (D80), e a barra com "Operação Turmma" é a marca de que ali é a operação,
para ninguém confundir com a tela de uma escola. As medidas estão na seção 11.4.

---

## 6. Em toda tela

- Quatro estados: carregando, vazio, erro, com dado. **Vazio é convite para agir**
- Português do Brasil, data e número no formato local
- Erro diz o que fazer: "não foi possível salvar, tente de novo em instantes"
- **Tela que quebra nunca vira página branca** (reengenharia-continuacao, 13.0; RF12). Quando um componente lança, a fronteira
  de erro mostra a **tela de falha**, com o título, uma linha que diz o que houve e o que fazer, em português comum, sem
  código nem termo técnico, e **dois botões**, e sair leva o mesmo número de passos que repetir (D59): "Tentar de novo",
  principal, que recarrega a página, e **"Voltar ao início"**, secundário, de 44 px. O "Voltar ao início" é um link comum para `/`
  (na operação, para `/operacao`): ele **recarrega a página**, e é por isso que a fronteira, que guarda a falha, é limpa. Se é a
  própria entrada (`/entrar`, ou `/operacao/entrar`) que quebra, a raiz leva de volta a ela, e a falha reaparece: é o comportamento
  esperado, e o "Tentar de novo" é o outro caminho. Os dois quebram em linha, sem cortar o texto, a 360 px. A falha
  assume a página com o foco no título e põe o título dela na aba. **Dentro de uma área** a falha ocupa o lugar do conteúdo,
  com a casca de pé (título "Não foi possível carregar esta parte do Turmma"); **fora de uma área** (a entrada, a sala
  pública, a troca da senha, o estado do sistema) ela toma a página inteira, sem casca ("Esta tela não abriu"). A fronteira da
  área pega primeiro
- Navegação por teclado, foco visível, contraste, rótulo em campo
- Lista longa virtualizada. Nada que assuma máquina boa
- **Toda saída de IA é rotulada como tal**, com a fonte e a página quando vem do material, e
  com quem aprovou quando já passou por aprovação (o selo está descrito na seção 11.5)
- **Sem padrão manipulativo** (D59): nenhuma urgência fabricada, nenhum botão que esconde a
  ação menos lucrativa para nós, e o caminho de recusar do mesmo tamanho do de aceitar
- **Responsiva desde a primeira versão** (D51): do computador da escola ao celular, a
  partir de 360 px. Abaixo de 768 px os lugares ficam numa barra de baixo e o resto, numa gaveta
  (11.1); a conversa, a fila e as ferramentas cabem numa coluna. Toque em vez de hover,
  alvo de toque de 44 px na ação principal. Nenhum fluxo exige o celular
- **Padrão de página** (D80, item 6, que revê o P03): **toda tela aberta por um lugar da lateral
  tem título visível**, que é o `<h1>`, e título próprio na aba do navegador (regra 50, item 11). A
  conversa é a exceção: o `<h1>` dela existe só para leitor de tela, menos o da conversa do
  professor com o Assistente já nascida, que mostra o título dela. **Até três abas**, nunca uma
  dentro da outra. **Linha inteira clicável**, sem "Ver" repetido. O detalhe abre num **painel ao
  lado, de 480 px**, e como folha de baixo no celular. **Um botão cheio por tela.** As medidas
  estão na 9.3 e os tipos de página, na 11.2
- **Tela de trabalho cabe na janela** e rola por dentro. No Chromebook de 1366 × 768 sobra pouca
  altura: o e2e do projeto `chromebook` prova que a tela continua legível, e, se não couber, ela
  rola por dentro em vez de espremer
- **Claro e escuro** (D80, item 2): a pessoa escolhe entre Sistema, Claro e Escuro, em qualquer
  área. A escolha fica no navegador, sem identificador, e vale antes de a primeira tela desenhar.
  Nenhuma tela escreve cor por tema: quem usa token muda sozinho (9.1 e 9.10)
- **O que o navegador guarda é lista fechada** (regra 50, item 7; Tech Spec da X1, seção 7; telas do aluno, 8.0): três chaves de
  `localStorage`, `educa.aparencia` (`claro` ou `escuro`; Sistema **apaga** a chave), `educa.lateral-recolhida` (`sim`;
  aberta apaga a chave) e `educa.letra` (`grande` ou `maior`; Padrão **apaga** a chave). Nenhuma chave nem valor leva pessoa, escola, papel
  nem identificador, e nada vai para o `sessionStorage`. A aparência e a letra são do aparelho: ficam para a próxima pessoa do
  mesmo computador, e mais nada fica. **Só a escolha grava**: montar a peça, abrir "Ajustes" e entrar na área não escrevem nada.
  Chave nova é decisão, com a regra 20 junto, e os e2e de `aparencia.spec.ts` (duas pessoas no mesmo navegador) e de
  `tamanho-da-letra.spec.ts` a reprovam
- **O tamanho da letra é do aluno** (RF11 das telas do aluno): Padrão, Grande ou Maior, em Eu › Ajustes, valendo só na área
  `/aluno`. O script em linha do `index.html` lê a chave e, se o caminho é o do aluno, escreve `data-letra` no `<html>` antes do
  primeiro quadro; o `font-size` do `<html>` passa a 112,5% (18 px) ou 125% (20 px). **Toda medida de texto é em `rem`**,
  também as classes `t-*` da 9.2 (a tabela diz px, que é o que o `rem` vale nos 16 px de fábrica): medida de texto escrita em
  px não acompanha a letra. Os pontos de quebra seguem os 16 px do navegador, e por isso o celular continua celular com a
  letra Maior; com ela, nada rola de lado a 360 px (se rolar, conserta-se a tela, e não o tamanho)
  O `rem` vale para **todas** as áreas, e não só para o aluno: no Padrão 1 rem são 16 px e nada muda, mas quem configurou o
  navegador do Chromebook gerenciado com letra acima de 16 px passa a ver também o texto do professor e da coordenação maior.
  É intencional (acessibilidade, regra 50, item 11), e não bug a desfazer

## 7. Em aberto

- **A D80 (12/10/2026) fechou** a pele, a navegação dos quatro papéis, o padrão de página, os
  avatares dos agentes, as abas da turma aberta e o modo escuro. As seções 1 a 6 e a Parte B já
  descrevem a versão decidida. O registro item por item da revisão de setembro continua em
  `docs/pendencias-dos-mockups.md`
- **Parecer de trade dress.** A pele toma uma técnica conhecida (ilustração chapada, botão com
  degrau, mascote). A marca, a mascote, as cores, os ícones e a fonte são nossos, e o verde não é a
  cor principal; ainda assim o parecer entra junto do registro no INPI (D80; `TODO.md`)
- **O mockup de outubro está em `mockups/`** desde 16/10/2026 (cópia de `Prototipo_Turmma` em
  `a95568d`, D80), **como referência**: desde 30/10/2026 ele não é o alvo (D80 revista). A fonte de valores é esta
  Parte B; o mockup é para consultar quando ajudar, e diferença em relação a ele não é defeito nem pendência. Nada de lá é copiado para o `apps/web`, **com uma exceção**: a onça
  (o traço, as poses e o movimento que ficaram, 9.7), que o Joaquim mandou trazer fiel ao mockup (correção
  `2026-10-28-onca-do-mockup`). O desenho foi copiado para `components/ui/onca/`, o mockup continua sem ser importado, e um teste
  guarda os valores do original
- **A comemoração na entrega e a onça "acolhendo"** dependiam do parecer do `conformidade-reviewer`,
  na X4: a primeira por encostar em recompensa (D59), a segunda por pôr expressão de preocupação no
  lugar onde o Tutor encaminha um assunto delicado (D58; regra 70, item 4a). **Parecer dado na tarefa
  5.0 da X4 (25/10/2026) para as poses acenando e apontando e para a comemoração**, com as condições:
  um salto só, e só depois do envio confirmado nesta tela; sem número, sem som e sem depender de
  acerto, resultado ou tempo de uso; parada quando a pessoa pede menos movimento; não volta ao
  recarregar (RF8; a 7.0 prova, com `Atividade.tsx`). A "acolhendo"
  **continua sem parecer** e não entra (D80, item 3)
- **Duas camadas do mockup ficam fora**, porque o LEIAME dele não as descreve e ninguém as decidiu:
  a "15ª rodada" da conversa (voto, refazer e editar em toda resposta, anexo na caixa), que mexe no
  registro que o professor supervisiona e cria dado novo de menor; e os painéis de gestão, que
  pintam "melhoraram" de verde e "pioraram" de vermelho, contra a regra de cor por categoria (9.1)
- **O rótulo em caixa-alta de 15 px na lateral**, medido na fonte do ChromeOS: se cortar, desce a
  14 px (Tech Spec da X1, seção 12)
- **O script do tema diante de uma política de segurança de conteúdo**: quando o F16 trouxer uma,
  ele entra por hash (`TODO.md`)
- **O ícone do navegador** (`turmma-icone.svg`) ainda tem o fundo azul-noite da pele da landing
  page. A landing page ainda lista os agentes antigos: alinhar junto (Gabriel)
- **Continua em aberto, da revisão de setembro:** Projetos (P05), anexo na conversa (P07), faltas e
  Frequência (P08), ranking de participação (P26, que bate na 10.3), Recursos e Mural (P28) e as
  oito ferramentas novas do catálogo (P22)
- **Indicadores da turma aberta e do Meu uso**: quais, limiar e texto do alerta (decisão em aberto
  no `CLAUDE.md`; o ponto de partida está no P11)
- Imagens da ferramenta de apresentação (D67)

---

# Parte B — Design

## 8. Direção de design

### 8.1 De onde vem

**Decidido** (D80, 12/10/2026). O Gabriel viu o produto na pele de setembro e reprovou: "muita
informação, muita aba, muita coisa"; "muito texto, pouco contraste e cara de site". De 04 a
07/10/2026 ele redesenhou tudo em mockup: a décima rodada deu a estrutura, a 11ª deu a pele, a 12ª
e a 13ª, as peças, e a 14ª, os tipos de página e o modo escuro.

| Fonte | O que ela dá | O que ela não dá |
|---|---|---|
| **O mockup de outubro** (`Prototipo_Turmma`, commit `a95568d`; inventário em `tasks/prd-pele-e-casca/mockup.md`) | Deu os valores de cor, as medidas, o desenho das peças, a casca e os tipos de página da X1 a X4; desde 30/10/2026 é só referência (D80 revista) | Código. Ele não fala com servidor, usa bibliotecas que o produto não tem (10.1) e afrouxa proteções que o produto cumpre (8.3) |
| **Duolingo** | A **técnica**: ilustração chapada, borda grossa com degrau sólido, cor por família, mascote, contraste alto | A marca, a mascote, o verde, a fonte e as mecânicas de uso (8.3) |
| **A marca** (`apps/web/public/marca/`) | A pinta, o logotipo, o laranja `#E8732E` e a onça | A pele da landing page, que continua só lá |
| **O produto que já existe** | As regras, os quatro estados, os textos, os nomes acessíveis e o e2e que prova cada regra | — |

**Regra vence desenho** (D80, item 7): onde o mockup e uma proteção do produto discordam, vale o
produto. E, desde 30/10/2026, este documento vence o mockup (D80 revista).

### 8.2 O que tomamos

Borda de 2 px e degrau sólido no lugar de linha fina e sombra borrada: a pista de que algo se
aperta aparece até na tela lavada de um Chromebook de entrada, e não custa quadro. Cor por família,
que diz **categoria** e nunca julgamento. Ícone ilustrado e a onça da marca. Letra maior e mais
pesada. Modo escuro. E até quatro lugares por papel, com uma fila só para o que espera a pessoa.

### 8.3 O que não tomamos

- **Do Duolingo, nada além da técnica.** A mascote, as cores, os ícones e a fonte são nossos, e o
  verde não é a cor principal. Copiar marca ou medida de outro produto abre risco de concorrência
  desleal (trade dress): o parecer está na seção 7
- **As mecânicas de uso compulsivo**: sequência de dias, pontos por tempo, vidas, ranking, pódio,
  notificação insistente e recompensa variável (D59, D57; Decreto 12.880, arts. 9º e 10; 10.3)
- **O que o mockup afrouxa** (D80, item 7): "Sair" fora de alcance, a faixa de supervisão do Tutor
  solta, a caixa do Tutor sumindo depois do assunto delicado, a entrada da escola respondendo
  diferente para matrícula errada e pedido pendente, e-mail no convite, segundo fator só em QR,
  busca pública de escola, e tela sem carregando e sem erro
- **O que reprova contraste ou custa quadro**: borda de campo clara, foco só pela cor da borda e
  texto em `apagado` (9.1); hover com `filter`, largura animada e `zoom` na página (9.5)
- **As bibliotecas do mockup**: as peças são nossas (10.1)
- **`oklch()` e `color-mix()`**, que não existem no Chrome 109 do laboratório, e **emoji** na
  moldura, que renderiza diferente em cada sistema
- **Da pele de setembro**: o botão em pílula, o canto de 28 px, o item de menu de 36 px e a aba sem
  título. Fica o que a D72 revista manteve: uma pele só, a fonte do sistema, o laranja da pinta e
  um botão de decisão oficial que não se parece com nenhum outro

### 8.4 Os seis princípios

1. **Uma tela, uma pergunta.** A professora tem quarenta minutos e uma xícara de café na mão
   (regra 50). O Início é uma caixa de pedido; cada outra tela tem um título e uma ação principal
2. **Laranja cria e pede, grafite decide, azul seleciona.** O **laranja** é a ação de criar e
   pedir, com texto escuro em cima. O **grafite** fica reservado para a decisão oficial: aprovar,
   publicar, confirmar. O botão de aprovar não se parece com nenhum outro, nos dois temas, e isso é
   de propósito: é o que combate o clique reflexo (regra 50, item 8). O **azul** é o selecionado,
   o link e o foco
3. **A IA sempre assina.** Toda saída de IA leva o avatar do agente, o nome da função, o selo
   "IA", a fonte com página e, depois de aprovada, quem aprovou (regra 70; D58)
4. **Calmo por lei.** Nada pisca para chamar de volta, nada comemora tempo de uso, nada começa
   sozinho (D59). A pele é viva na cor e no desenho, não no apelo
5. **Leve por contrato.** O alvo é o Chromebook de entrada em rede de escola: nenhuma fonte web,
   nenhuma biblioteca de animação, só `transform` e `opacity` animam, e o que pesa carrega só na
   tela que usa (10.4)
6. **Uma pele só**, em todas as telas e nos dois temas (D72 revista). Tela nova usa peça do
   catálogo (10.2) e token da 9.10: não se escreve cor, medida nem peça solta

### 8.5 A régua

A régua do mockup (R1 a R12), ajustada ao que o produto já decidiu. Vale para toda tela.

| # | Regra |
|---|---|
| R1 | No máximo **quatro lugares** por papel, iguais na lateral e na barra de baixo. Ação não é lugar |
| R2 | **Dois níveis**: lugar, tela e detalhe. O detalhe abre ao lado (480 px) ou como folha de baixo. Só o objeto grande vira página, com voltar |
| R3 | No máximo **três abas**, nunca uma dentro da outra. Jeito de ver é `SegmentedControl`. Um filtro visível por tela |
| R4 | **Um botão cheio** por tela: laranja para criar e pedir, grafite para decidir. O raro vai para "Mais opções" |
| R5 | **Linha inteira clicável**, com chevron. Nada de "Ver" repetido |
| R6 | **Título sim, descrição não** (revê o P03). A explicação fica onde a dúvida nasce, em uma linha |
| R7 | **Texto curto**: rótulo de uma ou duas palavras, botão com verbo e objeto, frase para o aluno com até doze palavras |
| R8 | **Fila vazia é uma linha** ("Tudo em dia"). Tela vazia continua sendo convite para agir (regra 50, item 5) |
| R9 | **Contador só onde há ação**: o sino e, no aluno, Tarefas e Avisar. Nada conta tempo, sequência ou novidade |
| R10 | **Cabe na janela**: a 1366 × 768 a tela de trabalho não rola a página; a 360 px nada rola de lado |
| R11 | **Voltar é previsível**: "‹ origem" no alto, painel que fecha com X e Esc, o endereço guardando aba e painel, e trocar de aba sem empilhar histórico |
| R12 | **Nada na tela existe para demonstrar.** O dado sintético entra pelo produto (D71), e as peças com todos os estados moram na galeria |

---

## 9. Fundamentos visuais

### 9.1 Cor

**Branco no chão, dez famílias de cor e três papéis fixos** (D80, item 1): laranja cria e pede,
grafite decide, azul seleciona. Os valores são os do `index.css` do mockup, salvo os desvios
listados adiante. Tudo em **hex**, nos **dois temas**. O contraste (WCAG 2.1) foi calculado para
este documento sobre estes valores, e o teste da X1 refaz a conta pela tabela de pares.

**Neutros** (claro e escuro; nas medidas, a primeira é a do claro):

| Token | Claro | Escuro | Uso |
|---|---|---|---|
| `fundo` | `#FFFFFF` | `#131F24` | O chão e a face de tudo o que é "branco": cartão, botão secundário, diálogo, menu, lateral |
| `fundo-suave` | `#F7F7F7` | `#202F36` | Hover de linha e de peça branca, selo neutro, campo desligado |
| `campo` | `#FFFFFF` | `#202F36` | Fundo de campo de texto e da caixa de pedido |
| `mesa` | `#F7F7F7` | `#0E181C` | O fundo atrás da folha do documento (X3) |
| `borda` | `#E5E5E5` | `#37464F` | A borda de 2 px e o degrau de peça branca. Decorativa (1,3:1 e 1,7:1): nunca é a única pista de um controle |
| `borda-forte` | `#D7D7D7` | `#52656D` | Hover da borda de peça branca |
| `borda-campo` | `#8F8F8F` | `#6B7F88` | Borda de campo, de caixa de marcar e de interruptor desligado (3,2:1; no escuro, 4,0:1 no chão e 3,3:1 contra o campo) |
| `apagado` | `#AFAFAF` | `#52656D` | Chevron e série tracejada. **Não é cor de texto** (2,2:1 e 2,8:1) |
| `tinta` | `#0D0D0D` | `#F1F7FB` | Texto principal (19,4:1 e 15,6:1) |
| `apoio` | `#424242` | `#DCE6EC` | Texto de apoio (10,0:1 e 13,3:1) |
| `sutil` | `#5D5D5D` | `#8FA3AD` | Segunda linha, rótulo, exemplo de campo (6,6:1 e 6,4:1). É o piso: nada de texto mais claro |
| `sobre-cor` | `#0D0D0D` | `#131F24` | Texto e glifo em cima de face colorida. Escuro nos dois temas |
| `grafite` · `grafite-degrau` | `#333333` · `#0D0D0D` | `#F1F7FB` · `#8FA3AD` | A face e o degrau do botão oficial. Invertem no escuro |
| `sobre-grafite` | `#FFFFFF` | `#131F24` | Texto em cima do oficial (12,6:1 e 15,6:1) |
| `icone-papel` · `icone-linha` | `#EFEFEF` · `#D7D7D7` | `#37464F` · `#52656D` | O papel dos ícones ilustrados e as linhas dele |
| `veu` | `#00000059` | `#00000099` | O véu atrás do diálogo e do painel ao lado: preto a 35% e a 60%, em hex de oito dígitos. No `::backdrop` o valor vai escrito por extenso, porque antes do Chrome 122 ele não herda variável |
| `onca-chao` | `#AFAFAF4D` | `#00000059` | A sombra do chão sob a onça de corpo inteiro (9.7): cinza a 30% no claro e preto a 35% no escuro, em hex de oito dígitos. É do cenário, não da onça: as nove cores dela são fixas |
| `foco` | `#146EAA` | `#60B9F4` | O anel de foco, de 3 px (5,5:1 no chão claro; 7,8:1 no escuro) |
| `white` · `black` | `#FFFFFF` · `#000000` | os mesmos | Não mudam com o tema. Não servem de face nem de texto de peça |

**As dez famílias**, cada uma com cinco tons: **face** (o preenchimento), **degrau** (sob o que se
aperta), **claro** (fundo de selo e de selecionado), **borda** (a do claro) e **texto** (para
escrever no chão e no claro). A medida traz o `texto` no chão, o `texto` no `claro` e o `sobre-cor`
na face. No claro:

| Família | face | degrau | claro | borda | texto | Medida | Uso |
|---|---|---|---|---|---|---|---|
| `laranja` | `#E8732E` | `#BA5C25` | `#FDEBDD` | `#F5C0A1` | `#A85220` | 5,4 · 4,7 · 6,4 | A marca e a ação de criar e pedir. Nunca em matéria |
| `azul` | `#1C9BEF` | `#167CBF` | `#DFF1FD` | `#99D2F8` | `#146EAA` | 5,5 · 4,7 · 6,5 | Selecionado, link e foco · Assistente de ensino · Matemática |
| `verde` | `#2FBF5B` | `#269949` | `#E2F6E8` | `#A1E2B5` | `#1F7C3B` | 5,2 · 4,6 · 8,1 | Certo, aprovado, feito · Ciências, Biologia |
| `amarelo` | `#FFC31F` | `#E0A000` | `#FFF7E0` | `#FFE49A` | `#8C6B11` | 5,0 · 4,6 · 12,1 | Esperando você · História, Filosofia |
| `vermelho` | `#F2545B` | `#C24349` | `#FDE7E8` | `#F9B2B5` | `#B84045` | 5,4 · 4,6 · 5,7 | Problema, prazo, perigo · Língua Inglesa |
| `roxo` | `#A56EF5` | `#8458C4` | `#F2EBFE` | `#D6BEFA` | `#7D54BA` | 5,5 · 4,7 · 5,7 | Cuidado com pessoa · Língua Portuguesa |
| `turquesa` | `#1DBFAE` | `#17998B` | `#DFF6F4` | `#99E2DB` | `#137A6F` | 5,2 · 4,6 · 8,4 | Turma · Química |
| `anil` | `#6A85F7` | `#556AC6` | `#EAEEFE` | `#BCC8FB` | `#5165BC` | 5,3 · 4,6 · 5,8 | Analista de desempenho escolar · Física |
| `lima` | `#9ACD2E` | `#7FB01C` | `#F1F8E2` | `#D2E8A1` | `#59771B` | 5,1 · 4,7 · 10,3 | Geografia, Sociologia |
| `rosa` | `#F57CB5` | `#C46391` | `#FEEDF5` | `#FAC4DE` | `#A25277` | 5,2 · 4,7 · 7,8 | Arte, Educação Física |

No escuro, em que o degrau não muda:

| Família | face | degrau | claro | borda | texto | Medida |
|---|---|---|---|---|---|---|
| `laranja` | `#EB8447` | `#BA5C25` | `#352C26` | `#734528` | `#EF9D6D` | 7,8 · 6,3 · 6,3 |
| `azul` | `#37A7F1` | `#167CBF` | `#143344` | `#17577F` | `#60B9F4` | 7,8 · 6,1 · 6,4 |
| `verde` | `#48C76F` | `#269949` | `#17392D` | `#20673D` | `#6DD28C` | 9,0 · 6,8 · 7,7 |
| `amarelo` | `#FFC31F` | `#E0A000` | `#393923` | `#7D6922` | `#FFD562` | 12,0 · 8,4 · 10,5 |
| `vermelho` | `#F4696F` | `#C24349` | `#37272D` | `#77373D` | `#F6878C` | 7,0 · 5,9 · 5,7 |
| `roxo` | `#B07FF6` | `#8458C4` | `#2A2C45` | `#554382` | `#C09AF8` | 7,4 · 6,0 · 5,8 |
| `turquesa` | `#38C7B8` | `#17998B` | `#15393A` | `#186762` | `#61D2C6` | 9,2 · 6,9 · 8,0 |
| `anil` | `#7C94F8` | `#556AC6` | `#212F46` | `#3A4D83` | `#97AAF9` | 7,6 · 6,0 · 6,0 |
| `lima` | `#9ACD2E` | `#7FB01C` | `#293B26` | `#506D28` | `#B8DC6D` | 10,8 · 7,7 · 8,9 |
| `rosa` | `#F68CBE` | `#C46391` | `#372E3B` | `#794965` | `#F8A3CB` | 8,9 · 6,9 · 7,5 |

**Nenhuma face aceita texto branco**: em cima dela o texto é `sobre-cor`. E a face não é cor de
texto: o laranja no chão claro dá 3,0:1, e para isso existe o `laranja-texto`.

**Cor é categoria, nunca julgamento.** Nenhuma barra, número ou gráfico fica verde porque subiu e
vermelho porque caiu, e a barra de acerto é neutra.

- **Matérias:** Matemática azul · Língua Portuguesa roxo · Ciências e Biologia verde · Química
  turquesa · Física anil · História e Filosofia amarelo · Geografia e Sociologia lima · Língua
  Inglesa vermelho · Arte e Educação Física rosa. O laranja nunca vai em matéria. A disciplina que a escola
  cadastra com outro nome (Robótica) cai na reserva: `anil` com um livro aberto (`areas/aluno/materia.ts`)
- **Agentes:** Tutor laranja · Assistente de ensino azul · Analista anil (9.7)
- **Tipos da fila** (X2 e X3): cada tipo de item tem a família dele, fixa
  (`tasks/prd-pele-e-casca/mockup.md`, seção 1.2)

**Os nomes de antes da D80 ficam**, porque as telas não mudam uma classe na X1. Peça nova usa o
nome novo.

| Token | Claro | Escuro | O que é agora |
|---|---|---|---|
| `superficie` · `lateral` | `#FFFFFF` | `#131F24` | Apelidos de `fundo`. A lateral era `#F9F9F9` |
| `linha` | `#E5E5E5` | `#37464F` | Apelido de `borda` (era `#E8E8E8`) |
| `realce` | `#ECECEC` | `#202F36` | O selecionado das telas de antes. Na pele nova é `azul-claro`, `azul-borda` e `azul-texto` |
| `realce-suave` · `creme` | `#F4F4F4` | `#202F36` | Hover e balão de quem escreve. Peça nova usa `fundo-suave` |
| `papel` | `#F4F3F0` | `#202F36` | Só o painel da casca pública (11.3) |
| `inativo` | `#8F8F8F` | `#52656D` | Só controle desligado das telas de antes |
| `caramelo` | `#E8732E` | `#EB8447` | Apelido de `laranja` |
| `caramelo-claro` · `caramelo-fundo` | `#EE8747` · `#D4651F` | `#EF9D6D` · `#D4651F` | Hover e pressionado da face laranja. No escuro o pressionado não é o `#BA5C25` do mockup: é face com texto em cima, e precisa de 4,5:1 |
| `caramelo-texto` | `#B4520F` | `#EF9D6D` | Laranja como texto (5,1:1 e 7,8:1). Peça nova usa `laranja-texto` |
| `caramelo-noite` | `#F2A25B` | `#F2A25B` | Sem uso: o foco é um só (10.1). Sobre a `noite` do escuro o anel é o `sobre-grafite`, e não ele |
| `noite` · `noite-alto` · `noite-baixo` | `#0D0D0D` · `#2F2F2F` · `#000000` | `#F1F7FB` · `#DCE6EC` · `#FFFFFF` | O preto de antes, que inverte. O oficial passa a `grafite`, com `noite-alto` no hover |
| `pendente-cx` · `pendente` | `#FDF0E8` · `#8A3E0C` | `#352C26` · `#EF9D6D` | "Esperando você" (6,8:1 e 6,3:1) |
| `ok-cx` · `ok` | `#E9F5EE` · `#0B6B47` | `#17392D` · `#6DD28C` | Aprovado, conferido, salvo (5,8:1 e 6,8:1) |
| `erro-cx` · `erro` | `#FDECEC` · `#B42318` | `#37272D` · `#F6878C` | Erro, recusa (5,8:1 e 5,9:1) |
| `info-cx` · `info` | `#F4F4F4` · `#0D0D0D` | `#202F36` · `#F1F7FB` | Aviso permanente (17,7:1 e 12,8:1). Cinza: aviso não é alarme |
| `ia-cx` · `ia` | `#F0F0F0` · `#424242` | `#202F36` · `#DCE6EC` | O selo "IA" e o chip de fonte (8,8:1 e 10,9:1). Neutro: o selo informa, não chama |

**Onde o produto se afasta do mockup, de propósito** (D80, item 7; Tech Spec da X1, seção 9):

1. **`borda-campo` continua `#8F8F8F`** no claro, e é `#6B7F88` no escuro, valor escolhido aqui
   entre os dois cinzas vizinhos do mockup. O mockup usa a `borda` comum, que dá 1,3:1 e 1,7:1 e
   reprova o 3:1 de componente
2. **`apagado` nunca é texto.** Peça desligada é face `borda` com texto `apoio`
3. **Texto sobre face colorida é `sobre-cor`; sobre o oficial, `sobre-grafite`.** O mockup escreve
   `white` nos dois e conta com ele virar escuro no tema escuro
4. **`white` e `black` não mudam com o tema.** Por isso `bg-white` e `text-white` saem das telas
   na X1: no escuro, `white` sobre `noite` daria 1,1:1, e `tinta` sobre `caramelo`, 2,5:1
5. **O campo em foco leva o anel**, e não só a borda em `azul-borda`, que dá 1,6:1 (10.1)
6. **Campo inválido tem borda em `vermelho-texto`** (5,4:1), e não em `vermelho-borda` (1,7:1)
7. **O hover troca a cor da face** por outro token, sem `filter` (9.5)
8. **Não entram** os tokens mortos do mockup: `rank-*`, `marca-cx*`, a rampa `neutral`, a ponte
   com o shadcn, `capa*` e as fontes `font-teachy*`

Estado nunca é só cor: selo, aviso e item selecionado levam texto ou ícone (regra 50, item 11).

#### Pares de contraste

Cada par de texto e fundo que a pele usa, com o mínimo que ele cumpre **nos dois temas**: 4,5 para
texto, 3 para a borda que é a única pista de um controle. O teste de contraste da X1 lê esta
tabela e os dois blocos da 9.10. Par novo entra aqui na mesma tarefa que o usa.

| par | texto | fundo | mínimo |
|---|---|---|---|
| tinta, chão | `tinta` | `fundo` | 4,5 |
| tinta, fundo suave | `tinta` | `fundo-suave` | 4,5 |
| tinta, campo | `tinta` | `campo` | 4,5 |
| apoio, chão | `apoio` | `fundo` | 4,5 |
| apoio, fundo suave | `apoio` | `fundo-suave` | 4,5 |
| apoio, campo | `apoio` | `campo` | 4,5 |
| sutil, chão | `sutil` | `fundo` | 4,5 |
| sutil, fundo suave | `sutil` | `fundo-suave` | 4,5 |
| sutil, campo | `sutil` | `campo` | 4,5 |
| link, aba ativa e botão discreto | `azul-texto` | `fundo` | 4,5 |
| o mesmo, no hover | `azul-texto` | `fundo-suave` | 4,5 |
| botão perigo e erro de campo | `vermelho-texto` | `fundo` | 4,5 |
| botão perigo, no hover | `vermelho-texto` | `fundo-suave` | 4,5 |
| laranja, selo e selecionado | `laranja-texto` | `laranja-claro` | 4,5 |
| azul, selo e selecionado | `azul-texto` | `azul-claro` | 4,5 |
| apoio, linha selecionada | `apoio` | `azul-claro` | 4,5 |
| sutil, linha selecionada | `sutil` | `azul-claro` | 4,5 |
| laranja, texto no chão | `laranja-texto` | `fundo` | 4,5 |
| laranja, texto no fundo suave | `laranja-texto` | `fundo-suave` | 4,5 |
| verde, texto no chão | `verde-texto` | `fundo` | 4,5 |
| verde, texto no fundo suave | `verde-texto` | `fundo-suave` | 4,5 |
| amarelo, texto no chão | `amarelo-texto` | `fundo` | 4,5 |
| amarelo, texto no fundo suave | `amarelo-texto` | `fundo-suave` | 4,5 |
| roxo, texto no chão | `roxo-texto` | `fundo` | 4,5 |
| roxo, texto no fundo suave | `roxo-texto` | `fundo-suave` | 4,5 |
| turquesa, texto no chão | `turquesa-texto` | `fundo` | 4,5 |
| turquesa, texto no fundo suave | `turquesa-texto` | `fundo-suave` | 4,5 |
| anil, texto no chão | `anil-texto` | `fundo` | 4,5 |
| anil, texto no fundo suave | `anil-texto` | `fundo-suave` | 4,5 |
| lima, texto no chão | `lima-texto` | `fundo` | 4,5 |
| lima, texto no fundo suave | `lima-texto` | `fundo-suave` | 4,5 |
| rosa, texto no chão | `rosa-texto` | `fundo` | 4,5 |
| rosa, texto no fundo suave | `rosa-texto` | `fundo-suave` | 4,5 |
| verde, selo e selecionado | `verde-texto` | `verde-claro` | 4,5 |
| amarelo, selo e selecionado | `amarelo-texto` | `amarelo-claro` | 4,5 |
| vermelho, selo e selecionado | `vermelho-texto` | `vermelho-claro` | 4,5 |
| roxo, selo e selecionado | `roxo-texto` | `roxo-claro` | 4,5 |
| turquesa, selo e selecionado | `turquesa-texto` | `turquesa-claro` | 4,5 |
| anil, selo e selecionado | `anil-texto` | `anil-claro` | 4,5 |
| lima, selo e selecionado | `lima-texto` | `lima-claro` | 4,5 |
| rosa, selo e selecionado | `rosa-texto` | `rosa-claro` | 4,5 |
| laranja, sobre a face | `sobre-cor` | `laranja` | 4,5 |
| azul, sobre a face | `sobre-cor` | `azul` | 4,5 |
| verde, sobre a face | `sobre-cor` | `verde` | 4,5 |
| amarelo, sobre a face | `sobre-cor` | `amarelo` | 4,5 |
| vermelho, sobre a face | `sobre-cor` | `vermelho` | 4,5 |
| roxo, sobre a face | `sobre-cor` | `roxo` | 4,5 |
| turquesa, sobre a face | `sobre-cor` | `turquesa` | 4,5 |
| anil, sobre a face | `sobre-cor` | `anil` | 4,5 |
| lima, sobre a face | `sobre-cor` | `lima` | 4,5 |
| rosa, sobre a face | `sobre-cor` | `rosa` | 4,5 |
| aviso de informação, corpo | `tinta` | `azul-claro` | 4,5 |
| aviso de atenção, corpo | `tinta` | `amarelo-claro` | 4,5 |
| aviso de erro, corpo | `tinta` | `vermelho-claro` | 4,5 |
| aviso de certo, corpo | `tinta` | `verde-claro` | 4,5 |
| botão primário, hover | `sobre-cor` | `caramelo-claro` | 4,5 |
| botão oficial | `sobre-grafite` | `grafite` | 4,5 |
| botão oficial, hover | `sobre-grafite` | `noite-alto` | 4,5 |
| estado pendente | `pendente` | `pendente-cx` | 4,5 |
| estado ok | `ok` | `ok-cx` | 4,5 |
| estado erro | `erro` | `erro-cx` | 4,5 |
| estado info | `info` | `info-cx` | 4,5 |
| selo de IA | `ia` | `ia-cx` | 4,5 |
| erro como texto | `erro` | `fundo` | 4,5 |
| laranja como texto | `caramelo-texto` | `fundo` | 4,5 |
| tinta, realce | `tinta` | `realce` | 4,5 |
| sutil, realce | `sutil` | `realce` | 4,5 |
| tinta, realce suave | `tinta` | `realce-suave` | 4,5 |
| sutil, realce suave | `sutil` | `realce-suave` | 4,5 |
| balão de quem escreve | `tinta` | `fundo-suave` | 4,5 |
| tinta, painel da entrada | `tinta` | `papel` | 4,5 |
| sutil, painel da entrada | `sutil` | `papel` | 4,5 |
| borda de campo, chão | `borda-campo` | `fundo` | 3 |
| borda de campo, campo | `borda-campo` | `campo` | 3 |
| interruptor ligado | `azul-degrau` | `fundo` | 3 |
| anel de foco, chão | `foco` | `fundo` | 3 |
| anel de foco, fundo suave | `foco` | `fundo-suave` | 3 |
| anel de foco, selecionado | `foco` | `azul-claro` | 3 |
| botão primário | `sobre-cor` | `caramelo` | 4,5 |
| botão primário pressionado | `sobre-cor` | `caramelo-fundo` | 4,5 |
| botão oficial de antes | `sobre-grafite` | `noite` | 4,5 |
| botão oficial de antes, apertado | `sobre-grafite` | `noite-baixo` | 4,5 |
| texto selecionado | `tinta` | `laranja-borda` | 4,5 |
| aprovado, texto no chão | `ok` | `fundo` | 4,5 |
| pendente, texto no chão | `pendente` | `fundo` | 4,5 |
| perigo cheio de antes | `sobre-grafite` | `erro` | 4,5 |
| desligado da D80 | `apoio` | `borda` | 4,5 |
| desligado de antes | `tinta` | `inativo` | 4,5 |

O anel de foco tem token próprio, `foco`, com o valor do `azul-texto`. O desligado da D80 é a face `borda`
com texto `apoio`: com `sutil` ele não chega a 4,5:1 no escuro. Os pares "de antes" são os das telas que
ainda não foram recompostas, e saem da tabela com a última delas.

### 9.2 Tipografia

**A fonte do sistema**: `ui-sans-serif, -apple-system, system-ui, "Segoe UI", Helvetica, Arial,
sans-serif`. No Chromebook ela cai na fonte do ChromeOS, sem baixar nada. O logotipo vem em curvas:
**o produto não serve nenhuma fonte** (regra 50). **Dois pesos**: 500 no corpo e 700 no resto; onde
a fonte do sistema não tem o 500, o navegador usa o regular.

| Classe | Tamanho / altura | Peso | Caixa | Onde |
|---|---|---|---|---|
| `t-titulo` | 24 / 30 px | 700 | −0,01em | O `h1` de toda tela |
| `t-secao` | 20 / 26 px | 700 | | Título de seção, de diálogo e de painel ao lado |
| `t-balao` | 20 / 26 px | 500 | | A fala no balão da introdução (X4) |
| `t-cartao` | 17 / 22 px | 700 | | Título de cartão, de linha e de aviso |
| `t-corpo` | 17 / 25 px | 500 | | Corpo: conversa, formulário, texto do aluno |
| `t-apoio` | 15 / 20 px | 500 | | Segunda linha e dica, em `sutil` |
| `t-rotulo` | 15 / 18 px | 700 | caixa-alta, 0,04em | Rótulo de botão, de lugar da lateral e de aba |
| `t-selo` | 13 / 16 px | 700 | caixa-alta, 0,04em | Selo, cabeçalho de tabela, título de grupo, o "voltar" |
| `t-numero` | 28 / 32 px | 700 | `tabular-nums` | Número de painel |
| `t-numero-g` | 36 / 40 px | 700 | `tabular-nums` | Número em destaque |

- **O piso é 14 px.** 13 px só em `t-selo`; 12 px só no rótulo da barra de baixo do celular. A
  etiqueta de 11 px do mockup não entra
- **A caixa-alta é do CSS**: o texto vai escrito normal, para o leitor de tela
- Na área do aluno o corpo nunca desce de 16 px (o leitor tem 11 anos, D43). Coluna de leitura de
  até 72 caracteres
- As telas ainda não recompostas ficam com os tamanhos de hoje até a spec da área; o título delas
  já é `t-titulo` (11.2)

### 9.3 Forma, espaço e elevação

- **Borda de 2 px** em toda peça, em `borda`. É ela, e não uma sombra, que separa a peça do chão
- **Canto:** 8 px em selo e célula · 12 px em botão, campo, opção, aviso e lugar da lateral (10 px
  em item de menu) · 16 px em cartão, tabela, diálogo, menu e caixa de pedido · 20 px no alto da
  folha de baixo · círculo em botão só de ícone, avatar e contador
- **O degrau** é a marca de que a peça se aperta: uma faixa sólida embaixo dela. No toque a peça
  desce e a faixa encolhe; o espaço fica reservado, e nada em volta se mexe. Peça de leitura não
  tem degrau, e peça desligada perde o dela. É uma classe só, `degrau`, para `<button>` e `<a>`:
  sombra sólida de `--altura-degrau` na cor `--lado`, margem de baixo igual e `translateY` no
  apertado. A cor vem de seis classes fixas (`degrau-laranja`, `degrau-grafite`, `degrau-borda`,
  `degrau-vermelho`, `degrau-vermelho-borda` e `degrau-azul`): cada uma é o token `<família>-degrau`, menos
  `degrau-borda` (a `borda`) e `degrau-vermelho-borda` (a `vermelho-borda`, do `perigo`, que tem a borda da família).
  O botão só de ícone põe `--altura-degrau` em 3 px, e o resto fica em 4

| Peça | Face | Degrau | Desce |
|---|---|---|---|
| Botão `principal` · `compacto` | 44 · 36 px (o `compacto`, 44 abaixo de 768) | 4 | 4 |
| Botão só de ícone, `Toggle` | 40 px (o botão, também 44 e 48) | 3 | 3 |
| Cartão clicável, `OptionCard` (no mínimo 64 px), seletor de escola (48 px) | livre | 4 | 2 |

- **Elevação: nenhuma sombra com desfoque.** O que flutua tem a borda de 2 px e um degrau sólido
  de 4 px em `borda` (`shadow-flutua`), sobre o `veu` quando é modal
- **Margem da página:** 16 px no celular e 32 px a partir de 768 px. Do topo ao cabeçalho, 24 px;
  do cabeçalho ao corpo, 16 px; fim do corpo, 32 px
- **Vãos**, na grade de 4 px: 16 px entre blocos e entre cartões · 16 px dentro do cartão (20 px a
  partir de 768 px) · 8 px entre os lugares da lateral · 12 px do título de seção ao bloco · 24 px
  entre as mensagens da conversa
- **Largura.** Toda página fica numa **moldura de 1200 px**, e a coluna começa na borda esquerda
  dela, para o título não pular ao trocar de lugar. São quatro tipos de página (11.2):

| Tipo de página | Coluna | Na `Page` |
|---|---|---|
| Conversa | 768 px | `conversa` (era 760) |
| Leitura | 880 px | `leitura`, nova |
| Painel | 1200 px, a moldura inteira | `grade` (era 1480) |
| Documento | 1080 px, com a folha de 760 px | nasce na X3 |

  A largura `formulario`, de 1040 px, continua nas telas de formulário de hoje
- **A tela de trabalho ocupa a altura da janela e rola por dentro**; no celular a página inteira
  rola, e o rodapé de ação fica preso embaixo
- **Grade CSS com `minmax(0, 1fr)`**, nunca `1fr` sozinho: com texto que não quebra, a coluna
  estoura a 360 px (P02)
- **Altura de controle:** alvo de 44 px em toda ação principal e em tudo no celular (regra 50,
  item 2a); o botão `compacto` é de barra e de linha, no computador
- **Fora:** sombra borrada, vidro fosco (`backdrop-filter`), degradê, brilho de borda, fundo em
  canvas, WebGL ou shader. Custam quadro no Chromebook e não dizem nada

### 9.4 Ícones

Dois conjuntos, e nenhum outro.

**Ilustrados, desenhados por nós** (D80, item 4), onde o ícone identifica um lugar ou uma
categoria. SVG de 48 × 48, chapado, de duas a três cores, sem contorno, sem degradê e sem sombra.
A cor dominante é a face da família, lida do token, e o papel e as linhas são `icone-papel` e
`icone-linha`: nenhum hex dentro do ícone, e por isso ele acompanha o tema. De 24 a 48 px. São 48:

| Grupo | Ícones (família) | Nasce |
|---|---|---|
| Lugares (12) | início (laranja), tarefas (azul), eu (verde), avisar (roxo), turmas (turquesa), agenda (vermelho), criados (amarelo), escola (azul), ia (anil), registros (amarelo), rede (anil), painel (anil) | X1: início, turmas e tarefas, que ilustra Atividades. Os outros, com o lugar de cada um |
| Ações (1) | os quatro quadradinhos, que ilustram Ferramentas | X1 |
| Fila (13) | um por tipo de item, na família do tipo | Com o sino (X2 e X3) |
| Tarefas (3) · Matérias (13) | prova, lista e leitura, e uma por matéria, na família dela | Com a tela que os mostra (X3 e X4) |
| Métricas (6) | alunos, tutor, aprovado, acerto, pacote, corrigidas | Com o painel que mostra o número (X2) |

Os quatro da X1 se chamam `inicio`, `turmas`, `tarefas` (que ilustra Atividades) e `ferramentas` (os
quatro quadradinhos, que o mockup chama `mais`). O visto de `tarefas` é feito de dois retângulos de
ponta redonda, para toda forma pintar por `fill-*`. O `Icon` tem cinco tamanhos: 24, 28, 32, 40 e 48.

Lugar que a D80 não ilustrou (o Eu do aluno, que tomou o lugar de Minha turma) usa o ícone do
`lucide` num `IconTile`, até a spec da área. Os ícones de lugar moram na entrada e somam até
4 kB em brotli; acima disso saem dela para um `.svg` gerado pelo build, importado por URL, com hash
no nome e teto próprio no `.size-limit.json` (`lugares-*.svg`, 6 kB em brotli). Nunca um arquivo de
`public/`, que não tem hash nem entra em medição. Medido na X1: os quatro ícones pesam 484 bytes em
brotli, no HTML renderizado.

**`lucide-react`** no resto, importado ícone a ícone: traço de 2,5 px; 16 px em selo, 18 px em item
de menu, 20 px em botão.

- **Na navegação, ícone sempre com rótulo.** No trilho, o lugar tem nome acessível e dica
- Botão só de ícone leva `aria-label`, e a dica não é o único jeito de descobrir o que ele faz
- Logo de terceiro (Google e Microsoft na entrada) vem em SVG, na regra de marca de cada um

### 9.5 Movimento

| Token | Duração | Curva | Para |
|---|---|---|---|
| `t-toque` | 100 ms | linear | A peça com degrau descendo e voltando |
| `t-estado` | 150 ms | `curva-estado` | A bolinha do interruptor, o chevron da linha no hover |
| `t-gesto` | 260 ms | `curva-estado` | Abrir menu, diálogo e painel ao lado |
| `t-entrada` | 420 ms | `curva-entrada` | Mensagem nova na conversa, passo da introdução |

1. **Só `transform` e `opacity` animam.** Cor, borda e sombra trocam na hora, e o teste do CSS
   servido confere as propriedades animadas (RF8 da X1)
2. **Só CSS.** Nenhuma biblioteca de animação entra, nem `tw-animate-css`: a abertura do menu, do
   diálogo e do painel ao lado é regra nossa
3. **Nenhum laço.** Nada na tela se mexe sozinho, nem para mostrar trabalho acontecendo: os três
   pontos de "pensando" e o esqueleto de carregamento são parados, e o CSS servido não tem `infinite`
   (D59)
4. **Do mockup não entram**: o hover com `filter: brightness()`, que repinta a face; a largura da
   lateral animada, que recalcula a página (ela recolhe seca); a transição de linhas de grade na
   caixa de pedido; o `zoom` na página; e a onça piscando por temporizador
5. **Texto da IA chega em fluxo, sem efeito por letra.** Enquanto chega, o enviar vira "Parar"
6. **`prefers-reduced-motion`** desliga tudo o que desloca, por uma regra global: sobra só a troca
   de opacidade
7. **A comemoração** aparece uma vez, só na **entrega** de uma tarefa, nunca em nota, em acerto ou
   em tempo de uso, e some com `prefers-reduced-motion` (D80, item 7; D59). Nasceu na X4, com o
   parecer do `conformidade-reviewer` (seção 7). O salto é o da onça, `onca-comemorar` (500 ms,
   `ease-out`; 9.7), e não um token desta tabela. A barra de progresso não anima: o preenchimento
   é desenho parado
8. **Área do aluno:** sem número subindo, sem selo de conquista, sem nada que premie ficar (D59)

### 9.6 A marca na interface

- **A pinta e "Turmma"** no topo da lateral, com 24 px de altura; no trilho, só a pinta de 36 px, e
  na barra de topo do celular, de 28 px. O logotipo é SVG em curvas e é link para a página inicial
  do papel ("Turmma, página inicial")
- A pinta é laranja, e **não gira, não estica e não troca de cor** fora das versões do manual. Não
  vira indicador de carregamento
- **A turma se reconhece pela cor da matéria**, no selo e no ladrilho, e não por um avatar próprio:
  a proposta de uma pinta por turma sai
- Nenhuma tela tem textura de fundo. A pinta grande e apagada do painel da casca pública saiu em 30/10/2026: o lugar
  passou para a onça da marca e o cenário dela, um canto de sala parado (9.7, 11.3; D80 revista). O cenário é ilustração
  de um lugar só, e não textura

### 9.7 A onça e o avatar dos agentes

**Decidido** (D80, item 3). A onça da marca é a mascote do produto e o avatar dos três agentes. É
um **animal desenhado**, em três formas, sem contorno e sem degradê. As cores dela são fixas nos
dois temas: pelagem `#E8732E`, sombra `#D75F18`, realce `#ED935D`, creme `#FDEBDD`, roseta
`#7A3412`, pupila `#16233E`, olho `#FFFFFF`, nariz `#E5838C` e língua `#FF9FB0`.

**O traço é o do mockup de outubro, copiado e não importado** (correção `2026-10-28-onca-do-mockup`): o corpo e a
cabeça numa forma só, as orelhas com miolo, a máscara clara de dois círculos, os olhos com pupila recortada e brilho, o
focinho com o nariz arredondado, as cinco rosetas (a pinta da marca girada, declarada uma vez por desenho), o rabo com anéis e a
pata com o punho. Um teste guarda as impressões do traço e reprova a cópia que se afastar dele
(`components/ui/onca/fidelidade-ao-mockup.test.tsx`). Desde 30/10/2026 ele guarda a onça do produto, e não "a do
mockup": mudá-la pede decisão do Joaquim e o parecer do `conformidade-reviewer`, com os valores do teste atualizados na
mesma correção (D80 revista).

**O rosto da onça de corpo inteiro muda com a pose, e só com ela**: acenando (olhos de frente, boca aberta), apontando (olhar de
lado, sorriso), comemorando (olhos felizes, boca bem aberta) e pensando (olhar para cima e de lado, boca de lado). O rosto da
**cabeça do avatar** é um só, o neutro — olhos de frente e a boca em "w" —, em todos os tamanhos. A expressão nasce da pose
que a tela escolhe, nunca de quem usa.

**O movimento é pouco, e nada fica em laço** (parecer do `conformidade-reviewer` na correção `2026-10-28-onca-do-mockup`; D59;
regra 70, item 4b). Vem do `Onca.css`, copiado do mockup, e são três, cada um **uma vez**: **entrar** na tela (240 ms), **acenar**
(a pata, na primeira vez desde que a página abriu, e só enquanto a pose é `acenando`: a marca de que já acenou fica na
memória da página, e não no navegador, de modo que recarregar acena de novo e quem entra depois no mesmo computador não
herda nada) e o **salto da comemoração** (500 ms; é o único salto da
`Comemoracao`, que não põe outro por cima). Os três **param com `prefers-reduced-motion`**, e o avatar nunca se mexe. **Não
entram**, por veto: a onça piscando por temporizador, e o laço dos três pontos do `pensando`, que ficam **parados**. A sombra do
chão sob a onça de corpo inteiro é do cenário, o token `onca-chao` (9.10), e não uma das cores dela. As **duas linhas curtas ao lado
da pata que acena** são traço parado, na cor da sombra (correção `2026-10-28-onca-do-mockup-v3`). O mockup tem ainda `acolhendo` e
`dormindo`, a cabeça feliz do avatar e as pintas que voam: nada disso entra (D80, item 3).

**O avatar** (`AgentAvatar`) é a cabeça da onça num círculo `fundo`, com anel de 2 px na cor do
agente: **Tutor `laranja`, Assistente de ensino `azul`, Analista de desempenho escolar `anil`**. O
círculo com o ícone da função sai das telas. O avatar é `aria-hidden` e **só aparece com o nome da
função e o selo "IA" visíveis no mesmo bloco**. Isso é garantido por estrutura, e não por
combinado: só a `AgentSignature` o desenha (o balão de `AIMessage` a usa como cabeçalho, e a tela
Agentes a usa com o nome da função em `h2`), e um teste reprova outro arquivo que importe o avatar
ou qualquer coisa da pasta da onça. O bloco é o `data-assinatura`, e o teste confere que cada
`data-agente` tem, nele, o nome da função em texto visível e um `data-selo-ia`. O cartão de cada
agente na tela Agentes leva `data-cartao-do-agente`, e não `data-agente`, que é só do avatar.
A casca da escola não desenha a onça nem o avatar do agente, e a lateral não leva mais
agentes (o grupo "Seu time" saiu na X3). As funções do Assistente não têm avatar próprio, e aparecem pelo nome ("Assistente · correção de objetiva").
Tamanhos: 24 px na linha da mensagem, 32 na assinatura, 40 e 48 no cabeçalho.

O avatar é **um desenho só por agente, com uma expressão neutra, parado**. As props são o agente e
o tamanho. Não tem pose, "pensando", temporizador nem animação, e não muda com quem usa: nem com a
presença, nem com a ausência, nem com acerto, erro, tempo de uso ou assunto da conversa.

**A onça de corpo inteiro não aparece na X1.** Cada pose e cada lugar entram na spec ou na correção que os usa, com parecer
próprio do `conformidade-reviewer`, e nenhuma pisca, acena em laço ou reage a quem usa.

**O critério da assinatura (correção `2026-10-28-onca-do-mockup-v3`).** A onça de corpo inteiro vai sempre assinada pela função e com o
selo "IA", e por isso **só entra numa região que guarda produção daquele agente**: o vazio da lista do que o Assistente gera, por exemplo.
Não entra onde a IA não produziu o que a tela mostra (um roteiro fixo da escola, a resposta de acesso "não está disponível", a região das
correções aprovadas pelo professor), nem para dar estado a um agente: a pose `pensando` não simula processamento onde nada processa, e a
`dormindo` (cansaço, sono) não reage ao teto de uso de ninguém (D58, D59; regra 70, itens 4a e 4b). Lugar novo entra na lista fechada de
`avatar-so-nas-duas-pecas.test.ts`, com parecer.

| Pose | Onde | Nasce |
|---|---|---|
| Apontando | O vazio "Nada gerado ainda" de Criados, assinado pelo Assistente de ensino, parado e de 120 px | correção `2026-10-28-onca-do-mockup-v3`, com parecer |
| Dormindo | — | não entra: o vazio "Tudo em dia" do sino segue sem mascote, e a pausa do Tutor segue com ícone (D80, item 3) |
| Acenando · apontando · pensando | Os passos da introdução (pensando: o passo da letra, com os três pontos parados) | X4, tarefa 5.0, com parecer dado; `pensando` e o movimento (entrar e acenar, uma vez), na correção `2026-10-28-onca-do-mockup`, com parecer |
| Comemorando | A entrega de uma tarefa (9.5, regra 7) | X4, tarefa 5.0, com parecer dado, nas condições da Parte B, item "A comemoração na entrega e a onça acolhendo" |
| Acolhendo (expressão de preocupação) | — | não entra (D80, item 3) |
| Acenando, **da marca** | O painel da casca pública (11.3): de 1024 px para cima, 240 px, sobre o cenário da sala, entra e acena uma vez; no celular, 88 px e parada, sem cenário, acima do formulário. Sem legenda | a correção da onça na entrada, com parecer (D80 revista em 30/10/2026, à noite); o cenário e os 240 px, na correção `2026-10-30-cenario-da-onca`, com parecer (D80 revista às 21:45) |

O que a onça **nunca** é, em nenhuma spec (D58; Decreto 12.880, art. 11; regra 70, item 4a):

- **Nunca tem nome próprio.** Quem assina é a função: "Tutor", "Assistente de ensino"
- **Nunca tem traço de pessoa**: sem roupa, sem mão humana, sem rosto de gente, sem foto
- **Nunca fala de afeto nem de si**: não diz que sente, que sentiu falta, que ficou triste ou
  orgulhosa. Nenhum texto é atribuído à onça, e "onça" nunca é o nome acessível de um agente. A
  fala ao lado dela é a do agente, na primeira pessoa da função (9.8)
- **Nunca é agressiva**, e **nunca fica "online"**: ponto ao lado do avatar só diz que há algo
  esperando a pessoa (D59)

**A onça da marca (D80 revista em 30/10/2026, à noite).** Há duas onças, com fronteira escrita. A **onça-agente** é a de
toda a seção: sempre assinada e só onde a região guarda produção do agente. A **onça da marca** mora só no painel da casca
pública (11.3), em todas as telas dela e igual para todo papel. É uma peça própria, que desenha a onça sem `figcaption`, sem
nome, sem selo e sem texto acessível, e é `aria-hidden`. A `Onca` continua exigindo `agente`, e a onça da marca nunca entra em
área de papel nem em região de agente. A pose é sempre `acenando`. O movimento é o que já existe (entrar e acenar uma vez, que
somem com `prefers-reduced-motion`), e nenhum laço entra, também aqui. Nenhum texto fica ao lado dela. A lista fechada de
`avatar-so-nas-duas-pecas.test.ts` a nomeia, e um teste prova que a figura dela não tem texto acessível nem `figcaption`.
O atributo dela é `data-onca-da-marca`, e não `data-onca`, que é da onça assinada: nenhuma conta de "onça de agente" a conta.
**O aceno da marca é dela**: a memória de "já acenou" é separada da da onça-agente. A entrada leva à introdução do papel sem
recarregar a página, e a onça da introdução ainda acena depois da da entrada, mesmo a 360 px, onde a de 160 px, escondida só pelo
CSS, também é montada. Se o pedaço da onça não carregar, a casca fica sem ela, com as caixas no lugar, e o formulário continua.

A onça fica fora do primeiro carregamento (10.4), e o caminho da pinta, que as rosetas repetem, é
declarado uma vez, e não copiado em cada avatar.

**O cenário da onça da marca (D80 revista em 30/10/2026, às 21:45).** De 1024 px para cima, a onça da marca fica num canto de
sala de aula, desenhado chapado, sem contorno e sem degradê, dentro de uma `figure` `aria-hidden` de até 432 × 300 px, a
`CenaDaOnca`. A onça tem 240 px, um para um com o quadro do desenho, e é a mesma da `OncaDaMarca`, sem traço novo, na pose `acenando`.

- **O lugar**: a lousa fica ao lado da onça, nunca atrás nem diante dela. A onça pisa numa pilha de três livros deitados e fica de
  frente para quem chega. Há também um vaso com planta e um lápis deitado no chão. A sombra `onca-chao` da onça cai no livro de
  cima, e uma segunda, do mesmo token, fica no chão sob a pilha
- **A onça não ensina**: não segura, não aponta e não olha para a lousa. Nada vai na pata, nem giz, nem ponteiro, nem lápis.
  Também não entram óculos, capelo, roupa, crachá, mesa de professor nem a pose `apontando`
- **A lousa não tem texto**: só triângulo, círculo e linha ondulada em giz. Não entram letra, algarismo, sinal de conta, certo
  ou X, estrela, pinta da marca nem nada que lembre nota ou prêmio. O SVG não tem `<text>`, `<title>`, `<desc>`, `role` nem
  `aria-label`
- **As cores** são só classes `fill-*` e `stroke-*` de tokens que não invertem entre os temas, sem hex, sem `style` e sem
  opacidade:

  | Objeto | Token |
  |---|---|
  | Lousa | `verde-degrau` |
  | Giz | `white` |
  | Moldura, calha e vaso | `laranja-degrau` |
  | Livros | `roxo-degrau`, `turquesa-degrau` e `rosa-degrau` |
  | Páginas | `white`, só dentro da lombada |
  | Folhas | `lima-degrau` |
  | Lápis | `amarelo-degrau`, com a ponta em `white` |
  | Sombras | `onca-chao` |

  Não entram `grafite`, `noite`, `-texto`, `-claro` nem `sobre-cor`, porque invertem entre os temas. Os livros não repetem o trio
  dos agentes, laranja, azul e anil, nem verde, vermelho ou amarelo de estado, e nenhum leva nome ou ícone de matéria
- **Parado**: o cenário não tem `animation` nem `transition`, e não reage ao cursor, ao foco nem ao que se digita. O único
  movimento é o da onça, entrar e acenar uma vez, que some com `prefers-reduced-motion`. As marcas de giz ficam fora da caixa da
  pata que acena
- **O peso**: até 40 nós e 3 kB, sem filtro, degradê nem `clipPath`. Vai no pedaço Peças, no mesmo import tardio
- **A fronteira**: a `CenaDaOnca` só é importada pela `CascaPublica`, e de forma tardia. Ela entra na lista fechada de
  `avatar-so-nas-duas-pecas.test.ts`. No celular não há cenário: lá continua a `OncaDaMarca` de 88 px

### 9.8 Tom da interface

- **Frase curta, verbo na frente, sem ponto de exclamação e sem "Ops".** "Salvo em Criados."
  "Não foi possível salvar. Tente de novo em instantes."
- **O agente fala na primeira pessoa da função** e diz o que fez e o que espera: `Corrigi
  "Atividade de estequiometria" da turma 7ºA. O diagnóstico só chega aos alunos depois que você revisar os
  destaques e aprovar.` Nunca simula afeto ("senti sua falta") nem
  pressa ("só hoje") (D58, D59)
- **Botão diz o que acontece**, com o objeto: "Aprovar 32 correções", não "Confirmar"; "Exportar
  em PDF", não "OK"
- **Vazio convida:** "Nenhuma prova ainda. Peça uma ao Assistente de ensino ou abra a ferramenta
  Prova." (regra 50, item 5)
- **Aluno:** palavra de 11 anos, frase de até doze palavras, sem jargão, sem ironia. "O Tutor é um
  programa de computador. Ele pode errar. Seu professor vê como você usa."
- **Número, data e hora** no formato local; autonomia de agente em português comum ("faz e
  avisa", "prepara e espera você"), nunca "nível 2"

### 9.9 Os tokens, como entram no código

Os tokens moram na **9.10**: os dois blocos de lá são o `index.css`, e os testes de token leem aquela
seção. Aqui fica a regra que vale para toda classe de cor.

**Modificador de opacidade em cor não entra** (`bg-tinta/80`, `text-apoio/50`). Conferido no
Tailwind 4.3.3 do repositório: ele vira `color-mix()` nos dois ramos que o Tailwind gera, e
`color-mix()` só existe a partir do Chrome 111. No Chrome 109 do laboratório a declaração é
descartada: o hover não muda, e o fundo escurecido do diálogo simplesmente não aparece.

No lugar dele, troca-se por token em hex (os hovers já têm o deles) ou pelo `veu`, em hex de oito
dígitos, no fundo de diálogo. `estilos.test.ts` reprova a classe com modificador, o build para quando sobra
`color-mix(` ou `oklch(` no CSS (`downlevel-color.ts`), e o e2e reprova as duas no CSS servido.

### 9.10 Os tokens da D80

Os dois blocos abaixo são o `index.css` da X1. A tarefa 1.0 os copia para o código, e a partir
dela `estilos.test.ts` e `e2e/tokens.spec.ts` leem **esta** seção: nome ou valor diferente entre o
documento e o CSS reprova.

O primeiro é o tema claro: os 33 nomes de hoje, com valor novo onde a D80 mudou (`lateral`,
`linha`, `radius-caixa` e as duas sombras), mais os nomes novos. `static` faz o Tailwind emitir
todas as variáveis, e não só as que alguma classe usa: as peças leem a cor da família por
variável. `veu` e `onca-chao` são as únicas cores fora do hex de seis dígitos: são hex de oito, com a transparência no fim.

```css
@theme static {
  --color-*: initial;
  --color-white: #ffffff;
  --color-black: #000000;

  /* chão e estrutura */
  --color-fundo: #ffffff;
  --color-fundo-suave: #f7f7f7;
  --color-campo: #ffffff;
  --color-mesa: #f7f7f7;
  --color-borda: #e5e5e5;
  --color-borda-forte: #d7d7d7;
  --color-borda-campo: #8f8f8f;
  --color-apagado: #afafaf;
  --color-icone-papel: #efefef;
  --color-icone-linha: #d7d7d7;
  --color-foco: #146eaa;
  --color-veu: #00000059;
  --color-onca-chao: #afafaf4d;
  /* texto */
  --color-tinta: #0d0d0d;
  --color-apoio: #424242;
  --color-sutil: #5d5d5d;
  --color-sobre-cor: #0d0d0d;
  /* a decisão oficial */
  --color-grafite: #333333;
  --color-grafite-degrau: #0d0d0d;
  --color-sobre-grafite: #ffffff;
  /* as dez famílias: face, degrau, claro, borda e texto */
  --color-laranja: #e8732e;
  --color-laranja-degrau: #ba5c25;
  --color-laranja-claro: #fdebdd;
  --color-laranja-borda: #f5c0a1;
  --color-laranja-texto: #a85220;
  --color-azul: #1c9bef;
  --color-azul-degrau: #167cbf;
  --color-azul-claro: #dff1fd;
  --color-azul-borda: #99d2f8;
  --color-azul-texto: #146eaa;
  --color-verde: #2fbf5b;
  --color-verde-degrau: #269949;
  --color-verde-claro: #e2f6e8;
  --color-verde-borda: #a1e2b5;
  --color-verde-texto: #1f7c3b;
  --color-amarelo: #ffc31f;
  --color-amarelo-degrau: #e0a000;
  --color-amarelo-claro: #fff7e0;
  --color-amarelo-borda: #ffe49a;
  --color-amarelo-texto: #8c6b11;
  --color-vermelho: #f2545b;
  --color-vermelho-degrau: #c24349;
  --color-vermelho-claro: #fde7e8;
  --color-vermelho-borda: #f9b2b5;
  --color-vermelho-texto: #b84045;
  --color-roxo: #a56ef5;
  --color-roxo-degrau: #8458c4;
  --color-roxo-claro: #f2ebfe;
  --color-roxo-borda: #d6befa;
  --color-roxo-texto: #7d54ba;
  --color-turquesa: #1dbfae;
  --color-turquesa-degrau: #17998b;
  --color-turquesa-claro: #dff6f4;
  --color-turquesa-borda: #99e2db;
  --color-turquesa-texto: #137a6f;
  --color-anil: #6a85f7;
  --color-anil-degrau: #556ac6;
  --color-anil-claro: #eaeefe;
  --color-anil-borda: #bcc8fb;
  --color-anil-texto: #5165bc;
  --color-lima: #9acd2e;
  --color-lima-degrau: #7fb01c;
  --color-lima-claro: #f1f8e2;
  --color-lima-borda: #d2e8a1;
  --color-lima-texto: #59771b;
  --color-rosa: #f57cb5;
  --color-rosa-degrau: #c46391;
  --color-rosa-claro: #feedf5;
  --color-rosa-borda: #fac4de;
  --color-rosa-texto: #a25277;
  /* os nomes de antes da D80, que as telas ainda usam (9.1) */
  --color-superficie: #ffffff;
  --color-lateral: #ffffff;
  --color-linha: #e5e5e5;
  --color-realce: #ececec;
  --color-realce-suave: #f4f4f4;
  --color-creme: #f4f4f4;
  --color-papel: #f4f3f0;
  --color-inativo: #8f8f8f;
  --color-caramelo: #e8732e;
  --color-caramelo-claro: #ee8747;
  --color-caramelo-fundo: #d4651f;
  --color-caramelo-texto: #b4520f;
  --color-caramelo-noite: #f2a25b;
  --color-noite: #0d0d0d;
  --color-noite-alto: #2f2f2f;
  --color-noite-baixo: #000000;
  /* estado: fundo e texto */
  --color-pendente-cx: #fdf0e8;
  --color-pendente: #8a3e0c;
  --color-ok-cx: #e9f5ee;
  --color-ok: #0b6b47;
  --color-erro-cx: #fdecec;
  --color-erro: #b42318;
  --color-info-cx: #f4f4f4;
  --color-info: #0d0d0d;
  --color-ia-cx: #f0f0f0;
  --color-ia: #424242;

  --font-corpo: ui-sans-serif, -apple-system, system-ui, 'Segoe UI', Helvetica, Arial, sans-serif;
  --font-titulo: ui-sans-serif, -apple-system, system-ui, 'Segoe UI', Helvetica, Arial, sans-serif;

  --radius-selo: 8px;
  --radius-linha: 10px;
  --radius-controle: 12px;
  --radius-botao: 12px;
  --radius-cartao: 16px;
  --radius-caixa: 16px;

  /* nenhuma sombra com desfoque: anel de 2 px e degrau sólido de 4 px */
  --shadow-caixa: 0 0 0 2px var(--color-borda);
  --shadow-flutua: 0 0 0 2px var(--color-borda), 0 4px 0 0 var(--color-borda);

  --t-toque: 100ms;
  --t-estado: 150ms;
  --t-gesto: 260ms;
  --t-entrada: 420ms;
  --curva-estado: cubic-bezier(0.2, 0, 0, 1);
  --curva-entrada: cubic-bezier(0.22, 1, 0.36, 1);
}
```

O segundo é o tema escuro: os mesmos nomes de cor, menos `white` e `black`. Fica **fora de
camada**, para vencer o `@layer theme` do Tailwind, e vale quando o `<html>` leva
`data-tema="escuro"` (11.1). As sombras leem `--color-borda` e mudam junto. A variante `dark:`
continua sem uso: nenhuma tela escreve cor por tema.

```css
:root[data-tema='escuro'] {
  color-scheme: dark;
  --color-white: #ffffff;
  --color-black: #000000;
  /* chão e estrutura */
  --color-fundo: #131f24;
  --color-fundo-suave: #202f36;
  --color-campo: #202f36;
  --color-mesa: #0e181c;
  --color-borda: #37464f;
  --color-borda-forte: #52656d;
  --color-borda-campo: #6b7f88;
  --color-apagado: #52656d;
  --color-icone-papel: #37464f;
  --color-icone-linha: #52656d;
  --color-foco: #60b9f4;
  --color-veu: #00000099;
  --color-onca-chao: #00000059;
  /* texto */
  --color-tinta: #f1f7fb;
  --color-apoio: #dce6ec;
  --color-sutil: #8fa3ad;
  --color-sobre-cor: #131f24;
  /* a decisão oficial */
  --color-grafite: #f1f7fb;
  --color-grafite-degrau: #8fa3ad;
  --color-sobre-grafite: #131f24;
  /* as dez famílias: face, degrau, claro, borda e texto */
  --color-laranja: #eb8447;
  --color-laranja-degrau: #ba5c25;
  --color-laranja-claro: #352c26;
  --color-laranja-borda: #734528;
  --color-laranja-texto: #ef9d6d;
  --color-azul: #37a7f1;
  --color-azul-degrau: #167cbf;
  --color-azul-claro: #143344;
  --color-azul-borda: #17577f;
  --color-azul-texto: #60b9f4;
  --color-verde: #48c76f;
  --color-verde-degrau: #269949;
  --color-verde-claro: #17392d;
  --color-verde-borda: #20673d;
  --color-verde-texto: #6dd28c;
  --color-amarelo: #ffc31f;
  --color-amarelo-degrau: #e0a000;
  --color-amarelo-claro: #393923;
  --color-amarelo-borda: #7d6922;
  --color-amarelo-texto: #ffd562;
  --color-vermelho: #f4696f;
  --color-vermelho-degrau: #c24349;
  --color-vermelho-claro: #37272d;
  --color-vermelho-borda: #77373d;
  --color-vermelho-texto: #f6878c;
  --color-roxo: #b07ff6;
  --color-roxo-degrau: #8458c4;
  --color-roxo-claro: #2a2c45;
  --color-roxo-borda: #554382;
  --color-roxo-texto: #c09af8;
  --color-turquesa: #38c7b8;
  --color-turquesa-degrau: #17998b;
  --color-turquesa-claro: #15393a;
  --color-turquesa-borda: #186762;
  --color-turquesa-texto: #61d2c6;
  --color-anil: #7c94f8;
  --color-anil-degrau: #556ac6;
  --color-anil-claro: #212f46;
  --color-anil-borda: #3a4d83;
  --color-anil-texto: #97aaf9;
  --color-lima: #9acd2e;
  --color-lima-degrau: #7fb01c;
  --color-lima-claro: #293b26;
  --color-lima-borda: #506d28;
  --color-lima-texto: #b8dc6d;
  --color-rosa: #f68cbe;
  --color-rosa-degrau: #c46391;
  --color-rosa-claro: #372e3b;
  --color-rosa-borda: #794965;
  --color-rosa-texto: #f8a3cb;
  /* os nomes de antes da D80, que as telas ainda usam (9.1) */
  --color-superficie: #131f24;
  --color-lateral: #131f24;
  --color-linha: #37464f;
  --color-realce: #202f36;
  --color-realce-suave: #202f36;
  --color-creme: #202f36;
  --color-papel: #202f36;
  --color-inativo: #52656d;
  --color-caramelo: #eb8447;
  --color-caramelo-claro: #ef9d6d;
  --color-caramelo-fundo: #d4651f;
  --color-caramelo-texto: #ef9d6d;
  --color-caramelo-noite: #f2a25b;
  --color-noite: #f1f7fb;
  --color-noite-alto: #dce6ec;
  --color-noite-baixo: #ffffff;
  /* estado: fundo e texto */
  --color-pendente-cx: #352c26;
  --color-pendente: #ef9d6d;
  --color-ok-cx: #17392d;
  --color-ok: #6dd28c;
  --color-erro-cx: #37272d;
  --color-erro: #f6878c;
  --color-info-cx: #202f36;
  --color-info: #f1f7fb;
  --color-ia-cx: #202f36;
  --color-ia: #dce6ec;
}
```

---

## 10. Peças

### 10.1 As peças são nossas

**O produto não usa Radix, shadcn nem catálogo de terceiro** (revê a direção de setembro, que
mandava vestir peças do 21st.dev). As dependências da web continuam sendo React, TanStack Query,
`wouter`, `lucide-react` e `qrcode-generator`: não entram `@radix-ui/*`,
`class-variance-authority`, `clsx`, `tailwind-merge` nem `tw-animate-css`. O mockup usa todas, e
por isso é referência de desenho, não de código. O primeiro carregamento tem teto (10.4), o
laboratório tem Chrome 109, e o produto já tem diálogo, menu e abas feitos à mão, com teste de
teclado.

1. **Teclado, foco e ARIA são nossos.** Cada peça declara o padrão que segue, e o teste o percorre:
   diálogo modal (foco preso, Esc, foco devolvido a quem abriu), menu, abas, grupo de rádio,
   interruptor e campo nativo. O que o mockup deixou de fora (Home e End, o `tabpanel`, o papel de
   grade na tabela) a peça do produto tem
2. **Um anel de foco só**: contorno de 3 px em `foco`, com 2 px de afastamento, em tudo o que
   recebe foco pelo teclado, nos dois temas. No campo de texto o afastamento é zero; na linha de
   tabela e no item da barra de baixo (que encosta no pé e nas laterais da janela) o anel vai por dentro. Nenhuma peça apaga o contorno sem passá-lo à moldura, nem depende de `:has()` para
   mostrá-lo: onde a moldura é maior que o campo (a opção de marcar, o formulário da ferramenta e a caixa de conversa do
   Tutor e do Assistente), o anel é da moldura, por `focus-within`, colado à borda, e o campo de dentro não desenha o seu
   (correção `2026-10-29-contorno-do-campo-de-conversa`). A única exceção é a face `noite` no escuro, onde ela é clara e o `foco` dá 1,99:1: ali o
   anel é o `sobre-grafite`, o texto da própria face (e volta ao `foco` dentro de peça com chão próprio)
3. **Os quatro estados** (regra 50, item 5). O mockup não fala com servidor e não desenha
   carregando nem erro: valem os três de `components/states/`, e botão que dispara pedido não
   aceita o segundo clique
4. **Teste de componente por peça** (jsdom e testing-library): estados, nome acessível e teclado.
   E a **galeria** (`/galeria`) mostra cada peça com todos os estados, nos dois temas, e passa pelo
   axe nos projetos `chromebook` e `celular`
5. **Só token.** Nenhuma cor fora da 9.10, nenhum modificador de opacidade, nenhuma variante `dark:`
6. **Nada só no hover** (regra 50, item 2a): o que aparece ao passar o mouse aparece também no foco
   e fica sempre à vista no toque
7. **Peça revestida não muda de props.** A X1 troca o desenho por dentro, e a tela que a usa não é
   tocada: é o que deixa a pele entrar por baixo das telas

### 10.2 O catálogo das peças da X1

**R** é peça que já existe e é revestida, sem mudar props; **N** é peça nova, uma por arquivo, com
teste de componente. As medidas vêm do inventário do mockup; "(produto)" marca um desvio da 9.1.

**Ação**

| Peça | Desenho | Estados e teclado |
|---|---|---|
| `Button` (R) | Canto 12, rótulo em `t-rotulo` numa linha, glifo de 20 px à esquerda. `principal`: face de 44 px. `compacto`: face de 36 px (44 abaixo de 768), letra de 14 | Hover troca a face; apertado desce o degrau, também no toque; desligado sem degrau, face `borda`, texto `apoio` |
| `Toggle` (N) | Pílula com face de 40 px (44 abaixo de 768), borda 2, 15 px em 700. Escolhido em `azul-claro`, `azul-borda`, `azul-texto` | `aria-pressed`. É filtro e sugestão, não aba |
| `Menu` (R) | Caixa flutuante de canto 16, borda 2 e degrau 4 (a `shadow-flutua`), com a largura do `floating.ts`: 320 px, ou a janela menos as duas margens (produto: o mínimo de 224 px do mockup não entra, o menu de ferramenta e o de turma precisam dos 320). Item de 44 px, canto 10, 15 px em 500, glifo de 18 em `sutil` | Realçado em `fundo-suave`, perigoso em `vermelho-texto`. Desligado em `sutil`, sem realce, com `aria-disabled` (produto: a cor sozinha não o diria). Teclado de `menu-keyboard.ts`; o Esc fecha só o menu, também dentro de um `Dialog` ou do `Sheet` |

Os seis desenhos do botão, e nenhum outro (RF5 da X1):

| Variante | Face | Degrau | Texto | Hover | Para |
|---|---|---|---|---|---|
| `primario` | `laranja` | `laranja-degrau` | `sobre-cor` | `caramelo-claro` | **A** ação de criar e pedir. No máximo um por tela |
| `oficial` | `grafite` | `grafite-degrau` | `sobre-grafite` | `noite-alto` | **Só decisão oficial**: aprovar, publicar, confirmar |
| `secundario` | `fundo`, borda `borda` | `borda` | `apoio` | `fundo-suave` | A alternativa, e as duas opções de uma escolha de peso igual |
| `discreto` | transparente | não tem | `azul-texto` | `fundo-suave` | Ação de linha, de barra, de cartão |
| `perigo` | `fundo`, borda `vermelho-borda` | `vermelho-borda` | `vermelho-texto` | `fundo-suave` | Recusar, excluir, revogar |
| `perigo` cheio | `vermelho` | `vermelho-degrau` | `sobre-cor` | não muda | Só o botão que confirma, dentro do diálogo |

A face e o degrau do `oficial` não são os de nenhuma outra variante, nos dois temas, e um teste
prova isso (RF6 da X1).

**Conter e listar**

| Peça | Desenho | Estados e teclado |
|---|---|---|
| `Card` (R) | Canto 16, borda 2, face `fundo`, 16 px por dentro (20 a partir de 768). De leitura, sem degrau. A cor de família vai no ladrilho e no selo de dentro, nunca no fundo inteiro | Clicável: degrau, hover `fundo-suave`. Selecionado: `azul-claro` com `azul-borda` |
| `ListItem` (N) | A linha inteira clicável: mínimo de 64 px. Título em `t-cartao`, numa linha com reticências (o `title` guarda o texto inteiro; o título fixo e curto, que não pode sair cortado a 360 px, pede `tituloEmDuasLinhas` e quebra em até duas; o fato que se lê inteiro, como o aviso do sino, pede `tituloInteiro` e quebra em quantas linhas precisar); embaixo, `t-apoio`; no fim, chevron de 20 em `apagado`, decoração. O fio de 2 px entre uma linha e a de cima é de quem junta as linhas, com `divide-y-2 divide-borda` na moldura (produto): a linha sozinha não sabe se é a primeira | Link, botão ou só leitura (sem foco e sem chevron). Hover `fundo-suave`; o anel de foco por dentro (−3 px) |
| `Table` (R) | Moldura de canto 16. Cabeçalho de 44 px em `t-selo`; linha de 64 px, 15 px em 500. Abaixo de 768 px cada linha vira um cartão | Linha ativa em `azul-claro`. Linha que abre: inteira, por Enter e espaço. Não ordena |
| `Tabs` (R) | Linha de 44 px (produto: as abas de página do mockup, que levam o número; a de 48 px é a do mockup solta) sobre um fio de 2 px. Rótulo em `t-rotulo`, `sutil`; a ativa em `azul-texto`, com sublinhado de 3 px em `azul`. **Até três** | Teclado de `tabs-keyboard.ts`; `aria-selected` e `aria-controls` |
| `Page` (R) | A moldura de toda tela, com o título e as larguras (11.2) | A linha de apoio (`descricao`) aceita um elemento, e não só texto: Eu do aluno põe nela o carregando. O título de seção (`SectionHeader`) que recebe a referência dele (`refDoTitulo`) aceita foco por código, sem virar parada do Tab: é para onde o foco vai quando o controle que o tinha sai da tela |
| Os três de `states/` (R) | Caixa de 2 px, título em `t-secao` e uma ação. O vazio tracejado (`borda-campo`) centraliza; o vazio de lista continua à esquerda (produto: ele mora dentro de lista e de cartão, e a tela é que recompõe). A onça só entra quando a tela a passa em `ilustracao` (9.7); a peça não a importa | Carregando é texto parado em `status`, sem pulso; o erro tem `alert` só na mensagem, e o botão e o "Tentando de novo…" ficam fora dele. O erro diz a mensagem do catálogo pelo código, ou a que a tela passa em `mensagem` quando a leitura que caiu é uma das várias dela |

**Marcar e informar**

| Peça | Desenho | Estados e teclado |
|---|---|---|
| `IconTile` (N) | Quadrado de canto 12, fundo no `claro` da família, ícone a 72% do lado, com o `texto` da família como cor do `lucide` (`currentColor`). Seis tamanhos: 32, 36 (a caixa do ícone na lateral), 40, 44, 48 e 56 px | `role="img"` com rótulo; sem ele, `aria-hidden` |
| `StatusBadge`, o selo (R) | 24 px de altura, canto 8, `t-selo`, glifo de 16. Neutro: `fundo-suave` com `apoio`. De família: `claro` com `texto`. As famílias de hoje (`pendente`, `ok`, `erro`, `info`) continuam | Sempre com texto ou glifo |
| `CountBadge` (N) | Pílula na face da família, texto `sobre-cor` em 700, tabular, de 24 px (produto: um tamanho só) | O que ele conta é texto escondido depois do número (produto: não `role="img"`, para a aba e a linha lerem o mesmo texto). Sem item, não aparece, e não pisca |
| `Alert` (N) | Canto 12, borda 2 na `borda` da família, fundo `claro`, sem degrau. Glifo num círculo de 28, uma forma por tom. Título em `t-cartao`; corpo em 15 / 21 px, `tinta`. Informação azul, atenção amarelo, erro vermelho, certo verde | `role="alert"` só no erro, e só no texto dele (a ação fica fora). Os outros três tons não têm papel vivo (produto: o `status` do mockup em texto parado é ruído). Não fecha |
| `Banner` (R) | O aviso permanente, que não fecha (D8), na família `info` | `role="note"`. Não tem botão |
| `ProgressBar` (R) | Trilho em `ia-cx` (produto), de 12 px e ponta redonda, com o enchimento em `sutil`: a mesma cor nos dois, vazia ou cheia. O texto ("2 de 8") vai fora, e quebra de linha dentro do cartão quando não cabe, a 360 px também. Só mede o que tem fim | Só desenho, `aria-hidden` (produto): o valor está escrito ao lado, e `role="progressbar"` o diria duas vezes. Barra de acerto é neutra |
| `StatCard` (R) | O valor em `t-numero`, o rótulo em `t-selo`, `sutil` | Sem variação "boa" ou "ruim" em cor |
| As de `components/ui/ai/` (R) | O avatar da 9.7; o nome da função em 15 px e 700; o selo "IA" neutro; o chip de página, pílula de 28 px com borda de 2 px e sem degrau (corre dentro da linha de texto); o chip "da web", com a borda tracejada, que **nasce com a busca na web (F9, D68)**: hoje nenhuma citação vem da web, e a peça não desenha o que não tem dado; a linha de quem aprovou, em `ok`. As duas opções da `ChoicePrompt` são uma constante só: borda de 2 px e degrau `borda`, nenhuma na face do primário nem na do oficial. A `PromptInput` mede o texto de exemplo, quando vazia, num espelho fora do campo (o campo em uso nunca é escrito, e o desfazer do navegador fica inteiro), para ele aparecer inteiro a 360 px. O "Tentar de novo" do `QueueAlert` é `secundario`: é uma tentativa dentro da conversa, que não decide nada e convive com o primário da caixa de pedido; o `ErrorState` de página, que é a única ação da tela, usa o primário laranja | O chip abre por clique e por teclado |

**Formulário**

| Peça | Desenho | Estados e teclado |
|---|---|---|
| `FormField`, `PasswordInput`, `Textarea`, `Select` (R) | 48 px (o longo, no mínimo 96), canto 12, borda 2 em `borda-campo` (produto), fundo `campo`, 17 px em 500. Rótulo de 15 px em 700; dica em `t-apoio` | Foco: o anel, colado à borda (produto). Inválido: borda e mensagem em `vermelho-texto`, com ícone ao lado do texto; a mensagem é descrição do campo (`aria-describedby`), sem `role="alert"` (produto: o aviso do envio já é uma região própria, e o campo o lê ao receber o foco). Desligado: `fundo-suave` com texto `apoio`. `Textarea` com `contadorAnunciado`: o contador vira região `aria-live="polite"` e é anunciado quando a pessoa para de digitar (o painel da aula, F2b 7.0, com limite de 500) |
| `SearchInput` (N) | 44 px, letra de 16, lupa de 20 à esquerda | O rótulo é só para leitor de tela |
| `SeletorDeHabilidades` (N, `components/habilidades/`) | Um grupo dentro da linha: o `SearchInput` de filtro, "N de M escolhidas" e a lista de caixas de marcar (código e descrição), até 50 linhas com "Mostrando 50 de N". Alvo de 44 px por linha | Foco no filtro ao abrir; Esc fecha só o seletor; a sexta caixa fica desligada com o aviso "Tire uma para escolher outra"; carregando, erro com "Tentar de novo", sem resultado e sem componente têm texto próprio |
| `SchemaForm` e `PedidoRecolhido` (R, `components/ui/ai/`) | O formulário de ferramenta, pela descrição (1.2). Números em sequência dividem a linha a partir de 640 px. `PedidoRecolhido` é o pedido numa linha, com "Gerando…" ou "Editar os campos" e o resultado embaixo; o formulário da Rubrica usa a mesma peça | O foco vai à linha recolhida ao gerar e volta ao título ao editar. "Gerando…" em `role="status"` |
| `OptionCard` (N) | Um `<label>` com o `<input>` de verdade: degrau, canto 12, mínimo de 64 px. Texto em `t-cartao`; à direita, um círculo de 24 com o visto. Marcada em `azul-claro`, `azul-borda`, `azul-texto`. Desligada: `borda`, `fundo-suave`, texto `apoio` (4,5:1), sem degrau; o círculo, marcado ou não, sem cor de ação (o visto fica, em `apoio`) | Teclado nativo. Quem usa põe o `fieldset` e a `legend` |
| `Switch` (N) | Trilho de 52 × 32 px, com alvo de toque de 44 px de altura abaixo de 768. Desligado: `borda`, com borda `borda-campo` (produto). Ligado: `azul`, com borda `azul-degrau`. Bolinha de 24 em `fundo` (produto). Fora de uso: `fundo-suave` com borda `borda` e bolinha `borda-campo`, sem opacidade (produto); a posição da bolinha continua dizendo o estado | `role="switch"`. Muda na hora |
| `SegmentedControl` (N) | Grupo de 44 px, borda 2, canto 12. A opção ativa em `azul-claro`, `azul-borda`, `azul-texto`. Até quatro; com quatro rótulos longos, `emDuasColunasNoCelular` põe as opções duas por linha abaixo de 768 px (o filtro "Estado" de Registros › IA). Troca o jeito de ver; não é aba | `radiogroup`, com as setas, Home e End |
| `DaySelector` (N) | Um dia entre cinco e sete, numa linha só e sem rolar a 360 px (328 px ÷ 7 dias, perto de 46 px cada). Alvo de 44 px de altura (`min-h-14`), borda 2 e canto 12, nos tokens do `SegmentedControl`: o dia ativo em `azul-claro`, `azul-borda`, `azul-texto`. O rótulo tem três letras ("Seg") com o dia do mês embaixo; o dia de hoje leva "hoje" escrito no botão, e a cor não é a única pista. O nome acessível é o inteiro ("Terça, 10 de novembro"). Existe porque o `SegmentedControl` vai até quatro opções e a semana tem de cinco a sete (a Semana do professor, 1.8) | `radiogroup` com uma parada só no Tab (o dia marcado). As quatro setas, Home e End escolhem e levam o foco junto, como num rádio nativo |
| `ThemePreference` (N) | O `SegmentedControl` Sistema · Claro · Escuro, em "Sua conta" | Só a escolha explícita grava; voltar a Sistema apaga a chave. Sem armazenamento, vale o sistema, calado |
| `TextSize` (N) | `components/settings/TextSize` (numa pasta própria: `components/` já está no teto de 25 arquivos de produção). Três `OptionCard` de rádio (Padrão · Grande · Maior) num `fieldset` "Tamanho da letra", e a prévia "Assim fica a minha letra." no tamanho de agora. Em Eu › Ajustes, com a `ThemePreference` | Setas trocam a escolha, uma parada de Tab. Só a escolha grava; Padrão apaga a chave. Sem armazenamento, vale na sessão, calado |

**Sobrepor**

| Peça | Desenho | Estados e teclado |
|---|---|---|
| `Dialog` (R) | Sobre o `veu`. Caixa centrada de até 520 px, canto 16, borda 2 e degrau 4 (o anel e o degrau são a `shadow-flutua`). Título em `t-secao`, **sem altura mínima de 64 px** (produto: o diálogo de um campo e dois botões precisa caber nos 640 px de um celular baixo, A72). Miolo com 24 px (20 abaixo de 640), e a caixa rola por dentro; rodapé com os botões à direita. **Sem "X" no cabeçalho** (produto: ele seria o primeiro controle do Tab, e todo diálogo já tem "Cancelar" ou "Fechar") | O `veu` vale para todo `<dialog>` modal, e por isso a gaveta da casca (13.0) já o herda a partir da 7.0: não é decisão dela. Ao abrir, o foco vai ao primeiro campo ou ao primeiro botão do rodapé; na confirmação, ao texto. O Tab e o Shift+Tab não saem da caixa; o Esc fecha; ao fechar, o foco volta a quem abriu, ou ao `focoDeReserva` quando esse saiu da página |
| `ConfirmDialog`, `dialogs.tsx` (R) | A caixa do `Dialog` (produto: 520 px, e não os 460 do mockup: uma largura só para todo diálogo). **Dois botões do mesmo tamanho**, em duas colunas iguais a partir de 640 px e empilhados abaixo, com o `secundario` primeiro (à esquerda, ou em cima) e o que confirma depois, em `oficial` ou em `perigo` cheio. Aceita um `rodape` da área (na Operação, o aviso de inatividade, que fora da caixa modal ficaria inerte). O `perigo` cheio só vive dentro de uma confirmação, e a lista é fechada: a `ConfirmDialog`, a `DangerConfirmDialog` de `dialogs.tsx` e o `DialogoDeDecisao` dos pedidos de nome, mais a definição do botão e a galeria, que mostra o desenho. `components/perigo-cheio.test.ts` a guarda: um uso novo reprova. A `DangerConfirmDialog` mantém os botões à direita, com a largura do rótulo e a mesma altura (produto) | O que vai acontecer está escrito antes dos botões (regra 50, item 8). O foco começa no texto, e nenhum botão o recebe ao abrir |
| `ReauthDialog` (R) | O diálogo da sessão vencida, na mesma caixa e com os campos da pele (borda 2 em `borda-campo`, fundo `campo`). O véu dele é o forte, preto a 75% nos dois temas, e não o `veu` (produto: a tela de quem saiu tem de sumir) | Funciona com outro diálogo aberto por baixo |
| `Sheet` (N) | A partir de 768 px, entra pela direita com 480 px e a altura da janela. Abaixo, folha de baixo de até 88% da altura, com canto de 20 em cima e a área segura do aparelho no pé. Cabeçalho de 64 px, com o título em `t-secao` e o "Fechar" de 44 px; rodapé opcional com os botões à direita. Não anima largura nem altura | Diálogo modal: o Tab não sai, e o foco entra no miolo, e não no "Fechar" (produto: quem abre quer ler). Fecha com o "Fechar" e com o Esc, e só com eles: o toque fora não fecha (produto: apagaria o que foi digitado). Ao fechar, o foco volta a quem abriu, ou ao `focoDeReserva` |

O que o mockup tem e a X1 não traz nasce com a tela que usa (X2 a X4).

### 10.3 O que é proibido

Não é questão de gosto: cada linha bate em regra ou em lei. Vale para peça nossa, para o que o
mockup desenhou e para o que qualquer catálogo oferecer.

| O que não entra | Por quê |
|---|---|
| Sequência de dias, pontos, vidas, placar, pódio, tabela de classificação, recompensa variável | D59 e Decreto 12.880, arts. 9º e 10; regra 50, item 9 (ranking de aluno); D64 (ranking de professor); D80, item 7 |
| Comemoração de nota, de acerto ou de tempo de uso | D59. A única comemoração é a da entrega, uma vez (9.5) |
| Contagem regressiva, "só hoje", adesivo de novidade, notificação insistente | D59: urgência fabricada |
| Seletor de humor ou de emoção, histórico de comportamento | Regra 70, item 7, e D57: o produto não infere nem registra estado emocional |
| Avatar de IA com rosto de gente, foto ou nome de gente; mascote com nome próprio ou que diz que sente; "orbe" que pulsa como presença viva. A cabeça da onça é animal, e entra (9.7) | D58 e Decreto 12.880, art. 11: o agente não se passa por pessoa nem simula vínculo (9.7) |
| Verde para "melhorou" e vermelho para "piorou" | Cor é categoria, nunca julgamento (9.1) |
| Letreiro correndo, rolagem infinita, carrossel que anda sozinho | D59: conteúdo que começa sozinho |
| Fundo de shader, globo 3D, brilho de borda animado, vidro fosco, sombra borrada | Regra 50, item 1: custa quadro no Chromebook |
| Peça de catálogo de terceiro, segunda biblioteca de ícones, biblioteca de animação | 10.1 |

### 10.4 Orçamento

O limite é **150 kB de JS (brotli) no primeiro carregamento**: a entrada e os pedaços que ela
importa estaticamente, medidos no build de verdade (`apps/web/chunk-names.test.ts`). Hoje são
perto de 127 kB, e o teto **não sobe** com a pele (RF22 da X1).

| Pedaço | O que carrega | Quando |
|---|---|---|
| Entrada | React, TanStack Query, roteador, as páginas públicas, a casca, o tema e os ícones de lugar (até 4 kB em brotli, somados) | Sempre |
| Área do papel | As rotas da área e as telas dela, cada tela num pedaço de até 30 kB | Depois da guarda de papel |
| Peças | As peças novas, as de `components/ui/ai/` e a onça (o teto do pedaço sobe de 26 para até 40 kB) | Na primeira tela que usa |
| Galeria | Todas as peças, nos dois temas | Só com a variável do build ligada |

- **A casca mora na entrada**, e por isso não importa de forma estática peça de fora dela: nem a onça, nem peça de
  `components/ui/ai/`. A única exceção é a onça da marca da casca pública, com o cenário dela (9.7, 11.3), que entra por import tardio
  (`React.lazy`), com a caixa reservada e um `fallback` vazio, e cai no pedaço Peças que já existe, sem pedaço novo nem
  teto maior
- **A área de um papel não baixa ícone nem peça de outro**
- **Nenhuma fonte.** Nenhuma imagem decorativa acima de 30 KB; ilustração é SVG

---

## 11. A casca e os tipos de página

### 11.1 A casca da escola

Uma só para coordenação, professor e aluno. A lateral do professor, como fica na X3 (tarefa 2.0; o lugar Criados entrou com a tela dele, na 5.0):

```
┌──────────────────────────┬────────────────────────────────────────────────────┐
│ ◉ Turmma               ⇤ │ Turmas                   (o título, que é o h1)    │
│ [ CA  Colégio Aurora ⇅ ] │                                                    │
│                          │                                                    │
│ ▣ INÍCIO                 │   conteúdo, na coluna do tipo de página (9.3),     │
│ ▣ TURMAS                 │   dentro da moldura de 1200 px                     │
│ ▣ FERRAMENTAS            │                                                    │
│ ▣ CRIADOS                │                                                    │
│ ──────────────────────── │                                                    │
│ [ ✎ NOVA CONVERSA      ] │                                                    │
│ Hoje                     │                                                    │
│  Prova de estequiometr…  │                                                    │
│ Ontem                    │                                                    │
│  Plano de aula · 1º B    │                                                    │
│ ──────────────────────── │                                                    │
│ (CS) Camila Souza        │                                                    │
│ ⇥ Sair                   │                                                    │
└──────────────────────────┴────────────────────────────────────────────────────┘
  lateral · 256 px · `fundo`, borda de 2 px       conteúdo · `fundo`
```

- **A lateral** tem 256 px, face `fundo` e borda direita de 2 px. No topo, a marca e o botão de
  recolher; embaixo, o **seletor de escola**, para quem tem mais de uma (regra 50, item 13; P30):
  um cartão com degrau, com a escola, a rede e o papel. Sigla e turno não existem no modelo, e o
  número de turmas seria dado da outra escola (Tech Spec da A1, seção 11). **Com o 503 que pede para esperar** (54.0; a espera é genérica para o `INDISPONIVEL_TENTE_DE_NOVO` da troca, e não é o Redis de fila, que a troca pelo token não toca), a troca
  espera o `Retry-After` uma vez (até 10 s) com a lista aberta: a linha escolhida diz "Abrindo …", a escola de agora segue
  marcada, e "Tentando de novo em instantes" aparece em `role="status"`, com a contagem em `aria-hidden`; o segundo 503 mostra o
  `ErrorState` dentro da lateral, o foco continua na linha, e "Tentar de novo" repete a troca. O aviso e a falha ficam logo abaixo do
  botão da escola, antes da lista: a lateral rola, e abaixo da lista aberta eles saíam da vista
- **Os lugares** são links de 52 px, canto 12 e borda 2: o ícone ilustrado de 32 px numa caixa de
  36, e o rótulo em `t-rotulo`. **Aceso** tem borda `azul-borda`, fundo `azul-claro`, texto
  `azul-texto` e `aria-current`; apagado tem texto `sutil`, e `fundo-suave` com `tinta` no hover
- **O trilho** tem 88 px e só os ícones, cada um com nome acessível e dica. A lateral recolhe para
  ele por escolha, que o navegador lembra, e **não anima a largura**; em Turmas, a do professor já começa recolhida (abaixo). Ele não rola, e a pilha inteira cabe em 600 px de
  altura, com 8 px entre os blocos. No do professor há, além dos lugares, **Conversas**, que leva a `/professor/conversas`
- **As conversas do professor** (chat-e-ferramentas-professor, 6.0) ficam abaixo dos lugares, na lateral aberta e na gaveta:
  "Nova conversa", que leva ao Início, e a lista das conversas da escola ativa, da mensagem mais nova para a mais antiga, em
  "Hoje", "Ontem", "Últimos 7 dias" (até o sétimo dia antes de hoje) e "Mais antigas", pelo calendário de `America/Sao_Paulo`;
  grupo vazio não aparece. Cada linha é o título numa linha só, com reticências, e a de ano encerrado traz o ano por escrito; a
  aberta tem `aria-current`. A lista **rola por dentro** e tem altura mínima para "Nova conversa" e duas linhas: o "Sair" não sai do
  pé, e a página não rola por causa dela. Vêm 30 por vez, e as seguintes só pelo botão **"Mostrar mais conversas"**, nunca ao rolar (D59): o
  foco vai à primeira que chegou, e, se a leitura falha, as que vieram ficam e "Tentar de novo" toma o lugar do botão.
  Estados: "Carregando as conversas…", "Suas conversas com o Assistente aparecem aqui" e "Não foi possível carregar as
  conversas." com "Tentar de novo". Ela **só é lida quando está à vista** (a gaveta fechada e o trilho não a leem). A mesma
  lista, com a mesma leitura, é a tela **`/professor/conversas`** ("Conversas"), e é relida depois de um pedido aceito, de uma
  resposta, de renomear e de apagar. A coordenação e o aluno não a têm. **A lateral aberta mostra os títulos**, também com a
  tela projetada, e o título pode trazer o que a professora escreveu, nome de aluno inclusive: **recolher a lateral os
  esconde** (o trilho não lê a lista), e "Renomear" é a saída para o título que não deve aparecer
- **Em Turmas, a lateral do professor começa recolhida** (chat-e-ferramentas-professor, 16.0), porque é a tela que se projeta: a
  partir de 1024 px, na lista de turmas e dentro de uma turma, seja qual for a escolha guardada, também por endereço digitado
  e ao recarregar. Nenhum título é desenhado nem lido. "Abrir a lateral" a abre, e ela fica aberta até a professora sair de Turmas;
  abrir ou recolher ali **não muda a escolha guardada**, que volta a valer nas outras telas, e na volta a Turmas ela começa recolhida
  outra vez. O foco que estava num lugar da navegação vai ao mesmo lugar do trilho, e ao contrário na saída. Nas outras telas,
  quem recolhe antes de projetar é ela, e o passo 4 da introdução diz isso: "A lateral mostra os títulos das suas conversas: em
  Turmas ela começa recolhida, e nas outras telas recolha antes de projetar."
- **Em Turmas com o trilho, o topo diz a escola ativa** (chat-e-ferramentas-professor, 18.0; regra 50, item 13; D87): o nome dela, em
  `t-apoio` negrito, à esquerda na fileira do sino, numa linha só, com reticências. Vale a partir de 768 px, para toda professora, com uma
  escola ou mais. É texto, e não botão: quem troca de escola abre a lateral. Com a lateral aberta ele sai, porque o seletor já o
  diz, e abaixo de 768 px a escola continua na barra de topo
- **O pé** tem a pessoa (as iniciais, o nome e o papel), os links dela, a `ThemePreference` e o **Sair**,
  que fica à vista no pé da lateral, no trilho e na barra de topo do celular, a um clique e do
  tamanho dos vizinhos (D59; RF15 da X1). **Na lateral e na gaveta do professor, fixo fica só o "Sair"**: a pessoa, os links
  e a Aparência vêm depois da lista de conversas, no que rola, para a lista caber no Chromebook. Em janela alta aparecem no
  mesmo lugar de antes; abaixo de 1024 px de altura começam depois da dobra, com o bloco inteiro, nunca cortado ao meio
  (chat-e-ferramentas-professor, 6.0)
- **O tema** é escrito no `<html>` (`data-tema`) por um script em linha, antes de o CSS pintar. No
  navegador ficam só três chaves, `educa.aparencia`, `educa.lateral-recolhida` e `educa.letra`, sem identificador
  (regra 50, item 7)

**Responsivo** (D51), com uma navegação por vez na página:

| Largura | Casca |
|---|---|
| ≥ 1024 px (o Chromebook de 1366 × 768 cai aqui) | Lateral aberta de 256 px; recolhe para o trilho por escolha, e a do professor começa recolhida em Turmas |
| 768 a 1023 px | O trilho de 88 px |
| < 768 px, a partir de 360 px | Barra de topo de 56 px, com a pinta, a escola, o botão do menu e o **Sair**. Papel com até quatro itens tem a **barra de baixo**, fixa, de 68 px mais a área segura; o resto (escola, conta) abre na gaveta. Com mais de quatro, os itens continuam na gaveta. Nada rola de lado |

Na barra de baixo cada lugar é uma coluna: o ícone de 28 px numa pílula de 48 × 36, e o rótulo de
12 px em 700, caixa-alta. O ícone do `lucide` não tem versão ilustrada: ele entra no ladrilho da
família dele, e os 28 px são o miolo desse ladrilho (a peça de 32 px). Nome comprido corta com
reticências. Na conversa, em qualquer largura, a caixa de pedido fica presa embaixo e a lista rola
por trás; na conversa do professor com o Assistente, do `md` para cima, a lista rola **por dentro**, e a
página não rola. Enquanto a barra de baixo existe, a página reserva o lugar dela (`--barra-baixo`): o último
botão da tela termina acima da barra, o foco do teclado nunca para atrás dela, e a barra presa
(`StickyFooter`) de uma tela sobe para ficar logo acima.

**O que cada papel vê.** Na X1 os itens eram os de antes da pele, na ordem e nos endereços de antes
(RF16 e RF18); os lugares da D80 chegam com a spec da área, e a coordenação já os tem desde a X2.
Lugar sem tela não aparece (D73).

| Papel | Na X1 | Os lugares da D80 | Chegam na |
|---|---|---|---|
| Professor | Início (era "Nova conversa") · Ferramentas · Turmas, e o grupo "Seu time" | Início · Turmas · Ferramentas · Criados, as Conversas embaixo e o sino. Na tarefa 2.0 a lateral ficou com Início · Turmas · Ferramentas, e "Seu time" saiu; Criados chegou com a tela dele (5.0), e a lateral e a barra de baixo ficaram com os quatro | X3 |
| Aluno | Tutor · Atividades · Minha turma, e Privacidade no rodapé | Início · Tarefas · Eu · Avisar um adulto (este, com o F9). Início, Tarefas e Eu entraram na tarefa 2.0, e o rodapé do aluno ficou vazio | X4 |
| Coordenação | Governança · Agentes · Analista · Estrutura · Professores · Material · Privacidade. Eram sete, na gaveta do celular, e só valeram até a X2 | Painel · Analista · Escola · Registros, e o sino. São quatro: cabem na barra de baixo do celular | X2 (entregue) |
| Rede | — | Painel · Analista · Escolas | F14 |

A coordenação abre no Painel (X2); Governança é a aba IA de Registros. O aluno abre no Início (X4),
tenha ou não o Tutor ligado para a turma: o Início só avisa, e o aviso do limite do dia e da função
suspensa fica na tela do Tutor.

**O sino** (X2 e X3) fica no canto de cima à direita da área de conteúdo, e na barra de topo no
celular. O contador é laranja, e é o único número da casca do professor e da coordenação. A lista
abre num painel de 400 px ancorado no sino, e como `Sheet` no celular. **No pé da lista do
professor** ficam duas linhas que não são pendência e não entram no número: "O que o Assistente
fez" e "O que o Tutor viu" (grupo "Acompanhar a IA"). Elas aparecem com a lista em dia, carregando,
lida em parte ou com erro, e ir a uma delas fecha a lista, como a qualquer item.

**O pé da lateral, em duas peças (F3, tarefa 18.0).** A lista de seções não leva "Meus dados", e o lugar dele é diferente por
papel: no **aluno**, o item **Privacidade** é o do rodapé fixo (acima do menu da pessoa, num bloco `nav` de nome "Rodapé", com o
mesmo tamanho e o mesmo foco dos itens), e abre a tela do aluno com a seção **Meus dados** dentro dela; no **professor**, é o
link **Meus dados** do **menu da pessoa** (um bloco `nav` de nome "Sua conta", com o link antes do "Sair", sem menu para abrir:
o nome, o papel e o "Sair" já ficavam à vista, P18; desde o F7, fixo no professor fica só o "Sair", e o resto do pé vem depois das conversas, no que rola). A coordenação não tem nenhum dos dois, porque ela não é titular de
pedido: o que ela faz é registrá-los, em Privacidade (seção 3). Na gaveta a 360 px o rodapé do aluno aparece com a gaveta aberta, sem rolar, e os dois links têm alvo de 44 px. O item do rodapé e o link do menu ficam selecionados no endereço deles, e nenhuma seção
fica selecionada ali.

Na X4 o aluno passa a achar a Privacidade dentro de Eu, com as mesmas regras.

**Os nomes acessíveis não mudam**: o e2e navega por eles (Tech Spec da X1, seção 9). São as
navegações "Seções", "Rodapé" e "Sua conta" ("Seu time" saiu na X3, tarefa 2.0); o diálogo "Menu"; os botões "Abrir o
menu", "Fechar o menu", "Recolher a lateral", "Abrir a lateral" e "Sair"; o seletor que começa por
"Escola: "; e o link "Turmma, página inicial". Um rótulo muda: "Nova conversa" vira "Início", no
mesmo endereço.

### 11.2 Os tipos de página e o cabeçalho

Quatro tipos, quatro larguras (9.3) e um cabeçalho. Na X1 toda tela continua na `Page`, que passa a
mostrar o título e ganha as larguras novas; a composição de cada tipo chega com a spec da área.

| Tipo | Para | Como é |
|---|---|---|
| **Conversa** | O Início e a conversa com cada agente | Barra de 64 px (56 no celular). Vazia: a saudação, a caixa e as sugestões juntas, a 40% da altura. Com mensagens: coluna de 768 px, vão de 24, a caixa presa embaixo |
| **Leitura** | Lista, formulário curto, a conta, um pedido aberto | Coluna de 880 px |
| **Painel** | O Painel, Turmas, Escola, Registros, a operação | A moldura inteira, em grade de 12 colunas com vão de 16; seção solta com título em `t-secao` |
| **Documento** | O que a professora gerou, aberto (X3) | Cabeçalho na coluna de 1080 px; embaixo, a `mesa` de ponta a ponta, com a folha de 760 px e o sumário, só a partir de 1200 px de janela |

**O cabeçalho** de toda tela aberta por um lugar da lateral:

- **O título é o `h1`, visível, em `t-titulo`**, numa linha de no mínimo 64 px, e cada tela tem o
  título dela na aba do navegador (RF12 da X1). No Início e na conversa com um agente o `h1` existe
  só para leitor de tela; a conversa do professor com o Assistente, depois que nasce, mostra o título
  dela no `h1`, e a aba do navegador diz sempre "Conversa com o Assistente", nunca o título.
  O texto do `h1` das outras telas não muda, e a página continua com um `<main>` só
- **À direita**, a ação da tela (no máximo uma cheia) e o menu "Mais opções"
- **Tela de objeto tem o voltar** numa linha própria, de 28 px, em cima do título: "‹ origem", em
  `t-selo`, `sutil`
- **As abas** ficam embaixo do título, com 44 px; o endereço guarda a aba, e trocar de aba não
  empilha histórico

**A turma aberta** (X3, seção 1.7) é uma página de painel com o cabeçalho de objeto: o voltar ("Voltar para
Turmas"), o `h1` "Turma 7ºA" com a série embaixo e as três abas no endereço (`?aba=`), sem ação no alto. Do `md`
para cima **a página não rola**: o topo e as abas ficam parados, e só o painel da aba ativa rola por dentro, na
altura da janela menos onde ele começa (a mesma conta do documento aberto, medida em `useTopoDoPainel`);
abaixo de 768 px a página rola inteira (RF22).

Fora da casca ficam as **telas de foco**, cada uma na fase dela: a introdução (X4), a prova (F6) e
a aula ao vivo (F10). Topo de 64 px com o sair, o miolo rolando por dentro e o rodapé preso.

### 11.3 A casca pública

A entrada, o convite, a reivindicação de nome e a verificação em duas etapas, no tema do sistema.

- **A partir de 1024 px a tela se divide**: à esquerda, o painel em `papel`, com a borda de 2 px em `borda`, a marca no
  topo e, no centro, o cenário da onça da marca (9.7): um canto de sala de 432 × 300 px no máximo, com 40 px de respiro dos
  lados também a 1024 px, e a onça de 240 px sobre os livros, na pose `acenando`, que entra e acena uma vez. À direita, o
  cartão do formulário. O painel tem altura mínima de 34rem, para o cenário centrado não encostar na marca em janela baixa,
  e o topo do cenário fica abaixo da marca também a 1366 × 650. **Abaixo disso, empilha**: a faixa de topo fica só com a
  marca, e a onça da marca, de 88 px, parada e sem cenário, vai sobre `fundo`, acima do formulário. A pinta grande e
  apagada saiu (D80 revista em 30/10/2026, à noite). O painel é `papel`, e não `laranja-claro`, porque a foto do tema claro
  mostrou os pés da onça, de creme `#FDEBDD`, sumindo no `laranja-claro`, que tem o mesmo valor. O cenário veio às 21:45
  (D80 revista)
- **O formulário.** Aluno: "Entrar com a conta da escola" (Google ou Microsoft, quando a escola
  tem) ou escola, matrícula e senha (D48). Professor e coordenação: o que o F1 definiu, com o
  segundo fator da coordenação. Não existe "Cadastre-se" (D2), nem busca pública de escola. Um
  `primario` só: "Entrar"
- **Textos, ordem de campo e mensagens não mudam** (RF20 da X1), e as proteções ficam: a entrada
  responde igual para matrícula errada e pedido pendente, o convite não mostra e-mail, e o segundo
  fator mostra o segredo em texto, além do QR (D80, item 7; regra 50, item 2)
- **O Redis de fila fora no segundo fator e na escolha de escola** (reengenharia-continuacao, 14.0; RF13). A API responde 503
  `INDISPONIVEL_TENTE_DE_NOVO` com `Retry-After`, sem gastar tentativa nem desafio, e a tela espera **uma vez**, até 10 s: o
  botão (o "Entrar" do segundo fator, as escolas da lista) fica desabilitado, e "Tentando de novo em instantes" aparece em
  `role="status"`, visível, com a contagem em `aria-hidden`; o mesmo pedido sai de novo ao fim. O segundo 503, ou um
  `Retry-After` acima de 10 s, mostra o `ErrorState` ("Tentar de novo" repete o pedido, com uma espera única nova), com o aviso
  fora e o foco de volta ao botão. Outro erro (o código errado) segue com a mensagem de sempre, sem espera. Nenhuma peça nova
  (o `AvisoDaEspera` mora em `pages/espera-do-indisponivel.ts`). O 503 vem do `conferirLivre` do desafio, que vale também para
  a **ativação do segundo fator** (`configurar_mfa`): ali a tela mostra o texto do catálogo, **sem** espera automática, de
  propósito (a ativação não é a tela da entrada). Se o Redis cai **depois** do código certo, o código já está gasto e repetir o
  mesmo daria "código incorreto": a API responde `TEMPO_ESGOTADO`, que a tela não repete sozinha, e o texto manda digitar o
  próximo código do aplicativo (ou outro de recuperação). **O seletor de escola** troca pelo token, que não passa pelo desafio
  do Redis: a espera dele vale para qualquer `INDISPONIVEL_TENTE_DE_NOVO` da troca (é genérica), e o Redis fora aparece para a
  coordenação na tela do segundo fator que a troca abre.
- **"Esqueci a senha" e "Redefinir"** (acesso-e-convites, 6.0; RF12). Só a entrada da equipe (e-mail e senha) leva o link
  **"Esqueci a senha"**, um link `secundario` de 44 px logo abaixo do "Entrar"; a do aluno, que não tem e-mail, não o leva.
  - **Esqueci a senha** (`/esqueci`): um campo, "E-mail", o `primario` "Enviar o link" (que vira "Enviando…", desligado, com o
    mesmo texto num `status` para o leitor de tela), a linha "Aluno: peça a senha provisória ao professor." e o link
    "Voltar para Entrar". **Enviado**, a tela troca o formulário por uma frase só, igual para quem tem conta e para quem não
    tem, e não repete o e-mail: "Se houver conta com este e-mail, mandamos um link. Ele vale 1 hora." O foco vai para a frase.
    **Rede**: o aviso da peça `ErrorState` com "Tentar de novo", que repete o pedido com o e-mail que ficou no campo
  - **Redefinir** (`/redefinir#<token>`, o endereço do link do e-mail): um campo, "Senha nova", com a regra à vista ("Pelo
    menos 12 caracteres. Use uma frase que só você saiba."), o "Mostrar" (`aria-pressed`) e `autocomplete="new-password"`, e o
    `primario` "Definir a senha" (que vira "Salvando…"). O token sai da barra antes de qualquer chamada e vai no corpo, nunca na
    URL. **Senha recusada**: "A senha precisa ter pelo menos 12 caracteres." embaixo do campo, que fica `aria-invalid` e
    recebe o foco. **Link vencido, usado ou inventado** (a API só diz quando a senha chega) ou **sem token**: "Este link não
    vale mais. Peça outro em Esqueci a senha." e o link "Esqueci a senha". **Rede**: o aviso com "Tentar de novo", e a senha
    digitada fica. **Certo**: volta à entrada com "Senha trocada. Entre com a nova.", **sem login automático** (o segundo
    fator da coordenação continua exigido)
  - **Recomeço do Redefinir.** Outro link colado na aba (inclusive o mesmo) muda só o `#`: o formulário é montado de novo, com
    o campo vazio e o foco nele, o aviso e o "Tentar de novo" saem, o token sai da barra outra vez, e a resposta do envio do
    link anterior que chegue depois é descartada. As duas telas são anônimas: não há segunda pessoa no mesmo computador
- **"Verificar" e o aviso do aceite** (acesso-e-convites, 8.0; RF12). Quem tem senha, trabalha em outra escola e ainda não provou o
  e-mail, ao aceitar um convite **copiado** de uma escola nova, recebe `VERIFICACAO_PENDENTE`: o convite não é gasto e o link de
  verificar vai ao e-mail da conta.
  - **O aviso no aceite** (`/convite`): no mesmo lugar da falha, mas no aviso **`pendente`** (borda, fundo e texto da tela do convite
    que não vale), e não no vermelho de erro, porque não é erro de ninguém: "Mandamos um link para o seu e-mail. Abra-o e volte a
    este convite. Pode levar alguns minutos; se não chegar, abra o convite de novo para outro link." A tela fica onde está, com o
    "Aceitar o convite" livre para depois de verificar.
  - **Verificar** (`/verificar#<token>`, o endereço do link do e-mail, que vale 24 horas): sem botão de confirmar, porque abrir o
    link já é o gesto. **Carregando**: "Confirmando…" (`status`). **Certo**: "E-mail confirmado" (`status`, com o foco) e "Volte à
    aba do convite e aceite de novo; se a fechou, abra o link do convite outra vez.", **sem botão nem link para `/convite`**: a tela
    não tem o token do convite, e `/convite` sem ele só diria "endereço incompleto" (triagem da 16.0); a verificação **não** aceita
    o convite nem abre sessão. **Link vencido, usado, inventado** ou **sem token**: "Este link não vale mais. Peça outro link
    abrindo o convite de novo.", também sem link para `/convite`. **Rede**: o aviso com "Tentar de novo", com o token que continua na memória da tela (ele
    já saiu da barra). O token sai da barra antes de qualquer chamada e vai no corpo, nunca na URL
  - **Recomeço do Verificar.** Outro link colado na aba muda só o `#`: a tela recomeça por "Confirmando…", o aviso e o "Tentar de novo"
    saem, o token sai da barra outra vez, e a resposta do pedido do link anterior que chegue depois é descartada. O link é de uso
    único: o **mesmo** link colado de novo enquanto o pedido está no ar, ou depois de confirmado, não manda outro pedido (o segundo
    responderia "não vale mais" a quem acabou de confirmar); depois de uma falha, recomeça. A tela é anônima: não há segunda pessoa
    no mesmo computador

- **"Crie a sua senha"** (acesso-e-convites, 13.0; RF13). O aluno que entra pelo endereço da escola com a **senha provisória** não abre sessão:
  o login devolve um bilhete, e a tela cai em `/e/<escola>/trocar-senha`, antes de qualquer tela da área. O bilhete mora **só na memória** da
  aba: nunca na URL, em `localStorage` nem `sessionStorage`, em cookie legível ou no cache de consultas, e vai só no `Authorization`. Recarregar a
  tela o perde de propósito, e ela diz "Entre de novo com a sua matrícula e a senha provisória. Se ela não valer mais, peça a senha de novo ao
  professor." com o link "Voltar à entrada". A provisória ainda vale por 24 h, e o aluno entra de novo com ela.
  - **O formulário** vem primeiro: uma frase ("Você entrou com uma senha provisória. Ela serve só para isto: criar a sua senha. Depois você entra
    com a nova."), o campo "Senha nova" (peça `PasswordInput`, com a regra à vista, "Mostrar" e `autocomplete="new-password"`, e o foco nele ao
    abrir) e o `primario` "Criar a senha e entrar" (44 px, que vira "Salvando…" desligado, com o mesmo texto num `status`; um segundo envio antes
    de o botão desligar é descartado). Certo, a sessão abre e o aluno cai em "Início". **Senha curta**: "A senha precisa ter pelo menos 12
    caracteres." embaixo do campo, que fica `aria-invalid`, recebe o foco e **mantém** o que foi digitado. **Conta segurada** (senha errada demais):
    o aviso com o tempo de espera, sem "Tentar de novo". **Rede**: o aviso da peça `ErrorState` com "Tentar de novo", que repete a troca com a
    senha que ficou no campo.
  - **"Senhas provisórias de antes"**, embaixo: uma linha por provisória gerada antes da que o aluno usou (as 10 mais novas, da mais nova à mais
    antiga), "Gerada pela coordenação em 12/11/2026 às 14:05 · usada" ou "Gerada pelo professor em 10/11/2026 às 12:30 · não usada": o papel de
    quem gerou, nunca o nome. É o aviso ao aluno de que alguém gerou uma senha para ele e ela não foi usada. Os quatro estados: **carregando**, duas
    barras paradas no lugar das linhas (sem pulso nem giro, D59), com o texto "Carregando as senhas provisórias de antes…" só para o leitor de tela;
    **vazio**, "É a primeira vez que você troca a senha.", sem tabela e sem lista vazia; **erro**, o aviso com "Tentar de novo" lendo a lista de
    novo, e o campo de senha **segue livre** (a lista é informação, e não porta); **com dado**, a lista. A lista sai do cache de consultas assim
    que a tela sai e não se refaz ao voltar o foco.
  - **Bilhete que não vale** (vencido, ou a provisória já usada ou trocada por outra), na lista ou na troca: a tela vira só o aviso "Esta senha
    provisória não vale mais. Peça a senha de novo ao professor." e o link "Voltar à entrada"; a API responde igual a tudo isso (regra 10, item 6).
  - **Recomeço.** "Voltar à entrada" esquece o bilhete. O colega que entra em seguida no mesmo computador, com a provisória dele, recebe uma tela
    limpa: a senha digitada, o aviso de erro e a lista de quem saiu não passam; a chave da lista leva o número de ordem do bilhete nesta aba (nunca o
    bilhete), e a resposta de uma lista que chega depois de o aluno ter saído não troca a lista de quem entrou. O diálogo "Sua sessão expirou" do
    aluno, se receber a provisória, leva à mesma tela

- **"Entrar com a conta da escola" na sala** (`/e/<escola>/turma`; acesso-e-convites, 16.0; RF14). Na sala já aberta, com nome livre e a escola com Google ou Microsoft liberado, um
  cartão "Tem a conta da escola?" ("Entre com ela e peça o seu nome sem criar senha.") traz o botão `secundario` **"Entrar com a conta da escola"** (com os dois provedores, um por provedor,
  "Entrar com a conta Google da escola"), de 44 px, acima do formulário de matrícula e senha, que segue ali. Sem provedor liberado, enquanto a lista dos provedores carrega e quando a leitura dela
  falha, o cartão não existe: o formulário é o caminho de toda escola. O botão é navegação ao provedor (o `iniciar` com `intencao=reivindicar`) e fica ocupado ("Entrando…", com o mesmo texto num
  `status`) até o navegador sair; voltar pelo botão do navegador o desocupa. Antes de sair, a tela guarda o **caminho da sala** (o token do link ou o código digitado) no `sessionStorage` da aba, por
  até 15 min: o token do link vive no `#` e não volta do provedor. Sem `sessionStorage`, o aluno não sai, e o aviso diz "Não foi possível entrar com a conta da escola agora. Use a matrícula e a senha."
  - **A volta** é `/e/<escola>/turma?conta=provada`. A tela lê o caminho guardado, tira o `?conta=provada` da barra e apaga o caminho na primeira renderização, e abre a sala por ele. Com a conta
    provada, o cartão do botão dá lugar a "Conta da escola confirmada. Escolha o seu nome e informe a matrícula: não precisa criar senha.", o formulário **não tem o campo de senha**, e o pedido sai
    sem ela (a conta vem do cookie, no servidor). Nada do provedor aparece: nem e-mail, nem nome, nem foto.
  - **"Pedido enviado"** é a tela de sempre, com a espera dita para a conta: "Espere o professor aprovar. Até lá, entrar com a conta da escola diz que ela não está liberada. Não é erro: depois da
    aprovação você entra por ela." "Voltar à lista de nomes" abre a sala de novo com o formulário de matrícula e senha e o botão da conta, sem nada do aluno anterior.
  - **Recusas.** Caminho que falta, venceu (mais de 15 min), é de outra sala, ou o servidor que não reconhece a conta (cookie vencido, ausente ou de outra sala): "Comece de novo pelo link ou pelo código
    da sala", no campo do código, com o foco nele, sem chamar a API quando é a tela quem sabe. A recusa do nome, o limite e o servidor cheio têm os textos de sempre da sala, e a rede que cai ao abrir a
    sala pela volta mostra "Tentar de novo", que a abre ainda com a conta provada. **O domínio não liberado, a conta pessoal, a ligada a aluno desativado e a queda do provedor não voltam à sala:** vão
    à entrada da escola, com o texto dela (divergência da 16.0). O `CONFLITO` não chega à sala: nasce na aprovação, na tela do professor.

### 11.4 A operação

Uma tela só, sem lateral (seção 5a).

- **Barra de topo** de 72 px (56 no celular, contando a borda), face `fundo`, borda de baixo de 2:
  a pinta e "Operação Turmma" em 17 px e 700 (sem o fio vertical do mockup: o nome já traz a marca);
  à direita, a `ThemePreference`, o nome do operador e o **Sair**, à vista. Abaixo dela, a navegação
  "Operação" (Escolas, Uso e Funções), com o item da tela em `azul-texto`, sublinhado e `aria-current`. Troca a
  faixa preta de antes (X1, 15.0)
- **O corpo** é uma página de painel, com o título "Operação", a linha fixa de que a operação não vê
  dado de aluno nem de professor, e as abas **Escolas**, **Uso** e **Funções** (X2; agentes, 12.0)

### 11.5 Telas-chave, até a spec da área

As seções 11.2 a 11.8 da versão de setembro desenhavam estas telas na pele antiga. O desenho sai; o
que segue é o que continua verdade, até a spec da área recompor a tela. Código e teste que citam o
número antigo acham aqui o assunto.

**Início do professor** (era 11.2; X3). O grupo fica a um terço da altura livre (uma coluna
`1fr · auto · 2fr`). Em cima o Assistente se apresenta: o avatar da onça (40 px), o nome da função
e o selo "IA", e embaixo dele a saudação pela hora, com o primeiro nome, e "O que vamos preparar
hoje?". Depois vêm a caixa de pedido, com a **turma** como contexto e o enviar `primario`; os
**atalhos de ferramenta**, um botão secundário de 44 px com o ícone ilustrado para cada ferramenta
que existe (o catálogo da página, P17) e o link "Ferramentas"; e a frase "O Assistente é uma IA e
pode errar · Nada chega à turma sem você aprovar", sem link. O atalho é a escolha explícita da
ferramenta (D18): abre o cartão na conversa com a turma e, como tema, o que está na caixa, e a
Adaptação abre sem ler a caixa (D35). O pedido escrito e enviado vai ao Assistente, que pergunta
antes. **Web** (D68), o anexo (P07) e a linha do dia (F2, F8) continuam fora. **O que espera a
professora não está no Início: está no sino.** O menu **Ferramenta** fica na caixa da conversa.
Com um pedido ainda sem conversa, ou com o cartão aberto em `/professor/conversa`, o Início mostra o
link **"Voltar ao pedido"**; sem nenhum dos dois, link nenhum. Com o pedido recusado por tamanho de
volta à caixa e nenhum cartão aberto, o link sai na primeira tecla nele, e a caixa não muda de lugar
(1.1). Um pedido novo do Início não espera o anterior: cada um abre a sua conversa.

**A conversa, o selo de IA e os cartões** (era 11.3; X3).

- **Cada conversa tem o próprio endereço** (F7). Os estados: "Carregando a conversa…"; o erro de
  leitura com "Tentar de novo"; e, para a apagada, a de outra pessoa e a que nunca existiu, a mesma
  tela, "Esta conversa não existe mais.", com **"Começar uma nova"**, que leva ao Início (regra 10,
  item 6). `/professor/conversa` sem pedido nem cartão também vai ao Início, com o foco na caixa. O
  envio recusado porque a conversa é de um ano letivo que acabou traz a frase e o mesmo "Começar uma
  nova"
- **Quem escreve** fica à direita, em balão. **A IA não tem balão**: texto na largura da coluna, e
  em cima a **assinatura** — o avatar do agente, o nome da função e o selo "IA"
- **O selo de IA** (seção 6) é um conjunto só, igual em todo o produto: "IA" ao lado do nome do
  agente; o **chip de fonte** "p. 142" dentro do texto, que abre material, página e trecho; e,
  depois da aprovação, a linha **"Aprovado por Camila Souza · 19/09, 10h42"**. Fonte de fora leva o
  chip **"da web"** com o link, de desenho diferente do chip de página (D68)
- **O lote substituído** (correcao-e-atencao, §5.8) mantém quem aprovou e quando, e a linha diz a troca:
  **"Aprovada por Camila Souza · 05/10, 10h42 · substituída por nova correção"**, em família `info`, nunca
  `erro` nem "rejeitou". É a mesma frase do arquivo do titular
- **O chip do artefato diz de que edição a citação veio** (ingestao-do-material, 10.0; RF11). No
  artefato aberto e no resultado da ferramenta, o nome do chip e a linha do material no cartão são
  o título e, entre parênteses, a edição que a coordenação deu: "Química 2 (2025)". O material que a
  troca de edição substituiu continua citado, com **"edição anterior"** ("Química 2 (2024, edição
  anterior)"), e o que o expurgo apagou vira **"material da escola"**, sem edição. O texto é o
  mesmo do rodapé de cada questão no PDF. O chip continua mostrando só "p. 142"; vem das `fontes`
  da resposta do artefato, e não da lista de materiais, que já não tem a edição anterior
- **A pergunta da D18** é uma frase do Assistente e um cartão com **duas opções do mesmo peso**,
  que encolhe para uma linha depois da escolha (P16). Nenhuma das duas é a "certa" (D59)
- **O pedido de rubrica** (assistente-e-papel-na-discursiva, 10.0; RF3) recebe a mesma pergunta, sem chamar o modelo:
  **"Usar a ferramenta Rubrica"** abre o cartão da seção 1.2 **vazio**, só com a turma e a disciplina da conversa (que se
  trocam no cartão), e nada do que foi escrito na conversa vai para o enunciado. Em "Só conversar", a resposta aponta a
  ferramenta, em Ferramentas ou no menu "Ferramenta"; a conversa não escreve critérios nem níveis
- **Sem material da série** (`SEM_MATERIAL_DA_SERIE`, RF8 da ingestão), a conversa mostra "Peça à coordenação o material
  desta série." e, logo abaixo, **"A rubrica não depende do material."** com o botão **"Abrir a rubrica"** (secundário),
  que abre o cartão da seção 1.2 como a pergunta da D18 abre: vazio, só com a turma e a disciplina da mensagem
  (assistente-e-papel-na-discursiva, 4ª divergência da 10.0). A linha aparece em todo pedido recusado por falta de
  material, porque a tela não sabe o que o pedido era
- **O cartão de ferramenta** é o formulário da própria ferramenta dentro da conversa: mesmos
  campos, mesmo contrato (seção 1.1). "Gerar" é `primario`. Na **Adaptação** o cartão tem a lista
  de **tipos de adaptação** e nenhum campo de texto livre (D35, D67). O cartão que abre é mostrado pelo começo (o nome, os avisos
  e os primeiros campos à vista) e recebe o foco: ele é mais alto que a janela, e a tela só vai até o fim com mensagem nova
- **As ações da resposta ficam sempre visíveis.** Enquanto o texto chega, enviar vira **Parar**.
  Fila cheia ou provedor lento vira aviso dentro da conversa, nunca erro cru (regra 80, item 4)

**Turmas e a turma aberta** (X3, tarefas 9.0 a 13.0; o comportamento está na seção 1.7). As peças:

- **A faixa "Confirme sua turma"** é um bloco de borda de 2 px na família `amarelo`, com o ladrilho da disciplina, o
  texto e os dois botões ("Confirmar" `oficial`, "Contestar" `secundario`); no celular o texto e os botões
  empilham. Os **cartões de "Suas turmas"** são de borda de 2 px em `superficie`, com o ladrilho, o nome, o
  estado em texto e o selo ("N esperando você" em `pendente`, "Em dia" em `ok`, "Não lida" em `info`)
- **Hoje** é uma coluna só, sem grade: o aviso de atenção humana em `pendente` (ícone e texto), os sinais como
  falas do Tutor, o bloco recolhido "O que o Tutor faz sozinho…", as barras neutras do acerto por habilidade.
  O painel "O que o Tutor viu" é o `Sheet` (480 px à direita; folha de baixo a 360 px)
- **Atividades** é uma lista de `ListItem`, separadas por borda de 2 px, com o ícone da ferramenta à esquerda e o
  selo do estado à direita; o filtro é o `SegmentedControl`, em duas colunas no celular; o painel da atividade é o
  `Sheet`, com as ações no rodapé
- **Alunos** empilha o resumo do acesso, a lista de pedidos, a lista "Precisam de atenção" (uma caixa de 2 px,
  nome em `t-cartao` e motivos em `t-apoio`, que quebram sem rolar de lado) e a `Table` "Acertos por aluno" (nome,
  acertos e por habilidade), sem coluna que ordene por acerto. O nome, nas duas, é o botão da ficha (sublinhado, em
  `caramelo-texto`), e a ficha é o `Sheet`: seções com título de nível 3, listas numa caixa de 2 px com uma linha por fato
- **"Convidar alunos"** é o `Dialog` de 520 px. O passo "Acesso gerado" usa a variante `inteira` (a janela
  toda, no `fundo` do tema, para que nada da turma fique legível atrás do código projetado)
- **Em nenhuma aba** há nota, média, ranking, ordem por acerto, tempo parado nem a conversa de um aluno
  (regra 50, itens 9 e 10; D64, D69)

**O que o Assistente fez e o que o Tutor viu** (era "Seu time", 11.4; pelo pé do sino desde a X3, tarefa 2.0; os
títulos das telas, no `h1`, são "Assistente de ensino" e "Tutor"). Cada agente abre a própria conversa em tela cheia, e a entrega
é um cartão com o que foi feito, o que está esperando e o estado em selo. O que o Tutor viu
mostra **sinal, não conversa de aluno** (regra 50, item 10) e mora na aba Hoje da turma, e não numa
tela de agente: o nome do aluno aparece só para o professor da turma (D34), por ação dela, num
painel ao lado, e **nada na tela abre a conversa de um aluno**. A seção 1.7 descreve a aba e a
seção 1.3, a fila.

**A entrega da adaptação com a função suspensa** (agentes, 6.0; RF14). Com a Adaptação suspensa na escola, por quem for, a versão
adaptada **pendente** só se rejeita: o **Aprovar some** do balão e o **Rejeitar fica**, e logo abaixo o aviso cinza (o mesmo desenho
dos outros avisos de suspensão, `data-entrega-de-funcao-suspensa`) diz "Esta função está suspensa nesta escola: a versão adaptada só
pode ser rejeitada." **Não diz quem suspendeu** (a coordenação ou a Turmma: a professora lê a mesma frase) nem desde quando. A
decidida não tem o aviso. O aviso e a falta do Aprovar vêm da leitura do time (`GET /v1/time`): com ela ainda no ar, ou falhando, a
tela não afirma a suspensão e mostra o Aprovar, e quem recusa é o servidor. A suspensão que chega com a tela aberta volta como
`FUNCAO_SUSPENSA`: o diálogo fecha, a linha de aviso do alto diz "A função foi suspensa enquanto você decidia, e nada foi aprovado.", o
time é relido e o item perde o Aprovar. Retomada a função, a mesma entrega volta a ter o Aprovar. Sem medida nova: o aviso é uma
linha do balão, e a 1366 × 768 a página continua sem rolar, e a 360 px nada rola de lado (`e2e/professor-entregas.spec.ts`).

**Aprovar** (era 11.5; X3, com a ação oficial em grafite).

- **A tela abre com uma faixa de três números** (correções, destaques abertos e acerto médio em
  questões) e **três abas no endereço**: Destaques, Outras (em ordem de nome, nunca de acerto) e
  Resumo (distribuição, acerto por habilidade e por questão). O destaque aberto aparece num painel
  ao lado, que no celular é a folha de baixo (X3, tarefa 14.0)
- **O botão de aprovar é o único `oficial` da tela**, mora numa barra presa embaixo, **fora das
  abas** (está nas três), e fica desligado até o último destaque ser aberto — com o **contador ao
  lado dizendo por quê** (D33)
- Destaque fechado é `pendente`; aberto vira `ok`, com a hora. É a interface mostrando o que o
  **registro da validação** vai guardar (D56)
- Confirmar abre diálogo com **o que vai acontecer**: avaliação, turma, quantas correções, e que
  o diagnóstico chega aos alunos. Depois, a tela mostra "Validação registrada · Camila Souza ·
  19/09, 10h42"
- **Rejeitar** é `perigo` e pede justificativa
- Em discursiva esta tela não tem valor nem texto sugerido pela IA: só a rubrica ao lado e o
  campo do professor (D55)
- No MVP (A3) o que se aprova é **diagnóstico**, não nota (D46). O desenho é o mesmo

**Área do aluno** (era 11.6; recomposta na X4). A mesma casca, mais calma:

- **Início** (X4, 3.0): a saudação ("Oi, <nome>.") com a assinatura do Tutor, a faixa de supervisão e "Para fazer", até três
  tarefas, sem número de uso. A partir de 768 px a tarefa vira linha, com "Pedir ajuda ao Tutor" ao lado do título; abaixo,
  cartão. O título abre a tarefa e o "Pedir ajuda" abre a conversa dela: são dois links, nenhum dentro do outro. O Início
  cabe em 1366 × 768 com três tarefas (RF20 da X4)
- **Tarefas** (X4, 4.0): Para fazer, Entregues e Corrigidas, sem número no título dos grupos (a lista é paginada, e o
  número seria só o das já carregadas); cada tarefa é uma linha com o ladrilho na cor e no ícone da matéria, e a matéria
  desconhecida vai em `anil`, com um livro aberto
- **A tarefa aberta** (X4, 6.0 e correção `2026-10-25-tarefa-aberta-cabe-em-1366`): uma questão por vez, com as
  alternativas em rádio grande, "Anterior" e "Próxima" e o mapa de quais já têm resposta. Cada escolha vai ao servidor na
  hora, e "Resposta salva" só aparece com a confirmação dele (regra 80, item 6); a escolha que o servidor ainda não confirmou
  fica no espelho da fila (`sessionStorage`) e sobrevive à recarga, inclusive à da tela de falha (seção 6). "Pedir ajuda ao Tutor nesta questão" fica
  no cartão da questão. A partir de 768 px, "Enviar a atividade", o ponto de parada e "Anterior" e "Próxima" ficam numa
  linha só, sem barra presa; no celular a barra fica presa embaixo. Corrigida, ela mostra o diagnóstico (acertos por
  habilidade e questão por questão, em contagem, sem nota, sem percentual e sem comparação), com a assinatura da função
  que corrigiu e quem aprovou; a questão sem habilidade da BNCC é uma barra de "Acertos por habilidade" com o rótulo
  "Sem habilidade" e, embaixo, "Esta questão não tem habilidade da BNCC associada." (classificacao-bncc, 12.0); a partir de 1024 px em duas colunas, com "Questão por questão" rolando por dentro. A
  comemoração, uma vez, no envio confirmado (9.5, regra 7)
- **Contestar uma questão** (correcao-e-atencao, 12.0; RF3): no resultado aprovado, cada questão sem contestação oferece **"Contestar esta questão"**, que abre a folha (de baixo a 360 px) com o enunciado, "Quem dá a
  aula vai ver e responder aqui.", "Qual você acha que é a resposta certa?" e as alternativas menos a do gabarito, na ordem em que o aluno as viu. **Nenhum campo de texto**; sem marca nada é enviado; "Cancelar",
  "Fechar" e o Esc saem num toque. Depois, no lugar do botão, uma frase por `situacao` (na recusada, com a justificativa), anunciada e com o foco. "Você já contestou esta questão. A resposta aparece aqui." e o prazo
  estourado ou a conexão que cai ("Não sabemos se foi salvo. Confira abaixo antes de tentar de novo.") fecham a folha e releem o resultado; "Muitas contestações em pouco tempo. Espere um minuto e tente de novo." fica
  na folha, no rodapé fixo, acima dos botões: no fim do miolo que rola ele nascia abaixo da dobra a 360 px. A situação da contestação vem num bloco da família `info`, separado da explicação. A questão cujo gabarito um professor corrigiu diz quando foi corrigida, contestada ou não. Em "Como estou indo": "Achou uma questão corrigida errado? Conteste no resultado da atividade."
- **Eu** (X4, 2.0, 7.0 e 8.0; ordem refeita na correção `2026-12-16-linhas-da-conta-em-eu-descem`): a ordem é uma só em toda largura (D72): o título com a linha de apoio, as quatro linhas da conta (Privacidade, Ajustes,
  Rever a introdução, Sair), a Conta da escola, o aviso da turma e "Como estou indo". **As linhas da conta ficam no alto e não se movem quando o resto de Eu chega: nada que depende de leitura fica acima delas** (um toque já
  dado cairia na linha vizinha, e sair nunca depende de leitura, D59). As linhas ficam em grade 2 × 2 a partir de 1024 px, numa coluna abaixo. A turma, a série e a escola vão na linha de apoio do título, sem cartão, e **a linha tem
  altura presa**: exatamente duas linhas abaixo de 1024 px e uma a partir dele, com reticências (o corte é só visual; o texto inteiro fica no DOM e o leitor de tela o lê inteiro). Ela existe em todo estado: "Carregando a sua turma…",
  com dado, e, no erro e no aluno sem turma, vazia e escondida do leitor de tela, guardando o espaço (quem fala é o aviso). Os avisos de erro (com "Tentar de novo") e de "sem turma" ficam **abaixo das linhas**, e "Como estou indo" vem
  por último, com os quatro estados dele. As linhas existem em todo estado. "Ajustes" abre um diálogo com a aparência e o tamanho
  da letra, que só grava ao escolher. Cabe em 1366 × 768 com duas tarefas corrigidas. No celular a 360 px, "Como estou indo" começa abaixo das quatro linhas: o título dele ainda aparece na primeira dobra de 360 × 640, e as tarefas rolam
- **Conta da escola em Eu** (F2c, 15.0; RF14): logo abaixo das linhas da conta, só se a escola liberou um provedor (sem ele, a seção não existe, e a espera pela
  leitura dos provedores não mostra nada). Um cartão com o título "Conta da escola", uma frase ("Ligue a conta da escola e entre por ela, sem digitar a matrícula.") e o botão (ao lado do título e da frase a partir de 1024 px, embaixo deles abaixo disso; o aviso da volta fica embaixo da frase, na coluna dela; na volta do provedor, a frase sai e o aviso toma o lugar dela)
  secundário **"Ligar a conta da escola"** (com os dois provedores, um botão por provedor, "Ligar a conta Google da escola"), de 44 px. O botão é navegação ao provedor e fica
  ocupado ("Ligando…") até o navegador sair; voltar pelo botão do navegador o desocupa. A volta traz o resultado em `?ligacao=`, que a tela lê e tira da barra: "Conta da escola
  ligada" (num status, e some o botão); "Esta conta já está ligada a outro aluno. Fale com o professor" (a conta de outro, ou o aluno que já tem uma), nunca a quem; "Esta conta não
  é da escola. Escolha a conta da escola e tente de novo"; e, na conta que não é da escola e na queda do provedor, o aviso com o botão "Tentar de novo" (com os dois provedores, "Tentar de novo com a conta Google" e "…com a conta Microsoft", para os botões não ficarem iguais). O aviso sai quando ele tenta de novo, e a leitura dos
  provedores que falha mostra o erro com "Tentar de novo". O resultado vive só no estado da tela: o colega que abre Eu no mesmo computador não o vê
- **Faixa fixa no alto do Início e do Tutor**: "Quem dá a aula acompanha como você usa o Tutor." Não fecha (D8)
- **A caixa de pedido é só texto e enviar.** Sem seletor, sem anexo, sem texto de exemplo que
  troca sozinho, e sem atalho. A conversa é a de uma tarefa atribuída pelo professor: o caminho
  até ela é o "Pedir ajuda ao Tutor" do Início e da tarefa aberta
- **Na tela do Tutor, e não no Início, "Hoje: 12 de 60 perguntas"** em texto, com barra fina em cor neutra (12b da X4). Não fica vermelha, não
  pisca; no fim, diz com calma que por hoje acabou e que amanhã volta (D38, D59)
- **Privacidade** é uma linha de Eu (o rodapé da lateral do aluno saiu na X4), e a **seção "Meus dados"** abre dentro dela (F3, tarefa 18.0; RF12 e RF20). A tela
  é a mesma do professor (menu da pessoa), com o mesmo texto, escrito para quem está no 6º ano: **os pedidos da própria pessoa na
  escola ativa**, o mais recente primeiro, cada um com o que é ("Cópia dos seus dados"), o dia em que chegou à escola, o selo em
  texto e uma explicação; e **"O que a escola guarda de você"**, a contagem de registros por categoria, com o nome de cada categoria dito a quem é
  titular, na segunda pessoa (e não o do catálogo de retenção da coordenação, que diz a regra de guarda), sem o conteúdo (que
  vem no arquivo). A pessoa **não pede** nada ali: o pedido é da escola (D10), e o
  vazio é o convite a pedir à coordenação. Os estados do arquivo: **em preparação** ("Estamos preparando o seu arquivo. Volte
  em alguns minutos."; a tela se relê a cada 10 s com a aba à vista e anuncia quando fica pronto), **pronto para baixar**
  (com "o arquivo fica disponível até DD/MM/AAAA, HH:MM") e **arquivo apagado** (passou dos 7 dias: diz para pedir de novo à
  coordenação). "Baixar meus dados" é `secundario`, e a decisão fica no diálogo: o que o arquivo traz, o formato aberto (JSON), o
  **aviso do computador compartilhado** ("Se este computador é da escola, apague o arquivo dele depois de usar e saia da sua
  conta") e que o download fica registrado na escola; **Cancelar** tem o mesmo peso de **Baixar o arquivo**, e o arquivo sai
  como `meus-dados-AAAA-MM-DD.json`. Nada do arquivo aparece na tela: ele sai como arquivo, pela URL assinada de 5 minutos.
  Troca de escola ou de pessoa não deixa nada da anterior (a resposta não fica guardada fora da tela)
- **Tutor travado em avaliação**, ou desligado fora da sala, é tela que explica, com ícone e uma
  frase. Não parece erro (D19)
- **Sem material da turma** (ingestao-do-material, 9.0; RF8): quando a escola ainda não enviou material da série da turma (ou o que havia saiu da busca: licença
  vencida, edição ainda em processamento), a pergunta de uma tarefa daquela disciplina volta recusada (422, `SEM_MATERIAL_DA_SERIE`) e a tela mostra o estado
  **"Ainda não há material da sua turma aqui. Avise seu professor."**, no mesmo bloco das outras pausas (`role="status"`, `data-pausa-do-tutor="sem_material"`): ícone de
  livro riscado, **sem avatar nem fala do Tutor** (ele não respondeu: a recusa vem antes de gravar a pergunta), sem código, sem ponto de exclamação e sem culpa. A caixa de
  pedido continua usável: o modo livre, sem atividade, segue aceito. O aviso fica até a próxima pergunta; a conversa lida depois não o desfaz, porque não diz nada sobre o
  material (`recusaVencida`). A pergunta de assunto delicado nunca cai aqui: a D36 vem antes do filtro de material, e o aluno recebe o encaminhamento de sempre
- **A pergunta que esperou mais de 20 s** (reengenharia-continuacao, 7.0): o servidor a corta (`falhou IA_INDISPONIVEL`, sem modelo) e a tela mostra a falha de sempre dentro da conversa, **"O Tutor não conseguiu
  responder agora. Tente de novo."** com **"Tentar de novo"** (`data-falha-do-tutor="tentar"`), sem o código nem o erro cru e sem vermelho. A pergunta fica na conversa e não conta no "Hoje: N de 60". **Quando a
  mensagem fixa do assunto delicado já está na conversa junto da falha** (o caso que existe: o modelo classificou o assunto, a mensagem fixa foi gravada e a execução terminou `falhou`, pela varredura ou pelo
  prazo; o corte da espera não traz a mensagem fixa junto, porque só pega a execução `pendente`), ela vem **acima** do botão, com o 188 inteiro: quem escreveu sobre algo grave lê o 188 antes de ler "tente de novo". A
  pergunta não se repete por causa dela (`pendenteNoTutor` ignora a mensagem fixa que vem depois da pergunta). O botão tem 44 px, e nada rola de lado a 360 px
- A assinatura do Tutor é a mesma dos outros agentes: avatar, "Tutor", selo "IA". Perguntado, ele
  diz o que é (D58, D65)
- **Não existe nesta área:** saudação animada, número subindo, selo de conquista, qualquer lista
  de colegas (regra 50, item 9; 9.5, regra 8)

**Coordenação: Governança** (era 11.7; X2, no Painel e em Registros).

- Os números em `t-numero`, com rótulo em cima. Sem gráfico onde um número basta
- A tabela é a consulta da regra 70, item 6. "Aprovado por" em `ok`, "Esperando" em `pendente`, o lote
  substituído com "· substituída por nova correção" em `info`
- **Nenhuma coluna, filtro ou ordenação por professor** (D45, D64). Abrir o nominal é botão
  `oficial` à parte, com diálogo dizendo que fica em auditoria
- **Agentes** (a página "Como cada IA trabalha", X2, 11.0) mostra **uma IA por vez**, escolhida no
  seletor "Qual IA" e guardada no endereço (`?ia=`): o avatar, o nome e **as funções** dela, cada uma
  com o que *faz sozinha* e o que *espera aprovação*, a autonomia em português comum, o selo de alto
  risco e o botão de **suspender só aquela função**; o que a IA *nunca faz* fica embaixo, igual para
  as três. O resumo da AIA na tela é do F12 (D9 e D60 revistas; P19)
- **A suspensão pela Turmma na aba Agentes** (agentes, 5.0; RF10 e RF11). A função que a Turmma suspendeu, só nesta escola ou em todas,
  ganha o **selo "Suspensa pela Turmma nesta escola desde 06/10/2026, 11:30"** (ou "em todas as escolas"), em `pendente`, com a linha
  "Motivo: <nome em português, nunca a chave>. Só a Turmma retoma esta suspensão, e este selo sai desta página quando ela retomar." É **só texto, sem botão e sem link**: a coordenação a
  lê e não a retoma, e a tela não diz quem da Turmma a fez. Com a da coordenação e a da Turmma, as duas aparecem, cada uma com o seu
  texto; com as duas da Turmma, as duas. **"Funcionando" só aparece sem nenhuma suspensão**, e **"Suspender esta função" só sem a da
  coordenação**: a função suspensa só pela Turmma continua oferecendo "Suspender", porque suspender nela também é decisão da escola.
  Retomar a da coordenação com a da Turmma vigente anuncia "A suspensão da escola na função "<nome>" foi retomada, mas a função segue
  suspensa pela Turmma, e só ela retoma essa suspensão." (nunca "voltou a funcionar"), e o foco vai ao "Suspender". O diálogo de
  suspender a Adaptação diz que a versão que espera o professor **só se rejeita** e que **a obrigação de adaptar continua sendo da escola**. O
  aviso do Painel ("Uma função de IA está suspensa nesta escola") conta qualquer origem. Sem medida nova: o selo é uma linha de texto
  do cartão da função, e a 1366 × 768 só o miolo rola, e a 360 px nada rola de lado (`e2e/agentes.spec.ts`).
- **A suspensão que o professor e o aluno leem** (agentes, 7.0; RF11). A função da IA pode estar suspensa pela coordenação ou pela Turmma, e as telas
  de quem usa dizem o mesmo, sem dizer de quem é: o selo é **"Suspensa nesta escola"** (a lista de funções de "O que o Assistente fez" e da Turma de
  hoje, e o cartão da ferramenta), os avisos dizem "A função "<nome>" está suspensa nesta escola" e o que ainda se pode fazer, e a pausa do Tutor do
  aluno diz "O Tutor está suspenso." e, no texto, "Ele está suspenso nesta escola por enquanto. Não é um erro, e não é com você." O caminho de quem fala com quem fica ("Fale com a
  coordenação para saber quando volta"; ao aluno, "chame quem dá a aula"). A guarda `tools/guardas/suspensao-sem-autor.test.ts` reprova o texto de
  `apps/web/src` que volte a atribuir a suspensão à coordenação. O aviso do Painel da coordenação, que lê as duas origens, diz quem retoma: com a da
  escola, "Em Agentes, a escola a retoma."; só com a da Turmma, "Quem a retoma é a Turmma."; com as duas, "Em Agentes, a escola retoma a que é dela; a
  da Turmma, quem retoma é a Turmma." Sem medida nova: é texto no lugar do texto de antes.
- **O pedido que parou no limite da execução** (agentes, 11.0; RF6). A execução que termina em `LIMITE_DA_EXECUCAO` aparece onde a pessoa pediu, sem código e
  sem termo técnico, e a frase muda com quem lê: **na ferramenta e na conversa do professor**, a mensagem do catálogo, "Não deu para terminar este pedido. Tente de novo,
  com um pedido menor.", como a falha que pede mudança (`data-falha-do-pedido`, `role="alert"`): **sem "Tentar de novo"**, porque o mesmo pedido dá o mesmo corte, e quem quer
  tentar escreve um pedido menor e gera de novo (pedido novo, de chave nova); **no Tutor do aluno**, a mesma frase de quando o Tutor não consegue responder (`IA_INDISPONIVEL`), "O Tutor não conseguiu
  responder agora. Tente de novo.", com "Tentar de novo" (`data-falha-do-tutor="tentar"`) e **sem "pedido menor"**, que o aluno não tem como encurtar; **no resumo do Analista**, "Não deu para gerar o resumo agora. Tente de novo em
  instantes." em `pendente`, com "Tentar de novo", que pede outro resumo, de chave nova (o contêiner leva o atributo `data-falha-do-resumo`, sem valor, em toda falha do resumo que traz texto próprio: o corte e as que não se repetem). Nenhuma das três frases (a da ferramenta e a da conversa são a mesma) tem o código, ponto de exclamação ou culpa. Sem medida nova: é texto no lugar da mensagem
  que a falha de antes mostrava.

**Entrada** (era 11.8): está na 11.3.

---

## 12. As telas do MVP de apresentação (A1 a A5)

As telas deste roteiro mudam de pele na X1 e de estrutura nas X2 a X4 (D80). A coluna "Desenho"
cita as seções 11.2 a 11.8 da versão de setembro: o que delas continua valendo está na 11.5.

O roteiro do `ROADMAP.md` (D71 revista), passo a passo, com a tela e onde ela está desenhada. A
Parte B vale desde a D72 e a D73 (23/09/2026). **Não existe seed com escola pronta**: tudo que a
demonstração mostra entra pelo próprio produto, com dado inventado (D71 revista).

**Entregue.** A A0, a A0b e a A1 pelo processo completo; a A2 a A5 numa fatia só, pela D77, que
entrou na `develop` em 05/10/2026 (`13eab64`). O passo a passo que se apresenta, com os dados
sintéticos, está em `docs/roteiro-da-demonstracao.md`; o que ficou de fora de cada spec está no
`ROADMAP.md`.

| Passo do roteiro | Tela | Desenho | Spec |
|---|---|---|---|
| Nós criamos a escola e convidamos a coordenação, no painel da operação | Painel da operação (5a) | — | A0b |
| 1. A coordenação aceita o convite, entra com MFA e monta a escola: disciplinas, turmas, lista de nomes por turma, alocação e convite ao professor | Entrada e Estrutura | 11.8, 3, 11.1 | A1 |
| 1. O professor aceita o convite e confirma o vínculo; o aluno reivindica o nome pelo convite da turma, e o professor aprova | Entrada, Turmas e o convite da turma (P27) | 11.8, 1 | A1 |
| 1. A coordenação sobe o material com licença (D75) | Material | 3 | A2 |
| 2. Professora pede uma atividade; o chat pergunta; abre o cartão; gera com página citada; exporta | Home e conversa | 11.2, 11.3 | A2 |
| 2. Pede a versão adaptada escolhendo o tipo, e aprova | Cartão de Adaptação e cartão de entrega | 11.3, 11.4 | A2 |
| 3. Aluno responde a atividade e abre o Tutor, que recusa, conduz e cita | Área do aluno | 11.6 | A3, A4 |
| 4. Professora recebe do Tutor que oito travaram; o Assistente avisa que corrigiu e espera | O que o Assistente fez e o que o Tutor viu, pelo pé do sino (era "Seu time") | 11.4 | A3, A4 |
| 4. Abre os destaques e aprova, com o registro da validação | Aprovar | 11.5 | A3 |
| 4. Vê o acerto por habilidade | Turmas › a turma aberta, com **Hoje, Atividades e Alunos** (X3; na A3 eram Visão Geral e Alunos) | 1.7, 10.2 | A3, X3 |
| 5. Coordenação abre a governança, os agentes com as funções, e o resumo do Analista | Governança e Agentes | 11.7 | A5 |

Fora do MVP, com o lugar reservado no desenho: grade horária e "seu dia" (F2, F8), Calendário,
Buscar, anexo e busca na web na caixa de pedido, gráfico de série, modo sala, prova online,
Conformidade, Denúncias, Exportar.
