# Achados das revisões — `tasks/prd-correcao-e-atencao/revisao-spec.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## frontend-reviewer · 1ª rodada · AJUSTES NECESSÁRIOS · 2026-12-01 12:17:29 · `tasks/prd-correcao-e-atencao/revisao-spec.md`

VEREDITO: AJUSTES NECESSÁRIOS
Tela vista: não. É revisão de desenho e não existe tela. Nada de rolagem, de alvo de toque medido nem de cor foi conferido.
Estados: faltando carregando e erro, e parte do vazio.
Acessibilidade: parcial. `cenarios.md` §4 garante teclado em todo diálogo, foco devolvido, `aria-live="polite"`, marca de texto sem cor só e rótulo no campo de justificativa. Contraste e foco visível ficam implícitos, cobertos pelo axe nos perfis `chromebook` e `celular` (§4b).
Chromebook fraco: não tratado. A Tech Spec §7c fala de carga no servidor e não diz nada do navegador.
Celular: garantido em desenho. `cenarios.md` §4 diz 360 px com folha de baixo e alvo de 44 px pela peça. O e2e roda em `celular` (§4b). Nenhum fluxo exige o celular. Falta dizer como a lista "N alunos mudaram" se comporta em 360 px.
Ação oficial protegida: sim, com uma ressalva. O diálogo "Corrigir o gabarito" (Tech Spec §9 e `cenarios.md` §4) mostra a questão, o gabarito de agora e o novo, as turmas e as contestações que serão aceitas, antes de confirmar. O lote recorrigido nasce pendente, e aprovar leva `apresentado` e registro próprio (§5.3 e §7b). A ressalva é o "Aceitar" a contestação: reaproveita o mesmo diálogo, já com a questão. Assim o aceite é um ato oficial com revisão. A ressalva é a recusa, que é ato da professora e não mostra qual aluno nem qual questão antes de confirmar, e isso está no segundo bloqueante abaixo.

Item a item:
1. Quatro estados: ver bloqueantes 1 e 2.
2. Feed de agentes: não se aplica. Não há feed nesta fase.
3. Seletor de escola: garantido. §9 aponta a D87, com escola ativa filtrando.
4. Ação oficial explícita: garantida, com a ressalva acima.
5. Chromebook fraco: ver bloqueante 3.
5a. Celular: garantido, com a lacuna da lista.
6. Acessibilidade: garantida, com contraste implícito.
7. Português do Brasil: a lista de textos de `cenarios.md` §4 é boa. §9 ainda manda trocar os textos que a regra nova desmente, cada um com o teste que lê o texto novo. Falta a tradução dos três estados da recorreção devolvidos pelo POST do gabarito, `recorrigida`, `esperando_a_funcao` e `sem_lote` (§4 da Tech Spec). Só `esperando_a_funcao` tem texto, o da função suspensa. Código e rótulo técnico podem vazar, e falta o texto para `sem_lote`.
8. Erro diz o que fazer: ver bloqueante 2.

Bloqueantes:
1. Tech Spec §9 e `cenarios.md` §4: carregando e vazio não estão especificados nas telas novas. Vazio está só em "Sem contestação: nada". Isso é omissão, não convite, e esse "nada" é o estado vazio de uma lista que a professora precisa achar. Faltam, por tela:
   - Carregando e erro de leitura de "Corrigir o gabarito" (`GET …/gabarito`, que lista as turmas e a questão), da lista de contestações e do `recorrecao`.
   - Carregando e erro do resultado do aluno com a contestação.
   - O estado do diálogo enquanto a recorreção roda de forma síncrona (até 2 s, §7c) e depois dela, com 30 aplicações. Hoje isso fica sem botão desabilitado e sem aviso.
   Correção exigida: uma linha por tela em §9 e uma linha de teste em `cenarios.md` §4.
2. Tech Spec §4 e §7c, §9: as mensagens de erro não estão desenhadas.
   - `JA_CONTESTADA`, `CONTESTACAO_JA_DECIDIDA`, `ENTRADA_INVALIDA` ("é o efetivo"), `CONFLITO` (Redis, aprovação) e 429 no rate limit de 30 por minuto não têm texto em português que diga o que fazer.
   - §7c diz apenas que "a tela relê" no erro ambíguo. Isso é comportamento, não mensagem.
   - O aluno que cai em `JA_CONTESTADA` ou em 429 precisa ler algo como "Você já contestou esta questão" ou "Muitas tentativas. Aguarde um minuto".
   - A professora que clica em "Corrigir o gabarito" para a alternativa que já é o efetivo precisa de uma frase, não do código.
   - O diálogo de "Recusar" não mostra qual aluno nem qual questão antes de confirmar, e é ato oficial.
   Correção exigida: a tabela código → frase → ação em §9 ou `cenarios.md` §4, com teste que lê o texto.
3. Tech Spec §5.1 e §5.2, §7c: Chromebook fraco sem desenho de cliente.
   - A recorreção toca ~30 aplicações e ~35 alunos. `recorrecao` e "N alunos mudaram" listam cada aluno cujos acertos mudaram, antes e agora, e o `GET …/correcao` cresce junto.
   - Não há decisão sobre lista longa nem sobre virtualização.
   - Também não há limite do tamanho do `apresentado`, nem teste com throttling de rede e de CPU, como a regra de revisão exige.
   Correção exigida: dizer se a lista é paginada, recolhida ou virtualizada, com o limite de linhas, e acrescentar o cenário com throttling aos e2e do perfil `chromebook`.

Recomendações:
- O diálogo "Corrigir o gabarito" lista as turmas pelos nomes, "7A, 7B e 7C", o que ajuda. Em 360 px a lista de até 30 aplicações cabe melhor recolhida, com contagem.
- A etiqueta "Correção para revisar" da recorrigida e "N contestações abertas" ficam em texto, sem cor só. Confirmar no axe.
- Quando a recusa vai ao aluno, mostrar a prévia "o aluno lerá isto" na tela de recusar. Hoje há só o aviso de não escrever sobre a pessoa.
- O texto da contestação do aluno diz "Quem dá a aula vai ver a sua contestação". Considerar acrescentar quando ele verá a resposta, para a ansiedade do aluno.
- "Substituída" aparece em toda tela que mostra o estado da entrega (§5.8). Vale um teste de snapshot ou de grep de rótulos para as telas de coordenação.

Arquivos lidos:
- `tasks/prd-correcao-e-atencao/prd.md`
- `tasks/prd-correcao-e-atencao/techspec.md`
- `tasks/prd-correcao-e-atencao/cenarios.md`

## pedagogia-reviewer · 1ª rodada · AJUSTES NECESSÁRIOS · 2026-12-01 12:17:46 · `tasks/prd-correcao-e-atencao/revisao-spec.md`

VEREDITO: AJUSTES NECESSÁRIOS
Amostras avaliadas: 1 desenho (PRD, Tech Spec e cenários). Li os três documentos e conferi só `packages/shared/src/atividade/correcao.ts` e `docs/interface.md`. Não rodei nenhuma saída real, porque ainda não há código.

**Problemas por categoria**

1. **Destaques do lote (RF1). Garante.** A Tech Spec §1, a §2 e o cenário RF1 tiram "errou onde a turma acertou" do `padrao_de_erro`. O sinal vira marca da questão ("Quase todos acertaram"), e os cenários §4 dizem que nenhuma linha de aluno ganha marca. O texto de aviso fica em texto e não só em cor. O limiar de 90% com pelo menos 5 corrigidos tem teste de borda (9 de 10, 8 de 10 e 4 de 4). Os 40 pontos têm teste de borda (40 e 39). A abertura de todos os destaques do lote novo está na §5.3.
   - **Lacuna que deixo como recomendação.** O sinal que acusa gabarito errado é o contrário: quase todos erraram, ou quase todos marcaram a mesma alternativa diferente do gabarito. O desenho cria só "quase todos acertaram", que não ajuda a achar gabarito errado. A professora que vai corrigir o gabarito não tem pista no relatório. A §9 e os cenários §4 não mencionam esse sinal. O `correcao.ts` já tem distribuição e acerto por questão, então talvez baste mostrar isso.

2. **Correção do gabarito (RF2). Garante, com um furo de texto ao aluno.**
   - A recorreção nasce pendente. O aluno continua lendo o gabarito do lote vigente, e há cenário e mutação para isso. O lote anterior vale até a reaprovação.
   - O professor vê quem mudou, com antes e agora (§4 e §9). O diálogo lista as turmas antes de confirmar.
   - Furo: a Tech Spec não diz como o aluno que acertava e agora erra fica sabendo. Vale também para quem não contestou. O resultado dele muda e nenhum texto explica.

3. **Motivos da contestação (RF3). Não fecha.**
   - **Dois dos três motivos não têm como ser atendidos.** São `mais_de_uma_certa` e `nenhuma_certa`. O PRD §3 proíbe anular e aceitar duas alternativas, e o gabarito corrigido é sempre uma alternativa. Se a professora concorda com "nenhuma alternativa está certa", só pode escolher uma alternativa errada ou recusar. Recusar contradiz o que ela acha.
   - O aluno recebe um motivo que o produto não consegue honrar. A Tech Spec não diz o que "Aceitar" faz nesses dois motivos. Os cenários §4 e a §9 também não.

4. **Decisão da contestação (RF4). Texto ao aluno contradiz o estado real.**
   - §5.1: corrigir o gabarito marca como `aceita` todas as abertas da questão, qualquer que seja o motivo. O motivo é ignorado.
   - O texto ao aluno é "Aceita: o gabarito foi corrigido" (cenários §4). Isso aparece na hora, mas o lote novo está pendente. O aluno ainda lê o gabarito e o diagnóstico antigos, por desenho.
   - O mesmo vale se a função estiver suspensa. Nesse caso nada foi recorrigido, e a contestação já aparece como aceita.
   - Se a professora rejeitar o lote recorrigido, o aluno fica com "Aceita" e o resultado antigo.
   - Se o aluno disse "a certa é outra alternativa" e o gabarito virou outra, ele também lê "Aceita".
   - A professora pode ter recusado a contestação do aluno X e depois aceitar a do aluno Y na mesma questão. O gabarito muda e X continua com "Recusada" e uma justificativa que agora está desatualizada.

5. **Textos da professora e do aluno.**
   - O aviso "Escreva sobre a questão, não sobre o aluno" é bom.
   - O tom do aluno é respeitoso e sem texto livre.
   - A justificativa mínima de 8 caracteres admite "Não procede.", que é feedback genérico. Não bloqueia, mas a tela deveria orientar a explicar a questão.

6. **Tutor, recusa de escopo e correção de discursiva. Não se aplicam.** Não há IA nem discursiva nesta fase. A memória do Tutor só lê o lote vigente.

**Exemplos concretos do que saiu errado (no desenho)**
- O aluno marca "Nenhuma alternativa está certa", a professora concorda, e o sistema não oferece caminho.
- O aluno lê "Aceita: o gabarito foi corrigido" e abre o diagnóstico com o gabarito antigo, porque o lote novo ainda não foi aprovado.

**Ajuste sugerido no prompt ou na recuperação de contexto**
- Na Tech Spec §9 e nos cenários §4, decidir uma das opções: ou reduzir os motivos aos que o produto atende, ou manter os três e dizer o que "Aceitar" faz nos dois motivos sem solução. Por exemplo, Aceitar sempre exige escolher uma alternativa, e o aluno lê "Questão revista". A outra saída é a professora recusar com justificativa. Isso pode reabrir a decisão do PRD §10.2 com o Joaquim.
- Fazer o estado `aceita` seguir o lote. Pode ser "Aceita, aguardando revisão da professora" até a aprovação, e depois "O gabarito foi corrigido e o seu resultado mudou". Para o lote rejeitado e para a função suspensa, escrever o texto equivalente.
- Escrever o aviso ao aluno cujo resultado muda por correção de gabarito, tenha ele contestado ou não.

**Bloqueantes**
1. Tech Spec §5.1, §9 e cenários §4: o motivo `mais_de_uma_certa` e o `nenhuma_certa` não têm desfecho definido. O aluno é induzido a um caminho sem saída, e o PRD proíbe anular e aceitar duas alternativas. Correção exigida: definir e escrever o comportamento de "Aceitar" e o texto ao aluno para esses dois motivos, ou tirá-los da lista.
2. Tech Spec §5.1 e cenários §4: o texto "Aceita: o gabarito foi corrigido" aparece com o lote pendente. Ele é falso para o aluno nos casos de lote pendente, lote rejeitado e função suspensa. Também falta o texto quando o resultado do aluno muda. Correção exigida: amarrar o texto ao estado do lote e acrescentar o cenário de teste do texto em cada um desses casos.

**Recomendações**
- Mostrar no relatório por questão o sinal "quase todos erraram" ou "a maioria marcou a mesma alternativa". Seria o aviso de gabarito suspeito.
- Definir o texto da contestação recusada quando o gabarito muda depois por outra contestação.
- Pedir justificativa específica sobre a questão (por exemplo, orientação na tela ou mínimo maior), em vez de aceitar qualquer frase de 8 caracteres.

Arquivos lidos: `tasks/prd-correcao-e-atencao/prd.md`, `techspec.md`, `cenarios.md`.

## tenancy-guardian · 1ª rodada · REPROVADO · 2026-12-01 12:18:36 · `tasks/prd-correcao-e-atencao/revisao-spec.md`

VEREDITO: REPROVADO

Tabelas verificadas:
- **`gabarito_corrigido`** (nova): tem `escola_id` e `ano_letivo_id`, com FK composta para o artefato. No código, o artefato é da escola e do ano.
- **`contestacao_de_questao`** (nova): tem `escola_id` e `ano_letivo_id`, com FK composta para a tentativa e para o `gabarito_corrigido`. O índice único inclui `escola_id`.
- **`entrega`**: os campos `substitui_id`, `gabarito` e o estado `substituida` já têm escola e ano. O `substitui_id` usa FK da mesma escola e aplicação.
- **`atividade_aplicada`**: ganha o índice `(escola_id, artefato_id)`.

Queries verificadas:
- `gabaritoEfetivo` e `gabaritoDoLote` (§5.7).
- A lista de todas as aplicações do artefato, com trava (§5.1).
- A aceitação em massa das contestações abertas da questão (§5.1).
- O `corrigirLote` recalculado e o histórico que exclui a própria aplicação (§5.2).
- A troca do aprovado anterior por `substituida` na aprovação (§5.3).
- Contestar e recusar (§5.5 e §5.6).
- As contagens da governança e do Analista com `substituida` (§5.8). Contam totais, e a rede fica em `nunca` nas ações novas (§4).
- Nenhuma rota recebe `escolaId` do corpo ou da query: as entradas são só `questao`, `alternativa`, `motivo` e `justificativa`.
- Não há `@Unscoped` (§6).

Teste de isolamento: presente e efetivo para tirar o escopo de escola. A linha 51 de `cenarios.md` §2 testa o repository com o contexto de A e o id de B. Falta provar a ordem entre o alcance e as conferências de estado (bloqueante 1).

Bloqueantes:

