# Achados das revisões — `tasks/prd-assistente-e-papel-na-discursiva/7_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-13 06:25:26 · `tasks/prd-assistente-e-papel-na-discursiva/7_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nova nem migration. As tabelas usadas já existiam: `correcao_discursiva`, `tentativa_atividade`, `atividade_aplicada`, `artefato`, `usuario` e `validacao_do_lote`. As que são de domínio têm `escolaId`, e as que variam por período têm `anoLetivoId`. Ids são UUID, e o controller valida `id` e `alunoId` com `IdPipe`.

Queries verificadas:
- **`CorrecaoDiscursivaRepository.correcoesDoAluno`** (nova, `apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts:199-220`): filtra por `requireEscolaId()` e `requireAnoEmCurso()`, que vêm do contexto, e por aplicação e aluno.
- **`aplicacao` e `aplicacaoTravada`** (`#noAlcance`): filtram por escola e ano do contexto e exigem `comVinculoConfirmadoDoProfessor` na turma e na disciplina do artefato.
- **`RespostasDoPapelRepository.hasTentativa`**: escola e ano do contexto.
- **`nomeDoAluno`, `correcaoDe`, `loteJaAprovado` e `save`**: escola e ano do contexto.
- **Núcleo extraído `corrigirDiscursiva`** (`apps/api/src/atividade/discursiva/correcao-discursiva.service.ts:448`): continua travando a aplicação no alcance antes de qualquer leitura. O `alunoId` vem da URL, mas só é aceito depois de `exigirAlunoDoLote`, que exige uma tentativa na aplicação dentro do escopo.
- **Entrada do cliente**: nenhum endpoint aceita `escolaId`. O corpo estrito recusa `escolaId`, `alunoId` e `texto` com `ENTRADA_INVALIDA`, e o teste prova isso.
- **Respostas de erro**: aplicação de outra escola, aluno de outra escola, de outra turma ou de outra aplicação, aluno que faltou, professora, coordenação, aluno logado, id inexistente, id ou `numero` fora do formato, prova online e prova não encerrada recebem todos o mesmo `404`.
- **Camada de rede e `@Unscoped()`**: a rede não tem acesso às rotas novas, e não apareceu nenhum `@Unscoped()`.

Teste de isolamento: presente e efetivo. Em `apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts:716-724`, o teste chama o repository direto:
- No contexto da escola B com o ano da A, ele quebra se a cláusula `escolaId` for removida.
- No contexto da escola A com o ano da B, ele quebra se a cláusula `anoLetivoId` for removida.

As rotas HTTP cobrem a troca de id da aplicação e do aluno e a virada do ano. Rodei os 7 testes do bloco: todos passaram.

Bloqueantes: nenhum.

Recomendações:
- A exceção da guarda em `tools/guardas/discursiva-fora-da-ia.ts:37` libera a pasta inteira `apps/api/src/atividade/prova-no-papel/`, quando só `discursivas-do-papel.service.ts` precisa dela. Restringir ao arquivo reduz a área que pode tocar nas tabelas da discursiva. Isso é questão de conformidade, não de tenancy.
- Em `apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts:643`, o caso "aplicação da escola B" barra o acesso só pelo `#noAlcance` que já existia. Vale incluir também uma aplicação da escola A com um `alunoId` da B que tenha tentativa, para exercitar `hasTentativa` pela rota. Esse caso já aparece em parte no teste da linha 680.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-13 06:25:38 · `tasks/prd-assistente-e-papel-na-discursiva/7_task.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum. São rotas do professor depois da prova encerrada no papel, e o `corrigir` online foi refatorado sem mudar de comportamento.
Rate limit: ok. As duas rotas novas passam pela `RateLimitGuard` global, que limita pelo usuário (`sub`) e pela escola (`esc`) do token (`apps/api/src/app.module.ts:186-191`). Não há limite nem bloqueio próprio por IP.
Fila e prioridade: ok. Não há fila nem trabalho demorado. O `PUT` faz uma transação curta, com a aplicação travada e uma linha gravada. O `GET` faz quatro leituras por chave.
Concorrência: protegida. `corrigirDiscursiva` trava a aplicação em `for update` (`aplicacaoTravada`) antes de ler qualquer versão. O índice parcial `correcao_discursiva_uma_pendente` segura uma pendente por resposta. Dois testes de corrida param a primeira requisição no gatilho e confirmam que a segunda espera na trava: "lançamento duplo" e "reabrir dois alunos" (`apps/api/src/atividade/prova-no-papel/discursiva-no-papel.int.test.ts:333-357`).
Índice e paginação: ok. `correcoesDoAluno` lê uma tabela só e filtra pelo prefixo (escola, aplicação, aluno) de `correcao_discursiva_uma_por_versao`. O resultado tem no máximo uma linha por discursiva da prova, então não precisa de paginação. `hasTentativa` também lê uma tabela só, por escola, ano, aplicação e aluno. Nenhuma junção nova roda logo depois de a escola nascer.
Degradação de IA: não se aplica.
Migration: não se aplica.
Métrica e alerta: ok. Fora do caminho quente, as rotas ficam com a medida HTTP global, e nenhum alerta novo foi criado.
Bloqueantes: nenhum
Recomendações:
- O `read` de `apps/api/src/atividade/prova-no-papel/discursivas-do-papel.service.ts` faz quatro leituras soltas, sem transação. Um `reabrir` que termine entre elas pode devolver o estado da aplicação de um instante e o lançamento de outro. O efeito é só na tela e some na próxima leitura. Se a coerência importar, as quatro leituras podem ir para uma transação de leitura.
- Em `apps/api/src/atividade/discursiva/correcao-discursiva.service.ts`, o caminho online agora faz a contagem de `#semCorrecao` dentro de `acharOAluno`, antes de conferir os níveis. A contagem roda mesmo quando a resposta vai ser `NIVEL_INVALIDO`. O custo é desprezível, mas dá para adiá-la até depois da validação.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-13 06:25:44 · `tasks/prd-assistente-e-papel-na-discursiva/7_task.md`

