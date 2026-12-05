# Achados das revisões — `tasks/prd-discursiva-e-redacao/1_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-05 19:43:40 · `tasks/prd-discursiva-e-redacao/1_task.md`

VEREDITO: APROVADO

Tabelas verificadas: `resposta_discursiva` e `correcao_discursiva`. As duas têm `escola_id` e `ano_letivo_id`, id UUID (`uuidv7()`), FK da escola e FK composta `(escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id)` para a tentativa, com `on delete cascade`. `correcao_discursiva` tem ainda a FK composta `(escola_id, validacao_id, atividade_aplicada_id)`. Também verifiquei as colunas novas de `atividade_aplicada` (`mostrar_rubrica`, `correcao_cega`, `semente_da_cega`), a unicidade nova `validacao_do_lote_escola_id_aplicacao_unico` e o check novo de `correcao`. Os índices novos começam todos por `escola_id`.

Queries verificadas:
- **Gatilho de autor (`exigir_equipe_da_escola`):** confere `usuario.escola_id = NEW.escola_id`. Professor de outra escola é recusado.
- **Gatilho `recusar_mudanca_na_correcao_aprovada`:** lê a tentativa por escola, ano e chave.
- **Gatilho `exigir_discursivas_do_lote_corrigidas`:** as três leituras são filtradas por `NEW.escola_id`.
- **Leituras do arquivo do titular** (`packages/core/src/titular/leitura-do-titular.ts`): as duas tabelas e `atividade_aplicada` filtram por `t.escola_id = ${escolaId}`, no mesmo padrão das leituras que já existem. `semente_da_cega` fica fora.
- **Endpoints e `@Unscoped()`:** a tarefa não cria endpoint nem repository que aceite `escolaId` do cliente, e não há nenhum `@Unscoped()` novo.
- **Camada de rede:** a tarefa não toca leitura de rede.

Teste de isolamento: presente e efetivo. Os testes estão em `packages/core/src/db/schema/discursiva.int.test.ts`:
- Linhas 235-243: resposta e correção gravadas com a `escola_id` de outra escola são recusadas pela FK composta da tentativa.
- Linhas 247-257: professor de outra escola como `corrigida_por` é recusado, no insert e no update.
- Linhas 321-329: validação de outra escola em `validacao_id` é recusada.

Nos testes de integração alterados, o arquivo do titular confere que os sentinelas da escola B não aparecem no documento, e o expurgo confere que a escola B continua com tudo. Os blocos de mutação declarados quebram cada um desses casos.

Bloqueantes: nenhum.

Recomendações:
- Leituras do arquivo do titular: a cláusula `t.escola_id = ${escolaId}` não tem mutação própria, porque o `aluno_id` / `corrigida_por` já basta para o resultado. A tarefa diz isso por escrito, e o padrão é o das leituras que já existem. Fica para a retro, se alguém quiser um caso com titular de mesmo id simulado.
- Os índices únicos de `correcao_discursiva` (`uma_por_versao`, `uma_pendente`, `numero_idx`) não têm `ano_letivo_id` depois de `escola_id`, ao contrário de `resposta_discursiva_uma_por_numero`. Não vaza nada, porque a aplicação já pertence a um único ano. Ainda assim, alinhar os prefixos deixaria as duas tabelas coerentes.
- `apps/api/test/sessao.fixture.ts`: a ordem de limpeza mudou (`validacao_do_lote` agora é limpa depois de `tentativa_atividade`). Convém registrar na retro que qualquer limpeza nova de teste que apague validação precisa apagar a tentativa antes.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-05 19:44:16 · `tasks/prd-discursiva-e-redacao/1_task.md`