1. **A mensagem de erro pode revelar o dado antes de checar o alcance, e nenhum teste pega isso.**
   - Onde: `tasks/prd-correcao-e-atencao/cenarios.md` §2, linhas 48 a 50, contra a Tech Spec §5.1, §5.5 e §5.6.
   - O problema: três rotas têm respostas que dependem do estado do dado.
     - `POST …/gabarito` responde `ENTRADA_INVALIDA` quando a alternativa já é a efetiva.
     - `POST /v1/contestacoes/:id/recusar` responde `CONTESTACAO_JA_DECIDIDA`.
     - O contestar do aluno responde `ENTRADA_INVALIDA` para a questão 9 numa atividade de 8.
   - Por que o teste não basta: os testes de quem está de fora (outra escola, sem vínculo, outra disciplina, aluno de outra turma) usam uma entrada genérica. Se a implementação fizer essas conferências antes do alcance, eles continuam verdes. Enquanto isso, um professor da mesma escola sem vínculo descobre o gabarito efetivo ou o estado da contestação, e o aluno de outra turma descobre o tamanho da atividade (regra 10, itens 4 e 6).
   - Correção exigida:
     - Na Tech Spec §5.1, §5.5 e §5.6, escrever "alcance antes de qualquer conferência de valor ou de estado".
     - Em `cenarios.md` §2, cada teste de quem está de fora usa a entrada que, para quem tem alcance, daria o código específico: a alternativa efetiva de A, uma contestação de A já recusada e a questão fora do tamanho. O resultado esperado é `NAO_ENCONTRADO`, sem nada gravado.
     - A mutação de cada linha passa a ser "conferir o estado antes do alcance".

2. **O tipo do id das tabelas novas fica implícito.**
   - Onde: Tech Spec §3, linhas 37 a 39.
   - O problema: `gabarito_corrigido.id` e `contestacao_de_questao.id` não têm tipo. A regra 10, item 7 só tem a revisão como checagem.
   - Correção exigida: declarar `id uuid default uuidv7()` nas duas tabelas, como no `artefato`.

Recomendações:
- **Mutação que não derruba o teste:** em `cenarios.md` §2, a linha 52 usa "listar aplicações sem a escola". Ela não derruba o teste, porque a FK composta já prende as aplicações do artefato à escola dele. Mude a mutação para a consulta "aplicações do artefato" no teste de repository com o contexto de A e o artefato de B, ou junte essa consulta à linha 51.
- **Nomes de alunos de outras turmas:** o diálogo "Corrigir o gabarito" (`cenarios.md` §4 e Tech Spec §9) mostra "as contestações abertas da questão que serão aceitas" em todas as aplicações. Deixe escrito que, nas turmas sem vínculo de quem corrige, a saída traz só a contagem por turma, sem nome de aluno. Faça o mesmo no DTO de `GET` e `POST …/gabarito` (§4).
- **Turmas de outro professor:** o `GET …/gabarito` lista essas turmas, e isso foi decidido no PRD §7. Fixe que o DTO leva só o nome da turma e o estado do lote, sem contagem de alunos nem de acertos.
- **`POST …/gabarito` sem lote:** a Tech Spec §5.1 diz que a aplicação "precisa ter lote", mas não diz o código quando não tem. Defina um, sempre depois do alcance.

Arquivos lidos:
- tasks/prd-correcao-e-atencao/techspec.md
- tasks/prd-correcao-e-atencao/cenarios.md
- tasks/prd-correcao-e-atencao/prd.md
- packages/core/src/db/schema/artefato.ts
- packages/core/src/atividade/encerramento.ts

## privacy-guardian · 1ª rodada · REPROVADO · 2026-12-01 12:19:06 · `tasks/prd-correcao-e-atencao/revisao-spec.md`

VEREDITO: REPROVADO

Campos pessoais tocados: `contestacao_de_questao` (aluno: questão, motivo de lista fechada, estado e datas; professor como autor: `decidida_por` e justificativa), `gabarito_corrigido` (professor como autor: `corrigido_por`, `corrigido_em`), `entrega.gabarito` e `substitui_id` (sem pessoa), `validacao_do_lote.apresentado` com `recorrecao.mudaram` (id do aluno e os acertos antes e agora), `GET …/contestacoes` (nome do aluno para o professor), arquivo do titular nas duas versões.

Fora da tabela de dados do docs/lgpd.md: os acertos por aluno que a Tech Spec §4 manda gravar em `validacao_do_lote.apresentado` (`recorrecao.mudaram`). A linha de `validacao_do_lote` no mapa diz "dos destaques, só o id do aluno e o motivo de lista fechada". O código atual reforça isso em `packages/shared/src/atividade/correcao.ts:77-95`: "Não leva a contagem: o registro da validação não vira linha do tempo nem perfil do aluno". As duas linhas novas, de contestação e de gabarito corrigido, estão no mapa, mas a retenção da segunda não bate com o modelo de dados (bloqueante 2).

Autorização por objeto: ok no desenho. §5.1 e §5.6 conferem o alcance antes de gravar; §6 e `cenarios.md` §2 respondem `NAO_ENCONTRADO` igual para outra escola, turma, disciplina, aluno transferido ou sem lote; na matriz, coordenação e rede ficam em `nunca`. Pelos DTOs da §4, a contestação de outra turma não chega ao professor que corrige o gabarito. Há uma lacuna de teste nas recomendações.

Logs: limpos no desenho (§7: só ids e códigos; a justificativa nunca vai a log; `cenarios.md` RF4 testa auditoria e guarda).

Auditoria: presente. `gabarito.corrigido`, `contestacao.recusada` e `lote.aprovado` com `substituiu`, tratados como "alteração de nota" (§7). A leitura do arquivo pela coordenação segue o mecanismo auditado que já existe.

Envio externo: nenhum (§7, §8). Nada sai para provedor; o compartilhamento não muda.

Seed/fixture: sintético (`cenarios.md` usa `atividade.fixture.ts`; não há seed novo).

Bloqueantes:

1. **Tech Spec §4, parágrafo do `apresentado`, e `cenarios.md` RF2 ("O `recorrecao` do lote novo lista… os alunos cujos acertos mudaram, com antes e agora").**
   - **O que está errado:** a spec manda gravar em `validacao_do_lote.apresentado` o id de cada aluno com os acertos de antes e de agora. Pelo mapa, essa tabela é `registro_de_decisao` e fica até o fim do contrato mais 5 anos. Ela sobrevive à eliminação do aluno e não entra no arquivo dele, que só se liga a ela por `confirmada_por`.
   - **Consequência:** fica guardado um resultado por aluno que a eliminação não apaga, que o mapa não declara e que o arquivo do titular não mostra. Se a secretaria pedir "tudo o que o sistema guarda sobre este aluno", a resposta sai incompleta.
   - **Correção exigida:** no `apresentado`, a `recorrecao` guarda só as questões (antes e depois), o `substitui` e a contagem de alunos que mudaram. O "antes e agora" por aluno fica só na resposta de `GET …/correcao`, lida das correções vivas. Se a Tech Spec quiser manter os ids dos alunos que mudaram, como já faz nos destaques, a linha de `validacao_do_lote` em `docs/lgpd.md` passa a dizer isso, sempre sem número. Ajustar o cenário de RF1 e RF2 e o teste de `loteApresentadoSchema` (strict) para recusar acertos por aluno.

2. **Tech Spec §3 (`gabarito_corrigido`: `corrigido_por*`, autor pelo gatilho `exigir_equipe_da_escola`) contra §7 ("com a retenção do artefato") e a linha nova de `docs/lgpd.md` ("a da autoria do artefato, 60 meses, ajustável de 12 a 60").**
   - **O que está errado:** pelo modelo, a coluna é obrigatória e não é FK. Assim a eliminação do professor não a toca (padrão de `entrega.decidida_por`, provado em `mvp-tables.int.test.ts:1533`). O expurgo de `autoria_de_artefato` só anula `artefato.criado_por` (`expurgo-da-escola.repository.ts:55`). E a linha não pode ser apagada, porque o último registro é o gabarito efetivo e a `contestacao` aceita aponta para ela.
   - **Consequência:** a retenção prometida no mapa (configurável pela escola, sai com a autoria) não é executável pelo desenho.
   - **Correção exigida:** escolher uma das duas e escrever a escolha na §3, na §7 e no mapa.
     - (a) Registro de decisão: classificar como `fixo('registro_de_decisao', FIM_DE_CONTRATO, 'corrigido_por')`, como `entrega` e `validacao_do_lote`, e corrigir a linha do `docs/lgpd.md` para vigência + 5 anos, com o autor ficando depois da eliminação só pelo id.
     - (b) `corrigido_por` anulável: o expurgo de `artefato_autoria` e a eliminação do professor anulam a coluna sem apagar a linha.
   - Em qualquer das duas, a classificação em `classificacao.ts` precisa estar declarada na §7, com o teste que prova o que acontece na eliminação do professor.

Recomendações:
- **Ordem do alcance.** `cenarios.md` §2 deve testar com a contestação de outra escola **já decidida**, para que `CONTESTACAO_JA_DECIDIDA` antes do alcance fique vermelho. Também deve testar `POST …/gabarito` de outra escola com a alternativa igual ao efetivo, porque `ENTRADA_INVALIDA` antes do alcance revelaria o gabarito de outra escola.
- **Tutor e Analista.** A §5.8 e a §8 podem dizer explicitamente que a contestação não chega a eles nem a nenhum prompt (regra 20, item 12).
- **Diálogo de corrigir o gabarito** (`cenarios.md` §4): deixar escrito que as contestações de outras turmas aparecem só como contagem, sem nome.
- **Lote dos colegas.** `GET …/gabarito` mostra o estado do lote das turmas de colegas. Não é dado de aluno, mas fica para o `conformidade-reviewer` avaliar sob D45/D64.
- **Para o `conformidade-reviewer`.** O aluno lê "Aceita: o gabarito foi corrigido" antes da reaprovação, o que tensiona "nada novo ao aluno antes da reaprovação" (RF2).

## conformidade-reviewer · 1ª rodada · REPROVADO · 2026-12-01 12:19:27 · `tasks/prd-correcao-e-atencao/revisao-spec.md`

VEREDITO: REPROVADO

Caminhos de escrita em Nota: nenhum. Não existe `Nota` nesta fatia: o que se aprova é o diagnóstico formativo (PRD §3 e §6, D46). Os caminhos que mudam o resultado do aluno são três: corrigir o gabarito, aceitar a contestação (que é corrigir o gabarito) e recorrigir o lote (Tech Spec §5.1 e §5.2). Os três dependem de uma pessoa: `corrigido_por` é obrigatório e conferido pelo gatilho `exigir_equipe_da_escola` (§3), e o lote recorrigido nasce pendente e só vale depois de aprovado (§5.3, §7b). Todos com autor humano? sim.

Decisão autônoma sobre aluno: ausente. Não há aprovação, reprovação nem encaminhamento. A contestação aberta vira "aceita" sozinha, mas só como efeito do ato humano de corrigir o gabarito (§5.1), e isso não decide a trajetória do aluno.

Aprovação registrada: falta no fluxo da explicação da questão cujo gabarito foi corrigido (bloqueante 1). O resto está garantido: o lote recorrigido tem registro de validação próprio, com `recorrecao` no `apresentado`; os destaques voltam a fechar; a leitura anterior não aprova mais (`CONFLITO`); o registro anterior fica (§3, §4, §5.3, cenários §1 RF2).

Supervisão do tutor: não se aplica. O Tutor não lê gabarito nem explicação (`apps/api/src/tutor/turno.command.ts:74`), e a memória dele continua só com o lote `aprovada` (§5.8).

Autonomia declarada e visível: sim. Não há agente nem IA nova (§8). Continua valendo a suspensão da função pela coordenação, e corrigir o gabarito não recorrige enquanto a função está suspensa (§5.2, PRD §7).

Os nove itens do "O que verificar":
- **1 e 2:** garantidos.
- **3:** a desenho deixa implícito o que acontece com a explicação, e por isso é bloqueante.
- **4 e 5:** não se aplicam.
- **6:** a Tech Spec garante a auditoria (§7, "Auditoria"), mas nenhum cenário prova que `gabarito.corrigido` é gravado. Bloqueante 2.
- **7:** garantido. A contestação não tem texto livre e não há inferência sobre o aluno (§4, cenários §1 RF3).
- **8:** não se aplica. A atividade só tem objetiva, com `alternativa` de 0 a 3 (§3); discursiva e redação ficam na F6c.
- **9:** garantido. A coordenação e a rede estão em `nunca` nas ações novas (§4) e não há métrica por professor. A lacuna de redação vai como recomendação.

Bloqueantes:
1. **A explicação escrita pela IA chega ao aluno ao lado de um gabarito que ela contradiz** (Tech Spec §1, §5.7, §9; cenários §1 RF2).
   - **O que está errado:** a `explicacao` de cada questão é saída do modelo (`packages/core/src/ia/tasks/gerar-atividade-objetiva.ts`) e é entregue ao aluno em `meu-diagnostico` (`apps/api/src/atividade/minha-atividade/minha-atividade.service.ts:397`). O professor a aprovou junto do gabarito antigo, como um par. Depois de corrigir a questão 2 de B para C e reaprovar o lote, o aluno lê "gabarito C" com o texto que justifica B. Ninguém aprovou essa combinação, e o `apresentado` do lote recorrigido não mostra a explicação ao professor. A Tech Spec não diz o que acontece com a explicação.
   - **Correção exigida:** a Tech Spec decide o destino da explicação da questão corrigida. Uma saída é não entregá-la ao aluno quando o gabarito do lote difere do artefato naquela questão, e dizer no lugar "O gabarito desta questão foi corrigido por quem dá a aula". Outra é o professor escrever uma explicação nova no diálogo de correção, guardada em `gabarito_corrigido` como texto humano. Vale o mesmo para o PDF do artefato. O cenário a acrescentar: depois da reaprovação, `meu-diagnostico` da questão corrigida não traz a `explicacao` do artefato. A mutação que o derruba é devolver `questao.explicacao`.
2. **Falta o teste de que a auditoria `gabarito.corrigido` é gravada** (cenários §1 RF2 e RF4; Tech Spec §7, "Auditoria").
   - **O que está errado:** a §7 trata a correção do gabarito como a "alteração de nota" da regra 20, item 10, e ela é a alteração humana de uma saída de IA já aprovada (regra 70, item 6). Mas o único cenário que toca essa auditoria só prova a ausência da justificativa (linha 41). `acoes.test.ts` confere a forma do mapa de ações, não a gravação.
   - **Correção exigida:** um cenário de integração que corrige o gabarito e encontra uma linha `gabarito.corrigido` com o professor como autor, a data, o antes e o depois, as aplicações recorrigidas e as contestações aceitas, só com ids. Também que a consulta de auditoria do item responda a cadeia completa: o lote aprovado, o gabarito corrigido e o lote que substituiu o anterior. A mutação que o derruba é não chamar o gravador da auditoria.

