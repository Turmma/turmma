# Achados das revisões — `tasks/prd-assistente-e-papel-na-discursiva/8_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-14 01:10:51 · `tasks/prd-assistente-e-papel-na-discursiva/8_task.md`

```
VEREDITO: APROVADO
Tabelas verificadas: nenhuma tabela nova nem migration nesta tarefa. As leituras novas usam correcao e correcao_discursiva; o campo novo vem de atividade_aplicada.modo, pela entrega e pelo diagnóstico. As três tabelas já têm escola_id e ano_letivo_id, e os ids são UUID.
Queries verificadas:
- correcao.repository.ts:284 consultaDosAlunosDosLotes: filtra por escola, ano e entrega, com escola e ano tirados do token (requireEscolaId/requireAnoEmCurso).
- correcao.repository.ts:300 pendentesNoPapel: usa corrigidasDasAplicacoes, que filtra por escola, ano e aplicação a partir do token.
- correcao.repository.ts:271 discursivasPendentes, ramo do papel: só é chamado depois que o lote foi achado no alcance.
- correcao.repository.ts:334 pendentesPorAplicacao com lotesDoPapel: a lista de lotes sai de EntregaRepository.list, que filtra por escola, ano e vínculo confirmado do professor.
- correcao.repository.ts:367 ultimasCorrecoesDiscursivas (+emBranco): mantém o escopo por escola e ano.
- entrega.repository.ts modoDoLote: o leftJoin com atividade_aplicada casa escola, ano e id.
- minha-atividade.repository.ts diagnostico (+modo): a junção já tinha escopo e #daMinhaTurma.
- prova-no-papel.service.ts:93 #comAsLancadas: só roda depois de FolhasRepository.aplicacao, que confere o alcance (#aplicacaoNoAlcance).
- Nenhum endpoint novo. Nenhum escolaId chega do cliente. Nenhum @Unscoped. A camada rede não foi tocada.
Teste de isolamento: presente e efetivo. O caso é aprovar-no-papel.int.test.ts:336, "os alunos do lote e o que falta lançar só são lidos…". Ele troca a escola e o ano um de cada vez e cria um segundo lote na mesma escola. Removi mentalmente cada cláusula (escola, ano, entrega) de consultaDosAlunosDosLotes e a de escola e ano de corrigidasDasAplicacoes, e em todos os casos o teste quebra. As mutações declaradas na 8_task.md batem com isso.
Bloqueantes: nenhum
Recomendações:
- docs/runbook.md:1524, 1553, 1587: o join `artefato t on t.id = a.artefato_id` não casa `t.escola_id = a.escola_id`. O bloco é administrativo, só para dado sintético, e o id é UUID, então não vaza nada. Mesmo assim, incluir a escola no join mantém o padrão da casa e protege contra cópia do trecho para outro lugar.
- Não há caso de API com a escola B pedindo `GET …/papel/folhas` em aplicação da escola A, agora com o campo `discursivas`. O alcance continua garantido pela leitura antiga (aplicacao), e o teste de repositório cobre a leitura nova. Um caso de 404 cruzado no endpoint deixaria o contrato explícito.
```

## infra-guardian · 1ª rodada · APROVADO · 2026-12-14 01:11:10 · `tasks/prd-assistente-e-papel-na-discursiva/8_task.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum. A tarefa mexe na aprovação do lote, na lista de entregas, no `GET …/papel/folhas` e no `meu-diagnostico`: são caminhos do professor e do aluno fora da sala ao vivo, e nenhum chama modelo, fila nem login.
Rate limit: ok (não muda nada)
Fila e prioridade: ok (não muda nada; o runbook esvazia os jobs de `gerar_rubrica` antes da volta)
Concorrência: protegida. A aprovação trava a aplicação em `for key share` e a entrega em `for update`. O lançamento trava a aplicação em `for update`, e essas duas travas se bloqueiam. As pendentes do papel são lidas na mesma transação, depois das travas (`correcao.service.ts:314`). Os casos com ordem forçada estão em `aprovar-no-papel.int.test.ts:213`, `:233` e `:254`, e o clique duplo com `Promise.all` em `:275`.
Índice e paginação: ok. As duas leituras novas (`consultaDosAlunosDosLotes` e `corrigidasDasAplicacoes`) leem uma tabela só cada, com o escopo à frente. O `EXPLAIN` em `lote-da-tela.int.test.ts:187` roda o `analyze` antes de a escola medida ter linha. Com a escola fora da estatística, ele exige `escola_id` e a entrega ou a aplicação na `Index Cond`, e nenhuma linha descartada pelo filtro. A lista de entregas continua paginada e faz no máximo uma leitura a mais por página, nunca uma por entrega.
Degradação de IA: não se aplica
Migration: não se aplica. A tarefa não cria migration; o runbook mantém a `0077` e a `0078` e registra por que o código anterior convive com elas.
Métrica e alerta: ok. Não há código novo em caminho quente nem alerta novo. A seção nova do runbook é procedimento, e o bloco de SQL dela roda em `volta-da-f6f.int.test.ts:88`.
Bloqueantes: nenhum
Recomendações:
- `apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts:474`: para cada aluno, o código percorre a lista inteira de pendentes com `pendentes.filter(...)`. Agrupar uma vez num `Map` por `alunoId` antes do `map`. Com 40 alunos o custo é desprezível, mas a conta cresce com alunos vezes pendentes.
- `apps/api/src/atividade/correcao/correcao.repository.ts:349-351`: na lista de entregas acontece o mesmo, porque cada lote no papel percorre `doPapel` e `corrigidas` inteiros. Indexar os dois por entrega e por aplicação antes do laço. A página é limitada, então não bloqueia.
- `docs/runbook.md`, "Voltar o código depois da F6f": o passo 1 pede para parar a API, mas o "Não faça" é a única linha que diz que o bloco não roda com a API de pé. Pôr isso também como pré-condição explícita no passo 4.

