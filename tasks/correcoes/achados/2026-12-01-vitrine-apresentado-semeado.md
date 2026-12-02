# Achados das revisões — `tasks/correcoes/2026-12-01-vitrine-apresentado-semeado.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-01 22:55:53 · `tasks/correcoes/2026-12-01-vitrine-apresentado-semeado.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum campo novo. O que a correção muda é o conteúdo semeado de `validacao_do_lote.apresentado`, em `e2e/support/governanca.ts:45-72`. Ele leva só números e códigos da BNCC: não tem `alunoId`, nome nem matrícula, e `destaques` continua vazio. O schema estrito `loteApresentadoSchema` (`packages/shared/src/atividade/correcao.ts:103`) recusa a lista por aluno, e o teste novo passa a semente por ele.

Fora da tabela de dados do docs/lgpd.md: nada. A coluna e o contrato já existiam; nenhuma migration foi feita.

Autorização por objeto: ok. Nas fotos `vazia--professora--professor-aprovar-01a23475-...--computador.png` e `--celular.png`, a professora de outra escola abre o id da escola cheia e vê "Esta correção não está disponível". O texto não confirma que o registro existe e é o mesmo do 404 de outra turma, que `Aprovar.test.tsx` já prova. A tarefa não muda nenhuma rota nem nenhum repository.

Logs: limpos. O diff não tem nenhum log.

Auditoria: não se aplica. A tarefa não tem leitura por coordenação, exportação, alteração de nota nem alteração de permissão. A validação semeada mantém `confirmada_por` como professora sintética, então D56 continua coerente.

Envio externo: nenhum.

Seed/fixture: sintético. As fotos mostram "Colégio sintético da vitrine cheia b4b074ae", "Professora Sintética Helena 707d8e58" e "Estequiometria: lista sintética". O teste de tela usa `fakeNetwork` e devolve um lote montado em memória.

Fotos da tela, conferidas contra a regra 20:
- **Aprovar, computador e celular:** aparecem o nome da professora no selo da validação (é a própria pessoa logada e é o autor exigido por D56), contagens e o acerto médio. Nenhum nome de aluno aparece.
- **Resumo, computador 1 e 2:** aparecem a distribuição por faixa, o acerto por habilidade e uma tabela por questão. Tudo é agregado da turma, sem aluno identificado. Com um único corrigido, a faixa "3 acertos: 1 aluno" acaba identificando o aluno para quem o conhece. Mas quem vê é a professora da turma, que já tem acesso nominal à correção dele, então não vaza nada.

Bloqueantes: nenhum.

Recomendações:
- **A semente está incoerente na tela, mas isso não é da regra 20.** Na foto `professora--professor-aprovar-01a23475-...--Resumo--computador-1.png`, a distribuição diz "3 acertos: 1 aluno" e o acerto médio diz "3 de 4". Já a tabela por questão diz "0 de 1", "a: 0 · b: 0 · c: 0 · d: 0" e "em branco 1" nas quatro questões. A causa é que o lote aprovado mostra o resumo montado a partir das respostas (`correcao.service.ts:133,150`), e a semente não grava nenhuma resposta. O `apresentado` semeado com acertos 1, 1, 1, 0 fica só no registro da validação. Cabe ao `frontend-reviewer` ou ao `test-engineer` decidir se a semente deve gravar as respostas para a vitrine bater com o registro. Isso não expõe dado de ninguém.
- O item novo do `TODO.md` sobre `apps/api/test/escola-tutor.fixture.ts` (`RESUMO_SINTETICO`) está bem registrado e não precisa de mais nada nesta correção.

