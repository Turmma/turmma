# Achados das revisões — `tasks/prd-correcao-e-atencao/3_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-01 22:04:25 · `tasks/prd-correcao-e-atencao/3_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nova nem migration nesta tarefa. O `apresentado` continua sendo gravado em `validacao_do_lote`, que já existia, e a tarefa não muda o esquema. Em `packages/shared/src/atividade/correcao.ts:63`, `questaoDoLoteSchema.quaseTodosAcertaram` é booleano opcional e não leva id de aluno.

Queries verificadas: nenhuma query, repository ou endpoint novo ou alterado.
- `quaseTodosAcertaram` (`packages/core/src/atividade/correcao-de-objetiva.ts:555`) e `resumoDoLote` (`apps/api/src/atividade/correcao/lote.ts:93-95`) são funções puras. Elas só contam as linhas `correcoes` que o `correcao.service.ts` já carrega pelo caminho com escopo, que esta tarefa não alterou (linha 133).
- O denominador é `correcoes.length`, o lote que já foi lido com escopo. Não entra contagem de fora.
- `encerramento.ts:120-133` perdeu a soma `acertosDoLote`, que cruzava as respostas do lote. Não entrou leitura nova.
- Na web, o diff não acrescenta chamada à API nem passa `escolaId`.
- Nenhum endpoint passou a aceitar `escolaId` no corpo ou na query.
- Não aparece `@Unscoped()` novo.
- Nenhuma consulta da camada de rede foi afetada.

Teste de isolamento: nenhum teste novo, e esta tarefa não pede um, porque não há módulo, repository nem endpoint novo. Os testes de isolamento de `GET …/correcao` e da aprovação do lote que já existiam continuam valendo, já que o caminho de leitura não mudou. O dado novo pertence à questão:
- `correcao.int.test.ts:244-273` confere que o `apresentado` gravado é igual ao `GET` e que a correção do aluno não ganha marca.
- `lote.test.ts:328-332` confere que o `apresentado` não leva id de aluno a mais.

Bloqueantes: nenhum.

Recomendações:
- `MINIMO_DE_COLEGAS_PARA_COMPARAR` e `FRACAO_DA_TURMA_QUE_ACERTOU`, em `packages/core/src/atividade/correcao-de-objetiva.ts:523,526`, ainda falam em "colegas" e "turma". Agora servem a um fato da questão contado sobre os corrigidos, não sobre a turma. Renomear (por exemplo `MINIMO_DE_CORRIGIDOS_PARA_QUASE_TODOS` e `FRACAO_DOS_CORRIGIDOS_QUE_ACERTOU`) evitaria que alguém volte a ler isso como comparação entre alunos.
- O "mínimo de 5 corrigidos" fica guardado só no relatório por questão. Se um dia o relatório chegar à coordenação ou à rede, a questão de "quase todos" com poucos alunos reabre a conversa sobre a regra 8. Hoje o relatório não chega lá.

## frontend-reviewer · 1ª rodada · APROVADO · 2026-12-01 22:04:39 · `tasks/prd-correcao-e-atencao/3_task.md`

VEREDITO: APROVADO

Tela vista: não. As fotos estão indisponíveis: a vitrine não abre o lote, porque o GET da correção responde 500 (ZodError em `validacaoParaATela`, pelo `apresentado` semeado), e a tela fica em "Carregando…". Revisei pelo código, e o e2e `professor-aprovar.spec.ts` passou (6 casos, computador e celular). A tela será vista na validação, com o seed da vitrine consertado. Não medi a altura da página a 1366 × 768. Tampouco a medi no código, mas a tarefa só acrescenta um trecho de texto numa célula que já existia, sem bloco novo.

Estados: ok. A tarefa não mexe em carregando, vazio nem erro de `Aprovar`. Só a célula "Acertaram" do resumo por questão ganhou texto, em `apps/web/src/areas/professor/atividades/aprovar.ts` e `Aprovar.tsx:418`.

Acessibilidade: ok.
- O fato "Quase todos acertaram" vai em texto na célula, depois de "27 de 28 ·". Não depende de cor nem de ícone.
- `Table` mantém `caption`, `th` e `scope`. O lote de antes da F6d, sem o campo, mostra só "N de M".

Chromebook fraco: ok. A mudança é uma função pura e uma string na célula, sem custo novo de render nem de rede.

Celular: ok pelo código, sem foto.
- A 360 px a `Table` vira lista com `dd` em `break-words`, então "27 de 28 · Quase todos acertaram" quebra de linha em vez de estourar.
- A 1366 px a célula quebra linha, e a tabela rola dentro do próprio contêiner se não couber.
- Nada depende de hover, e nenhum alvo de toque ou botão foi alterado.

Ação oficial protegida: sim. A aprovação do lote continua com o botão desabilitado até abrir os destaques (D33). O fato da questão não marca nenhum aluno.

Texto e regra 70, D88, D57:
- Saíram a frase "Questão anulada conta como erro…", a pista "Há questão anulada: pode ser a sua decisão" e "ou erro em questões que quase toda a turma acertou".
- `padrao_de_erro` diz só "A mesma alternativa em todas as questões respondidas."
- Os testes `Aprovar.test.tsx` e `aprovar.test.ts` provam duas coisas: nenhuma linha de aluno leva a marca, e nenhum texto fala de turma, colegas ou anulada.
- O grep por `turma acertou`, `errouOnde`, `acertosDoLote` e `PISTA_DO_PADRAO` não acha mais nada em `apps/web/src`, `packages/shared/src`, `docs/interface.md` nem `e2e`. O que sobra é uso sem relação, como "Onde a turma faz a prova".
- `docs/interface.md` 1.4 (linha 252) e 1.9 (linha ~618) estão atualizados, e o `gallery/sections/surfaces.tsx:32` não compara mais o aluno com a turma.
- Em português do Brasil, sem termo técnico vazando.

