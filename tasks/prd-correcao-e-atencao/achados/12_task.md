# Achados das revisões — `tasks/prd-correcao-e-atencao/12_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-04 04:06:32 · `tasks/prd-correcao-e-atencao/12_task.md`

VEREDITO: APROVADO

A tarefa 12.0 só mexe no frontend: a tela de contestar uma questão. Ela não cria campo, tabela, rota de API, log nem envio para IA. Não achei nenhum bloqueante.

**Campos pessoais tocados:** só os da contestação que o próprio aluno lê.
- O pedido leva dois números e mais nada: `{ questao, alternativa }`. O esquema `contestarQuestaoRequestSchema` é estrito, e a folha tem só botões de escolha, sem campo de texto (`apps/web/src/areas/aluno/contestacao/Contestar.tsx`).
- A resposta usa `contestacaoDoAlunoSchema`, também estrito. Traz questão, alternativa, estado, situação, a justificativa do professor e as datas. Não traz quem decidiu (D85), e há teste que recusa `decididaPor`.

**Fora da tabela de dados do docs/lgpd.md:** nada. A contestação já está em `docs/lgpd.md:65`, com finalidade, base legal, retenção e quem lê.

**Autorização por objeto:** ok para esta tarefa. A tela não cria rota nova. O `POST /v1/atividades-aplicadas/:id/contestacoes` já checa o aluno e a aplicação desde as tarefas 7.0 e 8.0. O `client.ts` só guarda a mensagem de erro, sem texto que diga se o registro existe.

**Logs:** limpos. Não há `console` nem logger nos arquivos novos, e nada vai para `localStorage` ou `sessionStorage`.

**Auditoria:** nada novo a exigir. Contestar não está na lista da regra 20, item 10, e o `docs/lgpd.md` proíbe a justificativa na auditoria.

**Envio externo:** nenhum. A contestação não passa por IA.

**Seed/fixture:** sintético. Os testes usam "Professora Sintética" e textos inventados ("Releia o enunciado.", "Seis/Sete/Cinco"). As fotos mostram só dado sintético da vitrine.

**Fotos da tela:** nenhum vazamento.
- Na folha aberta, no computador e no celular, aparecem o enunciado, o aviso "Quem dá a aula vai ver e responder aqui." e as alternativas sem a do gabarito. Não há campo de texto.
- A frase da contestação aberta ("Contestação enviada. Quem dá a aula ainda vai responder.") não diz quem vai decidir.
- Em /aluno/eu aparece só a frase nova de `como-estou-indo.ts:15`. Não há comparação com colegas nem dado de outra pessoa.
- O nome de quem aprovou a correção, no selo do resultado, já existia antes desta tarefa. A tarefa não o mudou.

**Pergunta de fechamento:** responde. A contestação entra no arquivo do titular e sai com a tentativa e com a eliminação do aluno (`docs/lgpd.md:65`). Ela não vai para lugar nenhum fora do sistema.

**Bloqueantes:** nenhum.

**Recomendações:**
- A justificativa do professor aparece ao aluno exatamente como foi escrita (`Contestar.tsx`, `ContestacaoFeita`). Hoje só o aviso na tela do professor impede que ela cite outro aluno. Na retro, vale olhar se esse aviso está firme na tela de recusar e coberto por teste.
- As fotos da vitrine mostram só a situação `aberta`. Na tarefa 11.0, vale fotografar também a `recusada`, com a justificativa, para conferir na tela que não aparece quem decidiu.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-04 04:06:37 · `tasks/prd-correcao-e-atencao/12_task.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum. É a tela de resultado do aluno, fora da prova, e a rota da API já veio na 7.0.
Rate limit: ok. A tarefa não mexe no limite. A rota já tem `@ContestacaoRateLimit()` (30 por minuto por aluno, além do limite geral por usuário e por escola) em `apps/api/src/atividade/contestacao/contestacao.controller.ts:24`. Na tela, o 429 deixa a frase na folha e não relê o resultado, então não gera pedidos a mais.
Fila e prioridade: ok. Não há job; o envio é um POST curto.
Concorrência: protegida.
- Na tela, o clique duplo é barrado por `enviando.current` e pelo botão desligado durante o envio (`apps/web/src/areas/aluno/contestacao/Contestar.tsx:117` e `:57`).
- O envio não é repetido sozinho: a configuração geral (`apps/web/src/api/query-client.ts`) só define nova tentativa para consulta, e o `useMutation` também não pede.
- No servidor, a segunda contestação da mesma questão é recusada com `JA_CONTESTADA` (7.0).
- O salvamento em dúvida (prazo estourado ou conexão caída) relê o resultado e não reenvia.
- Teste da tela: "dois cliques no mesmo instante mandam uma contestação só".
Índice e paginação: ok. Não há query nova; a única releitura é o `meu-diagnostico` que já existia, uma vez por contestação.
Degradação de IA: não se aplica.
Migration: não se aplica.
Métrica e alerta: ok. Não há código novo no servidor nem alerta novo; a rota da 7.0 já está nas métricas HTTP gerais.
Bloqueantes: nenhum.
Recomendações:
- `apps/web/src/api/atividades-do-aluno.ts:241`: `contestarQuestao` usa o prazo padrão `leitura` (20 s). Para uma escrita de uma linha basta. Se a contestação um dia passar a ser feita durante a prova, ela deve usar `tipo: 'prova'` (10 s), como as outras escritas da prova.
- O e2e a 360 px e os estados do fluxo ficaram para a 11.0 (`e2e/aluno-contestacao.spec.ts`). Conferir na validação que esse teste existe antes do pouso.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-04 04:06:38 · `tasks/prd-correcao-e-atencao/12_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta tarefa. A 12.0 é só tela, e o único pedido novo é `POST /v1/atividades-aplicadas/:id/contestacoes` (`apps/web/src/api/atividades-do-aluno.ts:244`). Ele envia apenas `{ questao, alternativa }`, e o esquema estrito não aceita mais nada. Nenhum caminho novo grava Nota; os que já existem não mudaram. Todos com autor humano? sim.

Decisão autônoma sobre aluno: ausente. O aluno só pede revisão. As frases da tela deixam a mudança de resultado com quem dá a aula. Em `aceita_esperando`, a frase é "O resultado muda quando quem dá a aula aprovar a nova correção." (`apps/web/src/areas/aluno/contestacao/contestacao.ts:43`). `aceita_valendo` só aparece depois da nova aprovação.

