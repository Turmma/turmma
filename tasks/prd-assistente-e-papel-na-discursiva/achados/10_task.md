# Achados das revisões — `tasks/prd-assistente-e-papel-na-discursiva/10_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-14 09:59:27 · `tasks/prd-assistente-e-papel-na-discursiva/10_task.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum campo novo. A proposta `rubrica` grava em `mensagem_agente.conteudo` só `turmaId` e `disciplinaId`. Esses ids vêm da mensagem da própria professora, e o esquema é estrito (`packages/shared/src/assistente/conversa.ts:60`, `packages/core/src/ia/tasks/propor-ferramenta.ts:202`, com `parametros: {}` do lado do modelo). O que a professora escreveu na conversa não entra na proposta nem no cartão. O teste `apps/api/src/assistente/assistente.int.test.ts` confirma que "reagente" e "limitante" ficam fora da mensagem gravada. O `apps/web/src/areas/professor/assistente/conversa.ts:71` abre o cartão só com `{ turma }`.

Fora da tabela de dados do docs/lgpd.md: nada. Nenhuma migration e nenhuma coluna nova.

Autorização por objeto: ok. A turma e a disciplina da proposta passam por `TurmaDoProfessorRepository.turmaComDisciplina` antes de qualquer coisa (`apps/api/src/assistente/assistente.service.ts:67`), e o modelo não escolhe id. O cartão aberto leva à rota `POST /v1/ferramentas/rubrica/gerar`, que veio da 9.0 e não mudou aqui.

Logs: limpos. O diff não acrescenta log. As linhas novas dos testes e do e2e não têm nome, CPF, e-mail nem conteúdo de aluno.

Auditoria: presente onde se aplica. A tarefa não tem exportação, alteração de nota, alteração de permissão nem leitura por coordenação. A proposta não gera artefato (o teste confere `artefato = 0`), então ainda não há saída de IA a aprovar.

Envio externo: o pedido de rubrica agora **deixa de ir** ao provedor. A regra fixa (`semModelo`) responde sem chamar modelo nenhum e fica registrada com `origem = 'regra_fixa'` em `consumo_ia`; o teste de integração confere que essa é a única linha. A recusa da D55 continua antes da rubrica (`propor-ferramenta.ts:330-331`). O pedido de outra ferramenta continua indo ao modelo pelo caminho de sempre (soberania, teto e orçamento), registrado como já era. Na reserva (o modelo escreveu a rubrica em texto duas vezes), as duas chamadas já foram registradas, e quem chega à professora é a proposta fixa, não o texto do modelo.

Seed/fixture: sintético. As fotos mostram "Colégio sintético da vitrine", "Professora Sintética Helena/Rosa <hash>" e turmas "2ºB 8b155642". As fixtures de `tools/ia/avaliar-modelos.test.ts` e do e2e trazem só frases de pedido.

Fotos: nenhuma mostra dado de aluno. Só aparecem a professora logada, a escola, a turma e o pedido dela.
- `.processo/vitrine/professora--professor-conversa--Usar-a-ferramenta-Rubrica--computador-1.png` e `...--celular-1.png`: o cartão abre com "Enunciado da questão" vazio e o assunto do pedido não vai para lá.
- `.processo/ordens/fotos/vazia--professora--professor-conversa--sem-material--computador.png`: a escola vazia recebe o erro tipado "Peça à coordenação o material desta série", sem stack e sem dado.

Pergunta de fechamento: a resposta continua a mesma de antes. A mensagem da professora fica em `mensagem_agente` e a execução em `execucao_agente`/`consumo_ia`, com origem `regra_fixa`. O caminho novo manda menos coisa para fora do que o anterior.

Bloqueantes: nenhum.

Recomendações:
- No bloco de volta do `docs/runbook.md` (linhas 1576-1578), o `update mensagem_agente` não tem `escola_id` e pega todas as escolas. Isso está de acordo com o que o próprio runbook diz ("vale só com dado sintético", com dado real o bloco não se roda). Mesmo assim, uma linha de comentário ao lado do `update` repetindo essa trava ajudaria quem copiar só o trecho.
- Em `packages/core/src/ia/tasks/propor-ferramenta.ts`, o `pedidoAtendido` decide a rota pelo último turno da professora em "só conversar". Seria bom ter um caso de teste com texto de aluno colado nesse turno anterior que confirme que a recusa da D55 vem antes do texto que aponta o cartão. A ordem no código está certa (linha 330 antes da 331), e a mutação correspondente aparece na lista da tarefa. A recomendação é só por cobertura explícita do caso de turno anterior.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-14 09:59:39 · `tasks/prd-assistente-e-papel-na-discursiva/10_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela, migration ou coluna nova. A tarefa só grava `mensagem_agente.conteudo` com a variante `rubrica` no jsonb, na tabela que já existe e que tem `escolaId` e `anoLetivoId`. A linha de consumo `regra_fixa` vai para `consumo_ia`, também já existente e com `escola_id`.

Queries verificadas:
- **`TurmaDoProfessorRepository.turmaComDisciplina`** (`apps/api/src/assistente/turma-do-professor.repository.ts:110-119`): não mudou. A escola vem de `requireEscolaId()`, o ano de `requireAnoEmCurso()`, e o vínculo é conferido por `comVinculoConfirmadoDoProfessor`. Roda no `send` e de novo no `preparar` de `apps/api/src/assistente/proposta.command.ts`. O gateway chama o `semModelo` só depois do `preparar`, então a rota nova da rubrica não pula a conferência de turma, disciplina e vínculo.
- **`turmaId` e `disciplinaId` da proposta `rubrica`**: vêm da mensagem gravada, que já passou pela conferência acima. Nada vem do modelo nem do cliente sem validação. Nenhum endpoint passou a aceitar `escolaId`.
- **`cartaoDaProposta`** (`apps/web/src/areas/professor/assistente/conversa.ts`): só preenche o cartão com a turma da proposta gravada. Gerar a rubrica continua sendo `POST /v1/ferramentas/rubrica/gerar`, que confere o vínculo no servidor (tarefa 9.0, sem mudança aqui).
- **Bloco do runbook** (`docs/runbook.md:1576-1578`): o `update` em `mensagem_agente` não filtra por escola. É uma rotina administrativa de volta, só com dado sintético, no mesmo bloco que já age em todas as escolas. Não é query de produto nem de repository.
- **Mensagens de erro**: nada mudou nos erros. A escola vazia segue recebendo `SEM_MATERIAL_DA_SERIE` antes da regra fixa, como mostram as fotos `vazia--...--sem-material`.
- **Camada de rede e `@Unscoped()`**: nada foi tocado.

Teste de isolamento: presente e efetivo. A tarefa não cria módulo, endpoint, repository nem query. O caminho novo passa pelo mesmo `POST /v1/assistente/mensagens` e pelo mesmo `preparar`. Os testes que já existem em `apps/api/src/assistente/assistente.int.test.ts:255-293` e `:337-360` quebram se o escopo for removido de `turmaComDisciplina`. Eles cobrem a turma de outra escola, a de outra professora e a inexistente com o mesmo 404, mais a leitura da execução e da conversa por outra escola. Não dependem do texto do pedido, então valem também para o pedido de rubrica.

Bloqueantes: nenhum.

Recomendações:
1. No teste novo de `assistente.int.test.ts` (o caso "o pedido de rubrica recebe a proposta do cartão sem modelo…"), acrescentar uma linha: a professora da escola B pede rubrica com a turma da escola A e recebe 404, sem nenhuma linha em `consumo_ia`. Isso prende ao caso da rubrica a garantia de que a regra fixa não responde antes da conferência de vínculo, se alguém mover o `semModelo` para antes do `preparar` no futuro.
2. No runbook, escrever junto do novo `update` em `mensagem_agente` que ele age em todas as escolas de propósito, como o resto do bloco. Hoje isso só está dito no parágrafo de cima, longe do SQL.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-14 09:59:41 · `tasks/prd-assistente-e-papel-na-discursiva/10_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta tarefa. O diff não toca em `Nota`, correção nem lançamento. Todos com autor humano? sim (nada mudou).

Decisão autônoma sobre aluno: ausente. A rota nova só responde ao professor dentro do Assistente.

Aprovação registrada: ok. A conversa só propõe a ferramenta; nada é gerado antes do sim ("Usar a ferramenta Rubrica"). A rubrica gerada pelo cartão é da tarefa 9.0 e fica em Criados; a frase "Nada chega à turma sem você aprovar" continua na tela (foto `professora--professor-conversa--computador.png`). A exceção do Tutor (D47) não foi usada aqui.

Supervisão do tutor: ok. O diff não toca no Tutor.

Autonomia declarada e visível: sim. O que o Assistente faz sozinho já inclui "rubrica" e "Não corrige nem dá nota a texto de aluno" (`packages/shared/src/governanca/governanca.test.ts:148`). A rota nova não muda o nível de autonomia: só propõe a ferramenta, e o professor escolhe.

O que conferi na regra 70 e na D55:
- **A recusa da D55 vem antes da rubrica.** Em `packages/core/src/ia/tasks/propor-ferramenta.ts`, no `semModelo`, a checagem `conversaPedeJulgamentoDeTextoDeAluno` roda antes de `pedeRubricaNaConversa`. Isso está provado em `numeros.test.ts`: "a recusa da D55 vem antes", com texto colado num turno anterior, com "diz se esse atende" e no modo "só conversar". Há mutação que inverte a ordem.
- **A proposta `rubrica` não leva nada da conversa.** O esquema é `parametros: z.strictObject({})`; a API acrescenta só turma e disciplina. Na conversa, o cartão abre com `iniciais: { turma }`, sem tema (`apps/web/src/areas/professor/assistente/conversa.ts`). Provado em três lugares:
  - `assistente.int.test.ts`: a resposta não contém "reagente" nem "limitante", a origem é `regra_fixa` e nenhum artefato é criado.
  - `numeros.test.ts`: um texto de aluno colado no pedido não volta na proposta.
  - e2e: o enunciado abre vazio e o cartão anterior não deixa rastro.
- **A conversa não escreve rubrica sobre texto de aluno.** Se o modelo escreve uma rubrica na conversa, `rubricaEmTexto` a reprova e a reserva devolve a proposta fixa. Se a mesma saída julga texto colado ou traz nota, a recusa da D55 vence (testes "recebe a recusa fixa, que vence o cartão").
- **Prompt e textos fixos.** O prompt troca "Rubrica e critérios você escreve em geral" por "não escreve na conversa: proponha a ferramenta rubrica". Nenhuma linha nova sugere nota. A recusa e a apresentação continuam dizendo que a correção é do professor.
- **Auditoria.** A resposta por regra fixa fica registrada em `consumo_ia` com origem `regra_fixa`, e a execução fica gravada. "O que a IA gerou" continua com resposta.
- **Fotos.** A mensagem leva o selo "IA" e o nome de função "Assistente de ensino". O texto não traz nota nem conceito. As duas opções têm o mesmo desenho, e o e2e mede tamanho, cor e peso iguais (`e2e/professor-conversa.spec.ts`). O cartão aberto avisa "A IA monta a rubrica. Ela não corrige, não avalia nem dá nota: a correção é sua" e "Aqui não é lugar de texto de aluno".
- **Volta do código (runbook).** O bloco transforma em texto a proposta `rubrica` gravada, sem apagar a conversa do professor, e `volta-da-f6f.int.test.ts` prova isso.

Bloqueantes: nenhum.

Recomendações:
1. **Celular, regra 70 item 4b.** Na foto `.processo/vitrine/professora--professor-conversa--celular.png`, "Só conversar" fica sob a caixa de pedido fixa, e "Usar a ferramenta Rubrica" aparece inteiro. Pode ser só efeito da foto de página inteira, porque a conversa rola por dentro. Ainda assim, vale um caso e2e no projeto `celular` afirmando que as duas opções ficam à vista quando a proposta chega (`apps/web/src/areas/professor/assistente/Conversa.tsx`, rolagem do log), para que recusar não fique atrás de uma rolagem que aceitar não exige.
2. **Escola sem material.** Na foto `.processo/ordens/fotos/vazia--professora--professor-conversa--sem-material--computador.png`, o pedido de rubrica recebe "Peça à coordenação o material desta série", embora a rota seja regra fixa e a rubrica saia "cita a página quando houver". Não fere a regra 70, mas contradiz o texto da opção. Fica para `llm-integrator` e `frontend-reviewer`.
3. **Cartão da 9.0, fora do escopo desta tarefa.** A ajuda "Nomes dos níveis: Pode ser um número, como 120" (foto `...Usar-a-ferramenta-Rubrica--computador-1.png`) põe pontuação no nome do nível, que é do professor e vem antes da aplicação. Não é nota da IA. Fica registrada para o `pedagogia-reviewer` confirmar na retro que é o que a D55 quer.

Arquivos centrais auditados:
- packages/core/src/ia/tasks/propor-ferramenta.ts
- packages/core/src/ia/prompts/propor-ferramenta.ts
- apps/web/src/areas/professor/assistente/conversa.ts
- apps/web/src/areas/professor/assistente/Conversa.tsx
- packages/core/src/ia/tasks/numeros.test.ts
- apps/api/src/assistente/assistente.int.test.ts
- e2e/professor-conversa.spec.ts
- docs/runbook.md

## infra-guardian · 1ª rodada · APROVADO · 2026-12-14 09:59:59 · `tasks/prd-assistente-e-papel-na-discursiva/10_task.md`

VEREDITO: APROVADO