Bloqueantes: nenhum.

Recomendações:
1. Conserte o seed da vitrine para o `apresentado` passar no `validacaoParaATela` e refaça as fotos do lote. A tela de `Aprovar` com "Quase todos acertaram" precisa ser vista a 360 px e a 1366 px, na escola cheia e na vazia. A causa não é a tarefa, porque `quaseTodosAcertaram` é opcional no schema.
2. Quando a API responde 500 (ZodError), a tela fica em "Carregando…". Confira se o erro de carregamento do lote aparece com "o que fazer" e o botão de tentar de novo. O código desta tarefa não toca nisso, e a observação vem só do relato da vitrine.
3. Nenhum e2e cobre o texto "Quase todos acertaram". Se o seed do e2e tiver 5 ou mais corrigidos e uma questão com 90% de acertos, vale uma asserção a 360 px para provar que a linha quebra sem rolagem horizontal.
4. `Aprovar.tsx:44`: o import `acertaramNaQuestao` está fora da ordem alfabética dos vizinhos (fica antes de `explicacoesDoDestaque`, mas depois de `estadoDoDestaque`). É só estilo.

## pedagogia-reviewer · 1ª rodada · APROVADO · 2026-12-01 22:04:40 · `tasks/prd-correcao-e-atencao/3_task.md`

VEREDITO: APROVADO

Amostras avaliadas: 7. Li o texto que a professora vê no destaque aberto e na linha fechada, o que o motivo diz e a linha da questão em `Aprovar`. Li o `docs/interface.md` 1.4 e 1.9, o texto da galeria, os testes de unidade, componente e integração e as quatro regras de destaque. Não há fotos: a vitrine falhou por causa que não é desta tarefa, então a tela foi revisada pelo código. O e2e passou nos 6 casos, no computador e no celular.

Problemas por categoria: nenhum bloqueante. Só recomendações, de texto e de documento.

Exemplos concretos do que saiu certo:
- **Nível e tom.** "Quase todos acertaram" fica em texto, na célula "Acertaram" da linha da questão: `aprovar.ts:89` e `Aprovar.tsx:418`. É fato da questão, sem juízo sobre o aluno. O texto do `padrao_de_erro` agora diz só "A mesma alternativa em todas as questões respondidas." (`aprovar.ts:54`) e não compara ninguém com a turma, o que respeita a D88. Um motivo curto e verificável é o que a professora consegue defender diante de um pai.
- **Gabarito e limiares.**
  - `quaseTodosAcertaram` usa 90% e o mínimo de 5 corrigidos, nos dois lados da fronteira. O denominador é `correcoes.length`, não a turma toda (`lote.ts:95`), e é o que um professor esperaria.
  - A prova de papel com questão anulada não gera destaque falso. A anulada fica fora da "mesma alternativa" (`correcao-de-objetiva.ts`, `mesmaAlternativaEmTodas`) e conta como erro na questão.
  - A pista "Há questão anulada: pode ser a sua decisão" saiu. Isso é coerente: sem o erro-onde-a-turma-acertou, a anulada não causa mais o `padrao_de_erro`, e manter a frase diria o que o sistema não faz.
- **Nenhum aluno é marcado.**
  - `Aprovar.test.tsx` confere que a tabela "Outras" (onde está Clara, que errou a questão 1) e a lista de destaques não trazem "Quase todos", "turma" nem "colegas".
  - O teste de integração faz o mesmo no JSON da correção do aluno que errou, e confere que o `apresentado` gravado é igual ao do `GET …/correcao`.
- **Compatibilidade.** O lote antigo, sem o campo, mostra só "20 de 28" (`quaseTodosAcertaram === true`, e o schema é opcional).
- **Alinhamento com a D88.** `docs/decisoes.md:1669` diz exatamente isso: o erro do que a turma acertou sai do destaque individual e vira "questão que quase todos acertaram" no relatório por questão.

Ajuste sugerido no prompt ou na recuperação de contexto: nenhum.

Bloqueantes: nenhum.