Recomendações:
- **Texto do aluno quando a contestação é aceita.** Hoje a tela diz só "Aceita: o gabarito foi corrigido" (cenários §4), enquanto o resultado continua o anterior até a reaprovação, ou para sempre se o lote recorrigido for rejeitado. Sugestão: "O resultado muda quando quem dá a aula aprovar a nova correção". Na recusa, deixar claro que quem analisou foi uma pessoa (ECA Digital, arts. 29 e 30, em `docs/regulacao.md`).
- **Aluno cujo resultado mudou sem ter contestado.** Deve ler, na questão, que o gabarito foi corrigido por uma pessoa. É a explicação acessível que o alto risco exige (`docs/regulacao.md:67`).
- **Métrica do PRD §9.** Gabaritos corrigidos e contestações aceitas devem ser declarados só por escola ou artefato, para a etapa 6 da AIA, sem dimensão de professor, nem a partir de `corrigido_por` ou `decidida_por` (D45, D64).
- **Contestação fora de outros usos.** Declarar que ela não alimenta a memória do Tutor, o Analista nem qualquer indicador por aluno (regra 70, itens 4d e 7). Um teste de "aluno que contesta muito" não deve ser possível.
- **Contagem `geradoPorIa` da governança.** Ela passará a somar o lote recorrigido, que nasce de um gabarito humano (`apps/api/src/governanca/governanca.repository.ts:101`). Avaliar se ele entra como "gerado por IA" ou se a tela diz "recorrigido após correção humana".
- **Lote recorrigido e D56.** Considerar que a lista de alunos cujos acertos mudaram conte como "aberta" no registro da validação (D56), além de constar no `apresentado`.
- **AIA (RF5).** Registrar na etapa de escopo negativo que um professor corrige o gabarito de atividade aplicada na turma de outro, e que a contestação dessa turma fica "aceita" com `decidida_por` de quem não dá aula nela (§5.1).

Arquivos lidos:
- `tasks/prd-correcao-e-atencao/prd.md`
- `tasks/prd-correcao-e-atencao/techspec.md`
- `tasks/prd-correcao-e-atencao/cenarios.md`
- `apps/api/src/atividade/minha-atividade/minha-atividade.service.ts`
- `apps/api/src/governanca/governanca.repository.ts`

## infra-guardian · 1ª rodada · REPROVADO · 2026-12-01 12:19:39 · `tasks/prd-correcao-e-atencao/revisao-spec.md`

VEREDITO: REPROVADO
Caminho quente tocado: prova (a Tech Spec §7c diz "não", mas a correção do gabarito trava a prova aberta de outra turma)
Rate limit: ok
Fila e prioridade: ok
Concorrência: corrida em §5.1 e §5.5, contestar × corrigir o gabarito, sem trava
Índice e paginação: ok
Degradação de IA: não se aplica
Migration: compatível
Métrica e alerta: ok
Bloqueantes:
1. **Techspec §5.1 (com §7c "Caminho quente" e `cenarios.md` §3, "Correção × encerrar")**
   - **O que está errado:** corrigir o gabarito trava em `for update` todas as aplicações do artefato, inclusive as que estão abertas. A trava dura a transação inteira, e essa transação recorrige até ~30 aplicações (estimativa de até 2 s, §7c).
   - **Por que trava a prova:** hoje cada resposta salva por item e o começar da prova seguram essa mesma linha em `for share` (`lockParaGravar`, `apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts:271`; `apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts:296-306`). O insert de tentativa, pela FK para `atividade_aplicada`, toma `FOR KEY SHARE`. Os dois conflitam com `FOR UPDATE`.
   - **O que acontece às 10h:** a professora da 7A corrige o gabarito enquanto a 7C, de outro professor, faz a prova. O §7 do PRD descreve exatamente esse caso. Todo salvamento de resposta da 7C entra na fila atrás da correção, e quem chega depois espera junto. Ninguém mede essa espera, e a §7c declara que a prova não é tocada.
   - **Correção exigida:**
     - Travar a aplicação aberta em `for share`, e não em `for update`. `for share` convive com o `for share` da resposta e da tentativa e continua serializando com o `for update` do encerrar, que é a única corrida que a trava precisa resolver.
     - O `for update` fica só nas aplicações encerradas.
     - Acrescentar em `cenarios.md` §3: "Correção × resposta salva na aplicação aberta: a resposta não espera a correção", com a mutação "travar a aberta em `for update`".
     - Corrigir a §7c: o caminho quente tocado é a prova.

2. **Techspec §5.5 e §5.1, sem cenário em `cenarios.md` §3**
   - **O que está errado:** contestar é "busca, verifica, grava" sem trava. Confere o lote aprovado e faz `insert … on conflict do nothing`, sem travar nada em comum com a correção do gabarito.
   - **A corrida:** o aluno contesta a questão 3 enquanto a professora corrige o gabarito da questão 3. O `update … where estado = 'aberta'` da correção não vê o insert que ainda não foi gravado. A contestação fica `aberta` numa questão cujo gabarito já mudou.
   - **O efeito:** a regra do PRD §7 ("viram aceitas") é violada. O "Aceitar" dessa contestação abre o diálogo de correção já com a alternativa efetiva e cai em `ENTRADA_INVALIDA` (§4). Sobra à professora só recusar a contestação de algo que ela mesma acabou de corrigir.
   - **Correção exigida:**
     - Contestar trava a aplicação em `for share` antes de conferir o lote e de inserir. Isso serializa com o `for update` que a correção já toma nas encerradas.
     - Ou: na inserção, se o gabarito efetivo da questão difere do `gabarito` do lote aprovado, a contestação nasce `aceita` com o último `gabarito_corrigido_id`.
     - Em qualquer dos dois, acrescentar em §3: "Contestar × corrigir a mesma questão", com ordem forçada (`WriteBlockTrigger` no insert), e a mutação que deixa vermelho é "contestar sem a trava".

Recomendações:
- **§7c, carga:** medir no próprio código, por escola, a duração da transação de corrigir o gabarito e o número de aplicações que ela recorrige. Assim a regra "acima de 2 s, fila" vira algo que se acompanha em produção, e não uma medida feita uma vez na tarefa. Também vale registrar um teto de aplicações por artefato, ou o motivo de "~30".
- **§3, índice:** a consulta da contestação por aluno, no arquivo do titular, não tem índice que comece por `(escola_id, aluno_id)`. Com o volume pequeno não bloqueia, mas vale declarar.
- **§4, paginação:** `GET …/contestacoes` não é paginado. O limite natural é de 35 alunos × 20 questões por aplicação. Vale escrever esse limite na Tech Spec.
- **§3, migration:** dizer se os índices novos em `entrega` e em `atividade_aplicada` são criados com `CONCURRENTLY`. Se não forem, registrar o tamanho atual das duas tabelas, que justifica a trava curta. A FK nova `substitui_id` pode seguir o mesmo `NOT VALID` / `VALIDATE` dos checks.
- **§5.2:** o `hasLoteVigente` de hoje (`ne(estado, 'rejeitada')`, `packages/core/src/atividade/correcao-de-objetiva.repository.ts:49`) passaria a contar a `substituida` como vigente. Vale nomear essa troca na tarefa, além do "lê o pendente, o aprovado".

Arquivos citados:
- tasks/prd-correcao-e-atencao/techspec.md
- tasks/prd-correcao-e-atencao/cenarios.md
- apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts
- apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts
- packages/core/src/atividade/correcao-de-objetiva.repository.ts

## test-engineer · 1ª rodada · REPROVADO · 2026-12-01 12:20:52 · `tasks/prd-correcao-e-atencao/revisao-spec.md`

VEREDITO: REPROVADO

**Cenários exigidos**

- **RF1, destaques sem comparar colegas.** O aluno que erra só as questões que quase todos acertaram não ganha destaque. Os limites de 40 pontos e de 90% com pelo menos 5 corrigidos são provados na borda. O `apresentado` bate com a tela.
- **RF2, gabarito corrigido.**
  - Sobre o lote pendente e sobre o aprovado.
  - Duas correções seguidas antes de reaprovar.
  - A mesma questão corrigida duas vezes.
  - A atividade aplicada em várias turmas, com uma ainda aberta, mais a segunda chamada.
  - Função suspensa, rejeição do recorrigido seguida de "Corrigir de novo", e lote de antes da F6d.
  - O aluno não vê nada novo antes da reaprovação.
  - Dois registros de validação, a auditoria `gabarito.corrigido` e a abertura dos destaques valendo de novo.
- **RF3, contestar.** Uma vez por questão. Sem texto livre. Só sobre lote aprovado. Ano virado. Limite de envios por aluno, nunca por IP.
- **RF4, responder.** O professor lista e recusa com justificativa, e o aluno lê sem saber quem decidiu. Corrigir o gabarito aceita as contestações abertas de todas as aplicações. Recusar o que já foi decidido é recusado. As contestações aparecem por questão no lote.
- **RF5.** Revisão da AIA.
- **Casos de borda do PRD §7.** Os quatro.
- **Permissão.** Professor sem vínculo ou com vínculo em outra disciplina; coordenação e rede; aluno de fora.
- **Isolamento.** Escola B com id de A; repository novo; arquivo do titular nas duas versões.
- **Pedido desta revisão.** Cada rota nova num cenário de escola sem ano letivo em curso. Cada rota que lê vínculo, num cenário com um vínculo encerrado e outro aberto.
- **Corridas.**
  - Correção × encerrar.
  - Correção × correção, com questões diferentes e com a mesma questão (clique duplo).
  - Correção × aprovar, nas duas ordens.
  - Dois cliques em aprovar o recorrigido.
  - Contestar × contestar.
  - Recusar × corrigir, nas duas ordens.
  - Contestar × corrigir a mesma questão.
  - Rejeitar × corrigir de novo.

**Cobertos**

- **RF1:** `cenarios.md:15-18`, com mutações que alcançam a regra.
- **RF2:** os casos centrais em `cenarios.md:19-32`, ou seja:
  - substituição e ordem dos `update`;
  - pendente recalculado com `CONFLITO`;
  - `recorrecao` de uma questão;
  - 7A, 7B e 7C, mais a segunda chamada;
  - função suspensa, encerrar idempotente e rejeição;
  - `fora_do_historico` sem a própria aplicação;
  - `ENTRADA_INVALIDA` quando a alternativa já é a efetiva;
  - gabarito nulo, PDF e contagens da governança.
- **RF3:** `cenarios.md:33-37`.
- **RF4:** `cenarios.md:38-41`.
- **RF5:** `cenarios.md:42`.
- **Isolamento:** `cenarios.md:48-51` e `cenarios.md:53-54`.
- **Corridas com ordem forçada e mutação:** `cenarios.md:60`, `61`, `62`, `63` e `65`.
- **Sem IA na funcionalidade (Tech Spec §8), então nenhum provedor em teste.** Nenhum teste dorme: o cabeçalho de `cenarios.md` diz isso, e as esperas usam `esperarNaTrava` e `WriteBlockTrigger`, que existem em `apps/api/test/write-block-trigger.ts`.

**Bloqueantes**

1. **Nenhuma rota tem cenário de escola sem ano letivo em curso** (Tech Spec §4; `cenarios.md` §2).
   - Afeta: `GET`/`POST …/gabarito`, `GET …/contestacoes`, `POST /v1/contestacoes/:id/recusar`, `POST …/contestacoes`, e as rotas mudadas `GET …/correcao`, `GET …/meu-diagnostico` e `POST …/encerrar` (recorrigindo).
   - Correção exigida: uma linha em §2 com `NAO_ENCONTRADO` em cada rota e nada gravado. Precedente: `apps/api/src/atividade/segunda-chamada.int.test.ts:415`. Mutação: tirar o ano em curso do alcance.

2. **Falta o cenário com um vínculo encerrado e outro aberto** (`cenarios.md:49-50`).
   - Professor: vínculo encerrado na 7A e aberto na 7B, chamando as rotas de professor com o `:id` da 7A. Esperado: `NAO_ENCONTRADO`. Mutação: "qualquer vínculo do professor na escola".
   - Aluno: o "transferido" da linha 50 precisa estar matriculado na 7B. Contestar a atividade da 7A dá `NAO_ENCONTRADO`. Mutação: "algum vínculo aberto do aluno", em vez do vínculo aberto na turma da aplicação.
   - Sem o vínculo aberto do lado, a mutação "conferir só a tentativa" não separa os dois casos.

3. **`GET …/gabarito` não tem teste nenhum** (Tech Spec §4, primeira linha; PRD §7, linha "outra turma, de outro professor"). Exigido:
   - O formato: por questão, o gabarito do artefato, o efetivo e as correções, com quem e quando.
   - As turmas em que a atividade foi aplicada, com o estado do lote.
   - Que, das turmas sem vínculo do professor, ele recebe só turma e estado, sem aluno, contestação nominal ou contagem por aluno. A mesma asserção vale para as "contestações abertas que serão aceitas" do diálogo (`cenarios.md:76-77`), que somam outras aplicações.
   - Mutação: devolver o DTO das aplicações com as contestações.

4. **Os desfechos e a pré-condição de `POST …/gabarito` não têm teste** (Tech Spec §4 e §5.1).
   - Faltam: `sem_lote` para a outra aplicação encerrada sem lote (ninguém abriu), e o `:id` sem lote (aberta ou sem tentativa), que deve dar `NAO_ENCONTRADO` sem gravar `gabarito_corrigido`.
   - Mutação: tirar "precisa ter lote" do alcance.

5. **A auditoria `gabarito.corrigido` não tem teste** (Tech Spec §7, linha "Auditoria").
   - É a "alteração de nota" da regra 20, item 10.
   - Falta também o registro de `contestacao.recusada` (só ids). Hoje `cenarios.md:41` prova apenas a ausência da justificativa.
   - Exigido: uma linha que confira o registro e os campos (artefato, questão, antes, depois, aplicações recorrigidas, contestações aceitas). Mutação: não gravar a auditoria.

6. **Os destaques abertos antes não deveriam valer no lote recorrigido, e nenhum teste prova isso** (Tech Spec §5.2 "as aberturas de destaque perdidas"; §5.3 "Todos os destaques do lote novo se abrem de novo"; PRD §4 "aprovar sem abrir os destaques"; D56).
   - `cenarios.md:21` prova só o `CONFLITO` da leitura.
   - Exigido: no lote recalculado e no lote que substitui, aprovar sem reabrir os destaques é recusado, e o `apresentado` não traz aberturas herdadas.
   - Mutação: copiar ou manter as aberturas.

[… 66 linhas cortadas]

## revisor-geral · 1ª rodada · REPROVADO · 2026-12-01 12:21:49 · `tasks/prd-correcao-e-atencao/revisao-spec.md`

VEREDITO: REPROVADO
Escopo: respeitado. O corte da F6e não perdeu nenhum RF: os antigos RF5 a RF9 e a metade do RF10 estão em `tasks/prd-atencao-na-turma/prd.md`, e os critérios de pronto do `ROADMAP.md` foram divididos sem sobra.
Aderência à Tech Spec: a Tech Spec segue a D88 e o PRD, mas confere o código existente de forma incompleta em §5.7, §5.8, §5.1/§7c e §5.2. Detalhes nos bloqueantes.
Portão local: não se aplica. É revisão de spec, sem código; o `conferir` responde "nunca passou nesta árvore", o que é esperado aqui.

