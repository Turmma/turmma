# Achados das revisões — `tasks/correcoes/2026-12-15-vitrine-com-prova-no-papel.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-15 16:23:45 · `tasks/correcoes/2026-12-15-vitrine-com-prova-no-papel.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nova nem migration. A correção mexe só em ferramenta de semente (`tools/vitrine/`) e em teste (`apps/api/test/`).

Queries verificadas:
- `tools/vitrine/prova-no-papel.ts:89`: busca o `usuario` da professora pela `conta`. Está presa a `u.escola_id = $1`, com o id da escola que a própria semente acabou de criar.
- `prova-no-papel.ts:90`: busca a `turma` presa a `escola_id = $1`.
- `prova-no-papel.ts:97-126`: o resto da prova no papel passa pelas rotas da API, com o token da professora. Nenhum corpo enviado leva `escolaId` (vão só `artefatoId`, `turmaId`, níveis, devolutiva e marcas), então o escopo continua vindo do token, aplicado no repository que já existe.
- `apps/api/test/vitrine-prova-no-papel.int.test.ts:77,82,87`: as leituras do teste estão presas a `escola_id`.
- Nenhum repository ou endpoint novo, nenhum `@Unscoped()` e nenhuma consulta da camada rede.

Teste de isolamento: não se aplica. Não há módulo, repository, query de produto nem endpoint novo para provar.

Bloqueantes: nenhum.

Recomendações:
- `prova-no-papel.ts:89-90`: a semente procura a turma pelo nome e a professora pelo e-mail. Mesmo presas à escola, essas buscas por nome dependem de não haver homônimo, por exemplo uma turma "2ºB" em outro ano letivo se a semente um dia criar mais de um. Em `escola.ts:311`, `montarEscolaCheia` já tem `escola.turmas.doB.id` e o id da professora (`escola.professoras.quimicaDoB`). Passar os ids direto para `EscolaDaProva` dispensa as duas buscas.
- `prova-no-papel.ts:110` e `:119`: o aluno da vitrine é reconhecido pelo nome. Comparar pelo `alunoId` evita confundir dois alunos de mesmo nome na turma.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-15 16:23:48 · `tasks/correcoes/2026-12-15-vitrine-com-prova-no-papel.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum campo novo. A semente só lê e usa pessoas que a vitrine já tinha: o aluno "Aluno Sintético Caio <marca>", a professora sintética e a turma 2ºB. Ela grava o nível e a devolutiva da professora pelas rotas que já existem: `PUT …/papel/alunos/:id/discursivas/:n`. Nenhum texto de aluno é gravado, porque no papel a resposta fica na folha. O teste confere `texto: null` nas duas discursivas.

Fora da tabela de dados do docs/lgpd.md: nada. Não há migration nem campo novo. Nível e devolutiva da discursiva já estão no modelo.

Autorização por objeto: ok. Esta correção não cria rota. A semente age como a professora, com o token dela, e o aluno lê o próprio `meu-diagnostico` com a sessão da matrícula dele. Não há atalho sem escopo. As únicas leituras diretas no banco, em `tools/vitrine/prova-no-papel.ts:89-90`, filtram por `escola_id` e rodam só contra `urlDoBancoDeTeste()`.

Logs: limpos. A mensagem do `assert` em `tools/vitrine/prova-no-papel.ts:78` traz o corpo da resposta de erro da API. Isso só aparece na saída da ferramenta de vitrine, no ambiente `educa-teste`, com dado sintético. Não é log de produção.

Auditoria: presente. A aprovação do lote passa pela rota real `POST /v1/entregas/:id/aprovar-lote` (`prova-no-papel.ts:126`), que grava a validação do lote e a auditoria como no caminho da professora. A semente não grava nada disso à mão.

Envio externo: nenhum. A prova é só de discursivas e não chama modelo. O `execucaoId === null` em `prova-no-papel.ts:117` garante que nada foi para a fila. A IA não escreve nada na prova, o que cumpre a D55.

Seed/fixture: sintético. Todos os nomes têm "Sintético/Sintética" e um UUID, os e-mails usam `@educa.invalid`, e a devolutiva (`prova-no-papel.ts:16`) fala do trabalho, sem juízo sobre a pessoa. A vitrine continua presa ao ambiente de teste.

Bloqueantes: nenhum.

Recomendações:
- `tools/vitrine/prova-no-papel.ts:110` e `:119`: o aluno da vitrine é achado pelo nome na lista de folhas. Hoje o sufixo UUID evita homônimo, mas o certo seria `montarEscolaComEntregas` devolver também o `alunoId` e a semente comparar pelo id. Assim o vínculo não depende do nome da pessoa, e o caso "dois alunos com o mesmo nome na turma" fica coberto se um dia a semente mudar.
- `tools/vitrine/escola.ts:368`: o resumo passa a trazer o título da prova e o id da aplicação, ao lado da matrícula e da senha que já estavam lá. Isso é aceitável numa ferramenta interna com dado sintético. Vale lembrar no comentário do `vitrine.ts` que o resumo nunca deve ser colado em canal externo.

Pergunta de fechamento: esta correção não muda a resposta. A prova semeada passa pelas mesmas tabelas e rotas do caminho real (aplicação, folha, validação do lote e auditoria), então o arquivo do titular a alcança como qualquer prova no papel. Nada foi enviado para fora.

Arquivos auditados:
- tools/vitrine/prova-no-papel.ts
- tools/vitrine/escola.ts
- tools/vitrine/escola.test.ts
- tools/vitrine/escola.int.test.ts
- apps/api/test/vitrine-prova-no-papel.int.test.ts
- tasks/correcoes/2026-12-15-vitrine-com-prova-no-papel.md

## infra-guardian · 1ª rodada · APROVADO · 2026-12-15 16:23:49 · `tasks/correcoes/2026-12-15-vitrine-com-prova-no-papel.md`

```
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
- tools/vitrine/prova-no-papel.ts:112 e :118-122 — a semente faz três chamadas por aluno da turma, em sequência e com a mesma sessão de professora. Isso dá umas cem requisições em poucos segundos. O que ela usa da API é o caminho normal, com os limites por usuário e por escola. Se um dia a rota de lançamento da folha ganhar um limite por usuário mais apertado, ou a turma da vitrine crescer, a montagem quebra com um 429 que não diz a causa. Vale citar esse limite no comentário do laço, ou tratar o 429 com uma espera, para o erro não aparecer longe da causa.
- tools/vitrine/prova-no-papel.ts:35-46 — `consultarId` abre e fecha uma conexão `pg` a cada consulta. Só roda duas vezes por montagem, então não pesa. Se a semente ganhar mais consultas, convém usar o `comBanco` de `e2e/support/atividade-db.ts`, que a própria semente já usa por meio de `criarAtividadeNoBanco`.
```

A mudança fica toda em `tools/vitrine/`, em `apps/api/test/` e no `TODO.md`. Não altera código de produção (`apps/*/src`, `packages/*/src`), nenhuma migration, fila, gateway de IA, métrica nem alerta. A semente roda só no ambiente de teste (`educa-teste`, via `urlDoBancoDeTeste`) e com dado sintético. A prova é aplicada, lançada e aprovada pelas rotas da API, com a mesma autorização e os mesmos limites que a professora enfrenta na tela. Não há escrita direta que contorne os gatilhos do banco.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-15 16:23:50 · `tasks/correcoes/2026-12-15-vitrine-com-prova-no-papel.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: esta correção não abre nenhum caminho novo em código de produção. A semente da vitrine (`tools/vitrine/prova-no-papel.ts`) não grava a nota direto no banco. Ela entra como a professora sintética (`POST /v1/sessao/email`, linha 59) e usa as rotas da professora: lança as discursivas (`PUT …/papel/alunos/:alunoId/discursivas/:numero`, linhas 120-121) e aprova o lote (`POST /v1/entregas/:id/aprovar-lote`, linha 126). Assim o autor e o registro da validação (D56) são gravados pelas mesmas rotas que a tela usa. Todos com autor humano? Sim. O caso `apps/api/test/vitrine-prova-no-papel.int.test.ts:72` confirma que `corrigidaPor` é a professora da vitrine.