Aprovação registrada: ok.
- A contestação aparece só dentro de `Diagnostico`, e o diagnóstico só existe depois de a correção ser aprovada (`apps/web/src/areas/aluno/Atividade.tsx:375`).
- Nas fotos, a saída de IA continua com o rótulo "Assistente · correção de objetiva" e o selo IA, seguida de "Correção aprovada por …" com data (`aluno--aluno-atividades--Estequiometria-lista-sintética--computador.png` e `aluno--aluno-atividades--Cinemática-lista-sintética--computador.png`).
- A recusa mostra a justificativa de quem dá a aula e não diz quem decidiu. O esquema `contestacaoDoAlunoSchema` não tem `decidida_por`.

Supervisão do tutor: ok. A tarefa não toca no tutor. A spec garante que a contestação não vai ao Tutor, a prompt nem a indicador por aluno (`techspec.md:170`).

Autonomia declarada e visível: sim. Nenhum agente novo, e nenhum nível mudou.

Os outros pontos da regra:
- **Nota em discursiva e redação (D46, D55):** só existe na objetiva, como escolha entre alternativas, sem nenhum campo de texto. Isso foi conferido no código e nas fotos `...Contestar-esta-questão-nth-0--computador.png` e `--celular-1.png`. Nenhuma nota, conceito ou sugestão de nota aparece; o resultado é "Você acertou 3 de 4 questões", em contagem.
- **Sair e uso excessivo (D59):** "Cancelar" e o "×" estão à vista na folha, e o Esc também fecha. Nada é enviado sem marcar uma alternativa, e o efeito do envio aparece antes ("Quem dá a aula vai ver e responder aqui."). Nas fotos, sair não é mais difícil que entrar.
- **Vigilância:** nenhuma inferência sobre o aluno, nenhum indicador por aluno e nenhuma métrica de professor.
- **Testes:** 28 testes passam em `contestacao.test.ts`, `Contestar.test.tsx` e `como-estou-indo.test.ts`. Cobrem a ausência de campo de texto, a frase escolhida só pela `situacao` e a alternativa do gabarito fora das opções.

Bloqueantes: nenhum.

