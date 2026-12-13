# Índice dos achados das revisões

Uma linha por rodada que exigiu alguma coisa. O texto inteiro está no arquivo do documento, nesta
pasta (`<documento>.md`), no bloco com o mesmo fim. Escrito pelo hook `tools/processo/revisoes.ts`.
Não edite à mão.

Leia este índice antes de codar, e abra só os blocos que interessam à tarefa de agora.

| Fim | Revisor | Rodada | Veredito | Documento | O que exigiu |
|---|---|---|---|---|---|
| 2026-12-12 21:41:35 | `llm-integrator` | 1ª | APROVADO | `revisao-spec` | Em §8 ou na tarefa, listar as variáveis explícitas do prompt de `gerar_rubrica`: enunciado, gênero, critérios, níveis, série e disciplina. Também dizer que o… |
| 2026-12-12 21:41:46 | `frontend-reviewer` | 1ª | APROVADO | `revisao-spec` | Carregando e erro de carga. A §9 e o `cenarios.md` §6 não os descrevem em nenhuma das telas novas ou alteradas. Faltam: |
| 2026-12-12 21:41:51 | `pedagogia-reviewer` | 1ª | APROVADO | `revisao-spec` | Revisar a lista fechada de juízo da §8 para não reprovar rubrica legítima, com cenário que a prove. |
| 2026-12-12 21:42:02 | `tenancy-guardian` | 1ª | APROVADO | `revisao-spec` | Cenários §2: falta o caso de corpo com `escolaId` ou `anoLetivoId` recusado pelo esquema estrito. Vale para `parametrosDaRubricaSchema`, para o corpo do `PUT… |
| 2026-12-12 21:43:21 | `privacy-guardian` | 1ª | REPROVADO | `revisao-spec` | Tech Spec §7, linha "Campos novos", e §7b. A spec admite que um texto de aluno colado no enunciado do cartão chega ao modelo, e por isso declara as duas… |
| 2026-12-12 21:43:28 | `test-engineer` | 1ª | REPROVADO | `revisao-spec` | Faltam a escola sem ano letivo e o vínculo encerrado com outro aberto nas rotas novas (cenarios.md §2). |
| 2026-12-12 21:43:35 | `conformidade-reviewer` | 1ª | REPROVADO | `revisao-spec` | Tech Spec §7b, "Resto declarado", e §8, "Conferência da saída" de `gerar_rubrica`. A proteção descrita não cobre a sugestão de nota sobre texto de aluno colado… |
| 2026-12-12 21:44:54 | `infra-guardian` | 1ª | REPROVADO | `revisao-spec` | Tech Spec §7c, linha "PDF", e §5.4, "Aplicar e imprimir": o caderno com discursivas é gerado dentro do request, e o próprio precedente mostra que não cabe. |
| 2026-12-13 01:11:24 | `llm-integrator` | 2ª | APROVADO | `revisao-spec` | Registrar na tarefa da rubrica a conta real de tokens de saída do pior caso, que é 15 objetivas mais 1 discursiva (cerca de 5.900), para a margem ficar visível. |
| 2026-12-13 01:11:33 | `tenancy-guardian` | 2ª | APROVADO | `revisao-spec` | §4: declarar que `discursivas.pdf` não aceita query string. Um parâmetro que a rota não conhece deve responder o mesmo `404`, como já faz o… |
| 2026-12-13 01:12:28 | `conformidade-reviewer` | 2ª | APROVADO | `revisao-spec` | Texto curto sem a chave armada (§7b). Com `atribuiNotaOuConceito` desligado nos níveis, um texto de aluno curto colado no enunciado, sem dois-pontos, sem aspas… |
| 2026-12-13 01:13:00 | `test-engineer` | 2ª | REPROVADO | `revisao-spec` | Tech Spec §3 (`parametrosDeFerramentaSchema`) e `cenarios.md` §1, linha 20: a mutação "teto 5" não deixa a linha vermelha. |
| 2026-12-13 01:13:15 | `infra-guardian` | 2ª | APROVADO | `revisao-spec` | §3 e §7c, o check de `consumo_ia`. O `migrar` roda tudo numa transação só. Por isso o `ADD … NOT VALID` seguido do `VALIDATE` varre a `consumo_ia` inteira com… |
| 2026-12-13 01:13:16 | `privacy-guardian` | 2ª | REPROVADO | `revisao-spec` | Tech Spec §7b, "Resto declarado", e §7, linha "Provedor externo"; `cenarios.md` §1, linha 28 (nova nesta rodada). |
| 2026-12-13 01:17:09 | `privacy-guardian` | 3ª | APROVADO | `revisao-spec` | §7, linha "Provedor externo": escrever na própria Tech Spec o que hoje só está no consolidado do `revisao-spec.md`. A atividade segue como hoje: o tema… |
| 2026-12-13 01:17:12 | `conformidade-reviewer` | 3ª | APROVADO | `revisao-spec` | A palavra "segue" na §7b está errada. Hoje a conferência de nota (`atribuiNotaOuConceito`) só roda em `propor_ferramenta`… |
| 2026-12-13 01:17:37 | `test-engineer` | 3ª | APROVADO | `revisao-spec` | `cenarios.md` §1, linha 21: tirar a mutação "ausente contando 0" da coluna, ou dizer que ela não muda o resultado. |
| 2026-12-13 01:17:48 | `infra-guardian` | 3ª | REPROVADO | `revisao-spec` | Tech Spec §3 ("Migrations", item `0077`) e §7c ("Migration e volta"). A spec diz que a 0077 cria só o check `consumo_ia_rubrica_sem_conversa`. Isso não basta.… |
| 2026-12-13 01:19:48 | `infra-guardian` | 4ª | APROVADO | `revisao-spec` | §7c, volta do código. Pode haver job de `gerar_rubrica` ainda na fila `ferramenta` quando o código anterior voltar. O worker anterior não conhece a tarefa, e o… |