Arquivos relevantes:
- `apps/api/src/atividade/correcao/correcao.repository.ts`
- `apps/api/src/atividade/correcao/correcao.service.ts`
- `apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts`
- `apps/api/src/entrega/entrega.service.ts`
- `apps/api/src/atividade/prova-no-papel/aprovar-no-papel.int.test.ts`
- `apps/api/src/atividade/correcao/lote-da-tela.int.test.ts`
- `docs/runbook.md`

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-14 01:11:20 · `tasks/prd-assistente-e-papel-na-discursiva/8_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum novo. A tarefa 8.0 não grava em `Nota`. O que ela grava é a aprovação do lote (`validacao_do_lote`, `correcao_discursiva.aprovada_em`/`validacao_id`), sempre pela rota `aprovarLote` do professor. A volta pelo runbook só apaga. Todos com autor humano? sim

Decisão autônoma sobre aluno: ausente

Aprovação registrada: ok
- O lote no papel não aprova com discursiva por lançar. Responde `DISCURSIVAS_PENDENTES` e não grava nada. Isso está em `apps/api/src/atividade/correcao/correcao.service.ts:314`, e o teste é `aprovar-no-papel.int.test.ts` › "uma discursiva sem lançamento".
- O registro da validação (D56) guarda `corrigidas`, `emBranco`, `cega: false` e `corrigidasPor`. O teste "mista no papel…" confere isso direto em `validacao_do_lote.apresentado`.
- Se o lote muda enquanto o professor aprova, a aprovação responde `CONFLITO` em vez de passar. Assim a validação continua efetiva, e não um clique: teste "aprovação × lançamento que falta".
- O aluno não vê nada antes da aprovação (404). A versão pendente da reabertura também não aparece para ele. Teste "no papel: nada antes da aprovação".
- Nenhuma IA toca a correção da discursiva no papel (D55). O nível e a devolutiva são do professor. `emBranco` só confere se `niveis is null` e nunca expõe nem soma nível (`correcao.repository.ts`, `ultimasCorrecoesDiscursivas`). No `meu-diagnostico`, o aluno lê o nível por critério e a devolutiva, com `texto` nulo e sem total (`minha-atividade.service.ts:420-421`).
- No arquivo do titular entram as versões aprovadas sem quem corrigiu (D85). A pendente vem só como "em validação", sem conteúdo (`arquivo-do-titular.int.test.ts`, caso novo).

Supervisão do tutor: ok. A tarefa não toca o tutor. O bloco do runbook apaga `mensagem_tutor`/`sinal_tutor` só das aplicações removidas, e só quando o dado é sintético.

Autonomia declarada e visível: sim, sem mudança nesta tarefa. A rubrica gerada por IA (`gerar_rubrica`) é feita antes da aplicação, o que a D55 permite. A volta de código a remove por inteiro.

Auditoria (item 6): ok. O bloco de volta mantém a tabela `auditoria` (`docs/runbook.md:1580`). Ele apaga `validacao_do_lote` e `execucao_agente`, mas está escrito que só roda com dado sintético, como na volta da F6c (`docs/runbook.md:1439`).

Vigilância, nota proposta em discursiva, medir o professor (itens 7, 8 e 9): nada novo. `corrigidasPor` com nome só aparece ao professor que alcança a turma, como já era. Não há ranking nem métrica de professor.

Bloqueantes: nenhum

Recomendações:
1. `docs/runbook.md:1533`: "só com dado sintético" é obrigação só de disciplina, como na F6c. Antes do piloto de 2027 (D84), vale pôr uma trava no próprio bloco que recuse rodar se houver escola fora do demo/sintético. Sem a trava, `validacao_do_lote` e `execucao_agente` podem sumir com dado real, e a pergunta "o que a IA gerou, quem aprovou" fica sem resposta.
2. `apps/api/src/atividade/correcao/lote.ts:187`: `cega` e `corrigidasPor` olham a aplicação inteira, e as contagens olham só os alunos do lote. Já era assim no online e não muda o que é decidido. Uma frase no comentário de `discursivasDoLote` explicando a diferença evita ler isso como bug na retro.
3. Os testes de integração não rodaram nesta auditoria. A conclusão vem da leitura do código e dos casos, que cobrem cada ponto da regra 70 que a tarefa toca.

Arquivos auditados:
- `apps/api/src/atividade/correcao/correcao.repository.ts`
- `apps/api/src/atividade/correcao/correcao.service.ts`
- `apps/api/src/atividade/correcao/lote.ts`
- `apps/api/src/atividade/minha-atividade/minha-atividade.service.ts`
- `apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts`
- `apps/api/src/entrega/entrega.service.ts`
- `apps/api/src/atividade/prova-no-papel/aprovar-no-papel.int.test.ts`
- `apps/api/test/volta-da-f6f.int.test.ts`
- `apps/api/test/arquivo-do-titular.int.test.ts`
- `docs/runbook.md`
- `docs/lgpd.md`

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-14 01:11:21 · `tasks/prd-assistente-e-papel-na-discursiva/8_task.md`

VEREDITO: APROVADO

Campos pessoais tocados:
- `correcao_discursiva` no papel. É o mesmo registro da F6c, lançado a partir da folha, sem texto e com `cega` falso. A leitura `ultimasCorrecoesDiscursivas` agora devolve só o booleano `emBranco` (`niveis is null`), sem o nível nem a devolutiva.
- `discursivas { lancadas, total }` por aluno em `GET …/papel/folhas`. É só contagem, na lista que o professor já alcançava.
- `meu-diagnostico` do papel: `texto: null`, com nível e devolutiva só da versão aprovada.
- `atividade_aplicada.modo` lido no diagnóstico e na lista de entregas. É dado técnico, não pessoal.
- Nenhum campo novo no banco e nenhuma migration nesta tarefa.

Fora da tabela de dados do docs/lgpd.md: nada. As quatro linhas que a techspec §7 pede para esta tarefa foram atualizadas em `docs/lgpd.md`:
- resposta: no papel o texto não entra e `resposta_discursiva` não ganha linha;
- correção: lançamento do papel sem texto e sem correção cega, em branco é o lançamento sem nível, e o aluno lê com `texto` nulo;
- linha 62: a folha das discursivas é um PDF sem pessoa;
- linha 64: "Marcar presente" sem resposta e sem autor.

Nenhum campo proibido para aluno e nenhum diagnóstico de saúde.

Autorização por objeto: ok.
- As leituras novas de `CorrecaoRepository` filtram por escola e ano do contexto: `consultaDosAlunosDosLotes` e, por `pendentesNoPapel`, `corrigidasDasAplicacoes`.
- `consultaDosAlunosDosLotes` também filtra pela entrega. O teste em `aprovar-no-papel.int.test.ts:336` mostra isso trocando a escola e o ano um de cada vez, com outro lote da mesma escola. Há mutações declaradas para cada cláusula.
- `folhas` continua atrás de `folhas.aplicacao`, que já devolvia 404 fora do alcance.
- `meu-diagnostico` continua preso a `requestSessao().usuarioId`, à turma do aluno e à entrega `aprovada`. A pendente devolve `NAO_ENCONTRADO` (teste na linha 292).

Logs: limpos. O diff não acrescenta nenhum `logger` nem `console`.

Auditoria: presente.
- A aprovação do lote continua pelo caminho já auditado, e o registro da validação guarda só contagens e ids (`corrigidas`, `emBranco`, `cega`, `corrigidasPor`).
- O aluno ler o próprio diagnóstico não exige auditoria.
- O bloco do runbook apaga sem auditoria, mas está declarado só para dado sintético. Com dado real ele manda usar o ciclo de vida auditado, como o precedente da F6c.

Envio externo: nenhum novo. Esta tarefa não chama modelo. O runbook só apaga execuções e consumo de `gerar_rubrica`.

Seed/fixture: sintético. "Aluna Sintética Ana/Bia", "Aluno Sintético Caio/Transferido", "Aluna Sintética do Papel", "Aluna Sintética da Volta", e as devolutivas são sentinelas.

Pergunta de fechamento: o código responde. Em `arquivo-do-titular.int.test.ts` (a redação no papel lançada e aprovada pelas rotas), o arquivo do aluno, nas versões completa e da coordenação:
- traz a versão aprovada com nível, devolutiva e `cega: false`;
- traz a pendente só como `em_validacao_pelo_professor`, com as chaves restritas a ids;
- não tem nenhuma linha de `resposta_discursiva`;
- não contém o id de quem corrigiu nem a devolutiva pendente (D85).

Bloqueantes: nenhum.

Recomendações:
1. `minha-atividade.service.ts`, `#discursivas`: no papel, `emBranco` dá `false` quando não há versão aprovada (`corrigida === undefined`). A aprovação exige tudo lançado, então isso não acontece hoje. Ainda assim, `corrigida?.niveis == null`, ou um ramo explícito, deixaria a intenção mais clara.
2. `docs/runbook.md`, "Voltar o código depois da F6f": o bloco apaga `mensagem_tutor` e `sinal_tutor` das aplicações afetadas. Vale dizer isso com todas as letras na frase de abertura ("apaga aplicações, respostas e correções"), para quem decide rodar saber que conversa de tutor também sai.
3. O teste de `meu-diagnostico` no papel poderia afirmar também que a resposta não tem nenhuma chave com conteúdo de resposta além de `texto: null`, por exemplo por `Object.keys`, como o teste do titular faz com a pendente.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-14 01:11:30 · `tasks/prd-assistente-e-papel-na-discursiva/8_task.md`

