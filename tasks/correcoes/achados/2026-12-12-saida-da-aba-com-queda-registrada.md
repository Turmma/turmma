# Achados das revisões — `tasks/correcoes/2026-12-12-saida-da-aba-com-queda-registrada.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-12 14:17:18 · `tasks/correcoes/2026-12-12-saida-da-aba-com-queda-registrada.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum. A tarefa muda só testes de integração da prova online e o ajudante de teste. Nenhum arquivo de produção mudou em `apps/api/src`.
Rate limit: ok. Os limites não mudaram. Os testes de 30 por minuto por usuário com dois alunos atrás do mesmo IP, em `saida-da-aba` e `prova-online-aluno`, continuam lá.
Fila e prioridade: ok (não foi tocada)
Concorrência: protegida (não foi tocada). Os testes de clique duplo e de trava (`WriteBlockTrigger`, `esperarNaTrava`) não perderam nenhum caso.
Índice e paginação: ok (nenhuma query nova em produção)
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok (nenhum código novo no caminho quente)
Bloqueantes: nenhum

Recomendações:
- `apps/api/test/pulso-global.int.test.ts:858`: o teste espera o texto com o nome `(educa)` escrito direto. Se o banco de teste ganhar nome próprio, que é o remédio já anotado no `TODO.md`, esse teste quebra. Melhor montar o texto esperado a partir de `new URL(urlDoBancoDeTeste()).pathname.slice(1)`.
- `apps/api/test/pulso-global.fixture.ts:763`: a conferência por `current_database()` não separa o banco de teste do de desenvolvimento, porque os dois se chamam `educa`. Enquanto isso não muda, `tirarAsQuedas` num pool apontado para o compose de desenvolvimento apaga as quedas reais registradas lá. Essas quedas são o que devolve o tempo de prova ao aluno (regra 80, item 6). O limite está declarado no `TODO.md`, com dono. Fica como lembrete de que a guarda contra integração em paralelo ou fora do banco de teste precisa sair antes de alguém apontar a integração para um banco com dado de verdade.
- `apps/api/src/tutor/tutor-trava-da-prova.int.test.ts` e `embaralhamento.int.test.ts` ainda ficam fora do ajudante (anotado no `TODO.md`). Vale passá-los na próxima tarefa que tocar um deles, para restar um caminho só de apagar a tabela global `indisponibilidade`.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-12 14:17:24 · `tasks/correcoes/2026-12-12-saida-da-aba-com-queda-registrada.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nova e nenhuma migration. A tarefa só mexe em `indisponibilidade` e `pulso_da_api`. As duas já existiam, são globais e sem escola, e só entram aqui pelos ajudantes de teste em `apps/api/test/pulso-global.fixture.ts`: `guardarOPulso`, `tirarAsQuedas` e `fecharEDevolverOPulso`.

Queries verificadas: nenhuma query de repository mudou. Não há repository, endpoint nem `@Unscoped()` novo. As queries novas estão só no ajudante de teste:
- `select current_database()`
- `delete from indisponibilidade`, que só roda depois de conferir o nome do banco.

Nenhuma delas entra no código de produção, e nenhuma lê ou grava dado de escola.

Teste de isolamento: presente e efetivo. Nenhum teste de isolamento novo foi exigido, porque nenhum módulo é novo. Os casos de isolamento que já existiam e foram tocados mudaram só na forma de pegar a API: `api` virou `apiDePe()`. Os arquivos:
- `apps/api/src/atividade/saida-da-aba.int.test.ts`, nos casos "o aluno de outra turma e o de outra escola…", "nos repositories…", "o aluno transferido…" e "a escola sem ano em curso…".
- `apps/api/src/atividade/prova-online-aluno.int.test.ts`, nos casos "com a escola trocada" e "`extensoesDas` com o id de outra escola…".

As asserções continuam as mesmas: NAO_ENCONTRADO, nada gravado e o repository com a escola ou o ano trocado. Esses casos não dependem do limite de tempo, então tirar as quedas antes de cada caso não muda o que eles provam. Sem a cláusula de escopo, eles continuam quebrando.

Bloqueantes: nenhum

Recomendações:
- O mesmo `apiDePe` está copiado em cinco arquivos de teste: `saida-da-aba`, `prova-online-aluno`, `extensao`, `segunda-chamada` e `resposta-discursiva`. Vale levar para `apps/api/test/test-api.ts` ou para o ajudante do pulso.
- A conferência de `current_database()` não separa o banco de teste do de desenvolvimento, porque os dois se chamam `educa`. O limite já está escrito no `TODO.md`. Fica a reforçar, como pede a regra 10, que a guarda contra rodar a integração em paralelo, ou fora do banco de teste, precisa de um nome próprio para o banco de teste, porque o `delete` sem filtro depende disso.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-12 14:17:29 · `tasks/correcoes/2026-12-12-saida-da-aba-com-queda-registrada.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum. A correção mexe só em teste e no ajudante de teste. As duas tabelas envolvidas, `indisponibilidade` e `pulso_da_api`, são globais, não têm escola e não guardam dado de pessoa: só instantes de queda e de pulso.

