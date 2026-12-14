# Achados das revisões — `tasks/correcoes/2026-12-13-meus-dados-celular-fica-no-eu.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-14 00:15:12 · `tasks/correcoes/2026-12-13-meus-dados-celular-fica-no-eu.md`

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

Esta correção mexe só no layout de uma tela. Ela não cria endpoint, query, job, chamada de modelo nem migration, e não guarda estado novo no servidor. A tela Eu continua fazendo as mesmas requisições de antes. O carregando da turma apenas mudou de lugar: saiu do miolo e foi para a linha embaixo do título. Por isso, às 10h com sessenta turmas, o servidor recebe a mesma carga que já recebia. O teste novo em `e2e/aluno-eu.spec.ts` segura `/v1/minha-turma` com `page.route` e não chama provedor de IA, pago ou não.

Recomendações:
- Fazer a tela de Eu dar um sinal estável de "terminei de carregar", um atributo no DOM que o teste possa esperar. Hoje `tocarEmPrivacidade`, em `e2e/meus-dados.spec.ts`, espera não haver nenhum texto começando por "Carregando". Se um carregando futuro tiver outro texto, a espera não o pega e o toque volta a cair na linha errada.
- O item que ficou de fora no `TODO.md` também afeta o aluno no celular quando a rede está lenta: "Como estou indo", "Conta da escola" e o erro da turma ainda empurram as linhas da conta para baixo enquanto chegam. Quando ele for resolvido, o caso de rede lenta deve entrar no teste de carga da tela do aluno, não ficar só no e2e.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-14 00:15:32 · `tasks/correcoes/2026-12-13-meus-dados-celular-fica-no-eu.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta correção. O diff só mexe em layout da tela Eu do aluno, no tipo de `descricao` da `Page`, em e2e e em docs. Todos com autor humano? sim, porque nenhum caminho foi criado ou alterado.

Decisão autônoma sobre aluno: ausente.

Aprovação registrada: ok. Nenhuma saída de IA nova chega ao aluno. "Como estou indo" (`apps/web/src/areas/aluno/ComoEstouIndo.tsx`) não mudou. Ele mostra só a correção já aprovada pelo professor, com "N de M certas" e as habilidades a rever. Nas fotos `.processo/vitrine/aluno--aluno-eu--computador.png` e `aluno--aluno-eu--celular.png` aparecem só listas objetivas, sem nota, conceito ou sugestão de nota em discursiva ou redação (D55). Na escola vazia o texto é "Depois que quem dá a aula aprovar a primeira correção, ela aparece aqui", o que deixa claro que é um humano quem aprova.

Supervisão do tutor: ok, não foi tocada.

Autonomia declarada e visível: sim, não foi tocada.

O que conferi na regra 70 como chega à pessoa:
- **Sair sempre ao alcance (D59, item 4b):** as quatro linhas da conta continuam em todo estado, e o "Sair" não depende da leitura da turma. O diff tira o carregando do miolo, não as linhas (`apps/web/src/areas/aluno/Eu.tsx:99-121`). O "Sair" segue no topo no celular e na lateral no computador, nas quatro fotos.
- **A correção ajuda o aluno a sair:** o salto de layout fazia um toque no celular cair na linha vizinha, e o próprio relato aponta "Rever a introdução" como vizinha do "Sair". A correção deixa o caminho de saída mais confiável, não mais difícil.
- **Sem vigilância (item 7):** a tela não ganha medição, inferência nem nada sobre comportamento. O `role="status"` só anuncia o carregamento.

Bloqueantes: nenhum.

Recomendações:
- Na foto `.processo/vitrine/vazia--aluno--aluno-eu--celular.png` a linha "Sair" do miolo fica parcialmente coberta pela barra de navegação de baixo no primeiro quadro. Ela continua alcançável rolando a tela, e o "SAIR" do topo está visível, então não viola a D59. Fica para o `frontend-reviewer` decidir se o miolo precisa de folga inferior igual à altura da barra.
- O que ficou de fora e foi registrado no `TODO.md`: as linhas da conta ainda descem enquanto "Como estou indo" carrega, e isso também pode desviar um toque perto do "Sair". Quando o Joaquim decidir a ordem da tela, vale incluir o "Sair" no teste de posição estável, além de "Privacidade".

## revisor-geral · 1ª rodada · APROVADO · 2026-12-14 00:15:35 · `tasks/correcoes/2026-12-13-meus-dados-celular-fica-no-eu.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido

Bloqueantes: nenhum

**Escopo e Tech Spec:** a correção fez o que o documento promete, e nada além. O "Carregando a sua turma…" saiu do miolo e foi para a linha de apoio do título, com `role="status"`, e ocupa duas linhas abaixo de 768 px. Os toques em "Privacidade" do `meus-dados.spec.ts` esperam a tela assentar. O que ficou de fora está no `TODO.md` com dono e momento. A `techspec.md` das telas do aluno e a `docs/interface.md` (a linha de Eu na 10.2 e a seção de Eu) dizem onde o carregando fica. Não há divergência guardada só no documento da correção.

**Fotos:** nas quatro, a linha de apoio mostra turma, série e escola, e não há cartão de carregando nem região de status sobrando. As linhas da conta aparecem nos dois estados, a escola cheia e a vazia. Não há nada na tela que a tarefa não pediu.

**Regras 00, 40 e 60:** nada a apontar. O teste de unidade novo (`Eu.test.tsx:129`) e o e2e que mede o `y` de "Privacidade" provam o que a correção muda. O vocabulário segue o glossário.

Recomendações:
- `apps/web/src/components/ui/Page.tsx:27`: o comentário de `descricao` ainda diz "Sem texto (`undefined`)… a turma ainda não lida não tem série". Isso não vale mais: agora a prop aceita um elemento, e a turma não lida mostra o carregando na própria linha. Convém reescrever o comentário para o tipo `ReactNode`. Vale também anotar que `null` desenha um `<p>` vazio, porque a checagem é só `!== undefined`.
- `apps/web/src/areas/aluno/Eu.tsx:117`: o `max-md:min-h-[2lh]` resolve o caso em que a turma ocupa até duas linhas a 360 px. Com nome de escola longo, o texto passa de duas linhas e a lista ainda desce, menos que antes. Vale uma linha no item do `TODO.md` que já trata das linhas que descem.
- Foto `.processo/vitrine/aluno--aluno-eu--computador.png`: a 1366 × 768, a tela da escola cheia rola 848 px, com "Conta da escola" à vista, e a Tech Spec diz que Eu cabe em 1366 × 768 com duas tarefas corrigidas. A altura final no computador é a mesma de antes, já que o `min-h` só vale abaixo de 768 px. Então isso não é desta correção, mas vale conferir se o RF20 considera a "Conta da escola" (15.0).

Arquivos:
- tasks/correcoes/2026-12-13-meus-dados-celular-fica-no-eu.md
- apps/web/src/areas/aluno/Eu.tsx
- apps/web/src/components/ui/Page.tsx
- e2e/aluno-eu.spec.ts
- e2e/meus-dados.spec.ts

## frontend-reviewer · 1ª rodada · AJUSTES NECESSÁRIOS · 2026-12-14 00:16:16 · `tasks/correcoes/2026-12-13-meus-dados-celular-fica-no-eu.md`

VEREDITO: AJUSTES NECESSÁRIOS

O salto que abria "Ajustes" foi corrigido como descrito. O bloqueante é a altura de `/aluno/eu` no computador, que este diff não causou.

Tela vista: sim (4 fotos lidas, cheia e vazia, a 1366 e a 360 px)

Estados: ok. Vazio e com dado foram vistos nas fotos. Carregando e erro foram conferidos só pelo código e pelo e2e. O carregando passou para a linha de apoio, como o `docs/interface.md` e a techspec agora registram.

Acessibilidade: ok. O `role="status"` só existe enquanto carrega. As linhas da conta têm 66 px e o botão da conta da escola cerca de 46 px. Não vi problema de contraste nem texto cortado no conteúdo da tela.

Chromebook fraco: ok. Não há pedido novo, animação nem lista nova.

Celular: ok a 360 px, sem rolagem horizontal nem texto cortado. A barra inferior no meio da foto cheia é efeito da captura de página inteira com barra fixa.

Ação oficial protegida: sim (a tela não tem ação oficial)

Bloqueantes:

