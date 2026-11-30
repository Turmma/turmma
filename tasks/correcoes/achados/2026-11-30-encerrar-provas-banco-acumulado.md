# Achados das revisões — `tasks/correcoes/2026-11-30-encerrar-provas-banco-acumulado.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-11-30 20:25:20 · `tasks/correcoes/2026-11-30-encerrar-provas-banco-acumulado.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela, coluna ou migration nova. As 4 provas da escola B que o teste planta em `atividade_aplicada` levam `escola_id` e `ano_letivo_id`, iguais às da escola A.

Queries verificadas: não há query de produção nova nem alterada. `ProvasVencidasRepository.escolasComProvaVencida` e `vencidasDaEscola` continuam rodando como antes, pelo `runInContext` (rotina do sistema e escola A a partir do contexto). No teste:
- A contagem nova de provas abertas e vencidas cobre todas as escolas de propósito. Ela é instrumentação do teste e passa por `filas.semear`, não por um repository, então não pede `@Unscoped()`.
- O `afterAll` apaga as provas da B com `escola_id = b.escolaId` mais a lista de ids que o próprio bloco criou. Não alcança dado de outra escola.

Teste de isolamento: presente e efetivo. A correção não muda o escopo, mas o bloco agora sempre tem provas abertas e vencidas de outra escola passando pelo índice `atividade_aplicada_prova_aberta_idx`, que não tem `escola_id` na frente. O filtro da escola A precisa descartá-las. O teste continua exigindo o índice nos dois planos e limita as linhas descartadas no filtro ao que o índice alcança, bem abaixo das 5.000 encerradas semeadas.

Bloqueantes: nenhum.

Recomendações:
- O `afterAll` não apaga os 4 artefatos que `criarAtividade(sessoes, b)` cria para a escola B (`apps/worker/test/encerrar-provas.int.test.ts`, no `beforeAll` do bloco "os índices da rotina"). O bloco já fazia o mesmo com os artefatos da escola A, então não é regressão. Ainda assim, é lixo que se acumula no banco de integração.

## privacy-guardian · 1ª rodada · APROVADO · 2026-11-30 20:25:21 · `tasks/correcoes/2026-11-30-encerrar-provas-banco-acumulado.md`

VEREDITO: APROVADO

A mudança fica só no arquivo de teste e não toca dado pessoal.

Campos pessoais tocados: nenhum. A mudança mexe só em `apps/worker/test/encerrar-provas.int.test.ts`. Nenhuma migration, coluna, DTO ou arquivo de `apps/*/src` ou `packages/*/src` mudou.

Fora da tabela de dados do docs/lgpd.md: nada, porque não há campo novo.

Autorização por objeto: ok. Nenhuma rota ou repository mudou. As provas da escola B entram justamente para exercitar o filtro por `escola_id` da consulta da escola A. Isso reforça o isolamento: o caso passa a provar que o índice sem escola na frente leva as provas de B até o filtro, e que o filtro as descarta.

Logs: limpos. A mudança não acrescenta nenhum log. A contagem nova (`select count(*)::int ... from atividade_aplicada`) devolve só um número e não lê conteúdo nem identificação de pessoa.

Auditoria: não se aplica. A mudança não cria leitura por coordenação ou rede, exportação, alteração de nota, alteração de permissão nem aprovação de saída de IA.

Envio externo: nenhum.

Seed/fixture: sintético. As 4 provas da escola B saem de `criarAtividade(sessoes, b)`, e a escola B vem de `montarEscolaComAssistente`, a fixture sintética do próprio teste. As provas não têm conteúdo de aluno: não há resposta, nota nem nome.

Bloqueantes: nenhum.

Recomendações:
- O `afterAll` (linha 1065) apaga as `atividade_aplicada` da escola B, mas deixa os artefatos criados por `criarAtividade(sessoes, b)` na linha 1027. O bloco já fazia o mesmo com os artefatos da escola A, então não é regressão e o resíduo é sintético. Ainda assim, é sobra no banco acumulado, que foi a causa desta correção, e cabe ao `test-engineer` avaliar.
- A contagem do limite usa `fecha_em < now()`. Se a consulta de produção comparar a data de fechamento de outro jeito (`<=` ou relógio próprio), a conta pode ficar uma linha abaixo do que o plano viu no limite exato do tempo. Isso é estabilidade do teste, não privacidade: fica para o `test-engineer`.

