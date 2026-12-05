# Achados das revisões — `tasks/prd-atencao-na-turma/12_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-05 07:17:34 · `tasks/prd-atencao-na-turma/12_task.md`

VEREDITO: APROVADO

A tarefa só muda documentos: não altera código, migration, seed nem log. O que conferi foi se o `docs/lgpd.md` e as duas AIAs batem com o código da F6e. Batem.

**Campos pessoais tocados:** nenhum campo novo. O texto descreve o que já é guardado: acerto por habilidade de lote aprovado, entrega e tentativa, limite efetivo, vínculo e contestação de questão.

**Fora da tabela de dados do docs/lgpd.md:** nada. O parágrafo novo "Atenção na turma" (`docs/lgpd.md`, perto da linha 189) só cita linhas que já existem: Diagnóstico por habilidade (49), Resposta de avaliação e de atividade (48), Tempo da prova online (59), Vínculo (79) e Contestação de questão (65). Nenhum commit da F6e mexe em migration ou schema; olhei cada commit `atencao` entre `develop` e `HEAD`.

**Autorização por objeto:** ok, conferida no código e não só no texto.
- `apps/api/src/atividade/atencao/atencao.controller.ts:20-38`: as três rotas exigem `@RequirePermissao('atencao_na_turma', …)` e respondem com `Cache-Control: no-store`.
- A matriz tem o caso "F6e, 1.0: `atencao_na_turma` é só do professor…" (`packages/shared/src/permissao/matriz.test.ts:286`): coordenação, rede e aluno ficam em `nunca`.
- O isolamento está em `atencao-isolamento.int.test.ts`.
- Quem saiu da turma não aparece com número em nenhuma tela: `ficha.int.test.ts:812`.

**Logs:** limpos. Nenhum log foi tocado.

**Auditoria:** presente onde a regra 20, item 10, exige. A leitura é do professor na própria turma e não pede auditoria, como o documento diz. Coordenação e rede não têm as rotas.

**Envio externo:** nenhum. As três leituras são regra fixa no `packages/core/src/atividade/atencao.ts`, sem chamar modelo. Fora da própria pasta, só o `atividade.module.ts` e o `index.ts` do core usam `abaixoDaMetade` e `atividadesDevidas`. Nada liga a regra ao Tutor, ao Analista nem a indicador de professor.

**Seed/fixture:** sintético. A fixture citada usa "Aluno Sintético Faltou", e os documentos não trazem nome real.

**Fechamento:** o arquivo do titular (`packages/core/src/titular/leitura-do-titular.ts`) leva `vinculo`, `contestacao_de_questao` (linha 371) e os fatos de origem. Como a marcação nunca é gravada, ela não precisa entrar lá, e o documento diz isso. A pergunta se o direito de acesso alcança uma marcação calculada na leitura fica com a marca **[advogado]**, em AIA 4.2 e 6.8.

**Outras afirmações conferidas na árvore:**
- `gcTime: 0` está em `apps/web/src/areas/professor/turmas/api/atencao.ts:15` e `ficha.ts:15`.
- O contrato recusa `media`, `posicao` e `cor` (`packages/shared/src/atividade/atencao.test.ts:65,114`).
- Os casos de `FichaDoAluno.test.tsx` citados existem (160, 234, 361).
- A ficha não mostra a justificativa da recusa nem quem decidiu (`ficha.int.test.ts:555`).
- Os casos da correção suspensa existem (`atencao.int.test.ts:208`, `ficha.int.test.ts:371`).

**Bloqueantes:** nenhum.

