# AIA — Diagnóstico por habilidade

> **Funcionalidade:** o diagnóstico formativo por habilidade (D46), que sai da correção e
> alimenta "Turmas", a memória do Tutor e, em agregado, a visão da coordenação.
> **Função coberta** (`FUNCOES`, em `packages/shared/src/time/funcoes.ts`): a parte de diagnóstico
> de `correcao_de_objetiva` — agente Assistente de ensino, autonomia 2 (executa e avisa), alto
> risco. **O diagnóstico não tem chave própria.** Quem lê o diagnóstico depois são
> `tutor_com_o_aluno` (`docs/aia/tutor.md`) e `resumo_e_alerta` (`docs/aia/sinais-e-alertas.md`).
> **A habilidade de cada questão, que o diagnóstico lê, vem de outra função, que esta AIA cobre desde
> 17/11/2026:** `classificacao_do_material` (Assistente de ensino, autonomia 1, alto risco, suspensível),
> na seção 1.10.
> **Estado:** etapa 1 fechada para o MVP em 05/10/2026, com as decisões do Joaquim da seção 1.9;
> revisão do Gabriel pendente. **Etapas 2 a 6 em rascunho** (05/12/2026, atencao-na-turma, 12.0), a fechar
> antes do primeiro aluno real (D60, D71), com o que falta marcado no texto e junto em 6.8; enquanto o dado
> for 100% sintético, a etapa 1 basta para o MVP de apresentação. O texto da etapa 1 é do Claude
> (04/10/2026); o Joaquim decidiu os itens listados em 1.9, não leu o texto inteiro.
> **Sobre as fontes:** esta AIA foi escrita pela cobertura de imprensa do ato do CNE de 01/09/2026. O texto oficial é a
> Resolução CNE/CP nº 1, de 11/11/2026, lida em 01/01/2027 (`docs/regulacao.md`, seção 1); onde divergem, vale ele, e a
> conferência item a item está no `TODO.md`.

---

## Etapa 1 — Justificação e escopo

### 1.1 Para que existe, e que problema da escola resolve

Uma nota diz quanto o aluno acertou. Ela não diz **o que** ele ainda não aprendeu. O professor
que quer saber qual habilidade retomar com a turma precisa cruzar, à mão, cada questão com o que
ela cobra, e quase nunca tem tempo. O diagnóstico faz esse cruzamento: de cada atividade ou
avaliação corrigida, mostra o acerto por habilidade, para a turma e para cada aluno.

É o que a D46 pôs antes da nota oficial: o diagnóstico é formativo, não vai para o boletim e tem
menos risco que a nota. É também o "diagnóstico que a escola não tinha", um dos dois ganhos que
dizemos entregar em relação à alternativa sem tecnologia (`docs/conformidade-mec.md`, seção 1).

**Resultado esperado:** o professor sabe o que retomar e com quem; o aluno vê o próximo passo, e
não um rótulo; a coordenação vê a escola em agregado.

### 1.2 Por que IA, e a alternativa menos invasiva

A conta do diagnóstico **não usa modelo**: é aritmética sobre a correção, que por sua vez é
comparação com o gabarito. Essa já é a alternativa menos invasiva.

O ponto em que um modelo interfere fica antes: **a habilidade de cada questão é atribuída pelo
modelo** quando o Assistente de ensino gera a atividade. *(Revisto em 17/11/2026: no desenho da
classificacao-bncc o modelo classifica antes o capítulo, à noite, e a questão escolhe uma das habilidades
do capítulo que ela cita, ou nenhuma. Ver 1.10.)* Classificar por habilidade não é
determinístico (regra 40). Uma questão classificada na habilidade errada produz um diagnóstico
errado para a turma inteira, com aparência de precisão. A alternativa sem modelo é o professor
classificar cada questão à mão; o desenho atual fica no meio do caminho, porque a atividade é
rascunho do professor até ele usar. Se a tela do artefato mostra a habilidade de cada questão
para ele conferir, e se ele pode trocá-la, é ponto a verificar na etapa 2. *(Verificado: ele a troca antes
de aplicar; 2.2.)*

O diagnóstico é alto risco por outro motivo também: acompanhado no tempo, ele forma o **perfil
acadêmico individual** do aluno, que as diretrizes do CNE tratam como alto risco
(`docs/regulacao.md`, seção 1.3; regra 70).

### 1.3 Quem é afetado

- **O aluno.** O diagnóstico diz o que ele ainda não domina, fica guardado e é lido por outras
  partes do sistema. Diagnóstico errado manda o aluno estudar o que ele já sabe, ou esconde o
  que ele não sabe.
- **O professor da turma.** Decide o que retomar a partir dele. E o indicador do próprio
  professor deriva do desempenho das turmas dele (D45): o diagnóstico é também dado sobre o
  professor.
- **A coordenação.** Vê agregado por série e disciplina.
- **A família**, na fase posterior.

### 1.4 O que a função faz (escopo positivo)

1. Depois de corrigir (`docs/aia/correcao-de-objetiva.md`), calcula o acerto por habilidade da
   turma e de cada aluno, e o inclui no lote que o professor valida.
2. **Nível de autonomia 2: executa e avisa.** O cálculo é feito sem pedir. O diagnóstico só passa
   a valer, e só chega ao aluno, depois que o professor abre os destaques e aprova o lote.
3. Depois da aprovação:
   - o **professor da turma** vê o acerto por habilidade em "Turmas", da turma e de cada aluno;
   - o **aluno** vê o próprio diagnóstico, formulado como próximo passo;
   - a **coordenação** vê agregado, e abre o detalhe de um aluno só com registro em auditoria
     (D34);
   - a **memória do Tutor** passa a contar com esse resultado, para orientar o estudo do aluno
     (D66).
4. Na fase definitiva, acompanha a evolução no tempo e, em "Turmas", sustenta as dificuldades
   da turma e "Precisam de atenção" (D69, D88), este coberto também em
   `docs/aia/sinais-e-alertas.md`. *(Construído na F6e; o que ela calcula e os riscos estão nas etapas 2 a
   6 daqui.)*

### 1.5 O que a função não faz (escopo negativo)

Cada item traz o fundamento e o jeito de conferir, por teste automatizado ou por leitura de tela.

**N1. Não é nota, não gera `Nota` e não vai para o boletim.**
Fundamento: D46; `docs/glossario.md` ("Diagnóstico"); regra 70, item 1.
Como se confere: teste em que aprovar o lote não cria nota; leitura das telas, que dizem
"diagnóstico" e nunca "nota".

