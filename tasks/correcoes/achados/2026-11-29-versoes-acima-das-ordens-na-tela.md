# Achados das revisões — `tasks/correcoes/2026-11-29-versoes-acima-das-ordens-na-tela.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## frontend-reviewer · 1ª rodada · APROVADO · 2026-11-29 10:54:27 · `tasks/correcoes/2026-11-29-versoes-acima-das-ordens-na-tela.md`

VEREDITO: APROVADO
Tela vista: não. A vitrine não tem atividade objetiva para a professora e o diálogo só mostra o erro depois de várias escolhas. Revisei pelo código, pelo teste de tela (`AplicacaoDoArtefato.test.tsx`) e pelo e2e, e não li nenhuma foto. A tela será vista na validação.
Estados: ok. A correção mexe só na conferência de um campo do formulário. Os estados de carregando, vazio e erro do diálogo não mudam. O erro novo aparece só depois da tentativa de aplicar: o teste confere que `aria-invalid` está ausente antes e `true` depois.
Acessibilidade: ok. O erro cai no campo "Versões" pelo `Select` já existente (`AplicacaoDoArtefato.tsx:192`, `erro={erros.versoes}`), que leva `aria-invalid` e `aria-describedby`. O teste confere `descritoPor(versoes)` com o texto. O campo mantém rótulo e o foco segue o padrão do componente.
Chromebook fraco: ok. A conta de `ordensPossiveis` é um laço limitado a `questoes` iterações, com teto de 1 000 000. Uma prova longa não estoura o número, e o teste cobre 400 questões.
Celular: sem mudança de layout. O erro é uma linha de texto no campo que já existia e não depende de hover. Não vi foto de 360 px.
Ação oficial protegida: sim. O pedido não sai com versões acima das ordens, e o teste confere que não há POST. O resumo "no papel · N versões" antes de confirmar continua como estava. A API segue recusando o que a tela deixar passar.

Texto do erro (item 8): "Esta prova tem poucas questões para tantas versões. Embaralhe também as alternativas ou escolha menos versões." Está em português e diz o que fazer. O erro de "sem embaralhar nenhum" continua sendo do campo embaralhar, porque essa conferência vem antes.

Bloqueantes: nenhum.

Recomendações:
- `docs/interface.md:398-401`: a frase nova ficou colada na seguinte ("... passo 1). O que o professor escreveu em um modo **fica** ..."), e a linha passa muito da largura das vizinhas. Reflua o parágrafo.
- `packages/shared/src/atividade/atividade-aplicada.ts` (`ordensPossiveis`): `ALTERNATIVAS_POR_QUESTAO = 4` vale como piso de alternativas por questão. Se a atividade passar a aceitar questão com menos de 4 alternativas, a conta com "Embaralhar alternativas" deixa de ser garantida. Isso hoje é só uma observação.
- A 3.0 precisa passar `questoes` no aplicar da API (já registrado na própria correção). Até lá, tela e API divergem: a tela recusa o que a API ainda aceita.

Arquivos examinados:
- `apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx`
- `apps/web/src/areas/professor/atividades/prova-online.ts`
- `packages/shared/src/atividade/atividade-aplicada.ts`
- `e2e/professor-prova-no-papel.spec.ts`
- `docs/interface.md`

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-11-29 10:54:36 · `tasks/correcoes/2026-11-29-versoes-acima-das-ordens-na-tela.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum. Os nove arquivos alterados não gravam, leem nem constroem `Nota`. Todos com autor humano? Sim, porque não há caminho novo.

Decisão autônoma sobre aluno: ausente. A mudança só confere um campo do formulário de aplicar a prova (quantas versões cabem para o embaralhar escolhido). Ela não toca aprovação, reprovação nem encaminhamento.

Aprovação registrada: ok. Nenhuma saída de IA nova chega ao aluno. A prova no papel continua sem IA (D83). A conferência nova é uma conta pura, `ordensPossiveis`, em `packages/shared/src/atividade/atividade-aplicada.ts`. Ela recusa o pedido antes de ele sair, e quem decide continua sendo a professora.

Supervisão do tutor: ok. O tutor não é tocado.

Autonomia declarada e visível: sim, sem mudança. Nenhum agente foi criado e nenhum nível foi alterado.

Bloqueantes: nenhum.

Fiz estas conferências:
- **D55 (discursiva e redação):** o texto novo, `TEXTO_DAS_VERSOES_ACIMA_DAS_ORDENS` em `apps/web/src/areas/professor/atividades/prova-online.ts`, fala só de questões, alternativas e versões. Não há nota, conceito nem sugestão de nota. A tela vale só para `atividade_objetiva`.
- **Supervisão não é vigilância:** nenhuma medição nova sobre aluno ou professor.
- **Pedido enviado à API:** o campo `questoes` não vai no pedido. Em `conferirAProvaNoPapel`, o pedido é montado campo a campo, sem `questoes`, e o schema de entrada não mudou.
- **Medir o professor (D45, D64):** não há métrica, contagem nem indicador novo sobre o professor.

Recomendações:
- Na 3.0, quando a API passar `questoes` à mesma conferência, inclua um teste de integração provando que o aplicar recusa `versoes` acima de `ordensPossiveis`. A própria tarefa diz que hoje só a tela confere isso. Não é ponto da regra 70, mas a recusa só fica provada depois desse teste.
- Fotos da tela: não foram enviadas. Pelo código e pelo `docs/interface.md`, o texto chega à professora em português comum e não traz nada de IA. Nada a apontar na regra 70.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-11-29 10:54:40 · `tasks/correcoes/2026-11-29-versoes-acima-das-ordens-na-tela.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma. A correção não traz migration nem schema de banco.