VEREDITO: APROVADO

**Campos pessoais tocados:** nenhum campo novo. As duas rotas usam colunas que já existiam: `correcao_discursiva` (`niveis`, `devolutiva`, `versao`, `aprovada_em`, `cega` e `corrigida_por`, que vem da sessão), `usuario.nome` do aluno, e `tentativa_atividade` para saber se o aluno está no lote. O texto do aluno nem entra no sistema: o professor lê a folha e marca.

**Fora da tabela de dados do docs/lgpd.md:** nada. A linha 50 de `docs/lgpd.md` (correção da discursiva) já cobre os mesmos dados, com a mesma finalidade e a mesma retenção (`trabalho_do_aluno`). A tarefa deixa explícito que as linhas do papel ficam com a 8.0.

**Autorização por objeto:** ok.
- Nas duas rotas, a aplicação passa por `#noAlcance` (escola e ano do contexto, mais vínculo confirmado do professor na turma e na disciplina). No `PUT` ela é lida travada.
- Depois vêm três checagens: só a aplicação encerrada, só `modo = 'papel_foto'`, e só o aluno com tentativa nesta aplicação (`hasTentativa`, com escopo de escola e ano). `nomeDoAluno` só roda depois disso.
- Quem não pode recebe o mesmo `404` nas duas rotas: escola B, aluno de outra turma, aluno de outra aplicação, quem faltou, coordenação, aluno, professor sem vínculo, com vínculo encerrado ou de outra disciplina, id e `numero` fora do formato, e escola sem ano em curso. Está provado em `apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts`, com o repository testado sozinho em contexto trocado.
- O corpo é estrito: `escolaId`, `alunoId` ou `texto` no corpo dão `ENTRADA_INVALIDA`.

**DTO de saída:** explícito, nos dois esquemas `strictObject` (`discursivasDoAlunoNoPapelResponseSchema`, `correcaoDaDiscursivaNoPapelSchema`). Não sai `ref`, semente, matrícula, nota, total nem `corrigidaPor`, e `contracts.test.ts` trava isso. As duas rotas respondem com `Cache-Control: no-store`.

**Logs:** limpos. Os arquivos novos e o núcleo extraído não escrevem log. O teste "nada do que o professor escreve" confere que devolutiva, enunciado e nome não aparecem no log, nem na gravação nem na recusa. Erro sai como `DomainException` só com o código.

**Auditoria:** presente onde a regra exige.
- A reabertura continua registrada em `correcao_discursiva.reaberta`, só com ids, pelo núcleo compartilhado.
- A aprovação do lote é da 8.0, que registra em `validacao_do_lote`.
- O lançamento em si não é nota, nem leitura por coordenação ou rede, nem exportação, então não precisa de registro próprio.

**Envio externo:** nenhum. Nenhum arquivo de `prova-no-papel/` importa a porta de IA (D89).

**Seed/fixture:** sintético ("Aluna Sintética Ana", "Ana Souza Sintética", textos e rubrica sintéticos).

**Arquivo do titular:** `correcao_discursiva` e `tentativa_atividade` já entram em `packages/core/src/titular/leitura-do-titular.ts`. A pendente aparece sem conteúdo (D85). O caminho do papel grava na mesma tabela e não cria dado fora do alcance do titular. A pergunta de fechamento continua respondida.

**Bloqueantes:** nenhum.