Fora da tabela de dados do docs/lgpd.md: nada. Nenhum campo ou tabela nova e nenhuma migration.

Autorização por objeto: ok. Nenhuma rota, repository ou service mudou. Os casos de isolamento seguem iguais: outra escola, outra turma, aluno transferido, escola sem ano em curso e escola trocada no repository, sempre com `NAO_ENCONTRADO`. A única mudança neles é trocar `api` por `apiDePe()`, sem alterar o que cada caso afirma. Em `apps/api/src/atividade/saida-da-aba.int.test.ts`, o caso "a vencida … NAO_ENCONTRADO" volta a provar a regra 6 com quedas acumuladas no banco, em vez de deixar passar um 204.

Logs: limpos. O diff não acrescenta log. As mensagens de erro novas, em `apps/api/test/pulso-global.fixture.ts:766` e `:777`, mostram só o nome do banco.

Auditoria: não se aplica. Nenhuma ação sujeita a auditoria foi tocada.

Envio externo: nenhum.

Seed/fixture: sintético. Os nomes que aparecem são os que já existiam ("Aluna Sintética Ana", "Aluno Sintético Balde Um" e outros), o texto é "Texto sintético…" e as quedas semeadas são intervalos relativos a `now()`.

Bloqueantes: nenhum.

Recomendações:
- A conferência de `current_database()` em `apps/api/test/pulso-global.fixture.ts:763-767` recusa um banco de outro nome, mas não separa o banco de teste do de desenvolvimento: os dois se chamam `educa`. Dado pessoal não corre risco, porque as duas tabelas não têm dado de pessoa. Mas o comentário de `guardarOPulso` diz "nunca num banco de desenvolvimento compartilhado", e quem cumpre isso hoje é só a URL do pool. A limitação está declarada no comentário e em `TODO.md` (item novo em "Da correção 2026-12-12-saida-da-aba-com-queda-registrada"). Fica para a tarefa da guarda de paralelismo.
- O ajudante importa `urlDoBancoDeTeste` de `tools/ci/compose.ts`, e `apps/api/test/pulso-global.int.test.ts` importa a mesma função pela reexportação em `tools/testes/integracao.setup.ts`. A função é a mesma, mas convém usar uma origem só.
- `apps/api/src/tutor/tutor-trava-da-prova.int.test.ts` e `apps/api/src/atividade/embaralhamento.int.test.ts` ainda não usam o ajudante. Isso já está registrado em `TODO.md` e não toca dado de pessoa.

Pergunta de fechamento: a correção não muda o que o sistema guarda sobre um aluno nem para onde envia. O arquivo do titular e a lista de compartilhamento continuam como estavam.