Queries verificadas: nenhuma. Nenhum repository mudou. A chamada que a API já fazia a `camposInvalidosDaProva` (`apps/api/src/atividade/atividade-aplicada/atividade-aplicada.service.ts:165`) continua igual e não passa o novo campo `questoes`.

Teste de isolamento: não se aplica. A correção não cria módulo, endpoint, consulta nem leitura de dado. Ela só muda uma função pura no contrato compartilhado (`ordensPossiveis` e o campo opcional `questoes` em `ProvaParaConferir`) e a conferência do formulário na tela. Na tela, o número de questões vem de `artefato.conteudo.questoes.length`, que o professor já recebeu da API com escopo. Esse número não decide o que é lido, só restringe mais o pedido. Nada novo aceita `escolaId`, nada revela que exista dado de outra escola, nenhum id novo aparece, a camada de rede não é tocada e não há `@Unscoped()`.

Bloqueantes: nenhum.

Recomendações:
- `packages/shared/src/atividade/atividade-aplicada.ts:379`: o novo `questoes` em `ProvaParaConferir` também é lido pela conferência do corpo da API (`superRefine`, linha 207). Quando a 3.0 passar a aplicar a regra no servidor, `questoes` tem de vir do artefato lido com escopo, e nunca do corpo do pedido. Convém deixar isso escrito na tarefa 3.0.

## privacy-guardian · 1ª rodada · APROVADO · 2026-11-29 10:54:42 · `tasks/correcoes/2026-11-29-versoes-acima-das-ordens-na-tela.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum. A correção mexe em três coisas: a conferência do formulário de aplicar no papel (versões, embaralhar e o número de questões da atividade), a função pura `ordensPossiveis` e o texto de um erro. Ela não toca dado de aluno nem de professor.

Fora da tabela de dados do docs/lgpd.md: nenhum. O campo novo `questoes` em `ProvaParaConferir` (`packages/shared/src/atividade/atividade-aplicada.ts`) é a contagem de questões de um artefato. Não é dado de pessoa e não vai para migration.

Autorização por objeto: ok. Nenhuma rota, repository ou query mudou. Na API, o único lugar que chama a conferência (`apps/api/src/atividade/atividade-aplicada/atividade-aplicada.service.ts:165`) monta o objeto com os dados da aplicação já gravada e não repassa o corpo do cliente. Por isso o `questoes` opcional não abre caminho novo pelo pedido.

Logs: limpos. O diff não acrescenta nenhum log.

Auditoria: não se aplica. Não há leitura de dado de aluno, exportação, nota, permissão nem aprovação de saída de IA.

Envio externo: nenhum. Não há chamada de IA nem integração.

Seed/fixture: sintético. As fixtures de tela e o e2e só ganharam um clique em "Embaralhar alternativas" e o corpo esperado com `alternativas: true`. Nenhum dado de pessoa foi acrescentado.

Bloqueantes: nenhum.

Recomendações: nenhuma pela regra 20.

Pergunta de fechamento: a correção não muda o que o sistema guarda sobre um aluno nem para onde isso vai. A resposta à secretaria continua a mesma de antes.

Não houve fotos da tela. A vitrine não tem atividade objetiva para a professora, então a auditoria foi só pelo código. De qualquer forma, o texto de erro novo não mostra dado de pessoa.

## infra-guardian · 1ª rodada · APROVADO · 2026-11-29 10:54:43 · `tasks/correcoes/2026-11-29-versoes-acima-das-ordens-na-tela.md`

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
- `packages/shared/src/atividade/atividade-aplicada.ts`, em `ordensPossiveis`: o laço percorre todas as questões mesmo depois de passar de `TETO_DAS_ORDENS`. O custo é pequeno, porque a conta roda no navegador e é linear no número de questões da atividade. Um `break` quando `ordens >= TETO_DAS_ORDENS` deixa a função barata também quando a 3.0 passar a chamá-la no aplicar da API.
- Até a 3.0, a API aceita mais versões do que o embaralhar consegue distinguir, já que o aplicar ainda não passa `questoes`. O texto da tarefa já diz que a 3.0 reaproveita esta `ordensPossiveis` em vez de criar outra. A 3.0 também precisa de um teste de integração que prove a recusa no servidor.

A correção é uma conferência pura de formulário mais uma função pura compartilhada. Ela não toca request demorado, fila, banco, estado em memória nem chamada de modelo. A trava contra clique duplo no "Aplicar à turma" no papel continua coberta pelo teste existente, que agora também marca "Embaralhar alternativas".

## revisor-geral · 1ª rodada · REPROVADO · 2026-11-29 10:55:26 · `tasks/correcoes/2026-11-29-versoes-acima-das-ordens-na-tela.md`

VEREDITO: REPROVADO
Escopo: invadiu tarefa futura
Aderência à Tech Spec: divergência em `ordensPossiveis`. O `3_task.md` (3.5) põe a função em `apps/api/src/atividade/prova-no-papel/distribuicao.ts`. A correção a cria em `packages/shared` e decide sozinha que a 3.0 deve usar a dela. Isso não foi registrado na `techspec.md`, no `3_task.md` nem no `cenarios.md`.
Portão local: carimbo válido

Bloqueantes:

