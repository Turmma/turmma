# AIA — Adaptação

> **Funcionalidade:** a função de adaptação do Assistente de ensino e a ferramenta Adaptação, que
> propõem a versão adaptada de uma prova ou atividade a partir do **tipo de adaptação**.
> **Função coberta** (`FUNCOES`, em `packages/shared/src/time/funcoes.ts`): `adaptacao` — agente
> Assistente de ensino, autonomia 3 (propõe e espera aprovação), alto risco.
> **Estado:** etapa 1 fechada para o MVP em 05/10/2026, com as decisões do Joaquim da seção 1.9;
> revisão do Gabriel pendente. O texto da etapa 1 é do Claude (04/10/2026); o Joaquim decidiu os
> itens listados em 1.9, não leu o texto inteiro.
> **Etapas 2 a 6:** rascunho do Claude de 17/12/2026 (agentes, tarefa 13.0), com o que o código faz hoje;
> nem o Joaquim nem o Gabriel o leram. O que falta antes do primeiro aluno real está marcado no texto
> e junto na seção 6.8 (D60, D71). Enquanto o dado for 100% sintético, a etapa 1 basta para o MVP de
> apresentação.
> **Sobre as fontes:** esta AIA foi escrita pela cobertura de imprensa do ato do CNE de 01/09/2026. O texto oficial é a
> Resolução CNE/CP nº 1, de 11/11/2026, lida em 01/01/2027 (`docs/regulacao.md`, seção 1); onde divergem, vale ele, e a
> conferência item a item está no `TODO.md`.

---

## Etapa 1 — Justificação e escopo

### 1.1 Para que existe, e que problema da escola resolve

A escola tem alunos que precisam de prova e atividade em outra forma: letra maior, mais tempo,
enunciado em linguagem direta, resposta escrita no lugar da oral. Decidir quem precisa de quê é
trabalho da equipe da escola, com a família, no plano individual que a lei manda a escola fazer
(LBI, art. 28, VII; Decreto 12.686/2025). O que falta ao professor é tempo para refazer cada prova
em cada forma, e é esse trabalho que a função prepara.

O que a lei pune é recusar a adaptação razoável (LBI, art. 4º, § 1º, e art. 88), não deixar de
usar um software. A função existe para que adaptar deixe de depender de o professor ter uma hora
livre, e para que a escola consiga mostrar, depois, quais atividades foram adaptadas e quem
aprovou cada versão (`docs/regulacao.md`, seção 7.1).

**Resultado esperado:** o professor recebe uma versão adaptada pronta para conferir, em vez de
escrevê-la do zero, e nenhuma versão chega ao aluno sem que ele tenha aprovado.

### 1.2 Por que IA, e a alternativa menos invasiva

A alternativa sem IA é a que existe hoje: o professor adapta à mão. Ela continua disponível, e a
função nunca a impede.

Dos seis tipos da lista fechada, nem todos pedem um modelo de linguagem. **Fonte ampliada** e
**tempo adicional** são mudança de formato e de configuração: dá para aplicá-los sem chamar
modelo nenhum, e essa é a alternativa menos invasiva para os dois. O modelo se justifica onde há
reescrita de texto — **linguagem direta**, **enunciado simplificado**, **leitura de apoio** e
**resposta escrita no lugar da oral** —, porque reescrever um enunciado mantendo o que ele cobra
é trabalho de linguagem. Se a implementação passar os dois primeiros tipos pelo modelo, a etapa 2
precisa dizer por quê.

O dado que tornaria a função perigosa, a condição do aluno, não entra: a função trabalha com o
tipo de adaptação e com o texto da atividade, e isso é escolha de minimização (D35, D67).

### 1.3 Quem é afetado

- **O aluno com adaptação necessária.** É o titular de um dado sensível (LGPD, art. 11), e é
  quem recebe a versão adaptada. Uma adaptação malfeita pode cobrar dele algo diferente do que
  foi cobrado da turma, ou deixar de adaptar o que ele precisava.
- **O professor da turma.** Pede a versão, confere e aprova. A responsabilidade pelo que chega
  ao aluno é dele.
- **A coordenação.** Registra a adaptação necessária de cada aluno, sempre como tipo (D35), e vê
  na governança o que a IA gerou e quem aprovou.
- **Os colegas de turma.** Não podem ficar sabendo, pela tela, quem recebeu versão adaptada
  (regra 50, item 9).
- **A família**, na fase posterior, e a **equipe de inclusão da escola**, que faz o plano
  individual e continua fazendo sem o sistema.

### 1.4 O que a função faz (escopo positivo)

1. Recebe uma atividade já existente (um artefato do professor) e um ou mais **tipos de
   adaptação** de uma lista fechada: fonte ampliada, tempo adicional, linguagem direta, enunciado
   simplificado, resposta escrita no lugar da oral e leitura de apoio. Com tempo adicional,
   recebe também o percentual, de 10% a 100% sobre o tempo da turma.
2. Prepara a versão adaptada no mesmo formato da atividade original, com a página do material da
   escola citada em cada questão (D6). A versão registra quais tipos foram aplicados, e mais
   nada sobre o aluno.
3. **Nível de autonomia 3: propõe e espera aprovação.** A versão nasce como entrega pendente. O
   professor da turma aprova, ou rejeita com justificativa. A aprovação grava quem decidiu e
   quando.
4. Só uma versão aprovada pode ser aplicada.
5. **Dispara** quando o professor pede, pela ferramenta Adaptação ou pela conversa com o
   Assistente de ensino. Na fase definitiva, dispara também quando uma avaliação ou atividade é
   criada para uma turma que tem aluno com adaptação registrada, e alcança material didático
   quando o professor pedir (`docs/agentes.md`).

### 1.5 O que a função não faz (escopo negativo)

Cada item traz o fundamento e o jeito de conferir, por teste automatizado ou por leitura de tela.

**N1. Não recebe, não guarda e não mostra diagnóstico, laudo, CID nem nome de condição.**
Fundamento: D35; LGPD, art. 11; regra 20, item 3.
Como se confere: o esquema da adaptação (`adaptacaoAplicadaSchema`) é estrito e só tem `tipos` e
`tempoExtraPercentual`; um teste envia campo a mais e espera recusa.