Arquivos auditados:
- apps/api/test/pulso-global.fixture.ts
- apps/api/test/pulso-global.int.test.ts
- apps/api/src/atividade/saida-da-aba.int.test.ts
- apps/api/src/atividade/prova-online-aluno.int.test.ts
- apps/api/src/atividade/extensao.int.test.ts
- apps/api/src/atividade/segunda-chamada.int.test.ts
- apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts
- TODO.md
- tasks/correcoes/2026-12-12-saida-da-aba-com-queda-registrada.md

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-12 14:17:33 · `tasks/correcoes/2026-12-12-saida-da-aba-com-queda-registrada.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta tarefa. A correção mexe só em seis arquivos de teste de integração, no ajudante `apps/api/test/pulso-global.fixture.ts` e no `TODO.md`. Nada em `src` de produção, em `packages/`, no `apps/web`, no `apps/worker`, em `docs/` ou em `.claude/` mudou. Todos com autor humano? sim, porque o diff não abre nenhum caminho.

Decisão autônoma sobre aluno: ausente.

Aprovação registrada: ok. Nenhum fluxo de saída de IA foi tocado.

Supervisão do tutor: ok. Nenhum arquivo do tutor foi tocado.

Autonomia declarada e visível: sim, sem mudança. Governança e `docs/agentes.md` estão fora do diff.

Bloqueantes: nenhum.

O que conferi no diff:
- **Nenhuma asserção mudou.** Não há linha `expect` acrescentada nem removida nos arquivos de `apps/api/src`. O que muda é só a preparação e a limpeza: `tirarAsQuedas` entra no lugar do `delete from indisponibilidade`, `fecharEDevolverOPulso` passa a ser o `afterAll`, e `apiDePe()` entra no lugar de `api`. As regras que esses testes provam continuam provadas.
- **D70 (saída da aba).** `apps/api/src/atividade/saida-da-aba.int.test.ts` continua provando o que provava. Saída em prova não avaliativa, não começada, enviada, vencida ou encerrada dá NAO_ENCONTRADO. A contagem é por chave. Aluno de outra turma, de outra escola ou transferido dá NAO_ENCONTRADO. A queda semeada no `beforeAll`, que o `beforeEach` tira, deixa mais confiável o caso da tentativa vencida, que é justamente o que prende a contagem à prova em andamento.
- **D55 (discursiva).** Em `apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts`, o caso "as três recusas registram o erro sem o texto, e o corpo do erro não o ecoa" (sentinela) segue com as mesmas asserções. A troca ali é só do `delete` pelo ajudante. Nenhum campo, prompt ou tela de nota, conceito ou devolutiva por IA entrou.
- **Itens 7 e 9.** Nada de inferência emocional, de medir navegação fora da avaliação, de indicador de professor ou de ranking.
- **`docs/regulacao.md`** não foi alterado, e nada no diff pede que seja.

Recomendações:
- Em `apps/api/test/pulso-global.int.test.ts:858`, o texto esperado `(educa)` está fixo no teste. Se o banco de teste ganhar nome próprio, que é o remédio que o novo item do `TODO.md` propõe, o teste quebra pelo nome e não pela regra. Vale montar o texto esperado a partir de `new URL(urlDoBancoDeTeste()).pathname`. É só cobertura, não afeta a regra 70.
- O limite que a própria tarefa declara fica registrado para a retro: `current_database()` não separa o banco de teste do de desenvolvimento, porque os dois se chamam `educa`. Está anotado no `TODO.md` com dono. É questão de infra e privacidade, não da regra 70.

Arquivos auditados:
- tasks/correcoes/2026-12-12-saida-da-aba-com-queda-registrada.md
- apps/api/test/pulso-global.fixture.ts
- apps/api/test/pulso-global.int.test.ts
- apps/api/src/atividade/saida-da-aba.int.test.ts
- apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts
- apps/api/src/atividade/prova-online-aluno.int.test.ts
- apps/api/src/atividade/extensao.int.test.ts
- apps/api/src/atividade/segunda-chamada.int.test.ts
- TODO.md

## revisor-geral · 1ª rodada · APROVADO · 2026-12-12 14:17:33 · `tasks/correcoes/2026-12-12-saida-da-aba-com-queda-registrada.md`

VEREDITO: APROVADO

Escopo: respeitado. A tarefa fez o que o item do `TODO.md` pedia, inclusive o que a revisão anterior deixou de fora: o ajudante único com a conferência de `current_database()`, `api` declarado `TestApi | undefined`, a devolução num `finally` e `api?.app.close()` em `prova-online-aluno`. Os casos que ficaram para depois estão registrados no `TODO.md`, com dono: `tutor-trava-da-prova` e `embaralhamento`, que ainda apagam e devolvem as quedas por conta própria, e o banco de teste com o mesmo nome do de desenvolvimento.

Aderência à Tech Spec: ok. A correção mexe só em teste e no ajudante de teste. Nenhum código de produção mudou e nenhuma seção da Tech Spec foi tocada.

Portão local: carimbo válido para o código atual (typecheck, lint, segredo, dependências, unidade, alvo).

Bloqueantes: nenhum.

Recomendações:
1. **`apiDePe` repetido.** A função foi copiada igual em cinco arquivos: `apps/api/src/atividade/saida-da-aba.int.test.ts` (duas vezes), `extensao.int.test.ts`, `prova-online-aluno.int.test.ts`, `segunda-chamada.int.test.ts` e `discursiva/resposta-discursiva.int.test.ts`. É o mesmo tipo de duplicação que a correção acabou de tirar do `delete from indisponibilidade`. Ela pode ir para `apps/api/test/test-api.ts` ou para o ajudante do pulso.
2. **Duas origens para `urlDoBancoDeTeste`.** Em `apps/api/test/pulso-global.fixture.ts:1` a função vem de `tools/ci/compose.ts`. O resto dos testes, `sessao.fixture.ts` e `pulso-global.int.test.ts` inclusive, a importa de `tools/testes/integracao.setup.ts`, que só a reexporta. O melhor é usar a mesma origem dos outros.
3. **Nome do banco fixo no teste.** Em `apps/api/test/pulso-global.int.test.ts:689` a mensagem esperada traz `(educa)` escrito à mão. O teste quebra no dia em que o banco de teste ganhar nome próprio, que é justamente o remédio que o `TODO.md` propõe. O nome esperado pode sair de `new URL(urlDoBancoDeTeste()).pathname`.
4. **Mutação sem `falha:`.** No documento da tarefa, o bloco `sem a API, que não subiu` é o único sem a linha `falha:`. O portão aceitou e o carimbo vale; a linha falta só para quem lê.

## test-engineer · 1ª rodada · APROVADO · 2026-12-12 14:18:17 · `tasks/correcoes/2026-12-12-saida-da-aba-com-queda-registrada.md`

VEREDITO: APROVADO

**Cenários exigidos:**
- **Reprodução:** com quedas acumuladas no banco, o caso "a não avaliativa, a que o aluno ainda não começou, a enviada, a vencida e a encerrada pelo professor são NAO_ENCONTRADO…" de `saida-da-aba` cai na tentativa vencida (204 no lugar de 404). A reprodução tem de valer seja qual for o conteúdo do banco.
- **O ajudante, cada cláusula nova provada:**
  - `guardarOPulso` recusa um banco de outro nome sem ler nenhuma linha.
  - `tirarAsQuedas` recusa esse banco sem apagar nada.
  - `tirarAsQuedas` apaga toda queda, a antiga inclusive, e não mexe no pulso.
  - `fecharEDevolverOPulso` fecha a API antes de devolver o pulso, devolve mesmo quando o `close` lança (e o erro sobe), e funciona sem a API e sem nada guardado.
- **A ligação ao ajudante nos cinco arquivos:** sem o `tirarAsQuedas`, a queda semeada devolve o tempo e o caso fica vermelho.
- **Fora de escopo:** isolamento entre escolas, permissão e concorrência não se aplicam. A correção mexe só em teste e no ajudante, sem código de produção, endpoint ou tabela nova.

**Cobertos:**
- **Reprodução independente do banco:** o `beforeAll` de `saida-da-aba` (`apps/api/src/atividade/saida-da-aba.int.test.ts:78`) semeia 20 min de queda dentro da tentativa vencida (−50 a −10 min). Os quatro casos de "a chave conta uma vez" rodam antes do caso do sintoma e nenhum apaga queda. Por isso, sem o `beforeEach` da linha 89, as quedas semeadas chegam até a linha 180 e o caso cai no `expect` citado em `falha:`.
- **As seis cláusulas do ajudante** (`apps/api/test/pulso-global.fixture.ts:600`, `:614`, `:615`, `:623-627`) têm cada uma o seu bloco e o seu teste em `apps/api/test/pulso-global.int.test.ts`:
  - **Recusa do outro banco:** o teste usa o banco `postgres`, que existe de verdade. Com a recusa removida, a consulta a `indisponibilidade` dá outro erro e o `rejects.toThrow` com a mensagem certa cai. O teste confere também que a única consulta feita foi `current_database()`.
  - **Apagar todas:** o teste confere a lista vazia e o pulso igual ao de antes.
  - **Ordem de fechar e devolver:** o `close` cede a vez com `setImmediate`, então sem o `await` a ordem se inverte e o teste cai.
  - **O `finally`:** com o `close` lançando, o pulso é devolvido e o erro sobe.
  - **Sem API:** com `api!`, o caso lança um TypeError.
- **Ligação nos cinco arquivos:** `saida-da-aba`, `prova-online-aluno`, `extensao`, `segunda-chamada` e `resposta-discursiva` têm cada um o seu bloco de mutação, com `falha:` apontando o `expect` certo.
- **Duas origens de `urlDoBancoDeTeste`:** o ajudante a importa de `tools/ci/compose.ts` e o teste de `tools/testes/integracao.setup.ts`. É a mesma função, que o segundo arquivo só reexporta.
- **Sem desligar teste:** nenhum `.skip`, `.only`, `.todo` ou teste comentado nos seis arquivos. Não há IA, então não há provedor envolvido.
- **Rodada local:** `npx vitest run` sobre `pulso-global.int.test.ts` e `saida-da-aba.int.test.ts` deu 30 de 30.

**Bloqueantes:** nenhum.

**Recomendações:**
1. `apps/api/test/pulso-global.int.test.ts:680`: a mensagem esperada traz `(educa)` escrito no teste. Se o banco de teste ganhar nome próprio (o item novo do `TODO.md`), o teste quebra pelo motivo errado. Montar o trecho a partir de `new URL(urlDoBancoDeTeste()).pathname` evita isso.
2. O ajudante `apiDePe` está copiado igual em cinco arquivos (`saida-da-aba.int.test.ts:358`, `:466`, `extensao.int.test.ts:144`, `prova-online-aluno.int.test.ts:232`, `segunda-chamada.int.test.ts:529`, `resposta-discursiva.int.test.ts:98`). Ele caberia em `apps/api/test/pulso-global.fixture.ts` ou em `test-api.ts`.
3. O bloco "sem a API, que não subiu" (documento, linha 106) é o único sem `falha:`. Hoje qualquer erro do caso o deixa vermelho. Com `falha: expect(feitos).toEqual(['devolveu'])` ele fica preso à asserção certa.
4. Os dois arquivos que ainda não usam o ajudante (`tutor-trava-da-prova.int.test.ts` e `embaralhamento.int.test.ts`) já estão no `TODO.md`, com dono. Basta não deixar o item envelhecer.

Arquivos auditados:
- tasks/correcoes/2026-12-12-saida-da-aba-com-queda-registrada.md
- apps/api/test/pulso-global.fixture.ts
- apps/api/test/pulso-global.int.test.ts
- apps/api/src/atividade/saida-da-aba.int.test.ts
- apps/api/src/atividade/prova-online-aluno.int.test.ts
- apps/api/src/atividade/extensao.int.test.ts
- apps/api/src/atividade/segunda-chamada.int.test.ts
- apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts

## test-engineer · 2ª rodada · APROVADO · 2026-12-12 14:32:59 · `tasks/correcoes/2026-12-12-saida-da-aba-com-queda-registrada.md`

VEREDITO: APROVADO

**Cenários exigidos:** não mudaram desde a 1ª rodada. Esta rodada confere as quatro recomendações da ordem `.processo/ordens/2026-12-12-saida-da-aba-com-queda-registrada-r1.md` e a cláusula nova que uma delas trouxe, o `apiDePe` no ajudante.

**Cobertos:**
1. **O nome do banco escrito à mão saiu.**
   - Em `apps/api/test/pulso-global.int.test.ts:98` a mensagem esperada agora se monta com `new URL(urlDoBancoDeTeste()).pathname.slice(1)`, do mesmo jeito que `exigirOBancoDeTeste` monta a dele (`pulso-global.fixture.ts:13-15`). Se o banco de teste ganhar nome próprio, o teste não quebra pelo motivo errado.
   - Os dois blocos de mutação, guardar e tirar as quedas, passaram a citar no `falha:` o trecho com crase, que é o texto que está no arquivo.
2. **`apiDePe` existe num lugar só.**
   - Foi para `apps/api/test/pulso-global.fixture.ts:67-70`, e as seis cópias saíram dos cinco arquivos.
   - Cada chamada passou a ser `apiDePe(api)`, com `api` ainda declarado `TestApi | undefined`, de modo que `fecharEDevolverOPulso` continua recebendo a API que não subiu.
   - A cláusula nova tem o seu teste, `pedir a API que não subiu é erro que diz isso; a que subiu volta como veio` (`pulso-global.int.test.ts:152-157`), e o seu bloco de mutação. O bloco remove o `throw` e cita no `falha:` a linha `expect(() => apiDePe(undefined)).toThrow`. Sem o `throw`, a função devolve `undefined` e essa asserção cai: o caso fica vermelho pelo motivo certo.
3. **`urlDoBancoDeTeste` vem de uma origem só.** O ajudante agora a importa de `tools/testes/integracao.setup.ts`, como o resto dos testes. O arquivo só a reexporta: tem o `export default subirInfra` e nenhum efeito no topo. Por isso `rate-limit.int.test.ts`, que também importa o ajudante, não passa a subir nada.
4. **O bloco "sem a API, que não subiu" tem `falha:`.**
   - O caso passou a usar `await expect(fecharEDevolverOPulso(undefined, devolver)).resolves.toBeUndefined()` (`pulso-global.int.test.ts:139`), e o `falha:` aponta essa asserção.
   - Com a mutação `api!`, a promessa é rejeitada por um TypeError e o `.resolves` cai nessa linha. O teste fica preso à asserção certa, e não mais a qualquer erro do caso. Isso resolve o problema que a ordem tinha apontado no trecho sugerido antes, cujo `expect(feitos)` nunca chegava a rodar.

O restante do diff está correto: o documento ganhou o item `apiDePe` na lista do ajudante, a contagem passou de 121 para 122 com o caso novo, e as tabelas de recomendações sem aplicar e de revisões foram preenchidas. Nenhum `.skip`, `.only` nem teste comentado, e nenhuma asserção dos casos de regra foi tirada.

Não consegui rodar `npx vitest run test/pulso-global.int.test.ts` neste worktree: o arquivo não carrega, com "Failed to resolve entry for package @educa/core", porque o pacote não está compilado aqui. É o mesmo limite que o test-engineer registrou na correção anterior. As mutações já foram provadas pelo portão.

**Bloqueantes:** nenhum.

**Recomendações:**
- Em `pulso-global.int.test.ts:153`, o `{} as TestApi` é aceitável para provar a identidade do objeto devolvido. Se algum dia a função passar a ler um campo da API, o caso precisará de um objeto com esse campo.
- As que ficaram sem aplicar continuam registradas no `TODO.md`, com dono: o banco de teste com nome próprio e o `tutor-trava-da-prova` e o `embaralhamento` passarem a usar o ajudante.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-12 14:32:59 · `tasks/correcoes/2026-12-12-saida-da-aba-com-queda-registrada.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok. A correção mexe só em teste e no ajudante de teste. Nenhum código de produção mudou e nenhuma seção da Tech Spec foi tocada.
Portão local: carimbo válido. O `conferir` respondeu "portão local válido para o código atual (typecheck, lint, segredo, dependencias, unidade, alvo)".
Bloqueantes: nenhum

