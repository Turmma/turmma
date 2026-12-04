# Achados das revisões — `tasks/correcoes/2026-12-04-explicacao-na-adaptada.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-04 07:56:29 · `tasks/correcoes/2026-12-04-explicacao-na-adaptada.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nova e nenhuma migration. A correção só transforma o conteúdo da versão adaptada antes de gravar: a coluna `artefato.conteudo` continua com o mesmo esquema. As tabelas lidas, `gabarito_corrigido` e `artefato`, já têm `escolaId` e `anoLetivoId`.

Queries verificadas:
- `ArtefatoRepository.correcoesDoGabarito` (`apps/api/src/artefato/artefato.repository.ts:170-177`): já existia e não mudou. O escopo vem do contexto, por `requireEscolaId()` e `requireAnoEmCurso()`, e o join com `usuario` também está preso à escola.
- `porId` e `porIdTravado` em `apps/api/src/artefato/adaptacao.command.ts`: também não mudaram.
- `semAExplicacaoDoGabaritoAnterior` em `apps/api/src/artefato/conferencia.ts`: é uma função pura sobre o conteúdo e não faz query.
- Nenhum endpoint novo, nenhum `escolaId` vindo do cliente e nenhum `@Unscoped()`.
- A frase fixa `EXPLICACAO_RETIRADA` não diz quem corrigiu o gabarito e não revela nada de outra escola.
- A correção não toca a camada de rede.

Teste de isolamento: presente e efetivo. A correção não cria query nem rota, então não precisa de teste novo de isolamento. O teste que já existe no mesmo arquivo continua valendo e passou a rodar com a `FilaDeIa`: "isolamento entre escolas" (`apps/api/src/atividade/correcao/explicacao.int.test.ts:369`). Ele cobre que o artefato da escola B responde `NAO_ENCONTRADO` à professora da A e que as correções da B não entram no artefato da A. Se a cláusula `escolaId` de `correcoesDoGabarito` for removida, esse teste falha.

Bloqueantes: nenhum.

