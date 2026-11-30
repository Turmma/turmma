# Achados das revisões — `tasks/prd-prova-no-papel/13_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## frontend-reviewer · 1ª rodada · APROVADO · 2026-11-30 04:31:02 · `tasks/prd-prova-no-papel/13_task.md`

VEREDITO: APROVADO

Tela vista: sim (6 fotos lidas, cheia, no computador a 1366 e no celular a 360: painel da prova no papel, folha "Lançar à mão" e confirmação "Desfazer leitura"). A escola vazia não se aplica, porque o vazio do painel é da 12.0. A pergunta "Trocar pelas minhas" e a folha de 20 questões não estão em foto. Li o código e o e2e que as provam: `e2e/professor-lancar-a-mao.spec.ts`, `LancarAMao.test.tsx` e `lancamento-no-papel.ts`.

Estados: ok.
- Carregando: a folha não lê nada do servidor, então o carregando dela é o salvar ("Salvando…", botão e opções desligados, `LancarAMao.tsx:128-130,137,150`). O mesmo vale para "Trocando…" e "Desfazendo…" nos diálogos.
- Vazio: não se aplica à folha, porque ela sempre tem questões. O vazio do painel é da 12.0.
- Erro: "Não foi possível salvar. Tente de novo em instantes." aparece na folha ou no diálogo onde a pessoa está, sem código técnico. O `409` vira a pergunta "<nome> já tem respostas (lida). Trocar pelas suas?" em vez de erro.
- Com dado: a folha reabre com as marcas já gravadas.

Acessibilidade:
- As linhas são `fieldset`/`legend` com rádios nativos (setas funcionam).
- "falta marcar" vem em texto na linha, mais `role="alert"` e foco na primeira linha que falta (`LancarAMao.tsx:39,102-116`).
- O foco fica preso na folha e volta ao "Lançar à mão" do aluno certo; o e2e confere isso, os alvos de 24 px, o foco visível e o axe.
- Os nomes acessíveis dizem o aluno ("Lançar à mão as respostas de Ana Souza").
- Não há vocabulário de nota nem de versão, e o e2e confere.

Chromebook fraco: sem peso novo. A folha são no máximo 20 linhas de rádio nativo e a lista de alunos é a da 12.0. O e2e cobre 45 alunos com a folha aberta sem rolagem de página. Nada de imagem nesta tarefa. Não vi teste com throttling de CPU e rede para esta tela; fica para a validação.

Celular: ok.
- Nas fotos a 360 px não há rolagem horizontal nem texto cortado.
- Os rádios são círculos de 24 px com rótulo de 44 px de altura (`LancarAMao.tsx:42,50`). "Em branco" e "Anulada" quebram de linha sem esconder a ação.
- O rodapé com "Salvar" (44 px) fica à vista, e o miolo rola por dentro. O e2e prova isso com 20 questões, `paginaNaoRola` e `horizontalOverflow` nos projetos `chromebook` e `celular`.
- Nada depende de hover ou atalho.
- O fluxo faz parte da prova no papel, que não exige celular para o professor.

Ação oficial protegida: sim. Nada vira nota aqui (D7, D56), e a folha não usa palavra de nota. As duas ações que sobrescrevem ou apagam têm confirmação com aluno e prova à vista e o efeito dito antes:
- "Trocar as respostas" (`PainelNoPapel.tsx`, `LancamentoNaTela`): só ao confirmar sai o `PUT` com `substituir`.
- "Desfazer a leitura" (`ConfirmarDesfazer`): o `DELETE` só sai ao confirmar. A foto `…--Desfazer-leitura--computador.png` mostra o diálogo com Aluno, Prova e o efeito.

Bloqueantes: nenhum.

Recomendações (não bloqueiam):
1. **Erro de salvar fora da vista.** `LancarAMao.tsx:153-154`: o alerta de falha fica no fim do miolo que rola, e o "Salvar" está no rodapé fixo. Com 20 questões a 360 px, quem salva com o miolo rolado para cima falha sem ver a mensagem. Só o leitor de tela a lê na hora. Vale levar o alerta para o rodapé, ou rolá-lo para a vista quando aparecer.
2. **"1 lidas · 3 faltam".** Concordância errada no painel (foto `…--computador.png`); a frase vem de `textoDasContagens`, `painel-no-papel.ts:52`, da 12.0. Fica "1 lida · 3 faltam" no singular.
3. **Botões compactos da linha.** "Lançar à mão", "Desfazer leitura" e "Reimprimir" têm 36 px, acima do mínimo de 24 px. Se "Lançar à mão" for a ação principal do cartão no celular, 44 px seria mais seguro.
4. **Esc fecha o painel de baixo junto com a folha.** O e2e registra isso como defeito antigo do `Sheet`, já no `TODO.md`. Quem tecla Esc na folha perde também o painel e as marcas, o que atrapalha mais com 20 questões.

Caminhos principais: `apps/web/src/areas/professor/prova-no-papel/LancarAMao.tsx`, `apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx`, `e2e/professor-lancar-a-mao.spec.ts`.

## privacy-guardian · 1ª rodada · APROVADO · 2026-11-30 04:31:06 · `tasks/prd-prova-no-papel/13_task.md`

VEREDITO: APROVADO

**Campos pessoais tocados:** só o nome do aluno na tela e o `alunoId` (UUID) no caminho do `PUT` e do `DELETE` de `…/papel/alunos/:alunoId/respostas`. As letras marcadas vão no corpo do `PUT` e também ficam guardadas no navegador, num `useState` (`gravadas`, em `apps/web/src/areas/professor/prova-no-papel/lancamento-no-papel.ts:21-33`). Somem quando o painel fecha. Nada vai para `localStorage`, `sessionStorage` nem para a URL. A tarefa não cria migration, coluna nem rota.

**Fora da tabela de dados do docs/lgpd.md:** nada. Não há campo novo, e nenhum campo proibido para aluno aparece.