As quatro recomendações da ordem `.processo/ordens/2026-12-12-saida-da-aba-com-queda-registrada-r1.md` foram feitas:

1. **Nome do banco fixo no teste.** Em `apps/api/test/pulso-global.int.test.ts`, a mensagem esperada agora sai de `new URL(urlDoBancoDeTeste()).pathname.slice(1)`. Não sobra `(educa)` escrito à mão em `apps/api`. Os dois blocos de mutação trocaram o `falha:` para começar com crase, e o trecho existe no arquivo de teste.
2. **`apiDePe` repetido.** A função foi para `apps/api/test/pulso-global.fixture.ts` como `apiDePe(api)`. As seis cópias locais saíram e não sobra nenhuma `const apiDePe` nem chamada sem argumento. Há teste novo para ela ("pedir a API que não subiu é erro que diz isso…") e um bloco de mutação, cujo `falha:` aponta a asserção certa.
3. **Duas origens para `urlDoBancoDeTeste`.** O ajudante importa agora de `tools/testes/integracao.setup.ts`, a mesma origem do resto. O módulo só declara e reexporta, sem efeito no import, e `sessao.fixture.ts` já fazia o mesmo.
4. **Mutação sem `falha:`.** O caso "sem a API, que não subiu" passou a usar `await expect(fecharEDevolverOPulso(undefined, devolver)).resolves.toBeUndefined()`, e o bloco ganhou o `falha:` que aponta para essa linha. Com `api!`, o `TypeError` faz a promessa rejeitar justamente nessa asserção, como o orquestrador apontou na ordem.

A árvore de trabalho bate com o `8035d4fd`. Fora dele, só os dois documentos ainda não rastreados, o da tarefa e o de achados. A seção "Recomendações sem aplicar" registra no `TODO.md`, com dono, o que ficou de fora.

Recomendações:
- `apps/api/test/pulso-global.int.test.ts:98`: o texto esperado é montado com a mesma fórmula que o ajudante usa. Se a fórmula estiver errada, o teste erra junto e continua verde. O que prende a regra é a outra metade da asserção: o banco de nome `postgres` aparece na mensagem e só se consulta `current_database()`. Basta como está. O par se separa naturalmente quando o banco de teste ganhar nome próprio, que já está no `TODO.md`.
