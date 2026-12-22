# Achados das revisões — `tasks/correcoes/2026-12-18-sem-resposta-por-registro.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-22 10:28:14 · `tasks/correcoes/2026-12-18-sem-resposta-por-registro.md`

VEREDITO: APROVADO

**Tabelas verificadas:** nenhuma tabela nova nem migration no diff. As lidas pela consulta afetada (`mensagem_tutor`, `execucao_agente`, `vinculo`) são filtradas ou unidas por `escolaId`. Onde o recorte é por período, entra também `anoLetivoId`.

**Queries verificadas:** em `apps/api/src/tutor/supervisao.repository.ts`
- **O que mudou:** só o comentário de `#semResposta`. O SQL é o mesmo, e a lista usada no `inArray` agora é derivada de `SEM_RESPOSTA_POR_CODIGO`, com o mesmo conjunto de códigos de antes.
- **`#semResposta`:** as duas subconsultas se amarram à escola da linha externa.
- **`ultimasTrocas` e `semRespostaDeHoje`:** escola e ano vêm do contexto autenticado, com recorte por turma e por vínculo confirmado do professor.
- **Entrada do cliente:** nenhum endpoint novo, nenhum `escolaId` vindo do cliente e nenhum `@Unscoped()` novo.

**Teste de isolamento:** presente e efetivo. Conferi por leitura; não rodei a suíte.
- **Prova do escopo:** em `apps/api/src/tutor/sem-resposta.int.test.ts:455`, só a escola do contexto é a da A; o ano e a professora são da B. Sem a cláusula de escola em `semRespostaDeHoje`, a contagem viria 1 e o caso quebraria.
- **Não revela existência:** as linhas 444 a 450 provam que a turma de outra escola responde igual à inexistente.
- **Teste novo:** a correção não cria query nem módulo, então não precisa de outro.

**Bloqueantes:** nenhum

**Recomendações:**
- Fora do isolamento, para o `conformidade-reviewer`: `IA_ORCAMENTO_ESGOTADO` está como `nao_conta` em `packages/shared/src/tutor/passageiros.ts`. Isso repete o comportamento anterior. Vale confirmar se esse código pode encerrar uma pergunta já aceita (depois do `202`). Se puder, ela não aparece para o professor, e o motivo da decisão deveria estar escrito no registro.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-22 10:28:25 · `tasks/correcoes/2026-12-18-sem-resposta-por-registro.md`

VEREDITO: APROVADO

**Campos pessoais tocados:** nenhum novo. A correção mexe só no critério de `semRespostaHoje` e `ultimasTrocas`, que já estavam no contrato. Os 10 códigos marcados `sem_resposta` são os mesmos da lista antiga (os 9 de `PASSAGEIROS` e o `LIMITE_DA_EXECUCAO`). O professor vê o mesmo que via antes.

**Fora da tabela de dados do docs/lgpd.md:** nada. A linha 53 já descreve o uso do Tutor por aluno, com o número de perguntas sem resposta, sem o texto e sem o código do erro. A linha não cita `PASSAGEIROS`, então não ficou desatualizada.

**Autorização por objeto:** ok.
- O SQL do repository não mudou; ali só mudou comentário.
- `GET /v1/tutor/uso` continua exigindo vínculo confirmado do professor na turma, com escola e ano vindos do contexto e recorte por disciplina.
- Turma alheia e turma inexistente respondem `NAO_ENCONTRADO` do mesmo jeito.
- A saída segue em DTO estrito (`usoDoTutorResponseSchema`).

**Logs:** limpos. O diff não acrescenta nenhum.

**Auditoria:** nada a acrescentar. Não há leitura nova por coordenação ou rede, nem exportação, nota ou permissão. A leitura é do professor da própria turma.

**Envio externo:** nenhum novo. O registro é constante local e não chega ao provedor.

**Seed/fixture:** sintético ("Aluno Sintético …", "Pergunta sintética sem resposta").

**Pergunta de fechamento:** a correção não altera o que é guardado, o arquivo do titular nem o registro de envio. A resposta do código continua a mesma de antes.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **Decidir os códigos de freio que chegam pelo worker.** Em `packages/shared/src/tutor/passageiros.ts`, `LIMITE_DIARIO_DO_TUTOR` e `PACOTE_DO_TUTOR_ESGOTADO` estão como `nao_conta`.
   - Pelo `POST`, a recusa por freio volta 429.
   - Mas `apps/api/src/ia/ia.int.test.ts:812-815` mostra que uma execução agendada também pode terminar `falhou` com `LIMITE_DIARIO_DO_TUTOR`. Se isso ocorrer com a pergunta já gravada, ela fica fora de `trocasHoje` e de `semRespostaHoje`.
   - O comportamento é anterior a esta correção, e não verifiquei se o `POST` real chega a esse estado. Vale registrar o motivo do `nao_conta` no comentário do registro, ou levar a decisão ao `conformidade-reviewer` (D8, D47).