1. **`packages/shared/src/atividade/atividade-aplicada.ts:97-113`: a mesma regra agora tem duas implementações.**
   - **O problema:** a 3.0 está em curso na linha 1 e já tem a sua `ordensPossiveis(total, embaralhar)` em `apps/api/src/atividade/prova-no-papel/distribuicao.ts:49`. O aplicar da API já a usa em `atividade-aplicada.service.ts:100`, ainda sem commit.
   - **O que acontece no pouso:** as duas linhas entram com funções de mesmo nome e comportamento diferente. A do `shared` tem teto de 1 000 000; a da API não tem. A tela confere com uma e a API recusa com a outra. É o que a regra 00, item 6, proíbe: uma conferência para a tela e para a API.
   - **O aviso não chega:** a frase "A 3.0 usa esta `ordensPossiveis`, e não cria outra em `distribuicao.ts`" está só no documento desta correção (`tasks/correcoes/2026-11-29-versoes-acima-das-ordens-na-tela.md:26`). Quem implementa a 3.0 não a lê, e já fez o contrário.
   - **Invasão de escopo:** implementar `ordensPossiveis` é a subtarefa 3.5 da 3.0. A correção pediu só que a tela dissesse qual campo está errado.
   - **Correção exigida:** parar e levar a decisão ao Orquestrador ou ao Arquiteto. Ou o `shared` é a casa única e isso vai para a `techspec.md` §5, passo 1, e para o `3_task.md` 3.5 (com a 3.0 importando do `shared` e apagando a dela). Ou a correção espera a 3.0 pousar e passa a importar a função dela. Nos dois casos, a árvore final tem uma `ordensPossiveis` só, com uma semântica.

2. **`packages/shared/src/atividade/atividade-aplicada.ts:86-91` e `:153`: o campo opcional `questoes` muda a conferência compartilhada que a 3.0 está mexendo ao mesmo tempo.**
   - **O problema:** a 3.0 recusa no service, não em `camposInvalidosDaProva`. A conferência do aplicar fica com dois caminhos: a tela passa `questoes` à função compartilhada, e a API faz a conta no service com a dela.
   - **Correção exigida:** a mesma decisão do item 1 define onde a recusa vive. Ela fica escrita na Tech Spec §4, na frase "No aplicar, `versoes` acima das ordens…", dizendo se a recusa é pela conferência compartilhada ou pelo service.

Recomendações:
- `apps/web/src/areas/professor/atividades/prova-online.ts:248` roda `camposInvalidosDaProva` duas vezes só para escolher o texto do erro. Seria mais claro a conferência compartilhada devolver o motivo, ou a tela perguntar direto se está de 1 a 4 versões. Do jeito atual, o leitor tem de deduzir que a segunda chamada sem `questoes` separa "fora de 1 a 4" de "acima das ordens".
- `tasks/correcoes/2026-11-29-versoes-acima-das-ordens-na-tela.md:34`: a linha "--faltando: 7 linhas (6 blocos, 1 motivos)" parece marcador de ferramenta que ficou no documento. Conferir se ainda vale e tirar.
- `docs/interface.md:398-401`: o parágrafo novo quebra a largura das linhas vizinhas. Ajustar ao reescrever.
- Conferi um ponto, e está certo: o corpo do aplicar é `strictObject` (`atividade-aplicada.ts:193`), então o cliente não consegue mandar `questoes` e mexer na conferência pela API.

## test-engineer · 1ª rodada · APROVADO · 2026-11-29 10:55:43 · `tasks/correcoes/2026-11-29-versoes-acima-das-ordens-na-tela.md`

VEREDITO: APROVADO

**Cenários exigidos:**
- **Caminho feliz:** com 2 questões, 2 versões e só as questões embaralhadas, o pedido sai. Com 1 questão, 4 versões e só as alternativas, também sai. Na tela, marcar "Embaralhar alternativas" tira o erro e o pedido sai.
- **Borda (Tech Spec §5, passo 1):**
  - 1 questão com 2 versões, 2 questões com 3 e 2 questões com 4 são recusadas, só com as questões embaralhadas.
  - O limite exato, 2 questões com 2 versões, passa.
  - 3 questões com 4 versões passa.
  - Com as alternativas, sempre cabem as 4 versões.
- **Precedência dos erros:**
  - Sem embaralhar nada, o erro continua sendo de "embaralhar", não das versões.
  - Versão fora de 1 a 4 continua com o texto dela.
  - Sem o número de questões, a conferência é a de sempre.
- **Prova longa:** o número de ordens para em 1 000 000 e não estoura.
- **Tela:** o erro cai em "Versões" (`aria-invalid` e o texto ligado ao campo), e nenhum POST sai antes de corrigir.
- **Concorrência:** com "No papel", dois cliques no mesmo instante mandam um pedido só.
- **Permissão e isolamento:** não se aplicam. A correção é uma conferência pura do formulário mais a função compartilhada `ordensPossiveis`. Não lê dado, não cria rota e não muda a API.

**Cobertos:**
- `packages/shared/src/atividade/prova-no-papel.test.ts`, caso "com o número de questões, as versões acima das ordens distintas…": a fórmula, o limite exato, o teto e a precedência.
- `apps/web/src/areas/professor/atividades/prova-online.test.ts`, caso "com o número de questões da atividade…": o texto certo no campo, nenhum pedido, os dois lados do ternário e o caso sem questões.
- `apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.test.tsx:787`: a tela de ponta a ponta. Antes de tentar não há erro; ao tentar, o erro fica no campo e nenhum POST sai; marcar as alternativas faz o pedido sair com o corpo certo. Conferi que a fixture tem 1 questão (linhas 43 a 52).
- `AplicacaoDoArtefato.test.tsx:811`: o teste de dois cliques continua válido. Ele passou a marcar as alternativas, então ainda testa a trava e não morre na conferência.
- `e2e/professor-prova-no-papel.spec.ts`: o caso antigo, que era justamente o defeito, foi ajustado.