Decisão autônoma sobre aluno: ausente. A semente não aprova, não reprova e não encaminha aluno. O lote é aprovado pela rota da professora, e a linha 125 interrompe a semente se aparecer algum aluno fora da curva sem ter sido aberto antes.

Aprovação registrada: ok. Nenhuma saída de IA chega ao aluno por este caminho. O nível `[2, 1]` e a devolutiva (`DEVOLUTIVA_DA_VITRINE`, linha 16) são escritos pela professora, pela rota. Confirmei que `discursivas-do-papel.service.ts` não chama gateway nem modelo. O lote passa por `aprovar-lote`, que grava o `validacao_do_lote`. O caso das linhas 81-89 lê esse registro com `loteApresentadoSchema`.

Discursiva e redação (D55): ok. A IA não escreve nenhuma nota, conceito ou devolutiva sobre a discursiva. No papel não há texto do aluno (o teste confirma `texto: null` nas duas discursivas, linhas 65-68). A devolutiva é sintética e fala do trabalho, sem juízo sobre a pessoa nem inferência emocional.

Supervisão do tutor: não se aplica. A correção não toca no tutor.

Autonomia declarada e visível: sim. Nenhum agente nem nível de autonomia foi alterado.

Medir o professor (D45, D64): nada muda. Não há indicador, ranking nem leitura nominal do professor.

Bloqueantes: nenhum.

