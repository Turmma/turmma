# Achados das revisões — `tasks/correcoes/2026-12-01-explain-extensao.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-01 19:06:39 · `tasks/correcoes/2026-12-01-explain-extensao.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum campo novo. O teste copia linhas que já existem (`turma` e `vinculo`) com `usuario_id`, `origem` e `criado_por` tirados das fixtures sintéticas da `SessaoFixtures`. Tudo fica dentro do `begin`/`rollback` do caso (`apps/api/src/atividade/extensao.int.test.ts:541` e `:609`), então nada sobra no banco.
Fora da tabela de dados do docs/lgpd.md: nada. Não há migration, coluna ou código de produção, só o arquivo de teste.
Autorização por objeto: ok. A rota e o repository não mudaram. A consulta continua sendo montada por `AcompanhamentoRepository` dentro de `runInContext(contextoDaProfessora(), …)` (`extensao.int.test.ts:576`), e a nova checagem `conferirOVinculoPelaTurma` exige que o vínculo entre com `escola_id`, `ano_letivo_id` e `turma_id` na condição do índice. Assim o escopo de tenant e de turma fica mais bem provado do que antes.
Logs: limpos. Não há log novo. A mensagem de asserção (`resumo`) só traz tipo de nó, nome de tabela, nome de índice e condição, com ids ou parâmetros. Nenhum nome ou matrícula entra nela.
Auditoria: não se aplica. Nenhuma ação auditável foi criada ou alterada.
Envio externo: nenhum.
Seed/fixture: sintético. As 40 turmas se chamam `'Turma de volume ' || n` e os vínculos são cópias dos alunos sintéticos da fixture, criados e desfeitos na mesma transação.
Bloqueantes: nenhum.
Recomendações:
- O documento `tasks/correcoes/2026-12-01-explain-extensao.md` (seção "Correção") fala em `turmasNovas.rowCount === 40`, mas o código usa `volumeDeTurmas` e o retorno de `semearTurmasDoVolume`. É só texto, mas vale alinhar para quem ler depois.

Fechamento: a correção não muda o que o sistema guarda sobre um aluno nem para onde isso é enviado. A resposta à secretaria continua a mesma de antes desta tarefa.

Arquivos auditados:
- apps/api/src/atividade/extensao.int.test.ts
- tasks/correcoes/2026-12-01-explain-extensao.md

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-01 19:06:41 · `tasks/correcoes/2026-12-01-explain-extensao.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nova nem migration. O teste grava em `turma` e `vinculo` dentro da transação que o `finally` desfaz. As duas inserções copiam `escola_id` e `ano_letivo_id` da aplicação da própria escola, sempre com o filtro `aplicacao.escola_id = $1`. O id das turmas novas vem do default do banco, que é UUID.

Queries verificadas:
- `semearTurmasDoVolume`, em `apps/api/src/atividade/extensao.int.test.ts`. As duas inserções ficam na escola e no ano da aplicação. O join `outra.nome like 'Turma de volume %'` também filtra por `escola_id` e `ano_letivo_id`, então não alcança turma de outra escola. Como a escola é criada pelo teste e tudo volta no `rollback`, nada fica no banco.
- `AcompanhamentoRepository.consulta`, sem mudança. Ela continua rodando no contexto da professora, e o `EXPLAIN` sai dela.
- `conferirOVinculoPelaTurma` passou a exigir que a condição do `vinculo_turma_idx` leve `escola_id`, `ano_letivo_id` e `turma_id`, nessa ordem. O padrão do teste segue a ordem das colunas do índice em `packages/core/drizzle/0010_vinculo.sql:38`. Com isso, a prova do escopo pela escola no vínculo ficou mais forte, não mais fraca.
- O `vinculo_ativo_unico` inclui `turma_id`, então os mesmos alunos podem ter vínculo nas 40 turmas novas sem conflito.

Teste de isolamento: presente e efetivo. Os casos de isolamento e de 404 do arquivo não mudaram. A correção só mexe no caso do `EXPLAIN`: nenhuma exigência saiu e uma entrou (a de `escola_id`, `ano_letivo_id` e `turma_id` na condição do índice do vínculo).

Bloqueantes: nenhum.

Recomendações:
- Em `tasks/correcoes/2026-12-01-explain-extensao.md`, na seção "Correção", o texto cita `turmasNovas.rowCount === 40`, mas no código a conferência está em `volumeDeTurmas`, que devolve `[rowCount, vínculos >= 40]`. Vale alinhar o nome no texto da tarefa.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-01 19:06:41 · `tasks/correcoes/2026-12-01-explain-extensao.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum. A correção só mexe em `apps/api/src/atividade/extensao.int.test.ts`. Ela grava `turma` e `vinculo` (função `semearTurmasDoVolume`, linhas 52-70), e isso acontece dentro da transação que o `finally` desfaz com `rollback`. Nada fica no banco. Nenhum código de produção, migration ou seed muda. Todos com autor humano? Não se aplica: nada é gravado em `Nota`.
Decisão autônoma sobre aluno: ausente. A mudança só controla o volume de dados que o planejador vê no `EXPLAIN` da consulta de acompanhamento.
Aprovação registrada: ok. Nenhum fluxo de saída de IA é tocado.
Supervisão do tutor: ok. O tutor não é tocado.
Autonomia declarada e visível: sim, sem alteração. A governança não é tocada.