1. **RF20: `/aluno/eu` não cabe em 1366 × 768 com a escola cheia (848 px).**
   - **Foto:** `.processo/vitrine/aluno--aluno-eu--computador.png`. A linha "Rever a introdução / Sair" fica quase toda abaixo da dobra. O "Sair" da lateral continua à vista.
   - **Onde:** `apps/web/src/areas/aluno/ContaDaEscola.tsx:93`, renderizado em `apps/web/src/areas/aluno/Eu.tsx:129`. O cartão empilha título, frase e botão, e toma cerca de 150 px mais 16 de espaço quando a escola liberou um provedor.
   - **Por que o teste passa:** `e2e/aluno-eu.spec.ts:259` monta a escola sem provedor.
   - **Origem:** é anterior a esta tarefa. A partir de 768 px a tela carregada não muda com o diff. Os 848 px já estavam adiados no `TODO.md:5280` (04/12).
   - **Contradição:** `Eu.tsx:84` e `docs/interface.md:2725` seguem dizendo que a tela cabe.
   - **Correção exigida:** fazer a tela caber com provedor liberado e duas tarefas corrigidas, e acrescentar esse caso ao e2e da linha 259. Pela minha estimativa, só deitar o cartão (texto à esquerda, botão à direita a partir de 1024 px) economiza uns 68 px e não basta, porque faltam 80.
   - **Alternativa de desenho:** transformar "Ligar a conta da escola" em linha da grade da conta resolveria com folga (cerca de 750 px). Isso muda o que o `docs/interface.md` descreve, e os avisos de retorno da ligação precisariam de lugar.
   - **Outra saída:** o Joaquim restringe o RF20 para a escola com provedor, e isso fica registrado no PRD e no `docs/interface.md`. A decisão é dele, não do implementador.

Recomendações:
- **A linha de apoio pode passar de duas linhas.** `apps/web/src/areas/aluno/Eu.tsx:117` reserva duas linhas abaixo de 768 px. Um nome de escola longo pode ocupar três a 360 px, ou duas num computador ou tablet estreito. As linhas da conta então descem cerca de 20 px quando a turma chega. É um salto para baixo e menor que o corrigido. O texto do `docs/interface.md` promete mais do que isso garante.
- **Ordem da tela no item novo do `TODO.md`.** Ele cita o mockup 2.5 como impedimento para mudar a ordem. Desde a D80 revista o mockup é só referência, então vale o `docs/interface.md`.

## test-engineer · 1ª rodada · APROVADO · 2026-12-14 00:16:24 · `tasks/correcoes/2026-12-13-meus-dados-celular-fica-no-eu.md`

VEREDITO: APROVADO

**Cenários exigidos:**
- **Caminho feliz:** a turma chega depois de "Como estou indo" já ter respondido, e as linhas da conta ficam no mesmo lugar, no `chromebook` e no `celular`.
- **Borda: erro de rede na turma.** Aparece o alerta com "Tentar de novo", e a linha de apoio some.
- **Borda: aluno sem turma no ano letivo (virada do ano).** O texto dele aparece no miolo, e o carregando não fica no cabeçalho.
- **Borda: turma, série e escola com nome longo.** A 360 px isso quebra em mais de duas linhas.
- **Corrida entre o toque e a resposta de `/v1/minha-turma`.** É a concorrência do caso, e precisa ser provada de forma determinística, não com a máquina sob carga.
- **Permissão e isolamento:** não se aplicam. Não muda endpoint, consulta nem dado, e a tela só lê `/v1/minha-turma` do próprio aluno.

**Cobertos:**
- **Caminho feliz e corrida:** `e2e/aluno-eu.spec.ts:39`. O teste segura `/v1/minha-turma` com `page.route` e uma promessa, espera "Nada corrigido ainda", mede o `y` de "Privacidade", solta a resposta, espera a turma no `header` e o carregando sumir, e exige o mesmo `y`. É determinístico e não depende de prazo nem de carga.
- **Sem a correção o teste falha:** o documento registra o vermelho (`310` contra `238` no `chromebook`, `382` contra `320` no `celular`). As mutações 1 e 2 tiram a altura mínima e põem um bloco de carregando no miolo.
- **A região de status não sobra depois que a turma chega:** `Eu.test.tsx:129`, provada pela mutação 6.
- **Texto do carregando:** coberto por `Eu.test.tsx:103`, provado pela mutação 7.
- **Erro e sem turma:** `Eu.test.tsx:153` e `Eu.test.tsx:168`, com as mutações 3, 4 e 5. Cada cláusula nova de `Eu.tsx` tem o seu bloco; o `--faltando` do documento dá 0 linhas.
- **Comparação com o diff:** `Page.tsx` só mudou o tipo, que o `tsc` cobre. Há um teste nomeado por linha da seção Correção. Não há `.skip`, mock que esconda a regra nem IA envolvida.
- **Rodada local:** rodei `npx vitest run apps/web/src/areas/aluno/Eu.test.tsx` e os 20 testes passaram.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **`e2e/aluno-eu.spec.ts:39`, nome longo não testado.** O teste só usa a turma do seed, que quebra em exatamente duas linhas a 360 px. Com um nome de escola real longo ("Escola Municipal de Ensino Fundamental Professora …"), a linha passa de `2lh` e a lista ainda sobe cerca de uma linha. No computador, onde a linha mínima é de uma linha, o mesmo vale. Um salto de uma linha fica dentro dos 66 px da linha mirada se o toque for no centro, por isso não bloqueia. Mesmo assim, vale um caso com nome longo, ou registrar o limite em "Fica de fora".
2. **`Eu.test.tsx:168`, a mutação 5 fica vermelha pelo caminho torto.** Sem `if (minhaTurma.isError) return undefined`, a tela quebra ao ler `data.turma` quando `data` é `undefined`. O teste falha pelo erro de render, não por uma asserção sobre a linha de apoio no estado de erro. Basta uma asserção direta: no erro, o `header` não tem a linha de apoio.
3. **`Eu.test.tsx:103`, o lugar do carregando só é provado no e2e.** O teste de unidade confere o texto, mas não onde ele está. Uma asserção barata no jsdom ajudaria: o status "Carregando a sua turma…" fica dentro do `header` e fora da `section` "Eu". A mutação 2 ficaria vermelha também na unidade, e não só no e2e.
4. **`e2e/meus-dados.spec.ts:110`, `tocarEmPrivacidade` não é um sinal estável.** O helper espera sumir todo texto que começa com "Carregando". Isso funciona porque a linha "Privacidade" e os carregandos aparecem juntos no primeiro render, mas esconde neste spec o salto que sobra ("Como estou indo" ainda desce as linhas). O salto está registrado no `TODO.md`. Concordo com o `infra-guardian`: um atributo no DOM dizendo que a tela terminou de carregar daria ao teste algo estável para esperar.

Arquivos:
- `e2e/aluno-eu.spec.ts`
- `apps/web/src/areas/aluno/Eu.test.tsx`
- `apps/web/src/areas/aluno/Eu.tsx`
- `e2e/meus-dados.spec.ts`
- `tasks/correcoes/2026-12-13-meus-dados-celular-fica-no-eu.md`

## infra-guardian · 2ª rodada · APROVADO · 2026-12-14 00:48:10 · `tasks/correcoes/2026-12-13-meus-dados-celular-fica-no-eu.md`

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
- Os dois pontos que ficaram para depois já estão no `TODO.md`, com dono e momento. O primeiro: as linhas da conta de Eu ainda descem em rede lenta ou quando a turma ocupa mais de duas linhas. Quando isso for resolvido, o caso de rede lenta entra no cenário de carga da tela do aluno, como o próprio TODO pede. O segundo: com descrições longas da BNCC, Eu fica sem folga em 1366 × 768. Nenhum dos dois vai além da tela nem do servidor.

O diff da rodada 2 (`.processo/ordens/2026-12-13-meus-dados-celular-fica-no-eu-r2.diff`) mexe só em layout do frontend, em testes e em documentos:
- `apps/web/src/areas/aluno/ContaDaEscola.tsx`: só classes de grade a partir de 1024 px.
- `apps/web/src/components/ui/Page.tsx`: só o comentário de `descricao`.
- `apps/web/src/areas/aluno/Eu.test.tsx` e `e2e/aluno-eu.spec.ts`: testes novos.