Recomendações:
1. **Regra 70, item 4d (onde o aluno contesta):** `apps/web/src/areas/aluno/como-estou-indo.ts:15` estreitou o caminho. A frase antiga, "Fale com quem dá a aula", servia para qualquer coisa. A nova manda contestar só a questão corrigida. Em "Como estou indo" o aluno também vê as habilidades em "Para rever" (foto `aluno--aluno-eu--computador.png`), que dependem da classificação BNCC da questão. Marcar outra alternativa não conserta uma classificação errada. A frase é a que a spec pede (`cenarios.md:164`), por isso não bloqueia. Para a retro: completar a frase com "ou fale com quem dá a aula", ou criar um caminho de contestar a habilidade. O diagnóstico por habilidade é alto risco e exige caminho de contestação.
2. **Dado da vitrine contraditório:** as fotos de Estequiometria e de Cinemática mostram "Você respondeu 0 de 4 questões" e todas as questões como "Ficou em branco". Mesmo assim, o resultado diz "Você acertou 3 de 4" (ou 1 de 4). Isso vem do dado sintético, não do código desta tarefa. Porém, numa demonstração à coordenação, parece que a correção da IA inventou acertos. Convém acertar a semente da vitrine.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-04 04:07:10 · `tasks/prd-correcao-e-atencao/12_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (o `conferir` confirma typecheck, lint, segredo, dependências, unidade e alvo para o código atual)
Bloqueantes: nenhum
Recomendações:
- **Nomes em inglês ao lado de nomes em português.** Em `apps/web/src/areas/aluno/contestacao/Contestar.tsx`, as funções `send`, `openSheet` e `closeSheet` ficam lado a lado com `definirAberta`, `definirEscolha` e `aoEnviar`. Pela convenção da X8, o que é técnico fica em inglês. Isso cobre `send`, mas o mesmo arquivo nomeia em português as props que recebem essas funções (`aoEnviar`, `aoFechar`). Melhor escolher um idioma para o arquivo inteiro.
- **"Contestar esta questão" também na questão que o aluno acertou.** Em `apps/web/src/areas/aluno/Atividade.tsx:375`, o botão aparece em toda questão, inclusive na que o aluno acertou. Nesse caso a folha oferece só as alternativas que não são o gabarito, e o aluno contesta a própria resposta certa. O RF3 permite ("cada questão"), mas vale levar ao `pedagogia-reviewer` ou à retro se esse caso deveria ganhar uma frase própria ou sair.
- **A explicação depende da tarefa.** `isSalvamentoIncerto` agora mora em `apps/web/src/api/client.ts:37-44`. O comentário de lá justifica o lugar citando as tarefas 10.0 e 12.0. A justificativa é válida, mas vai envelhecer. Basta dizer que a pergunta é de qualquer pedido que escreve.

Sobre as fotos, só para registro. As frases do `cenarios.md` §4 aparecem idênticas na tela: "Contestação enviada…" em `aluno--aluno-atividades--Estequiometria-lista-sintética--computador.png`, e a pergunta, o efeito antes das alternativas e a falta da B (o gabarito) em `…Contestar-esta-questão-nth-0--computador.png`. "Como estou indo" mostra o texto novo em `aluno--aluno-eu--computador.png`. Na tela não aparece nada além do que a tarefa pediu. A divergência de pasta e a mudança de `isSalvamentoIncerto` estão registradas na `techspec.md` §8 e no `cenarios.md` §1 RF3, além do `12_task.md`.

## test-engineer · 1ª rodada · APROVADO · 2026-12-04 04:07:16 · `tasks/prd-correcao-e-atencao/12_task.md`

VEREDITO: APROVADO

**Cenários exigidos:**
- **Caminho feliz:** o aluno marca uma alternativa e envia. O pedido leva só o número original e o índice original, e a frase aparece na questão, anunciada e com o foco.
- **Sem campo de texto:** a folha só tem as alternativas.
- **A alternativa do gabarito** não é oferecida, e as outras vêm na ordem em que o aluno as viu.
- **Uma frase por `situacao`:** as seis, e a mesma `situacao` com estados diferentes dá a mesma frase.
- **Questão com gabarito corrigido,** com e sem contestação.
- **Erros:** `JA_CONTESTADA`, 429, prazo estourado, conexão que cai, e erro com código mas que não é da API.
- **"Como estou indo":** a frase nova.
- **Casos de borda:** prova embaralhada; questão do resultado que não está na prova lida; gabarito relido com a folha aberta, tornando gabarito a alternativa marcada; folha fechada com o pedido ainda no ar; recusa do servidor que chega com a folha fechada.
- **Concorrência:** clique duplo em enviar.
- **Saída num toque:** cancelar, sem nada enviado, com o foco devolvido e a folha reaberta sem marca.
- **Permissão e isolamento:** não se aplicam a esta tarefa de tela. O alcance do aluno, a questão de outra escola e o transferido são das tarefas de API (7.0 e 8.0), em `cenarios.md` §1 e §2.

**Cobertos:**
- Cada linha da tabela de testes da `12_task.md` tem o seu teste, citado pelo nome. Os itens juntados por ponto e vírgula foram conferidos um a um: "429", "`JA_CONTESTADA`" e "a conexão que cai" estão em `Contestar.test.tsx`, e o prazo estourado está em `contestacao.test.ts`.
- Os textos esperados nos testes batem palavra por palavra com `cenarios.md` §4 ("Textos" e a tabela de "Erros").
- **Mutações:** conferi o `git diff` linha a linha contra os 59 blocos. Todo termo de condição novo em `Contestar.tsx`, `contestacao.ts`, `client.ts`, `Atividade.tsx` e `como-estou-indo.ts` tem bloco. Os três termos sem bloco têm motivo escrito e correto: `escolha !== undefined`, `questao.contestacao !== undefined` e `lido === undefined`. Em cada bloco o teste citado chega à cláusula. Por exemplo, a mutação da `posicao` em `Atividade.tsx` fica vermelha porque abre a folha da outra questão, e não por erro de carga.
- **Concorrência de verdade:** "dois cliques no mesmo instante" dá os dois cliques no mesmo `act`, com o pedido segurado. Ele prova uma contestação só, e as mutações da trava (`enviando.current`) e do `disabled` são provadas uma a uma.
- **Asserções sobre o resultado:** o corpo do POST, a contagem de releituras, o texto da região, o `aria-live`, o `document.activeElement` e o `disabled`.
- O "nada sai sem alternativa marcada" usa `fireEvent.submit` para passar por cima do botão desligado. Assim prova a guarda do `submit`, e não só o `disabled`.
- Não há `.skip`, teste comentado nem `any`. A rede é falsa via `fakeNetwork`, o que conta como mock do que está fora da web. Cliente de consultas, tela e folha são os de verdade. Não há IA envolvida.
- **Execução:** rodei `npx vitest run` em `apps/web/src/areas/aluno/contestacao`, `como-estou-indo.test.ts` e `Atividade.test.tsx`: 4 arquivos, 78 testes, todos verdes.
- A troca em `Atividade.test.tsx:511` (o seletor agora exclui o `tabindex="-1"`) mantém a regra original: nenhuma parada do Tab dentro da lista.

**Bloqueantes:** nenhum.

**Recomendações:**
1. `apps/web/src/areas/aluno/contestacao/Contestar.test.tsx:341` tem uma linha em branco duplicada.
2. O prazo estourado (`TEMPO_ESGOTADO`, com origem `cliente`) só está provado na unidade (`contestacao.test.ts`), e no componente só a conexão que cai. Um caso de componente com o 408 do cliente mostraria que a folha fecha e o resultado é relido também nele. Hoje isso é garantido pela mesma `falhaDaContestacao`.
3. No caso do 429 (`Contestar.test.tsx:277`), vale conferir também que a marca continua na alternativa depois do erro. Hoje o teste prova só que o botão religa, e não que a escolha não se perde.
4. Os estados da leitura do resultado com a contestação (carregando, erro) e os 360 px ficaram para o e2e da 11.0 (`e2e/aluno-contestacao.spec.ts`). Convém conferir na validação que a 11.0 cita os dois.

Arquivos auditados:
- tasks/prd-correcao-e-atencao/12_task.md
- apps/web/src/areas/aluno/contestacao/Contestar.tsx
- apps/web/src/areas/aluno/contestacao/Contestar.test.tsx
- apps/web/src/areas/aluno/contestacao/contestacao.ts
- apps/web/src/areas/aluno/contestacao/contestacao.test.ts
- apps/web/src/areas/aluno/como-estou-indo.test.ts
- apps/web/src/areas/aluno/Atividade.test.tsx

## pedagogia-reviewer · 1ª rodada · APROVADO · 2026-12-04 04:07:39 · `tasks/prd-correcao-e-atencao/12_task.md`

VEREDITO: APROVADO

Amostras avaliadas: 17 fotos da tela, as 6 frases de `situacao`, as 3 falhas de envio (`JA_CONTESTADA`, 429, prazo ou conexão) e a frase de "Como estou indo". Conferi contra `cenarios.md` §4, o contrato e o serviço de contestação. Não rodei os testes.

**O que está certo**
- As frases batem letra por letra com `cenarios.md` §4 e saem só da `situacao`. Nenhuma fala em nota, compara com colega ou diz quem decidiu.
- A folha tira a alternativa do gabarito e mantém as letras na ordem em que o aluno as viu. Na foto da folha da questão 2 aparecem A, C e D, com gabarito B. O servidor recusa a mesma alternativa pela mesma regra, o gabarito do lote.
- A 360 px, enunciado, efeito, pergunta, três alternativas, "Cancelar" e "Enviar a contestação" aparecem inteiros e na ordem certa. "Enviar" fica desligado sem marca e não há campo de texto.
- Esta tarefa não toca tutor nem IA, e não há gabarito errado nas amostras. Nível e distratores não se avaliam aqui, porque as questões são sintéticas ("Alternativa A").

Problemas por categoria:
- Clareza do que o aluno lê: 3 (recomendações 1 a 3).
- Mensagem de erro em caso raro: 1 (recomendação 4).
- Caminho de contestar: 1 (recomendação 5).
- Dado sintético da vitrine, anterior a esta tarefa: 1 (recomendação 6).

Exemplos concretos do que saiu errado:
- Na foto `aluno--aluno-atividades--Estequiometria-lista-sintética--computador.png`, a questão 1 diz "Contestação enviada. Quem dá a aula ainda vai responder.", mas não diz qual alternativa o aluno contestou.
- Na foto `...button-has-text-Contestar-esta-questão-nth-0--celular-1.png`, a lista pula de A para C. A folha não diz que B é a resposta atual.
- Na foto `...Estequiometria-lista-sintética--celular-1.png`, "Você respondeu 0 de 4 questões" aparece junto de "Você acertou 3 de 4 questões", com todas as questões como "Ficou em branco".

Ajuste sugerido no prompt ou na recuperação de contexto: não há prompt de IA nesta tarefa. Vale semear na vitrine as respostas por questão e uma contestação recusada e uma aceita. As fotos só mostram o estado `aberta`; os outros cinco avaliei apenas pelo código.

Bloqueantes: nenhum.

Recomendações:

1. **Mostrar a alternativa contestada.** Em `apps/web/src/areas/aluno/contestacao/Contestar.tsx:84-92` e `contestacao.ts:41-48`, o contrato já traz `contestacao.alternativa`, e a tela não a usa.
   - O cartão usa "Você marcou:" para a resposta da prova. Por isso "Depois, o gabarito foi corrigido para a alternativa que você marcou." (`contestacao.ts:47`) fica ambíguo quando o aluno contestou outra letra.
   - Na questão em branco, a frase aparece sob "Ficou em branco" e soa contraditória.
   - Sugiro uma linha "Você contestou marcando: C. …" e trocar o fim da frase por "a alternativa da sua contestação". A segunda mudança pede ajuste em `cenarios.md` §4.
   - Isso também ajuda o professor a defender a recusa diante de um pai.
2. **Dar contexto na folha.** Em `Contestar.tsx:63-74`, acrescentar "A resposta no resultado é: B. …" e, se houver, o que o aluno marcou na prova. A 360 px, a folha cobre o cartão que tinha essa informação.
3. **Avisar que é uma vez só.** O efeito em `contestacao.ts:13` não diz isso, embora o RF3 permita uma contestação por questão, sem desfazer. Sugiro "Você só pode contestar cada questão uma vez."
4. **Tratar a tela desatualizada.** Se o lote for reaprovado com a folha aberta e sem releitura, marcar o novo gabarito devolve `ENTRADA_INVALIDA`. O aluno lê "Alguns dados não estão corretos. Confira o que foi preenchido…" numa folha só de opções, e `contestacao.ts:64` não relê o resultado. Sugiro frase própria, "O resultado mudou. Confira de novo.", com `releia: true`.
5. **Manter um caminho para o resto.** Em `apps/web/src/areas/aluno/como-estou-indo.ts:15`, a frase nova segue a spec, mas tirou o "Fale com quem dá a aula". Depois de uma recusa, ou para dúvida que não seja de uma questão, a tela não indica a quem recorrer. Considere acrescentar "Para outra dúvida, fale com quem dá a aula." Os cartões de "Como estou indo" também não levam ao resultado da atividade.
6. **Corrigir o dado da vitrine** (fora do diff).
   - Em `e2e/support/governanca.ts:161-190`, `loteAprovado` grava a tentativa e os acertos sem as respostas por questão, o que gera a contradição das fotos. Um professor numa demonstração concluiria que a correção está errada.
   - No mesmo arquivo, as habilidades de `:37-39` não combinam com as listas: radiações em "Estequiometria" e ciclos biogeoquímicos em "Cinemática".

Arquivos principais, em ``:
- `apps/web/src/areas/aluno/contestacao/contestacao.ts`
- `apps/web/src/areas/aluno/contestacao/Contestar.tsx`
- `apps/web/src/areas/aluno/como-estou-indo.ts`
- `e2e/support/governanca.ts`

## frontend-reviewer · 1ª rodada · AJUSTES NECESSÁRIOS · 2026-12-04 04:08:11 · `tasks/prd-correcao-e-atencao/12_task.md`

VEREDITO: AJUSTES NECESSÁRIOS

Tela vista: sim (17 fotos lidas, cheia e vazia). Fiz também uma medição própria do erro de envio, que a vitrine não mostra. O `POST` foi respondido com 429 no próprio navegador e não chegou à API.

Estados: carregando, vazio, erro e com dado existem no código. O erro de envio da contestação fica fora da vista (bloqueante abaixo). Os e2e de estados e de 360 px ficaram para a 11.0.

Acessibilidade: ok, pelo código, pelas fotos e pelos testes de componente (não rodei os testes nem o axe).
- A folha tem `fieldset` e `legend`, e o efeito entra como descrição do diálogo.
- Há três rádios e nenhum campo de texto.
- Cancelar, Fechar e Esc saem num toque, e o foco volta a quem abriu.
- Depois de enviar, o foco vai à região `aria-live`.
- Cada botão repetido diz no nome acessível de qual questão é.

Chromebook fraco: ok. São até 20 questões, a folha só é montada quando aberta, não há upload, e o envio duplo é barrado. A rolagem a 1366 × 768 está na recomendação 4.

Celular: sem rolagem horizontal em 360 px, botões de 44 px e opções de 64 px. A folha abre de baixo, mas a mensagem de erro dela fica escondida.

Ação oficial protegida: sim. Para o aluno, nada é enviado sem alternativa marcada e sem tocar em "Enviar a contestação", e o efeito vem antes. A saída de IA continua com o selo "IA" e com quem aprovou.

## Bloqueantes

**1. A mensagem de erro do envio nasce abaixo da dobra da folha**, em `apps/web/src/areas/aluno/contestacao/Contestar.tsx:75`.

O `<p role="alert">` é o último item do miolo que rola, depois do enunciado, do efeito e das alternativas, e nada o traz à vista. Medi com o 429 e com os dados curtos da vitrine ("Enunciado sintético da questão 2", "Alternativa A"):

| Janela | Fim da área visível do miolo | Posição do alerta | O que o aluno vê |
|---|---|---|---|
| 360 × 640 | 506 px | 526 a 598 px | nada: toca em "Enviar a contestação", o botão volta e não aparece mensagem |
| 360 × 800 | 666 px | 606 a 678 px | mensagem cortada pelo rodapé |
| 1366 × 768 | 694 px | 466 a 538 px | mensagem inteira |

Com enunciado e alternativas de tamanho real, ela some também a 800 px de altura e pode sumir no Chromebook. Vale para o 429 e para todo erro que fica na folha. O comentário da linha 65 já reconhece que "o que fica no fim fica abaixo da dobra".

Fotos da medição:
- `/tmp/claude-1000/s/159122378269/scratchpad/medir/429-360x640.png`
- `/tmp/claude-1000/s/159122378269/scratchpad/medir/429-360x800.png`

Correção exigida:
- Deixar o erro sempre visível. Há dois caminhos. Um é levar o `role="alert"` para o `rodape` do `Sheet`, fora da área que rola, em largura total (`w-full`) acima dos botões e sempre montado com `empty:hidden`. O outro é rolar o alerta para a vista (`scrollIntoView({ block: 'nearest' })`) cada vez que a falha aparece, inclusive na segunda tentativa.
- Cobrir com teste que quebre se o erro voltar para fora da vista. O ideal é um e2e a 360 × 640 com o `POST` respondendo 429 e `toBeInViewport({ ratio: 1 })`, aqui ou escrito como caso obrigatório da 11.0. O jsdom sozinho não mede isso.

## Recomendações

1. `Contestar.tsx:54` e `:184`: tocar em "Cancelar" durante o "Enviando…" fecha a folha, mas o pedido segue. A questão continua mostrando "Contestar esta questão", sem sinal de envio, e depois vira "Contestação enviada". Mostrar "Enviando a contestação…" na região da questão enquanto o pedido está no ar.
2. A folha não mostra a resposta do gabarito que se contesta (o card fica coberto no celular, e a lista pula a letra B) nem avisa que cada questão só pode ser contestada uma vez. Acrescentar "O gabarito diz: B. …" e "Dá para contestar cada questão uma vez." muda os textos do `cenarios.md` §4.
3. `Contestar.tsx:88-93`: a situação da contestação tem o mesmo desenho do texto da explicação (foto `aluno--aluno-atividades--Estequiometria-lista-sintética--computador.png`, questão 1). Um bloco da família `info` ou um selo a destacaria.
4. A 1366 × 768 o resultado mede 830 px e o Eu 848 px.
   - O `prd.md` desta spec não tem RF com 1366, e a altura não vem deste diff: no resultado quem manda é a coluna das habilidades, com descrições longas da BNCC, e no Eu a frase trocada segue em uma linha.
   - Mesmo assim, o `docs/interface.md` diz que o Eu cabe com duas tarefas corrigidas, e o `cenarios.md` mantém o `paginaNaoRola` na tela do aluno. Vale registrar no `TODO.md` e conferir na 11.0 com descrição longa.
   - Em `Atividade.tsx:74`, a lista para cerca de 100 px antes do fim da coluna esquerda, e o botão da questão 2 fica cortado.
5. `ComoEstouIndo.tsx:51`: "Conteste no resultado da atividade." não leva a lugar nenhum. Um link para Tarefas, ou o título de cada atividade como link, encurtaria o caminho.
6. Vitrine, fora deste diff: o resultado mostra "Você respondeu 0 de 4 questões" e todas "Ficou em branco", mas "Você acertou 3 de 4". A semente sintética está incoerente e atrapalha ver a linha "Você marcou".

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-04 04:47:51 · `tasks/prd-correcao-e-atencao/12_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum novo nesta rodada. O diff só mexe na tela de contestar. O alerta de erro saiu do miolo da folha e foi para o rodapé, e a contestação feita ganhou um bloco `info`. Entraram também um teste de componente, um e2e a 360 × 640 e alterações em textos e documentos. O único pedido continua `{ questao, alternativa }`, como na 1ª rodada. Todos com autor humano? sim