```
VEREDITO: APROVADO
Caminhos de escrita em Nota: nenhum. Não existe tabela `nota`, e o teste confere isso pelo catálogo
  (mvp-tables.int.test.ts, caso "D46 e D55"). A única escrita nova com juízo sobre o aluno é
  `correcao_discursiva`, que não é Nota. Nela, `corrigida_por` é NOT NULL e o gatilho
  `correcao_discursiva_corrigida_por_da_equipe` só aceita professor ou coordenação da escola, no insert
  e na troca do autor. Todos com autor humano? sim
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok
Supervisão do tutor: ok (a tarefa não toca o tutor)
Autonomia declarada e visível: sim (a tarefa não muda agente nem autonomia)
Bloqueantes: nenhum
Recomendações:
  1. packages/core/drizzle/0075_discursiva_e_redacao.sql:33-34 e
     packages/core/src/db/schema/discursiva.ts:89-90: nada no banco amarra `aprovada_em` a
     `validacao_id`. Um serviço com bug pode marcar uma versão como aprovada sem ligá-la à validação
     do lote. Essa linha fica imutável e aparece no arquivo do titular como
     "aprovada_pelo_professor", mas não diz quem confirmou o lote (D56; regra 70, item 6). Sugestão:
     um check `(aprovada_em is null) = (validacao_id is null)`, criado `NOT VALID` e depois validado,
     como os outros. Hoje quem prova isso é o serviço (cenarios.md, a linha 70 do RF15), numa tarefa
     posterior.
  2. 0075_discursiva_e_redacao.sql:97-99: o gatilho da validação só cobre quem tem `correcao` naquela
     entrega. Um aluno que escreveu texto mas ficou sem linha em `correcao` não segura a validação.
     A divergência está registrada e não viola a regra 70, porque não há saída de IA sem aprovação. A
     6.0 e a 7.0 precisam garantir que todo aluno com tentativa enviada tem `correcao` no lote, com
     `total = 0` na atividade só discursiva. Senão a devolutiva do professor nunca chega a esse aluno.
  3. O banco só prova que o autor é uma pessoa da equipe. Não prova que o texto da devolutiva não
     veio de modelo. Essa garantia é a §7b(b) da techspec, com a frase sentinela e o adaptador falso,
     e precisa entrar com as rotas (7.0 e 9.0). A partir daí a auditoria tem que conferir que nenhum
     job ou serviço grava em `correcao_discursiva`.
```

Fundamentos do veredito:

- **D55 e regra 70, item 2a.**
  - `correcao_discursiva` guarda só o juízo do professor: `niveis`, `devolutiva`, `cega` e quem corrigiu. Não há coluna de total, soma, conceito nem nota.
  - A regra que proíbe nomes de coluna passou a cobrir também a palavra `rubrica`. Ela agora tem duas exceções, cada uma presa ao nome, à tabela e ao tipo: `correcao_discursiva.devolutiva` e `atividade_aplicada.mostrar_rubrica`, só como `boolean`.
  - O caso unitário "D55: a palavra proibida é recusada em qualquer outra tabela" mostra que as exceções não vazam. Ele recusa, por exemplo, `devolutiva_sugerida`, `nota` em `correcao_discursiva` e `mostrar_rubrica` como texto.
- **A versão aprovada não muda.** O gatilho `correcao_discursiva_aprovada_imutavel` recusa alteração, exclusão e a volta a pendente. A exclusão só passa na cascata do expurgo e da eliminação do aluno, e há teste para isso.
- **A validação do lote espera a correção do professor.** O gatilho `validacao_do_lote_discursivas_corrigidas` impede validar o lote enquanto houver resposta escrita sem correção. A trava `for share` evita que alguém apague a correção entre a conferência e a aprovação. Isso reforça a D56.
- **Arquivo do titular.** A versão pendente sai só como "em validação pelo professor", sem conteúdo. O nível e a devolutiva nem entram no `select`. Quem corrigiu fica fora do arquivo do aluno (D85) e aparece só no arquivo do professor, apenas como o ato.
- **`correcao` com `total = 0`.** O diagnóstico vazio só chega ao aluno com o lote aprovado. A §7b(d) da techspec proíbe mostrar "0 de 0" ou a assinatura da IA. Isso é de telas futuras, fora desta tarefa.
- **`docs/regulacao.md`** não precisava mudar nesta tarefa.

