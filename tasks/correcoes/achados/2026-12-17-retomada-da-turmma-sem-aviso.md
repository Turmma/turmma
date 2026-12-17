# Achados das revisões — `tasks/correcoes/2026-12-17-retomada-da-turmma-sem-aviso.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## frontend-reviewer · 1ª rodada · APROVADO · 2026-12-17 07:36:53 · `tasks/correcoes/2026-12-17-retomada-da-turmma-sem-aviso.md`

VEREDITO: APROVADO
Tela vista: sim (8 fotos lidas, escola cheia e vazia, computador e celular). O selo da Turmma não aparece nas fotos, porque as escolas da vitrine não têm suspensão da Turmma. Eu o conferi pelo código, pelo diff e pelos testes.
Estados: ok. A correção só troca texto e não mexe em carregando, vazio nem erro. As duas escolas da vitrine mostram a tela com as três IAs e os cartões das funções preenchidos.
Acessibilidade: ok. O selo continua sendo texto sem botão e sem link. O anúncio da retomada continua sendo uma região viva, e o foco continua indo para "Suspender esta função" (`Agentes.tsx:86-91`). Nenhuma estrutura mudou.
Chromebook fraco: sem impacto. Só trocou uma constante de texto, sem lista nova nem imagem.
Celular: ok.
- As fotos de 360 px não têm rolagem horizontal nem texto cortado.
- Os alvos "Suspender esta função" têm 44 px ou mais.
- O parágrafo do selo (`Agentes.tsx:227`) mantém `min-w-0` e `break-words`, então a frase nova, mais longa, quebra em linhas sem estourar.
- O e2e `e2e/agentes.spec.ts:138` cobre o celular (alvos de 44 px e nada rolando de lado).
- A 1366 × 768 nenhuma tela rola; a lista `Rolam` está vazia.
Ação oficial protegida: sim. A suspensão e a retomada da escola seguem com o diálogo e o texto de efeito (`EFEITO_DA_SUSPENSAO`). A correção só tira a promessa de aviso e não cria ação nova.
Bloqueantes: nenhum.
- A promessa falsa saiu da tela. `grep "avisa a escola|RETOMA_E_AVISA"` em `apps`, `e2e`, `docs` e `packages` só acha as duas asserções negativas, em `Agentes.test.tsx:394` e `textos-da-governanca.test.ts:162`.
- O texto novo (`textos-da-governanca.ts:204`) está em português do Brasil, sem termo técnico nem chave de motivo, e diz só o que o sistema faz: o selo sai da página quando a Turmma retoma.
- O anúncio, o texto de `falhaDoResumo`, o `docs/interface.md` e o e2e dizem a mesma coisa.

Recomendações:
- "este aviso sai desta página" usa "aviso" para o selo, que é um selo de estado. Em `textos-da-governanca.ts:204`, "este selo sai desta página" ou "esta indicação some daqui" seria mais direto. Não bloqueia.
- Em 360 px a foto completa mostra a barra de navegação de baixo sobreposta ao conteúdo (por volta de y=735). É efeito da captura de página inteira com barra fixa, e esta tarefa não mexeu nisso. Vale confirmar na validação, com a janela rolada de verdade.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-17 07:37:07 · `tasks/correcoes/2026-12-17-retomada-da-turmma-sem-aviso.md`

VEREDITO: APROVADO

Esta correção só troca textos. Ela tira da tela a frase "A Turmma retoma e avisa a escola.", que prometia um aviso que nenhum código e nenhum procedimento manda. Não mexe em gravação de dado, em `Nota`, no tutor, em aprovação nem em indicador. Os itens da regra 70 abaixo foram conferidos no diff e no que ele toca.

Caminhos de escrita em Nota: nenhum nesta correção (diff só de `apps/web`, `e2e` e documentos) — todos com autor humano? sim, nada mudou
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok (nenhum fluxo de aprovação foi tocado)
Supervisão do tutor: ok (não foi tocado)
Autonomia declarada e visível: sim. A tela "Como cada IA trabalha" continua dizendo, em português comum, o que cada função faz sozinha e o que espera aprovação, na escola cheia e na vazia, no computador e no celular:
- `.processo/vitrine/coordenacao--coordenacao-agentes--computador.png`
- `.processo/vitrine/coordenacao--coordenacao-agentes--celular-2.png`
- `.processo/vitrine/vazia--coordenacao--coordenacao-agentes--computador.png`

A frase nova é verdadeira. "Só a Turmma retoma esta suspensão, e este aviso sai desta página quando ela retomar." (`apps/web/src/areas/coordenacao/governanca/textos-da-governanca.ts:204`) diz só o que o sistema faz: a coordenação não tem botão para retomar a suspensão da Turmma, e o selo vem dos dados, então some na retomada. O anúncio em `Agentes.tsx:89` e a falha do resumo em `textos-da-governanca.ts:228` também deixaram de prometer aviso.

O `docs/runbook.md` (o parágrafo "Retomar" e a "Saída 1") agora diz que o sistema não manda aviso e que avisar a coordenação é com a pessoa de plantão. A "Saída 1" também parou de citar uma tela da escola que mostraria a auditoria e que não existe. Os documentos que a escola lê não podem prometer mais do que o produto faz, e agora não prometem. Procurei nas AIAs (`docs/aia/*.md`, "Como a escola sabe"), em `docs/regulacao.md` e em `docs/conformidade-mec.md`, e nenhum deles promete aviso na retomada.

