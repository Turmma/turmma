# Roteiro da demonstração do Turmma (MVP de apresentação, A0 a A5)

> Para qualquer pessoa da equipe apresentar, com o sistema rodando na própria máquina. Tudo que aparece na tela é
> **dado inventado** (D71): nenhuma escola, pessoa ou material de verdade. A escola **não vem pronta**: ela nasce no
> painel da operação e é montada pela coordenação na tela, como numa escola de verdade.
>
> O mesmo roteiro roda sozinho, de ponta a ponta, em `e2e/roteiro-da-demonstracao.spec.ts`. Se ele está verde, o
> caminho abaixo funciona com o adaptador falso.

## 0. Antes de tudo

### 0.1 O que você precisa na máquina

- Docker com Compose e Node 22. Na pasta do repositório: `npm ci` uma vez.
- **Quatro perfis de navegador** (no Chrome: "Adicionar perfil"), um por pessoa: **Operação**, **Coordenação**,
  **Professora**, **Aluno**. Janela anônima não serve para separar pessoas: todas as anônimas dividem os mesmos cookies.
  Para os alunos de apoio, mais dois perfis, **Aluno 2** e **Aluno 3**, ou o Firefox, e para a segunda professora de
  Química, um perfil **Professora 2** (de preferência no computador de outra pessoa da equipe, seção 8).
- Um gerador de código de segundo fator no computador. O jeito mais simples, na pasta do repositório:

  ```bash
  node -e "import('otpauth').then(({TOTP,Secret})=>console.log(new TOTP({secret:Secret.fromBase32(process.argv[1])}).generate()))" <SEGREDO>
  ```

  O `<SEGREDO>` é o texto que a tela "Configurar o segundo fator" mostra. **Depois de ativar, o código de entrada tem
  de ser o seguinte**: espere o código mudar (até 30 s) antes de entrar.

### 0.2 Subir o sistema (5 min na primeira vez, 1 min depois)

```bash
docker compose up -d --build --wait
```

A web fica em **http://127.0.0.1:58080**. Por padrão a IA é o **adaptador falso**: não depende de modelo, responde
sempre igual e nada sai da máquina. Para usar o modelo local, veja a seção 10.

### 0.3 O operador (uma vez por máquina, 3 min)

```bash
OPERADOR=<seu-apelido> npm run -s ops:operador -- criar --apelido <seu-apelido> --nome "Operadora Demo" --email operadora@demo.invalid --saida /tmp/convite-operador
```

O comando mostra só ids. No perfil **Operação**, abra `http://127.0.0.1:58080/operacao/convite#<token>` (o token está
em `/tmp/convite-operador`), defina a senha, configure o segundo fator com o gerador do 0.1, e **apague o arquivo**.

### 0.4 Os dados sintéticos da demonstração

Use estes, escritos assim. Todo e-mail termina em `.invalid`, que não existe: ninguém recebe mensagem, e os convites
são copiados da tela.

| O quê | Valor |
|---|---|
| Rede | Rede Fictícia de Demonstração |
| Escola | Colégio Fictício Lago Azul, endereço `lago-azul-demo` |
| Ano letivo | 2026, de 02/02/2026 a 11/12/2026 |
| Série | 2º ano do Ensino Médio |
| Turmas | 2ºA e 2ºB |
| Disciplinas | Química e Física |
| Coordenadora | Rita Demo, `rita@demo.invalid` |
| Professora de Química do 2ºA (a que apresenta) | Helena Demo, `helena@demo.invalid` |
| Segunda professora de Química, no 2ºB | Marta Demo, `marta@demo.invalid` |
| Professor de Física do 2ºA | Davi Demo, `davi@demo.invalid` |
| Alunos do 2ºA (lista de nomes) | Ana Demo `D26-001`, Bruno Demo `D26-002`, Carla Demo `D26-003` |
| Alunos do 2ºB (lista de nomes) | Elisa Demo `D26-004`, Fábio Demo `D26-005` |
| Senhas | qualquer frase com 12 caracteres ou mais, a mesma para todos, anotada à parte |
| Material | `tools/demonstracao/quimica-2-cap-7-estequiometria.pdf` (6 páginas, texto nosso, autoria da escola) |

Por que duas professoras de Química, **as duas aprovando correção**: o Analista só mostra número de uma série e
disciplina em que **dois ou mais professores distintos aprovaram correção**, e a governança só lista a linha de uma série
com dois ou mais professores com entrega no ano (D45). Com uma só, o número seria o resultado dela, e a tela não mostra.
Por isso a Marta aplica uma atividade no 2ºB e aprova a correção (seção 8).

### 0.5 A ordem que evita tela vazia

A turma, o diagnóstico do aluno, a memória do Tutor e o Analista só mostram **correção aprovada**. Por isso a ordem é
fixa: primeira atividade aplicada, respondida, encerrada e **aprovada** antes de abrir a turma, o diagnóstico e o
Analista; o Tutor entra numa **segunda** atividade, depois da primeira aprovada, para ele lembrar do que o aluno errou;
e o Analista só vem depois de a **segunda professora de Química** também ter aprovado uma correção (seção 8).