Arquivos auditados:
- packages/core/drizzle/0075_discursiva_e_redacao.sql
- packages/core/src/db/schema/discursiva.ts
- packages/core/src/db/schema/mvp/mvp-tables.int.test.ts
- packages/core/src/db/schema/discursiva.int.test.ts
- packages/core/src/titular/leitura-do-titular.ts

## infra-guardian · 1ª rodada · APROVADO · 2026-12-05 19:44:23 · `tasks/prd-discursiva-e-redacao/1_task.md`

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
Recomendações:
- **Trava longa na migration.** Em `packages/core/drizzle/0075_discursiva_e_redacao.sql:45-53`, o `UPDATE` da semente e os dois `VALIDATE` rodam na mesma transação do `ALTER`. Assim, `atividade_aplicada` e `correcao` ficam com `ACCESS EXCLUSIVE` até o commit, e o `NOT VALID` não alivia nada. Hoje isso é aceitável: só há dado sintético, o `lock_timeout` é de 5 s, o deploy roda fora do horário letivo e o próprio arquivo e o `TODO.md` registram a limitação. Antes da primeira escola real, o `VALIDATE` precisa ir para uma migration à parte, ou o `migrar` precisa permitir um passo fora da transação. Do jeito que está, o padrão vai se repetir quando `correcao` tiver volume.
- **A validação faz uma leitura por aluno e por discursiva.** O gatilho `exigir_discursivas_do_lote_corrigidas` (`0075_discursiva_e_redacao.sql:95-109`) faz uma leitura por índice para cada aluno e cada número: 40 alunos com 20 discursivas dão até 840 leituras dentro do request de validar o lote. Todas são de uma tabela só e começam pelo índice da escola, o que atende o item 7 do checklist (a consulta com junção que roda logo depois de o lote nascer). Quando a rota de validação existir (tarefa 7.0), a latência dela deve ser medida com uma turma cheia no cenário de carga.
- **Texto gravado durante a validação não é visto.** O gatilho não enxerga uma `resposta_discursiva` gravada por outra transação ainda não confirmada enquanto a validação roda. O serviço das tarefas 6.0 e 7.0 precisa garantir que a aplicação está encerrada, ou travar `atividade_aplicada`, antes de validar. Vale incluir um teste de concorrência para isso, gravar o texto e validar ao mesmo tempo, nessas tarefas.
- **Teste de plano mais forte.** O teste de plano das leituras do arquivo do titular (`apps/api/test/arquivo-do-titular.int.test.ts`) força o índice com `enable_seqscan = off` depois de `analyze`. Como são leituras de uma tabela só, não é bloqueante. Mesmo assim, o teste provaria mais se conferisse o plano também sem desligar o seqscan, com um volume realista.

Rodei `npx vitest run --project integracao` em `discursiva.int.test.ts` e `migracao-f6c.int.test.ts`: os 2 arquivos e os 25 testes passaram.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-05 19:44:40 · `tasks/prd-discursiva-e-redacao/1_task.md`

VEREDITO: APROVADO

A tarefa 1.0 só cria banco e o arquivo do titular, sem rota, tela ou chamada de IA. Encontrei um ponto de fato no escopo do professor, mais abaixo, e nada que vaze dado. Os testes que provam a regra 20 passam: rodei os unitários do arquivo do titular, da classificação, da arquitetura e da guarda de tabelas (7 arquivos, 127 casos) e os de integração da discursiva, do arquivo do titular, do ciclo de vida e do expurgo (24 casos, todos verdes).

Campos pessoais tocados:
- `resposta_discursiva`: o texto do aluno, a `sequencia` e o `respondida_em`.
- `correcao_discursiva`: `niveis`, a `devolutiva` escrita pelo professor, `cega`, `corrigida_por`, `corrigida_em` e `aprovada_em`.
- `atividade_aplicada`: `mostrar_rubrica`, `correcao_cega` e `semente_da_cega`. São configuração da aplicação, não dado de pessoa.