Recomendações:
1. `docs/mvp-rapido.md:149-153` ainda descreve o `padrao_de_erro` como "erro em metade ou mais das questões que 90% dos colegas acertaram" e diz "vale o Joaquim olhar". Isso agora é falso e ficou decidido na D88. O arquivo é um retrato do MVP, mas quem o ler vai achar que o código compara o aluno com a turma. Vale uma nota de "superado pela D88" ou a troca da frase.
2. `docs/aia/correcao-de-objetiva.md:50`, `:71` e `:392` falam em "item com padrão de erro suspeito". O item 4 da AIA já registra a decisão da D88, mas o texto corrido não. Isso pode ficar para a tarefa que mexer na AIA.
3. A linha da questão diz o fato, mas não diz por que a professora deveria olhar. Uma frase curta de ajuda, por exemplo "pode indicar questão fácil ou gabarito a conferir", daria sentido ao aviso. Ela só vale se mantiver a ausência de juízo sobre aluno. Isso é opcional e talvez caiba na 10.0, a do gabarito corrigido.
4. Em `Aprovar.tsx:418`, "27 de 28 · Quase todos acertaram" numa célula só funciona. No celular, a 360 px, a tabela vira lista com o mesmo rótulo, e o e2e passou. Quando a vitrine voltar, confira numa foto que o texto não quebra de forma estranha.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-01 22:04:46 · `tasks/prd-correcao-e-atencao/3_task.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum. A mudança é só lógica pura em `destaquesDaTentativa` e `resumoDoLote` e texto na tela. A rotina de encerramento ficou mais barata, porque saiu o `acertosDoLote`, que percorria o lote inteiro a cada questão.
Rate limit: ok. Nenhuma rota nova e nenhum limite mexido.
Fila e prioridade: ok. Nenhum job novo; o `corrigirLote` em `packages/core/src/atividade/encerramento.ts` continua no mesmo caminho e faz menos trabalho.
Concorrência: protegida. Não há escrita nova. O `apresentado` continua sendo gravado pelo caminho que já existia, com a conferência da marca em `correcao.service.ts:200`.
Índice e paginação: ok. Nenhuma query nova. O `quaseTodosAcertaram` sai das linhas já lidas para o resumo.
Degradação de IA: não se aplica.
Migration: não se aplica. O campo `quaseTodosAcertaram` é opcional no `questaoDoLoteSchema` (`packages/shared/src/atividade/correcao.ts:63`), então o `apresentado` gravado antes continua válido e a web trata a ausência do campo (`aprovar.ts`, `=== true`).
Métrica e alerta: ok. Nenhum caminho quente novo e nenhum alerta novo.
Bloqueantes: nenhum.
Recomendações:
- `apps/api/src/atividade/correcao/correcao.service.ts:158` e `:200`: o campo novo muda o `marcaDoApresentado` de todo lote pendente. Quem leu a correção antes do deploy e aprova depois dele recebe `CONFLITO` e precisa reabrir a tela. Isso não causa perda de dado e o deploy é fora do horário letivo. Vale uma linha na nota do deploy da F6d, ou no runbook, dizendo que esse conflito, logo depois do deploy, é esperado.
- Os lotes pendentes que já foram corrigidos guardam em `correcao.destaques` o `padrao_de_erro` calculado pela regra antiga, a que comparava o aluno com a turma. Esses lotes não são recorrigidos. Quem decide se isso pede recorreção ou migração de dado é o `conformidade-reviewer`. Não é questão de carga.

Os testes de unidade da lógica alterada passaram: 51 de 51, em `packages/core/src/atividade/correcao-de-objetiva.test.ts` e `apps/api/src/atividade/correcao/lote.test.ts`. Não rodei o teste de integração (`correcao.int.test.ts`), o da tela nem o e2e.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-01 22:04:47 · `tasks/prd-correcao-e-atencao/3_task.md`

VEREDITO: APROVADO

**Campos pessoais tocados:** nenhum. O único campo novo é `porQuestao[].quaseTodosAcertaram`, um booleano sobre a questão, sem id nem nome de aluno (`packages/shared/src/atividade/correcao.ts:63`, `apps/api/src/atividade/correcao/lote.ts:95`). Ele é opcional no contrato, então o `apresentado` gravado antes continua válido. A tarefa também diminui o que se infere sobre o aluno: sai `errouOndeATurmaAcertou`, que comparava o aluno com os colegas num destaque individual. Isso cumpre a D88 e a regra 70, item 7.

**Fora da tabela de dados do docs/lgpd.md:** nada. Não há migration nem campo pessoal novo. O valor é recalculado das linhas de `correcao` e vai para `validacao_do_lote.apresentado`, que já existia.

**Autorização por objeto:** ok. As rotas são as mesmas (`GET …/correcao` e aprovar o lote), com o alcance já aplicado em `correcao.service.ts` e no repository. O campo novo é agregado e chega só ao professor da turma pela mesma rota. O resumo do lote não ganhou nenhum consumidor de coordenação ou rede: os arquivos de `coordenacao/material` que aparecem na busca por `porQuestao` são de outro domínio.

**Logs:** limpos. Nenhum log foi adicionado ou mudou.

**Auditoria:** presente. A aprovação do lote continua gravando `validacao_do_lote`, agora com o campo novo dentro do `apresentado`. `correcao.int.test.ts` confere que o `apresentado` gravado é igual ao que o `GET` mostrou, que uma questão tem o fato e outra não, e que `destaques` fica vazio. Não há ação nova que exija auditoria.

**Envio externo:** nenhum. Não há IA nem provedor no caminho; `quaseTodosAcertaram` é uma função pura no `core`.

**Seed/fixture:** sintético. Os testes usam UUIDs fabricados e nomes como "Aluna Sintética Bia Souza" e "Clara Sintética". A galeria (`apps/web/src/gallery/sections/surfaces.tsx:32`) usa "Gil P.", também inventado.

**Exposição:**
- O DTO de saída continua explícito; `questaoDoLoteSchema` é `z.strictObject`.
- O mínimo de 5 corrigidos impede que o fato diga algo útil sobre a resposta de um aluno específico. Mesmo com 5 de 5, o professor já vê cada correção.
- Os testes provam que a marca não chega a nenhuma linha de aluno: `Aprovar.test.tsx` (abas Outras e Destaques) e `correcao.int.test.ts` (a correção de Davi, sem "quase", "turma" ou "colega").

**Pergunta de fechamento:** esta tarefa não muda a resposta. O dado novo é da questão, não do aluno, e o arquivo do titular e a lista de compartilhamento continuam como estavam.

**Bloqueantes:** nenhum.

**Recomendações:**
1. O campo novo muda o hash de `marcaDoApresentado`. Um lote que o professor leu antes do deploy e tenta aprovar depois cai em `CONFLITO` e precisa ser relido. Não é LGPD; registro para a validação e o `infra-guardian` (`apps/api/src/atividade/correcao/correcao.service.ts:200`).
2. Em `apps/api/src/atividade/correcao/lote.test.ts`, o caso "o fato é da questão… não leva id de aluno a mais" só confere um id (`ALUNOS[9]`). Conferir que nenhum id do lote sem destaque aparece no `apresentado` deixaria a prova mais forte.
3. A constante `MINIMO_DE_COLEGAS_PARA_COMPARAR` agora conta corrigidos, não colegas. Trocar o nome (por exemplo, `MINIMO_DE_CORRIGIDOS_PARA_QUASE_TODOS`) evitaria ler o nome antigo como comparação entre alunos (`packages/core/src/atividade/correcao-de-objetiva.ts:71`).

Arquivos centrais da auditoria:
- `packages/core/src/atividade/correcao-de-objetiva.ts`
- `apps/api/src/atividade/correcao/lote.ts`
- `packages/shared/src/atividade/correcao.ts`
- `apps/web/src/areas/professor/atividades/aprovar.ts`
- `apps/web/src/areas/professor/atividades/Aprovar.tsx`
- `apps/api/src/atividade/correcao/correcao.int.test.ts`

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-01 22:04:55 · `tasks/prd-correcao-e-atencao/3_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum novo, e nenhum alterado. A tarefa mexe no destaque e no relatório por questão da correção de objetiva, que é cálculo determinístico, sem IA. O teste `correcao.int.test.ts` continua provando que não há tabela `nota` nem `boletim`. Todos com autor humano? sim