Bloqueantes:

1. **§5.8 deixou de fora três lugares que leem o estado do lote.** Com o estado novo `substituida`, cada um quebra de um jeito:
   - **Semana:** `packages/core/src/semana/semana.repository.ts:233,267` devolve `entrega.estado` dos lotes. O contrato `packages/shared/src/semana/semana.ts:53` aceita só `pendente`, `aprovada` e `rejeitada`, e `semana.service.ts:44` confere a resposta com `semanaResponseSchema.parse`. Basta um lote substituído na semana para a Semana do professor responder 500.
   - **Arquivo do titular:** em `packages/core/src/titular/leitura-do-titular.ts:391-397`, o lote substituído cai no `else` e aparece ao aluno como `em_validacao_pelo_professor`, sem os números. Isso é falso, e o arquivo é o direito de acesso do art. 18.
   - **Telas do professor:** `loteMaisNovo` (`atividade-aplicada.repository.ts:105`) e `loteDaAplicacao` (`correcao.repository.ts:121`) pegam o lote mais novo. Se o recorrigido for rejeitado, a lista e o `GET …/correcao` mostram o rejeitado, e o aprovado que continua valendo some da vista do professor.
   - **Correção exigida:** listar esses leitores em §5.8; decidir o rótulo do titular para o substituído e se os números dele aparecem; decidir qual lote cada leitura devolve quando há aprovado junto com recorrigido pendente ou rejeitado. Cada caso precisa de um cenário em `cenarios.md`.

2. **§5.7 deixou de fora leitores do gabarito, e um deles a spec declara intocado.**
   - **Versão adaptada:** `conferencia.ts:58` (`exigirAdaptacaoFiel`) exige que a versão adaptada tenha o mesmo gabarito da original. `adaptacao.command.ts:37` manda ao modelo o `artefato.conteudo` da original. Resultado: a versão adaptada já aplicada não é recorrigida (é outro artefato), e uma adaptação pedida depois da correção nasce com o gabarito antigo e passa na conferência. A §5.7 diz que `conferencia.ts` "não muda".
   - **Explicação:** a `explicacao` da questão continua defendendo a alternativa antiga. O aluno lê "A resposta é: C" ao lado de um texto da IA que justifica B (`minha-atividade.service.ts:397`, `apps/web/src/areas/aluno/Atividade.tsx:369-371`).
   - **Visualização do artefato:** `ConteudoDoArtefato.tsx:53`, pela API do artefato, marca a alternativa antiga como certa.
   - **Correção exigida:** a Tech Spec decide o alcance sobre as versões adaptadas (propagar pelo `origem_id` ou recusar e declarar no PRD), o que acontece com a `explicacao` da questão corrigida (esconder, ou o professor reescrever) e qual gabarito a visualização do artefato mostra. Um cenário para cada decisão.

3. **§5.1 e §7c: a trava atrasa as respostas de quem está fazendo prova agora.** Corrigir o gabarito trava em `for update` todas as aplicações do artefato, inclusive as abertas, por até cerca de 2 s. A resposta, o começo e o envio do aluno tomam a mesma linha em `for share` (`atividade-aplicada.repository.ts:296-306`, `minha-atividade.repository.ts:231`). Uma prova online em curso em outra turma fica com todas as respostas paradas enquanto a recorreção roda. A §7c diz "Caminho quente: não", o que é falso (regra 80, itens 6 e 7; horário de aula).
   - **Correção exigida:** travar as abertas em `for share`, que já basta para ordenar com o `for update` do encerrar; ou justificar outra saída. Corrigir a §7c e a ordem de travas em `cenarios.md` §3, com um cenário de resposta de aluno concorrente que não espera.

4. **§5.2: a lista de histórico mostrada ao professor contradiz o cálculo.** A spec tira a própria aplicação só do cálculo do `fora_do_historico`. Mas a abertura do destaque (`correcao.service.ts:182`) mostra o histórico com `historicoAprovado([alunoId], disciplina, lote.criadaEm)`. No recorrigido, essa lista inclui o lote aprovado da mesma aplicação, e a explicação que o professor vê não bate com o número calculado (D56).
   - **Correção exigida:** a exclusão vale nas duas chamadas, de preferência como parâmetro do `historicoAprovado`, com um cenário na abertura.

5. **§5.5 e §5.6: uma contestação pode ficar aberta para sempre.** Caso: o professor corrige o gabarito da questão 2, o recorrigido fica pendente, e o aluno, que ainda lê o lote aprovado com o gabarito antigo, contesta a questão 2. Corrigir de novo responde `ENTRADA_INVALIDA`, porque C já é o gabarito em vigor. A contestação nunca vira aceita, só pode ser recusada, e o aluno tinha razão.
   - **Correção exigida:** definir a regra. Ou a contestação já nasce aceita, ligada ao `gabarito_corrigido` em vigor, ou é recusada com um código próprio. Com um cenário.

Recomendações:
- §12 diz "Premissas: nenhuma", mas a §7c deixa síncrono ou fila para "medido na tarefa". Isso é premissa não verificada e deve constar lá, com o que muda se passar de 2 s.
- Governança (`governanca.repository.ts:101`): `geradoPorIa` soma todo lote, e cada recorrigido conta como mais uma saída da IA, sem modelo nenhum. Decidir se o recorrigido entra.
- O `GET …/gabarito` mostra, ao professor de 7A, o nome e o estado do lote de turmas de outro professor. O PRD manda listar as turmas, mas a matriz deve dizer só o que sai (turma e estado, sem aluno) e ter um teste disso.
- O corte apagou dos dois PRDs a frase do antigo §8b "a habilidade escrita pela IA é corrigível depois". Ela não era RF, mas convém registrar que saiu. E o RF6 da F6e acrescenta "a etapa 1 da AIA de sinais e alertas", que não estava no RF10 antigo, apesar de o corte se declarar "sem mudar requisito".

## frontend-reviewer · 2ª rodada · APROVADO · 2026-12-01 12:28:19 · `tasks/prd-correcao-e-atencao/revisao-spec.md`

VEREDITO: APROVADO
Tela vista: não (revisão de spec, sem foto; olhei `techspec.md` §8 e `cenarios.md` §4 e §4b)
Estados: ok
Acessibilidade: ok. `cenarios.md` §4 cobre teclado em todo diálogo, foco devolvido, `aria-live="polite"` no resultado de enviar e marcas em texto, nunca só cor. Cobre também 360 px com a folha de baixo, alvo de toque pela peça (`docs/interface.md` 10.2) e axe nos e2e. O "Contestar" não tem campo de texto, o que combina com a decisão nova de um motivo só. Isso está em teste de componente.
Chromebook fraco: ok. O e2e roda nos perfis `chromebook` e `celular` (`e2e/support/profiles.ts`, que existe). A lista de quem mudou vem recolhida em `details`.
Celular: ok. A folha de baixo a 360 px está prevista, e os fluxos de professor e aluno têm e2e no perfil `celular`. Nenhum fluxo exige o celular.
Ação oficial protegida: sim. O diálogo de corrigir o gabarito mostra a questão, o gabarito de agora e o novo, as turmas e as contestações aceitas. Fica ocupado durante a recorreção, sem fechar por Esc. Recusar mostra o aluno e a questão no alto e a prévia "O aluno vai ler:".

Os 3 bloqueantes da rodada 1:
1. **Carregando, erro e vazio das telas novas e o diálogo durante a recorreção: resolvido.** `cenarios.md` §4, "Estados", dá `LoadingState`, `ErrorState` com "Tentar de novo" e um vazio que convida. Define também o botão "Corrigindo…" desligado e o resultado por turma em texto, inclusive com a função suspensa.
2. **Mensagens de erro e recusa com aluno e questão: resolvido.** `cenarios.md` §4 tem a tabela código → frase → ação, com teste que lê o texto. Cobre `JA_CONTESTADA`, `CONTESTACAO_JA_DECIDIDA`, `GABARITO_JA_E_ESTE`, `CONFLITO`, 429 e prazo ou conexão. A recusa traz aluno, questão e justificativa. §4 lista ainda os textos antigos que a regra nova desmente, com `arquivo:linha`.
3. **Chromebook fraco: resolvido.** `techspec.md` §8 e `cenarios.md` §4b mandam o e2e nos perfis `chromebook` e `celular` e deixam a lista de quem mudou recolhida. O volume é limitado ao lote de cada turma, então a lista não cresce sem limite.

Bloqueantes: nenhum. A correção não criou problema novo. A decisão do motivo único está coerente nos textos do aluno ("Qual você acha que é a resposta certa?", sem campo livre).

Recomendações:
- `cenarios.md` §4: a lista de quem mudou está limitada ao lote, mas não diz isso. Vale escrever na tarefa que ela é a mesma lista do lote, que já tem virtualização. Se o lote passar de umas 60 linhas (turma grande, ou várias turmas na mesma tela), o `details` aberto precisa da mesma virtualização.
- Vale um caso do e2e `chromebook` com a lista aberta, para provar que abrir não trava a tela.

## pedagogia-reviewer · 2ª rodada · APROVADO · 2026-12-01 12:28:30 · `tasks/prd-correcao-e-atencao/revisao-spec.md`

VEREDITO: APROVADO
Amostras avaliadas: 3 arquivos (`prd.md` §5 RF3/RF4 e §10.2, `techspec.md` §5.5 e §5.7, `cenarios.md` §1, §4 e "Textos"), lidos pelo diff contra `0fe26b03` e por busca.

Problemas por categoria: nenhum bloqueante. As duas pendências viraram recomendação.

Conferência dos bloqueantes da rodada 1:

1. **`mais_de_uma_certa` e `nenhuma_certa` sem desfecho: resolvido.**
   - O PRD RF3 e o §10.2 deixam um motivo só, a alternativa que o aluno acha certa.
   - A tabela de dados (`techspec.md:35`) tem `alternativa*` (0–3) e nenhuma coluna de motivo.
   - A Tech Spec §5.5 exige a alternativa diferente do gabarito do lote e devolve `GABARITO_JA_E_ESTE` quando é igual.
   - A contestação sempre acaba em aceitar, que corrige o gabarito, ou recusar com justificativa. Não sobra caminho sem desfecho.
   - O caso sem resposta certa ou com duas ficou fora do escopo, escrito no PRD.

2. **Texto "Aceita: o gabarito foi corrigido" falso com o lote pendente, rejeitado ou suspenso: resolvido.**
   - `cenarios.md` §4, "Textos" (linhas 126-127), tem agora duas frases, escolhidas por `vigente`.
   - Com `vigente` falso (pendente, rejeitado ou suspenso), o aluno lê "O resultado muda quando quem dá a aula aprovar a nova correção". Com `vigente` verdadeiro, lê "o seu resultado já é o novo".
   - A linha 45 de `cenarios.md` testa o caso do recorrigido pendente.
   - Quanto ao aluno cujo resultado mudou, o `meu-diagnostico` traz `gabaritoCorrigidoEm` por questão, e o texto "O gabarito desta questão foi corrigido por quem dá a aula em <data>" vale para quem contestou ou não. O aluno vê a mudança ao abrir o resultado.

Exemplos concretos do que saiu errado: nenhum novo. A correção não criou problema. Sem o motivo de texto livre, o aluno só marca a alternativa. Isso reforça o RF3 ("sem texto livre") e a regra 20.

Ajuste sugerido no prompt ou na recuperação de contexto: nenhum.

Bloqueantes: nenhum.

Recomendações:
- **Teste de `vigente`.** `cenarios.md` só tem teste de `vigente` falso para o recorrigido pendente (linha 45). Falta um cenário para cada um dos outros casos: `vigente` verdadeiro depois da aprovação, rejeitado e função suspensa. Assim a frase certa fica provada nos três casos, e não só no pendente. Falta também dizer o que `vigente` significa na Tech Spec §5.7; hoje o campo só aparece nas linhas 61 e 150 de `techspec.md`.
- **Aviso fora da tela.** O aluno só descobre que o resultado mudou se abrir a atividade, porque não há notificação. É coerente com a D59 e com a regra 4b (notificação só no horário útil), mas vale registrar na AIA, etapa 6, que a mudança não é empurrada ao aluno.
- **Referência ao `TODO.md`.** O PRD §10.2 manda a anulação de questão para o `TODO.md`, mas não achei entrada com esse nome (só a anulação da habilidade, na linha 4355). O diff não mexe no `TODO.md`. Crie a linha ou tire a referência, para a pendência não se perder.
- **Primeira frase da recusa.** A recusa à contestação "a resposta certa é outra" é mais fácil de defender diante de um pai se a justificativa citar o conteúdo da questão. A tela já orienta "Escreva sobre a questão", então basta manter isso no texto.

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-01 12:28:47 · `tasks/prd-correcao-e-atencao/revisao-spec.md`

VEREDITO: APROVADO

Esta é a rodada 2, uma revisão de spec e não de código. Os dois bloqueantes da rodada 1 foram resolvidos, e a decisão nova (a contestação guarda a alternativa que o aluno acha certa) não criou bloqueante novo.

**Conferência dos bloqueantes da rodada 1**

1. **Acertos por aluno no `apresentado.recorrecao`: resolvido.**
   - Techspec §4: o `apresentado` agora guarda só as questões (antes e depois), o `substitui` e quantos alunos mudaram, "nem quem, nem acertos".
   - A lista por aluno, com antes e agora, aparece só no `GET …/correcao`, para o professor que tem vínculo com a turma, e não fica gravada.
   - `docs/lgpd.md`, linha do registro da validação: diz o mesmo ("**quantos** alunos mudaram, nunca quem nem os acertos de ninguém").
   - `cenarios.md`, RF2: há um teste de unidade em `loteApresentadoSchema`, com schema estrito, que recusa os acertos por aluno. Esse teste cai se alguém gravar a lista no `apresentado`, então a regra fica provada.

2. **Retenção do `gabarito_corrigido` que o desenho não executava: resolvido.**
   - Techspec §7 e `docs/lgpd.md`: o gabarito corrigido passa a ser `registro_de_decisao`, com prazo de vigência + 5 anos, como a `entrega` e a `validacao_do_lote`. Depois da eliminação do professor, fica só o id dele.
   - Techspec §3: o autor é conferido pelo gatilho `exigir_equipe_da_escola`, sem chave estrangeira. Assim a eliminação do professor não apaga o gabarito que vale.
   - Essa classe já tem rotina pronta em `packages/shared/src/privacidade/classificacao.ts:117-121` (padrão `fixo('registro_de_decisao', FIM_DE_CONTRATO, <coluna do autor>)`). E `apps/api/test/architecture.test.ts:1236` deixa a esteira vermelha se uma tabela nova entrar sem classificação. Então o prazo é cumprido por código que já existe e está protegido por teste.