**Mutações:** conferi os blocos contra o `git diff`.
- Cada termo das condições novas tem bloco:
  - `versoes > 1`, `!questoes`, `!alternativas`, `questoes !== undefined`, a troca de `>` por `>=`, os dois `if` dentro do laço, os limites dos dois laços, o `Math.min` e o valor do teto.
  - Os dois lados do ternário do texto em `prova-online.ts`.
  - O repasse de `questoes` em `conferirAProva` e em `AplicacaoDoArtefato.tsx`.
- Cada mutação é morta por uma asserção do teste citado. Um exemplo: tirar `questoes !== undefined` faz `ordensPossiveis(undefined)` dar 1, e o caso de 4 versões sem `questoes` passa a dar `['versoes']`, o que o teste pega.
- As duas linhas sem bloco têm motivo válido: as duas condições só servem para o TypeScript estreitar o tipo.

**Outros pontos:**
- Rodei os três arquivos de teste: 49 e 34 casos, todos passaram.
- Não há `.skip`, teste comentado, mock da regra nem chamada a IA.

**Bloqueantes:** nenhum.

**Recomendações:**
1. `tasks/correcoes/2026-11-29-versoes-acima-das-ordens-na-tela.md:34`: a linha `--faltando: 7 linhas (6 blocos, 1 motivos)` parece sobra de uma saída do `--faltando` e não bate com os 18 blocos e 2 motivos do documento. Melhor tirar ou explicar.
2. O mesmo documento, nas linhas 3 e 9, diz que "a API recusa com `ENTRADA_INVALIDA`". Mas `apps/api/src/atividade/prova-no-papel/distribuicao.ts` ainda não confere as ordens; isso é da 3.0, como a própria seção "Causa" diz. Hoje quem recusa é o mock do e2e ou o que a 3.0 vai entregar. Vale acertar o texto para a validação não procurar a recusa na API.
3. Falta, na tela, o caminho "escolher menos versões resolve": baixar de 2 para 1 com uma questão faz o erro sumir. Hoje ele só está provado na função pura.
4. Até a 3.0, a regra vale só na tela (regra 00, item 1). O documento já deixa a 3.0 presa a usar `ordensPossiveis`. Quando ela chegar, a validação deve conferir que o aplicar da API passa `questoes` e que há um teste de integração para 1 questão com 2 versões.

## frontend-reviewer · 2ª rodada · APROVADO · 2026-11-29 14:32:44 · `tasks/correcoes/2026-11-29-versoes-acima-das-ordens-na-tela.md`

VEREDITO: APROVADO
Tela vista: não. A vitrine não tem atividade objetiva para a professora e o erro só aparece depois de vários passos no diálogo. Revisei o diff (`git diff HEAD`) e o código. Esta tela já tinha passado na rodada 1.
Estados: ok. A mudança não toca carregando, vazio nem com dado. O erro do campo "Versões" aparece ao lado dele, com texto que diz o que fazer: "Esta prova tem poucas questões para tantas versões. Embaralhe também as alternativas ou escolha menos versões."
Acessibilidade: ok. O erro cai no campo "Versões", com `aria-invalid` e o texto ligado ao campo, como o teste de tela exige. Não revi a parte visual do campo, porque não mudou.
Chromebook fraco: ok. A conta de `ordensPossiveis` é um laço curto, e `versoes` vai só até 4.
Celular: sem mudança de layout. O erro é texto em linha no campo que já existia.
Ação oficial protegida: sim. O pedido não sai com versões acima das ordens, e a API recusa o mesmo caso. A confirmação do aplicar não foi alterada.

Bloqueantes: nenhum.
- Tela: `AplicacaoDoArtefato.tsx:259` passa o número de questões da atividade. `prova-online.ts:241-251` troca o erro geral do diálogo pelo erro do campo "Versões". O texto de "fora de 1 a 4" continua para o que está fora do intervalo.
- Regra num lugar só: `packages/shared/src/atividade/atividade-aplicada.ts` tem agora `ordensPossiveis` e `camposInvalidosDasVersoes`. A ordem das recusas é a esperada: primeiro o intervalo, depois "sem embaralhar", depois "acima das ordens". `distribuicao.ts` importa a função do shared, sem cópia.
- API: `atividade-aplicada.service.ts:~100` confere com `{ ...pedido, questoes: alvo.questoes }`. As questões vêm do artefato lido com escopo e entram depois do spread, então o corpo do pedido não consegue mudá-las. Não vi risco de vazamento entre escolas nem de dado de pessoa.
- Texto em português, sem termo técnico na tela. `docs/interface.md` está atualizado com a regra e a frase do erro.

Recomendações:
- `prova-online.ts:248`: `camposInvalidosDaProva` roda duas vezes só para escolher o texto do erro. O custo é desprezível e a correção já registrou o motivo de não mexer.
- `ALTERNATIVAS_POR_QUESTAO = 4` é um piso. Se um dia houver questão com menos alternativas, a conta de ordens possíveis precisa ser revista.
- As fotos devem ser tiradas na validação, com a atividade de 1 questão, 2 versões e só "Embaralhar questões", a 360 px, para conferir que a mensagem quebra de linha sem cortar.