Recomendações:
- Em `tools/vitrine/prova-no-papel.ts:123-126`, a aprovação do lote é feita por script com a sessão da professora. No banco, o registro da validação diz que ela aprovou, mas ninguém viu o lote. No ambiente de teste com dado sintético isso é aceitável, e outras sementes da vitrine fazem o mesmo (`montarEscolaComEntregas`). Vale um comentário junto da chamada dizendo que esse registro de validação é sintético e só existe no `educa-teste`. Assim ninguém reaproveita o padrão como modelo de aprovação em lote sem humano fora da vitrine.
- `criarAtividadeNoBanco` (`e2e/support/atividade-db.ts:131`) grava o `artefato` direto no banco, sem passar pela entrega pendente do agente. O helper já existia e é de teste, então não bloqueia. Se um dia a vitrine for usada para mostrar a tela de aprovação do Assistente, o artefato precisa nascer pela entrega, para a foto mostrar o fluxo da regra 70 item 3.

O prompt não trouxe fotos da tela, então não houve conferência visual.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-15 16:23:57 · `tasks/correcoes/2026-12-15-vitrine-com-prova-no-papel.md`

**VEREDITO: APROVADO**

**Escopo:** respeitado. A correção faz só o acréscimo da 13.0, ou seja, a prova no papel aprovada só com discursivas e o endereço `/aluno/atividades/<id>` no resumo. O resto do item continua aberto no `TODO.md`.

**Aderência à Tech Spec:** ok. A mudança fica em `tools/vitrine/` e em um teste de integração, sem tocar no código de produção. A semente segue o caminho da professora pelas rotas, que é o único que os gatilhos do banco aceitam. A IA não escreve nada na prova: o nível e a devolutiva vêm da professora (D55).

**Portão local:** carimbo válido (typecheck, lint, segredo, dependências, unidade, alvo).

**Bloqueantes:** nenhum.

**Recomendações:**
1. O comentário do topo de `tools/vitrine/prova-no-papel.ts:8-9` descreve uma ordem que o código não segue: "lançar as respostas e as discursivas pela folha, encerrar, abrir os destaques e aprovar o lote". O código lança as discursivas depois de encerrar (linhas 115-122) e não abre destaque nenhum: recusa se houver (linha 125). O documento repete o erro em `tasks/correcoes/2026-12-15-vitrine-com-prova-no-papel.md:34` ("abre e aprova o lote"). Convém alinhar os dois textos ao código, para quem mantiver a semente depois.
2. A vitrine agora tem dois clientes HTTP. Um é `pedir` (`tools/vitrine/escola.ts:198`), que só faz POST. O outro é `ProfessoraDaVitrine.chamar` (`tools/vitrine/prova-no-papel.ts:70-80`), que lê o corpo do erro. Dá para generalizar o `pedir` ou passar o `ProfessoraDaVitrine` a ser o único cliente. Do mesmo jeito, `consultarId` (`prova-no-papel.ts:35`) repete o padrão do `consultar` que já existe nos testes.
3. `embaralhar: { questoes: true, alternativas: true }` (`prova-no-papel.ts:105`) não tem efeito numa prova sem questão objetiva. Ou se tira, ou se põe uma linha dizendo que o contrato exige o campo.
4. O comando `montar` passa a depender da API por trás do proxy `/v1` da web. Antes, a API só era chamada quando o segundo fator estava ligado. A checagem `webResponde` não prova que a API responde, e a falha só aparece na primeira rota da semente. O erro que o `assert` mostra é claro, então isso não bloqueia. Se quiserem, `SEM_WEB` (`tools/vitrine/vitrine.ts:28`) pode citar a API também.

Arquivos auditados:
- `tools/vitrine/prova-no-papel.ts`
- `tools/vitrine/escola.ts`
- `tools/vitrine/escola.test.ts`
- `tools/vitrine/escola.int.test.ts`
- `apps/api/test/vitrine-prova-no-papel.int.test.ts`
- `tasks/correcoes/2026-12-15-vitrine-com-prova-no-papel.md`
- `TODO.md`

## test-engineer · 1ª rodada · APROVADO · 2026-12-15 16:24:32 · `tasks/correcoes/2026-12-15-vitrine-com-prova-no-papel.md`

VEREDITO: APROVADO

**Cenários exigidos:**
- **Caminho feliz:** a escola cheia tem a prova no papel aprovada, só de discursivas. O aluno da vitrine lê uma discursiva com nível e devolutiva da professora e outra em branco, as duas sem texto e com total zero.
- **Borda, aluno que deixou a questão em branco:** a segunda discursiva do aluno da vitrine está em branco, e os outros alunos da turma ficam com as duas em branco. Sem isso a aprovação recusa o lote.
- **Borda, prova sem objetiva:** a tela Aprovar não pode responder 500. O `apresentado` do lote tem de passar pelo `loteApresentadoSchema`, com `questoes` igual a 0.
- **Borda, dois alunos com o mesmo nome:** a semente escolhe o aluno pelo nome. Hoje o nome é único porque leva a `marca` (`e2e/support/governanca.ts:115`).
- **Permissão e D55:** o nível e a devolutiva vêm da professora, pela rota e com o token dela. `corrigidaPor` é ela, e a IA não escreve nada.
- **Isolamento:** a escola vazia não ganha aplicação nenhuma. Não há endpoint nem repository novo; a semente só chama rotas que já existem, com a sessão da professora.
- **Concorrência:** não se aplica. Cada montagem cria uma escola nova (`randomUUID`) e não disputa linha com outra montagem.

