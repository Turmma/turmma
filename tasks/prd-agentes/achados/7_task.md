# Achados das revisões — `tasks/prd-agentes/7_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-17 17:40:42 · `tasks/prd-agentes/7_task.md`

**VEREDITO: APROVADO**

Esta tarefa muda só textos de tela, docblocks e documentação, e acrescenta uma guarda estática. Não cria campo, tabela, rota, log nem envio externo.

**Campos pessoais tocados:** nenhum. O único código novo que lê dado é `quemRetoma` em `apps/web/src/areas/coordenacao/painel/Painel.tsx:76-81`, para a coordenação. Ele lê dois campos que já existiam na resposta da governança: `suspensao` e `suspensaoPelaTurmma`. O formato de `suspensaoPelaTurmma` está em `packages/shared/src/governanca/governanca.ts:77`, com `z.strictObject` e só três campos: data da suspensão, motivo (de uma lista fixa) e se vale em todas as escolas. Não traz o operador nem pessoa alguma.

**Fora da tabela de dados do `docs/lgpd.md`:** nada.

**Autorização por objeto:** ok. Nenhuma rota ou repository novo. O professor e o aluno continuam lendo a mesma resposta de antes, que não diz quem suspendeu (`packages/shared/src/errors/error-code.ts:65-66`). Agora o texto de tela também não diz.

**Logs:** limpos. Nenhum `console` ou `logger` em `tools/guardas/suspensao-sem-autor.ts` nem em `Painel.tsx`.

**Auditoria:** a regra não exige registro aqui, porque é só texto na tela da coordenação. A ação de suspender continua auditada como antes (`packages/core/src/auditoria/acoes.ts:961`, que a tarefa deixa como está).

**Envio externo:** nenhum. Nada mudou no caminho até o provedor de IA nem no registro em `ExecucaoAgente`.

**Seed/fixture:** sintético.
- As fixtures em `tools/guardas/__fixtures__/suspensao-sem-autor/` (são quatro: `contornos.tsx`, `ocorrencias-de-hoje.tsx`, `palavra-por-variavel.tsx`, `vizinhos-legitimos.tsx`) só têm frases de aviso, sem nome, matrícula ou conteúdo de aluno.
- Os dois e2e novos (`e2e/aluno-fluxo.spec.ts:212-252` e `e2e/professor-conversa.spec.ts:415-447`) criam a escola, a professora e o aluno com as funções de teste que já existiam (`criarEquipeComSenha`, `criarAlunoComMatricula`), e a única atividade é a fictícia "Atividade de estequiometria".

**Pergunta de fechamento:** a tarefa não muda o que o sistema guarda sobre um aluno nem para onde envia. O arquivo do titular e a lista de compartilhamento ficam como estavam.

**Bloqueantes:** nenhum.

**Recomendações:**
- `tools/guardas/discursiva-fora-da-ia.ts:66`: `ehTeste` agora é exportado e usado por duas guardas. Se essa função um dia excluir caminhos demais, as duas guardas deixam de ver o mesmo código ao mesmo tempo. Vale um teste dela isolado, com um arquivo comum chamado `teste-*.ts` que deve continuar sendo lido.