Decisão autônoma sobre aluno: ausente. `quaseTodosAcertaram` é uma informação sobre a questão: não tem id de aluno e não gera destaque. O destaque deixa de comparar o aluno com os colegas, como manda a D88.

Aprovação registrada: ok. O `GET …/correcao` e o `apresentado` tiram `quaseTodosAcertaram` da mesma função, `resumoDoLote` (`apps/api/src/atividade/correcao/lote.ts:95`). O teste de integração prova que o que foi gravado é igual ao que foi mostrado. Como `marcaDoApresentado` muda junto com o campo, um professor que aprovar com a tela desatualizada recebe `CONFLITO` em `correcao.service.ts:200`. É o comportamento certo para a D56: fica registrado o que foi de fato mostrado.

Supervisão do tutor: não se aplica. A tarefa não toca no tutor.

Autonomia declarada e visível: sim, sem mudança.

Vigilância e D57: o que saiu melhora a situação. Não existe mais motivo que compare o aluno com a turma. Também saíram a frase e a pista da questão anulada, que passariam a dizer algo que o sistema não faz (regra 70, item 7). Os testes cobrem tudo o que o professor lê: a célula, a tabela "Outras", a região de destaques e o painel aberto (`Aprovar.test.tsx:704-753`, `aprovar.test.ts:310-340`). Nenhum texto novo usa vocabulário de nota.

D55 (discursiva e redação): não se aplica. É só objetiva, e nenhum campo sugere nota.

D45 e D64 (professor): não se aplica.

Fotos: indisponíveis, como o prompt avisa. Revisei a tela pelo código. A célula "Acertaram" mostra "9 de 10 · Quase todos acertaram" (`apps/web/src/areas/professor/atividades/aprovar.ts:87-90`, usada em `Aprovar.tsx:418`). O texto fica só na linha da questão, nunca na linha de aluno.

Bloqueantes: nenhum.