O que mais conferi:
- **D55 (discursiva e redação):** nada mudou. Nenhum campo, prompt ou tela que sugira nota.
- **D45 e D64 (medir o professor):** nada mudou. Nenhuma métrica de professor.
- **Supervisão e vigilância (item 7):** nenhuma medição nova sobre o aluno. Os vínculos copiados repetem os mesmos alunos sintéticos da bancada em 40 turmas de volume, só dentro da transação desfeita.
- **O teste que já existia:** continua com todas as exigências que tinha. Agora também exige que o `vinculo_turma_idx` use `escola_id`, `ano_letivo_id` e `turma_id` (`conferirOVinculoPelaTurma`, linhas 73-77, chamada na linha 598). O volume semeado é conferido no `expect` da linha 573, então o empate não volta sem ninguém perceber.

Bloqueantes: nenhum.

Recomendações:
- Em `tasks/correcoes/2026-12-01-explain-extensao.md`, a seção "Correção" fala em `turmasNovas.rowCount === 40`. O código confere esse valor pela tupla `volumeDeTurmas`, que `semearTurmasDoVolume` devolve. Vale alinhar o texto ao nome que está no código. É só texto e não muda o que o teste prova.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-01 19:06:47 · `tasks/correcoes/2026-12-01-explain-extensao.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum. A mudança mexe só no teste do `EXPLAIN` do acompanhamento da prova. Não há código de produção, migration nem índice no diff.
Rate limit: não se aplica
Fila e prioridade: não se aplica
Concorrência: não se aplica. O volume é gravado numa transação que o `finally` desfaz com `rollback`, então nada fica no banco.
Índice e paginação: ok. O teste continua exigindo o `vinculo_turma_idx` e nenhuma varredura sequencial no `vinculo`. Agora também confere que a condição do índice leva `escola_id`, `ano_letivo_id` e `turma_id`, nessa ordem. Rodei o caso sobre o banco de teste acumulado e ele passou: 1 de 1, com os outros 23 pulados pelo `-t`.
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: não se aplica
Bloqueantes: nenhum. As 40 turmas novas recebem vínculos `confirmado` dos mesmos alunos, e isso não esbarra no `vinculo_ativo_unico`, porque a turma faz parte da chave desse índice (`packages/core/src/db/schema/vinculo.ts:64-66`). O teste confere que as 40 turmas e ao menos 40 vínculos entraram, então se o volume sumir ele falha em vez de voltar ao empate sem avisar.
Recomendações:
- `apps/api/src/atividade/extensao.int.test.ts:65`: o insert dos vínculos acha as turmas novas pelo nome (`outra.nome like 'Turma de volume %'`). Se outra suíte um dia gravar e deixar uma turma com esse nome na mesma escola, a contagem pode passar de 40 sem o teste perceber. É mais firme pegar os ids das turmas novas com `returning id` no primeiro insert, ou com um CTE, e usar esses ids no segundo.

## test-engineer · 1ª rodada · APROVADO · 2026-12-01 19:07:16 · `tasks/correcoes/2026-12-01-explain-extensao.md`

VEREDITO: APROVADO

Cenários exigidos:
- Caminho feliz: o `EXPLAIN` da consulta do acompanhamento entra no `vinculo` pelo `vinculo_turma_idx`, com escola, ano e turma na condição do índice, sobre o banco que as outras suítes deixaram.
- Borda 1: a escola com volume de verdade (40 turmas a mais, com vínculos confirmados), para que a escolha do índice deixe de ser empate.
- Borda 2: o volume semeado vem vazio (turma sem aluno confirmado). Nesse caso o teste não pode passar calado.
- Borda 3: a escolha do planejador não pode depender do banco, nem do acumulado nem do novo (`EDUCA_BANCO_NOVO=1`).
- Permissão e isolamento: a correção não muda nada aqui. Só o teste mudou, e o semeio fica preso a `aplicacao.escola_id = $1` e é desfeito no `rollback`.
- Concorrência: não se aplica, porque a correção não tem escrita de produção.

Cobertos:
- O caso `o EXPLAIN da consulta do repository entra pelos índices...` (`apps/api/src/atividade/extensao.int.test.ts:536`) passou quando rodei de novo: 1 passou, 23 pulados pelo `-t`.
- O teste agora exige mais do que antes:
  - Continua pedindo o `vinculo_turma_idx` e nenhum `Seq Scan` no `vinculo` (linhas 587-597).
  - Passa a exigir `escola_id.*ano_letivo_id.*turma_id` no `Index Cond` (linha 64, chamada na 598). A ordem bate com as colunas do índice em `packages/core/src/db/schema/vinculo.ts:68`, então a regex é determinística.
  - Se o índice sair, ou se a turma virar só filtro em vez de condição do índice, o teste fica vermelho.
- O volume é conferido antes do `EXPLAIN`: `turmas.rowCount === 40` e ao menos 40 vínculos novos (linha 573). Se o semeio vier vazio, a falha aparece.
- O semeio não fere nenhuma restrição única: o `vinculo_ativo_unico` inclui `turma_id` (`vinculo.ts:64-66`), então o mesmo aluno em turmas diferentes é aceito. Os inserts filtram pela escola da aplicação, e o `finally` faz o `rollback` (linhas 608-611).
- "Sem mutação" está justificado: o diff só toca arquivo `.int.test.ts`. Não há `.skip`, teste comentado, mock nem provedor de IA.

Bloqueantes: nenhum.

Recomendações:
1. O volume só desfaz o empate se a escola do teste entrar na lista de valores mais comuns do `vinculo` depois do `analyze`. Com uns 7 a 9 alunos confirmados por turma, são perto de 300 vínculos. Se a tabela de vínculos do banco acumulado crescer até a amostra do `analyze` mal pegar essas linhas, o empate pode voltar. Os 10 de 10 verdes do documento valem para o tamanho atual do banco. Vale anotar esse limite na correção ou na retro, sem rodar nada sob carga para provar.
2. O texto da Causa (linha 25 do documento) e o comentário da linha 46 do teste dizem que a escola do teste tem "uma turma só". O teste já usa `a.outraTurma` (linha 170), então ela tem duas. A conclusão não muda, mas convém corrigir a frase.
3. A conferência `(vinculos.rowCount ?? 0) >= 40` é frouxa: ela aceita um único aluno confirmado. Se quiserem que o volume seja exato, podem conferir 40 vezes o número de confirmados da turma da prova.

Arquivos:
- `apps/api/src/atividade/extensao.int.test.ts`
- `tasks/correcoes/2026-12-01-explain-extensao.md`

## test-engineer · 2ª rodada · APROVADO · 2026-12-01 19:18:33 · `tasks/correcoes/2026-12-01-explain-extensao.md`

VEREDITO: APROVADO

Cenários exigidos: o caso do `EXPLAIN` tem que exigir o `vinculo_turma_idx`, com condição em `escola_id`, `ano_letivo_id` e `turma_id`, e nenhuma varredura sequencial. Tem que fazer isso tanto sobre o banco acumulado quanto sobre o banco novo, sem depender do que as outras suítes deixaram. O volume tem que provar que existe (40 turmas e ao menos 40 vínculos) para o empate não voltar sem ninguém ver. E nada pode ficar no banco depois do `rollback`.

Cobertos: nesta rodada conferi só o diff desde a 1ª rodada e o que ele afeta.
- **A recomendação do infra-guardian foi aplicada direito.** O primeiro `insert` agora devolve os ids (`returning id`). O segundo `insert` só vincula alunos a essas turmas (`outra.id = any($3::uuid[])`), sem filtrar mais por `nome like 'Turma de volume %'`. Com isso, uma sobra de outra execução com o mesmo nome não entra mais no volume. O filtro ficou mais estrito, e o `expect` da linha 574 continua exigindo `[200, true, true, 40, true]`. O caso de turma sem aluno confirmado segue sendo pego.
- **O tipo do `cliente` está certo.** Ele passou a declarar `rows: Array<{ id: string }>` e `valores: unknown[]`, sem `any`.
- **As minhas duas recomendações aplicadas estão feitas.** O comentário do teste (linha 47) diz "poucas turmas", e a seção "Causa" do documento diz "duas turmas (a da prova e a `outraTurma` da fixture)". Não sobrou "uma turma só" no arquivo. A seção "Limite da estabilidade" registra que o volume depende de a escola do teste entrar entre os valores mais comuns depois do `analyze`, e que isso não foi provado sob carga.
- **A recusa da conferência exata dos vínculos tem motivo, e o motivo se sustenta.** Ela está na tabela "Recomendações sem aplicar". O caso de turma com zero alunos confirmados continua sendo pego pelo `>= 40`.
- **Rodei o caso uma vez** (`npx vitest run --project integracao apps/api/src/atividade/extensao.int.test.ts -t EXPLAIN`) e ele passou. Os 23 casos pulados são só o efeito do filtro `-t`, não `.skip`.
- **A falta de mutação está justificada.** A linha "Sem mutação" vale: o diff só mexe no teste e no documento.

Bloqueantes: nenhum.

Recomendações:
- Fica a mesma da 1ª rodada, já registrada no documento: a estabilidade vale para o tamanho atual do banco de teste. Se a tabela `vinculo` do banco acumulado crescer muito, vale olhar de novo na retro.

Arquivos:
- apps/api/src/atividade/extensao.int.test.ts
- tasks/correcoes/2026-12-01-explain-extensao.md