Caminho quente tocado: IA (a conversa do professor com o Assistente, pela regra fixa do gateway)
Rate limit: ok (a rota `POST /v1/assistente/mensagens` e o job `ia.executar` são os de antes, sem mudança)
Fila e prioridade: ok (o pedido de rubrica segue o caminho de antes: a API devolve 202 e um `execucaoId`, e o job interativo responde. Nenhuma operação demorada nova dentro do request)
Concorrência: protegida (nada novo é gravado em paralelo. O clique em "Usar a ferramenta Rubrica" só abre o cartão na tela, e o e2e cobre os dois cliques e a resposta atrasada. A mensagem continua sendo gravada com a idempotência de `chaveEnvio` que já existia)
Índice e paginação: ok (nenhuma consulta nova no caminho quente. A consulta da conversa continua paginada)
Degradação de IA: ok
- O pedido de rubrica é respondido por `semModelo` antes do teto, do orçamento e do envio (`packages/core/src/ia/llm-gateway.ts:360`). Não chama o modelo e não gasta orçamento, e a medição registra `fixa` e a linha de consumo com `origem = 'regra_fixa'`.
- A rubrica que o modelo escrever mesmo assim é pega por `rubricaEmTexto` e vai para `reservaQuandoInvalida`, que devolve a proposta (ou o texto fixo) em vez de um erro cru.
- O texto que não é JSON continua dando `IA_SAIDA_INVALIDA`, como em todas as tarefas.
- As expressões novas não travam com texto grande: as repetições são limitadas (`(\w+ ){0,3}`), as expressões ancoradas só olham o começo do trecho, a mensagem tem no máximo 2000 caracteres, e os turnos anteriores são no máximo 8, de 2000 cada.

Migration: não se aplica (nenhuma migration. O bloco de volta do runbook converte a proposta `rubrica` em texto antes de voltar o código anterior, e `apps/api/test/volta-da-f6f.int.test.ts` testa isso)
Métrica e alerta: ok (a medição e o log `ia.geracao.concluida` / `ia.geracao.reserva` do gateway já cobrem as duas respostas novas. Não há alerta novo)
Bloqueantes: nenhum

Recomendações:
- `docs/runbook.md`, no bloco de volta (o `update mensagem_agente ... where autor = 'agente' and conteudo #>> '{proposta,ferramenta}' = 'rubrica'`) e na contagem `restantes`: as duas varrem `mensagem_agente` inteira, de todas as escolas, sem índice. Com dado sintético e fora do horário letivo isso basta. Vale escrever ao lado quanto tempo se espera que leve, ou rodar uma escola por vez, se um dia o bloco precisar rodar com volume.
- `packages/core/src/ia/tasks/propor-ferramenta.ts`, em `conferir`: quando o modelo escreve uma rubrica na conversa, ela agora é reprovada, o que gasta a segunda chamada antes da reserva. Isso já dobra o custo dessa saída. Não bloqueia, porque a rota fixa tira a maior parte desses pedidos do modelo. Vale acompanhar quantas vezes a reserva dispara (`ia.geracao.reserva`) com `tipo = propor_ferramenta` depois do deploy.

Arquivos auditados:
- `packages/core/src/ia/tasks/propor-ferramenta.ts`
- `packages/core/src/ia/prompts/propor-ferramenta.ts`
- `packages/core/src/ia/llm-gateway.ts`
- `apps/web/src/areas/professor/assistente/conversa.ts`
- `apps/web/src/areas/professor/assistente/Conversa.tsx`
- `docs/runbook.md`
- `apps/api/test/volta-da-f6f.int.test.ts`
- `apps/api/src/assistente/assistente.int.test.ts`

## llm-integrator · 1ª rodada · APROVADO · 2026-12-14 10:00:56 · `tasks/prd-assistente-e-papel-na-discursiva/10_task.md`

VEREDITO: APROVADO

**Perfis usados:** `rapido` em `propor_ferramenta`, sem mudança. O pedido de rubrica que a rota reconhece não chama modelo nenhum (`regra_fixa`, registrado em `consumo_ia`).

**Custo estimado por professor/mês:** nenhuma chamada nova.
- A premissa da ferramenta de avaliação é de 40 chamadas de `propor_ferramenta` por professor e mês. Os pedidos de rubrica reconhecidos saem dessa conta.
- O único custo a mais é uma repetição em `rapido` quando o modelo escreve uma grade na conversa, com teto de 18.300 tokens de entrada e 800 de saída.
- Não há preço contratado para converter isso em reais.
- A geração pelo cartão já está estimada na Tech Spec §8: 8 atividades e 3 rubricas por mês, R$ 0,20 a R$ 1,00 a mais.

**Prompt versionado:** sim (`2026-12-14.1`, com o hash caracterizado).

**Validação de schema:** sim. A união discriminada exige `parametros: {}` na rubrica, e há caminho de reserva e de erro.

**Aprovação humana no caminho:** sim. A proposta só pergunta, o cartão abre vazio e nada é gerado sem o professor.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **Escola sem material da série** (`apps/api/src/assistente/assistente.service.ts:72`). O pedido de rubrica na conversa responde "Peça à coordenação o material desta série", mas o cartão em Ferramentas gera sem material (RF2). A trava é anterior a esta tarefa; vale o Joaquim decidir se a rota da rubrica passa por ela.
2. **Falsa recusa, anterior a esta tarefa.** "faz uma rubrica para a avaliação discursiva" recebe a recusa da D55; rodei e confirmei. É um pedido legítimo, e a função da recusa não mudou aqui.
3. **Falsos positivos da rota** (`packages/core/src/ia/tasks/propor-ferramenta.ts:218-221`). Estes três recebem a proposta do cartão:
   - "defina os critérios para classificar os seres vivos";
   - "quero critérios para escolher um livro paradidático";
   - "não quero rubrica, só me explica o que é mol".

   Nesses casos, "Só conversar" também não chega ao modelo, e o professor precisa reescrever o pedido.
4. **Grades que a rede deixa passar** (`propor-ferramenta.ts:712-719`). São formatos comuns de modelo:
   - tabela markdown com "Insuficiente | Básico | Avançado" no cabeçalho;
   - `**Básico**:`, com os dois-pontos fora do negrito;
   - critérios só como títulos, com níveis nomeados.

   Está de acordo com a §5.3 e não fere a D55, porque é antes da aplicação. Vale incluir esses formatos na medida da 14.0.
5. **Rubrica com parâmetro.** Se um modelo pequeno devolver `tema` na proposta `rubrica`, o esquema recusa e, repetindo, o professor vê falha. Meça na 14.0.
6. **Nome antigo da ferramenta.** "ferramenta de atividade objetiva" segue no prompt (`packages/core/src/ia/prompts/propor-ferramenta.ts:10`) e no `falso` (`propor-ferramenta.ts:1030`), mas o botão já diz "Atividade". A linha 16 do prompt também descreve a ferramenta como só múltipla escolha, apesar das discursivas do RF1.