Decisão autônoma sobre aluno: ausente. As frases da `situacao` não mudaram (`apps/web/src/areas/aluno/contestacao/contestacao.ts`), e a mudança de resultado continua dependendo de quem dá a aula aprovar a nova correção.

Aprovação registrada: ok. Na foto `.processo/vitrine/aluno--aluno-atividades--Estequiometria-lista-sintética--computador.png`, a saída de IA continua com o rótulo "Assistente · correção de objetiva", o selo "IA" e "Correção aprovada por … · 04/12, 03h22". O bloco novo (`apps/web/src/areas/aluno/contestacao/Contestar.tsx:88`) traz a frase da situação e a justificativa escrita por quem deu a aula. É texto de pessoa e por isso não leva selo de IA. Ele fica separado da explicação da questão, o que deixa mais claro de onde vem cada coisa.

Supervisão do tutor: ok. A tarefa não toca no tutor.

Autonomia declarada e visível: sim. Nenhum agente novo e nenhum nível alterado.

Os outros pontos da regra 70:
- **Nota em discursiva e redação (D46, D55):** não aparece. Nas fotos da folha (`…Contestar-esta-questão-nth-0--celular-1.png`) há só alternativas de objetiva, sem campo de texto, sem nota, conceito ou sugestão de nota. O resultado aparece como contagem.
- **Sair e uso excessivo (D59):** "Cancelar" e o "×" continuam à vista na folha. Com o erro no rodapé, o aluno vê por que o envio falhou em vez de tocar de novo sem resposta. O e2e novo (`e2e/aluno-atividade.spec.ts:164-196`) prova que o erro aparece inteiro e sem nada por cima.
- **Vigilância e medição do professor:** nada novo. A tela não infere nada sobre o aluno e não cria indicador.
- **O que a 1ª rodada exigia:** nada. A tarefa ainda está sem commit. Os arquivos de `apps/web/src/areas/aluno/contestacao/` são novos, e o hook de revisões ainda tem de registrar esta 2ª rodada.