**VEREDITO: APROVADO**

**Escopo:** respeitado. As subtarefas 8.1 a 8.6 foram feitas. Nada da 10.0 entrou no runbook (o parágrafo da proposta `rubrica` não está lá), e nenhuma tela foi tocada.

**Aderência à Tech Spec:** ok. As três divergências do `8_task.md` estão registradas onde deviam:
- A conta fica em `pendentesNoPapel`, e não num ramo de `consultaDasPendentes`.
- A aprovação que espera o último lançamento responde `CONFLITO`.
- O `EXPLAIN` é medido com mil escolas na estatística.

As três estão em `techspec.md` §5, nos dois parágrafos novos depois do item 4. A do `CONFLITO` também está em `cenarios.md` §3, na linha "Aprovação × lançamento que falta". As outras duas dizem "não descreve" no cenário, com o motivo.

Os arquivos previstos mudaram sem mudar a arquitetura. A lista das folhas ganhou a contagem em `prova-no-papel.service.ts` (`#comAsLancadas`), que chama a mesma `pendentesNoPapel`; `folhas.repository.ts` e `folhas.int.test.ts` não foram tocados. Os casos das folhas estão em `aprovar-no-papel.int.test.ts`, como a tabela de testes da própria tarefa já previa.

**Portão local:** carimbo válido para o código atual (typecheck, lint, segredo, dependências, unidade, alvo).

