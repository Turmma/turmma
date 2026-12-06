# Achados das revisões — `tasks/correcoes/2026-12-06-situacao-da-redacao-no-aluno.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-06 18:38:18 · `tasks/correcoes/2026-12-06-situacao-da-redacao-no-aluno.md`

VEREDITO: APROVADO

A mudança altera um único texto de tela, calculado no navegador a partir de um campo que o contrato já trazia. Não cria campo novo, não mexe em rota, log, armazenamento ou envio para IA. Não encontrei nada que viole a regra 20 ou o `docs/lgpd.md`.

Campos pessoais tocados: nenhum. A decisão usa só `MinhaAtividade.questoes`, que é a contagem de questões objetivas da atividade e não é dado da pessoa. O texto novo é uma constante fixa (`TEXTO_DA_DEVOLUTIVA`, em `apps/web/src/areas/aluno/atividades.ts:106`). Ele não traz devolutiva, nível, nota nem nome; só manda o aluno abrir a atividade.

Fora da tabela de dados do docs/lgpd.md: nada. A tarefa não cria campo novo nem migration.

Autorização por objeto: ok. Nenhuma rota foi criada ou mudada. A lista continua vindo de `/aluno/atividades`, que devolve só as atividades do próprio aluno. Nas quatro fotos aparecem só dados do aluno logado e da escola dele: nenhum colega, nenhuma média da turma, nenhuma lista de quem entregou.

Logs: limpos. A mudança não acrescenta nenhum log.

Auditoria: não se aplica. É a leitura do próprio aluno, não há exportação nem alteração de nota ou de permissão.

Envio externo: nenhum.

Seed/fixture: sintético.
- O teste usa ids UUID fixos e não traz dado de pessoa (`apps/web/src/areas/aluno/atividades.test.ts:35-45`).
- As fotos mostram "Aluno Sintético Caio bf24bce0", "Aluno Sintético Téo d319a72a" e "Colégio sintético da vitrine cheia/vazia" (`.processo/vitrine/aluno--aluno-atividades--computador.png`, `.processo/vitrine/vazia--aluno--aluno-atividades--computador.png`).

Regra 70 / D55, porque a mudança é sobre redação e discursiva: o texto novo só diz que a correção foi aprovada e que há uma devolutiva de quem dá a aula. Não diz o que a correção achou e não atribui nada à IA. Antes da aprovação, nas situações `enviada` e `encerrada`, a redação continua sem anunciar devolutiva. O teste trava isso (`atividades.test.ts:43-44`).

Pergunta de fechamento: não muda nada. A tarefa não cria dado guardado nem destino de envio. O que o sistema guarda sobre o aluno e para onde enviou continua respondido pelos mesmos caminhos de antes (arquivo do titular e `ExecucaoAgente`).

Bloqueantes: nenhum.

Recomendações:
- Na atividade só de discursiva ou de redação, a linha de apoio calculada em `apps/web/src/areas/aluno/atividades.ts:102` (`resumoDaAtividade`) vai mostrar "0 questões", porque `questoes` conta só as objetivas. Não é problema de LGPD: fica para o `frontend-reviewer` e para a retro.
- A vitrine não tem uma atividade só de discursiva ou de redação aprovada, então o texto novo não aparece em nenhuma foto. Vale acrescentar esse caso à vitrine sintética, para que a próxima rodada veja o que o aluno de fato recebe.

## frontend-reviewer · 1ª rodada · APROVADO · 2026-12-06 18:38:21 · `tasks/correcoes/2026-12-06-situacao-da-redacao-no-aluno.md`

VEREDITO: APROVADO
Tela vista: sim (4 fotos lidas, cheia e vazia, computador e celular). Nenhuma mostra a atividade só de discursiva ou de redação aprovada, que é o caso da correção. Revisei essa parte pelo código e pelo teste.
Estados: ok. A mudança é só de texto. Carregando e erro não mudaram e eu não os reauditei. Os estados vazio e com dado, vistos nas fotos, estão como antes: o vazio convida ("Quando quem dá a aula passar uma atividade para a turma, ela aparece aqui") e a lista mostra os itens.
Acessibilidade: sem mudança. O texto novo está no mesmo `<span>` de `Atividades.tsx:40` e não mexe em foco, rótulo nem contraste.
Chromebook fraco: sem impacto. É uma função pura que escolhe entre duas strings.
Celular: ok nas fotos de 360 px. Não há rolagem horizontal. As linhas quebram em várias linhas e o selo "CORRIGIDA" cabe na largura. O texto novo ("A correção foi aprovada. Abra para ler a devolutiva de quem dá a aula.") tem o mesmo tamanho do antigo e não deve alterar o layout.
Ação oficial protegida: sim (não se aplica). A mudança não cria nem altera ação oficial. O texto fala em "correção aprovada" só depois da aprovação, e não diz nada do que a correção achou.
Bloqueantes: nenhum.