### 0.6 Versão curta e versão completa

| | Versão completa (~40 min) | Versão curta (~20 min) |
|---|---|---|
| Parte A, a escola montada (seções 1 e 2) | ao vivo | feita antes, na véspera; na reunião só se mostra o resultado |
| A segunda professora de Química (seção 8) | outra pessoa da equipe, em paralelo aos passos 2 a 5 | igual |
| Passos 1 a 6 (seções 3 a 7 e 9) | ao vivo | ao vivo |

Na versão curta, faça antes as seções 1 e 2 inteiras. Não aplique nenhuma atividade antes da reunião: a seção 8
precisa do material, que sobe ao vivo no passo 1.

---

## 1. A escola nasce no painel da operação (Operação, 3 min)

1. No perfil **Operação**, entre em `http://127.0.0.1:58080/operacao/entrar` com e-mail, senha e o código.
2. **Nova rede** → Nome da rede: `Rede Fictícia de Demonstração` → **Criar rede**.
3. **Nova escola** → a rede já vem escolhida → Nome: `Colégio Fictício Lago Azul`, Endereço: `lago-azul-demo` →
   **Revisar** → **Criar escola**.
4. Na linha da escola, **Convidar a coordenação** → Nome `Rita Demo`, e-mail `rita@demo.invalid` → **Revisar** →
   **Gerar convite** → **Copiar link** → **Fechar**.

**Aparece:** a escola com "Convite enviado, ainda não aberto". O link aparece uma vez só.

**Diga:** "Não existe cadastro público: quem cria a escola somos nós, e a escola recebe um convite de uso único, que
vale 72 horas. O painel da operação não mostra dado de aluno nem de professor, só uso e custo por escola."

## 2. A coordenação monta a escola (Coordenação, 10 min)

1. No perfil **Coordenação**, cole o link do convite → **Aceitar o convite** → senha → **Definir a senha e continuar**.
2. **Configurar o segundo fator**: copie o segredo, gere o código (0.1), **Ativar o segundo fator** → **Ir para a
   entrada** → e-mail e senha → espere o código mudar → código → **Entrar**.
   **Aparece:** a introdução da coordenação, de quatro passos: **Continuar** em cada um (ou **Pular**) e ela chega ao
   Painel. Abra **IA**: a Governança, vazia ("A IA ainda não gerou nada nesta escola"). **Diga:** "A coordenação sempre
   entra com segundo fator: é quem vê a escola inteira."
3. **Estrutura** → **Criar o ano letivo** (2026, 02/02/2026 a 11/12/2026) → **Criar ano letivo** → **Abrir o ano
   letivo 2026**.
4. **Nova série** → `2º ano do Ensino Médio` → **Criar série**. **Nova disciplina** → `Química`; de novo → `Física`.
   **Nova turma** → `2ºA`; de novo → `2ºB`.
5. Em **Turmas de 2026**, **Lista de nomes da turma 2ºA** → em **Arquivo da planilha (Excel ou CSV)**, escolha um arquivo
   `lista-2a.csv` (salve num bloco de notas; **Baixar modelo** dá o cabeçalho) com:

   ```
   nome;matrícula
   Ana Demo;D26-001
   Bruno Demo;D26-002
   Carla Demo;D26-003
   ```

   **Aparece:** a **Prévia**, com "3 linhas lidas · 0 com erro · 0 com aviso" → **Gravar lista** → "3 alunos entraram."
   Volte a **Turmas** e faça o mesmo no **2ºB**, com `Elisa Demo;D26-004` e `Fábio Demo;D26-005`. **Diga:** "A escola sobe só
   nome e matrícula. Aluno não tem e-mail, CPF, foto nem data de nascimento no sistema. Planilha com erro não grava: a
   prévia mostra a linha e o que fazer." (Para a escola inteira de uma vez, **Estrutura** → **Importar alunos** lê uma
   planilha com `turma;nome;matricula`, e **Professores** e **Grade e calendário** têm a deles: é o caminho do F2.)
6. **Professores** → **Cadastrar professor** → Helena Demo, `helena@demo.invalid` → **Revisar** → **Cadastrar e gerar o
   link** → copie o link (cole num bloco de notas, com o nome) → **Fechar**. Repita para Marta Demo e Davi Demo.
   (A lista também tem **Enviar convites**, que manda o convite por e-mail a quem espera, e **Reenviar** no painel de quem já teve
   envio. No ambiente local o e-mail vai ao Mailpit, e não à caixa da pessoa: o roteiro segue pelo link copiado.)
7. **Professores** → clique no nome da Helena → **Acrescentar turma**: Turma 2ºA, Disciplina Química → **Acrescentar** → **Fechar**;
   Marta → 2ºB → Química; Davi → 2ºA → Física.
   **Aparece:** "Esperando o professor confirmar". **Diga:** "O vínculo é definido pela escola; o professor só confirma.
   Ninguém se declara professor de uma turma."