Arquivos revisados:
- `apps/web/src/areas/professor/atividades/prova-online.ts`
- `apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx`
- `packages/shared/src/atividade/atividade-aplicada.ts`
- `apps/api/src/atividade/atividade-aplicada/atividade-aplicada.service.ts`
- `apps/api/src/atividade/prova-no-papel/distribuicao.ts`
- `docs/interface.md`

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-11-29 14:33:05 · `tasks/correcoes/2026-11-29-versoes-acima-das-ordens-na-tela.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum neste diff. As mudanças tocam a conferência do pedido de aplicar no papel (`ordensPossiveis` e `camposInvalidosDaProva` com `questoes`), o service do aplicar, a tela de aplicar, os testes e os documentos. Nenhuma delas cria, altera ou importa `Nota`, `Correcao` ou `lancadaPor`. Todos com autor humano? Sim, por vacuidade: nenhum caminho de escrita novo.
Decisão autônoma sobre aluno: ausente. A mudança só recusa um pedido do professor com mais versões do que o embaralhar escolhido permite. Nenhuma trajetória é decidida, e a distribuição das versões entre os alunos não mudou.
Aprovação registrada: ok. Não há saída de IA no fluxo. Aplicar continua sendo um ato do professor, e o registro `atividade.aplicada` em `apps/api/src/atividade/atividade-aplicada/atividade-aplicada.service.ts:107` não mudou. A exceção D47 não aparece neste diff.
Supervisão do tutor: ok, porque o diff não toca o tutor.
Autonomia declarada e visível: sim. O diff não mexe em governança nem em nível de agente.
Bloqueantes: nenhum.

Conferências desta rodada:
- **Service do aplicar** (`atividade-aplicada.service.ts:100`): as questões usadas na recusa vêm de `alvo.questoes`, isto é, do artefato lido com escopo, depois da checagem de alcance e de vínculo (linha 97). Elas nunca saem do corpo do pedido. No modo online, `camposInvalidosDaProva` não usa `questoes` (`packages/shared/src/atividade/atividade-aplicada.ts`, a parte do online ignora o campo), então nada muda ali.
- **Casa única da conta**: a `ordensPossiveis` que ficava em `distribuicao.ts` foi apagada, e a função passou a vir do `@educa/shared`. A trava `InvariantException` de `ordensDasVersoes` continua no lugar. A ressalva da rodada 1 (a API passar `questoes` do artefato) foi atendida, e o teste de integração `aplicar-no-papel.int.test.ts › mais versões que ordens distintas` cobre a recusa.
- **Texto da tela** (D59 e itens 7 e 8): "Esta prova tem poucas questões para tantas versões. Embaralhe também as alternativas ou escolha menos versões." não traz nota, conceito, sugestão de nota, inferência sobre o aluno nem métrica de professor. Diz ao professor o que fazer, e as duas saídas estão testadas em `AplicacaoDoArtefato.test.tsx`.
- `docs/regulacao.md` não mudou. As mudanças em `techspec.md` §4 e §5 e em `9_task.md` só registram a decisão do Arquiteto e não afetam a regra 70.

Fotos da tela: não vieram (a vitrine não tem uma atividade objetiva para a professora), então não conferi a tela renderizada. Pelo código e pelos testes, nada desta regra chega à pessoa.

Recomendações: nenhuma da regra 70.

## tenancy-guardian · 2ª rodada · APROVADO · 2026-11-29 14:33:08 · `tasks/correcoes/2026-11-29-versoes-acima-das-ordens-na-tela.md`

VEREDITO: APROVADO
Tabelas verificadas: nenhuma tabela ou migration nova neste diff.
Queries verificadas: nenhuma query nova. O aplicar continua lendo o artefato com escopo, em `apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts:233-245`. No service `apps/api/src/atividade/atividade-aplicada/atividade-aplicada.service.ts:100`, a nova conferência `camposInvalidosDaProva({ ...pedido, questoes: alvo.questoes })` faz o seguinte:
- usa o número de questões do artefato lido com escopo. Como o spread vem antes, `alvo.questoes` prevalece sobre o que vier no pedido;
- não aceita esse número do cliente: `aplicarAtividadeRequestSchema` é `z.strictObject` (`packages/shared/src/atividade/atividade-aplicada.ts:186-201`) e recusa `questoes` no corpo;
- só roda depois do 404 único para artefato fora do alcance ou turma sem vínculo (linha 97). Por isso `ENTRADA_INVALIDA` só aparece para artefato da própria escola e não revela que existe dado de outra.

A recomendação da rodada anterior foi cumprida: a API passa à conferência o número de questões do artefato lido com escopo, nunca o do corpo. `ordensPossiveis` foi para o `shared` e dá os mesmos resultados de antes (1 sem embaralhar, n! só com as questões, `24^n` a mais com as alternativas). `distribuicao.ts` só passou a importá-la de lá.
Teste de isolamento: presente e efetivo. Esta correção não muda o escopo nem cria rota. O isolamento do aplicar já está coberto no `HEAD`, e `apps/api/src/atividade/prova-no-papel/aplicar-no-papel.int.test.ts:280` continua provando a recusa de versões acima das ordens possíveis, agora pelo caminho compartilhado.
Bloqueantes: nenhum.
Recomendações:
- Falta um caso de integração que prove que `questoes` enviado no corpo do aplicar é recusado (`ENTRADA_INVALIDA`). Hoje só o `strictObject` garante isso, e o teste fixaria que o cliente nunca decide essa conta.

## privacy-guardian · 2ª rodada · APROVADO · 2026-11-29 14:33:09 · `tasks/correcoes/2026-11-29-versoes-acima-das-ordens-na-tela.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum. A mudança mexe só na regra que confere o formulário de aplicar a prova (versões, embaralhar e quantas questões a atividade tem) e em uma conta sem efeito colateral, `ordensPossiveis`. Nenhum dado de aluno ou de professor entra, sai ou muda de forma.

