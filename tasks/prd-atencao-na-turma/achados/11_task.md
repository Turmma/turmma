# Achados das revisões — `tasks/prd-atencao-na-turma/11_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-05 08:15:16 · `tasks/prd-atencao-na-turma/11_task.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum. A mudança é só de frontend: a aba Hoje passa a ler `GET /v1/turmas/:id/evolucao`, endpoint criado e auditado na 7.0, sem migration, fila nem IA.
Rate limit: ok. Não há rota nova nem limite novo, e nada é por IP.
Fila e prioridade: ok. Nenhum job novo.
Concorrência: protegida. É só leitura, sem nada gravado. A leitura no backend continua em transação `repeatable read`, que não mudou.
Índice e paginação: ok. Nenhuma query nova. A resposta de `/evolucao` tem teto: 60 habilidades e 200 atividades por habilidade, com aviso quando há corte (`truncada`). Na 7.0 a evolução mediu 48 a 57 ms no pior caso.
Degradação de IA: não se aplica.
Migration: não se aplica.
Métrica e alerta: ok. Não há métrica nova a medir, porque a leitura já passa pela rota existente.
Bloqueantes: nenhum.

A carga desta aba não sobe às 10h. Hoje lia `/desempenho` com `staleTime` padrão (0) e `gcTime: 0`. Agora lê `/evolucao` com `staleTime` de 60 s, `gcTime: 0` e nenhuma releitura em intervalo (`apps/web/src/areas/professor/turmas/api/evolucao.ts:608-615`). É uma leitura por abertura da aba, e voltar à janela só relê depois de 60 s. Os sinais continuam relidos a cada 15 s, como antes. Nenhum teste chama provedor pago. A rota falsa do e2e é só `page.route`, para segurar a resposta atrasada.

Recomendações:
- `tasks/prd-atencao-na-turma/techspec.md:160` diz "Caminho quente: nenhum", mas Hoje é a tela projetada em sala. Ela agora abre `/evolucao` em cada turma às 10h. Vale incluir `/evolucao` no cenário de leitura do professor do teste de carga quando ele for revisto. A medida da 7.0 é só do service, no banco de desenvolvimento, sem o HTTP e sem `EXPLAIN` conferido.
- A §12 da techspec registra que o plano das consultas de `/evolucao` não foi conferido. Vale tirar um `EXPLAIN` em staging, com o volume sintético de dez escolas, antes do piloto.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-05 08:15:21 · `tasks/prd-atencao-na-turma/11_task.md`

VEREDITO: APROVADO

**Campos pessoais tocados:** nenhum campo novo. A tarefa só muda o frontend. A aba Hoje deixa de ler `/v1/turmas/:id/desempenho`, que traz nome e id de aluno, e passa a ler `/v1/turmas/:id/evolucao`. A resposta de `/evolucao` é validada por um schema estrito, em `packages/shared/src/atividade/atencao.ts:107-137`. Ele não tem nenhum campo de aluno, e toda contagem de alunos já chega da API com o piso de 3.

**Fora da tabela de dados do docs/lgpd.md:** nada.

**Autorização por objeto:** ok. A rota `GET :id/evolucao` (tarefa 7.0) exige permissão `ler_evolucao` sobre a turma vinculada e responde `no-store`. Fica em `apps/api/src/atividade/atencao/atencao.controller.ts:34-39`. O teste de isolamento já cobre outra escola e colega sem vínculo, e nos dois casos a resposta é igual à do id inexistente (`atencao-isolamento.int.test.ts:342-356`).

**Cache do navegador:**
- A chave de cache leva o id da turma e não guarda nada fora da tela (`gcTime: 0`), em `apps/web/src/areas/professor/turmas/api/evolucao.ts`.
- Um e2e prova que uma segunda professora, na mesma aba e sem recarregar, não herda a evolução da primeira (`e2e/professor-sino.spec.ts`, linhas 295-301 e 354-368).
- Outro e2e prova que uma resposta atrasada da turma anterior não aparece na turma aberta.

**Logs:** limpos. O diff não acrescenta `console` nem `logger`.

**Auditoria:** não se aplica. A professora lê o agregado da própria turma, o que não está entre as ações que a regra 20, item 10, exige registrar.

**Envio externo:** nenhum.

**Seed/fixture:** sintético. A lista nova `comListaDeDois` em `e2e/support/atencao-db.ts` usa os alunos "… Sintética/Sintético" que já existiam, e os testes de componente usam nomes sintéticos.

**Fotos da tela:** conferi as da escola cheia (computador e celular, com "Atividade a atividade" aberto, e a 2ºB) e a vazia no celular.
- No acerto por habilidade não aparece nome nem matrícula, só código e descrição da habilidade, título da atividade, data e "N de M".
- Onde haveria 1 ou 2 alunos, a tela escreve o piso por extenso: "Menos de 3 alunos abaixo da metade nesta habilidade" (`TurmaHoje.tsx:332-336`) e "Prova de frações, 05/12: Menos de 3 alunos corrigidos" (`TurmaHoje.tsx:347-350`).
- A habilidade sem nenhuma atividade com 3 ou mais corrigidos não desenha barra nem "0 de 0".
- No geral, a tela confirma o que o DTO promete e a frase do roteiro ("pode ser projetada: não tem nome de aluno"), já que fora do painel "Ver quem" nenhum nome aparece na aba.