**Cobertos:**
- **Os casos da tabela do documento:** cada um tem o seu teste, citado pelo nome.
  - `apps/api/test/vitrine-prova-no-papel.int.test.ts:57` confere total, texto nulo, `emBranco`, níveis `[2, 1]` e null, devolutiva e `corrigidaPor` igual à professora.
  - `:75` confere a escola vazia sem aplicação, consultando o banco.
  - `:81` confere que o `apresentado` passa pelo schema, que `questoes` é 0 e que a escola cheia tem 7 lotes.
  - `tools/vitrine/escola.test.ts:97` confere o endereço na escola cheia e a ausência dele na vazia.
- **As mutações:** os 12 blocos casam com o `git diff`, e cada um derruba o teste citado pelo motivo certo.
  - O bloco `status === 0` quebra o `JSON.parse` de uma resposta 204 e a montagem falha.
  - O bloco `false ?` tira os níveis `[2, 1]`.
  - O bloco `discursivas/1` duplicado deixa a segunda discursiva sem lançamento, e a aprovação ou o diagnóstico falha.
- **`--faltando`:** não acusa nenhuma linha.
- **As duas recusas sem bloco:** a `etapa` e o `token` têm motivo escrito e aceitável.
- **Falha na montagem:** o `beforeEach` relança o erro, então cada caso fica vermelho, sem esconder nada atrás de um skip.
- **O resto:** nenhum `.skip`, nenhum mock, nenhum provedor de IA, e o seed é sintético.
- **Rodei os testes:** `tools/vitrine/escola.test.ts` (16 passaram) e `apps/api/test/vitrine-prova-no-papel.int.test.ts` (3 passaram em 5,3 s).

**Bloqueantes:** nenhum.

**Recomendações:**
1. Em `apps/api/test/vitrine-prova-no-papel.int.test.ts:71`, `expect.any(String)` aceita qualquer devolutiva. Usar `toBe(DEVOLUTIVA_DA_VITRINE)` prova que o texto que chega ao aluno é o que a professora escreveu.
2. Em `tools/vitrine/prova-no-papel.ts:119`, `respondeu` compara pelo nome. Se a turma 2ºB ganhar um homônimo do aluno da vitrine, ou o nome perder a `marca`, o homônimo também recebe nível e devolutiva. Comparar pelo `alunoId`, lido do banco como já se faz com a professora e a turma, fecha esse caso.
3. Nenhum teste prova que os outros alunos ficam em branco: a mutação `respondeu = true` passaria verde. Isso só pesa na foto da tela Aprovar. Se ela entrar no Validador, um caso que conte a única discursiva corrigida do lote cobre.
4. `opcoes.provaNoPapel !== false` (`tools/vitrine/escola.ts`) não tem bloco, e o `--faltando` não a lista. A inversão já fica vermelha no caso `:57`, porque a integração nova monta pelo caminho padrão. Um bloco com `=== false` deixaria isso escrito no documento.
5. O caso `:75` (escola vazia) é uma guarda de regressão. Nenhuma cláusula da correção o derruba, porque a vazia nunca recebe a prova. Vale dizer isso no documento para ninguém o tomar como prova de uma regra.