**Recomendações:**
1. `tools/guardas/discursiva-fora-da-ia.ts:36` libera a pasta `prova-no-papel/` inteira para alcançar as tabelas da discursiva. Hoje a pasta não importa IA, mas um arquivo novo nela passaria sem ser acusado.
   - O mais seguro é liberar só `discursivas-do-papel.service.ts` (o module só faz a ligação).
   - A outra saída é liberar a pasta apenas se ela não importar nome da IA, como já se faz com os processadores do worker.
2. Na 8.0, quando entrarem as linhas do papel no `docs/lgpd.md`, a linha 50 deve citar o `GET …/papel/alunos/:alunoId/discursivas` entre as leituras da correção, com o nome do aluno visto pelo professor que alcança a turma.

Rodei o teste da guarda e o `contracts.test.ts`: 113 de 113 passaram. Os testes de integração precisam de banco e não foram executados aqui.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-13 06:25:45 · `tasks/prd-assistente-e-papel-na-discursiva/7_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum novo. A tarefa não grava `Nota`. Grava `correcao_discursiva` num só lugar, `CorrecaoDiscursivaRepository.save`, chamado pelo núcleo `corrigirDiscursiva`, que agora serve à correção online e ao lançamento do papel. O autor vem sempre da sessão (`corrigidaPor: requestSessao().usuarioId`, `correcao-discursiva.repository.ts:269` e `:274`) e a versão nasce pendente (`aprovadaEm` nulo). O teste confere `corrida_por` igual ao id da professora e `aprovada: false` (`discursiva-no-papel.int.test.ts:147-150`). O corpo do `PUT` não aceita autor, e nenhum job, seed, importação ou webhook novo grava em `Nota`. Todos com autor humano? sim.

Decisão autônoma sobre aluno: ausente. O professor lê a folha e marca o nível e a devolutiva. O sistema confere os níveis contra a rubrica e grava, e a aprovação do lote é humana e fica na 8.0. Quando a reabertura cria um lote substituto (`substituirOAprovado`), ele também nasce pendente, e com `correcao_de_objetiva` suspensa a reabertura é recusada sem gravar nada (`correcao-discursiva.service.ts:432-441`, com teste na linha 282).

D55 e regra 70, item 2a: ok.
- A IA não entra no caminho. `discursivas-do-papel.service.ts` só importa `@educa/core` (`DomainException` e tipos de banco), `@educa/shared`, o repository e o service da discursiva, e o repository do papel.
- O texto do aluno não entra no sistema. Os níveis e a devolutiva são escritos pelo professor.
- A saída não tem nota nem total: `contracts.test.ts:403-421` trava os campos em `niveis`, `devolutiva`, `aprovada` e `versao`, e recusa `texto`, `ref`, `semente`, `matricula`, `nota`, `total` e `corrigidaPor`.
- A guarda `discursiva-fora-da-ia` passou: 90 de 90, rodada nesta auditoria. Ela segue acusando `artefato/` e a pasta de nome parecido `prova-no-papel-ia/` (`discursiva-fora-da-ia.test.ts:113-118`).

Aprovação registrada: ok. Não há saída de IA nesta tarefa. O lançamento humano espera a aprovação do lote (8.0), e a reabertura registra `correcao_discursiva.reaberta` na auditoria com aluno, número, versão e lote (`correcao-discursiva.service.ts:479`).

Supervisão do tutor: não se aplica, a tarefa não toca o tutor.

Autonomia declarada e visível: não se aplica. A tarefa não tem agente e não muda a declaração de autonomia de nenhum.

Itens 7 a 9 da regra 70 (vigilância, nota proposta, medir o professor): nada encontrado. Não há inferência emocional, métrica de professor nem leitura da coordenação. O teste da linha 228 prova que o log não leva a devolutiva, o enunciado nem o nome do aluno.

O núcleo extraído não muda o caminho online: `corrigir` segue com a `ref`, a correção cega e o nome escondido, e as mutações em `correcao-discursiva.int.test.ts` estão declaradas.

Bloqueantes: nenhum.

Recomendações:
1. `tools/guardas/discursiva-fora-da-ia.ts:37` libera a pasta `apps/api/src/atividade/prova-no-papel/` inteira, como a Tech Spec pediu. Nada impede que um arquivo futuro dessa pasta importe a porta de IA e alcance `correcao_discursiva`, e a D83 diz que a prova no papel é sem IA. Vale uma linha na guarda, ou um caso no teste dela, que reprove import de `ia/`, ou de nome da IA pelo barril `@educa/core`, dentro de `prova-no-papel/`, nos moldes do `importaAIa` dos processadores do worker. A outra saída é liberar só `discursivas-do-papel.service.ts`.
2. O primeiro lançamento não gera evento de auditoria; só a reabertura gera. Isso é igual à F6c e o autor fica em `corrigidaPor`. Ainda assim, convém confirmar na 8.0 que a consulta "quem lançou e quem aprovou" responde pelo par `corrigida_por` e aprovação do lote também no papel.

Arquivos auditados:
- apps/api/src/atividade/prova-no-papel/discursivas-do-papel.service.ts
- apps/api/src/atividade/prova-no-papel/discursivas-do-papel.controller.ts
- apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
- apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
- tools/guardas/discursiva-fora-da-ia.ts
- apps/api/src/atividade/prova-no-papel/discursiva-no-papel.int.test.ts
- apps/api/test/contracts.test.ts

## revisor-geral · 1ª rodada · APROVADO · 2026-12-13 06:26:28 · `tasks/prd-assistente-e-papel-na-discursiva/7_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido ("portão local válido para o código atual (typecheck, lint, segredo, dependencias, unidade, alvo)")
Bloqueantes: nenhum

