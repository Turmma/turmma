# Achados das revisões — `tasks/prd-atencao-na-turma/4_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-04 19:59:55 · `tasks/prd-atencao-na-turma/4_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta tarefa. A rota `/atencao` só lê. O repository e o service não gravam nada. A carga de volume do teste grava `entrega` aprovada com `decidida_por` da professora e `correcao`, dentro de uma transação desfeita e só no teste. Todos com autor humano? sim, porque não há escrita.

Decisão autônoma sobre aluno: ausente. A mudança só deixa de mostrar "Não enviou" para a tentativa sem envio, numa segunda chamada aberta, cujo limite efetivo já venceu. A lista passa a dizer o mesmo que a tela do aluno ("enviada") e o acompanhamento ("Tempo esgotado"). É um fato mostrado à professora. Não aprova, não reprova e não encaminha ninguém (`apps/api/src/atividade/atencao/atencao.service.ts`, `comLimiteEfetivo` e `entregas`).

Aprovação registrada: ok. A tarefa não tem saída de IA, nem agente, nem prompt.

Supervisão do tutor: ok. O Tutor não entra aqui. O teste que proíbe ler o sinal do Tutor, a mensagem do Tutor e a saída da aba agora cobre também o repository das quedas que o service passou a usar (`apps/api/src/atividade/atencao/atencao.int.test.ts`, caso "o repository e o service da atenção não leem o sinal do Tutor…").

Autonomia declarada e visível: sim, no que esta tarefa alcança: nenhum agente foi tocado.

O que conferi nos pontos da regra 70:
- **Item 7 (supervisão não é vigilância):** o pulso e as indisponibilidades lidas por `QuedasDaApiRepository.leituraDesde` medem se a API estava no ar, não o aluno. Servem só para devolver o tempo que a queda tirou da prova. Não entram tempo ocioso, navegação, saída da aba nem nada sobre emoção. O limite calculado decide só se houve entrega. Não vira sinal, não se soma por aluno e não aparece na resposta, como diz o item 12 da autoconferência da task.
- **Item 8 e D45 (medir o professor):** sem efeito. As extensões são lidas por aplicação e por aluno, e `concedida_por` não é selecionado (`apps/api/src/atividade/atencao/atencao.repository.ts`, método `extensoes`).
- **D55 (nada de nota em discursiva e redação):** não há campo, tela nem prompt novo.
- **§7b da techspec (suspensão):** a linha sobre suspensão já fala do caso "na aberta, a de limite efetivo vencido", então o comportamento documentado e o código batem.

Bloqueantes: nenhum.

Recomendações:
- A etapa 6 da AIA do diagnóstico (RF6, outra tarefa) deve explicar à família e à professora, em português comum, que quem esgotou o tempo da segunda chamada conta como quem entregou. Sem isso, um "sumiço" do "Não enviou" no meio da aplicação pode virar pergunta sem resposta pronta numa contestação.

Arquivos auditados:
- apps/api/src/atividade/atencao/atencao.repository.ts
- apps/api/src/atividade/atencao/atencao.service.ts
- apps/api/src/atividade/atencao/atencao.int.test.ts
- apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts
- tasks/prd-atencao-na-turma/techspec.md
- tasks/prd-atencao-na-turma/cenarios.md

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-04 19:59:58 · `tasks/prd-atencao-na-turma/4_task.md`

VEREDITO: APROVADO

A tarefa 4.0 não cria campo pessoal, não cria rota, não grava nada e não envia nada para fora. O que ela faz é ler, dentro da mesma transação, dados que já existem e estão mapeados, para decidir só uma coisa: se o aluno entregou ou não.

Campos pessoais tocados: `tentativa_atividade.iniciada_em` e `limite_base_em`, e `extensao_de_tempo` (`aluno_id`, `minutos`). Todos são lidos dentro do serviço e nenhum aparece na resposta. Pulso e indisponibilidade são fatos gerais da API, sem pessoa nem escola.

Fora da tabela de dados do docs/lgpd.md: nada. O tempo da prova online e as extensões já constam em `docs/lgpd.md:59`, com finalidade, base legal e retenção.

Autorização por objeto: ok.
- `AtencaoRepository.extensoes` (`apps/api/src/atividade/atencao/atencao.repository.ts:377-382`) filtra por `escolaId` e `anoLetivoId` tirados do contexto, e recebe apenas ids de aplicações que `aplicacoes(turmaId, disciplinas)` já devolveu, depois de `disciplinasDaProfessora` ter conferido o vínculo.
- Se o professor trocar o id da turma na URL, recebe `NAO_ENCONTRADO` antes de qualquer leitura nova (`atencao.service.ts:117,122`).
- O teste de isolamento passou a cobrir `extensoes`: com escola trocada ou ano trocado, volta vazio; no contexto da B, volta só a extensão da aplicação pedida (`atencao-isolamento.int.test.ts:131-138`).