**O que verifiquei:** rodei `packages/shared/src/tutor/passageiros.test.ts`, com 10 de 10 verdes. O teste de integração `apps/api/src/tutor/sem-resposta.int.test.ts` eu só li em parte (o diff, os fixtures e o `semear`), não executei. O prompt não trouxe fotos da tela, e o diff não toca em `apps/web`.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-22 10:28:32 · `tasks/correcoes/2026-12-18-sem-resposta-por-registro.md`

VEREDITO: APROVADO

Escopo: respeitado. O registro exaustivo é o que o P1 da retro da F11 pediu. A classificação dos 53 códigos repete a contagem anterior (os 9 `PASSAGEIROS` mais `LIMITE_DA_EXECUCAO`), e a consulta não mudou.

Aderência à Tech Spec: ok na §5 da `reengenharia-continuacao`, atualizada nesta correção. O item (h) da `techspec.md` da agentes ficou com a definição antiga (recomendação 1).

Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo).

Bloqueantes: nenhum.

Recomendações:
1. `tasks/prd-agentes/techspec.md:88`, item (h): ainda define `SEM_RESPOSTA_DO_TUTOR = [...PASSAGEIROS, LIMITE_DA_EXECUCAO]`. O conjunto é o mesmo, mas a definição agora sai de `SEM_RESPOSTA_POR_CODIGO`. Acrescentar a remissão a esta correção, como foi feito na outra Tech Spec.
2. `.claude/skills/criar-techspec/SKILL.md:68`: manda conferir quem lê o código novo citando só `SEM_RESPOSTA_DO_TUTOR`. A decisão agora se toma em `SEM_RESPOSTA_POR_CODIGO`, e é esse nome que a skill deveria citar.
3. `TODO.md:6053`: a linha pede uma frase no docblock de `#semResposta` sobre código não passageiro. O docblock novo (`apps/api/src/tutor/supervisao.repository.ts:215`) já a traz, então a linha pode ser fechada.
4. `packages/shared/src/tutor/passageiros.test.ts`:
   - O caso "a lista que a consulta usa sai do registro" repete a mesma expressão de `passageiros.ts:95`. A composição já está presa pelo caso literal e pelo bloco seguinte, então ele acrescenta pouco.
   - No caso anterior, a última asserção (nenhum valor fora de `sem_resposta` e `nao_conta`) já é garantida pelo tipo e pode sair.
5. `packages/shared/src/tutor/passageiros.ts:27-39`: o comentário explica o que é `sem_resposta`, mas não dá o critério de `nao_conta`. Quem criar o próximo código vai decidir ali. Uma frase basta: recusa por regra, estado ou limite, e código que nunca chega a `execucao_agente.erro` do Tutor.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-22 10:29:37 · `tasks/correcoes/2026-12-18-sem-resposta-por-registro.md`

VEREDITO: APROVADO
Caminho quente tocado: tutor (leitura da supervisão do professor, `GET /v1/tutor/uso`). O SQL da consulta não mudou.
Rate limit: ok (não tocado)
Fila e prioridade: ok (não tocado; nenhum job novo)
Concorrência: protegida (só leitura; o registro é constante imutável de módulo e serve igual a duas instâncias)
Índice e paginação: ok (só comentário mudou em `supervisao.repository.ts`, e o `inArray` recebe os mesmos 10 códigos, então a consulta não precisa de `EXPLAIN` novo)
Degradação de IA: não se aplica (nenhuma chamada de modelo alterada; `PASSAGEIROS`, que decide o "Tentar de novo", está intacta)
Migration: não se aplica
Métrica e alerta: ok (nenhum caminho novo a medir)

Bloqueantes: nenhum

Recomendações:
- **Códigos de freio e orçamento:** `IA_ORCAMENTO_ESGOTADO`, `LIMITE_DIARIO_DO_TUTOR` e `PACOTE_DO_TUTOR_ESGOTADO` estão como `nao_conta` em `packages/shared/src/tutor/passageiros.ts`.
  - Isso repete o comportamento anterior, então não é regressão.
  - `apps/api/src/ia/orcamento.repository.ts:79`, `:89` e `:102` devolvem os três. Se um deles encerrar a execução depois do `202`, a pergunta some da supervisão. Às 10h, com o orçamento da escola esgotado, isso alcançaria turmas inteiras. Não rastreei esse caminho até o worker.
  - Vale uma decisão explícita de produto e do `conformidade-reviewer`, registrada no `TODO.md`.

