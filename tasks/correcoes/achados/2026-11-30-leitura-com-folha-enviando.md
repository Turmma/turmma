# Achados das revisões — `tasks/correcoes/2026-11-30-leitura-com-folha-enviando.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-11-30 12:05:12 · `tasks/correcoes/2026-11-30-leitura-com-folha-enviando.md`

VEREDITO: APROVADO
Tabelas verificadas: nenhuma. A correção não traz migration nem mexe em schema. Só altera `apps/web` e o arquivo da tarefa.
Queries verificadas: nenhuma. O diff não toca repository, service nem controller. Os ids dos testes continuam UUID.
Teste de isolamento: não se aplica. A correção não cria módulo, endpoint nem consulta, então não precisa de teste de isolamento novo.
Bloqueantes: nenhum
Recomendações:
- `apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts:25`: falta um espaço depois do `=` (`TEXTO_SEM_CAMERA ='Sem câmera...'`). O formatador ou o lint da esteira vai apontar isso. É só formatação e não afeta o isolamento.

## privacy-guardian · 1ª rodada · APROVADO · 2026-11-30 12:05:21 · `tasks/correcoes/2026-11-30-leitura-com-folha-enviando.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum. A correção só altera a interface. `ContagensLocais.enviando` é um número derivado do estado das linhas e fica só em memória. A linha "Enviando: <nome>" já existia, e o nome aparece só ao professor que leu a folha, dentro da própria tela de leitura. O resumo de "Terminar a leitura?" mostra só números: "Em conferência", "Não enviadas" e "Enviando".

Fora da tabela de dados do docs/lgpd.md: nada. Não há migration, campo novo nem DTO novo.

Autorização por objeto: ok. Nenhuma rota ou repository foi mexido. O `PUT` de envio é o mesmo de antes, e no teste ele só é travado com uma promessa que nunca resolve.

Logs: limpos. Não entrou `console`, logger, `localStorage` nem `sessionStorage` em `apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx` nem em `apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts`. O aviso de fechar a aba (`beforeunload`) só impede a saída e não leva conteúdo nenhum.

Auditoria: nada a exigir. A tarefa não faz leitura por coordenação ou rede, exportação, alteração de nota, alteração de permissão nem aprovação de saída de IA.

Envio externo: nenhum. A leitura da folha continua no navegador, sem IA e sem guardar imagem (D89). "Recarregar a página" (`window.location.reload()`) não grava nem envia nada. Do ponto de vista da LGPD, perder a folha que estava "Enviando" agora é avisado antes, e isso só melhora a situação: nenhum dado sai por causa disso.

Seed/fixture: sintético. Os testes usam "Ana Souza", ids UUID fabricados e um `MediaStream` falso.

Pergunta de fechamento: a tarefa não muda o que o sistema guarda nem para onde envia. A resposta continua sendo a do arquivo do titular, como antes.

Bloqueantes: nenhum.

Recomendações:
- `apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts:25`: falta o espaço depois do `=` em `TEXTO_SEM_CAMERA ='...'`. É só formatação e não tem a ver com privacidade, mas o formatador ou o lint da esteira pode acusar.

## revisor-geral · 1ª rodada · APROVADO · 2026-11-30 12:05:22 · `tasks/correcoes/2026-11-30-leitura-com-folha-enviando.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok. Os três itens da triagem (b) de 30/11 estão em `techspec.md` §9 (linhas 200 e 252) e em `cenarios.md` §5, linha "Leitura" (linha 179), com os mesmos textos. A folha "Enviando" conta como pendente, a câmera ligada sem linha mostra a dica, a falha do leitor oferece "Recarregar a página" e há o caso com o `import()` rejeitando. O texto das contagens do RF14 continua igual, e o teste novo prova isso. Nenhum documento precisou mudar.
Portão local: carimbo válido (typecheck, lint, segredo, dependências, unidade, alvo)
Bloqueantes: nenhum
Recomendações:
- `apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts:25`: falta o espaço depois do `=` em `TEXTO_SEM_CAMERA ='Sem câmera…'`. A linha só foi tocada para abrir lugar à constante nova e saiu sem formatação. O lint não pegou.
- `apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx:624-625`: o `finally` devolve o mock com `vi.doMock(…, () => LEITOR_FALSO)` e repõe `location` com `vi.stubGlobal`. Funciona, mas depende da ordem dos testes. Um `afterEach` com `vi.unstubAllGlobals()` e `vi.doUnmock` no próprio `describe` isolaria o caso sem amarrar os outros a esse `finally`.
- `apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx:275`: a dica da câmera sem folha é um `<p>` sem `role="status"`. O leitor de tela não a anuncia quando ela aparece depois de a câmera ligar. Quem decide isso é o `frontend-reviewer`; fica só registrado.