As escolas da vitrine não têm suspensão da Turmma, então o selo novo não aparece nas fotos. O que prova o texto novo são as asserções positivas e negativas (`not.toContain('avisa a escola')`) em `Agentes.test.tsx:393-394` e `textos-da-governanca.test.ts:161-162`, mais o caso do selo em `e2e/agentes.spec.ts:301`. Rodei os dois arquivos de teste de componente: 59 testes, todos passaram. Não rodei o e2e. A busca por `avisa a escola|RETOMA_E_AVISA` em `apps`, `packages`, `e2e` e `docs` só encontra essas asserções negativas.

Bloqueantes: nenhum

Recomendações:
- O passo humano de "Como avisar as escolas" (`docs/runbook.md`) continua "a definir antes do piloto". Agora tanto a suspensão quanto a retomada dependem dele para a escola ficar sabendo fora da tela. Ele precisa continuar no `TODO.md` como item que bloqueia o piloto.
- `tasks/prd-agentes/7_task.md:109` ainda cita a frase antiga "de propósito". Quando a 7.0 for incorporada, o "Fora do escopo" dela precisa ser atualizado, para ninguém reintroduzir a frase achando que foi mantida de propósito.
- No selo, a palavra "aviso" em "este aviso sai desta página" quer dizer o próprio selo, e quem lê pode confundir com um aviso enviado à escola. "este selo sai desta página" ou "isto sai desta página" evitaria a dúvida. É só texto e não bloqueia.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-17 07:37:11 · `tasks/correcoes/2026-12-17-retomada-da-turmma-sem-aviso.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum
Rate limit: ok (a tarefa não muda nenhum limite)
Fila e prioridade: ok (a tarefa não cria nem muda job)
Concorrência: protegida (a tarefa não cria nova escrita nem novo caminho de "busca, verifica, grava")
Índice e paginação: ok (a tarefa não cria nem muda query)
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok (a tarefa não cria alerta; o texto do runbook descreve um passo manual de quem está de plantão e não depende de alerta novo)
Bloqueantes: nenhum
Recomendações:
- `docs/runbook.md:1706` e `:1733`: os dois passos de "Retomar" mandam a pessoa de plantão avisar a coordenação por "Como avisar as escolas", e esse canal continua "a definir antes do piloto". Até o canal existir no `TODO.md` e no runbook, retomar uma função às 10h de uma segunda deixa as escolas sabendo só pelo selo que some da tela. Isso fica para a validação acompanhar, não bloqueia esta correção.

A mudança só troca texto em `apps/web/src/areas/coordenacao/governanca/` (componente, textos e testes), em `e2e/agentes.spec.ts` e em documentação. Não mexe em API, worker, `packages`, schema, fila nem chamada de modelo. Uma busca por "avisa a escola" e por `RETOMA_E_AVISA` em `apps`, `packages` e `e2e` só encontra as duas asserções negativas dos testes. Não rodei os testes.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-17 07:37:12 · `tasks/correcoes/2026-12-17-retomada-da-turmma-sem-aviso.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido
Bloqueantes: nenhum
Recomendações:
- `apps/web/src/areas/coordenacao/governanca/textos-da-governanca.ts:204`: no selo, "este aviso sai desta página" chama o próprio selo de "aviso". Pode haver quem leia isso como um aviso que a escola vai receber, que é a promessa que esta correção tira. "este selo sai desta página…" ou "…deixa de aparecer aqui quando ela retomar" fecha essa leitura. É texto e não bloqueia. A frase é a que a triagem do Arquiteto fixou, então a troca passa por ela.
- O `7_task.md` da linha 1 ainda cita a frase antiga no "Fora do escopo". O documento diz que isso é da 7.0 e a triagem dá o texto de troca. Vale o Orquestrador cobrar isso quando a 7.0 entrar, para a frase antiga não voltar.

