# Achados das revisões — `tasks/prd-correcao-e-atencao/10_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-02 07:14:48 · `tasks/prd-correcao-e-atencao/10_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma. A tarefa 10.0 não cria migration nem schema, e nenhum arquivo em `apps/api` ou `packages` foi alterado.

Queries verificadas: nenhuma query nova no servidor. No cliente, verifiquei as duas chamadas novas, em `apps/web/src/areas/professor/atividades/api/gabarito.ts`:
- `GET` e `POST /v1/atividades-aplicadas/:id/gabarito`: o pedido leva só o id no caminho e `{ questao, alternativa }`. O contrato é `corrigirGabaritoRequestSchema = z.strictObject(...)`, em `packages/shared/src/atividade/gabarito.ts:16`. Por ser estrito, ele rejeita `escolaId`, `anoLetivoId` e `turmaId` no corpo.
- Nenhum `escolaId` sai do corpo ou da query string em `CorrigirGabarito.tsx`, `Aprovar.tsx`, `AtividadesDaTurma.tsx`, `aprovar.ts` ou `corrigir-de-novo.ts`.
- `textoDasOutrasTurmas` (`aprovar.ts`) mostra das outras turmas só a contagem de contestações abertas por turma, sem aluno, questão nem alternativa. O nome que aparece é o da turma onde a mesma atividade foi aplicada, e essa turma é da mesma escola.

Teste de isolamento: não se aplica a esta tarefa, que só mexe na tela. O escopo do endpoint usado aqui é da tarefa 6.0 e tem teste de isolamento no servidor, em `apps/api/src/atividade/correcao/recorrecao.int.test.ts:668`. Ele lê o gabarito com ids de outra escola, com a escola trocada e com o ano letivo trocado.

Bloqueantes: nenhum

Recomendações:
- `e2e/support/assistente.ts`: a rota `corrigirGabarito` do mock aceita qualquer corpo pelo cast `corpo as { questao; alternativa }`. Se ela validasse com `corrigirGabaritoRequestSchema`, o e2e acusaria o dia em que a tela passasse a mandar um campo a mais, como `escolaId`, no corpo.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-02 07:15:12 · `tasks/prd-correcao-e-atencao/10_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta tarefa. A 10.0 só mexe na tela. O que ela grava é a correção do gabarito, feita pelo professor (`POST …/gabarito`), e o pedido "Corrigir de novo" (`POST …/encerrar`). Nenhum dos dois cria resultado que valha: o lote recorrigido nasce pendente, e isso foi provado no servidor pela 6.0. Todos com autor humano? sim.

Decisão autônoma sobre aluno: ausente. Quem troca o gabarito é a professora, que escolhe a alternativa e confirma. Nenhuma IA entra nessa ação. Dar como aceitas as contestações que marcaram a alternativa escolhida é consequência da escolha dela. Isso o diálogo diz antes de confirmar e o resultado repete depois (`apps/web/src/areas/professor/atividades/aprovar.ts:402-423`).

Aprovação registrada: ok.
- **O lote recorrigido espera a professora.** As fotos depois de confirmar (`…alertdialog-role-button-name-Corrigir-o-gabarito--computador-1.png` e `-2.png`) mostram "Esperando você", "O resultado anterior vale até você aprovar.", "0 de 1 destaque aberto" e "Aprovar 1 correção" desligado (`Aprovar.tsx:113`, `aprovar.ts:494`).
- **Os destaques valem para o lote em que foram abertos (D56).** Recorrigido o gabarito, o lote é outro, e o destaque volta fechado até ser aberto de novo (`Aprovar.tsx:135-146`). Isso é provado por `Aprovar.test.tsx` ("o destaque aberto no lote de antes volta a fechado") e por `e2e/professor-gabarito.spec.ts:183-186`.
- **Rejeitar continua possível, com justificativa.** O aviso agora só aponta o caminho do gabarito (`aprovar.ts:347`).
- **Lote já aprovado.** Atividades da turma diz que o lote aprovado no gabarito de antes "é ela que os alunos veem" até a nova aprovação (`AtividadesDaTurma.tsx:280-283`). "Corrigir de novo" não tem confirmação, mas é aceitável: o lote que ele gera nasce pendente.
- **A pendência da 6.0 sobre `ja_no_gabarito` foi resolvida.** A tela relê o gabarito depois do `POST` e diz "o resultado aprovado já está neste gabarito", em vez de anunciar um lote novo que não existe (`aprovar.ts:439-444`).

Supervisão do tutor: não se aplica, a tarefa não toca o tutor.

Autonomia declarada e visível: sim, e nada muda aqui. O cabeçalho "Assistente · correção de objetiva" com o selo "IA" continua antes e depois da correção, em todas as fotos de `Aprovar`.

O que mais conferi, nas fotos e no código:
- **Sem vocabulário de nota.** Diálogo, quadro "O que mudou no gabarito" e lista de quem mudou falam em "acertos", "antes 3 de 4 · agora 0 de 4" e diagnóstico. O `VOCABULARIO_DE_NOTA` é checado no diálogo e na página (`e2e/professor-gabarito.spec.ts:90,95,212`). Tudo é objetiva; não há discursiva nem redação, então a D55 não entra.
- **Supervisão não é vigilância.** A lista de quem mudou vem recolhida, em ordem de nome e nunca de acerto (`Aprovar.tsx:104`). Das outras turmas, o diálogo mostra só a contagem de contestações, sem aluno, questão nem alternativa (`aprovar.ts:414-419`).
- **Professor.** Nenhuma métrica, ranking ou dado de professor nesta tarefa.
- **Quem corrigiu fica dito.** "Gabarito corrigido: questão 1, de A para B (Professora…, 02/12, 07h12)" responde quem mudou e quando, também para quem já saiu da escola (`aprovar.ts:480`, `AUTOR_QUE_SAIU`).

Bloqueantes: nenhum.

Recomendações:
1. `apps/web/src/areas/professor/atividades/Aprovar.tsx:95`: a frase do `CONFLITO` perdeu "e nada foi aprovado". O texto novo segue `cenarios.md:126`, então não bloqueia. Mas dizer explicitamente que a aprovação não foi registrada é a garantia que o professor espera da regra 70. Vale considerar voltar a frase na spec e na tela.
2. No lote recorrigido que substitui um aprovado, a tela deixa de mostrar a "Validação registrada por … · quando" do lote anterior. Só fica "O resultado anterior vale até você aprovar." Uma linha com quem aprovou o lote que continua valendo reforçaria "quem aprovou, quando" sem sair da tela.
3. O e2e da 10.0 roda contra a API simulada (`e2e/support/assistente.ts:376-414`). O "nasce pendente" é provado só pelos testes da 6.0. Na validação, convém citar os dois juntos ao mostrar essa garantia.

Arquivos auditados:
- `apps/web/src/areas/professor/atividades/CorrigirGabarito.tsx`
- `apps/web/src/areas/professor/atividades/Aprovar.tsx`
- `apps/web/src/areas/professor/atividades/aprovar.ts`
- `apps/web/src/areas/professor/atividades/AtividadesDaTurma.tsx`
- `apps/web/src/areas/professor/atividades/corrigir-de-novo.ts`
- `e2e/professor-gabarito.spec.ts`

## infra-guardian · 1ª rodada · APROVADO · 2026-12-02 07:15:22 · `tasks/prd-correcao-e-atencao/10_task.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum. A tarefa só mexe no frontend do professor (`Aprovar`, o diálogo do gabarito, Atividades da turma) e usa as rotas `GET` e `POST …/gabarito` que vieram da 6.0. Não muda API, worker, fila nem schema.
Rate limit: ok. Nenhuma rota nova no servidor, e as existentes seguem com o limite delas.
Fila e prioridade: ok. Não se aplica nesta tarefa, porque não há job novo.
Concorrência: protegida. O clique duplo em "Corrigir o gabarito" manda um pedido só: o `send` olha a trava em `enviando.current` antes de chamar `mutate`, em `apps/web/src/areas/professor/atividades/CorrigirGabarito.tsx:153-157`. Isso está coberto por "dois cliques mandam um pedido só" em `CorrigirGabarito.test.tsx`. O "Corrigir de novo" continua com a trava `decidindo`, em `corrigir-de-novo.ts`. O lote que mudou entre a leitura e a aprovação já chega como `CONFLITO` da API, e a tela relê o lote.
Índice e paginação: ok. A tarefa não cria query no servidor. A lista de quem mudou é a do lote, limitada a uma turma, e acima de 60 linhas usa `content-visibility`.
Degradação de IA: não se aplica. Nenhuma chamada a modelo.
Migration: não se aplica.
Métrica e alerta: ok. Não há código novo no servidor.
Bloqueantes: nenhum.
Recomendações:
- O `recarregarDepoisDoLote` invalida o prefixo inteiro de `CORRECAO_QUERY_KEY`. Hoje a carga é pequena, porque são poucas leituras por professor. Se outras telas passarem a guardar mais leituras debaixo dessa chave, uma única correção vai fazer o navegador do professor pedir todas de novo. Vale restringir a invalidação à atividade corrigida.
- Ao corrigir, a tela pede a releitura duas vezes, uma do lote e outra do gabarito "de depois". Se o `POST` da 6.0 passar a recorrigir de forma assíncrona, sem esperar o resultado, a leitura de depois deveria esperar a recorreção terminar em vez de ler logo em seguida. Fica registrado para a retro, não muda nada agora.
- Os testes não chamam provedor pago: o e2e usa o `AssistenteApiMock` (`e2e/support/assistente.ts`).

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-02 07:15:30 · `tasks/prd-correcao-e-atencao/10_task.md`