Não há endpoint, query, job, chamada de modelo nem migration novos. O e2e novo usa `liberarProvedorDaEscola`, que é seed sintético em `e2e/support/seed.ts:323`, e responde a rota da memória com `page.route`, sem chamar provedor pago. A rodada 1 não exigiu correções, então não havia nenhuma a conferir.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-14 00:48:35 · `tasks/correcoes/2026-12-13-meus-dados-celular-fica-no-eu.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta rodada. O diff só muda classes de layout em `ContaDaEscola.tsx`, um comentário em `Page.tsx` e em `Eu.tsx`, testes de tela e textos em `docs/interface.md`, `TODO.md` e no registro da correção. Nenhum caminho novo grava `Nota`. Todos com autor humano? sim, nada mudou.
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok. "Como estou indo" só mostra a correção de objetiva depois que o professor aprova. Nas fotos da escola vazia aparece "Nada corrigido ainda / Depois que quem dá a aula aprovar a primeira correção, ela aparece aqui." (`vazia--aluno--aluno-eu--computador.png`, `vazia--aluno--aluno-eu--celular.png`). O e2e novo usa `resultadoAprovado`.
Supervisão do tutor: ok. O diff não toca no tutor.
Autonomia declarada e visível: sim. O diff não toca em governança nem na autonomia dos agentes.

Bloqueantes: nenhum.

O que conferi no diff e nas fotos:
- **Correções exigidas da rodada 1:** nenhuma, então não havia nada a cobrar.
- **Nota em discursiva e redação (D55):** as quatro fotos de `/aluno/eu` mostram só "X de 4 certas" de listas objetivas já aprovadas, e "Para rever" com o código e a descrição da habilidade BNCC. Nenhuma nota, conceito ou sugestão de nota aparece em discursiva ou redação. Nenhuma saída de IA sem aprovação chega ao aluno nessa tela.
- **Sair e revogar (D59, item 4b):** "Sair" aparece na linha da conta e também no topo do celular. No computador, ele continua visível na mesma tela, sem rolar, nas duas escolas. Na foto `vazia--aluno--aluno-eu--celular.png` a linha "Sair" fica sob a barra de baixo, mas o botão "SAIR" do topo continua lá e a página rola. O cartão "Conta da escola" deitado não alonga o caminho de recusar: é só um botão secundário, que o aluno pode ignorar.
- **Supervisão não é vigilância (itens 7 e 9):** nada novo mede tempo, navegação ou emoção do aluno. Nada da tela toca em indicador de professor.
- **Proteção da regra contra vigilância:** a sugestão no `TODO.md` de um atributo no DOM que diga quando Eu terminou de carregar existe só para o e2e. Ela não mede o aluno e fica fora do escopo da regra 70.

Recomendações:
- O cartão "Conta da escola" e "Como estou indo" ficam próximos e com o mesmo peso visual. "Como estou indo" mostra correção aprovada, e não saída de IA crua, mas se a tela um dia mostrar devolutiva do Tutor ou do Assistente ao aluno, o selo de IA (D58) tem de vir junto. Nada a corrigir agora.

Arquivos auditados:
- .processo/ordens/2026-12-13-meus-dados-celular-fica-no-eu-r2.diff
- tasks/correcoes/2026-12-13-meus-dados-celular-fica-no-eu.md
- apps/web/src/areas/aluno/ContaDaEscola.tsx
- apps/web/src/areas/aluno/Eu.tsx
- .processo/vitrine/ (as quatro fotos de `/aluno/eu`)

## test-engineer · 2ª rodada · APROVADO · 2026-12-14 00:48:51 · `tasks/correcoes/2026-12-13-meus-dados-celular-fica-no-eu.md`

VEREDITO: APROVADO

**Cenários exigidos:**
- Caminho feliz: com a escola tendo liberado um provedor de conta, a página Eu cabe em 1366 × 768 com duas tarefas corrigidas, e o cartão "Conta da escola" fica com o botão ao lado do texto a partir de 1024 px.
- Borda 1: a 360 px o cartão continua com o botão embaixo do texto e a página não rola para o lado.
- Borda 2: no erro de rede da turma, o cabeçalho fica sem a linha de apoio (item 5 da ordem r1).
- Borda 3: enquanto carrega, o "Carregando a sua turma…" fica dentro do `header` e fora da região "Eu" (item 6 da ordem r1).
- Borda 4: o nome de escola longo, que passa de duas linhas, ficou registrado como limite.
- Permissão e isolamento: não se aplicam. O diff mexe só no desenho da tela, sem dado nem rota nova.

**Cobertos:**
- `e2e/aluno-eu.spec.ts:259`, o caso `com a "Conta da escola", o cartão dela fica deitado na janela larga...`. Ele usa um provedor liberado e duas tarefas corrigidas.
  - No computador, exige o botão à direita da frase, o cartão com até 100 px (antes eram 166) e a conferência da janela do Chromebook: `scrollHeight` até 768, "Sair" à vista e grade 2 × 2.
  - No celular, exige o botão abaixo da frase e a página sem rolar para o lado.
- O bloco de mutação novo de `ContaDaEscola.tsx` falha pelo motivo certo. Sem `lg:col-start-2`, a grade põe a frase na coluna 2 e o botão na coluna 1, e o teste falha justo em `toBeGreaterThan(frase.x + frase.width - 1)`.
- `apps/web/src/areas/aluno/Eu.test.tsx:182` cobre o item 5. A asserção não passa sem querer: se o `header` não existisse, `?.querySelector` daria `undefined` e `toBeNull()` falharia. A mutação 5 agora declara `falha: querySelector('p')).toBeNull()`, então fica vermelha pela asserção, e não mais pelo erro de render.
- `Eu.test.tsx:111-114` cobre o item 6. `Page.tsx:79-87` confirma que a linha de apoio fica dentro do `header`.
- Itens 2, 3 e 4 (texto): o comentário de `descricao` foi reescrito, o limite de mais de duas linhas está no `TODO.md`, no `docs/interface.md` e em "Fica de fora", e a citação ao mockup saiu.
- `npx vitest run apps/web/src/areas/aluno/Eu.test.tsx`: 20 de 20 passaram.
- Nenhum `.skip`, nenhum mock que esconda a regra, e nada de IA no caminho.
- A foto `.processo/vitrine/aluno--aluno-eu--computador.png` mostra a página inteira dentro de 768 px, inclusive com o aviso de retorno da ligação (a terceira linha do cartão, coberta pelo `row-span-3`).

**Bloqueantes:** nenhum.

**Recomendações:**
1. Nenhum bloco de "Mutações" cita a asserção nova da unidade (`Eu.test.tsx:113-114`). A mutação 2 (`<p className="p-4">Aguarde</p>` no miolo) só cita o e2e, e o RF17 não exige mais. Dava para acrescentar uma mutação que leve o "Carregando a sua turma…" para o miolo, citando o caso "carregando" da unidade. Assim fica provado que a asserção pega a regressão sem depender do e2e.
2. O caso novo prova o RF20 com descrições curtas, e a folga com as descrições longas da BNCC é de poucos pixels. O limite já está no `TODO.md`, e convém tratá-lo junto com o item das linhas que descem, para não ficar esquecido.
3. No projeto celular, a asserção `botao.y > frase.y` também passaria antes do diff. Ela protege o desenho do celular, não prova a correção. É aceitável, porque quem prova a correção é o ramo do computador.

## revisor-geral · 2ª rodada · REPROVADO · 2026-12-14 00:48:52 · `tasks/correcoes/2026-12-13-meus-dados-celular-fica-no-eu.md`

VEREDITO: REPROVADO
Escopo: respeitado
Aderência à Tech Spec: ok. A ordem r1 pediu o cartão deitado. A mudança está registrada no `docs/interface.md` ("Conta da escola em Eu"), no documento da correção e no `TODO.md`. A `techspec.md` das telas do aluno diz onde fica o carregando.
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)

Bloqueantes:
- `apps/web/src/areas/aluno/ContaDaEscola.tsx:94` e `:104-105`: a grade nova quebra o estado "Conta da escola ligada" a partir de 1024 px.
  - **Por quê:** só o bloco dos botões tem posição fixa (`lg:col-start-2 lg:row-span-3 lg:row-start-1`). O título, a frase e o aviso são colocados pela grade, em ordem, na primeira célula livre.
  - **Com botão:** ele ocupa a coluna 2 e os três textos descem pela coluna 1. É o que as fotos mostram.
  - **Sem botão:** com `resultado === 'ligada'`, a linha 104 tira o `<div>`. A coluna 2 fica livre e a frase "Ligue a conta da escola e entre por ela, sem digitar a matrícula." vai para a célula ao lado do título, na coluna `auto`. O status "Conta da escola ligada" cai na linha de baixo, à esquerda.
  - **Consequência:** é o estado de sucesso da ligação, e o diff trouxe o defeito. Nenhuma foto nem teste cobre esse estado: a vitrine mostra só o `conflito` na escola cheia e o sem resultado na vazia, e o caso novo de `e2e/aluno-eu.spec.ts` não passa por "ligada".
  - **Correção exigida:** prender os textos à coluna 1 a partir de 1024 px. Pode ser `lg:col-start-1` no `h2`, na frase e no aviso, ou os três num único bloco de texto na coluna 1.
  - **Asserção exigida:** no caso "a volta do provedor: 'Conta da escola ligada'…" (`e2e/conta-da-escola-no-eu.spec.ts:117`), com largura de 1024 px ou mais, conferir que a frase fica abaixo do título e não ao lado. Isso deixa uma mutação que tire o `col-start-1` vermelha. Registrar o bloco em "Mutações".

Recomendações:
- `ContaDaEscola.tsx:93`: o comentário diz que "com dois provedores os botões quebram em duas linhas". Isso depende da largura dos rótulos e não está provado em caso nenhum. Prove num caso com os dois provedores ou tire a afirmação.
- `Eu.test.tsx:182`: `closest('header')?.querySelector('p')` também passa se o `header` não existir (`undefined`, e não `null`). `expect(...).toBeNull()` reprova `undefined`, então hoje funciona por acaso. Afirmar antes que o `header` existe deixa a intenção explícita.
- As fotos confirmam o RF20 com o provedor. Na escola cheia a 1366 × 768 a página termina em cerca de 751 px, com folga de uns 17 px. O limite com descrição longa já está no `TODO.md`. Não há outra observação sobre a tela.

## frontend-reviewer · 2ª rodada · AJUSTES NECESSÁRIOS · 2026-12-14 00:49:11 · `tasks/correcoes/2026-12-13-meus-dados-celular-fica-no-eu.md`

VEREDITO: AJUSTES NECESSÁRIOS

Tela vista: sim. Li 6 fotos: as 4 do prompt (cheia e vazia, 1366 e 360 px) e 2 que tirei dos retornos da ligação (`?ligacao=ligada` e `?ligacao=conflito`, no computador). Depois refiz a foto padrão de `/aluno/eu` na vitrine.

Estados: ok. Carregando e erro conferidos pelo código.

Acessibilidade: não vi regressão. O título continua ligado à seção, o aviso mantém `status` ou `alert`, e a ordem de foco não muda.

Chromebook fraco: a mudança é só de CSS, sem custo de rede ou CPU. No estado padrão a página cabe em 1366 × 768 com a escola cheia e a vazia. O estado "ligada" está quebrado (bloqueante abaixo).

Celular: ok. Em 360 px não há rolagem horizontal, o cartão fica em pé e o botão tem 44 px. Nas fotos cheia e vazia, a barra inferior aparece no meio ou sobre o "Sair" por ser captura de página inteira, e a rolagem alcança tudo.

Ação oficial protegida: sim. A tela não tem ação oficial.

A correção exigida na rodada 1 foi feita para o estado padrão: o cartão deitou, a foto com a escola cheia e descrições longas mede 768, e o e2e com provedor foi acrescentado. O defeito abaixo nasceu dessa correção.

Bloqueantes:

1. **O estado "Conta da escola ligada" fica embaralhado a partir de 1024 px.**
   - **Onde:** `apps/web/src/areas/aluno/ContaDaEscola.tsx:94` (a grade) e `:104-105` (o bloco dos botões).
   - **Foto:** `/tmp/claude-1000/s/896985668262/scratchpad/eu-ligada-computador.png`.
   - **O que se vê:** a frase "Ligue a conta da escola e entre por ela..." vai para a coluna da direita, ao lado do título. "Conta da escola ligada" fica sozinha embaixo, à esquerda. É a tela que o aluno recebe ao voltar do provedor com sucesso, e a página passa a medir 784 px.
   - **Causa:** só o bloco dos botões tem posição explícita na grade. Com `resultado === 'ligada'` ele não é renderizado, a coluna 2 fica livre e o posicionamento automático põe o `<p>` nela.
   - **Correção exigida:**
     - Prender título, frase e mensagem à coluna 1 (`lg:col-start-1` nos três, ou um `div` que os agrupe).
     - Acrescentar um e2e em 1366 com `?ligacao=ligada` que exija a mensagem e o título alinhados à esquerda, sem texto na coluna da direita. Nenhum caso atual mede o desenho desse estado.

Recomendações:

- **Frase no estado "ligada":** não mostrar "Ligue a conta da escola..." depois de ligada. O convite contradiz o aviso, e sem ele o cartão volta a ter duas linhas, o que deve devolver a página a 768 px.
- **Retorno com erro:** com `?ligacao=conflito` e as descrições longas da vitrine, a página mede 784 px. A grade 2 × 2 continua inteira à vista e só rola a margem de baixo. Por isso, e por ser um aviso passageiro, não bloqueio. Se quiser fechar o RF20 também aí, a mensagem pode ocupar o lugar da frase a partir de 1024 px. O e2e `conta-da-escola-no-eu.spec.ts:307` cobre esse estado só com descrições curtas.
- **Dois provedores:** não fotografei. Pela regra da grade, o `row-span-3` com a terceira linha vazia pode afastar o título da frase quando os dois botões empilham. Agrupar o texto num `div`, com o cartão em `flex-row`, resolve isso e o bloqueante juntos.

## revisor-geral · 3ª rodada · APROVADO · 2026-12-14 01:40:58 · `tasks/correcoes/2026-12-13-meus-dados-celular-fica-no-eu.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum

**A correção exigida na 2ª rodada foi feita.** Conferi as três partes.

- **Grade:** em `apps/web/src/areas/aluno/ContaDaEscola.tsx:96-106`, o título, a frase e o aviso estão agora num único `div`, que é o primeiro filho da grade. Os botões perderam a classe de posição e o `row-span-3`. No estado "ligada" a coluna da direita fica vazia e o texto não sai da coluna 1.
- **Foto do computador** (`.processo/ordens/2026-12-13-meus-dados-celular-fica-no-eu-r3-ligada-computador.png`): título, frase e "Conta da escola ligada" aparecem empilhados à esquerda. Com botão (`.processo/vitrine/aluno--aluno-eu--computador.png`), o cartão continua deitado, com o botão ao lado.
- **Foto do celular:** o estado "ligada" aparece empilhado e correto.
- **Asserção:** foi pedida em `e2e/conta-da-escola-no-eu.spec.ts:124-134`. Ela confere que a frase fica abaixo do título, que o aviso fica abaixo da frase e que os três têm o mesmo `x`. O `if` de largura deixa a asserção rodar no projeto `chromebook` (1366 px). Tirar o `div` põe a frase na coluna 2, ao lado do título, e o caso fica vermelho.
- **Mutação:** o bloco está registrado em "Mutações" do documento da tarefa.

O resto do diff está coerente com a ordem e não invade outra tarefa:
- `Eu.test.tsx` afirma que o cabeçalho existe antes de conferir que não tem linha de apoio.
- O `docs/interface.md` diz onde fica o aviso.
- O comentário do componente deixou de afirmar o comportamento com dois provedores, que nenhum teste prova.
- A mutação de `aluno-eu.spec.ts` foi atualizada para a estrutura nova.

**Recomendações:**
- **Estado "ligada" rola na foto:** a 1366 × 768, com as descrições longas da BNCC, `/aluno/eu?ligacao=ligada` mede 788 px. A causa é a linha a mais do aviso. É o mesmo limite que já está no `TODO.md` ("Eu com habilidades de descrição longa…"), mas a entrada só cita o `?ligacao=conflito` com 784 px.
  - Acrescentar à entrada o "ligada" com 788 px.
  - Ligar essa entrada à recomendação de tirar "Ligue a conta da escola…" depois de ligada: tirar essa frase resolve os dois.
- **Asserção nova só no computador:** ela só roda no projeto `chromebook`. No celular o estado empilhado vem do `flex-col` e nada o mede. Hoje está correto pela foto. Se a regressão preocupar, cabe uma asserção equivalente para 360 px.

## test-engineer · 3ª rodada · APROVADO · 2026-12-14 01:40:59 · `tasks/correcoes/2026-12-13-meus-dados-celular-fica-no-eu.md`

VEREDITO: APROVADO

Cenários exigidos (rodada 3, só o que mudou desde a 2ª):
- O estado "Conta da escola ligada" a partir de 1024 px, ou seja, sem botões: título, frase e aviso ficam uns embaixo dos outros, na mesma coluna. Era a regressão que a rodada 2 apontou.
- O cartão sem resultado continua deitado na janela larga, com o texto à esquerda e o botão à direita (RF20).
- O aviso só aparece quando há resultado (`resultado !== undefined`). Essas linhas mudaram de indentação e por isso pediram bloco de mutação novo.
- No erro da turma, o cabeçalho de Eu existe e não tem linha de apoio.