## frontend-reviewer · 1ª rodada · APROVADO · 2026-11-30 12:05:27 · `tasks/correcoes/2026-11-30-leitura-com-folha-enviando.md`

VEREDITO: APROVADO
Tela vista: não. A vitrine não tem aplicação de prova no papel nem câmera, então revisei pelo código e pelos testes. A tela será vista na validação.
Estados: ok.
- A dica "Aponte a câmera para uma folha inteira, com o código à vista." só aparece com a câmera ligada e sem linha. Enquanto a câmera é pedida, o estado "Pedindo a câmera…" segue valendo, e a primeira linha da lista tira a dica.
- Os outros três estados não mudaram: carregando ("Preparando a leitura…"), erro e com dado. O estado de falha do leitor ganhou uma segunda saída.

Acessibilidade: ok.
- O aviso da falha do leitor continua com `role="alert"`.
- O diálogo "Terminar a leitura?" é `alertdialog`. O resumo ganhou o rótulo "Enviando" com o valor, e "Continuar lendo" segue antes do botão de confirmar.
- Os botões novos e o antigo são `Button` do sistema, com foco visível.
- A dica usa `text-sutil`, a mesma classe de texto secundário que a tela já usa.

Chromebook fraco: sem mudança de custo. As contagens são um `filter` a mais sobre a lista de linhas, que já era percorrida. "Recarregar a página" resolve o caso de rede ruim em que o navegador guarda o `import()` que falhou.

Celular:
- Os botões da falha do leitor ficam em `flex flex-wrap gap-2`, então quebram de linha em 360 px sem rolagem horizontal.
- Os dois botões têm `min-h-11`, ou seja, 44 px.
- A dica da câmera é um parágrafo com `p-3` dentro do cartão da câmera. Não há hover nem atalho.
- Não vi foto em 360 px, então a conferência visual fica para a validação.

Ação oficial protegida: sim.
- Esta correção é só de proteção de saída. Antes, a folha "Enviando" saía sem perguntar, e `fila.stop()` descartava a leitura sem aviso.
- Agora "Terminar a leitura", o "Voltar" e o aviso de fechar a aba contam `enviando` como pendência. O resumo mostra o que se perde, e cancelar vem antes do confirmar.
- Não há IA, nota nem saída de IA envolvida.

Execução dos testes: `LeituraDeFolhas.test.tsx` passou, com 53 testes verdes. Dois arquivos de teste, `leitura-de-folhas.test.ts` e `conferencia-de-folhas.test.ts`, não carregaram porque o pacote `@educa/shared` não resolve neste checkout (provavelmente sem build). É falha de ambiente, não do código da tarefa. Os `toEqual` com `enviando: 0` e o caso novo de contagem desses dois arquivos ficaram sem execução minha.

Bloqueantes: nenhum.

Recomendações:
- `apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts:25` tem `TEXTO_SEM_CAMERA ='Sem câmera...'`, com o espaço antes do `=` e sem espaço depois. O formatador deve reclamar. Rode o `prettier` ou o lint antes do commit. Não consegui rodar o `prettier` aqui.
- `LeituraDeFolhas.tsx:275`: a dica da câmera poderia ter `role="status"`, como o texto de "Sem câmera" logo acima. Assim o leitor de tela anuncia o que fazer quando a câmera liga.
- A linha "Enviando" do resumo aparece também com valor 0. Não atrapalha, mas poderia sumir quando for 0, para o diálogo mostrar só o que se perde.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-11-30 12:05:32 · `tasks/correcoes/2026-11-30-leitura-com-folha-enviando.md`

VEREDITO: APROVADO