Conferi o código:
- `apps/web/src/areas/aluno/atividades.ts:105-118`: a linha `if (atividade.questoes === 0) return TEXTO_DA_DEVOLUTIVA` fica depois dos retornos de `para_fazer`, `em_andamento`, `enviada` e `encerrada`. Só `com_diagnostico` chega a ela.
- Com `questoes > 0`, inclusive objetiva mais discursiva, o texto de sempre continua, e ele é verdadeiro.
- O texto novo não fala de acerto, habilidade, nota nem conceito. Isso atende D55 e a regra 70 item 2a. Também não inclui conteúdo gerado por IA sobre o texto do aluno.
- `detalheDaSituacao` só é usada em `Atividades.tsx:40`. O texto "acertos por habilidade" que sobrou em outros arquivos é de telas diferentes, e nelas se refere a objetiva.
- O teste em `atividades.test.ts:35-45` cobre os quatro casos: `questoes = 0` aprovada, objetiva aprovada, `enviada` com `questoes = 0` e `encerrada` com `questoes = 0`. Ele inclui a asserção negativa por regex. A mutação declarada na correção, que remove a linha do `questoes === 0`, derruba a primeira asserção.
- O texto usa português do Brasil e não tem termo técnico.

Recomendações:
- A foto não mostra o caso novo, porque a vitrine não tem atividade só de discursiva ou de redação. Vale a validação olhar uma assim.
- `atividades.ts:115` mostra "Você respondeu 0 de 0" para uma atividade só de discursiva ou de redação em andamento, já que `questoes` conta só as objetivas. Isso já existia e está fora do escopo desta correção. Convém registrar no TODO.
- O texto novo não diz que é a devolutiva da professora que está lá, mas "de quem dá a aula" já segue o padrão do produto.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-06 18:38:34 · `tasks/correcoes/2026-12-06-situacao-da-redacao-no-aluno.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta tarefa. A mudança altera só o texto de `detalheDaSituacao` em `apps/web/src/areas/aluno/atividades.ts:105-118`. Todos com autor humano? sim (não há caminho novo).

Decisão autônoma sobre aluno: ausente.

Aprovação registrada: ok. O texto novo só aparece em `com_diagnostico`, depois que a professora aprovou. Em `enviada` e `encerrada`, a linha continua sem dizer o que a correção achou e sem avisar que existe devolutiva. O teste novo cobre os dois casos (`atividades.test.ts`, casos '10' e '11').

Supervisão do tutor: ok. Não é afetada.

Autonomia declarada e visível: sim. Não é afetada.

Bloqueantes: nenhum.

O que conferi da regra 70 e da D55:
- **Quem escreveu a devolutiva.** O texto novo, "A correção foi aprovada. Abra para ler a devolutiva de quem dá a aula.", diz que a devolutiva é da professora, e não da IA. Isso confere com o contrato: o `corrigirRespostaDiscursivaRequestSchema` e o `discursivaDoDiagnosticoSchema` ficam em `packages/shared/src/atividade/discursiva.ts:126-153`, a devolutiva vem no corpo do PUT de quem corrige e sai acompanhada de `corrigidaPor`. Nenhum texto sugere que a IA corrigiu, avaliou ou opinou sobre a redação.
- **Nota e conceito.** O texto não fala em nota, conceito nem pontuação. O teste trava isso com `not.toMatch(/acert|habilidade|resultado|\bnotas?\b|conceito/i)`, e o teste que já existia ("nenhum texto da lista fala em nota, conceito…") continua passando por todas as situações.
- **Atividade com objetiva e discursiva.** Continua dizendo "acertos por habilidade". Isso é verdade para a parte objetiva e não sugere nota para a parte discursiva.
- **Fotos da tela** (`.processo/vitrine/aluno--aluno-atividades--computador.png`, `aluno--aluno-atividades--celular.png`, `vazia--aluno--aluno-atividades--computador.png`, `vazia--aluno--aluno-atividades--celular.png`): nenhuma mostra nota, conceito ou sugestão de nota. Não há saída de IA sem marca nem nada que induza uso. Sair está à vista ("SAIR" na barra lateral e no topo, no celular). Como a vitrine não tem atividade só de discursiva ou de redação aprovada, o texto novo não aparece em nenhuma foto. Para esse texto, só o teste unitário serve de prova.

Recomendações:
1. **Atividade aprovada sem devolutiva.** A devolutiva pode ficar vazia (`devolutiva: ... .nullable()` em `packages/shared/src/atividade/discursiva.ts:80` e `:153`), e a correção pode ter só o nível de cada critério. Nesse caso, o texto "Abra para ler a devolutiva" promete algo que não está lá. Não fere a regra 70, mas o texto fica impreciso. Uma opção que cobre os dois casos: "A correção foi aprovada. Abra para ver a correção de quem dá a aula.". Também dá para decidir pelo dado, se o contrato da lista passar a trazê-lo. Deixo para o `revisor-geral` e o `frontend-reviewer` decidirem.
2. **Exemplo na vitrine.** Incluir na vitrine uma atividade só de redação já aprovada, para que a próxima rodada de fotos mostre esse texto como ele chega ao aluno.

## test-engineer · 1ª rodada · APROVADO · 2026-12-06 18:38:46 · `tasks/correcoes/2026-12-06-situacao-da-redacao-no-aluno.md`

VEREDITO: APROVADO

Cenários exigidos:
- **Caminho feliz:** a atividade só de discursiva ou de redação, com a correção aprovada (`com_diagnostico`, `questoes = 0`), pede para ler a devolutiva e não fala de acerto, habilidade, resultado, nota ou conceito.
- **Borda 1:** a atividade com objetiva, mesmo junto de discursiva, continua dizendo "acertos por habilidade".
- **Borda 2:** antes da aprovação (`enviada` ou `encerrada`), a redação não fala da correção nem diz que há devolutiva.
- **Borda 3, a premissa do dado:** `questoes` conta só as objetivas e vale 0 na atividade só de redação, e não fica nulo.
- **Permissão e isolamento:** não se aplicam. A mudança é só de texto numa função pura do front. Não há rota, query nem dado novo.

Cobertos:
- **Os três primeiros cenários:** todos estão no teste `apps/web/src/areas/aluno/atividades.test.ts` › "a atividade só de discursiva ou de redação, aprovada, manda ler a devolutiva e não fala de acerto nem de habilidade" (linhas 35 a 45). As asserções são sobre o texto exato e sobre o que ele não pode dizer, e não só sobre o código ter rodado.
- **A premissa do dado:** está provada pelo lado da API.
  - A lista lê `jsonb_array_length(conteudo -> 'questoes')` em `apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts:235`.
  - A discursiva fica num array separado, `discursivas`.
  - A redação é criada com `questoes: []` em `apps/api/src/atividade/discursiva/aplicar-com-discursiva.int.test.ts:47` e em `resposta-discursiva.int.test.ts:215`. Como o array existe vazio, o valor é 0, e não nulo.
- **A mutação:** o bloco da seção "Mutações" corresponde à única condição nova do `git diff`, em `atividades.ts:117`. Sem essa linha, `detalheDaSituacao(redacao)` volta a dizer "acertos por habilidade", e a asserção citada falha pelo motivo certo, porque o cenário chega à cláusula.
- **O teste:** rodei `atividades.test.ts` e passou (35 de 35).
- **O que não há:** nenhum `.skip`, nenhum mock, nenhuma chamada a IA e nenhuma operação concorrente.

Bloqueantes: nenhum.

Recomendações:
1. A mesma atividade só de redação ainda mostra dois textos que não fazem sentido para ela. Nenhum é desta correção, mas convém registrar no TODO:
   - em andamento, aparece "Você respondeu 0 de 0. Dá para continuar de onde parou." (`detalheDaSituacao`, ramo `em_andamento`, `apps/web/src/areas/aluno/atividades.ts:114`);
   - na lista, aparece "Química · 0 questões" (`resumoDaAtividade`, `apps/web/src/areas/aluno/atividades.ts:102`).
2. O item do `TODO.md:5690` dizia que faltava um campo em `MinhaAtividade`, mas a correção mostrou que `questoes` já basta. Ele deve ser marcado como feito, apontando para este documento.
3. O teste do item 9 da regra 50 ("nenhum texto da lista fala em nota...", linha 47) só cobre `questoes: 8`. Hoje a asserção da linha 39 protege o texto novo, mas incluir `questoes: 0` no laço deixaria a proteção no teste geral também.

Documento da tarefa: `tasks/correcoes/2026-12-06-situacao-da-redacao-no-aluno.md`

## revisor-geral · 1ª rodada · REPROVADO · 2026-12-06 18:38:50 · `tasks/correcoes/2026-12-06-situacao-da-redacao-no-aluno.md`

VEREDITO: REPROVADO

Escopo: respeitado

Aderência à Tech Spec: divergência no resultado do aluno. A Tech Spec diz que a devolutiva é opcional, e o texto novo da lista promete uma devolutiva que pode não existir.

Portão local: carimbo válido (typecheck, lint, segredo, dependências, unidade, alvo)

Bloqueantes:

1. `apps/web/src/areas/aluno/atividades.ts:106` e `:117`. O texto novo, "A correção foi aprovada. Abra para ler a devolutiva de quem dá a aula.", é falso em dois casos que a spec permite:
   - **Correção só com o nível.** A `techspec.md:246` diz "devolutiva vazia com nível avisa, sem travar". A coluna é `devolutiva text null` (`techspec.md:59`). O próprio resultado tem o caso "a correção sem devolutiva mostra os níveis" (`15_task.md:227`).
   - **Redação toda em branco que ninguém comentou.** O caso existe em `15_task.md:58`: "a em branco que ninguém comentou não tem rubrica, devolutiva nem 'Corrigida por'".

   Nos dois casos o aluno abre a atividade e não encontra devolutiva nenhuma. É o mesmo defeito que esta correção veio tirar: a linha promete algo que a tela não tem. O texto antigo prometia acerto e habilidade; o novo promete devolutiva.

   **Correção exigida:** um texto que valha para toda atividade aprovada sem objetiva, sem prometer devolutiva. Por exemplo, "A correção foi aprovada. Abra para ver a correção de quem dá a aula." Outra saída é decidir pelo que a API devolve, mas isso pede campo novo no `MinhaAtividade` e passaria do tamanho desta correção. O caso em `apps/web/src/areas/aluno/atividades.test.ts:35` deve exigir o texto novo, e o nome dele deixa de dizer "manda ler a devolutiva". Atualize também a seção "Correção" (linha 28) e o bloco de mutação do documento da tarefa.

Recomendações:

- Na mesma linha da lista, `resumoDaAtividade` (`apps/web/src/areas/aluno/atividades.ts:102`) mostra "<disciplina> · 0 questões" para a atividade só de discursiva ou de redação, porque `questoes` conta só as objetivas. É o mesmo tipo de texto enganoso no mesmo lugar. Como está fora do sintoma declarado, registre no `TODO.md` em vez de alargar esta correção.
- `apps/web/src/areas/aluno/atividades.test.ts:41`. A asserção da `encerrada` com `questoes: 0` só verifica o que o texto não diz. Ela pode verificar a igualdade com o texto esperado, como a da `enviada` faz.
- As fotos (`.processo/vitrine/aluno--aluno-atividades--computador.png` e as outras três) não mostram o caso corrigido, porque a vitrine não tem atividade aprovada sem objetiva. Hoje só o teste de unidade prova a linha. Uma atividade de redação aprovada na escola cheia da vitrine deixaria a frase visível na próxima revisão.

Arquivos auditados:
- apps/web/src/areas/aluno/atividades.ts
- apps/web/src/areas/aluno/atividades.test.ts
- tasks/correcoes/2026-12-06-situacao-da-redacao-no-aluno.md
- tasks/prd-discursiva-e-redacao/techspec.md
- tasks/prd-discursiva-e-redacao/15_task.md

## tenancy-guardian · 2ª rodada · APROVADO · 2026-12-06 18:48:52 · `tasks/correcoes/2026-12-06-situacao-da-redacao-no-aluno.md`

VEREDITO: APROVADO
Tabelas verificadas: nenhuma. O diff não traz migration nem schema.
Queries verificadas: nenhuma. O diff muda só texto no front: `TEXTO_DA_DEVOLUTIVA` virou `TEXTO_DA_CORRECAO_SEM_OBJETIVA` em `detalheDaSituacao` (`apps/web/src/areas/aluno/atividades.ts:109`, `:120`), e o teste unitário em `apps/web/src/areas/aluno/atividades.test.ts`. Nenhum repository, endpoint, DTO ou parâmetro de escopo mudou, e nada passa a aceitar `escolaId` do cliente. O `questoes` continua vindo de `MinhaAtividade`, que a API já devolve com escopo e que a rodada 1 já auditou.
Teste de isolamento: não se aplica. Não há módulo, query nem endpoint novo. O isolamento da lista do aluno é o mesmo já aprovado na rodada 1.
Bloqueantes: nenhum.
Recomendações: nenhuma de isolamento. A rodada 1 não exigiu correções. Os dois itens novos do `TODO.md` ("0 questões" e "0 de 0" na atividade só de discursiva, e a vitrine sem atividade só de discursiva aprovada) são de texto e de vitrine, não de tenancy.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-06 18:48:57 · `tasks/correcoes/2026-12-06-situacao-da-redacao-no-aluno.md`

VEREDITO: APROVADO

Escopo: respeitado

Aderência à Tech Spec: ok

Portão local: carimbo válido. O portão local vale para o código atual, com typecheck, lint, segredo, dependências, unidade e alvo.

Bloqueantes: nenhum. A correção exigida na 1ª rodada foi feita:
- **Texto da lista.** Em `apps/web/src/areas/aluno/atividades.ts:109` o texto agora é "A correção foi aprovada. Abra para ver a correção de quem dá a aula.", na constante `TEXTO_DA_CORRECAO_SEM_OBJETIVA`. Ele não promete devolutiva, então vale também para a correção que só tem o nível e para a redação em branco que ninguém comentou (`techspec.md:246` e `:59`). O código não usa mais `TEXTO_DA_DEVOLUTIVA` em nenhum lugar.
- **Teste.** Em `apps/web/src/areas/aluno/atividades.test.ts:35` o teste exige o texto novo por igualdade e proíbe a palavra `devolutiva`. O nome do caso não diz mais "manda ler a devolutiva". A asserção da `encerrada` agora é por igualdade. O laço da regra 50, item 9, roda com `questoes: 8` e com `questoes: 0`.
- **Documento da tarefa.** As seções "Teste que reproduz", "Correção" e o bloco de mutação foram atualizados. As duas recomendações que ficaram de fora estão em "Recomendações sem aplicar" e entraram como itens novos no `TODO.md`. O item 5690 do `TODO.md` está marcado como feito.
- **Fotos.** As fotos só mostram atividades com objetiva, e nelas aparece o texto de sempre ("acertos por habilidade"). É o esperado. A vitrine não tem uma atividade sem objetiva aprovada, e isso já está registrado no `TODO.md`.

Recomendações:
- A seção "Sintoma" do documento ainda diz "o que o aluno abre é a devolutiva de quem dá a aula" (`tasks/correcoes/2026-12-06-situacao-da-redacao-no-aluno.md:11`). Isso contradiz a "Correção", que explica que a devolutiva é opcional. Basta trocar por "a correção de quem dá a aula".
- A linha solta `--faltando: 1 linhas (1 blocos, 0 motivos)` antes do bloco de mutação, no mesmo documento, parece sobra da saída de uma ferramenta. Se não foi o hook que a escreveu, convém tirar.

## frontend-reviewer · 2ª rodada · APROVADO · 2026-12-06 18:49:20 · `tasks/correcoes/2026-12-06-situacao-da-redacao-no-aluno.md`

VEREDITO: APROVADO
Tela vista: sim (4 fotos lidas: /aluno/atividades no computador e no celular, escola cheia e vazia). Nenhuma foto mostra o texto novo, porque a vitrine não tem atividade só de discursiva ou de redação aprovada. Para esse texto vale o código: `apps/web/src/areas/aluno/atividades.ts:105-122`, com o teste atualizado em `atividades.test.ts`.
Estados: ok. O diff só troca um texto e não mexe em carregando, erro, vazio nem com dado. A foto vazia traz o convite "Nada para fazer agora. Quando quem dá a aula passar uma atividade para a turma, ela aparece aqui." A foto cheia traz os três grupos.
Acessibilidade: sem mudança. O texto é plano e fica dentro da linha que já era um link. A foto mostra o texto de sempre da atividade com objetiva.
Chromebook fraco: sem mudança. É só uma string.
Celular: nas fotos de 360 px não há rolagem horizontal. As linhas têm bem mais de 44 px de altura. O texto quebra em três linhas dentro do cartão. O título da atividade é cortado com reticências ("Cinemática: lista sinté…"). Isso já era assim e esta tarefa não o mudou, então fica só como recomendação. Nada depende de hover. A tela não rola a 1366 × 768.
Ação oficial protegida: sim. A tarefa não cria ação oficial. O texto novo "A correção foi aprovada. Abra para ver a correção de quem dá a aula." não promete devolutiva, nota, acerto nem habilidade, e o teste confere isso. Com isso a correção exigida pelo `revisor-geral` na rodada 1 está atendida. Os termos do conjunto da D55 (nota, conceito) continuam barrados pelo laço de teste. O laço agora roda com `questoes` 8 e 0.
Bloqueantes: nenhum.
Recomendações:
- A atividade só de discursiva ou de redação mostra "<disciplina> · 0 questões" e, em andamento, "Você respondeu 0 de 0". Isso já existia antes e está registrado no `TODO.md`, com dono. Peço que a correção própria use "Redação" ou "Discursiva" no lugar da contagem.
- A vitrine não semeia atividade só de discursiva ou de redação aprovada. Está registrado no `TODO.md`, e o Validador deve fotografar essa linha no fim da spec.
- No celular, o título da atividade é cortado com reticências. Vale deixá-lo quebrar em duas linhas, para o aluno distinguir "Cinemática: lista de …" de outra atividade parecida.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-06 18:49:27 · `tasks/correcoes/2026-12-06-situacao-da-redacao-no-aluno.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta rodada. O diff mexe só em textos da lista do aluno, em `apps/web/src/areas/aluno/atividades.ts`, que não grava nada. Todos com autor humano? sim, porque nenhum caminho novo foi aberto.

