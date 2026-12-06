# Achados das revisões — `tasks/prd-discursiva-e-redacao/2_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-05 21:28:42 · `tasks/prd-discursiva-e-redacao/2_task.md`

VEREDITO: APROVADO

**Tabelas verificadas:**
- `artefato`: nenhuma tabela nova nesta tarefa. A tabela já tem `escolaId`, `anoLetivoId` e id UUID. A coluna `execucao_id` já aceitava nulo. O índice único `(escola_id, execucao_id)` é parcial e vale só onde a execução existe. Em `packages/core/src/db/schema/artefato.ts` só mudaram comentários.

**Queries verificadas:**
- `TurmaDoProfessorRepository.turmaComDisciplina`, que agora também lê `componente`. Escola vem de `requireEscolaId`, ano de `requireAnoEmCurso`, e o vínculo é confirmado na turma e na disciplina. A disciplina é juntada pela escola da turma.
- `ArtefatoRepository.#lidos`, com a nova junção `artefatoDeOrigem` amarrada a escola, ano e id. Usada por `porId`, `porIdTravado` e `list`.
- `ArtefatoRepository`:
  - `lockParaTrocar` aplica `#noAlcance` e exige o dono (`criadoPor`).
  - `hasAplicacaoOuVersao` filtra por escola e ano da sessão.
  - `saveConteudo` filtra por escola e ano da sessão.
  - `create` grava escola, ano e autor tirados da sessão; o `execucaoId` agora é opcional.
- `SecoesRepository.recorteDoArtefato` filtra por escola, ano, dono e vínculo.
- `AdaptarAtividadeCommand`: `concluirSemModelo` e `#origemTravada` passam por `porIdTravado`, com o mesmo escopo.
- `POST /v1/artefatos/a-mao` e `PUT /v1/artefatos/:id/discursivas`:
  - Nenhum `escolaId`, `anoLetivoId` ou `usuarioId` vem do corpo ou da query (`packages/shared/src/atividade/discursiva.ts`).
  - `turmaId` e `disciplinaId` são UUID e passam pela checagem de vínculo antes de qualquer gravação.
  - O `:id` passa por `IdPipe`; id fora do formato responde 404.
- Matriz: as duas ações novas são `turma_vinculada` só para o professor e `nunca` para os outros papéis, rede incluída.
- `@Unscoped()`: nenhum novo.

**Teste de isolamento:** presente e efetivo.
- Arquivo: `apps/api/src/artefato/discursiva-a-mao.int.test.ts`, bloco `isolamento`.
- Cobre outra escola, a turma daqui com a disciplina da outra escola, ano anterior, escola sem ano letivo em curso, vínculo encerrado, pendente ou contestado, outra disciplina, o colega da mesma turma, coordenação e aluno.
- Cada caso confere que a resposta é igual à do id inexistente, sem o `requisicaoId`, e que o banco não mudou.
- Se o escopo (`#noAlcance`, ou a checagem de escola e vínculo em `turmaComDisciplina`) for tirado, o teste quebra.
- Rodei o bloco aqui: 6 de 6 passaram.

**Bloqueantes:** nenhum.

**Recomendações:**
1. Algumas cláusulas de escopo têm outra cláusula que faz o mesmo papel, então nenhum teste prova cada uma isoladamente:
   - O `eq(artefato.criadoPor, …)` de `lockParaTrocar` (`apps/api/src/artefato/artefato.repository.ts:133`) é repetido em `recorteDoArtefato`.
   - O `eq(disciplina.escolaId, turma.escolaId)` de `turmaComDisciplina` (`apps/api/src/assistente/turma-do-professor.repository.ts:116`) é coberto pela checagem do vínculo.

   Tirar só uma delas não deixa teste vermelho. A proteção dupla é aceitável. Vale escrever isso no plano, como já foi feito para a junção `artefatoDeOrigem`, ou cobrir com teste de unidade do repository.
2. A ordem no `PUT` é `NAO_ENCONTRADO`, depois `ENTRADA_INVALIDA`, depois `CONFLITO`, e o `CONFLITO` só sai depois que a trava confirma o dono. Hoje isso não vaza nada. Vale um comentário em `escreverDiscursivas` (`apps/api/src/artefato/artefato.service.ts`) dizendo que nenhuma checagem pode subir para antes de `lockParaTrocar`.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-05 21:29:14 · `tasks/prd-discursiva-e-redacao/2_task.md`

VEREDITO: APROVADO

A tarefa 2.0 não cria dado novo de aluno, não muda o que vai ao modelo para pior e não abre caminho para quem não deve alcançar. Não encontrei bloqueante; ficam três recomendações para tarefas seguintes.

Campos pessoais tocados:
- Professor: o artefato escrito à mão (`titulo`, `conteudo` com enunciado e rubrica) e `criado_por`. Isso já está na linha "Autoria de artefato" de `docs/lgpd.md:106`, que inclusive avisa que título e conteúdo são texto livre e podem trazer nome.
- `escritoAMao` é um booleano calculado na leitura, sem coluna nova.
- Aluno, só nos contratos (nenhuma rota desta tarefa grava ou lê): texto da resposta, níveis e devolutiva (`packages/shared/src/atividade/discursiva.ts`), já mapeados em `docs/lgpd.md:48` e `:50` pela 1.0.
- Professor, só nos contratos: `corrigidasPor[]` (ids) em `discursivasApresentadasSchema` (`packages/shared/src/atividade/correcao.ts`).

Fora da tabela de dados do docs/lgpd.md: nenhum campo gravado por esta tarefa. `corrigidasPor[]` no registro da validação existe só como contrato; quem grava é a 8.0 (recomendação 1).

Autorização por objeto: ok.
- `POST /v1/artefatos/a-mao` passa por `TurmaDoProfessorRepository.turmaComDisciplina`: escola e ano da sessão, vínculo confirmado na turma e na disciplina.
- `PUT /v1/artefatos/:id/discursivas` passa por `lockParaTrocar`: só o dono, dentro do alcance, com `for update`, e depois `recorteDoArtefato`.
- Fiz o teste de trocar o id: outra escola, ano anterior, escola sem ano em curso, sem vínculo, outra disciplina, vínculo encerrado, pendente ou contestado, colega da mesma turma, coordenação, aluno e id fora do formato. Todos dão o mesmo 404, com o corpo comparado ao do id inexistente e o banco igual antes e depois (`apps/api/src/artefato/discursiva-a-mao.int.test.ts:389-477`).
- Na matriz, as ações novas ficam `nunca` para rede, coordenação e aluno.

Exposição:
- O DTO é explícito: `resumido` ganha só o booleano, e `artefatoResumidoSchema` é estrito.
- As duas rotas respondem com `no-store`.
- Os erros novos têm código e frase fixa, sem eco do que foi enviado.

Logs: limpos.
- Nenhum log novo.
- O teste usa sentinelas sintéticas no enunciado, na rubrica e no título. Ele confirma que o log está sendo capturado (a recusa aparece, só com o código) e que nenhuma sentinela entra (`discursiva-a-mao.int.test.ts:479-494`).

Auditoria: nenhuma nova, e nenhuma era exigida.
- Escrever o próprio artefato não está entre os casos da regra 20, item 10.
- O teste conta as linhas de auditoria e confirma que não mudam.
- A aprovação da versão adaptada continua passando pela entrega pendente.