O que conferi:
- **Escopo.** Os 12 arquivos batem com a tabela "Arquivos previstos", somando o `contracts.test.ts` que a própria tarefa cita. Nada da 8.0 entrou: aprovação, contagem de lançadas nas folhas, `consultaDasPendentes`, linhas do `docs/lgpd.md`. Nada da tela (12.0) também.
- **Tech Spec §4 e §5 "Lançar".** As duas rotas existem só na aplicação encerrada, em `papel_foto`, para aluno com tentativa e `numero` de discursiva. Todo o resto responde o mesmo `404`. Ambas têm `no-store` e usam `ver_folhas` e `lancar`, sem célula nova na matriz.
- **O núcleo extraído.** `corrigirDiscursiva` é o mesmo para a correção online e para o papel. No papel o aluno vem pelo id, com `cega: false` e `niveis` nulo valendo como em branco. O lançamento não olha `conversa_e_ferramentas`.
- **Divergências.** Nenhuma em silêncio. Os esquemas de `packages/shared` já vinham da 1.0, e o contrato da resposta bate com o da §4.
- **Regra 00.** O controller só valida e chama o service, a resposta passa por `parse` do esquema, e os erros são `DomainException` com código.
- **Regra 40.** Sem `.skip`, sem `any`, sem `TODO`. As bordas que a tarefa declara têm caso: transferido, homônimos, virada de ano, outra disciplina, faltante, corridas em ordem forçada.

Recomendações:
1. O carimbo só rodou inteiros três arquivos: `resposta-discursiva.int.test.ts`, `discursiva-no-papel.int.test.ts` e `prova-no-papel-isolamento.int.test.ts`. A extração mexe no caminho online, mas `correcao-discursiva.int.test.ts` só rodou nos casos citados nas mutações (o executor das mutações confirma que eles passam sem a mutação) e `rever-correcao.int.test.ts` nem entrou. A tarefa manda rodar os dois em "Como testar" e avisa da armadilha da F6c. Seria bom passá-los como extras no portão, para a regressão do caminho online não ficar esperando a esteira.
2. `apps/api/src/atividade/discursiva/correcao-discursiva.service.ts`: a `cega` da correção online agora é calculada antes da reabertura (dentro de `acharOAluno`), quando antes era depois de `loteDaReabertura`. Hoje o resultado é o mesmo, porque a reabertura só acontece com o lote já aprovado e aí `#semCorrecao` dá zero. Mas a ordem mudou sem ninguém dizer; um comentário de uma linha ou um caso em `rever-correcao` tornaria isso explícito.
3. `apps/api/src/atividade/prova-no-papel/discursivas-do-papel.service.ts:39-56`: o `read` faz quatro leituras soltas, fora de transação. É inofensivo para uma tela de leitura, mas o `read` do online (`CorrecaoDiscursivaService.read`) usa transação; seguir o mesmo jeito evitaria ter duas formas de fazer a mesma coisa.
4. `tasks/prd-assistente-e-papel-na-discursiva/7_task.md:81`: a linha `--faltando: 2 linhas (32 blocos, 2 motivos)` parece saída da ferramenta colada no documento. Também faltam a linha `falha:` em alguns blocos (o do `alunoId` no `correcoesDoAluno`, por exemplo). É só forma.

Arquivos lidos por completo:
- apps/api/src/atividade/prova-no-papel/discursivas-do-papel.service.ts
- apps/api/src/atividade/prova-no-papel/discursivas-do-papel.controller.ts
- apps/api/src/atividade/prova-no-papel/discursiva-no-papel.int.test.ts

Dos demais arquivos alterados, li o diff e os trechos afetados:
- apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
- apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
- tools/guardas/discursiva-fora-da-ia.ts

## test-engineer · 1ª rodada · APROVADO · 2026-12-13 06:26:47 · `tasks/prd-assistente-e-papel-na-discursiva/7_task.md`

VEREDITO: APROVADO