**Bloqueantes:** nenhum.

**Recomendações:**
1. `apps/api/src/atividade/correcao/correcao.repository.ts:30`: `countPorNumero` mistura inglês e português no nome (regra 60, item 1). Trocar por `contarPorNumero`.
2. `apps/api/src/atividade/minha-atividade/minha-atividade.service.ts:404`: no papel, `textosDoDiagnostico(id)` continua sendo lido, e a resposta sempre volta vazia. É uma ida ao banco perdida no caminho do aluno. Pular a leitura quando `noPapel`.
3. `apps/api/src/entrega/entrega.service.ts:531`: `Number(lida.objetivasDoLote)` vira `NaN` se o campo vier nulo, e então todo aluno contaria como pendente. Usar `lida.objetivasDoLote ?? 0`, como `discursivasDaEntrega` já faz.
4. `apps/api/src/atividade/correcao/correcao.repository.ts` (`pendentesPorAplicacao`): `for (const _ of semLancamento(...)) somar(...)` soma de um em um o que é só o tamanho da lista. Somar o `length` de uma vez deixa a intenção mais clara.
5. `apps/api/src/atividade/minha-atividade/minha-atividade.service.ts:417`: no papel, se não houver versão aprovada no número (`corrigida` indefinida), `emBranco` sai `false`. Hoje a aprovação exige tudo lançado, então isso não acontece. Mas `corrigida !== undefined && corrigida.niveis === null` deixa explícito que o caso é tratado de propósito.
6. `tasks/prd-assistente-e-papel-na-discursiva/8_task.md`: as caixas das subtarefas 8.1 a 8.6 continuam desmarcadas, e a tabela de arquivos previstos não diz que `folhas.repository.ts` e `folhas.int.test.ts` ficaram de fora.

Arquivos relevantes:
- tasks/prd-assistente-e-papel-na-discursiva/8_task.md
- apps/api/src/atividade/correcao/correcao.repository.ts
- apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
- apps/api/src/entrega/entrega.service.ts

## test-engineer · 1ª rodada · REPROVADO · 2026-12-14 01:12:51 · `tasks/prd-assistente-e-papel-na-discursiva/8_task.md`

VEREDITO: REPROVADO

**Cenários exigidos:**
- Caminho feliz: prova mista no papel, todas as discursivas lançadas e uma em branco. O lote aprova, e o registro da validação traz `corrigidas`, `emBranco` e `cega: false`.
- Uma discursiva sem lançamento: `podeAprovar` falso e `DISCURSIVAS_PENDENTES`. A lista de entregas, as folhas e o Aprovar contam o mesmo número, e cada lote conta o seu.
- Em branco e depois lançada: conta a versão mais nova.
- `meu-diagnostico`: nada antes da aprovação; depois dela, `texto: null`; a versão pendente da reabertura não aparece.
- As folhas trazem `discursivas { lancadas, total }` só na prova encerrada com discursiva, e só para quem é do lote.
- Corridas em ordem forçada: lançamento contra aprovação, nas duas ordens, e aprovação contra o lançamento que falta.
- Clique duplo em aprovar, com as duas chamadas em `Promise.all`.
- Aluno transferido depois da prova.
- Aluno que faltou.
- `EXPLAIN` com a escola fora da estatística.
- Arquivo do titular.
- Bloco do runbook, com a lista trazendo primeiro as aplicações aprovadas.
- Escopo das leituras novas: outro lote na mesma escola, e escola e ano trocados um de cada vez.
- Permissão na rota.
- Gatilho `validacao_do_lote_discursivas_corrigidas` no papel.