Envio externo: diminuiu.
- A adaptação manda ao modelo só as objetivas, montadas campo a campo (`apps/api/src/artefato/adaptacao.command.ts:45`).
- `adaptacaoInputSchema` e `esquemaDeSaida` agora usam `conteudoDeAtividadeDoModeloSchema`, que não tem onde pôr discursiva.
- A atividade sem objetiva não chama o modelo (`semModelo`, sem linha em `consumo_ia`), mas a execução continua registrada pelo mecanismo que já existia (`apps/api/src/ia/execucao-command.ts:100-104`).
- O teste confirma que nada das discursivas chega ao provedor falso (`discursiva-a-mao.int.test.ts:248-265`).
- A escrita à mão não chama modelo nenhum.

Seed/fixture: sintético ("Sentinela sintética…", "Tema sintético da redação", ids sorteados).

Pergunta de fechamento: o código responde. Esta tarefa não guarda nada novo sobre aluno. O artefato à mão é do professor e já está coberto pela linha de autoria e pela troca de nome na eliminação. O que vai ao provedor encolheu, e continua registrado em `ExecucaoAgente`.

Bloqueantes: nenhum.

Recomendações:
1. Na tarefa 8.0, quando `apresentado.discursivas.corrigidasPor` passar a ser gravado, acrescentar os ids de professor em `validacao_do_lote` à linha "Registro da validação humana de correção" (`docs/lgpd.md:103`). Hoje ela lista só os ids dos alunos dos destaques e as contagens.
2. Na tarefa 9.0, deixar claro em `docs/lgpd.md:50` que, em `meu-diagnostico`, o aluno vê o nome de quem corrigiu a discursiva (`discursivaDoDiagnosticoSchema.correcao.corrigidaPor.nome`). O PRD (RF17, "assinados pelo professor") pede isso, mas é o contrário do gabarito corrigido ("um professor da escola", `docs/lgpd.md:102`) e do arquivo do titular (sem o autor, D85). Sem uma frase explícita, o próximo auditor vai ler isso como divergência.
3. `respostaParaCorrigirSchema.aluno` (id e nome) é opcional só no contrato. A regra de mandá-lo apenas fora da correção cega, ou depois de revelado, fica com a 6.0 ou a 7.0, que precisam de teste próprio com a mutação "sempre mandar o aluno".

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-05 21:29:15 · `tasks/prd-discursiva-e-redacao/2_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta tarefa. Não há `Nota` nesta fatia (D46), e nenhum dos arquivos alterados grava nota, conceito ou pontuação. Todos com autor humano? sim (não há caminho novo).

Decisão autônoma sobre aluno: ausente.

Aprovação registrada: ok.
- Os dois jeitos de adaptar nascem com a entrega `pendente`, na mesma transação da versão (`adaptacao.command.ts:207-210`, `#saveVersao`). O primeiro é a atividade mista, que passa pelo modelo. O segundo é a atividade sem objetiva, que vira versão sem chamar o modelo (`concluirSemModelo`).
- `aplicar` continua recusando a versão não aprovada com `VERSAO_ADAPTADA_NAO_APROVADA`. O teste prova isso nos dois casos (`discursiva-a-mao.int.test.ts:281-295`).
- O artefato escrito à mão aplica sem entrega. Isso está certo: nenhum modelo produziu nada nele, então a regra 70 item 3 não o alcança.
- A exceção do tutor (D47) não aparece em nenhum outro agente.

Supervisão do tutor: ok. O tutor não foi tocado.

Autonomia declarada e visível: sim. A função `adaptacao` e o nível dela não mudaram.

Pontos conferidos da D55 e do item 2a:
- **Nada da discursiva chega ao modelo.** A entrada da adaptação é montada campo a campo, só com as objetivas (`adaptacao.command.ts:45-46`). Na entrada e na saída do modelo, o esquema `conteudoDeAtividadeDoModeloSchema` não tem onde pôr discursiva (`conteudo.ts:281`). Isso vale para a adaptação e para a geração (`adaptar-atividade.ts:40,59`, `gerar-atividade-objetiva.ts:237`).
- **Há teste para isso.** Em `tarefas.test.ts:121-146`, o esquema recusa discursiva na entrada e na saída. Em `discursiva-a-mao.int.test.ts:248-265`, o adaptador falso não recebe o enunciado, a rubrica nem a chave `"discursivas"`.
- **Os contratos novos de correção vêm só do professor.** Em `packages/shared/src/atividade/discursiva.ts:73-134`, `niveis` e `devolutiva` são escritos por ele, e nenhum campo de modelo propõe nível, nota ou devolutiva. O diagnóstico do aluno não traz total, soma, média nem percentual. No lote, as discursivas entram só como contagem, guardando quem corrigiu pelo id (`correcao.ts:379-396`).
- **A coordenação e a rede ficam de fora.** Elas não alcançam `ler_discursivas` nem `corrigir_discursiva`, e o `matriz.test.ts` prova isso.
- **O rótulo de IA confere com a origem.** `escritoAMao` é calculado de `execucao_id` (`artefato.repository.ts:317`). A FK `artefato_execucao_do_ano_da_escola_fk` é `no action` (`0023_mvp_restricoes.sql:41`), e nenhum código anula essa coluna. Por isso, nenhum artefato gerado por IA pode aparecer como escrito à mão.
- **A escrita não vai para log nem auditoria.** Não entram enunciado, rubrica nem título, e o teste prova isso (`discursiva-a-mao.int.test.ts:479`).

Bloqueantes: nenhum.

Recomendações:
1. **Garantir no banco o que o rótulo supõe.** O sinal "escrito à mão" depende de `execucao_id` ser nulo, e hoje só a disciplina dos chamadores de `create` garante isso, porque o `execucaoId` virou opcional em `artefato.repository.ts:301`. Um check no banco tornaria isso estrutural: `execucao_id is null` só com `origem_id is null` e `jsonb_array_length(conteudo->'questoes') = 0`. Assim, um caminho futuro que grave saída de modelo sem execução não perderia o rótulo de IA (regra 70, item 4a).
2. **Na auditoria, mostrar que a versão sem objetiva não passou por modelo.** Ela nasce de uma execução da função `adaptacao`, embora nenhum modelo tenha rodado. A consulta "o que a IA gerou" vai listar como da IA uma cópia do texto do professor. É conservador, mas convém que a auditoria e a fila de entregas mostrem "sem chamada ao modelo".
3. **Para a tarefa 11.0 (a tela):** na atividade gerada com discursiva acrescentada à mão, `escritoAMao: false` põe o selo de IA na atividade inteira. Vale a tela marcar item a item, para o professor ver que as discursivas são dele.

Arquivos principais lidos:
- apps/api/src/artefato/adaptacao.command.ts
- apps/api/src/artefato/artefato.service.ts
- apps/api/src/artefato/artefato.repository.ts
- packages/shared/src/assistente/conteudo.ts
- packages/shared/src/atividade/discursiva.ts
- apps/api/src/artefato/discursiva-a-mao.int.test.ts

## revisor-geral · 1ª rodada · APROVADO · 2026-12-05 21:29:44 · `tasks/prd-discursiva-e-redacao/2_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum

**Como cheguei ao veredito:**
- **Escopo.** As subtarefas 2.1 a 2.5 estão feitas. Algumas mudanças caem fora dos arquivos previstos, e todas são consequência direta de abrir o `conteudoDeAtividadeSchema` (`questoes` com mínimo 0 e `discursivas`):
  - a saída de `gerar-atividade-objetiva.ts` e a entrada e a saída de `adaptar-atividade.ts` passaram a usar `conteudoDeAtividadeDoModeloSchema`;
  - o `componente` entrou em `turma-do-professor.repository.ts`;
  - a exceção de 1 MB entrou em `configure-app.ts`;
  - os status dos erros novos entraram em `domain.exception.ts`.

  Sem a troca de esquema nas tarefas de IA, o modelo passaria a poder devolver discursiva, o que fere a D55. Nada adianta o PDF (3.0), o `MODO_INVALIDO` no aplicar (4.0) nem as rotas de 5.0 a 9.0.
- **Divergências.** As três da 2.0 estão no `techspec.md` (§3, §4 e §5.1) e no `cenarios.md`: o gênero obrigatório na redação, o corpo de 1 MB nas duas rotas e a versão adaptada sem modelo. A da adaptação também está em `docs/aia/adaptacao.md`.
- **O caminho sem modelo** usa o mecanismo que já existe (`Preparado.semModelo` e `concluirSemModelo` em `execucao-command.ts`). Ele relê a origem sob a trava e cria a entrega pendente na mesma transação. O teste prova que nenhuma entrada vai ao adaptador e que não nasce linha de consumo.

**Recomendações:**
1. `packages/shared/src/assistente/artefato.ts:57`: `escritoAMao` é opcional no contrato, mas a §4 diz que o artefato sempre o responde. Torná-lo obrigatório evita que a tela (11.0) e o PDF (3.0) leiam `undefined` como "gerado por IA" e mostrem o selo de IA no que o professor escreveu.
2. `packages/shared/src/assistente/conteudo.ts:75` e `:96`: o teto do enunciado usa `.length` (UTF-16), enquanto a tarefa declara a contagem por pontos de código (`countCaracteres`). O erro vai para o lado seguro (um emoji conta 2), mas as duas contagens no mesmo contrato confundem quem ler. Dá para usar `countCaracteres` ou explicar a escolha no texto da §3.
3. `packages/shared/src/assistente/conversa.ts:158`: `MAXIMO_DE_QUESTOES_POR_ATIVIDADE` virou outro nome de `MAXIMO_DE_ITENS_NA_ATIVIDADE`, e o código novo usa os dois (`prova.ts` e `correcao.ts` um, `discursiva.ts` o outro). Vale escolher um só ou marcar o antigo como obsoleto.
4. `packages/shared/src/atividade/atividade-aplicada.ts:198-199`: o `POST /v1/atividades-aplicadas` já aceita `mostrarRubrica` e `correcaoCega` e os descarta até a 4.0. Isso é aceitável entre tarefas, mas vale uma linha no `estado.md` para a 4.0 não esquecer de gravá-los.
5. Até a 4.0 e a 3.0, a atividade escrita à mão pode ser aplicada no papel (falta o `MODO_INVALIDO`) e exportada em PDF sem o tratamento de discursiva. Nada disso vai a produção antes do fechamento da spec, mas convém que a validação da 4.0 e da 3.0 teste esses dois caminhos com um artefato sem objetiva.

Arquivos relevantes:
- apps/api/src/artefato/artefato.service.ts
- apps/api/src/artefato/adaptacao.command.ts
- packages/shared/src/assistente/conteudo.ts
- packages/shared/src/assistente/artefato.ts
- packages/shared/src/atividade/discursiva.ts
- apps/api/src/artefato/discursiva-a-mao.int.test.ts

## infra-guardian · 1ª rodada · REPROVADO · 2026-12-05 21:30:08 · `tasks/prd-discursiva-e-redacao/2_task.md`

VEREDITO: REPROVADO
Caminho quente tocado: IA (adaptação sem modelo pela fila de execução); as rotas novas são do professor e ficam fora do pico das 10h
Rate limit: ok (passam pela guarda global por `sub` e `esc` do token, `apps/api/src/app.module.ts:186`; nada é limitado só por IP)
Fila e prioridade: ok (a adaptação sem objetiva continua na fila da execução e conclui por `concluirSemModelo`, sem consumo; nada demorado no request)
Concorrência: corrida em `apps/api/src/artefato/artefato.service.ts:238` (`POST /v1/artefatos/a-mao`)
Índice e paginação: ok (a junção nova com `artefato_de_origem` busca pela chave `(escola_id, ano_letivo_id, id)`, uma linha por artefato, e não depende da estimativa do planejador; a lista continua paginada)
Degradação de IA: não se aplica (o modelo recebe só as objetivas pelo mesmo gateway e limitador de antes; sem objetiva, o modelo não é chamado)
Migration: não se aplica (a tarefa não tem migration; `execucao_id` já era anulável)
Métrica e alerta: ok (nenhum alerta novo; as rotas novas ficam fora do caminho quente)

Bloqueantes:
- `apps/api/src/artefato/artefato.service.ts:238-245`, `packages/shared/src/atividade/discursiva.ts:19`, `apps/api/src/artefato/artefato.repository.ts:276`.
  - **O que está errado:** o `POST /v1/artefatos/a-mao` não tem chave de idempotência, restrição única nem trava. Um clique duplo, ou o professor clicando de novo enquanto a rede da escola demora, grava dois artefatos iguais. O módulo não tem rota para apagar artefato, então a cópia fica na lista do professor e pode ser aplicada ou editada sem ele perceber qual é qual. Isso viola a regra 80, item 7, e foge do padrão que a casa já usa em toda criação de conteúdo: `chaveEnvio` em ferramenta, adaptação, conversa, Tutor e Analista, e `on conflict` na contestação e na extensão. Nenhum teste cobre o clique duplo nessa rota.
  - **Correção exigida:**
    - Pôr `chaveEnvio: idempotencyKeySchema` no `escreverArtefatoRequestSchema`.
    - Fazer uma migration só de expansão em `artefato`: coluna `chave_envio uuid` anulável e índice único parcial `(escola_id, chave_envio) where chave_envio is not null`.
    - No `create` da escrita à mão, usar `on conflict do nothing`. O reenvio da mesma chave pela mesma pessoa devolve o artefato já gravado; a chave de outra pessoa responde como o inexistente.
    - Escrever o teste de integração "clique duplo: dois `POST a-mao` com a mesma chave em `Promise.all` gravam um artefato e respondem o mesmo id". O teste precisa ficar vermelho se o `on conflict` for tirado.
    - Atualizar a §4 do `techspec.md` e a §3 do `cenarios.md`.

Recomendações:
- `apps/api/src/artefato/artefato.service.ts:139-142`: `discursivasDoRecorte` faz até 20 consultas à BNCC, uma depois da outra. No `PUT`, isso acontece com o artefato travado (`for update`), o que deixa o `aplicar` e a conclusão da adaptação esperando esse tempo. Vale ler as habilidades numa consulta só (`inArray` dos códigos) antes de pegar a trava, ou logo depois dela.
- `apps/api/src/configure-app.ts:398`: as duas rotas novas leem até 1 MB antes da autenticação, como a planilha. Vale registrar no `docs/infra.md`, seção 3.5, quantas rotas já têm esse teto, para a conta do pior caso de memória por instância.

