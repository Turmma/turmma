# Índice dos achados das revisões

Uma linha por rodada que exigiu alguma coisa. O texto inteiro está no arquivo do documento, nesta
pasta (`<documento>.md`), no bloco com o mesmo fim. Escrito pelo hook `tools/processo/revisoes.ts`.
Não edite à mão.

Leia este índice antes de codar, e abra só os blocos que interessam à tarefa de agora.

| Fim | Revisor | Rodada | Veredito | Documento | O que exigiu |
|---|---|---|---|---|---|
| 2026-12-01 12:17:29 | `frontend-reviewer` | 1ª | AJUSTES NECESSÁRIOS | `revisao-spec` | Tech Spec §9 e `cenarios.md` §4: carregando e vazio não estão especificados nas telas novas. Vazio está só em "Sem contestação: nada". Isso é omissão, não… |
| 2026-12-01 12:17:46 | `pedagogia-reviewer` | 1ª | AJUSTES NECESSÁRIOS | `revisao-spec` | Tech Spec §5.1, §9 e cenários §4: o motivo `mais_de_uma_certa` e o `nenhuma_certa` não têm desfecho definido. O aluno é induzido a um caminho sem saída, e o… |
| 2026-12-01 12:18:36 | `tenancy-guardian` | 1ª | REPROVADO | `revisao-spec` | A mensagem de erro pode revelar o dado antes de checar o alcance, e nenhum teste pega isso. |
| 2026-12-01 12:19:06 | `privacy-guardian` | 1ª | REPROVADO | `revisao-spec` | Tech Spec §4, parágrafo do `apresentado`, e `cenarios.md` RF2 ("O `recorrecao` do lote novo lista… os alunos cujos acertos mudaram, com antes e agora"). |
| 2026-12-01 12:19:27 | `conformidade-reviewer` | 1ª | REPROVADO | `revisao-spec` | A explicação escrita pela IA chega ao aluno ao lado de um gabarito que ela contradiz (Tech Spec §1, §5.7, §9; cenários §1 RF2). |
| 2026-12-01 12:19:39 | `infra-guardian` | 1ª | REPROVADO | `revisao-spec` | Techspec §5.1 (com §7c "Caminho quente" e `cenarios.md` §3, "Correção × encerrar") |
| 2026-12-01 12:20:52 | `test-engineer` | 1ª | REPROVADO | `revisao-spec` | Nenhuma rota tem cenário de escola sem ano letivo em curso (Tech Spec §4; `cenarios.md` §2). |
| 2026-12-01 12:21:49 | `revisor-geral` | 1ª | REPROVADO | `revisao-spec` | §5.8 deixou de fora três lugares que leem o estado do lote. Com o estado novo `substituida`, cada um quebra de um jeito: |
| 2026-12-01 12:28:19 | `frontend-reviewer` | 2ª | APROVADO | `revisao-spec` | `cenarios.md` §4: a lista de quem mudou está limitada ao lote, mas não diz isso. Vale escrever na tarefa que ela é a mesma lista do lote, que já tem… |
| 2026-12-01 12:28:30 | `pedagogia-reviewer` | 2ª | APROVADO | `revisao-spec` | Teste de `vigente`. `cenarios.md` só tem teste de `vigente` falso para o recorrigido pendente (linha 45). Falta um cenário para cada um dos outros casos:… |
| 2026-12-01 12:28:47 | `privacy-guardian` | 2ª | APROVADO | `revisao-spec` | `tasks/prd-correcao-e-atencao/prd.md:73`: a tabela de dados do PRD §8 ainda diz que a retenção do gabarito corrigido é "a do artefato". Hoje contradiz… |
| 2026-12-01 12:28:54 | `infra-guardian` | 2ª | APROVADO | `revisao-spec` | Estado relido depois da trava (§5.1, `techspec.md:77`). Escrever que a correção decide entre aplicação aberta e encerrada pelo estado relido depois de travar.… |
| 2026-12-01 12:28:58 | `tenancy-guardian` | 2ª | REPROVADO | `revisao-spec` | `tasks/prd-correcao-e-atencao/techspec.md:88` e `cenarios.md:65`. Esta rodada trocou o motivo por `alternativa` e criou uma checagem nova: a alternativa do… |
| 2026-12-01 12:29:37 | `test-engineer` | 2ª | REPROVADO | `revisao-spec` | Contestação aceita com alternativa diferente da corrigida. Locais: `techspec.md:78-79` (§5.1), `techspec.md:89` (§5.5) e `cenarios.md:50`, `:45` e `:91`. |
| 2026-12-01 12:29:40 | `conformidade-reviewer` | 2ª | REPROVADO | `revisao-spec` | da rodada 1 |
| 2026-12-01 12:30:29 | `revisor-geral` | 2ª | REPROVADO | `revisao-spec` | A. A contestação vira "aceita" sem olhar a alternativa que o aluno marcou. Isso nasce da decisão nova do Joaquim (um motivo só, com a alternativa que o aluno… |
| 2026-12-01 12:39:48 | `pedagogia-reviewer` | 3ª | APROVADO | `revisao-spec` | Em `cenarios.md` §4, "Aluno, por questão": para a contestação ainda aberta depois da correção do gabarito, acrescentar uma frase como "Quem dá a aula ainda vai… |
| 2026-12-01 12:39:50 | `tenancy-guardian` | 3ª | APROVADO | `revisao-spec` | `cenarios.md:54`: depois de uma correção, a contagem de abertas das turmas sem vínculo cai exatamente pelo número de alunos dessas turmas que marcaram a… |
| 2026-12-01 12:40:18 | `conformidade-reviewer` | 3ª | APROVADO | `revisao-spec` | Contestação aceita que uma correção seguinte desmente: o aluno marcou C, foi aceita, e depois o gabarito vai de C para D. Ela fica aceita, ligada à correção… |
| 2026-12-01 12:40:30 | `test-engineer` | 3ª | APROVADO | `revisao-spec` | Onde a correção fica presa, em `cenarios.md:92` (contestar × corrigir). A tarefa precisa fixar esse ponto depois do `update` que aceita as contestações, por… |
| 2026-12-01 12:41:17 | `revisor-geral` | 3ª | REPROVADO | `revisao-spec` | `techspec.md:84` (§5.2) e `cenarios.md:35`: o "mesmo número" não vale quando outro lote é substituído no meio. |
| 2026-12-01 12:44:01 | `revisor-geral` | 4ª | REPROVADO | `revisao-spec` | O `vigente` sozinho não separa os textos que o aluno deve ler, e os próprios documentos se contradizem sobre ele. Locais: `techspec.md:60`, `cenarios.md:26`,… |
| 2026-12-01 12:46:04 | `revisor-geral` | 5ª | APROVADO | `revisao-spec` | `techspec.md:59`: a contestação devolve "data", no singular. A frase de `aceita_corrigida_de_novo` ("Aceita em <data>", `cenarios.md:135`) precisa do… |
| 2026-12-01 15:02:00 | `test-engineer` | 1ª | SEM VEREDITO | `1_task` | Veredito: AJUSTES. Há três problemas de ordem entre tarefas, um caso que só passa se a regra estiver errada, cinco cenários do `cenarios.md` sem tarefa e… |
