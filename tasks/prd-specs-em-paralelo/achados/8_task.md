# Achados das revisões — `tasks/prd-specs-em-paralelo/8_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## privacy-guardian · 1ª rodada · APROVADO · 2027-01-02 05:24:45 · `tasks/prd-specs-em-paralelo/8_task.md`

VEREDITO: APROVADO

Auditei por leitura: o diff inteiro, os arquivos novos e as 67 linhas do arquivo de diferenças. Não rodei a suíte nem as mutações, porque os ambientes de teste 0 a 3 estavam de pé, em uso ou mantidos.

**Campos pessoais tocados:** nenhum. Não há migration, coluna, DTO, rota, tela nem exportação nova. `esquema-e-banco.diferencas.json` guarda só texto de catálogo do Postgres (restrição, índice, gatilho, função), sem linha de dado.

**Fora da tabela de dados do docs/lgpd.md:** nada novo. A diferença aceita `coluna material.licenciante` já existia, mantida pela `0065`. Ela guarda o licenciante do material, não aluno, e nenhum código a lê ou grava.

**Autorização por objeto:** não se aplica, a tarefa não cria nem altera rota.
- Os gatilhos que seguram essa regra no banco passam a ser vigiados pelo nome e pelo texto. Exemplos: `exigir_usuario_da_escola`, `exigir_equipe_da_escola`, `pedido_titular_imutavel` e `auditoria_autor_da_escola`.
- Perder um deles numa junção de migrations agora reprova, o que é ganho para a regra 20.

**Logs:** limpos.
- A saída traz só o número do ambiente, o número ou o instante da migration, o nome da spec e o comando do compose.
- A recusa de endereço remove a senha (`semSenha`, em `tools/ci/banco-do-ambiente.ts`), e há teste que prova isso.
- As leituras do banco se limitam a `hash` e `created_at` de `drizzle.__drizzle_migrations`.

**Auditoria:** não se aplica, nenhuma ação sobre dado de aluno, nota ou permissão.

**Envio externo:** nenhum.

**Seed/fixture:** sintético. Os testes criam tabelas mínimas, sem nome nem matrícula, e os bancos temporários são apagados no `afterAll`.

**Destruição de dado:** o `down --volumes` está contido.
- Ele só alcança o projeto do compose de teste, com endereço fixo em `127.0.0.1`.
- Endereço diferente do esperado é recusado antes de qualquer `docker`.
- O banco de desenvolvimento continua com recriação manual, como diz o guia.

**Pergunta de fechamento:** a tarefa não muda o que o sistema guarda nem para onde envia, então a resposta sobre o titular segue a mesma.

**Bloqueantes:** nenhum

**Recomendações:**
- `packages/core/src/db/esquema-e-banco.int.test.ts`, consulta `gatilho`: incluir `g.tgenabled` no texto comparado. `pg_get_triggerdef` não mostra gatilho desligado, então um `ALTER TABLE ... DISABLE TRIGGER` esquecido numa migration passaria verde. Isso valeria até para `pedido_titular_imutavel` e `auditoria_autor_da_escola`.
- No mesmo arquivo, consulta `função`: comparar `pg_get_functiondef(p.oid)` no lugar de `p.prosrc`. Hoje uma mudança para `SECURITY DEFINER` ou no `search_path` da função não aparece.

## conformidade-reviewer · 1ª rodada · APROVADO · 2027-01-02 05:24:45 · `tasks/prd-specs-em-paralelo/8_task.md`

```
VEREDITO: APROVADO
Caminhos de escrita em Nota: nenhum criado ou alterado (não há tabela `nota`; o diff é de ferramenta de teste, documento e spec) — todos com autor humano? sim, no que o diff alcança
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok (nenhum fluxo alterado)
Supervisão do tutor: ok (não tocada)
Autonomia declarada e visível: sim (não tocada)
Bloqueantes: nenhum
Recomendações: 2, abaixo
```

**O que conferi**
- **Nenhum gatilho ou função da regra 70 mudou.** O diff não altera migration, esquema, prompt, rota nem tela. A tarefa reforça a regra: se uma junção de migrations perder uma dessas proteções, a integração fica vermelha.
- **As travas de autoria e aprovação estão nas diferenças aceitas.** O arquivo é `packages/core/src/db/esquema-e-banco.diferencas.json`. Cada uma tem o texto e o motivo:
  - decisão da entrega por alguém da equipe da escola;
  - lote aprovado só com validação registrada (D56);
  - destaques abertos antes de confirmar o lote (D33);
  - discursiva corrigida por pessoa, e correção aprovada imutável (D55);
  - versão adaptada aplicada só com a entrega aprovada.