Cenários exigidos:
- **Caminho feliz:** o `GET` devolve a resposta exata (`toEqual`), sem `correcao` enquanto nada foi lançado e com `no-store`. O `PUT` grava a versão 1 pendente, com `niveis: null` valendo como em branco. A redação entra sem objetiva.
- **Bordas:**
  - aplicação ainda não encerrada, prova online e `numero` que não é de discursiva
  - nível fora da rubrica e devolutiva acima do teto, na discursiva e na redação
  - nota alterada depois de lançada: `reabrir`, o `CONFLITO` sem ele, versão 2 num lote substituto, e o aluno segue lendo a 1
  - `correcao_de_objetiva` suspensa
  - aluno que faltou
  - transferido depois da prova
  - dois alunos com o mesmo nome
  - virada de ano letivo com a prova encerrada
  - `conversa_e_ferramentas` suspensa
  - o aluno com tentativa escrevendo a discursiva 4 no papel
- **Permissão:** professor sem vínculo na turma, vínculo encerrado nela e aberto noutra, professora só de Física na turma, colega de outra turma, coordenação e aluno.
- **Isolamento:** aplicação e aluno da escola B, o repository sozinho com escola e ano trocados, e corpo do `PUT` com `escolaId`, `alunoId` ou `texto`.
- **Concorrência:** lançamento duplo e reabertura de dois alunos, as duas com chamadas em paralelo e ordem forçada (`WriteBlockTrigger` mais `esperarNaTrava`), não em sequência.
- **Guarda e log:** a pasta `prova-no-papel/` entra nos permitidos, e `artefato/` e uma pasta de nome parecido seguem acusados. Nada do que o professor escreve, nem o enunciado nem o nome, vai ao log.

Cobertos: todos. Conferi cada linha da tabela de testes da `7_task.md` contra os testes pelo nome, inclusive os itens juntados por ponto e vírgula:
- os 12 casos de `discursiva-no-papel.int.test.ts`
- os 7 do bloco novo de `prova-no-papel-isolamento.int.test.ts`
- o caso novo de `resposta-discursiva.int.test.ts`
- o caso `assistente-e-papel-na-discursiva 7.0` de `contracts.test.ts`
- os casos citados de `discursiva-fora-da-ia.test.ts`: o novo `describe` "a exceção do papel é só a pasta dele", o `it.each` dos permitidos, "nenhum arquivo fora dos permitidos alcança" e "o alvo some"

Também confrontei a seção "Mutações" com o `git diff`:
- Toda linha nova com condição tem bloco, nos dois services, no repository e na guarda. Isso inclui os dois termos de `aplicacao === undefined || estado !== 'encerrada'` nos dois arquivos, cada cláusula do `where` de `correcoesDoAluno` e o `asc`/`desc` da ordem.
- Só as duas `InvariantException` ficaram sem bloco, com motivo escrito.
- Cada bloco chega à cláusula pelo motivo certo. Dois exemplos: tirar `alunoId` do `where` faz a Bia receber a correção da Ana, e trocar `escrita` por `true` torna o `niveis: null` um `NIVEL_INVALIDO`.

Rodei os dois testes, e os dois passaram:
- `npx vitest run tools/guardas/discursiva-fora-da-ia.test.ts`: 90 de 90
- `npx vitest run --project integracao apps/api/src/atividade/prova-no-papel/discursiva-no-papel.int.test.ts`: 12 de 12

Não há `.skip`, teste comentado nem mock que esconda a regra, e nenhum teste chama provedor de IA.

Bloqueantes: nenhum.

Recomendações:
1. `cenarios.md` §2 diz que, sem a cláusula de escola no repository do lançamento, "o caso da escola B fica vermelho". Hoje quem fica vermelho é "o repository, sozinho" (`prova-no-papel-isolamento.int.test.ts:778`), e não o caso HTTP da escola B, porque o `#noAlcance` da aplicação barra antes. A prova vale, mas o texto do cenário deveria citar o teste que de fato fica vermelho.
2. O teste da suspensão de `correcao_de_objetiva` (`discursiva-no-papel.int.test.ts:282`) chama `retomar(c)` sem `try/finally`. Hoje não vaza, porque a escola `c` é criada só para ele. Ainda assim, o `finally` do teste de `conversa_e_ferramentas` é o padrão mais seguro.
3. O caso de `conversa_e_ferramentas` não tem mutação possível, porque não há código que olhe essa função. Ele protege contra regressão, e o documento poderia dizer isso para a validação não procurar um bloco.

Arquivos auditados:
- tasks/prd-assistente-e-papel-na-discursiva/7_task.md
- apps/api/src/atividade/prova-no-papel/discursiva-no-papel.int.test.ts
- apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts
- apps/api/src/atividade/prova-no-papel/discursivas-do-papel.service.ts
- apps/api/src/atividade/prova-no-papel/discursivas-do-papel.controller.ts
- apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
- apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
- apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts
- tools/guardas/discursiva-fora-da-ia.test.ts
- apps/api/test/contracts.test.ts

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-13 06:44:07 · `tasks/prd-assistente-e-papel-na-discursiva/7_task.md`