## llm-integrator · 1ª rodada · APROVADO · 2026-12-05 21:30:54 · `tasks/prd-discursiva-e-redacao/2_task.md`

VEREDITO: APROVADO

**Perfis usados:** a tarefa não cria chamada de modelo nem muda perfil. `adaptar_atividade` e `gerar_atividade_objetiva` seguem em `padrao`. Escrever à mão não usa modelo, e adaptar uma atividade sem objetiva também não.

**Custo estimado por professor/mês:** R$ 0,00 incremental.
- **Escrever ou editar discursivas:** zero chamadas.
- **Adaptar só discursivas ou redação:** zero chamadas e nenhuma linha em `consumo_ia`.
- **Adaptar atividade mista:** a mesma chamada única em `padrao` de antes, só com as objetivas. A discursiva não aumenta a entrada nem a saída, e os tetos de 22.900 e 6.000 tokens seguem válidos.

**Prompt versionado:** sim. `packages/core/src/ia/prompts/adaptar-atividade.ts`, versão `2026-10-04.2`, sem mudança, porque o que vai ao modelo tem a mesma forma de antes.

**Validação de schema:** sim.
- A entrada e a saída das duas tarefas usam `conteudoDeAtividadeDoModeloSchema`, estrito e sem lugar para discursiva ou rubrica.
- O gateway valida a saída em `packages/core/src/ia/llm-gateway.ts:206`.
- O `concluir` da adaptação valida de novo.

**Aprovação humana no caminho:** sim. A versão adaptada nasce com a entrega `pendente`, também sem modelo, e aplicar sem aprovação é recusado. O original escrito à mão é de autoria do professor e aplica sem entrega.

**Bloqueantes:** nenhum.

O que conferi:
- Nenhum SDK de provedor aparece no que mudou.
- A discursiva não chega ao modelo: `preparar` monta a entrada campo a campo, e a versão copia as discursivas do artefato relido sob `for update`.
- O Tutor lê só `questoes`, então um número de discursiva não vira questão para ele.
- O caminho sem modelo passa pela suspensão da função no agendador e no processador, e a conclusão é condicional na mesma transação.
- O teste usa o adaptador falso.
- Rodei `tarefas.test.ts`, `discursiva.test.ts` e `conferencia.test.ts`: 127 casos passaram. Não rodei a integração nem as mutações.

**Recomendações:**

1. **A versão feita sem modelo ainda seria apresentada como obra da IA.**
   - Em `apps/web/src/areas/professor/artefatos/entregas.ts`, a linha 49 diz "Preparei ..." e a linha 127 diz "Feita por: Assistente de ensino, com IA".
   - Isso contraria o §7b(d). Não achei tarefa que cubra o caso: a 11.0 trata o `Artefato.tsx`, a 14.0 muda a fala para contar discursivas, e a 10.0 trata só o lote de `total = 0`.
   - Registrar na 14.0 ou na 11.0, com linha no `cenarios.md`. Decidir na 10.0 se governança e dossiê contam essa entrega como gerada por IA (ver `apps/api/src/governanca/analista.repository.ts:130`).
   - Como os contratos se concentram na 2.0, vale avaliar já se `entregaSchema` precisa de `escritoAMao`.

2. **A segunda conferência da geração ficou mais larga.** `apps/api/src/artefato/ferramentas.command.ts:50` usa `conteudoDoArtefatoSchema`, que agora aceita discursivas e zero objetivas. O gateway continua recusando. Para atividade, usar `conteudoDeAtividadeDoModeloSchema` também ali, como no `concluir` da adaptação (D55).

3. **Custo estimado de chamada que não existiu.** Se a adaptação sem modelo for interrompida em `rodando`, a reentrega (`apps/api/src/ia/execucao.processor.ts:214`) ou a varredura (`apps/api/src/ia/varredura-de-execucoes.ts:107`) grava consumo estimado. A janela é curta; basta anotar ou tratar quando o caminho for tocado.

4. **Comentários desatualizados.** Em `apps/api/src/ia/execucao-command.ts`, o bloco de `semModelo` (até a linha 30) cita só a classificação, e a linha 57 fala em "conclusão sem efeito". Agora esse caminho cria a versão e a entrega.

5. **Tipos de adaptação que mudam texto não alcançam a discursiva.** `linguagem_direta`, `enunciado_simplificado` e `leitura_de_apoio` ficam registrados, mas o texto é copiado igual, e a versão não se edita (`CONFLITO`). Numa atividade só de discursivas, muda apenas o título e o registro da adaptação. A tela (11.0) deve dizer isso antes de o professor aprovar, e vale confirmar com o produto.

## test-engineer · 1ª rodada · APROVADO · 2026-12-05 21:31:44 · `tasks/prd-discursiva-e-redacao/2_task.md`

VEREDITO: APROVADO

**Cenários exigidos (tarefa 2.0)**
- **Caminho feliz:** discursivas à mão viram atividade sem objetiva, sem execução e sem entrega; uma redação sozinha também; a edição troca a lista inteira antes de aplicar; discursivas acrescentadas e tiradas numa atividade gerada.
- **Bordas:**
  - 21 itens somados, ou nenhum;
  - limite de 1.500/1.501 e de 5.000/5.001 caracteres;
  - um emoji conta 1, e o acento escrito à parte conta 2;
  - redação junto de objetiva ou de outro item;
  - texto motivador numa discursiva comum;
  - redação sem gênero;
  - habilidade fora do recorte;
  - 15 objetivas mais 6 discursivas;
  - lista vazia numa atividade sem objetiva;
  - plano de aula;
  - corpo acima de 100 KB nas duas rotas;
  - virada de ano (ano anterior e escola sem ano em curso).
- **Conformidade (D55):** a adaptação de uma atividade mista copia as discursivas sem mandá-las ao modelo; a atividade sem objetiva ganha a versão sem chamar o modelo e sem consumo; a saída do modelo com discursiva é recusada.
- **Permissão:** coordenação e aluno nas duas rotas; colega da mesma turma e disciplina; professora de Física da mesma turma; vínculo encerrado, pendente ou contestado; matriz.
- **Isolamento:** a escola B; a turma daqui com a disciplina da B; o ano anterior; sem ano em curso; id fora do formato. Em todos, o mesmo corpo de 404 e nada gravado.
- **Concorrência:** edição contra aplicar, nas duas ordens; edição contra a adaptação, nas duas ordens, também na atividade só de discursivas e com a parada antes e depois do insert.

**Cobertos**
- Todas as 18 linhas da tabela "Testes que provam a regra" têm teste com o nome citado, conferidas uma a uma, inclusive os itens juntados por ponto e vírgula nas linhas 66, 72 e 73.
- Rodei os testes e passaram:
  - `discursiva.test.ts`, `matriz.test.ts`, `tarefas.test.ts` e `configure-app.test.ts`: 139 casos;
  - `discursiva-a-mao.int.test.ts`: 26 casos.
- Rodei `mutacoes.ts --faltando`: sobram as 2 linhas que o documento já justifica (`artefato.service.ts:261` e `:263`), e as duas justificativas se sustentam:
  - `:261`: `lockParaTrocar`, na mesma transação, já exige o mesmo alcance;
  - `:263`: sem o `if`, o plano de aula cai no mesmo `ENTRADA_INVALIDA` do esquema estrito, antes do `CONFLITO`.