Recomendações:
- A frase de `EXPLICACAO_RETIRADA` está copiada como literal nos dois testes de integração (`artefato.int.test.ts` e `explicacao.int.test.ts`), e o teste unitário já importa a constante. Importar a constante também nos dois evitaria divergência silenciosa se o texto mudar.
- `semAExplicacaoDoGabaritoAnterior` compara as questões pela posição (`original.questoes[indice]`). Hoje está correto, porque `exigirAdaptacaoFiel` já exige que as questões venham na mesma ordem. Vale escrever essa dependência no comentário da função.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-04 07:56:36 · `tasks/correcoes/2026-12-04-explicacao-na-adaptada.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum (só a conclusão do job `adaptar_atividade`, que já corre na fila de IA)
Rate limit: ok (nenhuma rota nova nem limitador alterado)
Fila e prioridade: ok (a adaptação continua no mesmo job e com a mesma prioridade; nenhuma tarefa nova)
Concorrência: protegida (`semAExplicacaoDoGabaritoAnterior` é uma função pura. Em `concluir`, ela roda depois de `porIdTravado` e das correções relidas na mesma transação, e a versão e a entrega continuam sendo gravadas juntas, ou nenhuma delas)
Índice e paginação: ok (nenhuma query nova. `correcoesDoGabarito` já era chamada em `concluir`)
Degradação de IA: não se aplica (a chamada de modelo, o gateway, o timeout e a reserva não mudaram. Só mudou o texto que vai ao modelo e o que se grava do que ele devolve)
Migration: não se aplica (sem esquema novo. `explicacao` continua obrigatória no conteúdo, e o código anterior lê a versão gravada)
Métrica e alerta: ok (nenhum código novo no caminho quente e nenhum alerta novo)
Bloqueantes: nenhum
Recomendações:
- O texto de `EXPLICACAO_RETIRADA` está escrito por extenso em três lugares: `apps/api/src/artefato/conferencia.ts`, `apps/api/src/artefato/artefato.int.test.ts` e `apps/api/src/atividade/correcao/explicacao.int.test.ts`. O teste de unidade já importa a constante. Os dois testes de integração podem importá-la também e afirmar o texto só uma vez, para que uma mudança no texto não falhe em três lugares sem motivo.
- Em `apps/api/src/artefato/conferencia.ts`, `semAExplicacaoDoGabaritoAnterior` compara as questões pela posição. Isso só vale porque `exigirAdaptacaoFiel`, chamada antes, garante a mesma quantidade e a mesma ordem. Um comentário de uma linha dizendo que depende dessa conferência evita que alguém a use sem ela.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-04 07:56:37 · `tasks/correcoes/2026-12-04-explicacao-na-adaptada.md`

VEREDITO: APROVADO

A correção só tira conteúdo. Na versão adaptada, a explicação que a IA escreveu para o gabarito anterior deixa de ir ao modelo e deixa de ser gravada. No lugar dela fica uma frase fixa, que não tem nome de ninguém nem dado de aluno. Não há campo pessoal novo, rota nova, log novo ou destino externo novo.

Campos pessoais tocados: nenhum. O que muda é `explicacao` dentro de `conteudo` do artefato, que é texto da IA sobre a questão e não diz nada de pessoa. A frase fixa (`EXPLICACAO_RETIRADA`, em `apps/api/src/artefato/conferencia.ts:232`) diz "um professor da escola" e não o nome de quem corrigiu. O aluno que lê o `meu-diagnostico` não fica sabendo qual professor mexeu no gabarito.

Fora da tabela de dados do docs/lgpd.md: nada. Não há migration, nem mudança de esquema ou de contrato; `explicacao` continua no `conteudoDeAtividadeSchema`.

Autorização por objeto: ok.
- `AdaptarAtividadeCommand.concluir` continua lendo a origem pelo repository com escopo e responde `NAO_ENCONTRADO` quando não acha (`adaptacao.command.ts:52`).
- `correcoesDoGabarito(origem.id)` só roda depois dessa leitura, como antes.
- O teste novo em `explicacao.int.test.ts` passa pela rota `POST /v1/artefatos/:id/adaptar` da professora da própria escola.
- O bloco "isolamento entre escolas" do mesmo arquivo não mudou.

Logs: limpos. `conferencia.ts` e `adaptacao.command.ts` não ganharam nenhum `logger` nem `console`.

Auditoria: presente.
- A versão adaptada nasce com a entrega pendente (`adaptacao.command.ts:61`), e a aprovação continua registrada pelo fluxo de entrega já existente.
- O teste aprova pela rota `POST /v1/entregas/:id/decidir`.
- Nenhuma ação nova pede auditoria nova.

Envio externo: a mesma tarefa `adaptar_atividade`, pela porta do gateway, registrada em `ExecucaoAgente` como antes. O conteúdo enviado ficou menor, porque a explicação da questão corrigida não vai mais. Nenhum dado de aluno entra nesse envio.

Seed/fixture: sintético. São as fixtures de teste (`criarAtividade`, `corrigirGabaritoNoBanco`, `EXPLICACAO_DE_TESTE`, `turmaNova`), sem dado real.

Bloqueantes: nenhum.

Recomendações: nenhuma da minha regra.

Pergunta de fechamento: a resposta à secretaria continua a mesma de antes. A correção não guarda nada novo sobre o aluno e não manda nada a lugar novo.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-04 07:56:56 · `tasks/correcoes/2026-12-04-explicacao-na-adaptada.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta correção. O diff mexe só na adaptação de atividade objetiva: o artefato da versão e a entrega pendente. Não toca `Nota` nem lote, e nenhum caminho de nota mudou.

Decisão autônoma sobre aluno: ausente.

Aprovação registrada: ok. A versão adaptada continua nascendo pendente, junto da entrega e na mesma transação (`createDaVersaoAdaptada`, chamada em `apps/api/src/artefato/adaptacao.command.ts`). A professora vê a frase fixa no lugar da explicação antes de aprovar, pelo `ConteudoDoArtefato.tsx:125`. O teste de integração aprova a versão pela rota humana `POST /v1/entregas/:id/decidir` antes de o aluno ler o diagnóstico. A exceção do tutor (D47) não aparece aqui.