Pergunta de fechamento: a tarefa não muda nada no que o sistema guarda sobre o aluno nem no envio externo. O arquivo do titular e a lista de compartilhamento continuam como estavam.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-01 22:55:59 · `tasks/correcoes/2026-12-01-vitrine-apresentado-semeado.md`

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
- `e2e/support/governanca.ts:197`: a semente grava o `apresentado` sem passar pelo `loteApresentadoSchema.parse`, ao contrário do `aprovarLote`. Fazer o parse antes do `insert` quebraria a semente no momento em que ela grava. Hoje só o teste da vitrine pega uma semente que o contrato recusa, e isso acontece depois que ela já está no banco.
- `apps/web/src/areas/professor/atividades/Aprovar.test.tsx:155`: o teste espera de verdade o segundo da nova tentativa (`timeout: 4000`). Com fake timers ele fica mais rápido e não oscila numa máquina carregada.
- O mesmo `apresentado` inválido segue em `apps/api/test/escola-tutor.fixture.ts` (`RESUMO_SINTETICO`). Já está no TODO com dono. Se a correção for feita ali, a fixture pode usar a mesma função da semente.

Sobre a manhã de segunda: o diff mexe só na semente de e2e e da vitrine, em dois testes e no TODO, e não muda nenhuma linha de produção. A nova tentativa automática que o teste cobre já existia em `apps/web/src/api/query-client.ts:15`. Ela repete o pedido uma vez só, um segundo depois, e só para `ERRO_INTERNO`, `TEMPO_ESGOTADO` e `INDISPONIVEL_TENTE_DE_NOVO`. O 429 não é repetido, então sessenta turmas não multiplicam a carga quando a API recusa por limite. Nenhum teste chama provedor pago.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-01 22:56:20 · `tasks/correcoes/2026-12-01-vitrine-apresentado-semeado.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok. A correção não muda produto nem contrato; o `apresentado` semeado passa a seguir o `loteApresentadoSchema` como ele está.
Portão local: carimbo válido (typecheck, lint, segredo, dependências, unidade, alvo)
Bloqueantes: nenhum

Recomendações:
- **A tela da vitrine se contradiz, e a correção diz "Fora desta correção: nada".** Na foto `.processo/vitrine/professora--professor-aprovar-01a23475-edb0-7563-8403-5512c0eec74d--Resumo--computador-1.png`:
  - O resumo diz "Acerto médio 3 de 4" e "3 acertos: 1 aluno", com EM13CNT105 em 2 de 2.
  - A tabela "Por questão" diz "0 de 1" em todas as questões, "a: 0 · b: 0 · c: 0 · d: 0" e "em branco 1".

  A causa é o service. `apps/api/src/atividade/correcao/correcao.service.ts:133` monta o resumo de novo a partir de `correcao` e das respostas. A semente em `e2e/support/governanca.ts:177` (`loteAprovado`) grava a `tentativa_atividade` sem respostas, e a `correcao` com `acertos` 3 e `em_branco` 0. O `porQuestao` novo do `apresentadoDoLote` só aparece em `validacao.apresentado` e não é o que a tela desenha. O defeito já existia na semente. Ninguém o via porque a tela dava 500, e agora ele aparece na foto da validação. Registre no `TODO.md` com dono, ou grave na semente as respostas que batem com o `apresentadoDoLote`.
- **A frase "Por questão" engana.** A mesma foto mostra o aviso "Uma questão em que quase todos erram a mesma alternativa…" sobre uma tabela em que ninguém marcou nada. O efeito vem da mesma semente incoerente. Confira se o aviso é fixo ou se depende do dado, quando a semente for acertada.
- **O tipo de retorno é frouxo.** `e2e/support/governanca.ts:45` declara `{ resumo: object; destaques: [] }`. Tipar com `LoteApresentado` de `@educa/shared` faz o typecheck pegar a próxima mudança de contrato, que hoje só o teste de integração da vitrine pega.
- **A causa 3 ficou fora do `TODO.md`.** Na nova entrada do `TODO.md` sobre `apps/api/test/escola-tutor.fixture.ts`, vale citar também a causa 3 do documento: o intervalo de um segundo do `shouldRetry` com "Carregando…" na tela. Assim uma próxima foto tirada com a API em 500 não abre a mesma investigação de novo.

Arquivos auditados:
- `tasks/correcoes/2026-12-01-vitrine-apresentado-semeado.md`
- `e2e/support/governanca.ts`
- `tools/vitrine/escola.int.test.ts`
- `apps/web/src/areas/professor/atividades/Aprovar.test.tsx`
- `TODO.md`

## frontend-reviewer · 1ª rodada · APROVADO · 2026-12-01 22:56:21 · `tasks/correcoes/2026-12-01-vitrine-apresentado-semeado.md`

VEREDITO: APROVADO

Tela vista: sim. Li 8 fotos da tela Aprovar, em 1366 e 360 px: a escola cheia, a escola cheia depois de clicar em Resumo (duas partes em cada largura) e a escola vazia. As fotos de `01a2341d…` são de 21:18 e anteriores à correção, então não as usei. As de `01a23475…` são de 22:54 e 22:55, depois da correção.

Estados: ok
- **Com dado:** a foto mostra o lote aprovado carregando, em vez do 500. Aparecem o selo "IA", a "Validação registrada por Professora Sintética Helena… 01/12, 22h54" e as abas Destaques, Outras e Resumo.
- **Vazio:** a tela da escola vazia diz "Esta correção não está disponível" e explica quando a correção nasce e onde ela aparece ("Esperando você"). Diz o próximo passo e não pede desculpa.
- **Erro e carregando:** conferidos no código, não na foto. `Aprovar.tsx` já mostra `ErrorState` com "Tentar de novo" quando a leitura falha. O teste novo em `apps/web/src/areas/professor/atividades/Aprovar.test.tsx:155-168` prova o caminho do 500. Ele espera o "Carregando a correção…", depois o alerta, e por fim "Tentar de novo" levando de volta à correção. Isso explica a foto do primeiro 500, que pegou o intervalo da nova tentativa automática.

Acessibilidade: ok. A tela não mudou. Tem abas, `region` com nome e botão rotulado, e o teste novo busca por papel e nome. Não vi na foto nada ilegível ou sem contraste.

Chromebook fraco: sem mudança de código de tela, então sem regressão. A 1366 × 768 a aba Destaques cabe. A aba Resumo rola (1682 px) porque tem a tabela de questões. Não achei RF no `prd.md` nem regra no `docs/interface.md` que exija que o Resumo caiba. `docs/interface.md:581` fala de outra tela. Por isso não bloqueia.

Celular: ok. A 360 px não há rolagem horizontal. A tabela "Por questão" vira cartões. Nas fotos, a barra de baixo (Início, Turmas, Ferramentas, Criados) aparece sobre o card "Acerto médio". É efeito da barra fixa na captura de página inteira, e o e2e já confere a barra presa acima da barra de baixo. Não há nada em hover.

Ação oficial protegida: sim. O lote aprovado mostra a validação registrada, com quem, quando e o que ela guarda. A tela não mudou na parte de aprovar.

Bloqueantes: nenhum.

Recomendações:
1. **Vitrine incoerente na aba Resumo.** As fotos mostram "3 de 4 questões", distribuição com 1 aluno em 3 acertos e habilidades "2 de 2" e "1 de 2". Na tabela "Por questão", porém, as quatro questões têm "0 de 1" acertaram e 1 em branco.
   - **Causa:** `GET …/correcao` monta o resumo ao vivo, das linhas de `correcao` e das respostas, e não lê o `apresentado` gravado. A semente de `e2e/support/governanca.ts` (por volta das linhas 190-205) cria a linha de `correcao`, mas nenhuma resposta do aluno.
   - **Efeito:** quem olha a vitrine vê dois números que se contradizem na mesma tela. Não é produto, só dado sintético. Vale ir para o `TODO.md` e semear as respostas do aluno quando a vitrine for foto de validação.
2. **Texto do `apresentado` da tarefa.** `tasks/correcoes/2026-12-01-vitrine-apresentado-semeado.md` descreve o resumo semeado como completo. Ele passa pelo contrato, mas não bate com o que a tela calcula ao vivo (item 1). Vale uma frase dizendo isso.
3. **Bloco de mutação.** O bloco da tarefa remove `corrigidos: 1`. Isso prova que o teste da vitrine depende do resumo completo, mas só através do schema. Aceitável, já que não há linha de produção com condição.

Arquivos principais: `e2e/support/governanca.ts`, `tools/vitrine/escola.int.test.ts`, `apps/web/src/areas/professor/atividades/Aprovar.test.tsx`, `apps/web/src/areas/professor/atividades/Aprovar.tsx`, `apps/api/src/atividade/correcao/correcao.service.ts`.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-01 22:56:22 · `tasks/correcoes/2026-12-01-vitrine-apresentado-semeado.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum neste diff. A semente (`e2e/support/governanca.ts`) não grava `Nota`; grava `correcao`, `validacao_do_lote` com `confirmada_por = professora` e `entrega` aprovada com `decidida_por = professora`. Todos com autor humano? sim.