- Conferi a seção "Mutações" contra o `git diff`. Nenhuma cláusula nova fica sem bloco ou sem motivo escrito. Conferi pelo cenário de vários blocos se ficam vermelhos pelo motivo certo: `porIdTravado` trocado por `porId`, `lido.original`, as três variantes de `escritoAMao`, `execucaoId: null`, a regex sem âncora, e o `hasAplicacaoOuVersao` e o `origemId` tirados.
- As corridas são paralelas de verdade: gatilho de parada mais `esperarNaTrava` no `pg_stat_activity`. A janela de 500 ms do `situacaoDe`, com a máquina carregada, só erra para o lado de passar, e a prova real é o `esperarNaTrava`. O teste não depende de máquina folgada.
- Nenhum `.skip` nem teste comentado. A IA usa o adaptador falso, com um gravador de entradas por cima, e nenhum provedor pago.

**Bloqueantes:** nenhum.

**Recomendações**
1. **Clique duplo em `POST /v1/artefatos/a-mao`** (`apps/api/src/artefato/artefato.controller.ts:64`). Não há chave de idempotência nem rota de apagar, então dois cliques gravam dois artefatos iguais na biblioteca, e o professor não consegue tirar o repetido. A spec não pede nada aqui (a adaptação tem `chaveEnvio`, a escrita à mão não). Vale decidir, na validação, entre registrar como aceito e pôr uma `chaveEnvio` com teste de duas chamadas em paralelo.
2. **Decisão do acento escrito à parte.** A linha 61 da tabela diz que ele "conta como a §3 decide", mas a §3 da `techspec.md` não diz nada. A decisão (conta 2, o texto não é normalizado) só existe no teste e no comentário de `countCaracteres`. As tarefas 5.0 e 12.0 dependem dela, então ela deveria estar escrita na §3.
3. **"Os quatro erros novos têm frase própria"** (`packages/shared/src/assistente/discursiva.test.ts:225`). Comparar o tamanho do `Set` não prova que cada frase é um texto não vazio. Melhor afirmar, para cada código, uma string não vazia e diferente da frase genérica.
4. **Recorte por série.** A mutação `series: []` prova só que a série é passada. Um caso com uma habilidade do mesmo componente e de outra etapa (uma EF numa turma do Médio) provaria que é a série da turma.
5. **Opcional nesta tarefa, o §4 do `cenarios.md` cobre depois:** no teste da adaptação mista, afirmar também que a sentinela não aparece em `execucao_agente.entrada`, além da entrada que o modelo recebe.

Arquivos auditados:
- apps/api/src/artefato/discursiva-a-mao.int.test.ts
- packages/shared/src/assistente/discursiva.test.ts
- packages/core/src/ia/tasks/tarefas.test.ts
- packages/shared/src/permissao/matriz.test.ts
- apps/api/src/configure-app.test.ts
- tasks/prd-discursiva-e-redacao/2_task.md

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-05 22:12:19 · `tasks/prd-discursiva-e-redacao/2_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum mudou nesta rodada. O diff não toca `Nota`, `correcao`, `entrega` nem o lançamento de nota. Todos com autor humano? sim, sem mudança desde a rodada 1.
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok. A rodada 2 não acrescenta saída de IA. O `POST /v1/artefatos/a-mao` continua sem execução e sem modelo: o artefato é o texto do professor, e o autor (`criado_por`) vem da sessão em `apps/api/src/artefato/artefato.repository.ts`, no método `#linha`.
Supervisão do tutor: ok, o diff não toca o tutor.
Autonomia declarada e visível: sim, sem mudança (o diff não toca governança nem agentes).
Bloqueantes: nenhum

**O que a rodada 2 mudou e como fica pela regra 70:**
- **A chave contra o clique duplo** (`chaveEnvio`, migration `0076`, `createComChave` e `porChaveDeEnvio`): é idempotência do que o professor escreve. Não cria saída de IA nem autor que não seja pessoa. Quem reenvia a chave recebe só o próprio artefato, porque a busca exige `criadoPor = sessão`. A chave de um colega dá o mesmo 404 de um id que não existe, e o teste em `apps/api/src/artefato/discursiva-a-mao.int.test.ts` prova isso. A chave fica fora do arquivo do titular (`packages/shared/src/privacidade/classificacao.ts`) e não aparece na resposta.
- **As habilidades da BNCC lidas de uma vez** (`descricoesOficiaisDasHabilidades`): a descrição continua vindo da tabela da BNCC, nunca do cliente nem do modelo. O código de outra etapa agora tem teste (`DE_OUTRA_ETAPA` responde `ENTRADA_INVALIDA`).
- **Regra 2a e D55, mais coberta**: o teste da adaptação em `apps/api/src/artefato/discursiva-a-mao.int.test.ts` passou a conferir também a `execucao_agente.entrada`. O enunciado e a rubrica da discursiva não ficam guardados nela, só o id do artefato de origem. Isso soma ao teste que já existia sobre o que vai ao modelo.
- **O teto das listas de discursivas** em `packages/shared/src/atividade/prova.ts` passou a usar `MAXIMO_DE_ITENS_NA_ATIVIDADE`. O valor é o mesmo e muda só o nome, sem efeito de conformidade.
- `docs/regulacao.md` e a regra 70 não mudaram nesta rodada.

**Recomendações:**
- Hoje, a mesma chave reenviada pela mesma pessoa com outro título ou outro conteúdo responde o artefato antigo sem avisar. O teste mostra isso com "Outro título sintético". Não é problema de conformidade, mas vale levar ao `revisor-geral` e à tela (12.0). Duas saídas possíveis: a tela sorteia uma chave nova sempre que o conteúdo muda, ou o reenvio divergente responde `CONFLITO`.
- A tabela de revisões em `tasks/prd-discursiva-e-redacao/2_task.md` registra que o `infra-guardian` reprovou na rodada 1. Isso está fora do meu escopo, mas a tarefa só fecha depois da rodada nova dele.

## tenancy-guardian · 2ª rodada · APROVADO · 2026-12-05 22:12:21 · `tasks/prd-discursiva-e-redacao/2_task.md`

VEREDITO: APROVADO

Tabelas verificadas: `artefato`, com a coluna nova `chave_envio` (uuid, anulável) da migration `packages/core/drizzle/0076_chave_de_envio_do_artefato_a_mao.sql`. A tabela já tem `escola_id` e `ano_letivo_id`. O índice único parcial é `(escola_id, chave_envio)`, então a mesma chave em outra escola não colide e o conflito não revela nada entre escolas. A coluna está em `COLUNAS_FORA_DO_ARQUIVO` e, em `LEITURAS_DO_ARQUIVO`, aparece como `SEGREDO`. Os ids continuam UUID e nenhuma tabela foi criada.

