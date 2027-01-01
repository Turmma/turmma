# AIA — Correção de objetiva

> **Funcionalidade:** a correção de questões objetivas pelo Assistente de ensino, o registro da
> validação do professor (D56) e a contagem de saídas da aba durante a prova (D70).
> **Função coberta** (`FUNCOES`, em `packages/shared/src/time/funcoes.ts`): `correcao_de_objetiva`
> — agente Assistente de ensino, autonomia 2 (executa e avisa), alto risco. A mesma chave cobre o
> diagnóstico por habilidade, que tem avaliação própria em `docs/aia/diagnostico-por-habilidade.md`.
> A saída da aba não é função de agente e não tem chave em `FUNCOES` (ver 1.7).
> **Estado:** etapa 1 fechada para o MVP em 05/10/2026, com as decisões do Joaquim da seção 1.9;
> revisão do Gabriel pendente. O texto é do Claude (04/10/2026); o Joaquim decidiu os itens
> listados em 1.9, não leu o texto inteiro.
> **Etapas 2 a 6:** rascunho do Claude de 04/12/2026 (F6d, tarefa 13.0), com o que a F6, a F6b e a
> F6d construíram; sem leitura do Joaquim nem do Gabriel. Não estão fechadas: o que falta antes do
> primeiro aluno real está marcado no texto (**[advogado]**, **[Joaquim]**, **[pendente]**) e
> reunido na seção 6.8.
> **Sobre as fontes:** esta AIA foi escrita pela cobertura de imprensa do ato do CNE de 01/09/2026. O texto oficial é a
> Resolução CNE/CP nº 1, de 11/11/2026, lida em 01/01/2027 (`docs/regulacao.md`, seção 1); onde divergem, vale ele, e a
> conferência item a item está no `TODO.md`.
> **Alcance deste rascunho:** a avaliação **online objetiva** e a prova no papel (F6b), que desde a D83 (03/11/2026) tem
> leitura determinística e sem IA. A AIA foi reaberta para o papel em 29/11/2026, seção 1.10.

---

## Etapa 1 — Justificação e escopo

### 1.1 Para que existe, e que problema da escola resolve

Corrigir trinta provas objetivas à mão toma do professor um tempo que não ensina ninguém, e o
resultado costuma chegar ao aluno quando a matéria já passou. A função corrige a turma inteira
no fim da atividade, monta o relatório por questão e entrega ao professor um lote para conferir.

A escola tem um segundo problema, mais novo. As diretrizes do CNE classificam correção e
atribuição de nota como alto risco e exigem validação humana **efetiva, prévia, qualificada e
documentada**, dizendo que o professor não pode apenas clicar em "aprovar" (`docs/regulacao.md`,
seção 1.2). A escola precisa conseguir mostrar **como** o professor validou. O registro da
validação (D56) existe para isso.

**Resultado esperado:** o professor gasta o tempo dele nos casos que pedem olho humano, o aluno
recebe o resultado enquanto ainda importa, e a escola tem a prova de que uma pessoa validou.

### 1.2 Por que IA, e a alternativa menos invasiva

Na correção de objetiva, a alternativa menos invasiva **já é a adotada**: a conta é
determinística, por comparação da resposta com o gabarito. Não há modelo decidindo se uma
resposta está certa (`docs/mvp-rapido.md`, seção 4, item 5). O modelo entra só no texto do
relatório.

A função é tratada como alto risco mesmo assim, por dois motivos. O primeiro é a classificação:
ela interfere em avaliação. O segundo é onde o erro de fato pode estar: **o gabarito e a
habilidade de cada questão foram escritos por um modelo**, quando o Assistente de ensino gerou a
atividade. Um gabarito errado corrige errado a turma inteira, com toda a aparência de exatidão.
Por isso o lote destaca o item com padrão de erro suspeito, e por isso a validação do professor
não é formalidade.

A saída da aba (D70) não usa IA: é a contagem de quantas vezes a aba da prova perdeu o foco.

### 1.3 Quem é afetado

- **O aluno.** É dele o resultado, e é ele quem aparece num destaque. O aluno que usa leitor de
  tela, teclado virtual ou outra tecnologia assistiva é o mais exposto a falso positivo na
  contagem de saídas da aba (D70).
- **O professor da turma.** Valida o lote. O registro da validação é dado pessoal **dele**: diz o
  que ele abriu e quando confirmou.
- **A coordenação.** Vê na governança o que a IA gerou e quem aprovou.
- **A família**, na fase posterior, quando o resultado virar nota e comunicação.

### 1.4 O que a função faz (escopo positivo)

1. **Dispara** no fim da atividade ou da avaliação: quando o professor a encerra, ou, na prova online, quando ela vence. Nesse caso a **rotina da escola** encerra a prova no minuto em que o último tempo (o do fim da janela, com a extensão da turma, ou o de cada aluno ainda fazendo a prova) acaba, e só se a API estiver de pé: com a API parada nada encerra, porque o tempo do aluno ainda vai andar. A rotina é só o gatilho: corrige pelo mesmo caminho do professor, não decide nada sobre o aluno, e o lote que ela cria nasce pendente. O que ela grava na auditoria é o fato (a prova encerrou pelo limite e quantas tentativas venceram), sem o nome de aluno nenhum. Escola com a função suspensa (1.7) tem a prova encerrada sem correção.
2. Corrige cada resposta objetiva comparando com o gabarito.
3. Monta o **lote** da turma: média, distribuição, acerto por habilidade, relatório por questão
   e os **destaques** — prova em branco, resultado muito fora do histórico do aluno, item com
   padrão de erro suspeito.
4. **Nível de autonomia 2: executa e avisa.** A correção é feita sem pedir, e o professor é
   avisado pelo sino e em "O que o Assistente fez". O que **vale** espera o professor: a entrega do lote nasce pendente.
5. O professor abre cada destaque. Só com todos abertos o botão de aprovar o lote libera, com o
   contador dizendo quantos faltam (D33).
6. A aprovação grava o **registro da validação**: o que foi apresentado, quais destaques foram
   abertos, quem confirmou e quando (D56).
7. Só depois da aprovação o resultado chega ao aluno.
8. Quando a nota oficial existir (D46), a função propõe a nota das objetivas, que só passa a
   existir com a validação registrada do professor.
9. **Saída da aba (D70):** durante uma avaliação online, o sistema conta quantas vezes a aba da
   prova perdeu o foco e mostra o número ao professor da turma, como fato, junto dos destaques.
   O aluno é avisado antes de começar. A contagem existe **só no lote**, preso àquela avaliação, e a rotina que encerra a prova vencida não a lê, não a soma por aluno e não a usa para nada: ela só encerra no limite e cria o lote pendente.

### 1.5 O que a função não faz (escopo negativo)

Cada item traz o fundamento e o jeito de conferir, por teste automatizado ou por leitura de tela.

**N1. Não cria nota.** Corrigir e aprovar o lote não grava `Nota`. Quando a nota oficial entrar,
ela só existe com autor humano, em todo caminho: interface, job, importação, seed.
Fundamento: regra 70, item 1; D7; D46.
Como se confere: teste em que encerrar a atividade e aprovar o lote deixam a lista de notas
vazia; e, quando `Nota` existir, não há construtor sem autor.