**Cobertos:**
- Todas as 13 linhas da tabela "Testes que provam a regra" têm um caso com o nome citado. `npx vitest run --project integracao …/aprovar-no-papel.int.test.ts` passa (11 de 11), e `lote.test.ts` passa (35 de 35).
- `mutacoes.ts --faltando` responde que nenhuma linha nova fica sem bloco. Os 4 motivos de "sem bloco" em `entrega.service.ts` se sustentam: `discursivasDaEntrega` já zera o lote decidido, e o lote só de objetivas gera `numeros = []`.
- Os casos distinguem de verdade:
  - O transferido só fica pendente porque os alunos vêm da `correcao` do lote. Se viessem da turma de hoje, o lote aprovaria direto.
  - O Caio, que faltou, aparece como `falta`, sem o campo `discursivas`, e não pesa nas pendentes (`'5': 1`).
  - O outro lote no papel (4 pendentes) e o lote online (1 pendente), na mesma página, não emprestam aluno nem lançamento um ao outro.
  - O teste de escopo troca escola e ano um de cada vez e conta zero leituras quando a lista vem vazia.
- O caso "aprovação × lançamento que falta" separa `CONFLITO` de `DISCURSIVAS_PENDENTES`. Por isso ele quebraria se a conferência das pendentes rodasse antes da trava.
- Clique duplo: é concorrência de verdade, com `Promise.all`, e sobra uma validação só.
- O gatilho no papel já está provado em `apps/api/src/atividade/discursiva/aprovar-com-discursiva.int.test.ts:172` e em `packages/core/src/db/schema/discursiva.int.test.ts:438`.
- Não há `.skip`, mock que esconda a regra nem provedor pago: o cartão Rubrica roda pela `FilaDeIa` com o adaptador falso.

**Bloqueantes:**

1. `apps/api/test/volta-da-f6f.int.test.ts:90-93` e `:138-140`. O teste não prova que a lista traz primeiro as aprovadas (subtarefa 8.4; o nome do caso afirma isso).
   - A lista do runbook termina em `order by com_correcao_aprovada desc, a.escola_id, a.id`, e o teste filtra pela escola.
   - A única aplicação aprovada da lista, `redacaoNoPapel`, é a primeira criada no caso. Como o id é v7, ela já tem o menor id da escola.
   - Por isso, sem `com_correcao_aprovada desc` (ou mesmo sem `order by` nenhum), `listadas[0]` continua sendo `redacaoNoPapel` e `slice(1)` continua `[false, false, false]`. O teste fica verde do mesmo jeito.
   - **Correção exigida:** criar ao menos uma aplicação listada e não aprovada antes da aprovada. Por exemplo, mover a criação de `mistaNoPapel` para antes de `redacaoNoPapel`, ou criar e aprovar a redação no papel por último. Assim a ordem por id e a ordem pela aprovação discordam, e o caso quebra quando a cláusula sai do `order by`.

**Recomendações:**
- O cenário RF5 de `cenarios.md`, linha 73, diz "folha lida", mas o caso feliz em `aprovar-no-papel.int.test.ts:134` usa o lançamento à mão (`marcarPresentes`). A folha lida só aparece no caso das folhas. Pode valer aprovar um lote com uma folha lida, ou alinhar o texto do cenário.
- A seção "Arquivos previstos" lista `folhas.repository.ts` e `folhas.int.test.ts` como alterados, e nenhum dos dois mudou: o caso das folhas foi para `aprovar-no-papel.int.test.ts`. Vale registrar isso em "Divergências resolvidas nesta tarefa".
- No arquivo do titular (`arquivo-do-titular.int.test.ts`, caso novo), além do id da professora, conferir que o **nome** dela também não está no documento do aluno (D85).
- `volta-da-f6f.int.test.ts` roda o bloco sobre o banco de teste inteiro. No portão isso é seguro porque a integração roda com `fileParallelism: false`, mas apaga dado de outro processo que use o mesmo banco ao mesmo tempo, como outro revisor rodando integração. Não rodei esse arquivo por esse motivo. Vale um aviso no topo do arquivo, como já tem o da F6c.
- O caso de permissão sobre o campo novo `discursivas` das folhas (aluno ou coordenação pedindo) depende de `prova-no-papel-isolamento.int.test.ts:56`, que já cobre a rota. Um caso que confirme que o campo não vaza para quem não pode deixaria isso explícito.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-14 01:59:35 · `tasks/prd-assistente-e-papel-na-discursiva/8_task.md`

VEREDITO: APROVADO

**Caminhos de escrita em Nota:** nenhum novo. O diff desta rodada não grava em `Nota` nem em `correcao_discursiva`. Ele refatora as contagens de pendentes, faz o diagnóstico no papel pular a leitura de texto, ajusta testes e corrige texto e joins do runbook. A aprovação do lote continua só pela rota do professor. Todos com autor humano? sim.

**Decisão autônoma sobre aluno:** ausente.

**Aprovação registrada:** ok.
- `faltamNoPapel` (`correcao.repository.ts:25-35`) conta o mesmo que o laço anterior, só que indexado por entrega e por aplicação. Cada lote continua contando só os seus alunos e os seus lançamentos, e as mutações declaradas na `8_task.md` cobrem as duas chaves.
- `#comAsLancadas` (`prova-no-papel.service.ts:98-100`) agrupa as pendentes por aluno num `Map`, e o resultado é o mesmo de antes.
- Em `entrega.service.ts:22`, `objetivasDoLote ?? 0` evita o `NaN` que faria todo aluno contar como pendente. Assim o Aprovar e a lista seguem contando igual.
- O caso feliz de `aprovar-no-papel.int.test.ts` agora aprova um lote com folha lida e lançamento à mão juntos, o que deixa a validação (D56) provada nos dois jeitos de entrar no lote.