- **Nenhuma das 67 aceitas esconde perda de proteção da regra 70.** Nas restrições com texto nos dois bancos, a única diferença é `NOT VALID` ou a lista de colunas do `ON DELETE SET NULL`. Os outros dois casos com texto diferente são índices, sem relação com esta regra.
- **A comparação é pelos dois textos.** Afrouxar uma dessas funções sem atualizar a linha dela reprova. Atualizar a linha aparece no diff para revisão.
- **A recriação do banco só vale no ambiente de teste.** Endereço que não é o do compose é recusado antes de qualquer `docker`, então nenhum registro de aprovação ou auditoria de escola é alcançado.

Não rodei os testes de integração; o parecer vem da leitura do código, dos casos e das migrations. O prompt não trouxe fotos, e a tarefa não tem tela.

**Recomendações**
1. **Gatilho desligado passa verde.** Em `packages/core/src/db/esquema-e-banco.int.test.ts:51`, o texto vem de `pg_get_triggerdef`, que não diz se o gatilho está ligado. Uma migration com `DISABLE TRIGGER` em `entrega_lote_aprovado_com_validacao` não seria vista. Hoje nenhuma migration faz isso. Basta acrescentar `g.tgenabled::text` ao texto.
2. **Só o corpo da função é comparado.** Na linha 58 do mesmo arquivo, `p.prosrc` não traz linguagem, `security definer` nem `search_path`. `pg_get_functiondef` cobriria a definição inteira das funções que guardam a aprovação.

## tenancy-guardian · 1ª rodada · APROVADO · 2027-01-02 05:25:27 · `tasks/prd-specs-em-paralelo/8_task.md`

VEREDITO: APROVADO

**Tabelas verificadas:** nenhuma tabela, migration ou coluna nova. Conferi as 67 diferenças de `packages/core/src/db/esquema-e-banco.diferencas.json`:
- **28 pares com os dois textos.** As chaves estrangeiras compostas mantêm `escola_id` nos dois lados. O `SET NULL (coluna)` anula só a referência e preserva o `escola_id`. Fora `coluna material.licenciante`, que não tem par no esquema, os textos divergem só por `NOT VALID`, `SET NULL (coluna)`, `NULLS NOT DISTINCT` e o `INCLUDE` de `consumo_ia_mes_idx`.
- **26 gatilhos e 13 funções só nas migrations.** As funções que consultam tabela de domínio filtram por `escola_id` da linha. O trecho final de `exigir_discursivas_do_lote_corrigidas()` eu não li.
- Nenhuma diferença aceita esconde perda de isolamento.

**Queries verificadas:**
- As de `tools/ci/banco-do-ambiente.ts` leem só `drizzle.__drizzle_migrations`. Endereço diferente do banco do ambiente é recusado antes de qualquer `docker`.
- As de `packages/core/src/db/esquema-e-banco.int.test.ts` leem só o catálogo do Postgres, sem linha de domínio.
- Não há repository, endpoint, `@Unscoped()` nem consulta da camada de rede nesta tarefa.

**Teste de isolamento:** presente e efetivo, na forma que cabe aqui, já que não há módulo de domínio novo. O RF9.11 tira do `.sql` a chave composta com `escola_id` (`entrega_substitui_da_aplicacao_fk`), deixa o snapshot em dia e exige vermelho com o nome do objeto. Sem a consulta de restrições, ele quebra. O RF9.13 faz o mesmo com `exigir_equipe_da_escola()` e com o gatilho `auditoria_autor_da_escola`. Rodei os dois arquivos de integração no ambiente 2: 26 de 26 verdes.

**Bloqueantes:** nenhum

**Recomendações:**
- `packages/core/src/db/esquema-e-banco.int.test.ts`, consulta `gatilho`: incluir `g.tgenabled` no texto. `pg_get_triggerdef` não mostra gatilho desligado, então um `DISABLE TRIGGER` num gatilho de escola passaria verde. Nenhuma migration atual faz isso.
- Mesmo arquivo, consulta `função`: comparar `pg_get_functiondef(p.oid)` em vez de só `prosrc`. Hoje uma função refeita com `SECURITY DEFINER` ou outro `search_path` e o mesmo corpo não aparece. Nenhuma migration atual usa isso.
- Mesmo arquivo: comparar também a definição das views e as políticas de RLS se alguma entrar no banco. Hoje não há nenhuma, e das views só as colunas seriam comparadas.