DTO de saída: explícito. `limite`, `iniciadaEm`, `limiteBaseEm` e os minutos das extensões ficam só em `TentativaComLimite`. A resposta é montada campo a campo em `motivosDosAlunos` e passa por `atencaoDaTurmaResponseSchema`, que é `z.strictObject` (`packages/shared/src/atividade/atencao.ts:53`). As extensões de colegas e da turma inteira entram no cálculo e nunca saem dele.

Logs: limpos. Não há logger nem console no módulo. O único texto impresso é o da medida no teste (`atencao.int.test.ts:919`), com contagens e tempos em ms, sem nome nem id.

Auditoria: não se aplica. É a leitura do professor da própria turma; a regra 20, item 10, não pede registro nesse caso, e o serviço não grava nada (`read only`).

Envio externo: nenhum. A tarefa não tem IA.

Seed/fixture: sintético. Os nomes da medida são "Aluno sintético da medida NN" e "Turma sintética da medida …", e o resto vem dos auxiliares da bancada.

Pergunta de fechamento: a tarefa não muda a resposta. Não há armazenamento novo nem destino novo, e as extensões já são do titular, saem com a eliminação dele e estão mapeadas.

Bloqueantes: nenhum.

Recomendações:
- Em `atencao-isolamento.int.test.ts:134-136`, a segunda extensão usa `outra?.id`. Se a semente da B tiver uma aplicação só, o `insert` falha por `atividade_aplicada_id` nulo, e a falha não diz por quê. Uma asserção de que `outra` existe antes do laço deixaria o motivo claro. É só robustez do teste, sem efeito em privacidade.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-04 20:00:12 · `tasks/prd-atencao-na-turma/4_task.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum. A mudança é uma leitura do professor fora da sala e da prova. Ela lê `extensao_de_tempo`, `pulso_da_api` e `indisponibilidade` numa transação `repeatable read, read only`, que não trava nem atrasa a gravação da prova.
Rate limit: ok. A rota não mudou nesta tarefa e segue sob a guarda de permissão e o limite global da API.
Fila e prioridade: ok. Não há job e o trabalho no request é pequeno: no máximo duas consultas a m
mais por leitura, nenhuma por aluno e nenhuma chamada de modelo.
Concorrência: protegida. A rota só lê. A corrida entre a leitura e uma extensão ou queda gravada no meio é resolvida pela transação `repeatable read` e provada com `lock table` e `esperarNaTrava` (`apps/api/src/atividade/atencao/atencao.int.test.ts`, caso "as extensões, o pulso e as quedas são do mesmo instante da lista").
Índice e paginação: ok.
- `extensoes()` (`apps/api/src/atividade/atencao/atencao.repository.ts:138-143`) filtra por escola, ano e aplicação. O índice que serve é `extensao_de_tempo_chave_por_aplicacao (escola_id, atividade_aplicada_id, chave)`.
- `leituraDesde` usa `indisponibilidade_fim_idx`.
- O caso "45 alunos e 40 atividades de 20 questões" roda `EXPLAIN` nas 9 consultas da leitura, com volume de fora e `enable_seqscan` desligado, e exige que a condição do índice comece pela escola. A medida deu de 54 a 125 ms, abaixo dos 500 ms, então não precisa de índice novo.
- O tamanho da lista é limitado pela turma (alunos × aplicações) e cortado em `MAXIMO_DE_ALUNOS_NA_ATENCAO`.

Degradação de IA: não se aplica.
Migration: não se aplica.
Métrica e alerta: ok. A tarefa não cria caminho quente nem alerta novo, e a §7c da Tech Spec declara a rota fora do caminho quente, com a medida registrada.
Bloqueantes: nenhum.
Recomendações:
- `apps/api/src/atividade/atencao/atencao.service.ts:52`: `extensoes([...abertas])` busca as extensões de todas as aplicações abertas da turma. Bastaria buscar as aplicações que têm alguma tentativa em `decididasPeloLimite`, o que diminui a lista do `IN` sem mudar o resultado.
- Na segunda chamada aberta, o teste apaga as indisponibilidades globais com `fim` nas últimas 3 horas, antes e depois de cada caso. Isso só é seguro enquanto vale `fileParallelism: false`. Vale deixar essa dependência escrita junto do `beforeEach` (hoje o comentário fala só de "outro arquivo").
- A medida foi feita no service, sem HTTP e na máquina de desenvolvimento. Quando o cenário de carga ganhar as telas do professor, convém incluir `/atencao` com a turma de 45 alunos.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-04 20:00:35 · `tasks/prd-atencao-na-turma/4_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)