O que conferi:
- **Escopo.** A troca bate, texto por texto, com a triagem (`../educaia--specagentes/.processo/ordens/divergencia-5.0-retomada-da-turmma.md`): a constante e o docblock, `falhaDoResumo`, o selo e o anúncio em `Agentes.tsx`, os dois parágrafos do runbook, a `techspec.md` §5 (c), (d), (e), a frase de fecho e a §9, mais `cenarios.md`, `interface.md` e o roteiro. Nada a mais e nada a menos.
- **Spec.** A divergência ficou registrada na `techspec.md` e no `cenarios.md`. Nenhum RF muda: o RF11 pede data, motivo e sem botão.
- **Frase antiga.** O grep em `apps`, `e2e`, `docs` e `packages` só acha as duas asserções negativas e o registro na `techspec.md` §5. O resto está em `achados/` e no `5_task.md`, que ficam como registro do que houve.
- **Runbook.** As referências cruzadas apontam para seções que existem (`docs/runbook.md:1683`, `:1712`, `:2667`). A asserção `segue suspensa pela Turmma` (`e2e/agentes.spec.ts:357`) continua batendo com o anúncio novo.
- **Revisor-geral.** São 8 arquivos fora de `tasks/`, então eu era obrigatório, e o documento já me chama.
- **Fotos.** Na foto do computador, a tela não traz nada fora da tarefa. O selo da Turmma não aparece porque as escolas da vitrine não têm essa suspensão, e quem prova o texto novo são o teste de componente e o e2e.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-17 07:37:14 · `tasks/correcoes/2026-12-17-retomada-da-turmma-sem-aviso.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum. A correção só troca texto fixo da tela. Muda a frase do selo da Turmma (`SO_A_TURMMA_RETOMA` em `apps/web/src/areas/coordenacao/governanca/textos-da-governanca.ts:204`), o anúncio que aparece quando a coordenação retoma (`apps/web/src/areas/coordenacao/governanca/Agentes.tsx:89`) e o texto de `falhaDoResumo` (`textos-da-governanca.ts:228`). Também muda a documentação: runbook, techspec, cenários, interface e roteiro. Nenhum DTO, schema, migration, repository ou rota mudou. O selo continua montado só com `suspensaEm`, `motivo` traduzido pelo nome e `emTodas`. Quem suspendeu (`suspensaPor`) segue fora, e o e2e continua conferindo isso em `e2e/agentes.spec.ts`.

Fora da tabela de dados do docs/lgpd.md: nada novo.

Autorização por objeto: ok. Nenhuma rota mudou.

Logs: limpos. A correção não acrescenta nenhum log.

Auditoria: presente e sem mudança. O runbook passou a dizer o que o código já faz: a retomada pela Turmma grava auditoria da escola, com a Turmma como autora, e não manda aviso. Isso deixou de apontar uma tela da escola que mostrava a auditoria e que não existe.

Envio externo: nenhum. A correção retira a promessa de que a escola seria avisada, e o aviso passa a ser trabalho da pessoa de plantão, por um canal ainda a definir. Nenhum dado sai do sistema.

Seed/fixture: sintético. Nas fotos aparecem "Colégio sintético da vitrine cheia 2a443754" e "Coordenadora sintética 07df4d47", e na escola vazia "…vazia f09ceb7d" e "Coordenadora sintética 5da23327". A tela /coordenacao/agentes não mostra dado de aluno, nem nome, matrícula ou conteúdo, em nenhuma das oito fotos. Pela observação do pedido, o selo novo não aparece nas fotos. Ele é provado por `Agentes.test.tsx` e por `e2e/agentes.spec.ts`.

Pergunta de fechamento: não muda com esta correção. O caminho do arquivo do titular e da lista de compartilhamento continua o mesmo.

Bloqueantes: nenhum.

Recomendações:
- O `frontend-reviewer` já registrou que a palavra "aviso" em "este aviso sai desta página" descreve o selo, e quem lê pode confundir com o aviso que a frase deixou de prometer. "Este selo sai desta página" deixaria mais claro que não há comunicação à escola.
- Antes do piloto, quando o canal de "Como avisar as escolas" for definido no runbook, a mensagem à coordenação precisa levar só a função, a data e o motivo, sem nenhum dado de aluno. Vale escrever isso no runbook quando o canal existir.

## test-engineer · 1ª rodada · APROVADO · 2026-12-17 07:37:26 · `tasks/correcoes/2026-12-17-retomada-da-turmma-sem-aviso.md`

VEREDITO: APROVADO

**Cenários exigidos**
- Caminho feliz: o selo da Turmma traz a data, o motivo pelo nome e o texto novo "Só a Turmma retoma esta suspensão, e este aviso sai desta página quando ela retomar.", sem prometer aviso.
- Bordas:
  - Duas suspensões da Turmma ao mesmo tempo (em todas as escolas e só nesta), cada uma com o seu texto.
  - A coordenação retoma a dela enquanto a da Turmma segue valendo: o anúncio novo, nunca "voltou a funcionar".
  - "Gerar resumo" com a função suspensa: a falha diz de quem é cada suspensão e não promete aviso.
- Permissão: o selo não tem botão nem link, e a coordenação não retoma a suspensão da Turmma.
- Isolamento: não se aplica. A correção só troca texto da tela; não toca repository, consulta nem rota.
- Concorrência: não se aplica, porque não há escrita nova.

**Cobertos**
- Em `apps/web/src/areas/coordenacao/governanca/Agentes.test.tsx`:
  - O caso "o selo da Turmma diz a data, o motivo pelo nome e que só a Turmma retoma…" (387–400) confere a frase inteira, `not.toContain('avisa a escola')`, nenhum botão e nenhum link.
  - O caso "as duas da Turmma…" (411–421) compara o texto exato dos dois selos com `toEqual`.
  - O caso "a coordenação retoma a dela com a da Turmma vigente…" (430–452) usa `getByText` com o texto exato do anúncio, então qualquer frase acrescentada o deixa vermelho.
- Em `apps/web/src/areas/coordenacao/governanca/textos-da-governanca.test.ts:153`, o caso confere "…ou da Turmma, que é quem a retoma" e `not.toContain('avisa a escola')`.
- Em `e2e/agentes.spec.ts:282`, o e2e confere a frase nova. A linha 357 ("segue suspensa pela Turmma") continua batendo com o anúncio novo.
- Mutações: os 5 blocos batem com o `git diff`. Cobrem a constante do selo, a promessa de aviso acrescentada ao selo, o anúncio e as duas mutações da falha do resumo. Cada uma cai num caso que chega à cláusula e falha pela asserção certa, e o teste citado existe com esse nome. A única linha de produção alterada que não é texto é a troca do import, e ela não tem condição.
- Rodei `npx vitest run` nos dois arquivos: 59 de 59 passaram. Não há `.skip`, teste comentado nem mock que esconda a regra. A rede falsa é só o servidor de fora. Não há IA envolvida.
- A frase antiga já não aparece em `apps`, `packages` nem `e2e`, só nas asserções negativas. Na documentação, sobra só no registro (`5_task.md`, `achados/`) e na linha da 7.0, como o documento declara.

**Bloqueantes:** nenhum.

**Recomendações**
1. A frase nova promete que o aviso "sai desta página quando ela retomar", mas nenhum teste mostra essa passagem: selo na tela, nova leitura com `suspensaoPelaTurmma: []` e o selo some. Hoje isso só aparece de forma indireta. O caso "nenhuma" de `COMBINACOES` (Agentes.test.tsx:361, usado em 376) confere só "Funcionando", não a falta de `[data-suspensao-da-turmma]`. A linha 353 confere a falta de `/Suspensa/` em outro bloco de testes. Vale um caso que recarregue a lista com a Turmma já retomada e confira `querySelector('[data-suspensao-da-turmma]') === null`, para a frase ter prova direta.
2. O caso "nenhuma" de `COMBINACOES` poderia também conferir que nenhum selo aparece. É barato e fecha a mesma lacuna.

## frontend-reviewer · 2ª rodada · APROVADO · 2026-12-17 07:50:46 · `tasks/correcoes/2026-12-17-retomada-da-turmma-sem-aviso.md`

VEREDITO: APROVADO
Tela vista: sim (8 fotos lidas, cheia e vazia, computador e celular). A foto não mostra o selo da Turmma, porque as escolas da vitrine não têm suspensão da Turmma, como o prompt avisou. Os testes de componente e o e2e cobrem o selo.
Estados: ok. Esta rodada não mexeu em carregando, vazio nem erro. A lista de funções aparece nas duas escolas, cheia e vazia, e a escola vazia mostra as mesmas seis funções.
Acessibilidade: ok. O selo continua só texto, sem botão e sem link, e o teste confirma isso. O "Suspender esta função" mantém o rótulo com o nome da função.
Chromebook fraco: sem mudança. O diff é só de texto e de teste, sem peso novo em renderização.
Celular: ok a 360 px, sem rolagem horizontal nem texto cortado. Os botões "Suspender esta função" têm mais de 44 px de altura. O selo usa `min-w-0` e `break-words` (`Agentes.tsx:225,227`), então a frase um pouco mais curta não quebra o bloco.
Ação oficial protegida: sim, sem mudança. Nada oficial foi tocado nesta rodada.

Bloqueantes: nenhum.

Conferência da rodada:
- **Frase do selo:** `textos-da-governanca.ts:204` agora diz "este selo sai desta página". Fica só no texto, sem prometer aviso à escola. `Agentes.tsx:227` usa a constante, não há cópia da frase no código, e uma busca no código, nos docs e no e2e não achou o "este aviso sai" antigo.
- **Frase em outros arquivos:** `interface.md`, `techspec.md` e `e2e/agentes.spec.ts` foram trocados juntos.
- **Dois testes novos:** o selo (`data-suspensao-da-turmma`) só aparece com a suspensão da Turmma, nas quatro combinações. Com a suspensão da coordenação sozinha ele não aparece (`Agentes.test.tsx:381`). Na retomada pela Turmma, o selo sai após a releitura e a suspensão da coordenação continua na tela (`Agentes.test.tsx:29-42` do diff). Isso cobre a metade "sai desta página" da frase. As duas mutações registradas na tarefa correspondem a esses testes.

Recomendações:
- A foto de página inteira a 360 px mostra a barra de navegação de baixo sobreposta ao conteúdo, em torno de y=735, nas duas escolas. Isso vem da captura com barra fixa, não do layout, e esta correção só mexe em texto. Segue para a validação conferir com a janela rolada de verdade, como a tarefa já registrou.
- O selo da Turmma nunca entra na foto da vitrine. Vale uma escola da vitrine com suspensão da Turmma, para a validação ver o selo, a data e o motivo em 360 px.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-17 07:50:47 · `tasks/correcoes/2026-12-17-retomada-da-turmma-sem-aviso.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta rodada. O diff muda só uma frase, testes de tela, o e2e e documentação. Todos com autor humano? sim (nada mudou desde a 1ª rodada)
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok. O que a tela diz sobre o que espera aprovação não mudou. As fotos mostram "Espera aprovação" em cada função e "O que a IA nunca faz" íntegro.
Supervisão do tutor: ok, fora do escopo do diff.
Autonomia declarada e visível: sim. As fotos de computador, escola cheia e vazia, e a celular-2 mostram cada função com "Faz sozinha", "Espera aprovação", "Faz e registra", o selo de alto risco e "Suspender esta função", em português comum. A lista "O que a IA nunca faz" segue com os vedados da regra 70: nenhuma nota ou sugestão de nota em redação e discursiva, nenhum ranking de professor, nenhuma inferência emocional.

