# Achados das revisões — `tasks/prd-agentes/13_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## revisor-geral · 1ª rodada · REPROVADO · 2026-12-17 05:11:26 · `tasks/prd-agentes/13_task.md`

VEREDITO: REPROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido

**Bloqueantes:**

1. **A AIA diz que falta um caso que já existe: a versão aprovada continuar valendo com a função suspensa.**
   - Onde: `docs/aia/adaptacao.md:580-581`, em 6.8 [pendente], que diz "o caso de que a versão **já aprovada** continua se aplicando com a função suspensa (a leitura do código diz que sim…)". O mesmo erro está no primeiro item de `TODO.md:6018` e na pergunta 7 da autoconferência, em `tasks/prd-agentes/13_task.md:58` ("sem caso que prove").
   - O caso: está em `apps/api/src/entrega/entrega.int.test.ts:513`, "a versão aprovada antes da suspensão (%s) continua valendo: a aprovação de novo é a decisão que já foi tomada, e ela ainda é aplicada à turma". Ele roda para as três origens de suspensão e aplica a versão à turma com `aplicarAtividade`. Entrou na 6.0, antes desta tarefa.
   - Por que bloqueia: a AIA serve para dizer o que está provado e o que não está, e aqui ela registra uma lacuna que não existe. O item também abre trabalho falso para o Arquiteto na validação.
   - Correção exigida:
     - Em 6.8, citar o caso e tirar o item de [pendente].
     - Tirar esse ponto da linha 6018 do `TODO.md`.
     - Corrigir a pergunta 7 do `13_task.md`, que conta "seis achados".

2. **A AIA diz que nenhum caso testa a contestação de questão na versão adaptada, e ele existe.**
   - Onde: `docs/aia/adaptacao.md:477`, tabela de 4.3, linha "O aluno": "**Nenhum caso a exercita com a versão adaptada.** **[pendente]**". O mesmo erro está em `adaptacao.md:578`, em 6.8 ("o caso da contestação do aluno com a versão adaptada (4.3)"), e em `TODO.md:6018` ("a contestação de questão com a versão adaptada aplicada").
   - O caso: está em `apps/api/src/atividade/atencao/ficha.int.test.ts:516`, "a contestação da versão adaptada leva a atividade e o título do original, e a situação lê as correções do gabarito dele". Nele, a aluna responde a versão adaptada aplicada, contesta, o gabarito é corrigido e a contestação fica `aceita_esperando`.
   - Correção exigida:
     - Em 4.3, citar esse caso como prova da contestação do aluno na versão adaptada. A coluna "O que não cobre" fica como está.
     - Tirar o item de 6.8 [pendente] e da linha do `TODO.md`.

   A autoconferência (perguntas 3 a 5) só verificou que cada caso citado existe. Não procurou o caso que a AIA afirma faltar. Os outros pendentes de "caso" eu conferi e estão corretos:
   - `versoesAdaptadasAprovadas` só aparece com 0 no `analista.int.test.ts:149`.
   - Nenhum dos onze casos de `conferencia.test.ts` tira uma alternativa.
   - O `numeros.test.ts` não tem caso de completude.

**Recomendações:**
- `adaptacao.md`, R4 na tabela da etapa 3: diz que a "leitura de apoio" não muda a tela do aluno. Já 4.1 R4 diz que ela muda o texto pelo modelo. Separar as duas coisas na tabela, porque muda o texto e não a tela.
- `adaptacao.md` 6.8 e `TODO.md:6018`: citar `atividade-aplicada.service.ts` com a pasta (`apps/api/src/atividade/atividade-aplicada/`). Sem pasta, o leitor não acha o arquivo, e a guarda da 14.0 vai exigir caminhos que existem.
- `adaptacao.md` 1.7: "Cada ponto tem a prova em 6.5" aponta para uma seção que hoje só guarda o lugar da 14.0. Os casos da 6.0 já existem (`entrega.int.test.ts:470`, `:481`, `:493`, `:503`, `:513`). Vale citá-los já, ou dizer "a partir da 14.0".