**Bloqueantes:** nenhum.

**O que conferi:**
- **Subtarefas:** as quatro estão feitas, e nada entra na ficha, que é da 5.0. O tipo `TentativaComLimite` só prepara o reuso, sem código da 5.0.
- **Divergências:** as três da tabela do `4_task.md` estão na `techspec.md` e no `cenarios.md`. São a leitura só das aplicações abertas e a saída antecipada (§4, "Fixado na 4.0"; `cenarios.md` §1), o `EXPLAIN` pelo registro de consultas do drizzle no lugar do `.toSQL()` (§7c, linha "Medida") e os casos a mais (`cenarios.md` §1). A premissa da §12 foi atualizada com a medida: 54 a 125 ms, sem índice novo.
- **Regra 00:** o novo `AtencaoRepository.extensoes` (`atencao.repository.ts:62-67`) tem escopo de escola e de ano, e o service não consulta o banco direto. `limiteDaTentativa`, `envioDaTentativa` e `QuedasDaApiRepository.leituraDesde` são reaproveitados, sem um segundo jeito de calcular o limite. As extensões e as quedas são lidas na mesma transação `repeatable read, read only`.
- **Lógica do limite** (`atencao.service.ts:45-58`):
  - O limite só é calculado na tentativa sem `enviada_em`, com limite base, em aplicação aberta.
  - As quedas são lidas desde a tentativa aberta mais antiga.
  - `limiteDaTentativa` corta a soma das quedas no começo de cada tentativa, então a queda anterior a uma tentativa não anda o limite dela. O caso "as quedas são lidas desde a tentativa mais antiga" prova isso.
  - Sem tentativa assim, nada mais é lido.
- **Regra 40:** não há `.skip`, `.only`, `any` nem `TODO` nos arquivos da tarefa.
- **Regra 60:** o vocabulário segue o glossário.

**Recomendações:**
1. `tasks/prd-atencao-na-turma/4_task.md:123`: a linha "--faltando: 13 linhas (25 blocos, 0 motivos)" parece dizer que faltam 13 linhas. Rodei `node tools/processo/mutacoes.ts --faltando` e ele responde que nenhuma linha fica sem bloco. Escreva como a `avaliacao-e-correcao/7_task.md:124` escreve ("0 linhas (…)") ou diga o que o 13 conta.
2. `apps/api/src/atividade/atencao/atencao.int.test.ts`, caso "45 alunos e 40 atividades": o plano é conferido com `enable_seqscan` e `enable_bitmapscan` desligados. Isso obriga o planejador a usar índice, então o caso prova que existe um índice que cita a escola, não que o planejador o escolhe com o volume real. Uma frase na §12 da `techspec.md` deixaria isso claro para quem ler a medida depois.
3. `atencao.service.ts:46`: `decididasPeloLimite` é um `Set` de objetos e funciona porque `.has(tentativa)` compara a mesma instância. Funciona, mas um `Set` de pares `alunoId` e `atividadeAplicadaId` deixaria isso explícito.

Arquivos lidos:
- tasks/prd-atencao-na-turma/4_task.md
- tasks/prd-atencao-na-turma/techspec.md
- tasks/prd-atencao-na-turma/cenarios.md
- apps/api/src/atividade/atencao/atencao.service.ts
- apps/api/src/atividade/atencao/atencao.repository.ts
- apps/api/src/atividade/atencao/atencao.int.test.ts
- apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts

## test-engineer · 1ª rodada · APROVADO · 2026-12-04 20:01:38 · `tasks/prd-atencao-na-turma/4_task.md`

VEREDITO: APROVADO

**Cenários exigidos:**
- **Caminho feliz:** na segunda chamada ainda aberta, o aluno cujo limite efetivo venceu sai de "Não enviou". O colega que não começou continua na lista.
- **Bordas de extensão:** a extensão do aluno não basta quando a prova venceu há 20 min e ela é de 10. Ela segura quando a prova venceu há 5 min. A extensão da turma também segura. A extensão de um aluno não segura o colega. A extensão da turma numa aplicação não segura a prova de outra aplicação.
- **Bordas de queda da API:** uma queda fechada que começa dentro da tentativa e antes do limite devolve o tempo. As quedas são lidas a partir da tentativa aberta mais antiga, e cada tentativa conta só as dela. O pulso parado há 10 min soma tempo. O pulso parado há 2 min, com a lacuna depois do limite, não soma.
- **Permissão:** é a recusa da 3.0, que continua no arquivo (coordenação, aluno e rede recusados no service e na rota). A tarefa não abre caminho novo de acesso.
- **Isolamento:** o método novo `extensoes`, com os ids da escola B lidos no contexto da A, com a escola trocada e com o ano trocado.
- **Concorrência:** a rota só lê. A corrida é uma extensão e uma queda gravadas com a leitura parada numa trava.
- **Carga:** o caso de 45 alunos e 40 atividades de 20 questões, com o plano de cada consulta conferido.
- **Sem leitura à toa:** extensões e pulso não são lidos quando nenhuma tentativa depende do limite.