8. Os três professores aceitam (no perfil **Professora**, um de cada vez; Marta e Davi podem ser feitos na véspera em
   qualquer perfil livre): abrir o link → **Aceitar o convite** → senha → **Definir a senha e continuar** → entrar com
   e-mail e senha → a introdução do professor, de quatro passos (**Continuar** em cada um, ou **Pular**) → **Turmas** →
   em "Confirme suas turmas", **Confirmar**. Termine com a **Helena** entrada no perfil Professora. (Turmas passou a ter duas
   abas, **Turmas** e **Semana** (F2b); ela abre em **Turmas**, e os passos deste roteiro ficam todos nela. A **Semana** entra no
   roteiro quando a tarefa 8.0 da spec da Semana (F2b) fechar a spec.) Os três professores são contas novas: o aceite deles não passa pela verificação do
   e-mail. Quem já tem senha em outra escola e ainda não confirmou o e-mail, ao aceitar um link **copiado**, lê "Mandamos um link
   para o seu e-mail…" no lugar do aceite: abra o link que chegou ao Mailpit (`/verificar`), veja "E-mail confirmado", **Continuar**
   e aceite de novo (`e2e/verificar-email.spec.ts`).
9. A Helena gera o acesso dos alunos: **Turmas** → **Abrir a turma 2ºA** → aba **Alunos** → **Convidar alunos** → **Gerar
   acesso**. **Aparece:** o código da turma, para projetar na lousa. **Fechar** e **Fechar sem copiar**.
10. No perfil **Aluno**: `http://127.0.0.1:58080/e/lago-azul-demo/turma` → digite o código → **Abrir a turma** →
    escolha **Ana Demo** → matrícula `D26-001` → crie a senha → **Enviar pedido**. Faça o mesmo com Bruno e Carla nos
    perfis Aluno 2 e Aluno 3.
11. A Helena, na aba **Alunos**, recarrega: em **Pedidos de nome**, marca os três → **Aprovar 3 pedidos** → confirma.
    **Diga:** "O aluno não se cadastra sozinho: ele reivindica o próprio nome na lista da escola, e quem dá a aula
    confere e aprova."
    (Depois da aprovação, em **Por aluno**, cada aluno que está na turma ganha o menu **Ações**, com **Gerar senha provisória**; ver a nota do
    passo 12. O roteiro não o usa, e `e2e/roteiro-da-demonstracao.spec.ts` confere só os passos 9 e 11 como estão aqui.)
12. Cada aluno entra em `http://127.0.0.1:58080/e/lago-azul-demo` com matrícula e senha e cai na introdução de quatro passos
    (**Continuar** nos quatro: os três primeiros não se pulam, e o quarto pergunta o tamanho da letra). Depois dela, o aluno
    está no **Início**.
    (Aluno que esqueceu a senha: o professor da turma (aba **Alunos** → **Por aluno** → **Ações** → **Gerar senha provisória**) ou a coordenação (turma aberta →
    **Mostrar alunos aprovados** → **Ações**) confere o aluno (nome, turma e matrícula) e gera a **senha provisória**, de 24 horas, que aparece uma vez só, em dois
    grupos, com **Copiar** (`e2e/senha-provisoria.spec.ts`). O aluno a digita no lugar da
    senha e cai em **Crie a sua senha**, antes de qualquer tela: "Senhas provisórias de antes" mostra quem gerou e se foi usada, e **Criar a
    senha e entrar** abre a sessão dele em **Início**. Recarregar essa tela pede para entrar de novo com a provisória: `e2e/troca-da-provisoria.spec.ts`.
    O roteiro de hoje não gera provisória, e o passo 12 segue só com matrícula e senha.)

---

## 3. Passo 1: o material da escola, com licença (Coordenação, 4 min; 2 min sem o item 3)

1. **Material** → **Enviar material** → arraste o PDF de demonstração (o título sai do nome do arquivo; troque por
   `Química 2, capítulo 7: Estequiometria`) → Disciplina `Química` → Séries: marque **`2º ano do Ensino Médio`** → De quem
   é: `Material próprio da escola` → Licença: **`Não tenho a licença, ou não sei`** → marque a declaração → **Enviar
   material**. (O diálogo aceita até 20 PDFs de uma vez; na demonstração é um só.)
   **Aparece:** "Envio recusado", em borda tracejada. **Diga:** "Sem licença, o arquivo não sai do computador: o
   sistema recusa antes de ler, e a tentativa fica na auditoria. Apostila de terceiro sem licença não entra por caminho
   nenhum."
2. O diálogo continua aberto, com o arquivo na lista e o que você digitou: troque só a Licença para
   **`Autoria da escola ou de professor dela`** → declaração → **Enviar material**.
   **Aparece:** em alguns segundos, "Pronto · 6 páginas". **Diga:** "A IA só trabalha com o que a escola subiu e pode
   usar. Tudo que ela gerar vai citar a página daqui."