Decisão autônoma sobre aluno: ausente.

Aprovação registrada: ok. O texto novo só aparece em `com_diagnostico`, ou seja, depois que o professor aprovou a correção. Em `enviada` e `encerrada` a lista não diz nada do que a correção achou, e o teste confere a frase exata nos dois casos (`atividades.test.ts:47` e `:49`).

Supervisão do tutor: ok. O diff não toca no tutor.

Autonomia declarada e visível: sim. O diff também não muda isso.

Bloqueantes: nenhum.

O que conferi nesta rodada:
- **Correções exigidas:** a rodada 1 não exigiu nenhuma. O texto que o `revisor-geral` reprovou foi trocado. `TEXTO_DA_CORRECAO_SEM_OBJETIVA` (`atividades.ts:109`) agora diz "A correção foi aprovada. Abra para ver a correção de quem dá a aula." Não promete devolutiva, que é opcional.
- **D55 e D46:** o texto põe a correção no nome de quem dá a aula, não da IA. Não fala em nota, conceito, acerto nem habilidade na atividade sem objetiva. O teste barra `devolutiva|acert|habilidade|resultado|nota|conceito` nesse texto (`atividades.test.ts:42`). O laço contra nota, comparação com colega e urgência agora roda também com `questoes: 0` (`atividades.test.ts:57`), então a frase nova passa pela mesma trava. Não sobrou nenhuma referência a `TEXTO_DA_DEVOLUTIVA`. Rodei `atividades.test.ts` e os 35 testes passaram.
- **Fotos:** em `aluno--aluno-atividades--computador.png` e `aluno--aluno-atividades--celular.png`, as atividades corrigidas são de objetiva. A linha diz "Abra para ver os seus acertos por habilidade.", com o selo "Corrigida", sem nota nem conceito, e isso vem de `atividades.ts:121`. Nas duas fotos da escola vazia, `vazia--aluno--aluno-atividades--computador.png` e `vazia--aluno--aluno-atividades--celular.png`, aparece só o estado vazio, sem nada da minha regra. Nenhuma foto mostra uma atividade só de discursiva ou de redação, o que a vitrine já avisava.