**Recomendações:**
1. O `docs/lgpd.md` diz "nunca gravado" e dá como prova "a leitura não grava nada" (`atencao.int.test.ts:739`), mas esse caso só conta linhas de `auditoria`. A prova mais forte é que as três leituras rodam numa transação `repeatable read, read only` (`atencao.service.ts:144`, `ficha.service.ts:162`, `evolucao.service.ts:121`) e que nenhuma migration nasceu na F6e. Vale citar as duas no parágrafo.
2. A linha "Lista de nomes" admite que "Por aluno" pode mostrar o transferido com "Saiu da turma" quando as duas leituras se cruzam. Ele aparece sem número, mas com nome. Está declarado, e só não bloqueia porque quem vê é o professor da turma. Fica registrado para a validação, caso a tela passe a ser projetada.
3. Os riscos R5 (comparar leituras de dias diferentes) e R6 (resultado uniforme) da AIA do diagnóstico estão marcados "não mitigado" e com dono no `TODO.md`. Precisam ser resolvidos antes do primeiro aluno real, e não depois.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-05 07:17:40 · `tasks/prd-atencao-na-turma/12_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum. A tarefa só muda documentos, sem código nem migration. O diff toca `TODO.md`, `docs/aia/*`, `docs/lgpd.md` e três arquivos de `tasks/`. Autor humano: não se aplica, porque não há escrita nova. A documentação não descreve nenhum caminho que grave sem autor humano.

Decisão autônoma sobre aluno: ausente. A AIA diz que "Precisam de atenção", a ficha e a evolução são regra fixa calculada na leitura, sem gravar nada e sem nenhuma rotina que mude o estado do aluno. O código confirma: `abaixoDaMetade` e `atividadesDevidas` só são chamados por `atencao.service.ts`, `ficha.service.ts` e `evolucao.service.ts`. Os três services declaram "Nada é gravado" e nenhum chama modelo, gateway ou suspensão.

Aprovação registrada: ok. O motivo de habilidade lê só lote aprovado (`atencao.int.test.ts`, "um lote aprovado e outro pendente…"). Com a correção suspensa, o lote pendente não se aprova, só se rejeita (`correcao.int.test.ts:401` e `:439`). A AIA não abre exceção fora do Tutor.

Supervisão do tutor: ok. O Tutor não é fonte da atenção, nem pelo sinal nem pela saída da aba (`atencao.int.test.ts`, "o sinal travou do Tutor e as saídas da aba não são motivo…"). O ponto 1 de 1.7 dos sinais (Tutor ligado com os sinais suspensos) segue declarado em aberto. Não é regressão.

Autonomia declarada e visível: sim. "Precisam de atenção" ficou sem chave em `FUNCOES` por decisão do Joaquim de 04/12/2026 (`tasks/prd-atencao-na-turma/techspec.md:6`). A AIA diz isso no alto e em 1.7 ponto 3 de `sinais-e-alertas.md`, e em 6.4 de `diagnostico-por-habilidade.md`. A suspensão funciona pela chave `correcao_de_objetiva`, com auditoria.

Como conferi:
- **Citações.** Procurei na árvore cada caso de teste e cada arquivo que as AIAs e o `lgpd.md` citam: os 29 de `apps/api/src/atividade/atencao/`, os de `troca-de-habilidade`, `atividade`, `correcao` e `segunda-chamada`, os do core e do shared, os de `AlunosDaTurma.test.tsx` e `FichaDoAluno.test.tsx`, o de `matriz.test.ts` ("F6e, 1.0"), o `gcTime: 0` e os textos de `textos-da-atencao.ts`. Todos existem e dizem o que o texto afirma.
- **Regra 70, item 7 (supervisão não é vigilância).** Nenhum campo, tela ou texto infere emoção ou comportamento. A contestação na ficha vai sem a justificativa e sem quem decidiu (`packages/shared/src/atividade/atencao.ts:81`).
- **Itens 8 e 9 (medir o professor; recusar a ferramenta).** A métrica do PRD §9 não é medida nesta fase e, se um dia for, só agregada (AIA 6.1). Nenhum ranking nem métrica nominal de professor é proposto.
- **D55 (nota em discursiva e redação).** O diff não toca nada disso.
- **Item 6a (AIA de alto risco).** As etapas 2 a 6 do diagnóstico estão em rascunho e marcadas assim. O que falta está reunido em 6.8 com as marcas [advogado], [Joaquim] e [pendente], e entrou no `TODO.md`. Com dado 100% sintético (D60, D71), isso é suficiente.
- **`docs/regulacao.md`.** O diff não o altera, e a busca não acha nele texto antigo sobre "precisa de atenção".

Bloqueantes: nenhum.

Recomendações (nenhuma bloqueia; ficam para a validação e a retro):
1. Antes do primeiro aluno real, priorizar dois itens [advogado]/[Joaquim] da AIA. Pesam mais que os outros porque são o caminho de contestação e a explicação que a D60 e a `docs/regulacao.md` §1.3 exigem do próprio titular:
   - o aluno não vê que aparece em "Precisam de atenção" (`docs/aia/diagnostico-por-habilidade.md`, 4.2);
   - "Não enviou" não tem contestação no sistema (4.3).
2. R10 em `docs/aia/diagnostico-por-habilidade.md`: a hora da entrega pelo limite efetivo pode deixar o professor deduzir que o aluno tem tempo adicional. O risco está declarado, mas cabe uma linha em 6.8, porque mexe na regra 20, item 3, de forma indireta.
3. Em `docs/aia/sinais-e-alertas.md:342`, a nota de que o ponto 3 foi decidido depois ficou em itálico no fim da linha. Na leitura rápida, "seguem abertos" ainda engana. Pôr a nota no começo do item deixaria isso claro.
4. A D69 (`docs/decisoes.md:928-929`) ainda diz "onde travou". O texto da decisão não se edita nesta tarefa, então a correção fica com o Joaquim, como a própria tarefa já registrou.

Arquivos auditados:
- docs/aia/diagnostico-por-habilidade.md
- docs/aia/sinais-e-alertas.md
- docs/aia/README.md
- docs/lgpd.md
- tasks/prd-atencao-na-turma/12_task.md

## revisor-geral · 1ª rodada · APROVADO · 2026-12-05 07:17:56 · `tasks/prd-atencao-na-turma/12_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum

**O que conferi**

- **Subtarefas.** As quatro estão feitas:
  - 12.1: etapas 2 a 6 do diagnóstico, com as marcas [advogado], [Joaquim] e [pendente] reunidas em 6.8.
  - 12.2: em sinais e alertas, 1.4 item 6, 1.6, 1.7 ponto 3, a nota do topo e o item 9 de "O que está em aberto".
  - 12.3: o parágrafo "Atenção na turma" e a linha da lista de nomes no `docs/lgpd.md`.
  - 12.4: a busca acha hoje exatamente as quatro ocorrências que a tarefa justifica.
- **Sem código.** O diff só tem arquivos `.md`.
- **Divergências.** São duas: o `docs/aia/README.md`, que não estava previsto, e os trechos alinhados fora dos pontos citados. As duas estão no `techspec.md` §7b ("Fixado na 12.0") e no `cenarios.md` §1 ("Na leitura do RF6 (12.0)"). Nenhuma ficou só no `12_task.md`.
- **Citações.** Conferi na árvore os 48 nomes de caso citados nas AIAs e no `lgpd.md`, e todos existem. Os arquivos citados também existem: `textos-da-atencao.ts`, `api/atencao.ts`, `api/ficha.ts`, `envio-da-tentativa.ts`, `atencao.ts` e `correcao-de-objetiva.ts`. As linhas do mapa de dados existem: Diagnóstico, Resposta, Tempo da prova online, Vínculo e Contestação de questão. Os itens do `TODO.md` citados também existem.
- **O que está marcado como "leitura do código" confere com o código:**
  - `envio-da-tentativa.ts` não consulta suspensão.
  - `abaixoDaMetade` e `atividadesDevidas` só são chamadas pelos services de `atencao/`, `ficha/` e `evolucao/`.
  - As três rotas respondem com `no-store` (`atencao.controller.ts:22,29,36`).
  - A lista e a ficha têm `gcTime: 0`.
  - O texto da regra citado em 4.2 é o mesmo de `textos-da-atencao.test.ts:19`.
  - Os textos "Sem resultado: a correção espera a sua aprovação" e "Aceita: a nova correção ainda espera aprovação" existem.
  - Na aberta, `atividadesDevidas` não cobra a atividade enquanto houver uma aplicação aberta, o que sustenta o R8.
  - Os números da medida local (86,8 %, 72,2 %, 2 de 4) são os do `TODO.md:1324`.
- **Suspensão em 6.4.** Bate com o que o `techspec.md` §7b diz: sem chave própria, o motivo de habilidade congela, e o "Não enviou" segue nos dois casos, encerrada e aberta. Os casos de prova são os da tabela de testes da tarefa. A métrica do PRD §9 fica só agregada, como manda a D64 (6.1).

**Recomendações**

1. Em `docs/aia/diagnostico-por-habilidade.md`, 6.4, a coluna "Prova" da primeira linha termina com "A lista ainda muda com quem entra e sai da turma". Isso é comportamento, não prova. Fica mais claro na coluna "Comportamento".
2. O item novo do `TODO.md` repete a 6.8 da AIA. Pode ficar só como apontador para a 6.8, para as duas listas não se afastarem quando uma delas mudar.
3. No cabeçalho da AIA do diagnóstico, "Etapas 2 a 6 em rascunho" e "Etapas 2 a 6: devidas antes do primeiro aluno real" aparecem em linhas vizinhas. Uma frase só ("em rascunho, a fechar antes do primeiro aluno real") evita a leitura de que nada foi escrito.
4. O complemento novo da linha "Lista de nomes" no `docs/lgpd.md` diz que "Por aluno" pode mostrar a linha de quem saiu, conforme a ordem das leituras. Essa frase não cita caso nem arquivo que a prove. Cabe ao `privacy-guardian` confirmar que esse comportamento está provado.

Arquivos auditados:
- docs/aia/diagnostico-por-habilidade.md
- docs/aia/sinais-e-alertas.md
- docs/aia/README.md
- docs/lgpd.md
- tasks/prd-atencao-na-turma/12_task.md
- tasks/prd-atencao-na-turma/techspec.md
- tasks/prd-atencao-na-turma/cenarios.md
- TODO.md

## test-engineer · 1ª rodada · APROVADO · 2026-12-05 07:19:41 · `tasks/prd-atencao-na-turma/12_task.md`

VEREDITO: APROVADO

**Cenários exigidos** (a tarefa só mexe em documento, então cada cenário é uma frase da AIA ou do `docs/lgpd.md` que precisa apontar para um teste que existe e prova o que a frase diz):
- etapas 2 a 6 do diagnóstico preenchidas, ou marcadas **[advogado]**, **[Joaquim]** e **[pendente]**, com o que falta junto em 6.8;
- a suspensão descrita como o código faz, nos dois casos da entrega (aplicação encerrada e aplicação aberta);
- sinais e alertas sem o Tutor como fonte da atenção (1.4 item 6, 1.6, 1.7 ponto 3);
- `docs/lgpd.md` sem campo novo, com "calculado na leitura";
- os testes que leem os documentos, verdes;
- 12.4: o que a busca pelo texto antigo ainda acha, cada ocorrência justificada.

**Cobertos:**
- **Cada teste citado existe na árvore.** Conferi por `grep -F` 51 títulos de teste citados nas AIAs, no `lgpd.md` e na tabela da tarefa. Estão todos onde o texto diz:
  - `atencao.int.test.ts`: 18 títulos (`:208`, `:310`, `:597`, `:611`, `:739`, entre outros);
  - `ficha.int.test.ts`: 9 títulos (`:371`, `:531`, `:812`, entre outros);
  - `evolucao.int.test.ts`: 6 títulos;
  - outros 18, em `troca-de-habilidade.int.test.ts`, `packages/core/src/atividade/atencao.test.ts`, `packages/shared/src/atividade/atencao.test.ts`, `AlunosDaTurma.test.tsx`, `FichaDoAluno.test.tsx`, `correcao.int.test.ts:401/439/527`, `atividade.int.test.ts:531`, `segunda-chamada.int.test.ts:149` e `matriz.test.ts:286`.
- **As âncoras do `TODO.md` citadas na AIA existem** (`:1324`, `:5354`, `:5430`, `:5435`).
- **O que a AIA atribui ao código confere:**
  - os textos da ficha e a regra sob o título estão em `textos-da-atencao.ts:24`, `:90`, `:91` e `:103`;
  - `gcTime: 0` está em `api/atencao.ts` e `api/ficha.ts`;
  - o índice `atividade_aplicada_aberta_unica` está em `atividade-aplicada.ts`.
- **As frases marcadas "leitura do código" conferem:**
  - nem `envioDaTentativa` nem as três leituras citam suspensão;
  - `evolucao.service.ts` lê só `DesempenhoRepository` e `AtencaoRepository`.
- **"Na segunda chamada também" (6.2) tem prova:** o caso `:310` está dentro de "a segunda chamada aberta e o limite efetivo" (`:273`).
- **Testes de documento:** rodei os 14 arquivos de unidade (`npx vitest run --project unidade ...`). Deram 14 arquivos e 1451 casos verdes, o mesmo número que a tarefa declara. Nos 5 de integração que a busca acha, os documentos só aparecem em comentário.
- **12.4:** a busca acha exatamente as 4 ocorrências da tabela da tarefa, cada uma com justificativa.
- **Mutações:** o diff não toca `apps/*/src`, `packages/*/src` nem `tools/`. Por isso "Nenhuma: tarefa só de documento" é correto e o RF17 não se aplica.
- Não há `.skip`, mock nem chamada de provedor, e não há operação concorrente. Nenhum teste foi criado nem alterado.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **"Nada é gravado" tem uma prova mais forte que a citada.** O texto aparece em AIA 2.3 e R4, e o `lgpd.md` diz "nunca gravado". Os dois citam só `atencao.int.test.ts:739`, que prova apenas que nenhuma linha de auditoria nasce da leitura. A prova de que nada é escrito são os três casos "os fatos são lidos numa transação repeatable read, read only":
   - `apps/api/src/atividade/atencao/atencao.int.test.ts:724`
   - `apps/api/src/atividade/atencao/ficha.int.test.ts:909`
   - `apps/api/src/atividade/atencao/evolucao.int.test.ts:403`

   Vale citá-los junto.
2. **AIA 6.4, a linha "aplicação aberta", depende só de leitura do código.** Um caso em `atencao.int.test.ts` com a segunda chamada aberta, o limite vencido e `correcao_de_objetiva` suspensa transformaria a frase em prova. Fica para o `TODO.md`, na próxima tarefa que mexer nesse arquivo.
3. **A guarda `atencao.int.test.ts:611` não lista `evolucao.service.ts`.** A AIA (2.2) declara isso com franqueza. Incluir o arquivo na lista transforma em guarda o que hoje é leitura do código. Também fica para o `TODO.md`.