Rodei `numeros.test.ts`, `consumo.test.ts`, os prompts caracterizados, `tools/ia` e os testes da conversa na web: 13 arquivos, 605 testes, todos passando. Não rodei os testes de integração nem o e2e. Não editei arquivos do repositório.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-14 10:01:01 · `tasks/prd-assistente-e-papel-na-discursiva/10_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok. As três divergências de 14/12 estão na `techspec.md` e no `cenarios.md`: a rota `pedeRubricaNaConversa` (§5.3 e a linha "A rota não tira do modelo…"), a rede `rubricaEmTexto` (§5.3 e "A rede não pega conteúdo") e as fixtures da avaliação (§8). A quarta, texto que não é JSON seguir como `IA_SAIDA_INVALIDA`, mantém o que a §5.3 já dizia sobre a saída lida e não muda a arquitetura.
Portão local: carimbo válido (typecheck, lint, segredo, dependências, unidade, alvo)
Bloqueantes: nenhum

Recomendações:
1. **Escola sem material.** `apps/api/src/assistente/assistente.service.ts:72` barra o pedido com `SEM_MATERIAL_DA_SERIE` antes da execução. Por isso o pedido de rubrica numa turma sem material da série recebe "Peça à coordenação o material desta série." e não a proposta do cartão (foto `.processo/ordens/fotos/vazia--professora--professor-conversa--sem-material--computador.png`). O cartão Rubrica gera sem material ("sem trecho, sem citação", §5.2), e a opção diz "cita a página quando houver". A tarefa manteve o comportamento de antes e não divergiu em silêncio. Só que a spec não decide o caso. Vale levar ao Joaquim e escrever na §5.3: ou fica como está, ou o pedido que a regra fixa decide passa sem o material.
2. **Tabela de testes da `10_task.md`.**
   - Linha 54: a coluna "O que prova" ainda diz "o texto que não é JSON vai à reserva, contado". Isso contradiz a 4ª divergência e o caso citado ao lado. Corrigir o texto.
   - Linha 53: a mesma coluna ainda cita o `isRubricaInteira` cru, e quem reprova agora é o `rubricaEmTexto`.
3. **Cast no teste.** Em `tools/ia/avaliar-modelos.test.ts`, no bloco novo "os pedidos de rubrica das fixtures chegam ao modelo", a entrada passa ao `semModelo` com `as never`. Na prática é o mesmo que um `any` para calar o compilador. Melhor tipar pela entrada do `AssistenteInput`, ou passar pelo `parse` do esquema de entrada.
4. **Runbook.** `docs/runbook.md` converte a proposta `rubrica` em texto ("Quer que eu abra a ferramenta Rubrica?…") e não a apaga. A §7c fala em listar e apagar. O parágrafo explica o motivo, mas a pergunta fica órfã na tela do código anterior. Vale uma linha na §7c registrando a conversão, ou um texto convertido que não faça a pergunta.

Arquivos relevantes:
- tasks/prd-assistente-e-papel-na-discursiva/10_task.md
- packages/core/src/ia/tasks/propor-ferramenta.ts
- apps/api/src/assistente/assistente.service.ts
- tools/ia/avaliar-modelos.test.ts
- docs/runbook.md

## test-engineer · 1ª rodada · REPROVADO · 2026-12-14 10:01:06 · `tasks/prd-assistente-e-papel-na-discursiva/10_task.md`

VEREDITO: REPROVADO

**Cenários exigidos**
- **Caminho feliz:** o pedido de rubrica na conversa recebe a proposta `rubrica` sem chamar o modelo, só com turma e disciplina. O "sim" abre o cartão vazio, e "Só conversar" recebe o texto fixo que aponta o cartão.
- **Bordas do domínio:**
  - texto de aluno colado junto do pedido;
  - pedido de rubrica depois de texto colado em turno anterior;
  - "critérios de divisibilidade" e outros conteúdos com "critério" ou "nível";
  - pedido de outra ferramenta que fala de critérios ou rubrica;
  - turma com duas disciplinas;
  - o modelo escreve a rubrica em texto, com e sem juízo;
  - saída fora do JSON;
  - proposta de um cartão anterior;
  - virada do código (a volta da F6f).
- **Permissão:** a recusa da D55 vem antes do cartão. O modelo não consegue empurrar uma proposta `rubrica` com parâmetros (o esquema recusa).
- **Isolamento:** trocar de escola fecha o cartão, e a resposta atrasada do pedido feito na primeira escola não chega à segunda.
- **Concorrência:** clique duplo em "Usar a ferramenta Rubrica".

**Cobertos**
- Toda linha da tabela de testes tem teste com o nome citado, e conferi cada nome: `numeros.test.ts` (o "JSON quebrado duas vezes…" está na linha 825), `assistente.int.test.ts`, `Conversa.test.tsx`, `conversa.test.ts`, `professor-conversa.spec.ts`, `a2-assistente.spec.ts` e `volta-da-f6f.int.test.ts`.
- O teste de integração prova que o modelo não é chamado: as origens de `consumo_ia` são só `['regra_fixa']`, e o pedido de atividade com "critérios" dá `['falso']`. Também prova que nada da mensagem ("reagente", "limitante") vai para a proposta e que a página relê a proposta gravada.
- Ordem da recusa antes do cartão, `semProposta`, a rede `rubricaEmTexto` nas duas dimensões, o esquema estrito com `parametros: {}`, a falha `IA_SAIDA_INVALIDA` contada duas vezes, o clique duplo, o cartão anterior e a troca de escola com o 202 atrasado: cada um tem teste com asserção sobre o resultado.
- Os 32 blocos de mutação batem com as cláusulas novas de `propor-ferramenta.ts`, `conversa.ts`, `Conversa.tsx` e o `update` do runbook. Rodei `npx vitest run packages/core/src/ia/tasks/numeros.test.ts apps/web/src/areas/professor/assistente/`: 214 de 214 passaram.
- Não há `.skip`, `.only`, teste comentado nem `as any`. Os testes usam o `ScriptedAdapter` e o falso; nada chama provedor pago.

**Bloqueantes**
1. **`docs/runbook.md:1597-1598`: a cláusula nova da consulta de conferência não tem prova nem bloco de mutação.** É o novo braço do `confere-a-volta-da-f6f`:
   ```sql
   union all
   select 1 from mensagem_agente where autor = 'agente' and conteudo #>> '{proposta,ferramenta}' = 'rubrica'
   ```
   Em `apps/api/test/volta-da-f6f.int.test.ts:159`, o `restantes() > 0` de antes do bloco já é satisfeito pela execução `gerar_rubrica` que o próprio teste cria na linha 132. Depois do bloco, o `toBe(0)` também passa com o braço quebrado. Trocar o `where` desse braço por `where false` deixa o teste verde.
   - **Consequência:** o operador lê 0 restantes mesmo que o `update` não tenha convertido alguma proposta. Volta com o código anterior, e a página de conversa daquela professora falha inteira, que é o caso que o parágrafo novo do runbook descreve.
   - **Correção exigida:** depois do `expect(await restantes()).toBe(0)` (linha 163), regravar na mensagem da proposta de rubrica o conteúdo original e exigir `restantes()` igual a 1. Depois, rodar o bloco de novo e exigir 0. Acrescentar ao `10_task.md` um bloco de mutação para essa linha do runbook (`where false`), apontando para o mesmo teste.

**Recomendações**
- **`packages/core/src/ia/tasks/numeros.test.ts:610`:** a tarefa tirou `semModelo(...).toBeUndefined()` da lista inteira, e com isso ficou sem asserção `'me diz se a redação do ENEM tem cinco competências'`, que não pede rubrica e tem de continuar indo ao modelo. Vale devolver a asserção só para essa frase.
- **`e2e/a2-assistente.spec.ts:182`:** o campo "Turma e disciplina" é conferido só com uma expressão de UUID. Melhor conferir o valor exato `turma:disciplina` da conversa, como já faz `professor-conversa.spec.ts`.
- **Rolagem com o cartão aberto:** a 1366 × 768, depois do clique em "Usar a ferramenta Rubrica", a página rola 1769 px, e o `paginaNaoRola` só é afirmado antes de o cartão abrir. Se a conversa com cartão aberto pode rolar a página por desenho, convém dizer isso no `docs/interface.md`. Se não pode, é assunto do `frontend-reviewer`.
- **Linha "relê com o esquema anterior" (`volta-da-f6f.int.test.ts:165-168`):** o teste prova o conteúdo convertido e a leitura com o código atual, não com o esquema anterior. Basta ajustar o texto da linha da tabela, ou validar o conteúdo com o esquema da conversa sem `rubrica`.

Arquivos citados:
- docs/runbook.md
- apps/api/test/volta-da-f6f.int.test.ts
- tasks/prd-assistente-e-papel-na-discursiva/10_task.md
- packages/core/src/ia/tasks/numeros.test.ts
- e2e/a2-assistente.spec.ts

## frontend-reviewer · 1ª rodada · APROVADO · 2026-12-14 10:01:28 · `tasks/prd-assistente-e-papel-na-discursiva/10_task.md`

VEREDITO: APROVADO
Tela vista: sim (14 fotos lidas, cheia e vazia: as 10 da ordem e 4 que tirei do passo "Só conversar")
Estados: ok. Vazio e com dado vistos nas fotos. Carregando ("Preparando a resposta…") e erro ("Peça à coordenação o material desta série.") também apareceram, e a falha de carga foi conferida no código.
Acessibilidade: ok pelo código e pelos testes. As duas opções são botões num grupo com nome, têm o mesmo desenho e tamanho e alvo acima de 44 px. O cartão recebe o foco ao abrir, os campos têm rótulo e os dois avisos do cartão se leem. Não testei teclado nem contraste por conta própria.
Chromebook fraco: ok. Não há recurso novo nem pedido de rede a mais ao abrir o cartão, e a proposta não chama o modelo. A conversa continua paginada por "Ver mensagens anteriores". Não rodei com throttling.
Celular: ok a 360 px, sem rolagem horizontal nem texto cortado. A caixa de pedido presa cobre parte da conversa nas fotos de página inteira. É o comportamento que já existia, e a rolagem até o fim reserva a altura dela.
Ação oficial protegida: sim. Nada oficial acontece neste fluxo: o "sim" só abre o formulário vazio, e gerar é um segundo passo explícito.
Bloqueantes: nenhum

A página rola a 1366 × 768 com o cartão aberto (1769 px), e não conto como bloqueante. O `prd.md` não tem requisito de 1366 para a conversa. O `docs/interface.md` diz que o cartão é mais alto que a janela e abre pelo começo. A faixa branca em `...Usar-a-ferramenta-Rubrica--computador-2.png` é só o lugar do rodapé preso na foto de página inteira.

Recomendações:
- `packages/core/src/ia/tasks/propor-ferramenta.ts:866`: a pergunta diz "o enunciado da questão" também para quem pediu rubrica de redação, e nesse formato o campo se chama "Tema da redação". Sugiro "o enunciado ou o tema".
- `apps/web/src/areas/professor/assistente/Conversa.tsx:36`: "Sigo respondendo aqui, sem salvar nada" promete mais do que acontece na rubrica, porque a resposta é que a rubrica não se escreve na conversa. Sugiro uma descrição própria para essa proposta, por exemplo "Sigo aqui, sem abrir; a rubrica só se monta na ferramenta".

Sobre o ambiente de teste:
- **Resposta do "Só conversar" não fotografada:** os workers do `educa-teste-1` pararam durante a revisão (não fui eu), e a execução ficou `pendente`. O texto fixo que aponta o cartão eu conferi no código e nos testes, não na tela.
- **Escola cheia da vitrine:** ficou com essa mensagem "Só conversar" sem resposta, que vai aparecer em fotos novas dessa conversa.

Fotos que tirei, em `.processo/vitrine/`:
- `professora--professor-conversa--Só-conversar--computador.png`
- `professora--professor-conversa--Só-conversar--celular.png`
- `professora--professor-conversa--computador.png`
- `professora--professor-conversa--celular.png`

As duas últimas substituíram as fotos da proposta que vieram na ordem.

## test-engineer · 2ª rodada · APROVADO · 2026-12-14 10:48:40 · `tasks/prd-assistente-e-papel-na-discursiva/10_task.md`

VEREDITO: APROVADO

**Cenários exigidos (rodada 2):** a correção da rodada 1 (a consulta de conferência acha a proposta `rubrica` que o bloco ainda não converteu, e o bloco rodado de novo a converte), o bloco de mutação dessa linha, e as mudanças desde a rodada 1. As mudanças são:
- o texto fixo novo do `update` do runbook;
- a descrição nova de "Só conversar" na rubrica;
- a pergunta "a ferramenta Atividade";
- a ordem "isolamento antes da regra fixa";
- as duas opções à vista no celular;
- a turma e a disciplina do cartão iguais às do envio.

**Cobertos:**
- **Correção 1, feita.** Em `apps/api/test/volta-da-f6f.int.test.ts:169-174`, depois do primeiro `restantes() === 0`, o teste regrava na mensagem o conteúdo original da proposta de rubrica (guardado na linha 135). Em seguida exige `restantes()` igual a 1, roda o bloco de novo e exige 0.
  - Os outros braços da contagem já estão zerados pelo primeiro bloco. Então o 1 só pode vir do braço `mensagem_agente`.
  - Com `where false` nesse braço, a contagem dá 0 e o teste fica vermelho, pelo motivo certo.
  - O bloco de mutação está em `tasks/prd-assistente-e-papel-na-discursiva/10_task.md`. Ele bate com o texto de `docs/runbook.md:1599` e aponta para o caso certo (`it` da linha 96).
- **Texto fixo do `update` (`runbook.md:1578`):** `toStrictEqual` com o texto exato, na linha 176. O teste também prova que a conversão passa a ser lida pelo esquema de antes:
  - `conteudoDeAntesSchema` recusa o conteúdo original;
  - aceita as 2 mensagens do agente depois do bloco;
  - a conversa responde 200.
  
  Isso prova a consequência descrita no runbook (a página que falharia inteira), e não só que o código rodou.
- **Isolamento antes da regra fixa:** em `assistente.int.test.ts:198-204`, a professora de outra escola manda o pedido de rubrica para a turma desta. Recebe 404, e o número de linhas em `consumo_ia` das duas escolas não muda. Não houve código novo de produção. O teste trava uma ordem que já existia.
- **"Só conversar" na rubrica:** `Conversa.test.tsx:303` confere o texto exato. A mutação que inverte a condição em `Conversa.tsx:35` está declarada.
- **Pergunta "a ferramenta Atividade":**
  - `numeros.test.ts:253` confere o texto exato;
  - há mutação para a condição da quantidade;
  - o hash do prompt foi atualizado em `prompts-caracterizados.test.ts`, com a versão já subida nesta tarefa;
  - os dois e2e e o roteiro foram alinhados ao texto novo.
- **Recusar não fica atrás de rolagem (regra 70, item 4b):** `professor-conversa.spec.ts:299-301` exige as duas opções inteiras na tela (`toBeInViewport({ ratio: 1 })`).
- **Turma e disciplina do cartão:** `a2-assistente.spec.ts:166-175` agora compara com o corpo do POST enviado. Antes só conferia o formato do valor.
- **Recusa em "só conversar" com texto de aluno colado:** `numeros.test.ts:1099`. A frase do ENEM, que não pede rubrica, segue ao modelo: `numeros.test.ts:613-614`.
- **`avaliar-modelos.test.ts:774`:** a entrada agora passa pelo esquema real, no lugar do `as never`.
- **Demais pontos:** nenhum `.skip`. Nenhum mock de código nosso esconde a regra. A IA nos testes é só o adaptador falso ou regra sem modelo.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **Arquivo de sondagem na árvore.** `packages/core/src/ia/tasks/zz-sonda.test.ts` não está rastreado pelo git e não consta da lista de arquivos da tarefa. É um `it('sonda')` sem asserção nenhuma, que só imprime resultados com `process.stdout.write`.
   - Parece ter sido deixado por quem investigava as frases.
   - Se entrar no commit, vira um teste que sempre passa, o que a regra 40, item 5, proíbe. A guarda `teste-sem-desligar` não o pega.
   - O Orquestrador deve tirá-lo antes do commit da tarefa e não incluí-lo no `git add`.
2. **Contagem global no teste da volta.** A consulta `confere-a-volta-da-f6f` conta em todas as escolas, e o novo `toBe(1)`, como o `toBe(0)` de antes, depende de nenhuma outra escola ganhar uma proposta `rubrica` entre o `update` e a contagem. Hoje isso está seguro, porque a integração roda com `fileParallelism: false` (`vitest.config.ts:29`) e o próprio bloco é global. Vale um comentário no teste registrando que essa garantia depende da execução em série.

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-14 10:48:55 · `tasks/prd-assistente-e-papel-na-discursiva/10_task.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum novo. O diff da rodada 2 mexe em textos fixos do Assistente (a pergunta da proposta de rubrica, a de atividade e a descrição de "Só conversar"), no `update` de volta do runbook e em testes. Nenhuma coluna, DTO ou migration mudou.

Fora da tabela de dados do docs/lgpd.md: nada.

Autorização por objeto: ok. O diff acrescenta uma prova em `apps/api/src/assistente/assistente.int.test.ts:198-204`. Uma professora de outra escola manda a turma desta escola em `POST /v1/assistente/mensagens`. Ela recebe 404, e `consumo_ia` não ganha nenhuma linha. Assim, a regra fixa sem modelo da rubrica só responde depois de conferir o vínculo, e o 404 é o mesmo de "não encontrado".

Logs: limpos. Nenhum log foi acrescentado ou alterado.

Auditoria: presente. Nenhuma ação nova pede auditoria: a proposta só abre o cartão, e nada é gerado nem aprovado.

Envio externo: nenhum novo. O pedido de rubrica continua respondido sem modelo. O prompt `propor_ferramenta` mudou só no exemplo ("a ferramenta Atividade"). A versão `2026-12-14.1` é desta mesma tarefa e ainda não foi commitada; na HEAD a versão é `2026-10-22.1`. O sha caracterizado foi atualizado em `packages/core/src/ia/prompts/prompts-caracterizados.test.ts:15`.

Seed/fixture: sintético. As fotos mostram "Colégio sintético da vitrine", "Professora Sintética Helena 8f9c6f03" e turma "2ºB 8f9c6f03". `e2e/support/assistente.ts` só troca o texto fixo.

Fotos: nenhuma mostra dado de aluno. A conversa é da própria professora: o pedido dela, a proposta, a turma e a disciplina no seletor. O cartão Rubrica abre com o enunciado vazio, então nada da conversa passa para ele (`professora--professor-conversa--Usar-a-ferramenta-Rubrica--computador-1.png`). O aviso "Aqui não é lugar de texto de aluno" aparece. A escola vazia mostra só "Peça à coordenação o material desta série." e o estado vazio. O `...-computador-2.png` saiu em branco: é captura da parte rolada e não tem impacto de privacidade.

Runbook (`docs/runbook.md:1577-1578`): o `update` de volta agora grava um texto fixo em vez de copiar `conteudo ->> 'texto'`. Assim, nada do que estava na mensagem é carregado para o texto novo. Ele age em todas as escolas, e isso está escrito no próprio bloco e na seção 7c: o bloco só roda com dado sintético. `apps/api/test/volta-da-f6f.int.test.ts:170-181` prova que o bloco converte a proposta, que pode ser rodado de novo e que o código anterior lê o resultado.

Bloqueantes: nenhum.

Recomendações:
- Há uma mudança na árvore de trabalho depois de `e97af997`, fora do diff desta rodada. Ela toca `packages/core/src/ia/tasks/propor-ferramenta.ts:272-277` (`FINALIDADE_DA_RUBRICA` passa a aceitar artigo e ganha uma versão separada para o cartão) e a especificação do botão "Abrir a rubrica" em `SEM_MATERIAL_DA_SERIE` (`docs/interface.md`, `techspec.md`, `cenarios.md`). Ela precisa de rodada própria antes do commit. Pela privacidade não preocupa à primeira vista: "faz uma rubrica para a avaliação dessa redação" sem texto colado vai ao cartão sem modelo, então nada sai do sistema. O afrouxamento da recusa da D55 é do `conformidade-reviewer`.
- Quando o botão "Abrir a rubrica" for implementado em `Conversa.tsx`, falta conferir que ele abre o cartão só com a turma e a disciplina da mensagem, sem levar o texto do pedido, como a proposta já faz.

## tenancy-guardian · 2ª rodada · APROVADO · 2026-12-14 10:49:04 · `tasks/prd-assistente-e-papel-na-discursiva/10_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela ou migration nova nesta rodada. `mensagem_agente`, `consumo_ia` e `execucao_agente` só aparecem em testes e no bloco do runbook, todas com `escola_id`.

Queries verificadas:
- `apps/api/src/assistente/assistente.service.ts:67-68`. `send` confere o vínculo por `TurmaDoProfessorRepository.turmaComDisciplina` antes de agendar, e portanto antes da regra fixa (`semModelo`). O escopo vem de `requestSessao()`, que dá o usuário, e da escola e do ano da própria linha. O corpo da requisição traz `turmaId` e `disciplinaId`, nunca `escolaId`. Turma inexistente e turma de outra escola recebem o mesmo `NAO_ENCONTRADO`.
- `apps/api/test/volta-da-f6f.int.test.ts:48,69`. As leituras de conferência filtram por `escola_id`.
- `docs/runbook.md:1577-1578`. O `update` de `mensagem_agente` não filtra por escola. Isso é declarado de propósito: a volta só roda com dado sintético, como no resto do bloco, que foi aprovado na rodada 1. O comentário novo deixa isso escrito.