Arquivos auditados:
- tasks/correcoes/2026-12-15-vitrine-com-prova-no-papel.md
- tools/vitrine/prova-no-papel.ts
- tools/vitrine/escola.ts
- tools/vitrine/escola.test.ts
- tools/vitrine/escola.int.test.ts
- apps/api/test/vitrine-prova-no-papel.int.test.ts

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-15 16:37:04 · `tasks/correcoes/2026-12-15-vitrine-com-prova-no-papel.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum campo novo. A semente agora acha o aluno da vitrine pela matrícula (`credencial_matricula.matricula`, que já existia e é sintética) e o compara pelo `usuario_id`. A devolutiva é a constante `DEVOLUTIVA_DA_VITRINE`, texto sintético escrito como se fosse da professora, sem nada de modelo (D55).

Fora da tabela de dados do docs/lgpd.md: nada.

Autorização por objeto: ok. A semente passa pelas rotas da API com a sessão da professora, e as rotas e os DTOs não mudaram. As consultas novas ficam presas a `escola_id`: `consultarId` em `tools/vitrine/prova-no-papel.ts:92` e as duas do caso novo em `apps/api/test/vitrine-prova-no-papel.int.test.ts`.

Logs: limpos. O diff não traz log nem `console`. As mensagens de `assert` não têm nome nem matrícula.

Auditoria: presente. Nenhuma ação nova pede auditoria. A aprovação do lote continua passando pela rota, que grava o registro de validação. Um comentário novo diz que esse registro é sintético e só existe no `educa-teste`.

Envio externo: nenhum. Não há chamada de IA nem saída para canal externo.

Seed/fixture: sintético. O aluno é "Aluno Sintético", a matrícula sai de `Date.now()`, a senha é `senha-sintetica-<uuid>` e a devolutiva é constante.

Correção exigida na 1ª rodada: nenhuma, porque a rodada não teve bloqueante. A minha recomendação de comparar o aluno pelo id foi aplicada. Antes a comparação era por `nome === escola.alunoDaVitrine`. Agora a linha 128 faz `alunoId === alunoDaVitrineId`, e o tipo da resposta de `papel/folhas` usado pela semente já não lê `nome`. A outra recomendação era avisar no código que o resumo da vitrine não vai a canal externo. Ela foi recusada, e o motivo ficou registrado em "Recomendações sem aplicar". Aceito o motivo: a linha nova só acrescenta o título e o id da aplicação, e o resumo já trazia matrícula e senha sintéticas antes.

Bloqueantes: nenhum.

Recomendações:
- O caso novo filtra `correcao_discursiva` pelo aluno da vitrine. Enquanto a turma 2ºB tiver um aluno só, ele ainda não prova que os colegas ficam sem correção. Esse limite já está declarado no documento e no `TODO.md`, item (e), e serve também como garantia de que nenhuma correção sintética cai em outro aluno. Não pede ação agora.

Pergunta de fechamento: esta correção não muda como o sistema responde ao pedido sobre um titular. A semente só grava pelas rotas, e o que ela grava entra no arquivo do titular como qualquer outro dado.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-15 16:37:10 · `tasks/correcoes/2026-12-15-vitrine-com-prova-no-papel.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum caminho novo. A semente da prova no papel lança as discursivas e aprova o lote pelas rotas da API com a sessão da professora (`PUT …/papel/alunos/:id/discursivas/:n` e `POST /v1/entregas/:id/aprovar-lote`), então passa pelas mesmas travas de autor humano da interface. Todos com autor humano? sim. Na vitrine esse autor é sintético, e a linha 118-119 de `tools/vitrine/prova-no-papel.ts` agora diz isso.

Decisão autônoma sobre aluno: ausente.

Aprovação registrada: ok. O lote só é aprovado depois que a semente confere que não há destaque. Se aparecer um, ela para com `assert` em vez de aprovar sem abri-lo. O registro de validação está declarado como sintético e restrito ao `educa-teste` (D56).

Supervisão do tutor: ok. O diff não toca o tutor.

Autonomia declarada e visível: sim. O diff não toca a governança.

Conferência da rodada 2:
- **Minha recomendação 8 (o registro de validação é sintético) foi aplicada.** O comentário está junto da chamada de `aprovar-lote` (`prova-no-papel.ts:118-119`) e diz que o padrão não serve de modelo de aprovação sem humano fora da vitrine.
- **A recomendação sobre `criarAtividadeNoBanco` ficou no `TODO.md`, item (d).** O destino é aceitável: o helper de teste já existia, e só passa a pesar quando a vitrine mostrar a tela de aprovação do Assistente.
- **D55 continua respeitada.** A devolutiva é texto escrito por pessoa (`DEVOLUTIVA_DA_VITRINE`, `prova-no-papel.ts:16`, sobre o trabalho e não sobre a pessoa). Os níveis vêm da professora e nenhum texto de aluno existe. O teste agora exige a devolutiva exata (`vitrine-prova-no-papel.int.test.ts`, `toBe(DEVOLUTIVA_DA_VITRINE)`) e `corrigidaPor` igual à professora, o que prova que o aluno lê o que a pessoa escreveu. O caso novo confere que toda linha de `correcao_discursiva` com nível ou devolutiva pertence ao aluno da vitrine.
- **O aluno da vitrine agora é reconhecido pelo id.** O id vem de `credencial_matricula` (`prova-no-papel.ts:82`), e `matricula` é a mesma passada a `darMatriculaAoAluno` (`escola.ts:299-301` e `:315`). Isso fecha o risco de dar nível e devolutiva a um aluno com o mesmo nome. Nada no diff é sobre comportamento, emoção ou indicador de professor.

Bloqueantes: nenhum.

Recomendações:
- O documento já registra o limite do caso "os outros alunos ficam em branco" (a turma 2ºB tem um aluno só), e o `TODO.md` também, no item (e). Quando entrar um colega na turma, convém confirmar que a mutação `respondeu = true` fica vermelha e tirar o motivo da seção "Mutações".

