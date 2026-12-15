# Achados das revisões — `tasks/correcoes/2026-12-15-edicao-nova-do-material-na-esteira.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-15 14:38:02 · `tasks/correcoes/2026-12-15-edicao-nova-do-material-na-esteira.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum (só o relógio de um caso de e2e muda; nenhum arquivo de `apps/*/src` nem de `packages/*/src` é alterado)
Rate limit: não se aplica
Fila e prioridade: ok (a leitura do PDF continua no worker, fora do request; o caso segue esperando por ela)
Concorrência: protegida (nada mudou)
Índice e paginação: ok (nada mudou)
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok (nada mudou)
Bloqueantes: nenhum

Recomendações:
- O comentário em `e2e/material-painel.spec.ts:171` diz "a espera final tem o prazo de 30 s do worker". Os 30 s são o `PRAZO_DA_LEITURA_MS` (linha 29), que é o prazo da `expect` nas linhas 201 e 202, não do worker. Trocar para "o prazo de 30 s da espera da leitura (`PRAZO_DA_LEITURA_MS`)", para quem ler depois não procurar um limite de 30 s no worker.
- A causa registrada é o disco do runner (o checkpoint do Postgres levou 100 s escrevendo). Se `test.slow()` continuar aparecendo em casos novos de `material*.spec.ts`, essa causa vira item da esteira (D52): um runner com disco mais rápido, ou a configuração de checkpoint do Postgres no compose de e2e. Não vale ir triplicando o relógio caso a caso. Fica registrado para a retro.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-15 14:38:06 · `tasks/correcoes/2026-12-15-edicao-nova-do-material-na-esteira.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum. A mudança é a linha `test.slow()` e um comentário de três linhas no caso de e2e `e2e/material-painel.spec.ts:170`, nas linhas 171 a 174. Nenhuma asserção, nenhum dado e nenhum fluxo de dados muda.

Fora da tabela de dados do docs/lgpd.md: nada, porque nenhum campo é novo.

Autorização por objeto: ok. A mudança não toca nenhuma rota, repository nem DTO. O caso continua consultando o banco com `escolaId` (`edicoesDoMaterialNoBanco(escolaId, id)`, `seriesDoMaterialNoBanco(escolaId, …)`).

Logs: limpos. O comentário novo só cita o número da esteira, os tempos medidos e o checkpoint do Postgres. O documento da correção (`tasks/correcoes/2026-12-15-edicao-nova-do-material-na-esteira.md`) cita um trecho do log da esteira com o nome do evento (`material.atualizado`), parte do UUID de um material e a linha do checkpoint. Nada disso é nome, matrícula, resposta, nota, conversa nem prompt. O id é de um material criado pelo próprio caso num banco efêmero da esteira, e não é dado de pessoa.

Auditoria: não se aplica. Nenhuma ação que a regra 20.10 exige foi criada ou alterada.

Envio externo: nenhum. Nada vai para provedor de IA, e o caso continua usando o worker local para ler o PDF.

Seed/fixture: sintético. O caso usa `'Apostila 2026'`, `'2ª edição'`, `CAMINHO_DO_PDF_DE_DEMONSTRACAO` e a equipe criada pelo `abrirMaterial`, e nada disso mudou.

Pergunta de fechamento: a correção não muda o que o sistema guarda sobre um aluno nem para onde isso vai. A resposta do código à secretaria continua a mesma de antes.

Bloqueantes: nenhum.

Recomendações: nenhuma da minha regra. O comentário e o documento seguem o padrão dos casos vizinhos de `material.spec.ts`, que já usam `test.slow()` com o tempo medido.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-15 14:38:06 · `tasks/correcoes/2026-12-15-edicao-nova-do-material-na-esteira.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum alterado nesta correção. Todos com autor humano? Não se aplica: o diff não toca `Nota`, nenhum job, nenhum seed, nenhuma importação e nenhum webhook.
Decisão autônoma sobre aluno: ausente.
Aprovação registrada: ok. Nenhum fluxo de saída de IA foi alterado. O caso testa o envio de uma edição nova do material da escola (ingestão de PDF). Essa leitura é feita pelo worker e não é uma saída de IA que chega ao aluno.
Supervisão do tutor: ok, porque o tutor não é tocado.
Autonomia declarada e visível: sim, sem mudança. Nenhum agente nem nível de autonomia aparece no diff.
Bloqueantes: nenhum.
Recomendações: nenhuma sobre a regra 70.

