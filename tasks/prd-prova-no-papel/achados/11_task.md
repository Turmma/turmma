# Achados das revisões — `tasks/prd-prova-no-papel/11_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## frontend-reviewer · 1ª rodada · APROVADO · 2026-11-29 09:46:28 · `tasks/prd-prova-no-papel/11_task.md`

VEREDITO: APROVADO

Tela vista: sim. Li 8 fotos: o diálogo "No papel" no computador e no celular, em três momentos (topo, campo "Versões" com o seletor aberto, e erro de cada campo), mais o Criados vazio nos dois tamanhos. A escola cheia está coberta pelas seis fotos do diálogo. A vazia só tem a lista de Criados, porque ela não tem artefato para aplicar.

Estados: ok.
- Carregando: o diálogo e a página usam `LoadingState`, que o e2e espera sumir antes de medir.
- Erro: cada campo mostra o erro ao lado dele, e o erro da API sai pelo `errorText` e some ao corrigir e reenviar.
- Vazio: a foto vazia mostra "Nada gerado ainda", que convida ("Escolha uma ferramenta, ou peça ao Assistente no Início…") e traz o botão "Ir para ferramentas".
- Com dado: ok.
- Carregando e erro foram conferidos só pelo código e pelo e2e, porque a vitrine não os mostra.

Acessibilidade: ok.
- "Onde a turma faz a prova" é um `fieldset` com `legend`, com opções de rádio em `OptionCard`.
- "Versões" é um `Select` nativo com rótulo e a dica ligada por `aria-describedby`.
- Os erros têm ícone e texto, não só cor. O embaralhar tem `role="group"` e `aria-describedby` apontando para o erro.
- O foco no campo "Versões" está visível na foto.
- O e2e cobre `isFocusVisible` e `seriousViolations` (`e2e/professor-prova-no-papel.spec.ts:89`).

Chromebook fraco: ok.
- O diálogo é leve: não há lista longa, e o `Select` é o nativo.
- A primeira carga do e2e vai sem a rede do perfil (`loadUnthrottled`), e o motivo está declarado no arquivo.
- O diálogo rola por dentro e a página não rola a 1366 × 768, como diz a linha `Rolam` do prompt.
- Não há upload de imagem nesta tela.

Celular: ok.
- A 360 px não há rolagem horizontal nem texto cortado nas três fotos.
- Os cartões e os campos têm cerca de 48 px de altura, e o botão de confirmar tem altura de ação principal.
- Nada depende de hover.
- O e2e roda no projeto `celular`, com `horizontalOverflow` e `larguraExcedenteDoDialogo` iguais a zero, alvos de 24 px e botão de 44 px.

Ação oficial protegida: sim.
- O `ConfirmDialog` da família "oficial" mostra a atividade, a turma e as questões.
- Com a prova conferida, acrescenta a linha "Prova", que traz abertura, fechamento, "no papel" e as versões (`AplicacaoDoArtefato.tsx:~219`).
- Mostra também o efeito próprio do papel, `EFEITO_DE_APLICAR_NO_PAPEL` (`aprovar.ts:182`): cada aluno ativo recebe uma folha e uma versão, ninguém responde pelo sistema, e fica registrado que o professor aplicou.
- Nada oficial acontece sem essa confirmação.

Texto e vocabulário: português claro ("No computador", "No papel", "Versões", "Embaralhar questões"), sem termo técnico, id ou chave de tradução à vista. Nenhum texto fala em nota, e o e2e checa isso com `VOCABULARIO_DE_NOTA`. A tela não tem saída de IA. A pele segue o padrão (`OptionCard`, `Select` e `FormField` reaproveitados), e o `docs/interface.md` foi atualizado.

Bloqueantes: nenhum.