Supervisão do tutor: ok, porque a correção não toca o tutor.

Autonomia declarada e visível: sim, sem mudança. A adaptação segue pela entrega pendente.

O que conferi na regra 70:
- **Item 3, nada de IA chega ao aluno sem conferência.** A explicação que a IA escreveu para o gabarito anterior deixa de chegar ao aluno ao lado do gabarito novo. A correção age em dois pontos:
  - no que vai ao modelo: `atividadeNoGabaritoEfetivo` passa por `semAExplicacaoDoGabaritoAnterior`, em `apps/api/src/artefato/conferencia.ts:52-62`;
  - no que se grava: o `concluir`, em `adaptacao.command.ts:55-59`, troca pela frase fixa o que o modelo devolver para a questão corrigida. Assim, nenhum texto da IA que ninguém comparou com o gabarito novo é gravado.
- **Critério e caso inverso.** A explicação só é trocada quando o gabarito daquela questão difere do que o modelo escreveu. Isso respeita a Tech Spec §5.7. O caso B → C → B mantém a explicação original, e há teste para ele. A conferência `exigirAdaptacaoFiel` continua comparando com o gabarito efetivo e exige o mesmo número de questões, então o `?.` com resultado vazio não abre brecha.
- **A frase não identifica ninguém.** Diz "um professor da escola", sem nome, e a citação (D6) continua.
- **Item 6, auditoria.** O artefato e a entrega continuam ligados à execução (`execucaoId`), e quem aprovou e quando ficam na decisão da entrega.
- **D55.** `atividadeOriginal` só aceita `atividade_objetiva` sem `origemId`, então discursiva e redação ficam fora do caminho.
- **Testes.** Cada uma das quatro mutações declaradas tem um teste que a derruba, e as asserções provam a regra, não só o status da resposta:
  - na unidade (`conferencia.test.ts`), a explicação que vai ao modelo e a que é gravada;
  - na integração (`artefato.int.test.ts`), o que o modelo recebeu e o que foi gravado;
  - de ponta a ponta (`explicacao.int.test.ts`), da professora ao `meu-diagnostico` do aluno, verificando que o texto antigo não aparece no JSON.
- **Documentos.** `techspec.md` §5.7 e §7b, `cenarios.md` (RF2), `docs/aia/correcao-de-objetiva.md` (R6) e `TODO.md` passaram a descrever o que o código faz, e a exceção que eles declaravam deixou de existir.

Bloqueantes: nenhum.