VEREDITO: APROVADO

Esta tarefa (10.0) mexe só na tela. Não cria campo novo, rota nova nem envio externo. O que a tela mostra é o que os contratos da 6.0 e da 5.0 já devolvem, e o professor só recebe dado da própria turma.

Campos pessoais tocados: o nome do aluno e os acertos de antes e de agora, na lista "N alunos mudaram". Vêm de `alunosQueMudaram`, no contrato `recorrecaoDaTelaSchema` (`packages/shared/src/atividade/correcao.ts`), e o professor da turma já via essa lista no lote (D34). O nome de quem corrigiu o gabarito aparece como "Professora Sintética Helena…, 02/12, 07h12", e vira "quem saiu" quando a pessoa deixou a escola. Os nomes das turmas aparecem no diálogo. Nas fotos, isso aparece só para a professora da turma (`…section-aria-label-O-que-mudou-no-gabarito-summary--computador.png`, desenhado em `Aprovar.tsx`, componente `Recorrigido`).

Fora da tabela de dados do docs/lgpd.md: nada. Não há campo nem migration nova. A lista por aluno não vai para o registro da validação, porque o schema estrito recusa.

Autorização por objeto: ok. O cliente manda só o `atividadeAplicadaId` na URL e, no corpo, `{ questao, alternativa }`. Escola, ano e pessoa saem do token (`api/gabarito.ts`). O alcance é da API da 6.0, que já foi auditada. Das turmas onde o professor não tem vínculo, a tela mostra só o nome da turma e quantas contestações estão abertas, sem aluno, questão nem alternativa (`aprovar.ts`, `textoDasOutrasTurmas`).

Logs: limpos. Não há `console`, `localStorage`, `sessionStorage` nem telemetria nos arquivos novos ou alterados. O erro aparece pelo catálogo (`textoDaFalhaNoGabarito` → `errorMessage`) ou pelo aviso de que não sabemos se foi salvo, nunca pelo corpo cru. O aviso de rejeitar o lote pede "Não escreva nome de aluno".

Auditoria: presente. A correção do gabarito e a recorreção ficam registradas na API (6.0). O que foi aberto vale só para o lote em que foi aberto, então o lote recorrigido pede tudo aberto de novo, e isso fica registrado (D56, `Aprovar.tsx`, estado `lidos` por `entregaId`). A tela não cria ação nova que precise de auditoria.

Envio externo: nenhum. Não há IA nesta tarefa.