**D55 (discursiva e redação no papel):** ok.
- No papel, `textosDoDiagnostico` não é mais lido (`minha-atividade.service.ts:405`). O teste prova isso com um spy e também confere as chaves da resposta crua: só enunciado, `texto` nulo e a correção humana aprovada (níveis, devolutiva, quem corrigiu). Não há campo de nota nem de sugestão.
- A mudança em `emBranco` (`minha-atividade.service.ts:421`) dá o mesmo resultado que antes (`undefined === null` já era falso). Ela só deixa explícito o caso sem versão aprovada.

**Supervisão do tutor:** ok. O código do Tutor não foi tocado. O runbook (`docs/runbook.md:1503`) agora diz com todas as letras que o bloco apaga a conversa e os sinais do Tutor daquelas aplicações, e só com dado sintético.

**Autonomia declarada e visível:** sim, sem mudança.

**Auditoria (item 6):** o bloco de volta continua mantendo a tabela `auditoria`. Os joins do bloco, da lista e da conferência agora também casam `t.escola_id = a.escola_id`, o que só estreita o alcance. O bloco ganhou a pré-condição explícita "Só com a API e o worker parados" no passo 4.

**Itens 7, 8 e 9:** nada novo. O teste do arquivo do titular agora também confere que o **nome** da professora não aparece no documento do aluno (D85).

**Minhas recomendações da 1ª rodada:**
- A trava no bloco da volta foi para o `TODO.md`, com prazo antes do piloto de 2027 (D84). O destino é adequado.
- A frase sobre `cega` e `corrigidasPor` em `discursivasDoLote` foi incluída (`lote.ts:172`).

**Bloqueantes:** nenhum.

**Recomendações:**
1. Continua valendo a do `TODO.md`: até existir a trava no bloco da volta da F6f, a regra "só com dado sintético" depende só de quem roda. Rodado sobre dado real, o bloco apaga `validacao_do_lote` e `execucao_agente`, e a pergunta "o que a IA gerou, quem aprovou e quando" fica sem resposta.
2. Não rodei os testes de integração nesta rodada. A conclusão vem da leitura do diff, dos casos que ele mudou e das mutações declaradas.

Arquivos auditados:
- .processo/ordens/8_task-r2.diff
- apps/api/src/atividade/correcao/correcao.repository.ts
- apps/api/src/atividade/correcao/lote.ts
- apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
- apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
- apps/api/src/atividade/prova-no-papel/aprovar-no-papel.int.test.ts
- apps/api/src/entrega/entrega.service.ts
- apps/api/test/arquivo-do-titular.int.test.ts
- apps/api/test/volta-da-f6f.int.test.ts
- docs/runbook.md
- TODO.md

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-14 01:59:45 · `tasks/prd-assistente-e-papel-na-discursiva/8_task.md`

VEREDITO: APROVADO

Esta é a 2ª rodada. Auditei só o diff `d31ba4ec..86a582b9` e o que ele afeta. A 1ª rodada não exigiu nenhuma correção, e as três recomendações que deixei foram aplicadas. Também conferi que os arquivos de teste ainda não versionados, `aprovar-no-papel.int.test.ts` e `volta-da-f6f.int.test.ts`, são iguais à versão do commit `86a582b9`.

**Campos pessoais tocados:** nenhum campo novo e nenhuma migration. O diff diminui o que se lê sobre o aluno.
- `minha-atividade.service.ts:405`: no papel, `meu-diagnostico` não lê mais `textosDoDiagnostico`.
- `minha-atividade.service.ts:421`: `emBranco` no papel agora diz com todas as letras que só vale com a versão aprovada (`corrigida !== undefined && corrigida.niveis === null`).
- `correcao.repository.ts` (`faltamNoPapel`), `prova-no-papel.service.ts` (`faltamPorAluno`) e `entrega.service.ts` (`objetivasDoLote ?? 0`) só reorganizam contagens. Nenhum dado pessoal novo passa por eles.

**Fora da tabela de dados do docs/lgpd.md:** nada.

**Autorização por objeto:** ok. Nenhuma rota nova e nenhuma consulta nova com escopo próprio. `faltamNoPapel` trabalha em memória sobre listas que já vêm filtradas por escola, ano e entrega (aprovado na 1ª rodada).

**Logs:** limpos. O diff não acrescenta `logger` nem `console`.

**Auditoria:** presente. Nada mudou no caminho da aprovação. O bloco do runbook continua restrito a dado sintético, e com dado real o caminho é o ciclo de vida, que é auditado.

**Envio externo:** nenhum.

**Seed/fixture:** sintético. Os nomes, devolutivas e sentinelas dos testes são todos sintéticos. O nome da professora em `arquivo-do-titular.int.test.ts:1938` vem do banco de teste.

**Bloqueantes:** nenhum.