## infra-guardian · 2ª rodada · APROVADO · 2026-12-15 16:37:18 · `tasks/correcoes/2026-12-15-vitrine-com-prova-no-papel.md`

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
- Minha recomendação da 1ª rodada foi aplicada. Era o item 9 da ordem: deixar escrito por que o 429 aparece no laço. Agora o comentário em `tools/vitrine/prova-no-papel.ts:114-115` dá a causa (três chamadas por aluno, em sequência, com a mesma sessão) e a resposta certa (esperar e repetir o passo, sem afrouxar o limite por usuário e por escola).
- O diff traz uma única consulta nova, a de `prova-no-papel.ts:92`. Ela filtra `credencial_matricula` por `escola_id` e `matricula` e usa a restrição única `credencial_matricula_matricula_unica (escola_id, matricula)`. Roda uma vez por montagem da vitrine e fica fora do caminho quente.
- O caso novo de `apps/api/test/vitrine-prova-no-papel.int.test.ts` lê `correcao_discursiva` pelo escopo `escola_id`, e a leitura fica só no teste.
- Nada no diff chama provedor de IA, muda rota, fila ou migration, nem guarda estado em memória.
- A recomendação do `consultarId` pelo `comBanco` continua sem aplicar e já está no `TODO.md`, no item (b) das sobras da vitrine. Para a vitrine, o destino é adequado.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-15 16:37:23 · `tasks/correcoes/2026-12-15-vitrine-com-prova-no-papel.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum

Esta rodada não muda nada fora de `tools/vitrine/`, do teste de integração dela, do documento e do TODO.md. Das recomendações da 1ª rodada, os itens 1 a 9 da ordem r1 foram aplicados no código ou no documento, e as sobras foram para o TODO.md. O código bate com isso:

- **Item 1:** o aluno da vitrine agora é reconhecido pelo id, buscado pela matrícula e preso a `escola_id`, e não mais pelo nome (`tools/vitrine/prova-no-papel.ts:92`, `:110`, `:124`). O `escola.ts:316` passa a matrícula que a escola cheia já tinha.
- **Itens 2 e 7:** o comentário do topo e o documento descrevem a ordem que o código segue, e o `embaralhar` tem a linha que explica por que fica.
- **Itens 3 e 4:** o teste confere a devolutiva com `toBe(DEVOLUTIVA_DA_VITRINE)`, e há um caso novo que olha a tabela `correcao_discursiva` da aplicação. O documento admite que a mutação `respondeu = true` passa verde enquanto o 2ºB tiver um aluno só. Esse limite também ficou no TODO.md, item (e).
- **Itens 5 e 6:** o bloco de mutação de `provaNoPapel !== false` existe, e o caso da escola vazia está marcado como guarda de regressão.
- **Itens 8 e 9:** há um comentário na aprovação do lote dizendo que ela é sintética e só vale no banco de teste (D56), e outro explicando o risco do 429 (regra 80).

Recomendações:
- `apps/api/test/vitrine-prova-no-papel.int.test.ts:89-90`: as duas asserções sobrepõem. A primeira já exige que a única linha corrigida seja do aluno da vitrine. A segunda exige algo mais forte, que nenhum outro aluno tenha linha nenhuma, e isso se apoia no comportamento atual de que a discursiva em branco sem comentário não grava linha. Se esse comportamento mudar, o caso quebra por um motivo que não é o da semente. Vale manter só a primeira, ou dizer no nome do caso que a segunda é intencional.
- `tools/vitrine/prova-no-papel.ts:9`: a linha do comentário do topo ficou bem mais longa que as vizinhas. Só formatação.
- O documento da correção e o item (e) do TODO.md repetem o mesmo limite da turma de um aluno só. Basta um deles apontar para o outro.

## tenancy-guardian · 2ª rodada · APROVADO · 2026-12-15 16:37:24 · `tasks/correcoes/2026-12-15-vitrine-com-prova-no-papel.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nova nesta rodada. As duas consultas novas leem tabelas que já existiam e que têm `escola_id`. A `credencial_matricula` tem a matrícula única por `(escola_id, matricula)` e chave estrangeira composta para `usuario`. A `correcao_discursiva` tem `escola_id` e `ano_letivo_id`, com chave estrangeira composta para a tentativa. Os ids das duas são UUID.

Queries verificadas:
- `tools/vitrine/prova-no-papel.ts:92`: a semente busca o `usuario_id` em `credencial_matricula` filtrando por `escola_id = $1 and matricula = $2`. Como a matrícula é única dentro da escola, a busca devolve no máximo uma linha e não alcança aluno de outra escola. A matrícula passada é a mesma que `darMatriculaAoAluno` grava para o aluno da vitrine, em `tools/vitrine/escola.ts:299-301` e `:315`.
- `apps/api/test/vitrine-prova-no-papel.int.test.ts:76`: o teste lê `credencial_matricula` com o mesmo filtro.
- `apps/api/test/vitrine-prova-no-papel.int.test.ts:77-80`: o teste lê `correcao_discursiva` filtrando por `escola_id` e `atividade_aplicada_id`.
- Nenhum endpoint, repository ou `@Unscoped()` novo. A semente continua usando só as rotas da API, com a sessão da professora, e o escopo vem do token dela.
- A recomendação da 1ª rodada foi aplicada: o aluno da vitrine agora é reconhecido pelo `alunoId` (`prova-no-papel.ts:98` e `:111`), e não mais pelo nome.

Teste de isolamento: presente e efetivo para o que esta correção mexe. A tarefa não cria módulo nem consulta de produto, então não há cláusula nova de escopo em repository para testar. O caso novo prova que toda linha corrigida da aplicação é do aluno da vitrine, identificado pelo id. Hoje ele não derruba a mutação `respondeu = true`, porque a turma 2ºB tem um aluno só. Esse limite está escrito no documento da tarefa (motivo da mutação sem bloco) e no `TODO.md`, item (e).