Caminhos de escrita em `Nota`: nenhum nesta correção. A mudança fica só na tela (`apps/web`), na leitura de folhas. A rota que ela chama (`PUT …/papel/folhas`) só sobe o código da folha e as marcas, e nada em `apps/api/src` ligado a papel grava `notas` nem `lancadaPor`. Todos com autor humano? Sim, porque não há nenhum.

Decisão autônoma sobre aluno: ausente. A leitura não envolve IA (D83, D89). A mudança só mexe na conta do que está pendente ao sair, numa dica da câmera e num botão para recarregar.

Aprovação registrada: ok. Nenhuma saída de IA entra ou muda. A conferência da folha continua sendo escolha do professor, e o fluxo dela (16.0) não foi alterado.

Supervisão do tutor: ok. O tutor não é tocado.

Autonomia declarada e visível: sim. Nenhum agente entra e a declaração de nenhum muda.

Pontos da regra 70 que conferi no diff:
- **D59 / item 4b (sair não pode ser mais difícil que entrar):** "Terminar a leitura" e "Voltar" agora pedem confirmação também quando há folha "Enviando". A confirmação existe para não perder a leitura de uma prova (regra 80, item 6), não para segurar a pessoa no produto. Ela só aparece quando há pendência, e "Continuar lendo" e "Terminar a leitura" estão lado a lado no mesmo diálogo, sem passo a mais. Não fere a D59.
- **Item 7 (supervisão não é vigilância):** a dica "Aponte a câmera para uma folha inteira, com o código à vista." e a contagem `enviando` são estado local da fila de envio. Não medem nada sobre o aluno nem sobre o professor.
- **D45 / D64 (medir o professor não é vigiar):** nenhuma métrica nova, nada vai para a coordenação.
- **D55:** não se aplica. A prova no papel é objetiva, lida sem IA.

Bloqueantes: nenhum.

Recomendações:
- Em `apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts:25` falta o espaço depois do `=` em `TEXTO_SEM_CAMERA ='Sem câmera…'`. É só formatação, cabe ao `frontend-reviewer` e à lint.
- No `ConfirmarOFim` (`apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx:336`), o texto do efeito ("As folhas que ainda não foram enviadas ou conferidas precisam ser lidas de novo.") só cobre a folha "Enviando" de forma indireta. Ficou conforme a techspec §9; fica registrado para a retro, caso o professor estranhe.

## infra-guardian · 1ª rodada · APROVADO · 2026-11-30 12:05:49 · `tasks/correcoes/2026-11-30-leitura-com-folha-enviando.md`

VEREDITO: APROVADO
Caminho quente tocado: prova (só o frontend da leitura da prova no papel; nada de API, fila, IA ou migration mudou)
Rate limit: ok (nenhum endpoint novo nem alterado)
Fila e prioridade: ok (não há job novo)
Concorrência: protegida. A correção fecha a perda silenciosa de folha da regra 80, item 6. Agora sair da leitura confirma antes nos três casos: a folha que espera vaga, a folha que está no ar (os dois aparecem como `enviando` em `leitura-de-folhas.ts:124-125`) e a folha que voltou para a fila (`nao_enviada`, já contada). O PUT por código continua idempotente, porque nada mudou no envio.
Índice e paginação: ok (não se aplica)
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok (nada novo no servidor)
Bloqueantes: nenhum
Recomendações:
- `apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts:25`: falta o espaço depois do `=` em `TEXTO_SEM_CAMERA ='Sem câmera...'`. É só formatação: o lint ou o prettier da esteira devem acusar.
- Não consegui rodar os testes aqui. 14 dos 25 arquivos de `prova-no-papel/` param antes de executar com "Failed to resolve entry for package @educa/shared", porque o pacote não está compilado neste checkout. Os 174 testes dos outros arquivos passaram. Não compilei o pacote porque isso gravaria arquivos no checkout. O resultado de `LeituraDeFolhas.test.tsx`, `leitura-de-folhas.test.ts` e `conferencia-de-folhas.test.ts` precisa vir da esteira ou do `test-engineer`.
- O "Recarregar a página" aparece mesmo com folha pendente na lista. Nesse caso o navegador pergunta antes, pelo `useAvisoAoFechar`, então nada se perde sem aviso. Vale deixar isso registrado num caso de teste, se o `test-engineer` achar útil.