Seed/fixture: sintético. São "Aluno sintético NN" com UUIDs fixos, "Ana/Bruno/Clara Sintética", "Turma sintética" e o colégio da vitrine (`e2e/professor-gabarito.spec.ts:38`, `e2e/support/assistente.ts`, `Aprovar.test.tsx:49-55`).

Pergunta de fechamento: a resposta à secretaria não muda com esta tarefa, porque ela não guarda nada novo sobre o aluno. O gabarito corrigido e o lote substituído são da 1.0 e da 6.0, e o arquivo do titular já os alcança.

Bloqueantes: nenhum.

Recomendações:
- O diálogo mostra o nome da turma sem vínculo junto da contagem de contestações abertas. O contrato da 6.0 permite e não há dado de aluno. Se um dia a contagem cair a 1 numa turma pequena, vale conferir na retro se o número sozinho já identifica alguém.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-02 07:15:53 · `tasks/prd-correcao-e-atencao/10_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum

As cinco subtarefas foram entregues, e as fotos mostram cada uma delas:
- **10.1:** o botão por questão e o diálogo, com a de agora desligada e "Corrigindo…".
- **10.2:** o quadro "O que mudou no gabarito", com "1 aluno mudou" recolhido e "O resultado anterior vale até você aprovar.".
- **10.3:** o "Corrigir de novo" pelo `gabaritoDesatualizado`.
- **10.4:** os estados e a tabela de erros. A frase do `CONFLITO` é a do `cenarios.md`.
- **10.5:** o e2e e os testes de componente.

Nada da 11.0 entrou. As divergências da tabela da tarefa estão no `techspec.md` §4 e §8 e no `cenarios.md` §4 e §4b. A mudança na `11_task.md` só ajusta o documento à triagem do Arquiteto, sem código. O lote recorrigido continua nascendo pendente, e os destaques abertos valem para o lote em que foram abertos, sem nada ir ao aluno antes da nova aprovação (D56).

Recomendações:
- **`tasks/prd-correcao-e-atencao/techspec.md`, §8:** a 1ª linha das divergências cita o §4 para "o diálogo mostra a questão pelo número e pela habilidade, sem enunciado". Só o `cenarios.md` §4 diz que o enunciado não vem; o §4 da Tech Spec trata apenas do `sem_lote` e do `recorrigida`. Vale uma frase no §8 ("o enunciado não vem; o contrato do `GET …/gabarito` não o traz") para a divergência ficar nos dois documentos.
- **`apps/web/src/areas/professor/atividades/CorrigirGabarito.tsx:193`:** `PropsDaLeitura.questao` repete `GabaritoLidoResponse['questoes'][number]`, quando o alias `QuestaoDoGabarito` (linha 31) já existe.
- **`apps/web/src/areas/professor/atividades/api/gabarito.ts:33`:** a leitura "de depois" fica debaixo de `CORRECAO_QUERY_KEY`. Qualquer `recarregarDepoisDoLote` enquanto o resultado está aberto a relê, e a frase por turma pode mudar diante da professora. Hoje nada dispara isso com o diálogo aberto. Se um dia disparar, vale tirar essa chave do alcance da invalidação.
- **Fotos `…section-aria-label-O-que-mudou-no-gabarito-summary--celular-1.png` e `--computador.png`:** na foto da página inteira, a barra presa de aprovar cobre a lista aberta. Parece efeito da captura, mas a confirmação é do `frontend-reviewer`, assim como o alvo de toque do botão compacto em `Aprovar.tsx:239`.

## frontend-reviewer · 1ª rodada · APROVADO · 2026-12-02 07:16:14 · `tasks/prd-correcao-e-atencao/10_task.md`

VEREDITO: APROVADO

Tela vista: sim (22 fotos lidas, cheia e vazia). O diálogo antes e depois de escolher, o resultado por turma, o lote recorrigido, a lista aberta e Atividades da turma foram vistos a 1366 e a 360 px. "Corrigir de novo" por gabarito desatualizado, carregando e erro foram conferidos só pelo código e pelo e2e. Não rodei testes.

Estados: ok. O diálogo tem carregando, erro com "Tentar de novo" e com dado. O resultado por turma tem carregando e erro próprios. A página de Aprovar mantém os dela. Atividades da turma vazia convida ("Aplicar uma atividade").

Acessibilidade: ok.
- O botão da linha tem nome acessível com o número da questão.
- As alternativas estão em `fieldset` com `legend`, e a de agora vem desligada e dita em texto.
- O foco começa na descrição, vai ao andamento ou à falha e volta a quem abriu.
- O Esc não fecha com o pedido no ar.
- O `summary` tem 44 px, e o e2e roda axe.

Chromebook fraco: ok. É uma leitura a mais por diálogo e não há imagem. A lista acima de 60 alunos usa `content-visibility`. O diálogo tem `max-h` e rola por dentro. O segundo clique não repete o pedido.

Celular: ok. Não há rolagem horizontal nem corte a 360 px. A tabela vira lista, "Cancelar" e "Corrigir o gabarito" têm cerca de 44 px, o botão da linha cerca de 42 px, e nada depende de hover.

Ação oficial protegida: sim. Antes de confirmar aparecem a questão (número e habilidade), o gabarito de agora e o novo, as turmas e as contestações. O botão fica desligado sem escolha, e o lote novo nasce pendente, com os destaques fechados de novo.

Bloqueantes: nenhum.

Recomendações (caminhos a partir de ``):

1. **Enunciado ausente (Arquiteto/Joaquim; a mais importante).** `apps/web/src/areas/professor/atividades/CorrigirGabarito.tsx:278-282`. A professora escolhe entre "A, B, C, D" sem ler a questão nem o texto das alternativas, e o título da atividade também não está no diálogo. A ausência do enunciado está registrada como divergência da triagem, por isso não bloqueia. Vale um caminho para abrir a questão, ou incluir o enunciado no contrato.
2. **"Confira abaixo" não aponta para nada neste diálogo.** `aprovar.ts:487`. O "Gabarito de agora" fica acima da mensagem, e abaixo dela só há os botões. O texto vem da tabela de erros da spec; sugiro "Confira o gabarito de agora, acima, antes de tentar de novo".
3. **Releitura que falha fica silenciosa.** `CorrigirGabarito.tsx:201-202`. Com dado já em memória, o erro da releitura não aparece, e a professora confere um gabarito velho achando que é o atual. O servidor protege a repetição (`GABARITO_JA_E_ESTE`). Vale dizer que não deu para reler e oferecer "Tentar de novo".
4. **Caixa da letra inconsistente na mesma tela.** `Aprovar.tsx:478` e `:486` mostram "a" e "b" na tabela, enquanto o diálogo e o quadro dizem "de A para B" (foto `...--computador-1.png` do diálogo). Usar `letraDoGabarito` na coluna "Gabarito" e em "Marcaram".
5. **Rolagem a 1366 × 768 (997 a 2038 px).** É anterior à spec e está no `TODO.md`, e o PRD não tem requisito de caber. O quadro novo empurra as abas para trás da barra presa na primeira vista do lote recorrigido (foto `professora--professor-aprovar-...--computador.png`). A 360 px a barra e a navegação cobrem parte do quadro até rolar. Levar isso em conta no desenho pendente.
6. **Anúncio das contagens ao leitor de tela.** `CorrigirGabarito.tsx:88`. A região `aria-live` com `empty:hidden` nasce fora da árvore de acessibilidade, e o primeiro anúncio pode se perder. Manter a região presente, sem `display:none`.
7. **Quadro escrito à mão.** `Aprovar.tsx:151` repete o tom `info` do `components/ui/Alert.tsx`, com outro raio e sem glifo. Avaliar na recomposição da área.
8. **Semente da vitrine incoerente.** O lote mostra "3 de 4 acertos" com todas as respostas em branco, e depois da correção cai para "antes 3 de 4 · agora 0 de 4". Corrigir em `tools/vitrine/`, que também não chega ao estado "Corrigir de novo" por gabarito desatualizado.

## test-engineer · 1ª rodada · APROVADO · 2026-12-02 07:16:19 · `tasks/prd-correcao-e-atencao/10_task.md`

VEREDITO: APROVADO

Cenários exigidos:
- **Caminho feliz.** A professora corrige o gabarito de uma questão. A tela mostra o resultado por turma, o recorrigido aparece no alto com a lista de quem mudou, e ela aprova de novo.
- **Casos de borda:**
  - mesma turma com mais de uma aplicação (a original, a adaptada e a segunda chamada), que deve aparecer uma vez só;
  - a segunda chamada ainda aberta, que não se repete na frase do `sem_lote`;
  - autor da correção que saiu da escola;
  - função suspensa (`esperando_a_funcao`);
  - lote decidido entre a correção e a releitura;
  - lote já no gabarito novo (`ja_no_gabarito`);
  - recorrigido sobre um lote aprovado, que é a nota alterada depois de lançada, com 0, 1, 60 e 61 alunos que mudaram;
  - a questão sem habilidade e sem contestação;
  - mais de 5 turmas.
- **Erros:** `GABARITO_JA_E_ESTE`, inclusive quando a releitura falha; prazo esgotado e conexão que cai ("Não sabemos se foi salvo"), inclusive quando a releitura mostra que a correção entrou; erro fora da tabela; `CONFLITO` ao aprovar.
- **Permissão e isolamento:** das outras turmas, a tela mostra só a contagem. A aberta e a sem resposta saem numa frase só, para não dizer se a prova de uma turma sem vínculo está aberta. O alcance em si é da API e foi provado na 6.0 (`gabarito.int.test.ts`).
- **Concorrência:** clique duplo em confirmar; clique duplo no destaque; resposta atrasada do diálogo anterior; abertura do lote de antes que responde depois de o lote mudar (D56).
- **"Corrigir de novo":** aparece só com `gabaritoDesatualizado`; o aviso muda conforme a função segue suspensa ou já voltou.

Cobertos:
- Cada linha da tabela "Testes que provam a regra" tem os seus casos, citados pelo nome. Conferi um a um em `CorrigirGabarito.test.tsx`, `Aprovar.test.tsx` (bloco "o gabarito corrigido (10.0)" e o `CONFLITO`), `AtividadesDaTurma.test.tsx` e `e2e/professor-gabarito.spec.ts` (os 5 casos). Os itens juntados por ponto e vírgula também têm teste cada um:
  - "o alto, sem substituído, aprovado, ninguém mudou, 60 e 61 alunos, sem recorreção";
  - "o botão por questão, a rejeição, o destaque do lote de antes".
- **Mutações:** comparei os blocos com o `git diff`. Toda cláusula nova com condição em `aprovar.ts`, `Aprovar.tsx`, `AtividadesDaTurma.tsx`, `corrigir-de-novo.ts`, `CorrigirGabarito.tsx` e `api/gabarito.ts` tem bloco, ou está entre os quatro termos sem bloco, com motivo aceitável. Três cláusulas sem bloco próprio são provadas pelas asserções:
  - a deduplicação por `turmaId` em `nomesDasTurmasDoGabarito`: a 7A aparece uma vez, linha 128;
  - o filtro `continuam`: as contagens de 1, 2 e 3 abertas, linhas 152 a 160;
  - o `onSettled` que libera o envio: "confirmar de novo manda outro pedido", linhas 440 e 441.
- **Concorrência de verdade:** os dois cliques saem dentro do mesmo `act` (`CorrigirGabarito.test.tsx:251-254`), antes de a tela redesenhar. Quem segura o segundo é a trava `enviando` (`useRef`), e a mutação dela foi vermelha. A resposta atrasada é segurada por promessa (`presa`, `gate`), sem depender de tempo da máquina.
- **Sem `.skip`, `.only` ou teste comentado** nos quatro arquivos de teste. Não há IA no caminho. A rede falsa (`fakeNetwork`) e a API simulada do e2e não escondem a regra da tela: o comportamento do servidor é provado na 6.0.
- `npx vitest run` nos três arquivos de componente: 132 casos verdes.

Bloqueantes: nenhum.

Recomendações:
1. `e2e/professor-gabarito.spec.ts:152` ("o fluxo inteiro") não roda o axe. A tabela diz "com axe" para a linha, mas o axe só está no primeiro caso e no da lista de 70. Ficam sem axe:
   - o diálogo depois de confirmar (o foco num `div` com `tabIndex={-1}` e a lista "Resultado por turma");
   - o recorrigido pendente com o `details` fechado e "O resultado anterior vale até você aprovar.".

   Vale pôr um `seriousViolations` depois da linha 171 e outro depois da linha 181.
2. **Dois alunos com o mesmo nome na lista de quem mudou:** nenhum teste. A ordem tem desempate por `alunoId` (`outrasEmOrdemDeNome`) e a chave do `li` é o `alunoId`. Um caso com dois nomes iguais em `Aprovar.test.tsx` deixaria isso provado.
3. **Ajustes sem teste**, que não são condição, por isso não acusam como cláusula sem bloco:
   - `gcTime: 0` em `apps/web/src/areas/professor/atividades/api/gabarito.ts:16`: o diálogo reaberto não mostra a leitura velha. Um caso que reabre o diálogo e confere que ele começa em "Carregando o gabarito…" provaria.
   - `key={dados.entrega.id}` em `Recorrigido` (`Aprovar.tsx:223`): o `details` volta fechado quando o lote muda.
   - `cancelRefetch: false` nos dois "Tentar de novo".
4. O caso de `Aprovar.test.tsx` "a turma cujo lote foi decidido entre a correção e a leitura" só cobre `rejeitada`. O `estadoDoLote: null` numa aplicação `recorrigida` cai no mesmo "a correção mudou de novo" e merece uma linha no mesmo caso.

Arquivos auditados:
- tasks/prd-correcao-e-atencao/10_task.md
- apps/web/src/areas/professor/atividades/CorrigirGabarito.tsx
- apps/web/src/areas/professor/atividades/CorrigirGabarito.test.tsx
- apps/web/src/areas/professor/atividades/Aprovar.tsx
- apps/web/src/areas/professor/atividades/Aprovar.test.tsx
- apps/web/src/areas/professor/atividades/AtividadesDaTurma.test.tsx
- apps/web/src/areas/professor/atividades/aprovar.ts
- apps/web/src/areas/professor/atividades/api/gabarito.ts
- e2e/professor-gabarito.spec.ts
- e2e/support/assistente.ts

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-02 07:54:50 · `tasks/prd-correcao-e-atencao/10_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum novo nesta rodada. O diff só traz testes, o mock do e2e, o atributo `aria-live` do diálogo e os documentos. O recorrigido continua nascendo pendente e só passa a valer depois que a professora aprova. Todos com autor humano? sim.