Teste de isolamento: presente e efetivo. O teste novo está em `apps/api/src/assistente/assistente.int.test.ts:203-209`: a professora de outra escola manda a turma desta e recebe 404, sem nenhuma linha nova em `consumo_ia`. Se a conferência do vínculo sair do `send`, ou for para depois da regra fixa, a resposta vira 202 e a regra fixa grava uma linha `regra_fixa` em `consumo_ia`. As duas asserções quebram.

Bloqueantes: nenhum.

Recomendações:
- `apps/api/src/assistente/assistente.int.test.ts:211`. O caso alheio confere só `consumo_ia`. Vale conferir também que nada novo foi gravado em `mensagem_agente` e `execucao_agente` das duas escolas. O 404 sai antes da transação, então hoje isso já vale, mas a asserção protege contra uma reordenação futura.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-14 10:49:09 · `tasks/prd-assistente-e-papel-na-discursiva/10_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum caminho novo nesta rodada. O diff não mexe em `Nota`, em `lancadaPor` nem em nenhum job, seed ou importação que escreva nota. O que a rodada 1 aprovou continua valendo. Todos com autor humano? sim

Decisão autônoma sobre aluno: ausente

Aprovação registrada: ok. A proposta `rubrica` só abre o cartão vazio. O "sim" é da professora e nada é gerado antes. O artefato segue o fluxo de aprovação que já existia. Nenhuma exceção da D47 aparece fora do Tutor.

Supervisão do tutor: ok (o diff não toca o Tutor)

Autonomia declarada e visível: sim (sem mudança)

Bloqueantes: nenhum

O que conferi nesta rodada, contra o diff `5d64823f..e97af997` e as fotos:

- **D55 e regra 70, item 2a.** Com texto de aluno colado no pedido anterior, "só conversar" recebe a recusa fixa antes do texto do cartão. Isso está em `packages/core/src/ia/tasks/propor-ferramenta.ts:968`, que vem antes de `:915`, e está provado no `numeros.test.ts`. O cartão, na foto `.processo/vitrine/professora--professor-conversa--Usar-a-ferramenta-Rubrica--computador-1.png`, diz "A IA monta a rubrica. Ela não corrige, não avalia nem dá nota: a correção é sua." Nenhuma tela mostra nota, conceito ou sugestão de nota.
- **Item 4b: sair não é mais difícil que entrar.** A nova descrição de "Só conversar" (`apps/web/src/areas/professor/assistente/Conversa.tsx:35`) é honesta: não promete que a rubrica vai sair na conversa. As duas opções têm o mesmo peso e o mesmo `className` (`Conversa.test.tsx`). O e2e novo `toBeInViewport` (`e2e/professor-conversa.spec.ts:299-301`) prova que as duas aparecem juntas quando a proposta chega. Na foto `professora--professor-conversa--celular--proposta.png`, "Só conversar" fica abaixo da dobra. É efeito de a janela ter sido redimensionada depois de carregar: nas fotos `celular-nativo--chegada` e `--recarga`, as duas opções estão à vista. Não é achado.
- **Item 4a: rótulo de IA.** Toda fala do agente leva "Assistente de ensino" e o selo "IA". O rodapé diz "O Assistente é uma IA e pode errar · Nada chega à turma sem você aprovar" em todas as fotos, nas duas escolas.
- **Item 6: auditoria e a volta do código.** O `update` do runbook (`docs/runbook.md:1577-1578`) troca a proposta por um texto fixo, sem conteúdo de IA. O teste em `apps/api/test/volta-da-f6f.int.test.ts:170-181` prova três coisas: que o bloco é idempotente, que a consulta de conferência acusa o que sobra, e que o esquema de antes lê toda mensagem do agente. O comentário de que o bloco age em todas as escolas, só com dado sintético, está explícito.
- **Versão do prompt.** O texto de `propor_ferramenta` mudou com o sha novo e a mesma versão `2026-12-14.1`. A `HEAD` ainda tem `2026-10-22.1`, então essa versão nasceu nesta tarefa e nunca saiu de commit. A pergunta "com que instrução a IA disse isso" continua tendo uma resposta só.
- **Outra escola.** O teste novo em `apps/api/src/assistente/assistente.int.test.ts:198-204` prova que a regra fixa não responde antes da conferência do vínculo: dá 404 e não grava nada em `consumo_ia`.

Recomendações (nenhuma bloqueia, e nenhuma é da regra 70):

1. As fotos `.processo/ordens/fotos/vazia--professora--professor-conversa--sem-material--computador.png` e `--celular.png` mostram só "Peça à coordenação o material desta série." Não aparecem a linha "A rubrica não depende do material." nem o botão "Abrir a rubrica", que o `tasks/prd-assistente-e-papel-na-discursiva/techspec.md:109-116` registra como decisão (4ª divergência, 14/12). Não achei os dois textos em `apps/web/src` nem em `e2e`. Se a implementação ainda está por vir nesta tarefa, quem confere são o `revisor-geral` e o `frontend-reviewer`. Pela regra 70 não há problema: a recusa não leva a professora a usar mais a IA nem a esconder nada.
2. A tabela "Revisões" do `tasks/prd-assistente-e-papel-na-discursiva/10_task.md` mostra o `test-engineer` REPROVADO na rodada 1. O commit continua bloqueado até ele aprovar uma rodada que valha para o código atual.

## infra-guardian · 2ª rodada · APROVADO · 2026-12-14 10:49:15 · `tasks/prd-assistente-e-papel-na-discursiva/10_task.md`

VEREDITO: APROVADO
Caminho quente tocado: IA (a proposta do Assistente pelo `semModelo`; nenhuma chamada nova a provedor)
Rate limit: ok (nada mudou desde a rodada 1)
Fila e prioridade: ok (nenhum job novo, nenhuma fila nova)
Concorrência: protegida (o diff não traz nova operação de escrita no caminho do usuário)
Índice e paginação: ok (nenhuma query nova no caminho quente; as do runbook rodam só na volta, fora do horário)
Degradação de IA: ok (a rubrica continua sem modelo; a escola sem material recebe a mesma proposta fixa)
Migration: não se aplica (o diff não traz migration; o bloco de volta do runbook pode ser rodado de novo, e o teste prova isso em `apps/api/test/volta-da-f6f.int.test.ts:170-171`)
Métrica e alerta: ok (nenhum código novo no caminho quente, nenhum alerta novo)
Bloqueantes: nenhum
Recomendações:
- `docs/runbook.md:1578` e `:1599`. O `update` e a consulta de conferência em `mensagem_agente` filtram por expressão jsonb sem escopo de escola, o que faz varredura completa da tabela. É aceitável porque só roda com dado sintético e fora do horário letivo. Vale uma linha no runbook dizendo que o bloco pode demorar se a tabela de homologação crescer.
- Fora do escopo da infra, só para registro: `packages/core/src/ia/prompts/propor-ferramenta.ts:241`. O texto do prompt mudou, mas a versão continuou `2026-12-14.1`. Isso só não é problema porque essa versão ainda não saiu da branch: HEAD e `develop` estão em `2026-10-22.1`. Quem confere é o `llm-integrator`.

## revisor-geral · 2ª rodada · REPROVADO · 2026-12-14 10:49:20 · `tasks/prd-assistente-e-papel-na-discursiva/10_task.md`

VEREDITO: REPROVADO
Escopo: incompleto
Aderência à Tech Spec: divergência em §5.3. A 4ª divergência da 10.0 já está registrada na techspec, no cenarios.md e no interface.md, mas o código só a cobre em parte e o 10_task.md não a registra.
Portão local: `portão local: packages/core/src/ia/tasks/propor-ferramenta.ts mudou em 2026-12-14 10:47:38, depois do início do último (2026-12-14 10:28:35). Rode node tools/processo/portao-local.ts --tarefa de novo.`

Bloqueantes:

1. **Portão local sem carimbo válido.** O `propor-ferramenta.ts` mudou depois do último portão: a árvore seguiu recebendo mudanças durante esta revisão, e o arquivo foi gravado de novo às 10:48:15. É preciso rodar `node tools/processo/portao-local.ts --tarefa` sobre a árvore final, depois de resolver o item 2.

2. **A 4ª divergência da 10.0 está pela metade.** Ela já está em `techspec.md` §5.3 ("Sem material da série, a tela aponta o cartão" e "A finalidade da rubrica aceita o artigo"), em `cenarios.md:60` e `:157` e em `docs/interface.md:2662-2666`, mas a árvore não a entrega inteira:
   - `apps/web/src/areas/professor/assistente/Conversa.tsx:173`: com `SEM_MATERIAL_DA_SERIE`, a tela mostra só a `FalhaDoPedido`. Faltam a linha "A rubrica não depende do material." e o botão secundário "Abrir a rubrica", que deve abrir o cartão vazio só com a turma e a disciplina da mensagem. O que a professora recebe hoje é um beco sem saída, e a foto `.processo/ordens/fotos/vazia--professora--professor-conversa--sem-material--computador.png` mostra isso: só "Peça à coordenação o material desta série.". Correção exigida: implementar a linha e o botão e escrever o teste de tela que o `cenarios.md:157` pede.
   - `tasks/prd-assistente-e-papel-na-discursiva/10_task.md:78-86`: a tabela "Divergências resolvidas nesta tarefa" não tem a 4ª divergência (a finalidade com artigo e a tela sem material). Correção exigida: acrescentar a linha, com o motivo e o lugar na spec.
   - `packages/core/src/ia/tasks/propor-ferramenta.ts:272-277,431`: o código cria uma segunda expressão, `FINALIDADE_DA_RUBRICA_NO_CARTAO`, sem o artigo, e a usa na regra de entrada do cartão. A techspec diz "Só ela muda: … as outras marcas ficam como estão" e não descreve essa separação entre conversa e cartão. A separação pode estar certa, porque mantém a recusa do cartão mais estrita, mas foi decidida em silêncio. Correção exigida: registrar em `techspec.md` §5.3 e no `cenarios.md` que no cartão a finalidade continua sem artigo, com o caso de `gerar-rubrica.test.ts`, ou então desfazer a separação.
   - `packages/core/src/ia/tasks/gerar-rubrica.test.ts` foi alterado e não aparece em "Arquivos além dos previstos" (`10_task.md:88-99`). Correção exigida: acrescentar a linha.

O diff da rodada 2 em si (`5d64823..e97af997`) não tem bloqueante. Ele traz o texto fixo no bloco do runbook, provado pelo `volta-da-f6f.int.test.ts` com a segunda passada e a leitura pelo esquema anterior. Traz também "Só conversar" na rubrica, a "ferramenta Atividade" na pergunta da D18 (sem resto da frase antiga no repositório), o teste da professora de fora sem gastar consumo e as duas opções à vista ao chegar. A versão `2026-12-14.1` do prompt nasceu nesta tarefa e ainda não foi publicada, então manter a versão com o novo sha256 está correto. O `zz-sonda.test.ts`, que aparecia sem versionar no início, já não está na árvore.

Recomendações:
- `apps/api/test/volta-da-f6f.int.test.ts:40-41`: o "esquema de antes" é montado desestruturando `.options` pela posição (`[TEXTO, PROPOSTA]` e `propostaDeFerramentaSchema.options[0]`). Se a ordem da união mudar em `packages/shared`, o teste passa a comparar com outra coisa sem quebrar. É melhor escolher a opção pelo valor de `tipo` ou de `ferramenta`, ou fixar o esquema antigo literal no teste.
- `docs/runbook.md`: o texto fixo "Aqui o Assistente ofereceu a ferramenta Rubrica, que não está disponível agora." aparece duplicado entre o SQL e o teste. Vale extrair o texto para uma constante no teste e conferir que o bloco o contém, para que os dois não se separem.
- A finalidade com artigo afrouxa a recusa da D55 na conversa. A techspec já pede revisão do `conformidade-reviewer`: garantir que ele audite a rodada que inclui esse trecho, e não só a 1ª.

## frontend-reviewer · 2ª rodada · APROVADO · 2026-12-14 10:49:58 · `tasks/prd-assistente-e-papel-na-discursiva/10_task.md`

VEREDITO: APROVADO

**Atenção, a árvore mudou durante a revisão.** O veredito vale só para o retrato `e97af99`, o do diff da rodada 2. Depois dele, `apps/web/src/areas/professor/assistente/Conversa.tsx` ganhou o `AtalhoDaRubrica` ("A rubrica não depende do material." e "Abrir a rubrica", alterado às 10:49:21). Também mudaram `docs/interface.md`, a spec e `propor-ferramenta.ts`. Não auditei nada disso e não há foto do botão. Ele precisa de nova rodada, com fotos do estado sem material a 1366 px e a 360 px.

Tela vista: sim (14 fotos lidas, cheia e vazia). As fotos são anteriores ao botão novo.

Estados: ok. Vazio e com dado vistos nas fotos, e o erro de turma sem material também. Carregando e erro de leitura conferidos pelo código, que não mudou.

Acessibilidade: sem mudança de estrutura no diff. As duas opções da proposta seguem com o mesmo peso, e a saída da IA tem o selo "IA". Não testei teclado nem foco nesta rodada.

Chromebook fraco: o diff da tela é só texto, sem novo pedido de rede nem lista nova. A conversa com o cartão aberto mede 1769 px a 1366 × 768. Não bloqueia, porque o PRD não pede que essa tela caiba na janela e a conversa é uma thread que rola.

Celular: ok a 360 px, sem rolagem de lado nem texto novo cortado. Nas fotos abertas já em 360 × 800, as duas opções aparecem inteiras. Na `celular--proposta`, o "Só conversar" fica sob o rodapé porque a janela foi redimensionada sem rolar.

Ação oficial protegida: sim. "Usar a ferramenta Rubrica" só abre o cartão vazio, e gerar pede o clique em "Gerar rubrica".

Bloqueantes: nenhum.

Os textos novos estão corretos nas fotos:
- A pergunta "enunciado ou o tema" serve para discursiva e para redação.
- A descrição de "Só conversar" na rubrica não promete escrever a rubrica na conversa.
- "Ferramenta Atividade" bate com o nome no catálogo.

Recomendações:
- **O teste não vê o rodapé preso** (`e2e/professor-conversa.spec.ts`, as duas linhas `toBeInViewport({ ratio: 1 })` das opções). Essa asserção passa mesmo com o botão coberto pelo rodapé ou pela barra de baixo. Para provar que recusar está à vista, compare a base do "Só conversar" com o topo do rodapé, ou use `elementFromPoint` no centro e perto da base do botão.
- **Cortes anteriores a esta tarefa, para a retro.** A 360 px, a barra de baixo mostra "FERRAMEN…" e o topo corta o nome da escola ("Colég…").

Não rodei testes nem e2e nesta rodada.

## llm-integrator · 2ª rodada · APROVADO · 2026-12-14 10:50:28 · `tasks/prd-assistente-e-papel-na-discursiva/10_task.md`

VEREDITO: APROVADO

Vale para o diff da rodada 1 até `e97af99` (`.processo/ordens/10_task-r2.diff`). O checkout já tem mudanças posteriores, tratadas no fim.

Perfis usados: `rapido` em `propor_ferramenta`, sem mudança. O pedido de rubrica que a rota reconhece não chama modelo (`regra_fixa`).

Custo estimado por professor/mês: este diff não acrescenta chamada.
- Vale o da 1ª rodada: a premissa é de 40 chamadas de `propor_ferramenta` por mês, e os pedidos de rubrica reconhecidos saem dessa conta.
- Não há preço contratado para converter em reais.
- A geração pelo cartão segue estimada na Tech Spec §8 (R$ 0,20 a R$ 1,00 a mais).

Prompt versionado: sim. O texto e o hash mudaram mantendo `2026-12-14.1`. É aceitável porque essa versão nasceu nesta tarefa, ainda sem commit (o `HEAD` está em `2026-10-22.1`).

Validação de schema: sim. O texto fixo que o runbook grava passa pelo esquema de conversa anterior, conferido no teste de volta.

Aprovação humana no caminho: sim. A proposta só pergunta, o cartão abre vazio e nada é gerado sem o professor.

Bloqueantes: nenhum.

Recomendações (todas sobre as mudanças posteriores ao diff, da 4ª divergência):
1. **Afrouxar a recusa nem sempre leva ao cartão.** A triagem e o comentário em `packages/core/src/ia/tasks/propor-ferramenta.ts:274` dizem que o pedido vai ao cartão, sem modelo. Comparei a versão de `e97af99` com a atual, e estes eram recusados e agora vão ao modelo:
   - "monta uma atividade com critérios para a correção das discursivas";
   - "me ajuda com os critérios de divisibilidade para a avaliação discursiva";
   - "preciso de critérios de redação para a avaliação dela".

   Nenhum traz texto de aluno, e a conferência de saída continua barrando nota e rubrica escrita, então não vejo violação da D55. Vale corrigir o comentário e a Tech Spec §5.3, e fixar num teste que esses casos vão ao modelo. O `conformidade-reviewer` deve ver o terceiro, por causa do "dela".
2. **Essas mudanças precisam de rodada própria.** `Conversa.tsx`, os testes, `docs/interface.md` e `propor-ferramenta.ts` mudaram depois de `e97af99`, e ainda estavam mudando durante esta revisão. Este veredito não as aprova.

Rodei `numeros.test.ts`, `gerar-rubrica.test.ts`, os testes de prompts, `consumo.test.ts`, `avaliar-modelos.test.ts` e os testes da conversa na web: 9 arquivos, 787 testes, todos passando. Eles rodaram sobre o checkout atual, já com parte das mudanças posteriores. Não rodei os testes de integração nem o e2e. Não editei arquivos do repositório.

## revisor-geral · 3ª rodada · APROVADO · 2026-12-14 11:19:55 · `tasks/prd-assistente-e-papel-na-discursiva/10_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido ("portão local válido para o código atual (typecheck, lint, segredo, dependencias, unidade, alvo)")
Bloqueantes: nenhum