Recomendações:
- Nas fotos, "Abre em" e "Fecha em" aparecem como `mm/dd/yyyy`. É a localidade do Chromium de teste, e o campo `datetime-local` segue a do aparelho. Só vale conferir no aparelho real de uma escola de Joinville. O mesmo vale para o aplicar online, que já era assim.
- Nenhuma foto mostra o erro de "Versões" nem o do embaralhar (2 ou mais versões sem embaralhar), porque o fluxo fotografado usa 1 versão. Os dois estão cobertos pelo teste de unidade em `AplicacaoDoArtefato.test.tsx`. Uma foto com 3 versões fecharia a conferência visual do texto longo do embaralhar a 360 px.
- No computador, com os erros dos dois horários, o rodapé do diálogo fica parcialmente fora da janela a 1366 × 768 (foto do erro). O diálogo rola por dentro e a ação continua alcançável, então não bloqueia.

Arquivos relevantes:
- `apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx`
- `apps/web/src/areas/professor/atividades/prova-online.ts`
- `apps/web/src/areas/professor/atividades/aprovar.ts`
- `e2e/professor-prova-no-papel.spec.ts`

## infra-guardian · 1ª rodada · APROVADO · 2026-11-29 09:46:35 · `tasks/prd-prova-no-papel/11_task.md`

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
- O POST do papel passa pela mesma trava `decidindo` (`apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx:284-287`) e pelo mesmo `useMutation` que o aplicar online. Mas o teste de dois cliques (`professor-aplicacao.spec.ts`, e o "dois cliques no mesmo instante" da unidade) só cobre o caminho online. Vale um caso de `dblclick` com "No papel" marcado em `e2e/professor-prova-no-papel.spec.ts` que afirme um único pedido em `atividades-aplicadas`. Uma folha por aluno para cada aplicar extra custa mais que no online. A defesa de verdade é a do servidor (tarefa 2.0), então isto não bloqueia.
- O efeito no papel diz que "cada aluno ativo da turma recebe uma folha". Com 10 escolas, a geração dessas folhas acontece dentro do POST da 2.0, que esta tarefa não muda e eu não reauditei. Se a 12.0 ou outra tarefa passar a gerar o caderno ou o PDF das folhas, isso tem que ir para a fila de lote e não para o request.

A tarefa fica só na tela. Nenhum endpoint, consulta, job, chamada de modelo ou estado de servidor é novo. No papel, a lista do tempo adicional (`useInfiniteQuery` de alunos) não é montada, então não sai leitura a mais. O e2e novo não chama provedor de IA nem nenhum serviço pago.

## privacy-guardian · 1ª rodada · APROVADO · 2026-11-29 09:46:39 · `tasks/prd-prova-no-papel/11_task.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum campo novo. Esta tarefa só mexe na tela. O pedido passa a levar `modo` e `versoes`, que não são dado de pessoa. O `tempoAdicional` é adaptação e dado sensível (art. 11). No papel ele vai como `[]`, e o que o professor marcou antes de trocar de modo fica só no estado do componente. Esse estado é refeito a cada abertura em `apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx` (`openAplicar` volta a `FORMULARIO_VAZIO_DA_APLICACAO`).

Fora da tabela de dados do docs/lgpd.md: nada. Tudo o que a prova no papel guarda já está em `docs/lgpd.md`, linhas 60 a 64: a imagem da folha, o caderno e a folha impressos, `folha_resposta` com a versão sorteada, a origem da resposta e o tempo adicional. Todos com finalidade e retenção.

Autorização por objeto: ok. A tarefa não cria rota nem repository. O `POST /atividades-aplicadas` e a checagem de objeto dele são da 2.0 e não mudaram.

Logs: limpos. Não há `console` nem `logger` em `AplicacaoDoArtefato.tsx` nem em `prova-online.ts`. As mensagens de erro de campo são fixas ("Diga quando a prova abre.", `TEXTO_DA_VERSAO_FORA`, `TEXTO_DO_EMBARALHAR_DAS_VERSOES`) e não levam dado.

Auditoria: presente, sem nada novo a exigir. Aplicar não é nenhuma das ações que a regra 20, item 10, manda auditar. O efeito diz "Fica registrado que você aplicou", como já dizia antes.

Envio externo: nenhum. Não há IA nem provedor de terceiro no caminho.