Recomendações:
- A frase fixa (`EXPLICACAO_RETIRADA`) é texto do sistema, mas fica dentro do conteúdo de um artefato atribuído à execução de IA. Na auditoria e no dossiê, ela vai aparecer como parte do "que a IA gerou". Ela se explica sozinha, então não viola regra. Mesmo assim, vale registrar na AIA (R6) ou no dossiê que esse campo pode trazer texto do sistema no lugar do texto do modelo.
- A string `EXPLICACAO_RETIRADA` está repetida em `artefato.int.test.ts` e `explicacao.int.test.ts`, enquanto `conferencia.test.ts` já importa a constante. Importar a constante nos dois evita que o texto mude num lugar e não no outro. A forma literal tem uma vantagem: ela prende o texto que o aluno lê. Se preferirem manter a literal, basta um comentário dizendo isso.
- A rodada não trouxe fotos da tela, então conferi a renderização pelo código: `Atividade.tsx:373` mostra `questao.explicacao` com a citação, e `ConteudoDoArtefato.tsx:125` mostra o rótulo "Explicação:". Na versão adaptada a questão não aparece como corrigida, por isso a frase sai sem o sufixo "(escrita para o gabarito anterior)", que é o comportamento certo. Quando a vitrine tiver um artefato com gabarito corrigido (linha já aberta no `TODO.md`), vale uma foto da versão adaptada pendente para confirmar a leitura no celular.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-04 07:56:58 · `tasks/correcoes/2026-12-04-explicacao-na-adaptada.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok. A mudança está escrita na `techspec.md` §5.7 e §7b, no `cenarios.md` (RF2, linha nova com teste), na AIA (R6) e nas duas linhas do `TODO.md`. A exceção que antes estava declarada saiu de todos esses lugares.
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum

Conferi três pontos:
- A troca da explicação compara pela posição da questão. Isso só é seguro porque `exigirAdaptacaoFiel` já roda antes e garante o mesmo número de questões e o gabarito efetivo. Em `concluir` ela também roda antes de `semAExplicacaoDoGabaritoAnterior`.
- `atividadeOriginal` recusa adaptar uma versão que já é adaptada. Por isso o caso "adaptar a adaptada, que já tem a frase" não existe.
- A questão que foi corrigida e depois voltou à alternativa do modelo (B → C → B) fica com a explicação original. Isso está coberto por teste de integração e por uma mutação.

Recomendações:
- A frase do aluno vive em dois lugares. A da API está em `apps/api/src/artefato/conferencia.ts:46` (`EXPLICACAO_RETIRADA`), gravada no conteúdo. A da tela está em `apps/web/src/areas/aluno/atividades.ts:41` (`textoDoGabaritoCorrigido`). Elas começam com o mesmo texto, então se uma mudar a outra fica diferente. Vale levar a constante para `packages/shared`. Por ficar gravada no dado, uma mudança futura no texto também não alcança as versões já gravadas, e isso não está escrito na Tech Spec.
- Na tela da professora (`apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.tsx:122-125`), a frase fixa do sistema aparece sob o rótulo "Explicação:", dentro de um conteúdo apresentado como saída da IA. O texto deixa claro que a explicação foi retirada, mas o `pedagogia-reviewer` pode querer conferir como ele fica na aprovação da versão.
- `apps/api/src/artefato/artefato.int.test.ts:881` e `apps/api/src/atividade/correcao/explicacao.int.test.ts:314` repetem a frase por extenso em vez de importar `EXPLICACAO_RETIRADA`. Isso serve para fixar o texto exato, mas se ele mudar são três lugares para atualizar.
- O comentário de documentação de `semAExplicacaoDoGabaritoAnterior` (`conferencia.ts:49-52`) cita o nome da correção. Esse histórico cabe melhor no commit do que no código.

## test-engineer · 1ª rodada · APROVADO · 2026-12-04 07:57:29 · `tasks/correcoes/2026-12-04-explicacao-na-adaptada.md`

VEREDITO: APROVADO

**Cenários exigidos:**
- **Caminho feliz:** o gabarito da Q2 é corrigido de B para C e depois a atividade é adaptada. A versão nasce em C, com a frase fixa no lugar da explicação. A professora lê a frase na versão que vai aprovar, e o aluno a lê no `meu-diagnostico` depois da aprovação.
- **Borda 1:** a questão corrigida e devolvida ao gabarito do modelo (B, C e de novo B) fica com a explicação. Na mesma atividade, outra questão continua corrigida (Q5, de A para B) e perde a dela.
- **Borda 2:** o modelo escreve outra explicação para a questão corrigida. Ela não é gravada.
- **Borda 3:** a explicação antiga não chega ao modelo.
- **Borda 4:** a explicação do artefato original não muda.
- **Borda 5:** nas questões sem correção, a versão guarda a explicação que o modelo devolveu.
- **Permissão e isolamento:** a correção não cria query, rota nem escopo novo. A leitura das correções (`correcoesDoGabarito`) é a mesma de antes, e o isolamento entre escolas continua coberto em `explicacao.int.test.ts` › "isolamento entre escolas".
- **Concorrência:** a correção que chega enquanto o modelo gera já é recusada por teste que existia. A função nova é pura e roda depois de `exigirAdaptacaoFiel`, na mesma transação, com o artefato travado. Não há corrida nova.

**Cobertos:**
- Os 4 blocos de mutação batem com o `git diff`, e não há cláusula nova sem bloco.
  - O bloco 1 (a função não troca nada) é pego em `explicacao.int.test.ts`, porque o adaptador falso repete a explicação antiga.
  - O bloco 2 (todas as questões perdem a explicação) é pego pelo teste da questão devolvida ao gabarito do modelo.
  - O bloco 3 (`atividadeNoGabaritoEfetivo` sem a troca) cai em `expect(recebido)`.
  - O bloco 4 (`concluir` sem a troca) cai na asserção sobre a explicação gravada. É o único teste em que o modelo falso escreve uma explicação nova, e por isso só ele alcança essa linha. A escolha está certa.
- A comparação por índice em `semAExplicacaoDoGabaritoAnterior` está protegida: `exigirAdaptacaoFiel` roda antes e exige o mesmo número de questões, na mesma ordem.
- A frase fixa aparece como texto literal nos testes. Qualquer mudança nela quebra os testes, o que guarda o texto.
- A linha nova do `cenarios.md` (RF2) tem teste para cada item:
  - não vai ao modelo: `artefato.int.test.ts` e `conferencia.test.ts`;
  - frase gravada: `explicacao.int.test.ts`;
  - frase por cima do que o modelo devolve: `artefato.int.test.ts` e o teste de unidade;
  - o aluno lê a frase: `explicacao.int.test.ts`, com `not.toContain(EXPLICACAO_DE_TESTE)`;
  - a questão devolvida ao gabarito do modelo fica com a explicação: `explicacao.int.test.ts`.
- As asserções conferem o conteúdo gravado e lido, e não só que o código rodou.
- Nenhum `.skip`, `.only` ou teste comentado nos três arquivos. Os testes de IA usam o adaptador falso da `FilaDeIa` ou o `comProvedor` com roteiro fixo, sem provedor pago.
- Rodei os testes, e todos passaram:
  - `conferencia.test.ts`: 28 de 28;
  - `explicacao.int.test.ts`: 14 de 14, inclusive os 12 que já existiam e que agora sobem com a `FilaDeIa` no lugar do `subirApi`;
  - o teste novo de `artefato.int.test.ts`: passou.

**Bloqueantes:** nenhum.

**Recomendações:**
- A frase fixa está escrita como texto literal em três arquivos de teste:
  - `apps/api/src/artefato/artefato.int.test.ts:881`
  - `apps/api/src/atividade/correcao/explicacao.int.test.ts:314`
  - `apps/api/src/artefato/conferencia.test.ts`, que importa a constante.

  Repetir o texto guarda o que o aluno lê, mas vale um comentário curto dizendo que a repetição é de propósito, para ninguém trocar por import.
- No `preparar`, o modelo recebe a frase fixa no lugar da explicação, e não um campo vazio. Está correto, porque o `concluir` grava a frase por cima do que voltar. Mesmo assim, a frase deve ganhar uma linha na Tech Spec §5.7 dizendo que o modelo a vê como entrada, para o `llm-integrator` avaliar se ela interfere na adaptação das outras questões.
- `explicacao.int.test.ts:327`: o teste confere a citação da Q2 no diagnóstico, mas não confere que a Q2 da versão adaptada não tem marca de explicação escrita para o gabarito anterior. Como o gabarito dela é o efetivo, essa marca não deveria existir. Uma asserção curta sobre isso tiraria a dúvida do leitor.

## llm-integrator · 1ª rodada · APROVADO · 2026-12-04 07:57:35 · `tasks/correcoes/2026-12-04-explicacao-na-adaptada.md`

VEREDITO: APROVADO

Perfis usados: `padrao`, na tarefa `adaptar_atividade` (`packages/core/src/ia/tasks/adaptar-atividade.ts`), sem mudança. A correção não cria tarefa nem chamada de modelo. É o perfil adequado para reescrever uma atividade inteira.

Custo estimado por professor/mês: acréscimo de R$ 0, porque as chamadas continuam as mesmas.
- A entrada diminui um pouco em cada questão corrigida. A explicação, de até 600 caracteres, dá lugar à frase fixa, de cerca de 135. Uma explicação original mais curta que a frase aumentaria a entrada em poucas dezenas de tokens.
- O teto de entrada de 22.900 tokens continua cobrindo o pior caso.
- A saída não muda de ordem de grandeza. O modelo ainda preenche `explicacao`, que é obrigatória, e o texto da questão corrigida é descartado.

Prompt versionado: sim (`packages/core/src/ia/prompts/adaptar-atividade.ts`, versão `2026-10-04.2`, sem mudança). A frase `EXPLICACAO_RETIRADA` vai ao modelo dentro do bloco de dado e não funciona como instrução.

Validação de schema: sim. `conteudoDeAtividadeSchema` vale no gateway e de novo em `concluir`, e a frase cabe no limite de `explicacao` (máximo 600). Saída com o gabarito antigo continua caindo em `IA_SAIDA_INVALIDA` por `conferir` e por `exigirAdaptacaoFiel`.

Aprovação humana no caminho: sim. A versão nasce com a entrega pendente, na mesma transação, e a professora lê a frase antes de aprovar.

Bloqueantes: nenhum.

O que conferi:
- **Envio ao modelo:** `preparar` monta a entrada com `atividadeNoGabaritoEfetivo`, que já retira a explicação antiga das questões em outro gabarito.
- **Gravação:** `concluir` roda `exigirAdaptacaoFiel` e só depois `semAExplicacaoDoGabaritoAnterior`, sob a trava do artefato e com as correções relidas. O que o modelo escrever na questão corrigida não chega ao artefato.
- **Critério:** a comparação é com o gabarito do modelo. A questão corrigida e devolvida a ele mantém a explicação.
- **Registro da execução:** o gateway não mudou. O consumo continua guardando a saída bruta do modelo, como pede a regra 30, item 4. Não achei leitor que mostre essa saída à professora ou ao aluno.
- **Testes:** os de integração usam o adaptador falso ou um modelo de mentira via `FilaDeIa`, sem provedor pago. As duas metades (o que vai ao modelo e o que se grava) têm teste e mutação declarada.
- **Execução:** rodei `conferencia.test.ts` e `tasks/conteudo.test.ts`, com 65 de 65 passando. Não rodei os testes de integração nem as mutações.

Recomendações:
- O prompt não diz nada sobre `explicacao`. Quando entrar o modelo real, vale incluir na avaliação um caso com a frase fixa na entrada. O objetivo é ver se o modelo não a leva para o enunciado nem tenta voltar o gabarito. A volta do gabarito já seria recusada, mas custaria repetição.
- `semAExplicacaoDoGabaritoAnterior` compara as questões pela posição e depende de `exigirAdaptacaoFiel` ter rodado antes em `concluir`. Vale dizer isso no comentário da função.
- Os dois testes de integração repetem a frase por extenso. Eles podem importar `EXPLICACAO_RETIRADA`, ou manter o literal em um só lugar, se a intenção for fixar o texto.

Arquivos relevantes, em ``:
- `apps/api/src/artefato/adaptacao.command.ts`
- `apps/api/src/artefato/conferencia.ts`
- `apps/api/src/artefato/artefato.int.test.ts`
- `apps/api/src/atividade/correcao/explicacao.int.test.ts`
- `tasks/correcoes/2026-12-04-explicacao-na-adaptada.md`

## pedagogia-reviewer · 1ª rodada · APROVADO · 2026-12-04 07:57:37 · `tasks/correcoes/2026-12-04-explicacao-na-adaptada.md`

VEREDITO: APROVADO

Amostras avaliadas: 7 situações de saída. Avaliei pelo código, pelo texto fixo e pelos testes. O prompt não trouxe fotos da tela, e não rodei os testes (o `pnpm` não está no PATH deste shell).

1. Adaptação pedida depois de corrigir B para C, lida pela professora: gabarito C, com a frase fixa no lugar da explicação de B.
2. A mesma versão no `meu-diagnostico` do aluno: resposta C, frase fixa e citação.
3. Questão corrigida e devolvida ao gabarito do modelo antes da adaptação: mantém a explicação original, o que é correto.
4. Questões sem correção: a explicação é a que o modelo devolveu.
5. Correção feita enquanto o modelo gera: a versão é recusada, como já era antes desta mudança.
6. Caso inverso, com o gabarito voltando a B depois de a versão em C existir: o aluno não recebe a frase fixa nem explicação contraditória. A professora vê o rótulo descrito abaixo.
7. Reaplicação sobre versão já adaptada, que continua bloqueada, e Tutor, PDF e resumo da conversa, que não exibem a explicação.

Problemas por categoria:
- Nível: nenhum bloqueante. A frase é longa para quem recebe a versão adaptada (recomendação 1).
- Distratores: não se aplica, a mudança não altera alternativas.
- Gabarito: correto nos casos avaliados. Não achei caminho novo em que a explicação da IA fique ao lado de um gabarito que ela contradiz.
- Alinhamento curricular: habilidade e citação seguem as do original.
- Correção de discursiva: não se aplica.
- Tom: neutro e respeitoso. A frase não expõe quem corrigiu nem diz nada sobre o aluno.
- Tutor e recusa de escopo: não se aplicam. O Tutor não recebe a explicação.

Exemplos concretos do que saiu errado:
- No caso 6, a tela da professora monta a seguinte linha: "Explicação (escrita para o gabarito anterior): O gabarito desta questão foi corrigido por um professor da escola, e a explicação escrita pela IA para o gabarito anterior foi retirada." O rótulo diz que o aviso é uma explicação escrita para outro gabarito. É confuso, mas não é falso a ponto de levar a erro, porque a linha "Gabarito corrigido de C para B" aparece acima. A origem é `apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.tsx:123-126`.

Ajuste sugerido no prompt ou na recuperação de contexto: nenhum. Retirar a explicação antiga da entrada do modelo e sobrescrever a saída resolve sem depender de instrução no prompt.

Bloqueantes: nenhum.

Recomendações:
1. **Frase para o aluno** (`apps/api/src/artefato/conferencia.ts:46`). Ela é lida por aluno do 6º ano, inclusive por quem recebeu "linguagem direta" ou "enunciado simplificado". Tem voz passiva, duas orações encadeadas e fala em um "gabarito anterior" que esse aluno nunca viu. Sugestão: "Um professor da escola corrigiu a resposta certa desta questão. Por isso, ela está sem a explicação. Releia a página indicada." A frase também precisa servir à professora que aprova a versão. A troca exige atualizar os dois testes de integração e a `techspec.md` §5.7.
2. **Rótulo no caso inverso** (`ConteudoDoArtefato.tsx:123-126`). Quando o conteúdo for o aviso fixo, não acrescentar "(escrita para o gabarito anterior)", ou nem usar o rótulo "Explicação". Vale um teste do caminho em que a versão nasce em C e o gabarito depois volta a B.
3. **Textos diferentes na mesma turma.** Quem fez a atividade original lê "corrigido por um professor da escola em dd/mm/aaaa." (`apps/web/src/areas/aluno/atividades.ts:41-43`). Quem fez a versão adaptada pedida depois da correção lê a frase nova, sem data. Vale unificar a redação quando mexer em uma das duas.
4. **Questão sem explicação.** O aluno da versão adaptada fica sem saber por que a resposta é a certa, e não vi caminho para a professora escrever uma explicação própria antes de aprovar. É decisão de produto e cabe no `TODO.md`. Importa mais para quem precisa de adaptação.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-04 08:07:51 · `tasks/correcoes/2026-12-04-explicacao-na-adaptada.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum
Recomendações: nenhuma nova.