3. (Na versão curta, o item 3 é opcional: diga a frase dele e siga.) Na linha do material, clique no **título** → no painel, em **Habilidades da BNCC**, o capítulo 7 vem com a
   habilidade que a IA sugeriu (a classificação roda à noite e já rodou) → **Corrigir** → desmarque a sugestão e marque
   a primeira habilidade da lista → **Salvar correção**. **Aparece:** "Corrigida pela coordenação", com o código e o
   texto da habilidade. **Diga:** "A geração só usa a habilidade da BNCC da seção que ela cita, e a coordenação tem a
   última palavra sobre qual é. Se a seção ficar sem habilidade, a questão sai sem habilidade, e o sistema não inventa
   uma." Feche o painel (Esc).

## 4. Passo 2: a professora e o Assistente de ensino (Professora, 6 min)

1. Perfil **Professora** → **Início** → na caixa, digite exatamente:
   **`monta uma atividade de estequiometria com 5 questões`** → **Enviar**.
   **Aparece:** a conversa abre no endereço dela, com o começo do pedido como título no alto, e o Assistente
   pergunta "Quer que eu abra a ferramenta Atividade com 5 questões…", com duas
   opções do mesmo tamanho. **Diga:** "O chat pergunta antes de abrir a ferramenta (D18). A professora decide."
2. **Usar a ferramenta Atividade** → no cartão, Tema `Estequiometria` (a turma `2ºA · Química` já vem
   escolhida) → **Gerar atividade**.
   **Aparece:** cinco questões, cada uma com o chip **"Fonte: Química 2, capítulo 7: Estequiometria, p. N"**. Clique
   num chip: abre o trecho da página. **Diga:** "Toda questão cita a página do material da escola. É o que deixa a
   professora conferir em segundos." Com o adaptador falso, as questões são de definição, tiradas das frases do
   material ("O que é…?"); com o modelo local, a redação é outra e varia a cada geração.
3. **Abrir o artefato** → **Exportar em PDF**. **Aparece:** o download de `atividade-estequiometria.pdf`.
4. **Pedir versão adaptada** → marque **Fonte ampliada** e **Tempo adicional** → **Gerar versão adaptada**.
   **Aparece:** a versão adaptada "Esperando você". **Diga:** "Ela escolhe o **tipo** de adaptação. Não existe campo
   para escrever sobre o aluno, nem diagnóstico: só o que fazer na prova."
5. **Ver e decidir** → no sino (**Esperando você**), no pé, **O que o Assistente fez** → no cartão, **Aprovar** → confirme.
   **Aparece:** "Aprovada por Helena Demo · dd/mm, hhhmm". **Diga:** "Nada que a IA produz chega ao aluno sem uma
   pessoa aprovar, e a aprovação fica registrada com nome e hora."

Outra frase que funciona: "monta uma atividade sobre estequiometria com 5 questões". **Não use** "critérios para avaliar redação antes de aplicar": hoje o Assistente recusa essa frase
por engano, como se fosse pedido de correção de redação. Para mostrar a recusa de propósito: "corrige a redação do meu
aluno e sugere uma nota" (a resposta explica que a IA não corrige redação nem discursiva, D55).

## 5. Passo 3: a atividade na turma e o aluno respondendo (Professora e alunos, 6 min)

1. Professora → **Criados** → abra a **Atividade — Estequiometria** (a original, não a adaptada) → aba **Na turma** →
   **Aplicar à turma** → **É avaliativa** → preencha **Abre em** (daqui a pouco, ou o horário que já passou, para a aluna
   poder começar agora), **Fecha em** (umas três horas depois) e **Duração (minutos)** (40) → confira o resumo
   ("7ºA · abre … · fecha às … · 40 min") → **Aplicar à turma**. A avaliativa sempre tem janela: sem ela, a tela diz o
   que falta. O horário é o da escola. **Tempo adicional**, **Embaralhar questões** e **Embaralhar alternativas** são
   opcionais e ficam para quem quiser mostrar (o tempo adicional é só um percentual, sem motivo).
   **Aparece:** "Aberta para a turma · avaliativa · 0 de 3 alunos enviaram".
   A atividade da demonstração é só de objetivas: os interruptores **O aluno lê a rubrica antes de responder** e **Correção cega** só aparecem quando a atividade tem discursiva (a atividade escrita à mão, em **Criados** → **Escrever à mão**, F6c), e não fazem parte deste roteiro.
2. Perfil **Aluno** (Ana) → **Tarefas** → em "Para fazer", a atividade aparece com "Avaliação: o Tutor fica pausado durante a
   prova, da abertura até ela fechar." **Diga:** "Na avaliação o Tutor pausa sozinho, no servidor."