Fora da tabela de dados do docs/lgpd.md: nada. `docs/lgpd.md` traz:
- **Linha "Resposta de avaliação":** ganhou o texto, até 5.000 caracteres, com a garantia de que não vai a IA, a log nem à auditoria.
- **Linha nova "Correção da discursiva":** tem finalidade, base legal e retenção `trabalho_do_aluno`. Explica que `corrigida_por` fica sem FK e diz o que cada arquivo do titular recebe.

Nenhum campo proibido para aluno entrou. Também não há diagnóstico.

Autorização por objeto: não se aplica nesta tarefa, porque não há rota. A base que as rotas vão precisar está pronta:
- **Escola e ano em toda ligação:** as duas tabelas apontam para a tentativa por FK composta com escola e ano.
- **Validação da mesma aplicação:** a versão aprovada aponta para a validação por `(escola_id, validacao_id, atividade_aplicada_id)`.
- **Escopo no arquivo do titular:** toda leitura filtra por `escola_id` e pela pessoa, e o caso de integração confere que o colega e a escola B ficam de fora.

Logs: limpos. Nenhum código de log foi tocado, e os testes só usam texto sintético e sentinelas.

Auditoria: não há ação nesta tarefa que a exija. A aprovação e a reabertura ficam para as tarefas das rotas, conforme a §7 da techspec.

Envio externo: nenhum. O texto da discursiva não vai a provedor (D55). A guarda que garante isso fica para a tarefa própria, conforme o `cenarios.md` §4.

Seed/fixture: sintético ("Texto sintético do aluno", "Devolutiva sintética", sentinelas e matrícula aleatória).

Ciclo de vida:
- **Cascata no expurgo e na eliminação:** as duas tabelas saem com a tentativa, com retenção `trabalho_do_aluno` configurável por escola. O gatilho de imutável deixa passar o `delete` da cascata quando a tentativa já não existe.
- **Provas:** `apps/worker/test/expurgo-da-escola.int.test.ts` cobre o ano vencido, o ano ainda no prazo e a escola B. `apps/api/test/ciclo-de-vida.int.test.ts` cobre eliminar o aluno e eliminar quem corrigiu.
- **Quem corrigiu, depois de eliminado:** `corrigida_por` fica só com o id, sem FK. É o mesmo desenho já aceito para `destaque_aberto_por` e `confirmada_por` (D85), e está documentado.

Pergunta de fechamento: o código responde.
- **O que o sistema guarda:** as duas tabelas estão em `CLASSIFICACAO_DAS_TABELAS` e em `LEITURAS_DO_ARQUIVO`, em `packages/core/src/titular/leitura-do-titular.ts:403-455`.
- **O que o aluno recebe:** o texto e toda versão aprovada, inclusive a substituída. A pendente vem só como "em validação pelo professor": o nível e a devolutiva não chegam nem ao `select`, e nada identifica quem corrigiu.
- **O que quem corrigiu recebe:** só o ato, sem o aluno.
- **O que nunca sai:** a `semente_da_cega` está em `fora`.
- **Para onde foi enviado:** para nenhum provedor.

Bloqueantes: nenhum.

Recomendações:
1. **Professor de outra escola:** o caso de teste da linha 58 da tarefa cita "o professor de outra escola", mas não conferi o corpo do caso em `discursiva.int.test.ts`. Ele passa. Antes da validação, vale ler o corpo e confirmar que o professor de outra escola é de fato recusado. O gatilho reusa `exigir_equipe_da_escola` e o código da 0023 não foi tocado, então o risco é baixo.
2. **Devolutiva em texto livre:** a `devolutiva` aceita qualquer texto, e o professor pode escrever nela algo sobre diagnóstico ou comportamento (regra 20, item 3; regra 70, item 4d). Na tarefa da tela de correção, vale pôr uma orientação curta junto ao campo ("escreva sobre o texto, não sobre o aluno").
3. **A versão da coordenação do arquivo:** ela recebe o texto e a devolutiva, como já acontece com `resposta_atividade`. Na 10.4, vale confirmar que a leitura dessa versão pela coordenação continua registrada em auditoria quando ela é baixada pelas rotas novas.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-05 19:44:47 · `tasks/prd-discursiva-e-redacao/1_task.md`