Decisão autônoma sobre aluno: ausente.

Aprovação registrada: ok.
- O e2e "o fluxo inteiro" agora prova que, depois de corrigir o gabarito, o lote novo volta a pedir aprovação: o destaque volta fechado, "Aprovar" fica desligado e o pedido `aprovar-lote` continua sendo um só (`e2e/professor-gabarito.spec.ts:215-220`).
- O caso novo "na volta" prova que, no recorrigido, só abrir o destaque libera a aprovação (D56). Depois de aprovar, "O resultado anterior vale" some (`e2e/professor-gabarito.spec.ts:223-248`).
- O mock reproduz a API: o lote novo nasce pendente, com `abertoEm: null` em todos os destaques e `validacao: null` (`e2e/support/assistente.ts:386-412`).
- O mock agora também recusa corpo fora do schema (`e2e/support/assistente.ts:389-391`).

Supervisão do tutor: ok. A tarefa não toca no tutor.

Autonomia declarada e visível: sim, sem mudança.

Fotos da tela, conferidas:
- **Saída de IA marcada como IA.** "Assistente · correção de objetiva" aparece com o selo IA e a frase "o resultado só chega aos alunos depois que você aprovar" (`…--computador.png`).
- **O que o professor vê antes de aprovar.** No recorrigido aparecem "Esperando você", "0 de 1" destaques abertos, "Abra todos antes de aprovar" e o botão "Aprovar 1 correção" desligado. O quadro de cima diz quem corrigiu o gabarito e quando ("Professora Sintética Helena …, 02/12, 07h53") e que "O resultado anterior vale até você aprovar" (`…--computador.png`, `…-summary--computador.png`).
- **Antes da correção.** A tela mostra "Validação registrada por Professora … · 02/12, 07h51", com autor e data (`…-alertdialog-text-B--computador-1.png`).
- **Vocabulário.** Nenhuma nota, conceito nem sugestão de nota: só acertos e "antes 3 de 4 · agora 0 de 4". O resultado do diálogo diz "2ºB …: para revisar".
- **Lista de quem mudou.** Mostra só o desempenho, sem juízo sobre o aluno (regra 70, item 7).
- **Atividades da turma.** A atividade aparece como "Correção para revisar". A escola vazia mostra o convite para aplicar uma atividade, sem induzir uso (`professora--professor-turmas-…--computador.png`, `vazia--…--celular.png`).