**Autorização por objeto:** ok.
- A tarefa não abre rota nova. As duas rotas usadas são da 6.0 (`apps/api/src/atividade/prova-no-papel/prova-no-papel.controller.ts:66-84`), com permissão por ação, aplicação travada e folha ativa do aluno exigida.
- Aluno de outra turma recebe `404`, e a tela mostra só "Não foi possível salvar. Tente de novo em instantes.", sem confirmar se o aluno existe.
- O corpo do `409` (que traz as marcas já gravadas) não é lido pela tela. A frase da troca usa só a situação da lista que o professor já vê.
- A lista é guardada separada por pessoa (chave da 12.0). O e2e "a segunda pessoa na mesma aba" prova que quem entra depois não vê o nome nem as marcas de quem saiu.

**Logs:** limpos. Não há `console` nem logger nos arquivos novos. A única mensagem com nome está no apoio do e2e (`e2e/support/atividade-db.ts`, `lerFolhaDe`, com o nome sintético "Ana Souza"), e é só de teste.

**Auditoria:** presente onde a regra pede, no servidor, da 6.0:
- trocar respostas por cima: `prova_papel.leitura_substituida` (`prova-no-papel.service.ts:217-218`);
- desfazer: `prova_papel.respostas_desfeitas` (`prova-no-papel.service.ts:181`).

Os dois registros levam o aluno como alvo e não guardam as letras. A tela só aciona esses caminhos, e sempre depois de uma confirmação.

**Envio externo:** nenhum. Não há IA nem terceiro: a leitura e o lançamento ficam entre o navegador e a nossa API.

**Seed/fixture:** sintético. Os nomes são "Ana Souza", "Bia Lima" e, nas fotos, "Aluno Sintético Caio aacf3528" e "Colégio sintético da vitrine". As 20 questões repetem um enunciado sintético (`completarAsQuestoes`).

**Fotos da tela:**
- No painel (`…--computador.png`), cada cartão mostra nome e situação em texto ("Falta ler"). Não aparece matrícula nem o código da folha.
- Na folha de lançar (`…--button-name-Lançar-à-mão-as-respostas-de-Ana-Souza--computador.png`) aparecem só o nome do aluno clicado e as opções. Nenhuma linha vem marcada, e não há nota nem versão do caderno. Origem: `LancarAMao.tsx:135-149`.
- Na confirmação de desfazer (`…--Desfazer-leitura--celular.png`) aparecem só aluno, prova e o efeito. Origem: `PainelNoPapel.tsx` (`ConfirmarDesfazer`).

Tudo isso é para a professora da turma, que é quem pode ver.

**Pergunta de fechamento:** responde. A troca e o desfazer ficam na auditoria, com o aluno como alvo. As respostas ficam na tentativa da 6.0, já coberta pelo arquivo do titular, e esta tarefa não envia nada para fora.

**Bloqueantes:** nenhum.

**Recomendações:**
1. `apps/web/src/areas/professor/prova-no-papel/LancarAMao.tsx:134`: o atributo `data-lancar-a-mao={alunoId}` deixa o UUID do aluno exposto no DOM. Não vaza nada, porque é UUID e só a professora da turma vê. Mas parece servir apenas de seletor de teste, e um atributo sem valor bastaria.
2. A pendência do Esc no `TODO.md` (fecha o `Sheet` de cima e também o painel de baixo) não tem efeito de privacidade. Fica registrada para o `frontend-reviewer` e para o Arquiteto.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-11-30 04:31:14 · `tasks/prd-prova-no-papel/13_task.md`