**Pergunta de fechamento:** responde. A tarefa não grava nem envia dado novo, e o que já existia sobre o aluno continua coberto pelo arquivo do titular.

**Bloqueantes:** nenhum.

**Recomendações:**
1. Fora do escopo desta tarefa: a leitura dos sinais em Hoje (`/v1/sinais`) já traz `aluno.nome` para a memória da aba mesmo com o painel "Ver quem" fechado. A tela não mostra, mas o nome está no cache durante a projeção. Vale avaliar na 8.0 se o nome deve vir só quando o painel abre, como já acontece com o uso do Tutor.
2. Nas fotos do celular, a barra de navegação de baixo aparece no meio da página. A qualidade visual é do `frontend-reviewer`, e registro só para não se perder.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-05 08:15:23 · `tasks/prd-atencao-na-turma/11_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum novo — todos com autor humano? sim. A tarefa não grava nada em `Nota` nem em `correcao`. A única escrita nova é a quarta lista da semente de e2e (`e2e/support/atencao-db.ts:51` e `:122`). Ela passa pelo mesmo laço que já existia, que grava `correcao`, `validacao_do_lote` com `confirmada_por` e `entrega` aprovada com `decidida_por` da professora. Os dados são sintéticos. A falta da linha de auditoria nessa semente já existia e está declarada no comentário.

Decisão autônoma sobre aluno: ausente. A aba Hoje mostra só agregado por habilidade, sem nome nem id de aluno e sem nenhuma ação sobre a trajetória dele. A contagem "abaixo da metade" é informativa e não dispara nada.

Aprovação registrada: ok. O acerto vem só de lote `aprovada` (`apps/api/src/atividade/atencao/evolucao.service.ts:89`), e o vazio sem correção aprovada diz isso. São só questões objetivas (`correcao_de_objetiva`). Nada de discursiva ou redação entra, e nenhum campo, texto ou foto propõe nota ou conceito (D55). "19 de 32" é diagnóstico por habilidade (D46), e o e2e confere `VOCABULARIO_DE_NOTA`.

Supervisão do tutor: ok. A tarefa não muda os sinais, o selo IA do Tutor nem "O que o Tutor faz sozinho", e eles continuam iguais nas fotos.

Autonomia declarada e visível: sim. Nada muda nesta tarefa. O bloco do Tutor com o selo IA aparece nas fotos do computador e do celular.

Supervisão não é vigilância: o diff deixa isso melhor. Hoje parou de ler `/desempenho`, que traz nome, e passou a ler `/evolucao`, sem nome e com piso de 3 em toda contagem. Na foto `professora--…--Atividade-a-atividade-…--computador.png` aparece "Menos de 3 alunos abaixo da metade". A aba pode ser projetada sem expor aluno. Não há inferência emocional, ranking nem barra vermelha, e o e2e confere a cor neutra.

Medir o professor: a tarefa não toca. Não há métrica de professor na tela.

Bloqueantes: nenhum.

Recomendações:
- Nas fotos `professora--professor-turmas--Abrir-a-turma--celular-1.png` (2ºB) e `…Atividade-a-atividade-…--computador.png` (EF07MA08), a habilidade sem nenhuma atividade que entre na soma mostra "Nenhuma atividade com 3 ou mais alunos corrigidos" e, logo embaixo, "Nenhum aluno abaixo da metade nesta habilidade" (`apps/web/src/areas/professor/turmas/TurmaHoje.tsx:333`, aplicado em `:365` e na linha seguinte). Faltam dados para dizer isso, e a frase pode soar como "ninguém está com dificuldade". Não viola a regra 70, mas o texto engana: vale um texto próprio para esse caso, ou omitir a contagem quando não há barra. Fica para a validação e a retro.
- A frase repetida em toda habilidade já está registrada no `TODO.md`. Sem ação desta auditoria.

## frontend-reviewer · 1ª rodada · APROVADO · 2026-12-05 08:15:43 · `tasks/prd-atencao-na-turma/11_task.md`

VEREDITO: APROVADO
Tela vista: sim (12 fotos lidas, cheia e vazia)

**Estados:** ok.
- **Com dado e vazio:** conferidos nas fotos. O vazio diz o próximo passo (aprovar a correção de uma atividade aplicada), e os sinais vazios explicam quando o Tutor avisa.
- **Carregando, erro, erro das duas leituras, vazio de "só quem saiu da turma", `truncada` e "Sem habilidade":** conferidos pelo código e pela leitura de parte dos testes e dos cenários. Não rodei as suítes.

**Acessibilidade:** ok.
- "Atividade a atividade" usa `details`/`summary` nativo, funciona por teclado e tem o foco visível global.
- O resumo tem `min-h-11` (44 px).
- O leitor de tela ouve a habilidade ("Atividade a atividade de EF07MA01"), e a lista tem nome.
- A barra é decorativa e o número está em texto, em cinza neutro.
- Não há informação dada só por cor ou por hover.

**Chromebook fraco:** ok, avaliado pelo código; não fiz teste com throttling.
- A evolução é lida uma vez por abertura da aba, sem releitura em intervalo, com `staleTime` de 60 s.
- Não há imagem nem upload.
- Nenhuma das telas fotografadas rola a 1366 × 768; quem rola é o painel da aba.

**Celular:** ok a 360 px.
- Não há rolagem horizontal nem corte no conteúdo da tarefa. As descrições longas da BNCC e as linhas de atividade quebram dentro do cartão.
- A barra inferior no meio da foto de página inteira é a barra fixa da casca.
- Os e2e alterados cobrem 360 × 800, inclusive com um título comprido sem espaço.

**Ação oficial protegida:** sim. A aba é só de leitura e a tarefa não cria ação oficial. A tela fotografada não mostra nome de aluno, nota nem ranking.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **Texto do apoio sem o verbo** (`apps/web/src/areas/professor/turmas/TurmaHoje.tsx`, `APOIO_DO_ACERTO`). "Abaixo da metade: menos da metade das questões da habilidade" não diz quem fez o quê. Sugestão: "Fica abaixo da metade quem acertou menos da metade das questões da habilidade, em ao menos 2 atividades e 4 questões dela." O texto está fixado na `techspec.md` §9 e no `docs/interface.md` 1.7, que mudariam junto.
2. **Habilidades pouco separadas** (mesmo arquivo, o cartão com `gap-4`; foto `...Atividade-a-atividade-...--computador.png`). Com a lista aberta, o fim de uma habilidade e o começo da outra se confundem, porque o título e o resumo têm o mesmo peso. Um filete `border-t border-linha` entre os itens resolve.
3. **Fundo de hover colado na seta** (mesmo arquivo, o `summary` de `HabilidadeDaTurma`; mesma foto). O cinza começa rente ao ícone. Um respiro como `px-2 -mx-2 rounded` melhora.
4. **"Nenhum aluno abaixo da metade" sem dado suficiente** (foto `professora--professor-turmas--Abrir-a-turma--celular-1.png`). Ao lado de "Nenhuma atividade com 3 ou mais alunos corrigidos", a frase pode soar como boa notícia. Vale tratar junto com o item já aberto no `TODO.md` sobre a repetição dessa linha. Mudar pede revisão do `cenarios.md` §4.
5. **Lista recolhida já montada** (mesmo componente). Os itens de cada `details` vão para o DOM mesmo fechados, e o teto teórico é de 60 por 200. No volume realista não pesa. Se pesar no computador fraco, monte a lista só ao abrir.
6. **Casca, fora desta tarefa:** a 360 px aparecem "FERRAMEN..." na barra inferior e o nome da escola reduzido a "Colég..." no topo. Se ainda não estiver no `TODO.md`, vale registrar.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-05 08:16:01 · `tasks/prd-atencao-na-turma/11_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum

O que conferi, sem achar defeito:
- **Escopo:** a tarefa fez as seis subtarefas. Hoje não importa mais `/desempenho`. "Por aluno" e os sinais (8.0) ficaram de fora, como o documento pede.
- **Arquivos fora da lista prevista:** `e2e/support/atencao-db.ts` (`comListaDeDois`) e `e2e/professor-sino.spec.ts`. As duas divergências estão na `techspec.md` §9 ("Fixado na 11.0") e no `cenarios.md` §4 e §4b, não só no `11_task.md`. O `TODO.md` só teve o texto de um item pendente atualizado.
- **Texto antigo (11.5):** o grep não acha nada em `docs/`. Em `e2e/` e `apps/web/src`, sobram só as ocorrências de `CRITERIO_DA_ATENCAO` que a tarefa lista como válidas.
- **Fotos:** batem com §9 e `cenarios.md` §4.
  - Na escola cheia, EF07MA01 mostra "19 de 32" e "Menos de 3 alunos abaixo da metade nesta habilidade". EF07MA08 aparece sem barra, com "Nenhuma atividade com 3 ou mais alunos corrigidos". "Atividade a atividade" mostra os pontos com data.
  - Na escola vazia, aparece o vazio tracejado "Ainda não há correção aprovada nesta turma".
  - Não aparece nome de aluno, nota nem nada além do que a tarefa pede.
- **Regra 00/50:** a consulta da evolução, em `apps/web/src/areas/professor/turmas/api/evolucao.ts`, segue o que a §9 fixa: chave sob `DESEMPENHO_QUERY_KEY`, `staleTime` de 60 s, sem releitura sozinha, `gcTime: 0`. O contrato vem de `@educa/shared` (`evolucaoDaTurmaResponseSchema`). A aba tem os quatro estados e cada leitura mostra o próprio erro.
- **Regra 40:** o diff não adiciona `.skip`, `.only`, `any` nem `TODO`.