Decisão autônoma sobre aluno: ausente.

Aprovação registrada: ok. A tela mostra "Validação registrada por Professora Sintética Helena · 01/12, 22h54", na foto `professora--professor-aprovar-01a23475-edb0-7563-8403-5512c0eec74d--computador.png` (produzida em `apps/web/src/areas/professor/atividades/Aprovar.tsx:333-334`). O único caminho de produção que grava `apresentado` continua sendo `aprovarLote`, com `parse` antes de gravar (`apps/api/src/atividade/correcao/correcao.service.ts:208`).

Supervisão do tutor: o diff não toca o tutor.

Autonomia declarada e visível: sim. O diff não toca a governança, e a saída aparece como "Assistente · correção de objetiva" com o selo IA, em português comum, no computador e no celular.

Itens 7 a 9 (supervisão sem vigilância, nenhuma nota proposta em discursiva e redação, medir o professor sem vigiar): o diff não toca nenhum deles. A foto só mostra contagem de acertos de objetiva como diagnóstico. Não há nota, conceito, inferência emocional nem indicador de professor. O `quaseTodosAcertaram: false` e o `destaques: []` da semente não comparam o aluno com a turma. `docs/regulacao.md` não mudou.

Bloqueantes: nenhum.

Recomendações:
1. **O registro semeado não bate com o que a tela mostra.** `e2e/support/governanca.ts:51-54` inventa um `porQuestao` com alternativas marcadas (`porAlternativa`), `acertos` 1/0 e `emBranco: 0`. Só que a semente não grava resposta nenhuma: `governanca.ts:175` cria a `tentativa_atividade` sem respostas. O servidor monta o resumo da tela de novo a cada leitura (`correcao.service.ts:133,150`) e por isso mostra o contrário.
   - Na foto `...--Resumo--computador-1.png` e `...--Resumo--computador-2.png`, "Por questão" diz "0 de 1", "a: 0 · b: 0 · c: 0 · d: 0" e "em branco 1" nas quatro questões. A "Distribuição dos acertos", na mesma tela, diz "3 acertos: 1 aluno".
   - A frase "O registro guarda o que esta tela mostrou" (`Aprovar.tsx:343`) fica falsa na vitrine. É justamente a afirmação da D56 e do item 6 que se mostra em reunião.
   - Não é caminho de produção: lá o `apresentado` é montado pela mesma função da tela. Por isso fica como recomendação, não como bloqueante.
   - Correção sugerida: semear as respostas do aluno coerentes com `porHabilidade`, ou montar o `apresentado` pela própria `loteApresentado` do servidor.
   - O teste novo (`tools/vitrine/escola.int.test.ts`) poderia conferir que o `apresentado` gravado é igual ao que o servidor monta para aquele lote, e não só que passa pelo schema.