Conferência das duas recomendações aplicadas desde a 1ª rodada:
1. **"este selo sai desta página"**: a troca está em `apps/web/src/areas/coordenacao/governanca/textos-da-governanca.ts:204`. Está também nos testes de componente, no `e2e/agentes.spec.ts:282`, no `docs/interface.md:2856` e no `tasks/prd-agentes/techspec.md:109`.
   - Procurei "este aviso sai", "avisa a escola" e "RETOMA_E_AVISA" em `apps`, `e2e`, `docs` e `tasks/prd-agentes`. Em código só sobram as duas asserções negativas, `Agentes.test.tsx:414` e `textos-da-governanca.test.ts:162`. O resto é registro histórico (achados, `5_task.md`) e a linha da 7.0 já anotada.
   - A tela não promete mais à escola um aviso que nada envia.
2. **Testes de que o selo some**: são dois.
   - `Agentes.test.tsx`, com `COMBINACOES` ganhando `selo`: o selo só aparece com a suspensão da Turmma, e nunca com a da coordenação sozinha.
   - O teste "a Turmma retoma": a lista lida de novo já vem sem a suspensão da Turmma, o selo some e a suspensão da coordenação continua.
   - Cada um tem um bloco de mutação registrado na tarefa. Isso prova a parte "sai desta página" da frase, que agora é a única promessa feita.