## test-engineer · 1ª rodada · APROVADO · 2026-11-30 12:06:16 · `tasks/correcoes/2026-11-30-leitura-com-folha-enviando.md`

VEREDITO: APROVADO

**Cenários exigidos:**
- **Caminho feliz da contagem.** Uma folha que espera vaga e outra que está no ar contam 2 em `enviando`. Com as respostas, a contagem cai para 1 e depois para 0. O texto das contagens (RF14) continua com as três de antes.
- **Folha "Enviando" ao sair.** A folha que a API não responde faz "Terminar a leitura" confirmar, faz o "Voltar" confirmar e faz o navegador avisar ao fechar a aba. O resumo de "Terminar a leitura?" mostra a linha "Enviando" com 1, e nenhum dos dois caminhos sai.
- **Dica da câmera, borda 1.** Enquanto a câmera é pedida, a dica não aparece.
- **Dica da câmera, borda 2.** Com a câmera ligada e nenhuma linha, a dica aparece. A primeira linha da lista a tira.
- **Leitor que não abre, borda de rede.** O `import()` do chunk rejeita. A tela mostra o aviso, "Tentar de novo" e "Recarregar a página", o leitor nunca abre e `location.reload` é chamado uma vez.
- **Permissão e isolamento:** não se aplicam. A correção só mexe na tela do professor; a regra de quem acessa a leitura não mudou, e nenhum dado de escola é tocado.
- **Concorrência:** a operação que importa é a fila com uma folha no ar e outra esperando vaga. O teste de unidade monta essas duas folhas pendentes ao mesmo tempo.

**Cobertos:** cada linha de "Teste que reproduz" tem o seu teste, citado pelo nome:
- `apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx`:
  - linha 179: a câmera ligada e nenhuma linha
  - linha 522: a folha "Enviando"
  - linha 603: o chunk que rejeita
- `apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts`, linha 184: a contagem `enviando`.

Rodei os três arquivos pela config da raiz: 128 de 128 verdes.

As 9 mutações conferem com o `git diff`, e cada cláusula nova tem o seu bloco:
- o termo `enviando` em `contagensDasLinhas`;
- os três termos de `pendencias`, um por bloco;
- a linha "Enviando" do resumo;
- `situacao === 'ligada'` e `semLinhas` da dica, um bloco cada, mais a remoção da dica inteira;
- o `onClick` de recarregar.

Cada bloco cai pelo motivo certo:
- Tirar `semLinhas` mostra a dica já durante "Pedindo a câmera…", e o primeiro `toBeNull` fica vermelho.
- Tirar `situacao === 'ligada'` deixa a dica depois de "Lida", e o último `toBeNull` fica vermelho.
- Tirar a linha do resumo faz `within(dialogo).getByText('Enviando')` lançar erro. A busca fica presa ao diálogo e não pega o "Enviando: Ana Souza" da lista.

As asserções olham para o resultado: `defaultPrevented`, o diálogo aberto e `history.back` nunca chamado. Não há `.skip` nem teste comentado. O `vi.doMock` só faz a fábrica do chunk lançar, que é exatamente a falha em teste; o `finally` devolve o leitor falso e o `location` original. Nada chama provedor de IA.

**Bloqueantes:** nenhum.

**Recomendações:**
1. Em `apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts`, linha 25, falta um espaço: `TEXTO_SEM_CAMERA ='Sem câmera…'`. É formatação, não muda o comportamento.
2. O teste do chunk que rejeita (`LeituraDeFolhas.test.tsx`, linha 603) confere que "Tentar de novo" aparece, mas não clica nele. Também não há caso em que o `import()` falha e a segunda tentativa passa. Hoje isso só está provado quando quem lança é `openLeitorDeFolha` (linha 583).
3. O caso do Worker que não abre (linha 583) não confere que "Recarregar a página" também aparece ali. O componente é o mesmo, então só fica implícito.
4. O alvo de 44 px dos dois botões (`min-h-11`) não tem asserção. Cabe à revisão visual ou ao e2e no projeto `celular`.
5. O teste da folha "Enviando" segura uma folha só, a que está no ar. A que espera vaga só aparece no teste de unidade. Um caso de tela com duas fotos, a segunda esperando vaga, fecharia o que diz o Sintoma 1.