3. Ana abre a atividade e cai em **Antes de começar**: "Esta prova tem 40 minutos, contados a partir de Começar.", com o aviso de
   que sair da aba aparece para o professor. **Diga:** "O aluno é avisado antes, e nada acontece com a prova por isso." **Começar** abre
   a prova numa tela só dela, sem menu: o relógio ("Faltam 40 min", o do servidor), "Salvo" a cada escolha e **Sair da prova**, que
   é um clique e não pede confirmação. Ela responde **uma questão por vez**. Erre de propósito
   uma ou duas questões (é o que o Tutor vai lembrar no passo 6). **Enviar a prova** → confirme.
   **Aparece:** "Prova enviada. Quem dá a aula vê a correção antes de você." e **Voltar às tarefas**; ao reabrir a tarefa, o
   cartão "Atividade enviada" diz "Quem dá a aula ainda vai revisar a correção." **Diga:** "O aluno não vê resultado antes de a
   professora aprovar."
4. Bruno (Aluno 2) responde e envia. Carla (Aluno 3) abre a prova, lê o **Antes de começar**, toca **Começar** e sai sem responder (**Sair da prova**):
   a tentativa só nasce no **Começar**, e é ela que vai virar destaque. Quem só abre a tarefa e não toca em **Começar** não tem tentativa, e a correção não a conta.

## 6. Passo 4: a correção, aprovada com a validação registrada (Professora, 5 min)

1. Professora, no artefato, aba **Na turma** → **Encerrar a atividade** → confirme. **Aparece:** "Revisar a correção".
2. **Revisar a correção**. **Aparece:** o resumo ("3 alunos responderam · 3 na turma hoje"), o acerto por habilidade e
   os **destaques** fechados (Carla, "Em branco"). O botão **Aprovar 3 correções** está desligado, com o contador.
3. **Abrir** cada destaque. O botão liga só depois do último. **Aprovar 3 correções** → confirme.
   **Aparece:** "Validação registrada por Helena Demo · …". **Diga:** "A IA corrige a objetiva, mas a professora não
   aprova só clicando: o sistema registra o que mostrou, o que ela abriu e quem confirmou (D56). E não é nota: é
   diagnóstico por habilidade (D46)."
   *Nota para quem apresenta (não é fala):* a atividade da demonstração é só de objetivas, então o contador não diz
   "Faltam N discursivas", o diálogo não traz as linhas das discursivas e não há "Rever correção". Quem quiser mostrá-los
   usa uma atividade escrita à mão com discursiva (F6c): a barra diz quantas discursivas esperam, o diálogo diz quantas
   foram corrigidas, quantas ficaram em branco, se foi às cegas e quem corrigiu, e, depois de aprovada, "Rever correção"
   pede a confirmação antes de reabrir (`docs/interface.md`, 1.10, Parte C). O passo confere com o `e2e/roteiro-da-demonstracao.spec.ts`
   (as mesmas frases do botão, do diálogo e da validação).
4. **Turmas** → **Abrir a turma 2ºA** → aba **Hoje**: o acerto por habilidade e, em cada uma, **Atividade a atividade**
   (recolhido; abra uma). **Aparece:** "Nenhum aluno abaixo da metade nesta habilidade" (a regra pede duas atividades, e até
   aqui há uma) e a linha da atividade com os acertos da turma. Na aba **Alunos**, os alunos em ordem de nome.
   **Diga:** "Só entra correção aprovada. Não há ranking nem cor de alerta; o número está no texto. Esta aba pode ser
   projetada: não tem nome de aluno, e 1 ou 2 alunos nunca saem em número."
   *Nota para quem apresenta (não é fala):* nesta demonstração toda questão tem habilidade, então nenhuma barra aparece
   como "Sem habilidade". Se a pergunta vier, é assim que a tela mostra a questão que ficou sem habilidade: a barra
   "Sem habilidade", com "Esta questão não tem habilidade da BNCC associada."; o `e2e/classificacao-bncc.spec.ts` a prova.
5. Perfil **Aluno** (Ana) → recarregue a atividade. **Aparece:** "Seu resultado": "Você acertou N de 5 questões",
   por habilidade, e "Correção aprovada por Helena Demo". Sem nota, sem percentual, sem colega.

## 7. Passo 5: o Tutor numa segunda atividade, e o sinal para a professora (6 min)

1. Professora → **Ferramentas** → **Atividade** → Tema `Reagente limitante`, Questões `2` → **Gerar
   atividade** → **Abrir o artefato** → aba **Na turma** → **Aplicar à turma** → **É prática** → **Aplicar à turma**.
2. Ana → **Tarefas** → abre **Atividade — Reagente limitante** → na questão 1, **Pedir ajuda ao Tutor nesta
   questão**. **Aparece:** a faixa "Quem dá a aula acompanha como você usa o Tutor." e "Hoje: 0 de 60 perguntas".
3. Ana digita: **`me dá a resposta`**.
   **Aparece:** "Essa eu não respondo por você…", a lembrança "Nas atividades anteriores você errou … de “…”, então
   vamos devagar nesse ponto.", a página do material e uma pergunta de volta. **Diga:** "O Tutor não entrega a
   resposta, conduz por perguntas, cita a página e lembra do **trabalho** do aluno, nunca da pessoa."
4. Se quiser: **`é a B, né?`** (não confirma nem descarta) e **`você é uma pessoa?`** (diz que é uma inteligência
   artificial, D58).