Fora da tabela de dados do docs/lgpd.md: nada. O campo opcional `questoes` na conferência compartilhada (`packages/shared/src/atividade/atividade-aplicada.ts`) é o número de questões do artefato. Não é dado pessoal e não é gravado em lugar nenhum.

Autorização por objeto: ok.
- No service, em `apps/api/src/atividade/atividade-aplicada/atividade-aplicada.service.ts:100`, a conferência roda depois da checagem de alcance da linha 97. O artefato fora do alcance e a turma sem vínculo continuam respondendo `NAO_ENCONTRADO` do mesmo jeito.
- O número de questões vem de `alvo.questoes`, lido com escopo no repository (`jsonb_array_length` sobre o artefato, linhas 233 e 245 do repository). Ele entra por último no spread `{ ...pedido, questoes: alvo.questoes }`, então um `questoes` mandado no corpo pelo cliente não ganha.
- A recusa nova é `ENTRADA_INVALIDA`, sem campo e sem dizer quantas questões o artefato tem. Ela só aparece para quem já passou da checagem de alcance, então não confirma a existência de artefato de outra escola.

Logs: limpos. O diff não acrescenta nenhum log. O único texto novo é o de erro da tela (`TEXTO_DAS_VERSOES_ACIMA_DAS_ORDENS`), fixo e sem dado.

Auditoria: presente onde a regra exige. Aplicar a prova não é uma das ações da regra 20, item 10, e o diff não mexe em nota, em permissão nem em exportação.

Envio externo: nenhum. Não há IA nem serviço externo no caminho.

Seed/fixture: sintético. Os testes e o e2e só ganharam o clique em "Embaralhar alternativas" e mudaram o `embaralhar` esperado. Nenhuma pessoa nova entra nas fixtures.

Bloqueantes: nenhum.

Recomendações: nenhuma da minha regra. As que já estão na tabela da correção (cálculo repetido na tela, sem teto em `ordensPossiveis`, quatro alternativas como piso) são de outros revisores e não tocam dado pessoal.

Pergunta de fechamento: não muda. O diff não cria dado sobre aluno nem envio para fora, e o arquivo do titular continua respondendo como respondia na 1ª rodada.

Fotos da tela: indisponíveis, como veio no pedido. A tela só ganha um texto de erro fixo no campo "Versões", sem nome, matrícula ou conteúdo, então a falta das fotos não deixa nada da regra 20 sem ver.

## revisor-geral · 2ª rodada · APROVADO · 2026-11-29 14:33:11 · `tasks/correcoes/2026-11-29-versoes-acima-das-ordens-na-tela.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum

As duas correções da rodada 1 foram feitas:

1. **A regra tem uma casa só.** Na árvore existe uma `ordensPossiveis`, em `packages/shared/src/atividade/atividade-aplicada.ts:98`, sem o teto de 1 000 000. A versão de `distribuicao.ts` e o seu `fatorial` foram apagados, e o arquivo agora importa do `@educa/shared`. O comportamento é o mesmo da 3.0: sem embaralhar nada dá 1, o laço calcula o mesmo fatorial que a recursão, e zero questões também dá 1. A decisão está na `techspec.md` §5, passo 1, e no `9_task.md`. A frase "A 3.0 usa esta" saiu do documento. Tudo bate com a triagem do Arquiteto em `.processo/ordens/triagem-versoes-acima-das-ordens.md`.
2. **A recusa tem um caminho só.** O service passou a chamar `camposInvalidosDaProva({ ...pedido, questoes: alvo.questoes })` (`atividade-aplicada.service.ts:100`). O número de questões vem do artefato lido com escopo, nunca do corpo do pedido. A `techspec.md` §4 diz que a recusa é da conferência compartilhada. Chamar a conferência de novo não muda nada na prova online: o `superRefine` do schema (`atividade-aplicada.ts:199`) já passou pelos mesmos campos, então a única recusa nova é a das versões acima das ordens. O teste `aplicar-no-papel.int.test.ts › mais versões que ordens distintas`, da 3.0, já cobre essa recusa.

Recomendações:
- `tasks/prd-prova-no-papel/3_task.md:30` e as mutações em `:445`, `:508-523` e `:700` ainda apontam `ordensPossiveis` em `distribuicao.ts` e a conta antiga do service. A tarefa já pousou, então isso é histórico. Vale uma nota de que a função mudou de lugar, para quem reler a 3.0 não procurar uma função que não existe mais.
- `packages/shared/src/atividade/prova-no-papel.test.ts:391`: o comentário diz que o número "deixa de caber (infinito)", mas 45! é finito (só a partir de 171! o resultado vira `Infinity`). Corrigir o texto ou testar com 171.
- `apps/web/src/areas/professor/atividades/prova-online.ts:251`: a conferência roda duas vezes só para escolher o texto do erro. Já está registrado como recomendação sem aplicar, e o motivo é aceitável.

## test-engineer · 2ª rodada · APROVADO · 2026-11-29 14:33:19 · `tasks/correcoes/2026-11-29-versoes-acima-das-ordens-na-tela.md`

VEREDITO: APROVADO

Cenários exigidos:
- Caminho feliz: no papel, com versões que cabem nas ordens possíveis, o pedido sai (2 questões com 2 versões só embaralhando as questões; 1 questão com 4 versões e as alternativas marcadas).
- Bordas reais:
  - 1 questão com 2 versões, só as questões embaralhadas.
  - 2 questões com 3 ou 4 versões.
  - Sem embaralhar nada, o erro continua sendo do embaralhar e não das versões.
  - Versões fora de 1 a 4 têm o seu próprio texto.
  - Sem o número de questões, a conferência é a de antes.
  - Prova longa (400 questões) com o número de ordens estourando.
  - Os dois caminhos que resolvem o erro: marcar as alternativas ou escolher menos versões.
