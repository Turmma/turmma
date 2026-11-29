# Correção — o teste da rotina das provas vencidas converte a aplicação em papel por UPDATE, e o trigger da 3.0 recusa

**Origem:** esteira run 46286494509 em `4c678644` (depois da 3.0): `gh run view 46286494509 --log-failed`, job `integração 2/3`, arquivo `apps/worker/test/encerrar-provas.int.test.ts`.
**Subagentes obrigatórios:** `test-engineer`, `tenancy-guardian`, `infra-guardian`, `privacy-guardian`, `conformidade-reviewer`
<!-- Os guardiões vieram no PEDIDO do Orquestrador: `tenancy-guardian` e `infra-guardian` (e o `test-engineer`, de toda correção). A correção só altera um arquivo de teste. -->

## Sintoma

Cinco casos de `apps/worker/test/encerrar-provas.int.test.ts` caem:

- os quatro de `a prova no papel não é da rotina (prova-no-papel, 1.0; Tech Spec §7c)`, com `23514` e
  `constraint: atividade_aplicada_modo_imutavel` (`PL/pgSQL function exigir_modo_e_versoes_imutaveis() line 3 at RAISE`), no `sql` da
  linha 62 chamado por `papelVencido` (linha 707);
- `os índices da rotina (EXPLAIN, §7c) › a escolha das escolas com prova vencida e a lista de uma escola descem pelo índice da prova aberta, sem varrer as encerradas`,
  com `AssertionError: expected 4 to be less than or equal to 1` (linha 1056).

## Fora desta correção

Nada: a árvore estava limpa.

## Causa

Falha da **tarefa 3.0** (`073f7fc3`, a 0071), vista só na esteira. A 0071 criou o gatilho `atividade_aplicada_modo_imutavel`
(`BEFORE UPDATE OF "modo", "versoes"`, `WHEN` o valor muda): `modo` e `versoes` não mudam depois do INSERT (Tech Spec, seção 3, "A 0071").
O `papelVencido` do teste da 1.0 cria uma prova online com `provaVencida` e a converte por
`update atividade_aplicada set modo = 'papel_foto', versoes = 1, duracao_min = null`: exatamente o que o gatilho recusa. O portão da 3.0 não
rodou esse arquivo, porque a 3.0 não o alterou (a regra 40 diz que o que a tarefa quebra fora dos testes que alterou aparece na esteira).

O EXPLAIN é consequência: o `papelVencido` falha depois de `provaVencida` ter criado a online, e o `apagar` do fim do caso não roda. As
provas online vencidas e abertas dos quatro casos ficam na escola e na tabela, e o plano da escolha global e o da lista por escola
removem essas linhas no filtro (`Rows Removed by Filter` = 4, uma por caso que vazou), contra o limite de 1 do teste.

O gatilho é regra da 3.0 e não é afrouxado: o desenho dele está certo (a Tech Spec não diz outra coisa), e o que estava errado era o teste
fabricar o papel por uma mudança de modo que o produto nunca faz.

## Teste que reproduz

`apps/worker/test/encerrar-provas.int.test.ts`: os cinco casos acima, que já existem e caem hoje (vermelho antes). O defeito é do próprio
teste, e a correção é no helper `papelVencido` do bloco `a prova no papel não é da rotina`; os casos que o usam são a prova de que ele
volta a semear um papel válido, e o EXPLAIN, de que nada mais vaza.

## Correção

Só o teste mudou, em `apps/worker/test/encerrar-provas.int.test.ts`: o `papelVencido` deixa de criar a online com `provaVencida` e convertê-la por
`UPDATE` e passa a semear a aplicação já como `papel_foto` com `versoes = 1` e `duracao_min` nulo, num `INSERT` com as mesmas colunas
que o bloco dos índices já usa (o artefato vem de `criarAtividade`, e a janela de `abre_em` e `fecha_em` é a de antes: fechou há `fechouHaMin`).
O gatilho `atividade_aplicada_modo_imutavel` fica como está, e a migration não muda. Os quatro casos do papel voltam a provar o que
provavam (o papel vencido não entra em `escolasComProvaVencida`, em `vencidasDaEscola`, no medidor nem em `encerrarPeloLimite`), e o EXPLAIN
volta a ver uma tabela sem as provas que vazavam. Rodado isolado: 42 de 42 verdes (antes, 5 vermelhos).

**Sem mutação:** a correção só altera um arquivo de teste; nenhum arquivo de `apps/*/src` nem de `packages/*/src` muda.

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| test-engineer (1ª), infra-guardian (1ª) | Registrar os ids criados pelos casos num `afterEach` (ou `finally`) em vez de `apagar(...)` no fim de cada `it`, para a falha de um caso não vazar para o EXPLAIN | `TODO.md`: é anterior a esta correção e reestrutura vários casos e blocos do arquivo, além do `papelVencido` |
| conformidade-reviewer (1ª), tenancy-guardian (1ª), infra-guardian (1ª) | Helper único de semeadura de `atividade_aplicada` (`semearAplicacao`) no lugar do INSERT repetido | Recusada: o INSERT do bloco dos índices (linhas 1010 a 1021) é outro: semeia 5.000 linhas com `generate_series`, sem `modo` nem `versoes`; o do `papelVencido` é de uma linha só. Não há cópia a juntar sem redesenhar o bloco dos índices, que esta correção não toca |
| test-engineer (1ª) | Conferir "42 de 42 verdes" | Sem ação: é confirmação |

Aplicada (ordem da Mesa, rodada 1): o comentário no caso do EXPLAIN, dizendo de que depende o limite de 1 linha removida.

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-11-29 15:01:24 | 2026-11-29 15:01:44 | `conformidade-reviewer` | 1 | APROVADO | a46068ec5834dd38b |
| 2026-11-29 15:01:23 | 2026-11-29 15:01:45 | `privacy-guardian` | 1 | APROVADO | ab5e4560b1f15fae2 |
| 2026-11-29 15:01:21 | 2026-11-29 15:01:47 | `tenancy-guardian` | 1 | APROVADO | afcf43e0eb72371f4 |
| 2026-11-29 15:01:22 | 2026-11-29 15:02:15 | `infra-guardian` | 1 | APROVADO | a1129f91d5e77e554 |
| 2026-11-29 15:01:20 | 2026-11-29 15:02:52 | `test-engineer` | 1 | APROVADO | a1e385a9ae7782c47 |