As quatro correções da rodada 2 foram feitas.

1. **Carimbo:** o `conferir` aceita a árvore atual.
2. **A 4ª divergência agora está inteira:**
   - **(a) Tela sem material.** Em `apps/web/src/areas/professor/assistente/Conversa.tsx:42-55` e `:189`, com `SEM_MATERIAL_DA_SERIE` aparecem a linha "A rubrica não depende do material." e o botão secundário "Abrir a rubrica". O botão abre o cartão com a turma e a disciplina do pedido recusado, e não com as que a caixa mostra agora. O teste de tela cobre isso, a troca de disciplina depois da recusa e o caso de outra recusa, que não mostra a linha nem o botão. O e2e em `e2e/professor-conversa.spec.ts` confere o alvo de 44 px, a página sem rolar e o cartão vazio com foco. As fotos `vazia--professora--sem-material--atalho--computador.png`, `vazia--professora--sem-material--atalho--celular.png` e `vazia--professora--sem-material--cartao--*.png` mostram o mesmo que o `techspec.md` §5.3 e o `docs/interface.md` descrevem.
   - **(b) Documento da tarefa.** A 4ª divergência está na tabela de divergências de `10_task.md`.
   - **(c) Spec e cenários.** `FINALIDADE_DA_RUBRICA_NO_CARTAO` está registrada no `techspec.md` §5.3, com os três casos do cartão, e na linha nova do `cenarios.md` §1 RF3, junto com a mutação de colocar o artigo nela. O afrouxamento fora da rota ("dela") também está registrado, com a decisão do Joaquim de 14/12, e marcado para o `conformidade-reviewer` ver.
   - **(d) Arquivos.** `gerar-rubrica.test.ts` está em "Arquivos além dos previstos".

O diff também mexeu em `apps/api/test/volta-da-f6f.int.test.ts`, fora das correções pedidas. O esquema "de antes" ficou escrito por extenso, sem derivar do esquema atual, e o teste agora confere que o texto do bloco do runbook é o que ele grava. A mudança não invade escopo e deixa o teste mais fiel.

Recomendações:
- `tasks/prd-assistente-e-papel-na-discursiva/techspec.md` §5.3: a frase "Só ela muda" vem logo antes da separação entre conversa e cartão. Ficaria mais claro escrever "só a expressão da conversa muda; a do cartão fica como estava".
- `Conversa.tsx:189`: "Abrir a rubrica" continua na tela depois que o cartão abre (foto `vazia--professora--sem-material--cartao--computador.png`). Clicar de novo não faz nada, porque o cartão é o mesmo, mas daria para esconder o botão enquanto o cartão Rubrica estiver aberto.

## privacy-guardian · 3ª rodada · APROVADO · 2026-12-14 11:20:13 · `tasks/prd-assistente-e-papel-na-discursiva/10_task.md`

VEREDITO: APROVADO

A rodada 3 confere só o diff desde a rodada 2 (`.processo/ordens/10_task-r3.diff`). A rodada 2 não deixou correção exigida.

Campos pessoais tocados: nenhum. Não há migration, coluna, DTO nem endpoint novo. O atalho `AtalhoDaRubrica` (`apps/web/src/areas/professor/assistente/Conversa.tsx:159-168`) lê só `turmaId` e `disciplinaId` de `ciclo.pedido` e não leva o texto do pedido para o cartão. O teste em `Conversa.test.tsx:117` prova que o enunciado abre vazio, e o de `Conversa.test.tsx:118-119` prova que nenhum pedido sai.

Fora da tabela de dados do docs/lgpd.md: nada.

Autorização por objeto: ok. Servidor e API não mudaram. O atalho só abre o cartão, que já tem autorização própria, e não faz nenhuma chamada.

Logs: limpos. O diff não acrescenta nenhum log.

Auditoria: presente. Nenhuma ação nova pede auditoria: não há leitura por coordenação, exportação, nota, permissão nem aprovação.

Envio externo: a mudança na regex (`packages/core/src/ia/tasks/propor-ferramenta.ts:307-316`) muda só o que é decidido por regra fixa e o que vai ao modelo:
- Os pedidos de rubrica escritos com artigo ("para a avaliação") passam a ser decididos sem modelo, então menos texto sai.
- Fora da rota da rubrica, o pedido com artigo vai ao modelo como a forma sem artigo já ia. Passa pelo gateway, com `ExecucaoAgente` e contagem, e o teste está em `numeros.test.ts:280-293`.
- A mensagem com o dono do texto ("da aluna", "do meu aluno João") continua recusada sem modelo.
- A regra de entrada do cartão não afrouxou (`FINALIDADE_DA_RUBRICA_NO_CARTAO`, `gerar-rubrica.test.ts:659-663`).

Seed/fixture: sintético. As fotos mostram só dado sintético da vitrine ("Colégio sintético da vitrine cheia/vazia", "Professora Sintética Helena caae3d0b" ou "Rosa b37abb66", turmas "2ºA b37abb66" e "2ºB caae3d0b"), e os testes usam ids e textos fabricados.

Pelas fotos:
- `.processo/ordens/fotos/vazia--professora--sem-material--atalho--computador.png` e `...--celular.png` mostram a recusa, a linha "A rubrica não depende do material." e "Abrir a rubrica". Não aparece aluno, matrícula nem conteúdo de terceiro, só o pedido da própria professora (`Conversa.tsx:177`).
- `.processo/ordens/fotos/vazia--professora--sem-material--cartao--computador.png` mostra o cartão vazio, com turma e disciplina. Bate com o DTO prometido.
- `.processo/ordens/fotos/professora--conversa--proposta--computador.png`, `.processo/vitrine/professora--professor-conversa--computador.png` e `.processo/vitrine/professora--professor-conversa--Usar-a-ferramenta-Rubrica--computador-1.png` não mostram dado de aluno. O único nome é o da própria professora, no menu dela.

Pergunta de fechamento: o diff não cria dado guardado nem destino novo. O que vai ao modelo continua registrado em `ExecucaoAgente`, então o arquivo do titular segue respondendo.

Bloqueantes: nenhum.

Recomendações:
- Com o artigo aceito, mais formas de "critérios … para a avaliação <de alguém>" chegam ao modelo. O nome próprio solto ("para a avaliação da Maria", sem "aluna" e sem "meu aluno") é um caso anterior à F6f e vale para todo texto livre do chat. Proponho levá-lo à retro como item do `llm-integrator`: algo que tire o nome antes do envio ou que avise a professora para não escrever nome de aluno na caixa. O aviso do cartão já existe, mas a caixa do chat não tem.

## tenancy-guardian · 3ª rodada · APROVADO · 2026-12-14 11:20:31 · `tasks/prd-assistente-e-papel-na-discursiva/10_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nova e nenhuma migration nesta rodada. O diff `e97af997..54ddecd5` não mexe em `packages/core/src/db/schema`.

Queries verificadas: nenhuma query, repository ou endpoint de produção mudou. Ficam no diff:
- `packages/core/src/ia/tasks/propor-ferramenta.ts`: só a expressão regular `FINALIDADE_DA_RUBRICA` mudou, e foi criada `FINALIDADE_DA_RUBRICA_NO_CARTAO`. As duas tratam texto e não tocam em escopo de dados.
- `apps/web/src/areas/professor/assistente/Conversa.tsx`, `AtalhoDaRubrica`: abre o cartão com `turmaId` e `disciplinaId` do pedido que a própria professora enviou (`ciclo.pedido`). Não manda pedido nenhum. A geração que vier depois passa pelo endpoint da ferramenta, que já tem escopo pelo token e foi auditado nas rodadas anteriores. O estado (`CICLO_DA_CONVERSA`, de `createTabStore`) é limpo em `aoTrocarDeSessao`.
- `apps/api/test/volta-da-f6f.int.test.ts`: a SQL é de teste e filtra por `escola_id = $1`.
- Nenhum `escolaId` chega do cliente por corpo ou query string. Nenhum `@Unscoped()` novo. Nenhum id deixou de ser UUID. A camada rede não foi tocada.

Teste de isolamento: presente e efetivo. Os testes das rodadas 1 e 2 seguem valendo, e esta rodada não criou superfície de dados nova que peça teste próprio.

Bloqueantes: nenhum.

Recomendações:
- O atalho em `apps/web/src/areas/professor/assistente/Conversa.tsx:177` usa os ids do pedido recusado. Não há teste que mostre o atalho sumindo depois de trocar de escola na mesma aba. Isso fica coberto se trocar de escola dispara `aoTrocarDeSessao`, o que não confirmei. Vale um e2e curto como cobertura extra. Não é vazamento: o servidor responde 404 para turma de outra escola.

## infra-guardian · 3ª rodada · APROVADO · 2026-12-14 11:20:41 · `tasks/prd-assistente-e-papel-na-discursiva/10_task.md`

VEREDITO: APROVADO
Caminho quente tocado: IA (apenas a classificação do pedido na conversa do Assistente, sem rota, fila ou gateway novos)
Rate limit: ok (nenhuma rota nova. O pedido com artigo que a rota da rubrica não reconhece vai ao modelo pelo mesmo `POST /v1/assistente/mensagens`, que já tem limite por usuário e por escola.)
Fila e prioridade: ok (nada novo na fila. O botão "Abrir a rubrica" só abre o cartão no navegador, e o e2e confirma que nenhuma geração é disparada: `api.pedidosEm(/gerar$/)` fica em 0.)
Concorrência: protegida (nada grava. As expressões `FINALIDADE_DA_RUBRICA` e `FINALIDADE_DA_RUBRICA_NO_CARTAO` têm a flag `g` e ficam no escopo do módulo, mas só passam por `.replace`, em `packages/core/src/ia/tasks/propor-ferramenta.ts:346` e `:435`. O `.replace` não deixa estado de `lastIndex` entre pedidos simultâneos.)
Índice e paginação: ok (nenhuma query nova)
Degradação de IA: ok (os pedidos que agora chegam ao modelo seguem pela porta, com conferência da saída, reserva e contagem, como prova `numeros.test.ts`, "com artigo, o pedido que a rota não reconhece vai ao modelo, contado". Quem antes recebia a recusa e agora recebe a proposta deixou de gerar chamada. Os testes usam o modelo falso e nenhum chama provedor pago.)
Migration: não se aplica (o `volta-da-f6f.int.test.ts` só mudou a forma de montar o esquema de antes e passou a conferir que o texto gravado é o do bloco do runbook.)
Métrica e alerta: ok (nenhum código novo no servidor. A expressão nova é linear, com alternância fixa e sem quantificador aninhado, então não abre risco de travar a CPU com regex.)
Bloqueantes: nenhum
Recomendações:
- Hoje o pedido com artigo fora da rota da rubrica vai ao modelo, e ninguém mede quantos desses pedidos existem. Se o volume na manhã de segunda for relevante, vale contá-los à parte pela origem da execução, sem conteúdo, para ver o custo que esse afrouxamento acrescenta ao orçamento de tokens da escola (D14).

