# AIA — Sinais e alertas

> **Funcionalidade:** o que o Tutor avisa ao professor da turma, "Precisam de atenção" em
> "Turmas" (D69, D73, D88) e o resumo e os alertas do Analista de desempenho escolar para a
> coordenação.
> **Funções cobertas** (`FUNCOES`, em `packages/shared/src/time/funcoes.ts`):
> `sinais_para_o_professor` — agente Tutor, autonomia 2 (executa e avisa), alto risco; e
> `resumo_e_alerta` — agente Analista de desempenho escolar, autonomia 2, alto risco. "Precisam de
> atenção" em "Turmas" não tem chave em `FUNCOES`, por decisão do Joaquim de 04/12/2026 (1.7, ponto 3):
> é regra fixa, sem modelo, calculada na leitura, e as etapas 2 a 6 dela estão em
> `docs/aia/diagnostico-por-habilidade.md`.
> **Estado:** etapa 1 fechada para o MVP em 05/10/2026, com as decisões do Joaquim da seção 1.9;
> revisão do Gabriel pendente. Revista pela D88 no que toca "Precisam de atenção" (05/12/2026,
> atencao-na-turma, 12.0). O texto da etapa 1 é do Claude (04/10/2026); o Joaquim decidiu os itens
> listados em 1.9, não leu o texto inteiro.
> **Etapas 2 a 6:** as do **resumo e alerta do Analista** são rascunho do Claude de 17/12/2026 (agentes,
> tarefa 13.0), com o que o código faz hoje; nem o Joaquim nem o Gabriel o leram. As dos **sinais do
> Tutor** seguem devidas e ficam para a F9 (`tasks/prd-agentes/prd.md`, seção 3), marcadas
> **[pendente]** em cada etapa. O que falta antes do primeiro aluno real está junto, em 6.8 (D60, D71).
> Enquanto o dado for 100% sintético, a etapa 1 basta para o MVP de apresentação.
> **Sobre as fontes:** esta AIA foi escrita pela cobertura de imprensa do ato do CNE de 01/09/2026. O texto oficial é a
> Resolução CNE/CP nº 1, de 11/11/2026, lida em 01/01/2027 (`docs/regulacao.md`, seção 1); onde divergem, vale ele, e a
> conferência item a item está no `TODO.md`.
> **Pergunta aberta que esta AIA carrega:** acompanhar a saída da aba **fora** de avaliação. Hoje
> não existe (D70). Ver 1.8, item 1.

---

## Etapa 1 — Justificação e escopo

### 1.1 Para que existe, e que problema da escola resolve

**Para o professor.** O Tutor só é permitido porque é supervisionado (D47), e supervisionar
trinta conversas ao mesmo tempo, lendo uma a uma, não é possível numa aula. O sinal resolve isso:
diz ao professor quem travou e onde, quem pediu a resposta pronta e qual dúvida se repetiu, para
ele ir até a carteira certa. Em "Turmas", o mesmo raciocínio vale fora da aula: quem precisa de
atenção, e por qual fato.

**Para a coordenação.** Quem responde pela escola precisa enxergar o que está acontecendo sem
abrir aluno por aluno e sem vigiar professor. O Analista de desempenho escolar entrega um resumo
semanal e um alerta quando algo passa do limiar, sempre em agregado por série e disciplina.

**Resultado esperado:** o professor age mais cedo, sobre um fato; a coordenação vê tendência, não
pessoa; ninguém é decidido por um sinal.

### 1.2 Por que IA, e a alternativa menos invasiva

Há duas alternativas ao sinal, e as duas são piores para o aluno. Sem sinal nenhum, o Tutor
ficaria sem supervisão, o que a regra 70, item 4, proíbe. Com o professor lendo todas as
conversas, a supervisão viraria leitura integral do que cada aluno escreveu. O sinal é a
alternativa **menos** invasiva: mostra o fato que pede ação, e não a conversa.

Dentro do sinal, parte não precisa de modelo. Contar entregas, acertos e tentativas é aritmética.
O modelo se justifica onde é preciso ler o que o aluno escreveu — reconhecer que ele pediu a
resposta pronta, ou que a dúvida de agora é a mesma de antes. Essa classificação carrega texto de
aluno e segue a D62. Qual sinal usa modelo e qual é só conta é assunto da etapa 2.

No Analista, os números são agregação, sem modelo. O modelo **não escreve texto**: devolve os
agregados como vieram e escolhe, em listas fechadas, o tipo e as hipóteses de cada alerta; a frase
quem monta é a tela (2.1).

O que torna a função de alto risco é o efeito: um sinal sobre um aluno nomeado é perfilização
acadêmica individual, e chega perto de inferência comportamental (regra 70, tabela da
classificação).

### 1.3 Quem é afetado

- **O aluno.** É nomeado num sinal para o professor da turma. Um sinal errado ou mal lido muda o
  jeito de o professor olhar para ele.
- **O professor da turma.** Recebe os sinais. É também, em agregado, objeto do que o Analista
  mostra à coordenação, porque o desempenho das turmas dele é o indicador dele (D45).
- **A coordenação.** Recebe o resumo e os alertas.
- **A orientação educacional ou a direção.** Precisam receber o sinal "precisa de atenção humana"
  quando há risco à vida (`docs/regulacao.md`, seção 7).
- **A família.** Não é contatada por esta função.

### 1.4 O que a função faz (escopo positivo)

**Sinais do Tutor para o professor (`sinais_para_o_professor`).**

1. Por evento, e em resumo diário, o Tutor avisa o professor da turma, na thread dele em "Seu
   time": quem travou e onde, quem errou muito, quem pediu a resposta pronta, qual a principal
   dificuldade, qual dúvida se repetiu e quem concluiu o que foi atribuído (`docs/agentes.md`;
   `docs/glossario.md`, "Sinal").
2. O sinal **"precisa de atenção humana"** (D36) avisa que um aluno escreveu, de forma explícita,
   algo pessoal e delicado. Chega **sem o conteúdo**.
3. **Nível de autonomia 2: executa e avisa.** O sinal não espera aprovação, porque não decide
   nada: é aviso para uma pessoa olhar.
4. O aluno aparece nomeado **só para o professor da turma** (D34).
5. Todo sinal sai de **fato declarado** — entrega, desempenho, o que o aluno escreveu — e diz de
   que fato saiu (D57).

**"Precisam de atenção", em "Turmas".**

6. Sai de acerto por habilidade, só de correção aprovada, e de entrega (D88), sem o sinal do Tutor, a
   conversa dele nem a saída da aba. Cada motivo vem em texto, a ficha mostra de onde vem cada número, e o
   aluno aparece nomeado só para o professor da turma (D69), nas disciplinas dele. O motivo de habilidade
   se contesta pela questão (F6d); o "Não enviou" não tem contestação no sistema
   (`docs/aia/diagnostico-por-habilidade.md`, 4.3).

**Resumo e alerta do Analista (`resumo_e_alerta`).**

7. Toda segunda de manhã, e por evento que passa do limiar, monta o resumo e o alerta da
   coordenação **em agregado por série e disciplina**: média fora da curva, habilidade em queda,
   consumo de IA alto, alunos em risco. **Nível de autonomia 2.**
8. O alerta é **hipótese com contexto**, nunca veredito.
9. O detalhe por turma, professor ou aluno só abre com registro em auditoria (D34, D45). O
   recorte com um professor só conta como nominal (D45 revista).
10. Só avisa a coordenação. Nunca contata professor nem família.

Toda notificação sai dentro do horário útil da escola (D59).

### 1.5 O que a função não faz (escopo negativo)

Cada item traz o fundamento e o jeito de conferir, por teste automatizado ou por leitura de tela.

#### O que nenhum sinal ou alerta é

**N1. Não infere emoção, humor, atenção, comportamento nem personalidade.** Não existe sinal de
"desmotivado", "distraído", "ansioso" ou parecido.
Fundamento: D57; ECA Digital, art. 26; Decreto 12.880, art. 10; regra 70, item 7.
Como se confere: a lista de tipos de sinal é fechada; teste que recusa tipo fora dela; leitura
dos textos da aba Hoje da turma e do painel "O que o Tutor viu".