VEREDITO: APROVADO

A rodada 1 foi aprovada e não exigiu nenhuma correção. Nesta rodada auditei só o diff desde ela (`.processo/ordens/7_task-desde-r1.diff`) e o que ele afeta. O resto não foi reauditado.

Campos pessoais tocados: nenhum campo novo. A leitura de `DiscursivasDoPapelService.read` continua devolvendo os mesmos dados do aluno (`aluno.id`, `aluno.nome`) e os mesmos dados do lançamento: níveis, devolutiva, versão e se foi aprovada. A única mudança é que agora ela roda dentro de `this.banco.transaction`.
Fora da tabela de dados do docs/lgpd.md: nada novo.
Autorização por objeto: ok. Em `apps/api/src/atividade/prova-no-papel/discursivas-do-papel.service.ts:39-57`, as três checagens ficaram iguais, só que agora usam `tx`:
- o repositório acha a aplicação;
- a prova está encerrada;
- o aluno pertence ao lote, por `exigirAlunoDoLote(tx, ...)`.

Todas respondem o mesmo `NAO_ENCONTRADO`. A transação segue o padrão que `correcao-discursiva.service.ts:146` e `:176` já usam, e o escopo continua vindo do repositório.
Logs: limpos. O diff não acrescenta nenhum logger nem console.
Auditoria: nada muda aqui. Quem faz essa leitura é o professor da turma, e nenhuma ação nova exige auditoria.
Envio externo: nenhum. O diff reforça essa garantia: `tools/guardas/discursiva-fora-da-ia.ts:93-106` agora acusa qualquer arquivo de `atividade/prova-no-papel/` (exceto testes) que importe a IA, mesmo sem tocar a tabela, e aponta a linha do `import`. A permissão da pasta do papel ficou presa a "sem IA" (D83/D55). Os testes novos em `tools/guardas/discursiva-fora-da-ia.test.ts:118-130` cobrem as duas formas de importar, pelo barril e pelo caminho relativo, e cobrem também o caso de arquivo permitido.
Seed/fixture: sintético. As fixtures da guarda são código sem nenhum dado de pessoa.
Bloqueantes: nenhum.
Recomendações:
- O `try/finally` em `apps/api/src/atividade/prova-no-papel/discursiva-no-papel.int.test.ts:297-311` garante que a escola volta do estado suspenso mesmo se o teste falhar no meio. Seria bom adotar o mesmo padrão nos outros testes que suspendem uma função da escola, para o estado não vazar de um teste para outro.
- O comentário novo em `correcao-discursiva.service.ts:181` diz que a regra "só reabre com o lote aprovado" garante que a correção cega é calculada do mesmo jeito antes e depois da reabertura. Isso hoje está só no comentário. Vale um teste que prove.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-13 06:44:18 · `tasks/prd-assistente-e-papel-na-discursiva/7_task.md`

VEREDITO: APROVADO

Esta rodada é a 2ª, sobre a tarefa `tasks/prd-assistente-e-papel-na-discursiva/7_task.md`. Auditei só o diff desde a 1ª rodada (`.processo/ordens/7_task-desde-r1.diff`). Os três arquivos novos (ainda fora do git) são idênticos aos do commit `82e27dd6`, e `tools/guardas/discursiva-fora-da-ia.test.ts` roda com 93 de 93 testes passando. A 1ª rodada não deixou correção a fazer.

Caminhos de escrita em Nota: nenhum caminho novo. O diff não toca `Nota` nem `lancadaPor`. Todos com autor humano? sim, sem mudança em relação à rodada aprovada.
Decisão autônoma sobre aluno: ausente.
Aprovação registrada: ok. Na reabertura no papel com `correcao_de_objetiva` suspensa, o lote continua sendo criado como `pendente`. Agora o teste devolve a suspensão dentro de um `try/finally`, em `apps/api/src/atividade/prova-no-papel/discursiva-no-papel.int.test.ts:297-311`, e não deixa a escola suspensa se falhar no meio.
Supervisão do tutor: ok. O diff não toca o tutor.
Autonomia declarada e visível: sim. O diff não toca a governança.