## revisor-geral · 1ª rodada · APROVADO · 2027-01-02 05:25:28 · `tasks/prd-specs-em-paralelo/8_task.md`

VEREDITO: APROVADO

Escopo: respeitado. As subtarefas 8.1 a 8.6 estão feitas e nada invade a 9.0 nem a 5.0.

Aderência à Tech Spec: ok (§5.2, defesas 2 e 3). A única divergência declarada, a segunda forma do texto do banco recriado, está no `cenarios.md`, partes A e D. A Tech Spec não fixa esse texto.

Portão local: carimbo válido (typecheck, lint, segredo, dependências, unidade, alvo).

Bloqueantes: nenhum.

Recomendações:

1. **O e2e pode derrubar volumes sem a trava do ambiente.**
   - Onde: `tools/ci/prazo-do-e2e.ts`, `etapaDoBancoDoAmbiente`. O `integracao.setup.ts` chama `prepararBancoDoAmbiente` dentro de `tomarTravaDoAmbiente`; a etapa do e2e chama sem ela.
   - Efeito: o e2e só entra na fila de carga, e o `vitest` avulso não entra nessa fila. No ambiente 0, dividido pelo térreo e pelos andares de spec, o e2e de um checkout pode rodar `down --volumes` no meio da integração de outro.
   - Por que não bloqueia: o `up` do e2e já atrapalhava essa corrida antes, porque sobe workers que consomem os jobs, e o dado é sintético.
   - Sugestão: tomar a trava em volta da etapa, ou registrar o motivo de não tomar.

2. **O novo `up` do e2e perdeu a proteção contra a queda do daemon.**
   - Onde: `tools/ci/banco-do-ambiente.ts`, `ambienteDoCheckout().compose`.
   - Efeito: ele usa `spawnSync` direto. O `etapaCompose('up', …)` passa por `subirComODaemonDeVolta`, criado depois do vermelho de 14/12/2026. Agora o primeiro contato do e2e com o Docker na esteira falha de vez com "Cannot connect to the Docker daemon", sem repetir.

3. **Sem `flock`, a integração e o e2e param no ambiente 0.**
   - Onde: `tools/ci/banco-do-ambiente.ts`, `recusarSeOValidadorEDeOutra`.
   - Efeito: `comAMaquina` recusa quando não há `flock` ou quando a pasta de qualquer andar sumiu. Nos mesmos casos sem `flock`, a trava do ambiente e a fila de carga seguem e avisam.
   - Sugestão: se a recusa é de propósito, dizer isso no guia, com o remédio (`util-linux`, `git worktree prune`).

4. **A mensagem do banco recriado confunde quando a migration tem o mesmo número.**
   - Onde: `tools/ci/banco-do-ambiente.ts`, `textoDoBancoRecriado` e `nomeDaAplicada`.
   - Efeito: se só o SQL mudou, a saída diz "ele tinha a 0001, que não está no diário deste checkout", e a 0001 está lá. O próprio caso "a mesma migration com outro SQL é outra" fixa esse texto.
   - Sugestão: um texto próprio, como "a 0001 com outro conteúdo".

5. **Os motivos de `ON DELETE SET NULL (coluna)` não citam a migration.**
   - Onde: `packages/core/src/db/esquema-e-banco.diferencas.json`. Os demais motivos citam o número.
   - Sugestão: acrescentar o número (0019 a 0022, 0031, 0040, 0045, 0052, 0056 e 0060).

6. **A lista de arquivos do `8_task.md` não bate com o que mudou.**
   - `tools/ci/e2e.ts` consta como alterado e não mudou, porque a chamada entrou por `etapasDoE2e`.
   - `tools/ci/subida-do-compose.test.ts` mudou e não consta.

7. **Uma linha ficou fora da quebra do documento.** No `cenarios.md`, parte A, "Banco do ambiente", a linha que começa em "sobra pelo número" passou da largura usada no resto.

## infra-guardian · 1ª rodada · REPROVADO · 2027-01-02 05:25:43 · `tasks/prd-specs-em-paralelo/8_task.md`