Bloqueantes: nenhum.

Recomendações:
- A recomendação da 1ª rodada de passar os ids da professora e da turma direto para `EscolaDaProva` continua sem aplicar. Ela está registrada no item (a) do `TODO.md`, então não precisa repetir.

## test-engineer · 2ª rodada · REPROVADO · 2026-12-15 16:38:01 · `tasks/correcoes/2026-12-15-vitrine-com-prova-no-papel.md`

VEREDITO: REPROVADO

Cenários exigidos: o aluno da vitrine é encontrado pelo id e não pelo nome (dois alunos com o mesmo nome na turma); a devolutiva que o aluno lê é exatamente a que a professora escreveu; os outros alunos do lote ficam em branco nas duas discursivas; `provaNoPapel !== false` tem o seu bloco de mutação; o caso da escola vazia aparece no documento como guarda de regressão; isolamento (a prova da escola cheia não chega à escola vazia).

Cobertos: a devolutiva usa `toBe(DEVOLUTIVA_DA_VITRINE)` (`vitrine-prova-no-papel.int.test.ts:72`). O bloco `=== false` existe, e o caso `:58` fica vermelho com ele (`toBeDefined`). O aluno é achado pelo id da credencial (`prova-no-papel.ts`, `alunoDaVitrineId`). Uma matrícula errada derruba o `consultarId` ou o `includes`. A metade positiva de `respondeu` já tem bloco: a discursiva 1 do aluno da vitrine indo em branco. O caso da escola vazia está marcado como guarda no documento. Rodei a suíte: 4 de 4 verdes.

Bloqueantes:
- **`apps/api/test/vitrine-prova-no-papel.int.test.ts:85` e o comentário em `:82`.** A resposta à sua pergunta é não: o caso novo não protege `respondeu = alunoId === alunoDaVitrineId` hoje e também não vai proteger quando entrar um colega. O caso parte de uma premissa falsa, a de que "a em branco sem comentário não grava linha". `DiscursivasDoPapelService.lancar` chama `corrigirDiscursiva`, e ela sempre grava com `repositorio.save(...)` (`apps/api/src/atividade/discursiva/correcao-discursiva.service.ts:129`). Esse `save` é um `insert … onConflictDoUpdate` sem condição (`correcao-discursiva.repository.ts:257-275`). Portanto cada `PUT …/discursivas/N` com `{ niveis: null, devolutiva: null }` grava uma linha. Hoje o próprio aluno da vitrine já tem a linha em branco da discursiva 2, e o filtro `corrigidas` a esconde.
  - O que acontece quando entrar um colega no 2ºB: a semente correta grava duas linhas em branco dele, e `expect(linhas.filter((linha) => linha.alunoId !== aluno?.id)).toEqual([])` fica vermelho sem mutação nenhuma, ou seja, vermelho pelo motivo errado.
  - Correção exigida: tirar a asserção da `:85`. A `:84` (`corrigidas` com um só elemento) já é o que derruba `respondeu = true` quando houver colega, porque a linha do colega teria níveis e devolutiva. Se quiser dizer algo sobre os outros, troque por "toda linha de outro aluno tem `niveis` e `devolutiva` nulos". Corrija também o comentário da `:82`.
- **`tasks/correcoes/2026-12-15-vitrine-com-prova-no-papel.md`, o "Limite" em "Teste que reproduz" e o motivo de `alunoId === alunoDaVitrineId` em "Mutações", e `TODO.md`, item (e).** Esses textos dizem que o caso "passa a protegê-la quando entrar um colega", e o (e) diz até que "o caso de integração já a protege". Com a `:85` como está, os dois são falsos. Depois da correção acima, reescrever: hoje a cláusula não tem alcance porque o 2ºB tem um aluno só; com um colega, a `:84` a derruba.

Recomendações:
- A prova de verdade da cláusula dos outros alunos sai sem mexer nas fotos de outras telas: um caso que chama `semearProvaNoPapel` direto numa escola de teste com dois alunos na turma, com o bloco `respondeu = true` apontando para ele. Assim o motivo "equivalente até entrar um colega" deixa de ser necessário.
- O nome do caso `:76` afirma "os outros alunos da turma ficam em branco nas duas", e hoje não há outros alunos. Vale um nome que diga o que ele prova agora: "a única discursiva corrigida do lote é a do aluno da vitrine".

Arquivos citados:
- apps/api/test/vitrine-prova-no-papel.int.test.ts
- apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
- apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
- tasks/correcoes/2026-12-15-vitrine-com-prova-no-papel.md
- TODO.md

## revisor-geral · 3ª rodada · APROVADO · 2026-12-15 16:48:35 · `tasks/correcoes/2026-12-15-vitrine-com-prova-no-papel.md`

VEREDITO: APROVADO