**Recomendações da 1ª rodada:**
1. `emBranco` explícito no papel: feito em `apps/api/src/atividade/minha-atividade/minha-atividade.service.ts:421`.
2. O runbook dizer que o bloco também apaga a conversa e os sinais do Tutor: feito em `docs/runbook.md:1503`.
3. Checar as chaves cruas do `meu-diagnostico` no papel: feito em `apps/api/src/atividade/prova-no-papel/aprovar-no-papel.int.test.ts`. O teste olha a resposta sem passar pelo esquema e confere duas coisas:
   - nenhuma chave aparece além das do enunciado, `texto: null` e `correcao` (`niveis`, `devolutiva`, `corrigidaPor`);
   - um espião prova que o texto não é lido no papel.

**Pontos do diff que reforçam a regra 20:**
- `arquivo-do-titular.int.test.ts:1938-1939` agora confere que o documento do aluno não traz o nome da professora, além do id dela (D85).
- O runbook, nas linhas 1524, 1553 e 1587, passou a casar `t.escola_id = a.escola_id` no join. No passo 4 o bloco agora só roda com a API e o worker parados.
- `volta-da-f6f.int.test.ts` avisa no topo que o arquivo apaga dado do banco de teste inteiro.

**Recomendações:** nenhuma nova. A trava no bloco da volta, para recusar rodar com escola não sintética, já está registrada no `TODO.md` para antes do piloto (D84). Concordo com isso.

**Pergunta de fechamento:** o código responde. O arquivo do titular traz a versão aprovada do lançamento no papel e mostra a pendente só como "em validação". Não aparece quem corrigiu, nem por id nem por nome. Esta tarefa não fez envio externo.

## infra-guardian · 2ª rodada · APROVADO · 2026-12-14 01:59:48 · `tasks/prd-assistente-e-papel-na-discursiva/8_task.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum
Rate limit: ok (a rodada não mexe em limite)
Fila e prioridade: ok (a rodada não mexe em fila; o runbook continua esvaziando `gerar_rubrica` antes da volta)
Concorrência: protegida (a rodada não mexe nas travas da aprovação nem do lançamento)
Índice e paginação: ok
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok
Bloqueantes: nenhum

As três recomendações de infra da 1ª rodada foram feitas:
- `apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts:98-100`: as pendentes agora são agrupadas uma vez num `Map` por aluno, em vez de um `filter` por aluno.
- `apps/api/src/atividade/correcao/correcao.repository.ts:32-43` (`faltamNoPapel`): os alunos e os lançamentos são indexados por entrega e por aplicação antes do laço. Cada lista é percorrida uma vez por página.
- `docs/runbook.md`, passo 4 de "Voltar o código depois da F6f": diz agora que o bloco só roda com a API e o worker parados.

O que mais mudou nesta rodada também passa:
- O `meu-diagnostico` no papel deixou de ler `textosDoDiagnostico`. É uma ida ao banco a menos no caminho do aluno, e o teste prova isso com `spyOn`.
- O `(lida.objetivasDoLote ?? 0)` é seguro: o valor vem de `jsonb_array_length`, um int4 que o driver já entrega como `number`.
- O join com `escola_id` no runbook é consulta administrativa, rodada fora do horário letivo.

Os dois arquivos de teste não rastreados, `aprovar-no-papel.int.test.ts` e `volta-da-f6f.int.test.ts`, são iguais aos do snapshot `86a582b9` que auditei.