Seed/fixture: sintético. O e2e usa `criarEquipeComSenha`, `criarAlocacaoDoProfessor` e `atividadeSintetica`, com datas de 2030. A unidade usa "Ana Souza", da fixture de antes.

Fotos da tela:
- `P--computador.png`, `P--celular.png`, `P-combobox-name-Versões--*.png`, `P-alertdialog-...--*.png`: no modo papel o diálogo mostra só a atividade, a turma ("2ºB cc42a9de"), o número de questões, os horários, as versões e o embaralhar. Não aparece nome, matrícula, nota nem a lista de quem tem tempo adicional. Essa lista só existe em "No computador" (`AplicacaoDoArtefato.tsx`, `{!noPapel && <TempoAdicionalPorAluno …/>}`). O texto "Cada aluno recebe uma versão. Nada no papel diz qual." confirma que a versão do aluno não aparece no papel. Com o erro de cada campo à mostra, nenhum erro carrega dado.
- `vazia--professora--professor-criados--*.png`: estado vazio, sem dado de pessoa. Escola e professora são sintéticas.

Pergunta de fechamento: responde. A tarefa não cria dado novo, e as tabelas da F6b (`folha_resposta`, `versao_da_prova`, origem da resposta) já entram no mapa e no arquivo do titular pelas linhas 62 e 63 do `docs/lgpd.md`.

Bloqueantes: nenhum.

Recomendações:
- No papel, o tempo adicional que o professor marcou é descartado sem aviso, porque "o tempo é o da sala". Não é falha de privacidade: o dado sensível deixa de sair, o que é o lado certo. Mas um aluno com direito a tempo adicional (D35) pode perdê-lo na prova no papel sem que o professor perceba. Vale levar ao `conformidade-reviewer` ou ao produto um aviso curto no modo papel, que não cite nenhum aluno, ou uma linha na Tech Spec dizendo que isso foi decidido.
- `e2e/professor-prova-no-papel.spec.ts`: o caso do pedido no papel não marca tempo adicional antes de trocar de modo. A ausência de `tempoAdicional` no pedido está provada só na unidade ("mesmo com os que o professor escreveu antes de trocar"). Marcar um aluno no e2e antes de passar para "No papel" e conferir o corpo com `toEqual` fecharia isso também ponta a ponta.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-11-29 09:46:56 · `tasks/prd-prova-no-papel/11_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta tarefa. A mudança é só de tela (o diálogo de aplicar, a conferência no cliente e o texto do efeito). Nenhum job, seed, importação ou webhook foi tocado, e o pedido do papel leva só `modo`, `versoes`, a janela, `embaralhar` e `tempoAdicional: []`. Todos com autor humano? Sim, porque não há escrita.

Decisão autônoma sobre aluno: ausente. O papel não tem leitura por IA nem consequência automática. Quem decide aplicar é o professor, ao confirmar.

Aprovação registrada: ok. O "Aplicar à turma" continua sendo um ato do professor, com confirmação e "Fica registrado que você aplicou, com a data e a hora" (`apps/web/src/areas/professor/atividades/aprovar.ts:742`). O fluxo de aprovação do artefato antes de aplicar já existia e não mudou. Nenhum agente ganhou a exceção da D47.

Supervisão do tutor: ok. A tarefa não muda nada no Tutor, e escolher entre prática e avaliativa continua igual.

Autonomia declarada e visível: sim, e a tarefa não mexe nela.

Supervisão não é vigilância (itens 7 e 9): nada novo. Não há medida de navegação nem de tempo. A tela só deixa de mostrar a lista de tempo adicional no papel, e ela continua sem dizer quem tem adaptação.

D55 e as fotos:
- `P--computador.png` / `P--celular.png`: rótulos "No computador" e "No papel", o efeito próprio do papel e nenhum termo de nota, conceito ou pontuação.
- `P-combobox-name-Versões--*.png`: "Versões" de 1 a 4, com "Cada aluno recebe uma versão. Nada no papel diz qual.". Não aparece duração nem tempo adicional.
- `P-alertdialog-...--*.png`: os erros aparecem ao lado de cada campo e são só de horário. Não há texto sobre resultado.
- `vazia--professora--professor-criados--*.png`: o Assistente aparece com o selo "IA". A tela não mudou nesta tarefa.

O e2e confere a ausência de `VOCABULARIO_DE_NOTA` no diálogo (`e2e/professor-prova-no-papel.spec.ts:86`).

Bloqueantes: nenhum.

Recomendações:
1. No papel, a descrição de "É avaliativa" ainda diz "(ou até o fim do tempo de quem recebeu mais)" (`apps/web/src/areas/professor/atividades/aprovar.ts:141`; aparece em `P--computador.png` e em `P--celular.png`). Como o papel não tem tempo adicional, essa parte não vale ali. É só texto e não muda a regra, mas convém confirmar na 12.0 ou na Tech Spec que a API pausa o Tutor da turma durante a janela do papel do mesmo jeito que na prova online. Não achei teste em `apps/api/src/tutor/tutor.int.test.ts` que cite `papel_foto`.
2. Quando a tela de leitura da folha chegar (12.0 em diante), o teste de vocabulário de nota e a marcação de que a leitura é feita sem IA (D83, D89) devem acompanhar essa tela, e não só o diálogo de aplicar.

## revisor-geral · 1ª rodada · APROVADO · 2026-11-29 09:47:11 · `tasks/prd-prova-no-papel/11_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido ("portão local válido para o código atual (typecheck, lint, segredo, dependencias, unidade, alvo)")
Bloqueantes: nenhum