Recomendações:
1. **Lote corrigido antes desta tarefa e ainda pendente.** A coluna `correcao.destaques` desses lotes guarda `padrao_de_erro` calculado pela regra antiga, que comparava o aluno com a turma. Agora a tela explica esse destaque como "A mesma alternativa em todas as questões respondidas." (`aprovar.ts:52`), o que pode não ser verdade para aquele aluno. Como hoje só existe dado sintético, antes do piloto não é bloqueante. Vale registrar no `TODO.md` ou recalcular os destaques dos lotes pendentes no deploy, se algum lote real estiver pendente nessa hora.
2. **A tela não abre na vitrine.** O `GET` da correção responde 500 (ZodError em `validacaoParaATela`, `apps/api/src/atividade/correcao/correcao.service.ts:63`) por causa do `apresentado` semeado. Isso impede conferir esta tela pela foto. Não foi esta tarefa que causou, mas convém abrir uma correção própria, para que a próxima rodada da tela tenha foto.
3. **Nomes das constantes.** `MINIMO_DE_COLEGAS_PARA_COMPARAR` e `FRACAO_DA_TURMA_QUE_ACERTOU` (`packages/core/src/atividade/correcao-de-objetiva.ts:71-73`) ainda falam em comparar com colegas, e agora servem só para o fato da questão, cujo denominador são os corrigidos. Um nome como `MINIMO_DE_CORRIGIDOS_PARA_QUASE_TODOS` evita que alguém volte a usá-las num destaque individual.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-01 22:05:01 · `tasks/prd-correcao-e-atencao/3_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido ("portão local válido para o código atual (typecheck, lint, segredo, dependencias, unidade, alvo)")
Bloqueantes: nenhum

As subtarefas 3.1 a 3.5 estão feitas e não invadem a 4.0 nem a 10.0. A única divergência, a frase e a pista da anulada que saem em vez de serem trocadas, está registrada na `techspec.md` §4, no `cenarios.md` §4 "Textos" e no `docs/interface.md` 1.9. A busca pelos textos antigos (`turma acertou`, `errouOnde`, `acertosDoLote`, `PADRAO_COM_ANULADA`) não acha nada fora dos testes que negam a frase. O único lugar que chama `destaquesDaTentativa` (`encerramento.ts`) já não passa o lote. O `GET` e o `apresentado` tiram o `quaseTodosAcertaram` do mesmo `resumoDoLote`.

Recomendações:
1. `packages/core/src/atividade/correcao-de-objetiva.ts:625-628`: os nomes `MINIMO_DE_COLEGAS_PARA_COMPARAR` e `FRACAO_DA_TURMA_QUE_ACERTOU` ainda falam em comparar o aluno com os colegas, justamente o que a D88 tirou do destaque. Hoje eles só servem ao `quaseTodosAcertaram`. Vale renomear em tarefa própria (algo como `MINIMO_DE_CORRIGIDOS_PARA_QUASE_TODOS` e `FRACAO_QUE_E_QUASE_TODOS`), para quem ler depois não achar que a comparação continua.
2. Lotes `pendente` corrigidos antes desta tarefa guardam `padrao_de_erro` calculado pela regra antiga, a do erro onde a turma acertou. A tela agora explica esse destaque como "A mesma alternativa em todas as questões respondidas.", o que é falso para esses lotes. Sem produção e com dado sintético, o efeito hoje é nulo. Mesmo assim, vale registrar na `techspec.md` §4 que o destaque já gravado não é recalculado, ou recalcular os pendentes antes do piloto.
3. `apps/web/src/areas/professor/atividades/Aprovar.tsx:44`: o `acertaramNaQuestao` entrou fora da ordem alfabética da lista de imports. É detalhe.

## test-engineer · 1ª rodada · REPROVADO · 2026-12-01 22:06:12 · `tasks/prd-correcao-e-atencao/3_task.md`

VEREDITO: REPROVADO

**Cenários exigidos** (`cenarios.md` §1 RF1, as quatro linhas, mais a tabela da 3_task):
1. Um aluno erra só as questões que 9 de 10 colegas acertaram, com respostas variadas, e não ganha destaque. A mutação que o cenário declara é devolver `errouOndeATurmaAcertou` ao `padrao_de_erro`.
2. A mesma alternativa em 4 respondidas, com erro, dá `padrao_de_erro`, e 3 iguais não bastam. A prova em branco dá `em_branco`. Fora do histórico, 40 pontos disparam e 39 não.
3. `quaseTodosAcertaram`: 9 de 10 sim, 8 de 10 não, 4 de 4 não. Conta quem foi corrigido, não a turma inteira.
4. O `apresentado` gravado traz o mesmo `quaseTodosAcertaram` que o `GET …/correcao`.
5. A tela mostra o texto na linha da questão, nenhuma linha de aluno ganha marca, e o lote de antes da F6d continua como era.
6. O e2e `professor-aprovar` confere que a página não rola e o vocabulário proibido.
7. Não há permissão, isolamento nem concorrência a cobrir. A tarefa é uma função pura sobre linhas já lidas, sem rota, query nem escrita nova, e a escrita do `apresentado` já existia.

**Cobertos:** 2, 3, 4 (lido, não rodado), 5 e 6. Os 14 blocos de mutação batem com o `git diff`. `node tools/processo/mutacoes.ts --faltando` diz "nenhuma linha nova de produção com condição fica sem bloco". Cada bloco chega à cláusula pelo motivo certo:
- Os literais 4/4, 5/5, 8/10, 18/20 e 17/20 pegam as duas constantes nos dois lados da fronteira.
- `anuladas >= 0` é pego pelo `toEqual` estrito da questão 1.
- O `!mesmaAlternativaEmTodas` é pego por `(0,0,0,0,null)`.
- O `=== true` é pego pelo caso sem o campo.
- A célula sem condição é pega pelo `'27 de 28 · Quase todos acertaram'`.

As asserções de ausência na tela têm o positivo na mesma cena: "Clara Sintética" na tabela das outras e "Padrão de erro para conferir" na lista. Não há `.skip`, nem mock que esconda a regra, nem IA.

Rodei:
- `correcao-de-objetiva.test.ts` e `lote.test.ts`: 51 casos, verdes.
- `aprovar.test.ts` e `Aprovar.test.tsx`: 75 casos, verdes, rodando da raiz. Rodando de `apps/web`, o `aprovar.test.ts` não carrega o `@educa/shared`; isso é do ambiente, não da tarefa.
- `correcao.int.test.ts`: não rodou. A infra da integração não estava de pé nesta máquina (falhou em `tools/testes/integracao.setup.ts:37`), então este caso só foi lido.

**Bloqueantes:**

1. O cenário 1 não tem teste que falharia sem a regra.
   - **Onde:** `packages/core/src/atividade/correcao-de-objetiva.test.ts:165-168`, o caso "erra todas as questões, que 9 de 10 colegas acertaram, com respostas variadas: nenhum destaque (D88)…". É o caso que a linha 1 da tabela cita.
   - **O que está errado:** o nome promete 9 de 10 colegas, mas o corpo não monta colega nenhum: `destaques(respostas(1, 2, 3, 0, 1))` sem lote.
     - O corpo é o mesmo do caso que a tarefa apagou, "alternativas variadas com erros não formam padrão quando não há turma com que comparar", que passava verde **com** o `errouOndeATurmaAcertou` no lugar (no código antigo, `colegas = 0` não chega ao mínimo de 5).
     - Se alguém devolver a comparação, como manda a mutação do cenário, o caso ou passa verde, se a comparação voltar por outro caminho (por exemplo, dentro de `corrigirLote` em `packages/core/src/atividade/encerramento.ts`), ou quebra com TypeError em `lote.corrigidos`, que é vermelho pelo motivo errado.
     - Nenhum outro teste segura o cenário. O caso novo de `correcao.int.test.ts` tem só 5 corrigidos, e com 4 colegas o código antigo nem comparava. `encerrar-no-papel.int.test.ts` não monta um lote em que a turma acerta.
   - **Correção exigida:** um caso pelo caminho real, que encerra a atividade e lê os destaques. Por exemplo em `apps/api/src/atividade/correcao/correcao.int.test.ts`, com `atividadeRespondida`:
     - 10 corrigidos; 9 acertam tudo; 1 erra as 5 questões com alternativas variadas (por exemplo `[1, 2, 3, 0, 1]`).
     - A asserção: `lote.destaques` igual a `[]`, e `outras` com esse aluno sem motivo.
     - No código antigo esse aluno sairia com `['padrao_de_erro']`, porque são 9 colegas, 5 questões da turma e 5 erros.
     - Cite esse caso na linha 1 da tabela. Ou mantenha o unitário com um nome que diga o que ele de fato monta ("um aluno sozinho, com respostas variadas, não tem padrão").

**Recomendações:**
- `correcao.int.test.ts:280`: o `not.toMatch(/quase|turma|colega/i)` sobre o JSON da linha do Davi só olha as chaves e os valores de hoje, então é guarda fraca. O que prova "nenhum aluno destacado pelo fato" é o `destaques` igual a `[]` da mesma cena, e basta.
- `aprovar.test.ts`, o caso "nenhum motivo de destaque compara o aluno com a turma…": o `Object.keys(textos)` sem `PISTA_DO_PADRAO_COM_ANULADA` testa o nome de um export, não o que o professor lê. O `not.toMatch` sobre `EXPLICACAO_DO_MOTIVO` e o teste de componente já cobrem isso.
- O caso de integração novo não foi executado nesta auditoria (a infra estava fora). Ele precisa ficar verde no portão da tarefa antes do commit.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-01 22:26:14 · `tasks/prd-correcao-e-atencao/3_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido ("portão local válido para o código atual (typecheck, lint, segredo, dependencias, unidade, alvo)")
Bloqueantes: nenhum