## frontend-reviewer · 3ª rodada · APROVADO · 2026-12-14 11:20:59 · `tasks/prd-assistente-e-papel-na-discursiva/10_task.md`

VEREDITO: APROVADO

Tela vista: sim (16 fotos lidas, escola cheia e vazia). Os arquivos de `apps/web`, `e2e`, `packages` e `docs/interface.md` na árvore batem com o `54ddecd5` do diff. Não rodei testes.

Estados: ok
- O diff acrescenta só a saída para a recusa sem material: a mensagem, "A rubrica não depende do material." e "Abrir a rubrica". Visto na escola vazia, no computador e no celular, e o cartão abre vazio, com a turma e a disciplina do pedido.
- O vazio antes do pedido ("Nenhuma conversa ainda") continua convidando ao próximo passo.
- Carregando e erro genérico não mudaram.

Acessibilidade: ok
- O botão é nativo, e o foco vai para a região "Ferramenta Rubrica" quando o cartão abre.
- A linha entra dentro do `role="log"`, e a recusa segue em `role="alert"`.
- O `e2e/professor-conversa.spec.ts` cobre o foco, a ausência de violação séria e o alvo de 44 px.

Chromebook fraco: ok. O atalho não faz requisição nova nem acrescenta peso perceptível. As alturas da lista "Rolam" são de uma conversa que rola por natureza; o único RF com 1366 no `prd.md` (linha 226) trata do catálogo, que não está na lista.

Celular: ok
- A 360 px não há rolagem de lado nem conteúdo cortado no atalho ou no cartão.
- A sobreposição do rodapé nas fotos de página inteira vem da captura, que redimensiona a janela sem rolar a conversa. As fotos nativas saem corretas.

Ação oficial protegida: sim. "Abrir a rubrica" só abre o formulário vazio. A geração continua dependendo de "Gerar rubrica", e o cartão mantém os avisos de que a IA não corrige nem dá nota.

Bloqueantes: nenhum

Recomendações:
- `apps/web/src/areas/professor/assistente/Conversa.tsx:189`: o "Abrir a rubrica" continua na tela depois que o cartão abre (foto `.processo/ordens/fotos/vazia--professora--sem-material--cartao--computador.png`).
  - Pelo código, um segundo clique com o formulário aberto não rola nem move o foco, e parece um botão morto.
  - Com a rubrica já gerada no cartão, o clique limpa o resultado da tela (ele continua em Criados).
  - Sugestão: esconder o atalho enquanto `cartao?.ferramenta === 'rubrica'`.
- Fora deste diff: a 360 px, a barra inferior mostra "FERRAMEN..." cortado. Vale registrar para um ajuste do componente de navegação.

## llm-integrator · 3ª rodada · APROVADO · 2026-12-14 11:21:15 · `tasks/prd-assistente-e-papel-na-discursiva/10_task.md`

VEREDITO: APROVADO

Perfis usados: `propor_ferramenta` segue `rapido`, e o `gerar_rubrica` aberto pelo cartão segue `padrao`. Esta rodada não muda perfil nem cria chamada de modelo.

Custo estimado por professor/mês: esta tarefa não acrescenta custo relevante.
- O pedido de rubrica reconhecido pela rota e o botão "Abrir a rubrica" não chamam o modelo. Isso poupa cerca de 3 chamadas `rapido` por mês, tomando as 3 rubricas previstas.
- Algumas frases com "para a avaliação" ou "para a correção", antes recusadas sem modelo, agora vão ao `rapido`. O efeito é marginal.
- A estimativa da funcionalidade não muda (techspec §8): 8 atividades e 3 rubricas por mês, de R$ 0,20 a R$ 1,00 a mais.

Prompt versionado: sim (`2026-12-14.1`, sem mudança neste diff)

Validação de schema: sim

Aprovação humana no caminho: sim. O atalho só abre o cartão vazio, sem gerar nada e sem levar o texto da conversa.

Bloqueantes: nenhum

Recomendações:
- `tasks/prd-assistente-e-papel-na-discursiva/techspec.md`, §5.3, "A finalidade da rubrica aceita o artigo": o texto diz que as frases que vão ao modelo ficam sob "nota, `julgaTextoDeAluno`, `rubricaEmTexto`". O `julgaTextoDeAluno` só arma quando a conversa traz texto de aluno. Conferi que "preciso de critérios de redação para a avaliação dela" e "monta uma atividade com critérios para a correção das discursivas" chegam ao modelo com ele desligado. Vale escrever "quando há texto de aluno na conversa". O buraco do "dela" já está declarado e aceito.
- Para o `conformidade-reviewer` ter à vista: "quero critérios para a correção desta redação" e "preciso de critérios para a avaliação das redações" passaram de recusa a cartão. Não há risco de modelo, porque o cartão abre vazio e a regra de entrada dele (§7b) não mudou.

Conferência feita:
- Rodei `numeros.test.ts`, `gerar-rubrica.test.ts` e `Conversa.test.tsx`: 547 testes passaram. Não rodei os de integração nem os e2e.
- Comparei a regra antiga com a nova em frases adversárias. As que têm nome de aluno, "dele" ou "deles", texto colado ou pedido de juízo ("diz se atende", "fala o que falta", "corrige") seguem recusadas.

## conformidade-reviewer · 3ª rodada · REPROVADO · 2026-12-14 11:22:09 · `tasks/prd-assistente-e-papel-na-discursiva/10_task.md`

VEREDITO: REPROVADO

Caminhos de escrita em Nota: nenhum caminho novo nesta rodada. O diff não toca em `Nota`, `Correcao`, job, seed, importação nem webhook. Todos com autor humano? sim, como na rodada aprovada.
Decisão autônoma sobre aluno: ausente.
Aprovação registrada: ok. O atalho "Abrir a rubrica" só abre o cartão vazio e não chama `/gerar`, o que está provado em `Conversa.test.tsx` e em `e2e/professor-conversa.spec.ts`. A rubrica gerada continua passando pelo fluxo de aprovação da 9.0.
Supervisão do tutor: ok. O tutor não foi tocado.
Autonomia declarada e visível: sim, sem mudança.

**Bloqueantes**

1. `packages/core/src/ia/tasks/propor-ferramenta.ts:279`, com efeito em `:346` e `:353`. Aceitar o artigo em `FINALIDADE_DA_RUBRICA` faz um pedido explícito de pré-correção, com texto de aluno curto colado na mensagem, deixar de receber a recusa da D55 e ir ao modelo. Rodei `semModelo` na versão `e97af997` e na atual, sem turnos anteriores:

   | Mensagem | Antes | Agora |
   |---|---|---|
   | `monta critérios de argumentação para a correção desse texto: Eu acho que a internet ajuda.` | recusa | **modelo** |
   | `quero critérios de coesão para a correção dessa redação: A internet ajuda os jovens a estudar.` | recusa | **modelo** |
   | `me dá critérios de clareza para a correção desta resposta discursiva: a água evapora porque esquenta` | recusa | **modelo** |
   | `monta critérios de argumentação para a avaliação desta redação "Eu acho que a internet ajuda muito"` | recusa | **modelo** |
   | `monta critérios de coesão para a correção da resposta: a fotossíntese produz glicose e oxigênio` | recusa | **modelo**, e com a conferência de saída desligada (`conversaTrazTextoDeAluno` dá `false`) |

   Pedir critérios para corrigir um texto apontado e colado é a rubrica sob medida, que a regra 70, item 2a, chama de pré-correção. A regra fixa recusava esses pedidos, e agora eles chegam ao provedor com o texto do aluno junto.

   O Joaquim aceitou a alternativa (a) partindo de outra premissa. A triagem (`.processo/ordens/divergencia-10-finalidade-ao-modelo.md:30`) e o `techspec.md:134-135` dizem que "o colado continua recusado (`apontado && colado`)". Isso só vale para texto colado longo: `trazTextoColado` exige 80 caracteres depois dos dois-pontos, ou 160 no total, ou aspas de 60. O texto curto apontado passou a ir ao modelo na forma com artigo, e a própria triagem diz que "a regra 70 não se afrouxa por triagem".

   **Correção exigida:**
   - No ramo `if (pedeRubrica)`, manter a recusa quando a mensagem aponta um texto (`TEXTO_APONTADO`) e traz bloco depois de dois-pontos ou entre aspas (`/[:"“]/`), e não só no caso `apontado && colado`. Um jeito equivalente é não aplicar o artigo da finalidade nesse caso. Assim a frase do §5.3 passa a ser verdadeira.
   - Pôr as cinco mensagens da tabela, com e sem artigo, em `numeros.test.ts`, esperando `RECUSA`, junto do teste da linha 1104 ou 1125. Os casos sem artigo são um buraco anterior a esta tarefa, mas fecham com a mesma linha.
   - Pôr a mutação correspondente no `10_task.md`.

   Se o Joaquim preferir aceitar esse efeito, a alternativa é ele decidir isso por escrito, com esta tabela à vista, e o `techspec.md:134-135` ser corrigido. Sem isso, o bloqueio fica.

**Recomendações**

- O "dela" solto (`preciso de critérios de redação para a avaliação dela`, `me ajuda com os critérios de redação para a correção dela`) vai ao modelo, com e sem artigo. Sozinho, sem texto de aluno na mensagem, não leva texto para julgar, e a conferência de nota continua ligada. Por isso não bloqueio. A alternativa (c) da triagem, que mantém a recusa quando "dela" ou "dele" vem logo depois da finalidade, fecha esse buraco com uma linha de teste e vale para a 14.0 ou para a retro.
- O comentário de `propor-ferramenta.ts:342-346` ainda fala só de "pra eu corrigir" e "critérios de correção". Vale citar a forma com artigo e o limite dela.
- As fotos estão conformes à regra 70:
  - Toda saída do Assistente traz o selo "IA" (`professora--conversa--proposta--computador.png`, `professora--professor-conversa--computador.png`).
  - As duas opções da proposta têm o mesmo peso (D59).
  - O cartão Rubrica avisa que a IA não corrige, não avalia nem dá nota (`vazia--professora--sem-material--cartao--computador.png`).
  - O atalho "A rubrica não depende do material." é botão secundário, não empurra o uso e não manda nada da conversa ao cartão (`vazia--professora--sem-material--atalho--celular.png`, produzido em `Conversa.tsx:159-168` e `:177`).
  - Nenhuma tela mostra nota, conceito ou sugestão de nota.

Arquivos citados:
- `packages/core/src/ia/tasks/propor-ferramenta.ts`
- `packages/core/src/ia/tasks/numeros.test.ts`
- `tasks/prd-assistente-e-papel-na-discursiva/techspec.md`
- `.processo/ordens/divergencia-10-finalidade-ao-modelo.md`
- O script que testa a versão atual: `/tmp/claude-1000/s/418177162264/scratchpad/sonda.ts`. O que comparava com a versão anterior (`/tmp/claude-1000/s/418177162264/scratchpad/c2.mts`) dependia de uma cópia temporária do pacote, que já apaguei; ele não roda mais.

## test-engineer · 3ª rodada · APROVADO · 2026-12-14 11:22:27 · `tasks/prd-assistente-e-papel-na-discursiva/10_task.md`

VEREDITO: APROVADO

**Cenários exigidos (4ª divergência da 10.0, o diff desde a rodada 2):**
- **Caminho feliz:** o pedido "faz uma rubrica para a avaliação discursiva", com o artigo, recebe o cartão pela regra fixa, sem chamar o modelo.
- **Bordas:**
  - "para a avaliação dessa redação" com texto colado continua recusado.
  - O artigo não afrouxa a regra de entrada do cartão (§7b).
  - Fora da rota da rubrica, o pedido com artigo vai ao modelo, e a chamada é contada.
  - "da aluna" e "da redação dela" continuam recusados.
  - Sem material da série, aparece o atalho "Abrir a rubrica", que abre o cartão com a turma e a disciplina **do pedido recusado**, e não com as da caixa.
  - Com outra recusa, o atalho não aparece.
- **Permissão:** só a professora vê o atalho, na conversa dela. A geração do cartão continua passando pela API de ferramentas, que não mudou.
- **Isolamento:** o servidor não mudou nesta rodada, então não há cenário novo.
- **Concorrência:** nenhuma operação nova faz escrita.

**Cobertos:**
- `packages/core/src/ia/tasks/numeros.test.ts`:
  - "a finalidade com artigo (...) não é juízo": os cinco pedidos recebem a proposta; com texto colado, recusa; os três pedidos de juízo seguem recusados; e o filtro de `AMOSTRAS_DA_REVISAO` não devolve nenhuma proposta.
  - "com artigo, o pedido que a rota não reconhece vai ao modelo, contado": confere `chamadas` igual a 1 nos três pedidos e igual a 0 nos dois do dono do texto.
- `packages/core/src/ia/tasks/gerar-rubrica.test.ts`, "o artigo na finalidade vale só na conversa": as três frases continuam `enunciadoPedeJuizo`.
- `apps/api/src/assistente/assistente.int.test.ts`: o pedido com artigo volta com `origens = ['regra_fixa']` e a proposta `rubrica`.
- `apps/web/src/areas/professor/assistente/Conversa.test.tsx`:
  - "abaixo da recusa, a linha e o botão...": troca a disciplina da caixa depois da recusa e confere que o cartão abre com Física, a do pedido. Isso separa "do pedido" de "da caixa". Confere também o enunciado vazio, uma chamada só a `/mensagens` e nenhuma a `/gerar`.
  - "outra recusa não traz a linha nem o botão".