O que a rodada muda na regra 70 deixa a D55 e a D83 mais protegidas:
- `tools/guardas/discursiva-fora-da-ia.ts:318-325` (`violacoesDaIaNoPapel`): a pasta `apps/api/src/atividade/prova-no-papel/` continua liberada para alcançar `correcao_discursiva`, mas só sem IA. Um arquivo dessa pasta que importa a IA é acusado na linha do `import`, com ou sem a tabela. Isso vale tanto para um nome que o barril `@educa/core` exporta de `./ia/` quanto para um caminho com `ia/`. Os testes ficam em `tools/guardas/discursiva-fora-da-ia.test.ts:119-130`, e as mutações registradas na tarefa provam cada cláusula.
- Hoje nenhum arquivo de produção da pasta importa nome da IA. Os imports de `@educa/core` ali são só de infraestrutura: `DomainException`, `Database`, `RequirePermissao`, semáforo, logger, auditoria.
- `apps/api/src/atividade/prova-no-papel/discursivas-do-papel.service.ts:39-57`: a leitura passou para dentro de uma transação. O conteúdo devolvido é o mesmo (questão e lançamento do professor) e nenhum campo de IA aparece.
- `apps/api/src/atividade/discursiva/correcao-discursiva.service.ts:181`: só ganhou um comentário. A correção cega se comporta igual.

Bloqueantes: nenhum.

Recomendações:
- `tools/guardas/discursiva-fora-da-ia.ts:303-310`: `importacaoDaIa` só olha `ImportDeclaration`. Na pasta do papel, passam sem acusação `export { x } from '@educa/core'` com um nome da IA, `await import('../../ia/...')` e `import x = require(...)`. Uma de duas: estender a busca a `ExportDeclaration` e a `import()` dinâmico, ou escrever essas formas no "limite declarado" do cabeçalho da guarda, como já está escrito para o apelido.
- `docs/guia-do-desenvolvedor.md:431`: a linha da guarda poderia citar o caso de teste do papel (`discursiva-fora-da-ia.test.ts`, "a exceção do papel é só a pasta dele"). Assim quem ler sabe onde fica a prova da cláusula da D83.

## infra-guardian · 2ª rodada · APROVADO · 2026-12-13 06:44:20 · `tasks/prd-assistente-e-papel-na-discursiva/7_task.md`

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

Esta rodada auditou o diff `dddf69d7..82e27dd6`. A rodada 1 não exigiu nenhuma correção. As mudanças sob a ótica de carga:

- `apps/api/src/atividade/prova-no-papel/discursivas-do-papel.service.ts:38-57`: o `read` agora roda dentro de `banco.transaction`. Continua só lendo, não trava nada e faz as mesmas quatro leituras por chave, com o escopo vindo do repository. A conexão fica presa pelo tempo dessas quatro leituras, o que não pesa às 10h.
- `apps/api/src/atividade/discursiva/correcao-discursiva.service.ts:181`: entrou só um comentário, o comportamento não mudou.
- `apps/api/src/atividade/prova-no-papel/discursiva-no-papel.int.test.ts:297-311`: o `try/finally` sempre devolve a suspensão da função ao estado normal, então uma falha nesse teste não contamina os testes seguintes.
- `tools/guardas/discursiva-fora-da-ia.ts` e o teste dele: a guarda roda só no build e não toca o caminho quente. A pasta da prova no papel agora reprova o arquivo que importa a IA, e os blocos de mutação novos cobrem cada cláusula.

Recomendações:
- `apps/api/src/atividade/prova-no-papel/discursivas-do-papel.service.ts:39`: no isolamento padrão do Postgres (`READ COMMITTED`), cada leitura tira o próprio retrato do banco, então a transação nova não impede que uma reabertura no meio mostre estados de instantes diferentes. Isso só afeta a tela e some na próxima leitura, por isso não bloqueia. A recomendação da rodada 1 era seguir o mesmo jeito do `read` da prova online, e a mudança faz isso. Se a coerência passar a importar, a transação precisa de `isolationLevel: 'repeatable read'`.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-13 06:44:28 · `tasks/prd-assistente-e-papel-na-discursiva/7_task.md`

VEREDITO: APROVADO

Escopo: respeitado. O diff desde a 1ª rodada só aplica recomendações da própria 7.0: a guarda passa a barrar a IA na pasta do papel, o `read` entra numa transação, o teste de suspensão ganha `try/finally` e um comentário foi acrescentado no `corrigir`. Nada da 8.0 nem da 12.0 entrou.

Aderência à Tech Spec: ok. A Tech Spec (linha 17) e o `cenarios.md` §4 pedem `prova-no-papel/` entre os permitidos da guarda, e isso continua assim. O que mudou é uma restrição a mais: um arquivo dessa pasta que importa a IA agora é acusado. Isso aplica a D83 e não diverge da arquitetura. A linha da guarda no `docs/guia-do-desenvolvedor.md` foi atualizada.

Portão local: carimbo válido ("portão local válido para o código atual (typecheck, lint, segredo, dependencias, unidade, alvo)").

Bloqueantes: nenhum.