VEREDITO: APROVADO
Tabelas verificadas: nenhuma tabela nova. Esta tarefa não tem migration nem mudança de schema, e não toca `apps/api` nem `packages/core`. O seed do e2e (`e2e/support/atividade-db.ts`) continua lendo `turma` e `disciplina` com `escola_id = $1`, e o `insert into artefato` leva `escola_id` e `ano_letivo_id`.
Queries verificadas: nenhuma query nova na API. A tela usa duas rotas que já existiam desde a 6.0, `PUT` e `DELETE` em `…/papel/alunos/:alunoId/respostas` (`apps/web/src/areas/professor/prova-no-papel/api.ts:44-52`). O corpo é só `{ marcas, substituir }`, sem `escolaId` no corpo nem na query. A chave do cache das folhas continua levando `usuarioId` e a aplicação (`api.ts:26`), e a releitura depois de lançar ou desfazer usa essa mesma chave. `lerFolhaDe` no e2e passa pela API com o token da professora, sem acesso direto ao banco.
Teste de isolamento: presente e efetivo. Não há escopo novo nesta tarefa. O escopo das rotas usadas é provado em `apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts:320-357`: os repositories são chamados sozinhos com o contexto de outra escola e de outro ano, e a troca não apaga nem grava. No front, o caso "a segunda pessoa na mesma aba, sem recarregar" (`e2e/professor-lancar-a-mao.spec.ts:265`) usa outra escola e confere que a folha abre vazia, sem o nome da primeira professora.
Bloqueantes: nenhum
Recomendações:
- `apps/web/src/areas/professor/prova-no-papel/lancamento-no-papel.ts:21-27`: o mapa `gravadas` guarda as marcas só por `alunoId`. Hoje ele é limpo porque o componente sai da tela quando a sessão troca, e o caso do e2e da linha 265 confirma isso. Para não depender disso, vale pôr o `usuarioId` da sessão na chave, do mesmo jeito que a `folhasQueryOptions` já faz, ou limpar o mapa quando a pessoa da sessão muda.
- Na mensagem de erro, o front transforma em "Não foi possível salvar…" toda resposta que não for `409`, inclusive o `404` de aluno de outra turma ou escola. Isso não vaza nada. Fica registrado para não surgir no futuro uma mensagem própria para o `404`, porque ela confirmaria que o registro existe (regra 10, item 6).

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-11-30 04:31:14 · `tasks/prd-prova-no-papel/13_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta tarefa. A 13.0 é só tela. Ela grava respostas pelo `PUT …/papel/alunos/:alunoId/respostas` e apaga pelo `DELETE` da mesma rota, os dois da 6.0, que já foi auditada. A professora lança e confirma. Nenhum job, seed ou webhook novo grava em `Nota`. O helper de e2e `lerFolhaDe` (`e2e/support/atividade-db.ts:975`) grava uma leitura de teste pela API, com o token da professora, e não toca em `Nota`. Todos com autor humano? sim

Decisão autônoma sobre aluno: ausente. Trocar respostas por cima de uma leitura é decisão da professora. A tela pergunta "<nome> já tem respostas (lida). Trocar pelas suas?" e só manda `substituir` quando ela confirma (`apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx:751`). "Desfazer leitura" diz o efeito antes de confirmar (`apps/web/src/areas/professor/prova-no-papel/painel-no-papel.ts:896`).

Aprovação registrada: ok. Nenhuma saída de IA entra neste fluxo: o lançamento é feito pela professora, e a leitura da folha não usa IA (D83, D89). O registro em auditoria da troca e do desfazer é da 6.0 (`prova_papel.respostas_desfeitas`, no `prova-no-papel.service.ts`).

Supervisão do tutor: ok. A tarefa não toca no tutor.

Autonomia declarada e visível: sim. A tarefa não cria agente nem muda nível de autonomia.

Nas fotos:
- **Folha "Lançar à mão"** (`…button-name-Lançar-à-mão-as-respostas-de-Ana-Souza--computador.png` e `--celular.png`): mostra só A, B, C, D, "Em branco" e "Anulada (conta como erro)". Não aparece nota, conceito, pontuação nem sugestão de nota, e nenhuma linha vem marcada de saída. "Cancelar" e "Fechar" ficam à vista o tempo todo, então sair não é mais difícil que entrar (D59).
- **Confirmação de "Desfazer leitura"** (`…Desfazer-leitura--computador.png` e `--celular.png`): mostra aluno, prova e efeito antes de confirmar, sem consequência automática para o aluno.
- **Testes:** os dois verificam que não aparece vocabulário de nota. O e2e faz isso em `e2e/professor-lancar-a-mao.spec.ts:171` (`VOCABULARIO_DE_NOTA`) e o teste de unidade em `apps/web/src/areas/professor/prova-no-papel/LancarAMao.test.tsx:127`.

Bloqueantes: nenhum

Recomendações:
1. **Texto do painel na prova no papel.** Nas fotos do painel (`professora--professor-turmas-01a22b5a-…--computador.png` e `--celular.png`), aparece: "Os alunos estão respondendo. A prova encerra sozinha quando a janela fecha (…), e o Assistente corrige." A frase vem de `apps/web/src/areas/professor/atividades/AtividadesDaTurma.tsx:56`, que já existia e não está no diff. Na prova no papel, a correção é a do lote, feita sem IA (D83), e a nota só existe depois da validação humana (D56). Dizer que "o Assistente corrige" põe a IA num lugar que ela não ocupa aqui, e "Os alunos estão respondendo" também não serve para o papel. Sugestão: levar à 17.0 ("Encerrar e corrigir") um texto próprio para a aplicação no papel.
2. **O Esc fecha a folha e o painel juntos no Chromium.** Já está registrado no `TODO.md`. Não fere a regra 70, mas mexe com o "sair nunca é mais difícil que entrar" (D59) pelo lado oposto: a pessoa perde o painel sem querer. Vale priorizar o conserto do `Sheet` e do `Dialog` compartilhados.

## infra-guardian · 1ª rodada · APROVADO · 2026-11-30 04:31:28 · `tasks/prd-prova-no-papel/13_task.md`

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
- `apps/web/src/areas/professor/prova-no-papel/lancamento-no-papel.ts`, `onSuccess` de `useLancar` e de `useDesfazer`: hoje a folha ou o diálogo só fecha depois que a lista termina de ser relida, porque o código espera o `invalidateQueries` antes do `aoConcluir()`. Se o `GET …/papel/folhas` ficar lento às 10h, a professora fica olhando "Salvando…" ou "Desfazendo…" por esse tempo também, com o `204` já recebido. Vale fechar ao receber o `204` e deixar a lista se reler por trás. Isso não muda o que fica gravado.
- O painel já se relê de tempos em tempos com a prova aberta (`refetchInterval`, da 12.0), e agora cada salvar, desfazer ou `409` dispara mais uma leitura da lista. É uma leitura por ação da professora e não pesa. Fica o registro para o cenário de carga, quando o painel da prova no papel entrar nele: medir a lista das folhas com uma turma de 45 alunos.

A tarefa só mexe na tela e não muda nada no servidor. As duas rotas que ela usa (`PUT` e `DELETE` em `…/papel/alunos/:alunoId/respostas`) são da 6.0. Elas passam pelo limite global por usuário e por escola, e o servidor resolve o clique duplo e a corrida entre duas pessoas: as mesmas marcas são aceitas de novo sem efeito, marcas diferentes voltam como `409` e só trocam com `substituir`. O que a tela guarda (as marcas já gravadas e a trava por número de pedido) fica na memória do navegador, e não do servidor. Nenhum teste chama provedor pago. O seed do e2e grava direto no banco e lê a folha pela API.

## revisor-geral · 1ª rodada · APROVADO · 2026-11-30 04:32:08 · `tasks/prd-prova-no-papel/13_task.md`

VEREDITO: APROVADO

Escopo: respeitado. As subtarefas 13.1 a 13.3 estão feitas, e nada da 17.0 ("Encerrar e corrigir") entrou.

Aderência à Tech Spec: ok. Das seis divergências, a 1, a 2, a 4 e a 6 estão em `techspec.md` §9 ("como construído na 13.0"). A 3 e a 6 estão também em `cenarios.md` §5 e em `docs/interface.md` 1.9. A divergência 5 é só o plano de arquivos da própria tarefa e não muda a arquitetura.

Portão local: carimbo válido. O `conferir` respondeu "portão local válido para o código atual (typecheck, lint, segredo, dependencias, unidade, alvo)".

Bloqueantes: nenhum.

Recomendações:
1. **Divergência 5 sem lugar na spec:** em `tasks/prd-prova-no-papel/13_task.md:97`, a coluna "Onde está na spec" diz "esta tabela". É aceitável porque a divergência é só sobre os arquivos da tarefa. Mesmo assim, o modelo pede que a coluna aponte um documento: vale dizer explicitamente que não há nada na techspec a mudar.
2. **Indentação do diálogo:** em `apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx:256-274`, o `ConfirmDialog` da `pergunta` está com recuo a mais em relação ao resto do arquivo. É só leitura.
3. **`trocando` fica preenchido depois de trocar:** em `apps/web/src/areas/professor/prova-no-papel/lancamento-no-papel.ts:121-124`, quando "Trocar pelas minhas" dá certo, a folha fecha, mas `trocando` só é limpo na próxima abertura (`recomecar`). Hoje não dá efeito na tela, porque `LancamentoNaTela` some sem `lancando`. Limpar no `aoConcluir` deixaria o estado coerente para quem mexer depois.
4. **Cancelar a pergunta com a troca no ar:** se a pessoa fecha a pergunta enquanto o "Trocar pelas minhas" ainda está no ar (`closeTroca` → `recomecar`), a resposta bem-sucedida já não fecha a folha, que continua aberta com as marcas, embora o servidor tenha gravado. A lista relida mostra "Lançada à mão", e salvar de novo com as mesmas marcas responde `204`, então não há perda. Ainda assim, vale um caso de unidade ou uma linha na techspec dizendo que esse comportamento é o esperado.
5. **Nomes de teste cortados nas mutações:** vários blocos da seção "Mutações" citam o teste por um pedaço do nome ("vai à reserva do painel", "e só quem tem folha tem…", "nenhuma marcada, e o nome do aluno clicado"). Confirme que a ferramenta casa nome parcial. Se não casar, use o nome inteiro.
6. **Esc fecha também o painel de baixo:** o bug do `Sheet`/`Dialog` foi registrado no `TODO.md` com dono (Arquiteto). O texto de `docs/interface.md` 1.9 ("Esc continuam livres") continua verdadeiro. Como a 13.0 aumenta a exposição ao bug, vale priorizar o conserto antes da 15.0 e da 16.0.

As fotos (computador e celular: painel, folha de lançar à mão e confirmação de desfazer) batem com o RF12, com `cenarios.md` §5 e com `docs/interface.md` 1.9. Os textos são os do glossário, e não aparece nota, versão nem nada fora da tarefa.

## test-engineer · 1ª rodada · APROVADO · 2026-11-30 04:32:52 · `tasks/prd-prova-no-papel/13_task.md`

VEREDITO: APROVADO

**Cenários exigidos**
- Caminho feliz: o PUT leva a posição do caderno com as letras escolhidas (D, A, C), o `204` fecha a folha e a lista é relida.
- "Em branco" e "Anulada" vão como `branco` e `anulada`.
- Linha sem marca: nenhum pedido sai, aparece o aviso e o foco vai à linha que falta.
- O `409` vira a pergunta, com "(lida)", "(lançada à mão)" ou sem o parêntese. Confirmar manda `substituir`, e Cancelar não manda nada.
- Um `409` também na troca, e uma falha na troca.
- Os estados: carregando ("Salvando…"), erro e com dado.
- "Desfazer leitura": nada sai antes de confirmar; o erro aparece e dá para repetir.
- Clique duplo em "Salvar" e em confirmar o desfazer.
- Salvar e DELETE atrasados, com outra folha ou outra confirmação aberta nesse meio tempo.
- Recomeço: outro aluno depois de uma falha, o mesmo aluno de novo, a segunda pessoa na mesma aba.
- Quem tem o botão (`falta`, `lida`, `manual`, `sem_folha`) e a prova encerrada.
- O foco preso, devolvido ao aluno certo e à reserva quando o aluno sai da turma.
- A 360 px e a 1366 × 768: 20 questões e 45 alunos.
- Alvos de 24 px, axe e foco visível.
- Isolamento: a tarefa não tem rota nem consulta; o servidor é da 6.0.

**Cobertos**
- Todas as 17 linhas da tabela de testes têm o seu teste, citado pelo nome. Conferi um a um contra `LancarAMao.test.tsx` e `e2e/professor-lancar-a-mao.spec.ts`.
- `npx vitest run apps/web/src/areas/professor/prova-no-papel/LancarAMao.test.tsx` passou: 25 de 25.
- `node tools/processo/mutacoes.ts --faltando` diz que nenhuma linha nova com condição ficou sem bloco. O único termo sem bloco, o `instanceof ApiError`, tem motivo escrito e correto: `authedRequest` só lança `ApiError` ou o erro de rede.
- Os blocos que li citam testes que alcançam a cláusula. Exemplos:
  - O `isConnected` só cai com o Caio fora da turma.
  - O `isAtual` só cai com a folha de outro aluno aberta enquanto o pedido do primeiro está no ar.
  - O `has` e o `add` da trava só caem com os dois cliques no mesmo `act`, antes de o botão desligar. Isso é concorrência de verdade do lado do cliente; a do servidor é da 6.0.
- As asserções olham o resultado, e não só que o código rodou: o corpo do PUT lido do `fetch` falso, os pedidos contados por `page.on('request')`, o foco conferido no cartão certo.
- Não há `.skip`, teste comentado nem mock da regra: a rede é falsa e o resto é o código de verdade. Não há IA.

**Bloqueantes:** nenhum.

**Recomendações**
1. **Nome de teste que promete mais do que prova.** `LancarAMao.test.tsx:432` chama-se "…e a lista é relida", mas não confere releitura nenhuma. E o código nem relê nesse caminho: o `409` atrasado sai em `lancamento-no-papel.ts:62` antes do `invalidateQueries`. Basta tirar "e a lista é relida" do nome, aqui e na linha 53 da tabela da tarefa. A releitura do salvar atrasado que dá certo já é provada pelo teste da linha 459.
2. **O e2e do salvar atrasado não cairia sem a releitura.** Em `e2e/professor-lancar-a-mao.spec.ts:239`, o `waitForResponse` da lista e o "Lançada à mão" também se cumprem pela atualização automática de 15 s, que cabe no prazo de espera de 20 s. Além disso, o "não reabre" não pode falhar no e2e, porque ali nada reabre a folha. A prova real desses dois pontos está na unidade. Para o e2e provar a releitura, esperar a lista com prazo menor que os 15 s.
3. **A segunda pessoa vem de outra escola.** Em `e2e/professor-lancar-a-mao.spec.ts:265`, o caso usa outra escola, outra turma e outra aplicação. Por isso ele não cairia se o que o painel lembra do aluno passasse a viver fora do componente. O padrão da casa é esse mesmo. Um caso com outra pessoa que alcança a mesma aplicação provaria o "o painel esquece ao sair".
4. **Faltam dois casos de borda do domínio.**
   - Dois alunos com o mesmo nome: "Lançar à mão" do "(2 de 2)" leva o `alunoId` dele, e a folha mostra o nome com o "(2 de 2)".
   - O `404` de um aluno que saiu da turma com a folha aberta dá "Não foi possível salvar…". Hoje esse caminho só é provado com `500`. É o mesmo código, mas a autoconferência 11 afirma o caso do `404`.
5. **Clique duplo em "Trocar pelas minhas".** A trava é a mesma do "Salvar", e não há caso próprio. Fica como cobertura extra.
6. **O Esc fecha também o painel de baixo.** O `docs/interface.md` diz que "Esc continua livre", mas no Chromium o Esc fecha a folha e o painel por baixo (registrado no `TODO.md`, com o Arquiteto como dono). Nenhum teste da tarefa cobre o Esc; é assunto do `frontend-reviewer`.

Arquivos auditados:
- tasks/prd-prova-no-papel/13_task.md
- apps/web/src/areas/professor/prova-no-papel/LancarAMao.test.tsx
- apps/web/src/areas/professor/prova-no-papel/lancamento-no-papel.ts
- apps/web/src/areas/professor/prova-no-papel/LancarAMao.tsx
- apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
- e2e/professor-lancar-a-mao.spec.ts

## frontend-reviewer · 2ª rodada · APROVADO · 2026-11-30 04:54:47 · `tasks/prd-prova-no-papel/13_task.md`

VEREDITO: APROVADO
Tela vista: sim (6 fotos lidas: painel, folha "Lançar à mão" e confirmação "Desfazer a leitura", cada uma no computador e no celular, escola cheia). A escola vazia não tem turma com prova no papel aplicada. O estado vazio do painel é da 12.0.
Estados: ok. O diff desta rodada não mexe em carregando, vazio, erro nem com dado. O erro de salvar continua com texto que diz o que fazer, e há teste novo do 404 que mostra só "Não foi possível salvar…".
Acessibilidade: ok. O fieldset, o radiogroup e o foco de reserva não mudaram. Tirei o atributo `data-lancar-a-mao` e a prop `alunoId` da folha, e `grep` não acha nenhum uso restante em `apps`, `e2e` ou `docs`.
Chromebook fraco: sem mudança. Nada novo de render nem de rede. O e2e passou a usar prazo curto de 4 s para a releitura do salvar atrasado.
Celular: ok nas fotos a 360 px. Não há rolagem horizontal nem texto cortado. A folha tem Cancelar e Salvar fixos no rodapé, e a confirmação empilha seus botões. Os botões compactos da linha (36 px) já estão no `TODO.md` como recomendação da rodada anterior; o piso de 24 px passa. Rolagem a 1366 × 768: nenhuma tela rola.
Ação oficial protegida: sim. "Desfazer a leitura" mostra o aluno (Ana Souza), a prova e o efeito antes de confirmar. "Trocar as respostas" tem o mesmo resumo, com Aluno e Prova. Não há palavra de nota na folha.
Bloqueantes: nenhum. As correções exigidas da rodada anterior eram nenhuma, e as 8 recomendações baratas aplicadas bateram com o diff.
Recomendações (todas já registradas no `TODO.md`):
- O erro de salvar com 20 questões a 360 px fica fora da vista, no fim do miolo.
- A concordância de "1 lidas · 3 faltam" aparece na foto do painel (`apps/web/src/areas/professor/prova-no-papel/painel-no-papel.ts:52`).
- Os botões compactos da linha têm 36 px, abaixo dos 44 px que o celular pede só para a ação principal.

## infra-guardian · 2ª rodada · APROVADO · 2026-11-30 04:54:55 · `tasks/prd-prova-no-papel/13_task.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum
Rate limit: ok
Fila e prioridade: ok
Concorrência: protegida
Índice e paginação: ok
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok
Bloqueantes: nenhum. A rodada anterior não deixou correção exigida para conferir. O diff desta rodada (`.processo/ordens/diff-13-r2.patch`) muda só a web e os testes. Não toca API, fila, IA nem migration:
- O atributo `data-lancar-a-mao` saiu de `apps/web/src/areas/professor/prova-no-papel/LancarAMao.tsx`. Nenhum teste nem e2e usava esse atributo.
- O `ConfirmDialog` de `PainelNoPapel.tsx` só mudou de recuo.
- Entraram três casos de unidade em `LancarAMao.test.tsx`: dois alunos com o mesmo nome, o `404` sem frase própria e o clique duplo em "Trocar pelas minhas".
- O e2e do salvar atrasado ganhou prazo curto.