Conferido nesta rodada:
- `passageiros.test.ts`: 10 de 10 casos passaram.
- `sem-resposta.int.test.ts`: 34 de 34 casos passaram.
- `tsc --noEmit` saiu 0 em `packages/shared` e em `apps/api`.

## test-engineer · 1ª rodada · APROVADO · 2026-12-22 10:31:35 · `tasks/correcoes/2026-12-18-sem-resposta-por-registro.md`

VEREDITO: APROVADO

**Cenários exigidos:**
1. Código do catálogo sem decisão no registro fica vermelho.
2. Trocar a decisão de um código fica vermelho.
3. A lista usada pela consulta sai do registro.
4. Todo código `sem_resposta` conta na consulta real, e o aluno que só tem essa pergunta aparece.
5. Nenhum código `nao_conta` conta, nem faz o aluno aparecer em `ultimasTrocas`.
6. Bordas do domínio: aluno transferido, professora com duas disciplinas na turma, ano anterior, virada do dia em Brasília e mensagem fixa da D36.
7. Permissão: professora de outra disciplina não vê a pergunta.
8. Isolamento entre as escolas A e B.

**Cobertos:** todos.
- **1 a 3:** os três casos novos de `passageiros.test.ts`. A lista esperada está escrita código a código, então não repete o cálculo do registro.
- **4 e 5:** os dois casos novos de `sem-resposta.int.test.ts` (linhas 228 e 242), em Postgres real. O segundo confere também o aluno que só tem códigos `nao_conta`, o que o caso antigo não fazia.
- **6 a 8:** casos que já existiam, sem alteração e verdes. O de isolamento separa a cláusula de escola das de ano e de vínculo.

**O que conferi:**
- **Testes:** unidade com 10 de 10 e integração com 34 de 34. Não há `.skip`, teste comentado nem provedor pago.
- **Mutações:** os 5 blocos batem com o diff, e cada um cita um caso que chega à cláusula alterada (conferido por leitura, sem aplicar). `--faltando` não aponta nenhuma linha.
- **Tipos:** `npm run typecheck` não mostrou erro até a última leitura, com `shared` e `api` já verificados. Faltava terminar o `apps/worker`, então não vi a saída final; o portão da tarefa precisa confirmá-la.
- **Concorrência:** não se aplica. A mudança é só de leitura, sem escrita nova.

**Bloqueantes:** nenhum

**Recomendações:**
- `apps/api/src/tutor/sem-resposta.int.test.ts:233-238`: o laço compara a contagem com a anterior usando o relógio real. Se a meia-noite de Brasília cair no meio dele, a contagem zera e um código pode faltar em `contados`. O laço leva cerca de 0,4 s, então é raro. Passar um relógio fixo ao repository e o `quando` ao `semear`, como já faz o bloco "o dia", elimina o risco.
- `apps/api/src/tutor/sem-resposta.int.test.ts:27`: o cabeçalho ainda diz "num código de `SEM_RESPOSTA_DO_TUTOR`". Está correto, mas os outros comentários já citam `SEM_RESPOSTA_POR_CODIGO`.

## test-engineer · 2ª rodada · APROVADO · 2026-12-22 10:31:39 · `tasks/correcoes/2026-12-18-sem-resposta-por-registro.md`

VEREDITO: APROVADO

O `npm run typecheck` que faltava terminou com código 0 em todos os pacotes, inclusive o `apps/worker`. Com isso, a ressalva sobre os tipos deixa de valer.

**Cenários exigidos:** os 8 da lista anterior, sem mudança.

**Cobertos:** todos. Unidade com 10 de 10, integração com 34 de 34, e `--faltando` sem nenhuma linha.

**Bloqueantes:** nenhum

**Recomendações** (as mesmas duas):
- `apps/api/src/tutor/sem-resposta.int.test.ts:233-238`: fixar o relógio do laço, que pode falhar se a meia-noite de Brasília cair no meio dele (raro).
- No mesmo arquivo, linha 27: o cabeçalho pode citar `SEM_RESPOSTA_POR_CODIGO`, como os outros comentários.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-22 10:32:13 · `tasks/correcoes/2026-12-18-sem-resposta-por-registro.md`

```
VEREDITO: APROVADO
Caminhos de escrita em Nota: nenhum tocado por esta correção — todos com autor humano? sim, no que o diff alcança (não reauditei os caminhos existentes)
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok (nenhum fluxo de aprovação muda; a exceção da D47 continua só no Tutor)
Supervisão do tutor: ok (sem lacuna nova; uma exclusão anterior, já decidida na Tech Spec, na recomendação 1)
Autonomia declarada e visível: sim (não tocada)
Bloqueantes: nenhum
Recomendações: 3, abaixo
```