As duas recomendações que a ordem mandou aplicar foram feitas:
- **Constantes renomeadas.** Agora são `MINIMO_DE_CORRIGIDOS_PARA_QUASE_TODOS` e `FRACAO_QUE_E_QUASE_TODOS`, em `packages/core/src/atividade/correcao-de-objetiva.ts`, no export de `packages/core/src/index.ts`, na `techspec.md` §4 e nos blocos de "Mutações" do `3_task.md`. Os nomes antigos só sobram em `tasks/prd-avaliacao-e-correcao/6_task.md`, documento de outra spec que já terminou e que não precisa mudar.
- **Import em ordem.** `acertaramNaQuestao` está no lugar certo em `apps/web/src/areas/professor/atividades/Aprovar.tsx:31`.

O restante do diff está dentro da tarefa:
- **Caso novo em `correcao.int.test.ts`.** Monta 10 corrigidos: 9 acertam tudo e Davi erra as cinco questões, cada uma com uma alternativa diferente. Ele roda pela rota de verdade e confere três coisas:
  - a lista de destaques fica vazia;
  - Davi aparece em `outras` sem nenhum motivo;
  - as cinco questões saem com `[9, true]`.

  Na regra antiga, esse caso daria `padrao_de_erro`. Por isso ele prova a D88 pelo caminho real. O cenário correspondente no `3_task.md` foi atualizado.
- **`lote.test.ts`.** O teste agora confere que nenhum dos dez ids de aluno aparece no `apresentado`, e não só o último. A checagem ficou mais forte.
- **`docs/mvp-rapido.md`.** O texto marca como superado pela D88 o critério que comparava o aluno com a turma. Bate com a `techspec.md` §4.

Recomendações:
- `apps/web/src/areas/professor/atividades/aprovar.test.ts:321-324`: saiu a asserção que confirmava que `PISTA_DO_PADRAO_COM_ANULADA` não existe mais. O typecheck já cobre um import do nome, mas o teste de texto perdeu a guarda contra esse nome voltar como valor exportado. Vale manter a guarda, de preferência checando os valores e não as chaves.
- O comentário do unitário em `packages/core/src/atividade/correcao-de-objetiva.test.ts:166` remete ao `correcao.int.test.ts`. Isso está certo, mas o nome do caso ficou longo para o que ele prova. Pode encurtar.

## pedagogia-reviewer · 2ª rodada · APROVADO · 2026-12-01 22:26:16 · `tasks/prd-correcao-e-atencao/3_task.md`

VEREDITO: APROVADO
Amostras avaliadas: 1 diff de rodada nova (cinco arquivos de produto e teste, mais `docs/mvp-rapido.md` e o texto da tarefa). Não houve foto de tela.

Problemas por categoria:
- Nível: sem mudança.
- Distratores e gabarito: não se aplicam a esta rodada.
- Alinhamento curricular e D88: a correção exigida foi feita. Em `docs/mvp-rapido.md`, o texto que dizia que o `padrao_de_erro` compara o aluno com a turma agora marca isso como "Superado pela D88". O parágrafo dos limiares troca o segundo critério pelo fato "Quase todos acertaram". O critério que sobrou é só a mesma alternativa em quatro ou mais respostas com erro. A nota de histórico do `conformidade-reviewer` na linha 99 foi mantida, com o aviso de que foi superada. Isso é honesto com quem lê depois.
- Tom e texto na tela: a única mudança em `Aprovar.tsx` é a ordem alfabética de um import, então o que o professor lê não muda. Retirei do teste de textos a asserção que checava a ausência de `PISTA_DO_PADRAO_COM_ANULADA`. As asserções de que nenhum motivo cita "turma", "colega", "anulad" ou "decisão" continuam, e é isso que protege o texto.
- Renomeação (`FRACAO_QUE_E_QUASE_TODOS`, `MINIMO_DE_CORRIGIDOS_PARA_QUASE_TODOS`): o nome agora diz que se trata de fato da questão e não de comparação com colegas. Não achei referência velha em código, só em PRDs de tarefas antigas, que são histórico.

Exemplos concretos do que saiu errado: nenhum. O teste de integração novo cobre o caso que a regra antiga marcaria. São dez corrigidos, nove acertam tudo, e Davi erra as cinco questões com alternativas variadas. O esperado é nenhum destaque, Davi na lista "outras" sem `motivos`, e as cinco questões com 9 de 10 e `quaseTodosAcertaram` verdadeiro. O teste do `lote.test.ts` agora confere que nenhum dos dez ids de aluno aparece no `apresentado`, e não só o último.

Ajuste sugerido no prompt ou na recuperação de contexto: nenhum.

Bloqueantes: nenhum.