2. **A mesma fixture inválida continua em `apps/api/test/escola-tutor.fixture.ts` (`RESUMO_SINTETICO`).** Já está no `TODO.md`, com dono. Ao trocar, vale aplicar a mesma regra de coerência do item 1.

Arquivos auditados:
- e2e/support/governanca.ts
- tools/vitrine/escola.int.test.ts
- apps/web/src/areas/professor/atividades/Aprovar.test.tsx
- apps/api/src/atividade/correcao/correcao.service.ts (só lido, para entender o efeito)

## test-engineer · 1ª rodada · APROVADO · 2026-12-01 22:57:05 · `tasks/correcoes/2026-12-01-vitrine-apresentado-semeado.md`

VEREDITO: APROVADO

**Cenários exigidos** (é correção de semente e de teste de tela, sem código de produção):
- **Caminho feliz:** o lote aprovado da escola cheia passa por `loteApresentadoSchema`, e a tela Aprovar abre o lote aprovado.
- **Caso de borda 1:** com a API em 500, depois da nova tentativa automática a tela mostra o erro e "Tentar de novo", em vez de ficar em "Carregando…".
- **Caso de borda 2:** um lote gravado antes da F6/F6d continua legível. Os campos novos do contrato são opcionais; a regra é anterior a esta correção e não muda aqui.
- **Permissão e isolamento:** o id de outra escola responde "não está disponível". A foto da escola vazia mostra isso, e o teste de 404 já existia. Nenhum repository nem endpoint mudou.
- **Concorrência:** não se aplica, porque nada é gravado duas vezes nem em paralelo.