## frontend-reviewer · 2ª rodada · APROVADO · 2026-11-30 14:01:51 · `tasks/correcoes/2026-11-30-leitura-com-folha-enviando.md`

VEREDITO: APROVADO
Tela vista: não (a vitrine não tem aplicação de prova no papel nem câmera, e a tela de leitura exige as duas). Revisei pelo código e pelos testes.
Estados: ok. O caso novo do diálogo de saída cobre a folha "Enviando", a folha que espera vaga e as que estão no ar. O Worker que não abre mostra "Recarregar a página". A dica da câmera sem folha fica como `role="status"`.
Acessibilidade: ok. `role="status"` em `LeituraDeFolhas.tsx:275` avisa o leitor de tela quando a câmera está ligada e sem folha à vista. O diálogo de saída continua sendo `alertdialog`.
Chromebook fraco: sem mudança. O diff desta rodada só mexe em texto, em um atributo e em testes. Não mexe em upload, compressão nem lista.
Celular: sem mudança de layout. O `<p>` mantém as mesmas classes, e o `role` não muda tamanho nem alvo de toque. Não pude confirmar a 360 px por foto.
Ação oficial protegida: sim. Sair com folha "Enviando" ou em espera passa pelo diálogo de confirmação, e o teste novo prova isso para as cinco folhas. Nada oficial acontece sem revisão.
Bloqueantes: nenhum. Conferi o diff desta rodada contra o código da árvore:
- `leitura-de-folhas.ts:25` já traz o espaço depois do `=` em `TEXTO_SEM_CAMERA`.
- `LeituraDeFolhas.tsx:275` traz o `role="status"`.
- `LeituraDeFolhas.tsx:508` traz o botão "Recarregar a página".
- O caso de tela com a folha que espera vaga existe em `LeituraDeFolhas.test.tsx`.

Recomendações (nenhuma bloqueia):
- O caso do chunk que rejeita ainda não clica em "Tentar de novo" nem prova a segunda tentativa passando. A Mesa já registrou isso no `TODO.md` (dono: Implementador).
- A dica `role="status"` aparece e some conforme a câmera enxerga a folha. Se ficar verbosa em leitor de tela, passe para `aria-live="polite"` num contêiner fixo. É só para observar na validação.
- Quando a tela puder ser fotografada (aplicação de prova no papel e câmera na vitrine), confira nas fotos a 360 px o diálogo de saída com a contagem "Enviando" e o botão "Recarregar a página".

## infra-guardian · 2ª rodada · APROVADO · 2026-11-30 14:02:20 · `tasks/correcoes/2026-11-30-leitura-com-folha-enviando.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum. O diff da 2ª rodada fica só no `apps/web`: um teste novo, um `role="status"`, um espaço depois do `=` e uma linha no TODO.md. Nada muda no servidor, na fila, na IA ou no banco.
Rate limit: ok, nenhum endpoint novo nem alterado
Fila e prioridade: ok, nenhum job novo nem alterado
Concorrência: protegida. O caso novo em `apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx:544` cobre cinco folhas: quatro com PUT no ar e uma esperando vaga. Ao sair, o aviso conta as cinco e não deixa a tela voltar. O limite de quatro envios ao mesmo tempo por professor continua coberto por teste.
Índice e paginação: ok, nenhuma query nova
Degradação de IA: não se aplica, a leitura da folha não usa IA (D83)
Migration: não se aplica
Métrica e alerta: ok, nada novo no caminho quente
Bloqueantes: nenhum. A 1ª rodada não exigiu correção. As quatro recomendações que a Mesa aplicou estão no diff, e a que ficou de fora foi para o TODO.md com dono.
Recomendações:
- Rodei aqui os testes da leitura. `LeituraDeFolhas.test.tsx` passa (54 de 54). `leitura-de-folhas.test.ts` e `conferencia-de-folhas.test.ts` nem chegaram a rodar: falham ao carregar porque o `@educa/shared` não está compilado neste andar (`Failed to resolve entry for package "@educa/shared"`). É problema do ambiente e não vem deste diff, mas esses dois arquivos foram alterados nesta tarefa. Antes do pouso, compile o shared e rode os dois para confirmar que passam.

