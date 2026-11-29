# Achados das revisões — `tasks/prd-prova-no-papel/4_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-11-29 15:37:19 · `tasks/prd-prova-no-papel/4_task.md`

VEREDITO: APROVADO

Tabelas verificadas: a tarefa não cria tabela nem migration. Li as tabelas que as duas leituras novas usam: `atividade_aplicada`, `artefato`, `turma`, `folha_resposta`, `versao_da_prova` e `usuario`. Todas têm `escolaId`, e as que variam por período têm também `anoLetivoId`. Os ids são UUID: o `:id` passa pelo `IdPipe` e o `?alunoId=` por `z.uuid()`.

Queries verificadas:
- `FolhasRepository.prova(id)` (`apps/api/src/atividade/prova-no-papel/folhas.repository.ts:101`) repete `#aplicacaoNoAlcance`: escola e ano vêm do contexto, com `modo = papel_foto` e o vínculo confirmado do professor na turma e na disciplina. As junções com `artefato` e `turma` exigem escola, ano e id.
- `FolhasRepository.alunosParaImprimir` (`folhas.repository.ts:117`) prende `folhaResposta.escolaId` por `requireEscolaId()` e `anoLetivoId` por `requireAnoEmCurso()`, junto com a aplicação, `substituidaEm IS NULL` e o `alunoId` opcional. As junções com `usuario` e `versao_da_prova` também exigem a escola.
- `ProvaNoPapelService.cadernos` confere o alcance (`folhas.aplicacao`) antes de pegar vaga e antes das leituras. Por isso a aplicação de outra escola recebe `404` e nunca `429`.
- O `?alunoId=` só filtra dentro do alcance já conferido. Nenhum endpoint aceita `escolaId` vindo do cliente.
- As chaves `rl:pdf:u` e `rl:pdf:e` usam o `usuarioId` e o `escolaId` da sessão.
- As métricas só têm o rótulo `escola_id`, mais `motivo` na recusa. Nada é individual, e a camada de rede não ganha caminho novo.
- O log leva só ids.
- Não há nenhum `@Unscoped()`.

Teste de isolamento: presente e efetivo. Conferi tirando cada cláusula de cabeça, em `apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts`:
- Sem `folhaResposta.escolaId`, o caso "a escola B com o ano da A" passa a devolver os alunos da A e fica vermelho.
- Sem `folhaResposta.anoLetivoId`, o caso "o ano da B com a escola A" fica vermelho.
- Sem `#aplicacaoNoAlcance` em `prova()`, os três contextos de fora ficam vermelhos.
- A troca de id na URL está coberta: aplicação da B, id inexistente e id fora do formato.
- Os três vínculos estão cobertos: sem vínculo, vínculo encerrado e outra disciplina, além da colega de outra turma.
- O `alunoId` de outra turma, da escola B, de professor, de coordenação e inexistente recebe o mesmo `404 FOLHA_NAO_E_DESTA_PROVA`.
- Coordenação, aluno e professora de outra escola recebem `404`, e não `403`.
- A virada do ano com a prova aberta responde `404`.
- `cadernos.int.test.ts:427` prova que o alcance responde antes do limite (`404` e não `429`, com o usuário já no limite).
- A aplicação sem folha ativa recebe o mesmo `404 NAO_ENCONTRADO` do id inexistente, então a resposta não confirma que a aplicação existe.

Bloqueantes: nenhum.

Recomendações:
- `folhas.repository.ts:117`: `alunosParaImprimir` não confere sozinho o vínculo do professor e depende de o chamador ter conferido o alcance antes. O docblock diz isso. Vale prender o vínculo também ali, pelo `#aplicacaoNoAlcance` numa junção com `atividade_aplicada`, para que um chamador futuro não pule a conferência.
- `prova-no-papel.controller.ts`: um `?alunoId=` fora do formato responde `FOLHA_NAO_E_DESTA_PROVA` mesmo numa aplicação que o usuário não alcança, porque o pipe da query roda antes do alcance. A resposta é a mesma para qualquer `:id`, então não vaza a existência da aplicação. Fica só a nota de que esse código, nesse caso, não diz nada sobre a aplicação.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-11-29 15:37:47 · `tasks/prd-prova-no-papel/4_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta tarefa. A 4.0 só lê (`folhas.repository.ts` com `prova` e `alunosParaImprimir`) e gera o PDF em memória. Não grava `Nota`, `Correcao`, resposta, lote nem nada que alimente nota. Todos com autor humano: não se aplica, porque não há escrita.

Decisão autônoma sobre aluno: ausente. O PDF imprime caderno e folha. Não aprova, não reprova, não encaminha e não sugere nada.

Aprovação registrada: ok.
- O caderno sai de uma aplicação que já existe. Aplicar é o ato humano com autor e auditoria que leva a saída da IA ao aluno (`apps/api/src/atividade/atividade-aplicada/atividade-aplicada.service.ts:64-66`). A versão adaptada também precisa da entrega `aprovada` (linha 32).
- A tarefa não cria outro caminho até o aluno: a rota só alcança aplicação já feita (`prova-no-papel.service.ts`, `folhas.aplicacao` antes de tudo).
- Só se aplica `atividade_objetiva` (linha 31), e `questoesDaProva` exige alternativas. Por isso a D55 não é tocada: nenhuma discursiva ou redação chega ao papel, e nenhum campo, rótulo ou texto do PDF sugere nota ou conceito.

Supervisão do tutor: não se aplica. A tarefa não toca o tutor.

Autonomia declarada e visível: sim, sem mudança. A tarefa não cria agente nem muda o nível de nenhum.

Outros itens da regra 70 conferidos:
- **4a, saída de IA rotulada.** O caderno leva o `AVISO_DE_IA_NO_PDF` (`apps/api/src/atividade/prova-no-papel/cadernos-em-pdf.ts:77`). Há teste no gerador e na integração (`cadernos.int.test.ts:230`). A folha de respostas não é saída de IA e fica sem o aviso, corretamente.
- **7, supervisão não é vigilância.** Nada sobre comportamento, tempo ou navegação.
- **8 e 9, medir o professor.** As três métricas levam só `escola_id`, mais `motivo` na recusa (`prova-no-papel.service.ts`, as chamadas a `#recusas`, `#atraso` e `#duracao`). O painel agrega por `escola_id` e por `motivo` (`infra/grafana/paineis/fundacao.json`). Nenhuma métrica tem rótulo de usuário, e há teste que prova isso (`cadernos.int.test.ts:473`). O log da recusa e o da falha não levam `professorId` (`cadernos.int.test.ts:500`). O motivo `usuario` é um tipo de recusa, não uma série por professor.
- **6, auditoria.** Não há saída nova de IA para aprovar. A auditoria da aplicação, que é a de origem, continua respondendo "o que a IA gerou, quem aprovou, quando".