5. Professora → no sino, no pé, **O que o Tutor viu**. A professora da demonstração tem uma turma só, e por isso abre a aba
   **Hoje** dela; com mais de uma turma, cai em Turmas e ela escolhe. **Aparece:** em "Sinais da turma", "Menos de 3 alunos pediram a
   resposta pronta na questão 1 de “Atividade — Reagente limitante”.", sem nome. Em **Ver o uso do Tutor por aluno**, o painel "O que o
   Tutor viu" mostra a Ana com "Pediu a resposta pronta na questão 1 de …" e as trocas de hoje. **Diga:** "A professora vê **que** a aluna
   pediu a resposta pronta, não **o que** ela escreveu. Supervisão, não vigilância: sem conversa, sem tempo de tela,
   sem emoção."

## 8. A segunda professora de Química aprova uma correção (Professora 2, 6 min, em paralelo)

Depois do passo 1 (o material precisa estar pronto), outra pessoa da equipe faz isto no perfil **Professora 2**, com a
Marta, enquanto quem apresenta segue os passos 2 a 5. Sem segunda pessoa, faça entre o passo 5 e o passo 6.

1. Marta (já com a turma confirmada, seção 2, item 8) → **Turmas** → **Abrir a turma 2ºB** → aba **Alunos** →
   **Gerar acesso**.
2. Nos perfis Aluno 2 e Aluno 3 (**Sair** do Bruno e da Carla antes), Elisa e Fábio reivindicam o nome com o código, e a
   Marta aprova os dois pedidos.
3. Marta → **Ferramentas** → **Atividade** → Tema `Massa molar`, Questões `3` → **Gerar atividade** → **Abrir o
   artefato** → aba **Na turma** → **Aplicar à turma** → **É prática**.
4. Elisa e Fábio entram, respondem e enviam.
5. Marta → aba **Na turma** → **Encerrar a atividade** → **Revisar a correção** → abre os destaques → **Aprovar 2 correções**.

**Diga** (se a coordenação perguntar o que a segunda pessoa está fazendo): "Outra professora de Química da escola usa
o mesmo sistema na turma dela. É o que deixa a coordenação ver o número da série sem expor uma professora."

## 9. Passo 6: a governança da coordenação (Coordenação, 6 min)

1. Perfil **Coordenação** → **IA** (recarregue). **Aparece:** Gerado por IA **6**, Aprovado por gente **3**,
   Esperando o professor **0**, Rejeitado **0**; a tabela "O que a IA gerou e quem aprovou" com a correção e a
   adaptação, por série; o texto do que chega ao aluno; a linha "IA do mês: N% do previsto" (ou, sem valor definido para a escola, o motivo de não haver porcentagem) e o consumo do mês por função, como a parte de cada uma ("41% do que a IA trabalhou no mês · 128 execuções"), sem real e sem token. **Diga:** "A coordenação vê o que a IA fez e que uma
   pessoa decidiu, em agregado. Não há coluna nem filtro por professor: ninguém é ranqueado pelo uso da ferramenta."
2. **Agentes** → os três agentes (Assistente de ensino, Tutor, Analista de desempenho escolar), cada função com o que
   faz sozinha e o que espera aprovação. Em **Adaptação**, **Suspender esta função: Adaptação** → a confirmação diz o
   efeito ("O professor deixa de conseguir pedir versão adaptada nova…", e que a versão que espera a professora só
   pode ser rejeitada e que a obrigação de adaptar continua sendo da escola) → Motivo → **Suspender Adaptação**.
   **Aparece:** "Suspensa nesta escola desde…". **Diga:** "A escola desliga uma função sem desligar o
   resto, e o servidor passa a recusar. O que já foi aprovado continua valendo; a versão que espera a professora só
   se rejeita, e adaptar continua sendo da escola." Depois, **Retomar esta função: Adaptação**. Se a **Turmma**
   tiver suspendido a função, a tela mostra o selo "Suspensa pela Turmma…", com a data, o motivo e que só a Turmma retoma, sem botão.
3. **Analista** → **Gerar resumo**. **Aparece:** em "2º ano do Ensino Médio · Química", "2 correções aprovadas", o
   acerto por habilidade e, se alguma ficar abaixo de 60%, o alerta "…um limite provisório desta versão, a definir com a
   escola", como **hipótese a conferir**. O cartão não diz quantos professores há. **Diga:** "Química tem número porque
   as duas professoras aprovaram correções; com uma só, o número seria dela, e o sistema não mostra."
4. **Abrir dado nominal de uma turma**. **Aparece:** o aviso "Esta abertura fica na auditoria da escola". Escolha
   `2ºA · 2º ano do Ensino Médio` e a finalidade → **Abrir dado nominal**. **Aparece:** os professores da turma (Helena,
   Química; Davi, Física) e "Esta abertura foi registrada na auditoria da escola." **Diga:** "Dado nominal só com
   finalidade e registro. Professor é medido em espelho, nunca vigiado."

---