A 1ª rodada não exigiu correção. Nesta rodada auditei só o que mudou desde ela, e cada mudança atende a uma recomendação da 1ª rodada.

- **`conferencia.ts`:** o comentário de `semAExplicacaoDoGabaritoAnterior` não cita mais o nome da correção. Ganhou uma linha dizendo que a comparação é pela posição e só vale depois de `exigirAdaptacaoFiel`, como pediram tenancy-guardian, infra-guardian, llm-integrator e revisor-geral. O código não mudou.
- **Os dois testes de integração:** um comentário diz que o texto da frase é repetido de propósito. Em `explicacao.int.test.ts:347-348` entraram duas asserções, como pediu o test-engineer:
  - na questão 2 da versão adaptada, o gabarito efetivo é o da própria versão;
  - o aluno não recebe `gabaritoCorrigidoEm`.

  As duas provam a regra: com `daAdaptada[1].gabarito` definido, a primeira falha se o efetivo divergir.
- **`techspec.md` §5.7:** agora diz que o modelo recebe a frase como entrada e que a frase fica gravada no dado, então mudar o texto não alcança as versões já gravadas. Só documenta o que o código já fazia.
- **`docs/aia/correcao-de-objetiva.md` (R6):** registra que a frase é texto do sistema dentro de um artefato atribuído à IA, como pediu o conformidade-reviewer.
- **`TODO.md`:** ganhou cinco linhas para o que ficou fora desta correção, cada uma com dono. Três dependem de tela, de `packages/shared` ou de decisão de produto, e uma espera o modelo real. Não é invasão de escopo: registrar é o destino certo.
- **Documento da tarefa:** a tabela de "Recomendações sem aplicar" diz o destino de cada recomendação ou por que foi recusada.