Bloqueantes: nenhum.

Recomendações:
1. O `AVISO_DE_IA_NO_PDF` (`apps/api/src/artefato/pdf-do-artefato.ts:22-23`) diz "revisado pela professora ou pelo professor que o exportou". No caderno impresso o professor aplicou a prova, não exportou. Vale um texto próprio do caderno, como "...que aplicou a prova", para o rótulo dizer ao aluno exatamente o que aconteceu. É só texto e não bloqueia.
2. Fica para o `privacy-guardian`, fora da minha regra: o PDF tem nome de aluno da turma inteira, e a regra 20, item 10, pede auditoria em exportação. Convém ele decidir se o download dos cadernos pelo próprio professor da turma conta como exportação.

Arquivos auditados:
- apps/api/src/atividade/prova-no-papel/cadernos-em-pdf.ts
- apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
- apps/api/src/atividade/prova-no-papel/folhas.repository.ts
- apps/api/src/atividade/prova-no-papel/prova-no-papel.controller.ts
- apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts
- packages/core/src/telemetry/metrics.ts
- infra/grafana/paineis/fundacao.json
- apps/api/src/artefato/pdf-do-artefato.ts

## privacy-guardian · 1ª rodada · APROVADO · 2026-11-29 15:38:14 · `tasks/prd-prova-no-papel/4_task.md`

VEREDITO: APROVADO

Não achei bloqueante. A rota é `GET /v1/atividades-aplicadas/:id/papel/cadernos.pdf`. Ela não cria campo nem tabela, não grava arquivo, não loga dado pessoal e não envia nada a provedor de IA.

**Campos pessoais tocados:** só leitura. Saem o `usuario.nome` do aluno e o `folha_resposta.codigo`, junto com a ordem da `versao_da_prova`, que é dado sem pessoa. O nome da turma e o título do artefato não identificam aluno. O número da versão não sai da consulta e não vai ao papel. O QR leva só o código opaco.

**Fora da tabela de dados do `docs/lgpd.md`:** nada. O PDF já tinha linha própria antes desta tarefa (`docs/lgpd.md:61`, "Caderno e folha impressos", retenção "nenhuma conosco"), e o código faz o que ela diz:
- o PDF é montado em memória e sai como `attachment` com `no-store`;
- o nome do arquivo e os metadados do PDF não levam nome de aluno, e há teste para isso.

**Autorização por objeto:** ok.
- O alcance da 3.0 (`#aplicacaoNoAlcance`: escola, ano em curso, `papel_foto` e vínculo confirmado do professor na turma e na disciplina) roda antes de qualquer vaga. A leitura `prova()` repete esse alcance.
- `alunosParaImprimir` prende escola, ano e a aplicação já conferida, e só devolve folha ativa.
- Quem pode receber um 429 já alcança a aplicação, então o 429 não revela que um id existe.

**Troca de id:**
- Aplicação da escola B, id inexistente ou fora do formato de UUID: o mesmo `404 NAO_ENCONTRADO`.
- Professor sem vínculo, com vínculo encerrado, de outra disciplina ou de outra turma: `404`.
- Coordenação, aluno e outra escola: `404` pela matriz de permissão.
- `alunoId` de outra turma, da escola B, de professor, de coordenação, inexistente ou fora do formato: um só `404 FOLHA_NAO_E_DESTA_PROVA`.
- Escola sem ano letivo em curso: `404`.
- O repository sozinho, com o contexto de outra escola ou de outro ano: volta vazio.

**Erro:** o envelope ganhou `motivo`, que só pode ser `instancia`, `usuario` ou `escola` e só aparece no `PDF_OCUPADO`. Na falha, o teste força um erro com o nome do aluno na mensagem e confere que o 500 e o log não o levam.

**Logs:** limpos.
- `prova_papel.pdf_recusado` e `prova_papel.pdf_falhou` levam só `escolaId`, `aplicacaoId` e `tipo`.
- A falha passa por `summarizeError`, que descarta a mensagem do erro.
- O teste procura nos logs nomes, códigos de folha, matrículas e `professorId`, e não acha nenhum.
- As chaves no Redis (`rl:pdf:u:{usuarioId}` e `rl:pdf:e:{escolaId}`) levam só ids.
- As métricas levam só `escola_id`, e a recusa leva também o `motivo`. Não há rótulo de professor nem de aluno.

**Auditoria:** a regra exige auditoria em casos que esta tarefa não tem: nenhuma leitura por coordenação ou rede, nenhuma nota, nenhuma permissão, nenhuma aprovação de saída de IA. O download é o professor da própria turma imprimindo a prova, com dado que ele já vê na lista das folhas. Há uma nuance na recomendação 1.

**Envio externo:** nenhum. Não há chamada de modelo nem `ExecucaoAgente`. O PDF vai só ao professor da turma, e não vai a terceiro.

**Seed/fixture:** sintético ("Abel Sintético", "Ana Souza", "Prova de Estequiometria", enunciados sintéticos). `apps/api/test/pdf-lido.fixture.ts` é só um leitor de PDF, sem dado.

**Pergunta de fechamento:** responde. O PDF não fica guardado e não vai a terceiro. O que existe sobre o aluno continua em `folha_resposta`, que já está no mapa de dados e no ciclo de vida.

**Bloqueantes:** nenhum.

**Recomendações:**
1. Deixar explícito, na linha 61 do `docs/lgpd.md`, que este download não é uma "exportação" auditável (regra 20, item 10): é o professor da turma imprimindo, com o que ele já vê na lista. Hoje a linha só diz "como o PDF do artefato", e essa comparação é fraca. O PDF do artefato não tem dado de pessoa e por isso não gera auditoria (`apps/api/src/artefato/artefato.service.ts:127`). Este leva o nome de até 45 alunos. Escrever o motivo evita reabrir a questão na próxima auditoria e prepara a resposta para quando a coordenação pedir o mesmo PDF.
2. Quando a coordenação, ou o lançamento à mão por ela, passar a alcançar esta rota, a leitura nominal dela precisa de auditoria. Hoje a matriz devolve `404` para ela, e há teste que prova isso.
3. Um dos nomes do teste de nome comprido parece de pessoa real ("Maria Eduarda Albuquerque de Vasconcelos…", em `apps/api/src/atividade/prova-no-papel/cadernos-em-pdf.test.ts:125`). Para seguir o padrão dos outros testes, vale trocar por um nome marcado como sintético, já que o repositório é público.

## infra-guardian · 1ª rodada · APROVADO · 2026-11-29 15:38:25 · `tasks/prd-prova-no-papel/4_task.md`

