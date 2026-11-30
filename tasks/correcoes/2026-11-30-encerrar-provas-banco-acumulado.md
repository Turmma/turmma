# Correção — o caso dos índices da rotina das provas vencidas depende do que as outras suítes deixaram no banco

**Origem:** `tasks/prd-prova-no-papel/validacao.md` (rodada 1), crítico C2.
**Subagentes obrigatórios:** `test-engineer`, `infra-guardian`, `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`
<!-- `test-engineer` e `infra-guardian` vieram no PEDIDO do Orquestrador. Os outros três são os que `portao-local.ts revisores` traz para o caminho do arquivo alterado (o teste do worker mexe em prova e escola): acrescentados como ele pede. O `revisor-geral` só entra se a correção passar de 5 arquivos fora de `tasks/`, ou tocar `.github/`, `tools/ci/` ou `tools/processo/`: não é o caso. -->

## Sintoma

`apps/worker/test/encerrar-provas.int.test.ts:1059` ("a escolha das escolas com prova vencida e a lista de uma escola descem pelo índice da prova aberta, sem varrer as encerradas") cai com
`expected 54 to be less than or equal to 1`, na suíte e isolado, quando o banco de integração acumulou provas abertas e vencidas de outras suítes (54, online, de 28/11, de fora da funcionalidade).

## Fora desta correção

Nada: a árvore estava limpa.

## Causa

O caso mede, no plano do `EXPLAIN`, as linhas que o filtro da tabela `atividade_aplicada` descartou, e exige `<= 1`: a prova aberta e vencida da escola A que o bloco planta. Só que o
índice `atividade_aplicada_prova_aberta_idx` é `(fecha_em) where avaliativa and estado = 'aberta' and fecha_em is not null`, **sem a escola na frente, de propósito** (a rotina varre todas): toda prova avaliativa aberta e
vencida de qualquer escola passa por ele, e o filtro da consulta da escola A (`escola_id`, ano em curso, modo) descarta as das outras. O `<= 1` só vale se o banco não tiver nenhuma. O banco novo não tem; o acumulado
tem as que outras suítes deixaram abertas (54, online, de 28/11, no dia da validação), e o caso caía com `expected 54 to be less than or equal to 1`, na suíte e isolado, até a rotina de um worker de pé encerrá-las. O
comentário do próprio caso já avisava da dependência, e a regra 40 pede o teste verde no banco novo **e** no acumulado. O bloco não plantava nenhuma prova de outra escola, então o banco novo nunca exercitava o que o acumulado traz.

## Teste que reproduz

`apps/worker/test/encerrar-provas.int.test.ts` › `os índices da rotina (EXPLAIN, §7c)` › `a escolha das escolas com prova vencida e a lista de uma escola descem pelo índice da prova aberta, sem varrer as encerradas`.
O `beforeAll` do bloco passa a plantar 4 provas abertas e vencidas da escola B (o que o acumulado traz, agora também no banco novo). Com só isso, e a asserção antiga, o caso fica **vermelho** de forma determinística no banco
limpo: `AssertionError: expected 4 to be less than or equal to 1` (na versão intermediária do arquivo, só com a semeadura e a asserção antiga, a linha da asserção do plano da lista da escola A; na versão final o caso é achado pelo nome, acima). Depois da correção, verde.

## Correção

Só no arquivo de teste, nenhum arquivo de produção:

- O limite do filtro deixa de ser `1` e passa a ser a **contagem, no banco naquele instante, das provas avaliativas abertas e vencidas** (tudo que o índice da prova aberta alcança, de qualquer escola), contada **depois**
  dos dois `EXPLAIN` (a conta só cresce com o tempo, então nunca fica abaixo do que o plano viu). Isso é o que o caso prova: as 5.000 encerradas nunca chegam ao filtro. Uma varredura da tabela descartaria mais de 5.000 e passaria do limite.
- Duas guardas dizem o que a conta mede: `limite >= 1 + PROVAS_DE_OUTRA_ESCOLA` (o que o bloco plantou está na conta) e `limite < SEMEADAS` (se o banco chegar a ter tantas provas vencidas quanto encerradas semeadas, o limite deixa de distinguir índice de
  varredura e o caso cai pedindo para olhar o banco, em vez de passar sem provar).