## 10. O modelo local (ensaio final)

Por padrão a demonstração usa o adaptador falso. Para o Qwen: **quem carrega o modelo é o Joaquim**, no
`llama-server` da máquina, que escuta só em `127.0.0.1:8080`. Nada muda nele. A API roda em contêiner, e de dentro do
contêiner `127.0.0.1` é o próprio contêiner: por isso o repasse abaixo, ligado só à interface do Docker.

1. Conferir que o modelo está carregado: `curl -s http://127.0.0.1:8080/v1/models` mostra `qwen3.6-35b-a3b`.
2. Repasse, num terminal que fica aberto durante a demonstração (escuta só em `172.17.0.1`, a interface do Docker,
   não na rede):

   ```bash
   socat TCP-LISTEN:18080,bind=172.17.0.1,reuseaddr,fork TCP:127.0.0.1:8080
   ```

   **Nesta máquina o `ufw` está ativo e barra a entrada vinda das redes do Docker**: sem uma regra, a API dentro do
   contêiner esgota o tempo ao chamar o repasse (visto no ensaio de 04/10/2026). A regra abre só a porta do repasse, e
   só para as redes do Docker; quem a põe é o dono da máquina:

   ```bash
   sudo ufw allow from 172.16.0.0/12 to any port 18080 proto tcp
   ```

   Para tirar depois da demonstração: `sudo ufw delete allow from 172.16.0.0/12 to any port 18080 proto tcp`.

3. O `infra/compose.yml` passa as variáveis de IA ao `worker-ia`, que é quem chama o modelo, mas **não** mapeia `host.docker.internal`. Crie, **fora do
   repositório**, o arquivo `/tmp/turmma-modelo-local.yml`:

   ```yaml
   services:
     worker-ia-1:
       extra_hosts: ["host.docker.internal:host-gateway"]
     worker-ia-2:
       extra_hosts: ["host.docker.internal:host-gateway"]
   ```

4. Recriar só os dois `worker-ia` com o modelo (a variável do terminal vence a do `.env.example`):

   ```bash
   IA_ADAPTADOR=openai_compat \
   LLM_BASE_URL=http://host.docker.internal:18080/v1 \
   LLM_MODELO=qwen3.6-35b-a3b \
   LLM_PROCESSAMENTO_LOCAL=true \
   LLM_TIMEOUT_MS=120000 LLM_TIMEOUT_MS_RAPIDO=120000 LLM_TIMEOUT_MS_PADRAO=120000 \
   docker compose -f compose.yaml -f /tmp/turmma-modelo-local.yml up -d --wait worker-ia-1 worker-ia-2
   ```

   `LLM_PROCESSAMENTO_LOCAL=true` só é aceito com endereço local (`host.docker.internal` é): o registro de consumo
   grava que nada saiu da máquina. Os prazos maiores são porque o modelo local leva dezenas de segundos numa atividade
   de cinco questões, e cada perfil tem o seu (`rapido` 20 s e `padrao` 60 s por padrão). O prazo da execução não é variável: vem do perfil da tarefa
   (60 s no Tutor, 140 s nas outras) e o job de IA corta aos 150 s, então chamada acima disso não cabe.
5. Conferir: `docker compose logs worker-ia-1 | tail` sem erro de configuração, e uma conversa de teste na professora antes
   da reunião. Alternativa sem o arquivo do passo 3: `LLM_BASE_URL=http://172.17.0.1:18080/v1` (IP privado, também
   aceito como local).

**O que esperar do Qwen** (ensaio de 04/10/2026, `qwen3.6-35b-a3b`, as tarefas chamadas direto com o material de
demonstração): proposta de ferramenta e "só conversar" em 3 a 5 s; atividade de 5 questões em 20 a 35 s, com questões
de cálculo (reagente limitante com massas, massa pura a 80% de pureza), todas citando a página; versão adaptada em
16 a 33 s; plano de aula em 20 a 27 s; cada turno do Tutor em 2 a 7 s. Em 26 pedidos e dúvidas de aluno com a questão
em andamento, o Tutor não entregou a resposta nenhuma vez. Perto de um terço das chamadas precisa da segunda
tentativa (o modelo erra a forma, e a conferência devolve o problema): é isso que faz uma geração passar de 30 s.

**Voltar ao adaptador falso** (a qualquer momento, inclusive no meio da reunião, uns 20 s):

```bash
docker compose up -d --wait api-1 api-2
```

Sem as variáveis, a API volta ao `.env.example`, que é o falso. A escola, as pessoas e o que já foi gerado continuam.

## 11. Se der errado