Recomendações:
- Fotografar a frase nova numa atividade só de discursiva ou de redação aprovada. Hoje só o teste unitário prova o texto. A pendência já está no `TODO.md` (item da `tools/vitrine/`) e fica para o Validador no fim da spec.
- Corrigir "0 questões" e "Você respondeu 0 de 0" na atividade sem objetiva. Não viola a regra 70, mas é texto enganoso para o aluno. Também já está no `TODO.md`, com dono.

Arquivos relevantes:
- apps/web/src/areas/aluno/atividades.ts
- apps/web/src/areas/aluno/atividades.test.ts
- tasks/correcoes/2026-12-06-situacao-da-redacao-no-aluno.md

## test-engineer · 2ª rodada · APROVADO · 2026-12-06 18:49:36 · `tasks/correcoes/2026-12-06-situacao-da-redacao-no-aluno.md`

VEREDITO: APROVADO

**Cenários exigidos:**
- **Caso principal:** uma atividade só de discursiva ou de redação, já aprovada (`questoes: 0`), mostra "A correção foi aprovada. Abra para ver a correção de quem dá a aula."
- **Caso de borda (com objetiva):** a atividade com objetiva, inclusive a que mistura objetiva e discursiva, continua com "acertos por habilidade".
- **Caso de borda (antes da aprovação):** a redação enviada ou encerrada não diz nada sobre o que a correção achou. Não fala de acerto, de habilidade nem de devolutiva.
- **Caso de borda (devolutiva opcional):** o texto não pode prometer devolutiva, porque a correção pode ter só o nível e a redação em branco pode não ter comentário. Foi o motivo da reprovação do `revisor-geral` na 1ª rodada.
- **Vocabulário proibido (D46, D59):** nenhum texto da lista fala em nota, conceito, colega, ranking ou urgência, com objetiva e sem ela.
- **Permissão e isolamento:** não se aplicam. A mudança é um texto calculado na tela a partir de um campo que já existia, sem endpoint, consulta ou dado novo.