VEREDITO: REPROVADO
Caminho quente tocado: nenhum (preparo dos testes, esteira e ambiente local; nada em produção)
Rate limit: ok (não se aplica, nenhuma rota)
Fila e prioridade: ok (não se aplica, nenhum job)
Concorrência: corrida em `tools/ci/prazo-do-e2e.ts:139-154`
Índice e paginação: ok (nenhuma query de produto)
Degradação de IA: não se aplica
Migration: não se aplica (nenhuma nova; as 67 diferenças estão com motivo)
Métrica e alerta: ok (não se aplica)

**Bloqueantes:**

1. **`tools/ci/prazo-do-e2e.ts:139-154` (com `tools/ci/e2e.ts:9` e `tools/ci/banco-do-ambiente.ts:116-121`): o e2e derruba o banco do ambiente sem ter a trava do ambiente.**

   - **O que está errado:**
     - A etapa `banco do ambiente` lê as aplicadas, decide e roda `down --volumes`. É o padrão "busca, verifica, grava" sem trava (regra 80, item 7).
     - Só a integração e as mutações do portão tomam a trava (`tools/testes/integracao.setup.ts:41`, `tools/processo/portao-local.ts:286`). O e2e toma só a fila de carga, e a integração rodada direto não toma essa fila. Os dois não se excluem.
     - O próprio `integracao.setup.ts` diz que a trava vem antes do primeiro `docker` porque o `down` derrubaria o banco de quem está rodando.
   - **Como acontece:** duas specs dividem o ambiente 0, que é o caso desta funcionalidade.
     - A integração da spec A roda e a B chama `npm run test:e2e`. As migrations da A não são prefixo do diário da B, e o banco da A cai no meio da corrida.
     - No sentido inverso, o e2e da A está rodando e a B roda `npx vitest run --project integracao`. A trava está livre, e o ambiente inteiro do e2e cai.
     - Antes desta tarefa, o e2e não derrubava volume no início, e a integração só o fazia com `EDUCA_BANCO_NOVO=1`. A vez do Validador não cobre nenhum dos dois casos.
   - **Conferido:** com a trava ocupada por outro processo e um `docker` falso no `PATH`, a etapa seguiu direto para `docker compose ... up --detach --wait postgres`, sem esperar. O `down` em si eu não executei; ele vem da leitura do código.
   - **Correção exigida:**
     - O e2e toma `tomarTravaDoAmbiente(arquivoDaTrava(PROJETO_TESTE))` antes da etapa do banco e a segura até o fim dos testes e do encerramento, verde ou vermelho. Segurar só durante a etapa não resolve o sentido inverso.
     - A ordem é fila de carga e depois trava do ambiente, a mesma do portão.
     - Falta o teste que a prove: com a trava ocupada, nenhum `docker` roda; ela fica tomada durante os testes e é solta quando uma etapa falha. Com a mutação correspondente.

**Recomendações:**

- **`tools/ci/banco-do-ambiente.int.test.ts:46-53,103`: porta na faixa efêmera.** `portaLivre()` sorteia a porta nessa faixa, e os casos de recriação a soltam e publicam de novo. É a classe de falha de `tasks/correcoes/2026-09-23-porta-do-teste-na-faixa-efemera.md` ("address already in use"). Escolha uma porta livre abaixo de 32768, fora das usadas pelos ambientes.
- **`tools/testes/integracao.setup.ts:43`: `EDUCA_BANCO_NOVO=1` deixou de recuperar volume quebrado.** O preparo exige o Postgres saudável antes do `down`. Com volume incompatível (troca de versão da imagem, por exemplo), o `up --wait` falha e o `down` nunca roda. Com a variável ligada, faça só a recusa do endereço e do Validador antes do `down`.
- **`tools/ci/banco-do-ambiente.ts:59`: sem `flock`, o ambiente 0 agora recusa.** A trava do ambiente e a fila de carga seguem com aviso nesse caso. Alinhe os comportamentos ou registre a diferença no guia.
- **`tools/ci/banco-do-ambiente.ts:41`: o `up` daqui não repete quando o daemon do Docker cai.** O `etapaCompose` repete (`subirComODaemonDeVolta`), e no e2e da esteira este passou a ser o primeiro `up`.
- **`packages/core/src/db/esquema-e-banco.int.test.ts:57-62`: a função se compara só pelo corpo (`prosrc`).** Perder `security definer`, `search_path` ou a volatilidade passa calado. `pg_get_functiondef` cobriria. O gatilho desabilitado (`tgenabled`) também não aparece. O `cenarios.md` define "pelo corpo", então a mudança passa pela spec.

## test-engineer · 1ª rodada · APROVADO · 2027-01-02 05:26:16 · `tasks/prd-specs-em-paralelo/8_task.md`