**A decisão nova (a alternativa no lugar do motivo)**
- `docs/lgpd.md` foi atualizado: a questão e a alternativa, de A a D, sem texto do aluno.
- Techspec §3: `alternativa` de 0 a 3. A entrada recusa a alternativa do próprio gabarito, a 5ª e chave a mais (`.strict()`, cenário RF3).
- O arquivo do titular leva a alternativa nas duas versões, e a auditoria leva só ids.
- O dado novo é do mesmo tipo da resposta do aluno, que já é tratada, e não traz texto livre. Não piora o que acontece num vazamento.

**Resumo no formato**

- **Campos pessoais tocados:** em `contestacao_de_questao`, o aluno, a questão, a alternativa que ele acha certa, quem decidiu, a justificativa do professor e as datas. Em `gabarito_corrigido`, `corrigido_por` (o professor). Em `entrega`, o `gabarito` e o `substitui_id`, que não são dado de pessoa. Em `validacao_do_lote.apresentado`, a `recorrecao` só com números.
- **Fora da tabela de dados do `docs/lgpd.md`:** nenhum.
- **Autorização por objeto:** ok. A §5 confere o alcance antes de qualquer valor ou estado. O `GET …/gabarito` mostra, das turmas em que o professor não tem vínculo, só a contagem de contestações abertas. E o cenário §2 testa quem é de fora com a entrada que, para quem tem alcance, daria `GABARITO_JA_E_ESTE`.
- **Logs:** limpos. Só ids e códigos, e a justificativa nunca vai a log (guarda `log-sem-conteudo-montado`).
- **Auditoria:** presente em `gabarito.corrigido`, `contestacao.recusada` e `lote.aprovado` com `substituiu`. É a "alteração de nota" da regra 20, item 10.
- **Envio externo:** nenhum. A contestação não vai ao Tutor, ao Analista, a prompt nem a indicador (techspec §7).
- **Seed/fixture:** sintético. São as fixtures que já existem.

**Bloqueantes:** nenhum.

**Recomendações**
- `tasks/prd-correcao-e-atencao/prd.md:73`: a tabela de dados do PRD §8 ainda diz que a retenção do gabarito corrigido é "a do artefato". Hoje contradiz `docs/lgpd.md` e a techspec §7. Convém alinhar para `registro_de_decisao`, para quem escrever a tarefa não ler o prazo errado.
- `cenarios.md`, RF4: estender o cenário da justificativa fora de log e de auditoria à alternativa contestada, que é dado do mesmo tipo da resposta. A auditoria `gabarito.corrigido` leva as contestações aceitas só pelo id, nunca a letra.

Arquivos auditados:
- tasks/prd-correcao-e-atencao/techspec.md
- tasks/prd-correcao-e-atencao/cenarios.md
- tasks/prd-correcao-e-atencao/prd.md
- docs/lgpd.md

## infra-guardian · 2ª rodada · APROVADO · 2026-12-01 12:28:54 · `tasks/prd-correcao-e-atencao/revisao-spec.md`

VEREDITO: APROVADO
Caminho quente tocado: prova | migration
Rate limit: ok
Fila e prioridade: ok
Concorrência: protegida
Índice e paginação: ok
Degradação de IA: não se aplica
Migration: compatível
Métrica e alerta: ok
Bloqueantes: nenhum

Como ficaram os dois bloqueantes da rodada 1:

1. **Travar a prova aberta de outra turma: resolvido.**
   - **§5.1** (`techspec.md:77`): a correção agora trava as aplicações encerradas em `for update` e as abertas em `for share`.
   - **No código**, o começo da prova e a gravação da resposta travam a aplicação em `for share` (`minha-atividade.repository.ts:253,271`), e o papel faz o mesmo (`folhas.repository.ts:121`). Como `for share` convive com `for share`, a prova da outra turma não espera a correção.
   - **Quem espera** são só o encerramento e a mudança de janela, que pedem `for update` (`encerramento.repository.ts:74`, `atividade-aplicada.repository.ts:404`). A espera é de até 2 s.
   - **A aprovação** trava só a entrega (`correcao.repository.ts:133`), não a aplicação. A ordem das travas fica a mesma da `cenarios.md` §3, sem impasse.
   - **§7c** (`techspec.md:135`) agora declara a prova como caminho quente.
   - **Testes**: os cenários "Correção × resposta da prova aberta" e "Correção × encerrar" (`cenarios.md:81-82`) têm mutação que os derruba.

2. **Contestar e corrigir a mesma questão sem trava comum: resolvido.**
   - **§5.5** (`techspec.md:88`): contestar trava a aplicação em `for share`, e isso conflita com o `for update` que a correção põe na aplicação encerrada.
   - **Se a correção vem primeiro**, a contestação espera, relê o gabarito efetivo e nasce `aceita`, ligada ao último `gabarito_corrigido`.
   - **Se a contestação vem primeiro**, ela grava como `aberta` e a correção a aceita.
   - **Testes**: o cenário em `cenarios.md:89` tem a mutação "contestar sem a trava", e a sequência está em `cenarios.md:34`.

As recomendações da rodada 1 foram atendidas:
- **Duração por escola**: `correcao.gabarito.duracao` (§7c, `:136`), e acima de 2 s o trabalho vai para a fila `normal` (§10, `:161`).
- **Teto da lista de contestações**: o `GET …/contestacoes` devolve até 35 × 20, sem página (§4, `:58`).
- **`CONCURRENTLY`**: a §3 (`:47`) justifica não usar pelo tamanho das tabelas, e a tarefa registra a contagem.
- **Lote vigente**: o `loteDaTela` (§5.8, `:99`) cobre o que a `hasLoteVigente` pedia.

Recomendações:
- **Estado relido depois da trava (§5.1, `techspec.md:77`).** Escrever que a correção decide entre aplicação aberta e encerrada pelo estado relido depois de travar. A aplicação que o encerramento fechou enquanto a correção esperava (presa só em `for share`) também precisa passar pelo `corrigirLote`. Hoje só o resultado esperado em `cenarios.md:81` garante isso; o texto do passo não diz.
- **Espera do encerramento automático (§7c, `:135`).** Registrar que a rotina que encerra a prova vencida pode esperar até a duração da correção nas aplicações abertas do mesmo artefato. Aceitável com o teto de 2 s, mas convém deixar escrito.

## tenancy-guardian · 2ª rodada · REPROVADO · 2026-12-01 12:28:58 · `tasks/prd-correcao-e-atencao/revisao-spec.md`

VEREDITO: REPROVADO

Tabelas verificadas: `gabarito_corrigido`, `contestacao_de_questao`, `entrega` (o estado `substituida`, `gabarito` e `substitui_id`) e `atividade_aplicada` (o índice novo). As duas tabelas novas têm `escola_id`, `ano_letivo_id` e FK composta. O ano das aplicações recorrigidas fica preso pelo próprio artefato, porque `artefato` já tem `(escola, ano, turma)` (`packages/core/src/db/schema/artefato.ts:43-67`). Por isso a frase sobre a escola e o ano, que saiu da §6, não deixa lacuna.

Queries verificadas: as rotas da §4 e os fluxos 5.1, 5.5 e 5.6. Também a resposta de `GET …/gabarito` para as turmas de outro professor e os repositories novos em `cenarios.md` §2, linha 70.

Teste de isolamento: presente e efetivo, menos em uma entrada (o bloqueante abaixo).

Como ficaram os bloqueantes da rodada 1:
1. **Alcance antes de conferir valor ou estado: resolvido em parte.** A regra geral está escrita em `tasks/prd-correcao-e-atencao/techspec.md:71` (§5, "Alcance antes de tudo"). Os testes em `cenarios.md:63-65` usam a entrada que daria o código específico em três casos: a alternativa que já vale como gabarito, a contestação já recusada e a questão 9. Falta uma entrada, descrita abaixo.
2. **O tipo do id das tabelas novas: resolvido.** As duas tabelas usam `id uuid uuidv7()` (`techspec.md:32` e `:34`), igual ao resto do schema.

O que eu recomendei na rodada 1 também foi feito. As contestações de turmas em que o professor não tem vínculo aparecem só como contagem (`techspec.md:54`, `cenarios.md:53` e `:118`). Das turmas de outro professor, a resposta traz só a turma e o estado do lote (`techspec.md:54`).

Bloqueantes:
- `tasks/prd-correcao-e-atencao/techspec.md:88` e `cenarios.md:65`. Esta rodada trocou o motivo por `alternativa` e criou uma checagem nova: a alternativa do aluno precisa ser diferente do gabarito do lote. Se ela falha, a resposta é `ENTRADA_INVALIDA` (`cenarios.md:43`). Nenhum teste prova que essa checagem só roda depois do alcance; a linha 65 cobre só a questão inexistente. Se a ordem se inverter, um aluno de fora recebe `ENTRADA_INVALIDA` quando acerta o gabarito e `NAO_ENCONTRADO` quando erra. Com o id da aplicação de outra turma, ele descobre o gabarito aprovado alternativa por alternativa. O pior caso é o aluno da 7C fazendo isso com a mesma prova ainda aberta na turma dele (`cenarios.md:27`).
  **Correção exigida:** acrescentar uma linha em `cenarios.md` §2. Um aluno da 7C, com a mesma atividade aberta, contesta a aplicação aprovada da 7A marcando justamente a alternativa do gabarito do lote. A resposta tem de ser `NAO_ENCONTRADO`, e não `ENTRADA_INVALIDA`, sem nenhuma linha gravada. A mutação que esse teste precisa derrubar é "conferir a alternativa antes do alcance".

Recomendações:
- A §5.1 de `techspec.md` não diz o que `POST …/gabarito` responde quando a questão não existe no artefato (por exemplo, a 9 numa atividade de 8). Se a resposta for `ENTRADA_INVALIDA`, falta em `cenarios.md` §2 o caso de quem está de fora com essa entrada. O vazamento seria pequeno, só o número de questões, mas a regra é a mesma.
- `cenarios.md:66-68`, os vínculos encerrado e de outra disciplina e o aluno transferido: dizer que entrada cada teste usa. O ideal é a mesma que daria o código específico, como nas linhas 63 a 65.

## test-engineer · 2ª rodada · REPROVADO · 2026-12-01 12:29:37 · `tasks/prd-correcao-e-atencao/revisao-spec.md`

VEREDITO: REPROVADO

Os 15 bloqueantes da rodada 1 foram resolvidos. A correção trouxe dois bloqueantes novos. O primeiro vem da mudança no motivo da contestação, que agora traz a alternativa que o aluno acha certa. O segundo vem da divisão da corrida "Recusar × corrigir" em duas linhas.

**Os 15 bloqueantes da rodada 1, um a um**
1. Escola sem ano em curso em cada rota: resolvido em `cenarios.md` §2, numa linha que cobre gabarito, contestações, recusar, correcao, meu-diagnostico e encerrar, com "nada gravado".
2. Vínculo encerrado ao lado de um aberto: resolvido em §2, nas linhas do professor encerrado na 7A e aberto na 7B, e do aluno transferido.
3. `GET …/gabarito` sem teste: resolvido em §1, RF4. As turmas sem vínculo de quem pede aparecem só como contagem.
4. Desfechos e pré-condição do `POST …/gabarito`: resolvido em §1, RF2, nas linhas `sem_lote`, `:id` sem lote, `GABARITO_JA_E_ESTE`, função suspensa e recorrigida.
5. Auditoria `gabarito.corrigido`: resolvida em §1, RF2, com a cadeia da consulta. Também estão cobertas `contestacao.recusada` (RF4) e `lote.aprovado` com `substituiu`.
6. Destaques reabertos: resolvido em §1, RF2. O código é `DESTAQUES_NAO_ABERTOS` e nenhuma abertura é herdada, nos dois caminhos.
7. Sinal de lote desatualizado: resolvido em §1, RF2, e na Tech Spec §4 e §5.4 (`gabaritoDesatualizado`). A mutação, que compara com o artefato, derruba o teste depois de rejeitar.
8. Contestações abertas por questão e a contagem: resolvido em §1, RF4. Conta só a aplicação do `:id`, só as `aberta`.
9. Duas correções antes de reaprovar: resolvido em §1, RF2. A contagem é feita contra o aprovado.
10. A mesma questão duas vezes: resolvido. Em sequência, §1, RF2 (B → C → D, `anterior` = C). Em paralelo, §3, linha do clique duplo.
11. Recusar o já decidido e a corrida inversa: resolvido em §1, RF4, e em §3, "Corrigir × recusar".
12. Mutações das corridas de aprovar duas vezes e de rejeitar: resolvido em §3. "Rejeitar × corrigir de novo" agora tem mutação que derruba.
13. Contestar questão já corrigida: resolvido em §1, RF3 (nasce `aceita`, `vigente` falso), em §3, "Contestar × corrigir", e na Tech Spec §5.5, com `for share`.
14. Limite por aluno com o mesmo IP: resolvido em §1, RF3, com dois alunos de 30 cada e a mutação "balde por IP".
15. Linha de isolamento cuja mutação não derrubava: a linha saiu. Entrou o repository das aplicações do artefato no contexto de A com ids de B, que derruba.

Conferi o código atual: a resposta e o começar da prova já tomam a aplicação em `for share` (`minha-atividade.repository.ts:253,271`). Por isso a premissa da §5.1, de que a trava `for share` nas aplicações abertas convive com a resposta, se sustenta. A corrida da `cenarios.md:84` tem mutação válida.

**Cenários exigidos:**
- Caminho feliz: corrigir, recorrigir, reaprovar; contestar e recusar.
- Bordas:
  - Gabarito:
    - duas correções antes de reaprovar
    - a mesma questão duas vezes
    - atividade em várias turmas, uma ainda aberta
    - segunda chamada, versão adaptada e prova no papel com versões
    - função suspensa
  - Lote:
    - rejeitar o recorrigido
    - lote de antes da F6d
    - explicação que ficou para o gabarito antigo
  - Aluno:
    - aluno transferido
    - virada de ano
    - contestar a questão já corrigida
- Permissão: coordenação e aluno nas rotas de professor; professor de outra disciplina.
- Isolamento: outra escola, testada com a entrada que daria o código específico.
- Concorrência: as 12 linhas da §3.

**Cobertos:** todos os cenários acima, exceto os dois bloqueantes abaixo.

**Bloqueantes:**
1. **Contestação aceita com alternativa diferente da corrigida.** Locais: `techspec.md:78-79` (§5.1), `techspec.md:89` (§5.5) e `cenarios.md:50`, `:45` e `:91`.
   - Com a contestação trazendo a alternativa que o aluno acha certa, a §5.1 aceita todas as abertas da questão sem olhar a alternativa de cada uma. A §5.5 faz nascer `aceita` toda contestação quando o efetivo difere do lote.
   - Exemplo: gabarito B; um aluno contesta C, outro contesta D; a professora corrige para C. O aluno que disse D lê "Aceita: o gabarito foi corrigido", e o que ele disse foi negado.
   - O mesmo vale para quem contesta D depois de a questão já ter ido para C.
   - Nenhum cenário tem duas contestações da mesma questão com alternativas diferentes.
   - Correção exigida: definir o desfecho da contestação cuja alternativa difere da nova. Por exemplo, ela continua `aberta` para a professora recusar com justificativa, ou ganha um estado próprio. Aplicar a regra na §5.1 e na §5.5, no texto ao aluno (§4) e no diálogo, que lista "as contestações que serão aceitas".
   - Cenários exigidos:
     - em sequência: C e D abertas; correção para C; só a C fica `aceita`. A mutação "aceitar sem comparar a alternativa" deve derrubar o teste.
     - nascimento: com o efetivo já C, contestar D não nasce `aceita`.