Queries verificadas:
- `ArtefatoRepository.createComChave` (`apps/api/src/artefato/artefato.repository.ts:285`): `#linha` tira a escola, o ano e o autor do contexto. O `on conflict` usa o mesmo alvo do índice, que começa pela escola.
- `ArtefatoRepository.porChaveDeEnvio` (`artefato.repository.ts:295`): filtra por `#noAlcance()` (escola, ano em curso e vínculo confirmado na turma e na disciplina), pela chave e por `criadoPor` igual ao usuário da sessão.
- `ArtefatoService.escrever` (`apps/api/src/artefato/artefato.service.ts:256-260`): se a chave pertence a outra pessoa, responde `NAO_ENCONTRADO`. Depois disso, `read(id)` aplica o alcance de novo.
- `discursivasDoRecorte` e `descricoesOficiaisDasHabilidades`: leem a BNCC, que é tabela pública sem dono, e o recorte segue conferido antes da leitura.
- `escreverDiscursivas`: a ordem não mudou. A trava do dono vem antes de qualquer `ENTRADA_INVALIDA` ou `CONFLITO`.
- O corpo de `POST /v1/artefatos/a-mao` é um `strictObject` e recusa `escolaId` (o teste de contrato cobre). A resposta não traz `chaveEnvio`, porque `colunas` não a inclui.

Teste de isolamento: presente e efetivo. Está em `apps/api/src/artefato/discursiva-a-mao.int.test.ts`, no caso "a chave repetida pela mesma pessoa responde o já gravado...". Se o `eq(criadoPor)` sair de `porChaveDeEnvio`, o colega da mesma turma recebe 201 com o id do artefato alheio e o teste quebra. A resposta do colega é comparada com a do 404 de turma inexistente. A mesma chave em outra escola grava um artefato próprio, e o teste confere as 2 linhas. Os testes de isolamento da rodada 1 continuam valendo.

Bloqueantes: nenhum.

Recomendações:
- `artefato.repository.ts:299`: se `#noAlcance()` sair de `porChaveDeEnvio`, nenhum teste quebra. Isso está declarado nas mutações da tarefa, e `read(id)` repõe o alcance logo depois, então hoje não há vazamento. Mesmo assim, um teste em que o autor perde o vínculo na turma e reenvia a mesma chave travaria a cláusula diretamente, sem depender de `read(id)`.
- `artefato.service.ts:258`: a chave repetida com outra turma ou outra disciplina no corpo devolve o artefato já gravado e ignora o corpo novo. Não vaza, porque o resultado está no alcance e é do autor. Vale escrever na Tech Spec que o corpo do reenvio não é conferido contra o gravado.

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-05 22:12:21 · `tasks/prd-discursiva-e-redacao/2_task.md`

VEREDITO: APROVADO

A rodada 1 foi aprovada sem bloqueantes. Auditei o diff da rodada 2 (`.processo/ordens/2_task-r2.diff`) e o que ele afeta.

**Campos pessoais tocados:** nenhum campo pessoal novo. A única coluna nova é `artefato.chave_envio` (migration `0076`), um UUID que a tela sorteia só para impedir que o clique duplo grave dois artefatos. Não identifica ninguém.

**Fora da tabela de dados do `docs/lgpd.md`:** nada. A coluna está descrita na linha "Autoria de artefato e de aplicação" (`docs/lgpd.md:106`), que diz que ela nunca entra no arquivo do titular. O código faz o mesmo: ela aparece como `SEGREDO` em `packages/core/src/titular/leitura-do-titular.ts:472` e está em `COLUNAS_FORA_DO_ARQUIVO` (`packages/shared/src/privacidade/classificacao.ts:220`), como as outras colunas `chave_envio` do sistema. Também está em `docs/modelo-de-dados.md`.

**Autorização por objeto:** ok.
- `porChaveDeEnvio` (`apps/api/src/artefato/artefato.repository.ts:41-47`) só acha o artefato pela chave se ele foi escrito por quem está logado e está no alcance dessa pessoa. Esse alcance cobre escola, ano em curso e vínculo confirmado com a turma e a disciplina.
- Troquei a chave mentalmente: o colega da mesma turma que reenvia a chave de outro professor recebe `NAO_ENCONTRADO`. O teste compara essa resposta com a de uma turma que não existe e confirma que nada foi gravado.
- A mesma chave em outra escola grava o artefato dessa escola, porque o índice único é por `(escola_id, chave_envio)`.
- Quando a chave já existe, a resposta é o artefato original, sem o conteúdo novo do pedido. Nada de terceiros sai por aí.
- O comentário em `artefato.service.ts:273` deixa registrado que nenhuma checagem pode vir antes da trava que confirma o dono.

**Logs:** limpos. O diff não acrescenta nenhum log nos arquivos alterados (service, repository e `habilidades-do-recorte.ts`).

**Auditoria:** nada novo é exigido. Criar um artefato à mão não é uma das ações que a regra 20, item 10, obriga a auditar. O comportamento de "nada em log nem em auditoria" vem da rodada 1 e não mudou.

**Envio externo:** nada novo sai do sistema. O diff ganhou um teste (`discursiva-a-mao.int.test.ts`, na parte da adaptação) que prova que `execucao_agente.entrada` guarda o id do artefato de origem, mas não o enunciado, a rubrica nem a segunda discursiva. O que o provedor recebe continua sem a discursiva, o que já estava provado. A leitura das habilidades da BNCC em uma consulta só é sobre uma tabela pública e não envolve dado de pessoa.

**Seed/fixture:** sintético. Os textos são "Sentinela sintética", "Primeiro sintético" e parecidos, e as chaves saem de `randomUUID()`.

**Bloqueantes:** nenhum.

**Pergunta de fechamento:** o diff não muda a resposta. O artefato continua chegando ao arquivo do titular por `criado_por`, e a chave nova não guarda nada sobre a pessoa nem vai para fora do sistema.

**Recomendações:**
1. `artefato.chave_envio` continua gravada depois que o expurgo de `autoria_de_artefato` anula `criado_por`. Não vaza nada, mas depois disso o mesmo professor que reenviar a chave recebe 404 em vez do artefato. Vale citar o caso no comentário do schema (`packages/core/src/db/schema/artefato.ts:56`).
2. Se a mesma pessoa reenviar a mesma chave com outra turma, recebe o artefato gravado antes, que é dela, sem aviso de que a turma é diferente. Não é problema de privacidade, mas o ideal é a tela sortear uma chave nova sempre que a turma mudar.

## infra-guardian · 2ª rodada · APROVADO · 2026-12-05 22:12:26 · `tasks/prd-discursiva-e-redacao/2_task.md`

VEREDITO: APROVADO
Caminho quente tocado: migration
Rate limit: ok
Fila e prioridade: ok
Concorrência: protegida
Índice e paginação: ok
Degradação de IA: não se aplica
Migration: compatível
Métrica e alerta: ok
Bloqueantes: nenhum

Correção exigida na rodada 1 (idempotência do `POST /v1/artefatos/a-mao`): feita.
- **Contrato:** `chaveEnvio: idempotencyKeySchema` é obrigatório no corpo (`packages/shared/src/atividade/discursiva.ts`). O teste de contrato recusa o corpo sem a chave e a chave que não é UUID.
- **Migration:** `packages/core/drizzle/0076_chave_de_envio_do_artefato_a_mao.sql` só expande a tabela. Cria a coluna `uuid` anulável, sem valor padrão, e o índice único parcial `(escola_id, chave_envio) where chave_envio is not null`. Usa `lock_timeout` de 5 s, como as migrations 0072 a 0074. O código anterior continua gravando, porque a linha sem chave fica fora do índice.
- **Gravação:** `createComChave` grava com `on conflict do nothing`, e o alvo e o predicado são os do índice. Se a gravação não acontece, `porChaveDeEnvio` busca o artefato já gravado. A busca é presa a `#noAlcance()` e ao `criadoPor` da sessão, e a chave de outra pessoa responde `NAO_ENCONTRADO`. A transação é `read committed` (o padrão; só as leituras de atenção usam `repeatable read`). Por isso a segunda requisição espera no índice único e, depois do commit da primeira, o `select` seguinte enxerga a linha gravada. A busca usa o próprio índice único.
- **Teste de clique duplo:** está em `apps/api/src/artefato/discursiva-a-mao.int.test.ts`. O `WriteBlockTrigger` segura a primeira requisição depois do insert e antes do commit, e o `esperarNaTrava` confirma que a segunda está esperando antes de soltar a primeira. O teste exige `[201, 201]`, o mesmo id e uma linha só.
- **O teste fica vermelho se a proteção sair:**
  - Sem o `on conflict`, a segunda requisição dá violação de unicidade e responde 500.
  - Sem gravar a chave, nenhuma requisição para no gatilho e o teste estoura o prazo de espera.
  - Também há teste para a chave do colega (404 igual ao do inexistente) e para a mesma chave em outra escola, que grava o artefato dela.