O que foi conferido:
- **Tech Spec §9 e cenários §5:** "Onde a turma faz a prova", com "No computador" e "No papel". No papel aparecem "Versões" de 1 a 4, o texto "Cada aluno recebe uma versão. Nada no papel diz qual." e o embaralhar, sem duração e sem tempo adicional. As fotos mostram isso nos dois tamanhos.
- **Conferência na tela:** usa a mesma `camposInvalidosDaProva` da API. O pedido no papel (`modo`, `versoes`, `janela`, `embaralhar`, `tempoAdicional: []`) passa na conferência da 2.0. A duração e o tempo adicional que o formulário guarda não vão no pedido do papel.
- **Erro ao lado do campo:** a foto do celular mostra o erro de "Abre em" e de "Fecha em" ao mesmo tempo.
- **Aplicar de novo:** recomeça em "No computador" (`openAplicar` volta a `FORMULARIO_VAZIO_DA_APLICACAO`).
- **Segunda chamada:** continua com `FormularioDaProva`. Como esse formulário não tem `modo`, ela segue pelo caminho de antes.
- **Escopo:** o painel no papel (12.0) não foi adiantado.
- **Busca no diff:** não há `any`, `.skip`, `.only` nem `TODO`.

Recomendações:
1. **Textos novos fora do `cenarios.md` §5.** Três textos novos só estão no código e no `docs/interface.md`:
   - o efeito do aplicar no papel, `EFEITO_DE_APLICAR_NO_PAPEL` (`apps/web/src/areas/professor/atividades/aprovar.ts:183`);
   - a frase "A prova é no dia e no horário que você disser, e o tempo é o da sala." (`apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx:189`);
   - o trecho "no papel · N versões" do resumo.

   Não bloqueia: o efeito próprio é exigido pela regra 50, item 8, e o de antes ("podem responder") seria falso no papel. Mas os três textos deveriam entrar na linha "Aplicar" do §5, para a validação conferir contra a spec.