**VEREDITO: APROVADO**

**Escopo:** respeitado. As seis subtarefas foram feitas. Três coisas foram adiantadas de outras tarefas, e as três estão registradas na tabela de divergências com o lugar na spec:
- as leituras do arquivo do titular e o caso de `arquivo-do-titular.int.test.ts`, que eram da 10.0;
- a nova ordem de limpeza em `sessao.fixture.ts`;
- as duas linhas novas em `tabelas-do-nucleo.mjs`.

**Aderência à Tech Spec:** ok. Cada divergência do `1_task.md` aparece também na `techspec.md` e no `cenarios.md`:
- `mostrar_rubrica` aceita em `atividade_aplicada`, só como `boolean`: §7b(c) da spec e §1 dos cenários.
- O arquivo do titular entrando na 1.0: §7 ("Arquivo do titular"), §5 dos cenários e uma nota no `10_task.md`.
- Os três índices pela pessoa: §7c ("Índices") e §5 dos cenários.
- O que o gatilho da validação entende por "do lote" e por "não vazia" (`texto ~ '\S'`): §3 e §1 dos cenários (RF15).
- A ordem da limpeza de teste e o `tabelas-do-nucleo`: §3, §1 (RF15) e §4 dos cenários.

A migration segue o §3: a semente entra em passos (a coluna sem default, o default à parte, o preenchimento das aplicações antigas, depois o check `NOT VALID` e o `VALIDATE`), com o comentário sobre a trava. As FKs compostas para a tentativa apagam em cascata, a FK para a validação é `(escola, id, aplicação)`, e os três gatilhos estão lá. O gatilho de imutável deixa passar o `delete` quando a tentativa já não existe, que é o caso da cascata, e o comentário explica isso.

**Portão local:** carimbo válido ("portão local válido para o código atual: typecheck, lint, segredo, dependencias, unidade, alvo").

**Bloqueantes:** nenhum.

**Recomendações:**
1. `tasks/prd-discursiva-e-redacao/1_task.md:93`: a seção "Fora do escopo" ainda diz "arquivo do titular (10.0)", o que contradiz a divergência registrada no mesmo documento. Ajustar o texto para "o que a 10.0 confere com as rotas da 9.0".
2. `packages/core/src/titular/leitura-do-titular.ts:368`: no arquivo do aluno, a versão substituída e a que vale saem as duas como `aprovada_pelo_professor`. A diferença só aparece comparando o número da `versao`. A spec não pede essa distinção, mas um estado próprio para a substituída deixaria o arquivo mais legível, como já acontece com `substituida_por_nova_correcao` em `correcao`. Fica para a 10.0 avaliar.
3. `apps/api/test/sessao.fixture.ts:43`: o comentário passou da largura das linhas vizinhas e ficou difícil de ler. Quebrar a linha.
4. Outros fixtures inserem `validacao_do_lote` e a limpam por cascata ou em outra ordem: `apps/api/test/escola-tutor.fixture.ts`, `apps/api/test/atividade.fixture.ts` e `e2e/support/*.ts`. Hoje nada quebra, porque nenhum deles grava uma correção de discursiva aprovada. Quando as tarefas 6.0 a 9.0 gravarem uma, conferir que a validação só é apagada depois da tentativa.

## test-engineer · 1ª rodada · APROVADO · 2026-12-05 19:46:21 · `tasks/prd-discursiva-e-redacao/1_task.md`