VEREDITO: APROVADO
Caminho quente tocado: prova (o PDF dos cadernos às 7h20, gerado dentro da requisição)
Rate limit: ok. São três limites, na ordem certa: a instância (um contador por processo, 2 por padrão), o usuário (`rl:pdf:u:{usuarioId}`, 1 por vez) e a escola (`rl:pdf:e:{escolaId}`, 3 ao mesmo tempo). Nenhuma chave usa IP. Quando o Redis cai, o seguro em memória fica com `max(1, ⌊n/instâncias⌋)` e não bloqueia todo mundo. O alcance é conferido antes do limite, então quem não alcança a aplicação recebe 404 e não toma vaga.
Fila e prioridade: ok. Não há job. O PDF síncrono é o desvio declarado em `docs/arquitetura.md`, com o gatilho de virar job escrito (2 s por PDF ou 100 ms de atraso do event loop). O gerador cede com `setImmediate` entre um aluno e outro. Rodei a medida aqui: 153 e 164 ms por PDF, maior atraso do event loop 4 ms.
Concorrência: protegida. O semáforo confere e ocupa numa só ida ao Redis, por script Lua com token e validade de 60 s. Quando um limite recusa, as vagas já tomadas voltam na hora. O `release` acontece uma vez só, no `finally`. O caso da vaga que vence e outra que a ocupa tem teste: o `finally` do primeiro não solta a do segundo. `limite-do-pdf.test.ts` e `cadernos.int.test.ts` passaram, 25 e 38 casos.
Índice e paginação: ok. `alunosParaImprimir` usa o índice parcial único `folha_resposta_uma_ativa_por_aluno` (`escola_id`, `atividade_aplicada_id`, `aluno_id`, só folha não substituída), que começa pela escola. O tamanho é limitado pela turma, no máximo 200 pelo teto do lote, e um PDF não se pagina.
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok. `prova_papel.pdf.duracao`, `.pdf.atraso_event_loop` e `.pdf.recusa` levam só `escola_id` (a recusa leva também o `motivo`) e têm painel e entrada no runbook. Não há alerta novo, e o motivo está escrito.
Bloqueantes: nenhum
Recomendações:
- O techspec marca o PDF como caminho quente, mas não há cenário k6 para ele em `infra/k6/`. A medida prova dois PDFs na mesma instância, não a manhã de dez escolas com 2 vagas por instância. Vale um cenário "impressão às 7h20" que conte a taxa de `429 instancia` com o `Retry-After` de 10 s, para dimensionar o `PDFS_POR_INSTANCIA` e o momento de subir a `api-2`.
- A medida usou 45 alunos, mas o teto real é 200 (`MAXIMO_DE_ALUNOS_NO_LOTE`). A duração cresce com o número de alunos e passaria de uns 700 ms, ainda abaixo dos 2 s, mas não foi medida. Vale registrar a medida com 200 junto com a de 45.
- O gatilho que manda o PDF para a fila (p95 acima de 2 s, ou atraso acima de 100 ms) só existe no painel e no runbook. Sem alerta, ninguém fica sabendo quando ele é cruzado em produção. Um alerta de p95 de `prova_papel.pdf.duracao` acima de 2 s, com o parágrafo do runbook que já existe, fecha esse ponto.

Arquivos auditados:
- `apps/api/src/atividade/prova-no-papel/limite-do-pdf.ts`
- `apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts`
- `apps/api/src/atividade/prova-no-papel/cadernos-em-pdf.ts`
- `apps/api/src/atividade/prova-no-papel/folhas.repository.ts`
- `apps/api/src/atividade/prova-no-papel/prova-no-papel.module.ts`
- `apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts`

## revisor-geral · 1ª rodada · REPROVADO · 2026-11-29 15:38:53 · `tasks/prd-prova-no-papel/4_task.md`

**VEREDITO: REPROVADO**

**Escopo:** respeitado.

**Aderência à Tech Spec:** divergência em §7c e em `docs/arquitetura.md`. A medida que sustenta o desvio da regra 00, item 4 (o PDF fica na requisição) não mede o dado que a regra nomeia.

**Portão local:** carimbo válido (typecheck, lint, segredo, dependências, unidade, alvo).

**Bloqueantes:**

1. **A medida [C] usa uma prova de brinquedo e prova o desvio com ela.**
   - **Onde está:** `apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts:539`. A chamada `aplicarNoPapel(c)` monta a prova com `conteudoDeTeste`, que tem 5 questões (`GABARITO_DE_TESTE = [0, 1, 2, 3, 0]`) com enunciado de uma linha ("Enunciado sintético da questão N"). O caderno de cada aluno sai em uma página só, e o teste confere isso (`2 * 45` páginas).
   - **O que diz a regra:** a 00, item 4, manda para a fila "o que pode passar de dois segundos com dado real de uma escola grande". O pior caso que o produto aceita é `MAXIMO_DE_QUESTOES_POR_ATIVIDADE = 20` (`packages/shared/src/assistente/conversa.ts:14`), com enunciado do tamanho real. O próprio precedente, `pdf-do-artefato.test.ts`, mede com 20 questões e enunciados longos.
   - **O que o texto afirma sem ter medido:**
     - `docs/arquitetura.md:197`: "a medida diz que este não passa".
     - `tasks/prd-prova-no-papel/techspec.md:165`: "abaixo da triagem, e o PDF segue na requisição".
     - `tasks/prd-prova-no-papel/4_task.md:83`.
   - **Por que importa:** os números servem de prova numa regra que não se negocia. O caderno de 20 questões tem várias páginas por aluno, e o trecho sem ceder, a duração e o tamanho do arquivo crescem com isso.
   - **Correção exigida:**
     - Refazer a medida com dois PDFs de 45 alunos sobre uma prova de 20 questões, com enunciado e alternativas no tamanho do `atividade(20)` de `pdf-do-artefato.test.ts`, e com embaralhamento.
     - Atualizar os números (máquina e data) em `docs/arquitetura.md`, na §7c da `techspec.md` e na linha [C] do `4_task.md`.
     - Se passar de 2 s ou de 100 ms, a triagem da §7c vale e a §7 reabre.

**Recomendações:**