2. **`aprovar.ts` não está em "Arquivos previstos"** do `11_task.md`, nem o `prova-online.test.ts`. Vale acrescentar os dois na tabela.
3. **Descrição de "É avaliativa" desatualizada no papel.** Ela continua dizendo "(ou até o fim do tempo de quem recebeu mais)", e no papel não existe tempo adicional. A foto `P--computador.png` mostra isso junto com "No papel" marcado. Fica para a tarefa que trata o Tutor no papel, ou para um ajuste de texto.
4. **Dois estilos de opção no mesmo diálogo.** "Esta atividade é avaliativa?" usa um `label` com rádio montado à mão (`AplicacaoDoArtefato.tsx:388`), e "Onde a turma faz a prova" usa `OptionCard`, que fica visualmente diferente (foto `P--computador.png`). É um segundo jeito de fazer a mesma coisa na mesma tela; a decisão visual é do `frontend-reviewer`.
5. **Linha longa.** O `FormField` da duração virou uma linha só com mais de 200 caracteres (`AplicacaoDoArtefato.tsx:80`). Ficou mais difícil de ler que o bloco de várias linhas de antes, provavelmente para caber no formato dos blocos de mutação.

## test-engineer · 1ª rodada · APROVADO · 2026-11-29 09:47:38 · `tasks/prd-prova-no-papel/11_task.md`

VEREDITO: APROVADO

**Cenários exigidos:**
- **Caminho feliz no papel:** o pedido leva `modo: 'papel_foto'` e as versões, com a janela em UTC, sem `duracaoMin` e com `tempoAdicional: []`.
- **Modo por tipo de atividade:** "No computador" vem marcado ao abrir, a prática não pergunta onde a turma faz a prova, e o pedido no computador sai como antes, sem `modo`.
- **O que muda no papel:** somem a duração e o tempo adicional. O que o professor escreveu volta ao retornar a "No computador", e o pedido do papel nunca o leva.
- **Borda, versões:** valor fora de 1 a 4 (0, 5, 2,5, vazio, texto) é erro do campo "Versões". Com mais de uma versão e sem embaralhar, o erro é do embaralhar.
- **Borda, dois campos com erro ao mesmo tempo:** os horários e o embaralhar.
- **Borda, papel e depois "É prática":** sai como prática.
- **Recomeço:** reabrir volta a "No computador" sem o que foi escrito antes. Uma falha da API com o diálogo aberto some ao corrigir e enviar de novo.
- **Permissão e isolamento:** não se aplicam a esta tarefa, que é só tela, sem repository nem endpoint novo. Já estão na API da 2.0.
- **Concorrência (clique duplo em aplicar):** a trava `decidindo` não depende do modo.
- **Tela:** cabe a 1366 × 768, não rola na horizontal a 360 px, alvos de 24 e 44 px, foco visível, axe sem violação séria, nenhum texto fala em nota.
- **Privacidade:** o tempo adicional, que é adaptação e dado sensível, não vai no pedido do papel.

**Cobertos:**
- **Testes de unidade passando:** rodei os dois arquivos, `AplicacaoDoArtefato.test.tsx` e `prova-online.test.ts`, e os 62 casos passam. Os e2e não rodei, porque precisam do ambiente inteiro.
- **Tabela de testes:** cada linha tem o caso citado pelo nome e ele existe:
  - os oito casos novos em `AplicacaoDoArtefato.test.tsx`;
  - os cinco de "a prova no papel conferida antes de enviar" em `prova-online.test.ts`;
  - os cinco de `e2e/professor-prova-no-papel.spec.ts`.
  - A linha "segunda pessoa e resposta atrasada" traz o motivo de não se aplicar, e ele está correto: o formulário é `useState`, refeito a cada abertura.
- **Pedido no computador sem `modo`:** o caso já existente em `AplicacaoDoArtefato.test.tsx:372` compara o corpo inteiro com `toEqual`. Ele falharia se `modo` ou `versoes` vazassem para o pedido.
- **Asserções sobre o resultado:**
  - O corpo do POST é conferido com `toEqual` na unidade e no e2e.
  - O texto ligado a cada campo é conferido pelo `aria-describedby`, e o `aria-invalid` também.
  - A ausência de "nenhum pedido sai" é conferida pela contagem de POST igual a 0.
  - Cada asserção de ausência vem depois da positiva do mesmo estado.