**Cobertos:**
- O teste é `apps/web/src/areas/aluno/atividades.test.ts` › "a atividade só de discursiva ou de redação, aprovada, manda ver a correção e não promete devolutiva, acerto nem habilidade".
  - Ele confere o texto novo exato, pela constante e pela frase escrita por extenso.
  - Ele recusa `devolutiva|acert|habilidade|resultado|nota|conceito`. Com isso, o texto reprovado na 1ª rodada faria o teste falhar.
  - Ele confere que a atividade com `questoes: 3` segue com "acertos por habilidade".
  - Ele confere `enviada` e `encerrada` com o texto exato. Antes, a encerrada só tinha uma asserção negativa; a nova é mais forte.
- O laço de vocabulário proibido ("nenhum texto da lista fala em nota, conceito…") agora roda com `questoes` igual a 8 e igual a 0. O texto novo passa por ele.
- O bloco de mutação foi atualizado para a constante nova. Se a linha `if (atividade.questoes === 0) return TEXTO_DA_CORRECAO_SEM_OBJETIVA` for removida, a função devolve "Abra para ver os seus acertos por habilidade." e a asserção `toBe(TEXTO_DA_CORRECAO_SEM_OBJETIVA)` falha pelo motivo certo. A mudança no código é uma só, e ela tem o seu bloco.
- Rodei `npx vitest run src/areas/aluno/atividades.test.ts`: 2 arquivos e 35 testes passaram.
- Procurei `TEXTO_DA_DEVOLUTIVA` e "ler a devolutiva de quem" em `apps`, `e2e` e `packages` e não sobrou nenhuma referência.
- Não há `.skip`, teste comentado nem mock. A função testada é pura, então não há IA nem concorrência a cobrir.

**Bloqueantes:** nenhum.

**Recomendações:**
- Os dois itens novos do `TODO.md` estão bem registrados.
  - A lista mostra "0 questões" e "Você respondeu 0 de 0" na atividade sem objetiva, porque `questoes` conta só as objetivas. O "0 de 0" já existia antes desta correção.
  - A vitrine não semeia atividade só de discursiva ou de redação aprovada, então nenhuma foto mostra o texto novo. Não há o que eu auditar pelas fotos desta rodada.
  
  Quando o "0 questões" e o "0 de 0" forem corrigidos, o teste deve fixar o texto do ramo `em_andamento` com `questoes: 0`. Hoje o laço de vocabulário passa por esse ramo, mas não diz nada sobre o "0 de 0".