Recomendações:
- `apps/api/src/atividade/prova-no-papel/aprovar-no-papel.int.test.ts:171-174`: se o `expect` falhar, o `vi.spyOn` no protótipo de `MinhaAtividadeRepository` não é desfeito e continua ativo nos casos seguintes do arquivo. Usar `try/finally` ou `afterEach(() => vi.restoreAllMocks())`.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-14 01:59:59 · `tasks/prd-assistente-e-papel-na-discursiva/8_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum

Esta rodada audita só o diff `d31ba4ec..86a582b9`. A minha 1ª rodada não exigiu correção nenhuma. O bloqueante do `test-engineer`, a ordem da lista da volta, está resolvido. Em `apps/api/test/volta-da-f6f.int.test.ts`, a `mistaNoPapel` agora nasce antes da `redacaoNoPapel`. Assim, a ordem por id e a ordem pela aprovação discordam, e as linhas 142 e 143 só passam com `com_correcao_aprovada desc` no `order by`. Há bloco de mutação declarado para isso.

As recomendações da 1ª rodada que entraram foram conferidas, e nenhuma muda a arquitetura:
- **`faltamNoPapel`** em `correcao.repository.ts` monta os mapas uma vez por lista e usa o mesmo `semLancamento`. Cada uma das três mutações dela tem bloco.
- **`objetivasDoLote ?? 0`** em `entrega.service.ts`: o tipo é `number | null` (`entrega.repository.ts:24`, `jsonb_array_length`), então o `??` não junta texto com número.
- **`meu-diagnostico` no papel** não lê mais `textosDoDiagnostico`. O espião no protótipo pega a chamada, porque é método de classe (`minha-atividade.repository.ts:446`), e as chaves da resposta crua são conferidas.
- **`emBranco` com `corrigida !== undefined`**: o caso sem versão aprovada está escrito. O motivo de ficar sem bloco de mutação está registrado no `8_task.md`.
- **Runbook**: o join agora casa a escola, o passo 4 exige a API e o worker parados, e a frase de abertura diz que a conversa e os sinais do Tutor também saem.
- **Divergências** (`ProvaNoPapelService` em vez de `folhas.repository.ts`, e `countPorNumero`): estão no `8_task.md` e na `techspec.md` §5, e o `cenarios.md` traz "não descreve" com o motivo.
- **Trava contra rodar com escola real**: foi para o `TODO.md` como tarefa própria, com o motivo. Não cabia nesta tarefa.

Recomendações:
- `apps/api/src/entrega/entrega.service.ts:25` usa `Number(lida.discursivasDoLote)` na mesma linha em que agora está `lida.objetivasDoLote ?? 0`. São dois jeitos de tratar o mesmo campo que pode ser nulo. Usar `lida.discursivasDoLote ?? 0` também.
- `apps/api/src/atividade/prova-no-papel/aprovar-no-papel.int.test.ts:315-318`: o `mockRestore` só roda se o `expect` passar. Se o caso falhar, o espião fica no protótipo para os casos seguintes do arquivo. Usar `try/finally` ou `vi.restoreAllMocks()` num `afterEach`.

## test-engineer · 2ª rodada · APROVADO · 2026-12-14 02:00:21 · `tasks/prd-assistente-e-papel-na-discursiva/8_task.md`

VEREDITO: APROVADO

Cenários exigidos: os mesmos da 1ª rodada. São eles:
- caminho feliz, com a mista no papel e uma discursiva em branco;
- discursiva sem lançamento, com a mesma conta em todo lugar e cada lote contando o seu;
- em branco e depois lançada;
- `meu-diagnostico` no papel;
- as folhas com `discursivas`;
- as corridas em ordem forçada;
- clique duplo com `Promise.all`;
- aluno transferido e aluno que faltou;
- `EXPLAIN` com a escola fora da estatística;
- arquivo do titular;
- bloco do runbook com as aprovadas primeiro;
- escopo das leituras novas;
- permissão na rota;
- gatilho no papel.

Cobertos:
- **A correção exigida foi feita.** Em `apps/api/test/volta-da-f6f.int.test.ts:92-108`, a `mistaNoPapel` (listada, pendente, `com_correcao_aprovada` falso) agora é criada antes da `redacaoNoPapel` (a única aprovada).
  - Como o id é v7, a mista tem o menor id da escola.
  - Sem `com_correcao_aprovada desc`, ou sem `order by` nenhum, `listadas[0]` passa a ser a `mistaNoPapel`, e a asserção da linha 142 falha.
  - O bloco de mutação do `docs/runbook.md`, que troca o `order by` por `order by a.escola_id, a.id`, está no `8_task.md` e cita esse caso.
  - Não rodei este arquivo: ele apaga dados do banco de teste inteiro, e há revisores rodando em paralelo. A prova vem do raciocínio acima e do portão.
- **O resto do diff desde a rodada anterior também é coberto.**
  - `faltamNoPapel` e `somar(…, quantas)`: os três blocos foram reescritos sobre o código novo. Cada um quebra a conta que o caso "uma discursiva sem lançamento" confere: a soma por lote, os alunos daquela entrega e os lançamentos daquela aplicação.
  - `noPapel ? [] : textosDoDiagnostico`: tem bloco. O caso usa um `vi.spyOn` no protótipo do repository com `not.toHaveBeenCalled()`, e o spy alcança a API porque ela roda no mesmo processo. O caso também confere as chaves da resposta crua com `Object.keys`, o que fecha a recomendação de privacidade.
  - `(lida.objetivasDoLote ?? 0) + indice + 1` em `entrega.service.ts`: tem bloco que tira o deslocamento das objetivas.
  - `faltamPorAluno` em `prova-no-papel.service.ts`: tem dois blocos, um para a contagem por aluno e um para o `lancadas` fixo.
  - O caso feliz agora aprova com uma folha lida (`lerFolha`) e um lançamento à mão. Isso fecha a recomendação sobre o RF5.
  - `arquivo-do-titular.int.test.ts:1938` agora confere que o nome da professora também não aparece no documento do aluno (D85).
- Rodei `npx vitest run --project integracao apps/api/src/atividade/prova-no-papel/aprovar-no-papel.int.test.ts` e passaram os 11 de 11.
- Não há `.skip`, nem mock que esconda a regra, nem provedor pago.

Bloqueantes: nenhum.

Recomendações:
- A cláusula `corrigida !== undefined &&` em `minha-atividade.service.ts:421` ficou sem bloco, e o motivo está declarado no `8_task.md`. Para mim é um mutante equivalente: sem versão aprovada no número, o resultado já é `false`, e a aprovação no papel exige tudo lançado. Aceito, e fica registrado para a validação.
- O `and t.escola_id = a.escola_id` acrescentado aos três joins de `docs/runbook.md` (lista, bloco e conferência) não tem caso que o derrube. Com id UUID ele é equivalente, então vale como defesa em profundidade. Só registro.