- **Mutações:** os 23 blocos cobrem cada termo novo de `&&`, de ternário e de `if`, mais as fiações (`semDuracao`, `dica`, `erro`, `versoes` do resumo). Os dois motivos sem bloco estão corretos, porque os termos só estreitam o tipo: `horarios.janela === undefined` e `'modo' in formulario`. Conferi contra o `git diff` e não há cláusula nova sem bloco.
- **Proibidos:** nenhum `.skip`, nenhum teste comentado, nenhum `any`. Não há IA nesta tarefa. O mock é a API simulada do Assistente no e2e, que é o que está fora da tela, e não esconde a regra: a conferência usa `camposInvalidosDaProva` de `packages/shared`, a mesma da API.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **Linha 4 da tabela de testes** (`tasks/prd-prova-no-papel/11_task.md:49`): ela diz "o `400` da 2.0 no campo", mas o que se prova é a conferência da própria tela. Um `400` que viesse da API, por divergência futura entre a tela e a API, cairia na falha geral do diálogo, não no campo (`AplicacaoDoArtefato.tsx:383`). O desenho está justificado na autoconferência, item 4. Vale reescrever a coluna para "a conferência da tela, que é a da API", ou ter um caso com a API respondendo `400` e a falha aparecendo no diálogo.
2. **Clique duplo no papel:** não há caso dele (`AplicacaoDoArtefato.test.tsx`). A trava não depende do modo, então é cobertura extra, não buraco. Um "dois cliques no mesmo instante" com "No papel" fecharia o ponto para a 12.0, que vai depender de um jogo só de folhas.
3. **Corpo do segundo envio** (`e2e/professor-prova-no-papel.spec.ts:124`): o caso de recomeço conta 2 pedidos mas não confere o corpo do segundo. Um `toEqual` nele provaria que o reenvio é o mesmo pedido, com `modo` e `versoes`.
4. **Versão fora de 1 a 4 na tela** (`AplicacaoDoArtefato.test.tsx:183`): o caso só cobre o valor vazio, por `fireEvent`. Os outros valores ruins estão em `prova-online.test.ts:506`, o que basta. Pode ficar como está.

Arquivos auditados:
- `tasks/prd-prova-no-papel/11_task.md`
- `apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx`
- `apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.test.tsx`
- `apps/web/src/areas/professor/atividades/prova-online.ts`
- `apps/web/src/areas/professor/atividades/prova-online.test.ts`
- `e2e/professor-prova-no-papel.spec.ts`

## revisor-geral · 2ª rodada · APROVADO · 2026-11-29 10:01:46 · `tasks/prd-prova-no-papel/11_task.md`

**VEREDITO: APROVADO**

**Escopo:** respeitado. Desde a 1ª rodada só mudaram quatro arquivos, todos ligados às recomendações aplicadas: um caso novo na unidade, o corpo do segundo envio no e2e, a tabela e a autoconferência do `11_task.md`, e três itens no `TODO.md`. Os três arquivos da tela (`AplicacaoDoArtefato.tsx`, `aprovar.ts`, `prova-online.ts`) ficaram iguais, e o diff não puxa nada de tarefa futura.

**Aderência à Tech Spec:** ok. As três recomendações que pedem decisão de produto ou mudança no `cenarios.md` foram ao `TODO.md` com o Arquiteto como dono, e nenhuma foi decidida em silêncio na tarefa: o tempo adicional descartado no papel (D35) e os três textos novos fora do `cenarios.md` §5. A terceira, o rodapé a 1366 × 768, ficou para o Implementador quando a tela for tocada de novo.

**Portão local:** carimbo válido para o código atual (typecheck, lint, segredo, dependências, unidade, alvo).

**Bloqueantes:** nenhum.