O clique duplo na troca segue protegido pela trava por pedido em `apps/web/src/areas/professor/prova-no-papel/lancamento-no-papel.ts:158-162`. O teste novo prova que sai um único `PUT` com `substituir`. A gravação continua idempotente no servidor, como na 1ª rodada. A releitura da lista continua sendo uma para cada salvar, mais a automática a cada 15 s só com a prova aberta e a janela à vista (`PainelNoPapel.tsx:332`). Com sessenta turmas às 10h, a carga não muda em relação ao que foi aprovado.
Recomendações:
- `e2e/professor-lancar-a-mao.spec.ts:261` e `:264`: o `PRAZO_DA_RELEITURA_MS` de 4 s vale também para o projeto `chromebook`. Se a esteira ficar instável nesse caso, suba para algo entre 6 e 8 s. Continua bem abaixo dos 15 s da atualização automática, que é o que o teste precisa separar.
- Os itens da 1ª rodada que estão no `TODO.md` continuam em aberto, sem bloqueio. Entre eles: fechar a folha ao receber o `204` e relar a lista por trás, e limpar `trocando` no `aoConcluir`.

## privacy-guardian · 2ª rodada · APROVADO · 2026-11-30 04:54:59 · `tasks/prd-prova-no-papel/13_task.md`