O selo não aparece nas fotos, porque as escolas da vitrine não têm suspensão da Turmma. Fica provado pelos testes de componente e pelo e2e, como o prompt indica.

Bloqueantes: nenhum

Recomendações:
- `tasks/correcoes/2026-12-17-retomada-da-turmma-sem-aviso.md:45-46`: a seção "Correção" ainda transcreve a frase como "este aviso sai desta página". A linha 48 registra a troca, então não engana, mas citar a redação final ali evita que alguém copie a versão antiga.
- Seguem valendo as recomendações da 1ª rodada que já têm destino: o canal "Como avisar as escolas" (`TODO.md:726`) e o `tasks/prd-agentes/7_task.md:109` com a frase antiga, que a 7.0 deve trocar quando entrar.

## infra-guardian · 2ª rodada · APROVADO · 2026-12-17 07:51:18 · `tasks/correcoes/2026-12-17-retomada-da-turmma-sem-aviso.md`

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
- Fica de pé a recomendação da 1ª rodada. O canal de "Como avisar as escolas" (`docs/runbook.md`) segue "a definir". Sem ele, a escola só fica sabendo que a Turmma suspendeu ou retomou uma função se abrir a tela. Já está registrado em `TODO.md:726`, que precisa ser fechado antes do piloto.