Recomendações (não bloqueiam):
1. `apps/web/src/areas/professor/turmas/TurmaHoje.tsx:61`: o apoio diz "na sua disciplina", mas `/evolucao` soma todas as disciplinas da professora na turma (RF5), e Alunos diz "nas suas disciplinas". O texto veio de antes e a §9 o fixou assim. Vale alinhar os dois em uma tarefa futura, mudando a spec junto.
2. `apps/web/src/areas/professor/turmas/TurmaHoje.tsx:271`: em Hoje, o rótulo de carregamento continua "Carregando o desempenho da turma…", agora que a leitura é a evolução. O `cenarios.md` mandou manter, então não é defeito; fica para quem revisar os textos.
3. A frase nova do roteiro (`docs/roteiro-da-demonstracao.md:248-252`) diz que, em Hoje, "1 ou 2 alunos nunca saem em número". Isso depende também do piso dos sinais da 8.0, que já está em `apps/web/src/areas/professor/turmas/sinais.ts:48`. Se a 8.0 for revista, o roteiro precisa acompanhar.

Arquivos auditados, em :
- `tasks/prd-atencao-na-turma/11_task.md`
- `tasks/prd-atencao-na-turma/techspec.md`
- `apps/web/src/areas/professor/turmas/TurmaHoje.tsx`
- `apps/web/src/areas/professor/turmas/api/evolucao.ts`
- `e2e/professor-turma-aberta.spec.ts`
- `e2e/support/atencao-db.ts`

## test-engineer · 1ª rodada · APROVADO · 2026-12-05 08:16:19 · `tasks/prd-atencao-na-turma/11_task.md`

VEREDITO: APROVADO

Cenários exigidos:
- **Caminho feliz:** o acerto vem de `/evolucao` e a aba não pede `/desempenho`. Cada habilidade tem a barra com o número no texto, a contagem abaixo da metade e, recolhido, "Atividade a atividade" em ordem de data.
- **Piso de 3:** a atividade com menos de 3 corrigidos aparece sem número. A habilidade sem atividade que entre na soma não desenha barra nem "0 de 0". A contagem `menos_de_3` é dita em palavras, e o 3 aparece como número.
- **Estados:** carregando, `lotesAprovados: 0`, lote aprovado só de quem saiu da turma, `truncada`, erro só da evolução, as duas leituras em erro, e "Tentar de novo".
- **Bordas do domínio:** aluno transferido fora da soma, questão sem habilidade, contrato que chega só com `acertos` ou só com `total`, e título comprido sem espaço a 360 px.
- **Permissão:** a turma de outra escola não gera pedido a `/evolucao`. A segunda professora, na mesma aba, não herda nada da primeira.
- **Isolamento e recomeço:** outra turma no mesmo cliente tem a leitura dela. A resposta atrasada da turma anterior não entra na turma aberta nem fica no cache. Fora da tela, a leitura e a chave com o id da turma saem da memória (`gcTime: 0`).
- **Releitura:** não há releitura em intervalo. Voltar à janela só relê depois de 60 s, e a invalidação de `DESEMPENHO_QUERY_KEY` pela aprovação de um lote relê a evolução.

Cobertos: todas as linhas da tabela de testes têm o caso citado, e o nome confere no código.
- `TurmaHoje.test.tsx` e `Turma.test.tsx` têm os casos citados.
- `professor-turma-aberta.spec.ts` tem "com lote aprovado…", os dois tamanhos de tela, a acessibilidade e a resposta atrasada.
- `professor-sino.spec.ts:252` cobre a segunda professora, e agora a primeira também abre Hoje, com o controle de que a evolução está no cache.
- `roteiro-da-demonstracao.spec.ts:564` cobre o passo 4, com o texto novo e a linha da atividade.

Também conferi:
- **Lista do `cenarios.md`:** cada item do parágrafo "Em Hoje (11.0)" foi conferido sozinho, e todos têm teste.
- **Mutações:** as cláusulas novas de `TurmaHoje.tsx` e de `evolucao.ts` têm bloco. Os dois termos sem bloco (`detalhe !== undefined` e `sinais.isFetching`) estão justificados no documento, e concordo com as duas justificativas.
- **Transferido:** o e2e espera "19 de 32". Esse número só sai se a Elisa, transferida, ficar fora da soma, e se a lista com 2 corrigidos também ficar fora.
- **Sem `.skip`, `.only` nem `fixme`:** nenhum no diff. A rede é falsa nos testes de componente e a API é a real no e2e de Hoje. Nenhum mock esconde a regra, e não há provedor de IA envolvido.
- **Comando rodado:** `npx vitest run --project unidade` em `TurmaHoje.test.tsx` e `Turma.test.tsx` deu 74 de 74 verdes.
- **Texto antigo:** o grep de 11.5 só acha as ocorrências de `CRITERIO_DA_ATENCAO` previstas na tarefa, e nenhuma em `docs/`.
- **Concorrência:** a corrida que importa aqui, a resposta atrasada contra a troca de turma, tem teste real com `page.route` segurando a resposta.