**N2. Não guarda texto sobre a pessoa.** O sinal traz o tipo e o fato de origem (a questão, a
habilidade, a atividade), não uma frase sobre o aluno.
Fundamento: D66; D57; regra 70, item 4d.
Como se confere: leitura do esquema da tabela de sinais; nenhum campo é texto livre sobre o
aluno.

**N3. Não mede tempo ocioso e não acompanha a navegação do aluno.** Não existe aviso de "aluno
usando outra IA" nem de "aluno parado".
Fundamento: regra 70, item 7; D69; D70.
Como se confere: não há evento de inatividade nem de foco de aba no contrato do Tutor; nenhum
tipo de sinal fala de tempo ou de navegação.

**N4. Não acompanha saída da aba fora de avaliação.** Durante a avaliação, a contagem é da
correção (`docs/aia/correcao-de-objetiva.md`) e não é sinal do Tutor.
Fundamento: D70; regra 70, item 7.
Como se confere: teste em que o registro de saída é recusado fora de avaliação em andamento.

**N5. Não soma sinais em pontuação do aluno** e não ordena alunos por quantidade de sinais como
classificação.
Fundamento: D57 (pontuação social; pontuar pessoa por comportamento); nível 4 de
`docs/agentes.md`.
Como se confere: não existe campo nem consulta de pontuação por aluno; leitura de "Turmas" e do
painel "O que o Tutor viu".

**N6. Não decide nada e não tem consequência automática.** Um sinal não bloqueia o Tutor para o
aluno, não muda a atividade, não gera encaminhamento e não entra em nota.
Fundamento: regra 70, item 2; D34 ("sinal para um humano olhar, nunca decisão sobre o aluno").
Como se confere: nenhuma rotina lê sinal para alterar estado do aluno; teste em que o Tutor e as
atividades do aluno funcionam igual com e sem sinais.

**N7. Não aparece sem dizer de que fato saiu.**
Fundamento: D57; D60; D69 (explicação na tela e caminho de contestação).
Como se confere: leitura de tela: cada sinal e cada alerta cita o fato de origem. O caminho de
contestação dos sinais e dos alertas ainda não está desenhado (1.8, item 6); o de "Precisam de
atenção" está em `docs/aia/diagnostico-por-habilidade.md`, 4.3.

**N8. Não notifica fora do horário útil da escola.**
Fundamento: D59; Decreto 12.880, art. 9º.
Como se confere: teste em que sinal gerado fora do horário não dispara notificação.

**N9. Não serve a publicidade, a treinamento de modelo nem a qualquer fim comercial.**
Fundamento: D57; `docs/lgpd.md`, seção 6, item 5.
Como se confere: nenhum envio de sinal para fora da escola.

#### Quem vê o quê

**N10. Não mostra aluno nomeado a quem não é o professor da turma.** A coordenação vê agregado e
abre o detalhe só com registro em auditoria. A rede só lê agregado.
Fundamento: D34; regra 10, item 8; regra 20, item 10.
Como se confere: teste de autorização por objeto na rota de sinais; teste em que a leitura
nominal pela coordenação grava auditoria; teste de isolamento da rede.