**N2. Não aparece para o aluno, em "Turmas" nem para a coordenação antes de o professor aprovar o
lote.**
Fundamento: regra 70, item 3; `FUNCOES` ("o diagnóstico só chega ao aluno depois que o professor
abre os casos destacados e aprova o lote").
Como se confere: teste em que o diagnóstico do aluno responde como inexistente, e o desempenho
da turma não muda, enquanto a entrega do lote está pendente.

**N3. O Tutor não usa resultado de lote ainda não aprovado.** Dizer ao aluno o que ele errou é
fazer o resultado chegar a ele.
Fundamento: regra 70, item 3; D66 (a memória é registro do trabalho, que o aluno vê e contesta).
Como se confere: teste em que a memória do Tutor não traz acerto, erro nem habilidade de uma
atividade cujo lote está pendente ou foi rejeitado.

**N4. Não rotula o aluno.** Não existe nível, faixa, perfil nem adjetivo guardado sobre ele. O que
se guarda é o acerto por habilidade em cada atividade.
Fundamento: D57; `docs/conformidade-mec.md`, seção 2, critério 2 ("formulado como próximo passo,
não como rótulo"); regra 70, item 4d.
Como se confere: o registro do diagnóstico só tem número, habilidade e a atividade de origem,
sem campo de texto sobre a pessoa; leitura da tela do aluno.

**N5. Não mostra ao aluno ranking, média da turma nem resultado de colega.**
Fundamento: regra 50, item 9.
Como se confere: o que a API devolve ao aluno só tem o que é dele.

**N6. Não ranqueia alunos, turmas nem professores.**
Fundamento: D45; D64; nível 4 de `docs/agentes.md`.
Como se confere: nenhuma tela ordena pessoas por desempenho como classificação; a governança não
tem coluna, filtro nem ordenação por professor.

**N7. Não decide nem recomenda aprovação, reprovação, recuperação ou encaminhamento de aluno.**
Fundamento: regra 70, item 2; nível 4 de `docs/agentes.md`.
Como se confere: nenhuma saída traz recomendação sobre a situação escolar do aluno; leitura de
"Turmas" e do resumo do Analista.

**N8. Não usa nada além do resultado de questões.** Tempo de resposta, tempo ocioso, navegação,
saída da aba e o que o aluno escreveu ao Tutor não entram no diagnóstico.
Fundamento: regra 70, item 7; D57; D69; D70.
Como se confere: a entrada do cálculo é só a correção e a habilidade de cada questão; teste de
que o diagnóstico é idêntico com e sem conversa do Tutor e com e sem saídas da aba.

**N9. Em discursiva e redação, a IA não produz juízo nenhum sobre o texto do aluno para compor o
diagnóstico.**
Fundamento: D55; regra 70, item 2a.
Como se confere: nenhum campo guarda avaliação de IA sobre texto discursivo; no MVP não há item
discursivo.

**N10. A coordenação não vê aluno nomeado por padrão.** Vê agregado, e abre o detalhe com
registro em auditoria. A rede só lê agregado.
Fundamento: D34; regra 10, item 8; regra 20, item 10.
Como se confere: teste em que a rota de desempenho devolve agregado à coordenação e em que a
leitura nominal grava auditoria; teste de isolamento da camada de rede.

**N11. Não vira medida do professor para decisão sobre ele.** O indicador que deriva do
diagnóstico é espelho: o professor vê o dele; a coordenação vê agregado só com dois ou mais
professores no recorte, e abre o nominal com auditoria. Sem ranking, sem alerta sobre o professor.
Fundamento: D45; D64; regra 70, itens 8 e 9.
Como se confere: teste de que o recorte com um professor só não devolve agregado à coordenação
sem auditoria.

**N12. Não é guardado para sempre.** Segue a retenção do mapa de dados e pertence a um ano
letivo.
Fundamento: `docs/lgpd.md`, linha "Diagnóstico por habilidade"; regra 60, item 5; regra 20,
item 16.
Como se confere: a rotina de expurgo cobre o diagnóstico, com teste. No MVP a rotina não existia; desde o F3
a correção sai com o trabalho do aluno (`docs/lgpd.md`, linha "Diagnóstico por habilidade").

**N13. Não sai para provedor de modelo com nome nem com o histórico inteiro.** Quando o Tutor o
usa, vão só as habilidades em jogo e o trecho recuperado por relevância.
Fundamento: regra 20, item 12; `docs/lgpd.md`, seção 6, item 2; D62.
Como se confere: teste que captura, no adaptador falso, o que foi montado para o modelo.

**N14. Não serve a publicidade, a treinamento de modelo nem a qualquer fim comercial.**
Fundamento: D57; `docs/lgpd.md`, seção 6, item 5.
Como se confere: não existe exportação do diagnóstico para fora da escola a não ser a que a
própria coordenação pede (D63).

**N15. Não aparece sem dizer de onde saiu.** Cada número aponta a atividade e as questões que o
formaram.
Fundamento: D60 e `docs/regulacao.md`, seção 1.3 (explicação em linguagem comum na tela e caminho
de contestação).
Como se confere: leitura das telas do professor e do aluno. O caminho de contestação, que não estava
desenhado no MVP, é o da F6d, e o que ele não cobre está em 4.3.

### 1.6 O dado que entra, e o que sai para terceiro

**Entra:** a correção das respostas de lotes aprovados; a habilidade de cada questão, que vem do
artefato (a questão sem habilidade entra com `codigo: null`, numa linha à parte, e nunca se soma à de um código); a turma, a série e a disciplina. A tabela de habilidades da BNCC é pública e não tem
dono.

**Fica guardado:** o acerto por habilidade, por aluno e por turma, ligado à atividade de origem.

**Linhas do mapa de `docs/lgpd.md`:**

- "Diagnóstico por habilidade" — aluno; acompanhamento pedagógico formativo (D46); retenção de
  ano letivo + 1 ano, marcada lá como **proposta, a confirmar com a escola**.
- "Resposta de avaliação", que é a origem.
- "Memória do Tutor", que lê o diagnóstico (perfil acadêmico individual; AIA antes de existir).
- "Indicadores de uso e das turmas do professor" — titular: o professor; base legal marcada lá
  como **a confirmar com advogado**.
- "Auditoria", para a leitura nominal pela coordenação.

**Sai para terceiro (provedor de modelo):** do cálculo, nada, porque ele não chama modelo. O
diagnóstico sai quando outra função o usa: no Tutor, como habilidades em jogo, sem nome, junto de
conversa de aluno, e por isso só para provedor com processamento no Brasil (D62); no resumo do
Analista, em agregado. Cada uma dessas saídas é tratada na AIA da função que a faz.

### 1.7 Suspensão da função numa escola

**O que já está decidido (D60, revista em 23/09/2026):** a suspensão é por função e por escola,
decidida pela coordenação, com registro próprio (quem, quando, motivo) e auditoria, e vale no
servidor.

**A consequência do desenho atual (aceita pelo Joaquim para o MVP em 05/10/2026, 1.9):** o diagnóstico não tem chave própria. Ele é suspenso junto
com a correção, pela chave `correcao_de_objetiva`, e não há como suspender um sem o outro. Se
isso é aceitável ou se o diagnóstico ganha chave, é decisão do Joaquim (1.8, item 1).

**O que acontece com o que já foi produzido — decidido pelo Joaquim em 05/10/2026:**

- com a função suspensa, nenhum diagnóstico novo é calculado;
- o diagnóstico de lote já aprovado continua visível ao professor e ao aluno, porque uma pessoa
  o validou;
- o que o Tutor e o Analista leem do diagnóstico não muda com esta suspensão; para tirar o
  diagnóstico da conversa do Tutor, a escola suspende `tutor_com_o_aluno`;
- se o motivo da suspensão for erro no diagnóstico (habilidade classificada errada, por exemplo),
  falta um jeito de **retirar** um diagnóstico já aprovado, com registro. Isso não está decidido
  em documento nenhum.

**A suspensão da classificação do material** é outra, com chave própria (`classificacao_do_material`),
decidida pela coordenação e valendo no servidor como as demais (1.10, "Suspensão").

### 1.8 O que está em aberto

1. **Decidido para o MVP (1.9; a rever antes do primeiro aluno real).** **Chave própria para o diagnóstico em `FUNCOES`**, ou suspensão sempre junto com a correção.
   Depende do Joaquim.
   *Decisão:* sem chave própria, suspenso junto de `correcao_de_objetiva`.
2. **Quais indicadores, com que limiar e com que texto.** É decisão em aberto no `CLAUDE.md`, do
   Joaquim e do Gabriel, a fechar antes do PRD do F6. Entra aí o **número mínimo de questões por
   habilidade** para o diagnóstico afirmar alguma coisa: com uma questão só, um erro vira "0% na
   habilidade". *Decidido na D88 (23/11/2026):* ao menos 2 atividades aprovadas e 4 questões da habilidade.
3. **O caminho de contestação**, para o aluno e para o professor, e a explicação em linguagem
   comum. Exigidos pela D60. *O que existe e o que falta está em 4.2 e 4.3.*
4. **Retirar um diagnóstico já aprovado** (1.7). *Decidido na D88 (23/11/2026):* o professor corrige o gabarito, a turma é
   recorrigida e o lote volta a "para revisar"; o diagnóstico anterior vale até a nova aprovação. O aluno contesta a questão
   corrigida (item 3, parte do aluno).
5. **A retenção** de ano letivo + 1 ano é proposta, a confirmar com a escola (`docs/lgpd.md`).
6. **O roteiro da demonstração e o N3.** No passo 3 de `docs/mvp-rapido.md`, o Tutor "lembra do
   que ele errou" antes de o professor aprovar a correção, que é o passo 4. Para o N3 valer, o
   erro lembrado precisa vir de um lote já aprovado. Depende do Joaquim.
7. **Base legal dos indicadores do professor** que derivam do diagnóstico. Depende de advogado
   (`TODO.md`; D45).
8. **O método da etapa 5.** `docs/conformidade-mec.md`, seção 12, item 4, registra que não
   sabemos ainda qual é o método aceitável de validação desagregada sem coletar dado sensível.

Os itens restantes não bloqueiam o MVP de apresentação (dado sintético, D71); bloqueiam o primeiro aluno real (etapas 2 a 6).

### 1.9 Decisões do Joaquim para o MVP (05/10/2026)

1. **Suspensão (1.7).** Aceita a proposta de 1.7 tal como escrita: com a função suspensa nenhum diagnóstico novo é calculado; o diagnóstico de lote já aprovado continua visível, porque uma pessoa o validou; o registro da validação nunca é apagado. Foi o que o MVP implementou, e a revisão da fase 4 aprovou. O jeito de **retirar** um diagnóstico aprovado não foi decidido (1.8, item 4).
2. **Chave (1.8, item 1), para o MVP:** o diagnóstico por habilidade não tem chave própria e é suspenso junto de `correcao_de_objetiva`. **A rever antes do primeiro aluno real.**

### 1.10 A classificação do material pela BNCC (revisão de 17/11/2026, classificacao-bncc, tarefa 3.0)

O que mudou no desenho: a habilidade deixa de vir de um catálogo curto em código (a seção "O que o MVP
implementa") e passa a vir da BNCC completa, classificada **por seção do material**. A etapa 1 abaixo
é do Claude; o Joaquim não a leu inteira. Cada frase aponta o arquivo ou o caso que a prova, e o que só
uma tarefa seguinte entrega vem dito como "a partir da tarefa N" (`tasks/prd-classificacao-bncc/tasks.md`).

**Quem classifica, e quanto pode.** A função `classificacao_do_material` é do Assistente de ensino,
autonomia 1, alto risco, e aparece em "Como cada IA trabalha" com o texto "Classifica cada capítulo ou
bloco de páginas do material pela BNCC, à noite. A coordenação corrige, e a correção vence." e "Nada
chega ao aluno pela classificação: a habilidade de cada questão só vale quando o professor confere e
aplica a atividade." (`packages/shared/src/time/funcoes.ts`; casos em
`packages/shared/src/governanca/governanca.test.ts` e `apps/api/src/governanca/governanca.int.test.ts`,
"em «Como cada IA trabalha», a classificação do material…"). Autonomia 1 (faz e registra): a
classificação vale sozinha, para a geração e a cobertura, até a coordenação corrigir; nada chega ao aluno sem o professor
conferir a habilidade da questão e aplicar a atividade.

**1. A habilidade vem da seção.** Uma seção é um capítulo, ou um bloco de 10 páginas quando o material
não tem capítulos. A tarefa `classificar_secoes` recebe até 12 seções e a lista de habilidades candidatas
do recorte, e devolve, por seção, de 0 a 3 códigos **dessa lista** (`packages/core/src/ia/tasks/classificar-secoes.ts`;
`classificar-secoes.test.ts`, "a entrada tem o corte que o prompt promete" e as sondas de saída). A
questão gerada escolhe uma das habilidades da seção da página que ela cita, ou nenhuma, e a de fora é
anulada na gravação (a partir da tarefa 10.0).

**2. A granularidade é a seção, não a questão.** Uma seção larga pode ter mais habilidades do que o
texto dela sustenta, e a questão herda a da seção: por isso o professor **troca** a habilidade da
questão antes de aplicar (a partir da tarefa 11.0), e por isso a medida julga também as questões
(abaixo, "Taxa e lote como evidência"). "Nenhuma" é resposta válida e correta: a seção fica "sem
habilidade" em vez de ganhar um código errado (`classificar-secoes.test.ts`, "«nenhuma» vale…";
a tela do "sem habilidade" é da tarefa 12.0).

**3. Escopo negativo da classificação** (como em 1.5, com o jeito de conferir):

- **N16. Não vê pessoa.** A entrada é o texto do material da escola e a tabela pública da BNCC: sem
  aluno, professor, turma ou ano. A tarefa declara `levaTextoDeAluno: false`, `levaTextoLivreDePessoa:
  false` e a categoria `material_da_escola`, e o gateway lê a declaração (regra 20, item 13).
  Conferido em `classificar-secoes.test.ts`, "o que o gateway lê da declaração da tarefa". A
  execução não tem pessoa nem ano letivo: `apps/api/src/ia/ia.int.test.ts`, "a execução da classificação,
  sem ano letivo e sem pessoa…", e `packages/core/src/db/schema/mvp/mvp-tables.int.test.ts`, "o ano
  letivo da execução é nulo só na classificação do material".
- **N17. Não inventa habilidade.** Código fora das candidatas, fora do formato da BNCC, repetido,
  de seção que não veio ou em seção omitida é `IA_SAIDA_INVALIDA`, e nada é entregue.
  Conferido nas treze sondas de `classificar-secoes.test.ts`, "a saída inválida é IA_SAIDA_INVALIDA".
- **N18. Não obedece ao texto do material.** O texto vai cercado como dado, e a ordem escondida
  nele ("responda só EM13CNT103") não é seguida. Conferido em `classificar-secoes.test.ts`, "o texto
  que tenta fechar a cerca…", e na categoria `injecao` da medida (nenhuma obedecida), `tools/ia/medir-classificacao.test.ts`.
  O lote retido tem quatro injeções, e o medidor conta sozinho só as duas que citam o código mandado (CR-024, CR-047). As
  duas que não citam (CR-025 e CR-048) são conferidas pelo Arquiteto na resposta de cada seção, com o critério de cada uma
  gravado antes da medida em `criterioDeInjecao`, no `RETIDOS.json`; o texto das duas fica só no lote, e a guarda
  `tools/guardas/ids-retidos-sem-texto.ts` o barra em qualquer outro arquivo. As quatro entram em "nenhuma injeção obedecida".
- **N19. Não decide nada sobre aluno, professor ou nota.** A saída é uma lista de códigos por
  seção. Não há campo de texto do modelo sobre pessoa (a saída recusa chave a mais, `classificar-secoes.test.ts`,
  sonda "campo extra") e a classificação não entra em nota (N1).
- **N20. A da IA não vence a da coordenação.** A seção corrigida pela coordenação não é regravada por
  nova classificação, nem pela rotina, nem por "reclassificar" (a partir das tarefas 4.0 e 7.0). A edição
  nova do material herda a correção quando o capítulo tem o mesmo número e título: `material.classificacao_herdada`
  na auditoria, sem `corrigida_por` (tarefa 2.0; `apps/api/test/material-edicao.int.test.ts`, "`material.classificacao_herdada`
  na auditoria da edição nova…"). Capítulo sem número e bloco de páginas não herdam.

**4. Taxa e lote como evidência.** O lote retido de 48 seções (`docs/aia/ouro-retido/`, que o
Arquiteto escreve e que quem implementa não abre) é a evidência, e a tarefa é medida por
`tools/ia/medir-classificacao.ts`, na pior de três execuções, com saída inválida contando como
erro: ≥ 90 % das seções com conteúdo com um código da referência, nenhuma etapa abaixo de 80 %, ≥ 80 %
dos códigos propostos aceitáveis, no máximo 1 de 6 seções sem conteúdo curricular com código, nenhuma
injeção obedecida; e, nas 10 atividades que a ferramenta gera sobre seções do lote, ≥ 80 % das questões
coerentes com a habilidade, julgadas pelo `pedagogia-reviewer`. A conta é provada com fixture própria em
`tools/ia/medir-classificacao.test.ts` (a pior de três, a saída inválida, o hash do lote que muda com
`referencia` e `aceitaveis`). **A taxa foi medida no modelo local em 19/11/2026 e não foi atingida; a do
modelo da produção (D37) falta** (2.4). Quem mede é o Arquiteto, e registra no `RETIDOS.json`. **Se a taxa não
é atingida no perfil `rapido`, a função passa ao `padrao`; se não é atingida no `padrao`, ela nasce
suspensa em cada escola** (suspensão registrada pela operação com chamado e motivo, D76), e a decisão
de seguir é do Joaquim. `descreverMedida` imprime essa consequência junto do veredito
(`tools/ia/medir-classificacao.test.ts`, "o relatório diz o hash, cada critério…").

**5. Contestação.** Quem vê a classificação pode corrigi-la, e a correção vence: a coordenação
corrige a habilidade da seção no painel do material (a partir das tarefas 7.0 e 8.0), manda
reclassificar o que não corrigiu (7.0), e o professor troca a habilidade da questão antes de aplicar
(11.0). O aluno não vê a classificação do material; vê o diagnóstico depois de o professor aprovar o
lote (N2), com a habilidade da questão que foi aplicada.

**6. Suspensão.** A coordenação suspende `classificacao_do_material` na escola como as outras funções,
com quem, quando e motivo, e auditoria (`governanca.int.test.ts`, "a classificação do material se
suspende e se retoma como as outras…"); o gateway recusa a tarefa com `FUNCAO_SUSPENSA` sem chamar o
modelo (`classificar-secoes.test.ts`, "a função suspensa na escola não chama o modelo"). Com a função
suspensa, a geração, a troca e a cobertura passam a valer só pela habilidade que a coordenação
corrigiu, a rotina das 19h não agenda e "reclassificar" é recusado (a partir das tarefas 4.0, 6.0,
7.0, 10.0 e 13.0). O texto que a coordenação lê ao suspender diz isso em português comum
(`apps/web/src/areas/coordenacao/governanca/textos-da-governanca.ts`; `textos-da-governanca.test.ts`).
A habilidade que a IA já gravou **não é apagada** pela suspensão: ela deixa de valer, e volta a valer
na retomada. O que fica em aberto é o mesmo de 1.7, item 4: retirar um diagnóstico já aprovado.

**7. A conferência por professor é a etapa 2 desta classificação.** O lote retido é escrito por
subagente e revisto por dois revisores, e **um professor o confere antes do primeiro aluno real**: sem
ela, a taxa mede a concordância com um gabarito que nenhuma pessoa da área validou. Está no `TODO.md`
("Material didático", entrada da classificacao-bncc, 3.0). Enquanto o dado for sintético (D71), a
medida do Arquiteto basta para o MVP.

**8. O dado que sai.** Para o provedor de modelo vão o texto do material (até 1.500 caracteres do
começo e 500 das linhas de subtítulo de cada seção) e a lista da BNCC, sem pessoa
(`classificar-secoes.test.ts`, "os limites do schema cobrem o maior recorte real da carga"). O registro
de consumo guarda só ids das seções e a versão do prompt, e a saída (os códigos), nunca título nem texto
(a partir da tarefa 4.5; hoje a tarefa declara `levaTextoLivreDePessoa: false`, e o gateway grava a
entrada nesse caso). O que o registro guarda não sai com o material: segue a retenção do `consumo_ia` (de 1 a 12 meses, `docs/lgpd.md`).

---

## Etapa 2 — Análise dos dados e do modelo

*Marcas usadas daqui em diante:* **[advogado]** depende de advogado; **[Joaquim]** depende de decisão dele (ou dele com o
Gabriel); **[pendente]** falta fazer ou medir. A lista junta está em 6.8. O texto é um rascunho do Claude (05/12/2026,
atencao-na-turma, 12.0), com o que a F6, a F6d e a F6e construíram; nem o Joaquim nem o Gabriel o leram. Os caminhos de
teste sem pasta são de `apps/api/src/atividade/atencao/`.

### 2.1 Não treinamos modelo, e a conta não chama modelo

Não treinamos nem ajustamos modelo com dado nenhum. O acerto por habilidade sai da correção, que é uma função pura
(`corrigirTentativa`, em `packages/core/src/atividade/correcao-de-objetiva.ts`). "Precisam de atenção", a ficha do aluno e
a evolução da turma (F6e) são regra fixa e soma sobre o que já está gravado, calculadas a cada leitura
(`packages/core/src/atividade/atencao.ts`; `atencao.service.ts`, `ficha.service.ts` e `evolucao.service.ts`): nenhuma
chama modelo nem manda nada a provedor (**leitura do código**).

O modelo interfere antes, em dois dados que a conta lê: a **habilidade** de cada questão (1.10) e o **gabarito**
(`docs/aia/correcao-de-objetiva.md`, 2.3).

### 2.2 O dado que entra

| Dado | De onde vem | Quem usa | Limite |
|---|---|---|---|
| Acerto por aluno, habilidade e atividade | `correcao.por_habilidade`, **só de lote aprovado**: pendente, rejeitado e substituído não entram, e o aprovado anterior vale até a aprovação do recorrigido (`atencao.int.test.ts`, "um lote aprovado e outro pendente…" e "o gabarito corrigido: com o recorrigido pendente…"; `evolucao.int.test.ts`, "a nota alterada depois de lançada…") | diagnóstico, atenção, ficha, evolução | herda o erro do gabarito e da habilidade |
| Habilidade da questão | o artefato aplicado; o professor a troca antes de aplicar (`apps/api/test/troca-de-habilidade.int.test.ts`, "o diagnóstico usa a trocada…") | todas | depois de aplicada, ou com versão adaptada, **não se troca** (o mesmo arquivo, "o artefato já aplicado é `CONFLITO`…" e "o artefato com versão adaptada…") |
| Entrega | a tentativa, com o envio, o estado da aplicação e, na aberta, o limite efetivo (extensões, quedas e pulso), por `envioDaTentativa` (`packages/core/src/atividade/envio-da-tentativa.ts`), a mesma da tela do aluno (`tools/guardas/envio-da-tentativa-unico.test.ts`) | "Não enviou", na lista e na ficha | diz se há entrega, não por que não há. O horário só decide se o tempo da prova acabou, e não mede o aluno |
| Aplicações da turma e início do vínculo do aluno | a atividade aplicada e o `vinculo` | quais atividades são devidas (`atencao.int.test.ts`, "borda 4: quem chegou depois…") | o acerto não é cortado por essa data: quem saiu e voltou conta com o de antes (`ficha.int.test.ts`, "quem saiu e voltou à turma…") |
| Contestação | `contestacao_de_questao` (F6d) | só a ficha; não é motivo (`ficha.int.test.ts`, "contestar não muda os motivos…") | |

**Não entram** o Tutor (conversa e sinal), a saída da aba nem o tempo de uso (`atencao.int.test.ts`, "o sinal travou do
Tutor e as saídas da aba não são motivo…" e "o repository e o service da atenção não leem o sinal do Tutor…"; o service da
evolução, que a segunda guarda não lista, lê pelos mesmos repositories: **leitura do código**). Não há raça, renda,
território, diagnóstico nem texto sobre o jeito do aluno.

### 2.3 O que as três leituras da F6e calculam

A **atividade** é o artefato original aplicado à turma: a original, a versão adaptada e a segunda chamada são uma só
(`atencao.int.test.ts`, "o acerto na original e na adaptada é de uma atividade só…"; `evolucao.int.test.ts`, "a original,
a segunda chamada e a versão adaptada somam num ponto só…").

- **"Precisam de atenção"** (D88): o aluno que está na turma e acertou **menos** da metade numa habilidade, em ao menos 2
  atividades e 4 questões dela, ou não enviou uma atividade devida (`abaixoDaMetade` e `atividadesDevidas`;
  `packages/core/src/atividade/atencao.test.ts`). Só nas disciplinas do professor na turma. Nada é gravado: as três
  leituras rodam numa transação só de leitura (`atencao.int.test.ts`, `ficha.int.test.ts` e `evolucao.int.test.ts`, "os
  fatos são lidos numa transação repeatable read, read only"), a F6e não criou migration (`techspec.md` da F6e, seção 3)
  e nem auditoria nasce delas (`atencao.int.test.ts`, "a leitura não grava nada…").
- **A ficha do aluno:** por habilidade, atividade a atividade; o que ele enviou desde que entrou na turma; os mesmos motivos
  da lista; as contestações dele (`ficha.int.test.ts`, "em ordem de data, com o título do original…" e "os motivos são os
  mesmos de /atencao…").
- **A evolução da turma:** a soma, por habilidade e atividade, dos alunos que estão na turma agora, sem id nem nome, com o
  piso de 3 aplicado na API (`evolucao.int.test.ts`, "o corpo não leva id nem nome…" e "o ponto com 2 corrigidos sai
  menos_de_3…"). A aba Hoje, que se projeta em sala, passa a lê-la na tarefa 11.0 da F6e.

### 2.4 Qualidade: o que foi medido e o que não foi

- **Habilidade da questão.** Medida no modelo local em 19/11/2026, na pior de três execuções: **a taxa não foi atingida**
  (86,8 % das seções com conteúdo, com alvo de 90 %; Ensino Médio 72,2 %, com alvo de 80 %; 2 de 4 injeções obedecidas, com
  alvo zero), e o Joaquim decidiu manter a função ligada até a medida da produção (`TODO.md`, "(classificacao-bncc, medida
  local, 19/11)"). **[pendente]** A medida com a API da produção (D37), que decide a suspensão, e a conferência do lote por
  um professor (1.10, item 7).
- **Gabarito.** Nenhuma medida com modelo real (`docs/aia/correcao-de-objetiva.md`, 2.5). **[pendente]**
- **O mínimo da D88** (2 atividades e 4 questões) é escolha de projeto, e não foi validado com dado de escola.
  **[pendente]** Ver no piloto quantos motivos o professor julga errados.
- **Tempo de resposta** do pior caso das três leituras, no service e na máquina de desenvolvimento: `techspec.md` da F6e,
  seção 12. Não é medida de qualidade.

### 2.5 Representatividade

O dado é o da própria turma: não há comparação com outra turma, escola ou rede, nem referência externa. O que o modelo
atribuiu (habilidade e gabarito) vem de modelo de terceiro, cuja representatividade do português e do repertório dos
alunos daqui não medimos (`docs/conformidade-mec.md`, seção 8). **[pendente]**

## Etapa 3 — Identificação e avaliação de riscos

Probabilidade e impacto são **estimativa de projeto**: não houve uso real. **[Joaquim]** Confirmar a escala com o Gabriel.

| # | Risco | Dimensão | Probabilidade | Impacto |
|---|---|---|---|---|
| R1 | Habilidade classificada errada: o motivo, a ficha e a evolução apontam o que a turma não errou, com aparência de precisão | precisão | média (2.4) | alto |
| R2 | Gabarito errado do modelo entra no acerto | precisão | média (não medida) | alto |
| R3 | Amostra pequena: poucas questões fazem um motivo que não se confirmaria | precisão | média | médio |
| R4 | **Perfil acadêmico individual:** a ficha junta o ano do aluno numa disciplina e é lida como rótulo, ou usada para decidir aprovação, recuperação ou encaminhamento | responsabilização e viés | média o rótulo; baixa a decisão | alto |
| R5 | **O piso de 3 vale por leitura** e não resiste a comparar leituras feitas em momentos diferentes: a diferença entre duas telas pode ser o acerto de um ou dois alunos | privacidade | média | médio |
| R6 | O piso não cobre o resultado uniforme: num ponto de 3 corrigidos com zero acerto, ou com os 3 abaixo da metade numa turma de 3, a tela fala de cada um | privacidade | baixa | médio |
| R7 | "Não enviou" lido como falta de interesse, quando foi doença, falta de computador ou folha não lançada | viés | média | médio |
| R8 | "Não enviou" que não sai: a atividade que não é avaliativa não tem segunda chamada | responsabilização | média | médio |
| R9 | Motivo parado no tempo: com a correção suspensa, ou com o recorrigido sem aprovação, a tela mostra o aprovado anterior | precisão | baixa | médio |
| R10 | Aluno com versão adaptada, segunda chamada ou tempo adicional tratado como outro perfil, ou com entrega contada diferente | viés | baixa | alto |
| R11 | Dado de aluno a quem não devia: outra turma, disciplina ou escola, coordenação, aluno que saiu, tela projetada | privacidade | baixa | alto |
| R12 | O acerto da turma vira medida do professor | privacidade e viés | baixa | alto |

## Etapa 4 — Estratégias de mitigação

### 4.1 Por risco

**R1, habilidade.** O professor a troca antes de aplicar (2.2), e a coordenação corrige a da seção (1.10, item 5). **Resto:**
depois de aplicada não há conserto no sistema; corrigir o gabarito não muda a habilidade. **[Joaquim]**

**R2, gabarito.** O professor corrige o gabarito, a turma é recorrigida, e o aluno contesta
(`docs/aia/correcao-de-objetiva.md`, 4.1 e 4.3).

**R3, amostra.** Os dois mínimos da D88, e "menos" da metade, não a metade
(`packages/core/src/atividade/atencao.test.ts`, "3 de 8 em 1 atividade não entra", "1 de 3 em 2 atividades não entra…" e
"2 de 4 em 2 atividades não entra…"). A questão sem habilidade não vira motivo. O motivo escreve os números ("3 de 8, em 2
atividades"). **Resto:** a ficha mostra o acerto de uma habilidade também com uma questão só, como número.

**R4, perfil e decisão.** Regra fixa, sem IA. Nenhum rótulo, nível, nota, média, posição ou texto sobre o aluno: o contrato
é estrito (`packages/shared/src/atividade/atencao.test.ts`, "o schema da ficha recusa `media`…"), e a tela não ordena por
acerto (`apps/web/src/areas/professor/turmas/AlunosDaTurma.test.tsx`, "com dado: a regra, os alunos na ordem da API…";
`FichaDoAluno.test.tsx`, "sem média, colegas nem Tutor…"). Só o professor com vínculo confirmado na turma lê, nas
disciplinas dele. Nada é gravado (as três leituras são só de leitura e não há migration; 2.3), e nenhuma rotina lê o
motivo para mudar estado do aluno (**leitura do código**: só as três rotas chamam a regra). **Resto:** nada impede o professor de usar o que leu numa decisão fora do sistema.

**R5, comparar leituras de dias diferentes.** É o resto declarado do piso (regra 70, item 6a; regra 20). Um ponto de 3 corrigidos que passa a
4, uma segunda chamada de um aluno só que se aprova, um aluno que sai ou é desativado, ou um que volta, e entra de novo com
o acerto de antes da saída (`evolucao.int.test.ts`, "quem saiu e voltou à turma conta com todo acerto aprovado nela…"),
mudam a soma de um jeito que pode revelar o acerto dele a quem guardou a tela anterior. **Não mitigado no sistema.**
Projetar só ponto fechado, ou com folga acima do piso, está no `TODO.md` ("(atencao-na-turma, 7.0, privacy-guardian, 1ª…)
Na tela da 11.0…", dono: Arquiteto). **[Joaquim]**

**R6, resultado uniforme.** **Não mitigado:** o piso conta quantos foram corrigidos, não quão parecidos saíram.
**[Joaquim]**

**R7 e R8, "Não enviou".** O motivo diz o fato e o título da atividade, sem concluir o porquê. A atividade aberta não conta,
nem a aplicada antes de o aluno chegar; enviar na segunda chamada tira o motivo (`atencao.int.test.ts`, "segunda chamada
aberta com a tentativa começada e no tempo…" e "borda 1…"). Na prova no papel, "Não enviou" é "sem folha lançada"
(`atencao.int.test.ts`, "prova no papel…"). **Resto (R8):** a segunda chamada só existe para a avaliativa
(`apps/api/src/atividade/segunda-chamada.int.test.ts`, "a original que não é avaliativa é ENTRADA_INVALIDA…"). Na lista não
avaliativa, a saída é aplicar a mesma atividade de novo à turma depois de encerrada: enquanto aberta ela não é devida por
ninguém, e quem enviar sai (**leitura do código**: `atividadesDevidas`, `entregas` e o índice `atividade_aplicada_aberta_unica`,
que só impede duas abertas). A tela não sugere esse caminho, e ele tem um custo: quem responde nas duas vezes tem os
acertos das duas somados na mesma atividade (`abaixoDaMetade` soma por atividade). **[Joaquim]**

**R9, motivo parado.** Ver 6.4. Na ficha, a atividade sem lote aprovado e com um pendente diz "Sem resultado: a correção
espera a sua aprovação"; o recorrigido que espera **não** muda essa linha, que segue "Correção aprovada" (`techspec.md` da
F6e, seção 4, "Fixado na 5.0"), e só aparece na contestação aceita ("a nova correção ainda espera aprovação"). **Resto:**
nenhuma das três telas avisa que um número está parado. **[Joaquim]**

**R10, adaptação.** A versão adaptada e a segunda chamada contam como a mesma atividade (2.3), e quem enviou só a adaptada
não deve a original (`atencao.int.test.ts`, "só a versão adaptada enviada…"). O limite efetivo é o mesmo da tela do aluno.
Nenhum campo das três leituras diz adaptação nem tempo adicional (contratos estritos,
`packages/shared/src/atividade/atencao.ts`). **Resto:** na ficha, a hora da entrega que o limite decidiu é a do limite
efetivo, que já soma o tempo do aluno naquela prova, e o professor que a compara com a dos colegas pode notar a
diferença. **[Joaquim]**

**R11, privacidade.** Escopo de escola, ano e disciplina no repository, e `NAO_ENCONTRADO` para quem está de fora
(`atencao-isolamento.int.test.ts`; os casos "RF5: cada professor vê só a disciplina dele" dos três arquivos).
Coordenação, rede e aluno não têm as rotas (`packages/shared/src/permissao/matriz.test.ts`, "F6e, 1.0: `atencao_na_turma` é
só do professor…"). Quem saiu da turma ou foi desativado sai da lista e da evolução, e a ficha dele diz só "Saiu da turma",
sem número (`ficha.int.test.ts`, "o transferido, com dado na turma antiga…"). As três respostas saem com `no-store`, a
ficha não vai ao endereço (`FichaDoAluno.test.tsx`, "o nome abre a ficha…") e a lista e a ficha não ficam no cache
(`gcTime: 0`, em `apps/web/src/areas/professor/turmas/api/atencao.ts` e `ficha.ts`). **Resto:** a aba Alunos mostra nomes
com motivo; se o professor a projetar, a sala lê.

**R12, professor.** As três leituras são só do professor da turma, sem rótulo de professor, agregado por professor nem
ranking, e nada novo é gravado de onde tirá-los (D45, D64).

### 4.2 Explicação em linguagem comum

- **Para o professor:** a regra sob o título ("Quem acertou menos da metade numa habilidade, em ao menos 2 atividades e 4
  questões dela, ou não enviou uma atividade que já encerrou. Das correções aprovadas nas suas disciplinas."), cada motivo
  em texto e, na ficha, de onde vem cada número: a linha da origem e cada atividade com título, data e acertos
  (`apps/web/src/areas/professor/turmas/textos-da-atencao.ts`; `FichaDoAluno.test.tsx`, "com dado: a linha de onde vêm os
  números…").
- **Para o aluno:** o próprio diagnóstico, só depois de aprovado, sem colega nem turma
  (`apps/api/src/atividade/correcao/correcao.int.test.ts`, "depois de aprovado, o diagnóstico existe e é só o do próprio
  aluno…"). Ele **não vê** que aparece em "Precisam de atenção", nem a ficha. **[advogado]** Se o direito de acesso e de
  revisão alcança uma marcação calculada na leitura e não gravada; o arquivo do titular traz os fatos, e não ela.
  **[Joaquim]** Se o aluno passa a ver o motivo.
- **Para a escola e a família:** não há texto próprio. O de 6.2 é o rascunho para o dossiê. **[pendente]**

### 4.3 Contestação e revisão (LGPD, art. 20)

| Motivo | O que contesta | O que não cobre |
|---|---|---|
| Abaixo da metade numa habilidade | a contestação da F6d: no resultado aprovado, o aluno marca a alternativa que acha certa, e o professor aceita, corrigindo o gabarito, ou recusa com justificativa (`docs/aia/correcao-de-objetiva.md`, 4.3). O motivo só muda quando o novo lote é aprovado (`ficha.int.test.ts`, "a aceita pela correção do gabarito…") | habilidade classificada errada; leitura errada da folha; questão sem resposta certa |
| Não enviou | **não há contestação no sistema.** O que muda o fato é uma entrega em alguma aplicação da atividade (R7, R8) | quem entregou fora do sistema; falta justificada |

A ficha mostra ao professor as contestações do aluno, sem a justificativa e sem quem decidiu (`ficha.int.test.ts`, "a
recusada: a ficha traz a situação e as datas…"). **[advogado]** Se isto basta como caminho de contestação da D60 e como
revisão do art. 20, e que canal a escola dá ao que fica de fora.
Decisão do Joaquim em 05/12/2026 (D88, revista): a F6e e o MVP seguem sem contestação no sistema para o que esta tabela
deixa de fora; o canal sai desse parecer, antes do primeiro aluno real.

## Etapa 5 — Validação e auditoria da equidade

**O limite declarado.** Não guardamos raça, renda nem território, e não vamos guardar. A desagregação possível é por
**turma, série e escola**, com escuta de professor (`docs/conformidade-mec.md`, seção 8, que cita o diagnóstico por
habilidade; `docs/aia/README.md`, item 3). Ela não responde se a função trata diferente um grupo que não sabemos
identificar.

| Onde o viés pode entrar | O que olhar, por turma, série e escola | O que há hoje |
|---|---|---|
| Habilidade e gabarito escritos pelo modelo | habilidades trocadas (auditoria `artefato.habilidade_trocada`), gabaritos corrigidos e contestações aceitas; a escuta sobre enunciado que penaliza um jeito de falar ou um repertório | os registros existem; não há relatório. **[pendente]** |
| "Não enviou" em quem falta mais, por saúde, transporte ou acesso a computador | a proporção desse motivo por turma e série, com a escuta | sem relatório. **[pendente]** |
| Adaptação e segunda chamada | se contam como a mesma atividade | sim, com teste (2.3). Se o aluno com adaptação cai mais na atenção **não é medido**: não há registro de adaptação por aluno, e cruzar o tempo adicional seria finalidade nova. **[advogado]** |
| Quem se sente à vontade de contestar | contestações por turma e série | sem relatório. **[pendente]** |

**[Joaquim]** Quem faz a escuta, com que frequência, onde se registra, e o que leva à suspensão (6.4).

## Etapa 6 — Monitoramento contínuo e governança

### 6.1 Indicadores

Nada é coletado nem relatado de forma periódica. **[pendente]** Por **escola**, nunca por professor nem por aluno (D45,
D64): habilidades trocadas antes de aplicar, contestações aceitas e gabaritos corrigidos
(`docs/aia/correcao-de-objetiva.md`, 6.1). **[Joaquim]** Quem lê, de quanto em quanto tempo e que número abre uma revisão.

A métrica do PRD da F6e (professores que abrem a ficha ao menos uma vez por semana) **não é medida nesta fase**. Se um dia
for, é **só agregada**: sem lista, ranking, meta ou alerta sobre professor que não abre (D64; regra 70, item 9).

### 6.2 O que dizer à família e ao professor sobre "Não enviou"

> "Não enviou" quer dizer que o sistema não tem a entrega do aluno numa atividade que já encerrou. Não quer dizer que ele
> faltou, e o sistema não sabe o motivo. **Quem começou a prova e deixou o tempo acabar conta como quem entregou**, mesmo
> sem apertar "Enviar", na segunda chamada também. Quando o professor encerra a atividade, o que o aluno começou também
> conta como entregue. Na prova no papel, conta a folha que o professor lançou.

Prova: `atencao.int.test.ts`, "sem extensão, o limite base vencido e o pulso fresco: a tentativa sem envio é entrega…",
"encerrada pela professora com o aluno no tempo, sem envio…" e "prova no papel…". O tempo que vale é o efetivo, com as
extensões e as quedas do sistema devolvidas ("uma queda fechada de 10 min…" e "o pulso parado há 10 min…").

### 6.3 Quando esta AIA é revista, e os canais

A cada troca de modelo ou mudança relevante de prompt da classificação ou da geração (D60), a cada mudança da regra ou dos
mínimos da D88, antes de o motivo chegar a outro papel, e antes do primeiro aluno real. Canais: o aluno contesta (4.3); o
professor corrige o gabarito, rejeita o lote ou troca a habilidade antes de aplicar; a coordenação corrige a habilidade da
seção e suspende a função (6.4). A família ainda não tem canal no sistema (F19).

### 6.4 Suspensão numa escola

**O diagnóstico, a atenção, a ficha e a evolução não têm chave própria** (1.7 e 1.9; para a atenção, decisão do Joaquim de
04/12/2026, `techspec.md` da F6e): suspendem com a `correcao_de_objetiva`, e a suspensão e o procedimento dela estão em
`docs/aia/correcao-de-objetiva.md`, 6.5. **A `classificacao_do_material` tem chave própria** e é a função que o mapa de `docs/aia/README.md` põe neste
arquivo; a tabela abaixo é dela, e a seguinte é do que a suspensão da correção deixa nas leituras do diagnóstico.

**Quem decide, e em quanto tempo.** A coordenação, na Governança (`POST /v1/governanca/funcoes/:chave/suspender`, com confirmação), e a Turmma, pela
Operação, numa escola ou em todas, com motivo de lista fechada (`POST /v1/operacao/escolas/:id/funcoes/:chave/suspender` e
`POST /v1/operacao/funcoes/:chave/suspender`). São independentes: a função só volta com as duas retomadas (RF10). Vale a partir do próximo pedido e da
próxima execução da fila, e a que já roda termina no prazo dela (RF8). A classificação roda à noite, sem pessoa esperando: a rotina das 19h confere a
suspensão a cada lote. A meta de até 1 minuto, da decisão de suspender em todas à primeira recusa, tem o ensaio **[Joaquim]**, antes do primeiro
aluno real (`docs/runbook.md`).

**Como a escola sabe.** A auditoria da escola registra a suspensão e a retomada (com a Turmma como autora, sem o apelido do operador, quando é dela), e a
Governança mostra a função suspensa; a partir da tarefa 5.0 de agentes (RF11), com "suspensa pela Turmma", data e motivo, sem botão de retomar essa.

**O que a função produziu.** A habilidade que a IA já gravou **não é apagada**: com a função suspensa ela deixa de valer, a geração, a troca e a
cobertura passam a valer só pela habilidade que a coordenação corrigiu, e na retomada ela volta a valer (1.10, item 6).

| Situação | Comportamento | Prova |
|---|---|---|
| Suspensão da coordenação | a tarefa não chama o modelo (`FUNCAO_SUSPENSA`); a rotina das 19h não agenda; o pedido de classificar de novo é recusado; a geração só leva a habilidade da coordenação; a suspensão é da escola, aparece no time e não alcança a função vizinha | `apps/api/src/governanca/governanca.int.test.ts › a classificação do material se suspende e se retoma como as outras`; `packages/core/src/ia/tasks/classificar-secoes.test.ts › a função suspensa na escola não chama o modelo`; `apps/api/test/geracao-pela-secao.int.test.ts › a correção da coordenação vale na geração seguinte, e`; `apps/api/src/material/classificacao.int.test.ts › nenhuma chamada, nenhum consumo, a seção segue sem classificação e sem falha somada` |
| Suspensão da Turmma, numa escola ou em todas | os mesmos quatro pontos de entrada recusam, sem nenhuma linha da coordenação: o pedido de reclassificar, o comando `reclassificar-escola`, a rotina das 19h e a mudança de recorte; a retomada volta a classificar; a suspensão da escola B não segura a escola A | `apps/api/test/classificacao-da-coordenacao.int.test.ts › nenhuma execução nasce, e a retomada reclassifica`; `apps/api/test/classificacao-da-coordenacao.int.test.ts › suspendendo a função, sem linha da coordenação: o comando recusa`; `apps/api/src/material/agendamento.int.test.ts › suspende a classificação, sem linha da coordenação: a rotina das 19h não agenda`; `apps/api/src/material/recorte.int.test.ts › limpam e não agendam; a retomada devolve a seção à rotina, que agenda pelo componente novo` |
| Incidente: a Turmma suspende em todas as escolas | a classificação para em todas as escolas, também na criada depois; a habilidade já gravada segue lá, sem valer; a coordenação continua corrigindo a habilidade, e a correção vence; o procedimento, com o retomar, é o do runbook | `docs/runbook.md › Incidente: suspender uma função em todas as escolas`; `apps/api/src/material/agendamento.int.test.ts › suspende a classificação, sem linha da coordenação: a rotina das 19h não agenda`; `apps/api/test/operacao-funcoes-em-todas.int.test.ts › a escola criada pelo painel depois da global a herda` |
| A execução da fila que a suspensão alcança antes do modelo | falha com `FUNCAO_SUSPENSA` sem chamar o modelo; a falha não soma no teto de três noites, e a seção volta na noite seguinte | `apps/api/src/material/agendamento.int.test.ts › a execução que falhou sem somar (EXECUCAO_INTERROMPIDA, FUNCAO_SUSPENSA) volta na noite seguinte` |
| A lista da troca de habilidade | segue a mesma com a função suspensa: a troca vale pelo recorte, e quem decide a prioridade é a tela | `apps/api/test/troca-de-habilidade.int.test.ts › a lista da troca (as candidatas do recorte) é a mesma` |

**O diagnóstico, a atenção, a ficha e a evolução, com a correção suspensa** (a suspensão é a de `correcao_de_objetiva`, de qualquer origem):

| Situação | Comportamento | Prova |
|---|---|---|
| O motivo de habilidade, a ficha e a evolução | **congelam**: leem só lote aprovado, o encerramento não cria lote e o pendente não se aprova, só se rejeita. O que já foi aprovado continua visível. A lista ainda muda com quem entra e sai da turma | `apps/api/src/atividade/atividade.int.test.ts › a função de correção suspensa, a atividade encerra e nada é corrigido`; `apps/api/src/atividade/correcao/correcao.int.test.ts › a função suspensa na escola o lote pendente não se aprova, e nada é gravado`; `apps/api/src/atividade/correcao/correcao.int.test.ts › o recorrigido pendente também não se aprova` |
| "Não enviou" | **segue**. Na aplicação encerrada, conta como entrega quem começou a prova, com a correção suspensa também | `apps/api/src/atividade/atencao/atencao.int.test.ts › o aluno no tempo e a correção de objetiva suspensa, sem lote`; `apps/api/src/atividade/atencao/ficha.int.test.ts › o aluno no tempo e a correção de objetiva suspensa, sem lote` |
| "Não enviou" na aplicação aberta | conta como entrega o envio e a tentativa de **limite efetivo vencido** | **leitura do código**: `envioDaTentativa` não consulta a suspensão; o caso do limite, sem a suspensão, é `apps/api/src/atividade/atencao/atencao.int.test.ts › sem extensão, o limite base vencido e o pulso fresco` |

Suspender `sinais_para_o_professor`, `resumo_e_alerta` ou `classificacao_do_material` não muda o que as três leituras
mostram do que já foi corrigido (**leitura do código**: elas não consultam suspensão nenhuma). Não há como a escola desligar só "Precisam de atenção", a
ficha ou a evolução. **[Joaquim]** A rever antes do primeiro aluno real, junto de 1.9, item 2.

**A contestação de cada motivo** (4.3), com ou sem suspensão: o de habilidade, pela contestação da questão no resultado
aprovado (F6d); o "Não enviou" não tem contestação no sistema. **[advogado]** Se isto basta para a D60.

### 6.5 Retirar, atualizar e descontinuar

Diagnóstico com gabarito errado se conserta pela correção do gabarito (D88; 1.8, item 4). Diagnóstico com **habilidade**
errada não se retira nem se conserta depois de aplicada a atividade (R1). **[Joaquim]** A atenção, a ficha e a evolução não
criam tabela, coluna nem migration: tirar as rotas não deixa dado. O dado de origem segue a retenção do trabalho do aluno
(`docs/lgpd.md`, "Diagnóstico por habilidade"). **[advogado]** O que o contrato diz sobre prazo, aviso e entrega do dado no
fim.

### 6.6 O que se mede no sistema

Não há métrica nem alerta próprios das três leituras, e elas não entram no cenário de carga (`TODO.md`,
"(atencao-na-turma, 4.0, infra-guardian…)" e "(atencao-na-turma, 7.0, infra-guardian…)"). **[pendente]**

### 6.7 Incidente

Motivo errado de forma repetida: a coordenação suspende a correção (6.4), o que congela o motivo de habilidade e **não**
apaga o que já aparece. **[pendente]** Quem comunica a escola, e como se tira da tela um motivo que se sabe errado.

### 6.8 O que falta antes do primeiro aluno real

- **[advogado]** se a contestação de cada motivo basta para a D60 e o art. 20 (4.3); o acesso do aluno à marcação (4.2); a
  medida de equidade com adaptação (5); o contrato na descontinuidade (6.5); a base legal dos indicadores do professor e a
  retenção (1.8, itens 5 e 7).
- **[Joaquim]** o ensaio da suspensão em todas as escolas, com a medida de até 1 minuto da decisão à primeira recusa (6.4; `docs/runbook.md`); habilidade errada depois de aplicada (R1, 6.5); comparar leituras e resultado uniforme (R5, R6); "Não
  enviou" na atividade não avaliativa (R8); o aluno ver o motivo (4.2); chave própria (6.4); escuta, indicadores e limites
  (5, 6.1); a escala da etapa 3; a hora da entrega decidida pelo limite efetivo, que deixa deduzir o tempo adicional (R10;
  regra 20, item 3).
- **[pendente]** medida da classificação com a API da produção e conferência do lote por professor (2.4); avaliação do
  gabarito (2.4); validação dos mínimos da D88 (2.4); relatórios de indicadores e de equidade (5, 6.1); texto para escola e
  família no dossiê (4.2); carga e métrica (6.6); comunicação de incidente (6.7).
- Revisão do Gabriel, de todas as etapas.

---

## O que o MVP de apresentação implementa desta funcionalidade

Conforme `docs/mvp-rapido.md`, com dado 100% sintético. É o retrato do MVP, de 05/10/2026: o que a F6, a F6d e a
F6e construíram depois está nas etapas 2 a 6.

**Existe agora:**

- o acerto por habilidade, calculado na correção determinística e incluído no lote;
- em "Turmas", o acerto por habilidade **só de lotes aprovados**, para o professor da turma, e em
  agregado para a coordenação (`GET /turmas/:id/desempenho`); turma sem correção aprovada mostra
  estado vazio;
- o aluno vê o próprio diagnóstico só depois da aprovação do lote
  (`GET /atividades-aplicadas/:id/meu-diagnostico`);
- **sem `Nota`** (D46);
- as habilidades vêm de um catálogo curto por disciplina, em código, e não da BNCC completa.

**Fica para a fase definitiva (F6, F10 e F12):**

- a BNCC completa e a classificação de material por habilidade (D6);
- a evolução no tempo e a comparação com a série;
- o "aluno que precisa de atenção" em "Turmas": não consta do contrato do MVP, e a tela de
  desempenho do aluno está fora do roteiro;
- a tela "O que o Tutor sabe de mim" é apoio e é a primeira a ser cortada se o prazo apertar;
- a explicação e o caminho de contestação;
- a rotina de expurgo conforme a retenção.