- O `beforeAll` planta as 4 provas da escola B (cada uma com o seu artefato, por causa do índice único da prova aberta) e o `afterAll` as apaga, e aos artefatos que `criarAtividade` criou para elas, pela escola B.
- O comentário "Atenção ao próximo vermelho aqui" dava a dependência do banco como aviso; sai, e entra o que o limite é.
- A ordem do caso muda: os dois `EXPLAIN` e a conta primeiro, as asserções depois, para a conta ser posterior aos dois planos.

O que a asserção prova **não** fica mais frouxo: o índice continua sendo exigido nos dois planos (`toContain('atividade_aplicada_prova_aberta_idx')`), e o filtro continua limitado ao que o índice alcança, que está longe das 5.000 encerradas.

**Evidências.** Arquivo inteiro (42 casos) verde no banco limpo, e verde de novo com 54 provas abertas e vencidas de outras escolas plantadas à mão no banco antes da corrida (o cenário da validação; as 54 foram apagadas depois e o banco ficou com 0).

## Mutações

**Sem mutação:** a correção só altera o arquivo de teste `apps/worker/test/encerrar-provas.int.test.ts`; nenhum arquivo de `apps/*/src` nem de `packages/*/src` muda.

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| privacy-guardian (1ª) | "A contagem do limite usa `fecha_em < now()`. Se a consulta de produção comparar a data de fechamento de outro jeito (`<=` ou relógio próprio), a conta pode ficar uma linha abaixo do que o plano viu no limite exato do tempo." | Recusada: o test-engineer (1ª) conferiu que a conta usa o mesmo predicado do índice e o mesmo corte da consulta, `packages/core/src/atividade/provas-vencidas.repository.ts:43-44` e `packages/core/src/db/schema/atividade-aplicada.ts:92`; o próprio privacy-guardian a deixou para o test-engineer, que aprovou |
| infra-guardian (1ª) | "O limite agora inclui as provas abertas e vencidas que outros arquivos deixaram no banco. … Fica para a retro: uma limpeza ou um aviso no fim da suíte apontaria qual arquivo deixa prova aberta sem apagar, que foram as 54 de 28/11." | `TODO.md` (e a retro da funcionalidade): muda outros arquivos de teste, fora do que esta correção toca |
| test-engineer (2ª) | "O comentário ficou com uma frase longa demais. O "então nunca fica abaixo do que o plano viu" está separado da conclusão por um parêntese inteiro. Vale partir em duas frases." (`encerrar-provas.int.test.ts:1074`) | Recusada: a recomendação é de quem aprovou, e as de quem aprova só entram na primeira ordem do documento (já houve a r1); o comentário diz o que precisa, e a redação não muda o que o caso prova |
| test-engineer (2ª) | "os dois artefatos que `criarAtividade(sessoes, a)` cria para a escola A também não são apagados no `afterAll`. Isso já existia antes e está fora do diff desta rodada, mas é o mesmo problema da recomendação 2." (`:1008` e `:1016`) | `TODO.md`, na mesma linha da limpeza das suítes que veio do infra-guardian (1ª): já existia antes da correção e fica fora do diff |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-11-30 20:25:03 | 2026-11-30 20:25:20 | `tenancy-guardian` | 1 | APROVADO | ab1b4c24b9d1a2e82 |
| 2026-11-30 20:25:04 | 2026-11-30 20:25:21 | `privacy-guardian` | 1 | APROVADO | a990de85468ec6103 |
| 2026-11-30 20:25:05 | 2026-11-30 20:25:27 | `conformidade-reviewer` | 1 | APROVADO | ad066e52b64562830 |
| 2026-11-30 20:25:02 | 2026-11-30 20:25:30 | `infra-guardian` | 1 | APROVADO | a0f9021ff772be424 |
| 2026-11-30 20:25:01 | 2026-11-30 20:26:39 | `test-engineer` | 1 | APROVADO | a39f404866584b9fb |
| 2026-11-30 20:36:46 | 2026-11-30 20:37:30 | `test-engineer` | 2 | APROVADO | a7aac96bd82295f1d |