Bloqueantes: nenhum.

Recomendações:
- Seguem no `TODO.md` as duas da minha 1ª rodada, com dono Arquiteto:
  - a frase do `CONFLITO` voltar a dizer "e nada foi aprovado";
  - o recorrigido que substitui um aprovado dizer quem aprovou o lote que continua valendo.
- Na validação da funcionalidade, citar o caso "o fluxo inteiro, na volta" (`e2e/professor-gabarito.spec.ts:223`) como a prova de ponta a ponta de que o recorrigido nasce pendente e de que abrir o destaque é condição (D56). Isso já está no `TODO.md`, com dono Validador.
- A semente da vitrine continua incoerente: "Corrigidas 1" e "0 de 1" por questão, com a média em "3 de 4", ou "0 de 4" depois de corrigir. Já está no `TODO.md`. Para a regra 70 não muda nada, mas confunde quem lê a foto como prova do que foi apresentado.

Arquivos relevantes:
- e2e/professor-gabarito.spec.ts
- e2e/support/assistente.ts
- apps/web/src/areas/professor/atividades/CorrigirGabarito.tsx
- apps/web/src/areas/professor/atividades/Aprovar.test.tsx
- .processo/ordens/diff-10-r2.txt

## tenancy-guardian · 2ª rodada · APROVADO · 2026-12-04 00:56:03 · `tasks/prd-correcao-e-atencao/10_task.md`