**Cobertos:**
- `tools/vitrine/escola.int.test.ts:154`, "o lote aprovado da escola cheia tem o apresentado que o contrato lê…". Lê as 3 linhas de `validacao_do_lote` da escola cheia e passa cada uma pelo mesmo `parse` que `validacaoParaATela` (`apps/api/src/atividade/correcao/correcao.service.ts:66`) faz. Também confere `corrigidos` e o tamanho de `porQuestao`. Com a semente antiga, `{ alunos, enviadas }`, o schema estrito recusa. O bloco de mutação do documento (tirar `corrigidos: 1`) chega à cláusula e o portão já o provou.
- `apps/web/src/areas/professor/atividades/Aprovar.test.tsx:155`, "erro 500: …". Falharia se o ramo `ErrorState` de `Aprovar.tsx:263` sumisse ou se a tela ficasse presa no carregamento. Rodei o arquivo: 43 de 43 verdes. Ele usa o `createQueryClient` real, então o `shouldRetry` não está escondido por mock.
- Sem `.skip`, sem teste comentado, sem provedor de IA.
- Não consegui rodar o teste de integração da vitrine: a subida da infra recusou porque havia jobs de pé. Para a mutação, confiei na prova do portão.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **A tela da vitrine mostra números que se contradizem.** Na foto da aba Resumo (`.processo/vitrine/professora--professor-aprovar-01a23475-…--Resumo--computador-1.png`), o acerto médio é "3 de 4 questões" e a habilidade EM13CNT105 está em "2 de 2". Mas a tabela "Por questão" mostra "0 de 1", "a: 0 · b: 0 · c: 0 · d: 0" e "em branco 1" nas quatro questões. A causa é que `e2e/support/governanca.ts › loteAprovado` grava `correcao` e `tentativa_atividade` sem as respostas por questão. O `GET …/correcao` monta o resumo ao vivo a partir das respostas (`respostasPorAluno`, `correcao.service.ts:127`), e não a partir do `apresentado`. Além disso, o `apresentado` semeado (questões acertadas, alternativa marcada) diverge do que a tela mostra. Isto não é lacuna de teste desta correção, mas a foto pode enganar o `frontend-reviewer` e a validação. Vale gravar as respostas da tentativa coerentes com `porHabilidade`, ou pelo menos registrar no TODO.
2. **O teste de 500 espera o relógio de verdade.** A nova tentativa leva 1 s reais, com `findByRole(..., { timeout: 4000 })`. A folga é razoável, mas o mesmo arquivo já usa `vi.useFakeTimers({ shouldAdvanceTime: true })` (linha 472), e com `advanceTimersByTimeAsync(RETRY_DELAY_MS)` o teste fica determinístico. Na mesma mudança, vale contar dois GETs de `/correcao` antes do alerta. Hoje o nome diz "depois da nova tentativa automática", mas o teste passaria igual se o `shouldRetry` deixasse de repetir `ERRO_INTERNO`.
3. **O nome do teste citado no documento é só o começo do nome real.** A seção "Teste que reproduz" corta o nome antes de ", e não fica em "Carregando…"". Convém citar o nome inteiro.
4. **O item novo do TODO cita só uma fixture.** Ele fala de `apps/api/test/escola-tutor.fixture.ts`. `apps/api/test/arquivo-do-titular.int.test.ts:190` também insere em `validacao_do_lote` à mão, sem passar pelo contrato. Hoje não é lido pela API, mas cabe na mesma linha do TODO.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-01 23:09:53 · `tasks/correcoes/2026-12-01-vitrine-apresentado-semeado.md`