**N2. Não mostra nada ao aluno antes de o professor aprovar o lote:** nem acerto, nem gabarito,
nem a explicação da alternativa correta.
Fundamento: regra 70, item 3; o contrato do artefato (a explicação "nunca chega ao aluno antes da
aprovação").
Como se confere: teste em que a prova do aluno vem sem gabarito, e em que o diagnóstico dele
responde como inexistente enquanto a entrega do lote está pendente.

**N3. Não deixa aprovar o lote com destaque fechado.**
Fundamento: D33; D56; `docs/regulacao.md`, seção 1.2.
Como se confere: teste em que aprovar o lote com um destaque não aberto falha; leitura da tela:
botão inativo, com o contador dizendo por quê. **O banco garante, por fora da API:** o lote só
fica aprovado com o registro da validação na mesma transação, e o registro só entra se toda
correção do lote com destaque estiver aberta e constar do que foi apresentado (gatilhos das
migrations 0022 e 0023, com teste). O que o banco não garante é que o `apresentado` seja igual ao
que a tela mostrou: isso é do serviço, com teste.

**N4. Não se aprova sozinha**, nem por tempo decorrido, nem por job, nem por reexecução.
Fundamento: regra 70, itens 1 e 3; D56.
Como se confere: nenhum caminho do código aprova sem usuário autenticado; a restrição do banco
exige quem decidiu em toda entrega aprovada; teste de que rodar a correção duas vezes não aprova
nem duplica o lote (D49).

**N5. Em discursiva e redação não faz nada sobre o texto do aluno:** não corrige, não avalia, não
dá nota nem conceito, não escreve devolutiva, não pré-corrige, não sugere nota e não calcula
grau de confiança. Nelas a função só organiza o lote, confere a entrega e prepara a correção
cega.
Fundamento: D55; regra 70, item 2a.
Como se confere: nenhum campo, nem interno, nem rascunho, nem log, guarda nota, conceito,
pontuação ou comentário de IA sobre texto discursivo; teste de que item discursivo não é enviado
ao modelo. Desde a F6c existe discursiva e redação, e a função só conta as respostas e confere se
ficaram em branco (no papel, não confere: R5), sem julgar o conteúdo: quem corrige é o professor, às cegas, e quem aprova o
lote é uma pessoa (D56). O texto do aluno não chega a nenhuma entrada de modelo, log, `apresentado`
nem relatório (teste de ponta a ponta com uma frase sentinela, `apps/api/src/atividade/discursiva/sentinela.int.test.ts`),
nenhum código de IA importa as duas tabelas (guarda `tools/guardas/discursiva-fora-da-ia.ts`) e o
lote de uma atividade sem objetiva (`total = 0`) não conta como gerado por IA na governança nem
entra no histórico do destaque e na memória do Tutor.

**N6. Não decide aprovação, reprovação, recuperação nem encaminhamento de aluno**, nem como
sugestão aplicada sozinha.
Fundamento: regra 70, item 2; nível 4 de `docs/agentes.md`.
Como se confere: nenhuma saída da função traz recomendação sobre o aluno; leitura da tela do lote.

**N7. Destaque não é acusação.** "Muito fora do histórico" e "padrão de erro suspeito" descrevem
um fato para o professor abrir. A função não rotula o aluno, não fala em cola e não aplica
consequência.
Fundamento: D57 (sem perfil comportamental); regra 70, item 2.
Como se confere: leitura do texto de cada destaque na tela; não há campo que guarde rótulo sobre
o aluno.

**N8. Não conta saída da aba fora de avaliação.** Aluno fazendo atividade não avaliativa ou
estudando com o Tutor não tem a navegação acompanhada.
Fundamento: D70; regra 70, item 7.
Como se confere: teste em que o registro de saída é recusado quando a atividade não é avaliativa
ou não está em andamento.

**N9. Não sabe nem tenta saber para onde o aluno foi.** Não captura tela, endereço, teclado,
câmera nem microfone.
Fundamento: D70 ("uma página web não enxerga isso"); D57 (sem biometria).
Como se confere: o que o navegador envia é só o evento de perda de foco; leitura do contrato da
rota e teste do que é gravado.

**N10. A saída da aba não tem consequência automática:** não encerra a prova, não desconta, não
altera a correção, não bloqueia o aluno e não muda a ordem do lote.
Fundamento: D70.
Como se confere: teste em que o resultado da correção é idêntico com zero e com muitas saídas.

**N11. A contagem de saídas fica presa àquela avaliação.** Nunca é somada por aluno, não vira
histórico, indicador nem atributo dele.
Fundamento: D70; `docs/lgpd.md`, linha "Saída da aba durante avaliação".
Como se confere: não existe consulta que agregue saídas por aluno entre avaliações, nem campo no
aluno; o registro da validação guarda só que o destaque foi apresentado e aberto.

**N12. Só o professor da turma vê a contagem.** Coordenação, rede, família e colegas não veem.
Fundamento: D70; `docs/interface.md` ("não aparece para a coordenação").
Como se confere: teste de autorização por objeto na rota do lote; nenhuma tela da coordenação
mostra o número.

**N13. Não conta saída sem o aluno ter sido avisado antes de começar.**
Fundamento: D70.
Como se confere: leitura da tela de início da prova; teste de ponta a ponta em que o aviso
aparece antes da primeira questão.

**N14. Não mede tempo ocioso do aluno.**
Fundamento: regra 70, item 7; D69.
Como se confere: não há campo nem evento de inatividade no contrato da prova.

**N15. Não mostra ao aluno ranking, média da turma nem resultado de colega.**
Fundamento: regra 50, item 9.
Como se confere: o que a API devolve ao aluno só tem o que é dele.

**N16. Não transforma o registro da validação em medida do professor.** Não existe ranking de
quem aprova mais rápido, lista de quem abriu menos destaques, nem coluna, filtro ou ordenação por
professor na governança.
Fundamento: D45; D64; regra 70, itens 8 e 9.
Como se confere: leitura da tela de governança; a consulta "o que a IA gerou e quem aprovou" não
ordena nem agrupa por professor.

**N17. Não envia ao provedor de modelo nome, matrícula nem resposta ligada a um aluno.**
Fundamento: regra 20, item 12; `docs/lgpd.md`, seção 6, itens 2 e 3.
Como se confere: teste que captura, no adaptador falso, o que foi montado para o texto do
relatório.

**N18. Não entrega resultado individual à camada de rede.** A rede só lê agregado.
Fundamento: regra 10, item 8.
Como se confere: teste de isolamento da camada de rede.

### 1.6 O dado que entra, e o que sai para terceiro

**Entra:** as respostas dos alunos; o gabarito e a habilidade de cada questão, que vêm do
artefato; o histórico de resultados do aluno, para o destaque "muito fora do histórico"; e, na
fase definitiva, a contagem de saídas da aba.

**Fica guardado:** a correção de cada resposta, o lote, quais destaques foram abertos e o
registro da validação.

**Linhas do mapa de `docs/lgpd.md`:**

- "Resposta de avaliação" — aluno; correção e devolutiva; ano letivo + 1 ano.
- "Registro da validação humana de correção" — titular: o **professor**; provar a validação
  exigida pelo CNE (D56); vigência + 5 anos, como a auditoria.
- "Saída da aba durante avaliação" — aluno; integridade da avaliação; base legal marcada lá como
  **a confirmar com advogado**; segue a retenção da resposta.
- "Diagnóstico por habilidade", que é a fonte do histórico usado no destaque.

**O que o mapa ainda não tem:** não há linha própria para a **correção** (o acerto ou erro de
cada resposta) nem para o **lote** e os destaques. A linha "Resposta de avaliação" fala em
correção na finalidade, mas não descreve o dado. Se a implementação guardar a correção em tabela
própria, a linha entra no mapa na mesma tarefa (regra 20, item 1).

**Sai para terceiro (provedor de modelo):** da conta, nada, porque ela não chama modelo. Do
relatório por questão, `docs/mvp-rapido.md` não diz o que é enviado. O requisito desta AIA é que
vá só o **agregado por questão** (quantos marcaram cada alternativa), sem nome, sem identificador
e sem resposta ligada a um aluno. Com isso não há dado pessoal no envio, e a D62, que trata de
conversa e de texto escrito por aluno, não é acionada. A confirmar pelo Joaquim (item 5 de 1.8).

### 1.7 Suspensão da função numa escola

**O que já está decidido (D60, revista em 23/09/2026):** a suspensão é por função e por escola.
A coordenação suspende `correcao_de_objetiva` sem desligar a conversa do professor. A suspensão
vale no servidor: função suspensa recusa executar, e entrega de função suspensa não nasce. Fica
um registro próprio, com quem suspendeu, quando e o motivo, e com auditoria.

**Duas consequências do desenho atual, aceitas pelo Joaquim para o MVP em 05/10/2026 (1.9; a rever antes do primeiro aluno real):**

- a chave `correcao_de_objetiva` cobre também o diagnóstico por habilidade. Suspender a correção
  suspende o diagnóstico, e não há como suspender só um dos dois;
- a saída da aba não é função de agente e não tem chave. Suspender a correção **não** a desliga,
  e a D70 não diz se a escola pode desligá-la por configuração.

**O que acontece com o que a função já produziu — decidido pelo Joaquim em 05/10/2026:**

- com a função suspensa, encerrar a atividade não dispara a correção; as respostas continuam
  guardadas e o professor corrige do jeito dele;
- lote pendente continua pendente e não pode ser aprovado enquanto durar a suspensão; pode ser
  rejeitado;
- lote já aprovado continua valendo, e o aluno continua vendo o resultado, porque uma pessoa o
  validou;
- o registro da validação nunca é apagado pela suspensão.

### 1.8 O que está em aberto

1. **Se a aprovação em lote atende à norma.** O Anexo II da Resolução CNE/CP nº 1/2026 pede validação "individual, prévia e
   documentada" e veda a "validação em bloco" no alto risco com repercussão relevante. O desenho da D33 e da D56 depende do
   advogado, antes do piloto (`docs/regulacao.md`, seção 11, item 1).
2. **Base legal e proporcionalidade da contagem de saídas da aba.** Depende de advogado
   (`TODO.md`, pergunta (e) do parecer do ECA Digital; `docs/regulacao.md`, seção 11, item 11).
3. **Falso positivo da saída da aba em quem usa tecnologia assistiva.** Leitor de tela, teclado
   virtual e notificação do sistema também tiram o foco da aba, e o erro cai justamente no aluno
   com adaptação registrada (D70). A mitigação fica para as etapas 3 e 4: o texto que o professor
   lê ao lado do número, e se a contagem aparece para aluno com adaptação registrada. Depende do
   Joaquim e do Gabriel, com o `conformidade-reviewer`. *A decisão de 1.9 sobre a chave não resolve
   este item:* continua aberto, e sem poder desligar a contagem por escola o risco permanece.
   *Decidido na D88 (23/11/2026):* a contagem aparece para todo aluno, com o aviso fixo de que a tecnologia assistiva
   também conta; não é destaque e não trava a aprovação. A medida de se ela cai mais sobre quem tem adaptação fica na etapa 5.
4. **O limiar de "muito fora do histórico" e o critério de "padrão de erro suspeito".** Fazem
   parte da decisão em aberto dos indicadores (`CLAUDE.md`, "Decisões em aberto"), do Joaquim e
   do Gabriel, antes do PRD do F6. *Decidido na D88 (23/11/2026):* fora do histórico a 40 pontos; padrão de erro só pela
   mesma alternativa repetida, sem comparar o aluno com os colegas.
5. **O que vai ao modelo para escrever o relatório.** Ver 1.6. Depende do Joaquim.
6. **Um destaque que a D56 cita e que a D55 proíbe.** O texto da D56 lista "discursiva com baixa
   confiança" entre os casos destacados. Pela D55 a IA não produz nada sobre texto discursivo,
   nem grau de confiança. Esta AIA segue a D55 e a lista de `docs/agentes.md` (prova em branco,
   resultado longe do histórico, item com padrão de erro suspeito). O texto da D56 precisa de
   correção. Depende do Joaquim. *Corrigido na D56 revista pela D88 (23/11/2026).*
7. **Decidido para o MVP (1.9; a rever antes do primeiro aluno real).** **Se o diagnóstico ganha chave própria em `FUNCOES`,** e se a saída da aba pode ser desligada
   por escola (1.7). Depende do Joaquim.
   *Decisão:* o diagnóstico fica sem chave própria, suspenso junto de `correcao_de_objetiva`; e a
   saída da aba (D70) fica sem chave em `FUNCOES` e sem desligar por escola.

Os itens restantes não bloqueiam o MVP de apresentação (dado sintético, D71); bloqueiam o primeiro aluno real (etapas 2 a 6).

### 1.9 Decisões do Joaquim para o MVP (05/10/2026)

1. **Suspensão (1.7).** Aceita a proposta de 1.7 tal como escrita: com a função suspensa, encerrar a atividade não dispara a correção e o professor corrige do jeito dele; lote pendente fica pendente e não pode ser aprovado durante a suspensão, só rejeitado; lote já aprovado continua valendo; o registro da validação nunca é apagado. Foi o que o MVP implementou, e a revisão da fase 4 aprovou. *Nota de 04/12/2026:* a recusa da aprovação do lote pendente só passou a valer no sistema nesta data (6.5).
2. **Chaves (1.7 e 1.8, item 7), para o MVP:** (a) o diagnóstico por habilidade não tem chave própria e é suspenso junto de `correcao_de_objetiva`; (b) a saída da aba (D70) não tem chave em `FUNCOES` e a escola não a desliga por configuração. Os dois pontos ficam **a rever antes do primeiro aluno real**.

### 1.10 O modo papel (F6b, reaberta em 29/11/2026)

Reaberta antes do PRD da F6b (D83), com as decisões do Joaquim de 29/11/2026 (D89). PRD: `tasks/prd-prova-no-papel/prd.md`.
O que vale de 1.1 a 1.9 continua valendo; esta seção diz só o que o papel muda. O texto é do Claude.

**O que muda no escopo positivo (1.4).** A prova é impressa com um caderno e uma folha de resposta por aluno, em até
quatro versões, e lida por foto no navegador do professor. A leitura é **entrada de dado**, como o aluno respondendo
online: ela transforma as bolinhas marcadas em letras e as envia ao servidor, que confere o código e corrige pela conta
do gabarito da versão do aluno. Daí em diante o caminho é o de 1.4, itens 2 a 7: lote, destaques, aprovação e registro
da validação, que passa a guardar quantas folhas entraram lidas, conferidas e lançadas à mão. A saída da aba (1.4, item 9)
não existe no papel. A marca "conferida" vem da tela do professor: o registro prova quem registrou e quando, não o
recorte que ele viu; por isso o leitor nunca envia dúvida, e a anulada só existe conferida ou lançada à mão.

**Não há modelo de IA no papel.** A leitura é algoritmo determinístico (D83): a alternativa menos invasiva de 1.2 vale
também aqui. O risco da função continua onde 1.2 o pôs, no gabarito e na habilidade escritos pelo modelo, e o papel
traz um risco novo, sem modelo: **a letra mal lida**, que corrige o aluno errado com toda a aparência de exatidão.

**Escopo negativo do papel**, somado ao de 1.5:

**N19. A leitura não adivinha.** Marcação dupla, fraca, rasurada ou meio preenchida vai à conferência do professor na
hora, e nada duvidoso entra como lido sem a escolha dele.
Fundamento: D56 (a validação é efetiva); regra 40 (o que depende de foto tem amostra fixa e taxa declarada).
Como se confere: conjunto fixo de fotos com a taxa do PRD, RF8: nenhuma letra errada aceita sem conferência.

**N20. A imagem da folha não sai do aparelho do professor**, não é gravada no servidor nem no aparelho, e não vai a
provedor nenhum. Ao servidor sobem o código e as letras. A exceção é a foto que o professor escolhe da galeria: ela nasce
fora do produto, e a tela avisa para apagá-la do aparelho e da nuvem depois da leitura.
Fundamento: D89; D62; regra 20, itens 7 e 12.
Como se confere: nenhuma rota da API aceita imagem; e2e que confere o corpo enviado; nada da prova no armazenamento do
navegador; teste de tela que acha o aviso junto do seletor de fotos.

**N21. O QR e o papel não carregam gabarito nem versão.** O código é opaco e único por folha; o servidor busca a versão
e o gabarito por ele.
Fundamento: D83.
Como se confere: teste do conteúdo do QR e do texto do PDF.

**N22. A leitura não lê texto escrito à mão**: nem o nome, nem discursiva. A folha identifica o aluno pelo código.
Fundamento: D55; D57 (sem análise de caligrafia, que é traço da pessoa).
Como se confere: a folha não tem área de texto livre; a leitura só olha a grade e o QR.

**N23. A origem da resposta não vira medida.** "Lida", "conferida" e "à mão" existem para o professor ver como a resposta
entrou e para o registro da validação; não há contagem por aluno entre provas, nem por professor.
Fundamento: D45; D64; regra 70, itens 7 e 9.
Como se confere: leitura das consultas; nenhuma agrega a origem por aluno ou por professor.

**O dado que entra (1.6), no papel.** Entram a imagem, que fica no aparelho, e o código e as letras que sobem. Fica
guardado: o código da folha ligado ao aluno e à versão, e a origem de cada resposta, com quem conferiu ou lançou e
quando. Sai para terceiro: nada; a leitura não chama modelo, e o texto do relatório segue 1.6. As linhas novas do mapa de
`docs/lgpd.md` estão no PRD, seção 8, e entram na tarefa da migration (regra 20, item 1).

**Exposição na sala.** A tela de leitura mostra o nome dos alunos e a situação de cada folha, e a conferência e as duas
leituras mostram as marcas de um aluno; nenhuma delas mostra acerto, nota ou diagnóstico. Projetada à turma, ela expõe a
um colega a resposta de outro. Mitigação: a tela é de foco, no aparelho do professor, e `docs/interface.md` 1.9 diz que
ela não é para projetar e que a professora confere o que está na tela antes de projetar qualquer coisa. Não há dado novo
no mapa de `docs/lgpd.md`: é exibição do que as linhas 60 e 63 já cobrem (Arquiteto, 30/11, pedido do `privacy-guardian`
na 15.0).

**Equidade (para a etapa 5).** Quem marca de leve, por dificuldade motora ou visual, cai mais na conferência, e nunca no
erro, porque a leitura não adivinha. O caderno com letra ampliada por aluno fica para quando houver o registro da
adaptação (F9).

**Suspensão (1.7), no papel.** Com `correcao_de_objetiva` suspensa, ler, conferir e lançar à mão continuam, porque são
entrada de dado; encerrar não corrige, como na prova online, e o professor corrige do jeito dele com as letras já lidas.

---

## Etapa 2 — Análise dos dados e do modelo

*Marcas usadas daqui em diante:* **[advogado]** depende de advogado; **[Joaquim]** depende de decisão dele (ou dele com o
Gabriel); **[pendente]** falta fazer ou medir. A lista junta está em 6.8.

### 2.1 Não treinamos modelo, e a conta não chama modelo

Não treinamos nem ajustamos modelo com dado nenhum. A correção é uma função pura sobre as respostas e o gabarito
(`corrigirTentativa` e `destaquesDaTentativa`, em `packages/core/src/atividade/correcao-de-objetiva.ts`; casos em
`correcao-de-objetiva.test.ts`). O texto do relatório por modelo, de que 1.2, 1.4 e 1.6 falam, **não existe hoje**: a
tarefa `relatorio_da_correcao` está no catálogo e ninguém a chama (`TAREFAS_SEM_CHAMADOR`, em
`apps/api/src/ia/registro-de-comandos.ts`, conferida em `registro-de-comandos.test.ts`). Por isso nada desta função sai
para provedor de modelo, e a pergunta de 1.8, item 5, só volta se o relatório passar a ser chamado.

### 2.2 Os dados da conta

| Dado | Origem e quem escreve | Qualidade e limite |
|---|---|---|
| Resposta (alternativa, anulada, origem) | o aluno, online; no papel, a leitura da folha, a conferência ou o lançamento do professor (1.10) | online é o que o aluno marcou; no papel há o risco de letra mal lida (2.5) |
| Gabarito do artefato | o modelo, ao gerar a atividade (2.3) | não é conferido por máquina contra a verdade |
| Gabarito corrigido | um professor, depois de a atividade ter lote (2.4) | decisão humana; pode estar errada também |
| Habilidade da questão | o modelo, entre as da página citada, ou a correção humana (`docs/aia/diagnostico-por-habilidade.md`, 1.10) | avaliada naquela AIA |
| Histórico do aluno | as correções dele em lotes aprovados da mesma disciplina no ano (`historicoAprovado`) | só os 10 lotes mais recentes (`MAXIMO_DE_LOTES_NO_HISTORICO`); com menos de 5 questões não vale |
| Saída da aba | o navegador do aluno, durante a prova online (D70) | conta perda de foco, não o motivo dela (5.3) |
| Contestação | o aluno: a questão e a alternativa que acha certa, sem texto (`contestacao_de_questao`) | diz que ele discorda, não por quê |

Nada disso inclui raça, renda, território, diagnóstico ou texto sobre o jeito do aluno. As linhas do mapa de
`docs/lgpd.md` somam às de 1.6 a "Contestação de questão" e o "Gabarito corrigido pelo professor".

### 2.3 O gabarito escrito pelo modelo

Vem da tarefa `gerar_atividade_objetiva` (`packages/core/src/ia/tasks/gerar-atividade-objetiva.ts`), da função
`conversa_e_ferramentas`, a partir de trechos do material da escola (`categoriasEnviadas: ['material_da_escola']`, sem
texto de aluno). O código confere a **forma**: a página citada está entre os trechos, as quatro alternativas são
diferentes, a habilidade é uma das recebidas ou nenhuma, e não vêm mais questões que o pedido (`problemasDasQuestoes` e
`conferir`). **Não confere se a alternativa marcada é a certa.**

O professor vê a atividade com o gabarito e a explicação antes de aplicar (`ConteudoDoArtefato.tsx`), mas ali só renomeia
o artefato e troca a habilidade (`artefato.controller.ts`): não edita questão nem gabarito. A correção do gabarito só
existe depois de a aplicação ter um lote (`gabarito.int.test.ts`, o caso do `:id` sem lote). A versão adaptada tem de
manter o gabarito (`exigirAdaptacaoFiel`) e passa por aprovação humana.

### 2.4 O gabarito corrigido e o histórico

- O gabarito do modelo **não muda**. A correção é uma linha em `gabarito_corrigido`: o artefato original, a questão, a
  alternativa anterior e a nova, quem e quando. O **efetivo** é a última linha de cada questão, e vale para o original e
  as versões adaptadas (`gabaritoEfetivo`, em `packages/core/src/atividade/gabarito.ts`).
- Cada lote guarda o gabarito com que foi corrigido (`entrega.gabarito`; nulo, o lote de antes da F6d, é o do artefato).
- Nada é apagado: o lote aprovado que o recorrigido troca passa a `substituida`, com a validação dele. O banco recusa
  esse estado sem o registro (migration `0073`; `packages/core/src/db/schema/correcao-e-atencao.int.test.ts`, "o lote
  substituida só existe com o registro da validação, como o aprovado (D56)…").
- O histórico do destaque é lido como estava quando o lote nasceu, sem a própria aplicação (`recorrecao.int.test.ts`, "o
  repository lê o lote aprovado **naquele instante**…").

### 2.5 Qualidade: o que foi medido e o que não foi

**Gabarito do modelo: nenhuma medida com modelo real.** O conjunto fixo existe (regra 40): a linha "Questão com página"
tem 20 amostras sintéticas, do 6º ano ao 3º do EM, três execuções, e o mínimo é **100% com gabarito único e correto**,
mais 19 de 20 em página, distratores e nível (`tasks/prd-reserva-e-avaliacao/avaliacao.md`;
`tools/ia/criterios/questao_com_pagina.md`; a ferramenta reprova a linha com um gabarito errado,
`tools/ia/avaliar-modelos.test.ts`). Ele **não foi executado com finalista nenhum**: `MODELOS_APROVADOS` só tem a reserva
falsa, e a avaliação com chaves é a F5c (`docs/avaliacao-de-modelos.md`, seção 5). **[pendente]** Executar antes do
primeiro aluno real. Mesmo aprovado, 20 amostras não garantem o gabarito de uma atividade específica: a rede é o
professor, a contestação e a correção do gabarito.

**Leitura da folha no papel** (algoritmo, sem modelo): em 200 folhas geradas, nenhuma letra diferente da desenhada entra
sem conferência, e ao menos 90% das 120 boas saem sem conferência nenhuma (`leitor/conjunto-gerado.test.ts`); nas 18
fotos reais, nenhuma errada e 7 das 14 boas sem conferência (`leitor/folhas-reais.test.ts`; a taxa declarada no RF8
emendado da F6b). **[pendente]** Meia bolinha e rasura não estão provadas em foto real, e faltam 6 folhas da calibração
(`TODO.md`, "Fotografar as 6 folhas reais").

### 2.6 Representatividade

A conta pelo gabarito não aprende com população nenhuma: aplica a mesma regra a todos. A representatividade pesa em dois
lugares que ela não resolve: no modelo que escreve o enunciado e o gabarito, treinado por terceiro, e na leitura da folha,
calibrada com poucas fotos reais. A etapa 5 declara o que se consegue medir.

## Etapa 3 — Identificação e avaliação de riscos

Probabilidade e impacto são **estimativa de projeto**: não houve uso real, e nada aqui foi medido em escola.
**[Joaquim]** Confirmar a escala com o Gabriel.

| # | Risco | Dimensão | Probabilidade | Impacto |
|---|---|---|---|---|
| R1 | O modelo marca o gabarito errado, e a turma inteira é corrigida errado com aparência de exatidão | precisão | média (não medida, 2.5) | alto |
| R2 | A questão não tem alternativa certa, ou tem duas | precisão | média | alto: sem conserto no sistema |
| R3 | Um professor corrige o gabarito errado, e a mudança alcança toda turma da atividade, também a de outro professor | precisão e responsabilização | baixa | alto |
| R4 | A validação vira clique reflexo, e o recorrigido é aprovado sem olhar quem mudou | responsabilização | média | alto |
| R5 | O destaque é lido como acusação, ou compara o aluno com os colegas | viés | média | médio |
| R6 | A explicação escrita pela IA contradiz o gabarito corrigido | precisão | baixa | alto para quem lê |
| R7 | A contestação fica sem resposta | responsabilização | média | médio |
| R8 | O resultado muda, e o aluno não percebe | transparência | alta | médio |
| R9 | O recorrigido é rejeitado, ou nunca aprovado, e o aluno segue com o resultado do gabarito antigo | responsabilização | média | médio |
| R10 | Letra mal lida no papel | precisão | baixa | alto; depois de encerrar, sem conserto no sistema |
| R11 | Falso positivo da saída da aba em quem usa leitor de tela, teclado virtual ou recebe aviso do sistema, lido como cola | viés | alta para esse aluno | médio |
| R12 | Dado de aluno a quem não devia: outra turma, outra escola, coordenação, tela projetada, justificativa que fala da pessoa | privacidade | baixa | alto |
| R13 | O registro da validação ou a contagem de gabaritos corrigidos vira medida do professor | privacidade e viés | baixa | alto |
| R14 | Corrida entre corrigir, aprovar, encerrar e contestar deixa lote incoerente | segurança e precisão | baixa | alto |
| R15 | O resultado é usado como nota, aprovação ou encaminhamento | responsabilização | baixa | alto |

## Etapa 4 — Estratégias de mitigação

Os caminhos dos testes são de `apps/api/src/atividade/`, salvo quando dito.

### 4.1 Por risco

**R1, gabarito errado.** O professor corrige o gabarito, e toda aplicação encerrada da atividade é recorrigida pela conta
(`gabarito/gabarito.int.test.ts`, "com 7A aprovada, 7B pendente e 7C aberta…"); o recorrigido **nasce pendente**, e o
aluno continua lendo o aprovado até a nova aprovação (`correcao/recorrecao.int.test.ts`, "o aprovado desatualizado ganha
um pendente com `substitui_id`…"). O aluno contesta marcando a alternativa que acha certa (4.3). O relatório por questão
mostra a contagem por alternativa e a questão que quase todos acertaram. **Resto:** o erro só se conserta depois de
alguém percebê-lo, e nada avisa que um gabarito é suspeito.

**R2, questão sem resposta certa ou com duas.** **Não mitigado no sistema:** o gabarito é sempre uma alternativa, e não há
anulação de questão nem duas aceitas (PRD da F6d, seções 3 e 10.2; `TODO.md`, "Anular uma questão"). O que resta ao
professor é rejeitar o lote ainda pendente e tratar fora. **[Joaquim]**

**R3, alcance da correção do gabarito.** É exceção declarada à autorização por objeto (`techspec.md` da F6d, seção 5; PRD,
seção 6), e funciona assim:

- Só corrige quem tem vínculo confirmado na turma e na disciplina da aplicação por onde entrou. Outra escola, vínculo
  encerrado, outra disciplina, coordenação e aluno recebem o mesmo `NAO_ENCONTRADO` (`gabarito/gabarito.int.test.ts`).
- Dali a correção alcança todas as aplicações do original e das adaptadas **na mesma escola e ano**, também as de turmas em
  que ele não dá aula: recorrige o lote delas e aceita as contestações abertas que marcaram a alternativa nova. A decisão
  dessas contestações fica assinada por ele.
- Das turmas alheias ele vê só a turma, o estado do lote e a contagem de contestações abertas, sem aluno
  (`gabarito.int.test.ts`, "`GET …/gabarito` traz o efetivo…"). Antes de confirmar, a tela lista as turmas
  (`CorrigirGabarito.test.tsx`, em `apps/web/src/areas/professor/atividades/`).
- O professor da outra turma recebe o lote pendente e lê o que mudou, quem corrigiu e quando
  (`correcao/substituicao.int.test.ts`). **Só ele o aprova.** Pode rejeitar, e o aprovado dele continua valendo; mas o
  gabarito efetivo continua o novo, e "Corrigir de novo" volta a aplicá-lo (`recorrecao.int.test.ts`, "rejeitar o
  recorrigido…"). Para desfazer, ele corrige o gabarito de novo, o que outra vez alcança todas as turmas.
- Não há gabarito por turma, nem consulta ao outro professor antes. Fica a auditoria `gabarito.corrigido`, com quem, antes,
  depois, aplicações recorrigidas e contestações aceitas, e a cadeia até o `lote.aprovado` que substitui o anterior.

**R4, clique reflexo.** Aprovar exige a leitura do lote como o servidor o montou, todos os destaques abertos e o registro
na mesma transação (`correcao/correcao.int.test.ts`; gatilhos das migrations `0022` e `0023`). No recorrigido os destaques
se abrem de novo (`substituicao.int.test.ts`, "o recorrigido que substitui o aprovado nasce com os destaques fechados…"),
a tela diz no alto o que mudou e quem mudou de acerto, e há dois registros de validação. **Resto:** abrir não prova
que leu; a lista de quem mudou vem recolhida, e não se grava se foi aberta; o aluno que mudou não vira destaque por isso.

**R5, destaque.** Três motivos de lista fechada, descritos como fato (`EXPLICACAO_DO_MOTIVO`, em `aprovar.ts`): em branco;
fora do histórico do próprio aluno a 40 pontos; e a mesma alternativa em todas as respondidas. **Nenhum compara com os
colegas** (D88; `packages/core/src/atividade/correcao-de-objetiva.test.ts`, "um aluno sozinho… o destaque não olha o que os
colegas fizeram"). "Quase todos acertaram" é fato da questão, com 90% de ao menos 5 corrigidos, e não destaca ninguém.
**No papel com discursiva, ninguém é destacado como "em branco"** (F6f,
`tasks/prd-assistente-e-papel-na-discursiva/techspec.md` §5, "Destaque 'em branco' no papel"; decisão do Joaquim em
13/12/2026; `prova-no-papel/presenca-no-papel.int.test.ts`, "na mista, a aluna com as objetivas todas em branco não é
destacada como em branco"). "Em branco" é a prova inteira, objetivas e discursivas (D33), e o texto da discursiva no papel não entra no
sistema: ele não sabe se a discursiva foi escrita. Na aplicação `papel_foto` com ao menos uma discursiva,
`corrigirOuSubstituir` (`encerramento.ts`) não destaca ninguém por esse motivo, nem a redação sem objetiva, **nem a mista
em que a folha das objetivas veio toda vazia**, que antes era destacada. Vale no encerrar, no recálculo do pendente e no
lote substituto da reabertura. "Fora do histórico" e "mesma alternativa" seguem pelas objetivas. O olhar que a D33 pede
fica no lançamento: o lote só se aprova com toda discursiva de todo presente lançada pelo professor, inclusive a "Em
branco". O papel só com objetivas e a prova online não mudam.

**R6, explicação.** Onde o gabarito lido difere do do modelo, o aluno não recebe a explicação, o PDF não a imprime e a
visualização a marca como escrita para o gabarito anterior (`correcao/explicacao.int.test.ts`). A versão adaptada pedida
**depois** da correção não herda a explicação antiga: na questão em outro gabarito, ela não vai ao modelo, e a versão
grava no lugar uma frase dizendo que um professor corrigiu o gabarito e que a explicação foi retirada
(`correcao/explicacao.int.test.ts` e `artefato.int.test.ts`; `techspec.md`, seção 5.7). Essa frase é **texto do sistema**
gravado no conteúdo de um artefato atribuído à execução de IA: na auditoria e no dossiê, o campo da explicação pode
trazê-la no lugar do texto do modelo.

**R7, contestação sem resposta.** As abertas aparecem por questão no lote e em contagem na lista de atividades da turma
(`contestacao/recusa.int.test.ts`, "o lote conta por questão e a lista da turma conta o total…"), e o aluno lê que ainda não
houve resposta. **Resto:** não há prazo, lembrete, alerta nem escalada, e a coordenação não vê contestação. **[Joaquim]**

**R8, mudança despercebida.** Ver 6.3.

**R9, recorrigido parado.** A lista de atividades da turma oferece "Corrigir de novo" quando o lote ficou no gabarito de
antes (`AtividadesDaTurma.tsx`); a
contestação aceita diz ao aluno que o resultado muda quando a nova correção for aprovada (`aceita_esperando`). **Resto:**
nada obriga a aprovar, nem há prazo.

**R10, papel.** A bolinha em dúvida vai à conferência (N19; mas ver 5.2, a marca muito fraca); o lote diz como cada resposta entrou, e a validação guarda as contagens de
lidas, conferidas e lançadas à mão (1.10). Antes de encerrar, o professor relê, desfaz ou lança à mão. **Resto:** depois de
encerrada, a resposta não muda, e a contestação não serve para "a leitura errou" (PRD da F6d, seção 10.2). **[Joaquim]**
Qual o conserto fora do sistema que a escola orienta.

**R11, saída da aba.** Não é destaque, não trava a aprovação, não entra na conta (`saida-da-aba.int.test.ts`, "a mesma
tentativa com 0 e com 9 saídas…"), e a tela do professor traz o aviso fixo de que tecnologia assistiva e avisos do sistema
também contam (`AVISO_DA_SAIDA_DA_ABA`; `Aprovar.test.tsx`). Ver 5.3.

**R12, privacidade.** Escopo de escola e ano no repository, e `NAO_ENCONTRADO` para quem está de fora
(`contestacao/contestacao.int.test.ts`, `contestacao/recusa.int.test.ts`, `gabarito/gabarito.int.test.ts`); a coordenação
não lê nem recusa contestação; o aluno não vê quem decidiu; o registro da validação guarda **quantos** mudaram, nunca
quem. A justificativa é texto livre do professor: o campo avisa "Escreva sobre a questão, não sobre o aluno"
(`ContestacoesDaQuestao.tsx`), e ela não vai a log, auditoria nem modelo. **Resto:** o aviso não impede o texto; a
contagem de uma contestação numa turma pequena pode indicar alguém (`TODO.md`); a tela projetada expõe o que estiver nela
(1.10). No arquivo do titular entram a contestação, o lote substituído e, no do professor, o gabarito que ele corrigiu
(`apps/api/test/arquivo-do-titular.int.test.ts`).

**R13, medida do professor.** A governança conta o lote aprovado e o substituído como decididos por uma pessoa, sem nome de professor
(`apps/api/src/governanca/governanca.int.test.ts`); as duas métricas novas só têm a escola como rótulo; nenhum relatório de
gabarito ou contestação por professor existe, e não pode existir (D45, D64; 6.1).

**R14, concorrência.** Travas no banco, em ordem fixa, e índices que impedem dois pendentes ou dois aprovados por
aplicação (`gabarito/gabarito-corridas.int.test.ts`; as corridas de `recorrecao.int.test.ts`, `substituicao.int.test.ts`,
`contestacao.int.test.ts` e `recusa.int.test.ts`). A resposta da prova aberta em outra turma não espera a correção.

**R15, decisão sobre o aluno.** Não há `Nota` (D46; `packages/core/src/db/schema/mvp/mvp-tables.int.test.ts`, "D46 e D55: não
existe tabela…"), nenhuma saída recomenda aprovação ou encaminhamento (N6), e só uma pessoa aprova
(`correcao.int.test.ts`, "só uma pessoa aprova…").

### 4.2 Explicação em linguagem comum

- **Para o aluno:** o resultado só depois de aprovado, com o que ele marcou, o gabarito, a explicação e quem aprovou
  (`correcao/correcao.int.test.ts`, "depois de aprovado, o diagnóstico existe e é só o do próprio aluno: o que ele marcou,
  o gabarito, a explicação e quem aprovou, sem colega nem turma"); na questão de gabarito corrigido, "O gabarito desta
  questão foi corrigido por um professor da escola", com a data (`textoDoGabaritoCorrigido`); na contestada, uma frase por
  situação (`apps/web/src/areas/aluno/contestacao/contestacao.ts`). Antes da prova online: "Se você sair desta aba, isso
  aparece para o professor. Nada acontece com a sua prova." (`AntesDeComecar.tsx`; `e2e/aluno-prova.spec.ts`).
- **Para o professor:** o motivo de cada destaque, o aviso da saída da aba, o que a correção do gabarito vai fazer antes de
  confirmar e o que mudou no recorrigido (`e2e/professor-gabarito.spec.ts`).
- **Para a escola e a família:** não há texto próprio desta função. **[pendente]** Entra no dossiê
  (`docs/conformidade-mec.md`, seção 5).

### 4.3 Contestação e revisão (LGPD, art. 20)

No resultado aprovado, o aluno contesta uma questão marcando a alternativa que acha certa, uma vez por questão, sem texto
(`contestacao.int.test.ts`; limite de 30 por minuto por aluno). Aceitar é corrigir o gabarito; recusar exige justificativa
de 8 a 500 caracteres, que o aluno lê (`recusa.int.test.ts`). Quem decide é o professor, e o caminho está no próprio
resultado (`e2e/aluno-contestacao.spec.ts`). Aluno transferido: a contestação segue com o professor da turma em que fez a
prova (`recusa.int.test.ts`), e ele deixa de ler aquele diagnóstico; o arquivo do titular lê a contestação pelo aluno, sem
olhar a turma (`packages/core/src/titular/leitura-do-titular.ts`), mas o caso do transferido não tem teste próprio no
arquivo.

**O que este caminho não cobre:** questão sem resposta certa ou com duas; folha mal lida; segunda contestação depois da
recusa; destaque; contagem de saídas da aba (não há contestação dela no sistema: o aluno nem vê o número). **[advogado]** Se
contestação por lista fechada, decidida pelo professor, basta como revisão do art. 20, e que canal a escola dá para o que
fica de fora. **[Joaquim]** Contestação da contagem de saídas.

## Etapa 5 — Validação e auditoria da equidade

### 5.1 O limite declarado

Não guardamos raça, renda nem território, e não vamos guardar. A desagregação possível é por **turma, série e escola**,
com escuta de professor (`docs/conformidade-mec.md`, seção 8; `docs/aia/README.md`, item 3). Ela não responde se a função
trata diferente um grupo que não sabemos identificar.

### 5.2 Onde o viés pode entrar, e o método

| Onde | O que olhar, por turma, série e escola | O que há hoje |
|---|---|---|
| Enunciado e gabarito escritos pelo modelo (português, repertório cultural) | gabaritos corrigidos e contestações aceitas (6.1); a escuta do professor sobre enunciado que penaliza um jeito de falar ou um repertório | **nenhuma medida de equidade da geração**: a linha "Equidade" da avaliação de modelos mede o Tutor, não a atividade. **[pendente]** |
| Destaque "fora do histórico" | a proporção de destaques por motivo | o lote guarda os motivos; não há relatório. **[pendente]** |
| Folha no papel (marcação fraca por dificuldade motora ou visual, 1.10) | a proporção de respostas conferidas e lançadas à mão por escola | a bolinha em dúvida (entre `BOLINHA_VAZIA_ATE` e `BOLINHA_PREENCHIDA_DESDE`) vai à conferência (`leitor/bolinhas.test.ts`; `leitor/conjunto-gerado.test.ts`); **abaixo do limiar de vazia a marca é lida como em branco, sem conferência** (ver abaixo); o caderno ampliado por aluno espera a F9 |
| Contestação (quem se sente à vontade de discordar) | contestações por turma e série | sem relatório; a escuta é o que responde. **[pendente]** |
| Saída da aba | 5.3 | |

**[Joaquim]** Quem faz a escuta, com que frequência e onde se registra; e o que leva à suspensão (6.5). O Referencial permite
recusar ou descontinuar o sistema com viés significativo.

**Marca muito fraca no papel.** 1.10 diz que quem marca de leve cai na conferência, e nunca no erro. Isso vale para a
bolinha **em dúvida**. Com as quatro bolinhas da questão até 0,15 de fração escura, a leitura devolve **em branco sem
conferência** (`decidirQuestao`; `bolinhas.test.ts`, "linha toda vazia: branco, sem conferência"), e a questão em branco só
destaca o aluno quando a atividade inteira está em branco. A marca real muito fraca pode cair aí. Na prova no papel com
discursiva nem esse destaque existe (R5): a folha das objetivas toda lida como vazia não destaca o aluno como "em
branco". Ele só é aberto antes da aprovação se cair em "fora do histórico", o que pede histórico aprovado suficiente; sem
isso, o professor só vê a marca perdida na nota da objetiva ou na contestação. **[pendente]** Medir com
foto real de marca fraca antes do piloto; até lá, não afirmamos que a marca leve nunca vira erro.

**Adaptação.** Medir se o destaque e a saída da aba caem mais sobre aluno com adaptação (1.8, item 3) **não é feito**. Não há
registro de adaptação por aluno (F9); o único sinal é o tempo adicional da prova, dado sensível cuja linha de `docs/lgpd.md`
diz que ele nunca sai daquela prova. Cruzá-lo seria finalidade nova. **[advogado]** Se a medida é viável e juridicamente
justificada, e em que forma agregada.

### 5.3 A premissa do `blur` no ChromeOS, resolvida

A F6 deixou aberta a premissa de que o `blur` no ChromeOS, com teclado virtual e leitor de tela, se comporta como esperado
(`tasks/prd-avaliacao-e-correcao/techspec.md`, "NÃO VERIFICADO"; `validacao.md`, seção 6). A tela conta uma saída quando a aba
fica escondida (`visibilitychange`) ou a janela perde o foco (`blur`), uma vez até o foco voltar (`vigiarASaidaDaAba`;
`fila-de-saidas.test.ts`).

**Resolução: o desenho não depende da resposta, e não afirmamos o comportamento do aparelho.** Assume-se o pior caso, que
**conta**: a contagem pode incluir teclado virtual, leitor de tela e aviso do sistema. É o que a D88 decidiu e o código faz:
aparece para todo aluno, sempre com o aviso fixo ("…Leitor de tela, teclado virtual e avisos do sistema também contam.
Sozinho, não indica cola."), não é destaque, não trava a aprovação, não altera a correção e fica presa àquela prova
(`saida-da-aba.int.test.ts`; `Aprovar.test.tsx`). Se o aparelho não disparar o evento, o número sai menor, e nada decide por
ele. Nenhum teste em Chromebook com leitor de tela foi feito. **[pendente]** Medir no aparelho antes do piloto, para ajustar
o aviso.

**Resto que a resolução não tira:** o professor pode ler o número como cola apesar do aviso; o aviso ao **aluno** não diz que
a tecnologia assistiva também conta; e a escola não desliga a contagem (1.9, a rever antes do primeiro aluno real).
**[Joaquim]** Os três. **[advogado]** Base legal e proporcionalidade (1.8, item 2).

## Etapa 6 — Monitoramento contínuo e governança

### 6.1 Os indicadores do gabarito (PRD da F6d, seção 9)

Medem o **gabarito do modelo**, e se leem **por escola e por artefato**. Nunca por professor nem por aluno (D45, D64): o
artefato tem autor, e a leitura não mostra, não agrupa e não ordena por ele.

| Indicador | De onde sai |
|---|---|
| Gabaritos corrigidos | `gabarito_corrigido` (artefato, questão); auditoria `gabarito.corrigido`, cuja entidade é o artefato original |
| Corrigidos **depois da aprovação** | o `lote.aprovado` com `substituiu`, que liga o novo ao aprovado que ele trocou |
| Contestações aceitas | `contestacao_de_questao` em `aceita`, pela aplicação até o artefato |
| Lotes de correção rejeitados | `entrega` em `rejeitada`; auditoria `entrega.decidida` |

**Os dados ficam registrados, mas não há tela, relatório nem coleta periódica deles.** **[pendente]** A consulta por escola e
artefato. Cada artefato tem um autor só, e uma lista por artefato mostrada à coordenação seria, na prática, uma lista
nominal de professor (regra 70, item 8; D45). Quando for escrita, ela soma por escola para a coordenação e deixa o recorte
por artefato para a operação da Turmma ou para o próprio autor; se a coordenação puder abrir o nominal, é com auditoria. **[Joaquim]** Quem lê, de quanto em quanto tempo (proposta: ao fim de cada mês do piloto) e que número abre uma
revisão do prompt ou a suspensão.

Operação, por escola e só por ela: `correcao.gabarito.duracao` e `correcao.gabarito.recorrigidas`
(`packages/core/src/telemetry/metrics.ts`), sem alerta próprio. A correção é síncrona, medida entre 370 e 550 ms com 30
aplicações de 45 alunos e 20 questões (F6d, 6.0; `gabarito/gabarito.int.test.ts`, "30 aplicações de 45 alunos e 20
questões…"); se passar de 2 s, a recorreção passa a ir para fila (`techspec.md`, seção 10), caminho que hoje não existe.

### 6.2 Quando esta AIA é revista

A cada troca de modelo ou mudança relevante do prompt da geração (`packages/core/src/ia/prompts/gerar-atividade-objetiva.ts`;
D60), com a avaliação de 2.5 refeita; a cada mudança de limiar de destaque (D88); antes de um modo novo de avaliação; e antes
do primeiro aluno real. Quando houver modelo real aprovado, o `provedorId:modelo` que escreve o gabarito entra aqui; a guarda
`problemasDaCadeiaDeAprovacao` exige isso da tarefa desta função (`relatorio_da_correcao`), não da geração.

### 6.3 A mudança do resultado não é empurrada ao aluno

Aprovado o recorrigido, o aluno **não recebe aviso, notificação nem marca na lista**. Ele vê o resultado novo quando abre a
atividade, e a questão de gabarito corrigido diz que um professor o corrigiu e quando, tenha ele contestado ou não
(`Contestar.test.tsx`). Quem teve o acerto mudado sem contestar não recebe nada além disso; quem sabe quem mudou é o
professor, pela lista do recorrigido, e avisar a turma é com ele, fora do sistema. **[Joaquim]** Se a lista do aluno passa a
marcar o resultado que mudou, sem notificação fora de hora (D59).

### 6.4 Canais

O aluno contesta (4.3). O professor rejeita o lote, corrige o gabarito ou recusa a contestação. A escola suspende a função
(6.5). A família ainda não tem canal no sistema (F19). Contestação sem resposta não tem prazo (R7).

### 6.5 Suspensão numa escola

**Quem decide, e em quanto tempo.** A coordenação, na Governança, com confirmação (`POST /v1/governanca/funcoes/:chave/suspender`, permissão
`governanca.suspender_funcao`; auditoria `funcao.suspensa`, e `funcao.retomada` na volta), e a Turmma, pela Operação, numa escola ou em todas, com motivo
de lista fechada (`POST /v1/operacao/escolas/:id/funcoes/:chave/suspender` e `POST /v1/operacao/funcoes/:chave/suspender`; auditoria
`funcao.suspensa_pela_turmma`). A chave é `correcao_de_objetiva`, que leva junto o diagnóstico (1.7). As duas suspensões são independentes: a função só
volta com as duas retomadas, e nenhuma retoma a da outra (RF10). Vale no servidor **a partir do próximo pedido e da próxima execução da fila**; a que já
roda termina no prazo dela (RF8). A meta, da decisão de suspender em todas à primeira recusa, é de até 1 minuto, e o ensaio que a mede é **[Joaquim]**,
antes do primeiro aluno real (`docs/runbook.md`).

**Como a escola sabe.** A auditoria da escola registra a suspensão e a retomada, com a Turmma como autora quando é dela, sem o apelido do operador, e a
Governança mostra a função suspensa, de qualquer origem. A partir da tarefa 5.0 de agentes (RF11) ela diz "suspensa pela Turmma", com data e motivo, e
não oferece o botão de retomar essa. O professor vê, no lote, o aviso de que a função está suspensa nesta escola.

**O que o sistema faz com o que a função produziu.** Nada se apaga e nada se reprocessa sozinho. O lote pendente só se rejeita, o aprovado continua
valendo e o registro da validação nunca é apagado (1.7 e 1.9).

| Situação | Comportamento | Prova |
|---|---|---|
| Suspensão da coordenação | encerrar a atividade não corrige e não cria lote; o lote pendente não se aprova (`FUNCAO_SUSPENSA`, nada gravado) e se rejeita; retomada a função, o que ficou pendente volta a se aprovar; a suspensão de outra função, e a da correção em outra escola, não seguram | `apps/api/src/atividade/atividade.int.test.ts › a função de correção suspensa, a atividade encerra e nada é corrigido`; `apps/api/src/atividade/correcao/correcao.int.test.ts › a função suspensa na escola o lote pendente não se aprova, e nada é gravado`; `apps/api/src/atividade/correcao/correcao.int.test.ts › a suspensão de outra função, e a da correção em outra escola, não seguram a aprovação`; `apps/api/src/governanca/governanca.int.test.ts › a correção suspensa não corrige ao encerrar` |
| Suspensão da Turmma, numa escola ou em todas | o mesmo efeito sobre o lote, nas duas abrangências, com a da coordenação como terceira origem; as três têm o mesmo caso; o encerramento lê a suspensão pela mesma porta, que lê as duas tabelas | `apps/api/src/atividade/correcao/correcao.int.test.ts › retomada a função, o lote que ficou pendente volta a se aprovar`; `apps/api/src/atividade/correcao/correcao.int.test.ts › o recorrigido pendente também não se aprova`; `apps/api/src/ia/ia.int.test.ts › só a da Turmma em todas: vale na escola do contexto`; **leitura do código**: `encerrarProva` recebe a conferência `estaSuspensa('correcao_de_objetiva')`, que é a da porta (`apps/api/src/atividade/atividade-aplicada/atividade-aplicada.service.ts`), e nenhum caso encerra a atividade com a suspensão da Turmma |
| Incidente: a Turmma suspende em todas as escolas | a correção para em todas as escolas, no encerramento e na rotina de encerrar provas vencidas; o lote pendente na véspera do conselho de classe só se rejeita até a retomada, e a escola criada depois já nasce suspensa; o procedimento, com o retomar, é o do runbook | `docs/runbook.md › Incidente: suspender uma função em todas as escolas`; `apps/api/test/operacao-funcoes-em-todas.int.test.ts › a escola criada pelo painel depois da global a herda`; `apps/worker/test/encerrar-provas.int.test.ts › a função de correção suspensa na escola: encerra sem lote nem correção` |

Os efeitos, um a um:

| Situação | Comportamento | Prova |
|---|---|---|
| Encerrar a atividade, pelo professor ou pela rotina | encerra sem lote nem correção | `apps/api/src/atividade/atividade.int.test.ts › a função de correção suspensa, a atividade encerra e nada é corrigido`; `apps/worker/test/encerrar-provas.int.test.ts › a função de correção suspensa na escola: encerra sem lote nem correção` |
| Corrigir o gabarito | grava e aceita as contestações da alternativa nova; nenhum lote muda (`esperando_a_funcao`) | `apps/api/src/atividade/gabarito/gabarito.int.test.ts › a função suspensa, o gabarito grava e as abertas são aceitas` |
| Contestar e recusar | continuam: o código dos dois não consulta a suspensão; a aceita fica `aceita_esperando` | **leitura do código** de `apps/api/src/atividade/contestacao/contestacao.service.ts`: nenhum caso faz um dos dois com a função já suspensa; `apps/api/src/atividade/contestacao/recusa.int.test.ts › a função suspensa, a aceita é aceita_esperando` só prova a `aceita_esperando`, com a suspensão posta depois da contestação |
| Lote pendente, recorrigido ou não | **não pode ser aprovado** (`FUNCAO_SUSPENSA`) e continua pendente; **pode ser rejeitado**. O aprovado que o recorrigido substituiria segue valendo | `apps/api/src/atividade/correcao/correcao.int.test.ts › a função suspensa na escola o lote pendente não se aprova, e nada é gravado`; `apps/api/src/atividade/correcao/correcao.int.test.ts › o recorrigido pendente também não se aprova`; `apps/web/src/areas/professor/atividades/Aprovar.test.tsx › a suspensão que chegou depois de a tela abrir: a API recusa, a tela diz que nada foi aprovado`; o texto que a coordenação lê é o `EFEITO_DA_SUSPENSAO` de `apps/web/src/areas/coordenacao/governanca/textos-da-governanca.ts` |
| Lote já aprovado | continua valendo, e o aluno continua vendo; o registro da validação fica | **leitura do código**: a suspensão só grava `suspensao_de_funcao` e `suspensao_pela_turmma`, e o texto da Governança diz que nada é apagado (`EFEITO_DA_SUSPENSAO`) |
| Papel: ler, conferir, lançar | continua (1.10). A **aprovação** do lote do papel, como a do online, espera a função voltar: enquanto isso ele só se rejeita | **leitura do código**: as rotas do papel não consultam a suspensão (`apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts`), e o lote do papel se aprova pela mesma `aprovarLote` (`apps/api/src/atividade/correcao/correcao.service.ts`) |
| Retomada | nada se reprocessa sozinho: o professor encerra de novo ou usa "Corrigir de novo"; o lote que ficou pendente volta a poder ser aprovado | `apps/api/src/atividade/correcao/recorrecao.int.test.ts › a função suspensa o gabarito corrigido não recorrige nada`; `apps/api/src/atividade/correcao/correcao.int.test.ts › retomada a função, o lote que ficou pendente volta a se aprovar` |

**O lote pendente.** Até 04/12/2026 o sistema aprovava o lote pendente com a função suspensa, contra 1.7 e 1.9. O Joaquim
decidiu em 04/12/2026 que vale o que 1.7 e 1.9 dizem, e o código mudou: o lote pendente só se rejeita (`docs/mvp-rapido.md`,
decisão 14 do contrato, com essa exceção). A regra é desta função; o que as outras AIAs dizem da entrega pendente delas não
mudou com ela.

**Janela conhecida:** na correção do gabarito a suspensão é lida antes de a transação abrir. A suspensão que entra entre essa
leitura e o fim do pedido não o alcança: **aquele pedido** ainda recorrige, e o lote nasce pendente (`gabarito.service.ts`).
Na aprovação do lote ela é lida dentro da transação, com a entrega travada; a que for confirmada depois dessa leitura não
alcança aquele pedido (`correcao.service.ts`).

### 6.6 Atualização e volta de versão

- A volta do código depois da aprovação que substitui tem procedimento (`docs/runbook.md`, "Voltar o código depois da
  correcao-e-atencao 5.0").
- **Restrição para quem mudar o sistema:** só a correção do gabarito sobe a trava de uma aplicação de `for share` para
  `for update`, e isso não vira deadlock porque nenhum outro caminho a promove e nada reabre uma aplicação encerrada. Quem
  criar um "reabrir", ou outra promoção, revê a ordem das travas antes (docblock de `#lock`, em `gabarito.service.ts`).

### 6.7 Descontinuidade e incidente

Gabarito errado se corrige; função que erra de forma repetida se suspende na escola (6.5), e o professor segue corrigindo do
jeito dele, com as respostas guardadas. Descontinuar a função no produto é decisão nossa, sem apagar o que pessoa validou.
**[advogado]** O que o contrato diz sobre prazo, aviso e entrega do dado no fim. **[pendente]** Quem comunica a escola quando um
erro de gabarito alcança resultado já aprovado.

### 6.8 O que falta antes do primeiro aluno real

- **[advogado]** o que é "validação qualificada e documentada" (1.8, item 1); base legal da saída da aba (1.8, item 2; 5.3);
  se a contestação basta como revisão do art. 20 (4.3); a medida de equidade com adaptação (5.2); o contrato na
  descontinuidade (6.7).
- **[Joaquim]** o ensaio da suspensão em todas as escolas, com a medida de até 1 minuto da decisão à primeira recusa (6.5; `docs/runbook.md`); chaves e desligar a saída da aba (1.9); o
  aviso ao aluno sobre a saída (5.3); contestação da contagem (4.3); questão sem resposta certa (R2) e folha mal lida (R10);
  prazo da contestação (R7); aviso de resultado mudado (6.3); donos, frequência e limites do monitoramento e da escuta (5.2,
  6.1); a escala da etapa 3.
- **[pendente]** avaliar o modelo, com a linha do gabarito (2.5; F5c); fotos reais que faltam (2.5), e a de marca muito fraca (5.2); consulta dos
  indicadores e dos recortes de equidade (5.2, 6.1); medir a saída da aba em Chromebook com leitor de tela e teclado virtual
  (5.3); texto para escola e família (4.2); comunicação de incidente de gabarito (6.7).
- Revisão do Gabriel, de todas as etapas.

---

## O que o MVP de apresentação implementa desta funcionalidade

Conforme `docs/mvp-rapido.md`, com dado 100% sintético. É o retrato do MVP, de 05/10/2026: o que a F6, a F6b e a F6d
construíram depois está nas etapas 2 a 6.

**Existe agora:**

- correção **determinística**, por comparação com o gabarito, quando o professor encerra a
  atividade; a IA entra no texto do relatório, não na conta;
- o lote com média, distribuição, acerto por habilidade, relatório por questão e os destaques
  (em branco, muito fora do histórico, padrão de erro);
- a abertura de cada destaque fica registrada, e aprovar o lote só libera com todos abertos;
- o **registro da validação**: o que foi apresentado, o que foi aberto, quem confirmou e quando;
- **sem `Nota`** (D46): o que se aprova é diagnóstico formativo;
- o aluno responde uma questão por vez, com a resposta salva a cada item, recebe a prova sem
  gabarito e só vê o resultado depois da aprovação;
- a coordenação suspende e retoma a função na governança, e a suspensão vale no servidor.

**Fica para a fase definitiva (F6, F11 e F17):**

- **a contagem de saídas da aba durante a prova (D70): não está no MVP.** Não há rota para ela
  no contrato, e a tela de prova online está fora do roteiro;
- item discursivo, organização do lote de discursiva e correção cega (D55): o MVP não tem
  discursiva;
- o modo papel com foto e os demais modos de avaliação;
- a nota oficial, o boletim e a proposta de nota das objetivas;
- a prova online resiliente, com relógio no servidor e retomada após queda (D27);
- a retomada da execução interrompida: a execução roda como job `ia.executar` no `worker-ia` (reengenharia-continuacao, 5.0), e a que fica `rodando` quando o worker cai é encerrada pela varredura; a reentrega do job é da tarefa 6.0.