**Cobertos:**
- **Tabela de testes:** cada uma das 12 linhas tem o seu teste, citado pelo nome. As linhas 3 e 5 usam o mesmo caso, uma pelo aluno que tem a extensão e a outra pelo colega. Rodei `npx vitest run --project integracao apps/api/src/atividade/atencao/` e deu 50 de 50 verdes. A medida imprimiu 79 a 110 ms.
- **Mutações:** rodei `node tools/processo/mutacoes.ts --faltando tasks/prd-atencao-na-turma/4_task.md` e respondeu "Nenhuma linha nova de produção com condição fica sem bloco". Conferi os 25 blocos contra o `git diff`, e cada um alcança a sua cláusula. Alguns exemplos:
  - `>` no lugar de `<` faz ler as quedas a partir da tentativa mais recente. A queda que acaba 18 min atrás deixa de entrar, e a aluna antiga vira entrega.
  - Com `iniciadaEm: desde`, o aluno recente passa a contar a queda da aluna antiga.
  - Com `this.banco` no lugar de `tx`, a extensão e a queda gravadas durante a leitura ficam visíveis, porque a transação `repeatable read` já tinha fixado a sua visão do banco na primeira consulta.
  - Os três termos de quem o limite decide aparecem um a um no caso das leituras contadas (`[0, 0]` contra `[1, 1]`), cada um com uma tentativa que deixa os outros dois termos verdadeiros.
- **Asserções:** todas comparam a resposta inteira com `toEqual(lista(...))`. Isso também garante que os minutos da extensão não aparecem na resposta. O caso da medida confere o resultado (20 alunos e 200 motivos), confere que são exatamente 9 consultas (uma consulta nova reprova o caso) e confere que cada tabela da escola entra por índice que começa pela escola.
- **Concorrência de verdade:** a ordem é forçada por `lock table extensao_de_tempo` e `esperarNaTrava`, não por duas chamadas em sequência.
- **Testes sem dependência de folga da máquina:** as margens são de minutos, com as datas do banco.
- **O que não há:** nenhum `.skip`, `.only` ou teste comentado, nenhum mock do que está sendo testado e nenhuma IA envolvida.

**Bloqueantes:** nenhum.

**Recomendações:**
1. `tasks/prd-atencao-na-turma/4_task.md:123`: a linha `--faltando: 13 linhas (25 blocos, 0 motivos)` está desatualizada. A ferramenta hoje responde que nada falta. Vale trocar pela saída atual, para a validação não ler uma pendência que não existe.
2. Falta um caso de integração com a extensão do aluno e a da turma na mesma tentativa, para mostrar que as duas somam. Hoje a soma depende só de `limiteDaTentativa` no `shared`.
3. Medida: o tempo é impresso e não é conferido no teste, como a §7c manda. Vale registrar na retro que o limite de 500 ms depende de alguém ler o número.

Arquivos auditados:
- `apps/api/src/atividade/atencao/atencao.int.test.ts`
- `apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts`
- `apps/api/src/atividade/atencao/atencao.repository.ts`
- `apps/api/src/atividade/atencao/atencao.service.ts`

## revisor-geral · 2ª rodada · APROVADO · 2026-12-04 20:24:27 · `tasks/prd-atencao-na-turma/4_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum

Esta rodada conferiu só o diff desde a 1ª. A 1ª não exigiu correção. Das recomendações dela, as mudanças fizeram estas:

- **A extensão do aluno e a da turma na mesma tentativa** (pedido do `test-engineer`): o caso novo está em `apps/api/src/atividade/atencao/atencao.int.test.ts:348-358`.
  - Com o limite base vencido há 15 min e só a extensão de 10 da turma, a lista vem vazia e a tentativa conta como entrega.
  - Somada a de 10 do aluno, a tentativa volta a "Não enviou".
  - O bloco de mutação que troca a soma por `Math.max` derruba a segunda conferência. Ele prova a soma de verdade.
  - O caso está na tabela do `4_task.md`, na linha de divergência "Casos a mais" e em `cenarios.md` §1, como a regra de divergência pede.