VEREDITO: APROVADO
Tabelas verificadas: nenhuma tabela nova nesta rodada. O diff entre `6c53624a` e `2f8dd97a` não mexe em `packages/`, `apps/api` nem `apps/worker`, e não tem migration.
Queries verificadas: nenhuma query ou repository novo. Mudou só o cliente, em três arquivos:
- `apps/web/src/areas/professor/atividades/CorrigirGabarito.tsx`: troca de classe de acessibilidade e um tipo.
- `apps/web/src/areas/professor/atividades/api/gabarito.ts`: o `gcTime: 0` faz o diálogo ler o gabarito de novo cada vez que abre. Ele chama a mesma rota por `atividadeId`, sem `escolaId`.
- `e2e/support/assistente.ts`: o mock passou a validar o corpo do pedido com `corrigirGabaritoRequestSchema`. Esse schema é `z.strictObject` (`packages/shared/src/atividade/gabarito.ts:16`), então um `escolaId` enviado no corpo é recusado com 400, como a API faz.
Teste de isolamento: presente e efetivo. É o da 1ª rodada, e a rodada nova não mexe nele nem no escopo do backend que ele prova.
Bloqueantes: nenhum. A 1ª rodada não exigiu correção, então não havia o que conferir.
Recomendações:
- `tasks/prd-correcao-e-atencao/10_task.md:385-398`: as 14 linhas de "Recomendações sem aplicar" foram coladas de novo, por engano, dentro da tabela "Revisões". Essa tabela é preenchida pelo hook e não deve ser editada à mão. Tirar as linhas duplicadas.

## test-engineer · 2ª rodada · APROVADO · 2026-12-04 00:56:25 · `tasks/prd-correcao-e-atencao/10_task.md`

VEREDITO: APROVADO

Cenários exigidos (para o que mudou nesta rodada):
- caminho feliz: corrigir o gabarito pela tela, ver o que mudou e aprovar de novo
- borda: dois alunos com o mesmo nome na lista de quem mudou
- borda: o lote é recorrigido de novo enquanto a lista de quem mudou está aberta
- borda: o diálogo é reaberto e não pode mostrar o gabarito lido antes
- borda: o lote foi rejeitado, ou ficou sem lote, entre a correção e a leitura de depois
- concorrência: dois cliques no mesmo instante em "Tentar de novo", nos dois lugares em que ele aparece
- permissão e isolamento: um campo a mais no corpo do pedido, como a escola, é recusado no mock do e2e, que agora valida o corpo como a API valida (`corrigirGabaritoRequestSchema`). O isolamento é da 6.0 e não mudou.
- D56: o recorrigido nasce pendente. Abrir o destaque de novo é o que libera a aprovação, e o lote anterior vale até ela.

Cobertos:
- `Aprovar.test.tsx`:
  - "dois alunos de mesmo nome na lista de quem mudou…". A entrada vem como [34, 33] e a saída esperada é [33, 34]. Sem o desempate pelo `alunoId` (`aprovar.ts:364`), a ordenação estável devolve a ordem de entrada e o teste falha.
  - "recorrigido de novo, a lista de quem mudou… volta recolhida". Sem o `key={dados.entrega.id}` (`Aprovar.tsx:404`), o `<details>` continua aberto e o teste falha.
  - "o diálogo reaberto lê o gabarito de novo…". Sem o `gcTime: 0` (`api/gabarito.ts:16`), o rádio C vem do cache e o teste falha.
  - Os três têm bloco na seção "Mutações", e os três blocos apontam para a cláusula certa.
- `CorrigirGabarito.test.tsx`:
  - Os dois "Tentar de novo" levam dois `click()` dentro do mesmo `act`, e o teste confere que sai uma GET só. É concorrência de verdade, porque os dois cliques acontecem antes de a tela se redesenhar.
  - O caso "decidido entre a correção e a leitura" agora roda com `rejeitada` e com `null`, e desmonta a tela entre um e outro.
- `e2e/professor-gabarito.spec.ts`:
  - O fluxo inteiro virou dois casos. O primeiro termina com o destaque fechado, "Aprovar" desligado e uma aprovação só. O segundo parte do recorrigido sobre o lote aprovado: abrir o destaque liga "Aprovar", e depois de aprovar "O resultado anterior vale" some.
  - O axe roda no resultado do diálogo e no recorrigido.
  - A região `aria-live`, ainda vazia, não pode ter `display: none`. Voltar a `empty:hidden` faria o teste falhar. Conferi que a região está vazia nesse momento: nada foi escolhido ainda, então a `contagem` é `undefined`.
- A tabela de testes do documento cita cada caso novo pelo nome.
- O `cancelRefetch: false` está declarado como "sem bloco", com o motivo. É verdade: sem dado em memória, o TanStack não faz uma segunda leitura enquanto a primeira está no ar.
- `npx vitest run` nos dois arquivos: 81 de 81 verdes. Não encontrei `.skip`, teste comentado nem mock que esconda a regra.

Bloqueantes: nenhum.