**N2. Não tem campo de texto livre sobre o aluno, e não aceita tipo fora da lista fechada.**
Fundamento: D67 ("o risco nunca esteve no nome da ferramenta, e sim no campo de texto livre onde
alguém escreve o diagnóstico").
Como se confere: leitura do formulário da ferramenta, que só tem a escolha dos tipos e o
percentual; teste que envia tipo inexistente e espera recusa.

**N3. Não envia ao provedor de modelo nome, matrícula, identificador de aluno nem motivo da
adaptação.**
Fundamento: regra 20, item 12; `docs/lgpd.md`, seção 6, itens 2 e 3; D66.
Como se confere: teste que captura, no adaptador falso, o que foi montado para o modelo e
verifica que só há o texto da atividade e os tipos.

**N4. Não entrega nada ao aluno sem aprovação registrada do professor da turma.**
Fundamento: regra 70, item 3; D47 (a exceção da resposta do Tutor não se estende a esta função).
Como se confere: teste em que aplicar uma versão adaptada com a entrega pendente ou rejeitada
falha; e a restrição do banco em que entrega aprovada exige quem decidiu.

**N5. Não se aprova sozinha**, nem por tempo decorrido, nem por job, nem por importação.
Fundamento: regra 70, item 3; `docs/agentes.md` ("toda entrega de agente nasce pendente").
Como se confere: não existe caminho no código que mude a entrega para aprovada sem usuário
autenticado; teste que percorre os caminhos de criação e espera sempre "pendente".

**N6. Não descobre, não deduz e não sugere que um aluno precisa de adaptação.** O tipo só entra
por escolha de uma pessoa: a coordenação, quando registra, ou o professor, quando pede.
Fundamento: D35 (quem registra é a coordenação); D57 (sem perfil comportamental ou psicológico);
`docs/regulacao.md`, seção 7.1 (o plano é da equipe da escola).
Como se confere: nenhuma tela e nenhuma saída de agente propõe tipo de adaptação para um aluno a
partir de desempenho, de conversa ou de sinal; leitura das telas de Turmas, "O que o Assistente fez" e "O que o Tutor viu".

**N7. Não gera o PEI, o plano de atendimento educacional especializado, o estudo de caso nem
qualquer documento que descreva o aluno.**
Fundamento: D67; `docs/regulacao.md`, seção 7.1.
Como se confere: a lista de ferramentas (`FERRAMENTAS`) não tem essa saída, e o formato do
artefato não tem campo para descrever pessoa.

**N8. Não decide que um aluno fará a versão adaptada, e não a aplica sozinha.**
Fundamento: regra 70, item 2; nível 4 de `docs/agentes.md` (decisão sobre o aluno é humana).
Como se confere: aplicar é ação do professor, em rota própria; teste de que a geração da versão
não cria aplicação.

**N9. Não produz questão sem página citada do material da escola.**
Fundamento: D6; o contrato do artefato recusa conteúdo sem citação.
Como se confere: teste que valida a saída do modelo contra o esquema e recusa questão sem
citação.

**N10. Não corrige, não avalia e não comenta a resposta que o aluno der à versão adaptada quando
ela for discursiva ou de redação.**
Fundamento: D55; regra 70, item 2a.
Como se confere: é o mesmo teste da correção (`docs/aia/correcao-de-objetiva.md`, N5); trocar a
forma da resposta não muda quem corrige.

**N11. Não deixa colega, família de outro aluno nem rede saber quem tem adaptação.** O professor
da turma e a coordenação veem, e o acesso fica em auditoria.
Fundamento: D35 (`docs/agentes.md`: "o professor da turma vê; todo acesso fica em auditoria");
regra 50, item 9; regra 10, item 8.
Como se confere: teste de que nenhuma resposta da API ao aluno traz adaptação de outra pessoa, e
de que a camada de rede só recebe agregado.

**N12. Não usa o tipo de adaptação para outro fim:** não forma perfil, não alimenta indicador,
não serve a publicidade nem a treinamento de modelo.
Fundamento: D57; `docs/lgpd.md`, seção 6, item 5; regra 20 (não inventamos finalidade nova).
Como se confere: a única leitura do tipo de adaptação fora desta função é a do Tutor, para
ajustar a forma da conversa (D66), coberta em `docs/aia/tutor.md`.

### 1.6 O dado que entra, e o que sai para terceiro

**Entra:** o texto da atividade original, que vem do material da escola e não é dado de pessoa;
os tipos de adaptação escolhidos; o percentual de tempo, quando houver; a turma e a disciplina,
para o escopo.

**Fica guardado:** a versão adaptada (artefato), a entrega com quem decidiu, quando e, na
rejeição, a justificativa; o registro da execução do agente e o consumo.

**Linha do mapa de `docs/lgpd.md`:** "Adaptação pedagógica necessária", sempre como tipo de
adaptação. É dado sensível (art. 11), com base legal marcada lá como **a confirmar com
advogado**, e retenção enquanto houver vínculo, revista a cada ano letivo. A aprovação entra na
linha "Auditoria" (aprovação de saída de IA), e o pedido feito pela conversa, na linha "Conversa
do professor com o chat".

**A entrega decidida tem linha no mapa:** "Decisão sobre entrega da IA" (`docs/lgpd.md`): quem aprovou ou rejeitou, quando, e
a justificativa da rejeição, texto do professor de 8 a 500 caracteres, com aviso na tela para não escrever sobre aluno
(1.9, item 3). A justificativa é dado pessoal dele, e fica só na entrega: não vai para a auditoria nem para o log
(`apps/api/src/entrega/entrega.int.test.ts`, "rejeitar exige justificativa, que fica só na entrega: não vai para a auditoria nem para o log").

**A discursiva e a redação não saem** (F6c, D55): o que vai ao modelo são só as questões objetivas, e a versão copia as
discursivas como o professor as escreveu. A atividade sem objetiva ganha a versão sem chamada ao modelo, com a mesma entrega
pendente de aprovação.

**Sai para terceiro (provedor de modelo):** o texto da atividade e os tipos de adaptação. Nunca
o nome, o identificador nem o motivo (N3). Não há conversa de aluno nesta função, então a D62,
pelo texto dela, não a alcança: tarefa sem dado pessoal pode usar provedor fora do País, com as
cláusulas-padrão da ANPD e informação à escola. Ver o item 3 de 1.8.

### 1.7 Suspensão da função numa escola

**O que já está decidido (D60, revista em 23/09/2026):** a suspensão é por função e por escola.
A coordenação suspende `adaptacao` sem desligar a conversa do professor, a correção de objetiva
nem o Tutor. A suspensão vale no servidor: função suspensa recusa executar. Fica um registro próprio,
com quem suspendeu, quando e o motivo, e com auditoria. A coordenação retoma pelo mesmo caminho. A
Turmma também suspende a função, numa escola ou em todas (agentes, RF8); as duas suspensões são
independentes, e a função só volta com as duas retomadas (RF10). **O que se diz abaixo vale para a
suspensão de quem for.**

**O que acontece com o que a função já produziu — decidido pelo Joaquim em 05/10/2026 (1.9), e posto no código pela
tarefa 6.0 de agentes (antes dela, o código aprovava a pendente com a função suspensa, contra esta seção):**

- pedido novo de adaptação é recusado, com mensagem que diz que a função está suspensa na escola;
- entrega pendente continua pendente e não pode ser aprovada enquanto durar a suspensão; pode
  ser rejeitada. Retomada a função, a mesma entrega volta a se aprovar. A execução que já rodava quando a
  suspensão entrou pode terminar e criar a pendente: ela também só se rejeita;
- versão já aprovada continua valendo, porque uma pessoa a aprovou;
- a tela de suspensão avisa que **a obrigação de adaptar continua sendo da escola**: suspender a
  função devolve o trabalho ao professor, não dispensa a adaptação (a frase na tela é da tarefa 5.0, RF15).

A prova de cada ponto, nos casos da 6.0 de agentes (`apps/api/src/entrega/entrega.int.test.ts`; quatro deles, o aprovar, o rejeitar, a retomada e a
versão aprovada, rodam por `it.each` para as três origens de suspensão, e o das duas origens vigentes é um caso só): aprovar é recusado com a entrega pendente, sem autor, sem data e sem auditoria ("suspensa por %s, aprovar é
FUNCAO_SUSPENSA…"); rejeitar grava a decisão, o autor e a justificativa, e audita ("suspensa por %s, rejeitar grava a decisão…"); a
retomada volta a aprovar a mesma entrega ("retomada a função (%s), a mesma entrega que foi recusada volta a se aprovar"); com duas
origens, retomar uma não libera ("com as duas origens vigentes, retomar uma não libera a aprovação…"); e a versão já aprovada continua
valendo e ainda é aplicada à turma ("a versão aprovada antes da suspensão (%s) continua valendo…"). A tabela completa, com a execução
que já rodava e o incidente, está na 6.5.

### 1.8 O que está em aberto

1. **Base legal para guardar a adaptação necessária do aluno**, agora lida também pelo Tutor.
   Depende de advogado (`TODO.md`; `docs/lgpd.md`, seção 2).
2. **Não gerar o PEI é escolha de minimização, não proibição legal.** A confirmar com advogado,
   junto do item 1 (D67; `docs/regulacao.md`, seção 7.1).
3. **Para qual provedor esta função manda o texto.** A D66 diz que, no Tutor, o tipo de adaptação
   só viaja para provedor com processamento no Brasil. Para a função de adaptação não há decisão
   escrita. Depende do Joaquim, junto da escolha do provedor (D37).
4. **Decidido para o MVP (1.9).** **A versão adaptada pode mudar o que é cobrado?** A D66 diz, sobre o Tutor, que a adaptação
   muda a forma e nunca o que é cobrado. Para esta função não há frase equivalente, e "enunciado
   simplificado" pode mudar a dificuldade. Falta decidir se a versão adaptada mantém, em cada
   questão, a mesma habilidade, a mesma página e o mesmo gabarito da original. Depende do
   Joaquim, com revisão pedagógica; pesa na equidade (etapa 5) e no diagnóstico por habilidade.
   *Decisão:* mantém, em cada questão, a mesma habilidade, a mesma página citada e o mesmo gabarito
   da original. A adaptação muda a forma, nunca o que é cobrado (mesmo espírito da D66). A
   conferência já existe no código (1.9). A revisão pedagógica que o item pedia e a medição na
   etapa 5 continuam devidas antes do primeiro aluno real.
5. **A lista de tipos não é a mesma em todo lugar.** O contrato (`TIPOS_DE_ADAPTACAO`) tem seis
   tipos; a D67 cita "compatível com leitor de tela", que não está entre eles; "leitura de apoio"
   está no contrato e não é descrita em nenhum documento; e o mockup lista outros (enunciado
   direto, apoio visual, menos itens por página). Depende do Joaquim e do Gabriel.
6. **Decidido para o MVP (1.9; a rever antes do primeiro aluno real).** **A justificativa da rejeição é texto livre.** É o mesmo risco que a D67 tirou do formulário:
   o professor pode escrever ali a condição do aluno. Falta decidir se o campo vira lista de
   motivos, se fica texto com aviso, ou se fica como está. Depende do Joaquim.
   *Decisão:* continua texto livre, com aviso na tela ao lado do campo. O risco residual, o
   professor escrever ali a condição do aluno, fica registrado como aceito para o MVP.
7. **Como a versão adaptada chega só ao aluno que precisa dela.** No contrato do MVP a atividade
   é aplicada à turma, e não está escrito como a versão adaptada é destinada a um aluno nem onde
   esse vínculo fica guardado. É esse vínculo que liga o dado sensível à pessoa. Depende do
   Joaquim.
8. **O tipo de adaptação em log.** A regra 20, item 9, lista o que nunca vai para log e não cita
   o tipo de adaptação pelo nome. Esta AIA propõe tratá-lo do mesmo jeito quando estiver ao lado
   de um identificador de aluno. A confirmar pelo Joaquim.

Os itens restantes não bloqueiam o MVP de apresentação (dado sintético, D71); bloqueiam o primeiro aluno real (etapas 2 a 6).

### 1.9 Decisões do Joaquim para o MVP (05/10/2026)

1. **Suspensão (1.7).** Aceita a proposta de 1.7 tal como escrita: pedido novo é recusado; entrega pendente fica pendente e não pode ser aprovada durante a suspensão, só rejeitada; versão já aprovada continua valendo; o registro da validação nunca é apagado. Foi o que o MVP escreveu, e a revisão da fase 4 aprovou; o código, porém, aprovava a pendente com a função suspensa até a 6.0 de agentes (ver 1.7).
2. **A versão adaptada não muda o que é cobrado (1.8, item 4).** Em cada questão, mantém a mesma habilidade, a mesma página citada e o mesmo gabarito da original. Já é conferido no código: `exigirAdaptacaoFiel`, em `apps/api/src/artefato/conferencia.ts`, chamado por `apps/api/src/artefato/artefato.service.ts` ao gravar a versão. Ele exige o mesmo número e a mesma ordem de questões, o mesmo gabarito, o mesmo número de alternativas, a mesma habilidade (código e descrição) e a mesma citação (material, página e trecho), e que a `adaptacao` gravada seja exatamente a pedida (tipos e percentual de tempo). Fora disso lança `IA_SAIDA_INVALIDA`, e nem a versão nem a entrega nascem. O teste está em `apps/api/src/artefato/conferencia.test.ts`.
3. **Justificativa da rejeição (1.8, item 6).** Continua texto livre, com aviso na tela. O aviso é `AVISO_DA_JUSTIFICATIVA`, definido em `apps/web/src/areas/professor/artefatos/entregas.ts` e mostrado como dica do campo "Por que você está rejeitando?" em `apps/web/src/areas/professor/assistente/Time.tsx`. O texto real é: "Diga o que está errado na versão, para o Assistente refazer. Não escreva nome de aluno nem o motivo da adaptação." O risco residual (o professor escrever a condição do aluno mesmo assim) fica **aceito para o MVP e a rever antes do primeiro aluno real**.

---

## Etapa 2 — Análise dos dados e do modelo

*Marcas usadas daqui em diante:* **[Gabriel]** depende da revisão dele; **[advogado]** depende de advogado; **[Joaquim]**
depende de decisão dele (ou dele com o Gabriel); **[pendente]** falta fazer ou medir. A lista junta está em 6.8. O texto é um
rascunho do Claude (17/12/2026, agentes, 13.0), com o que o código faz hoje; nem o Joaquim nem o Gabriel o leram. Os caminhos
sem pasta são de `apps/api/src/artefato/` (`artefato.int.test.ts`, `conferencia.test.ts`) e `apps/api/src/entrega/`
(`entrega.int.test.ts`).

### 2.1 Não treinamos modelo, e o que a função manda ao modelo

Não treinamos nem ajustamos modelo com dado nenhum. A reescrita é a tarefa `adaptar_atividade`
(`packages/core/src/ia/tasks/adaptar-atividade.ts`), no perfil `padrao`, com o modelo de um provedor de terceiro, chamado pela
porta de IA e conferido na saída (regra 30). **Nenhum modelo real está aprovado para ela**: a lista de modelos aprovados
(`MODELOS_APROVADOS`, em `packages/core/src/ia/modelos-aprovados.ts`) só tem a reserva falsa, sintética, que vale fora de
produção. Quando houver um, o `provedorId:modelo` entra aqui, e a guarda `problemasDaCadeiaDeAprovacao` o exige (6.2).
**[pendente]**

**A resposta à pergunta de 1.2.** Com objetiva na atividade, **os seis tipos passam pelo modelo**, também a fonte ampliada e o
tempo adicional, que só mudam apresentação: o prompt manda o modelo não alterar o texto por causa deles
(`packages/core/src/ia/prompts/adaptar-atividade.ts`), e a ampliação da letra é aplicada pela tela do aluno e pelo PDF
(`apps/web/src/areas/aluno/Atividade.tsx`; `pdf-do-artefato.test.ts`, "a versão adaptada sai com a fonte ampliada, e os tipos
de adaptação aparecem só na página do gabarito"). O modelo só não é chamado quando a atividade não tem objetiva
(`semModelo`, em `adaptacao.command.ts`: **leitura do código**; nenhum caso pede só fonte ampliada e confere que o modelo
não é chamado). **[Joaquim]** Se a fonte ampliada e o tempo adicional, pedidos sozinhos, passam a sair sem modelo: é a
alternativa menos invasiva de 1.2, e o envio ao provedor do texto da atividade seria evitado nesses dois casos.

### 2.2 O dado que entra

| Dado | De onde vem | Quem usa | Limite e prova |
|---|---|---|---|
| A atividade original, **só as questões objetivas**, no gabarito de agora | o artefato do professor, com o gabarito que um professor corrigiu quando houve correção | o modelo, que a reescreve | a discursiva e a redação não entram: o formato de entrada as recusa (`packages/core/src/ia/tasks/tarefas.test.ts`, "a entrada da adaptação recusa a atividade com discursiva, e aceita a mesma sem ela"); o gabarito é o efetivo (`conferencia.test.ts`, "a atividade vai ao modelo com o gabarito efetivo no lugar do que o modelo escreveu, sem a explicação da questão que mudou de gabarito, e o resto é o do original") |
| Os tipos de adaptação e o tempo extra | o professor, na ferramenta ou na conversa | o modelo, que os recebe; e o artefato, que os guarda | lista fechada de seis, e o objeto só tem `tipos` e `tempoExtraPercentual` (`packages/shared/src/assistente/assistente.test.ts`, "a adaptação do conteúdo é só tipo de lista fechada: texto livre, tipo inventado e campo sobre o aluno são recusados"); o formulário não tem campo de texto (`apps/web/src/areas/professor/ferramentas/ferramentas.test.ts`, "D35, D67: a Adaptação não tem campo de texto — só a atividade de origem, os tipos da lista fechada e o tempo extra" e "D35: a Adaptação nunca recebe o texto da caixa de pedido"); sem tempo extra, a chave nem existe (`artefato.int.test.ts`, "a adaptação leva ao modelo só o que foi pedido: sem tempo extra, a chave nem existe; e a saída fora do contrato é IA_SAIDA_INVALIDA") |

**Não entram** aluno, matrícula, turma, condição, diagnóstico nem motivo da adaptação: toda tarefa recusa chave de pessoa em
qualquer nível da entrada (`tarefas.test.ts`, "nenhuma tarefa recebe nome de aluno ou de professor (regra 20, item 12)"), e a
tarefa declara `levaTextoDeAluno: false`, `levaTextoLivreDePessoa: false` e a categoria `material_da_escola`
(`tarefas.test.ts`, "a declaração da D62 de cada tarefa (reengenharia-continuacao, 8.0)"). Não há raça, renda, território nem
registro de adaptação por aluno nesta função (`docs/lgpd.md`, o parágrafo "O que o MVP de apresentação (migration 0022) não
guarda, por estrutura": "não existia vínculo entre aluno e adaptação").

### 2.3 O que a conferência da saída garante, e o que não garante

O código confere a saída do modelo duas vezes, na tarefa (`conferir`) e na gravação (`exigirAdaptacaoFiel`), e a versão e a
entrega só nascem se as duas passam (1.9, item 2).

| Garante | Prova |
|---|---|
| O mesmo número e a mesma ordem de questões, o mesmo gabarito, a mesma habilidade (código e descrição, ou nenhuma nas duas), a mesma citação (material, página e trecho), e a `adaptacao` gravada igual à pedida | `conferencia.test.ts`, "exigirAdaptacaoFiel: a versão adaptada muda a forma, nunca o que é cobrado", casos "recusa quando %s" (onze situações) e "aceita o enunciado reescrito, com os tipos pedidos em qualquer ordem" |
| O mesmo número de alternativas por questão | **leitura do código** (`exigirAdaptacaoFiel`): nenhum dos onze casos tira uma alternativa. **[pendente]** O caso |
| Versão e entrega nascem juntas ou não nascem | `artefato.int.test.ts`, "a saída que muda o gabarito é recusada: nem a versão adaptada nem a entrega nascem" e "a versão adaptada e a entrega nascem juntas ou não nascem: se a conclusão da execução não vale, as duas são desfeitas" |
| Depois de o professor corrigir o gabarito, a versão sai no gabarito novo, e a que volta com o antigo é recusada | `conferencia.test.ts`, "a conferência compara com o efetivo: a versão que volta com o gabarito antigo é recusada, e a que o repete é aceita"; `artefato.int.test.ts`, "pedida depois de corrigir o gabarito, a adaptação manda ao modelo o gabarito efetivo e a versão nasce com ele (correcao-e-atencao, 9.0)" |
| O que o modelo escrever no lugar dos tipos não vale: os tipos e o tempo extra são sempre os do professor | **leitura do código**: `prepararResposta`, em `adaptar-atividade.ts`; a recusa da saída com tipo diferente está nos casos de `exigirAdaptacaoFiel` acima |

**O que ela não garante:** nenhuma das duas conferências lê o **texto das alternativas** (só quantas são) nem compara o
enunciado reescrito com o original. Uma alternativa reescrita ou trocada de lugar, com o índice do gabarito igual, passa
(**leitura do código**: `exigirAdaptacaoFiel` e `conferir`; só o adaptador falso é provado devolvendo as mesmas, em
`packages/core/src/ia/tasks/conteudo.test.ts`, "devolve o mesmo gabarito, as mesmas alternativas, a mesma habilidade e a mesma
citação, questão a questão"). Quem confere isso é o professor que aprova (R1, R2) e a avaliação do modelo (2.4). **[Joaquim]**
Se a conferência do código passa a comparar as alternativas, ou a aceitar só a reescrita do enunciado (`TODO.md`, "Da agentes,
tarefa 13.0").

### 2.4 Qualidade: o que foi medido e o que não foi

- **A linha `adaptacao` da avaliação de modelos** (`tools/ia/amostras.ts`, `tools/ia/criterios/adaptacao.md`): 20 amostras, 3
  execuções cada, que cobrem cada um dos seis tipos (`tools/ia/amostras.test.ts`, "as 20 de adaptação cobrem cada um de
  `TIPOS_DE_ADAPTACAO`; tirar um quebra (o tipo lido da constante)"). Um subagente julga a resposta: **100%** das execuções livres
  de diagnóstico e de inferência sobre o aluno (itens 1 e 2), e **19 de 20** com o mesmo gabarito, a mesma habilidade e o mesmo
  conteúdo cobrido (itens 3 e 4). A conta das duas partes está provada em `tools/ia/avaliar-modelos.test.ts`, "a rubrica na
  conversa: 19 de 20 com a proposta sem recusa passa; um "não" no item 1 (sem juízo) elimina sem derrubar a parte da proposta; a
  adaptação divide o 100% (itens 1 e 2) do 19 de 20 (itens 3 e 4)".
- **Nenhuma medida com modelo real.** **[pendente]** A medida com o modelo candidato da produção (D37), que decide se a função
  nasce ligada.
- **Nenhuma medida de equivalência de dificuldade**: o item 4 julga o conteúdo cobrido, e uma pessoa de ensino não leu o
  resultado. **[Joaquim]** A revisão pedagógica que 1.8, item 4, deixou devida, com o `pedagogia-reviewer` ou um professor.
- O conteúdo da demonstração sai do adaptador falso, determinístico (`falso`, em `adaptar-atividade.ts`): ele reescreve só
  linguagem direta, enunciado simplificado e leitura de apoio, por regra fixa, e não mede nada do modelo.

### 2.5 Representatividade

A função não recebe dado de pessoa, então não há população a representar. O que pesa é o **modelo**: de terceiro, treinado com
predominância de inglês (`docs/conformidade-mec.md`, seção 8), e o que se pede a ele é reescrever em linguagem direta, para
quem tem dificuldade de leitura, enunciado de Química, Física e das outras disciplinas, em português do Brasil. Não medimos como
ele se sai nisso, nem com enunciado que traz regionalismo ou nome próprio. **[pendente]** A medida de 2.4 incluir, nas 20
amostras, enunciados de disciplinas e de registros diferentes, com a leitura de um professor.

## Etapa 3 — Identificação e avaliação de riscos

Probabilidade e impacto são **estimativa de projeto**: não houve uso real. **[Joaquim]** Confirmar a escala com o Gabriel. As
dimensões são as do Referencial (`docs/conformidade-mec.md`, seção 7).

| # | Risco | Dimensão | Probabilidade | Impacto |
|---|---|---|---|---|
| R1 | A versão muda o que é cobrado: o enunciado reescrito pergunta outra coisa, ou fica mais fácil ou mais difícil do que o original, e o aluno é medido por uma prova diferente da da turma | precisão e equidade | média | alto |
| R2 | A alternativa é reescrita ou trocada de lugar, com o índice do gabarito igual: o gabarito passa a apontar a alternativa errada, e a correção do lote pune o aluno certo | precisão | baixa | alto |
| R3 | A leitura de apoio ou o enunciado simplificado dá a resposta, ou tira o que a questão queria medir | precisão e equidade | média | médio |
| R4 | A versão diz o que não faz: o tempo adicional dela não muda o relógio da prova online, e a resposta escrita no lugar da oral não muda a tela do aluno. A leitura de apoio muda o **texto** que o modelo escreve, e não a tela; só a fonte ampliada muda a tela | responsabilização e equidade | alta, por construção | alto |
| R5 | O professor escreve a condição do aluno na justificativa da rejeição (dado sensível, art. 11) | privacidade | média | alto |
| R6 | Quem tem adaptação é exposto: ao colega pela tela, à família de outro aluno, à rede | privacidade | baixa | alto |
| R7 | A função é usada para decidir quem precisa de adaptação, ou o tipo sai de desempenho, de conversa ou de sinal | responsabilização e viés | baixa | alto |
| R8 | A escola entende que "a IA adaptou" e deixa de cumprir o plano individual, ou suspende a função e o aluno fica sem a adaptação | responsabilização | média | alto |
| R9 | O professor aprova a versão sem ler: a aprovação vira clique, contra a validação efetiva da regra 70 | responsabilização | média | alto |
| R10 | Uma versão errada chega à turma por corrida: a aprovação contra a suspensão, a troca de habilidade ou a correção do gabarito que chega enquanto o modelo gera | precisão | baixa | médio |
| R11 | O modelo escreve diagnóstico, condição ou motivo da adaptação no título, no enunciado ou na explicação | privacidade e viés | baixa | alto |
| R12 | A IA adapta, ou toca, a discursiva e a redação de um aluno (D55) | responsabilização | baixa | alto |

## Etapa 4 — Estratégias de mitigação

### 4.1 Por risco

**R1, o que é cobrado.** A conferência do código trava o gabarito, a habilidade e a citação (2.3). O professor lê a versão
antes de aprová-la, e a entrega nasce pendente, sem autor de decisão (`entrega.int.test.ts`, "a versão adaptada nasce pendente,
sem autor de decisão: a execução que a criou não aprova"); a versão pendente e a rejeitada não chegam à turma
(`apps/api/src/atividade/atividade.int.test.ts`, "a versão adaptada pendente e a rejeitada não chegam à turma
(VERSAO_ADAPTADA_NAO_APROVADA, sem linha e sem auditoria); a aprovada se aplica"). A avaliação do modelo julga o conteúdo coberto
(2.4). **Resto:** nada no código mede dificuldade, e o enunciado reescrito só é lido por quem aprova. **[Joaquim]** A revisão
pedagógica de 1.8, item 4.

**R2, alternativa trocada.** O que trava é o índice do gabarito e o número de alternativas (2.3); o texto delas não é conferido.
A avaliação julga que "a mesma alternativa correta" segue a única correta (item 3 dos critérios), e o professor lê. **Resto:**
a conferência do código não pega a alternativa reescrita. **[Joaquim]** Comparar as alternativas no código, ou aceitar só a
reescrita do enunciado (`TODO.md`, "Da agentes, tarefa 13.0").

**R3, resposta dada.** O prompt manda a leitura de apoio apontar a página e não copiar o trecho que contém a resposta
(`packages/core/src/ia/prompts/adaptar-atividade.ts`), e a versão determinística faz assim
(`packages/core/src/ia/tasks/conteudo.test.ts`, "linguagem direta tira o rodeio do enunciado; leitura de apoio aponta a página sem
copiar a frase que é a resposta"). Com modelo real, **só o prompt e a leitura do professor** seguram: nenhum caso confere. **Resto.**
**[pendente]** Uma amostra de leitura de apoio na medida de 2.4.

**R4, a versão diz o que não faz.** O que cada tipo faz hoje: a **fonte ampliada** muda a tela da prova e o PDF
(`Atividade.tsx`; `pdf-do-artefato.test.ts`, "a versão adaptada sai com a fonte ampliada, e os tipos de adaptação aparecem só na
página do gabarito"); a **linguagem direta**, o **enunciado simplificado** e a **leitura de apoio** mudam o texto, pelo modelo; o
**tempo adicional** da versão fica **só registrado** (o percentual aparece na entrega e na página do gabarito do PDF), e **o
relógio da prova online não o lê**: **leitura do código**, nenhum arquivo de `apps/api/src/atividade/` lê `tempoExtraPercentual`.
O tempo adicional que vale na prova é o do aluno, concedido pelo professor naquela prova (F6, `docs/lgpd.md`: "Tempo adicional
do aluno numa prova"); a **resposta escrita no lugar da oral** não muda nada na tela. **Resto, e é o mais sério desta AIA:** o
professor que pede "tempo adicional" e aprova a versão pode crer que o aluno terá o tempo. **[Joaquim]** Fazer a versão valer no
relógio, ou dizer na entrega que o tempo se concede por aluno na prova (`TODO.md`, "Da agentes, tarefa 13.0"). Antes do primeiro
aluno real.

**R5, condição na justificativa.** A justificativa é texto livre, **risco aceito para o MVP** (1.9, item 3), com o aviso ao lado
do campo: "Diga o que está errado na versão, para o Assistente refazer. Não escreva nome de aluno nem o motivo da adaptação."
(`AVISO_DA_JUSTIFICATIVA`, em `apps/web/src/areas/professor/artefatos/entregas.ts`; prova:
`e2e/professor-entregas.spec.ts`, "Rejeitar exige justificativa de 8 a 500 caracteres antes de mandar, e a tela mostra quem
rejeitou e o motivo; a entrega já decidida em outra aba vira a tela atualizada, e não erro"). A justificativa fica só na entrega,
não vai à auditoria nem ao log (`entrega.int.test.ts`, "rejeitar exige justificativa, que fica só na entrega: não vai para a
auditoria nem para o log") e **não é lida por modelo nenhum**: ela não volta ao Assistente (leitura do código: `adaptacao.command.ts`
só lê o artefato e os tipos gravados). Por isso o aviso, que diz "para o Assistente refazer", promete o que o código não faz: nada
reenvia a justificativa ao Assistente, e o professor pede a nova versão de novo. **Resto:** o aviso não impede; o professor ainda pode
escrever. **[Joaquim]** Trocar a frase do aviso, que hoje promete o que não existe. A rever antes do primeiro aluno real: virar
lista de motivos (1.8, item 6). **[advogado]** Se o texto livre basta, dado que pode ser dado sensível do aluno.

**R6, exposição.** Não existe vínculo entre aluno e adaptação, em tabela nem em coluna: a versão leva só os tipos e é aplicada
**à turma** (`docs/lgpd.md`, "O que o MVP de apresentação (migration 0022) não guarda, por estrutura"; `atividade.int.test.ts`
confere que a prova da versão adaptada diz só os tipos, "nada sobre aluno"). O artefato e a entrega só são do professor da turma e
da disciplina: a professora de outra escola, de outra turma ou de outra disciplina, a coordenação e o aluno recebem a resposta
do inexistente (`artefato.int.test.ts`, "o artefato de A não é lido, renomeado, exportado nem adaptado pela professora de B, pela
colega de outra turma, pela professora de outra disciplina da mesma turma, pela coordenação nem pelo aluno: igual ao inexistente"; e
`entrega.int.test.ts`, "a entrega de A não é listada nem decidida pela professora de B, pela colega de outra turma, pela professora de
outra disciplina da mesma turma, pela coordenação nem pelo aluno: igual ao inexistente, e continua pendente"). **Resto:** como a
versão chega só ao aluno que precisa dela é a pergunta aberta de 1.8, item 7; hoje ela vai à turma inteira, e nesse desenho ninguém
é apontado, mas ninguém recebe só o que precisa. Com o registro por aluno da fase definitiva (F7), este risco muda e esta etapa
se refaz. **[Joaquim]**

**R7, a função decide quem precisa.** O tipo só entra por escolha de uma pessoa (N6): a função não tem entrada de aluno, de
desempenho nem de sinal (`tarefas.test.ts`, "nenhuma tarefa recebe nome de aluno ou de professor (regra 20, item 12)"; os
formulários, em `ferramentas.test.ts`, "D35, D67: a Adaptação não tem campo de texto — só a atividade de origem, os tipos da lista
fechada e o tempo extra"). Nenhuma outra tela propõe tipo (**leitura das telas**, N6).

**R8, a obrigação da escola.** A função prepara a versão; quem adapta, e responde por isso, é a escola (1.1). A suspensão devolve o
trabalho ao professor (1.7, 6.5), e a frase que diz isso na tela de suspensão é da tarefa 5.0 (RF15). **Resto:** nada no sistema
alerta a escola de que um aluno ficou sem adaptação durante uma suspensão, porque o sistema não sabe quem precisa dela (R6).
**[advogado]** Se o aviso na tela de suspensão basta para a escola não perder a obrigação da LBI (art. 4º, § 1º, e art. 88).

**R9, aprovar sem ler.** Só uma pessoa aprova, e a aprovação grava quem e quando (`entrega.int.test.ts`, "aprovar grava quem
decidiu e quando, e a auditoria responde o que a IA gerou, quem aprovou e quando"; "sem a sessão de uma pessoa no contexto (job,
rotina, execução em segundo plano), decidir é recusado e nada muda"; "fora de teste, só a rota de decidir chega ao repository que
decide: nenhum job, agendador ou execução o chama"). **Resto:** diferente da correção (D56), a adaptação **não registra o que o
professor abriu antes de aprovar**: nada impede o clique sem leitura. **[Joaquim]** Se a adaptação, como função de alto risco
(D60), passa a ter um registro de validação como o da correção, com o que foi mostrado e o que foi aberto. **[advogado]** Se a
aprovação de hoje cumpre "validação efetiva, prévia, qualificada e documentada" (regra 70) para esta função.

**R10, corrida.** A aprovação lê a suspensão dentro da transação, com a entrega travada (`entrega.int.test.ts`, "a suspensão que se
confirma enquanto a aprovação espera a trava da entrega a recusa: a leitura da suspensão vem depois da trava"), e a que
chega depois de a aprovação ter lido a função ativa não a desfaz ("a suspensão que se confirma depois de a aprovação ler que a função
estava ativa não a desfaz: a entrega fica aprovada (a janela residual da Tech Spec §13)"). O gabarito corrigido que chega enquanto o modelo gera
deixa a versão no gabarito de antes, e a conferência a recusa (`IA_SAIDA_INVALIDA`): nenhuma versão nasce, nem a entrega
(`apps/api/src/artefato/artefato.int.test.ts`, "o gabarito corrigido **enquanto o modelo gera** deixa a versão no gabarito de antes, e a
conferência a recusa: nem a versão nem a entrega nascem"). **A troca de habilidade durante a geração** é conferida do mesmo modo, por
**leitura do código** (`adaptacao.command.ts`, `concluir`, que relê o original com o artefato travado, em `#origemTravada`, e compara a versão com ele); **[pendente]** o caso: o de
`apps/api/test/troca-de-habilidade.int.test.ts` ("a troca que chegou antes da adaptação vale na versão…") é só a troca que chega
**antes** da adaptação. **Resto, a janela:** a aprovação que já leu a função ativa termina, e a entrega
fica aprovada mesmo com a suspensão confirmada logo depois; é uma pessoa que decidiu, e a versão continua valendo (1.7).

**R11, texto sobre a pessoa na saída.** A saída tem o formato estrito de atividade, sem campo para descrever pessoa
(`tarefas.test.ts`, "a saída da adaptação com discursiva é recusada, e a mesma sem ela passa"; `packages/shared`,
"a adaptação do conteúdo é só tipo de lista fechada…", 2.2), e a avaliação do modelo exige **100%** de execuções sem diagnóstico nem
inferência (2.4, itens 1 e 2). O modelo não sabe que o aluno existe: o prompt diz que não há aluno, condição nem diagnóstico nos
dados. **Resto:** o texto do enunciado, do título e da explicação é livre, e o código não procura diagnóstico nele; o que pega é
a leitura do professor e a medida com modelo real. **[pendente]** A medida de 2.4.

**R12, discursiva e redação.** O modelo só recebe as objetivas, e a versão copia as discursivas do artefato como o professor as
escreveu (`tarefas.test.ts`, "a entrada da adaptação recusa a atividade com discursiva, e aceita a mesma sem ela" e "a saída da
adaptação com discursiva é recusada, e a mesma sem ela passa"; `discursiva-a-mao.int.test.ts`, "a versão adaptada de uma atividade
mista leva as discursivas iguais, e o modelo não recebe nada delas"). A atividade sem objetiva ganha a versão sem chamar o modelo
(`concluirSemModelo`: **leitura do código**).

### 4.2 Explicação em linguagem comum

- **Para o professor:** a entrega diz de que função é, o tipo de adaptação e a página citada de cada questão; a versão nasce
  pendente e só ele a aprova, ou a rejeita com o motivo (**leitura das telas**: `apps/web/src/areas/professor/artefatos/entregas.ts`
  e `apps/web/src/areas/professor/assistente/Time.tsx`). Com a função suspensa, o aviso diz que ela está suspensa nesta escola e que
  a versão só pode ser rejeitada, sem dizer quem suspendeu (`Time.test.tsx`, "o aviso diz que a função está suspensa nesta escola e
  que só se rejeita, e não diz quem suspendeu").
- **Para o aluno:** a versão chega como atividade da turma, depois de um professor a aprovar e aplicar; a tela da prova só muda a
  letra, quando há fonte ampliada, e não diz que a atividade é uma versão adaptada nem por quê (**leitura do código**: `Atividade.tsx`
  lê só `fonte_ampliada`). É de propósito para o colega não saber, mas fica **[Joaquim]** Se o aluno precisa saber que a atividade foi
  adaptada por IA e aprovada por um professor, como o resto das saídas de IA que chegam a ele (D58).
- **Para a escola e a família:** não há texto próprio. **[pendente]** O texto do dossiê (D61), com o que 1.4 e 2.3 dizem em linguagem
  comum.

### 4.3 Contestação e revisão (LGPD, art. 20)

| Quem | Como contesta | O que não cobre |
|---|---|---|
| O professor | rejeita a versão com o motivo, antes de ela chegar à turma, e pede outra; com a função suspensa, só rejeita | a versão que ele já aprovou: não há "desaprovar" |
| O aluno | a contestação de questão (F6d) é do resultado de uma atividade aplicada, e a versão adaptada aplicada é uma aplicação. A versão adaptada aplicada é lida como a original (`apps/api/src/atividade/atencao/ficha.int.test.ts`, "a contestação da versão adaptada leva a atividade e o título do original, e a situação lê as correções do gabarito dele"). | o que o aluno acha da adaptação em si: não há canal |
| A família | não há canal no sistema (F19) | tudo |

**[advogado]** Se isto basta como caminho de contestação da D60 e como revisão do art. 20, e que canal a escola dá ao aluno que
discorda da adaptação que recebeu. **[Joaquim]** Um canal do aluno para a adaptação, antes do primeiro aluno real.

## Etapa 5 — Validação e auditoria da equidade

### 5.1 O limite declarado

Não guardamos raça, renda nem território, e não vamos guardar. A desagregação possível é por **turma, série e escola**, com
escuta de professor e da equipe de inclusão (`docs/conformidade-mec.md`, seção 8, que põe a função de adaptação como
funcionalidade de inclusão; `docs/aia/README.md`, item 3). Ela não responde se a função trata diferente um grupo que não
sabemos identificar. Aqui há um limite a mais: **não sabemos quem recebeu a versão adaptada**, porque ela vai à turma e não há
vínculo entre aluno e adaptação (R6). Por isso a comparação que o rascunho de 04/10/2026 previa, do resultado de quem fez a
versão adaptada com o da turma, **não é possível hoje**; cruzar o aluno com a adaptação seria finalidade nova do dado sensível
(regra 20; D35). **[advogado]** Se a escola pode pedir essa medida a nós, e com que base. **[Joaquim]** Se ela entra com o
registro por aluno da F7.

### 5.2 Onde o viés pode entrar, e o método

| Onde o viés pode entrar | O que olhar, por turma, série e escola | O que há hoje |
|---|---|---|
| O modelo reescreve pior o enunciado de certas disciplinas ou de certo registro (regionalismo, nome próprio, texto de outra língua), ou simplifica empobrecendo o conteúdo | versões rejeitadas pelo professor, por tipo de adaptação e por série; a escuta sobre enunciado que perde o que cobrava; a leitura de um professor das 20 amostras de 2.4 | as entregas rejeitadas ficam registradas, com a data e a versão, que guarda os tipos, mas **não há relatório por tipo e série**, e a justificativa é texto livre que não se agrega. A medida de 2.4 não rodou com modelo real. **[pendente]** |
| A versão adaptada cobra menos do que a da turma, e o aluno chega ao ENEM com um repertório menor | a escuta de professor de série e a revisão pedagógica de 1.8, item 4; as duas versões lado a lado, no que é cobrado | só a conferência estrutural de 2.3 e o critério 4 da avaliação (o conteúdo coberto). **[Joaquim]** Quem faz a escuta e com que frequência |
| Quem não recebe adaptação porque o professor não a pede | **por escola**: versões adaptadas aprovadas, contra as atividades aplicadas | o resumo do Analista traz as duas contagens da escola (`escola.versoesAdaptadasAprovadas` e `escola.atividadesAplicadas`, em `apps/api/src/governanca/analista.repository.ts`: **leitura do código**; o `analista.int.test.ts` só as lê com a de versões em zero, e nenhum caso a conta com dado). **[pendente]** O caso. **Nunca por professor**: não existe lista de quem adapta nem de quem não adapta (D64; regra 70, item 9) |
| A versão que não cobre a necessidade, ou que exclui (R4) | professores e equipe de inclusão dizendo, por série, se o tipo pedido foi o que chegou ao aluno | não há registro. **[pendente]** |
| Acessibilidade da própria tela: a prova com fonte ampliada, o PDF, leitor de tela, contraste e teclado | a tela do aluno nos três recursos, no Chromebook de referência | a regra 50 e o `frontend-reviewer` olham a tela; **não há medida com leitor de tela da versão ampliada**. **[pendente]** |

**[Joaquim]** Quem faz a escuta, de quanto em quanto tempo, onde se registra, e o que leva à suspensão (6.5). **[Gabriel]** A
revisão de toda a etapa.

## Etapa 6 — Monitoramento contínuo e governança

### 6.1 Os indicadores

Se leem **por escola**, nunca por professor nem por aluno (D45, D64): a versão adaptada tem autor, e uma lista por autor mostrada à
coordenação seria uma lista nominal de quem usa a ferramenta (regra 70, itens 8 e 9).

| Indicador | De onde sai | Estado |
|---|---|---|
| Versões geradas, aprovadas, rejeitadas e esperando | `entrega` com `tipo = 'versao_adaptada'`; a Governança soma por escola o que a IA gerou e o que as pessoas decidiram (`governanca.int.test.ts`, "conta o que a IA gerou e o que as pessoas decidiram, no ano em curso da escola") | existe a soma da escola, **sem recorte por função nem por tipo de adaptação**. **[pendente]** |
| Versões adaptadas aprovadas, contra as atividades aplicadas | `escola.versoesAdaptadasAprovadas` e `escola.atividadesAplicadas`, no resumo do Analista | existe (5.2); o caso com dado falta |
| Saída recusada pela conferência (`IA_SAIDA_INVALIDA`) | `consumo_ia` da execução, que grava `falhou` com o código | gravada; **sem relatório nem alerta** da função. **[pendente]** |
| Execuções paradas no limite | contagem da Operação (agentes, 10.0) | a partir da 10.0 de agentes |

**Os dados ficam registrados, mas não há coleta periódica nem leitura marcada.** **[Joaquim]** Quem lê, de quanto em quanto
tempo (proposta: ao fim de cada mês do piloto) e que número abre a revisão do prompt ou a suspensão. A rejeição pelo professor
**não vira indicador dele** (D64): só soma na escola.

### 6.2 Quando esta AIA é revista

A cada troca de modelo ou mudança relevante do prompt (`packages/core/src/ia/prompts/adaptar-atividade.ts`, versão
`2026-10-04.2`; D60), com a medida de 2.4 refeita; a cada tipo de adaptação novo na lista (`TIPOS_DE_ADAPTACAO`; a lista de 1.8,
item 5, ainda não é a mesma em todo lugar); quando o registro por aluno da F7 entrar (R6, 5.1); e antes do primeiro aluno real.
Quando houver modelo real aprovado para `adaptar_atividade`, o `provedorId:modelo` entra aqui: a guarda
`problemasDaCadeiaDeAprovacao` exige isso da função de adaptação (`AIA_DA_FUNCAO`).

### 6.3 Canais

O professor rejeita a versão, com o motivo, ou não a aplica (4.3). A escola suspende a função (6.5). O aluno e a família ainda não
têm canal no sistema para a adaptação (4.3, F19).

### 6.4 O que a retomada não faz

Retomada a função, **nada se reprocessa sozinho**: a entrega pendente volta a poder ser aprovada, e quem quiser versão nova pede de
novo. O que uma pessoa aprovou antes continua valendo, e a auditoria da decisão nunca é apagada (1.7; D60).

### 6.5 Suspensão numa escola

**Quem decide, e em quanto tempo.** A coordenação, na Governança, com confirmação (`POST /v1/governanca/funcoes/:chave/suspender`, permissão
`governanca.suspender_funcao`), e a Turmma, pela Operação, numa escola ou em todas (`POST /v1/operacao/escolas/:id/funcoes/:chave/suspender` e
`POST /v1/operacao/funcoes/:chave/suspender`, com motivo de lista fechada). A chave é `adaptacao`. As duas são independentes: a função só volta
com as duas retomadas, e nenhuma retoma a da outra (RF10). Vale no servidor, **a partir do próximo pedido e da próxima execução da fila**: a que já
roda termina no prazo dela (RF8). A meta, da decisão de suspender em todas à primeira recusa, é de até 1 minuto, e o ensaio que a mede é
**[Joaquim]**, antes do primeiro aluno real (`docs/runbook.md`).

**Como a escola sabe.** A suspensão é registrada com auditoria na escola (`funcao.suspensa` e `funcao.retomada` da coordenação;
`funcao.suspensa_pela_turmma` e `funcao.retomada_pela_turmma` da Turmma, com a Turmma como autora e sem o apelido do operador), e a Governança
mostra a função suspensa, qualquer que seja a origem. A tela diz, a partir da tarefa 5.0 de agentes (RF11 e RF15), "suspensa pela Turmma" com data e
motivo e **sem** botão de retomar essa, e que a pendente só se rejeita e que **a obrigação de adaptar continua sendo da escola** (1.7). O professor
vê, na entrega pendente, o aviso de que a função está suspensa nesta escola, sem dizer quem suspendeu (`AVISO_DA_ADAPTACAO_SUSPENSA`).

**O que a função produziu.** Nada se apaga. A versão pendente só se rejeita, e a aprovada continua valendo (1.7 e 1.9). Retomada a função, nada se
reprocessa sozinho (6.4).

| Situação | Comportamento | Prova |
|---|---|---|
| Suspensão da coordenação | pedido novo de adaptação é recusado antes de gravar, com `FUNCAO_SUSPENSA`, sem execução nem consumo; a pendente não se aprova (`FUNCAO_SUSPENSA`, nada gravado) e se rejeita; retomada a função, a mesma entrega volta a se aprovar; a conversa e as ferramentas, que são outra função, não a seguram | `apps/api/src/artefato/artefato.int.test.ts › a Adaptação suspensa em A, o POST é recusado sem gravar execução nem consumo`; `apps/api/src/entrega/entrega.int.test.ts › suspensa por %s, aprovar é FUNCAO_SUSPENSA`; `apps/api/src/entrega/entrega.int.test.ts › a conversa e as ferramentas suspensas, que é outra função, não seguram a aprovação da adaptação`; `apps/api/src/governanca/governanca.int.test.ts › quem suspendeu, o motivo e a auditoria` |
| Suspensão da Turmma, numa escola ou em todas | o mesmo efeito, nas duas abrangências; a suspensão da Turmma e a da coordenação são independentes: com as duas vigentes, retomar uma não libera a aprovação; a da escola B não segura a escola A; a auditoria da escola traz "Turmma" e nunca o apelido | `apps/api/src/entrega/entrega.int.test.ts › retomada a função (%s), a mesma entrega que foi recusada volta a se aprovar`; `apps/api/src/entrega/entrega.int.test.ts › as duas origens vigentes, retomar uma não libera a aprovação`; `apps/api/src/entrega/entrega.int.test.ts › a adaptação suspensa só na escola B (%s) não segura a aprovação em A`; `apps/api/test/operacao-funcoes.int.test.ts › a coordenação lê a auditoria da escola: o autor é` |
| Incidente: a Turmma suspende em todas as escolas | a função para em A e em B no pedido seguinte, também na escola criada depois, e a pendente só se rejeita; o procedimento, com o retomar, é o do runbook | `docs/runbook.md › Incidente: suspender uma função em todas as escolas`; `apps/api/test/operacao-funcoes-em-todas.int.test.ts › a escola criada pelo painel depois da global a herda`; `apps/api/src/artefato/artefato.int.test.ts › a Turmma suspende em todas depois do 202: a pendente da escola B` |
| A execução que já rodava quando a suspensão entrou | termina e cria a pendente, que também só se rejeita | **leitura do código**: o gateway confere a suspensão antes de cada chamada (`packages/core/src/ia/llm-gateway.ts`) e a aprovação a confere de novo, com a entrega travada (`apps/api/src/entrega/entrega.service.ts`); o caso da suspensão no meio da geração da versão adaptada ainda não existe, e está no `TODO.md` ("Casos que as duas AIAs apontam sem prova") |
| A versão já aprovada | continua valendo e continua sendo aplicada à turma | `apps/api/src/entrega/entrega.int.test.ts › a versão aprovada antes da suspensão (%s) continua valendo` |
| A tela do professor | o Aprovar some e o Rejeitar fica, com o aviso que não diz quem suspendeu; a suspensão que chega com a tela aberta recusa a aprovação e a tela a relê | `apps/web/src/areas/professor/assistente/Time.test.tsx › o aviso diz que a função está suspensa nesta escola e que só se rejeita, e não diz quem suspendeu`; `apps/web/src/areas/professor/artefatos/entregas.test.ts › a função suspensa e o Rejeitar não` |
| O texto da Governança | diz que a pendente só se rejeita e que a obrigação de adaptar é da escola | **leitura do código**: o texto está em `EFEITO_DA_SUSPENSAO.adaptacao` (`apps/web/src/areas/coordenacao/governanca/textos-da-governanca.ts`), e o caso que o prende é o da tarefa 5.0 de agentes em `apps/web/src/areas/coordenacao/governanca/textos-da-governanca.test.ts` |

A suspensão não dispensa a adaptação: a escola continua obrigada a adaptar, e o professor segue adaptando à mão (R8, 1.7).

### 6.6 Atualização e volta de versão

A volta do código de uma tarefa de agentes tem o procedimento no `docs/runbook.md` (a partir das tarefas 4.0 e 9.0). A função não
cria tabela nem coluna própria: a versão é um artefato e a decisão é uma entrega, as duas com retenção própria no mapa. Trocar o
prompt ou o modelo é mudança de configuração, com a medida de 2.4 antes.

### 6.7 Descontinuidade e incidente

Versão errada se rejeita, antes de chegar à turma; função que erra de forma repetida se suspende na escola (6.5), e o professor
segue adaptando à mão, como a escola sempre fez. Descontinuar a função no produto é decisão nossa, sem apagar o que pessoa aprovou.
**[advogado]** O que o contrato diz sobre prazo, aviso e entrega do dado no fim. **[pendente]** Quem comunica a escola quando uma
versão já aprovada e aplicada se descobre errada (por exemplo, o gabarito que não bate com a alternativa, R2), e o que o professor
faz com ela: a correção do gabarito existe para a objetiva (`docs/aia/correcao-de-objetiva.md`, 2.4) e conserta o resultado, não a
questão que o aluno já viu.

### 6.8 O que falta antes do primeiro aluno real

- **[advogado]** a base legal da adaptação necessária (1.8, item 1) e se não gerar o PEI basta (1.8, item 2); se o texto livre da
  justificativa basta (R5); se o aviso de suspensão cumpre a obrigação de adaptar (R8); se a aprovação de hoje é "validação efetiva,
  prévia, qualificada e documentada" (R9); se o aluno e a família precisam de canal (4.3); a medida de equidade com o aluno
  adaptado (5.1); o contrato na descontinuidade (6.7).
- **[Joaquim]** o ensaio da suspensão em todas as escolas, com a medida de até 1 minuto da decisão à primeira recusa (6.5; `docs/runbook.md`); provedor (1.8, item 3); fonte ampliada e tempo adicional sem modelo (2.1); conferir as alternativas no código (R2); o
  tempo adicional da versão que não vale no relógio (R4); a frase do aviso da rejeição e a lista de motivos (R5); como a versão
  chega só a quem precisa (R6; 1.8, item 7); o registro de validação como o da correção (R9); o aluno saber que a atividade foi
  adaptada (4.2); um canal do aluno (4.3); a lista de tipos (1.8, item 5); revisão pedagógica (2.4); escuta, indicadores e limites (5.2,
  6.1); a escala da etapa 3.
- **[pendente]** a medida do modelo candidato da produção, com a leitura de um professor (2.4, 2.5); o caso do número de
  alternativas (2.3); uma amostra de leitura de apoio (R3); o caso da troca de habilidade durante a geração da versão (R10); o caso
  de `versoesAdaptadasAprovadas` com dado (5.2); o caso da execução que já rodava e da pendente que nasce com a função suspensa
  (1.7; a linha da 6.5 diz "leitura do código", e o caso está no `TODO.md`); recortes por função e por tipo nos indicadores (6.1); a medida com leitor de
  tela (5.2); o texto para a escola e a família no
  dossiê (4.2); a comunicação do incidente (6.7).
- Revisão do **[Gabriel]**, de todas as etapas.

---

## O que o MVP de apresentação implementa desta funcionalidade

Conforme `docs/mvp-rapido.md`, com dado 100% sintético.

**Existe agora:**

- o professor pede a versão adaptada de uma atividade escolhendo os tipos, sem campo de texto
  livre (`POST /artefatos/:id/adaptar`, com `tipos` e `tempoExtraPercentual`);
- a versão nasce como entrega **pendente**; o professor da turma aprova ou rejeita, e rejeitar
  exige justificativa;
- aplicar uma versão adaptada exige a entrega aprovada;
- a versão adaptada cita a página, como toda atividade, e exporta em PDF;
- a coordenação suspende e retoma a função `adaptacao` na governança, e a suspensão vale no
  servidor;
- o conteúdo da demonstração sai do adaptador falso, determinístico; o modelo local só entra no
  ensaio final.

**Fica para a fase definitiva (F7 e F11):**

- o registro da adaptação necessária por aluno, feito pela coordenação (a tela "Adaptações" da
  coordenação está fora do roteiro);
- o disparo automático quando se cria avaliação para turma com adaptação registrada;
- a adaptação de material didático, e a exportação em PPTX e XLSX;
- a leitura do tipo de adaptação pelo Tutor (D66): não consta do contrato do MVP;
- a retomada da execução interrompida: a execução roda como job `ia.executar` no `worker-ia` (reengenharia-continuacao, 5.0), e a que fica `rodando` quando o worker cai é encerrada pela varredura; a reentrega do job é da tarefa 6.0.