Pergunta de fechamento: a mudança não afeta o que o sistema guarda sobre um aluno nem para onde isso foi enviado. O arquivo do titular e o registro de envios continuam como estavam.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-11-30 20:25:27 · `tasks/correcoes/2026-11-30-encerrar-provas-banco-acumulado.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta correção. O diff não grava em `nota` nem chama código que grave. Todos com autor humano? sim, não há escrita nova.
Decisão autônoma sobre aluno: ausente.
Aprovação registrada: ok. A correção não cria nem altera fluxo de saída de IA.
Supervisão do tutor: ok. O tutor não foi tocado.
Autonomia declarada e visível: sim, sem mudança. Nenhum agente nem nível foi alterado.

Bloqueantes: nenhum.

**O que conferi:**

- **Só o teste mudou.** O diff altera apenas `apps/worker/test/encerrar-provas.int.test.ts` (bloco `os índices da rotina (EXPLAIN, §7c)`). Nenhum arquivo de `apps/*/src` ou `packages/*/src` mudou, e `docs/regulacao.md` também não.
- **O dado novo tem autor humano.** São quatro provas da escola B, cada uma com o seu artefato. O artefato vem de `criarAtividade` (`apps/api/test/atividade.fixture.ts:51`), do tipo `atividade_objetiva`, com `criado_por` da professora. A `atividade_aplicada` registra `aplicada_por` da professora. Nada disso imita saída de IA, nota, conceito ou correção. Discursiva e redação (D55) não aparecem.
- **Prova sem teto de tempo.** A rotina coberta só encerra a prova vencida e não decide nada sobre a trajetória do aluno. A asserção mudou: o teto fixo de 1 virou a contagem das provas que o índice alcança, feita depois dos dois `EXPLAIN`. Mesmo assim, o caso continua exigindo o índice `atividade_aplicada_prova_aberta_idx` nos dois planos. Ele também continua separando o índice de uma varredura completa, pela guarda `limite < SEMEADAS`.
- **Supervisão e professor, itens 7 e 9.** A correção não mede tempo, navegação nem emoção do aluno. Também não cria ranking nem métrica de professor.

**Recomendações:**

1. O `afterAll` (perto da linha 1065) apaga as quatro `atividade_aplicada` da escola B, mas não os quatro artefatos criados para elas. Isso não afeta a contagem deste caso, porque artefato não entra no índice, mas deixa resíduo no banco acumulado. Vale apagar também `artefato where escola_id = b.escolaId and id = any(...)`.
2. A contagem é uma leitura (`select count(*)`), mas passa por `filas.semear`. Um nome de leitura, ou uma chamada direta a `sql(...)`, deixaria mais claro que o caso não grava nada ali.

## infra-guardian · 1ª rodada · APROVADO · 2026-11-30 20:25:30 · `tasks/correcoes/2026-11-30-encerrar-provas-banco-acumulado.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum (a mudança está só no teste de integração do worker; nenhum arquivo de `apps/*/src`, `packages/*/src` ou migration muda)
Rate limit: ok (não se aplica, código de produção intocado)
Fila e prioridade: ok (não se aplica)
Concorrência: protegida. O `beforeAll` do arquivo para o worker do compose (`compose('stop', ...PROCESSOS_DA_FILA)`), e o `vitest.config.ts` roda os arquivos de integração em série (`fileParallelism: false`). Por isso nenhuma rotina encerra as provas da escola B entre o `EXPLAIN` e a contagem, e a premissa de que "a conta só cresce" vale.
Índice e paginação: ok. O teste ainda exige `atividade_aplicada_prova_aberta_idx` nos dois planos. O limite do filtro agora é o que o índice parcial alcança, as provas avaliativas abertas e vencidas de qualquer escola, e a guarda `limite < SEMEADAS` impede que o limite deixe de separar uso do índice de varredura da tabela. Se a contagem falhar, o `?? POSITIVE_INFINITY` faz a guarda cair. Agora o banco novo também exercita as provas de outra escola que passam pelo índice sem escola na frente, e o cenário deixou de depender de o banco estar limpo.
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok (não se aplica)
Bloqueantes: nenhum
Recomendações:
- `apps/worker/test/encerrar-provas.int.test.ts:1069` (comentário antes do caso): registrar que "a conta só pode ter crescido" depende de o worker do compose estar parado (`beforeAll`, linha 125) e da execução em série. Assim, quem mudar uma das duas coisas sabe que esse limite passa a correr risco.
- O limite agora inclui as provas abertas e vencidas que outros arquivos deixaram no banco. Isso está correto para o que o caso prova, mas esconde a sujeira que ficou. Fica para a retro: uma limpeza ou um aviso no fim da suíte apontaria qual arquivo deixa prova aberta sem apagar, que foram as 54 de 28/11.