Recomendações:
1. `tasks/prd-correcao-e-atencao/10_task.md:970-983`: as 14 linhas de "Recomendações sem aplicar" foram copiadas para dentro da tabela "Revisões", que o hook preenche e que não se edita à mão. É preciso tirar essas linhas de lá, ou conferir se foi o hook que as gravou, antes que a validação leia essa tabela.
2. Os dois testes de "dois cliques, uma leitura" protegem o comportamento da biblioteca, e não uma cláusula da tarefa. Não há bloco que os faça falhar, e o documento diz isso. Se um dia uma das leituras passar a ter dado em memória, o `cancelRefetch: false` deixa de ser só o padrão da casa e passa a precisar de um bloco.
3. `e2e/professor-gabarito.spec.ts:188`: o `[aria-live="polite"]` com `.first()` depende da ordem em que as regiões aparecem na tela. Hoje acerta, porque a outra região está em `CorrigirGabarito.tsx:119`, depois desta. Um atributo próprio, um `data-*` ou um nome acessível, tira essa dependência.
4. Não rodei o Playwright, para não pôr a máquina sob carga. O e2e foi conferido só pela leitura do código.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-04 00:56:28 · `tasks/prd-correcao-e-atencao/10_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependências, unidade, alvo)
Bloqueantes: nenhum

Esta rodada mudou só quatro coisas: testes, a região de anúncio do diálogo, a validação do corpo do pedido no mock do e2e e os documentos da tarefa. A rodada anterior não exigiu correção, então não havia nada a conferir.

- **Região de anúncio do diálogo** (`CorrigirGabarito.tsx:166`): vazia, a região agora fica só escondida da vista em vez de sair da árvore de acessibilidade. O e2e confere isso, e o comentário diz o motivo.
- **Mock do e2e** (`e2e/support/assistente.ts:389-392`): o corpo do pedido passa pelo `corrigirGabaritoRequestSchema`, que recusa campo a mais. O mock responde `400 ENTRADA_INVALIDA` como a API.
- **Fluxo inteiro dividido em dois casos**: a cobertura não caiu. O primeiro caso confere o destaque fechado e o botão de aprovar desligado no lote novo; o segundo, partindo do recorrigido, confere que abrir o destaque libera a aprovação e que o lote anterior deixa de valer. O axe passou a rodar também no resultado do diálogo e no recorrigido.
- **Três mutações novas**: o código que cada uma tira existe hoje (`api/gabarito.ts:16`, `Aprovar.tsx:404`, `aprovar.ts:364`). O motivo de o `cancelRefetch: false` ficar sem mutação está escrito.
- **O diálogo sem enunciado** agora está nos três documentos: `techspec.md` §8, `cenarios.md` §4 "Estados" e `10_task.md`.
- **Fotos**: o diálogo, o resultado por turma e o quadro "O que mudou no gabarito" com a lista aberta mostram o que a Tech Spec pede, com os nomes do glossário e nada além. A semente da vitrine continua incoerente (a professora tinha 3 de 4 e agora aparece com 4 em branco), mas isso já está no `TODO.md`.

Recomendações:
- `tasks/prd-correcao-e-atencao/10_task.md:970-983`: a tabela "Revisões", que o hook preenche, tem no meio as 14 linhas da tabela "Recomendações sem aplicar". Elas têm 3 colunas numa tabela de 6 e ficam entre a rodada 1 e a rodada 2 do `conformidade-reviewer`. O arquivo pede para não editar essa tabela à mão, então o Orquestrador precisa ver se a cópia veio do hook (`tools/processo/revisoes.ts`) ou de edição manual. Também é preciso confirmar que o hook ignora essas linhas ao checar o commit.
- `CorrigirGabarito.test.tsx:120-128`: o `vi.unstubAllGlobals()` roda dentro do laço. Se a primeira volta falhar, a segunda herda o que a primeira instalou. Separar em dois casos (`it.each`) deixa a falha isolada.

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-04 00:56:32 · `tasks/prd-correcao-e-atencao/10_task.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum campo novo nesta rodada. O diff desde a 1ª rodada mexe em testes, numa classe CSS da região `aria-live` e na validação do corpo no mock do e2e. Dois pontos que dizem respeito a dado já estavam no código da 1ª rodada e só ganharam teste agora. O primeiro é o desempate por `alunoId` na lista de quem mudou (`apps/web/src/areas/professor/atividades/aprovar.ts`). O segundo é o `gcTime: 0` em `apps/web/src/areas/professor/atividades/api/gabarito.ts:16`: a leitura do gabarito sai da memória quando o diálogo fecha, e isso conta a favor.

Fora da tabela de dados do docs/lgpd.md: nenhum.

Autorização por objeto: ok. A rota e o contrato do `GET/POST …/gabarito` não mudaram desde a 1ª rodada (vêm da 6.0). O mock do e2e (`e2e/support/assistente.ts:389-391`) agora valida o corpo com `corrigirGabaritoRequestSchema`, que é `z.strictObject` (`packages/shared/src/atividade/gabarito.ts:16`). Um campo a mais, como a escola, é recusado com 400. O mock passou a se comportar como a API real.

Logs: limpos. Não há `console` nem `logger` em `CorrigirGabarito.tsx` e `api/gabarito.ts`.

Auditoria: presente. A aprovação do recorrigido continua passando pela aprovação de lote registrada. O novo caso do e2e ("o fluxo inteiro, na volta") prova que o lote novo nasce pendente e só é aprovado depois que o destaque é aberto de novo (D56).

Envio externo: nenhum nesta tarefa. É uma tela, não chama provedor de IA.

Seed/fixture: sintético. Os nomes nos testes são "João Sintético" e "Camila Souza sintética". Nas fotos aparecem "Colégio sintético da vitrine cheia", "Professora Sintética Helena 5d35d860" e "Aluno Sintético Caio 5d35d860".

Fotos da tela (vistas: lista de quem mudou aberta no computador, diálogo depois de confirmar no computador, diálogo com B escolhido no celular):
- Nome do aluno aparece na lista "1 aluno mudou" e em "Abra este antes de aprovar". É a tela do professor da turma, numa ação oficial sobre a nota, e a regra 20 permite isso. Sobre o aluno, a tela mostra só nome e "antes X de 4 · agora Y de 4". Não aparecem matrícula, conteúdo de resposta nem dado de contato.
- O autor da correção do gabarito aparece com data e hora ("Professora Sintética Helena…, 04/12, 00h54"). É ato do professor sobre a própria turma, mostrado ao próprio professor, e não há problema.
- O diálogo mostra a questão pelo número e pela habilidade BNCC. Não aparece nada de aluno.

Bloqueantes: nenhum.