VEREDITO: APROVADO

Cenários exigidos:
- **Caminho feliz:** o professor e a coordenação gravam a correção. A pendente muda, é aprovada e pode ser apagada. A validação passa quando toda resposta escrita tem correção, e a pendente basta. Uma aplicação gravada antes da `0075` ganha a sua semente e continua encerrando e mudando de janela. O código anterior continua gravando sem a semente.
- **Casos de borda:**
  - "Nota alterada depois de lançada": a aprovada não muda nem sai, e o que muda é uma versão nova.
  - "Aluno que perdeu a avaliação": resposta sem linha, ou só com espaço, tabulação e quebra de linha, conta como em branco.
  - Colega cuja resposta está num lote rejeitado.
  - Mesmo aluno em outra aplicação.
  - Ano vencido ao lado de um ano ainda no prazo, que é o caso da virada de ano.
  - Atividade só discursiva, com `total = 0`.
  - Limites de 5.000, 3.000 e de 1 a 20, contados em caracteres e não em bytes.
- **Permissão:** `corrigida_por` nulo, um aluno no lugar do autor e professor de outra escola são recusados, também na troca do autor por `update`.
- **Isolamento:** resposta ou correção com a escola trocada, `validacao_id` de outra escola, escola B no expurgo e no arquivo do titular.
- **Concorrência:** duas pendentes gravadas em paralelo por duas conexões. A correção que liberou a validação fica travada (`for share`) até o commit; o teste prova isso com uma segunda conexão e `lock_timeout`, e o resultado não depende de a máquina estar folgada.

Cobertos: todas as 17 linhas da tabela "Testes que provam a regra" têm o caso citado pelo nome. Conferi linha a linha, também os itens separados por ponto e vírgula:
- `packages/core/src/db/schema/discursiva.int.test.ts`
- `packages/core/src/db/migracao-f6c.int.test.ts`
- `apps/worker/test/expurgo-da-escola.int.test.ts`
- `apps/api/test/ciclo-de-vida.int.test.ts`
- `packages/core/src/db/schema/mvp/mvp-tables.int.test.ts`
- `apps/api/test/arquivo-do-titular.int.test.ts`
- `packages/core/src/titular/leitura-do-titular.test.ts`

Os 59 blocos de mutação batem com o `git diff`, e cada cláusula nova de condição tem o seu bloco. As três que ficaram sem bloco estão justificadas: as de escola e de ano dentro dos gatilhos e o `t.escola_id` nas leituras não mudam o resultado, porque os ids da aplicação e do aluno já são únicos.

Os blocos que conferi ficam vermelhos pelo motivo certo:
- O default volátil reescreve a tabela, e o teste vê o arquivo dela mudar no disco.
- Sem o `UPDATE`, o `VALIDATE` falha e a migration não roda.
- Sem o `for share`, o `delete` da outra conexão passa direto.
- Sem a cláusula do aluno ou da aplicação na leitura da tentativa, o gatilho acha a tentativa do colega ou a de outra aplicação e recusa a cascata.

Rodei `npx vitest run --project integracao` nos dois arquivos novos: 25 de 25 verdes. Não há `.skip`, `.only`, teste comentado nem mock. Nenhum teste passa por IA.

Bloqueantes: nenhum

Recomendações:
1. `discursiva.int.test.ts:159-183`: o caso "o schema do Drizzle e a migration 0075 dizem o mesmo" compara checks, nomes, colunas e condição dos índices. Não compara:
   - se o índice é único: `uniqueIndex` trocado por `index` em `discursiva.ts:43` ou `:103` passa, porque o teste procura só `USING btree (...)`;
   - as FKs: o `.onDelete('cascade')` e a FK da validação em `discursiva.ts`;
   - a unicidade nova em `validacao-do-lote.ts:67`.

   Uma diferença dessas no schema passaria sem ninguém ver e voltaria no próximo `db:gerar`.