- `docs/runbook.md`, item 2 do "Primeiro olhar": o texto diz "a coordenação e três professores imprimindo". A coordenação recebe `404` nesta rota (`cenarios.md` §2). Escrever "três professores".
- `packages/shared/src/errors/messages.ts` (`PDF_OCUPADO`): "Tente de novo em um minuto" não bate com o `Retry-After` de 5, 10 ou 15 s. A mensagem também serve mal ao motivo `usuario`. A 12.0 troca o texto pelo `motivo`, mas a mensagem padrão poderia ser neutra.
- `apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts:146-149`: se `release()` lançar, a duração não é registrada e o erro original é mascarado. Hoje o `SchoolSemaphore` engole a falha, mas a ordem fica mais robusta com o `record` antes do `release`, ou com o `release` protegido.
- `apps/api/src/atividade/prova-no-papel/limite-do-pdf.ts:4-11`: o docblock da classe está solto acima da interface `VagasDoPdf`, e não sobre `LimiteDoPdf`.
- O docblock da classe `ProvaNoPapelService` (linhas 38-43) ainda descreve só a 3.0 (lista e reimpressão). O PDF não aparece ali.
- Bloco de mutação "o repository, sozinho" (`4_task.md`, o que tira `.where(this.#aplicacaoNoAlcance(id))`): o contexto `.for('share', …)` é o da `aplicacaoTravada`, e não o da leitura nova `prova()`. Pelo que se lê no documento, o `where` da `prova()` fica sem bloco próprio. A conferência é do `test-engineer`; fica o registro.
- O `cadernos.pdf` também sai para a aplicação já encerrada, porque o `aplicacao()` serve as duas. Nem a spec nem a tarefa dizem nada sobre isso. Vale registrar na §4 se for intencional.

## test-engineer · 1ª rodada · REPROVADO · 2026-11-29 15:41:04 · `tasks/prd-prova-no-papel/4_task.md`

VEREDITO: REPROVADO

**Cenários exigidos:**
- Caminho feliz: o PDF sai em ordem alfabética, com o caderno na versão de cada aluno, e a folha traz o QR do código.
- O que não pode ir ao papel: gabarito, explicação e versão.
- `?alunoId=` traz só aquele aluno.
- `attachment` e `no-store`.
- O aviso de IA no caderno.
- A mesma versão dá a mesma sequência; versões diferentes dão sequências diferentes.
- O QR decodificado da página renderizada.
- A cedência do event loop.
- O nome comprido não invade o QR.
- A outra turma da mesma escola.
- Depois da reimpressão sai só a folha ativa.
- Aplicação sem folha ativa.
- Os três limites, com a ordem e a devolução na recusa, no sucesso e na falha.
- A vaga que vence e outra que a ocupa.
- O alcance vem antes do limite.
- Virada do ano.
- Métricas e log sem dado pessoal.
- Isolamento: escola B, os vínculos, `alunoId` de fora, e o repository sozinho nos três contextos.
- Coordenação, aluno e outra escola recebem `404`.
- A medida [C].
- Casos de borda do domínio: aluno transferido, dois alunos com o mesmo nome, clique duplo.

**Cobertos:** cada linha da tabela "Testes que provam a regra" tem o seu teste, citado pelo nome, e os nomes conferem. Rodei os quatro arquivos:
- `limite-do-pdf.test.ts` e `cadernos-em-pdf.test.ts`: 25 verdes.
- `cadernos.int.test.ts` e `prova-no-papel-isolamento.int.test.ts`: 38 verdes. A medida saiu em 153 e 165 ms, com 3 ms de atraso do event loop.

O que está bom:
- Os limites se provam por `status`, `codigo`, `motivo` e `Retry-After`, e a devolução da vaga pelo pedido que passa depois.
- A ordem é forçada pela `Porta`, que espera o sinal, e não o tempo.
- O conteúdo e o QR são lidos do PDF gerado.
- O "gerador recebe" confere as chaves exatas de cada questão.
- O alcance antes do limite distingue `404` de `429`.
- Não há `.skip` nem provedor de IA.
- A atomicidade do `SchoolSemaphore` sob pedidos paralelos já está provada em `apps/api/test/importacao.int.test.ts` ("[P] dez pedidos ao mesmo tempo…"). O contador da instância é síncrono.
- Os blocos de mutação batem com o `git diff`.

**Bloqueantes:**

1. **O teste da vaga que vence só passa com a máquina folgada.** Está em `apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts:445-469`.
   - **O que está errado:** a validade de 300 ms vale para as duas vagas. O `429 usuario` esperado na linha 461 exige que a vaga do segundo pedido ainda não tenha vencido. Entre o segundo pedido tomar a vaga e o terceiro consultá-la passam várias coisas:
     - as duas leituras do banco do segundo pedido;
     - o PDF real de 5 alunos do primeiro;
     - a resposta HTTP do primeiro;
     - o pedido novo, com a leitura da sessão, a guarda da matriz e o `aplicacao`.

     Com a máquina carregada, no portão ou na esteira, isso passa de 300 ms. Aí a vaga do segundo vence, o terceiro recebe `200` e o teste fica vermelho sem haver defeito. A espera de 500 ms é um piso e não tem esse problema; o problema é que não há teto.
   - **Correção exigida:** subir a API com a validade padrão (60 s) e fazer a vaga do primeiro vencer de forma determinística. Depois de `primeira.esperarEntradas(1)`, um cliente Redis do teste reescreve a pontuação dos membros de `rl:pdf:u:{a.professora.usuarioId}` para 0, o que equivale a uma vaga vencida para o `ZREMRANGEBYSCORE` do `OCUPAR`. Isso dispensa o `setTimeout` de 500 ms. A mutação "soltar sem o token" continua derrubando o caso.

2. **Há uma asserção que sempre passa, e o valor que alimenta a métrica de atraso não tem teste.** Está em `apps/api/src/atividade/prova-no-papel/cadernos-em-pdf.test.ts:56`.
   - **O que está errado:** `expect(doPrimeiro.maiorTrechoMs).toBeGreaterThanOrEqual(0)` sempre passa, porque `maiorTrechoMs` nasce 0 e só cresce por `Math.max`. A regra 40 proíbe isso. Além disso, nenhum teste prova o valor de `maiorTrechoMs`, e é ele que vai para `prova_papel.pdf.atraso_event_loop`, a métrica da triagem de 100 ms da §7c. Duas mutações em `cadernos-em-pdf.ts:166` passam todos os testes:
     - `maiorTrechoMs = 0`;
     - medir desde o início do PDF em vez de por aluno.

     O teste de métricas só confere os rótulos e que há pontos. A medida usa um relógio próprio.
   - **Correção exigida:** espionar o `performance.now` com valores roteirizados para três alunos, por exemplo trechos de 10, 40 e 5 ms. A asserção é `maiorTrechoMs === 40`: nem a soma, nem o último trecho, nem zero. Tirar a linha 56 e acrescentar o bloco de mutação da linha 166.