VEREDITO: APROVADO

Escopo: respeitado

Aderência à Tech Spec: ok. É correção de semente e de teste, sem mudança de produção nem de contrato.

Portão local: carimbo válido. A mensagem do `conferir` foi "portão local válido para o código atual (typecheck, lint, segredo, dependencias, unidade, alvo)".

Bloqueantes: nenhum.

As três recomendações da 1ª rodada foram feitas:
- **Tipo do retorno:** `e2e/support/governanca.ts:49` agora devolve `LoteApresentado`, com import só de tipo. O e2e já fazia assim em `e2e/professores-envio.spec.ts:4`. O motivo de o `parse` não estar na semente está escrito na própria função e no documento.
- **Causa 3 no TODO:** a entrada da correção agora traz os dois tempos da tela, o "Carregando…" durante a nova tentativa automática e depois o erro com "Tentar de novo", e aponta o teste.
- **Resumo da vitrine no documento:** a seção "O que o resumo semeado não é" diz que o resumo semeado não bate com o que a tela calcula ao vivo. O resumo incoerente está no `TODO.md` com dono (Arquiteto) e prazo (antes da validação da F6d).

O que mudou desde a rodada aprovada:
- **Teste do erro 500 em `Aprovar.test.tsx`:** agora roda com relógio falso.
  - Prova que a tela lê uma vez, continua sem erro até `RETRY_DELAY_MS`, lê a segunda vez e só então mostra o erro.
  - `RETRY_DELAY_MS` já era exportado por `apps/web/src/api/query-client.ts:8`.
  - O `try/finally` devolve o relógio real mesmo se o teste falhar.
  - O mesmo padrão já existe em `Turma.test.tsx` e `Acompanhamento.test.tsx`.
- **Segundo bloco de mutação:** é coerente. Sem a repetição do `ERRO_INTERNO`, o erro aparece antes do prazo e o teste falha na verificação que exige a tela ainda sem erro.
- **Entrada do TODO:** agora cita também o insert feito à mão em `apps/api/test/arquivo-do-titular.int.test.ts:190`. Conferi, e a linha grava mesmo um `apresentado` só com `marca`.

Recomendações:
- O `afterEach` do arquivo poderia chamar `vi.useRealTimers()` para todos os testes, em vez de um `try/finally` em cada teste com relógio falso (há outro na linha 486). É só organização.

Arquivos auditados:
- apps/web/src/areas/professor/atividades/Aprovar.test.tsx
- e2e/support/governanca.ts
- TODO.md
- tasks/correcoes/2026-12-01-vitrine-apresentado-semeado.md

## test-engineer · 2ª rodada · REPROVADO · 2026-12-01 23:10:24 · `tasks/correcoes/2026-12-01-vitrine-apresentado-semeado.md`

VEREDITO: REPROVADO

Cenários exigidos (rodada 2: só o diff desde a 1ª rodada aprovada e as recomendações aplicadas):
- O teste do 500 com relógio falso: uma única leitura até o prazo, nenhum alerta antes do `RETRY_DELAY_MS`, a segunda leitura e só então o alerta com "Tentar de novo".
- A segunda mutação (`shouldRetry` sem `ERRO_INTERNO`) chega à cláusula pelo motivo certo.
- O nome inteiro do teste está no documento.
- A linha do `arquivo-do-titular.int.test.ts:190` está no TODO.
- O retorno de `apresentadoDoLote` é tipado pelo contrato.