## test-engineer · 1ª rodada · APROVADO · 2026-11-30 20:26:39 · `tasks/correcoes/2026-11-30-encerrar-provas-banco-acumulado.md`

VEREDITO: APROVADO

**Cenários exigidos:** para esta correção (C2 da validação, rodada 1), o caso do EXPLAIN tem de cumprir três coisas.
- Precisa provar a mesma regra de antes: as duas consultas da rotina, a global e a da escola, descem pelo índice `atividade_aplicada_prova_aberta_idx` e não varrem as 5.000 provas encerradas.
- Precisa passar no banco novo e também no acumulado (regra 40). No acumulado ficam provas abertas e vencidas de outras escolas, e o índice as alcança porque não começa pela escola.
- No banco novo, o cenário do acumulado tem de existir de verdade, e não depender do que as outras suítes deixaram.

Não é preciso teste de concorrência nem de isolamento novo: a correção mexe só no teste, nenhum arquivo de produção muda, e isso combina com a linha "Sem mutação" do documento.

**Cobertos:**
- **O índice e as 5.000 encerradas.** As duas asserções `toContain('atividade_aplicada_prova_aberta_idx')` continuam, uma para cada plano. As linhas descartadas no filtro agora são comparadas com a conta das provas avaliativas abertas e vencidas no banco. Essa conta usa o mesmo predicado do índice (`avaliativa and estado = 'aberta' and fecha_em is not null`) e o mesmo corte da consulta (`fecha_em < now()`), como está em `packages/core/src/atividade/provas-vencidas.repository.ts:43-44` e em `packages/core/src/db/schema/atividade-aplicada.ts:92`.
- **O teste ainda cai se a regra sair.** A guarda `limite < SEMEADAS` (linha 1084) segura isso. Se o índice for removido, a varredura descarta pelo menos as 5.000 encerradas e passa do limite. Se o índice perder o `estado = 'aberta'`, a condição sobre `fecha_em` alcança as 5.000 encerradas e o filtro as descarta, o que também passa do limite. O `?? Number.POSITIVE_INFINITY` não vira uma asserção que sempre passa, porque essa mesma guarda o derruba.
- **O cenário do acumulado no banco novo.** As 4 provas da escola B plantadas no `beforeAll` (linhas 1026-1037) dão ao banco novo o que o acumulado traz. A guarda `limite >= 1 + PROVAS_DE_OUTRA_ESCOLA` (linha 1083) prova que elas entram na conta. A reprodução que o documento descreve faz sentido: a escola A descarta as 4 provas da B no filtro, o que dá `expected 4 to be less than or equal to 1` com a asserção antiga.
- **A ordem dos passos.** A conta vem depois dos dois EXPLAIN, e isso só é seguro porque nada apaga nem encerra provas no meio. Conferi as duas coisas: o projeto `integracao` tem `fileParallelism: false` (`vitest.config.ts:28`), e o `globalSetup` recusa rodar com worker ou despachante de pé (`tools/testes/integracao.setup.ts:26`).
- **A limpeza.** O `afterAll` apaga as provas da B, filtrando pela escola B.
- **Execução.** Rodei `npx vitest run --project integracao apps/worker/test/encerrar-provas.int.test.ts -t "os índices da rotina"` e os 2 casos do bloco passaram. Não rodei com as 54 provas plantadas à mão, porque isso alteraria o banco que os outros revisores estão usando. Esse cenário já está coberto, de forma determinística, pelas 4 provas da escola B.
- **Itens 4 e 5 da auditoria.** Não há `.skip`, teste comentado nem mock. O teste não chama IA.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **Comentário do caso, linhas 1070-1073.** Ele diz que a conta "só pode ter crescido". Isso vale porque a integração roda um arquivo por vez e não aceita worker de pé. Vale escrever esse motivo no próprio comentário. Quem um dia rodar dois processos do Vitest sobre o mesmo banco veria o caso cair sem saber por quê.
2. **Artefatos que sobram, linha 1027.** Os 4 `criarAtividade(sessoes, b)` deixam artefatos no banco, que o `afterAll` não apaga. Já era assim com os da escola A, então não piora nada. Fica anotado para a retro, porque soma ao que o banco acumulado carrega.
3. **Linha citada no documento.** A seção "Teste que reproduz" de `tasks/correcoes/2026-11-30-encerrar-provas-banco-acumulado.md` cita `encerrar-provas.int.test.ts:1083` como a linha que fica vermelha. Na versão final, a linha 1083 é a guarda nova, e a asserção do plano da escola A está na 1089. O certo é dizer que a linha é a da versão intermediária, ou citar o caso só pelo nome.