Conferi o diff desde a rodada aprovada (`07c7244b..143a3262`). Ele só troca a frase do selo e acrescenta dois testes de componente no front-end, que usam uma rede simulada (`fakeNetwork`) e não chamam nenhum provedor. Não há mudança em rota, fila, consulta, migration nem chamada de IA. Às 10h, com as sessenta turmas, a carga continua a mesma da rodada anterior. A frase antiga "este aviso sai" não aparece mais em `apps/`, `e2e/`, `docs/` nem na techspec. Os arquivos rastreados da árvore de trabalho batem com a árvore auditada.

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-17 07:51:27 · `tasks/correcoes/2026-12-17-retomada-da-turmma-sem-aviso.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum. A rodada só mudou a frase do selo, de "este aviso sai" para "este selo sai", em `textos-da-governanca.ts:204`, `docs/interface.md:2856`, `tasks/prd-agentes/techspec.md:109` e `e2e/agentes.spec.ts:282`. Também trouxe dois testes de componente novos em `Agentes.test.tsx:381-399`. O selo, em `Agentes.tsx:225-227`, mostra a origem (Turmma, nesta escola ou em todas), a data, o motivo pelo nome em português e a frase fixa. Não mostra dado de pessoa nem quem da Turmma fez a suspensão.

Fora da tabela de dados do docs/lgpd.md: nada. Não há campo, migration nem DTO novo.

Autorização por objeto: ok. Nenhuma rota nem contrato mudou. Os testes novos usam o `fakeNetwork` sobre as rotas que já existem (`/v1/governanca/funcoes` e `/retomar`).

Logs: limpos. Não há log novo.

Auditoria: presente. Nenhuma ação nova pede auditoria. A suspensão e a retomada pela coordenação continuam no caminho já auditado e não foram tocadas.

Envio externo: nenhum. Não há chamada de IA nem integração nova. A frase continua sem prometer aviso à escola, o que bate com o runbook ("Como avisar as escolas", a definir).

Seed/fixture: sintético. As fixtures dos testes (`DA_TURMMA_NA_ESCOLA`, `comOrigens`) só trazem função, data, motivo e origem, sem pessoa. As 8 fotos, nos dois tamanhos de tela e nas duas escolas, só mostram "Colégio sintético da vitrine cheia 2a443754 / vazia f09ceb7d" e "Coordenadora sintética 07df4d47 / 5da23327". Nenhum nome, matrícula ou conteúdo de aluno aparece em `/coordenacao/agentes`. Como as fotos avisam, o selo não aparece nelas. A forma dele é provada pelos testes de componente e pelo e2e, e eles também não exibem dado pessoal.

Conferências desta rodada:
- A troca de "aviso" por "selo", que eu tinha recomendado, foi feita no código, nos testes, no e2e, no `interface.md` e no `techspec.md`.
- O código no disco é o mesmo do commit `143a3262`. A única diferença é o arquivo da tarefa, que não está no git e por isso aparece fora da comparação.
- A minha recomendação da 1ª rodada está em "Recomendações sem aplicar" do arquivo da tarefa, ligada a `TODO.md:726`: a mensagem à coordenação, quando o canal existir, leva só função, data e motivo, sem dado de aluno.

Pergunta de fechamento: esta correção não muda o que o sistema guarda sobre um aluno nem para onde isso vai. O arquivo do titular e a lista de compartilhamento continuam como estavam.

Bloqueantes: nenhum.

Recomendações: nenhuma nova. A da 1ª rodada continua registrada em `TODO.md:726`.

Arquivos relevantes:
- apps/web/src/areas/coordenacao/governanca/textos-da-governanca.ts
- apps/web/src/areas/coordenacao/governanca/Agentes.tsx
- apps/web/src/areas/coordenacao/governanca/Agentes.test.tsx
- tasks/correcoes/2026-12-17-retomada-da-turmma-sem-aviso.md

## test-engineer · 2ª rodada · APROVADO · 2026-12-17 07:51:30 · `tasks/correcoes/2026-12-17-retomada-da-turmma-sem-aviso.md`

VEREDITO: APROVADO

Cenários exigidos:
1. O selo diz "só a Turmma retoma" e não promete aviso.
2. O anúncio da retomada da escola, quando a suspensão da Turmma continua.
3. A falha de "Gerar resumo" com a função suspensa.
4. O selo aparece só quando há suspensão da Turmma, testado nas quatro combinações de origem (nenhuma, só a da coordenação, só a da Turmma, as duas).
5. O selo sai da página quando a lista é lida de novo sem a suspensão da Turmma, e a suspensão da coordenação continua.
6. O e2e com o texto novo.
7. Isolamento e concorrência não se aplicam. A correção só muda texto e mostra na tela o que o contrato já traz. Não toca repository, rota nem escrita.

Cobertos:
- Rodei `Agentes.test.tsx` e `textos-da-governanca.test.ts`: 64 de 64 verdes.
- As duas correções que recomendei na 1ª rodada foram feitas:
  - `COMBINACOES` ganhou o campo `selo`, e o `it.each` novo "o selo da Turmma só com a suspensão dela…" (`Agentes.test.tsx:381`) cobre o caso "só a da coordenação" com `selo: false`.
  - O caso novo "a Turmma retoma…" (`Agentes.test.tsx:386`) confere que o selo começa presente, que some depois da segunda leitura e que `leituras === 2`. Também confere que "Suspensa nesta escola desde" continua na tela.
- O primeiro bloco de mutação foi atualizado para o texto novo e bate com a linha atual (`textos-da-governanca.ts:204`).
- Os dois blocos novos apontam para uma linha que existe (`Agentes.tsx:224`). O `--faltando` dá 0 linhas.
- Nesta rodada a única mudança em código de produção é a constante do texto. Não entrou condição nova sem bloco.
- Não sobrou "este aviso sai" em `apps`, `e2e`, `docs` nem `tasks/prd-agentes`.
- Não há `.skip`, teste comentado nem mock que esconda a regra. O mock da rede é coisa de fora, e o componente roda inteiro.

Bloqueantes: nenhum.

Recomendações:
1. O 7º bloco (`tasks/correcoes/2026-12-17-retomada-da-turmma-sem-aviso.md:137-145`) é igual ao 6º e não prova o que a descrição dele diz ("o selo de antes ficaria preso na tela"). O teste fica vermelho porque a suspensão da coordenação, que continua, passa a gerar um selo. Não é o selo velho que fica parado na tela. Um bloco que deixasse o selo velho na tela provaria a frase de fato, por exemplo guardando a primeira lista num `useState` ou ligando um `placeholderData` que segure a leitura anterior.
2. No teste "a Turmma retoma…" (`Agentes.test.tsx:390,395`), a nova leitura começa com um clique da coordenação em "Retomar", respondido com 404 (o `onError` relê a lista). A retomada da Turmma não passa por esse caminho. Fica mais fiel reler direto pelo `queryClient`, ou remontar a tela, sem a ação da coordenação no meio.
3. Os dois blocos novos e a tabela "Recomendações sem aplicar" estão depois da tabela de `## Revisões`, que é a seção do hook. O hook guarda o que vem depois da tabela, então hoje nada se perde. Ainda assim é melhor passar os blocos para `## Mutações`, junto dos outros cinco.
4. Na seção Correção do documento, a linha 45 ainda cita a frase com "este aviso sai desta página", corrigida só pelo item seguinte. Escrever a redação final direto nela evita uma leitura errada.

Não rodei o e2e (`e2e/agentes.spec.ts`): ele precisa do sistema de pé, e o portão já roda o e2e que cita um texto tirado de `apps/web/src`.

Arquivos: `apps/web/src/areas/coordenacao/governanca/Agentes.test.tsx`, `apps/web/src/areas/coordenacao/governanca/Agentes.tsx`, `apps/web/src/areas/coordenacao/governanca/textos-da-governanca.ts`, `tasks/correcoes/2026-12-17-retomada-da-turmma-sem-aviso.md`

## revisor-geral · 2ª rodada · REPROVADO · 2026-12-17 07:51:58 · `tasks/correcoes/2026-12-17-retomada-da-turmma-sem-aviso.md`

VEREDITO: REPROVADO
Escopo: respeitado
Aderência à Tech Spec: ok. A frase "este selo sai desta página" está igual no código (`textos-da-governanca.ts:204`), nos testes, no e2e, em `docs/interface.md:2856` e em `techspec.md:109`. Fora do documento da correção, a frase antiga não aparece mais.
Portão local: carimbo válido (typecheck, lint, segredo, dependências, unidade e alvo). O `--faltando` dá 0 linhas, e o leitor de mutações (`mutacoes.ts:77`, regex sobre o arquivo inteiro) encontra os 7 blocos.