Recomendações:
- `tasks/prd-correcao-e-atencao/cenarios.md:16` ainda descreve o cenário RF1 como teste de unidade em `correcao-de-objetiva.test.ts`. Alinhe com `3_task.md`, que agora o põe em integração (e unidade).
- A tabela de revisões em `3_task.md` mostra `test-engineer` REPROVADO na rodada 1. Esse veredito não é da minha regra, mas o commit fica bloqueado até uma rodada aprovada dele.
- Sem fotos, não confirmei visualmente o relatório por questão com "Quase todos acertaram". O bug da vitrine (500 ZodError em `validacaoParaATela` pelo `apresentado` semeado) merece correção própria, para que a próxima tarefa de tela possa ser vista.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-01 22:26:21 · `tasks/prd-correcao-e-atencao/3_task.md`

VEREDITO: **APROVADO**

Esta foi a 2ª rodada. Auditei só o diff `ebee60b7..07646acd`, sem a pasta `achados`, e o que ele afeta. A árvore de trabalho é igual a `07646acd` fora de `tasks/`. Não há fotos da tela; como vocês disseram, nesta rodada a tela só mudou na ordem de um import em `Aprovar.tsx`.

- **Caminhos de escrita em Nota:** nenhum caminho novo nesta rodada. O teste novo em `correcao.int.test.ts:149-168` só lê o lote com `lerCorrecao`, e nada em produção passou a gravar `Nota`. Os caminhos auditados na 1ª rodada não mudaram. Todos com autor humano? sim.
- **Decisão autônoma sobre aluno:** ausente.
- **Aprovação registrada:** ok. O fluxo de aprovação do lote não mudou.
- **Supervisão do tutor:** ok. Esta tarefa não mexe no tutor.
- **Autonomia declarada e visível:** sim. Nada mudou aqui.
- **Correção exigida da rodada anterior:** não havia nenhuma. A recomendação que a ordem mandou aplicar foi feita:
  - `MINIMO_DE_COLEGAS_PARA_COMPARAR` virou `MINIMO_DE_CORRIGIDOS_PARA_QUASE_TODOS`, e `FRACAO_DA_TURMA_QUE_ACERTOU` virou `FRACAO_QUE_E_QUASE_TODOS`.
  - A troca está em `packages/core/src/atividade/correcao-de-objetiva.ts:71-89`, `packages/core/src/index.ts:451-453`, na techspec e nos blocos de mutação de `3_task.md`.
  - Procurei os nomes antigos, e também `errouOndeATurmaAcertou` e `PISTA_DO_PADRAO_COM_ANULADA`, em `apps/` e `packages/`. Nenhum aparece.
  - Os nomes novos falam da questão ("corrigidos", "quase todos") e não da turma nem dos colegas. Isso fica mais fiel à D88.
- **O que o diff acrescenta e reforça a regra 70 item 7 e a D88:**
  - O cenário "erra só o que 9 de 10 acertaram" agora passa pelo caminho real (`correcao.int.test.ts:149-168`). São 10 corrigidos, 9 acertam tudo e Davi erra as cinco com alternativas variadas. Davi não vira destaque, vem nas `outras` sem `motivos`, e a marca `quaseTodosAcertaram` fica só nas questões. É exatamente o caso em que a regra antiga o marcaria com `padrao_de_erro`. Se a comparação com a turma voltar, o teste quebra.
  - `lote.test.ts:119-124` passou a conferir que nenhum dos dez ids de aluno vai para o `apresentado`. Antes só olhava um. Assim fica provado que "Quase todos acertaram" não aponta ninguém.
  - `docs/mvp-rapido.md` marca como superado pela D88 o parecer antigo sobre o `padrao_de_erro` que comparava o aluno com a turma. O registro fica coerente com a D88.
- **Retirada em `aprovar.test.ts:324`:** a asserção de que `PISTA_DO_PADRAO_COM_ANULADA` não existe saiu. Não enfraquece a regra: a constante não existe no código, e o teste da linha 322 continua proibindo "turma", "colega" e "anulad" em todo texto de motivo.
- **D55, D45 e D64:** o diff não toca nada disso. Não há discursiva, redação, indicador de professor nem conversa do professor.

**Bloqueantes:** nenhum.

**Recomendações:**
- A tabela "Revisões" em `3_task.md` ainda registra o `test-engineer` 1 como REPROVADO. O commit fica bloqueado até a rodada nova dele constar ali. Isso é processo, não é regra 70.
- O 500 de `ZodError` em `validacaoParaATela`, causado pelo `apresentado` semeado, impede a vitrine de mostrar o lote. Assim não dá para conferir pela tela o que o professor vê antes de aprovar. Ele é anterior a esta tarefa, mas vale entrar no `TODO.md` ou virar correção própria, para que a próxima tarefa com tela traga as fotos.

Arquivos citados:
- packages/core/src/atividade/correcao-de-objetiva.ts
- packages/core/src/index.ts
- apps/api/src/atividade/correcao/correcao.int.test.ts
- apps/api/src/atividade/correcao/lote.test.ts
- apps/web/src/areas/professor/atividades/aprovar.test.ts
- docs/mvp-rapido.md
- tasks/prd-correcao-e-atencao/3_task.md

## frontend-reviewer · 2ª rodada · APROVADO · 2026-12-01 22:26:23 · `tasks/prd-correcao-e-atencao/3_task.md`

VEREDITO: APROVADO
Tela vista: não. A vitrine não abre o lote, porque o GET da correção responde 500 ZodError em `validacaoParaATela` com o `apresentado` semeado. Esse defeito é anterior à tarefa. Esta rodada não tem foto, então a revisão é pelo diff e pelo código. Pela instrução do prompt, a tela será vista na validação.
Estados: ok. O diff desta rodada não toca nos estados carregando, vazio, erro e com dado.
Acessibilidade: sem mudança nesta rodada.
Chromebook fraco: sem mudança nesta rodada.
Celular: sem mudança na tela. O e2e `professor-aprovar.spec.ts` passou na rodada anterior (6 casos, computador e celular). Não foi medida a rolagem a 1366 × 768, por falta de foto.
Ação oficial protegida: sim. Nada nesta rodada altera a revisão antes de aprovar.

Bloqueantes: nenhum.