Cobertos:
- **Ligada na janela larga:** `e2e/conta-da-escola-no-eu.spec.ts:124-134`, no caso "a volta do provedor". A conta roda de verdade no projeto `chromebook` (1366 px, `playwright.config.ts:47`) e não roda no `celular`. Ela exige a frase abaixo do título, o aviso abaixo da frase e os dois alinhados ao título (diferença de menos de 1 px). O bloco que tira o `div` que embrulha o texto deixa o h2 e a frase como dois itens da grade. No "ligada" não há botões, então a frase cai na coluna 2, ao lado do título, e o teste fica vermelho em "a frase abaixo do título, e não ao lado". É o motivo certo.
- **Cartão deitado:** o bloco de `e2e/aluno-eu.spec.ts › com a "Conta da escola", o cartão dela fica deitado` foi trocado para tirar a grade inteira. O bloco antigo mutava `lg:col-start-2…`, classe que o diff tirou. Sem a grade, o botão desce para baixo da frase e a falha `toBeGreaterThan(frase.x + frase.width - 1)` acontece pelo motivo certo.
- **Aviso só com resultado:** há dois blocos novos em `apps/web/src/areas/aluno/ContaDaEscola.test.tsx`, nos casos "com um provedor" (linha 67) e "`ligada`" (linha 102). O primeiro, `{(`, mostra o alerta sem resultado. O segundo apaga a mensagem. Os dois casos existem com esses nomes, e o arquivo passa junto com o `Eu.test.tsx` (34 de 34).
- **Cabeçalho no erro:** `apps/web/src/areas/aluno/Eu.test.tsx:182-184` agora exige que o `header` exista antes de exigir que ele não tenha `p`. Antes, um `closest('header')` nulo fazia a asserção passar sem provar nada.
- **Documento e foto:** a seção "Mutações" diz "faltando: 0 linhas (11 blocos)", e cada cláusula nova ou movida no diff tem o seu bloco. A foto `.processo/ordens/2026-12-13-meus-dados-celular-fica-no-eu-r3-ligada-computador.png` mostra o título, a frase e "Conta da escola ligada" empilhados, sem nada ao lado do título.
- Não há `.skip`, teste comentado nem mock que esconda a regra. A tarefa não toca IA nem operação concorrente.

Bloqueantes: nenhum.

Recomendações:
1. Os estados de alerta na janela larga ("conflito", "provedor" e os outros que mantêm o botão) não têm medida. Num deles, o aviso abaixo da frase na coluna da esquerda, com o botão à direita, seria provado pela mesma conta de caixas do caso "ligada". A estrutura é a mesma `div`, então não bloqueia.
2. No "ligada", a página mede 788 px a 1366 × 768 e rola. Nenhum teste guarda isso, e o `TODO.md` só registra o caso `?ligacao=conflito` (784 px). Vale juntar o "ligada" à mesma linha do `TODO.md` ou ao próximo trabalho em Eu. A decisão sobre o desenho é do `frontend-reviewer`.

Arquivos citados:
- `e2e/conta-da-escola-no-eu.spec.ts`
- `apps/web/src/areas/aluno/ContaDaEscola.tsx`
- `apps/web/src/areas/aluno/ContaDaEscola.test.tsx`
- `apps/web/src/areas/aluno/Eu.test.tsx`
- `tasks/correcoes/2026-12-13-meus-dados-celular-fica-no-eu.md`

## frontend-reviewer · 3ª rodada · AJUSTES NECESSÁRIOS · 2026-12-14 01:41:04 · `tasks/correcoes/2026-12-13-meus-dados-celular-fica-no-eu.md`

VEREDITO: AJUSTES NECESSÁRIOS
Tela vista: sim (6 fotos lidas: cheia, cheia com `?ligacao=ligada` e vazia, a 1366 e a 360 px)
Estados: ok (carregando e erro conferidos só pelo código, porque não saem na vitrine)
Acessibilidade: sem problema novo. A seção é nomeada pelo título, o sucesso é um `status`, o erro é um `alert` e o botão tem 44 px.
Chromebook fraco: a mudança é só de marcação, sem requisição nem imagem nova. Com a conta ligada, a página ainda passa da janela (ver abaixo).
Celular: ok a 360 px, sem rolagem horizontal nem texto cortado, nos três estados fotografados.
Ação oficial protegida: sim (não se aplica, a tela não tem ação oficial)

A correção da 2ª rodada foi feita. Título, frase e aviso estão empilhados na coluna da esquerda, sem nada à direita, e o e2e agora mede esse estado.

Bloqueantes:

1. **Com a conta ligada, Eu não cabe em 1366 × 768 (RF20).**
   - **Onde:** `apps/web/src/areas/aluno/ContaDaEscola.tsx:100-105`.
   - **Foto:** `.processo/ordens/2026-12-13-meus-dados-celular-fica-no-eu-r3-ligada-computador.png`.
   - **O que está errado:** a página mede 788 px, contra o RF20 (`tasks/prd-telas-do-aluno-e-primeiro-acesso/prd.md:59`) e o "Cabe em 1366 × 768 com duas tarefas corrigidas" do `docs/interface.md`. É a tela que o aluno recebe ao voltar do provedor com sucesso.
   - **Causa:** o cartão tem cerca de 92 px nesse estado e 72 px no normal. Os 20 px a mais são o aviso, somado à frase "Ligue a conta da escola...", que pede para fazer o que já foi feito.
   - **Histórico:** na 2ª rodada citei os 784 px, mas a correção que exigi não cobrava que a tela coubesse.
   - **Correção exigida:**
     - Com `resultado === 'ligada'`, não mostrar a frase (em toda largura, ou ao menos a partir de 1024 px). O aviso toma o lugar dela na coluna da esquerda, e a coluna da direita continua vazia.
     - No caso "a volta do provedor" de `e2e/conta-da-escola-no-eu.spec.ts`, na janela larga, exigir o aviso abaixo do título, a frase fora da tela e o cartão com até 80 px. O limite de 100 px usado em `aluno-eu.spec.ts` não serve, porque os 92 px de hoje passariam.
     - Ajustar junto o bloco de mutação desse caso no arquivo da correção, a frase sobre o cartão no `docs/interface.md`, o comentário do componente e a anotação correspondente no `TODO.md`.

Recomendações:

- Aplicar o mesmo, a partir de 1024 px, aos outros avisos da volta (`conflito` e os demais). O `TODO.md` registra 784 px com `?ligacao=conflito` e descrições longas, e a mesma mudança deve resolver. Não medi esse estado.

## privacy-guardian · 4ª rodada · APROVADO · 2026-12-14 08:59:16 · `tasks/correcoes/2026-12-13-meus-dados-celular-fica-no-eu.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum. O diff da 4ª rodada só esconde uma frase fixa ("Ligue a conta da escola…") quando `resultado === 'ligada'`, em `apps/web/src/areas/aluno/ContaDaEscola.tsx:101`. Também mexe em testes, no comentário, em `docs/interface.md` e no `TODO.md`. Nenhum campo, DTO, rota, query ou log mudou.

Fora da tabela de dados do docs/lgpd.md: nada.

Autorização por objeto: ok. Nenhuma rota ou repository novo. O resultado da ligação vem do `?ligacao=` da volta do provedor e só escolhe qual texto fixo aparece.

Logs: limpos. O diff não tem nenhum log.

Auditoria: presente. Nenhuma ação desta rodada exige auditoria, e a ligação da conta não mudou.

Envio externo: nenhum.

Seed/fixture: sintético. As fotos mostram "Aluno Sintético Caio d2ab055a", "Colégio sintético da vitrine cheia 0748132c", turma "2ºB d2ab055a" e listas marcadas como sintéticas.

O que conferi nas fotos:
- **Ligada, computador e celular** (`.processo/ordens/2026-12-13-meus-dados-celular-fica-no-eu-r4-ligada-computador.png` e `-ligada-celular.png`): o cartão mostra só "Conta da escola" e "Conta da escola ligada". Não aparece qual conta, nem e-mail, nem foto do provedor.
- **Conflito, celular** (`-conflito-celular.png`): "Esta conta já está ligada a outro aluno. Fale com o professor". Não diz a quem a conta está ligada, que é o que a regra 20 pede para não confirmar o dono.
- **Recusada, computador** (`-recusada-computador.png`): só o texto fixo do próximo passo, sem dado da conta.
- **Eu, todas as fotos**: o aluno vê o próprio nome, a turma, a escola e "Como estou indo". É dado dele, mostrado a ele, como já era na 3ª rodada.

Correções exigidas na rodada anterior: nenhuma, então não havia nada a conferir.

Bloqueantes: nenhum.

Recomendações: nenhuma da regra 20. Quanto à página que rola a 1366 × 768 com `?ligacao=conflito`, `recusada` e `provedor` (784 a 804 px), isso é do `frontend-reviewer` e já está no `TODO.md`.

## revisor-geral · 4ª rodada · APROVADO · 2026-12-14 08:59:54 · `tasks/correcoes/2026-12-13-meus-dados-celular-fica-no-eu.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido
Bloqueantes: nenhum
Recomendações:
- O `TODO.md` diz que "os outros avisos da volta não foram medidos". Mas as fotos desta rodada mostram que `conflito`, `recusada` e `provedor` fazem Eu rolar a 1366 × 768 (784, 804 e 784 px). Com `recusada` a 804 px, o item deveria trazer os três valores. Assim, quem pegar a próxima tarefa em Eu começa com a medida pronta.