- **Linha "--faltando"** do `4_task.md`: agora diz "0 linhas (26 blocos, 0 motivos)" e bate com o bloco novo.
- **Plano conferido com o seqscan desligado**: a frase está na `techspec.md` §12. Ela diz que o caso prova que existe um índice que cita a escola, não que o planejador o escolhe com o volume real.
- **A semente da B precisa de uma segunda aplicação**: há agora uma conferência explícita em `apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts:135`.
- **`fileParallelism: false`**: a dependência está escrita no comentário do `beforeEach` (`atencao.int.test.ts:272-275`).
- **Recomendações que ficaram de fora**: estão anotadas na tabela de "Recomendações sem aplicar" e no `TODO.md`. As duas recusadas têm motivo, e o motivo bate com a Tech Spec §4, "Fixado na 4.0".

Nenhum código de produção mudou nesta rodada. O diff mexe só em teste e em documento.

Recomendações:
- `apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts:136`: depois da conferência nova, o `outra?.id` continua com `?.`. Funciona, mas o `?.` sugere que `outra` pode faltar, e a linha anterior já garante que não falta.

## test-engineer · 2ª rodada · APROVADO · 2026-12-04 20:25:00 · `tasks/prd-atencao-na-turma/4_task.md`

VEREDITO: APROVADO

Cenários exigidos (esta rodada, só o diff desde a 1ª):
- A extensão do aluno e a da turma somam na mesma tentativa (a recomendação 2 da 1ª rodada).
- A asserção que explica a falha quando a semente da B tem uma aplicação só.
- O comentário que deixa escrito que a limpeza global depende de `fileParallelism: false`.
- A linha `--faltando` atualizada.
- O caso novo com linha própria na tabela e com bloco de mutação.

Cobertos:
- **Caso novo:** `apps/api/src/atividade/atencao/atencao.int.test.ts:348-358`, "a extensão de 10 do aluno e a de 10 da turma somam na mesma tentativa…". O limite base venceu há 15 min.
  - Só com a extensão da turma (10), o limite efetivo venceu há 5 min. A tentativa conta como entrega, e o teste confere `lista()`.
  - Com as duas extensões (20), o limite efetivo fica 5 min no futuro e a aluna segue com `nao_enviou`.
  - As duas asserções comparam a resposta inteira, não só o status.
- **Bloco novo de mutação:** troca a soma por `Math.max` em `packages/shared/src/atividade/limite-da-tentativa.ts:69`. Com isso o limite efetivo fica em base + 10, a tentativa vira entrega e a segunda asserção fica vermelha, que é o `falha:` declarado. O vermelho vem do motivo certo: o cenário chega à cláusula da soma.
  - A primeira asserção prova a outra metade do caso: só a extensão da turma, sozinha, não segura a tentativa.
  - A recomendação da 1ª rodada estava certa: antes deste caso, a soma só tinha prova no `shared`.
- **Tabela de testes:** a linha nova no `4_task.md` cita o caso pelo nome, e a linha de divergências dos "Casos a mais" e a `cenarios.md` §1 foram atualizadas.
- **Isolamento:** `atencao-isolamento.int.test.ts:135` ganhou `expect(outra, …).toBeDefined()` antes do laço. O caso falha com o motivo, e não mais por `atividade_aplicada_id` nulo.
- **`--faltando`:** agora diz "0 linhas (26 blocos, 0 motivos)", o que bate com 25 blocos mais 1.
- **Recomendações da 1ª rodada:** a da medida não conferida (500 ms) e a do cenário de carga foram para o `TODO.md`. As duas recusadas (o `Set` de pares e o filtro de `extensoes`) estão registradas com o motivo.
- **Execução:** rodei `npx vitest run --project integracao apps/api/src/atividade/atencao/` e deu 51 de 51 verdes. A medida imprimiu 80 a 98 ms.
- **O que não há:** nenhum `.skip`, `.only`, teste comentado, mock da regra nem IA. As margens são de minutos, com o relógio do banco, então o caso não depende de a máquina estar folgada.

Bloqueantes: nenhum.

Recomendações: nenhuma nova. Segue registrada no `TODO.md`, para a retro, a de que o limite de 500 ms da medida é impresso e não conferido no teste.

Arquivos auditados:
- apps/api/src/atividade/atencao/atencao.int.test.ts
- apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts
- packages/shared/src/atividade/limite-da-tentativa.ts
- tasks/prd-atencao-na-turma/4_task.md
- .processo/ordens/4_task-r2.diff