VEREDITO: APROVADO

Esta é a 2ª rodada. Auditei o diff desde a 1ª (árvore `9715837d` até `f708d3ad`) e as fotos refeitas. O código de `apps/` e `e2e/` no checkout é igual ao da árvore `f708d3ad`. Eu tinha pedido uma recomendação na 1ª rodada (item 7 da ordem): ela foi feita. As demais mudanças não tocam campo, rota, log nem envio.

Campos pessoais tocados: nenhum campo novo. A folha de lançar à mão mostra só o nome do aluno (`nomeNaTela`, com "(n de m)" quando dois alunos têm o mesmo nome) e o título da prova. Nas fotos aparecem nome, situação da folha ("Falta ler", "Lida") e as marcas A–D, Em branco e Anulada. Não aparece matrícula, nota, nem dado de outro aluno.

Fora da tabela de dados do `docs/lgpd.md`: nada.

Autorização por objeto: ok.
- O caso novo `LancarAMao.test.tsx:236` cobre dois alunos com o mesmo nome: o PUT sai só para o `alunoId` do aluno clicado, e nenhum para o outro. É a prova de que trocar o id pelo do outro aluno derrubaria o teste.
- O caso novo `LancarAMao.test.tsx:426` cobre o `404` de um aluno que saiu da turma. A tela diz só o texto genérico de erro, sem pergunta e sem palavra como "encontrado", "saiu" ou "existe". Cumpre o item 6 da regra 20 (e o 6 da regra 10): o `404` não confirma que o registro existe.