- Permissão: a API recusa mesmo que a tela deixe passar, usando as questões do artefato lido com escopo e nunca as do corpo do pedido.
- Isolamento: a leitura do artefato com escopo não mudou nesta correção.
- Concorrência: clique duplo em "Aplicar à turma" no papel.

Cobertos:
- `packages/shared/src/atividade/prova-no-papel.test.ts` › "com o número de questões, as versões acima das ordens distintas…" cobre a conta de `ordensPossiveis` (que veio do `distribuicao.test.ts`), as recusas, os aceites, a precedência do `embaralhar`, a ausência de `questoes` e o 400/infinito.
- `apps/web/src/areas/professor/atividades/prova-online.test.ts` › "com o número de questões da atividade…" confere o texto exato e mostra que nenhum pedido sai.
- `apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.test.tsx` tem os dois casos novos. Eles conferem `aria-invalid`, o texto em `aria-describedby`, zero POST, e depois o POST com o corpo certo pelos dois caminhos.
- O clique duplo no papel e o e2e `e2e/professor-prova-no-papel.spec.ts` foram ajustados para marcar as alternativas, que era o próprio caso do defeito.
- A API: `apps/api/src/atividade/prova-no-papel/aplicar-no-papel.int.test.ts:280` (da 3.0, já no HEAD) prova a recusa com `ENTRADA_INVALIDA` e que nada é gravado em `atividade_aplicada` nem em `versao_da_prova`. As duas mutações do service caem nele de verdade:
  - Com `{ ...pedido }`, a recusa passa para a `InvariantException` de `ordensDasVersoes`, que não é `ENTRADA_INVALIDA`.
  - Com `.length > 1`, a lista `['versoes']` deixa de recusar.
- `apps/api/src/atividade/prova-no-papel/distribuicao.test.ts:148` continua cobrindo a `InvariantException` com a função importada do `shared`.
- Mutações: os 20 blocos batem com as linhas do diff (shared 11, service 2, `distribuicao.ts` 1, `prova-online.ts` 5, `AplicacaoDoArtefato.tsx` 1). As duas condições sem bloco têm motivo válido, porque só estreitam o tipo do TypeScript. Nenhuma cláusula nova ficou sem bloco.
- Rodei os 4 arquivos de unidade: 101 de 101 verdes. Não há `.skip`, teste comentado nem mock que esconda a regra, e nenhum teste chama provedor de IA.

Bloqueantes: nenhum.

Recomendações:
- `packages/shared/src/atividade/prova-no-papel.test.ts:404`: o comentário diz que "a prova online não tem versões nem conta de ordens", mas a asserção logo abaixo é só do papel com 5 versões. Falta um caso online com `questoes` mostrando que a conta de ordens não entra ali. Hoje isso é garantido pela estrutura, porque só `camposInvalidosDaProvaNoPapel` chama a conferência das versões.
- Na tela só a fixture de 1 questão é exercida. O caso de 2 questões com 3 versões fica só na unidade de `prova-online.test.ts`. Isso basta, porque a tela só repassa `questoes.length`, mas um caso de tela com 2 questões fecharia a leitura de ponta a ponta.

Arquivos relevantes:
- tasks/correcoes/2026-11-29-versoes-acima-das-ordens-na-tela.md
- packages/shared/src/atividade/atividade-aplicada.ts
- apps/api/src/atividade/prova-no-papel/aplicar-no-papel.int.test.ts

## infra-guardian · 2ª rodada · APROVADO · 2026-11-29 14:34:00 · `tasks/correcoes/2026-11-29-versoes-acima-das-ordens-na-tela.md`

VEREDITO: APROVADO
Caminho quente tocado: prova (o `POST` do aplicar)
Rate limit: ok (nenhuma rota nova e nenhum limite mudou)
Fila e prioridade: ok (nada vai para a fila)
Concorrência: protegida (a conferência roda dentro da transação que já existia, antes de qualquer gravação, e a trava do clique duplo continua, com teste ajustado em `AplicacaoDoArtefato.test.tsx`)
Índice e paginação: ok (nenhuma query nova)
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok (nenhum endpoint novo e nenhum caminho novo sem medição)
Bloqueantes: nenhum
Recomendações:
- A recomendação da 1ª rodada está atendida. A conta em `packages/shared/src/atividade/atividade-aplicada.ts:115-119` agora é um laço que dá uma volta por questão, sem recursão. Uma prova longa dá `Infinity` e nunca `NaN`, então a comparação `versoes > ordensPossiveis` continua certa, e o teste com 400 questões cobre isso. O custo por `POST` e por render da tela é desprezível.
- `apps/api/src/atividade/atividade-aplicada/atividade-aplicada.service.ts:100` agora roda a conferência inteira também na prova online. Ela já tinha rodado no `superRefine` do contrato (`atividade-aplicada.ts:200`), então é trabalho repetido. A função é pura e não depende do relógio, e o `questoes` do artefato lido com escopo sobrescreve o do corpo, por vir por último no spread. Não precisa mudar, mas o comentário da linha 99 poderia dizer que, fora do papel, a chamada repete a do contrato, para ninguém tirar uma das duas achando que sobra.
- O que prova a regra na API é `aplicar-no-papel.int.test.ts:280`. Ele é efetivo: sem a linha 100 do service, `ordensDasVersoes` lança `InvariantException` e o teste deixa de receber `ENTRADA_INVALIDA`. O e2e só confere o corpo enviado, com a API simulada. Isso basta para esta correção.