**Recomendações:**
- **A medida [C] é sensível à carga** (`cadernos.int.test.ts:533-566`). Ela afirma limites de relógio em toda esteira: menos de 2 s, e menos de 100 ms de atraso medido por `setInterval` no mesmo processo da API. A folga é larga (cerca de 13 vezes e 25 vezes), mas um processo tirado da CPU derruba o caso. Considerar registrar a medida sem reprovar fora da triagem, ou rodá-la só sob uma flag.
- **A duração com o desfecho de falha não tem teste.** A docblock diz "com qualquer desfecho, inclusive a falha". Mover o `record` do `finally` para o caminho de sucesso não seria pego.
- **Dois alunos com o mesmo nome não têm teste.** Um caso com dois homônimos na turma provaria que os dois saem, cada um com o seu caderno e a sua folha, com QRs diferentes. O `paginasPorAluno` agrupa por nome, então precisaria contar páginas.
- **O aluno transferido depois da prova não tem teste.** A docblock de `alunosParaImprimir` afirma que ele "ainda tem o caderno dele". Um teste guardaria contra alguém, no futuro, juntar a consulta ao vínculo ativo.
- **O dia da prova no fuso de São Paulo não tem teste.** Um `abreEm` perto da meia-noite UTC mostraria o erro; trocar `timeZone` para `'UTC'` não seria pego.
- **A rede não aparece no caso da coordenação e do aluno** (`prova-no-papel-isolamento.int.test.ts:289`), embora a divergência a cite.
- **O trecho das matrículas no teste do log pode ser vazio** (`cadernos.int.test.ts:528`). O `.catch(() => [])` engole uma falha da consulta, e os alunos da fixture talvez nem tenham matrícula. Afirmar que a lista não é vazia, ou tirar a matrícula do teste.
- **O nome de um teste promete mais do que ele prova** (`cadernos-em-pdf.test.ts:49`). "A primeira cedência chega antes de o segundo aluno ser desenhado" só confere a contagem.
- **Falta um clique duplo de verdade pela HTTP:** dois pedidos do mesmo usuário disparados juntos, num `Promise.all` sem esperar a `Porta`, com a asserção de exatamente um `200` e um `429 usuario`.
- **Os números da medida diferem entre os documentos.** A tabela do `4_task.md` diz 147 e 160 ms e 4 ms; o `docs/arquitetura.md` e o `techspec.md` dizem 155 e 168 ms e 5 ms. O documento da tarefa explica que são duas rodadas; vale alinhar o texto.

## tenancy-guardian · 2ª rodada · APROVADO · 2026-11-29 16:42:03 · `tasks/prd-prova-no-papel/4_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela ou migration nova neste diff. A `credencial_matricula` só aparece no teste, que insere a linha com `escola_id` da escola A (`cadernos.int.test.ts`, caso do log). A limpeza da bancada é por escola, então a linha não passa para outra escola.

Queries verificadas: o `folhas.repository.ts` não mudou desde a 1ª rodada. Continuam valendo:
- `#aplicacaoNoAlcance` usa escola e ano do contexto, `modo` e o vínculo do professor.
- As junções de `prova()` com `artefato` e `turma` usam `escolaId`, `anoLetivoId` e o id.
- `alunosParaImprimir` usa `requireEscolaId()` e `requireAnoEmCurso()`.

O que mudou e afeta o escopo:
- **Bloco de mutação reescrito.** O bloco do repository em `tasks/prd-prova-no-papel/4_task.md:350-355` agora traz como contexto o `innerJoin(turma, …)`. Assim ele só casa com o `where` de `prova()` (`folhas.repository.ts:106-107`). Antes casava com o de `aplicacaoTravada`, que é da 3.0. O caso "o repository, sozinho" chama `repositorio().prova(idA)` e espera vazio (`prova-no-papel-isolamento.int.test.ts:283-292`). Se o `where` sair, a prova da A volta inteira no contexto da B e o teste quebra. A mutação é efetiva.
- **Opção `validadeDaVagaMs` removida.** Ela saiu de `PdfDoPapelOptions`, e a validade agora é a constante `VALIDADE_DA_VAGA_DO_PDF_MS`. Não existe entrada vinda do cliente.
- **Chave do Redis.** A chave que o teste reescreve é `rl:pdf:u:{usuarioId}`, a mesma da 1ª rodada. Nenhum `escolaId` vem do corpo ou da query.
- **Ordem no `finally`.** No service (`prova-no-papel.service.ts:146-150`), o registro da duração passou a vir antes do `release()`. A métrica continua só com `ROTULO_ESCOLA`. Não muda o escopo.

Teste de isolamento: presente e efetivo.

Bloqueantes: nenhum.

Recomendações:
- A recomendação da 1ª rodada sobre `alunosParaImprimir` continua aberta e registrada no `TODO.md`: a consulta ainda não confere sozinha o vínculo do professor.
- Ao trocar o contexto do bloco de mutação, o `where` de `aplicacaoTravada` (`folhas.repository.ts:92-93`) ficou sem bloco nesta tarefa. É código da 3.0. Vale conferir se o `4_task.md` da 3.0 ainda tem um bloco para ele.

## privacy-guardian · 2ª rodada · APROVADO · 2026-11-29 16:42:04 · `tasks/prd-prova-no-papel/4_task.md`

VEREDITO: APROVADO

Esta é a 2ª rodada. Auditei só o diff de `397d73ea` para `900a2651` e o que ele afeta. A 1ª rodada não exigiu nenhuma correção, então não havia nada a conferir.

Campos pessoais tocados: nenhum campo novo. O diff só mexe em testes, no módulo, na ordem do `finally` do service e em documentação. O nome e o código da folha continuam saindo só no PDF, que não é gravado.

Fora da tabela de dados do docs/lgpd.md: nada.

Autorização por objeto: ok. O alcance da aplicação continua vindo antes do limite (`prova-no-papel.service.ts:116`), e a guarda da matriz e os casos de isolamento não mudaram.

Logs: limpos.
- `prova_papel.pdf_recusado` e `prova_papel.pdf_falhou` (`prova-no-papel.service.ts:122` e `:145`) seguem só com `escolaId`, `aplicacaoId`, `tipo` e o resumo do erro.
- O teste do log (`cadernos.int.test.ts:547-151`) ficou mais forte. Antes a lista de matrículas proibidas podia vir vazia, porque havia um `.catch(() => [])` e a fixture não criava credencial. Agora o teste grava uma matrícula sintética (`MAT-SINT-4471`) para um aluno da turma, confirma que ela existe e a procura no log. A limpeza por escola já existia (`apps/api/test/sessao.fixture.ts:217`).

Auditoria: sem ação nova que a exija. O download dos cadernos continua fora da auditoria de exportação, como a 1ª rodada já registrou como recomendação (destino `TODO.md`).

Envio externo: nenhum. O PDF não usa IA e nada é enviado para fora.

Seed/fixture: sintético.
- O nome comprido de `cadernos-em-pdf.test.ts:126` passou a "Aluno Sintético de Sobrenome Muito Comprido…". Antes era um nome que parecia de pessoa real; é melhoria.
- A matrícula de teste também é sintética (`MAT-SINT-4471`).

Métrica: a duração agora é registrada antes de devolver as vagas (`prova-no-papel.service.ts:149-150`) e continua só com `escola_id`. O teste novo "a duração também sai quando o gerador falha" prova que o histograma da escola ganha um ponto também quando o gerador falha. A resposta `500` desse caso passa pelo filtro de erro de sempre, que este diff não alterou.