VEREDITO: APROVADO

Rodei os testes da tarefa e todos passaram: unidade 36 de 36 e integração 26 de 26, esta contra Postgres de verdade. `mutacoes.ts --faltando` não lista nenhuma linha nova sem bloco. Não refiz as mutações, que são do portão. Não alterei nenhum arquivo.

**Cenários exigidos:** RF9.11, RF9.12 (três casos), RF9.13 (dois casos), RF9.14 (recria; mantém prefixo, diário inteiro e banco sem tabela; recusa endereço; recusa a vez do Validador), RF9.15 (os dois preparos), guarda do alvo (banco vazio e arquivo ausente), Parte D e Parte E.

**Cobertos:** todos, cada um com o teste citado pelo nome no documento.
- **RF9.11:** monta um banco pelas migrations sem a instrução da chave, confere que o snapshot ainda a tem e afirma o nome exato do objeto. Comparar só o snapshot não passaria.
- **RF9.12 e RF9.13:** cada estrago é aplicado no banco real e desfeito com `rollback`. A asserção é a lista inteira de problemas, e não "algo falhou".
- **RF9.14:** prova o que sobra no volume, num projeto do compose próprio. Inclui `down` que falha, SQL diferente com o mesmo `when`, `when` diferente com o mesmo SQL e registro da máquina ilegível.
- **RF9.15:** prova a ordem das chamadas nos dois preparos, e que o erro interrompe a etapa. O módulo falso ali não esconde a regra, que tem teste próprio com Postgres.
- **Permissão:** coberta pelas recusas de endereço e de vez do Validador.
- **Isolamento entre escolas:** não se aplica em execução, porque a tarefa não cria consulta de dado de escola. A chave composta com `escola_id` é o caso do RF9.11.
- **Diferenças aceitas:** são 67, como a spec diz, e o teste exige motivo escrito em cada uma.
- Não há `.skip`, teste comentado nem provedor de IA.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **O e2e não toma a trava do ambiente.** Só `tools/testes/integracao.setup.ts:41` e `tools/processo/portao-local.ts:286` a tomam. A etapa nova em `tools/ci/prazo-do-e2e.ts:139` pode rodar `down --volumes`. Um e2e avulso, de outro checkout no mesmo ambiente, derrubaria o banco de uma integração em curso. Sugiro tomar a trava também ali, com um caso em paralelo, ou registrar no `TODO.md` com dono.
2. **O catálogo não vê o gatilho desligado.** `pg_get_triggerdef` não mostra `DISABLE TRIGGER`. Nenhuma migration usa isso hoje. Incluir `g.tgenabled` no texto, em `packages/core/src/db/esquema-e-banco.int.test.ts:51`, fecharia o buraco com um caso.
3. **O texto da função é só o corpo (`prosrc`).** É o que o `cenarios.md` pede, mas uma troca para `SECURITY DEFINER` ou de volatilidade passaria calada. `pg_get_functiondef` cobriria.
4. **"Arquivos previstos" do `8_task.md` não bate com o diff.** Lista `tools/ci/e2e.ts`, que não mudou porque a fiação ficou em `prazo-do-e2e.ts`. Omite `tools/ci/subida-do-compose.test.ts`, que mudou.
5. **Caso extra:** a recusa no ambiente 0 é testada a partir de `spec/a` e `develop`. Falta a linha de outra spec (`spec/a--l2` com a vez de `b`).

Arquivos relevantes:
- tools/ci/banco-do-ambiente.ts
- tools/ci/banco-do-ambiente.int.test.ts
- tools/ci/prazo-do-e2e.ts
- tools/testes/integracao.setup.ts
- packages/core/src/db/esquema-e-banco.int.test.ts
- tasks/prd-specs-em-paralelo/8_task.md

## tenancy-guardian · 2ª rodada · APROVADO · 2027-01-02 05:53:04 · `tasks/prd-specs-em-paralelo/8_task.md`