2. **A cláusula `where estado = 'aberta'` do aceitar não tem mutação que a prove.** Locais: `cenarios.md:92` e `cenarios.md:50`.
   - Ao dividir a corrida, a linha "Recusar × corrigir a questão" ficou com mutação "—".
   - A linha RF4 da `:50` diz "as recusadas não mudam", mas a mutação dela é "aceitar só as do `:id`", que não toca essa cláusula.
   - Resultado: o `update` que leva as abertas a `aceita` ficou sem bloco que prove o filtro de estado.
   - Correção exigida: na `:92`, a mutação "a correção seleciona as abertas e atualiza por id, sem `where estado = 'aberta'`". Essa mutação só aparece na corrida. Na `:50`, a mutação "aceitar as da questão em qualquer estado".

**Recomendações:**
- `cenarios.md:89`, mutação do clique duplo: "sem reler o estado" sozinho já derruba o teste, mas remove a releitura que existe desde a F6, não algo da F6d. Separar as duas mutações, ou dizer que o que se prova é a substituição feita depois do `lockLote` e da releitura.
- `cenarios.md:84`: sob a mutação `for update`, o teste fica vermelho por tempo esgotado. Declarar o prazo curto do teste, ou provar o "não esperou" por `pg_locks` ou por `pg_stat_activity.wait_event`, sem depender da folga da máquina.
- `cenarios.md` §2, linha da escola sem ano: "`contestacoes`" é ambíguo. Nomear as duas rotas, `GET` do professor e `POST` do aluno.
- O limite de 30 por aluno: dizer que a contagem inclui os pedidos `JA_CONTESTADA`, já que a atividade tem no máximo 20 questões.
- Ficam as da rodada 1 que não foram acolhidas: `quaseTodosErraram` como pista de gabarito suspeito e a justificativa de 501 no limite exato (essa já entrou na `:48`).

Os arquivos citados estão em `tasks/prd-correcao-e-atencao/`.

## conformidade-reviewer · 2ª rodada · REPROVADO · 2026-12-01 12:29:40 · `tasks/prd-correcao-e-atencao/revisao-spec.md`

VEREDITO: REPROVADO

Os dois bloqueantes da rodada 1 estão resolvidos. A decisão nova, a contestação com a alternativa que o aluno acha certa, abriu um problema que a spec não tratou: a contestação é aceita mesmo quando a correção foi para outra alternativa.

**Bloqueantes da rodada 1**
1. **A explicação da IA ao lado do gabarito que ela contradiz: resolvido.** Está em `techspec.md` §5.7: `meu-diagnostico` não traz a explicação da questão corrigida, o PDF a omite e a visualização a marca "escrita para o gabarito anterior". A §7b repete a regra. O teste é o cenário `cenarios.md:38`, e a mutação que o derruba é "devolver `questao.explicacao`". Conferi no código que a explicação vem do modelo (`packages/core/src/ia/tasks/gerar-atividade-objetiva.ts:114`) e chega ao aluno em `apps/api/src/atividade/minha-atividade/minha-atividade.service.ts:397`. Omitir é conservador: não sobra caso em que a explicação aparece contrariando o gabarito mostrado.
2. **O teste da auditoria `gabarito.corrigido`: resolvido.** Está em `cenarios.md:40`: autor, data, antes, depois, aplicações recorrigidas e contestações aceitas, só com ids. A consulta de auditoria responde a cadeia aprovado, gabarito corrigido e substituto. A mutação é "não gravar a auditoria".

**Recomendações da rodada 1**
- **Texto ao aluno que segue o estado do lote:** feito (`cenarios.md:128-131`, campo `vigente`).
- **Métricas só por escola e artefato, nunca por professor:** feito (`techspec.md` §7).
- **Contestação fora do Tutor, do Analista, de prompt e de indicador por aluno:** feito (§7).
- **`geradoPorIa` sem o recorrigido:** feito (§5.8, `cenarios.md:41`).
- **Escopo de corrigir na turma de outro professor, na AIA:** feito (§7b).
- **A lista de quem mudou contar como "aberta" no registro da validação (D56):** não foi feita e continua como recomendação.

```
VEREDITO: REPROVADO
Caminhos de escrita em Nota: nenhum (a fatia não tem `Nota`; o resultado do aluno muda por corrigir o gabarito, aceitar a contestação e recorrigir o lote, que nasce pendente e só vale aprovado) — todos com autor humano? sim
Decisão autônoma sobre aluno: ausente
Aprovação registrada: falta no aceite da contestação. Ela vira "aceita" pela pessoa que corrigiu mesmo quando essa pessoa escolheu outra alternativa
Supervisão do tutor: ok (não se aplica: o Tutor não lê gabarito, explicação nem contestação, §5.8 e §7)
Autonomia declarada e visível: sim (sem agente nem IA nova)
Bloqueantes:
1. tasks/prd-correcao-e-atencao/techspec.md:77-78 (§5.1) e :88-90 (§5.5); cenarios.md:45, :50, :91, :119, :128-129.
   O que está errado: com a decisão nova, a contestação diz qual alternativa o aluno acha certa (§3, `alternativa*`).
   Mas a spec continua aceitando todas as contestações abertas da questão quando o gabarito é corrigido. Também faz a
   contestação nascer aceita sempre que o gabarito efetivo já difere do lote. Nenhuma das duas compara com a
   alternativa do aluno. Exemplo: o aluno contesta dizendo que a certa é C, e a professora corrige de B para D. A
   contestação fica "aceita", com `decidida_por` da professora, e o aluno lê "Aceita: o gabarito foi corrigido"
   embora a resposta dele continue errada. Ninguém aceitou o pedido dele: o registro atribui a uma pessoa uma decisão
   que ela não tomou (regra 70, itens 3 e 6). Além disso, o caminho de revisão do art. 20 da LGPD dá ao aluno uma
   resposta falsa.
   Correção exigida:
   - Só vira `aceita` a contestação aberta cuja `alternativa` é igual à nova alternativa do gabarito (§5.1). Na §5.5,
     só nasce aceita quando a alternativa do aluno é igual ao gabarito efetivo.
   - As outras ficam `aberta`, para a professora recusar com justificativa. O diálogo de corrigir mostra quais serão
     aceitas e quais continuam abertas (cenarios §4).
   - A auditoria `gabarito.corrigido` lista só as aceitas de fato.
   - Cenário de integração: contestações com C e com D, a correção vai para D. A de D fica aceita, a de C fica aberta.
     A mutação que o derruba é aceitar sem comparar a alternativa. O mesmo vale para a contestação que nasce depois da
     correção, com alternativa diferente do efetivo.
Recomendações:
- §5.7: escrever o critério de omissão como "o gabarito do lote vigente difere do gabarito do artefato nesta
  questão". `gabaritoCorrigidoEm`, e a frase "O gabarito desta questão foi corrigido… em <data>" (cenarios.md:130-131),
  só aparecem nesse caso. Senão o aluno sem contestação lê "foi corrigido" ao lado do gabarito antigo enquanto o
  recorrigido está pendente, o que contraria "nada novo antes da reaprovação" (RF2).
- "Corrigido por quem dá a aula" não é exato quando quem corrigiu foi o professor de outra turma (§5.1). Sugestão: "por
  um professor da escola", que continua deixando claro que foi uma pessoa.
- A citação continua ao lado da questão corrigida (`apps/web/src/areas/aluno/Atividade.tsx:371`, CitationChip com o
  trecho). Ela é material da escola, não texto da IA, mas o trecho foi escolhido pela IA para a resposta antiga e
  coincide com o texto da explicação omitida. Declarar na §5.7 que ela fica como "de onde a questão saiu" (D6), ou
  tratá-la junto com a explicação.
- Acrescentar ao cenarios.md:38 o aluno da versão adaptada, que tem explicação própria escrita pela IA.
- D56: a lista recolhida de quem mudou conta como "aberta" no registro da validação (pendente da rodada 1).
```

Arquivos lidos:
- `tasks/prd-correcao-e-atencao/techspec.md`
- `tasks/prd-correcao-e-atencao/cenarios.md`
- `tasks/prd-correcao-e-atencao/prd.md`
- `tasks/prd-correcao-e-atencao/achados/revisao-spec.md`
- `apps/api/src/atividade/minha-atividade/minha-atividade.service.ts`
- `apps/web/src/areas/aluno/Atividade.tsx`
- `apps/web/src/components/ui/ai/CitationChip.tsx`

## revisor-geral · 2ª rodada · REPROVADO · 2026-12-01 12:30:29 · `tasks/prd-correcao-e-atencao/revisao-spec.md`

VEREDITO: REPROVADO

Escopo: respeitado

Aderência à Tech Spec: divergência em §5.1 e §5.5 (quando a contestação vira aceita), e em §5.2 com o `cenarios.md` §1, linha 35 (o histórico do lote recalculado no lugar)

Portão local: não se aplica. É revisão de spec e não há código; o `conferir` responde "nunca passou nesta árvore", e isso não bloqueia aqui.

**Os cinco bloqueantes da rodada 1, conferidos contra o código:**

1. **Leitores do estado: resolvido**, na §5.8 e no `cenarios.md` §1, linhas 34 e 41.
   - **Semana:** hoje `semana.repository.ts:232-249` lista todo lote criado na semana, e `ESTADOS_DE_ITEM_DO_DIA` (`packages/shared/src/semana/semana.ts:52`) não tem `substituida`. A Semana passa a usar o `loteDaTela`, que nunca devolve o substituído.
   - **Arquivo do titular:** o `case` de `leitura-do-titular.ts:391` caía no `else` para o substituído. Agora o substituído tem rótulo próprio e mostra os números.
   - **`loteMaisNovo` e `loteDaAplicacao`:** hoje pegam o lote mais novo (`atividade-aplicada.repository.ts:105`, `correcao.repository.ts:122`). Os dois passam ao `loteDaTela`.
2. **Leitores do gabarito: resolvido**, na §5.7 e no `cenarios.md`, linhas 38 e 39.
   - `conferencia.ts:58` e `adaptacao.command.ts:37` passam a usar o gabarito efetivo.
   - A explicação sai da questão corrigida em `minha-atividade.service.ts:397`, no PDF e no `ConteudoDoArtefato.tsx:72`.
   - O Tutor usa `questaoSemGabarito` e não é afetado.
3. **Trava da aplicação aberta: resolvido**, na §5.1, na §7c e no `cenarios.md` §3, linha 82. Resposta, começo da prova e papel tomam a aplicação em `for share` (`minha-atividade.repository.ts:253,271`, `folhas.repository.ts:121`), e o `for share` da correção convive com eles. O encerrar segue em `for update` (`encerramento.repository.ts:74`) e continua ordenado.
4. **Histórico da abertura do destaque: resolvido em parte.** Os dois chamadores (`encerramento.ts:119` e `correcao.service.ts:182`) passam a excluir a própria aplicação (§5.2). Sobra o furo do bloqueante B abaixo.
5. **Contestação aberta para sempre: resolvido**, na §5.5 e no `cenarios.md`, linhas 45 e 89. A contestação trava a aplicação em `for share` e nasce aceita quando o gabarito efetivo já difere do lote. A correção da regra criou, porém, o bloqueante A.

**Bloqueantes:**

- **A. A contestação vira "aceita" sem olhar a alternativa que o aluno marcou.** Isso nasce da decisão nova do Joaquim (um motivo só, com a alternativa que o aluno acha certa), e a correção não ajustou o resto. Pontos atingidos: `techspec.md` §5.1 ("as abertas da questão … viram `aceita`") e §5.5 ("Se o efetivo da questão já difere do lote, nasce `aceita`"); `cenarios.md` linhas 45, 50 e 89; PRD RF4 e §6 ("Viram aceitas").
  - Exemplo: o lote tem gabarito B, o professor corrige para C, e o aluno que contestou dizendo D lê "Aceita: o gabarito foi corrigido".
  - Do mesmo jeito, quem contesta D depois da correção para C tem a contestação criada já aceita.
  - Isso também infla a métrica do PRD §9 ("contestações aceitas medem o gabarito do modelo").
  - **Correção exigida:** aceitar só a contestação cuja `alternativa` é igual à nova. As outras da questão ficam abertas para o professor recusar com justificativa, ou recebem outro desfecho que o Joaquim decidir. O texto vai ao PRD (RF4 e §6), à §5.1, à §5.5 e às linhas 45, 50 e 89 dos cenários. Cada caso ganha um cenário com uma alternativa diferente e a mutação "aceitar sem comparar a alternativa".
- **B. Não é verdade que o histórico do cálculo e o da abertura "dizem o mesmo número" no pendente recalculado no lugar.** Pontos atingidos: `techspec.md` §5.2 e `cenarios.md` §1, linha 35.
  - A abertura usa `antes = lote.criadaEm` (`correcao.service.ts:182`), e o recálculo no lugar mantém o `criadaEm` antigo.
  - O `corrigirLote` chama `historicoAprovado` sem `antes` (`encerramento.ts:119`). Assim, um lote de outra aplicação aprovado entre a criação do pendente e o recálculo entra no `fora_do_historico` e não aparece quando o professor abre o destaque. Isso quebra o D56, que exige registrar o que foi mostrado.
  - **Correção exigida:** um corte só para os dois, por exemplo o recálculo no lugar passando `antes = criadaEm` do pendente. A linha 35 dos cenários ganha esse caso, com um lote de outra aplicação aprovado no meio.

**Recomendações:**

- **§5.1, reler o estado depois da trava.** A aplicação que estava aberta e é achada encerrada depois do `for share` precisa receber o `corrigirLote`, ou ser promovida a `for update` antes dele. O teste da linha 81 cobre, mas o texto não diz.
- **§4, contrato do artefato.** Declarar a mudança no contrato de `GET /v1/artefatos/:id` (`ArtefatoResponse`), que hoje não traz o gabarito efetivo, as correções nem a marca da explicação que o `ConteudoDoArtefato.tsx` vai mostrar. Faltam também um cenário de integração para essa rota e o `explicacao` opcional em `packages/shared/src/atividade/prova.ts:203`.
- **§3, chave estrangeira.** A chave estrangeira de `contestacao_de_questao.gabarito_corrigido_id` saiu do texto. Diga se ela fica, com escola e ano.

Arquivos auditados:
- tasks/prd-correcao-e-atencao/techspec.md
- tasks/prd-correcao-e-atencao/cenarios.md
- tasks/prd-correcao-e-atencao/prd.md
- tasks/prd-atencao-na-turma/prd.md
- docs/lgpd.md