Ciclo de vida e retenção: o diff não toca.

Pergunta de fechamento: o diff não cria dado guardado nem destino de envio novo. A resposta do sistema sobre um aluno continua igual à da 1ª rodada.

Bloqueantes: nenhum.

Recomendações:
1. As recomendações da 1ª rodada continuam valendo. Uma é decidir em `docs/lgpd.md` se o download dos cadernos é ou não "exportação" auditável (regra 20, item 10). A outra é auditar a leitura nominal quando a coordenação passar a alcançar esta rota. As duas já estão encaminhadas em `tasks/prd-prova-no-papel/4_task.md`.
2. Em `apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts:150`, o filtro `matricula.length > 3` só existe porque a matrícula pode ser curta. Com a matrícula sintética agora fixa, dá para checar no mínimo essa matrícula sem filtro, para a asserção não depender do tamanho.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-11-29 16:42:12 · `tasks/prd-prova-no-papel/4_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum neste diff. As mudanças tocam o limite do PDF, a ordem do registro da métrica, testes e documentos. Nenhuma grava em `nota` nem passa perto dela. Todos com autor humano? sim, porque nenhum caminho novo foi aberto.

Decisão autônoma sobre aluno: ausente. O PDF dos cadernos continua gerado sem IA, só a partir da prova que o professor aplicou.

Aprovação registrada: ok. O diff não traz nenhuma saída de IA nova que chegue ao aluno. O `AVISO_DE_IA_NO_PDF` continua o mesmo, importado de `pdf-do-artefato.ts`.

Supervisão do tutor: ok. O diff não toca o tutor.

Autonomia declarada e visível: sim. O diff não mexe em agente nem em governança.

Bloqueantes: nenhum.

O que conferi no diff, pelas partes da regra 70:
- **Item 8 (medir o professor não é vigiar).** A duração agora é registrada antes de soltar as vagas, em `apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts:146-150`. Ela continua só com `escola_id` e sem rótulo de professor. O caso novo "a duração também sai quando o gerador falha", em `cadernos.int.test.ts`, filtra os pontos por `ROTULO_ESCOLA` e soma a contagem. Nada liga essa métrica a um professor.
- **Item 7 (supervisão não é vigilância).** O teste de `maiorTrechoMs` substitui o relógio do processo (`performance.now`) por marcas fixas e só mede o atraso do event loop. Não mede nada do aluno.
- **Dado sintético (regra 20, item 17, que conversa com a 70).** O nome longo do teste em `cadernos-em-pdf.test.ts` passou a ser "Aluno Sintético de Sobrenome Muito Comprido…". A matrícula inserida em `cadernos.int.test.ts` é `MAT-SINT-4471`, sintética e presa à escola da bancada. Com isso a busca por matrícula no log deixa de passar sem testar nada, porque antes a tabela vinha vazia.
- **Documentos.** Em `docs/runbook.md`, o motivo `escola` deixou de citar a coordenação, o que bate com a matriz: a coordenação recebe `404` nessa rota e há teste disso. Em `docs/arquitetura.md` e na §7c da `techspec.md`, a medida refeita com a prova de 20 questões ficou com os mesmos números nos dois documentos e na `4_task.md`.

Recomendações:
- Continua aberta, sem mudança, a recomendação da 1ª rodada sobre o texto do `AVISO_DE_IA_NO_PDF`. Ele diz "que o exportou", mas no caderno o professor aplicou a prova. Está no `TODO.md`.
- Continua aberta também a de registrar em `docs/lgpd.md` que baixar os cadernos não conta como exportação auditável. É decisão do `privacy-guardian` com o Arquiteto.

Arquivos relevantes:
- `.processo/ordens/diff-4_task-r2.txt`
- `apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts`
- `apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts`
- `apps/api/src/atividade/prova-no-papel/cadernos-em-pdf.test.ts`

## infra-guardian · 2ª rodada · APROVADO · 2026-11-29 16:42:13 · `tasks/prd-prova-no-papel/4_task.md`

VEREDITO: APROVADO
Caminho quente tocado: o PDF dos cadernos às 7h20 (download síncrono com limite por instância, por usuário e por escola)
Rate limit: ok (sem mudança nesta rodada; instância, `rl:pdf:u:{usuarioId}` e `rl:pdf:e:{escolaId}`, nenhum por IP)
Fila e prioridade: ok (o desvio declarado se mantém; a medida refeita no pior caso aceito, 20 questões com duas versões e embaralhamento, deu 548 a 586 ms por PDF e até 16 ms de atraso do event loop, abaixo da triagem de 2 s e 100 ms)
Concorrência: protegida (a validade da vaga deixou de ser opção de montagem e voltou a ser a constante de 60 s. O teste agora vence a vaga com `ZADD XX 0`. Isso funciona porque em `packages/core/src/rate-limit/school-semaphore.ts:33-37` a pontuação é o instante de vencimento e o `OCUPAR` apaga o que está abaixo do `TIME` do Redis. Sobrou o mesmo membro com o token do primeiro, então o caso "o finally do primeiro não solta a do segundo" ainda prova a devolução pelo token, e sem esperar relógio)
Índice e paginação: ok (nenhuma query nova nesta rodada)
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok (a duração agora é registrada no `finally` antes de devolver as vagas. Isso vale também para o PDF que falha, e há teste de integração que conta um ponto a mais no histograma da escola, só com `escola_id`. O `maiorTrechoMs` tem teste de unidade com `performance.now` roteirizado e quatro mutações)
Bloqueantes: nenhum
Recomendações:
- `apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts:146-149`: a vaga da instância é um contador do próprio processo. Se `#duracao.record` lançasse, `release()` não rodaria e essa vaga ficaria presa até o processo reiniciar, porque não vence sozinha como as do Redis. Hoje nenhum dos dois lança: a gravação de métrica não lança na prática e o `release` do `SchoolSemaphore` trata o próprio erro. Mesmo assim, um `try { record } finally { release }` dentro do `finally` garante a devolução sem perder a medida.
- As recomendações da 1ª rodada que foram para o `TODO.md` continuam valendo: o cenário k6 "impressão às 7h20", a medida com 200 alunos (`MAXIMO_DE_ALUNOS_NO_LOTE`) e o alerta de p95 de `prova_papel.pdf.duracao` acima de 2 s, com runbook.

## revisor-geral · 2ª rodada · APROVADO · 2026-11-29 16:42:46 · `tasks/prd-prova-no-papel/4_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum

**A correção exigida na 1ª rodada foi feita.**
- **A medida [C]** está em `apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts`, no `describe` "a medida [C]". Agora roda sobre uma prova de 20 questões, com enunciado e alternativas iguais ao `atividade(20)` de `pdf-do-artefato.test.ts` (linhas 15 e 16 de lá). São duas versões (padrão do `aplicarNoPapel`), com questões e alternativas embaralhadas, 45 folhas ativas e dois professores em paralelo.
- **O teste confere o resultado.** Exige mais de 3 páginas por aluno e os 45 nomes no PDF, o que pega uma medida que voltasse a usar a prova curta sem ninguém ver.
- **Os números são os mesmos nos três lugares:** 548 e 562 ms, 16 ms de atraso, e na segunda rodada 564 e 586 ms e 13 ms. Estão em `docs/arquitetura.md`, na §7c da `techspec.md` e na linha [C] do `4_task.md`. Ficam abaixo da triagem (2 s e 100 ms), então a §7 não reabre.

**O restante do diff não traz problema.**
- **`validadeDaVagaMs` saiu das opções de montagem** e virou a constante `VALIDADE_DA_VAGA_DO_PDF_MS`. A mudança está registrada na §7c da `techspec.md`, no `cenarios.md` e na tabela de divergências do `4_task.md`. Não ficou resto dela no código da API.
- **O teste da vaga vencida não espera relógio.** Ele põe em 0 a pontuação do membro no Redis. Isso bate com o `ZREMRANGEBYSCORE -inf ms` do `school-semaphore.ts:35`, que remove vaga vencida, e não depende de tempo.
- **A duração agora é registrada antes de soltar as vagas**, no `finally` do service. O caso novo "a duração também sai quando o gerador falha" cobre isso, e há a mutação correspondente.
- **O `maiorTrechoMs` tem teste de unidade novo**, com `performance.now` controlado pelo teste, e quatro mutações que o teste derruba.
- **O teste de log agora insere uma matrícula sintética.** Antes, a busca por matrícula no log passava sem procurar nada.

Recomendações:
- `apps/api/src/atividade/prova-no-papel/cadernos-em-pdf.test.ts`: o teste do maior trecho depende de o gerador chamar `performance.now` exatamente 6 vezes, na ordem do roteiro. Uma chamada a mais quebra o teste sem que a regra tenha mudado. Uma alternativa é injetar o relógio no gerador.
- `apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts`, caso "a vaga vence": o teste escreve direto na chave Redis montada com `PREFIXO_VAGAS_DO_PDF_POR_USUARIO`, então fica preso ao formato interno do `SchoolSemaphore`. Se o formato da chave mudar, o teste quebra sem que a regra tenha mudado. Vale um comentário apontando o `school-semaphore.ts`, ou um ajudante de teste no próprio core.
- A medida [C] continua sensível à carga da esteira. A folga agora é de cerca de 3,5 vezes na duração, contra 13 vezes antes. A recomendação do test-engineer já está no `TODO.md` e merece ser revista com esse número.

## test-engineer · 2ª rodada · REPROVADO · 2026-11-29 16:44:21 · `tasks/prd-prova-no-papel/4_task.md`

VEREDITO: REPROVADO

**Cenários exigidos:** nesta rodada, as duas correções da 1ª rodada e o que o diff 397d73ea para 900a2651 afeta. Isso inclui a validade da vaga, que agora é constante do módulo, o `finally` com a duração antes da devolução, o caso novo da duração na falha, a matrícula no teste do log e a medida [C] com a prova de 20 questões.

**Cobertos:**
- **Correção 1, feita.** O caso "a vaga vence e outra a ocupa" (`cadernos.int.test.ts:447-476`) sobe a API com a validade padrão de 60 s. Ele lê o membro de `rl:pdf:u:{usuarioId}` pelo mesmo `REDIS_CACHE_CLIENT` que o semáforo usa e põe a pontuação em 0 com `ZADD XX`, sem esperar relógio nenhum.
  - O `expect(membros).toHaveLength(1)` impede que o caso passe à toa se o semáforo cair no seguro em memória.
  - Conferi contra o `OCUPAR` (`school-semaphore.ts:35`, `ZREMRANGEBYSCORE -inf ms`): a pontuação 0 conta como vaga vencida.
  - Se a devolução soltasse sem o token, o terceiro pedido entraria na `segunda` porta, que ainda está fechada, e o caso ficaria vermelho.
- **Correção 2, feita.** O `performance.now` agora tem valores roteirizados (0, 10, 100, 140, 200, 205), a asserção é `maiorTrechoMs === 40` e há `toHaveBeenCalledTimes(6)`. A asserção que sempre passava saiu. Os quatro blocos novos (`=`, `+=`, `= 0`, `inicio = 0`) dariam 5, 55, 0 e 205: todos vermelhos.
- **Duração na falha.** O caso novo (`cadernos.int.test.ts:507-520`) conta os pontos do histograma da escola antes e depois de um gerador que lança. O bloco que leva o `record` para o caminho de sucesso deixa o caso vermelho.
- **Medida [C].** Agora usa 20 questões, duas versões e embaralhamento, e confere que o PDF tem mais de 135 páginas e os 45 nomes.
- **Linhas novas da tabela.** As duas linhas novas da tabela de testes citam o caso pelo nome.
- **Testes rodados aqui.** `cadernos-em-pdf.test.ts` passou (13 de 13) e `cadernos.int.test.ts` passou (23 de 23). A medida desta rodada deu 487 e 517 ms, com atraso de 12 ms.

**Bloqueantes:**
1. **A matrícula entra no banco depois de o log ser escrito, então a asserção sobre ela sempre passa** (`cadernos.int.test.ts:551-554`).
   - O que está errado: o `insert into credencial_matricula` roda depois das duas requisições e depois de `novas` ter sido capturado (linha 543). O log não tem como conter um valor que ainda não existia quando foi escrito, então `expect(novas).not.toContain('MAT-SINT-4471')` passa sempre. É asserção que sempre passa, vedada pela regra 40, item 5, e o comentário da linha 550 diz o contrário do que o código faz.
   - Correção exigida: mover o `insert` (e o `expect(matriculas).toContain('MAT-SINT-4471')`) para o começo do caso, antes de `const antes = linhasDeLog.length` e da primeira chamada de `baixar`, ou para o `beforeAll`.
2. **A validade da vaga ficou sem bloco de mutação** (`prova-no-papel.module.ts:46` e `:47`).
   - O que está errado: na 1ª rodada a validade de 60 s tinha um bloco (`validadeMs ... ?? 1`, contra "dois do mesmo usuário"). Esta rodada apagou o bloco junto com a opção, e as duas linhas novas, `validadeMs: VALIDADE_DA_VAGA_DO_PDF_MS`, não têm bloco nenhum. É cláusula nova sem bloco. O `--faltando` não a aponta porque a linha não tem condição.
   - Correção exigida: dois blocos.
     - Na linha do `porUsuario`, trocar `validadeMs: VALIDADE_DA_VAGA_DO_PDF_MS` por `validadeMs: 1`, com o teste "dois do mesmo usuário".
     - Na linha do `porEscola`, a mesma troca, com o teste "a escola recusa".
     - Nos dois, a vaga vence na hora e o pedido que devia levar `429` entra no gerador.