## test-engineer · 2ª rodada · APROVADO · 2026-11-30 14:02:27 · `tasks/correcoes/2026-11-30-leitura-com-folha-enviando.md`

VEREDITO: APROVADO

**Cenários exigidos.** Nesta rodada confiro só o diff desde a 1ª rodada aprovada. Ela não deixou bloqueante para corrigir. Quatro recomendações foram aplicadas:
- espaço em `TEXTO_SEM_CAMERA`;
- `role="status"` na dica da câmera;
- novo caso de tela com a folha que espera vaga;
- "Recarregar a página" no caso do Worker.

**Cobertos.**
- O teste `as folhas "Enviando", a que espera vaga e as que estão no ar, contam todas ao sair` (`apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx:544`) prova o que a correção pede:
  - Antes de sair, o teste espera que haja exatamente 4 PUT no ar, então a quinta folha (Eva) fica de fato esperando vaga.
  - Nenhuma das cinco folhas está em conferência nem como não enviada. Sem `contagens.enviando > 0` em `LeituraDeFolhas.tsx:564`, o diálogo não abriria e o `findByRole('alertdialog')` falharia.
  - Se a folha que espera vaga não contasse como `enviando` (o mapa `esperando → 'enviando'` em `leitura-de-folhas.ts:124`), o resumo mostraria 4 e não 5, e o teste também falharia.
  - O teste confere o resultado, não só que rodou: o valor "5" na linha "Enviando" e `history.back` não chamado. O `vi.restoreAllMocks()` do `afterEach` (linha 109) desfaz os espiões de `history`.
- A asserção nova do caso do Worker (`LeituraDeFolhas.test.tsx:611`) confere o botão "Recarregar a página" na segunda causa de falha do leitor.
- `role="status"` (`LeituraDeFolhas.tsx:275`) e o espaço em `TEXTO_SEM_CAMERA` (`leitura-de-folhas.ts:25`) não mudam comportamento testado.
- A recomendação levada ao `TODO.md` está registrada com dono.
- `npx vitest run` em `LeituraDeFolhas.test.tsx`: 54 de 54 passam. Não há `.skip` nem mock que esconda a regra.

**Bloqueantes:** nenhum.

**Recomendações.**
1. Citar o novo caso de tela, pelo nome, na lista de testes de `tasks/correcoes/2026-11-30-leitura-com-folha-enviando.md` (perto da linha 30). Hoje a tela só cita o teste da contagem em `leitura-de-folhas.test.ts`, e a validação não acha o caso que prova os 5 no resumo.
2. Nenhum teste procura a dica da câmera pelo papel `status` (`getByRole('status')`). Assim, o `role="status"` aplicado pode cair sem ninguém ver. Basta trocar a busca por texto no caso da câmera sem folha.

## revisor-geral · 2ª rodada · APROVADO · 2026-11-30 14:02:28 · `tasks/correcoes/2026-11-30-leitura-com-folha-enviando.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum

Recomendações: nenhuma nova.

O que conferi nesta rodada:
- **Recomendações da 1ª rodada.** As quatro que a Mesa disse ter aplicado estão no código.
  - O espaço depois do `=` em `TEXTO_SEM_CAMERA`, em `apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts:25`.
  - O `role="status"` na dica da câmera, em `apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx:275`.
  - O caso de tela com cinco folhas: quatro "Enviando" no ar e a quinta à espera de vaga. Ele prova que a confirmação conta 5 em "Enviando" e que `history.back` não é chamado.
  - A asserção de "Recarregar a página" no caso do Worker que não abre. O botão já aparecia nesse caso, porque a mesma `AvisoDoLeitor` (`LeituraDeFolhas.tsx:495-513`) atende o Worker e o chunk; o que faltava era o teste.
- **Recomendações sem aplicar.** As outras foram para a seção "Recomendações sem aplicar" do documento da correção, cada uma com destino ou motivo. Uma delas foi para o `TODO.md`, com dono. Nenhuma recusa mexe em regra.
- **Mocks do teste novo.** Os espiões de `window.history` são desfeitos pelo `afterEach` com `vi.restoreAllMocks()` (`LeituraDeFolhas.test.tsx:108-109`), então não vazam para os outros casos.