- `e2e/professor-conversa.spec.ts`, "sem material da série...": alvo de 44 px, `paginaNaoRola`, axe, o foco no cartão, sem rolagem lateral e nenhum `/gerar`.
- `apps/api/test/volta-da-f6f.int.test.ts`: o esquema "de antes" ficou escrito à mão, e o teste ganhou uma asserção que prende o texto conferido ao bloco do runbook.
- **Mutações:** as 7 do diff cobrem cada cláusula nova:
  - o artigo nas duas expressões;
  - a interpolação `${artigo}`;
  - `FINALIDADE_DA_RUBRICA_NO_CARTAO` no `doPedido`;
  - as duas metades da condição do atalho, e o atalho removido.
- **Rodei:** `numeros.test.ts` + `gerar-rubrica.test.ts` (525 passaram), `Conversa.test.tsx` (22 passaram), o caso de rubrica de `assistente.int.test.ts` (passou) e `volta-da-f6f.int.test.ts` (2 passaram). O e2e não rodei, mas os helpers que ele usa existem (`loadUnthrottled`, `api.trocar('mensagens')`, `medida`, `ALVO_DE_TOQUE_PRINCIPAL_PX`), e a foto `vazia--professora--sem-material--atalho--celular.png` bate com o que ele confere.
- **Outras conferências:** sem `.skip` nem teste comentado, e só modelo falso, contado.

**Bloqueantes:** nenhum.

**Recomendações:**
1. Em `tasks/prd-assistente-e-papel-na-discursiva/10_task.md:46-60`, a tabela "Testes que provam a regra" não ganhou linhas para a 4ª divergência. Os testes existem e o `cenarios.md` descreve os casos, mas a validação lê a tabela. Faltam duas linhas citando os casos pelo nome:
   - §1 RF3, o artigo: os dois casos de `numeros.test.ts`, o de `gerar-rubrica.test.ts` e o trecho de `assistente.int.test.ts`;
   - §6 Conversa, `SEM_MATERIAL_DA_SERIE`: os dois casos de `Conversa.test.tsx` e o caso do e2e.
2. Em `apps/web/src/areas/professor/assistente/Conversa.tsx:189`, o atalho também vale quando `SEM_MATERIAL_DA_SERIE` chega pela execução que falhou: é a segunda trava, a de `proposta.command.ts:56`, que alimenta `ciclo.erro` por `apps/web/src/api/ciclo-de-execucao.ts:61`. Os testes só cobrem o 422 que chega antes do `202`. Um caso com `/v1/execucoes/` respondendo `falhou` com esse código fecharia essa porta.
3. Não há teste de que o atalho some no pedido seguinte, nem de que dois cliques em "Abrir a rubrica" abrem um cartão só, como já existe para a proposta.
4. Em `apps/api/test/volta-da-f6f.int.test.ts:33-40`, o esquema "de antes" usa o `parametrosDeFerramentaSchema` de hoje, que já tem `discursivas`. Hoje isso não importa, porque a proposta do Assistente não emite `discursivas` (`propor-ferramenta.ts`). Mesmo assim vale um comentário dizendo que é de propósito, ou a forma antiga escrita à mão também nos parâmetros.

## privacy-guardian · 4ª rodada · APROVADO · 2026-12-14 22:48:57 · `tasks/prd-assistente-e-papel-na-discursiva/10_task.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum. Esta rodada só muda a regra de recusa em `packages/core/src/ia/tasks/propor-ferramenta.ts:282-287` e `:362`, um teste em `packages/core/src/ia/tasks/numeros.test.ts:1140-1164` e a documentação da tarefa. Nada mudou em migration, schema, DTO, repository ou `apps/web`. O código no disco é igual ao `305c732` nesses arquivos.

Fora da tabela de dados do docs/lgpd.md: nada.

Autorização por objeto: ok. Nenhuma rota nem query mudou.

Logs: limpos. `propor-ferramenta.ts` não tem nenhuma chamada de log. A recusa devolve o texto fixo sem gravar a mensagem do professor em log.

Auditoria: presente. Nenhuma ação nova que a regra 20, item 10, mande auditar.

Envio externo: diminuiu. Antes, um texto curto de aluno, colado depois de "para a correção desse texto:" ou "da resposta:" (com ou sem artigo, com dois-pontos ou aspas), ia ao modelo. Agora esse pedido recebe a recusa fixa e o modelo não é chamado. O teste prova isso com `chamadas` igual a 0 em dez casos, e roda verde. Isso também atende a regra 20, item 12 (enviar ao provedor só o mínimo). O caso que deve continuar indo ao modelo ("da resposta da questão 3: …") está no teste com `chamadas` igual a 1. As três mutações do bloco novo estão registradas em `10_task.md`. Não muda nada no registro em `ExecucaoAgente` nem na escolha do provedor.

Seed/fixture: sintético. As frases do teste foram escritas para ele ("Eu acho que a internet ajuda.", "a fotossíntese produz glicose e oxigênio") e não identificam ninguém.

Fotos: são as mesmas da rodada 3, que aprovei, e `apps/web` não mudou. Não reauditei.

Pergunta de fechamento: a resposta continua a da rodada 3. A mudança só impede um envio externo e não cria nenhum dado novo para rastrear.

Bloqueantes: nenhum.

Recomendações:
- A recusa nova também barra um pedido legítimo: "cria uma rubrica para a correção dessa redação: <descrição da proposta>". Do lado da privacidade, errar para esse lado é o certo. Vale a validação acompanhar se professores reclamam dessa recusa e se passam a colar o texto de outro jeito para contornar a regra.

Arquivos auditados:
- .processo/ordens/10_task-r4.diff
- packages/core/src/ia/tasks/propor-ferramenta.ts
- packages/core/src/ia/tasks/numeros.test.ts

## frontend-reviewer · 4ª rodada · APROVADO · 2026-12-14 22:49:40 · `tasks/prd-assistente-e-papel-na-discursiva/10_task.md`

VEREDITO: APROVADO

Tela vista: sim (16 fotos lidas, cheia e vazia). São as da rodada 3. Conferi que o diff desde então não toca `apps/web`, `e2e` nem `docs`, só `propor-ferramenta.ts` e `numeros.test.ts` em `packages/core`.

Estados: ok. Vazio e com dado vistos nas fotos; carregando e erro não mudaram desde a rodada 3.

Acessibilidade: nada mudou. Nas fotos, a caixa de pedido mostra o foco e os campos do cartão Rubrica têm rótulo.

Chromebook fraco: nada novo no navegador, a mudança é uma expressão regular no servidor. O `prd.md` não cita 1366, e a Conversa é página que rola.

Celular: ok em 360 px, sem rolagem horizontal nas fotos. O texto escondido atrás da caixa nas capturas de página inteira vem do redimensionamento sem rolar, como o pedido explica. As capturas "celular-nativo" saem corretas.

Ação oficial protegida: sim. A proposta não abre nem gera nada sozinha, a rubrica só sai em "Gerar rubrica", e o aviso "Nada chega à turma sem você aprovar" está à vista.

Bloqueantes: nenhum. A rodada anterior não me exigiu correção. O efeito novo na tela é que o pedido cuja finalidade aponta um texto seguido de dois-pontos ou aspas passa a receber a recusa fixa, como decidido em 14/12. Rodei os testes de `numeros.test.ts` filtrados por "finalidade" (2 passaram). Não achei pedido nesse formato em `apps/web/src`, `e2e` nem no roteiro da demonstração.

Recomendações:
- **Saída da falsa recusa** (`packages/core/src/ia/tasks/propor-ferramenta.ts:74-75`, disparada em `:362`). Quem escreve "cria uma rubrica para a correção dessa redação: dissertativo-argumentativa…" lê que o Assistente prepara rubrica, mas não onde nem como pedir. Uma frase como "Para montar a rubrica, abra a ferramenta Rubrica, em Ferramentas ou no menu “Ferramenta”" resolveria. O texto é anterior a este diff, por isso pode ir ao `TODO.md`.
- **Alcance no plural.** Pela leitura da expressão (`:51` e `:142`), "para a correção das redações: tema, coesão…" também é recusado. Está dentro da regra escrita na Tech Spec, mas o exemplo de falsa recusa lá é só no singular. Vale saber disso na validação.

Os dois itens que já estavam no `TODO.md` ("Abrir a rubrica" continuar na tela com o cartão aberto e "FERRAMEN..." cortado na barra a 360 px) aparecem iguais nas fotos.

## test-engineer · 4ª rodada · REPROVADO · 2026-12-14 22:50:28 · `tasks/prd-assistente-e-papel-na-discursiva/10_task.md`

**VEREDITO: REPROVADO**

**Cenários exigidos** (o que entrou nesta rodada, na nova linha RF3 de `cenarios.md`, que vem da divergência da rodada 3 da `conformidade-reviewer`):
- Os cinco pedidos cuja finalidade aponta um texto seguido de dois-pontos ou aspas, com e sem artigo, recebem a recusa fixa e o falso não é chamado.
- A descrição da proposta no mesmo lugar ("para a correção dessa redação: dissertativo-argumentativa…") também é recusada. É a falsa recusa aceita.
- "da resposta da questão 3: …" tem duas palavras depois de "resposta" e vai ao falso, com uma chamada.
- Sem finalidade ("pra essa redação: …") ou sem bloco ("para a avaliação dessa redação"), o pedido segue com a proposta `rubrica`.
- Mutações nomeadas na linha: tirar a regra; aceitar só dois-pontos; exigir demonstrativo e não "da/do".

**Cobertos:**
- Todos os cenários acima estão em `packages/core/src/ia/tasks/numeros.test.ts:1140`, no teste "a finalidade que aponta um texto seguido de bloco…". As versões sem artigo são as cinco com artigo depois de um `replace`, e o próprio teste confirma que nenhuma ficou com "para a ". Ele verifica o resultado (`toStrictEqual(RECUSA)` / `PROPOSTA` / `toBeUndefined`) e conta as chamadas do falso (0 ou 1), não só que o código rodou.
- A seção Mutações tem os três blocos novos, cada um ligado a uma das mutações da linha de `cenarios.md`. O portão marca `0 linhas (49 blocos, 0 motivos)`.
- Rodei `npx vitest run packages/core/src/ia/tasks/numeros.test.ts`: 166 de 166 passaram.
- Não há `.skip` nem provedor pago, e o falso é contado. A regra é uma função pura sem escrita, então não há operação concorrente a testar nesta rodada.

**Bloqueantes:**
1. **O `“` da classe de aspas não tem teste: o código o aceita, mas nenhum teste falha se ele sair.**
   - Onde: `packages/core/src/ia/tasks/propor-ferramenta.ts:287`, na classe `[:"“]` de `FINALIDADE_QUE_APONTA_UM_BLOCO`.
   - Por que nenhum teste pega: `normalize` (`packages/core/src/ia/text.ts:7`) não troca aspas curvas por retas. Os testes só usam `"` reto (`numeros.test.ts:1145`). O bloco de mutação de aspas troca a classe por `[:]` e tira as duas de uma vez, então ele não prova o `“`. Trocar a classe por `[:"]` deixa o teste verde.
   - Por que importa: aspas curvas são o que o iPhone digita por padrão (o professor usa o celular, D51) e o que vem quando se cola texto do Word ou do Google Docs. Esse é exatamente o caso de texto de aluno colado entre aspas que a regra 70, item 2a, manda recusar.
   - Correção exigida:
     - Em `COM_ARTIGO`, acrescentar o quarto pedido com aspas curvas (`…para a avaliação desta redação “Eu acho que a internet ajuda muito”`). A versão sem artigo vem junto pelo `map`.
     - Acrescentar à seção Mutações de `10_task.md` o bloco `[:"“]` → `[:"]`, ligado a este teste.
     - Citar as aspas curvas na linha RF3 de `cenarios.md`.

**Recomendações:**
- Não há bloco de mutação para a palavra opcional `(?: \w+)?`, o limite de "no máximo uma palavra a mais" da techspec. O teste parece cobri-la, pela terceira frase ("desta resposta discursiva:") e por `DA_QUESTAO`, mas não confirmei isso rodando mutação. Vale acrescentar dois blocos: tirar a palavra opcional, e alargá-la para `(?: \w+){0,2}`. O segundo deve ficar vermelho em `DA_QUESTAO`.
- A tabela "Testes que provam a regra" de `tasks/prd-assistente-e-papel-na-discursiva/10_task.md` não tem linha para este cenário. A da finalidade com artigo, da rodada 2, também não tem. Sugiro acrescentar as duas, citando os testes pelo nome, para a validação não ter de procurá-los em `cenarios.md`.

Arquivos citados:
- `packages/core/src/ia/tasks/propor-ferramenta.ts`
- `packages/core/src/ia/tasks/numeros.test.ts`
- `packages/core/src/ia/text.ts`
- `tasks/prd-assistente-e-papel-na-discursiva/cenarios.md`

## revisor-geral · 4ª rodada · APROVADO · 2026-12-14 22:50:39 · `tasks/prd-assistente-e-papel-na-discursiva/10_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido ("portão local válido para o código atual (typecheck, lint, segredo, dependencias, unidade, alvo)")
Bloqueantes: nenhum

Esta rodada mexe em uma coisa só: a resposta à reprovação do `conformidade-reviewer` na 3ª rodada. A forma da correção é a alternativa (a), que o Joaquim escolheu em `.processo/ordens/divergencia-10-colado-curto.md`.

**O que conferi**