Bloqueantes: nenhum

Recomendações:
1. As da 1ª rodada continuam no `TODO.md`, para a retro, e não bloqueiam:
   - a frase de "Como estou indo" (`apps/web/src/areas/aluno/como-estou-indo.ts:15`) não diz a quem recorrer quando a dúvida não é uma questão, por exemplo uma habilidade ou depois da recusa;
   - a vitrine se contradiz: mostra "respondeu 0 de 4" e "acertou 3 de 4", o que numa demonstração parece a IA inventando acertos.
2. Na 11.0, fotografar as situações `recusada` e `aceita_esperando`. Assim dá para ver na tela, e não só no código, duas coisas: que o bloco `info` com a justificativa não aparece como saída de IA e não diz quem decidiu (D85), e que o aluno lê "o resultado muda quando quem dá a aula aprovar".

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-04 04:48:07 · `tasks/prd-correcao-e-atencao/12_task.md`

VEREDITO: APROVADO

Esta é a segunda rodada. Na primeira, aprovada, não houve correção exigida. Conferi só o diff de `9a85b245` a `a28d3a2e` (`.processo/ordens/12_task-r2.diff`) e o que ele afeta. A mudança de código é pequena:

- **Aviso de erro:** o `role="alert"` do envio saiu do fim da área que rola e foi para o rodapé fixo da folha (`apps/web/src/areas/aluno/contestacao/Contestar.tsx:54-57`). Foi o bloqueante do `frontend-reviewer`.
- **Situação da contestação:** agora aparece num bloco da família `info` (`Contestar.tsx:84-92`). Só mudou a aparência.
- **Testes novos:** o prazo estourado no componente, o aviso fora da área que rola e a marca que continua depois do 429, em `Contestar.test.tsx`. E um e2e a 360 × 640, em `e2e/aluno-atividade.spec.ts:582-613`.
- **Resto:** um comentário de `client.ts` reescrito e os registros em `TODO.md`, `12_task.md`, `docs/interface.md` e `achados/`.