```
VEREDITO: APROVADO
Tabelas verificadas: nenhuma tabela nova nem alterada no diff. Em packages/core/src/db/esquema-e-banco.diferencas.json, as chaves e os textos comparados são os mesmos da rodada 1 e só os motivos mudaram. Nas 17 chaves compostas com `escola_id` e `ON DELETE SET NULL (coluna)`, a migration citada no motivo é a que cria a restrição.
Queries verificadas: a consulta de gatilho de packages/core/src/db/esquema-e-banco.int.test.ts:50-56, que agora acusa gatilho desligado. Ela lê só o catálogo do Postgres, no banco de teste. Nenhum repository, endpoint nem `@Unscoped()` novo ou alterado. tools/ci/banco-do-ambiente.ts continua recusando endereço que não é o do compose do ambiente.
Teste de isolamento: presente e efetivo. A tarefa não cria módulo de domínio, então não se exige teste escola A contra escola B. O que protege o escopo aqui é o RF9.11, que fica vermelho sem a chave composta com `escola_id`, e o caso novo do RF9.13, que fica vermelho com `auditoria_autor_da_escola` desligado. Conferi por leitura, sem rodar os testes.
Bloqueantes: nenhum
Recomendações: nenhuma nova. As duas da 1ª rodada (`pg_get_functiondef`; views e políticas de RLS) estão no TODO.md, com dono.
```

## privacy-guardian · 2ª rodada · APROVADO · 2027-01-02 05:53:08 · `tasks/prd-specs-em-paralelo/8_task.md`

VEREDITO: APROVADO

Auditei o diff desde a 1ª rodada, por leitura. Os arquivos rastreados pelo git estão iguais aos desse diff. Os novos, ainda sem `git add`, eu não comparei com ele. Não rodei a suíte nem as mutações.

**Campos pessoais tocados:** nenhum. Não há migration, coluna, DTO, rota, tela nem exportação nova. Em `esquema-e-banco.diferencas.json` só mudou o texto do motivo, que agora cita o número da migration.

**Fora da tabela de dados do docs/lgpd.md:** nada novo.

**Autorização por objeto:** não se aplica, porque nenhuma rota foi criada ou alterada.

**Logs:** limpos.
- As mensagens da trava trazem só o caminho do arquivo de trava.
- O `e2e-trava.test.ts` grava apenas as linhas de comando de `docker`, `npm` e `npx` falsos, numa pasta temporária apagada no fim.
- A recusa de endereço continua sem a senha.

**Auditoria:** não se aplica, sem ação sobre dado de aluno, nota ou permissão.

**Envio externo:** nenhum.

**Seed/fixture:** sintético. Os testes usam só credenciais fictícias e endereços `.invalid`. Os achados e o índice, que vão para o repositório público, não trazem dado de pessoa.

**Correções da 1ª rodada:** eu não exigi nenhuma. Das minhas duas recomendações:
- **Gatilho desligado:** feita. A consulta agora inclui `tgenabled`, e há um caso que desliga `auditoria_autor_da_escola` e exige vermelho, com a mutação correspondente.
- **Função comparada por `pg_get_functiondef`:** registrada no `TODO.md`, com o Arquiteto como dono. O motivo é válido: muda o contrato do `cenarios.md`, e nenhuma migration atual usa `SECURITY DEFINER`, segundo o registro.

**Destruição de dado:** segue restrita ao compose de teste. A trava nova do e2e não amplia o alcance do `down --volumes` e impede que uma corrida derrube o banco de outra no mesmo ambiente. Sem `flock`, ela só avisa, como o guia agora diz.

**Pergunta de fechamento:** a tarefa não muda o que o sistema guarda sobre um aluno nem para onde envia, então a resposta à secretaria segue a mesma.

**Bloqueantes:** nenhum

**Recomendações:** nenhuma nova

## conformidade-reviewer · 2ª rodada · APROVADO · 2027-01-02 05:53:15 · `tasks/prd-specs-em-paralelo/8_task.md`

```
VEREDITO: APROVADO
Caminhos de escrita em Nota: nenhum criado ou alterado neste diff — todos com autor humano? sim (nada muda em relação à 1ª rodada)
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok
Supervisão do tutor: ok (não tocada)
Autonomia declarada e visível: sim (não tocada)
Bloqueantes: nenhum
Recomendações: nenhuma nova
```

**O que foi auditado**
- Li o diff inteiro desde a 1ª rodada, que não exigia correções.
- Os arquivos novos do disco são idênticos aos da árvore `d697209d`, e os já versionados não mudaram depois dela.
- Não rodei os testes. A auditoria foi por leitura.