Os arquivos que conferi:
- tasks/correcoes/2026-12-04-explicacao-na-adaptada.md
- apps/api/src/artefato/conferencia.ts
- apps/api/src/atividade/correcao/explicacao.int.test.ts
- tasks/prd-correcao-e-atencao/techspec.md

## test-engineer · 2ª rodada · APROVADO · 2026-12-04 08:08:13 · `tasks/correcoes/2026-12-04-explicacao-na-adaptada.md`

VEREDITO: APROVADO

Cenários exigidos: os mesmos da 1ª rodada.
- **Caminho feliz:** o gabarito da questão 2 é corrigido de B para C, a atividade é adaptada, e a versão grava a frase fixa no lugar da explicação. A professora lê a frase ao aprovar, e o aluno a lê no `meu-diagnostico`.
- **Bordas:** a questão corrigida e devolvida ao gabarito do modelo (B, C, B) fica com a explicação. A explicação que o modelo escreve para a questão corrigida não é gravada. A explicação antiga não vai ao modelo. O original não muda. As questões sem correção ficam com a explicação do modelo.
- **Permissão e isolamento:** nenhuma query, rota ou escopo novo. O bloco "isolamento entre escolas" do mesmo arquivo continua valendo.
- **Concorrência:** sem corrida nova. A função é pura e roda com o artefato travado, depois de `exigirAdaptacaoFiel`.