Campos pessoais tocados: nenhum novo. O texto do aviso de erro vem de constantes da tela (a frase do 429 e a do salvamento em dúvida), sem dado de pessoa. A contestação mostrada é do próprio aluno, com a frase da `situacao` e a justificativa, como na primeira rodada.

Fora da tabela de dados do docs/lgpd.md: nada. A contestação já está em `docs/lgpd.md:65`.

Autorização por objeto: ok. Não há rota nem consulta nova. O e2e responde ao `POST` da contestação no próprio navegador.

Logs: limpos. Nenhum `console` ou logger no diff, e nada vai para `localStorage` ou `sessionStorage`.

Auditoria: nada novo a exigir. O diff não traz nenhuma das ações da regra 20, item 10.

Envio externo: nenhum. Não há IA nesta tarefa.

Seed/fixture: sintético. Os testes usam a rede falsa e alternativas inventadas ("D. Cinco", "D. 6 mol"). O e2e cria o aluno pelo `criarAlunoComMatricula`, que já existia. As fotos mostram "Colégio sintético da vitrine cheia", "Aluno Sintético Caio f757101b" e "Professora Sintética Helena f757101b".

Fotos da tela: nenhum vazamento. Olhei duas.
- `aluno--aluno-atividades--Estequiometria-lista-sintética--computador.png`: o bloco da contestação mostra só "Contestação enviada. Quem dá a aula ainda vai responder.". Não diz quem decide (D85).
- `aluno--aluno-atividades-01a23fb7-…-Contestar-esta-questão-nth-0--celular-1.png`: a folha tem só o enunciado, o aviso de efeito e três alternativas, sem campo de texto. O nome de quem aprovou a correção já aparecia antes desta tarefa e foi tratado na primeira rodada.

Pergunta de fechamento: o código responde. Este diff não muda o que se guarda nem para onde vai. A contestação continua no arquivo do titular e sai com a eliminação do aluno.

Bloqueantes: nenhum.

Recomendações: nenhuma nova. As duas da primeira rodada (a justificativa do professor não citar outro aluno, e fotografar a situação `recusada`) seguem marcadas para a tarefa 11.0 na tabela de recomendações da `12_task.md`.

## infra-guardian · 2ª rodada · APROVADO · 2026-12-04 04:48:19 · `tasks/prd-correcao-e-atencao/12_task.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum. A rodada 2 mexe só na tela de resultado do aluno, fora da prova, e não toca em API, fila, banco ou IA.
Rate limit: ok. Esta rodada não mexe no limite. A rota da 7.0 continua com `@ContestacaoRateLimit()`, por aluno, além do limite por usuário e por escola. Na tela, o 429 continua na folha e não relê o resultado. O que mudou foi o lugar do aviso, que passou para o rodapé fixo em `apps/web/src/areas/aluno/contestacao/Contestar.tsx:54-57`.
Fila e prioridade: ok. Não há job.
Concorrência: protegida. Continuam valendo o `enviando.current`, o botão desligado durante o envio e o `JA_CONTESTADA` no servidor. O novo teste do prazo estourado mostra que o salvamento em dúvida relê o resultado e não reenvia (`Contestar.test.tsx`, "o prazo estourado no navegador…").
Índice e paginação: ok. Não há query nova.
Degradação de IA: não se aplica.
Migration: não se aplica.
Métrica e alerta: ok. Não há código novo no servidor nem alerta novo.
Bloqueantes: nenhum. A rodada 1 não exigiu correções.
Recomendações:
- O e2e novo a 360 × 640 em `e2e/aluno-atividade.spec.ts:582-614` só cobre o 429. O aviso de salvamento incerto fecha a folha e aparece na questão, então ele cai na medida à vista que a 11.0 já deve fazer em `e2e/aluno-contestacao.spec.ts`. Conferir isso na validação antes do pouso.
- O teste do prazo estourado avança o relógio falso pelo valor de `PRAZOS_DA_CHAMADA_MS.leitura`. Se `contestarQuestao` um dia passar a usar `tipo: 'prova'`, como recomendei na rodada 1, o teste precisa acompanhar a troca. Hoje ele passaria por acaso, porque 20 s é mais que os 10 s da prova.

Os arquivos de código na árvore de trabalho são idênticos aos do commit `a28d3a2`, que é o fim do diff auditado.

## pedagogia-reviewer · 2ª rodada · APROVADO · 2026-12-04 04:48:24 · `tasks/prd-correcao-e-atencao/12_task.md`

VEREDITO: APROVADO

Amostras avaliadas: 17 fotos da tela, em computador e celular, com a escola cheia e a vazia, e o diff `.processo/ordens/12_task-r2.diff`. Os arquivos de código que conferi (a pasta `contestacao/`, `Atividade.tsx`, `como-estou-indo.ts`, `client.ts` e `e2e/aluno-atividade.spec.ts`) são iguais aos do commit `a28d3a2e`. Rodei os testes de `contestacao/`, `como-estou-indo.test.ts` e `Atividade.test.tsx`: 79 passaram. Não rodei o e2e.

Correções exigidas de mim na 1ª rodada: nenhuma.

O que o diff muda para o aluno:
- **Erro do envio no rodapé da folha.** Os textos não mudaram. O aviso fica acima de "Cancelar" e "Enviar a contestação", e há um teste novo a 360 × 640 para o 429. Nenhuma foto mostra a folha com erro; avaliei essa parte pelo código e pelo teste.
- **Situação da contestação em bloco próprio.** Em `aluno--aluno-atividades--Estequiometria-lista-sintética--computador.png` e `--celular-1.png`, a frase "Contestação enviada. Quem dá a aula ainda vai responder." fica separada da explicação, inteira e legível.
- **Sem mudança no resto.** Na folha (`...Contestar-esta-questão-nth-0--computador.png` e `--celular-1.png`), enunciado, efeito, pergunta, as alternativas A, C e D (sem a B, do gabarito) e os dois botões aparecem inteiros e na ordem certa. A frase de "Como estou indo" é a do `cenarios.md` §4.