Não rodei a suíte. O veredito sai da leitura do diff completo, das fixtures e do formato da resposta da governança.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-17 17:40:51 · `tasks/prd-agentes/7_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum. A tarefa só troca texto de tela, docblock, documento e e2e, e cria uma guarda estática. Não mexe em `Nota`, `Correcao`, job, seed, importação nem webhook. Todos com autor humano? sim, porque nenhum caminho foi criado ou alterado.

Decisão autônoma sobre aluno: ausente.

Aprovação registrada: ok. Os avisos do lote suspenso (`apps/web/src/areas/professor/atividades/aprovar.ts:195`) e da entrega pendente (`apps/web/src/areas/professor/artefatos/entregas.ts:92`) continuam dizendo que, enquanto durar a suspensão, só se pode rejeitar. O fluxo de aprovar e rejeitar não mudou. Na foto `professora--professor-time-assistente--computador.png`, cada saída aparece com o selo "IA" e com "Aprovada por <pessoa> · data, hora".

Supervisão do tutor: ok. A pausa do Tutor (`apps/web/src/areas/aluno/tutor.ts:77`) continua dizendo onde parar e o que fazer, como pede a regra 70, item 4b: "Não é um erro, e não é com você. Se precisar de ajuda na atividade, chame quem dá a aula." Nas fotos `aluno--aluno-tutor--*.png` aparece "Quem dá a aula acompanha como você usa o Tutor". O e2e `e2e/aluno-fluxo.spec.ts:217` prova, contra a API de verdade, que o aluno lê o mesmo aviso quando quem suspendeu foi a coordenação e quando foi a Turmma.

Autonomia declarada e visível: sim. O selo "Suspensa nesta escola" está na lista "O que cada função faz sozinha" de `Time.tsx:223` e de `TurmaHoje.tsx:242`, e nos cartões de `Ferramentas.tsx:50` (visível em `professora--professor-ferramentas--computador.png`). O Painel da coordenação passou a dizer quem retoma cada suspensão (`Painel.tsx:77-81`). A Governança, que é da 5.0, não foi tocada.

Bloqueantes: nenhum.

Conferi o seguinte:
- **Testes:** os 12 arquivos de unidade afetados, incluindo `tools/guardas/suspensao-sem-autor.test.ts` e a guarda-molde, passaram: 539 casos.
- **Texto antigo:** procurei os textos que atribuem a suspensão à coordenação em `apps`, `packages`, `e2e` e `docs`. As únicas ocorrências fora de teste são a ação da coordenação em `packages/core/src/auditoria/acoes.ts:961`, que é verdadeira, os nomes de casos e as asserções negativas dos e2e, e a nota nova em `docs/interface.md:2865`. Todas estão justificadas no documento da tarefa.
- **Mensagem do servidor:** a mensagem de `FUNCAO_SUSPENSA` em `packages/shared/src/errors/messages.ts:27` já não diz quem suspendeu.
- **Guarda:** `tools/guardas/suspensao-sem-autor.ts` lê o texto pela árvore do TypeScript, deixa os testes de fora pelo caminho e reprova quando `apps/web/src` some. O limite (frase montada por variável ou por `join`, e comentário) está declarado no docblock e tem teste.
- **Itens 7, 8 e 9 da regra 70:** nada novo de inferência, de vigilância nem de indicador de professor.

Recomendações:
1. **Fora do diff, visto na foto `professora--professor-time-assistente--celular-2.png`.** O balão do "Assistente · correção de objetiva", com selo "IA", diz "As discursivas de … estão corrigidas". O texto sai de `apps/web/src/areas/professor/artefatos/entregas.ts:62`. Quem corrigiu as discursivas foi a professora (D55), mas, dito pela IA na voz passiva, a frase pode ser lida como se a IA tivesse corrigido. Sugiro "Você corrigiu as discursivas de …" numa tarefa própria.
2. **Título e texto da pausa do Tutor não combinam.** Em `apps/web/src/areas/aluno/tutor.ts:77` o título diz "O Tutor está pausado na sua escola." e o texto diz "está suspenso nesta escola". Vale alinhar uma das duas palavras; a decisão é do `frontend-reviewer` e do texto.
3. **Uma foto da Turma de hoje está vazia.** O arquivo `professora--professor-turmas-01a2838e-…--celular-2.png` tem 360 × 5 px. Em nenhuma foto aparece o selo da Turma de hoje, porque "O que o Tutor faz sozinho" está recolhido; ali o selo só fica provado por `TurmaHoje.test.tsx`. Convém corrigir a captura da vitrine.
4. **As fotos contradizem o prompt.** O prompt diz que a vitrine não tem função suspensa, mas a foto `professora--professor-ferramentas--computador.png` mostra "Conversa e ferramentas" e "Adaptação" suspensas. Na escola cheia o estado suspenso aparece, e o texto está correto. Vale acertar a descrição para a próxima rodada.

Arquivos relevantes:
- tasks/prd-agentes/7_task.md
- tools/guardas/suspensao-sem-autor.ts
- apps/web/src/areas/aluno/tutor.ts
- apps/web/src/areas/professor/artefatos/entregas.ts
- apps/web/src/areas/coordenacao/painel/Painel.tsx

## frontend-reviewer · 1ª rodada · APROVADO · 2026-12-17 17:41:19 · `tasks/prd-agentes/7_task.md`

VEREDITO: APROVADO

Tela vista: sim (26 fotos lidas, cheia e vazia: Time do Assistente, Turmas e Turma de hoje, Ferramentas e Tutor do aluno, a 1366 e a 360 px). A foto da Turma de hoje e a do Tutor do aluno não mostram a função suspensa, porque a vitrine fotografa o estado normal. A pausa do Tutor e o selo da Turma de hoje foram conferidos pelo código e pelos testes, não pela foto.

Estados: ok. A tarefa só troca texto, então carregando, vazio, erro e com dado seguem como estavam. Os vazios da foto convidam: "Nenhuma atividade para pedir ajuda agora… Quando houver uma, ela aparece aqui" e "O que o Assistente de ensino faz por você… PEDIR AO ASSISTENTE". Em Ferramentas, o aviso de falha na leitura do time ("Se uma ferramenta estiver suspensa nesta escola…") mantém os cartões abertos e o botão "Tentar de novo".

Acessibilidade: ok. O aviso da pausa do Tutor tem `role="status"` (`apps/web/src/areas/aluno/Tutor.tsx:57`). O selo é texto, não só cor. Nada depende de hover.

Chromebook fraco: não se aplica. A tarefa não muda lista, imagem nem consulta. Os 22 arquivos de unidade da tarefa passam (709 testes, incluindo a guarda).

Celular: ok a 360 px nas fotos lidas, sem rolagem lateral nem texto cortado.
- Os avisos de suspensão em Ferramentas e na Esperando você quebram em várias linhas sem sair do bloco.
- O selo "SUSPENSA NESTA ESCOLA" quebra em duas linhas dentro do cartão, sem cortar.
- O botão "REJEITAR…" da versão adaptada é de ação principal e tem altura de 44 px ou mais.

Ação oficial protegida: sim. O aviso da Esperando você diz o que está decidido ("a versão adaptada só pode ser rejeitada") e o botão de aprovar não aparece. A tarefa não mexe em nenhum fluxo de aprovação.

Português e linguagem: o texto novo está em português do Brasil, sem id nem termo técnico, e nenhum texto de tela em `apps/web/src` atribui a suspensão à coordenação (busca feita no código). Os avisos dizem o que parou e o que ainda se pode fazer, e mantêm o caminho de quem fala com quem: "Fale com a coordenação…" para o professor e "chame quem dá a aula" para o aluno. O aluno ainda lê o ponto de parada (regra 70, item 4b).

Bloqueantes: nenhum.

Recomendações:
1. **Ferramentas rola a 1366 × 768 (824 px) com duas funções suspensas.** Na foto `.processo/vitrine/professora--professor-ferramentas--computador.png`, dois avisos no alto e o selo quebrado em duas linhas fazem a página rolar uns 56 px. `docs/interface.md:226-228` diz que "a 1366 × 768 o catálogo não rola", e o e2e (`e2e/professor-ferramentas.spec.ts:94`) só mede sem suspensão. Não reprovei por três motivos: o texto novo é mais curto que o antigo, então a tarefa não piorou nada; com uma função suspensa só, as contas da foto indicam que cabe; e `docs/interface.md` não promete a medida nesse estado. Corrija o documento ("sem duas suspensões ao mesmo tempo") ou meça esse caso no e2e. Se a validação ler o documento ao pé da letra, a tela vai cair nele.
2. **A foto de Ferramentas mostra funções suspensas, e o prompt dizia que a vitrine não suspende nada.** Pode ser resto de um e2e que suspendeu pela API e não restaurou (`suspenderFuncaoPelaTurmma`). Vale limpar para a próxima rodada de fotos.
3. **A pausa do Tutor mistura "pausado" e "suspenso".** O título diz "O Tutor está pausado na sua escola." e o texto diz "O Tutor está suspenso nesta escola por enquanto." (`apps/web/src/areas/aluno/tutor.ts:77`). Uma palavra só deixaria a mensagem mais clara para o aluno.
4. **O rótulo "FERRAMEN…" está truncado na barra de baixo do celular** (todas as fotos de professora a 360 px). É anterior a esta tarefa e fora do escopo dela, mas aparece em toda tela do professor.

## revisor-geral · 1ª rodada · REPROVADO · 2026-12-17 17:41:28 · `tasks/prd-agentes/7_task.md`

VEREDITO: REPROVADO
Escopo: incompleto
Aderência à Tech Spec: ok. As divergências (guarda mais larga, `ehTeste` exportado, `quemRetoma` no Painel, docblocks a mais, e2e em `aluno-fluxo` e `professor-conversa`) estão no `techspec.md` §5, "Ao implementar a 7.0", e no `cenarios.md` §2. O Painel veio para a 7.0 pela tabela de recomendações da 5.0 (`5_task.md:312`), então não invade tarefa futura.
Portão local: carimbo válido (typecheck, lint, segredo, dependências, unidade, alvo)

Bloqueantes:

1. **Subtarefa 7.2 ficou pela metade.** O objetivo é que os docblocks que atribuem a suspensão a quem não a fez "passem a dizer a verdade". A própria tarefa tratou "a escola suspendeu" como o mesmo defeito: corrigiu essa forma em `ciclo-de-execucao.ts`, `CaixaDoAssistente.tsx:32`, `ferramentas.ts:51`, `api/time.ts:27`, `aprovar.ts:403` e `errors.ts:29`. A Autoconferência (pergunta 7) diz que tudo foi corrigido, mas os docblocks abaixo, dentro do escopo da 7.2, ainda dizem que a escola suspende. Isso é falso quando quem suspendeu foi a Turmma. Dois estão em arquivos que a tarefa editou:
   - `apps/web/src/areas/professor/comum/avisos.tsx:18`: "A função suspensa pela escola". Fica logo abaixo do docblock corrigido.
   - `apps/web/src/areas/professor/assistente/CaixaDoAssistente.tsx:41`: "a função suspensa pela escola desliga o atalho". A tarefa corrigiu a linha 32 do mesmo arquivo e deixou esta.
   - `apps/web/src/areas/professor/assistente/AtalhosDeFerramenta.tsx:14`: "suspensa pela escola".
   - `apps/web/src/areas/professor/ferramentas/CartaoDeFerramenta.tsx:42`: "a função suspensa pela escola".
   - `packages/shared/src/time/funcoes.ts:26`: "pode ser suspensa pela escola".
   - `packages/core/src/ia/llm-gateway.ts:298` ("confere se a escola suspendeu a função") e `:351` ("Função suspensa pela escola não executa nada"). É o docblock do ponto que confere as duas origens, em `packages/core/src/ia/`, pasta que a 7.2 cita pelo nome.

   **Correção exigida:** reescrever cada um como os já corrigidos ("suspensa na escola", "pela coordenação ou pela Turmma"). Depois, refazer na Autoconferência a busca da 7.4 incluindo `escola suspend|suspens[ao]s? pela escola` em `apps/web/src`, `packages/shared/src` e `packages/core/src/ia`, com cada ocorrência trocada ou justificada. A mudança é só de comentário, então não precisa de bloco de mutação novo. O carimbo terá de ser refeito, porque a árvore muda.

Recomendações:
- `apps/api/src/tutor/tutor.service.ts:71` ("Função suspensa pela escola"): fica fora dos caminhos da 7.2, mas o §9 da techspec, em "Textos desmentidos", cita docblocks da API. Vale corrigir junto ou registrar o destino.
- Alguns títulos de caso ainda dizem "suspensa pela escola": `Ferramentas.test.tsx:117`, `Home.test.tsx:306`, `Conversa.test.tsx:179`, `CartaoDeFerramenta.test.tsx:135`, `ciclo-de-execucao.test.ts:158`, `ferramentas.test.ts:42`. A guarda não lê teste, mas o nome do caso descreve a regra errada. Pode trocar se nenhum bloco de mutação de outra tarefa cita esses títulos.
- A pausa do aluno (`apps/web/src/areas/aluno/tutor.ts:77`) mistura "O Tutor está pausado na sua escola." no título com "O Tutor está suspenso nesta escola" no texto. Repete a ideia com dois verbos e dois "escola" diferentes. Fica para o `frontend-reviewer` avaliar se o título deve mudar.
- A guarda (`tools/guardas/suspensao-sem-autor.ts`) proíbe a atribuição também nas telas da coordenação (`areas/coordenacao`), onde dizer "a coordenação suspendeu" seria verdade. Está coerente com o §9 ("Guarda em `apps/web/src`"), mas o docblock da guarda poderia dizer isso de forma explícita, para ninguém abrir exceção por engano depois.

Arquivos citados:
- tasks/prd-agentes/7_task.md
- apps/web/src/areas/professor/comum/avisos.tsx
- apps/web/src/areas/professor/assistente/CaixaDoAssistente.tsx
- apps/web/src/areas/professor/assistente/AtalhosDeFerramenta.tsx
- apps/web/src/areas/professor/ferramentas/CartaoDeFerramenta.tsx
- packages/shared/src/time/funcoes.ts
- packages/core/src/ia/llm-gateway.ts
- apps/api/src/tutor/tutor.service.ts

## test-engineer · 1ª rodada · APROVADO · 2026-12-17 17:41:44 · `tasks/prd-agentes/7_task.md`

VEREDITO: APROVADO

**Cenários exigidos (7.0; RF11 e RF12 do `cenarios.md`, §2)**
- **Caminho feliz:** com uma função suspensa, o professor e o aluno leem "suspensa nesta escola". Isso vale para:
  - o selo em `Time`, `TurmaHoje` e `Ferramentas`;
  - os avisos de `avisos.tsx`, `aprovar.ts`, `corrigir-de-novo.ts` e `entregas.ts`;
  - a pausa do Tutor.
- **As duas origens:** coordenação e Turmma, uma de cada vez, com a API de verdade. O aluno e a professora leem o mesmo.
- **O caminho de quem fala com quem continua:** "chame quem dá a aula", "Fale com a coordenação para saber quando volta".
- **A guarda:**
  - acusa as onze frases que havia antes, no caminho real;
  - acusa cada contorno: maiúscula, plural, sem acento, soma, template, parênteses, JSX em várias linhas, fragmento, entidade, forma decomposta, até três palavras no meio;
  - deixa passar o vizinho legítimo e o comentário;
  - deixa os testes de fora pelo caminho, e não pelo nome;
  - reprova quando o alvo some, sem lançar;
  - passa no repositório de verdade, com mais de 300 arquivos lidos.
- **Painel:** `quemRetoma` nas quatro combinações (só escola, só Turmma, as duas, e singular ou plural).
- **Fora do escopo, com razão:** permissão e isolamento (não há rota, repository nem tabela nova) e concorrência (só texto de tela e uma guarda estática).

**Cobertos**
- **Guarda:** `tools/guardas/suspensao-sem-autor.test.ts` cobre cada linha da tabela que fala da guarda. Conferi as quatro fixtures em `tools/guardas/__fixtures__/suspensao-sem-autor/`. As onze frases batem com as ocorrências listadas no "Contexto" da tarefa, e `ENTIDADE_NO_JSX` tem `&ccedil;` e `&atilde;`, então cada um dos dois blocos de entidade fica vermelho sozinho.
- **Textos de tela:**
  - `apps/web/src/areas/aluno/tutor.test.ts:93` confere o texto exato e o `not.toMatch(/coordena|turmma/i)`;
  - `apps/web/src/areas/professor/comum/avisos.test.ts` tem um caso por texto e o caso do caminho de quem fala com quem;
  - `entregas.test.ts:146-147`;
  - `AtividadesDaTurma.test.tsx:584`.
- **Selo:**
  - `Time.test.tsx:149` confere o positivo na função suspensa e a ausência na outra;
  - `TurmaHoje.test.tsx:357` confere a suspensa e cada ativa;
  - `Ferramentas.test.tsx` cobre `seloDe` e o aviso de quando a leitura do time falha.
- **Painel:** `Painel.test.tsx:245`, `:263`, `:274` e `:296` cobrem cada ramo de `quemRetoma`, o `> 1`, o `!== null` e o `.length > 0`.
- **e2e:** `e2e/aluno-fluxo.spec.ts:539-574` e `e2e/professor-conversa.spec.ts:636-663` rodam as duas origens com a API de verdade. A negação vem depois do positivo e é feita sobre o elemento certo.
- **Mutações:** todas as 91 citam testes que existem com esse nome, e `mutacoes.ts --faltando` diz "Nenhuma linha nova de produção com condição fica sem bloco".
- **Rodada:** rodei 12 arquivos de unidade, com 539 casos, e todos passaram. Não há `.skip`, nem mock que esconda a regra, nem chamada de IA.

**Bloqueantes:** nenhum.

**Recomendações**
1. **Linha que falta na tabela:** `tasks/prd-agentes/7_task.md`, "Testes que provam a regra", não tem linha para o `quemRetoma` do Painel. O `cenarios.md:72` o exige, e as mutações já citam os casos de `Painel.test.tsx`. Falta só a linha, com a coluna "Caso" preenchida.
2. **Dois blocos ficam vermelhos por exceção, e não pela asserção do caso que citam.** Retirado o termo, a guarda acessa campo de `undefined` e lança `TypeError` em todo nó:
   - `7_task.md:566-571`: tira o `ts.isBinaryExpression(no) &&`;
   - `7_task.md:622-627`: troca por `atribui(texto as string)`.

   Não bloqueia: o termo é um estreitamento de tipo, e o único jeito de ele falhar é a queda, que a guarda acusaria do mesmo jeito. Mas o texto "conferi o vermelho pela asserção" não vale para esses dois. Escreva isso no documento, ou cite o caso que fica vermelho pela asserção (`o repositório de verdade`).
3. **O comentário contradiz o prazo:** `e2e/aluno-fluxo.spec.ts:547` declara `test.setTimeout(180_000)`, e o comentário em `:537` e `:556` fala do "caso de 15 s". As duas coisas são verdade: 15 s é a metade dos 30 s com que o portão mede um caso novo, e 180 s vale a partir da tarefa seguinte. Quem lê vê duas medidas. Diga isso no comentário.
4. **A Turmma "em todas" fica fora dos e2e.** O motivo está escrito na `techspec.md` §5, 5.0 (g): ela alcançaria as escolas dos outros specs que rodam no mesmo banco, e é provada na integração. A rede devolve o mesmo `suspensa: true` nas duas formas, então a tela não pode diferir. Basta citar esse motivo na coluna "O que distingue" das duas linhas de e2e da 7.0.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-17 18:02:17 · `tasks/prd-agentes/7_task.md`

VEREDITO: APROVADO

Escopo: respeitado

Aderência à Tech Spec: ok. Os pontos novos desta rodada entraram em `tasks/prd-agentes/techspec.md` ("Ao implementar a 7.0", item f), em `docs/interface.md:2868` e em `docs/aia/tutor.md:495`: a pausa do Tutor com uma palavra só e os comentários que agora dizem "na escola, pela coordenação ou pela Turmma".

Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)

Bloqueantes: nenhum.

Todas as correções da rodada 1 foram feitas:
- **Item 1:** os sete comentários foram reescritos: `avisos.tsx:18`, `CaixaDoAssistente.tsx:41`, `AtalhosDeFerramenta.tsx:14`, `CartaoDeFerramenta.tsx:42`, `funcoes.ts:26`, `llm-gateway.ts:298` e `llm-gateway.ts:351`. Também foi corrigido um oitavo, em `aluno/tutor.ts:201`. Repeti a busca `escola suspend|suspens[ao]s? pela escola` em `apps/web/src`, `packages/shared/src` e `packages/core/src/ia`. Fora dos testes, não sobrou nenhuma ocorrência. A Autoconferência, pergunta 7, registra a busca.
- **Item 2:** o comentário de `tutor.service.ts:71` foi corrigido.
- **Item 3:** o título e o texto da pausa do Tutor usam agora só "suspenso" (`tutor.ts:77`). Acompanharam a troca o `tutor.test.ts`, os dois e2e, a nota do `docs/interface.md`, a AIA do Tutor e um bloco de mutação novo para o título.
- **Itens 4 a 7:** a linha do `quemRetoma` entrou na tabela de testes; os dois blocos que ficam vermelhos por exceção estão declarados como tal; o comentário dos 15 s e dos 180 s foi explicado em `aluno-fluxo.spec.ts:225`; o docblock da guarda agora diz que ela vale também nas telas da coordenação.
- A lista de subagentes obrigatórios foi completada, e a tabela "Recomendações sem aplicar" foi copiada para o documento, com destino em `TODO.md`.

Nas fotos de Ferramentas e da Turma de hoje (`.processo/vitrine/`), o selo diz "Suspensa nesta escola" e os avisos não dizem quem suspendeu.

Recomendações:
- `packages/core/src/ia/llm-gateway.test.ts:725`: o título do `describe` ainda diz "função suspensa pela escola não executa (D60)". Não está na lista de títulos de caso que a linha do `TODO.md` (seção "Da agentes, tarefa 7.0") manda trocar depois. Vale acrescentá-lo a essa linha para a troca sair junto com as demais.

## frontend-reviewer · 2ª rodada · APROVADO · 2026-12-17 18:02:33 · `tasks/prd-agentes/7_task.md`

VEREDITO: APROVADO
Tela vista: sim (22 fotos lidas, cheia e vazia). Li as do Tutor do aluno, do Assistente, da Turma de hoje e das Ferramentas, em computador e celular. As outras fotos da pasta não mudaram nesta rodada.
Estados: ok. Carregando e erro não aparecem na vitrine; pelo código, esta rodada só mexeu em texto e comentário. A pausa do Tutor suspenso é aviso que explica, não erro, e o título agora é "O Tutor está suspenso.". A foto está no estado normal do Tutor, e a pausa fica por conta do teste de unidade e dos e2e. Os estados vazios convidam: "Nenhuma atividade para pedir ajuda agora", "Nenhum sinal desta turma ainda" e o cartão "O que o Assistente de ensino faz por você" com os botões "Pedir ao Assistente" e "Ver as ferramentas".
Acessibilidade: sem mudança de estrutura. O aviso continua um bloco de texto sem alerta, e o botão de retomar não existe para o aluno.
Chromebook fraco: sem impacto. A rodada só troca strings e comentários.
Celular: nas fotos a 360 px não há rolagem horizontal nem texto cortado. Os alvos principais da Tutor, Assistente e Ferramentas ficam acima de 44 px. O truncamento "FERRAMEN…" na barra de baixo é anterior à tarefa e já está no `TODO.md`.
Ação oficial protegida: sim. A rodada não toca em aprovação nem em publicação. O Aprovar da adaptação suspensa continua escondido e só sobra o Rejeitar, com o aviso à vista.
Bloqueantes: nenhum. As correções exigidas na rodada 1 eram nenhuma, e a rodada de correção aplicou as recomendações.

- **Pausa do Tutor:** `apps/web/src/areas/aluno/tutor.ts:77` usa "suspenso" no título e no texto. O teste em `tutor.test.ts` e os e2e `aluno-tutor.spec.ts` e `aluno-fluxo.spec.ts` acompanham. A busca por "pausado na sua escola" em `apps`, `e2e`, `docs` e `packages` não achou mais nada.
- **Docblocks:** o diff cobre `avisos.tsx`, `CaixaDoAssistente.tsx`, `AtalhosDeFerramenta.tsx`, `CartaoDeFerramenta.tsx`, `funcoes.ts`, `llm-gateway.ts` e `tutor.service.ts`. A atribuição da suspensão foi corrigida só em comentários, e nenhum texto de tela mudou além do `tutor.ts`.
- **Conferência que não consegui rodar:** o vitest de `tutor.test.ts` não carregou aqui, porque `@educa/shared` não está compilado no meu ambiente. É falha de ambiente, não do código. Li o diff do teste e ele bate com o texto novo.

Recomendações:
- `/professor/ferramentas` rola a 1366 × 768 (824 px) com duas funções suspensas, e não mudou nesta rodada. O PRD não promete que a tela cabe em 768 px. O `docs/interface.md` diz que o catálogo não rola; o `TODO.md` já registra a decisão pendente.
- O "FERRAMEN…" truncado na barra de baixo é anterior à tarefa, e o `TODO.md` já o registra.
- A fala "As discursivas de … estão corrigidas" (`entregas.ts:62`) pode ser lida como se a IA tivesse corrigido (D55). O `TODO.md` já a registra como uma tarefa só com a 6.0.

## test-engineer · 2ª rodada · APROVADO · 2026-12-17 18:02:45 · `tasks/prd-agentes/7_task.md`

VEREDITO: APROVADO

Cenários exigidos (rodada 2, só o que mudou desde a rodada 1):
- O título novo da pausa do Tutor ("O Tutor está suspenso.") e o texto novo ("Ele está suspenso nesta escola por enquanto…") têm teste que falha se mudarem. A regra de não dizer quem suspendeu continua provada.
- A tabela "Testes que provam a regra" tem agora uma linha para o `quemRetoma` do Painel, com cada caso citado pelo nome. Isso atende o item 4 da ordem.
- Os dois blocos de mutação que ficam vermelhos por exceção agora estão descritos assim no documento. Isso atende o item 5.
- O comentário do e2e explica por que aparecem 15 s e 180 s. Isso atende o item 6.
- Os outros itens da ordem (1, 2, 7) mudam só docblocks, sem cláusula de código, e não exigem bloco de mutação.

Cobertos:
- **Título da pausa:** `apps/web/src/areas/aluno/tutor.test.ts:95` confere o título com `toBe` (antes só o texto era conferido), e a linha 96 confere o texto. O bloco novo em "Mutações" volta o título para "pausado na sua escola" e quebra a asserção da linha 95. O bloco antigo, que põe "A coordenação pausou o Tutor" no texto, quebra a da linha 96. Os dois falham pela asserção, não por exceção. A negação `not.toMatch(/coordena|turmma/i)`, sobre título mais texto, ficou como estava.
- **e2e:** `e2e/aluno-tutor.spec.ts:414-415` e `e2e/aluno-fluxo.spec.ts:247-248` conferem o título e o texto separados. No caso das duas origens com a API de verdade, a negação da autoria continua sobre o elemento `[data-pausa-do-tutor]`. Nenhum teste, e2e ou documento usa mais "pausado na sua escola". Só sobra a linha removida do bloco de mutação, o que é o esperado.
- **Linha do `quemRetoma`:** os quatro casos que ela cita existem em `apps/web/src/areas/coordenacao/painel/Painel.test.tsx`, nas linhas 245, 263, 274 e 296, e já eram citados pelos blocos de mutação aprovados na rodada 1.
- **Exceção nos dois blocos:** a pergunta 1 da Autoconferência e o texto de "Mutações" agora dizem que os blocos `ts.isBinaryExpression(no) &&` e `texto === undefined ? null :` ficam vermelhos por `TypeError`. É o que acontece, e os termos são estreitamentos de tipo que o compilador exige.
- **Docblocks** de `avisos.tsx`, `CaixaDoAssistente.tsx`, `AtalhosDeFerramenta.tsx`, `CartaoDeFerramenta.tsx`, `funcoes.ts`, `llm-gateway.ts` (dois trechos), `tutor.service.ts`, `aluno/tutor.ts` e da guarda `suspensao-sem-autor.ts`: só comentário, como a ordem previa.
- **Execução:** `npx vitest run` de `tutor.test.ts`, `Painel.test.tsx` e `suspensao-sem-autor.test.ts` deu verde, com 4 arquivos e 174 testes.
- Concorrência e IA: a tarefa não tem operação concorrente nem chamada a provedor (só texto de tela e uma guarda estática). Nenhum `.skip` nem teste comentado no diff.

Bloqueantes: nenhum.

Recomendações:
- No caso do Tutor suspenso, o e2e confere o título com `toContainText('O Tutor está suspenso.')`, que é trecho, não texto exato. Se o título voltar a ser "O Tutor está pausado na sua escola." com a mesma pausa, quem pega é o teste de unidade (`tutor.test.ts:95`), não o e2e. Basta assim. Se o e2e tiver de provar o título sozinho, ele pode localizar o elemento do título e usar `toHaveText` exato.

Arquivos citados:
- apps/web/src/areas/aluno/tutor.test.ts
- apps/web/src/areas/aluno/tutor.ts
- apps/web/src/areas/coordenacao/painel/Painel.test.tsx
- e2e/aluno-fluxo.spec.ts
- e2e/aluno-tutor.spec.ts
- tasks/prd-agentes/7_task.md

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-17 18:03:04 · `tasks/prd-agentes/7_task.md`

VEREDITO: APROVADO
Caminhos de escrita em Nota: nenhum novo nesta rodada. Desde a rodada 1 o diff só mexe em comentários, no texto da pausa do Tutor e nos testes e documentos desse texto. Os caminhos auditados na 1ª rodada continuam como estavam. Todos com autor humano? sim
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok. A foto `professora--professor-time-assistente--computador.png` mostra "Aprovada por Professora Sintética Helena … · 17/12, 07h31" na correção de objetiva, e a adaptação continua esperando a professora.
Supervisão do tutor: ok. O aviso "Quem dá a aula acompanha como você usa o Tutor." aparece em `aluno--aluno-tutor--computador.png` e em `vazia--aluno--aluno-tutor--celular.png`, e nada nesta rodada toca no servidor do Tutor. A mudança em `apps/api/src/tutor/tutor.service.ts:71` é só de comentário.
Autonomia declarada e visível: sim. "O que cada função faz sozinha, e o que espera você" aparece em Time, e "O que o Tutor faz sozinho, e o que você vê aqui" na Turma de hoje.

Bloqueantes: nenhum.

**Correções da rodada 1, conferidas:**
- **Minha recomendação da pausa do Tutor foi aplicada.** O título agora é "O Tutor está suspenso." e o texto "Ele está suspenso nesta escola por enquanto…" (`apps/web/src/areas/aluno/tutor.ts:77`). Fica uma palavra só, sem dizer quem suspendeu, e o ponto de parada está claro (regra 70, item 4b). Acompanharam a mudança:
  - o teste `tutor.test.ts:95-96`;
  - os dois e2e (`aluno-tutor.spec.ts:414-415` e `aluno-fluxo.spec.ts:247-248`);
  - `docs/interface.md:2868` e `docs/aia/tutor.md:495`;
  - um bloco de mutação novo que devolve "pausado".
- **Itens 1, 2 e 7 da ordem (comentários):** o grep `escola suspend|suspens[ao]s? pela escola|pausado na sua escola` não acha mais nada fora dos testes em `apps/web/src`, `packages/shared/src`, `packages/core/src/ia`, `apps/api/src/tutor`, `e2e` e nos dois documentos. O comentário da guarda agora diz que ela vale também em `areas/coordenacao`, o que fecha o caminho para uma exceção da coordenação.
- **Itens 4, 5 e 6:** são de documento e comentário e não mudam nenhuma regra minha. Estão feitos.
- Rodei `tutor.test.ts` e `suspensao-sem-autor.test.ts`: 3 arquivos, 133 casos, todos verdes.

**Fotos:**
- Ferramentas, nos arquivos `professora--professor-ferramentas--computador.png` e `--celular.png`: os avisos dizem "suspensa nesta escola" e não dizem quem suspendeu. O cartão da Rubrica diz "A correção é sua.", e nenhuma tela traz nota, conceito ou sugestão de nota (D55).
- As fotos da escola vazia não mostram nada que puxe o uso nem que dificulte sair.

Recomendações:
- Continua aberta a minha recomendação da rodada 1 sobre `apps/web/src/areas/professor/artefatos/entregas.ts:62`. A fala "As discursivas de … estão corrigidas" sai no balão com o selo IA e pode ser lida como se a IA tivesse corrigido (D55). Ela foi para o `TODO.md` na seção "Da agentes, tarefa 7.0", junto com a mesma recomendação da 6.0. Aceito o encaminhamento por ser texto de outra tarefa, mas vale tratar antes da fatia do piloto, porque é a única frase da tela que encosta em D55.