Bloqueantes: nenhum.

Recomendações:
1. `e2e/professor-turma-aberta.spec.ts` › "resposta atrasada…": o mais provável é que o pedido seja abortado pelo `signal` quando a aba sai. Se for isso, a asserção sobre o cache passaria mesmo sem `gcTime: 0` e sem `turmaId` na chave. Quem prova essas duas cláusulas são os blocos de componente, e o e2e prova o comportamento de ponta a ponta. Vale um comentário no caso dizendo isso, para ninguém tomá-lo como a prova do `gcTime`.
2. `TurmaHoje.test.tsx` › "outra turma no mesmo cliente…": o caso monta a segunda turma logo depois do `unmount`, antes de o `gcTime: 0` limpar o cache. É isso que faz a mutação da chave sem `turmaId` aparecer, e está certo. Um comentário curto evitaria que alguém pusesse um `waitFor` ali e deixasse o teste vazio.
3. O `ErrorState` da seção mantém `tentando={evolucao.isFetching}`. No TanStack v5, a releitura de uma leitura sem dado volta a `pending`, e a tela mostra "Carregando…", então esse `tentando` não aparece. É a linha de antes, só renomeada, e não bloqueia. Fica para a retro avaliar se o termo é código morto.
4. `e2e/roteiro-da-demonstracao.spec.ts:571` usa `.click()` no `summary`, enquanto os outros specs usam `activate(…, hasTouch)`. Funciona, mas seria bom alinhar, se o roteiro rodar também no projeto `celular`.

Arquivos auditados:
- `tasks/prd-atencao-na-turma/11_task.md`
- `apps/web/src/areas/professor/turmas/api/evolucao.ts`
- `apps/web/src/areas/professor/turmas/TurmaHoje.tsx`
- `apps/web/src/areas/professor/turmas/TurmaHoje.test.tsx`
- `apps/web/src/areas/professor/turmas/Turma.test.tsx`
- `e2e/professor-turma-aberta.spec.ts`
- `e2e/professor-sino.spec.ts`
- `e2e/roteiro-da-demonstracao.spec.ts`
- `e2e/support/atencao-db.ts`

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-05 08:42:01 · `tasks/prd-atencao-na-turma/11_task.md`

VEREDITO: APROVADO

Esta rodada mudou só texto, aparência, comentários e documentos do processo. Nenhuma mudança grava, expõe ou envia dado pessoal.

Campos pessoais tocados: nenhum. A rodada fez as seis recomendações da ordem `.processo/ordens/11_task-r1.md`, e todas estão feitas:
1. O texto de apoio agora diz "nas suas disciplinas", alinhado com a spec (`techspec.md` §9) e com o teste.
2. Um filete separa uma habilidade da outra.
3. O fundo de hover de "Atividade a atividade" ganhou respiro em volta da seta.
4. O e2e da resposta atrasada ganhou um comentário dizendo que ele não prova o `gcTime: 0` nem o id da turma na chave do cache.
5. O teste de "outra turma no mesmo cliente" ganhou um comentário avisando que um `waitFor` ali deixaria o caso vazio.
6. O roteiro da demonstração abre a lista com `activate(…, hasTouch)`, como os outros specs, em vez de `.click()`.

Sobra "na sua disciplina" só em `apps/web/src/areas/professor/turmas/TurmaHoje.tsx:264`, que é outro texto (o dos sinais). Não ficou nenhuma cópia antiga do apoio em `docs/interface.md` nem em `e2e/`.

Fora da tabela de dados do docs/lgpd.md: nada.

Autorização por objeto: ok. Não há rota nova. `/evolucao` continua como auditado na 1ª rodada: resposta igual para id inexistente, outra escola e colega sem vínculo.

Logs: limpos. O diff não acrescenta `console` nem `logger`.

Auditoria: não se aplica. É a professora lendo o agregado da própria turma.

Envio externo: nenhum.

Seed/fixture: sintético. Nas fotos aparecem só a escola "Colégio sintético da vitrine…" e a "Professora Sintética…". A rodada não mexeu em `e2e/support/atencao-db.ts`.

Fotos da tela: vi quatro delas, da escola cheia (7ºA com a lista aberta, no computador e no celular; 2ºB no computador) e da escola vazia, na seção "Acerto por habilidade". A seção mostra só o código e a descrição da habilidade, "19 de 32", título e data da atividade com "N de M", e "Menos de 3 alunos…" onde haveria 1 ou 2. Não aparece nome, matrícula nem nota de aluno. O apoio novo, "nas suas disciplinas", aparece nas fotos do computador e do celular e é o texto de `TurmaHoje.tsx:61`. A escola vazia mostra o vazio tracejado, sem nenhum dado de pessoa.

Pergunta de fechamento: o código responde. A rodada não grava nem envia nada novo, e o arquivo do titular continua cobrindo o que já existia.

Bloqueantes: nenhum.