Logs: limpos. Não há `console` nem `logger` em `LancarAMao.tsx`, `lancamento-no-papel.ts` nem `PainelNoPapel.tsx`.

Auditoria: nada novo a auditar nesta rodada. O diff não mexe em leitura por coordenação ou rede, exportação, nota, permissão nem aprovação de saída de IA.

Envio externo: nenhum. A folha é lançada sem IA (D83).

Seed/fixture: sintético. O e2e usa "Ana Souza" e "Bia Lima", criados por `criarAlunoComMatricula`. A vitrine mostra "Colégio sintético…", "Aluno Sintético…" e "Professora Sintética…".

Correção pedida na 1ª rodada (item 7): o atributo `data-lancar-a-mao={alunoId}` saiu do `<form>` em `apps/web/src/areas/professor/prova-no-papel/LancarAMao.tsx`. A prop `alunoId` saiu do componente e da chamada em `apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx`. Um grep em `apps/web/src` e `e2e/` não acha nenhum uso que sobrou. O UUID do aluno não está mais no DOM da folha.

Bloqueantes: nenhum.

Recomendações: nenhuma nova. Das minhas, só o item 7 (o atributo) esteve na ordem e foi feito. A que me cabe em "Sem aplicar", o Esc fechando o painel junto com a folha, continua no `TODO.md`, com o Arquiteto como dono. Ela não é de privacidade.

Pergunta de fechamento: o diff não cria dado nem envio novo. O que a folha grava continua sendo a resposta da prova no papel, já mapeada nas tarefas anteriores da spec e no arquivo do titular.

Arquivos relevantes:
- `apps/web/src/areas/professor/prova-no-papel/LancarAMao.tsx`
- `apps/web/src/areas/professor/prova-no-papel/LancarAMao.test.tsx`
- `apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx`
- `e2e/professor-lancar-a-mao.spec.ts`

## tenancy-guardian · 2ª rodada · APROVADO · 2026-11-30 04:55:00 · `tasks/prd-prova-no-papel/13_task.md`

VEREDITO: APROVADO
Tabelas verificadas: nenhuma. O diff desde a 1ª rodada não cria migration nem schema. Não há mudança em `apps/api` nem em `packages/`.
Queries verificadas: nenhuma no servidor. No cliente, o diff toca o `PUT .../respostas/<alunoId>` e o `GET .../papel/folhas`.
- O pedido continua saindo com o `alunoId` da linha clicada. O teste novo dos homônimos prova isso: o pedido do "(2 de 2)" vai para o aluno 2 e nenhum vai para o aluno 1.
- A escola e o ano não saem do cliente: nada no diff manda `escolaId` no corpo nem na query string.
- Saiu o `data-lancar-a-mao={alunoId}` do `<form>`, e nenhuma referência a ele sobrou no componente nem no e2e.