Cobertos: auditei o diff desde a rodada aprovada e o que ele afeta.
- **As três recomendações minhas da 1ª rodada foram aplicadas:**
  - O comentário de que o literal é repetido de propósito está em `artefato.int.test.ts:881` e em `explicacao.int.test.ts:314`.
  - A `techspec.md` §5.7 agora diz que o modelo vê a frase fixa como entrada e que as versões já gravadas não mudam se a frase mudar.
  - Há duas asserções novas em `explicacao.int.test.ts:347-348`. A primeira diz que o `gabaritoEfetivo` da versão, na questão 2, é o gabarito dela. A segunda diz que a questão 2 lida pelo aluno não tem `gabaritoCorrigidoEm`.
- **A segunda asserção pode falhar:** `gabaritoCorrigidoEm` existe e só entra quando há correção (`minha-atividade.service.ts:414`), e o mesmo arquivo já afirma a presença dele em outros casos. A primeira também pode: se `gabaritoEfetivo` vier `undefined`, ela falha contra 2.
- **As quatro mutações continuam aplicáveis:** em `conferencia.ts` só mudou o comentário de documentação. As linhas que elas trocam e os nomes dos testes citados não mudaram.
- **Teste rodado:** `npx vitest run --project integracao apps/api/src/atividade/correcao/explicacao.int.test.ts` passou 14 de 14.
- Não há `.skip` nem teste comentado, e nenhum teste chama provedor pago.
- O resto do diff é documentação: o `TODO.md`, a AIA (R6, com a frase fixa como texto do sistema), os achados e o índice.

Bloqueantes: nenhum.

Recomendações: nenhuma nova. As que ficaram abertas estão no `TODO.md`, com dono: a reescrita da frase, o rótulo no caso inverso, a frase repetida entre a API e a web, e a avaliação com o modelo real.

Arquivos:
- apps/api/src/atividade/correcao/explicacao.int.test.ts
- apps/api/src/artefato/conferencia.ts
- tasks/correcoes/2026-12-04-explicacao-na-adaptada.md