Recomendações: nenhuma nova. A recomendação da 1ª rodada sobre `/v1/sinais` levar `aluno.nome` ao navegador com o painel "Ver quem" fechado continua registrada no `TODO.md`, item "(X3, validação e 10.0)", parte (a).

Arquivos auditados:
- .processo/ordens/11_task-r2.diff
- apps/web/src/areas/professor/turmas/TurmaHoje.tsx
- .processo/vitrine/ (as quatro fotos acima)

## frontend-reviewer · 2ª rodada · APROVADO · 2026-12-05 08:42:15 · `tasks/prd-atencao-na-turma/11_task.md`

VEREDITO: APROVADO

Tela vista: sim (13 fotos lidas, cheia e vazia). As fotos batem com o código da árvore: aparecem o texto "nas suas disciplinas" e o filete entre as habilidades.

Estados: ok. Com dado e vazio foram conferidos nas fotos. O diff desta rodada não mexe em carregando nem em erro.

Acessibilidade: ok. O resumo "Atividade a atividade" continua com 44 px de altura (`min-h-11`) e segue sendo `summary` nativo. O respiro `-mx-2 px-2` deixa a seta alinhada com o texto, e o fundo de hover fica dentro do cartão.

Chromebook fraco: ok. O diff não traz leitura, releitura nem componente novo. Não fiz teste com throttling.

Celular: ok a 360 px. Não há rolagem horizontal nem corte no conteúdo, e o filete separa bem as habilidades com as listas abertas. A barra de baixo no meio da foto é a barra fixa da casca na foto de página inteira. Nenhuma tela rola a 1366 × 768; o conteúdo cortado no pé das fotos com clique é a rolagem do miolo.

Ação oficial protegida: sim. A aba é só de leitura e não mostra nome de aluno nem nota.

Correções da ordem da 1ª rodada, todas feitas:

| Item | Situação |
|---|---|
| 1. Apoio no plural | Aplicado em `TurmaHoje.tsx`, no teste e na `techspec.md`. Não sobra a frase antiga em `docs/` nem no `cenarios.md`. |
| 2. Filete entre as habilidades | Aplicado e visível nas fotos do computador e do celular. O primeiro item não ganha filete. |
| 3. Respiro no fundo de hover | Aplicado e visível na foto do computador com a segunda lista aberta. |
| 4. Comentário no e2e da resposta atrasada | Aplicado. |
| 5. Comentário no caso "outra turma no mesmo cliente" | Aplicado. |
| 6. `activate(…, hasTouch)` no roteiro | Aplicado. |

Não rodei as suítes de teste nem os e2e nesta rodada.

Bloqueantes: nenhum.

Recomendações:
- Em `apps/web/src/areas/professor/turmas/TurmaHoje.tsx:264`, o texto do bloco do Tutor ainda diz "Você vê aqui os sinais e o uso da turma na sua disciplina", na mesma aba em que o apoio do acerto agora diz "nas suas disciplinas". Não conferi se os sinais e o uso somam mais de uma disciplina. Vale conferir quando alguém revisar os textos de Hoje.
- "Nenhum aluno abaixo da metade nesta habilidade" logo abaixo de "Nenhuma atividade com 3 ou mais alunos corrigidos" continua visível nas fotos (EF07MA08 e as duas do 2ºB). Já está no `TODO.md`.