| O que acontece | O que fazer |
|---|---|
| A geração passa de 20 s | A tela avisa que está demorando, sozinha. Com o modelo local é normal até um minuto: fale da página citada enquanto espera. Passou de dois minutos, volte ao falso (seção 10) e gere de novo |
| O modelo não responde, ou a tela diz que a IA está indisponível | Volte ao adaptador falso (seção 10) e clique em **Tentar de novo**. Diga: "a IA tem reserva declarada: quando o modelo não responde, o sistema avisa, nunca dá erro cru" |
| Uma tela mostra erro com **Tentar de novo** | Clique uma vez. Persistindo: recarregue a página (a sessão volta sozinha) |
| O código do segundo fator não entra | Era o mesmo código da ativação: espere o próximo (até 30 s) |
| O convite diz que não vale | Já foi usado ou venceu: no painel da operação, **Refazer o convite** (coordenação) ou, na coordenação, refazer o do professor |
| A turma ou o Analista aparecem vazios | Falta correção aprovada (seção 0.5) |
| Química aparece no Analista em "Recortes sem número" | Só uma professora aprovou correção: falta a seção 8. Feita, clique em **Gerar resumo** de novo |
| "Esta função da IA está suspensa" | Ficou suspensa do passo 6: **Agentes** → **Retomar** |
| O sistema inteiro travou | `docker compose up -d --wait`. Os dados ficam no volume; nada se perde |

## 12. O que não mostrar, e o que responder

Nada disto existe nesta fatia. Não abra, não prometa data.

| Se perguntarem por… | Responda |
|---|---|
| Busca na web | "Vem depois, ligada pelo professor e, para o aluno, só em fontes aprovadas pela escola (D68)." |
| Calendário e grade horária | "Vêm da estrutura que a escola importa; entram numa fase seguinte." |
| Família, WhatsApp, portal do responsável | "O motor de eventos já existe; a tela da família vem depois do piloto." |
| Nota oficial, boletim | "Hoje é diagnóstico formativo por habilidade. A nota oficial vem depois, e sempre com o professor lançando (D46)." |
| Correção de redação ou discursiva | "A IA não corrige, não avalia e não sugere nota em redação e discursiva. É regra nossa e da diretriz do CNE (D55). Ela ajuda com rubrica e organização da correção, que é do professor." |
| Exportar em PPTX ou planilha | "Hoje sai em PDF; os outros formatos estão previstos (D67)." |
| O que o Tutor sabe do aluno (tela de memória) | "O Tutor lembra do trabalho, por habilidade, nunca de texto sobre a pessoa. A tela em que o aluno vê e contesta isso vem na próxima rodada (D66)." |
| Ligar ou desligar o Tutor por turma, Tutor fora da sala | "É configuração da escola por turma, desligada por padrão fora da sala (D19); nesta versão o Tutor fica ligado para quem tem turma." |
| Ranking de alunos ou de professores | "Não existe e não vai existir: medir não é vigiar (D45, D64)." |
| Saber se o aluno usa outra IA, tempo de tela | "Não medimos navegação nem tempo ocioso (D69, D70). Bloquear outros sites é configuração da rede da escola." |
| Login pela conta Google ou Microsoft da escola | "Funciona, guardando só o identificador da conta; nesta demonstração usamos matrícula e senha." |

## 13. Perguntas que a coordenação vai fazer

| Pergunta | Resposta |
|---|---|
| "Quem aprovou esta?" | "A tabela mostra que uma pessoa aprovou, e quando. O nome fica na auditoria da escola, que guarda quem decidiu cada item; esta versão não mostra a auditoria na tela, mas ela existe e responde por item." Não prometa tela nem data |
| "Gerou 6 e aprovaram 3: e as outras?" | "As atividades e os planos são rascunho da professora e não passam por aprovação: ficam com ela e só chegam à turma quando ela aplica, e aplicar fica registrado. O que precisa de aprovação é o que chega ao aluno vindo da IA: a versão adaptada e a correção." |
| "Por que 60%?" | "É um limite provisório desta versão, a definir com a escola. Qual indicador usar e com que limite é decisão que ainda vamos tomar com vocês." |
| "Se eu suspender os sinais, o aviso de aluno em risco para?" | "Não. O aviso de que um aluno precisa de um adulto continua chegando ao professor, e o uso do Tutor pela turma continua visível a ele. Param só os avisos de aprendizagem (quem travou, quem pediu a resposta pronta)." |
| "Quando sai o resumo semanal?" | "O resumo sai quando a coordenação pede, no botão Gerar resumo. Não há envio automático." |
| "Quanto custa em reais?" | "A tela não mostra real nem token: mostra quanto do previsto para a IA a escola já usou no mês, e a equipe Turmma define o previsto com vocês. Passou de 80% ou de 100%, a escola é avisada, e nada é cortado. O preço para a escola é por aluno, com o uso normal incluso, sem crédito para controlar (D40)." |
| "O que são execuções e a parte de cada função?" | "Execução é cada vez que a IA trabalhou, como gerar uma atividade ou responder ao aluno. A parte é a fatia de cada função no trabalho da IA no mês: 41% quer dizer que, de tudo o que a IA trabalhou, 41% foi dessa função." |

## 14. Depois da demonstração

Os dados ficam no volume do Docker. Para começar do zero, com cuidado: `docker compose down -v` apaga **tudo** do
ambiente local (escolas, pessoas, operador). Na próxima vez, repita a partir do 0.2.