Recomendações:
- `tasks/prd-correcao-e-atencao/10_task.md`, seção "Revisões": as 14 linhas de "Recomendações sem aplicar" (frontend 1ª (1) até revisor-geral 1ª (4)) foram duplicadas dentro da tabela de revisões, entre as linhas da 1ª rodada e a do conformidade-reviewer da 2ª (diff, linhas 385-398). A tabela é preenchida pelo hook e a instrução é não editá-la à mão. Vale conferir se foi o hook ou uma colagem e limpar, porque o registro de revisões é rastro de auditoria do processo.
- A recomendação da 1ª rodada continua de pé: em turma pequena, uma contagem 1 de contestações pode identificar alguém. Já está no `TODO.md` para a retro.

Pergunta de fechamento: esta rodada não cria dado novo nem envio novo. O que a correção do gabarito grava (autor, data, quem mudou) vem do contrato da 6.0, que está no arquivo do titular e na auditoria. A resposta continua a mesma da 1ª rodada.

## infra-guardian · 2ª rodada · APROVADO · 2026-12-04 00:56:35 · `tasks/prd-correcao-e-atencao/10_task.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum
Rate limit: ok
Fila e prioridade: ok
Concorrência: protegida
Índice e paginação: ok
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok
Bloqueantes: nenhum
Recomendações:
- A rodada anterior não exigiu correções, então não havia nada a conferir. O diff desta rodada só toca frontend, testes, o mock do e2e e documentação. Não muda API, repository, fila, gateway de IA, schema nem migration. Os arquivos versionados em `apps/` e `e2e/` são iguais aos do snapshot `2f8dd97a`.
- Carga do que mudou: com `gcTime: 0` (`apps/web/src/areas/professor/atividades/api/gabarito.ts:16`), cada vez que o diálogo abre ele faz um `GET …/gabarito`. É uma leitura por ação do professor, sem polling, então o custo é desprezível às 10h. O `cancelRefetch: false` nos dois "Tentar de novo" (`apps/web/src/areas/professor/atividades/CorrigirGabarito.tsx:129` e `:203`) faz dois cliques seguidos resultarem numa leitura só, e há teste que prova isso. O mock do e2e passou a validar o corpo do `POST` com `corrigirGabaritoRequestSchema` e recusa campo a mais, como a API real faz.
- Fora de infra: em `tasks/prd-correcao-e-atencao/10_task.md`, na seção "Revisões", as 14 linhas da tabela "Recomendações sem aplicar" estão repetidas dentro da tabela de rodadas que o hook preenche, entre a rodada 1 e a rodada 2 do `conformidade-reviewer`. Tirar a cópia, já que essa tabela não deve ser editada à mão.
- Seguem valendo as recomendações da rodada 1 já registradas no `TODO.md`: limitar o que `recarregarDepoisDoLote` invalida, e esperar a leitura "de depois" se o `POST` passar a ser assíncrono.

## frontend-reviewer · 2ª rodada · APROVADO · 2026-12-04 00:56:50 · `tasks/prd-correcao-e-atencao/10_task.md`

VEREDITO: APROVADO

Tela vista: sim (28 arquivos lidos, cheia e vazia; o último pedaço no celular do resultado confirmado e o da lista aberta são só cauda em branco). A árvore dos quatro arquivos novos é igual à do diff (`2f8dd97a`).

Estados: ok.
- Com dado e vazio foram vistos nas fotos. A turma vazia convida a agir, com "Aplicar uma atividade".
- Carregando e erro foram conferidos pelo código do diálogo ("Carregando o gabarito…", "Lendo o resultado por turma…", `ErrorState` com "Tentar de novo") e pelos casos de teste. Não executei os testes.

Acessibilidade: ok.
- A região `aria-live` das contagens agora usa `empty:sr-only` (`CorrigirGabarito.tsx`) e continua na árvore de acessibilidade. Como é posicionada de forma absoluta quando vazia, não cria espaço extra no diálogo. O e2e confere que ela não está com `display: none`.
- O e2e passou a rodar o axe também no resultado do diálogo e no lote recorrigido.
- A opção atual vem desligada e escrita "(a de agora)". O rádio escolhido tem marca e borda, não só cor.

Chromebook fraco: ok.
- Os dois "Tentar de novo" leem uma vez só no clique duplo, e o gabarito sai da memória ao fechar o diálogo.
- A lista longa de quem mudou usa `content-visibility`, uma divergência já registrada na spec.

Celular: ok.
- Não há rolagem horizontal a 360 px em nenhuma foto.
- "Cancelar", "Corrigir o gabarito", "Rejeitar" e "Aprovar" têm cerca de 44 px, e o botão da questão passa de 24 px.
- O diálogo cabe nos 800 px de altura e rola por dentro. No computador, cabe nos 768 px.

Ação oficial protegida: sim.
- Antes de confirmar, o diálogo mostra a questão, o gabarito de agora e o novo, a turma e o efeito. O botão fica desligado até a escolha.
- Depois, o lote aparece "Esperando você", com "Aprovar 1 correção" desligado até o destaque ser aberto, e com o selo de IA mantido.

Correções exigidas na rodada anterior: nenhuma. O diff desde ela não traz regressão de interface.

Bloqueantes: nenhum

Recomendações:
- **Rolagem de `Aprovar` a 1366 × 768** (998 a 2059 px, contra a R10 de `docs/interface.md`): não bloqueia. É anterior à tarefa, nenhum RF do PRD diz que essa tela cabe, e a exceção está em `cenarios.md` §4b, `techspec.md` §8 e no `TODO.md`. A cobertura do quadro pela barra presa também já está registrada.
- **Linhas duplicadas no arquivo da tarefa:** em `tasks/prd-correcao-e-atencao/10_task.md:970-983`, as linhas de "Recomendações sem aplicar" aparecem de novo dentro de "## Revisões", seção que o hook preenche e que não se edita à mão. Apagar a cópia e deixar ali só a tabela do hook.
- **Título cortado a 360 px:** em Atividades da turma, o título aparece como "Estequiometria: lista s..." (`professora--professor-turmas-01a23f29-e437-7717-a19a-17defbe5bf8e--celular.png`, em `.processo/vitrine/`). Vem da linha de lista, que este diff não altera, e o painel mostra o título inteiro. Vale deixar quebrar em duas linhas na recomposição da área.
- As demais recomendações da 1ª rodada seguem registradas no `TODO.md`, com dono, e não as repito aqui.