- **Documentos:** a §4 do `techspec.md` e a §3 do `cenarios.md` foram atualizadas. `lgpd.md`, `modelo-de-dados.md`, `classificacao.ts` e `leitura-do-titular.ts` trazem a coluna nova.

Também mudou nesta rodada: as habilidades das discursivas agora são lidas numa consulta só (`descricoesOficiaisDasHabilidades`), em vez de uma consulta por discursiva dentro da transação com o artefato travado. Isso diminui o tempo em que a trava fica segura. A rota `a-mao` ainda não tem chamador no `apps/web` nem no cenário de carga, então a chave obrigatória não quebra nenhum cliente.

Recomendações:
- A chave repetida devolve o artefato gravado mesmo que o corpo do segundo pedido seja diferente: outro título, outra turma ou outras discursivas. A semântica está certa para clique duplo, mas não está dita na tela. A tarefa do web (12.0) precisa sortear uma chave nova a cada artefato, e não a cada abertura do formulário.
- No teste de clique duplo, o `esperarNaTrava(..., 2)` também conta a primeira requisição, que está parada na trava consultiva do gatilho e aparece como `wait_event_type = 'Lock'`. O teste continua certo, porque a primeira entra na conta uma vez só e a segunda tem de estar na fila. Um comentário dizendo isso evitaria que alguém "corrija" o número para 1.

## llm-integrator · 2ª rodada · APROVADO · 2026-12-05 22:13:10 · `tasks/prd-discursiva-e-redacao/2_task.md`

VEREDITO: APROVADO

**Perfis usados:** o diff desde a minha 1ª rodada não toca `packages/core/src/ia/`, não cria chamada de modelo e não muda perfil. `adaptar_atividade` e `gerar_atividade_objetiva` seguem em `padrao`. Escrever à mão e adaptar uma atividade sem objetiva continuam sem modelo.

**Custo estimado por professor/mês:** R$ 0,00 incremental.
- Escrever ou editar discursivas não faz chamada de modelo, e o reenvio com a mesma `chaveEnvio` também não.
- Adaptar só discursivas ou redação não faz chamada.
- Adaptar atividade mista continua com a mesma chamada em `padrao`, só com as objetivas.

**Prompt versionado:** sim, e nenhum prompt mudou nesta rodada.

**Validação de schema:** sim, as entradas e saídas das tarefas de IA não mudaram nesta rodada.

**Aprovação humana no caminho:** sim. A versão adaptada nasce com a entrega `pendente`, com ou sem modelo. O que o professor escreve é autoria dele e não passa por entrega.

**Bloqueantes:** nenhum. A 1ª rodada não me deixou correção exigida.

**O que conferi neste diff**
- **Idempotência da execução:** a versão adaptada continua criada por `create`, com `execucaoId` e sem `chaveEnvio`. Ela não herda a chave do original, e o índice `(escola_id, execucao_id)` segue valendo. O `#linha` mantém `execucaoId` e `origemId`.
- **D55 no registro da execução:** o teste agora prova que `execucao_agente.entrada` não leva enunciado nem rubrica de discursiva, com o id do artefato como controle, em `apps/api/src/artefato/discursiva-a-mao.int.test.ts`.
- **BNCC:** a leitura única mantém a conferência de recorte antes de ler a tabela e recusa o código que a tabela não devolve. Isso atende a recomendação de outro revisor sobre as consultas feitas com o artefato travado.
- **Provedor:** só há inserção de artefato no repository, e nada nesta rodada chama provedor.
- **Testes rodados:** `habilidades-do-recorte.test.ts`, `discursiva.test.ts` e `tarefas.test.ts` passaram (111 casos), e `discursiva-a-mao.int.test.ts` passou (30 casos). O `eslint` nos arquivos que conferi saiu limpo. Não rodei as mutações.

**Recomendações**
1. **Pendente da 1ª rodada: a versão feita sem modelo ainda seria apresentada como obra da IA.**
   - `falaDaEntrega` e "Feita por: Assistente de ensino, com IA", em `apps/web/src/areas/professor/artefatos/entregas.ts`, não distinguem esse caso.
   - A seção "Recomendações sem aplicar" de `2_task.md` está vazia, e não achei registro no `TODO.md` nem no `cenarios.md`. A `14_task.md` já toca `entregas.ts`, mas não achei nela menção à versão sem modelo.
   - Registrar na 14.0 ou na 11.0, com linha no `cenarios.md`. Decidir na 10.0 se governança e dossiê contam essa entrega como gerada por IA.
2. **Chave repetida com corpo diferente:** `apps/api/src/artefato/artefato.service.ts` (`escrever`) devolve o artefato antigo mesmo com outro título, turma ou discursivas. A tela (tarefa do web) precisa sortear chave nova quando o professor mudar o conteúdo depois de um envio sem resposta, ou abrir o artefato devolvido para ele conferir.
3. **Import duplicado:** `packages/shared/src/atividade/prova.ts:3-4` importa duas vezes de `../assistente/conteudo.js`. Vale juntar numa linha.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-05 22:13:11 · `tasks/prd-discursiva-e-redacao/2_task.md`

VEREDITO: APROVADO

Escopo: respeitado. A rodada 2 traz duas coisas. A primeira é a correção que o `infra-guardian` exigiu na rodada 1: a `chaveEnvio` contra o clique duplo, a migration `0076` só de expansão, o `on conflict do nothing`, o teste do clique duplo e a §4 da `techspec.md` e a §3 do `cenarios.md` atualizadas. A segunda são recomendações da rodada 1: ler a BNCC uma vez só, o `@deprecated`, a regra de contagem de caracteres escrita na §3 e a asserção das frases de erro. Nada disso entra em tarefa futura, e nenhum código do `apps/web` chama a rota.

Aderência à Tech Spec: ok. A chave, a coluna, o índice parcial e a resposta à chave do colega estão na §4 da `techspec.md` e na §3 do `cenarios.md`, não só no `2_task.md`. A contagem por pontos de código, que antes só existia no teste e num comentário, agora está escrita na §3.

Portão local: carimbo válido. O `conferir` confirma o portão para o código atual: typecheck, lint, segredo, dependências, unidade e alvo.

Bloqueantes: nenhum.