Esta rodada corrige o que o `frontend-reviewer` exigiu na 3ª, destravado pelo Joaquim. Com a conta ligada, a frase "Ligue a conta da escola…" sai do cartão e o aviso fica no lugar dela.

- **Código:** a mudança está em `apps/web/src/areas/aluno/ContaDaEscola.tsx:101`. Não toca escopo de escola, dado pessoal nem a API.
- **Documentação:** o comentário do componente e `docs/interface.md:2727` foram atualizados. O `cenarios.md` de `prd-acesso-e-convites` não descreve essa frase, então não precisava mudar.
- **Testes:** o teste de unidade cobre os dois lados: a frase aparece antes de ligar e some depois. O caso e2e "a volta do provedor" exige a frase fora da tela e, na janela larga, o aviso embaixo do título e o cartão com até 80 px. O outro caso e2e que usa a frase, em `e2e/aluno-eu.spec.ts:277`, roda sem conta ligada e continua valendo.
- **Fotos:** a foto `ligada-computador` mostra o cartão com o título e "Conta da escola ligada", sem botão, e a página não rola. A foto do celular mostra o mesmo cartão.

Arquivos lidos:
- .processo/ordens/2026-12-13-meus-dados-celular-fica-no-eu-r4.diff
- apps/web/src/areas/aluno/ContaDaEscola.tsx
- e2e/conta-da-escola-no-eu.spec.ts
- e2e/aluno-eu.spec.ts

## test-engineer · 4ª rodada · APROVADO · 2026-12-14 08:59:58 · `tasks/correcoes/2026-12-13-meus-dados-celular-fica-no-eu.md`

VEREDITO: APROVADO

Cenários exigidos (o diff da rodada 4: com a conta ligada, a frase "Ligue a conta da escola…" sai do cartão):
- Caminho feliz: depois da volta do provedor com `ligada`, o aviso aparece, a frase sai e o botão some.
- Estado sem resultado: a frase continua lá, e é ela que diz para que serve o botão.
- Borda: a frase não pode voltar com a conta ligada, nem a 360 px nem na janela larga. Na janela larga, o aviso fica embaixo do título, na mesma coluna, e o cartão não cresce a ponto de Eu rolar a 1366 × 768 (RF20).
- Borda: nos estados `conflito`, `recusada` e `provedor` a frase continua.
- Permissão e isolamento: esta rodada não toca nenhum dos dois. O caso que já existia (o aviso fica só no estado da tela, e o colega que abre Eu no mesmo computador não o vê) não mudou.

Cobertos:
- `apps/web/src/areas/aluno/ContaDaEscola.test.tsx:77`, "com um provedor: o título, o botão…": a frase está presente quando a volta não traz resultado. O bloco de mutação `{resultado !== 'ligada' && null}` cai aqui.
- `apps/web/src/areas/aluno/ContaDaEscola.test.tsx:116`, "`ligada`: …": a frase está ausente.
- `e2e/conta-da-escola-no-eu.spec.ts:125`, "a volta do provedor": `toHaveCount(0)` nos dois projetos. O bloco "frase sempre mostrada" cai aqui.
- `e2e/conta-da-escola-no-eu.spec.ts:132-134`: na janela larga, o aviso embaixo do título, na coluna dele, e o cartão com até 80 px. Antes da correção media cerca de 92 px, então a asserção falharia sem a regra.
- O bloco que já existia (tirar o `div` que envolve o título e o aviso) foi reapontado de "a frase abaixo do título" para "o aviso abaixo do título". Faz sentido, porque a frase já não existe nesse estado. Sem o `div`, o aviso cairia na coluna 2, ao lado do título.
- A seção "Mutações" confere com o diff: a única cláusula nova do código de produção, `ContaDaEscola.tsx:101`, tem dois blocos, um para cada sentido.
- Rodei `npx vitest run apps/web/src/areas/aluno/ContaDaEscola.test.tsx`: 14 de 14 passaram.
- Não há `.skip`, teste comentado nem mock que esconda a regra. Os provedores vêm de `fakeNetwork`, e o e2e usa o `oidc-falso`. Não há chamada de IA. Concorrência não se aplica.

Bloqueantes: nenhum.

Recomendações:
1. `apps/web/src/areas/aluno/ContaDaEscola.test.tsx:122-149`: nos `it.each` de `conflito`/`recusada` e de `provedor`, falta afirmar que a frase continua visível. A mutação `resultado !== 'ligada'` → `resultado === undefined` (esconder a frase em todo aviso) passaria com tudo verde. Mesmo assim, `docs/interface.md` diz que nesses estados o aviso fica "embaixo da frase". Uma linha `expect(screen.getByText('Ligue a conta da escola', { exact: false })).toBeTruthy()` em cada caso fecha isso. Fica para a validação. Também pode entrar quando se resolver o item do `TODO.md` que estende a troca aos outros avisos, mas aí essa asserção vai mudar de sentido de propósito.
2. `e2e/conta-da-escola-no-eu.spec.ts:134`: o limite de 80 px está a uns 10 px da altura medida e depende da fonte. Se a esteira usar outra fonte do sistema e o caso cair, vale ler esse número antes de mexer na tela.

## frontend-reviewer · 4ª rodada · AJUSTES NECESSÁRIOS · 2026-12-14 09:00:28 · `tasks/correcoes/2026-12-13-meus-dados-celular-fica-no-eu.md`

VEREDITO: AJUSTES NECESSÁRIOS
Tela vista: sim (12 fotos lidas, cheia e vazia)
Estados: ok. O vazio e o com dado foram vistos nas fotos; carregando e erro, só pelo código e pelos testes.
Acessibilidade: ok. O título, o `status` do sucesso e o `alert` das falhas continuam, e o botão tem 44 px.
Chromebook fraco: o diff não traz pedido nem lista novos. Três voltas do provedor ainda rolam a 1366 × 768.
Celular: ok. Em 360 px não há rolagem horizontal nem texto cortado.
Ação oficial protegida: sim (não há ação oficial nesta tela).

**A correção da 3ª rodada foi feita.** Com a conta ligada, o convite saiu, o cartão mede cerca de 72 px e a página cabe. O e2e exige a frase ausente, o aviso abaixo do título e o cartão com até 80 px. O comentário, o `docs/interface.md` e o `TODO.md` acompanham.

**Bloqueantes:**

1. **Eu não cabe em 1366 × 768 nas três outras voltas do provedor (RF20, `tasks/prd-telas-do-aluno-e-primeiro-acesso/prd.md:59`).**
   - **Onde:** `apps/web/src/areas/aluno/ContaDaEscola.tsx:101` e `:86-90`.
   - **Fotos:** `.processo/ordens/2026-12-13-meus-dados-celular-fica-no-eu-r4-{conflito,recusada,provedor}-computador.png`.
   - **O que está errado:** `conflito` mede 784 px, `recusada` 804 px e `provedor` 784 px. Nas três, o cartão ainda mostra o convite junto do aviso. Na `recusada`, o aviso também quebra em duas linhas, e as linhas "Rever a introdução" e "Sair" passam da dobra.
   - **Sobre as rodadas anteriores:** a falha é minha. Deixei o `conflito` como recomendação na 2ª e só cobrei `ligada` na 3ª. Não é regressão deste diff, mas é o mesmo RF20 na mesma tela.
   - **Correção exigida:**
     - Na linha 101, mostrar o convite só sem resultado (`resultado === undefined`).
     - Na linha 87, fazer a `recusada` usar "Tentar de novo", como o `provedor`. Só tirar o convite não basta para ela: pela conta nas fotos, o texto tem cerca de 492 px e a coluna 466 px, e a página ficaria em 784 px. Com o botão menor, a coluna vai a cerca de 542 px. A própria mensagem já termina em "tente de novo".
     - Em `ContaDaEscola.test.tsx:121-161`, exigir o convite ausente em `conflito`, `recusada` e `provedor`, e o rótulo novo na `recusada`.
     - Em `e2e/conta-da-escola-no-eu.spec.ts`, exigir na janela larga o cartão com até 80 px nas três voltas. Abrir direto `/aluno/eu?ligacao=…` basta.
     - Ajustar o comentário do componente (`:44-45` e `:93-95`), o `docs/interface.md` (parágrafo "Conta da escola em Eu"), a anotação do `TODO.md:5822` e os blocos de mutação que citam a linha 101.
     - Fotografar de novo as três voltas e conferir que nenhuma aparece em `Rolam a 1366 × 768`. A largura da `recusada` eu calculei pelas fotos, não testei.

**Recomendações:**
- Com dois provedores, "Tentar de novo com a conta Google" e "…com a conta Microsoft" são botões largos, e nenhuma foto mede esse desenho. Vale registrar junto do limite que já está no `TODO.md`.