**O que o diff afeta na regra 70**
- **Alcance:** nenhuma mudança em tela, API, worker, prompt, agente, migration ou esquema. Em `packages/`, só entram um teste de integração e a lista de diferenças aceitas. O resto é ferramenta de teste (trava do ambiente no e2e), guia e documentos da tarefa.
- **Gatilho desligado:** o `esquema-e-banco.int.test.ts` agora reprova gatilho desligado, com caso próprio sobre `auditoria_autor_da_escola`. Isso protege melhor a auditoria (item 6) e a aprovação humana, porque a mesma consulta cobre:
  - `entrega_decidida_por_da_equipe`
  - `entrega_lote_aprovado_com_validacao`
  - `correcao_discursiva_corrigida_por_da_equipe`
  - `correcao_discursiva_aprovada_imutavel`
  - `validacao_do_lote_discursivas_corrigidas`
- **Diferenças aceitas:** no `esquema-e-banco.diferencas.json`, o diff só acrescenta ao motivo o número da migration. Os textos comparados são os mesmos, e nenhuma garantia de autoria ou aprovação foi afrouxada.
- **Recriação do banco:** o `banco-do-ambiente.ts` recusa endereço que não seja o do compose de teste antes de qualquer `docker`. A recriação não alcança auditoria nem nota de escola.

**Recomendação da 1ª rodada**
- Comparar a função por `pg_get_functiondef` ficou registrada no `TODO.md`, com dono e motivo. O adiamento é aceitável e não bloqueia.

## infra-guardian · 2ª rodada · APROVADO · 2027-01-02 05:53:50 · `tasks/prd-specs-em-paralelo/8_task.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum (ferramenta de teste e de esteira; sem código de `apps/*/src`, sem migration nova)
Rate limit: ok (não tocado)
Fila e prioridade: ok (não tocada; a ordem entre a fila de carga e a trava do ambiente é a mesma no portão e no e2e)
Concorrência: protegida
Índice e paginação: ok (nenhuma query nova em tabela do produto)
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok (nada novo no caminho quente)
Bloqueantes: nenhum
Recomendações: nenhuma nova; as da 1ª rodada que ficaram sem aplicar estão no `TODO.md`, com dono.

Correção exigida na 1ª rodada, conferida:

- **Trava no e2e inteiro: feita.** `executarComATravaDoAmbiente` (`tools/ci/prazo-do-e2e.ts:193-200`) toma a trava antes da primeira etapa. Ela só é solta no `finally`, depois do encerramento, com a corrida verde ou vermelha. Os dois sentidos da corrida ficam cobertos.
- **Ordem: feita.** `tools/ci/e2e.ts:8` toma a fila de carga e a linha 19 toma a trava. Não achei quem segure a trava e depois espere a fila.
- **Mutações de e2e no portão: cobertas.** `mutacaoNoAmbiente` passou a incluir `e2e` (`tools/processo/sequencia-do-portao.ts:42-44`). O portão toma a trava antes das mutações, e o e2e que ele abre a reconhece e não espera por si mesmo.
- **Teste: feito.** `tools/ci/e2e-trava.test.ts` prova três pontos:
  - com a trava ocupada, nenhum `docker` roda;
  - a trava fica tomada nas etapas e no encerramento;
  - ela é solta depois da falha.
- **Mutações correspondentes: declaradas** no `8_task.md`. Não as executei; quem as roda é o portão.

Rodei na unidade os seis arquivos de teste de trava, e2e, preparo e compose (53 casos) e o `portao-local.test.ts` (92 casos), todos verdes. Não rodei a integração com banco (`banco-do-ambiente.int.test.ts` e `esquema-e-banco.int.test.ts`); nesses, li só o diff.

## revisor-geral · 2ª rodada · APROVADO · 2027-01-02 05:53:57 · `tasks/prd-specs-em-paralelo/8_task.md`

```
VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum
Recomendações: 3, abaixo
```

Li o diff da rodada inteiro e os arquivos que ele afeta. Não rodei suíte nem mutação.

**Conferido nesta rodada**
- **Trava no e2e:**
  - É tomada depois da fila de carga e antes da primeira etapa, e solta no `finally`, depois do encerramento. É a ordem do portão.
  - Nas mutações de e2e, o filho herda o pid do dono e não espera por si mesmo.
  - Isso não contradiz a Tech Spec nem o `cenarios.md`, que não tratam dessa trava. É correção de concorrência do preparo que a própria tarefa criou.
- **Minhas 7 recomendações da 1ª rodada:**
  - Cinco estão feitas: trava, recusa sem `flock` no guia, número da migration nos motivos, lista de arquivos e quebra de linha do `cenarios.md`.
  - Duas estão no `TODO.md`, com dono: repetir o `up` quando o daemon cai e o texto da migration com outro conteúdo.