Recomendações:
- **Import duplicado:** `packages/shared/src/atividade/prova.ts:2-3` importa duas vezes do mesmo módulo (`../assistente/conteudo.js`). Basta juntar o `MAXIMO_DE_ITENS_NA_ATIVIDADE` ao import da linha 2.
- **Nome antigo ainda em uso:** em `prova.ts`, `questoes`, `respostas`, `porHabilidade` e `questoes` do diagnóstico continuam com `MAXIMO_DE_QUESTOES_POR_ATIVIDADE`, que agora está marcado como `@deprecated`. Isso é coerente com o comentário ("os leitores que já o usam seguem"). Mesmo assim, o mesmo arquivo passa a usar os dois nomes para o mesmo número, e vale migrar o arquivo inteiro numa tarefa futura.
- **Corpo do reenvio:** em `apps/api/src/artefato/artefato.service.ts:255-259`, a chave repetida devolve o artefato já gravado sem comparar o corpo novo com ele. Se a turma, a disciplina ou o título forem outros, o pedido novo é ignorado. Não vaza nada, porque o artefato é do mesmo autor e está no alcance dele. O `tenancy-guardian` já apontou isso, e falta uma frase na §4 da Tech Spec dizendo que o corpo do reenvio não é conferido.
- **Ordem das respostas:** em `escrever`, um reenvio com a mesma chave mas um corpo que hoje é inválido (habilidade fora do recorte) responde `ENTRADA_INVALIDA` antes de chegar à idempotência. É aceitável, porque é o corpo que está errado, mas vale citar essa ordem no docblock.
- **Teste para a cláusula de alcance:** se `#noAlcance()` sair de `porChaveDeEnvio` (`apps/api/src/artefato/artefato.repository.ts`), nenhum teste fica vermelho. As mutações declaram isso, e o `read(id)` logo depois repõe o alcance. Um caso em que o autor perde o vínculo e reenvia a chave prenderia a cláusula diretamente (área do `test-engineer`).

## test-engineer · 2ª rodada · APROVADO · 2026-12-05 22:14:05 · `tasks/prd-discursiva-e-redacao/2_task.md`

VEREDITO: APROVADO

Cenários exigidos: Nesta rodada só confiro o que mudou. Na 1ª rodada eu tinha aprovado, mas o infra-guardian reprovou, e a correção mexeu nisto:
- **Clique duplo no `POST /v1/artefatos/a-mao` (regra 80, item 7):** a mesma `chaveEnvio` chega em dois pedidos ao mesmo tempo e só um artefato é gravado.
- **Chave repetida pela mesma pessoa:** devolve o artefato já gravado e não troca nada nele.
- **Permissão:** quando o colega da mesma turma reusa a chave, recebe o mesmo 404 de uma turma inexistente.
- **Isolamento:** a mesma chave noutra escola grava um artefato próprio.
- **Contrato:** a chave é obrigatória e precisa ser UUID.
- **Habilidades da BNCC:** são lidas numa consulta só, e sem habilidade não há consulta. Um código do recorte que a tabela não devolve dá `ENTRADA_INVALIDA` e nada muda. Um código do mesmo componente mas de outra etapa (EF09CI02 numa turma do Médio) é recusado.
- **A execução da adaptação não guarda a discursiva** no campo `entrada`.

Cobertos:
- **Clique duplo com paralelismo de verdade:** `discursiva-a-mao.int.test.ts` › "clique duplo: dois POST a-mao com a mesma chave em Promise.all…". Um gatilho do banco de teste para o primeiro insert depois de gravar a linha, e o teste espera os dois pedidos parados juntos no banco antes de soltar. O segundo fica preso no índice único. O teste confere `[201, 201]`, o mesmo id nas duas respostas e uma única linha com a escola certa. Se o `onConflictDoNothing` sair, o segundo pedido dá 500. Se a chave não for gravada, a busca pela chave volta vazia.
- **Chave repetida, colega e outra escola:** "a chave repetida pela mesma pessoa responde o já gravado…". O reenvio vai com outro título, e o teste confere que voltam o id e o título originais. O `retrato` da tabela `artefato` nas duas escolas fica igual. Para o colega, a resposta é comparada com a do 404 de turma inexistente. Na outra escola o artefato é gravado e o teste confere as duas linhas com a mesma chave. Tirar o `eq(criadoPor)` entregaria o id ao colega, e o teste quebraria.
- **Uma consulta só à BNCC:** "as habilidades das discursivas são lidas numa consulta só…". O espião deixa a consulta real passar e confere que houve exatamente uma chamada, com os dois códigos, e nenhuma chamada sem habilidade.
- **Código que a tabela não devolve:** "o código do recorte que a tabela da BNCC não devolve…". O teste confere `ENTRADA_INVALIDA` e o `retrato` igual.
- **Teste de unidade:** `habilidades-do-recorte.test.ts` › "é lido numa leitura só…" e "sem código, a BNCC nem é consultada".
- **Contrato:** `discursiva.test.ts` recusa o pedido sem chave e o pedido com `'clique-1'`.
- **Outra etapa:** a nova asserção com `DE_OUTRA_ETAPA` está no teste de recusa. A mutação que acrescenta a série 9 do Fundamental ao recorte deixa esse teste vermelho.
- **Tabela de testes do documento:** as duas linhas novas citam testes que existem com esses nomes. Os dois testes de `troca-de-habilidade.int.test.ts` citados nas mutações também existem (linhas 215 e 256).
- **Mutações:** toda cláusula nova do diff tem bloco próprio ou motivo escrito. As 4 linhas que a ferramenta lista como faltando são as dos motivos 1, 3, 6 e 7, e os motivos convencem: a invariante do `create` só mudou de linha; o índice no schema é criado pela migration 0076 e provado pelo clique duplo; os dois `if` de `escreverDiscursivas` estão ali só para o tipo.
- **Execução executada:** `discursiva-a-mao.int.test.ts` passou nos 30 casos. `habilidades-do-recorte.test.ts` e `discursiva.test.ts` passaram nos 41.
- Não há `.skip`, teste comentado nem chamada a provedor pago. A adaptação usa o modelo de mentira da fila.

Bloqueantes: nenhum

Recomendações:
1. **Reenvio com turma ou disciplina diferente:** falta um caso em que a mesma pessoa reenvia a chave mudando a turma ou a disciplina, não só o título. Ele documentaria que o primeiro pedido vale e o corpo novo é ignorado.
2. **Espião que substitui a resposta:** em "o código do recorte que a tabela da BNCC não devolve…" (`discursiva-a-mao.int.test.ts:275`), o `mockResolvedValueOnce([])` substitui a resposta de um repositório nosso, e a regra 40 desaconselha isso. Aqui é aceitável, porque a tabela da BNCC é pública e compartilhada entre os testes. Se existir em `CODIGOS_DA_BNCC` um código que a semente da tabela não tem, ele prova o mesmo sem espião.
3. **Virada do ano letivo:** a chave usada no ano anterior responde 404 pelo `#noAlcance()`. Isso é inócuo com UUID sorteado, mas não está escrito em teste nem no Tech Spec.

Arquivos relevantes:
- apps/api/src/artefato/discursiva-a-mao.int.test.ts
- apps/api/src/artefato/artefato.repository.ts
- apps/api/src/artefato/artefato.service.ts
- apps/api/src/material/habilidades-do-recorte.test.ts
- packages/shared/src/assistente/discursiva.test.ts
- tasks/prd-discursiva-e-redacao/2_task.md