Problemas por categoria:
- Clareza do que o aluno lê: 1, novo nesta rodada (recomendação 1).
- Dado sintético da vitrine: 1, já registrado no `TODO.md`.
- Nível, distratores, gabarito, correção de discursiva e tutor: nada a avaliar ou nada errado. As questões são sintéticas e a tarefa não toca IA nem tutor.

Exemplos concretos do que saiu errado:
- Em `apps/web/src/areas/aluno/contestacao/Contestar.tsx:87-91`, frase do sistema, justificativa do professor e a frase "depois" passaram a ter o mesmo estilo. Antes, a justificativa vinha em `text-apoio`. Na `recusada_e_corrigida`, o aluno ou o pai pode ler "Depois, o gabarito foi corrigido para a alternativa que você marcou." como parte do que o professor escreveu. Vi isso pelo código, porque a vitrine só mostra o estado `aberta`.
- As fotos de Estequiometria e de Cinemática ainda mostram "Você respondeu 0 de 4 questões" e todas como "Ficou em branco", junto de "Você acertou 3 de 4" (ou 1 de 4). O problema vem da semente da vitrine e está no `TODO.md`.

Ajuste sugerido no prompt ou na recuperação de contexto: não há prompt de IA nesta tarefa. Vale semear na vitrine uma contestação recusada com justificativa, uma `recusada_e_corrigida` e uma aceita, para que esses textos sejam vistos na tela.

Bloqueantes: nenhum.

Recomendações:
1. Em `Contestar.tsx:87-91`, marcar a justificativa como fala de quem dá a aula (recuo, borda lateral ou aspas), para separá-la da frase do sistema que vem depois. Não muda nenhum texto do `cenarios.md`.
2. As recomendações da 1ª rodada (mostrar a alternativa contestada, dizer o gabarito na folha, avisar que só se contesta uma vez, lote reaprovado com a folha aberta, caminho para outras dúvidas e vitrine) estão registradas no `TODO.md`. Nada a acrescentar sobre elas.

## test-engineer · 2ª rodada · APROVADO · 2026-12-04 04:48:37 · `tasks/prd-correcao-e-atencao/12_task.md`

VEREDITO: APROVADO

Cenários exigidos: os mesmos da 1ª rodada, mais o bloqueante do `frontend-reviewer`: o erro do envio tem de ficar visível na folha a 360 × 640 quando o miolo rola. Entrou também a minha recomendação 2 da 1ª rodada: o prazo estourado testado no componente, não só na unidade.

Cobertos:
- **O erro do envio fora da área que rola:** são dois testes, e os dois quebram se o alerta voltar para dentro do miolo.
  - `Contestar.test.tsx` › "429: a frase fica na folha" confere que o alerta não fica dentro de `[data-painel-miolo]`. O bloco de mutação novo devolve o `<p role="alert">` ao miolo e cai nessa mesma asserção, então fica vermelho pelo motivo certo. A seção "Mutações" mostra 60 blocos e nenhuma linha sem bloco, e os blocos da `ContestacaoFeita` foram reescritos com as classes novas.
  - `e2e/aluno-atividade.spec.ts` › "na folha que rola, o erro do envio aparece inteiro sobre os botões, sem o aluno procurar" confere primeiro que a folha rola (`scrollHeight > clientHeight`), então o cenário chega à condição que causava o bug. Depois exige `toBeInViewport({ ratio: 1 })` do alerta e do botão "Enviar a contestação", `semNadaPorCima`, nenhuma rolagem para o lado e o axe. Com o alerta de volta no fim do miolo, esse teste fica vermelho.
- **O prazo estourado no componente:** é o caso novo "o prazo estourado no navegador…". O pedido só termina quando o próprio cliente o aborta, e o relógio é falso: avança `PRAZOS_DA_CHAMADA_MS.leitura`, que é o prazo usado por `contestarQuestao`, porque `atividades-do-aluno.ts:244` não passa `tipo`. O teste confere três resultados: a folha fecha, a região mostra o aviso de salvamento incerto e o resultado é relido duas vezes. Ele não depende de a máquina estar folgada.
- **A marca continua depois do 429:** coberto pela nova asserção de que "D. Cinco" segue marcada (era a minha recomendação 3).
- **A tabela de testes da `12_task.md`:** as duas linhas novas (o prazo estourado dentro da linha de `JA_CONTESTADA`, 429 e conexão, e a linha "o erro do envio à vista na folha") citam testes que existem com esses nomes. O caminho do "Como testar" foi corrigido para `contestacao/Contestar.test.tsx`.
- **Execução:** rodei `npx vitest run apps/web/src/areas/aluno/contestacao/Contestar.test.tsx` e os 17 testes passaram. Não há `.skip`, mock de IA nem asserção só de "rodou".
- **Mudanças só de texto e estilo:** o novo comentário em `client.ts` e o bloco `info` da `ContestacaoFeita` não acrescentam nenhuma condição, então não pedem bloco de mutação novo.

Bloqueantes: nenhum.

Recomendações:
1. Não rodei o e2e novo, para não subir o ambiente durante a revisão. Ele depende de a prova do fixture (`provaDa` e `diagnosticoDa` em `e2e/support/aluno.ts`) ter a alternativa "D. 6 mol" na questão 2 e um miolo que role a 640 px. A validação deve conferir que ele roda verde pela esteira (`node tools/ci/e2e.ts … e2e/aluno-atividade.spec.ts`).
2. O caso do prazo estourado chama `vi.useFakeTimers()` depois que a tela já montou. Se um dia o `abrirResultado` deixar um temporizador pendente, isso pode confundir a contagem. Hoje passa, e o `finally` devolve o relógio real.

Arquivos auditados:
- .processo/ordens/12_task-r2.diff
- apps/web/src/areas/aluno/contestacao/Contestar.test.tsx
- apps/web/src/areas/aluno/contestacao/Contestar.tsx
- e2e/aluno-atividade.spec.ts
- apps/web/src/api/atividades-do-aluno.ts
- tasks/prd-correcao-e-atencao/12_task.md

## revisor-geral · 2ª rodada · APROVADO · 2026-12-04 04:48:49 · `tasks/prd-correcao-e-atencao/12_task.md`

**VEREDITO: APROVADO**

**Escopo:** respeitado. O diff desta rodada só responde ao bloqueante do `frontend-reviewer` (o erro do envio ficava abaixo da dobra da folha) e a duas recomendações do `test-engineer`: o prazo estourado testado no componente e a marca que continua depois do 429. O resto do diff são registros: os achados, o `TODO.md` e a tabela de recomendações. Nada invade a 11.0.