2. O `cenarios.md` §4, terceira linha, exige a mutação "tirar uma das duas linhas" de `tools/guardas/tabelas-do-nucleo.mjs`. Ela não tem linha na tabela de testes da tarefa. O caso que a cobre já existe e a unidade inteira roda no portão: `tools/guardas/tabelas-do-nucleo.test.ts › tem toda tabela que o núcleo exporta`. Vale citá-lo na tabela.
3. `migracao-f6c.int.test.ts:142-148`: o "só expande" confere que `atividade_aplicada` não foi reescrita, mas não confere `correcao`, que também troca de check com `NOT VALID` e `VALIDATE`.
4. Em `expurgo-da-escola.int.test.ts:762-767` e `ciclo-de-vida.int.test.ts:537-542`, as versões aprovadas não levam `validacao_id`, que é o formato real depois da 6.0. O `arquivo-do-titular` já usa esse formato. Ligar a validação aqui também provaria a cascata com a FK da validação preenchida.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-05 20:08:33 · `tasks/prd-discursiva-e-redacao/1_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum

Nesta rodada, conferi só o diff desde a 1ª, que foi aprovada sem correções exigidas. O diff aplica recomendações da rodada anterior e não abre escopo novo.

- **Recomendações do `test-engineer`:**
  - **Índices e FKs:** o caso dos índices em `packages/core/src/db/schema/discursiva.int.test.ts` passou a conferir se o índice é único. Um caso novo confere as FKs, com o que fazem ao apagar, e a unicidade nova de `validacao_do_lote`. A unicidade comparada é a única declarada em `validacao-do-lote.ts:67`, então a igualdade não pega nada das migrations antigas.
  - **`correcao` não reescrita:** `packages/core/src/db/migracao-f6c.int.test.ts` passou a conferir isso também.
  - **Validação ligada nos testes:** `ciclo-de-vida.int.test.ts` e `expurgo-da-escola.int.test.ts` agora ligam as versões aprovadas a uma validação do lote de verdade. A contagem de aprovadas exige `validacao_id`.
  - **Linha que faltava:** a linha de `tabelas-do-nucleo` entrou na tabela de testes de `1_task.md`.
- **Mutações:** os 8 blocos novos casam com os casos acrescentados (59 + 8 = 67 blocos).
- **Recomendações do `revisor-geral`:**
  - "Fora do escopo" (`1_task.md:94`) já não contradiz a divergência do arquivo do titular.
  - O comentário de `apps/api/test/sessao.fixture.ts:41-46` foi quebrado na largura das linhas vizinhas.
- **`TODO.md`:** as recomendações sem aplicar foram registradas com dono. Cada dono bate com o título da tarefa: 8.0 aprova o lote, 10.0 cuida do arquivo do titular, 13.0 é a tela Corrigir.

Recomendações:
- O check `(aprovada_em is null) = (validacao_id is null)` em `correcao_discursiva` foi adiado para a 8.0, pelo `TODO.md`. Ele é barato e fecha um caminho em que a versão aprovada fica sem quem validou o lote (D56). Vale a 8.0 abrir com ele, antes da rota, e não depois.
- `tasks/prd-discursiva-e-redacao/1_task.md`: a seção "Recomendações sem aplicar" ficou vazia, e as recomendações foram para o `TODO.md`. Uma linha apontando para lá evita que alguém leia a seção como se não houvesse nada pendente.

## test-engineer · 2ª rodada · APROVADO · 2026-12-05 20:09:30 · `tasks/prd-discursiva-e-redacao/1_task.md`

VEREDITO: APROVADO

Cenários exigidos: os mesmos da 1ª rodada, sem mudança de escopo. Nesta rodada conferi o diff desde a rodada aprovada. Ele fecha as quatro recomendações que eu tinha deixado:
1. o caso schema × migration passa a conferir a unicidade dos índices, as FKs com o que fazem ao apagar e a unicidade nova da validação;
2. a mutação do `tabelas-do-nucleo` ganhou linha na tabela de testes;
3. o "só expande" passa a conferir também que `correcao` não é reescrita;
4. as versões aprovadas no expurgo e no ciclo de vida passam a levar `validacao_id`.

Cobertos:
- **Linha nova da tabela de testes:** as duas tabelas em `tabelas-do-nucleo.mjs` citam `tools/guardas/tabelas-do-nucleo.test.ts › tem toda tabela que o núcleo exporta`. O caso existe com esse nome, e as duas linhas estão na lista (`correcaoDiscursiva` na 32, `respostaDiscursiva` na 67).
- **Os 8 blocos novos de mutação (de 59 para 67)** batem com o diff, e cada um fica vermelho pelo motivo certo:
  - **`uniqueIndex` trocado por `index` (os dois):** o teste agora procura `CREATE UNIQUE INDEX "<nome>" ON "<tabela>"`, então a troca quebra a igualdade.
  - **`onDelete('cascade')` retirado (as duas FKs da tentativa):** sem ele o Drizzle fica com `no action`, e a migration diz `ON DELETE cascade`. O teste monta o comando inteiro da FK a partir de `chave.reference()`.
  - **FK da validação sem a aplicação, e unicidade da validação sem a aplicação:** o texto das colunas muda, e o comando gerado deixa de bater com o da migration.
  - **Coluna com default volátil em `correcao`:** reescreve a tabela, e `arquivoDaTabela('correcao')` muda. As asserções que vêm antes continuam passando, porque o filtro de colunas novas só olha `atividade_aplicada.`. Então o vermelho cai na asserção nova.
  - **`respostaDiscursiva` tirada do `tabelas-do-nucleo.mjs`:** o caso "tem toda tabela" fica vermelho.
- **Expurgo e ciclo de vida:** agora inserem a validação do lote, marcam a entrega como `aprovada` e ligam as versões aprovadas pela FK `(escola, validacao_id, aplicação)`. Os dois conferem o resultado:
  - o ciclo de vida exige 4 versões ligadas à validação antes de eliminar e `[0, 0]` depois;
  - o expurgo só conta como aprovada a versão que tem `aprovada_em` e `validacao_id`, e conta zero no ano vencido.

  Isso prova que a cascata passa com a FK da validação preenchida.

O que rodei, tudo verde:
- `npx vitest run --project integracao` em `discursiva.int.test.ts` e `migracao-f6c.int.test.ts`: 26/26.
- O mesmo em `ciclo-de-vida.int.test.ts` e `expurgo-da-escola.int.test.ts`: 205/205.
- `tools/guardas/tabelas-do-nucleo.test.ts`: 3/3.

Não há `.skip`, `.only`, teste comentado nem mock, e nenhum teste passa por IA.

Bloqueantes: nenhum.

Recomendações:
1. O check `(aprovada_em is null) = (validacao_id is null)` foi para o `TODO.md`, com a 8.0 como dona, e por isso esta tarefa não tem caso para ele. Quando a 8.0 o criar, precisa entrar com um caso nos dois sentidos (aprovada sem validação, validação sem aprovação) e com o bloco de mutação de cada um.
2. O caso das FKs em `packages/core/src/db/schema/discursiva.int.test.ts:180-193` compara a FK pelo nome passado por `emSnake`. Se alguém mudar o nome no schema para camelCase, o teste continua passando, mas o `db:gerar` gera um nome diferente. É risco baixo, porque os nomes hoje já são snake_case, e fica só registrado.

Arquivos auditados:
- .processo/ordens/1_task-r2.diff
- packages/core/src/db/schema/discursiva.int.test.ts
- packages/core/src/db/migracao-f6c.int.test.ts
- apps/api/test/ciclo-de-vida.int.test.ts
- apps/worker/test/expurgo-da-escola.int.test.ts
- tools/guardas/tabelas-do-nucleo.test.ts
- tasks/prd-discursiva-e-redacao/1_task.md