## infra-guardian · 2ª rodada · APROVADO · 2026-12-05 08:42:15 · `tasks/prd-atencao-na-turma/11_task.md`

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
- A tarefa não tem item de infra para corrigir. Nesta rodada o diff mexe só em texto, CSS e comentários de `apps/web/src/areas/professor/turmas/TurmaHoje.tsx`, em comentários de teste e e2e (`TurmaHoje.test.tsx`, `e2e/professor-turma-aberta.spec.ts`), no `activate(…, hasTouch)` de `e2e/roteiro-da-demonstracao.spec.ts`, e em documentos (`techspec.md`, `TODO.md`, `11_task.md`, achados). Não há mudança em `apps/api`, `apps/worker` nem `packages`. Também não muda a consulta `/evolucao`, o `staleTime` ou o `gcTime` dela, a releitura, a fila ou a IA. A carga da aba Hoje às 10h é a mesma da 1ª rodada.
- As duas recomendações de infra da 1ª rodada estão no `TODO.md`, no item da 7.0, com o Arquiteto como dono e prazo "antes do piloto". São elas: pôr `/evolucao` no cenário de carga do professor e tirar o `EXPLAIN` das consultas em staging com o volume sintético de dez escolas. Elas continuam valendo, e é antes do piloto que isso precisa estar feito.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-05 08:42:20 · `tasks/prd-atencao-na-turma/11_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum novo. O diff desta rodada não grava em `Nota`, em `correcao` nem em `validacao_do_lote`. Todos com autor humano? sim. A semente de e2e (`e2e/support/atencao-db.ts`) não mudou desde a 1ª rodada.
Decisão autônoma sobre aluno: ausente. A aba Hoje continua mostrando só o agregado por habilidade e não dispara nenhuma ação.
Aprovação registrada: ok. O acerto continua vindo só de lote aprovado de objetiva. Nenhum campo, texto ou foto propõe nota ou conceito em discursiva ou redação (D55).
Supervisão do tutor: ok. A rodada não toca os sinais, o selo IA nem "O que o Tutor faz sozinho". Nas fotos `professora--professor-turmas-01a245c3-b504-7124-8301-dc9c94c4651a--computador.png` e `vazia--...--Acerto-por-habilidade--celular.png` eles aparecem como antes.
Autonomia declarada e visível: sim. Não mudou.

Bloqueantes: nenhum.

Correções exigidas: a 1ª rodada não exigiu nenhuma correção bloqueante. Das seis recomendações da ordem `11_task-r1.md`, as cinco que precisam de código ou comentário foram aplicadas, e a sexta foi uma mudança de documento:
1. O apoio do acerto passou de "na sua disciplina" para "nas suas disciplinas". O texto agora diz que a soma junta as disciplinas da professora na turma (RF5), e isso deixa mais claro de onde vem o número. Mudou em `apps/web/src/areas/professor/turmas/TurmaHoje.tsx:61`, no teste em `TurmaHoje.test.tsx:823` e na `techspec.md` §9. A mutação de volta ao texto antigo tem bloco no `11_task.md`. As fotos da escola cheia e da vazia, no computador e no celular, já mostram o texto novo.
2. Entraram o filete entre as habilidades e o respiro no fundo de hover de "Atividade a atividade". São só desenho e não mudam texto nem papel.
3. Entrou um comentário em `e2e/professor-turma-aberta.spec.ts:142`, dizendo que o caso da resposta atrasada não prova o `gcTime: 0`.
4. Entrou um comentário contra pôr um `waitFor` no caso "outra turma no mesmo cliente" (`TurmaHoje.test.tsx:998`).
5. O roteiro passou a abrir o resumo com `activate(…, hasTouch)` (`e2e/roteiro-da-demonstracao.spec.ts:571`).
6. Os itens sem aplicar foram para o `TODO.md`, com dono.

Nada disso toca nota, aprovação, tutor, autonomia, auditoria ou métrica de professor. Nas fotos não aparece nome de aluno, nota, conceito, ranking nem inferência emocional, e a contagem continua com o piso de 3 alunos.

Recomendações:
- Continua aberto no `TODO.md` o achado da 1ª rodada sobre "Nenhum aluno abaixo da metade nesta habilidade" logo abaixo de "Nenhuma atividade com 3 ou mais alunos corrigidos". Ele aparece na foto `professora--professor-turmas-01a245c3-b45d-7817-9afd-ede00557a6c7--celular-1.png` e vem de `apps/web/src/areas/professor/turmas/TurmaHoje.tsx:333`. Fica para a validação e a retro.
- `TurmaHoje.tsx:264` ainda diz "Você vê aqui os sinais e o uso da turma na sua disciplina", no singular, enquanto o apoio do acerto agora usa o plural. É uma linha de outra tarefa, dos sinais. Vale conferir a concordância com o RF5 quando alguém revisar os textos de Hoje.

Arquivos auditados:
- .processo/ordens/11_task-r2.diff
- .processo/ordens/11_task-r1.md
- apps/web/src/areas/professor/turmas/TurmaHoje.tsx
- As fotos lidas, em .processo/vitrine/: 7ºA no computador (com a lista aberta e fechada), 2ºB no celular e a escola vazia no celular.

## test-engineer · 2ª rodada · APROVADO · 2026-12-05 08:42:46 · `tasks/prd-atencao-na-turma/11_task.md`

VEREDITO: APROVADO

Esta é a 2ª rodada. Audito o diff `af5cf45..bad53d8` e o que ele afeta, e confiro os seis itens da ordem `.processo/ordens/11_task-r1.md`. Depois de `bad53d8`, a árvore só mudou nos arquivos que os hooks de revisão escrevem (as linhas da 2ª rodada em `11_task.md`, `achados/` e `indice.md`).

Cenários exigidos: os mesmos da 1ª rodada, que não mudaram. A esta rodada cabe só conferir as seis correções.
1. O texto de apoio do acerto passa a dizer "nas suas disciplinas" (RF5), e a spec muda junto.
2. Um filete entre as habilidades.
3. Um respiro no hover do resumo.
4. Um comentário no e2e da resposta atrasada.
5. Um comentário contra um `waitFor` no caso "outra turma no mesmo cliente".
6. O roteiro usa `activate(…, hasTouch)` no `summary`.

Cobertos:
- **Item 1:** `apps/web/src/areas/professor/turmas/TurmaHoje.tsx:61`, o teste em `TurmaHoje.test.tsx:823` e a `techspec.md` §9 (linhas 226-227) dizem agora "nas suas disciplinas".
  - O bloco novo em "Mutações" volta o texto para "na sua disciplina". O caso citado, "com lote aprovado: uma barra por habilidade…" (`TurmaHoje.test.tsx:814`), compara com `toContain` a frase inteira. Com a mutação a frase não está mais na tela, e o caso fica vermelho pelo motivo certo, a cláusula alterada.
  - O nome do caso confere no código.
  - O grep não acha cópia antiga do apoio em `docs/interface.md`, `e2e/` nem `cenarios.md`.
- **Itens 2 e 3:** as classes estão em `TurmaHoje.tsx` (`HabilidadeDaTurma` e o `summary`) e não têm bloco de mutação. A justificativa está escrita no documento: são só desenho, sem condição, texto nem papel, e o jsdom não aplica o CSS. Concordo, porque nenhuma regra depende delas. Na foto `...Atividade-a-atividade-...--computador.png` aparecem o filete e o fundo do hover com respiro.
- **Item 4:** o comentário está em `e2e/professor-turma-aberta.spec.ts:142-143`. Ele diz que o caso prova o comportamento de ponta a ponta, e que quem prova o `gcTime: 0` e o `turmaId` na chave são os casos de componente.
- **Item 5:** o comentário está em `TurmaHoje.test.tsx`, logo depois de `primeira.unmount()`. Ele explica por que a segunda turma é montada sem espera.
- **Item 6:** `e2e/roteiro-da-demonstracao.spec.ts:571` usa `activate(…, hasTouch)`, com o import acrescentado. O `hasTouch` está no escopo do caso (linha 110).
- **Comando rodado:** `npx vitest run --project unidade apps/web/src/areas/professor/turmas/TurmaHoje.test.tsx` deu 64 de 64 verdes.
- **Desligados:** o diff não traz `.skip`, `.only`, teste comentado nem mock novo, e nenhum provedor de IA entra.

Bloqueantes: nenhum.

Recomendações:
- `apps/web/src/areas/professor/turmas/TurmaHoje.tsx:264`, o texto do bloco do Tutor, ainda diz "na sua disciplina", na mesma aba em que o apoio agora diz "nas suas disciplinas". O `frontend-reviewer` já registrou isso na 2ª rodada. Vale conferir, quando alguém revisar os textos de Hoje, se os sinais somam mais de uma disciplina. Não é desta tarefa e não bloqueia.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-05 08:42:56 · `tasks/prd-atencao-na-turma/11_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum

As seis correções da ordem da 1ª rodada (`.processo/ordens/11_task-r1.md`) foram feitas:

1. **Texto do apoio.** Agora diz "nas suas disciplinas" em três lugares: `apps/web/src/areas/professor/turmas/TurmaHoje.tsx:61`, `TurmaHoje.test.tsx:823` e `techspec.md` §9 (linhas 226-227), que também explica o motivo (RF5, como em Alunos). Procurei a frase antiga em `docs/`, `cenarios.md`, `e2e/` e `apps/web/src` e não sobrou nenhuma. A única "na sua disciplina" que ficou é a de `TurmaHoje.tsx:264`, que fala dos sinais da 8.0 e não do acerto. A mudança tem bloco de mutação no `11_task.md`, e o nome do caso citado bate com `TurmaHoje.test.tsx:814`.
2. **Filete entre as habilidades.** Está em `TurmaHoje.tsx:360`, com `border-t border-linha pt-4 first:border-t-0 first:pt-0`. Dentro do cartão (`:294`), a primeira habilidade é de fato o primeiro filho, então ela fica sem filete. Na foto `...Atividade-a-atividade-...--computador.png` e na `--celular-1.png`, o filete aparece entre EF07MA01 e EF07MA08 e não aparece acima da primeira.
3. **Respiro do resumo.** Está em `TurmaHoje.tsx:371`, com `-mx-2 ... rounded-controle px-2`. O `rounded-controle` existe (`index.css:142`). Na foto do computador, o fundo de hover já não começa rente à seta.
4. **Comentário no e2e da resposta atrasada.** Está em `e2e/professor-turma-aberta.spec.ts:142-143`: diz que o caso prova o comportamento de ponta a ponta e que quem prova o `gcTime` e o `turmaId` na chave são os casos de componente.
5. **Comentário contra o `waitFor`.** Está em `TurmaHoje.test.tsx:998`, logo depois do `unmount`.
6. **`activate(…, hasTouch)` no roteiro.** Está em `e2e/roteiro-da-demonstracao.spec.ts:571`, com o import ajustado.

Os destinos do que ficou sem aplicar estão registrados no `TODO.md` (seção nova "Da atencao-na-turma, tarefa 11.0, fora dela", o item da 7.0 e o item da aba Hoje), cada um com dono. A tabela do `11_task.md` concorda com eles.

Recomendações:
- `TurmaHoje.tsx:359`: o comentário antes do `<div>` descreve uma escolha de desenho que a classe já mostra. Pode sair.
- `e2e/professor-turma-aberta.spec.ts:142-143`: o comentário tem uma linha bem longa e quebra no meio da frase ("os casos de" / "componente"). Vale quebrar num ponto natural.