## infra-guardian · 5ª rodada · APROVADO · 2026-12-14 09:35:05 · `tasks/correcoes/2026-12-13-meus-dados-celular-fica-no-eu.md`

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
- Na volta `recusada`, `apps/web/src/areas/aluno/ContaDaEscola.tsx:88` agora mostra o botão "Tentar de novo", e o aluno volta a passar pelo provedor com mais facilidade. O início da ligação já existia e já valia para `provedor`, então isto não bloqueia. Na próxima tarefa que mexer no ponto de entrada da ligação, vale confirmar que ele continua limitado por usuário e por escola.

Esta rodada mexeu só na tela, nos testes e na documentação. Nada mudou em API, worker, fila, banco ou chamada de IA. Nenhuma correção tinha sido exigida na 4ª rodada.

## frontend-reviewer · 5ª rodada · APROVADO · 2026-12-14 09:35:41 · `tasks/correcoes/2026-12-13-meus-dados-celular-fica-no-eu.md`

VEREDITO: APROVADO

Tela vista: sim (12 fotos lidas: Eu na escola cheia e na vazia, mais as quatro voltas do provedor na cheia, a 1366 e a 360 px)

Estados: ok. Vazio e com dado foram vistos nas fotos. Carregando e erro da "Conta da escola" conferi no código (`apps/web/src/areas/aluno/ContaDaEscola.tsx:71-75`): nada aparece até saber a escola e os provedores, e a falha mostra erro com "Tentar de novo". Este diff não mexeu neles.

Acessibilidade: o aviso continua em `role="alert"` (ou `status` quando ligada) e diz o próximo passo. O botão tem 44 px nas fotos. Em `conflito`, `recusada` e `provedor`, o título, o aviso e o botão se entendem sem a frase de convite.

Chromebook fraco: não há pedido novo nem peso novo, e a leitura dos provedores continua valendo por 10 minutos. Pela foto e por `Rolam a 1366 × 768: nenhuma`, as quatro voltas cabem na janela, com o cartão em cerca de 70 px.

Celular: nas quatro voltas não vi corte nem rolagem horizontal a 360 px. O aviso quebra em duas linhas, com o botão embaixo.

Ação oficial protegida: não se aplica, porque a tela não tem ação oficial.

Bloqueantes: nenhum. As correções exigidas na 4ª rodada foram feitas:
- O convite só aparece sem resultado.
- A `recusada` oferece "Tentar de novo" e o aviso cabe em uma linha no computador.
- O teste de componente exige o convite ausente nas três voltas e o rótulo novo na `recusada`.
- O e2e exige o cartão com até 80 px nas três voltas.
- O comentário do componente, o `docs/interface.md`, o `TODO.md` e os blocos de mutação foram ajustados.
- As fotos foram refeitas.

Não rodei os testes; li o código deles.

Recomendações:
- **Escola com os dois provedores:** pela largura estimada dos rótulos, os dois botões não cabem lado a lado em 1366 px e o cartão iria a uns 120 px. Com as descrições longas da vitrine, Eu rolaria. É cálculo meu, sem foto nem medida, e vale também para o estado sem resultado. O `TODO.md` já registra o caso; vale medir na próxima tarefa que mexer em Eu.

## conformidade-reviewer · 5ª rodada · APROVADO · 2026-12-14 09:35:43 · `tasks/correcoes/2026-12-13-meus-dados-celular-fica-no-eu.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum neste diff. A rodada 5 só muda a tela do cartão "Conta da escola" em Eu, além de documentação, testes e o `TODO.md`. Nenhum caminho de escrita em `Nota` foi criado ou alterado. Todos com autor humano? sim, nada mudou nisso.
Decisão autônoma sobre aluno: ausente.
Aprovação registrada: ok. O diff não traz saída de IA nova. "Como estou indo" continua mostrando só correção já aprovada: a escola vazia diz "Depois que quem dá a aula aprovar a primeira correção, ela aparece aqui" (`.processo/vitrine/vazia--aluno--aluno-eu--celular.png`).
Supervisão do tutor: ok, o diff não mexe no tutor.
Autonomia declarada e visível: sim, nada mudou nisso.

**O que olhei no diff (`.processo/ordens/2026-12-13-meus-dados-celular-fica-no-eu-r5.diff`)**
- Em `apps/web/src/areas/aluno/ContaDaEscola.tsx`, a frase convidando a ligar a conta só aparece quando ainda não há resultado da volta do provedor. Na volta "recusada", o botão agora diz "Tentar de novo", como já dizia na falha do provedor. É texto e disposição de uma ligação de conta: não há IA, nota, decisão sobre o aluno nem dado de comportamento.
- Na volta "conflito", o aviso continua sem dizer a quem a conta está ligada ("Esta conta já está ligada a outro aluno. Fale com o professor"), tanto no teste quanto na foto `-r5-conflito-celular.png`.

**Fotos (as 4 lidas como imagem, entre as 12 da lista)**
- Li `-r5-recusada-computador.png`, `-r5-conflito-celular.png`, `-r5-provedor-computador.png`, `aluno--aluno-eu--computador.png` e `vazia--aluno--aluno-eu--celular.png`.
- Nenhuma mostra nota, conceito ou sugestão de nota em discursiva ou redação. "1 de 4 certas" é resultado de objetiva já aprovada, e "Conteste no resultado da atividade" segue visível.
- Nenhuma mostra inferência emocional nem algo que induza uso (item 4b). "Sair" está no menu lateral, no item da grade e no topo do celular, e o botão de tentar de novo não dificulta sair.

Bloqueantes: nenhum.

Recomendações: nenhuma da regra 70. A medida do cartão com dois provedores fica com o `frontend-reviewer`, e já está no `TODO.md`.

Arquivos relevantes:
- apps/web/src/areas/aluno/ContaDaEscola.tsx
- .processo/ordens/2026-12-13-meus-dados-celular-fica-no-eu-r5.diff

## test-engineer · 5ª rodada · APROVADO · 2026-12-14 09:35:44 · `tasks/correcoes/2026-12-13-meus-dados-celular-fica-no-eu.md`

VEREDITO: APROVADO

Cenários exigidos (o que mudou da rodada 4 para a 5):
- **Caminho feliz:** nas três voltas com erro (`conflito`, `recusada` e `provedor`), o aviso aparece no lugar do convite "Ligue a conta da escola…", e o cartão não cresce na janela larga.
- **Borda 1:** a volta `recusada` passa a oferecer "Tentar de novo", como a `provedor` já oferecia.
- **Borda 2:** um valor estranho em `?ligacao=` vira a queda do provedor e segue a mesma regra do convite ausente.
- **Borda 3:** a `ligada` continua sem convite e sem botão.
- **Sem resultado na volta:** o convite continua na tela.
- **Permissão e isolamento:** o diff não toca nenhum dos dois. O aviso de `conflito` continua sem dizer a quem a conta está ligada, e a asserção de texto exato ainda cobre isso.

Cobertos:
- **Convite fora da tela.** A condição nova `resultado === undefined` em `apps/web/src/areas/aluno/ContaDaEscola.tsx:102` tem três blocos de mutação:
  - `!== 'ligada'` faz cair o caso `` `conflito` `` (`ContaDaEscola.test.tsx:137`);
  - sempre mostrar o convite faz cair o caso "a volta do provedor" do e2e;
  - `&& null` faz cair "com um provedor".
- **Botão "Tentar de novo" na `recusada`.** O `deNovo` em `ContaDaEscola.tsx:88` tem dois blocos, um para cada termo do `||`:
  - sem o termo `recusada`, cai o caso `` `recusada` ``, que passou a exigir o botão "Tentar de novo" (linha 135);
  - sem o termo `provedor`, cai o caso `` `provedor` `` (linha 149).
- **Convite ausente na `provedor` e no valor estranho:** exigido em `ContaDaEscola.test.tsx:151`.
- **No e2e:** `e2e/conta-da-escola-no-eu.spec.ts:307-325` exige, nas três voltas, o aviso exato no alerta e o convite fora da tela. Na janela larga, exige também o cartão com até 80 px. O projeto `chromebook` usa 1366 px de largura, então a medida roda de verdade nele e só se pula no `celular`.
- **Nada ficou para trás.** Nenhum outro spec abre `?ligacao=recusada` esperando o botão antigo "Ligar a conta da escola" (procurei por `ligacao=` em `e2e/` e em `apps/web/src`).
- `npx vitest run apps/web/src/areas/aluno/ContaDaEscola.test.tsx`: 14 passaram.
- Não há `.skip`, teste comentado nem mock que esconda a regra. O diff não envolve IA nem operação concorrente.

Bloqueantes: nenhum.