Teste de isolamento: presente e efetivo. A prova do escopo no servidor é das tarefas de backend da spec e não mudou. Nesta rodada entrou o caso do `404` de um aluno que saiu da turma (`apps/web/src/areas/professor/prova-no-papel/LancarAMao.test.tsx`, bloco "o erro de salvar e o recomeço"). Ele confere que a folha mostra só o texto genérico de erro, sem frase própria nem pergunta, e rejeita "encontrad|saiu|existe". Se a tela distinguisse o 404, o teste quebraria. Isso cobre o item 5 do checklist (a mensagem de erro não revela se o registro existe).

Bloqueantes: nenhum.
- Não há correção exigida da 1ª rodada a conferir.
- O código de agora no checkout é exatamente a árvore `f708d3ad55785c5f374c1cea1860a9d36c4780fd`.
- Nas fotos, a folha mostra só o nome do aluno e a prova, e nada de outra escola.

Recomendações:
- Continua aberta a recomendação da 1ª rodada sobre o mapa `gravadas`, que guarda as marcas só por `alunoId`. A correção é pôr o `usuarioId` na chave ou limpar o mapa quando a pessoa muda. Está registrada em `TODO.md`.
- Falta um e2e com uma segunda pessoa na mesma aplicação, a recomendação do test-engineer também registrada no `TODO.md`. É ele que provaria que a tela esquece as marcas quando a pessoa sai.

Arquivos auditados:
- `apps/web/src/areas/professor/prova-no-papel/LancarAMao.tsx`
- `apps/web/src/areas/professor/prova-no-papel/LancarAMao.test.tsx`
- `apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx`
- `e2e/professor-lancar-a-mao.spec.ts`

## revisor-geral · 2ª rodada · APROVADO · 2026-11-30 04:55:04 · `tasks/prd-prova-no-papel/13_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependências, unidade, alvo)
Bloqueantes: nenhum
Recomendações: nenhuma nova.

Nesta rodada conferi só o diff desde a 1ª, o que ele afeta e as oito recomendações da ordem `.processo/ordens/13_task-r1.md`. As oito foram feitas.

1. O nome do teste do salvar atrasado já não promete releitura. A troca foi feita no `LancarAMao.test.tsx`, na linha 53 da tabela de testes e nas duas linhas `teste:` de "Mutações", 132 e 206 de `tasks/prd-prova-no-papel/13_task.md`.
2. O e2e do salvar atrasado espera a releitura com `PRAZO_DA_RELEITURA_MS = 4_000`, bem abaixo dos 15 s da atualização automática. Sem a releitura que o salvar manda, ele agora cai.
3. Há um caso novo para dois alunos com o mesmo nome. A folha mostra "(2 de 2)", o `PUT` vai para o aluno 2 e nenhum `PUT` vai para o 1.
4. Há um caso novo para o `404` com a folha aberta. A folha diz só o texto genérico de erro, não abre pergunta, não usa nenhuma palavra que diga o que existe e mantém as marcas.
5. Há um caso novo para o clique duplo em "Trocar pelas minhas". Os dois cliques são síncronos dentro do `act`, antes de o botão desligar, então o caso cai sem a trava por número de pedido.
6. A divergência 5, na linha 97 do `13_task.md`, diz agora com todas as letras que não há nada a mudar na `techspec.md`.
7. O atributo `data-lancar-a-mao` saiu do `<form>`, e a prop `alunoId` saiu do `LancarAMao`. Uma busca em `apps/web/src` e `e2e/` não acha mais nenhum uso.
8. O recuo do `ConfirmDialog` em `apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx` foi corrigido, e o diff ali é só espaço.

As recomendações que ficaram sem aplicar estão registradas no `TODO.md`, como a ordem pedia.