**O que conferi**
- **Decisão obrigatória por código:** `SEM_RESPOSTA_POR_CODIGO` é `Record<ErrorCode, …>`, e código novo não compila sem decisão. O furo da 8.0 (regra 70, item 4) fica fechado na origem.
- **Nada muda para o professor:** os `sem_resposta` são os 9 de `PASSAGEIROS` mais `LIMITE_DA_EXECUCAO`, o mesmo conjunto de antes. A consulta em `supervisao.repository.ts` não mudou, só os comentários.
- **Supervisão sem vigilância:** a resposta continua só com a contagem, sem texto da pergunta nem código do erro. O recorte por turma e disciplina e a exclusão da mensagem fixa da D36 seguem iguais.
- **Freio do dia e pacote do mês:** o `POST` confere os dois na transação que grava a pergunta. A recusa ali não deixa pergunta gravada.
- **Testes:** rodei `passageiros.test.ts` (10 de 10) e `npm run typecheck` (sem erro). Não rodei `sem-resposta.int.test.ts` nem as mutações; esses eu só li.

**Recomendações**
1. **Prova que abre depois de o modelo responder.** `turno.command.ts:260` descarta a resposta com `TUTOR_PAUSADO_EM_AVALIACAO`, que é `nao_conta`. Se era a única pergunta do aluno, ele não aparece para o professor, embora a conversa tenha ido ao modelo.
   - Não bloqueia: é anterior a esta correção, e a Tech Spec da reengenharia-continuacao (linha 165) exclui a S12 de propósito.
   - O produto deve confirmar essa exclusão antes de liberar o Tutor ao piloto. Não a achei como limitação em `docs/aia/tutor.md`.
2. **Comentário que promete demais.** `packages/shared/src/tutor/passageiros.ts` diz que quem corta a pergunta depois de ela ir ao modelo "não a faz sumir do que o professor vê". O caso acima é exceção, e o comentário deve citá-la.
3. **Motivo dos `nao_conta` que o Tutor pode gravar.** Só S12, `FUNCAO_SUSPENSA` e `NAO_ENCONTRADO` têm motivo escrito. `SEM_MATERIAL_DA_SERIE` também pode encerrar a execução depois do `202`, pelo `preparar`. O gateway também consulta o orçamento no worker (`llm-gateway.ts:454`), então vale conferir `LIMITE_DIARIO_DO_TUTOR` e `PACOTE_DO_TUTOR_ESGOTADO`. Uma linha de motivo para cada um deixaria a decisão explícita.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-22 10:48:32 · `tasks/correcoes/2026-12-18-sem-resposta-por-registro.md`

VEREDITO: APROVADO

Escopo: respeitado. Desde a 1ª rodada mudaram só comentários, documentação, `TODO.md` e o relógio de um teste. A classificação dos códigos e a consulta são as mesmas.

Aderência à Tech Spec: ok. A §5 de `tasks/prd-reengenharia-continuacao/techspec.md` cita `SEM_RESPOSTA_POR_CODIGO`. A remissão que falta em `tasks/prd-agentes/techspec.md:88` está no `TODO.md`, com dono.

Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo).

Bloqueantes: nenhum. A 1ª rodada não exigiu correções. Conferi o que foi feito com as recomendações dela:
- **Critério de `nao_conta`:** está escrito em `packages/shared/src/tutor/passageiros.ts:82-91`. Conferi no código que `IA_ORCAMENTO_ESGOTADO` só sai da fila `lote` (`apps/api/src/ia/orcamento.repository.ts`). Conferi também que o gateway consulta o freio de novo e que a prova aberta no `concluir` descarta a resposta (`apps/api/src/tutor/turno.command.ts:260`).
- **Relógio fixo no laço do teste:** a pergunta gravada às 12h UTC e a leitura às 13h UTC caem no mesmo dia de Brasília. O caso continua provando a decisão código a código.
- **Linha do `TODO.md` sobre o docblock de `#semResposta`:** fechada.
- **Retirada de asserções em `passageiros.test.ts`:** recusada com motivo aceitável, porque o bloco 3 de mutações cita aquele caso.

Recomendações:
1. `docs/aia/tutor.md:425`: a limitação nova cita só `TUTOR_PAUSADO_EM_AVALIACAO`. A pergunta aceita e depois recusada pelo freio no worker (`LIMITE_DIARIO_DO_TUTOR`, `PACOTE_DO_TUTOR_ESGOTADO`) também some do que o professor vê, e isso está só no comentário do código e no `TODO.md`. Uma frase na AIA deixaria a limitação completa.
2. `apps/api/src/tutor/supervisao.repository.ts:217-219`: o docblock cita só três dos códigos `nao_conta`, e a lista explicada agora está em `passageiros.ts`. Remeter a ela evita que as duas se afastem.