Cobertos:
- O teste agora conta as leituras do `GET …/correcao`. Confere `leituras() === 1` e a ausência de `alert` antes do prazo, e depois `leituras() === 2` com o alerta. A asserção é sobre o resultado e não só sobre o código ter rodado.
- O bloco de mutação novo bate letra por letra com `apps/web/src/api/query-client.ts:19`. O vermelho cai em `expect(screen.queryByRole('alert')).toBeNull()`, que é o motivo certo: sem a nova tentativa, o alerta aparece antes do prazo.
- O nome completo do teste está no documento (`Revisar a correção: os estados › erro 500: …`).
- O TODO tem a linha do `arquivo-do-titular.int.test.ts:190`. A incoerência do resumo na vitrine foi para o TODO com dono e prazo.
- `apresentadoDoLote` devolve `LoteApresentado` (só o tipo), e o `parse` continua no teste da vitrine.
- `npx vitest run src/areas/professor/atividades/Aprovar.test.tsx` deu 43 de 43 verdes. Não há `.skip`, e o mock de rede não esconde a regra.

Bloqueantes:
- `apps/web/src/areas/professor/atividades/Aprovar.test.tsx:157` e `:168-169`: o teste só passa com a máquina folgada.
  - **O que está errado:** `vi.useFakeTimers({ shouldAdvanceTime: true })` faz o relógio falso andar junto com o tempo real, de 20 em 20 ms. A janela entre o agendamento da nova tentativa e a conferência da linha 169 é de só 100 ms (`advanceTimersByTimeAsync(RETRY_DELAY_MS - 100)`).
  - **De onde sai o tempo real:**
    - O `waitFor` da linha 166 espera pelo contador de leituras, que não muda o DOM. Por isso ele depende do intervalo de 50 ms, e esse intervalo só anda com o tempo real.
    - A nova tentativa é agendada quando o 500 chega, durante essa espera.
    - Qualquer engasgo de uns 50 ms a mais dispara a segunda leitura antes da linha 169. Isso inclui GC, workers do vitest em paralelo ou o WSL sob o e2e.
    - Nesse caso a linha 169 falha (`leituras()` vale 2) ou a linha 170 falha (o alerta já está na tela), sem nenhuma mudança no código.
  - **Correção exigida:** a margem não pode depender do tempo real. Basta uma das duas saídas:
    - (a) Avançar bem menos que o prazo antes de conferir, por exemplo `RETRY_DELAY_MS / 2`, e depois o resto. A mutação continua vermelha, porque sem a nova tentativa o alerta aparece antes de qualquer avanço.
    - (b) Tirar o `shouldAdvanceTime` e avançar o relógio de forma explícita também nas esperas.

Recomendações:
- `TODO.md:10`: a entrada junta dois assuntos, o `apresentado` inválido das fixtures e a explicação da foto com "Carregando…" por um segundo. A segunda parte é nota explicativa, não pendência com dono. Pode sair ou virar uma linha própria marcada `[x]`.

Arquivos citados:
- apps/web/src/areas/professor/atividades/Aprovar.test.tsx
- apps/web/src/api/query-client.ts
- tasks/correcoes/2026-12-01-vitrine-apresentado-semeado.md
- TODO.md

## revisor-geral · 3ª rodada · APROVADO · 2026-12-01 23:20:10 · `tasks/correcoes/2026-12-01-vitrine-apresentado-semeado.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum
Recomendações:
- Em `apps/web/src/areas/professor/atividades/Aprovar.test.tsx:157`, o relógio falso continua com `shouldAdvanceTime: true`, então o relógio ainda anda junto com o tempo real. A correção não elimina a dependência do tempo real. Ela só aumenta a folga de 100 ms para 500 ms (`RETRY_DELAY_MS / 2` com `RETRY_DELAY_MS = 1_000`), o que basta para o teste não falhar à toa. Se ele voltar a falhar de vez em quando, a saída que tira a dependência é ligar o relógio falso sem `shouldAdvanceTime` só nesse trecho, ou medir o atraso da nova tentativa por um `retryDelay` injetado. O veredito sobre isso é do `test-engineer`.
- O comentário em `Aprovar.test.tsx:168` tem uma linha só e é longo. Basta "Na metade do prazo da nova tentativa a tela continua carregando, sem erro". A explicação da folga fica melhor no documento da correção.
- A troca do `try/finally` por um `afterEach(() => vi.useRealTimers())` no arquivo já está registrada no `TODO.md` com dono. Nada a fazer agora.