Escopo: respeitado. A ordem da 2ª rodada alterou só o teste, o documento e o `TODO.md`. Nenhum arquivo de produção mudou.

Aderência à Tech Spec: ok.

Portão local: carimbo válido (typecheck, lint, segredo, dependências, unidade, alvo).

Bloqueantes: nenhum.

As três exigências da ordem de correção da 2ª rodada foram cumpridas:
1. **A asserção com premissa falsa saiu.** Em `apps/api/test/vitrine-prova-no-papel.int.test.ts`, a asserção da antiga linha 85 (`linhas.filter(… !== aluno?.id)`) foi removida. O comentário da linha 81 agora bate com o código: a discursiva em branco também grava uma linha, porque o `save` é um `onConflictDoUpdate` sem condição. Sobrou a asserção sobre as corrigidas. Com um colega na turma, ela fica vermelha pelo motivo certo.
2. **O documento e o `TODO.md` corrigidos.** O "Limite" do documento, o motivo da mutação `alunoId === alunoDaVitrineId` e o item (e) do `TODO.md` agora dizem a mesma coisa: hoje o caso não protege a cláusula dos outros alunos e, com um colega, o caso derruba a mutação. Nenhum texto afirma mais que ele "já a protege".
3. **O nome do caso foi trocado** para "a única discursiva corrigida do lote é a do aluno da vitrine". O nome antigo não aparece mais em nenhum lugar do documento, do `TODO.md`, de `apps/api/test` ou de `tools/vitrine`.

As recomendações que o documento registra como não aplicadas têm destino ou motivo escrito, e o motivo da recusa da linha longa é aceitável.

Recomendações:
- A frase nova do item (e) no `TODO.md` ficou longa e encaixa um parêntese dentro de outro: "(`test-engineer`, 2ª; o limite está no documento da correção; o caso … só a derrubaria depois…)". Basta apontar para o documento e tirar a repetição do limite, que já está lá. É só texto e não bloqueia.

## test-engineer · 3ª rodada · APROVADO · 2026-12-15 16:48:43 · `tasks/correcoes/2026-12-15-vitrine-com-prova-no-papel.md`

VEREDITO: APROVADO

**Cenários exigidos** (os mesmos da 2ª rodada; esta rodada só olhou o diff r3 e o que ele afeta):
- A escola cheia tem a prova no papel aprovada. O aluno da vitrine lê uma discursiva com nível e devolutiva da professora e outra em branco, sem texto.
- A única discursiva corrigida do lote é a do aluno da vitrine.
- A escola vazia não recebe a prova. É guarda de regressão, como o documento diz.
- O lote é o sétimo e o `apresentado` passa pelo contrato.

**Cobertos:** os quatro casos de `apps/api/test/vitrine-prova-no-papel.int.test.ts`. Rodei o arquivo: 4 de 4 passaram.

**As duas correções da 2ª rodada foram feitas:**

1. **A asserção da `:85` saiu.**
   - Ela partia de uma premissa falsa: que a discursiva em branco não grava linha. Grava, e com nível e devolutiva nulos.
   - O comentário da `:82` agora diz o que acontece de fato. A em branco grava linha, por isso o filtro. Hoje a cláusula dos outros alunos não tem alcance; com um colega no 2ºB, a linha dele derrubaria o caso.
   - Conferi essa última afirmação em `tools/vitrine/prova-no-papel.ts:124-125`. Com a mutação `respondeu = true`, o colega receberia `niveis: [2, 1]` e a `DEVOLUTIVA_DA_VITRINE`. A linha dele passaria o filtro da `:83`, e o `toEqual` de um só elemento na `:84` ficaria vermelho.
   - O nome do caso (`:76`) agora diz o que ele prova.

2. **Os textos foram reescritos sem dizer que o caso protege a cláusula hoje.**
   - No documento da correção, o "Limite" (linha 25) e o motivo de `alunoId === alunoDaVitrineId` em "Mutações" (linha 143) dizem as duas coisas: hoje a cláusula não tem alcance, e com um colega o caso a derruba.
   - O item (e) do `TODO.md` deixou de dizer que "o caso de integração já a protege". Agora ele aponta a prova de verdade (`semearProvaNoPapel` numa escola de teste com dois alunos na turma) e remete ao documento.
   - Nenhum arquivo cita mais o nome antigo do caso.

**Bloqueantes:** nenhum.

**Recomendações:**
- A cláusula `respondeu = alunoId === alunoDaVitrineId` continua sem teste que a derrube hoje. Isso está declarado no "Limite" e no item (e) do `TODO.md`, e não reprova esta correção. Mas o caso com `semearProvaNoPapel` numa escola de teste com dois alunos é a única coisa que tira a mutação `respondeu = true` de "equivalente". Vale fazê-lo antes de a vitrine ganhar um colega no 2ºB.
- No item (e) do `TODO.md`, o trecho "com o bloco `respondeu = true` apontando para ele, a prova" ficou truncado. "Um caso que … a prova" fica mais claro escrito como "seria o caso que a prova".