**Aderência à Tech Spec:** ok.
- O `cenarios.md` §4 diz que o 429 "fica na folha". Continua ficando, agora no rodapé fixo da folha.
- O `docs/interface.md` (linha ~2555) foi atualizado na mesma tarefa.
- Não aparece divergência nova que pedisse mudança na `techspec.md`.

**Portão local:** carimbo válido. O `conferir` confirma typecheck, lint, segredo, dependências, unidade e alvo para o código atual. O e2e novo, `e2e/aluno-atividade.spec.ts:583`, passou no último log (`.processo/e2e-12h.log`, 78 de 78).

**Bloqueantes:** nenhum.

O que conferi no diff:
- **O erro na folha:** em `apps/web/src/areas/aluno/contestacao/Contestar.tsx:55`, o `role="alert"` saiu do miolo que rola e foi para o rodapé do `Sheet`. O rodapé tem `flex-wrap`, então o `w-full` põe o erro numa linha só dele, acima dos botões. O vazio continua escondido com `empty:hidden`.
- **O teste do componente:** `Contestar.test.tsx` agora confirma que o alerta não está dentro de `[data-painel-miolo]`. A mutação dessa mudança está registrada na `12_task.md`.
- **O e2e a 360 × 640:** ele garante que o miolo rola e testa o alerta com `toBeInViewport({ ratio: 1 })`, sem nada por cima. Faz o que o `frontend-reviewer` pediu.
- **Nas fotos:** o bloco `info` da contestação na foto `aluno--aluno-atividades--Estequiometria-lista-sintética--computador.png` corresponde a `Contestar.tsx:88`. Não aparece texto novo além do que o `cenarios.md` §4 prevê.

**Recomendações:**
- O comentário em `apps/web/src/areas/aluno/contestacao/Contestar.tsx:54` e a frase nova em `docs/interface.md` ("no fim do miolo que rola ele nascia abaixo da dobra a 360 px") contam o defeito antigo, e não como a tela funciona hoje. Esse histórico cabe no commit; o documento e o código podem dizer só "fica no rodapé fixo, fora do que rola".
- O comentário novo de `AVISO_DE_SALVAMENTO_INCERTO` em `apps/web/src/api/client.ts:37` ("A pergunta vale para qualquer pedido que escreve, de qualquer área") ficou bom. É a mesma recomendação do `revisor-geral` na 1ª rodada, e está atendida.

## frontend-reviewer · 2ª rodada · APROVADO · 2026-12-04 04:48:55 · `tasks/prd-correcao-e-atencao/12_task.md`

VEREDITO: APROVADO

Tela vista: sim (17 fotos lidas, cheia e vazia). Também medi o erro de envio, que a vitrine não mostra: o `POST` respondeu 429 dentro do próprio navegador e não chegou à API.

**Correção exigida na 1ª rodada: feita.** O `role="alert"` agora está no rodapé da folha, fora do miolo que rola, em largura total acima dos botões, sempre montado com `empty:hidden` (`apps/web/src/areas/aluno/contestacao/Contestar.tsx:55-57`).

| Janela | Posição do alerta | Botão de enviar | O que o aluno vê |
|---|---|---|---|
| 360 × 640 | 436 a 508 px | 580 a 624 px | mensagem inteira |
| 360 × 640, com enunciado alongado por mim no DOM | 436 a 508 px | 580 a 624 px | mensagem inteira |
| 360 × 800 | 596 a 668 px | 740 a 784 px | mensagem inteira |
| 640 × 360 (celular deitado) | 240 a 288 px | 300 a 344 px | mensagem inteira |
| 1366 × 768 | 624 a 696 px | 708 a 752 px | mensagem inteira |

Em todas as medidas não há rolagem lateral e os três botões têm 44 px.

- **Teste da correção:** o e2e "na folha que rola, o erro do envio aparece inteiro sobre os botões" mede a 360 × 640 com `toBeInViewport({ ratio: 1 })`. O log `.processo/e2e-12h.log` mostra que ele passou nos projetos `chromebook` e `celular`. O teste de componente também quebra se o alerta voltar para o miolo. Não rodei os testes.
- **Resto do diff:** a situação da contestação passou para um bloco da família `info`, separado da explicação, como as fotos mostram. O `docs/interface.md` foi atualizado, e o teste de componente do prazo estourado foi acrescentado.

Estados: ok. Carregando e erro eu não vejo na vitrine, e o e2e deles no fluxo continua previsto para a 11.0. O vazio de Tarefas e do Eu convida e diz o próximo passo.

Acessibilidade: ok pelo código, pelas fotos e pela medida. O erro continua em `role="alert"`, o foco fica em "Enviar a contestação" depois do 429 e a folha tem só rádios com `legend`. O e2e novo inclui a checagem do axe.

Chromebook fraco: ok. A rodada não acrescenta peso nem pedido. A 1366 × 768 o resultado mede 830 px e o Eu 848 px. O `prd.md` não tem RF com 1366, a altura não vem deste diff, e o item já está no `TODO.md` para conferir na 11.0.

Celular: sem rolagem horizontal em 360 px, ação principal de 44 px e nada que dependa de hover. A folha abre de baixo, com o erro à vista.

Ação oficial protegida: sim. Nada é enviado sem alternativa marcada e sem tocar em "Enviar a contestação", e o efeito aparece antes. A saída de IA continua com o selo "IA" e com quem aprovou.

Bloqueantes: nenhum.

Recomendações:
1. Com o erro no rodapé, o miolo encolhe. A 360 × 640 e a 640 × 360 a alternativa marcada fica quase toda escondida atrás do rodapé logo depois do 429. O aluno alcança rolando e a marca não se perde. Daria para trazê-la à vista quando a falha aparece, com `scrollIntoView({ block: 'nearest' })` (`Contestar.tsx`, `FolhaDaContestacao`).
2. Na 11.0, conferir que `e2e/aluno-contestacao.spec.ts` cobre carregando, erro e 360 px do fluxo, e fotografar as situações `recusada` e aceita, que a vitrine ainda não semeia.
3. As demais recomendações da 1ª rodada estão registradas no `TODO.md` ou destinadas à 11.0.

As fotos da minha medição estão em:
- `/tmp/claude-1000/s/159122378269/scratchpad/medir2/429-360x640.png`
- `/tmp/claude-1000/s/159122378269/scratchpad/medir2/429-640x360.png`
- `/tmp/claude-1000/s/159122378269/scratchpad/medir2/429-1366x768.png`