Esta rodada mudou só três coisas, e conferi as três. O `Aprovar.test.tsx` agora testa o meio do prazo da nova tentativa, que era a correção pedida pelo `test-engineer`. O `TODO.md` separou a entrada da fixture, que continua aberta, da nota sobre a foto, que foi fechada, e ganhou a linha da recomendação da 2ª rodada. O documento da correção ganhou a mesma recomendação e as linhas de revisão. Nenhum código de produção foi alterado.

## test-engineer · 3ª rodada · APROVADO · 2026-12-01 23:20:18 · `tasks/correcoes/2026-12-01-vitrine-apresentado-semeado.md`

VEREDITO: APROVADO

Cenários exigidos: o lote aprovado da escola cheia tem um `apresentado` que o contrato aceita, sem o 500 na vitrine. Com a API em 500, a tela Aprovar faz uma leitura, mostra "Carregando…" até a nova tentativa automática, faz a segunda leitura e só então mostra o alerta com "Tentar de novo", que lê de novo e mostra a correção. Com 429, o erro aparece na hora, sem nova tentativa.

Cobertos:
- **A correção exigida foi feita como a opção (a).** Em `apps/web/src/areas/professor/atividades/Aprovar.test.tsx:169` e `:172`, a espera passou a ser `RETRY_DELAY_MS / 2` e depois o resto (`RETRY_DELAY_MS` vale 1000, em `apps/web/src/api/query-client.ts:8`).
  - **Folga contra o tempo real:** entre o agendamento da nova tentativa e a conferência das linhas 170 e 171, o relógio falso pode andar com o tempo real por até 500 ms, contra os 100 ms da rodada anterior. A folga cobre qualquer engasgo plausível do `waitFor` de 50 ms.
  - **Segunda leitura garantida:** o avanço total depois do `waitFor` é de `RETRY_DELAY_MS`, contado a partir de um instante já posterior ao agendamento. A segunda leitura acontece com certeza antes da linha 173.
- **A mutação continua vermelha pelo motivo certo.** O segundo bloco do documento corta `ERRO_INTERNO` do `shouldRetry`. Sem a repetição, o alerta aparece na primeira leitura, e a asserção declarada em `falha:` (`expect(screen.queryByRole('alert')).toBeNull()`, agora na linha 171) é a que cai, nos 500 ms. O bloco não precisou mudar.
- **O teste passa:** rodei `npx vitest run src/areas/professor/atividades/Aprovar.test.tsx -t "erro 500"` uma vez, sem carga na máquina.
- **A recomendação do TODO foi aplicada.** A entrada que juntava dois assuntos virou duas: a pendente, das fixtures (`TODO.md`), e uma `[x]` própria sobre a foto com "Carregando…". A recomendação do revisor-geral (2ª) ganhou linha própria, com dono.
- O resto do diff desde a rodada anterior não toca código nem teste.

Bloqueantes: nenhum.

Recomendações:
- O teste ainda usa `shouldAdvanceTime: true`, então a folga continua vindo do tempo real, só que agora larga. Quem tocar o arquivo pode tirar a opção e avançar o relógio de forma explícita também no `findByText` e no `waitFor` (a opção (b)). Fica junto da linha já registrada no TODO sobre o `afterEach(() => vi.useRealTimers())`.
- O comentário da linha 168 está longo. Basta dizer que a metade do prazo ainda está antes da nova tentativa.

Arquivos:
- apps/web/src/areas/professor/atividades/Aprovar.test.tsx
- tasks/correcoes/2026-12-01-vitrine-apresentado-semeado.md
- TODO.md