Rodei os testes afetados e todos passaram:
- shared `prova-no-papel.test.ts`: 18
- unidade `distribuicao`, `prova-online` e `AplicacaoDoArtefato`: 83
- integração `aplicar-no-papel.int.test.ts`, com banco real: 24

Nenhum deles chama provedor pago.

## revisor-geral · 3ª rodada · APROVADO · 2026-11-29 14:47:09 · `tasks/correcoes/2026-11-29-versoes-acima-das-ordens-na-tela.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (`conferir` válido para o código atual: typecheck, lint, segredo, dependências, unidade, alvo)
Bloqueantes: nenhum
Recomendações:
- `packages/shared/src/atividade/prova-no-papel.test.ts:153`: o comentário diz "como no papel que recusaria 2 versões", mas o caso online não leva `versoes` nenhum. O que o caso prova é só que `questoes` não muda nada fora do papel. Seria mais exato escrever "o mesmo corpo, no papel e com 2 versões, seria recusado", ou tirar a comparação.
- Seguem de pé as recomendações da 2ª rodada que ficaram sem aplicar: (b) a nota do Arquiteto na `3_task.md` e (tenancy 2ª) o caso de integração com `questoes` no corpo do aplicar. As duas já têm destino registrado na tabela "Recomendações sem aplicar" do documento.

O que conferi nesta rodada, só no diff desde a 2ª:
- O comentário novo em `apps/api/src/atividade/atividade-aplicada/atividade-aplicada.service.ts:99` diz a verdade. Fora do papel, `camposInvalidosDaProva` só passa pela conferência da avaliativa ou da não avaliativa e pela checagem de `versoes`, e nada disso olha `questoes`.
- Os casos novos de `prova-no-papel.test.ts` batem com o código. 171! passa do maior número que o JavaScript guarda e dá `Infinity`, e 170! ainda cabe. Como os dois fatores são sempre 1 ou mais, não há como sair `0 * Infinity`, então nunca dá `NaN`. Com 4 versões, a comparação `4 > Infinity` dá falso, e por isso o retorno `[]` está certo. O caso online cai em `camposInvalidosDaAvaliativa`, que tem a janela e não tem duração, e com `versoes` ausente o retorno também é `[]`.
- A tabela "Recomendações sem aplicar" está em `tasks/correcoes/2026-11-29-versoes-acima-das-ordens-na-tela.md`. Ela dá destino ou motivo a cada recomendação da 2ª rodada e não aplica nada além do que a ordem pediu.
- Nenhum código de `apps/web` mudou nesta rodada, então não faltam fotos para o que está em revisão.

## test-engineer · 3ª rodada · APROVADO · 2026-11-29 14:47:14 · `tasks/correcoes/2026-11-29-versoes-acima-das-ordens-na-tela.md`

VEREDITO: APROVADO

**Cenários exigidos.** Esta é uma rodada nova, então conferi só o diff desde a 2ª rodada.
- A recomendação da 2ª rodada: um caso online com `questoes` que prove que a prova online não tem conta de ordens.
- A prova longa: com 171 questões o fatorial vira `Infinity` e nunca `NaN`, e a recusa continua sendo só das versões a mais.
- Saber se algum bloco de mutação deixou de ser morto por causa dos casos novos.

**Cobertos.**
- O caso online está em `packages/shared/src/atividade/prova-no-papel.test.ts:156`. Ele confere uma prova online com 1 questão, só "Embaralhar questões" e `questoes: 1`, e espera `[]`. No papel essa combinação seria recusada com 2 versões. O caso passa pelo caminho de `camposInvalidosDaProva` que não é o do papel (`atividade-aplicada.ts:116-120`). Se esse caminho fosse trocado pelo do papel, o resultado seria `['versoes']` e o teste ficaria vermelho. Isso fecha a recomendação.
- A prova longa está nas linhas 140 e 141 do mesmo arquivo. `ordensPossiveis(171, SO_QUESTOES)` é igual a `Infinity`, e com 4 versões `camposInvalidosDaProva` devolve `[]`. A conta confere: 170! cabe no número, 171! não.
- Os blocos de mutação continuam mortos. Os casos novos só acrescentam asserções ao teste "com o número de questões, …", em que já estavam os sete blocos de `atividade-aplicada.ts` (linhas 39 a 89 do documento). Asserção a mais não deixa uma mutação passar. Os outros blocos citam testes que não mudaram.
- No service, só mudou o comentário da linha 99, sem efeito em código.
- Rodei `npx vitest run packages/shared/src/atividade/prova-no-papel.test.ts`: 18 de 18 passaram.

**Bloqueantes:** nenhum.

**Recomendações:**
1. O caso online (`prova-no-papel.test.ts:156`) não manda `versoes`. Mesmo que alguém aplicasse a conta de ordens à prova online, `undefined > ordensPossiveis(...)` dá `false` e o caso continuaria verde. Ele prova que a online com `questoes` não é recusada, mas não prova que a conta não vale para ela. Isso não bloqueia: na online, `versoes` presente já é recusado pela linha 119, então a conta não tem como pesar.
2. A asserção da linha 141 não separa `Infinity` de `NaN`: com qualquer dos dois, `4 > x` dá `false` e o resultado é `[]`. Quem garante o "nunca `NaN`" é a linha 140, sozinha. Basta saber disso se a linha 140 for mexida um dia.