Recomendações:
1. A transação nova não entrega a coerência que a recomendação do `infra-guardian` pedia. Está em `apps/api/src/atividade/prova-no-papel/discursivas-do-papel.service.ts:40`. Sem `isolationLevel`, o Postgres roda em READ COMMITTED, e aí cada comando enxerga o que já estava confirmado quando ele começou. Um `reabrir` que termine entre `aplicacao` e `correcoesDoAluno` continua aparecendo pela metade. Há duas saídas:
   - se a coerência importa, use `isolationLevel: 'repeatable read'` (com `accessMode: 'read only'`);
   - se não importa, volte às leituras soltas, que não prendem uma conexão à toa.
2. A restrição nova da guarda (arquivo de `prova-no-papel/` que importa a IA é acusado) está escrita só no `7_task.md`, no comentário da guarda e no guia. Vale uma linha no `tasks/prd-assistente-e-papel-na-discursiva/cenarios.md` §4 (linha 127), para o cenário dizer o que o teste já prova.
3. A regex de módulo de IA em `tools/guardas/discursiva-fora-da-ia.ts`, `importacaoDaIa` (`/(?:^|\/)ia\//`), casa com qualquer segmento `ia/` no caminho importado. Agora ela vale para a pasta do papel inteira, e um módulo futuro com pasta chamada `ia/` por outro motivo seria acusado sem ser IA. Não há esse caso hoje. Fica para quando aparecer.

## test-engineer · 2ª rodada · APROVADO · 2026-12-13 06:44:37 · `tasks/prd-assistente-e-papel-na-discursiva/7_task.md`

VEREDITO: APROVADO

**Cenários exigidos** (desta rodada, só o que mudou desde a r1):
- A exceção da pasta `prova-no-papel/` não deixa nenhum arquivo dela importar a IA (D83). Os casos são o nome da IA vindo pelo barril `@educa/core`, o módulo `ia/` por caminho relativo, o arquivo que importa a IA sem tocar na tabela, o arquivo que toca a tabela sem a IA, e o teste da pasta, que pode importar a IA.
- A refatoração de `importaAIa` em `importacaoDaIa` não pode mudar o que a guarda acusa nos processadores do worker.
- O `GET` das discursivas do papel passou a rodar numa transação, e o lançamento tem que continuar com o mesmo comportamento.
- O teste da suspensão tem que devolver a escola ao estado normal mesmo quando falha (agora com `try/finally`).

**Cobertos:**
- `tools/guardas/discursiva-fora-da-ia.test.ts:121-130`:
  - os dois `it.each` provam que o arquivo da pasta é acusado mesmo sem a tabela, na linha do `import`;
  - o caso da linha 128 prova que o arquivo que só usa a tabela passa, e que o `x.int.test.ts` da pasta pode importar a IA.
- Os 7 blocos de mutação novos cobrem cada cláusula nova da guarda. Conferi cada um contra o teste que ele cita:
  - o recorte do caminho do worker, conferido pelo caso "fora de apps/worker/src/processors/" (linha 164);
  - o `ehTeste` do worker, pela segunda asserção da linha 161;
  - o `return false`, pelo caso da linha 152;
  - o recorte do caminho do papel, pelo "processador de IA limpo", que passaria a ser acusado (linha 160);
  - o `ehTeste` do papel, pelo `x.int.test.ts` (linha 129);
  - o `importacao === undefined`: sem ele, o código lança erro numa cláusula que o cenário de fato alcança;
  - a junção em `violacoesDaDiscursiva`, nos dois sentidos, pelas linhas 125 e 101.
- Os blocos antigos do `discursivas-do-papel.service.ts` foram reindentados conforme a transação nova.
- A transação do `read` não traz cláusula nova.
- O comentário em `correcao-discursiva.service.ts:181` não é código.
- Rodei `npx vitest run tools/guardas/discursiva-fora-da-ia.test.ts`: 93 de 93 passaram.
- Rodei `npx vitest run --project integracao apps/api/src/atividade/prova-no-papel/discursiva-no-papel.int.test.ts`: 12 de 12 passaram.
- O "--faltando" do documento está explicado: o caso de `conversa_e_ferramentas` suspensa fica sem bloco, com o motivo escrito.
- Não há `.skip`, teste comentado nem chamada a provedor de IA.

**Bloqueantes:** nenhum.

**Recomendações:**
- Em `tasks/prd-assistente-e-papel-na-discursiva/7_task.md:56`, a linha "§4 a guarda" da tabela de testes ainda não cita pelo nome os testes novos da regra da pasta sem IA. Eles só aparecem nos blocos de mutação. São estes dois:
  - `discursiva-fora-da-ia.test.ts › na pasta do papel, %s é acusado, mesmo sem tabela`
  - `…› na pasta do papel, o que não é da IA passa`
- O nome de teste citado em dois blocos de mutação ("é acusado, mesmo sem tabela") também casa, como subcadeia, com os títulos de outros casos. Vale citar o título completo do `it.each`, para não depender de o casamento por trecho apontar o caso certo.