```
VEREDITO: REPROVADO
Escopo: respeitado
Aderência à Tech Spec: divergência em §5.1/§5.5 (aceitar sem a alternativa) e §5.2 com cenarios.md linha 35 (histórico do recalculado no lugar)
Portão local: não se aplica (revisão de spec, sem código)
Bloqueantes: (A) techspec §5.1, §5.5, cenarios linhas 45/50/89, PRD RF4 e §6: a contestação vira aceita sem comparar a alternativa marcada; aceitar só a da alternativa nova, decidir e registrar o desfecho das outras, com cenário e mutação. (B) techspec §5.2 e cenarios linha 35: o recálculo no lugar usa histórico sem `antes` e a abertura usa `antes = criadaEm`; um corte só para os dois, com cenário de um lote aprovado no meio.
Recomendações: reler o estado da aplicação depois do for share na §5.1; declarar a mudança de `ArtefatoResponse` na §4, com cenário de integração e `explicacao` opcional; dizer na §3 se a FK de `gabarito_corrigido_id` fica.
```

## pedagogia-reviewer · 3ª rodada · APROVADO · 2026-12-01 12:39:48 · `tasks/prd-correcao-e-atencao/revisao-spec.md`

VEREDITO: APROVADO
Amostras avaliadas: 9 (a regra do desfecho no PRD RF4, §7 e §10.4, mais os textos do aluno e do professor em `cenarios.md` §4, o cenário 45 e a linha do TODO.md)

Problemas por categoria:
- Desfecho da contestação: a mudança é sã. A contestação que marcou a alternativa nova passa a ser aceita, porque o aluno estava certo. A que marcou outra alternativa continua aberta e o professor responde com justificativa. Isso é melhor do que aceitar tudo ou recusar tudo, porque o aluno que marcou D recebe uma explicação e não só um número. Não há distrator nem gabarito errado nesta mudança.
- Textos ao aluno: estão claros e respeitosos, e "corrigido por um professor da escola" evita expor o nome.
- Textos ao professor: o diálogo de corrigir mostra as aceitas, as que ficam abertas ("Estas continuam abertas: responda cada uma.") e só contagens das outras turmas. Isso está claro.
- Coerência com as recomendações da rodada 2: o teste do texto nos quatro estados do lote está em `cenarios.md:46`, e a linha da anulação está no TODO.md.

Exemplos concretos do que pode confundir:
1. O aluno com contestação aberta, depois que o gabarito foi corrigido, vê a frase "O gabarito desta questão foi corrigido por um professor da escola em <data>" e "Contestação enviada". Para quem marcou D e a nova certa é C, a frase pode soar como se a contestação tivesse sido aceita. Isso vale só no lote reaprovado, e a decisão chega depois. Não bloqueia.
2. Não há prazo nem aviso ao professor sobre as contestações que ficam abertas, além do "N contestações abertas" nas atividades da turma. Se ele não responder, o aluno fica sem retorno. É risco de uso, não de texto.
3. O aluno que acertava pelo gabarito antigo e passa a errar sem ter contestado não tem aviso. A rodada 1 pediu esse aviso (`pedagogia-reviewer` 2). Procurei por "sem contestar" e "resultado mudou" no PRD, na Tech Spec e nos cenários e não achei. A rodada 2 já tinha aprovado esse ponto, então não reabro como bloqueante. Peço só que a tarefa da tela confirme que a frase de `cenarios.md:133` cobre esse aluno.

Ajuste sugerido no prompt ou na recuperação de contexto: nenhum.

Bloqueantes: nenhum

Recomendações:
- Em `cenarios.md` §4, "Aluno, por questão": para a contestação ainda aberta depois da correção do gabarito, acrescentar uma frase como "Quem dá a aula ainda vai responder a sua contestação." Assim ela não se confunde com a frase do gabarito corrigido.
- Em `cenarios.md` §4, "Recusar": dizer ao professor, no diálogo de corrigir, que o aluno que marcou outra alternativa lê a justificativa dele. A frase "O aluno lê o que você escrever." já existe no diálogo de recusa, mas só aparece depois.
- Confirmar, na tarefa da tela, que o aluno cujo resultado mudou sem contestar recebe a frase do gabarito corrigido. Se não receber, acrescentar o cenário (`pedagogia-reviewer` 2, rodada 1).

## tenancy-guardian · 3ª rodada · APROVADO · 2026-12-01 12:39:50 · `tasks/prd-correcao-e-atencao/revisao-spec.md`

VEREDITO: APROVADO

Tabelas verificadas: as duas tabelas novas, `gabarito_corrigido` e `contestacao_de_questao`, têm `escola_id`, `ano_letivo_id`, FK composta e `id uuid uuidv7()` (techspec.md:32-38). Em `entrega` entram `substituida`, `gabarito` e `substitui_id`, e `atividade_aplicada` ganha um índice. Nada disso mudou desde a rodada 2.

Queries verificadas:
- **Contestar (§5.5, techspec.md:88-90):** o alcance vem antes da conferência da alternativa, como manda techspec.md:71. A contestação que marca o gabarito efetivo e nasce `aceita` não abre caminho para quem está de fora: a linha só é gravada sobre a tentativa do próprio aluno, e a comparação com o efetivo não tem código de erro próprio antes do insert.
- **Corrigir o gabarito (§5.1, techspec.md:75-79):** a mudança nova aceita só as abertas que marcaram a alternativa nova. Isso continua restrito às aplicações do artefato original e das adaptadas, que são todas da mesma escola, e não acrescenta nenhuma leitura. A resposta do `POST …/gabarito` traz só o estado de cada aplicação. A auditoria `gabarito.corrigido` grava só ids. As contestações de turmas sem vínculo seguem só como contagem no `GET …/gabarito`. As abertas de outra alternativa ficam com o professor da turma delas, pela matriz `turma_vinculada` da recusa.

Teste de isolamento: presente e efetivo.
- **O bloqueante da rodada 2 foi resolvido** em `cenarios.md:67`. Um aluno da 7C, com a mesma atividade aberta na turma dele, contesta a aplicação aprovada da 7A marcando a alternativa do gabarito do lote. Recebe `NAO_ENCONTRADO`, e não `ENTRADA_INVALIDA`, e nenhuma linha é gravada. A mutação "conferir a alternativa antes do alcance" faria o teste devolver `ENTRADA_INVALIDA`, então o teste quebra.
- **Recomendação 1 da rodada 2, feita:** techspec.md:75 define `ENTRADA_INVALIDA` para a questão fora da atividade. `cenarios.md:68` cobre o professor da escola B com a questão 9, que recebe `NAO_ENCONTRADO`.
- **Recomendação 2 da rodada 2, feita:** `cenarios.md:69-71` agora diz que entrada cada teste usa. O vínculo encerrado e o de outra disciplina usam a alternativa efetiva e a contestação já recusada. O aluno transferido usa a alternativa do gabarito do lote.

Bloqueantes: nenhum

Recomendações:
- `cenarios.md:54`: depois de uma correção, a contagem de abertas das turmas sem vínculo cai exatamente pelo número de alunos dessas turmas que marcaram a alternativa nova. É dado agregado e da mesma escola, então não bloqueia. Vale registrar na tarefa que a contagem nunca desce para a questão e a alternativa de uma turma com um aluno só.

## conformidade-reviewer · 3ª rodada · APROVADO · 2026-12-01 12:40:18 · `tasks/prd-correcao-e-atencao/revisao-spec.md`

**VEREDITO: APROVADO**

Esta é a rodada 3. O bloqueante da rodada 2 foi corrigido, e a correção não criou bloqueante novo.

**O bloqueante da rodada 2.** Antes, a contestação virava aceita mesmo quando o professor corrigia o gabarito para outra alternativa. Agora não vira mais, e os documentos dizem a mesma coisa:
- **Tech Spec §5.1 (linhas 78–79):** corrigir o gabarito só aceita as contestações abertas que marcaram a alternativa nova. As que marcaram outra seguem abertas, para o professor recusar com justificativa.
- **Tech Spec §5.5 (linhas 89–90):** a contestação nasce aceita só se o gabarito já foi corrigido e a correção é a alternativa que o aluno marcou.
- **Tela (§8, linha 145):** o diálogo mostra as contestações que serão aceitas e as que ficam abertas.
- **Cenários:** cada regra tem teste com a mutação que o derruba.
  - §1 RF3, linha 45: a contestação que marca C nasce aceita, a que marca D nasce aberta. Mutação: aceitar sem comparar a alternativa.
  - §1 RF4, linha 51: as abertas de C viram aceitas em 7A e 7B; a de D, a recusada e as de outra questão não mudam; a auditoria lista só as aceitas.
  - §3, linha 92: a corrida entre contestar e corrigir.
  - §4 Textos, linhas 119–122: o aviso "Estas continuam abertas: responda cada uma.".
- **Concordância:** o PRD diz o mesmo (RF4, §7 e §10.4).

**Sua pergunta sobre a lista recolhida.** Não considero bloqueante que abrir a lista de "quem mudou" deixe de contar como aberta no registro da validação. A D56 (`docs/decisoes.md:682-694`) exige registrar o que foi mostrado, quais destaques foram abertos e quem confirmou. A lista de quem mudou não é destaque. O que a D56 pede está atendido:
- o recorrigido só se aprova com os destaques reabertos (`DESTAQUES_NAO_ABERTOS`, cenários linha 22);
- o registro da validação (o `apresentado`) guarda as questões corrigidas, o lote que foi substituído e quantos alunos mudaram (Tech Spec §4).

Fica como recomendação.

```
VEREDITO: APROVADO
Caminhos de escrita em Nota: nenhum (Nota, média e boletim fora de escopo, F17, D46; o que se aprova é o diagnóstico formativo do lote) — todos com autor humano? sim (não há caminho)
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok (o recorrigido nasce pendente, com nova validação registrada e o anterior como "substituída"; a aceitação é ato humano de corrigir o gabarito; a recusa exige justificativa de 8 a 500 caracteres; sem IA nesta fase)
Supervisão do tutor: ok (fora de escopo; a contestação não vai ao Tutor nem à memória dele, Tech Spec §7)
Autonomia declarada e visível: sim (sem agente novo; o "gerado por IA" da governança não conta o recorrigido, §5.8)
Bloqueantes: nenhum
Recomendações:
- Contestação aceita que uma correção seguinte desmente: o aluno marcou C, foi aceita, e depois o gabarito vai de C para D. Ela fica aceita, ligada à correção para C, e após a reaprovação o aluno lê "Aceita: o gabarito foi corrigido, e o seu resultado já é o novo.", que não é verdade para ele. Sugiro que o texto ao aluno (cenarios.md:130-131) e o `vigente` comparem a alternativa marcada com o gabarito do lote vigente, com um texto do tipo "o gabarito foi corrigido de novo, para D". Também um cenário B→C→D com uma aceita de C, ao lado de cenarios.md:25. Não existe só por causa da correção desta rodada (antes, qualquer aberta virava aceita), por isso não bloqueia.
- Corrida da contestação que marca outra alternativa (cenarios.md:92): acrescentar o caso em que, esperando a trava da correção, ela nasce aberta.
- Registro da validação (D56): gravar se a lista de "quem mudou" foi aberta. É reforço de "documentada", não exigência; não bloqueia.
```

Arquivos conferidos, todos em ``:
- `tasks/prd-correcao-e-atencao/techspec.md`
- `tasks/prd-correcao-e-atencao/cenarios.md`
- `tasks/prd-correcao-e-atencao/prd.md`
- `docs/decisoes.md`

## test-engineer · 3ª rodada · APROVADO · 2026-12-01 12:40:30 · `tasks/prd-correcao-e-atencao/revisao-spec.md`

VEREDITO: APROVADO

Cenários exigidos: os dois bloqueantes da rodada 2. Primeiro, a contestação só vira aceita quando marcou a alternativa nova, tanto ao corrigir o gabarito quanto ao nascer depois da correção. Segundo, cada uma das duas cláusulas `where estado = 'aberta'` precisa de uma mutação que a derrube: a do aceitar, dentro da correção, e a do recusar. Conferi também as recomendações que entraram e o corte único `antes = criadaEm`.

Cobertos:
- **Bloqueante 1 (alternativa diferente da corrigida):** está resolvido.
  - A Tech Spec diz a regra nos dois lugares: na correção (`techspec.md:78-79`, "as abertas da questão com a alternativa nova") e na contestação nova (`techspec.md:89`, "é a alternativa marcada"). O PRD diz o mesmo (`prd.md:47`, `:62`, `:99`).
  - `cenarios.md:45`: depois de corrigida de B para C, a contestação que marca C nasce aceita e a que marca D nasce aberta. A mutação "aceitar sem comparar a alternativa" deixa o teste vermelho.
  - `cenarios.md:51`: abertas que marcam C e D nas turmas 7A e 7B. Só as de C viram aceitas, a de D segue aberta e a auditoria lista só as aceitas. As mutações "só as do `:id`" e "sem comparar a alternativa" deixam o teste vermelho.
  - `cenarios.md:92`: a corrida entre contestar e corrigir agora usa a alternativa nova.
- **Bloqueante 2 (o `where estado = 'aberta'` do aceitar):** está resolvido.
  - Em sequência, `cenarios.md:51` tem uma recusada que marca C, e a mutação é "aceitar em qualquer estado".
  - Em corrida, `cenarios.md:93`: a recusa segura a contestação. Sem a cláusula, o `update` por id da correção, ao reler a linha depois da espera, pegaria a recusada.
  - A cláusula do recusar continua provada em `:50` e `:94`.
- **As recomendações entraram:**
  - `pg_locks` na corrida da resposta, sem medir relógio (`:85`).
  - As rotas nomeadas na linha da escola sem ano em curso (`:72`).
  - `JA_CONTESTADA` contando no limite (`:47`).
  - A mutação do clique duplo, "ler o efetivo antes de travar" (`:87`).
  - O corte `antes = criadaEm`, com um lote de outra aplicação aprovado entre a criação e o recálculo, e a mutação "recalcular sem `antes = criadaEm`" (`:35`).

Bloqueantes: nenhum.

Recomendações:
1. **Onde a correção fica presa, em `cenarios.md:92` (contestar × corrigir).** A tarefa precisa fixar esse ponto **depois** do `update` que aceita as contestações, por exemplo com `WriteBlockTrigger` na auditoria `gabarito.corrigido` ou na escrita do lote. Se ela ficar presa antes, no insert do `gabarito_corrigido`, a mutação "contestar sem a trava" passa verde: a contestação grava aberta, e o `update` da correção, que começa depois, a enxerga e a aceita.
2. **`cenarios.md:51` e `:93` devem dizer que a correção responde com sucesso e grava o `gabarito_corrigido`.** Sem a cláusula, o `update` também bate no check `recusada ⇔ justificativa` e a transação desfaz. Aí a recusada "não muda" mesmo com a mutação, e só a asserção de que a correção deu certo deixa o teste vermelho.
3. **`cenarios.md:31` ainda diz "as abertas viram aceitas".** O certo é "as abertas com a alternativa nova", para não abrir uma leitura contrária à §5.1.
4. **Um cenário de sequência C → B depois de uma contestação de C aceita.** O efetivo volta a B, e a contestação aceita fica ligada a um gabarito que já não vale. Uma linha que fixe o que o aluno lê nesse caso basta. Na mesma linha, o texto ao aluno com a contestação recusada que marca C quando depois o gabarito vira C; isso é da `pedagogia-reviewer`.