- **Motivos de `ON DELETE SET NULL`:** as 17 restrições estão nas migrations citadas.

**Recomendações**
1. **`TODO.md:3206` ficou desatualizado.** O item ainda diz que "o e2e e a vitrine não tomam a trava do ambiente" e que a integração com `EDUCA_BANCO_NOVO=1` derruba o banco de um e2e em curso. A parte do e2e foi resolvida aqui. Marque-a como feita e deixe só a da vitrine, se ainda valer.
2. **O item seguinte do `TODO.md` agora também alcança o e2e.** `ci:integracao` e `ci:infra` rodam o `down --volumes` depois de soltar a trava (`executarTestesComInfra`, em `tools/ci/compose.ts`). Um e2e que esperava a vez no mesmo ambiente pode entrar e perder o banco em seguida. O problema é anterior e está fora desta tarefa. Vale citar o e2e no item, porque o guia agora promete que "uma corrida espera a outra".
3. **`tools/processo/portao-local.test.ts:149`:** o título do `describe` ainda fala só em "mutações de integração", e a trava agora vale também para as de e2e.

## test-engineer · 2ª rodada · APROVADO · 2027-01-02 05:54:29 · `tasks/prd-specs-em-paralelo/8_task.md`

VEREDITO: APROVADO

Auditei o diff desde a 1ª rodada e o que ele afeta. A 1ª rodada não tinha deixado correção exigida.

**Cenários exigidos (só o que mudou):**
1. O e2e segura a trava do ambiente do preparo ao encerramento, e a solta mesmo quando uma etapa falha.
2. Com a trava ocupada por outra corrida, o e2e espera, e nenhum `docker` roda antes da vez (concorrência de verdade, regra 80, item 7).
3. O portão toma a trava antes das mutações de e2e.
4. O gatilho desligado no banco fica vermelho (RF9.13).
5. No ambiente 0, a linha de outra spec (`spec/a--l2`) também é recusada enquanto a vez do Validador for de outra.

Permissão e isolamento entre escolas não se aplicam: o diff não toca dado de escola nem rota.

**Cobertos:** todos.
- **1 e 2:** `tools/ci/e2e-trava.test.ts` usa `flock` de verdade, e no cenário 2 outro processo segura a trava e o `e2e.ts` roda como processo real. Só `docker`, `npm` e `npx` são falsos. A espera é por sinal, não por tempo, e as asserções são sobre as chamadas feitas e a trava tomada ou solta.
- **3:** `tools/processo/portao-local.test.ts` › "integração, infra e e2e rodam no compose de teste; unidade e processo não".
- **4:** `packages/core/src/db/esquema-e-banco.int.test.ts` › "RF9.13: o gatilho desligado fica vermelho", que afirma o nome do objeto na saída.
- **5:** `tools/ci/banco-do-ambiente.int.test.ts`, no caso da vez do Validador de outra spec, que também confere que nenhum `docker` rodou.

**Mutações:** cada cláusula nova tem bloco: tomar a trava, esperar as etapas, soltar, a chamada no `e2e.ts`, `e2e` em `mutacaoNoAmbiente` e `tgenabled`. Pela leitura, cada bloco chega à cláusula que muta. O `--faltando` não aponta nenhuma linha de produção sem bloco. Não reapliquei as mutações, que são do portão.

**Tabela de testes:** os casos novos existem com o nome citado. Não há `.skip` nem teste comentado no diff. O mock novo em `tools/ci/subida-do-compose.test.ts` não esconde regra, porque a etapa do banco tem teste próprio. Nada chama provedor de IA.

**Execuções, todas verdes:**

| Conjunto | Testes |
|---|---|
| Unidade, 6 arquivos | 53 |
| `portao-local.test.ts` | 92 |
| Integração, 2 arquivos | 27 |

**Bloqueantes:** nenhum

**Recomendações:**
- `tools/ci/banco-do-ambiente.int.test.ts`, `portaLivre`: a porta inicial sai de `process.pid % 1_000`. Duas corridas com o mesmo resto ainda podem escolher a mesma porta entre a sondagem e o `up`. É raro e falha com erro visível, mas repetir com a porta seguinte quando o `up` recusar fecharia o caso.
- `tasks/prd-specs-em-paralelo/8_task.md:90`: a linha `--faltando: 14 linhas (14 blocos, 0 motivos)` não explica o que conta, e o documento tem bem mais de 14 blocos. Vale uma frase dizendo que são só as linhas que o comando aponta.