**Recomendações:**
- **Ordem da cedência.** O caso antigo "cede entre os alunos, e não só no fim" saiu inteiro, e não só a asserção da linha 56. Hoje só a contagem n − 1 está provada (`cadernos-em-pdf.test.ts:40`); uma mutação que juntasse as cedências no fim do laço passaria. Um caso que registre a ordem cedência e desenho com o `escreverCaderno` espionado fecharia isso. Não bloqueia: o caso antigo também não provava a ordem.
- **Folga da medida [C].** Com 20 questões, a folga caiu para cerca de 4 vezes no prazo de 2 s e cerca de 8 vezes no atraso de 100 ms (487 e 517 ms, 12 ms, nesta máquina). Continua na lista do `TODO.md`, mas a margem ficou menor do que a da rodada anterior.

Os arquivos citados ficam em `apps/api/src/atividade/prova-no-papel/`: `cadernos.int.test.ts`, `cadernos-em-pdf.test.ts`, `cadernos-em-pdf.ts` e `prova-no-papel.module.ts`. O documento da tarefa é `tasks/prd-prova-no-papel/4_task.md`.

## revisor-geral · 3ª rodada · APROVADO · 2026-11-29 17:07:47 · `tasks/prd-prova-no-papel/4_task.md`

VEREDITO: APROVADO

Escopo: respeitado

Aderência à Tech Spec: ok. O diff desta rodada só mexe no teste do log e no documento da tarefa. Arquitetura, contratos e `techspec.md` não mudaram.

Portão local: carimbo válido. O `conferir` respondeu "portão local válido para o código atual (typecheck, lint, segredo, dependencias, unidade, alvo)".

Bloqueantes: nenhum.

Conferi o diff desde a 2ª rodada, que tinha sido aprovada sem correções exigidas:

- **Teste do log** (`apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts:524-527`): a matrícula `MAT-SINT-4471` agora é gravada antes das duas requisições, a recusa por 429 e a falha por 500. Antes ela era gravada depois. Agora ela existe enquanto os dois logs são escritos, e o `not.toContain` da linha 554 procura algo que o log realmente poderia levar. O filtro `matricula.length > 3` saiu, como o `privacy-guardian` pediu na 2ª rodada.
- **Documento da tarefa** (`tasks/prd-prova-no-papel/4_task.md`):
  - Há dois blocos de mutação novos, que trocam `validadeMs` por `1` no `porUsuario` e no `porEscola` do `prova-no-papel.module.ts`. Cada um aponta para um caso de integração que já existia, e o `--faltando` segue em 0 linhas (63 blocos).
  - Cada recomendação da 2ª rodada tem destino na tabela.
  - As linhas mandadas para o `TODO.md` estão de fato lá, na seção "Da prova no papel (F6b), tarefa 4.0, fora dela".
  - As revisões da 2ª rodada estão registradas.

Recomendações:
- O comentário da linha 524 do `cadernos.int.test.ts` é longo e explica uma razão que só importava na rodada anterior. Basta dizer que a credencial entra antes das requisições para o log ter como levá-la.
- As recomendações da 2ª rodada que foram para o `TODO.md` continuam valendo e sem aplicar: a ordem da cedência do event loop, o `try/finally` do `record`, o relógio injetado no gerador e o ajudante para a chave do `SchoolSemaphore`.

## test-engineer · 3ª rodada · APROVADO · 2026-11-29 17:09:07 · `tasks/prd-prova-no-papel/4_task.md`

VEREDITO: APROVADO

Cenários exigidos (os desta rodada): as duas correções exigidas na 2ª rodada.
1. A matrícula precisa estar no banco antes de o log da recusa e o da falha serem escritos. Só assim o `not.toContain` procura algo que o log poderia de fato levar.
2. A validade da vaga do usuário e a da vaga da escola precisam de bloco de mutação (`prova-no-papel.module.ts:46` e `:47`).

Cobertos:
1. **Correção 1, feita.** Em `apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts:525-527`, o `insert` da `MAT-SINT-4471`, a releitura e o `expect(matriculas).toContain('MAT-SINT-4471')` agora vêm antes de `const antes = linhasDeLog.length` (linha 528) e da primeira chamada de `baixar` (linha 532). O filtro `matricula.length > 3`, que o privacy-guardian apontou, saiu da linha 554, e a matrícula entra na lista do que o log não pode conter sem filtro nenhum. Rodei o caso sozinho no projeto `integracao`: verde.
2. **Correção 2, feita.** Em `tasks/prd-prova-no-papel/4_task.md` entraram dois blocos. As linhas `-` batem, caractere por caractere, com as linhas 46 e 47 do módulo de hoje, e cada uma só troca `validadeMs: VALIDADE_DA_VAGA_DO_PDF_MS` por `validadeMs: 1`.
   - **Vaga do usuário (`porUsuario`), com "dois do mesmo usuário" (linha 309).** Com a vaga vencida, o segundo pedido da mesma professora entra no gerador. O teto da escola é 3 e o da instância é 2, então nada mais o barra. O `429` da linha 317 nunca chega.
   - **Vaga da escola (`porEscola`), com "a escola recusa" (linha 409).** O quarto professor da escola entra no gerador. A instância tem teto 4 e as vagas de usuário são distintas, então nada mais o barra. O `429` com motivo `escola` da linha 417 nunca chega.

   Nos dois casos o cenário chega à cláusula. O resumo do documento passou para "63 blocos" com "faltando: 0 linhas". O bloco "os três limites" inteiro roda verde: 8 casos.

Bloqueantes: nenhum.

Recomendações:
- **Como as duas mutações novas ficam vermelhas.** Com a vaga vencida, o segundo pedido (linha 316) e o quarto (linha 417) entram no gerador e ficam parados atrás da porta, que nunca abre. O caso não falha na asserção do `429`: ele estoura o tempo do caso. O motivo continua certo, porque o `429` nunca vem, e é um caso que rodou e falhou. Mas o vermelho custa o tempo inteiro do caso e a mensagem não diz o que quebrou. Ficaria mais claro assim:
  - não esperar o pedido que devia ser recusado;
  - correr esse pedido contra `porta.esperarEntradas(2)`, ou contra uma checagem de `porta.entradas`;
  - assim o vermelho cai na asserção.
- **Pendências da 2ª rodada.** As outras pendências de teste levantadas pelos revisores na 2ª rodada estão registradas no `4_task.md` com o destino de cada uma: a cedência entre alunos com espião no gerador, a folga da medida [C], a injeção do relógio no gerador e o ajudante do `SchoolSemaphore`. Ficam para a validação e a retro.