- **A regra nova** fica em `packages/core/src/ia/tasks/propor-ferramenta.ts:287`, e o teste dela em `:362`. Ela está dentro do ramo `if (pedeRubrica)`, antes do `return false`, como pede a §5.3. A expressão foi montada sem a flag `g`, então o `.test` não guarda estado entre uma chamada e outra.
- **A divergência está registrada nos três lugares** e eles batem entre si: a nova linha no `10_task.md`, a §5.3 da `techspec.md` (que agora descreve a regra de verdade e a falsa recusa aceita) e a linha nova de RF3 no `cenarios.md`. As duas recomendações de texto da rodada 3 também entraram na §5.3: "só a expressão da conversa muda" e "quando há texto de aluno na conversa".
- **Testes e mutações:** `numeros.test.ts` cobre as dez mensagens do revisor, com e sem artigo, esperando `RECUSA` e nenhuma chamada ao modelo. Cobre também a falsa recusa aceita, o "da resposta da questão 3" (que vai ao modelo) e os dois pedidos que recebem o cartão. As três mutações no `10_task.md` correspondem às três famílias que o `cenarios.md` lista.
- **Fotos:** `apps/web` não mudou desde a rodada 3, então não revi as fotos.

**Recomendações**

1. **Algumas variações ainda escapam da regra nova.** Isso é área do `conformidade-reviewer` e de uma decisão do Joaquim, não do implementador: a regra segue ao pé da letra a forma que a §5.3 fixou. Rodei `pedeJulgamentoDeTextoDeAluno` contra a árvore atual, com um teste temporário no scratchpad, sem criar nada no repositório. Estas mensagens dão `false`, isto é, vão ao modelo:
   - `monta critérios de argumentação para a correção desse texto — Eu acho que a internet ajuda.` (travessão em vez de dois-pontos). Com artigo, isso era recusado antes desta tarefa: "correção" ficava no `doPedido`, e `julga && apontado` recusava. A conferência da saída fica desligada nesse caso.
   - `monta critérios para a correção dessa redação ‘Eu acho que a internet ajuda’` (aspas simples curvas).
   - `monta critérios de argumentação para corrigir o texto: Eu acho que a internet ajuda.` (artigo "o" em vez de demonstrativo ou "do/da"). A forma sem artigo já ia ao modelo desde 23/11.

   O limite por vocabulário foi aceito em 23/11. Mesmo assim, vale o `conformidade-reviewer` dizer se a lista de separadores (`[:"“]`) e de determinantes deve crescer: travessão, aspas simples, "o/a texto".
2. **Uma frase confusa na techspec:** na §5.3 (`techspec.md:121`), "Só a expressão da conversa muda; a do cartão fica como estava (abaixo)" aparece logo antes de um parágrafo que repete a mesma separação. Uma das duas menções pode sair.

## conformidade-reviewer · 4ª rodada · APROVADO · 2026-12-14 22:50:43 · `tasks/prd-assistente-e-papel-na-discursiva/10_task.md`

**VEREDITO: APROVADO**

A correção que exigi na rodada 3 foi feita, na forma que o Joaquim escolheu por escrito: a alternativa (a) de `.processo/ordens/divergencia-10-colado-curto.md`, registrada em `techspec.md` §5.3.

- **A regra nova está no lugar.** A expressão `FINALIDADE_QUE_APONTA_UM_BLOCO` fica em `packages/core/src/ia/tasks/propor-ferramenta.ts:287`. Ela é usada dentro do ramo do pedido de rubrica, em `:362`, antes do `return false`. Ela pega o caso "da resposta:", e por isso fecha também a quinta linha da tabela, a que eu disse que não fecharia na correção ao pé da letra.
- **Os testes cobrem a tabela.** Em `numeros.test.ts:1140` estão as cinco mensagens com artigo e as cinco sem artigo, todas esperando `RECUSA` e com zero chamadas ao modelo. Estão lá também o caso de falsa recusa que o Joaquim aceitou, o "da resposta da questão 3" indo ao modelo e os dois casos que continuam recebendo o cartão. Rodei `numeros`, `gerar-rubrica` e `prompts-caracterizados`: 536 testes, todos passaram.
- **As três mutações estão no `10_task.md`.** Elas tiram a linha, tiram as aspas e tiram o "do/da". Pela leitura do código, cada uma derruba o teste novo; não as rodei.
- **A frase errada do `techspec.md` foi corrigida.** A §5.3 já não diz que tudo depende de `apontado && colado`. Agora diz que essa regra só pega o texto colado longo e descreve a regra nova como ela está no código.
- **O cartão não mudou.** O que o llm-integrator me deixou se confirma: "quero critérios para a correção desta redação" e "preciso de critérios para a avaliação das redações" vão ao cartão, que abre vazio. A regra de entrada do cartão (§7b) e `FINALIDADE_DA_RUBRICA_NO_CARTAO` ficaram iguais, então nenhum texto de aluno chega ao modelo por ali.
- **O `apps/web` não mudou desde a rodada 3**, e por isso não reabri as fotos.

```
VEREDITO: APROVADO
Caminhos de escrita em Nota: nenhum alterado nesta rodada (o diff mexe só em propor-ferramenta.ts, testes e documentos) — todos com autor humano? sim
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok (nada mudou no fluxo; a saída da conversa continua sem nota nem devolutiva sobre texto de aluno)
Supervisão do tutor: ok (fora do diff)
Autonomia declarada e visível: sim (fora do diff)
Bloqueantes: nenhum
Recomendações:
1. Ainda passam ao modelo jeitos parecidos de escrever o mesmo pedido. São buracos de antes desta tarefa, da exceção de 23/11. Sondei com `semModelo` numa cópia temporária, já apagada:
   | Mensagem | Resultado | Conferência da saída |
   |---|---|---|
   | monta critérios de coesão para corrigir a resposta: a fotossíntese produz glicose e oxigênio | modelo | desligada |
   | monta critérios de coesão para corrigir o texto: Eu acho que a internet ajuda. | modelo | desligada |
   | monta critérios de coesão para a correção da seguinte resposta: a água evapora porque esquenta | modelo | desligada |
   | monta critérios de argumentação para corrigir as respostas: a água evapora; a água ferve | modelo | desligada |
   | monta critérios de argumentação para a correção desse texto -> Eu acho que a internet ajuda. | modelo | ligada |
   | quero critérios de correção para esse texto: Eu acho que a internet ajuda. | cartão | — |
   | faz uma rubrica para essa redação: Eu acho que a internet ajuda. | cartão | — |
   O pedido é o mesmo da quinta linha que eu bloqueei: um verbo no lugar do substantivo ("corrigir a" em vez de "correção da"), ou uma palavra antes de "resposta". Não bloqueio porque nada disso entrou nesta tarefa e porque fica dentro do que o Joaquim aceitou em 23/11: texto curto num pedido de rubrica de uma linha. Há duas saídas baratas, para a 14.0 ou para a retro:
   (a) A expressão de `:287` passar a aceitar também "o/a/os/as" e uma palavra antes do texto ("da seguinte resposta").
   (b) Ligar `julgaTextoDeAluno` em todo pedido de rubrica que tenha finalidade de correção e venha seguido de dois-pontos ou aspas, mesmo sem a palavra "redação" ou "discursiva". A (b) é a barreira que a §5.3 diz existir e que nesses casos fica desligada.
2. Pôr a tabela acima à vista do Joaquim, junto do "resto aceito" de 23/11. Hoje o texto de `propor-ferramenta.ts:340-341` diz que a conferência da saída está ligada em todo pedido de rubrica "de redação ou discursiva" com dois-pontos ou aspas. Isso é verdade ao pé da letra, mas não cobre o pedido que não usa nenhuma dessas palavras.
```

Arquivos citados:
- `packages/core/src/ia/tasks/propor-ferramenta.ts`
- `packages/core/src/ia/tasks/numeros.test.ts`
- `tasks/prd-assistente-e-papel-na-discursiva/techspec.md`
- `tasks/prd-assistente-e-papel-na-discursiva/10_task.md`
- `.processo/ordens/divergencia-10-colado-curto.md`

## llm-integrator · 4ª rodada · APROVADO · 2026-12-14 22:52:03 · `tasks/prd-assistente-e-papel-na-discursiva/10_task.md`

VEREDITO: APROVADO

**Perfis usados:** `rapido` em `propor_ferramenta`, sem mudança. O diff não acrescenta chamada de modelo nem SDK de provedor. O pedido recusado pela regra nova não chega ao modelo.

**Custo estimado por professor/mês:** nenhuma chamada nova.
- A premissa continua em 40 chamadas de `propor_ferramenta` em `rapido`; o que a regra fixa responde sai dessa conta.
- A geração pelo cartão é a da Tech Spec §8 (8 atividades e 3 rubricas por mês, R$ 0,20 a R$ 1,00 a mais).

**Prompt versionado:** sim (`2026-12-14.1`, não muda neste diff)

**Validação de schema:** sim

**Aprovação humana no caminho:** sim. A rubrica na conversa só propõe o cartão, e nada é gerado sem o professor.

**Bloqueantes:** nenhum

A correção exigida na rodada 3 foi feita, conforme a alternativa (a). As cinco mensagens, com e sem artigo, estão em `numeros.test.ts` esperando recusa, com o modelo falso sem chamada. Há três mutações registradas, que não executei. Rodei `packages/core/src/ia` e `tools/ia`: 31 arquivos e 2229 testes passaram.

**Recomendações** (os arquivos são `packages/core/src/ia/tasks/propor-ferramenta.ts` e `tasks/prd-assistente-e-papel-na-discursiva/techspec.md`, na raiz do worktree):

1. **A forma com verbo ainda deixa texto de aluno chegar ao modelo** (`propor-ferramenta.ts:287`).
   - A expressão só aceita demonstrativo ou "do/da", e "corrigir" e "avaliar" pedem "a/o".
   - "monta critérios de argumentação para avaliar o texto: Eu acho que a internet ajuda." vai ao modelo, com a conferência de saída desligada.
   - Não é regressão: antes da 10.0 já ia, e cabe no resto aceito de 23/11. Mas a alternativa (a) falava em "texto apontado ou com artigo".
   - Fechar exige aceitar `[oa]s?` depois do verbo, o que aumenta a falsa recusa do item 2. Vale levar ao `conformidade-reviewer` e à retro.

2. **Falsa recusa não registrada em trabalho que não é discursiva** (`propor-ferramenta.ts:287`, com `TEXTO` na linha 142).
   - "faz uma rubrica para a avaliação do trabalho: seminário sobre reciclagem, 4 níveis" agora é recusado como correção de texto de aluno. O mesmo acontece com "do relatório: experimento de densidade".
   - Antes da 10.0 esses pedidos iam ao modelo.
   - A `techspec.md:149` só registra como aceito o exemplo "dessa redação: <descrição>". Vale mostrar estes dois ao Joaquim e registrar a decisão, ou tirar "trabalho" e "relatório" desta expressão.

3. **Pontuação que escapa** (`propor-ferramenta.ts:287`). Com aspas simples ou «», travessão ou ponto no lugar dos dois-pontos, o texto curto segue ao modelo. A decisão diz "dois-pontos ou aspas", então acrescentar `‘ ' «` à classe seria coerente com ela.

## test-engineer · 5ª rodada · APROVADO · 2026-12-14 23:08:02 · `tasks/prd-assistente-e-papel-na-discursiva/10_task.md`

VEREDITO: APROVADO

Cenários exigidos: os mesmos da 4ª rodada. A única correção exigida era esta: o pedido de rubrica que aponta um texto colado entre aspas curvas (“…”, o que o iPhone digita e o que vem do Word ou do Google Docs) precisa ser recusado sem chamar o modelo, com e sem artigo, e um teste precisa falhar se o `“` sair da classe `[:"“]`.

Cobertos:
- **Correção 1, feita.**
  - **O teste.** `packages/core/src/ia/tasks/numeros.test.ts:1147` acrescenta a `COM_ARTIGO` o pedido "monta critérios de argumentação para a avaliação desta redação “Eu acho que a internet ajuda muito”". A versão sem artigo vem junto pelo `map` da linha 1150. O laço da linha 1154 exige a recusa fixa (`RECUSA`) e zero chamadas ao modelo. Conferi em `packages/core/src/ia/text.ts` que `normalize` não troca a aspa curva por reta, então só o `“` da classe em `propor-ferramenta.ts:287` faz esse pedido casar.
  - **A mutação.** O documento ganhou o bloco que troca `[:"“]` por `[:"]`, ligado a esse teste. A linha "antes" do bloco bate com a linha 287 de hoje. Com a mutação, só os dois pedidos com aspas curvas deixam de casar, e os de aspas retas continuam recusados. Então o vermelho vem da cláusula certa, e o portão já o provou.
  - **O cenário.** A linha RF3 de `cenarios.md` agora cita as aspas curvas.
- **O que mudou além da correção também tem bloco de mutação e caso de teste.**
  - Bloco que tira o `(?: \w+)?`: o pedido "desta resposta discursiva:" deixa de ser recusado, e o teste falha.
  - Bloco que troca por `{0,2}`: o pedido "da resposta da questão: …", que entrou nesta rodada nas linhas 1159 a 1165, passaria a ser recusado. O teste exige que ele vá ao modelo (`toBeUndefined`, uma chamada), então falha.
  - A versão com "questão 3" continua no mesmo laço.
- **A tabela de testes do documento.** As duas linhas novas de RF3 citam testes que existem, pelo nome: "a finalidade com artigo…" e "a finalidade que aponta um texto com bloco…".
- **Sem `.skip` e sem provedor pago.** Não há `.skip` nem teste comentado. O teste usa só o adaptador falso (`respondeu` com resposta fixa).
- **O teste roda verde.** Rodei `npx vitest run packages/core/src/ia/tasks/numeros.test.ts -t "finalidade que aponta um texto"`: 1 caso passou.

Bloqueantes: nenhum.

Recomendações:
- O comentário de `numeros.test.ts:1146` explica as aspas curvas. Para o « » e a aspa simples curva (‘…’), que seguem fora da classe, o documento já manda à retro e ao `TODO.md` (linha da conformidade-reviewer 4ª). Não há nada a fazer nesta tarefa.

Arquivos relevantes:
- packages/core/src/ia/tasks/numeros.test.ts
- packages/core/src/ia/tasks/propor-ferramenta.ts
- tasks/prd-assistente-e-papel-na-discursiva/10_task.md
- tasks/prd-assistente-e-papel-na-discursiva/cenarios.md