Arquivos auditados:
- `apps/worker/test/encerrar-provas.int.test.ts`
- `tasks/correcoes/2026-11-30-encerrar-provas-banco-acumulado.md`

## test-engineer · 2ª rodada · APROVADO · 2026-11-30 20:37:30 · `tasks/correcoes/2026-11-30-encerrar-provas-banco-acumulado.md`

VEREDITO: APROVADO

**Cenários exigidos:** a correção só mexe no arquivo de teste, então não há cenário novo de regra. Nesta rodada, o que precisava ser verdade:
- o caso do EXPLAIN dá vermelho num banco limpo quando há provas abertas e vencidas de outra escola, e o limite que o substitui continua separando o uso do índice de uma varredura;
- o `afterAll` apaga tudo o que o bloco planta;
- o documento fica fiel ao arquivo final;
- as três recomendações da 1ª rodada foram atendidas.

**Cobertos:**
- **Recomendação 1, o comentário do caso:** feita, em `apps/worker/test/encerrar-provas.int.test.ts:1074`. O comentário agora diz que "a conta só pode ter crescido" só vale porque o worker do compose para e a integração roda um arquivo por vez. Conferi que o `beforeAll` do arquivo, na linha 124, de fato roda `compose('stop', ...PROCESSOS_DA_FILA)`.
- **Recomendação 2, os artefatos que sobravam:** feita. `ids.artefatosDeOutraEscola` é preenchido na linha 1028. O `afterAll` apaga esses artefatos na linha 1067, filtrando pela escola B e depois de apagar as `atividade_aplicada` que apontam para eles, então a chave estrangeira não trava. `criarAtividade` (`apps/api/test/atividade.fixture.ts:51`) grava só a linha em `artefato`, sem nada pendurado nela. Rodei o bloco e o `afterAll` terminou sem erro.
- **Recomendação 3, a linha 1083 citada no documento:** feita. A seção "Teste que reproduz" agora diz que a linha é da versão intermediária e que, na final, o caso se acha pelo nome.
- **A contagem do limite:** `filas.semear` virou `sql(...)` na linha 1082. A consulta e o predicado não mudaram, e a asserção continua igual.
- **As duas guardas:** `limite >= 1 + PROVAS_DE_OUTRA_ESCOLA` e `limite < SEMEADAS`, nas linhas 1085-1086, continuam lá. O caso segue provando que as 5.000 encerradas não chegam ao filtro.
- **"Sem mutação":** está bem justificado, porque nenhum arquivo de `apps/*/src` nem de `packages/*/src` muda.
- **Execução:** `npx vitest run apps/worker/test/encerrar-provas.int.test.ts -t "os índices da rotina"` deu 2 testes verdes. Os 40 marcados como "skipped" são os que o filtro `-t` deixou de fora, e não há `.skip` no arquivo.
- **Itens de checagem:** nenhum `.skip`, nenhum teste comentado, nenhum mock escondendo a regra, nenhuma chamada a provedor de IA. Concorrência não se aplica a esta correção.

**Bloqueantes:** nenhum.

**Recomendações:**
1. `apps/worker/test/encerrar-provas.int.test.ts:1074`: o comentário ficou com uma frase longa demais. O "então nunca fica abaixo do que o plano viu" está separado da conclusão por um parêntese inteiro. Vale partir em duas frases.
2. `apps/worker/test/encerrar-provas.int.test.ts:1008` e `:1016`: os dois artefatos que `criarAtividade(sessoes, a)` cria para a escola A também não são apagados no `afterAll`. Isso já existia antes e está fora do diff desta rodada, mas é o mesmo problema da recomendação 2. Cabe na mesma linha do `TODO.md` sobre a limpeza das suítes que veio do infra-guardian.