Bloqueantes:

1. **O que vem depois de "Revisões" já foi parar dentro da tabela de rodadas, e uma edição futura pode apagar parte do documento.**
   - **Onde:** `tasks/correcoes/2026-12-17-retomada-da-turmma-sem-aviso.md:127-158`.
   - **O que está errado:** os dois blocos ```mutacao (127-145) e a seção "## Recomendações sem aplicar" (147-154) ficaram depois de "## Revisões" (111). `linhasDaTabelaDeRevisoes` (`tools/processo/documento-de-revisao.ts:139-143`) conta como tabela de rodadas toda linha que começa por `|` do título até o fim do arquivo. A pergunta da Mesa tem três respostas:
     - **A contagem de rodadas não muda.** `lerRevisoes` só conta linha que começa por `| AAAA-`, e as linhas das recomendações não começam assim. O `portao-local.ts revisores` continua coerente: lista os cinco revisores que precisam da 2ª rodada.
     - **O defeito já aconteceu, e é por isso que é bloqueante.**
       - O hook acrescenta a rodada no fim do arquivo (`acrescentarRevisao`, linha 289). As quatro rodadas 2 já registradas (linhas 155-158) caíram dentro da tabela "Recomendações sem aplicar", com as colunas dela.
       - A cópia em `.processo/revisoes/tasks__correcoes__2026-12-17-retomada-da-turmma-sem-aviso.md.txt` já guarda as 6 linhas da tabela de recomendações como se fossem da tabela de revisões.
     - **Uma edição futura apaga conteúdo.** Simulei com as funções do próprio hook (`/tmp/claude-1000/s/603704375322/scratchpad/revisor-geral-r2/sim.ts`). Basta editar com Edit uma célula da tabela de recomendações, por exemplo o Orquestrador "juntando ao item" do `TODO.md:726`. Depois disso, `restaurarRevisoesComTrava`, que roda no portão do commit, reescreve o arquivo:
       - `devolverRevisoesPerdidas` troca tudo o que há entre a primeira e a última linha `|` pela cópia;
       - os blocos de mutação caem de 7 para 5;
       - o título "## Recomendações sem aplicar" some.
     - **O gancho do `Write` passa a guardar uma tabela que não é dele.** Qualquer `Write` que mude uma linha de recomendação é recusado.
   - **Correção exigida:**
     - Com Edit, mova os dois blocos ```mutacao e as frases que os introduzem para "## Mutações". Mova a seção "## Recomendações sem aplicar" inteira para antes de "## Revisões".
     - Junte as quatro rodadas 2 (155-158) às rodadas 1, logo abaixo do cabeçalho da tabela de Revisões, na mesma ordem.
     - Tire da cópia em `.processo/revisoes/…txt` as 6 linhas da tabela de recomendações. Sem isso, o portão do commit as devolve para dentro de "Revisões".
     - Confira o resultado de duas formas:
       - `linhasDaTabelaDeRevisoes` deve devolver só o cabeçalho, o separador e as rodadas;
       - `restaurarRevisoes` deve devolver 0 linhas.

Recomendações:
- **O item da "Correção" ainda mostra a frase antiga.** Em `tasks/correcoes/2026-12-17-retomada-da-turmma-sem-aviso.md:45`, o valor citado de `SO_A_TURMMA_RETOMA` ainda é "este aviso sai…". A linha 48 explica a troca, mas quem lê só o item 45 fica com o texto errado. Atualize a citação.
- **O nome do teste não bate com o que ele faz.** O teste novo "a Turmma retoma…" (`Agentes.test.tsx:386-399`) usa o clique em "Retomar" da coordenação, respondido com 404 (`FORA`), só para provocar a nova leitura da lista. Ele prova o que diz, mas o nome sugere uma ação da Turmma que a tela não tem. Diga no nome, ou num comentário, que o 404 serve só para a lista ser lida de novo.
- **Para o `tools/processo`, fora desta correção:** hoje só um comentário avisa que "Revisões" tem de ser a última seção do documento. Um teste ou uma recusa no `registrar` pegaria seção ou tabela depois dela.

As fotos não mostram o selo, porque nenhuma das duas escolas da vitrine tem suspensão da Turmma. Nos trechos que olhei, nada fora do pedido aparece.

## test-engineer · 3ª rodada · APROVADO · 2026-12-17 08:06:37 · `tasks/correcoes/2026-12-17-retomada-da-turmma-sem-aviso.md`

VEREDITO: APROVADO

**Cenários exigidos** (a correção só troca texto; não toca dado nem permissão novos):
- O selo diz que só a Turmma retoma e não promete aviso.
- As duas suspensões da Turmma, em todas as escolas e só nesta, aparecem cada uma com a data e o motivo dela.
- Quando a coordenação retoma a suspensão dela com a da Turmma ainda valendo, o anúncio diz que a função segue suspensa pela Turmma, sem prometer aviso.
- A falha de "Gerar resumo" com a função suspensa diz "que é quem a retoma", sem "avisa a escola".
- O selo só aparece com a suspensão da Turmma, nas quatro combinações de origem.
- Quando a lista é lida de novo sem a suspensão da Turmma, o selo sai e a suspensão da coordenação continua.
- Isolamento e permissão não se aplicam: a tela não muda de endpoint nem de escopo.