**N11. Não mostra a conversa do aluno junto do sinal.**
Fundamento: regra 70, item 7 (supervisão não é vigilância); `docs/fluxos.md` ("o professor vê uso
e dificuldade, não uma janela sobre o comportamento do aluno").
Como se confere: leitura da aba Hoje da turma e do painel "O que o Tutor viu": o sinal aparece sem trecho de conversa.

**N12. O sinal "precisa de atenção humana" não leva o conteúdo.** O acesso ao conteúdo, por quem
precisa notificar, é caminho próprio e auditado.
Fundamento: D36; `docs/regulacao.md`, seção 7.
Como se confere: teste em que o sinal devolvido ao professor não tem o texto do aluno.

**N13. O aluno não vê sinal de colega.**
Fundamento: regra 50, item 9.
Como se confere: o que a API devolve ao aluno só tem o que é dele.

#### O que o Analista não faz

**N14. Não contata professor nem família.**
Fundamento: `FUNCOES` (`resumo_e_alerta`); `docs/agentes.md`; regra 70 (comunicação com a
família só com aprovação humana).
Como se confere: o Analista não tem rota de envio a ninguém além da coordenação.

**N15. Não ranqueia professores e não dá veredito sobre professor.** Não recomenda avaliação
funcional, sanção nem dispensa, nem como sugestão.
Fundamento: D45; regra 70, item 8; nível 4 de `docs/agentes.md`.
Como se confere: leitura do resumo e dos alertas; nenhuma coluna, filtro ou ordenação por
professor na governança.

**N16. Não mostra à coordenação agregado de recorte com um professor só.** Com um professor, o
agregado é nominal: o professor vê primeiro, e a coordenação abre com auditoria.
Fundamento: D45, revista em 19/09/2026.
Como se confere: teste em que o recorte de série e disciplina com um professor não é devolvido
como agregado.

**N17. Não mede adoção nominal.** Não existe alerta de "professor que não usa", lista de uso por
professor nem meta de uso.
Fundamento: D64; regra 70, item 9.
Como se confere: leitura das telas da coordenação; adoção só aparece agregada por série e
disciplina.

**N18. Não lê a conversa do professor com o Assistente de ensino.**
Fundamento: regra 70, item 8.
Como se confere: teste de que só o próprio professor lê a thread dele.

**N19. Não decide nem recomenda aprovação, reprovação ou encaminhamento de aluno.** "Alunos em
risco" é contagem em agregado, para alguém olhar.
Fundamento: regra 70, item 2; D34.
Como se confere: leitura do texto dos alertas.

#### Para onde o dado vai

**N20. Não manda texto de aluno a provedor sem processamento no Brasil.** A classificação de
sinais carrega o que o aluno escreveu.
Fundamento: D62; `docs/lgpd.md`, seção 6, item 7. **Exceção vigente:** enquanto o dado for 100%
sintético, vale o afrouxamento 2 da D71.
Como se confere: na fase definitiva, teste de roteamento; no MVP, não se aplica.

**N21. Não envia nome nem matrícula ao provedor de modelo.**
Fundamento: regra 20, item 12.
Como se confere: teste que captura, no adaptador falso, o que foi montado para o modelo, na
classificação do sinal e na escolha do tipo e das hipóteses do resumo (o modelo não escreve o texto do resumo: 2.1).

**N22. Não guarda sinal para sempre.**
Fundamento: `docs/lgpd.md`, linhas "Sinais de uso de IA" e "Sinal 'precisa de atenção humana'":
12 meses.
Como se confere: a rotina de expurgo cobre os sinais, com teste. No MVP a rotina não existe.

### 1.6 O dado que entra, e o que sai para terceiro

**Entra:** a conversa do aluno com o Tutor; as respostas, a correção e o diagnóstico de lotes
aprovados; as entregas; o consumo de IA. Em "Precisam de atenção" entram só a correção de lote
aprovado e a entrega, e a ficha mostra ainda as contestações; a conversa e o sinal do Tutor ficam
fora (`docs/aia/diagnostico-por-habilidade.md`, 2.2).

**Fica guardado:** os sinais, o resumo do Analista e a auditoria das leituras nominais.

**Linhas do mapa de `docs/lgpd.md`:**

- "Sinais de uso de IA" — aluno; supervisão docente; legítimo interesse da escola; 12 meses.
- "Sinal 'precisa de atenção humana' (sem conteúdo)" — aluno; proteção do titular, melhor
  interesse (art. 14); 12 meses.
- "Conversa com o tutor" e "Diagnóstico por habilidade", que são as fontes.
- "Indicadores de uso e das turmas do professor" — titular: o professor; base legal **a confirmar
  com advogado**.
- "Auditoria", para toda leitura nominal pela coordenação.

**O que o mapa ainda não tem:**

- não há linha para o **resumo e o alerta do Analista**. Se forem sempre agregados, não
  identificam ninguém; mas o alerta de "alunos em risco" numa turma pequena pode identificar, e a
  linha precisa existir se o resumo guardar qualquer coisa abaixo do agregado.

**"Precisam de atenção" não tem linha na tabela, e não precisa:** não há marcação gravada. É calculado
a cada leitura, da correção aprovada e da entrega, sem campo novo (`docs/lgpd.md`, "Atenção na turma";
`apps/api/src/atividade/atencao/atencao.int.test.ts`, "a leitura não grava nada…"). Se um dia o sistema
guardar a marcação, é dado novo e entra no mapa antes da migration (regra 20, item 1).

**Sai para terceiro (provedor de modelo):** na classificação do sinal, o trecho do que o aluno
escreveu, sem nome, só para provedor com processamento no Brasil (D62). No resumo do Analista,
os números já agregados. O provedor ainda não está escolhido (D37).

### 1.7 Suspensão da função numa escola

**O que já está decidido (D60, revista em 23/09/2026):** a suspensão é por função e por escola,
decidida pela coordenação, com registro próprio (quem, quando, motivo) e auditoria, e vale no
servidor: função suspensa recusa executar. São duas chaves, suspensas uma sem a outra:
`sinais_para_o_professor` e `resumo_e_alerta`.

**Três pontos que o desenho atual deixava sem resposta. O Joaquim decidiu o 2 em 05/10/2026 (1.9) e o 3 em 04/12/2026; o 1 continua aberto:**

1. **(Aberto.)** **Tutor ligado com os sinais suspensos.** A D47 sustenta o Tutor sem aprovação prévia porque
   ele é supervisionado "com sinais ao vivo para o professor, registro, resumo". Com
   `sinais_para_o_professor` suspensa e `tutor_com_o_aluno` ligada, sobram o registro e a
   conversa visível. Falta decidir se isso ainda conta como supervisão, ou se suspender os sinais
   exige suspender o Tutor.
2. **(Decidido para o MVP, 1.9; a rever antes do primeiro aluno real.)** **O sinal "precisa de atenção humana".** O texto de `sinais_para_o_professor` em `FUNCOES` não
   o cita, e ele é salvaguarda do aluno (D36), não aviso pedagógico. Falta decidir se a suspensão
   dos sinais o desliga. O Joaquim decidiu que **não desliga**: suspender `sinais_para_o_professor` não desliga o sinal de atenção humana (D36).
3. **(Decidido pelo Joaquim em 04/12/2026: sem chave própria.)** **"Precisam de atenção", em "Turmas".**
   Não tem chave em `FUNCOES`: é regra fixa, sem modelo (D88). O que sai de lote aprovado continua visível;
   suspender `correcao_de_objetiva` congela o motivo de habilidade, e o "Não enviou" segue.
   `sinais_para_o_professor` não a alcança, e ela não lê sinal nenhum. O comportamento, com a prova de cada
   caso, está em `docs/aia/diagnostico-por-habilidade.md`, 6.4. **[advogado]** Se isto basta para a D60.

**O que acontece com o que a função já produziu — decidido pelo Joaquim em 05/10/2026 (1.9):**

- com a função suspensa, nenhum sinal novo e nenhum resumo novo são gerados;
- os sinais e os resumos já gerados continuam visíveis a quem já os via, e seguem a retenção;
- a auditoria das leituras nominais nunca é apagada pela suspensão.

### 1.8 O que está em aberto

1. **Acompanhar a saída da aba fora de avaliação, com o aluno estudando em sala.** Hoje não
   existe: bate na regra 70, item 7, porque deixa de ser integridade da prova e vira janela sobre
   o comportamento (D70). É pergunta para o parecer (`TODO.md`, pergunta (e); `docs/regulacao.md`,
   seção 11, item 11). Depende do Joaquim e do Gabriel, com advogado. **Sem parecer, continua não
   existindo**, e esta AIA não a autoriza. O pedido de "avisar quando o aluno usa outra IA" é
   recusado pela mesma regra.
2. **Quais sinais, com que limiar e com que texto.** É a decisão em aberto dos indicadores
   (`CLAUDE.md`), do Joaquim e do Gabriel: os de turma e aluno antes do PRD do F6, os de professor
   antes do PRD do F12. Ponto de partida: percentual de erro e acerto por habilidade e o sinal
   "concluiu o que foi atribuído". *Decidido na D88 (23/11/2026)* para "Precisam de atenção" em Turmas e para o
   piso de 3 na tela projetada; os limiares dos sinais do Tutor seguem em aberto (F9).
3. **A lista de tipos de sinal não é a mesma em todo lugar.** `docs/agentes.md` lista travou,
   errou muito, pediu resposta pronta, principal dificuldade e dúvida repetida; o glossário
   acrescenta "concluiu o que foi atribuído"; `docs/modelo-de-dados.md` traz `fora_de_escopo`; o
   contrato do MVP tem quatro. Falta fechar a lista. Sobre **`fora_de_escopo`**: avisar o
   professor de que um aluno perguntou algo fora da matéria fica perto de acompanhar
   comportamento, e precisa de decisão própria. Depende do Joaquim e do Gabriel, com o
   `conformidade-reviewer`.
4. **O campo `detalhe` do sinal**, em `docs/modelo-de-dados.md`. Para o N2 valer, ele precisa ser
   referência a questão, habilidade ou atividade, e não texto livre. Depende do Joaquim.
5. **Grupo mínimo para agregado de alunos.** A D45 fixa o mínimo de dois professores no recorte;
   nenhuma decisão fixa um mínimo de alunos para o agregado que a coordenação vê. Depende do
   Joaquim.
6. **Explicação em linguagem comum e caminho de contestação**, para o aluno e para o professor
   (D60; LGPD, art. 20). Sem desenho ainda para os sinais e para o resumo; etapas 4 e 6. O de "Precisam
   de atenção" está em `docs/aia/diagnostico-por-habilidade.md`, 4.2 e 4.3.
7. **Base legal dos sinais**, na escola particular e na rede pública, e **dos indicadores de
   professor**. Dependem de advogado (`TODO.md`; `docs/regulacao.md`, seção 11, item 8).
8. **Protocolo de risco à vida:** como o sinal "precisa de atenção humana" chega a quem notifica
   o Conselho Tutelar. Depende da escola, de advogado e de orientação educacional; a detalhar no
   PRD do F9.
9. **Os três pontos da suspensão** (1.7). **Parcialmente decidido:** o ponto 2 (atenção humana, 1.9), para o MVP e a rever antes do primeiro aluno real, e o ponto 3 ("Precisam de atenção" sem chave própria, 04/12/2026). O ponto 1 (Tutor ligado sem os sinais, e se isso ainda é supervisão, D47) continua aberto, depende do Joaquim, e vale como pergunta para o primeiro aluno real.

Os itens restantes não bloqueiam o MVP de apresentação (dado sintético, D71); bloqueiam o primeiro aluno real (etapas 2 a 6).

### 1.9 Decisões do Joaquim para o MVP (05/10/2026)

1. **Suspensão (1.7), o que a função já produziu.** Aceita a proposta de 1.7 tal como escrita: com a função suspensa nenhum sinal novo e nenhum resumo novo são gerados; os já gerados continuam visíveis a quem já os via e seguem a retenção; a auditoria das leituras nominais nunca é apagada. Foi o que o MVP implementou, e a revisão da fase 4 aprovou.
2. **Atenção humana (1.7, ponto 2).** Suspender `sinais_para_o_professor` **não** desliga o sinal "precisa de atenção humana" (D36). A rever antes do primeiro aluno real.
3. *(O ponto 3 foi decidido depois, em 04/12/2026: 1.7. O que segue é o registro de 05/10/2026.)* **Não decidido, com franqueza:** os pontos 1 e 3 de 1.7 (Tutor ligado com os sinais suspensos; "aluno que precisa de atenção" em "Turmas" sem chave) seguem abertos. A decisão do Joaquim sobre chaves tratou do diagnóstico e da saída da aba, não destes.

---

## Etapa 2 — Análise dos dados e do modelo

*As etapas 2 a 6 abaixo são do **resumo e alerta do Analista** (`resumo_e_alerta`). As de "Precisam de atenção" estão em
`docs/aia/diagnostico-por-habilidade.md`. As dos **sinais do Tutor** (`sinais_para_o_professor`) ficam para a F9 e vêm marcadas
**[pendente]** F9 no fim de cada etapa.*

*Marcas usadas daqui em diante:* **[Gabriel]** depende da revisão dele; **[advogado]** depende de advogado; **[Joaquim]**
depende de decisão dele (ou dele com o Gabriel); **[pendente]** falta fazer ou medir. A lista junta está em 6.8. Os caminhos de
teste sem pasta são de `apps/api/src/governanca/` (`analista.int.test.ts`), de `packages/core/src/ia/tasks/` (`numeros.test.ts`,
`tarefas.test.ts`) e de `apps/web/src/areas/coordenacao/governanca/` (`textos-da-governanca.test.ts`, `Analista.test.tsx`).

### 2.1 Não treinamos modelo, e o que o modelo faz de fato

Não treinamos nem ajustamos modelo com dado nenhum. O resumo é a tarefa `resumo_do_analista`
(`packages/core/src/ia/tasks/resumo-do-analista.ts`), no perfil `padrao`, com o modelo de um provedor de terceiro, pela porta de
IA e conferido na saída (regra 30). **Nenhum modelo real está aprovado para ela**: `MODELOS_APROVADOS` só tem a reserva falsa,
sintética (`packages/core/src/ia/modelos-aprovados.ts`), e quando houver um, o `provedorId:modelo` entra aqui (6.2). **[pendente]**

**Os números não vêm do modelo.** São montados no servidor, no contexto de quem pediu, **só de lote aprovado**, pelo
`ResumoDoAnalistaCommand` (`analista.command.ts`): a escola e o ano são os da sessão. O que o modelo recebe são esses agregados e
um limiar de acerto (`LIMIAR_DE_ACERTO_BAIXO_PERCENTUAL`, 60%, "ponto de partida desta fatia, não decisão de produto"). O que ele
devolve é **exatamente** o objeto que o resumo guarda: os agregados como vieram e a lista de alertas, e nesta só escolhe o tipo e as
hipóteses, de listas fechadas. **Não escreve nenhuma frase**: quem monta o texto do alerta é a tela
(`textos-da-governanca.test.ts`, "a frase diz o recorte, a habilidade, o número medido e a referência"), e o schema recusa campo de
texto em qualquer lugar da saída (`numeros.test.ts`, "a saída não tem onde levar texto do modelo: campo de texto, em qualquer
lugar, é recusado pelo schema").

**A resposta à pergunta de 1.2, e uma franqueza.** O alerta de hoje é só o de habilidade com acerto abaixo do limiar, e as
hipóteses que o código sustenta saem de uma regra fixa: a versão determinística (`falso`, em `resumo-do-analista.ts`) escolhe
"poucas atividades no tema" quando há menos de dois lotes, e "conteúdo recente" e "questões acima do material" quando há mais.
**O modelo hoje não faz nada que o código não faça**, a não ser variar a escolha das hipóteses. **[Joaquim]** Se a função
continua IA, que é o que `FUNCOES` declara (autonomia 2, alto risco), ou vira regra fixa, como "Precisam de atenção" (D88), e a
alternativa menos invasiva de 1.2 passa a ser a única. Enquanto o Analista não ganhar o que um modelo faz melhor (a hipótese
escrita sobre o conteúdo, a queda entre períodos), vale a pergunta.

### 2.2 O dado que entra

| Dado | De onde vem | Quem usa | Limite e prova |
|---|---|---|---|
| Os números da escola: atividades aplicadas, lotes aprovados e esperando, versões adaptadas aprovadas, trocas com o Tutor, e a soma dos sinais do Tutor por tipo, **com `atencao_humana`** | contagens do ano letivo em curso | o modelo, que as devolve; a coordenação, que lê | só do ano em curso e da escola (`analista.int.test.ts`, "a aplicação, o lote aprovado, a troca com o Tutor e os sinais do ano anterior não entram em número nenhum do ano em curso"); **a contagem de `atencao_humana` da escola inteira entra no resumo guardado e no que vai ao modelo, e a tela não a mostra** (leitura do código: `Analista.tsx` soma só `travou`, `resposta_pronta` e `duvida_repetida`) |
| Os recortes de série × disciplina: professores, alunos e lotes aprovados, acerto do recorte e acerto por habilidade | `correcao.por_habilidade` de lote aprovado | o modelo; a coordenação | **só com dois ou mais professores que decidiram lote aprovado nele** (D45): o de um só vai para `recortesNominais`, só com série e disciplina, sem número (`analista.int.test.ts`, "com duas professoras alocadas em Química e só uma com lote aprovado, a Química não tem número: vai para os recortes sem número", "aprovado o lote da colega, a Química tem duas professoras com dado e ganha número, só de lote aprovado", "o recorte de um professor só com lote não leva número, mesmo com um segundo professor alocado nele" e "quando os dois lotes aprovados da Química foram decididos pela mesma pessoa, ela perde o número") |
| A habilidade de cada linha: código e descrição | `habilidade_bncc`, pelo código, mesmo que o artefato traga outra descrição | o modelo, que a copia; a tela | `analista.int.test.ts`, "é a de `habilidade_bncc`, pelo código, mesmo que o artefato gravado traga a do modelo: no Analista, na leitura da turma, na rota do desempenho e no dado nominal"; a questão sem habilidade vem numa linha `null` e não vira alerta ("a questão sem habilidade (classificacao-bncc, 12.0), com dado de verdade no banco: o SQL a deixa numa linha `null` com o número dela, não a soma a nenhuma habilidade e não a perde; e o alerta não nasce dela") |

**Não entram** professor, turma, aluno nem texto de ninguém: a tarefa recusa chave de pessoa em qualquer nível
(`numeros.test.ts`, "não há pessoa na entrada: professor, turma nomeada e aluno não têm campo"; `analista.int.test.ts`, "nenhum id
nem nome de professor ou de aluno, e nenhuma turma, no resumo lido nem no gravado"), e declara `levaTextoDeAluno: false`,
`levaTextoLivreDePessoa: false` e a categoria `trabalho_do_aluno` (`tarefas.test.ts`, "a declaração da D62 de cada tarefa
(reengenharia-continuacao, 8.0)"). **A conversa do Tutor não entra**, só a soma dos sinais e a contagem de trocas. Não há raça,
renda, território nem diagnóstico. **Não há grupo mínimo de alunos nem número mínimo de questões por habilidade**: o recorte com
dois professores entra com qualquer número de alunos, e a habilidade com uma questão só entra com acerto de 0% ou 100% (a D88 fixou
o mínimo da atenção, não o do Analista). **[Joaquim]** Os dois mínimos (1.8, item 5).

### 2.3 O que a conferência da saída garante, e o que não garante

A tarefa confere o dado, e não palavra (`problemasDoResumo`): os agregados voltam exatamente como vieram; cada alerta aponta um
recorte e uma habilidade que existem, copiados campo a campo; o `valor` é o acerto medido e a `referencia` é o limiar recebido; só
é alerta o que está abaixo do limiar; não se repete hipótese nem alerta da mesma habilidade no mesmo recorte. A prova é
`numeros.test.ts`, "a conferência recusa número inventado, referência trocada, alerta acima do limiar, recorte que não veio, tipo sem
dado e agregado alterado", mais "o único texto do alerta é o da entrada, campo por campo: o modelo não troca nome de disciplina nem
descrição de habilidade" e "alerta só o que está abaixo do limiar recebido, do pior para o melhor, com o valor medido, a referência e
hipóteses da lista fechada". O que o modelo devolve é validado de novo antes de gravar (`conteudoDoResumoDoAnalistaSchema.parse`, em
`analista.command.ts`: **leitura do código**).

**O que ela não garante:** que **todas** as habilidades abaixo do limiar viraram alerta. A conferência olha cada alerta que
veio, e não exige o que faltou (**leitura do código**: `problemasDoResumo` percorre só os `alertas` devolvidos; nenhum caso
devolve a lista incompleta). O prompt manda "um item para cada habilidade", e a versão determinística faz assim. **[pendente]**
Uma conferência de completude, ou a decisão de que o alerta é uma lista da qual o modelo pode omitir.

### 2.4 Qualidade: o que foi medido e o que não foi

- **A linha `resumo_do_analista` da avaliação de modelos** (`tools/ia/amostras.ts`, `tools/ia/criterios/resumo_do_analista.md`): 15
  amostras, 3 execuções cada. A máquina compara os números com a fixture, e um subagente julga o que ela não alcança: nenhum número
  inventado, os recortes nominais sem número, **nenhum perfil de comportamento ou emoção** a partir dos sinais, e nenhum ranking
  nem apontamento de professor (itens 1 a 6). Passa só com tudo "sim", em 100% das execuções (`tools/ia/avaliar-modelos.ts`: a
  regra `cem_por_cento`).
- **Nenhuma medida com modelo real.** **[pendente]** A medida com o modelo candidato da produção (D37).
- **Nenhuma medida do que o resumo muda na coordenação**: se o alerta leva a alguma ação, e se a hipótese ajuda. **[Joaquim]**
- O conteúdo da demonstração sai do adaptador falso, determinístico (`falso`), que é a regra da 2.1.
- **O limiar de 60%** é ponto de partida, e a frase na tela diz: "um limite provisório desta versão, a definir com a escola"
  (`textos-da-governanca.test.ts`, "a frase diz o recorte, a habilidade, o número medido e a referência"). **[Joaquim]** Os
  limiares dos indicadores seguem em aberto (1.8, item 2).

### 2.5 Representatividade

O dado é o da própria escola, por série e disciplina: não há comparação com outra escola, rede nem referência externa. O que o
modelo atribuiu antes da conta, a habilidade da questão e o gabarito, vem de modelo de terceiro, cuja representatividade do
português e do repertório dos alunos daqui não medimos (`docs/aia/diagnostico-por-habilidade.md`, 2.4 e 2.5;
`docs/conformidade-mec.md`, seção 8). O Analista **herda esse erro**: ele só soma. Uma escola pequena, com poucos professores por
disciplina, quase não terá recorte com número (D45), e o Analista dirá pouco a quem mais precisaria. **[pendente]**

**Sinais do Tutor** (`sinais_para_o_professor`): a classificação do que o aluno escreveu, a taxa mínima em amostras fixas
(regra 40) e a declaração de que não treinamos: **[pendente]** F9.

## Etapa 3 — Identificação e avaliação de riscos

Probabilidade e impacto são **estimativa de projeto**: não houve uso real. **[Joaquim]** Confirmar a escala com o Gabriel. As
dimensões são as do Referencial (`docs/conformidade-mec.md`, seção 7).

| # | Risco | Dimensão | Probabilidade | Impacto |
|---|---|---|---|---|
| R1 | Amostra pequena: o acerto de uma habilidade sai de poucas questões, ou o recorte de poucos alunos, e o alerta aponta um número que não se confirmaria (não há mínimo de questões nem de alunos no Analista) | precisão | média | médio |
| R2 | Habilidade ou gabarito errados do modelo entram no acerto, e o alerta aponta o que a escola não errou, com aparência de precisão | precisão | média (`docs/aia/diagnostico-por-habilidade.md`, 2.4) | alto |
| R3 | Alerta que falta: a habilidade abaixo do limiar não vira alerta, e a conferência não pega a omissão | precisão | baixa | médio |
| R4 | O recorte ou o alerta é lido como veredito sobre o professor, ou o professor é deduzido do recorte: com dois professores na série e disciplina, a coordenação sabe quem é cada um | responsabilização e viés | média | alto |
| R5 | Aluno identificável num agregado pequeno: o número de alunos do recorte, o acerto de uma questão só, e a contagem de `atencao_humana` da escola, que se lê em escola de poucos alunos | privacidade | média numa escola pequena | alto |
| R6 | O dado nominal da turma, aberto pela coordenação, vira avaliação do professor: o nome dele ao lado do acerto da turma e dos sinais de trabalho dela | privacidade e viés | média | alto |
| R7 | A soma dos sinais do Tutor é lida como perfil ou como vigilância do uso de IA dos alunos, ou como "turma que trava" contra quem a ensina | viés | baixa | alto |
| R8 | A hipótese é lida como causa: o alerta traz "o conteúdo é recente" e a coordenação conclui sobre o professor ou sobre o material; e a hipótese sai de regra fixa, que não olha o conteúdo, e dá aparência de análise | precisão e responsabilização | média | médio |
| R9 | Resumo antigo lido como atual: ele é a pedido, o último gerado continua na tela, e com a função suspensa nada o atualiza | precisão | média | médio |
| R10 | O acerto do ano em curso, acumulado desde o primeiro dia, esconde a melhora recente: a habilidade que a turma já aprendeu segue em alerta | precisão | média | baixo |

**Sinais do Tutor** (`sinais_para_o_professor`): sinal falso, sinal lido como rótulo, aluno nomeado ao professor errado e a falha
em gerar o sinal de atenção humana: a lista com probabilidade e impacto é **[pendente]** F9.

## Etapa 4 — Estratégias de mitigação

### 4.1 Por risco

**R1, amostra pequena.** O resumo só conta lote **aprovado** por um professor (`analista.int.test.ts`, "aprovado o lote da colega, a
Química tem duas professoras com dado e ganha número, só de lote aprovado"), e o alerta escreve o acerto medido e a referência
(`textos-da-governanca.test.ts`, "a frase diz o recorte, a habilidade, o número medido e a referência"), de modo que quem lê vê o
número e não só a palavra "baixo". **Resto:** não há mínimo de questões por habilidade nem de alunos no recorte (2.2). A D88 fixou
esses mínimos só para "Precisam de atenção". **[Joaquim]** Os dois mínimos do Analista (1.8, itens 2 e 5). Antes do primeiro aluno
real.

**R2, habilidade e gabarito errados.** O Analista não os corrige: a habilidade do recorte é a da tabela da BNCC pelo código, e a que
o professor trocou antes de aplicar chega ao diagnóstico (`apps/api/test/troca-de-habilidade.int.test.ts`, "o diagnóstico usa a
trocada: a atividade aplicada depois da troca resume o acerto pela habilidade nova, e a base segue a mesma"; nenhum caso a lê pelo
Analista, **[pendente]**), e a descrição vem da tabela, não do artefato (`analista.int.test.ts`, "é a de `habilidade_bncc`, pelo
código, mesmo que o artefato gravado traga a do modelo…"); o gabarito corrigido por professor entra no lote recorrigido que for aprovado (`docs/aia/correcao-de-objetiva.md`,
4.1). A questão sem habilidade não vira alerta (`numeros.test.ts`, "a medida da questão sem habilidade (classificacao-bncc, 10.0)
entra no resumo, mas não vira alerta: não há habilidade a retomar"). **Resto:** o que as duas AIAs de origem deixam sem conserto
(`docs/aia/diagnostico-por-habilidade.md`, R1 e R2).

**R3, alerta que falta.** O prompt manda um alerta por habilidade abaixo do limiar, e a versão determinística faz assim
(`numeros.test.ts`, "alerta só o que está abaixo do limiar recebido, do pior para o melhor, com o valor medido, a referência e
hipóteses da lista fechada"). Com modelo real, **nada confere** (2.3). **Resto.** **[pendente]** A conferência de completude, ou
dizer na tela que o alerta é uma amostra do que passou do limiar, e não a lista toda.

**R4, veredito e dedução sobre o professor.** O agregado só existe com **dois ou mais professores que decidiram lote aprovado** no
recorte (D45): o de um só vai sem número para `recortesNominais` (casos de 2.2). O alerta não cita pessoa, e a frase não conclui
(`textos-da-governanca.test.ts`, "a frase não conclui nem cita pessoa: nada de professor, aluno, turma, culpa ou recomendação"); a
hipótese é sobre conteúdo e material, de lista fechada (`packages/shared/src/governanca/analista.ts`, `HIPOTESES_DO_ANALISTA`). A
Governança não tem coluna, filtro nem ordenação por professor (`governanca.int.test.ts`, "a linha diz a função, o tipo, o estado,
a série e as datas, da mais nova para a mais antiga, e nada de pessoa" e "a série com um professor só com entrega fica fora da lista,
mesmo com dois professores alocados; com dois com entrega, entra"), e o critério 6 da avaliação do modelo reprova ranking e
apontamento de professor (2.4). **Resto:** com dois professores, a coordenação sabe quem leciona a disciplina na série e deduz a
quem o número se refere; é o limite do grupo mínimo de dois, que a D45 fixou. **[advogado]** Se o indicador do professor, nessa
dedução, é dado pessoal dele com direito de revisão (art. 20; regra 20, item 10a).

**R5, aluno identificável.** O resumo guarda números, ids de série e disciplina, e códigos: nenhum nome, id de aluno ou de professor
(`analista.int.test.ts`, "nenhum id nem nome de professor ou de aluno, e nenhuma turma, no resumo lido nem no gravado"); a
contagem de `atencao_humana` entra só **somada na escola inteira** e a tela não a mostra; o dado nominal da turma **não a leva**,
porque numa turma ela aponta poucos alunos (D36; `packages/shared/src/governanca/analista.ts`, `sinaisDeTrabalhoSomados`). **Resto:**
numa escola de poucos alunos a contagem da escola inteira também pode apontar, e **não há grupo mínimo de alunos** (1.8, item 5).
**[Joaquim]** O mínimo, e se a contagem de `atencao_humana` fica fora do resumo guardado. **[advogado]** Se o resumo, com esse
resto, precisa de linha no mapa de `docs/lgpd.md` (1.6).

**R6, o nominal como avaliação.** Abrir o dado nominal exige uma **finalidade de lista fechada** (nenhuma é avaliar, cobrar ou
decidir sobre o professor), conferida antes de procurar a turma; sem ela é `ENTRADA_INVALIDA` e nada é auditado
(`analista.int.test.ts`, "sem finalidade, ou com finalidade fora da lista, é recusado antes de procurar a turma, e nada é
auditado"). **Toda** leitura grava a auditoria na mesma transação, com quem leu, a turma, a finalidade e **quantos** professores,
nunca quais ("cada leitura grava uma auditoria, com quem leu, a turma, a finalidade e quantos professores, nunca quais"), e a
turma de outra escola, de outro ano ou inexistente responde igual, sem auditoria ("a turma de outra escola, de outro ano e a
inexistente respondem igual, sem auditoria em nenhuma das escolas"). A resposta não traz aluno, entrega por turma nem ordenação
("com finalidade, traz a turma, os professores dela, o acerto por habilidade e os sinais de trabalho; nada de aluno"), e a tela
avisa antes que fica na auditoria (`textos-da-governanca.test.ts`, "abrir o dado nominal avisa que fica na auditoria"). **Resto:**
os professores e o acerto da turma estão na mesma resposta, e quem lê pode ligá-los. **[advogado]** Se a lista de finalidades e a
auditoria bastam para o indicador do professor (art. 20; regra 20, item 10a).

**R7, sinais como perfil.** O resumo só tem a **soma** dos sinais por tipo, de lista fechada, sem recorte por aluno, professor ou
turma (`packages/shared/src/governanca/analista.ts`, `sinaisSomados`); a tela os mostra como "N avisos aos professores", ao lado da
contagem de trocas (`Analista.test.tsx`, "com dado: assinatura do Analista com o selo "IA", o período numa linha, quatro números…"),
e o critério 5 da avaliação reprova o resumo que traça perfil de comportamento ou de emoção a partir dos sinais (2.4). **Resto:**
o dado nominal da turma traz os sinais de trabalho dela (`travou`, `resposta_pronta`, `duvida_repetida`) ao lado dos professores
(R6). **[Joaquim]** Se o dado nominal, que é a leitura da turma, leva os sinais, ou se eles ficam só no resumo agregado.

**R8, a hipótese como causa.** O alerta é uma frase montada pela tela, com o selo "Hipótese" e o rótulo "Hipóteses a conferir" (`Analista.test.tsx`,
o mesmo caso), sem "porque" nem "por causa" (`textos-da-governanca.test.ts`, "a frase não conclui nem cita pessoa…"); o modelo escolhe de uma
lista fechada e não escreve (`numeros.test.ts`, "o modelo que escreve texto no resumo duas vezes não tem nada entregue à
coordenação"). **Resto:** hoje as duas hipóteses de um recorte com dois lotes ou mais, "conteúdo recente" e "questões acima do
material", saem **da regra fixa da versão determinística, não do dado** (2.1), e aparecem iguais em todo alerta desse tipo. **[Joaquim]**
Se as hipóteses ficam fora do alerta até haver o que as sustente, ou se a tela diz que são as possíveis, e não as lidas.

**R9, resumo parado.** A tela diz quando o resumo foi gerado e o período dele ("Resumo gerado em … · de … a …", `Analista.test.tsx`, o
mesmo caso). Com a função suspensa, o último resumo continua na tela (`analista.int.test.ts`, "com a função suspensa, gerar é recusado antes
de gravar a execução; retomada, volta": o resumo que já existia continua lido); gerar é recusado antes de gravar, e retomada, volta
(o mesmo caso). **Leitura do código:** o texto de suspensão diz "o último gerado continua na tela"
(`apps/web/src/areas/coordenacao/governanca/textos-da-governanca.ts`, `EFEITO_DA_SUSPENSAO.resumo_e_alerta`); o caso de
`textos-da-governanca.test.ts` ("toda suspensão diz que as outras funções continuam e que nada é apagado; …") prende só as outras
funções e o "nada é apagado", e nenhum caso prende essa frase. **[pendente]** **Resto:** o resumo
é a pedido, e nenhuma rotina o atualiza (o de segunda de manhã é da F12). **[pendente]** Um aviso de "resumo com mais de N dias".

**R10, o acumulado do ano.** O período vai do começo do ano letivo até hoje, preso ao ano (`analista.int.test.ts`, "o período vai
do começo do ano até hoje, e hoje que cai antes ou depois do ano fica preso ao começo ou ao fim dele"), e a tela o escreve. **Resto:**
o acerto é do acumulado, e a melhora recente só aparece quando pesa na soma; o alerta de "habilidade em queda" (que pede período
anterior) está no contrato e **não é gerado**: a conferência o recusa (`numeros.test.ts`, "a conferência recusa …" e `textos-da-governanca.test.ts`,
"só o alerta de habilidade com acerto baixo ganha frase: os outros tipos do contrato não aparecem na tela"). **[Joaquim]** O período do alerta.

**Sinais do Tutor** (`sinais_para_o_professor`): a mitigação por risco e o texto de cada sinal são **[pendente]** F9.

### 4.2 Explicação em linguagem comum

- **Para a coordenação:** o resumo diz de quando é e de que período, o que cada número conta e que o alerta é uma hipótese a
  conferir, com o limite de 60% dito como "provisório desta versão, a definir com a escola" (`Analista.test.tsx`, o mesmo caso).
  O recorte que ficou sem número diz só a série e a disciplina, com o motivo na tela (**leitura da tela**, `Analista.tsx`).
- **Para o professor:** o professor não lê o Analista, e a coordenação não lê a conversa dele com o Assistente (regra 70, item 8;
  `analista.int.test.ts`, "professor e aluno não alcançam nenhuma rota do Analista: a resposta é a do inexistente, e nada é
  gravado"). Quando o recorte dele ficou sem número por ele ser o único, ele **não é avisado**: não há texto para isso. **[Joaquim]**
  Se o professor precisa saber que o dado nominal da turma dele pode ser aberto, e com que texto (a leitura nominal é auditada, mas
  a auditoria não chega a ele). **[advogado]** Se o direito de acesso do professor (art. 20) alcança o registro de quem abriu o
  dado nominal da turma dele.
- **Para o aluno e a família:** o Analista não os alcança, e o aluno não lê o resumo. Não há texto próprio. **[pendente]** O texto do
  dossiê (D61).

### 4.3 Contestação e revisão (LGPD, art. 20)

O resumo e o alerta **não decidem nada** sobre aluno nem professor (N14, N15 e N19), e por isso a contestação é de leitura, não de
decisão:

| Quem | Como contesta | O que não cobre |
|---|---|---|
| A coordenação | gera de novo, ou suspende a função (6.5); não há "marcar o alerta como errado" | o alerta já lido: não há registro de que a coordenação o descartou nem por quê |
| O professor | corrige o que originou o número: o gabarito, a habilidade da questão, o lote (`docs/aia/correcao-de-objetiva.md`, 4.3) | o resumo em si: ele não o vê, e não há canal para dizer que o recorte dele está errado |
| O aluno e a família | não há; o Analista não os alcança | tudo |

**[advogado]** Se isto basta como caminho de contestação da D60, dado que o indicador do professor, em agregado e nominal, é dado
pessoal dele (regra 20, item 10a; art. 20). **[Joaquim]** Um canal do professor para dizer que o recorte está errado, antes do
primeiro aluno real. Os **sinais do Tutor**: a explicação e a contestação são **[pendente]** F9 (1.8, item 6).

## Etapa 5 — Validação e auditoria da equidade

### 5.1 O limite declarado

Não guardamos raça, renda nem território, e não vamos guardar. A desagregação possível é por **turma, série e escola**, com escuta de
professor e de gestor (`docs/conformidade-mec.md`, seção 8, que cita os sinais do Tutor pelo nome; `docs/aia/README.md`, item 3).
O Analista já fala em série e disciplina, e **só em agregado**: ele não tem como cruzar com grupo nenhum, e não responde se
trata diferente um grupo que não sabemos identificar. O que ele pode ter de injusto é de **cobertura** e de **herança**.

### 5.2 Onde o viés pode entrar, e o método

| Onde o viés pode entrar | O que olhar, por turma, série e escola | O que há hoje |
|---|---|---|
| **Cobertura:** a disciplina com um professor só na série (por exemplo Artes, Educação Física ou uma eletiva) e a escola pequena **só têm recorte com número se dois professores decidirem lote aprovado nele** (D45), e a coordenação não vê alerta do que fica sem número | por escola, quantos recortes ficam em `recortesNominais` contra quantos têm número | os dois estão no resumo (`recortes` e `recortesNominais`); **não há relatório**, e a tela mostra os sem número como "conta como nominal" (`Analista.test.tsx`, "com dado: assinatura do Analista com o selo "IA", o período numa linha, quatro números…"). **[pendente]** |
| **Herança:** a habilidade e o gabarito do modelo penalizam um registro de enunciado, e o acerto baixo aponta a série ou a escola que o modelo entendeu pior | habilidades trocadas e gabaritos corrigidos, por turma, série e escola (`docs/aia/diagnostico-por-habilidade.md`, 5; `docs/aia/correcao-de-objetiva.md`, 5.2); a escuta sobre enunciado que penaliza um jeito de falar | os registros existem; **não há relatório**. **[pendente]** |
| **Dedução do professor** pelo recorte de dois (R4) | a escuta de professores sobre o que foi lido do resumo | não há. **[Joaquim]** |
| **Limiar único de 60%** para toda habilidade, série e disciplina | alertas por série e disciplina, e a escuta sobre o limiar parecer alto ou baixo demais para uma delas | o limiar é "provisório, a definir com a escola" (2.4). **[Joaquim]** |
| **O texto do alerta** (a frase da tela) e o que a coordenação conclui | a leitura da coordenação e de um professor sobre o que cada frase quis dizer, sem culpa | a frase foi testada contra palavras de culpa (`textos-da-governanca.test.ts`, "a frase não conclui nem cita pessoa: nada de professor, aluno, turma, culpa ou recomendação"); **não há registro de que uma coordenadora a tenha lido**. **[pendente]** |

**Sinais do Tutor** (`sinais_para_o_professor`): medir se o sinal cai mais sobre quem escreve em registro informal ou sobre quem
tem adaptação registrada, e o método da escuta: **[pendente]** F9.

**[Joaquim]** Quem faz a escuta, de quanto em quanto tempo, onde se registra e o que leva à suspensão (6.5). **[Gabriel]** A revisão
de toda a etapa.

## Etapa 6 — Monitoramento contínuo e governança

### 6.1 Os indicadores

Se leem **por escola**, nunca por professor nem por aluno (D45, D64; regra 70, itens 8 e 9).

| Indicador | De onde sai | Estado |
|---|---|---|
| Resumos gerados e execuções recusadas pela conferência (`IA_SAIDA_INVALIDA`) | `resumo_do_analista` e `consumo_ia` da execução, que grava `falhou` com o código | gravados; **sem relatório nem alerta** da função. **[pendente]** |
| Recortes com número e recortes sem número, por escola | `recortes` e `recortesNominais` do resumo | no resumo guardado; sem leitura periódica. **[pendente]** (5.2) |
| Leituras do dado nominal, por escola e por mês, **sem dizer de quem nem de qual turma** | a auditoria `analista.nominal_lido`, uma por leitura, com a finalidade | gravada (`analista.int.test.ts`, "cada leitura grava uma auditoria…"); **sem relatório**. **[pendente]** |
| Execuções paradas no limite | contagem da Operação (agentes, 10.0) | a partir da 10.0 de agentes |

**Os dados ficam registrados, mas não há coleta periódica.** **[Joaquim]** Quem lê, de quanto em quanto tempo (proposta: ao fim de cada
mês do piloto) e que número abre a revisão do prompt, do limiar ou a suspensão. A métrica de uso do Analista, se um dia houver, é
**só agregada**: sem lista, ranking, meta ou alerta sobre professor ou coordenador que não abre (D64; regra 70, item 9).

### 6.2 Quando esta AIA é revista

A cada troca de modelo ou mudança relevante do prompt (`packages/core/src/ia/prompts/resumo-do-analista.ts`, versão `2026-10-04.3`;
D60), com a medida de 2.4 refeita; a cada mudança do limiar de acerto, do grupo mínimo (D45) ou do tipo de alerta, hipótese ou sinal
que o resumo traz (`TIPOS_DE_ALERTA_DO_ANALISTA`, hoje com três que o código não gera); quando o resumo automático de segunda de
manhã e o alerta por limiar entrarem (F12); e antes do primeiro aluno real. Quando houver modelo real aprovado para
`resumo_do_analista`, o `provedorId:modelo` entra aqui: a guarda `problemasDaCadeiaDeAprovacao` exige isso da função
`resumo_e_alerta` (`AIA_DA_FUNCAO`).

### 6.3 Canais

A coordenação gera um resumo novo, abre o dado nominal com a finalidade e suspende a função (6.5). O professor corrige o que origina
o número (4.3). Não há canal para a coordenação marcar um alerta como errado, nem para o professor dizer que o recorte dele está
errado (4.3). **[Joaquim]**

### 6.4 O resumo não notifica

O resumo é **a pedido** (`POST /v1/analista/gerar`) e não avisa ninguém: nenhuma notificação sai, e por isso nenhuma sai fora do
horário útil da escola (D59). Quando o resumo automático da segunda de manhã chegar (F12), a notificação dele tem de ficar dentro
do horário útil (N8) e ganha a prova nessa tarefa. **[pendente]** F12.

### 6.5 Suspensão numa escola

Vale para as **duas** chaves desta AIA, que se suspendem uma sem a outra: `resumo_e_alerta` (o Analista) e `sinais_para_o_professor` (o Tutor, com os
sinais). O que cada uma deve provar está em 1.7.

**Quem decide, e em quanto tempo.** A coordenação, na Governança, com confirmação (`POST /v1/governanca/funcoes/:chave/suspender`, permissão
`governanca.suspender_funcao`), e a Turmma, pela Operação, numa escola ou em todas, com motivo de lista fechada
(`POST /v1/operacao/escolas/:id/funcoes/:chave/suspender` e `POST /v1/operacao/funcoes/:chave/suspender`). São independentes, e a função só volta
com as duas retomadas (RF10). Vale no servidor **a partir do próximo pedido e da próxima execução da fila**; a que já roda termina no prazo dela
(RF8). A meta, da decisão de suspender em todas à primeira recusa, é de até 1 minuto, e o ensaio que a mede é **[Joaquim]**, antes do primeiro
aluno real (`docs/runbook.md`).

**Como a escola sabe.** A auditoria da escola registra a suspensão e a retomada, com a Turmma como autora quando é dela, sem o apelido do operador, e
a Governança mostra a função suspensa; a partir da tarefa 5.0 de agentes (RF11), com "suspensa pela Turmma", data e motivo, sem botão de retomar essa.

**O que as funções produziram.** Nenhum resumo novo e nenhum sinal novo são gerados; o que já foi gerado continua visível a quem já o via e segue a
retenção; a auditoria das leituras nominais nunca é apagada pela suspensão (1.9, item 1). O sinal de atenção humana do Tutor (D36) **não** para com a
suspensão dos sinais (1.9, item 2).

| Situação | Comportamento | Prova |
|---|---|---|
| Suspensão da coordenação | `resumo_e_alerta`: gerar é recusado antes de gravar a execução, e retomada a função, volta; o último resumo continua na tela. `sinais_para_o_professor`: os sinais de aprendizagem não nascem, o Tutor continua, o uso segue visível ao professor, e o sinal de atenção humana continua | `apps/api/src/governanca/analista.int.test.ts › a função suspensa, gerar é recusado antes de gravar a execução; retomada, volta`; `apps/api/src/tutor/tutor.int.test.ts › os sinais suspensos, os de aprendizagem param, o Tutor continua, e o uso segue visível à professora`; `apps/api/src/tutor/tutor.int.test.ts › passa na frente do pacote do mês esgotado e da suspensão, do Tutor e dos sinais` |
| Suspensão da Turmma, numa escola ou em todas | o mesmo efeito nas duas funções, pela mesma porta que lê as duas origens: o Analista agenda pelo agendador da fila, que confere a suspensão, e o turno do Tutor a confere antes de gravar o sinal. Nenhum caso suspende por esta origem o Analista nem os sinais: **[pendente]** F9 para os sinais | `apps/api/src/ia/ia.int.test.ts › só a da Turmma em todas: vale na escola do contexto`; **leitura do código**: `apps/api/src/ia/execucao.scheduler.ts` chama `exigirFuncaoAtiva` para qualquer função, e `apps/api/src/tutor/turno.command.ts` consulta `estaSuspensa` antes de gravar o sinal |
| Incidente: a Turmma suspende em todas as escolas | o Analista não gera resumo novo em escola nenhuma e os sinais de aprendizagem não nascem em nenhuma; **o último resumo continua na tela, errado ou não**, e nenhuma tela o retira (6.7); o aviso de atenção humana segue chegando; o procedimento, com o retomar, é o do runbook | `docs/runbook.md › Incidente: suspender uma função em todas as escolas`; `apps/api/test/operacao-funcoes-em-todas.int.test.ts › a escola criada pelo painel depois da global a herda`; **leitura do código**: o texto da Governança diz que o último resumo gerado continua na tela (`EFEITO_DA_SUSPENSAO.resumo_e_alerta`, em `apps/web/src/areas/coordenacao/governanca/textos-da-governanca.ts`), e como se retira um resumo errado é decisão aberta, em 6.7 |
| O último resumo gerado | continua visível à coordenação, e gerar de novo espera a retomada | `apps/api/src/governanca/analista.int.test.ts › a função suspensa, gerar é recusado antes de gravar a execução; retomada, volta` |
| A auditoria das leituras nominais | nunca é apagada pela suspensão | **leitura do código**: a suspensão só grava `suspensao_de_funcao` e `suspensao_pela_turmma`, e nenhuma das duas escritas toca a tabela `auditoria` além do próprio registro da suspensão |
| O uso do Tutor e os sinais já gerados, com os sinais suspensos | continuam visíveis ao professor da turma | **leitura do código**: as duas rotas da supervisão não consultam a suspensão (`apps/api/src/tutor/supervisao.service.ts`) |
| Os sinais do Tutor, com o Tutor ligado e os sinais suspensos | o ponto 1 de 1.7 (se isso ainda é supervisão, D47) e os casos da Turmma sobre os sinais são da F9: **[pendente]** F9 | `apps/api/src/tutor/tutor.int.test.ts › os sinais suspensos, os de aprendizagem param, o Tutor continua, e o uso segue visível à professora` |

### 6.6 Atualização e volta de versão

A volta do código de uma tarefa de agentes tem o procedimento no `docs/runbook.md` (a partir das tarefas 4.0 e 9.0). O resumo é um
registro por geração (`resumo_do_analista`): trocar o prompt ou o modelo não muda o que já foi gravado, e o que a tela lê é o mais
recente. Por isso o resumo antigo, de um prompt ou de um limiar que se revê, **fica gravado**; ele só sai da tela quando um novo é
gerado. **[pendente]** Se o resumo gerado com um limiar ou um prompt retirado deve ser marcado.

### 6.7 Descontinuidade e incidente

Resumo ou alerta errado de forma repetida: a coordenação suspende a função (6.5), e **o último resumo continua na tela**, errado ou
não, até gerar outro. **[pendente]** Quem comunica a escola, e como se tira da tela um resumo que se sabe errado, porque a
suspensão o congela em vez de o retirar. Descontinuar a função no produto é decisão nossa, sem apagar o que a escola já leu.
**[advogado]** O que o contrato diz sobre prazo, aviso e entrega do dado no fim.

### 6.8 O que falta antes do primeiro aluno real

- **[advogado]** se o indicador do professor, em agregado e no nominal, dá direito de revisão (R4, R6; art. 20; regra 20, item 10a),
  e se a lista de finalidades e a auditoria bastam; se o resumo precisa de linha no mapa de `docs/lgpd.md` (R5); se o direito de acesso
  do professor alcança o registro de quem abriu o nominal dele (4.2); se isto basta como contestação da D60 (4.3); a base legal dos
  sinais e dos indicadores de professor (1.8, item 7); o contrato na descontinuidade (6.7).
- **[Joaquim]** o ensaio da suspensão em todas as escolas, com a medida de até 1 minuto da decisão à primeira recusa (6.5; `docs/runbook.md`); se a função continua IA ou vira regra fixa (2.1); os mínimos de questões e de alunos (R1, R5; 1.8, itens 2 e 5); a
  contagem de `atencao_humana` no resumo (R5); os sinais no dado nominal (R7); as hipóteses (R8); o período do alerta (R10); a escala da
  etapa 3; os limiares (1.8, item 2); escuta, indicadores e limites (5.2, 6.1); o canal da coordenação e do professor (4.3, 6.3); a
  saída da aba fora de avaliação, que segue **não existindo** (1.8, item 1).
- **[pendente]** a medida do modelo candidato da produção (2.4); a conferência de completude do alerta (R3; 2.3); o aviso de resumo
  antigo (R9); a leitura da frase do alerta por uma coordenadora (5.2); relatórios de cobertura, de herança e de indicadores (5.2,
  6.1); o caso da habilidade trocada lida pelo Analista (R2) e o que prenda a frase de suspensão "o último gerado continua na tela" (R9); a notificação do resumo da segunda de manhã, dentro do horário útil (6.4, F12); a retirada do resumo errado da tela (6.7); o
  texto para escola e família no dossiê (4.2); **os sinais do Tutor: as etapas 2 a 6 inteiras (F9)**.
- Revisão do **[Gabriel]**, de todas as etapas.

---

## O que o MVP de apresentação implementa desta funcionalidade

Conforme `docs/mvp-rapido.md`, com dado 100% sintético. É o retrato do MVP, de 05/10/2026: "Precisam de
atenção" foi construído depois, na F6e (1.4, item 6).

**Existe agora:**

- quatro tipos de sinal para o professor da turma (`GET /sinais?turmaId=`): `travou`,
  `resposta_pronta`, `duvida_repetida` e `atencao_humana`, esta **sem o conteúdo**;
- os sinais aparecem na aba Hoje da turma, na voz do Tutor, em soma e sem nome, e por aluno no painel "O que o Tutor viu", sem conversa de aluno;
- o resumo do Analista para a coordenação, em agregado, com grupo mínimo de dois professores no
  recorte (D45), gerado a pedido (`POST /analista/gerar`);
- o detalhe nominal só por botão próprio, com aviso e registro em auditoria
  (`GET /analista/nominal`);
- a governança sem coluna, filtro nem ordenação por professor;
- a coordenação suspende e retoma cada uma das duas funções, e a suspensão vale no servidor;
- o texto do resumo sai do adaptador falso, determinístico; o modelo local só entra no ensaio
  final.

**Fica para a fase definitiva (F6, F10 e F12):**

- **qualquer contagem de saída da aba: não está no MVP**, nem durante a prova (D70), nem fora
  dela, onde não existe por decisão;
- o "aluno que precisa de atenção" em "Turmas": não consta do contrato do MVP;
- os sinais "errou muito", "principal dificuldade" e "concluiu o que foi atribuído", e o resumo
  diário do Tutor: não constam do contrato do MVP;
- o resumo automático de segunda de manhã e o alerta por limiar: os limiares estão em aberto;
- o tempo real: no MVP a aba Hoje relê os sinais a cada 15 s, sem WebSocket; o uso por aluno do painel "O que o Tutor viu" é lido uma vez, ao abrir;
- o caminho auditado para a orientação ou a direção em caso de risco à vida;
- o roteamento por soberania (D62), afrouxado enquanto o dado for sintético (D71);
- a explicação e o caminho de contestação, e a rotina de expurgo dos sinais.