Recomendações:
- **Faltam dois provedores na `recusada`.** Nenhum teste cobre a `recusada` com Google e Microsoft juntos ("Tentar de novo com a conta Google" e "…com a conta Microsoft"). O ramo é o mesmo da `provedor` e já está coberto por ela, mas um caso `recusada` com `COM_OS_DOIS` em `ContaDaEscola.test.tsx` fecharia o que o `docs/interface.md` agora promete para as duas voltas.
- **A medida de 80 px não tem mutação própria.** O limite em `e2e/conta-da-escola-no-eu.spec.ts:319-322` não é citado por nenhum bloco de mutação. A cláusula que ele protege já está provada pelos testes de unidade, então não bloqueia. Ainda assim, um bloco que devolve o convite junto do aviso mostraria que essa medida também fica vermelha.
- **O e2e não confere o rótulo do botão na `recusada`.** Hoje só o teste de unidade cobre esse rótulo. Basta somar `getByRole('button', { name: 'Tentar de novo' })` no laço novo.

## revisor-geral · 5ª rodada · REPROVADO · 2026-12-14 09:35:59 · `tasks/correcoes/2026-12-13-meus-dados-celular-fica-no-eu.md`

**VEREDITO: REPROVADO**

**Escopo:** respeitado. A rodada aplicou o item 1 da ordem r4: o convite só aparece quando não há resultado, a volta `recusada` mostra "Tentar de novo", e entraram os testes, o comentário, o `docs/interface.md`, o `TODO.md` e as mutações. A recomendação do item 2 foi anotada no `TODO.md`.

**Aderência à Tech Spec:** há uma divergência no `tasks/prd-acesso-e-convites/cenarios.md:337`.

**Portão local:** carimbo válido para o código atual (typecheck, lint, segredo, dependências, unidade e alvo).

**Bloqueantes:**

1. **`tasks/prd-acesso-e-convites/cenarios.md:337`**: a linha "Conta da escola em Eu" da tabela de telas ficou desatualizada.
   - **O que diz hoje:** o botão "Tentar de novo" aparece só na queda do provedor ("queda do provedor: … com o botão 'Tentar de novo' (com os dois provedores, …)"). Na volta `recusada` ("Esta conta não é da escola…") a linha não cita botão novo, então vale o botão inicial, "Ligar a conta da escola".
   - **O que o código faz agora:** `apps/web/src/areas/aluno/ContaDaEscola.tsx:88` (`const deNovo = resultado === 'provedor' || resultado === 'recusada'`) dá à `recusada` o rótulo "Tentar de novo", e "Tentar de novo com a conta Google" e "…Microsoft" com os dois provedores. As fotos `.processo/ordens/2026-12-13-meus-dados-celular-fica-no-eu-r5-recusada-{computador,celular}.png` mostram isso.
   - **Onde a mudança ficou registrada:** só no `docs/interface.md` e no documento da correção. O `cenarios.md` da spec dona da tela, que a validação usa, continua dizendo outra coisa. A ordem r4 não citava esse arquivo, mas a regra vale do mesmo jeito.
   - **Correção exigida:** na célula "Erro e recusa" dessa linha, pôr o botão "Tentar de novo" também na conta que não é da escola (domínio não liberado ou conta pessoal), com os rótulos por provedor. A redação pode seguir a que entrou no `docs/interface.md:2727`. Conferir também se o texto da `techspec.md` §5 ou do `15_task.md` cita o rótulo da `recusada`; pelo que procurei, nenhum dos dois cita.

**Recomendações:**
- `ContaDaEscola.test.tsx`: falta um caso de `recusada` com os dois provedores. O ramo que monta "Tentar de novo com a conta Google" e "…Microsoft" para ela só tem teste pela volta `provedor`.
- A `recusada` também cobre a sessão que acabou entre o início e o retorno (cenarios.md:187). Nesse caso, "Tentar de novo" leva o aluno ao mesmo beco que antes levava "Ligar a conta da escola". O texto confuso já estava anotado em `tasks/prd-acesso-e-convites/achados/15_task.md:46`. Vale juntar ao mesmo registro no `TODO.md`.
- O e2e novo depende de `page.viewportSize()` ser de pelo menos 1024 para medir os 80 px. No projeto `celular` ele só confere o aviso e o convite, e isso não está escrito no título do caso.

## test-engineer · 6ª rodada · APROVADO · 2026-12-14 10:09:24 · `tasks/correcoes/2026-12-13-meus-dados-celular-fica-no-eu.md`

VEREDITO: APROVADO

Cenários exigidos: nesta rodada a revisão cobre só o diff r5 para r6. Não houve correção exigida na 5ª rodada. O diff não toca código de produção, então não entra cláusula nova que precise de bloco de mutação. Ele traz três coisas:
- o caso de "Conta da escola em Eu" com os dois provedores passa a rodar também na volta `recusada`;
- a linha da tabela em `tasks/prd-acesso-e-convites/cenarios.md` passa a dizer que "Tentar de novo" vale também na conta que não é da escola;
- três limites conhecidos foram registrados no `TODO.md`.

Cobertos:
- **Novo caso com os dois provedores** (`apps/web/src/areas/aluno/ContaDaEscola.test.tsx:154`): o caso dos dois provedores agora roda nas voltas `provedor` e `recusada`. Em cada volta ele exige os botões "Tentar de novo com a conta Google" e "Tentar de novo com a conta Microsoft", e exige que não sobre um "Tentar de novo" sem nome de conta. Rodei o arquivo e os 15 casos passaram.
  - O teste falha se a regra for removida. Se a `recusada` voltasse a mostrar "Ligar a conta da escola", ou um "Tentar de novo" sem nome de conta, as duas buscas ou a exigência de ausência ficariam vermelhas.
  - As asserções olham o resultado na tela, pelo papel e pelo nome acessível do botão. Nada no teste só confirma que o código rodou.
  - A rede é simulada com `fakeNetwork`, que é o que fica fora do código da casa. Nenhum mock esconde a regra.
- **Linha da tabela** (`tasks/prd-acesso-e-convites/cenarios.md:337`): cada parte da linha nova tem teste citado pelo nome.
  - "Tentar de novo" na conta que não é da escola, com um provedor só: o `it.each` da linha 122, no caso `recusada`.
  - O mesmo com os dois provedores: o caso da linha 154.
  - O caso `provedor`: as linhas 141 e 154.
- Não há `.skip` nem teste comentado no diff. Não há chamada de IA.

Bloqueantes: nenhum.

Recomendações (as três já estão no `TODO.md` e ficam para a validação e a retro):
- No e2e, com dois provedores, ainda falta um bloco de mutação para o limite de 80 px do cartão e a conferência do rótulo "Tentar de novo" na `recusada`. As duas regras já estão provadas por teste de unidade.
- A `recusada` também cobre a sessão que acabou entre a ida ao provedor e a volta. Ela precisa de uma mensagem própria e de um teste que a separe da "conta não é da escola".
- Quando alguém mexer no início da ligação da conta, falta um teste de integração mostrando que ele segue limitado por usuário e por escola. Com o "Tentar de novo" na `recusada`, voltar ao provedor ficou mais fácil.

## revisor-geral · 6ª rodada · APROVADO · 2026-12-14 10:09:30 · `tasks/correcoes/2026-12-13-meus-dados-celular-fica-no-eu.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido ("portão local válido para o código atual (typecheck, lint, segredo, dependencias, unidade, alvo)")
Bloqueantes: nenhum

A correção pedida na 5ª rodada foi feita. Na linha "Conta da escola em Eu" de `tasks/prd-acesso-e-convites/cenarios.md:337`, a célula "Erro e recusa" agora põe o botão "Tentar de novo" em dois casos: na conta que não é da escola e na queda do provedor. Com os dois provedores, os rótulos são "Tentar de novo com a conta Google" e "…com a conta Microsoft".

- **Bate com o código:** o texto segue o que `ContaDaEscola.tsx:88` faz.
- **Bate com o `docs/interface.md`:** segue a redação de `docs/interface.md:2731`.
- **Bate com a tela:** a foto `.processo/ordens/2026-12-13-meus-dados-celular-fica-no-eu-r5-recusada-celular.png` mostra a mensagem e o botão "Tentar de novo", e não mostra o convite para ligar.
- **Rótulo da `recusada` nos outros documentos:** procurei na `techspec.md` e no `15_task.md` e nenhum dos dois cita esse rótulo. Não falta outra divergência a registrar.

O resto do diff (o teste que agora roda também na `recusada`, as três linhas novas no `TODO.md` e o registro da rodada no documento da correção) não muda nada na tela. Também não entra em tarefa futura.

Recomendações:
- `tasks/prd-acesso-e-convites/15_task.md:70`: a linha da tabela de provas ainda cita o teste só como "`provedor` com os dois provedores…". O teste continua com esse nome, só que agora também roda na `recusada`. Vale acrescentar a `recusada` nessa linha, para quem valida achar a prova.