Li as quatro fotos com a folha de lançar à mão e com a confirmação de desfazer, no computador e no celular. A tela mostra o que a tarefa descreve, com os nomes do glossário, e nada além disso.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-11-30 04:55:06 · `tasks/prd-prova-no-papel/13_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum novo nesta rodada. O diff mexe só na tela de lançar à mão, nos testes de unidade, no e2e e em documentos. "Lançar à mão" grava as respostas que a professora marca, e não grava nota; a nota continua dependendo da validação humana no lote (D7, D56). Todos com autor humano? sim
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok. Nada aqui é saída de IA: a prova no papel é lida e corrigida sem IA (D83), e a professora marca tudo à mão.
Supervisão do tutor: ok. O tutor não é tocado nesta tarefa.
Autonomia declarada e visível: sim. Nada mudou nesta rodada; nenhum agente novo entra.

O que auditei nesta rodada:
- O diff entre as duas árvores, que bate com o patch de 218 linhas. A árvore de agora só difere dele em `13_task.md` e nos dois arquivos de `achados/`, que são registro do processo.
- `apps/web/src/areas/professor/prova-no-papel/LancarAMao.tsx`: o `data-lancar-a-mao={alunoId}` e a prop `alunoId` saíram, e nenhum outro lugar de `apps/web/src` ou `e2e/` usa o atributo. A folha continua sem nenhuma palavra de nota, conceito ou pontuação; o único "nota" no arquivo é o comentário da linha 87, que diz justamente que ela não aparece.
- `apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx`: só mudou o recuo do `ConfirmDialog`.
- `apps/web/src/areas/professor/prova-no-papel/LancarAMao.test.tsx` ganhou três casos:
  - Homônimos: a folha mostra "(2 de 2)" e o pedido vai para o `alunoId` do aluno clicado.
  - Clique duplo em "Trocar pelas minhas" manda um pedido só, com `substituir`.
  - O `404` de um aluno que saiu da turma dá só o texto genérico de erro, sem frase própria e sem pergunta (regra 10, item 6).
- `e2e/professor-lancar-a-mao.spec.ts`: o prazo de espera agora é de 4 s, menor que os 15 s da atualização automática da lista. Sem a releitura que o salvar manda, o teste cai.
- Fotos da tela, no computador e no celular:
  - O painel mostra só os estados "Lida" e "Falta ler" e a contagem.
  - A folha de lançar tem A a D, "Em branco" e "Anulada (conta como erro)", sem nota, conceito ou sugestão.
  - A confirmação de "Desfazer a leitura" mostra o aluno, a prova e o efeito antes de agir.
  - Sair é tão fácil quanto entrar: "Cancelar" e o "X" ficam livres o tempo todo (D59).

Bloqueantes: nenhum.

Recomendações:
- O texto do painel "Os alunos estão respondendo… e o Assistente corrige" continua na foto `.processo/vitrine/professora--professor-turmas-01a22b72-2104-7772-acce-c8c2734aaa8f--computador.png` (e na versão do celular). Ele vem de `AtividadesDaTurma.tsx:56` e não é verdade para a prova no papel, que é corrigida sem IA (D83). É o mesmo item da 1ª rodada, já mandado para a tarefa 17.0. Fica só a lembrança de que ele precisa pousar lá.

## test-engineer · 2ª rodada · APROVADO · 2026-11-30 04:55:42 · `tasks/prd-prova-no-papel/13_task.md`

VEREDITO: APROVADO

**Cenários exigidos (rodada 2):** confiro as cinco correções que a ordem `13_task-r1.md` passou à minha área (itens 1 a 5) e os itens 6 e 7, porque tocam o documento e o componente. Também confiro se o diff novo pede mutação nova.

**Cobertos:**
- **Item 1 (nome do teste):** "…e a lista é relida" saiu do nome do teste. Saiu também da tabela de testes, linha 53, e das duas linhas `teste:` de "Mutações", linhas 132 e 206 de `tasks/prd-prova-no-papel/13_task.md`. O nome agora diz só o que a asserção prova.
- **Item 2 (e2e do salvar atrasado):** em `e2e/professor-lancar-a-mao.spec.ts:261-264`, a releitura e o "Lançada à mão" agora esperam no máximo `PRAZO_DA_RELEITURA_MS = 4_000`. Esse prazo é menor que a atualização automática de 15 s, então sem a releitura o teste cai por prazo.
- **Item 3 (dois alunos com o mesmo nome):** há caso novo em `LancarAMao.test.tsx`. A folha mostra "Ana Souza (2 de 2)" e não o "(1 de 2)". O PUT vai para `respostasDe(2)` com o corpo exato, e não sai nenhum PUT para `respostasDe(1)`. Se o `alunoId` fosse trocado pelo do outro aluno de mesmo nome, o teste cairia.
- **Item 4 (o `404` com a folha aberta):** há caso novo com `erro(404, 'NAO_ENCONTRADO')`. Ele confere o texto exato do alerta, a ausência da pergunta (`alertdialog`), que nenhuma palavra diz se o aluno existe (`/encontrad|saiu|existe/i`), e que as marcas continuam marcadas. Isso cumpre a regra 10, item 6.
- **Item 5 (clique duplo em "Trocar pelas minhas"):** os dois cliques acontecem dentro do mesmo `act`, sem o React redesenhar a tela no meio. O `ConfirmDialog` (`components/ui/overlays/ConfirmDialog.tsx:104-108`) não tem trava própria, só o `disabled={confirmando}`, que ainda não valeu nesse instante. Então quem barra o segundo pedido é a trava por número de pedido de `lancamento-no-papel.ts:159`. Sem ela, sairiam três PUT e não dois, e o `toEqual` cairia. Essa cláusula já tem bloco de mutação pelo caso do "Salvar" (linhas 234 e 241 do documento).
- **Item 6 (divergência 5):** a coluna "Onde está na spec" agora aponta o `techspec.md` e diz que lá não há nada a mudar.
- **Item 7 (`data-lancar-a-mao`):** a prop `alunoId` e o atributo saíram de `LancarAMao.tsx` e da chamada em `PainelNoPapel.tsx`. Nenhum teste usava o atributo.
- **Mutações:** o diff só tira código de produção (a prop, o atributo e o recuo). Não há cláusula nova sem bloco.
- **Testes rodados:** `npx vitest run src/areas/professor/prova-no-papel/LancarAMao.test.tsx` passou, 28 de 28. Não há `.skip`, teste comentado nem mock de coisa nossa: a rede é falsa e o hook e os componentes são os reais. A tarefa não chama IA.
- **Fotos:** conferi a folha no celular e a confirmação de "Desfazer leitura" no computador. Na folha aparece só o nome, sem o id. A confirmação mostra o aluno, a prova e o efeito antes do DELETE.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **O prazo de 4 s do e2e é ao mesmo tempo justo e fraco** (`e2e/professor-lancar-a-mao.spec.ts:199-200` e `261`). A contagem começa antes do `liberar()`. Dentro dela cabem o PUT liberado, a gravação, o `204` e o GET. Com a máquina cheia, isso pode passar de 4 s e o teste fica instável. Na outra direção, a atualização automática de 15 s pode cair dentro da janela por acaso, e aí o teste passa mesmo sem a releitura, em cerca de uma vez a cada quatro. Há duas saídas mais firmes:
   - parar o relógio da atualização automática com `page.clock`, deixando o prazo folgado;
   - ou esperar primeiro a resposta do PUT e só então exigir o GET.

   A releitura em si já está provada na unidade, por isso fica como recomendação.
2. **Os três casos novos não estão na tabela de testes da tarefa.** São eles: o de mesmo nome, o do `404` e o do clique duplo em "Trocar". A autoconferência 10 fala do clique duplo em "Salvar" e em "Desfazer leitura", e a 11 fala do `404`. Citar os casos novos nessas linhas, ou nas linhas 57 e 82 do documento, deixa a tabela igual ao que existe.
3. Herdada da rodada 1, sem ação agora: o "não reabre" do mesmo e2e ainda não pode falhar ali, porque nada no e2e reabre a folha. A prova continua na unidade (`o salvar atrasado: com a folha fechada, a resposta que chega não a reabre, nem abre a pergunta`).