Arquivos:
- tasks/prd-correcao-e-atencao/techspec.md
- tasks/prd-correcao-e-atencao/cenarios.md
- tasks/prd-correcao-e-atencao/prd.md

## revisor-geral · 3ª rodada · REPROVADO · 2026-12-01 12:41:17 · `tasks/prd-correcao-e-atencao/revisao-spec.md`

VEREDITO: REPROVADO
Escopo: respeitado
Aderência à Tech Spec: falta uma coisa em §5.2 e em `cenarios.md`, linha 35. O texto diz que o histórico do cálculo e o da abertura "dizem o mesmo número", e isso não vale quando o lote de outra aplicação é substituído no meio.
Portão local: não se aplica. É revisão de spec e não há código. O `conferir` responde "nunca passou nesta árvore", como na rodada 2, e isso não bloqueia aqui.

**Os bloqueantes da rodada 2, conferidos:**

- **A. Aceitar sem olhar a alternativa: resolvido.**
  - Na Tech Spec, a §5.1 (linhas 78-79) só aceita as abertas da alternativa nova, e as outras seguem abertas. A §5.5 (linhas 89-90) faz nascer `aceita` só quando o efetivo difere do lote e é a alternativa que o aluno marcou.
  - No PRD, o RF4, a §7 e a §10.4 dizem o mesmo.
  - Nos cenários, as linhas 45, 51 e 92 têm um caso com outra alternativa, e as linhas 45 e 51 têm a mutação "aceitar sem comparar a alternativa".
  - A métrica do PRD §9 voltou a medir o que diz.
- **B. Um corte só: resolvido no caso que eu descrevi.**
  - A §5.2 (linha 84) passa `antes = criadaEm` ao cálculo e à abertura.
  - Confere com o código: o filtro `antes` é `lt(entrega.decididaEm, antes)` (`packages/core/src/atividade/correcao-de-objetiva.repository.ts:135`). Com esse filtro, o lote de outra aplicação aprovado entre a criação e o recálculo fica fora dos dois lados.
  - A linha 35 dos cenários ganhou o caso e a mutação.
- **Recomendações da rodada 2: feitas.** O estado é relido depois da trava (§5.1, linha 79). O `ArtefatoResponse` está na §5.7 (linha 98) e no cenário da linha 38. A FK de `gabarito_corrigido_id` está na §3 (linha 44).

**Bloqueantes:**

- **`techspec.md:84` (§5.2) e `cenarios.md:35`: o "mesmo número" não vale quando outro lote é substituído no meio.**
  - O histórico usado na abertura filtra `eq(entrega.estado, 'aprovada')` e `decididaEm < antes` (`correcao-de-objetiva.repository.ts:134-135`; quem chama é `apps/api/src/atividade/correcao/correcao.service.ts:182`). A §5.8 manda manter esse filtro.
  - O caso que quebra:
    1. O lote pendente P, da aplicação X, é calculado contando o lote aprovado A1, da aplicação Y, na mesma disciplina.
    2. Antes de o professor abrir o destaque de P, o gabarito da atividade de Y é corrigido e o recorrigido A2 é aprovado.
    3. A1 vira `substituida` e sai do filtro. A2 tem `decidida_em` depois de `P.criadaEm` e também fica fora.
    4. A abertura mostra um histórico sem a aplicação Y, e o `fora_do_historico` foi calculado com ela.
  - É o mesmo dano da rodada 2: o destaque mostrado não bate com o que o professor abre (D56). E quem o cria é o estado `substituida`, desta spec.
  - **Correção exigida (escolher uma):**
    - **(a)** Na §5.2, o histórico com `antes` passa a ser "o lote que estava aprovado em `antes`": `estado in ('aprovada','substituida')` e `decidida_em < antes`, menos o substituído cujo substituto foi aprovado antes de `antes` (pelo `substitui_id`). A §5.8 passa a dizer que esse leitor não é um dos que "filtram `aprovada` e não mudam".
    - **(b)** Declarar na §5.2 e no PRD que, nesse caso, os números podem divergir, e tirar o "dizem o mesmo número" da linha 35.
  - Em qualquer das duas, a linha 35 ganha esse caso, com a mutação "filtrar só `aprovada` no histórico com `antes`".

**Recomendações:**

- **B → C → D com contestação aceita** (`techspec.md:78-79`, `cenarios.md:25` e `:130-131`).
  - O caso: quem contestou C fica com `aceita`. Depois o professor corrige para D e reaprova. Esse aluno lê "Aceita: o gabarito foi corrigido, e o seu resultado já é o novo" ao lado do gabarito D.
  - A falha já existia antes desta rodada; não foi a correção que a criou.
  - Proposta: escrever o desfecho dessa contestação (seguir `aceita` com outro texto, ou outro estado) e pôr um cenário na linha 25.
- **`packages/shared/src/atividade/prova.ts:203`:** declarar a `explicacao` como opcional no contrato, porque `meu-diagnostico` deixa de trazê-la (§5.7).

Arquivos auditados:
- tasks/prd-correcao-e-atencao/techspec.md
- tasks/prd-correcao-e-atencao/cenarios.md
- tasks/prd-correcao-e-atencao/prd.md
- TODO.md
- docs/lgpd.md
- tasks/prd-atencao-na-turma/prd.md
- packages/core/src/atividade/correcao-de-objetiva.repository.ts
- apps/api/src/atividade/correcao/correcao.service.ts
- packages/core/src/atividade/encerramento.ts

```
VEREDITO: REPROVADO
Escopo: respeitado
Aderência à Tech Spec: §5.2 e cenarios.md:35 — o "mesmo número" não vale quando o lote de outra aplicação é substituído entre a criação do pendente e a abertura
Portão local: não se aplica (revisão de spec, sem código; o conferir responde "nunca passou nesta árvore")
Bloqueantes: techspec.md:84 e cenarios.md:35 — o histórico com `antes` filtra só `aprovada` (correcao-de-objetiva.repository.ts:134-135): A1 substituída sai, A2 aprovada depois de `criadaEm` também, e a abertura perde a aplicação que o cálculo contou (D56). Correção: (a) o histórico com `antes` lê o lote aprovado naquele momento (`aprovada` ou `substituida` com `decidida_em < antes`, menos o substituído antes de `antes`, pelo `substitui_id`), ou (b) declarar a divergência e tirar o "dizem o mesmo número"; nos dois casos, cenário na linha 35 com a mutação "só `aprovada` no histórico com `antes`". (A) e (B) da rodada 2 resolvidos.
Recomendações: desfecho da contestação aceita em C quando o gabarito vai depois para D (texto "seu resultado já é o novo" falso), com cenário na linha 25; `explicacao` opcional em packages/shared/src/atividade/prova.ts:203.
```

## revisor-geral · 4ª rodada · REPROVADO · 2026-12-01 12:44:01 · `tasks/prd-correcao-e-atencao/revisao-spec.md`

VEREDITO: REPROVADO
Escopo: respeitado
Aderência à Tech Spec: divergência no contrato `meu-diagnostico` (`vigente`) em relação aos textos do aluno, nos cenários
Portão local: não se aplica. É revisão de spec e não há código; o `conferir` diz "nunca passou nesta árvore", e isso não bloqueia esta rodada.

**Meu bloqueante da rodada 3 está resolvido.** O corte novo da `techspec.md` §5.2 (linhas 83-85) dá certo contra o código. Hoje `correcao-de-objetiva.repository.ts:132-133` filtra `estado = 'aprovada'` e `decididaEm < antes`. A spec troca isso por três regras:
- entra a `aprovada` ou `substituida` decidida antes do corte;
- sai a substituída cujo substituto foi aprovado antes do corte;
- a §3 manda a `substituida` guardar o `decidida_em` da aprovação.

Com isso, o lote de outra aplicação substituído entre o cálculo e a abertura continua na abertura, e o substituto fica de fora. Uma cadeia L → L' → L'' também se resolve sozinha. A §5.8 (linha 103) e a `cenarios.md:36` foram ajustadas: a linha tem o caso e a mutação "só `aprovada` no histórico com corte". O caminho sem corte (`encerramento.ts:119`) continua só com `aprovada`, e está certo, porque "agora" já enxerga o substituto aprovado.

**Bloqueantes:**

1. **O `vigente` sozinho não separa os textos que o aluno deve ler, e os próprios documentos se contradizem sobre ele.** Locais: `techspec.md:60`, `cenarios.md:26`, `cenarios.md:47-48`, `cenarios.md:132-135`.
   - **A contradição.** `cenarios.md:132-133` liga `vigente` falso a "O resultado muda quando quem dá a aula aprovar a nova correção." e diz que isso vale para pendente, rejeitado ou suspenso. Já `cenarios.md:26` (entrou nesta rodada) diz que, depois de C → D ou C → B reaprovado, a aceita também fica com `vigente` falso. Nesse caso o aluno deve ler outra frase: "Aceita em <data>. Depois, o gabarito desta questão foi corrigido de novo."
   - **O contrato não distingue os casos.** Pela `techspec.md:60`, a contestação devolve só estado, justificativa, data e `vigente`. O `gabaritoCorrigidoEm` também não resolve. Dois exemplos:
     - Artefato B, correção B → C aceita e recorrigido pendente. O lote vigente tem B, igual ao artefato, então não vem `gabaritoCorrigidoEm`. A mesma coisa acontece depois de C → B reaprovado.
     - Artefato A, A → B aprovado, depois B → C aceita e pendente. Vem `gabaritoCorrigidoEm`, igual ao caso C → D reaprovado.

     Nos dois exemplos a tela recebe os mesmos dados e não sabe qual frase mostrar. Num deles o aluno lê "muda quando aprovar" quando não há nada pendente, uma frase falsa sobre o resultado dele.
   - **Por que bloqueia.** Quem implementar vai ter que inventar um campo que a Tech Spec não tem, e isso é divergência feita em silêncio.
   - **Correção exigida:**
     - Na `techspec.md` §4, o contrato passa a levar a distinção calculada no servidor. Por exemplo, trocar `vigente` por uma `situacao` de valores fechados: aceita esperando a aprovação, aceita valendo, aceita e corrigida de novo, recusada, recusada e depois corrigida para a alternativa marcada, aberta. A §5 diz como cada valor é calculado. Atenção: o pendente recalculado no lugar mantém o `criadaEm`, então comparar `corrigido_em` com a criação do lote não basta.
     - Na `cenarios.md` §4, as frases passam a seguir esse campo, e não o `vigente` falso.
     - A `cenarios.md:26` e a `:48` ganham o caso A → B → C pendente contra C → D e C → B reaprovados, com a mutação "texto escolhido só pelo `vigente`".

**Recomendações:**
- `techspec.md:4` ainda diz "rodada 3 da revisão".
- A regra do corte fala do substituto **aprovado**, mas o substituto rejeitado também aponta para L por `substitui_id` e tem `decidida_em`. Vale pôr um cenário com um substituto rejeitado antes do corte, que não pode tirar L do histórico. A mutação a derrubar é "substituto decidido antes do corte" no lugar de "aprovado".
- `cenarios.md:26`, `:43-47`: as linhas RF3 e RF2 estão misturadas na tabela por RF.
- `prova.ts:203`: a `explicacao` opcional já está em `cenarios.md:45`. A §4 da Tech Spec podia citar a mudança do schema junto com o `gabaritoCorrigidoEm`, para que o contrato inteiro fique num lugar só.

Arquivos:
- tasks/prd-correcao-e-atencao/techspec.md
- tasks/prd-correcao-e-atencao/cenarios.md
- packages/core/src/atividade/correcao-de-objetiva.repository.ts
- packages/shared/src/atividade/prova.ts

## revisor-geral · 5ª rodada · APROVADO · 2026-12-01 12:46:04 · `tasks/prd-correcao-e-atencao/revisao-spec.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: não se aplica. É revisão de spec, sem código. O `conferir` responde "nunca passou nesta árvore", e isso não bloqueia esta rodada.

**Meu bloqueante da rodada 4 está resolvido.** O `vigente` saiu de todos os documentos. A `techspec.md:59` e a `:89-91` trocam o campo por uma `situacao` calculada no servidor. A conta usa só a alternativa marcada, contra o gabarito do lote vigente e o efetivo, e não usa data. Conferi a regra contra cada caso da `cenarios.md:47-48` e contra os ciclos que nenhuma linha cobre:

- **B → C:** reaprovado dá `aceita_valendo`. Pendente, rejeitado ou com a função suspensa dá `aceita_esperando`.
- **A → B aprovado, depois B → C pendente:** dá `aceita_esperando`. Os dados agora são diferentes dos do caso C → D reaprovado, que era a ambiguidade da rodada 4.
- **C → D:** pendente dá `aceita_valendo`, então nada muda antes da reaprovação. Reaprovado dá `aceita_corrigida_de_novo`, e C → B reaprovado também.
- **Ciclo C → D reaprovado, depois D → C:** pendente volta a `aceita_esperando`, reaprovado volta a `aceita_valendo`. Como a regra olha a alternativa, o ciclo se resolve sem caso especial.
- **Recusada que marcou C:** com o gabarito corrigido para C e pendente, fica `recusada`. Reaprovado, fica `recusada_e_corrigida`. Se depois o gabarito vai de C para D e é reaprovado, volta a `recusada`, e essa frase é verdadeira.
- **Uma `aberta` com a alternativa igual ao lote vigente não chega a existir.** Ela nasce diferente do gabarito do lote, e corrigir para a alternativa dela a aceita. Por isso "senão, o estado" nunca cai em `aceita` sem um dos três valores.

As seis frases da `cenarios.md:132-137` cobrem os seis valores, uma para cada. A linha 49 obriga a tela a escolher a frase só pela `situacao`. A mutação da linha 47 é a que derruba o erro da rodada 4. O PRD não cita `vigente` nem as frases ao aluno, então não sobrou nenhuma contradição entre os documentos.

**As recomendações da rodada 4 foram atendidas:**
- o substituto rejeitado antes do corte, com a mutação "substituto decidido", está em `cenarios.md:35`;
- as linhas da tabela estão agrupadas por RF;
- a `explicacao` opcional está na §4 (`techspec.md:59`) e na `cenarios.md:42`.

Bloqueantes: nenhum

Recomendações:
- **`techspec.md:59`:** a contestação devolve "data", no singular. A frase de `aceita_corrigida_de_novo` ("Aceita em <data>", `cenarios.md:135`) precisa do `decidida_em`, e a `aberta` só tem o `criada_em`. Vale nomear os dois campos no contrato, para quem implementar não ter que escolher sozinho.
- **`techspec.md:4`:** o status ainda diz "rodada 4 da revisão", e esta é a rodada 5.

Arquivos auditados:
- tasks/prd-correcao-e-atencao/techspec.md
- tasks/prd-correcao-e-atencao/cenarios.md
- tasks/prd-correcao-e-atencao/prd.md
- packages/shared/src/atividade/prova.ts