Conferi também, e estão corretos: os 58 trechos citados entre aspas (casos de teste e textos de documento), o limiar de 60%, as versões dos prompts, a regra fixa das hipóteses (`resumo-do-analista.ts:77`), a soma de sinais em `Analista.tsx:129`, a falta de leitura de `tempoExtraPercentual` em `apps/api/src/atividade`, o fato de nenhuma das AIAs ter mais `Falta:` e a seção 6.5 deixada para a 14.0.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-17 05:11:35 · `tasks/prd-agentes/13_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum. A tarefa só muda documentos (`docs/aia/adaptacao.md`, `docs/aia/sinais-e-alertas.md`, `TODO.md` e o documento da tarefa). Nenhum caminho de código mudou, então a pergunta "todos com autor humano?" não se aplica.

Decisão autônoma sobre aluno: ausente. A AIA da adaptação diz que aplicar a versão é ato do professor (N8, R7) e que o tipo de adaptação só entra por escolha de uma pessoa. A do Analista diz que "Alunos em risco" é uma contagem, não um encaminhamento (N19, 4.3).

Aprovação registrada: ok. A AIA cita a pendente sem autor, a aprovação com autor e data, a rejeição com justificativa e a recusa sem a sessão de uma pessoa (`apps/api/src/entrega/entrega.int.test.ts`). Também diz, sem disfarçar, que a adaptação não tem um registro de validação como o da D56 (R9, marcado **[Joaquim]** e **[advogado]**). A exceção da D47 não é estendida a outro agente.

Supervisão do tutor: ok para o escopo. Os sinais do Tutor ficam **[pendente]** F9 em cada etapa, como pede a tarefa. O ponto 1 de 1.7 (Tutor ligado com os sinais suspensos) segue aberto e está dito.

Autonomia declarada e visível: sim. A adaptação é nível 3 e o resumo e alerta é nível 2, os dois lidos de `FUNCOES`.

**O que conferi:**
- Procurei com grep cada nome de caso citado nas duas AIAs. Todos existem em `apps/`, `packages/`, `tools/` ou `e2e/`.
- Conferi no código as afirmações que dizem o que o sistema faz:
  - nada em `apps/api/src/atividade/` lê `tempoExtraPercentual`;
  - `Analista.tsx:129` soma só `travou`, `resposta_pronta` e `duvida_repetida`;
  - `analista.command.ts:70` leva `atencao_humana` ao resumo;
  - a regra fixa das hipóteses está em `resumo-do-analista.ts:77`;
  - `exigirAdaptacaoFiel` confere só o número de alternativas (`conferencia.ts:88`);
  - `semModelo` e `concluirSemModelo` estão em `adaptacao.command.ts`;
  - o texto de `AVISO_DA_JUSTIFICATIVA` é o citado.
- Os pontos da regra 70 batem com o texto:
  - D55: a discursiva não vai ao modelo (R12);
  - D64 e item 9: indicadores só por escola;
  - D45 e item 8: grupo mínimo de dois professores, nominal com finalidade e auditoria;
  - item 7: sem perfil a partir dos sinais.

Bloqueantes: nenhum.

Recomendações:
1. **A AIA diz que falta uma prova que já existe.** `docs/aia/adaptacao.md:580` (6.8) e o item novo do `TODO.md` ("Casos que as duas AIAs apontam sem prova") dizem que nenhum caso prova que a versão já aprovada continua se aplicando com a função suspensa. Esse caso existe em `apps/api/src/entrega/entrega.int.test.ts:513`: "a versão aprovada antes da suspensão (%s) continua valendo: … e ela ainda é aplicada à turma". Ele roda para cada origem da suspensão e chama `aplicarAtividade` depois de suspender. O erro é conservador, mas deixa no TODO um trabalho que já foi feito. Correção: citar o caso em 6.8 (ou deixá-lo para a tabela de 6.5, na 14.0) e tirar esse ponto do item do `TODO.md`.
2. **1.7 e 1.9 se contradizem.** `docs/aia/adaptacao.md:198` agora diz que, antes da 6.0, o código aprovava a pendente com a função suspensa. A 1.9, item 1 (`:249`), continua dizendo "Foi o que o MVP implementou, e a revisão da fase 4 aprovou". Basta uma nota na 1.9 apontando para a 1.7.
3. **Um caminho sem pasta aponta para o lugar errado.** `docs/aia/adaptacao.md:580` cita `atividade-aplicada.service.ts`, mas o cabeçalho de 2 diz que caminho sem pasta é de `artefato/` ou de `entrega/`. O arquivo fica em `apps/api/src/atividade/atividade-aplicada/`.
4. **A atividade aprovada chega ao aluno sem o selo IA.** A pergunta de 4.2 (`docs/aia/adaptacao.md:467`) encosta na regra 70, item 4a (D58: toda saída de IA rotulada). A tela do aluno (`apps/web/src/areas/aluno/Atividade.tsx`) não marca como IA nenhuma atividade gerada e aprovada, adaptada ou não. Isso vem de antes desta tarefa e está em 6.8 como **[Joaquim]**, mas falta no `TODO.md` com dono.
5. **Frase antiga na etapa 1 do Analista.** `docs/aia/sinais-e-alertas.md:235` (N21) ainda fala em "texto do resumo", que a nova 2.1 desmente. É da etapa 1 e fica fora deste diff; vale acertar junto na 14.0.

Arquivos lidos:
- docs/aia/adaptacao.md
- docs/aia/sinais-e-alertas.md
- tasks/prd-agentes/13_task.md
- apps/api/src/entrega/entrega.int.test.ts
- apps/api/src/artefato/adaptacao.command.ts

Sondas: /tmp/claude-1000/s/366643493084/scratchpad/conformidade-reviewer-r1/added.txt

## test-engineer · 1ª rodada · REPROVADO · 2026-12-17 05:12:14 · `tasks/prd-agentes/13_task.md`

VEREDITO: REPROVADO

**Cenários exigidos.** A tarefa só mexe em documentos e não altera código. O único teste dela é a leitura: cada prova citada nas duas AIAs precisa existir e provar o que a frase diz (a armadilha da pergunta 7, "nunca cita caso para o que ele não faz"). Os cenários que exigi:
- cada caso citado existe no arquivo indicado;
- cada caso citado prova a afirmação que o cita, principalmente as frases sobre corrida e suspensão;
- o que só se sabe lendo o código vem marcado como "leitura do código" e **[pendente]**;
- a seção "Mutações" bate com o `git diff`.

**Cobertos.**
- **Os nomes citados existem.** Pus os 69 nomes e textos citados nas duas AIAs num `grep -F` contra `apps`, `packages`, `tools` e `e2e`, e todos aparecem no arquivo que a AIA indica (lista em `/tmp/claude-1000/s/366643493084/scratchpad/test-engineer-r1/pats.txt`).
- **Mutações.** O `git diff` traz só `TODO.md`, `docs/aia/*` e o documento da tarefa. Nenhum arquivo de `apps/*/src` ou `packages/*/src` muda, então "Sem mutação" com `--faltando` vazio está certo.
- **Casos que abri e que provam o que a AIA diz:**
  - os onze `recusa quando %s` de `conferencia.test.ts`, que de fato não tiram alternativa, como a 2.3 admite;
  - as duas corridas da suspensão em `entrega.int.test.ts:560` e `:585`;
  - o nominal sem `atencao_humana` em `analista.int.test.ts:559`;
  - o resumo que continua sendo lido com a função suspensa em `analista.int.test.ts:250`;
  - o comentário "nada sobre aluno" em `atividade.int.test.ts:114`.
- **Suspensão da adaptação.** A retomada e a dupla origem (`entrega.int.test.ts:493` e `:503`) existem para quando a 14.0 escrever a 6.5.
- **Sem custo de provedor.** Nenhum teste de IA citado chama provedor pago: são adaptador falso, `comProvedor` com resposta fixa e as amostras de `tools/ia`.

**Bloqueantes.**
1. `docs/aia/adaptacao.md:436` (R10, corrida). A AIA afirma: "A troca de habilidade e a correção do gabarito que chegam enquanto o modelo gera deixam a versão no estado de antes, e a conferência a recusa". Como prova, cita `conferencia.test.ts`, "a conferência compara com o efetivo…".
   - Esse caso é de unidade. Ele chama `exigirAdaptacaoFiel` com um `noEfetivo` já montado e não passa pelo `concluir`. A corrida é segura porque `adaptacao.command.ts:56-60` relê o artefato e as correções do gabarito dentro da transação, com o artefato travado. Se o `concluir` voltasse a usar `lido.original`, lido no `preparar`, esse caso continuaria verde. Ele não prova a afirmação.
   - **O que existe para o gabarito:** `apps/api/src/artefato/artefato.int.test.ts:931`, "o gabarito corrigido **enquanto o modelo gera** deixa a versão no gabarito de antes, e a conferência a recusa: nem a versão nem a entrega nascem". Esse caso a AIA não cita.
   - **O que não existe para a habilidade:** a troca de habilidade durante a geração não tem caso. Em `apps/api/test/troca-de-habilidade.int.test.ts:538` está só a troca que chega **antes** da adaptação. Hoje, quem diz que essa troca é segura é só o comentário de `adaptacao.command.ts:54-55`.
   - **Correção exigida:**
     - citar `artefato.int.test.ts:931` para o gabarito;
     - marcar a troca de habilidade durante a geração como "**leitura do código**" (`adaptacao.command.ts`, `concluir`) com **[pendente]** o caso;
     - levar esse pendente para a 6.8 e para o item "Casos que as duas AIAs apontam sem prova" do `TODO.md`.

**Recomendações.**
- **`docs/aia/sinais-e-alertas.md:532` (R9).** Para "o texto de suspensão diz isso" (o último resumo continua na tela), a AIA cita `textos-da-governanca.test.ts`, "toda suspensão diz…". Esse caso só confere "As outras funções continuam" e "não é apagado". A frase "o último gerado continua na tela" (`textos-da-governanca.ts:188`) não tem asserção em teste nenhum. Duas saídas: citar o texto como leitura do código, ou anotar o caso que prenda a frase. O comportamento em si está provado em `analista.int.test.ts:250`.
- **`docs/aia/sinais-e-alertas.md:475` (R2).** "a que o professor trocou antes de aplicar" cita `analista.int.test.ts`, "é a de `habilidade_bncc`…", e esse caso trata da descrição do modelo contra a da BNCC, não da habilidade trocada. A troca chegar ao diagnóstico está em `apps/api/test/troca-de-habilidade.int.test.ts`, "o diagnóstico usa a trocada…". Nenhum caso a lê pelo Analista.
- **`docs/aia/adaptacao.md`, 1.7.** "A execução que já rodava quando a suspensão entrou pode terminar e criar a pendente: ela também só se rejeita" não tem caso próprio. A aprovação recusada vale para qualquer pendente (`entrega.int.test.ts:470`), mas a pendente que nasce com a função já suspensa não é exercitada. Fica para a 14.0 cobrir na tabela da 6.5, que a 1.7 já indica como o lugar das provas.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-17 05:30:08 · `tasks/prd-agentes/13_task.md`

VEREDITO: APROVADO

Escopo: respeitado

Aderência à Tech Spec: ok

Portão local: carimbo válido (`portão local válido para o código atual (typecheck, lint, segredo, dependencias, unidade, alvo)`)

Bloqueantes: nenhum.

As duas correções que a minha rodada exigiu foram feitas:
- **Correção 1:** a 6.8 não diz mais que falta o caso da versão aprovada com a função suspensa. A 1.7 agora cita os cinco casos da 6.0 (`entrega.int.test.ts:470`, `:481`, `:493`, `:503`, `:513`), e os nomes que ela usa batem com os do arquivo. O ponto saiu do item "Casos que as duas AIAs apontam sem prova" do `TODO.md`. A pergunta 7 não fala mais em "seis achados".
- **Correção 2:** a linha "O aluno" da 4.3 cita `apps/api/src/atividade/atencao/ficha.int.test.ts:516`, e a coluna "O que não cobre" ficou como estava. O item saiu da 6.8 e do `TODO.md`.

Os itens 3 a 11 da ordem `.processo/ordens/13_task-r1.md` também foram atendidos:
- **Item 3:** a R10 cita `apps/api/src/artefato/artefato.int.test.ts:931`. A troca de habilidade durante a geração aparece como "leitura do código" de `adaptacao.command.ts`, com "[pendente]" o caso. Esse pendente está na 6.8 e no `TODO.md`.
- **Itens 4, 6, 7, 9 e 10:** a 1.9 tem a nota que aponta para a 1.7. A R4 separa a mudança no texto da mudança na tela. A 1.7 cita os casos da 6.0. A R2 do Analista cita `troca-de-habilidade.int.test.ts:198` e diz que nenhum caso lê a troca pelo Analista. A N21 está de acordo com a 2.1.
- **Item 5:** a busca não acha mais `atividade-aplicada.service.ts` em `docs/aia` nem nas linhas da 13.0 do `TODO.md`. A única ocorrência que sobrou é a linha 5797 do `TODO.md`, que é de outra tarefa.
- **Item 8:** a R9 marca a frase "o último gerado continua na tela" como leitura do código. O comportamento é provado por `analista.int.test.ts:242`, que confere que o resumo continua lido com a função suspensa.
- **Item 11:** o `TODO.md` tem o item do selo IA, com dono Joaquim.
- **Linha da tabela "Sem aplicar":** a execução que já rodava está no `TODO.md` e na 6.8.
- **Subagentes obrigatórios:** a linha já traz `test-engineer` e `revisor-geral`.

Procurei de novo cada "nenhum caso" que ficou nas duas AIAs: `versoesAdaptadasAprovadas` só é contada como zero no teste de integração, a troca de habilidade durante a geração não tem caso, e nenhum caso prende a frase da suspensão. As três afirmações estão certas. A árvore de trabalho é igual à de `1e5565b5`.

Recomendações:
1. **"Recomendações sem aplicar" em `tasks/prd-agentes/13_task.md:82`.** A seção ainda diz "Nenhuma ainda. Os seis achados do código…". Pela `executar-task`, a tabela "Sem aplicar" só é copiada na aprovação final, então isso não é bloqueante. Mas a seção já está errada:
   - a pergunta 7 agora conta "cinco achados de comportamento", mais o selo IA e os casos que faltam;
   - a linha da execução que já rodava, que veio de `test-engineer` na 1ª rodada com destino 14.0 e `TODO.md`, ainda não está na tabela do documento.

   Vale copiar a linha agora, no formato do `task-template.md`, e trocar o "seis" por uma contagem que bata com a pergunta 7.
2. **Linha 511 de `docs/aia/adaptacao.md`.** Seria bom registrar que os testes `Analista.test.tsx` e `governanca.test.ts` usam `versoesAdaptadasAprovadas` diferente de zero só como dado de exemplo. Assim o próximo leitor não os toma por prova da contagem.

Arquivos auditados:
- `docs/aia/adaptacao.md`
- `docs/aia/sinais-e-alertas.md`
- `TODO.md` (seção "Da agentes, tarefa 13.0")
- `tasks/prd-agentes/13_task.md`

## test-engineer · 2ª rodada · APROVADO · 2026-12-17 05:30:24 · `tasks/prd-agentes/13_task.md`

VEREDITO: APROVADO

Cenários exigidos: esta é uma tarefa só de documento (as AIAs da adaptação e do resumo e alerta). O que eu precisava provar era que cada frase que diz o que o sistema faz cita um caso que existe e que prende essa frase. Também conferi que nenhuma frase nova diz "nenhum caso" para algo que tem caso. Na rodada 1 a correção exigida foi uma: a R10 da adaptação, a corrida durante a geração. A Mesa mandou aplicar três recomendações: a R2 e a R9 de sinais-e-alertas e a 1.7 no `TODO.md`.

Cobertos:
- **Correção 1, R10** (`docs/aia/adaptacao.md:445-451`):
  - **Gabarito:** a frase agora cita `apps/api/src/artefato/artefato.int.test.ts:931`. O caso corrige o gabarito dentro do provedor falso, depois do `preparar` e antes do `concluir`. Ele exige `falhou`/`IA_SAIDA_INVALIDA`, nenhuma versão e a contagem de artefato e de entrega igual à de antes. Prende a frase.
  - **Troca de habilidade:** está marcada como "leitura do código", com o pendente. Abri `apps/api/src/artefato/adaptacao.command.ts:49-78` e ele confere: o `concluir` relê o original por `#origemTravada` (`porIdTravado`) e compara a versão com ele em `exigirAdaptacaoFiel`. O caso `troca-de-habilidade.int.test.ts:538` existe e trata mesmo só da troca que chega antes da adaptação.
  - O pendente foi levado à 6.8 e ao item "Casos que as duas AIAs apontam sem prova" do `TODO.md`.
- **1.7, casos da 6.0** (`apps/api/src/entrega/entrega.int.test.ts`):
  - Os cinco nomes citados existem (linhas 470, 481, 493, 503 e 513).
  - Cada um prova o que a AIA diz:
    - linha 477: o aprovar recusado deixa a entrega `PENDENTE`;
    - linha 478: e não grava auditoria;
    - linhas 485-488: o rejeitar grava o autor e a justificativa, com uma auditoria;
    - linha 503: com as duas origens, retomar uma ainda recusa;
    - linha 520: a versão aprovada antes da suspensão ainda se aplica à turma, por `aplicarAtividade`.
  - Por isso o pendente antigo, "versão já aprovada se aplica com a função suspensa", foi tirado do `TODO.md` e da 6.8 com razão.
- **4.3, contestação** (`apps/api/src/atividade/atencao/ficha.int.test.ts:516`): o caso existe. A contestação da adaptada sai com a atividade e o título do original, porque `contestada(..., original)` está na linha 528. Prende a frase "lida como a original".
- **R2 do Analista:** `apps/api/test/troca-de-habilidade.int.test.ts:198` existe. O `porHabilidade` do lote sai com a habilidade NOVA. Confirmei que nenhum caso de `analista.int.test.ts` trata a troca de habilidade: o "troca" que aparece lá é a troca com o Tutor. O [pendente] está certo.
- **R9 do Analista:**
  - O caso `analista.int.test.ts:242` faz a asserção do resumo que já existia, `not.toBeNull()` na linha 250.
  - A frase "o último gerado continua na tela" existe só em `apps/web/src/areas/coordenacao/governanca/textos-da-governanca.ts:188`.
  - `textos-da-governanca.test.ts:166-176` não a prende. Está marcada como "leitura do código" e [pendente], o que está certo.
- **Pendentes do `TODO.md`:**
  - **Execução que já rodava, ou pendente que nasce com a adaptação suspensa:** não achei caso da adaptação. Os casos parecidos são de outras funções e testam a execução que ainda não chegou ao `preparar`, não a que estava no modelo: `ia.int.test.ts:1292` (gerar) e `operacao-funcoes.int.test.ts:121` (rubrica).
  - **`versoesAdaptadasAprovadas`:** só aparece com 0 (`analista.int.test.ts:149`).
  - Nenhum "nenhum caso" novo contradiz caso que existe.
- **Selo IA:** `apps/web/src/areas/aluno/Atividade.tsx` não tem selo nem avatar de IA. O achado confere.
- **R4:** `leitura_de_apoio` só é lido no prompt e na tarefa de `packages/core/src/ia` e num arquivo do professor, nunca na tela do aluno. A frase nova confere.
- Não há código de produção nem de teste no diff, então não há mutação a provar. Não encontrei `.skip`.

Bloqueantes: nenhum.

Recomendações:
1. `docs/aia/adaptacao.md:208`: o texto diz que a 6.0 "roda cada um para as três origens", mas "com as duas origens vigentes, retomar uma não libera…" (`entrega.int.test.ts:503`) é um `it` simples e não um `it.each`. Basta tirar esse caso da afirmação.
2. Na R9, `analista.int.test.ts:250` só prova que algum resumo é devolvido pela API, não que é o mesmo de antes nem que está "na tela". Se a frase for mantida, uma asserção sobre o id ou o `geradoEm` do resumo de antes a prenderia melhor. Fica para o caso pendente.
3. No item do `TODO.md` sobre a execução que já rodava, vale anotar que o caminho da execução pendente antes do `preparar` já tem caso para outras funções (`ia.int.test.ts:1292`, `operacao-funcoes.int.test.ts:121`). Assim o caso que falta fica sendo só o da adaptação no meio da geração.

Não rodei testes: o diff só mexe em documento, e conferi os casos citados abrindo os arquivos.