## privacy-guardian · 2ª rodada · APROVADO · 2026-11-30 14:02:45 · `tasks/correcoes/2026-11-30-leitura-com-folha-enviando.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum campo novo. O diff só mexe na interface e nos testes do cliente: um texto ganhou espaço depois do `=`, a dica da câmera ganhou `role="status"`, o caso do Worker ganhou uma asserção e há um caso novo de tela.
Fora da tabela de dados do docs/lgpd.md: nada.
Autorização por objeto: ok. Nenhuma rota, repository ou query mudou.
Logs: limpos. O diff não acrescenta `console`, `logger`, `localStorage`, `sessionStorage` nem chamada de rede nova.
Auditoria: presente. A correção não traz ação que exija auditoria, e "Terminar a leitura" com folha "Enviando" segue perguntando antes de sair.
Envio externo: nenhum. A leitura da folha continua no navegador, sem IA e sem guardar imagem (D89).
Seed/fixture: sintético. O caso novo em `apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx:544-561` usa nomes inventados ("Caio Rocha", "Dora Alves", "Eva Costa"), códigos gerados por `codigo(n)` e fotos falsas (`foto('1.jpg')`).
Bloqueantes: nenhum.
Recomendações: nenhuma nova. Conferi o que a 1ª rodada pediu:
- `TEXTO_SEM_CAMERA` está corrigido em `apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts:25`.
- O `role="status"` está em `apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx:275`.
- O botão "Recarregar a página" sai de `AvisoDoLeitor`, em `LeituraDeFolhas.tsx:507-509`, e o caso do Worker agora o confere (`LeituraDeFolhas.test.tsx:611`). Não rodei os testes.
- A recomendação que não entrou está registrada no `TODO.md`, com dono.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-11-30 14:02:55 · `tasks/correcoes/2026-11-30-leitura-com-folha-enviando.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta rodada. O diff mexe só na tela da leitura de folhas no navegador (aviso, `role="status"`, espaço no texto), nos testes e no TODO.md. Todos com autor humano? Nesta rodada não há caminho novo. Os caminhos que já existiam não mudaram.

Decisão autônoma sobre aluno: ausente

Aprovação registrada: ok. O diff não traz saída de IA. A leitura da folha não usa IA (D83, D89), e o diff não toca em aprovação nem em lançamento de nota.

Supervisão do tutor: ok. O diff não toca no tutor.

Autonomia declarada e visível: sim. Nada mudou nesta rodada.

Bloqueantes: nenhum.

O que conferi na 2ª rodada:
- A 1ª rodada não exigiu nenhuma correção, então não havia o que cobrar.
- Conferi as quatro recomendações que a Mesa aplicou:
  - o espaço depois do `=` em `TEXTO_SEM_CAMERA` (`leitura-de-folhas.ts:25`);
  - o `role="status"` na dica da câmera (`LeituraDeFolhas.tsx:275`);
  - o caso de teste novo, em que a folha que espera vaga entra na conta do "Enviando" (5) e o "Voltar" não é chamado (`LeituraDeFolhas.test.tsx:544-561`);
  - o "Recarregar a página" no caso do Worker que não abre (`LeituraDeFolhas.test.tsx:610`).
- Procurei nos arquivos de produção alterados (`leitura-de-folhas.ts` e `LeituraDeFolhas.tsx`) por `nota`, `lancadaPor`, `aprova`, `conceito` e `sugest`. Nenhuma ocorrência. A tela não mostra nem sugere nota e não lança nada sem o professor (D55, regra 70 item 1).
- Não há nada que induza uso ou dificulte sair (D59). O caso novo reforça o contrário: sair com folha ainda em envio pede confirmação, para não perder a folha, e não prende o professor.
- Não há medida de comportamento do aluno nem do professor (regra 70 itens 7 e 8).

Recomendações: nenhuma nova. A que foi para o TODO.md (o caso do chunk que rejeita, com clique em "Tentar de novo") tem destino e dono e não bloqueia.

Arquivos relevantes:
- apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
- apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx
- apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
- TODO.md