**Conferência das quatro recomendações aplicadas:**
- **Coluna "O que prova" da linha de erro de campo** (`11_task.md:95`): agora diz que o erro vem da conferência da tela, que é a mesma `camposInvalidosDaProva` da API. Diz também que um `400` que ainda viesse da API cairia na falha geral do diálogo, e aponta para a Autoconferência 4.
- **"Arquivos previstos"** (`11_task.md:88-89`): agora traz `prova-online.test.ts` e `aprovar.ts`, este com o motivo (`EFEITO_DE_APLICAR_NO_PAPEL`).
- **Corpo do segundo envio no e2e** (`e2e/professor-prova-no-papel.spec.ts:124-128`): o corpo do reenvio é conferido com `toEqual` contra o corpo completo esperado e também contra o primeiro envio, então a falha anterior não altera o pedido. `atividade` e `turmaId` saem de `abrirOAplicarAvaliativo` (linha 45), e `JANELA_DA_PROVA` está definida na linha 20.
- **Dois cliques com "No papel" na unidade** (`AplicacaoDoArtefato.test.tsx:785-803`): os dois `click` caem dentro de um único `act`, antes de o botão ser desligado, então quem segura o segundo pedido é a trava. O caso espera um único POST, com `modo: 'papel_foto'` e `versoes: 2`. A Autoconferência 10 foi atualizada para citar esse caso. O arquivo não tem `.skip`, `.only` nem `TODO`.

**Recomendações:** nenhuma nova. As da 1ª rodada estão registradas na seção "Recomendações sem aplicar", cada uma com destino e motivo.

Arquivos conferidos:
- tasks/prd-prova-no-papel/11_task.md
- apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.test.tsx
- e2e/professor-prova-no-papel.spec.ts
- TODO.md

## test-engineer · 2ª rodada · APROVADO · 2026-11-29 10:01:50 · `tasks/prd-prova-no-papel/11_task.md`

VEREDITO: APROVADO

Cenários exigidos (rodada nova, só o diff desde a 1ª rodada):
- Dois cliques no mesmo instante em "Aplicar à turma" com "No papel" marcado mandam um pedido só, e esse pedido leva o modo e as versões (regra 80, item 7).
- No recomeço depois de um 503, o reenvio sai igual ao primeiro pedido, com o modo e as versões (pedido da 1ª rodada sobre o corpo do segundo envio).
- A tabela de testes e a autoconferência 10 do `11_task.md` citam os casos pelo nome.

Cobertos:
- `apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.test.tsx:785`, "dois cliques no mesmo instante em 'Aplicar à turma' com 'No papel' marcado mandam um pedido só…". Os dois `click()` vão no mesmo `act`, antes de a tela desligar o botão, então quem segura o segundo pedido é a trava `decidindo`. Ele confere que saiu um POST só e que o corpo traz `avaliativa: true`, `modo: 'papel_foto'` e `versoes: 2`. Rodei o arquivo filtrado por "No papel": 4 casos passaram, incluindo este.
- `e2e/professor-prova-no-papel.spec.ts:125-128`. O segundo envio é conferido com `toEqual` contra o corpo inteiro: janela em UTC, `versoes: 1`, embaralhar desligado e `tempoAdicional: []`. Há também `toEqual(primeiro)`, que prova que a falha anterior não mudou o pedido. `atividade` e `turmaId` vêm do `abrirOAplicarAvaliativo` (linha 45), e `JANELA_DA_PROVA` existe (linha 20).
- `tasks/prd-prova-no-papel/11_task.md`. Na seção "Arquivos previstos", `prova-online.test.ts` e `aprovar.ts` estão listados. A linha "erro de campo" explica onde o erro cai. A autoconferência 10 cita o caso novo.
- Mutações: o código de produção não mudou desde a 1ª rodada (`AplicacaoDoArtefato.tsx`, `aprovar.ts` e `prova-online.ts` estão iguais). Não há cláusula nova, e por isso não precisa de bloco novo. Não há `.skip`, teste comentado nem IA no diff.

Bloqueantes: nenhum.

Recomendações:
- Em `AplicacaoDoArtefato.test.tsx:801`, o caso marca "Embaralhar questões", mas o `toMatchObject` não confere o `embaralhar`. Pôr `embaralhar: { questoes: true, alternativas: false }` na asserção amarra o corpo inteiro que a professora montou.
- Em `e2e/professor-prova-no-papel.spec.ts:125-126`, a lista `api.pedidosEm(...)` é lida duas vezes. Dá para guardar a lista uma vez e conferir o tamanho e os corpos a partir dela. É só legibilidade.