A única mudança no código da tela é a recomendação que a ordem mandou aplicar, e ela foi feita. O import `acertaramNaQuestao` ficou na ordem alfabética, depois de `abaDoEndereco`, em `apps/web/src/areas/professor/atividades/Aprovar.tsx:31`. Não houve correção exigida na rodada anterior.

O resto do diff não chega à tela:
- `apps/web/src/areas/professor/atividades/aprovar.test.ts` perdeu uma asserção negativa.
- As constantes do núcleo foram renomeadas (`FRACAO_QUE_E_QUASE_TODOS`, `MINIMO_DE_CORRIGIDOS_PARA_QUASE_TODOS`). Uma busca no código (`apps`, `packages`, `tools`, `e2e`) não achou nenhum uso dos nomes antigos.
- `apps/api/src/atividade/correcao/correcao.int.test.ts:149` ganhou um teste que prova a regra D88 pelo caminho real. Com 9 de 10 acertando tudo e Davi errando as cinco com alternativas variadas, `destaques` fica vazio e a lista das outras traz Davi sem `motivos`.
- `apps/api/src/atividade/correcao/lote.test.ts` passou a checar que o `apresentado` não leva o id de nenhum dos dez alunos.
- `docs/mvp-rapido.md` marca a comparação com a turma como superada pela D88.

Recomendações:
- Arrumar o `apresentado` semeado que derruba a vitrine do lote com 500 ZodError. É anterior a esta tarefa, mas impede a foto da tela. Convém consertá-lo antes da validação, para que ela veja a tela.
- Em `apps/web/src/areas/professor/atividades/Aprovar.tsx:55`, `detalheDoDestaque` fica depois de `motivosDoDestaque` no import. Não é a ordem alfabética, e é o mesmo tipo de ajuste que esta rodada fez com `acertaramNaQuestao`. Não bloqueia.

## test-engineer · 2ª rodada · APROVADO · 2026-12-01 22:26:38 · `tasks/prd-correcao-e-atencao/3_task.md`

VEREDITO: APROVADO

**Cenários exigidos:** o mesmo conjunto da 1ª rodada. Desta vez conferi o diff `ebee60b..07646acd` e se a correção exigida foi feita.

1. Quem erra só as questões que quase todos acertaram não ganha destaque (D88).
2. `padrao_de_erro` com a mesma alternativa em 4 respostas ou mais, e `em_branco`.
3. `fora_do_historico` dos dois lados da fronteira.
4. `quaseTodosAcertaram`: 9 de 10 sim, 8 de 10 não, 4 de 4 não.
5. O que ficou de antes na tabela da tarefa (textos, tela, contrato, isolamento).

**Cobertos:**

- **A correção 1 foi feita e prova a regra.** O caso novo `correcao.int.test.ts › o destaque não compara o aluno com a turma (D88) › com 9 de 10 corrigidos acertando tudo…` (`apps/api/src/atividade/correcao/correcao.int.test.ts:149-168`) segue o caminho real: cria a atividade, os alunos respondem, a professora encerra e lê o `GET …/correcao`.
  - O caso tem 10 corrigidos. Nove marcam o `GABARITO_DE_TESTE` (`[0,1,2,3,0]`). Davi marca `[1,2,3,0,1]`: as cinco erradas, com alternativas variadas, então o critério da mesma alternativa não dispara.
  - Na regra antiga (9 colegas, cinco questões com 9 de 9 acertos, Davi errando as cinco), Davi sairia com `padrao_de_erro`. Então `expect(lote.destaques).toEqual([])` fica vermelho se a comparação com a turma voltar.
  - A asserção sobre `outras` ajuda: Davi destacado não estaria em `outras`, e o `toMatchObject` falharia com `undefined`.
  - Rodei o caso isolado: verde.
  - Ele está citado pelo nome na linha 1 da tabela (`3_task.md:48`). O unitário mudou de nome para dizer o que de fato monta: o padrão do aluno sozinho, sem comparar com ninguém.
- **A recomendação aplicada está certa.** A asserção `Object.keys(textos)…PISTA_DO_PADRAO_COM_ANULADA` saiu de `aprovar.test.ts`, e o caso continua com as asserções que provam a regra.
- **`lote.test.ts` ficou mais forte.** Antes conferia o id de um só aluno; agora confere que nenhum dos dez ids do lote aparece no `apresentado`.
- **A troca de nome das duas constantes está completa.** Mudaram juntos o código, `index.ts`, a techspec e os seis blocos de mutação, com o texto das linhas `-` igual ao do código. Os nomes antigos só restam em documentos de specs passadas (`prd-avaliacao-e-correcao`, `prd-prova-no-papel`), que não entram no portão.
- **Testes rodados nesta rodada:** `correcao-de-objetiva.test.ts`, `lote.test.ts` e `aprovar.test.ts` (4 arquivos, 126 casos), todos verdes.
- **Proibições:** nenhum `.skip`, teste comentado ou mock que esconda a regra no diff.

**Bloqueantes:** nenhum.

**Recomendações:**

- **Asserção que sempre passa.** Em `apps/api/src/atividade/correcao/correcao.int.test.ts:163`, o `expect(davi).not.toHaveProperty('motivos')` vale sempre: `outras` é validado por `correcaoDoAlunoSchema` (`packages/shared/src/atividade/correcao.ts:212`), que não tem o campo. Quem prova a regra são o `destaques` vazio e Davi estar em `outras`. Vale trocar por `expect(davi).toBeDefined()` explícito ou tirar a linha.
- **Mutação que pare a volta da regra antiga.** A regra que saiu (`errouOndeATurmaAcertou`) não tem bloco de mutação que a impeça de voltar. Não é bloqueante: não há cláusula nova para mutar, e o caso de integração já é essa guarda. Se a validação quiser, pode registrar o caso como teste que protege contra a volta da regra antiga.