**Cobertos:** os mesmos da 2ª rodada, sem mudança de comportamento. Nesta rodada conferi três coisas:
- **Teste renomeado:** `apps/web/src/areas/coordenacao/governanca/Agentes.test.tsx:386`, "a lista lida de novo sem a suspensão da Turmma tira o selo da página, e a suspensão da coordenação segue". O nome agora diz o que o teste faz.
- **Comentário da linha 390:** explica certo o papel do 404 do "Retomar". Ele só provoca a nova leitura da lista; a tela não tem ação de retomada da Turmma.
- **Nome citado no 7º bloco:** é igual ao nome do teste (documento, linha 125). Rodei o teste sozinho com esse filtro: um caso casou e passou.
- **Recomendação 1 da 2ª rodada (a que fiquei de conferir):** está atendida. A descrição do 7º bloco (linha 121 do documento) diz agora: "O vermelho vem do selo que a mutação cria a partir da suspensão da coordenação, e não de um selo velho parado na tela".
  - Com a mutação, a suspensão da coordenação existe nas duas leituras. O selo continua na tela, e o `waitFor(...toBeNull())` da linha 397 falha.
  - Isso é o que a frase descreve. A descrição já não promete o "selo velho preso na tela".
- **Reorganização do documento:** está como pedido.
  - Os sete blocos de mutação estão todos em "## Mutações".
  - "Recomendações sem aplicar" vem antes de "## Revisões", e "## Revisões" é a última seção.
  - Na "Correção", a frase citada é a final ("este selo sai desta página quando ela retomar").

**Bloqueantes:** nenhum.

**Recomendações:**
1. O 6º e o 7º blocos continuam com a mesma mutação; muda só o teste citado. A releitura da lista depois do 404 já vem da 5.0, não é cláusula nova desta correção, e por isso não bloqueia. Se a Operação um dia quiser provar que a tela relê a lista, a mutação seria tirar a invalidação depois do 404. O `expect(leituras).toBe(2)` da linha 398 já cobra isso.
2. `git diff 3d42c95c -- .` mostra o documento da correção como apagado. É porque ele está não rastreado na árvore e existia no commit de referência. Não é um problema da tarefa, só o Orquestrador precisa saber ao montar o commit: o documento tem de entrar junto.

Arquivos:
- apps/web/src/areas/coordenacao/governanca/Agentes.test.tsx
- tasks/correcoes/2026-12-17-retomada-da-turmma-sem-aviso.md

## revisor-geral · 3ª rodada · APROVADO · 2026-12-17 08:06:48 · `tasks/correcoes/2026-12-17-retomada-da-turmma-sem-aviso.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (`portão local válido para o código atual (typecheck, lint, segredo, dependencias, unidade, alvo)`)
Bloqueantes: nenhum

**A correção exigida na 2ª rodada foi feita.** Conferi no documento da tarefa (`tasks/correcoes/2026-12-17-retomada-da-turmma-sem-aviso.md`):
- Os blocos 6 e 7 de ```mutacao e as frases que os introduzem estão em "## Mutações", nas linhas 111 a 129.
- A seção "## Recomendações sem aplicar" vem antes de "## Revisões", nas linhas 131 a 142.
- "## Revisões" é a última seção. As rodadas 1 e 2 estão juntas, logo abaixo do cabeçalho e na ordem certa, nas linhas 150 a 165.
- A cópia do hook (`.processo/revisoes/tasks__correcoes__2026-12-17-retomada-da-turmma-sem-aviso.md.txt`) tem só o cabeçalho, o separador e as 14 rodadas. As 6 linhas da tabela de recomendações saíram dela.

**As duas conferências deram o esperado.** A sonda (`/tmp/claude-1000/s/603704375322/scratchpad/revisor-geral-r3/sonda.ts`) não grava nada no disco: ela chama `devolverRevisoesPerdidas`, que é a parte de `restaurarRevisoes` que não escreve.
- `linhasDaTabelaDeRevisoes` devolve 16 linhas: o cabeçalho, o separador e as 14 rodadas, sem nenhuma outra linha que comece por `|`.
- O que seria devolvido a partir da cópia dá 0 linhas, então o portão do commit não vai devolver nada para dentro de "Revisões".
- `mutacoes.ts --faltando` diz que nenhuma linha nova de produção com condição fica sem bloco.

**As duas recomendações da rodada anterior também foram aplicadas.**
- Em "## Correção", a frase agora diz "este selo".
- O teste foi renomeado em `apps/web/src/areas/coordenacao/governanca/Agentes.test.tsx:386` e ganhou um comentário sobre o 404. O comentário está certo: `FORA`, na linha 43, é mesmo um 404 `NAO_ENCONTRADO`.
- Nenhum arquivo cita mais o nome antigo do teste, tirando os de `achados/`, que são registro.
- A descrição do 7º bloco de mutação agora diz o que a mutação de fato prova, que era o ponto do `test-engineer` na 2ª rodada.

O código de produção e a tela não mudaram desde a 2ª rodada, então as fotos dela continuam valendo. Não reauditei o que não mudou.

Recomendações:
- A da 2ª rodada continua de pé e já está na tabela, com destino na retro: um teste ou uma recusa no `registrar` de `tools/processo` que pegue seção ou tabela depois de "Revisões". Hoje só o comentário em `tools/processo/documento-de-revisao.ts:137` avisa disso.