O que vi:
- O diff em `e2e/material-painel.spec.ts:171-174` acrescenta só um comentário com os tempos medidos e a linha `test.slow()` no caso `editar as séries e enviar a edição nova…`. Isso triplica o tempo máximo do caso, de 30 s para 90 s.
- Nenhuma asserção mudou. As linhas 198 a 205 continuam exigindo:
  - uma única linha na lista;
  - o texto `Pronto · 6 páginas`;
  - a edição gravada no banco com título, estado e nome;
  - as séries herdadas `['ef_anos_finais:6', 'ef_anos_finais:7']`.
- `PRAZO_DA_LEITURA_MS` também não mudou. O teste não ficou mais fraco nem passou a esconder uma regra.
- Nenhum arquivo de `apps/*/src` ou `packages/*/src` foi alterado. Então a linha `**Sem mutação:**` em `tasks/correcoes/2026-12-15-edicao-nova-do-material-na-esteira.md:64` está correta.
- `docs/regulacao.md` não foi alterado, e nada na correção exige que seja.
- O prompt não trouxe fotos da tela, então não houve conferência visual.
- Nada no diff toca nota proposta em discursiva ou redação (D55), uso induzido (D59), vigilância (item 7) ou medição do professor (item 8).

## test-engineer · 1ª rodada · APROVADO · 2026-12-15 14:38:18 · `tasks/correcoes/2026-12-15-edicao-nova-do-material-na-esteira.md`

VEREDITO: APROVADO

**Cenários exigidos:** esta correção não traz regra de negócio nova. A única mudança é o tempo máximo de um caso de e2e: a linha `test.slow()`, com comentário, em `e2e/material-painel.spec.ts:171-174`. O que precisava ser provado:
- Nenhuma asserção do caso mudou: continua exigindo uma só linha na lista, `Pronto · 6 páginas`, a edição no banco com título, estado e nome da edição, e as séries herdadas `['ef_anos_finais:6', 'ef_anos_finais:7']`.
- O prazo da espera da leitura (`PRAZO_DA_LEITURA_MS = 30_000`, linha 29) não foi ampliado. Se ele crescesse, o caso deixaria de pegar um worker lento de verdade.
- O tempo novo cobre o pior caso visto na esteira: preparo de ~23 s, mais as duas esperas seguidas de até 30 s cada (linhas 201 e 202), dá ~83 s, abaixo dos 90 s.
- O caso não depende de máquina folgada para passar.
- Nenhum `.skip` foi introduzido e nenhuma asserção foi afrouxada.

**Cobertos:**
- O `git diff` só adiciona as quatro linhas (três de comentário e o `test.slow()`). Nenhuma asserção, prazo de `expect` ou dado de preparo mudou.
- `PRAZO_DA_LEITURA_MS` continua em 30 s, e o caso continua vermelho se a edição anterior não sair da lista ou se a nova não ficar pronta.
- O padrão é o mesmo dos casos vizinhos em `e2e/material.spec.ts:222, 378, 403, 625`.
- Nada mudou em `apps/*/src` nem em `packages/*/src`, então não se exige mutação. O documento declara `**Sem mutação:**` com o motivo (linha 64).
- Não há reprodução determinística, e o documento diz isso. A evidência é o log da esteira (o `PATCH` saiu 23 s depois do início, durante um checkpoint de 100 s do Postgres) e a medição dos outros casos que esperam a leitura sem `test.slow()`, na mesma esteira vermelha, com mais que o dobro de folga. A correção aumenta a folga, não depende de máquina livre, e é o que a regra pede.
- Sem `.skip`, sem teste comentado, sem mock, sem chamada a provedor de IA.
- Concorrência não se aplica.

**Bloqueantes:** nenhum.

**Recomendações:**
1. O comentário em `e2e/material-painel.spec.ts:171` diz "a espera final tem o prazo de 30 s do worker". O prazo é da asserção do teste (`PRAZO_DA_LEITURA_MS`), não do worker. Melhor escrever algo como "a espera final tem o prazo de 30 s da leitura (`PRAZO_DA_LEITURA_MS`)", para ninguém achar que o worker tem um corte em 30 s.
2. Pela regra 40, a checagem de duração do portão usa o prazo que o caso tinha no HEAD. Como o HEAD não tinha `test.slow()`, o limite que vale nesta rodada é metade de 30 s, ou seja 15 s. O documento mediu até 13,2 s no `celular`, perto desse limite. Se o portão local ficar vermelho por duração nesta rodada, o motivo é esse, e não o caso. Vale registrar isso no documento.
3. As durações dos três casos de `material.spec.ts` sem `test.slow()` (linhas 155, 338 e 701) poderiam virar comentário nesses próprios casos, para a próxima pessoa não ter de reabrir a mesma análise.

**Arquivos auditados:**
- `e2e/material-painel.spec.ts`
- `tasks/correcoes/2026-12-15-edicao-nova-do-material-na-esteira.md`
