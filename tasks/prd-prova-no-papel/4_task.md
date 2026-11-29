# Tarefa 4.0 — O PDF dos cadernos e das folhas, sem gabarito, com o QR opaco e o limite por instância, usuário e escola

**Funcionalidade:** prova-no-papel · **Depende de:** 3.0
**Subagentes obrigatórios:** `tenancy-guardian`, `privacy-guardian`, `infra-guardian`, `conformidade-reviewer`
**Porte:** grande

## Objetivo

`GET …/papel/cadernos.pdf` devolve, em ordem alfabética, o caderno de cada aluno na versão dele e a folha com o QR do
código, sem gabarito, explicação nem versão, cedendo o event loop e dentro dos três limites da §7c.

## Contexto necessário

- `techspec.md` §4 (`cadernos.pdf`), §5.3, §7c (quente, limite, métrica), §11 (00.4 e 80.3)
- `prd.md` RF2, RF3
- `cenarios.md` §1 RF2, RF3, c:84 e c:87 (PDF), c:88, c:90; §2; §4, as linhas do PDF
- `apps/api/src/artefato/pdf-do-artefato.ts`: `pdfkit`, rodapé de IA
- `packages/core/src/rate-limit/school-semaphore.ts`: token, validade e o seguro em memória
- `packages/shared/src/atividade/folha.ts` (2.0), a geometria do leitor também
- **Dependências do `apps/api`, que a 2.0 não instalou** (o knip, em `tools/guardas/knip.test.ts`, recusa dependência declarada sem uso, e nada na 2.0 as importa): `npm install -w apps/api --save-exact qrcode-generator@2.0.4`, e `npm install -w apps/api --save-exact --save-dev jsqr@1.4.0 pdf-parse@2.4.5`. Entram com o primeiro arquivo que as importa, e `apps/api/package.json` e `package-lock.json` entram nos "Arquivos previstos" desta tarefa

## Subtarefas

- [x] 4.1 — `cadernos-em-pdf.ts`: recebe as questões sem `gabarito` nem `explicacao`; caderno e folha por aluno, com
  `setImmediate` entre eles, pela função de ceder injetada
- [x] 4.2 — A rota: o alcance da 3.0; folhas ativas; `?alunoId=`; `attachment` e `no-store`
- [x] 4.3 — Os limites, nesta ordem: instância (2, configurável), `rl:pdf:u:{usuarioId}` 1, `rl:pdf:e` 3 por escola;
  a recusa devolve as já tomadas, o mesmo `finally` solta as três; `429 PDF_OCUPADO` com o motivo
- [x] 4.4 — Métricas `prova_papel.pdf.duracao`, `.pdf.atraso_event_loop`, `.pdf.recusa`; a medida de dois PDFs de 45 alunos
- [x] 4.5 — O desvio da §11 (síncrono enquanto couber) em `docs/arquitetura.md`
- [x] 4.6 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/api/package.json`, `package-lock.json` | alterados: `qrcode-generator` 2.0.4, e `jsqr` 1.4.0 e `pdf-parse` 2.4.5 como dev (vieram da 2.2, que não os instalou: ver "Contexto necessário") |
| `apps/api/src/atividade/prova-no-papel/cadernos-em-pdf.ts`, `apps/api/src/atividade/prova-no-papel/cadernos-em-pdf.test.ts` | novos |
| `apps/api/src/atividade/prova-no-papel/limite-do-pdf.ts`, `apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts` | novos |
| `apps/api/src/atividade/prova-no-papel/prova-no-papel.controller.ts`, `apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts`, `apps/api/src/atividade/prova-no-papel/prova-no-papel.module.ts` | alterados |
| `apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts` | alterado |
| `apps/api/src/atividade/prova-no-papel/limite-do-pdf.test.ts`, `apps/api/test/pdf-lido.fixture.ts` | novos: a ordem e a devolução dos três limites com semáforos falsos, e o leitor de PDF dos testes (texto por página, página como imagem e o QR) |
| `apps/api/src/atividade/prova-no-papel/folhas.repository.ts`, `apps/api/src/atividade/atividade.module.ts`, `apps/api/src/app.module.ts`, `apps/api/src/rate-limit.module.ts`, `apps/api/src/artefato/pdf-do-artefato.ts` | alterados: a prova e os alunos com folha ativa; as opções de montagem do PDF; o cliente Redis do cache exportado; o escritor de blocos e os estilos exportados |
| `packages/shared/src/atividade/prova-no-papel.ts`, `packages/shared/src/errors/error-code.ts`, `packages/shared/src/errors/messages.ts`, `packages/shared/src/index.ts` | alterados: os tetos e a validade, `PDF_OCUPADO` e o `motivo` |
| `packages/core/src/error/domain.exception.ts`, `packages/core/src/error/all-exceptions.filter.ts`, `packages/core/src/rate-limit/keys.ts`, `packages/core/src/index.ts`, `packages/core/src/telemetry/metrics.ts`, `packages/core/src/telemetry/metrics.test.ts` | alterados: o `429` com o motivo no envelope, os prefixos das vagas e as três métricas |
| `infra/test/metricas.int.test.ts`, `tools/testes/metricas.ts`, `infra/grafana/paineis/fundacao.json`, `docs/runbook.md` | alterados: as listas fechadas de métricas, o painel e a entrada do runbook |
| `tasks/prd-prova-no-papel/techspec.md`, `tasks/prd-prova-no-papel/cenarios.md` | alterados: as divergências desta tarefa |
| `docs/arquitetura.md` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| o texto do PDF (`pdf-parse`) sem a `explicacao`, "gabarito" nem "versão" | integração | nada disso chega ao papel | explicação de texto único; duas versões | `cadernos.int.test.ts` › o texto do PDF…; e, no gerador, `cadernos-em-pdf.test.ts` › o texto do PDF não diz gabarito… |
| o gerador recebe questões sem `gabarito` | integração | o corte antes dele | gerador espionado | `cadernos.int.test.ts` › o gerador recebe as questões sem `gabarito`… |
| ordem alfabética | integração | — | alunos semeados fora da ordem e do id | `cadernos.int.test.ts` › em ordem alfabética… |
| `?alunoId=` | integração | só aquele aluno | três alunos (cinco, com o da fixture) | `cadernos.int.test.ts` › `?alunoId=` traz só aquele aluno… |
| `attachment` e `no-store` | integração | o download não fica em cache | — | `cadernos.int.test.ts` › o download não fica em cache… |
| rodapé de IA | integração | o do artefato | — | `cadernos.int.test.ts` › o caderno leva o aviso de IA…; `cadernos-em-pdf.test.ts` › o caderno leva o aviso de IA… |
| mesma versão | integração | mesma sequência de enunciados | — | `cadernos.int.test.ts` › a mesma versão, a mesma sequência…; `cadernos-em-pdf.test.ts` › o mesmo caderno em dois alunos da mesma versão… |
| versões diferentes com embaralhar | integração | sequências diferentes | a ordem gravada na versão (a semente é a da 3.0, e o teste lê a ordem do banco) | `cadernos.int.test.ts` › a mesma versão, a mesma sequência…; `cadernos-em-pdf.test.ts` › versões diferentes… |
| o QR pelo `jsqr` sobre a matriz do `qrcode-generator` | unidade e integração | conteúdo = `codigo`, exato; e o da página renderizada, o mesmo | a matriz e a página do PDF, as duas | `cadernos-em-pdf.test.ts` › a matriz do `qrcode-generator`…, › o QR que está na página…; `cadernos.int.test.ts` › o QR de cada folha… |
| a função de ceder | unidade | n − 1 chamadas para n alunos | n = 3 e n = 1 | `cadernos-em-pdf.test.ts` › n alunos chamam a função de ceder n − 1 vezes… |
| o nome comprido na folha | unidade | termina em reticências e não invade o QR; o curto sai inteiro | nome de 90 caracteres e nome curto | `cadernos-em-pdf.test.ts` › o nome que não cabe na largura… |
| a prova de outra turma da escola | integração | título, turma e alunos são os da aplicação | duas aplicações, duas turmas e dois artefatos na mesma escola | `cadernos.int.test.ts` › a prova da outra turma da A imprime… |
| depois da reimpressão | integração | só a folha ativa sai, com o código novo | uma folha substituída do mesmo aluno | `cadernos.int.test.ts` › depois da reimpressão só a folha ativa sai… |
| aplicação sem folha ativa | integração | `404 NAO_ENCONTRADO`; com `alunoId`, o `404` de "não é desta prova" | todas as folhas substituídas por SQL | `cadernos.int.test.ts` › a aplicação sem folha ativa responde… |
| dois do mesmo usuário, instância em 2 | integração | `429`, motivo usuário | gerador falso que espera uma promessa | `cadernos.int.test.ts` › dois do mesmo usuário… |
| com o primeiro segurando, outra escola | integração | `200` | a vaga da instância voltou | `cadernos.int.test.ts` › dois do mesmo usuário… (o segundo passo) |
| quatro professores da escola, instância em 10 | integração | três `200`, o quarto `429` escola | — | `cadernos.int.test.ts` › quatro professores da escola… |
| três de escolas diferentes | integração | o terceiro `429` instância | — | `cadernos.int.test.ts` › três de escolas diferentes… |
| depois de um que terminou, e de um que falhou | integração | `200` nos dois casos | instância em 1; o gerador falso lança; o teto da escola e o do usuário são constantes, e a devolução se prova com três professores ao mesmo tempo | `cadernos.int.test.ts` › depois de um que terminou e de um que falhou… |
| a instância recusa | integração | `429`; aberta, o mesmo usuário `200` | — | `cadernos.int.test.ts` › a instância recusa, com duas seguras… |
| a escola recusa | integração | outra escola `200`; o quarto, quando um termina, `200` | instância em 4 | `cadernos.int.test.ts` › a escola recusa, com a instância em 4… |
| a vaga vence e outra a ocupa | integração | o `finally` do primeiro não solta a do segundo | a vaga do primeiro vencida no Redis (pontuação do membro em 0), sem esperar relógio | `cadernos.int.test.ts` › a vaga vence e outra a ocupa… |
| a ordem dos três limites e a devolução de cada um | unidade | instância antes do usuário antes da escola; a recusa devolve o que tomou; `release` uma vez só; o erro entre as tomadas | semáforos falsos que contam o que tomaram e devolveram | `limite-do-pdf.test.ts` (os quatro `describe`) |
| o `maiorTrechoMs` que alimenta o atraso do event loop | unidade | o maior dos trechos de cada aluno: nem a soma, nem o último, nem zero | `performance.now` roteirizado: três alunos de 10, 40 e 5 ms | `cadernos-em-pdf.test.ts` › o maior trecho é o maior dos trechos… |
| a duração com o desfecho de falha | integração | o `finally` registra a duração também quando o gerador lança | gerador que lança; a contagem do histograma da escola sobe de um | `cadernos.int.test.ts` › a duração também sai quando o gerador falha… |
| o alcance vem antes do limite | integração | `404` (e não `429`) para a aplicação que o usuário não alcança, com o usuário no limite | a aplicação da escola B | `cadernos.int.test.ts` › quem não alcança a aplicação recebe `404`… |
| virada do ano com a prova aberta | integração | `404` | a aplicação do ano anterior | `prova-no-papel-isolamento.int.test.ts` › escola sem ano letivo em curso… |
| métricas | integração | rótulo só `escola_id` (a recusa, mais o `motivo`) | lido do registro de métricas (`MedidorDeTeste`); o teste de unidade da lista é o `metrics.test.ts` | `cadernos.int.test.ts` › a duração e o atraso saem só com `escola_id`… |
| log da recusa e da falha | integração | sem nome, matrícula, código nem `professorId` | o nome não cabe num UUID | `cadernos.int.test.ts` › o log da recusa e o da falha… |
| aplicação da B; os três vínculos; `alunoId` de outra turma; `alunoId` da B; sem ano em curso | integração | `404`, um caso cada | todo id da B no contexto da A | `prova-no-papel-isolamento.int.test.ts` › o PDF dos cadernos (um caso por linha) e › o repository, sozinho… |
| coordenação | integração | `404` (a guarda da matriz), e não `403`: ver "Divergências" | — | `prova-no-papel-isolamento.int.test.ts` › a coordenação, o aluno e a professora de outra escola… |
| [C] dois PDFs de 45 alunos, de uma prova de 20 questões (o máximo), duas versões e embaralhamento | medida | duração e atraso do event loop | acima de 2 s ou 100 ms: triagem (§7c); a prova é a do `atividade(20)` de `pdf-do-artefato.test.ts`, e não a de 5 questões de uma linha | `cadernos.int.test.ts` › os dois saem, e a duração e o atraso do event loop ficam abaixo da triagem (a medida [C]): WSL2 (Linux 6.18) com o Postgres e o Redis do compose de teste, 29/11/2026: 548 e 562 ms por PDF e maior atraso do event loop 16 ms (564 e 586 ms e 13 ms na segunda rodada); abaixo da triagem, o PDF segue na requisição |

## Como testar

- Texto do PDF: `apps/api/src/artefato/pdf-do-artefato.test.ts › a atividade de 20 questões sai bem abaixo de dois segundos…`
- Semáforo: `packages/core/src/rate-limit/school-semaphore.test.ts › devolver a vaga a libera…` e `› a vaga que ninguém
  devolve vence…`
- O teto da instância injetado pela configuração, não por `vi.mock` do semáforo
- `npx vitest run --project integracao apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts`
- A medida vai na coluna "Caso", com a máquina e a data

## Autoconferência

As doze perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas antes de codar e conferidas no fim.

1. **Mutação de cada cláusula:** a seção "Mutações" tem um bloco por termo das junções e do `where` das duas leituras novas do repository, por `if` de `limite-do-pdf.ts` (a ordem e cada devolução), do service (o alcance antes do limite, a recusa, a lista vazia, o log da falha), do gerador (a cedência, o corte do nome, o QR) e do módulo (os padrões e a fiação do medidor, do logger e do gerador), e por linha sem condição que protege (o `release`, as três métricas, os cabeçalhos do controller, o corpo do erro). O que não tem bloco tem o motivo escrito lá. O `--faltando` está em zero.
2. **Texto na tela:** a tarefa não tem tela; nada novo para procurar em `e2e/`. O texto novo do erro (`PDF_OCUPADO`) é de `packages/shared/src/errors/messages.ts`, e a 12.0 o mostra.
3. **O que distingue está no teste:** cada linha da tabela diz o segundo dado: a escola com duas aplicações no papel, de duas turmas e de dois artefatos (a junção por id só aparece com a segunda), um aluno com folha substituída, nomes fora da ordem alfabética e do id, a recusa pelo `404` com o usuário já no limite, e as três escolas, dos quatro motivos de `429`.
4. **Checagem anterior que responde antes:** o alcance da aplicação responde o `404` antes de o limite tomar vaga (caso próprio); coordenação, aluno e outra escola caem na guarda da matriz antes do service (`cenarios.md` §2), por isso o repository tem o seu caso sozinho, nos três contextos. O teste cria o que precisa (escolas, alunos, vínculos, a segunda aplicação) e nada vem de outro arquivo. O gerador falso lança `Error`, que é o que o PDFKit lança. O log é procurado por valores que não cabem num UUID (o nome e o código da folha).
5. **A asserção olha o resultado:** o texto do PDF e o QR são lidos do PDF gerado (`pdf-parse` e `jsqr` sobre a página renderizada), e não da matriz; os limites se provam por `status`, `codigo`, `motivo` e `Retry-After`, e a devolução da vaga pelo pedido que passa depois, e não por contador. A espera é pelo sinal (o PDF que entrou no gerador), e nunca por tempo: a vaga que vence é vencida reescrevendo a pontuação dela no Redis, sem relógio nenhum, e o `maiorTrechoMs` se prova com o `performance.now` roteirizado (trechos de 10, 40 e 5 ms).
6. **Guarda nova:** nenhuma. As existentes (`verbo-de-mercado`, `nome-de-mercado`, `log-sem-dado-pessoal`, camadas, `knip`) rodaram e reprovaram nomes e a chave do log (`motivo`, trocada por `tipo`); o `painel.test.ts` reprovou a métrica sem painel, e o painel entrou.
7. **Comentário que afirma o que o código não faz:** conferi os docblocks de `limite-do-pdf.ts`, `cadernos-em-pdf.ts`, do service e do módulo contra o código depois da última mudança (a opção de ceder saiu do módulo e do service, e a devolução passou a ter uma saída só), e o texto novo de `docs/arquitetura.md` e do `docs/runbook.md` contra os testes: as medidas, os `Retry-After`, os nomes das métricas e as chaves do log vêm do código.
8. **A divergência registrada:** são seis, na tabela abaixo, cada uma com o texto no `techspec.md` e no `cenarios.md`. Nenhuma baixa critério: o `motivo` no envelope, as opções de montagem e as constantes de usuário e escola mudam onde a spec já mandava uma coisa, e a devolução se prova do mesmo jeito. O `prd.md` não as contradiz (RF2, RF3 e os casos de borda do PDF).
9. **Peça que já existe:** o escritor de blocos, os estilos, o aviso de IA e a fonte padrão são os de `pdf-do-artefato.ts` (exportados, e não copiados); o semáforo é o `SchoolSemaphore`; a ordem do caderno é `naOrdemDoAluno`; a geometria é `geometriaDaFolha`; o medidor e o gabarito cortado são `questoesDaProva`. O leitor de PDF dos testes é novo (`pdf-lido.fixture.ts`): o `extrairTextoPorPagina` de `tools/demonstracao/` não renderiza página, e o QR precisa dela.
10. **Corrida:** os limites são corrida por natureza, e cada caso força a ordem: o gerador falso espera uma promessa (a `Porta`), o teste só segue quando o PDF entrou nele, e abre a porta no `finally`. A vaga que vence e outra que a ocupa: o teste põe a pontuação do membro em 0 no Redis, que é vaga vencida para o `OCUPAR`. Os dois PDFs de 45 alunos da medida saem em paralelo.
11. **Isolamento:** cada linha da tabela do isolamento tem o caso, e o repository tem o seu, sozinho, na escola B com o ano dela, no ano da B com a escola A e na escola B com o ano da A; tirar o `escolaId`, o `anoLetivoId` ou o id do aplicação de qualquer leitura nova deixa um caso vermelho (os blocos de mutação o mostram).
12. **Guardiões:** `tenancy-guardian` (as duas leituras novas prendem escola e ano, e a aplicação já está no alcance); `privacy-guardian` (nenhum campo pessoal novo; o PDF não é gravado; o log leva só ids; nome e código só no PDF; a versão não sai); `infra-guardian` (três limites, a devolução na recusa e no erro, a validade da vaga, o event loop cedido, as três métricas, o painel e o runbook). O `achados/indice.md` da funcionalidade foi lido: nenhuma linha toca o PDF.

## Fora do escopo desta tarefa

As telas do PDF (12.0); só os convocados na segunda chamada (9.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec |
|---|---|---|
| `PDF_OCUPADO` leva o `motivo` (`instancia`, `usuario`, `escola`) no envelope do erro, além do `Retry-After` | A tela da 12.0 precisa dizer quem segura a vaga (a sua, a da escola, a do servidor) sem ler a mensagem; o campo é opcional e só este código o preenche (`all-exceptions.filter.ts`, `error-code.ts`) | `techspec.md` §4 (linha do `cadernos.pdf`) e §7c (Limite) |
| O teto da instância vem das opções de montagem do módulo, e não de variável de ambiente; o do usuário (1), o da escola (3) e a validade da vaga (60 s) são constantes de `packages/shared` | O teste prova cada limite com o teto que o cenário nomeia (2 e 10) sem mexer no ambiente do processo, e a regra de negócio dos outros não varia por implantação; a vaga vence no teste reescrevendo a pontuação dela no Redis, e não com validade curta injetada | `techspec.md` §7c (Limite); `cenarios.md` (os limites do PDF) |
| A aplicação sem folha ativa responde `404 NAO_ENCONTRADO` (com `alunoId`, o `404` de `FOLHA_NAO_E_DESTA_PROVA`), e não um PDF vazio | Um PDF sem páginas não abre, e o `404` não confirma que a aplicação existe para quem não a alcança | `techspec.md` §4 (linha do `cadernos.pdf`: "aplicação sem nenhuma folha ativa: `404 NAO_ENCONTRADO`"); `cenarios.md` (a linha RF2 do `404` sem folha) |
| As métricas do PDF levam só `escola_id` (a recusa, mais o `motivo`); o teste delas é de integração, e não de unidade | O rótulo `professor` formaria perfil de professor (regra 70, item 8); o registro de métricas só é lido com o medidor de teste da API | `techspec.md` §7c (Métrica); `infra/grafana/paineis/fundacao.json` (três painéis); `docs/runbook.md` |
| O log da recusa e o da falha levam `evento`, `escolaId`, `aplicacaoId` e `tipo` (o `motivo` da recusa) | A guarda de log só aceita valor sob chave de id ou operacional (`tipo`, `evento`, `*Id`); nome, código e `professorId` ficam de fora | `techspec.md` §7c (linha "Métrica": "O log da recusa e o da falha levam `evento`, `escolaId`, `aplicacaoId` e, na recusa, `tipo`") |
| A coordenação, o aluno e a rede recebem `404` no PDF, e não `403`, como a primeira versão da tabela de testes deste documento dizia | A matriz de permissão devolve o `404` do inexistente nesta rota (regra 10, item 6); `403` confirmaria que o id existe | `cenarios.md` §2 (a linha "aluno, coordenação e rede": `404` pela matriz); `techspec.md` §4 |

## Mutações

--faltando: 0 linhas (63 blocos, 11 motivos)

Cada bloco sai do `limite-do-pdf.ts`, do gerador (`cadernos-em-pdf.ts`), do repository, do service, do módulo, do controller ou do filtro de erro, e roda o caso que o nome diz. Os do limite e do gerador rodam na unidade (`limite-do-pdf.test.ts`, `cadernos-em-pdf.test.ts`, sem Redis nem banco); os do repository, do service, do módulo, do controller e do filtro, na integração (`cadernos.int.test.ts`, e `prova-no-papel-isolamento.int.test.ts` para o escopo do repository). Os defensivos (`prova === undefined`, `prova.abreEm === null`, `ordem === null`, `doNumero === undefined`) entram como contexto do bloco do vizinho que muda o resultado: tirá-los sozinhos só troca um erro tipado por um `TypeError` num caso que o alcance já barrou antes.

Termos sem bloco, com o motivo (a crase é o termo que o `--faltando` lista):

- Nas junções, `eq(artefato.escolaId, atividadeAplicada.escolaId)`, `eq(artefato.anoLetivoId, atividadeAplicada.anoLetivoId)`, `eq(turma.escolaId, atividadeAplicada.escolaId)`, `eq(turma.anoLetivoId, atividadeAplicada.anoLetivoId)`, `eq(usuario.escolaId, folhaResposta.escolaId)`, `eq(versaoDaProva.escolaId, folhaResposta.escolaId)` e `eq(versaoDaProva.anoLetivoId, folhaResposta.anoLetivoId)` repetem o que o id da mesma junção já decide: o artefato, a turma e o usuário são escolhidos pelo id (chave primária), e a versão, pelo par aplicação e número, que é único. A escola e o ano de cada linha são os da aplicação (a `where` os prende com `requireEscolaId` e `requireAnoEmCurso`, com bloco), de modo que tirar o termo não muda nenhuma linha devolvida e nenhum teste pode ficar vermelho. O termo do id de cada junção, o da aplicação e o do número da versão têm bloco, e é esse o que importa.
- `corte > 1` só impede o laço de ir abaixo de um caractere quando a largura é menor que a de uma reticência; com o `larguraPt` da geometria (centenas de pontos) o laço sempre para antes, e nenhum teste alcança a largura que o faria diferir.
- `escuro`, no `if (escuro && inicio < 0)`, só decide se um módulo claro abre uma sequência; a linha seguinte (`!escuro && inicio >= 0`, com bloco) a fecha no mesmo `x`, com largura zero, e o retângulo de largura zero não pinta nada. Sem o termo, o PDF sai igual, e é o termo `!escuro` que o teste do QR decodificado prova.
- `x < lado` é a guarda do índice depois da última coluna: `linha[x]` é `undefined` ali, e `=== true` já dá falso, de modo que o termo é redundante com `linha[x] === true`.
- `a.alunoId.localeCompare(b.alunoId)` só desempata dois alunos de mesmo nome. O resultado sem ele é o mesmo conjunto de folhas, na ordem que o banco entregar para os dois homônimos; o desempate fixa essa ordem entre duas impressões, e isso é determinismo de apresentação, que o teste de ordem não distingue (a ordenação é estável).

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/limite-do-pdf.ts
teste: apps/api/src/atividade/prova-no-papel/limite-do-pdf.test.ts › a instância cheia recusa antes
-if (this.#emUsoNaInstancia >= this.opcoes.porInstancia) return { motivo: 'instancia' }
+if (this.#emUsoNaInstancia > this.opcoes.porInstancia) return { motivo: 'instancia' }
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/limite-do-pdf.ts
teste: apps/api/src/atividade/prova-no-papel/limite-do-pdf.test.ts › a instância cheia recusa antes
-this.#emUsoNaInstancia += 1
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/limite-do-pdf.ts
teste: apps/api/src/atividade/prova-no-papel/limite-do-pdf.test.ts › a recusa por escola devolve a vaga do usuário
-await Promise.all(tomadas.map((vaga) => vaga.release()))
+await Promise.resolve()
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/limite-do-pdf.ts
teste: apps/api/src/atividade/prova-no-papel/limite-do-pdf.test.ts › as vagas do usuário e da escola voltam
-this.#emUsoNaInstancia -= 1
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/limite-do-pdf.ts
teste: apps/api/src/atividade/prova-no-papel/limite-do-pdf.test.ts › o usuário vem antes da escola
-if (doUsuario === undefined) {
+if (doUsuario !== undefined) {
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/limite-do-pdf.ts
teste: apps/api/src/atividade/prova-no-papel/limite-do-pdf.test.ts › a escola cheia recusa com o motivo
-if (daEscola === undefined) recusado = 'escola'
+if (daEscola !== undefined) recusado = 'escola'
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/limite-do-pdf.ts
teste: apps/api/src/atividade/prova-no-papel/limite-do-pdf.test.ts › o semáforo da escola que lança devolve
-await desistir()
 throw erro
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/limite-do-pdf.ts
teste: apps/api/src/atividade/prova-no-papel/limite-do-pdf.test.ts › com as três vagas livres
-if (recusado !== undefined) {
+if (recusado === undefined) {
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/limite-do-pdf.ts
teste: apps/api/src/atividade/prova-no-papel/limite-do-pdf.test.ts › a recusa por usuário devolve a vaga da instância
-await desistir()
 return { motivo: recusado }
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/limite-do-pdf.ts
teste: apps/api/src/atividade/prova-no-papel/limite-do-pdf.test.ts › a segunda chamada não devolve de novo
-if (liberada) return
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/cadernos-em-pdf.ts
teste: apps/api/src/atividade/prova-no-papel/cadernos-em-pdf.test.ts › o nome que não cabe na largura
-if (documento.widthOfString(limpo) <= larguraPt) return limpo
+if (documento.widthOfString(limpo) < 0) return limpo
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/cadernos-em-pdf.ts
teste: apps/api/src/atividade/prova-no-papel/cadernos-em-pdf.test.ts › o nome que não cabe na largura
-while (corte > 1 && documento.widthOfString(`${limpo.slice(0, corte)}…`) > larguraPt) corte -= 1
+while (corte > 1) corte -= 1
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/cadernos-em-pdf.ts
teste: apps/api/src/atividade/prova-no-papel/cadernos-em-pdf.test.ts › o QR que está na página
-const escuro = x < lado && linha[x] === true
+const escuro = x < lado
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/cadernos-em-pdf.ts
teste: apps/api/src/atividade/prova-no-papel/cadernos-em-pdf.test.ts › o QR que está na página
-if (escuro && inicio < 0) inicio = x
+if (escuro) inicio = x
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/cadernos-em-pdf.ts
teste: apps/api/src/atividade/prova-no-papel/cadernos-em-pdf.test.ts › o QR que está na página
-if (!escuro && inicio >= 0) {
+if (inicio >= 0) {
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/cadernos-em-pdf.ts
teste: apps/api/src/atividade/prova-no-papel/cadernos-em-pdf.test.ts › o QR que está na página
-if (!escuro && inicio >= 0) {
+if (!escuro) {
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/cadernos-em-pdf.ts
teste: apps/api/src/atividade/prova-no-papel/cadernos-em-pdf.test.ts › versões diferentes
-[`${String(indice + 1)}. ${questao.enunciado}`, { ...estilos.corpo, depois: 8 }],
-...questao.alternativas.map((alternativa, posicao) => [`${LETRAS[posicao] ?? '?'}) ${alternativa}`, { ...estilos.item, depois: posicao === ALTERNATIVAS_POR_QUESTAO - 1 ? 14 : 4 }] as const),
+[`${String(indice)}. ${questao.enunciado}`, { ...estilos.corpo, depois: 8 }],
+...questao.alternativas.map((alternativa, posicao) => [`${LETRAS[posicao] ?? '?'}) ${alternativa}`, { ...estilos.item, depois: posicao === ALTERNATIVAS_POR_QUESTAO - 1 ? 14 : 4 }] as const),
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/cadernos-em-pdf.ts
teste: apps/api/src/atividade/prova-no-papel/cadernos-em-pdf.test.ts › o texto do PDF não diz gabarito
-for (const y of [geometria.letrasDeCimaY, geometria.letrasDeBaixoY]) documento.text(LETRAS[alternativa] ?? '?', pt(centro - 5), pt(y + 0.9), { width: pt(10), align: 'center', lineBreak: false })
+for (const y of [geometria.letrasDeCimaY]) documento.text(LETRAS[alternativa] ?? '?', pt(centro - 5), pt(y + 0.9), { width: pt(10), align: 'center', lineBreak: false })
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/cadernos-em-pdf.ts
teste: apps/api/src/atividade/prova-no-papel/cadernos-em-pdf.test.ts › o texto do PDF não diz gabarito
 if (doNumero === undefined) throw new InvariantException('linha da folha sem bolinha')
-documento.text(String(linha), pt(geometria.numeroX - 6), pt(doNumero.centroY - 1.7), { width: pt(8), align: 'right', lineBreak: false })
+documento.text(String(linha + 1), pt(geometria.numeroX - 6), pt(doNumero.centroY - 1.7), { width: pt(8), align: 'right', lineBreak: false })
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/cadernos-em-pdf.ts
teste: apps/api/src/atividade/prova-no-papel/cadernos-em-pdf.test.ts › turma sem aluno
-if (alunos.length === 0) throw new InvariantException('cadernos sem aluno')
+if (alunos.length === 0) return { pdf: Buffer.alloc(0), maiorTrechoMs: 0 }
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/cadernos-em-pdf.ts
teste: apps/api/src/atividade/prova-no-papel/cadernos-em-pdf.test.ts › n alunos chamam a função de ceder
-if (indice > 0) await ceder()
+if (indice >= 0) await ceder()
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/cadernos-em-pdf.ts
teste: apps/api/src/atividade/prova-no-papel/cadernos-em-pdf.test.ts › cada aluno tem o caderno e a folha
-if (indice === alunos.length - 1) documento.end()
+if (indice === 0) documento.end()
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/cadernos-em-pdf.ts
teste: apps/api/src/atividade/prova-no-papel/cadernos-em-pdf.test.ts › o maior trecho é o maior dos trechos
-maiorTrechoMs = Math.max(maiorTrechoMs, performance.now() - inicio)
+maiorTrechoMs = performance.now() - inicio
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/cadernos-em-pdf.ts
teste: apps/api/src/atividade/prova-no-papel/cadernos-em-pdf.test.ts › o maior trecho é o maior dos trechos
-maiorTrechoMs = Math.max(maiorTrechoMs, performance.now() - inicio)
+maiorTrechoMs += performance.now() - inicio
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/cadernos-em-pdf.ts
teste: apps/api/src/atividade/prova-no-papel/cadernos-em-pdf.test.ts › o maior trecho é o maior dos trechos
-maiorTrechoMs = Math.max(maiorTrechoMs, performance.now() - inicio)
+maiorTrechoMs = 0
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/cadernos-em-pdf.ts
teste: apps/api/src/atividade/prova-no-papel/cadernos-em-pdf.test.ts › o maior trecho é o maior dos trechos
-const inicio = performance.now()
+const inicio = 0
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/cadernos-em-pdf.ts
teste: apps/api/src/atividade/prova-no-papel/cadernos-em-pdf.test.ts › o caderno leva o aviso de IA
-folha.escrever(AVISO_DE_IA_NO_PDF, estilos.aviso)
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/cadernos-em-pdf.ts
teste: apps/api/src/atividade/prova-no-papel/cadernos-em-pdf.test.ts › a folha é uma A4
-for (const marca of geometria.marcasDeCanto) documento.rect(pt(marca.x), pt(marca.y), pt(marca.largura), pt(marca.altura)).fill()
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts › a prova da outra turma
-.innerJoin(artefato, and(eq(artefato.escolaId, atividadeAplicada.escolaId), eq(artefato.anoLetivoId, atividadeAplicada.anoLetivoId), eq(artefato.id, atividadeAplicada.artefatoId)))
+.innerJoin(artefato, and(eq(artefato.escolaId, atividadeAplicada.escolaId), eq(artefato.anoLetivoId, atividadeAplicada.anoLetivoId)))
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts › a prova da outra turma
-.innerJoin(turma, and(eq(turma.escolaId, atividadeAplicada.escolaId), eq(turma.anoLetivoId, atividadeAplicada.anoLetivoId), eq(turma.id, atividadeAplicada.turmaId)))
+.innerJoin(turma, and(eq(turma.escolaId, atividadeAplicada.escolaId), eq(turma.anoLetivoId, atividadeAplicada.anoLetivoId)))
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts › o repository, sozinho
 .innerJoin(turma, and(eq(turma.escolaId, atividadeAplicada.escolaId), eq(turma.anoLetivoId, atividadeAplicada.anoLetivoId), eq(turma.id, atividadeAplicada.turmaId)))
-.where(this.#aplicacaoNoAlcance(id))
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts › em ordem alfabética
 .from(folhaResposta)
-.innerJoin(usuario, and(eq(usuario.escolaId, folhaResposta.escolaId), eq(usuario.id, folhaResposta.alunoId)))
+.innerJoin(usuario, and(eq(usuario.escolaId, folhaResposta.escolaId)))
 .innerJoin(
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts › a prova da outra turma
-eq(versaoDaProva.atividadeAplicadaId, folhaResposta.atividadeAplicadaId),
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts › a mesma versão, a mesma sequência
-eq(versaoDaProva.numero, folhaResposta.versao),
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts › o repository, sozinho
 .where(
 and(
-eq(folhaResposta.escolaId, requireEscolaId()),
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts › o repository, sozinho
 eq(folhaResposta.escolaId, requireEscolaId()),
-eq(folhaResposta.anoLetivoId, requireAnoEmCurso()),
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts › a prova da outra turma
 eq(folhaResposta.anoLetivoId, requireAnoEmCurso()),
-eq(folhaResposta.atividadeAplicadaId, aplicacaoId),
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts › depois da reimpressão só a folha ativa sai
 eq(folhaResposta.atividadeAplicadaId, aplicacaoId),
-isNull(folhaResposta.substituidaEm),
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts › `?alunoId=` traz só aquele aluno
-alunoId === undefined ? undefined : eq(folhaResposta.alunoId, alunoId),
+undefined,
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts › em ordem alfabética
-alunoId === undefined ? undefined : eq(folhaResposta.alunoId, alunoId),
+eq(folhaResposta.alunoId, alunoId),
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts › em ordem alfabética
-return linhas.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR') || a.alunoId.localeCompare(b.alunoId))
+return linhas.sort((a, b) => a.alunoId.localeCompare(b.alunoId))
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts › quem não alcança a aplicação recebe
-if ((await folhas.aplicacao(aplicacaoId)) === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts › dois do mesmo usuário
-if ('motivo' in tentativa) {
+if (false) {
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts › `?alunoId=` traz só aquele aluno
 if (prova === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
-const doPapel = await folhas.alunosParaImprimir(aplicacaoId, alunoId)
+const doPapel = await folhas.alunosParaImprimir(aplicacaoId)
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts › a aplicação sem folha ativa responde
-if (doPapel.length === 0) throw new DomainException(alunoId === undefined ? ErrorCode.NAO_ENCONTRADO : ErrorCode.FOLHA_NAO_E_DESTA_PROVA)
+if (doPapel.length === 0) throw new DomainException(ErrorCode.FOLHA_NAO_E_DESTA_PROVA)
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts › a aplicação sem folha ativa responde
-if (doPapel.length === 0) throw new DomainException(alunoId === undefined ? ErrorCode.NAO_ENCONTRADO : ErrorCode.FOLHA_NAO_E_DESTA_PROVA)
+if (doPapel.length === -1) throw new DomainException(alunoId === undefined ? ErrorCode.NAO_ENCONTRADO : ErrorCode.FOLHA_NAO_E_DESTA_PROVA)
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts › a prova da outra turma
 if (prova.abreEm === null) throw new InvariantException('prova no papel sem janela')
 const conteudo = conteudoDeAtividadeSchema.parse(prova.conteudo)
 const alunos = doPapel.map((aluno): AlunoDoCaderno => {
 const ordem = readOrdem(aluno.ordem)
 if (ordem === null) throw new InvariantException('versão da prova sem ordem')
 return { nome: aluno.nome, codigo: aluno.codigo, ordem }
 })
-const gerado = await this.#gerador({ titulo: prova.titulo, turma: prova.turma, dia: DIA_DA_PROVA.format(prova.abreEm), questoes: questoesDaProva(conteudo) }, alunos, cederOEventLoop)
+const gerado = await this.#gerador({ titulo: "", turma: prova.turma, dia: DIA_DA_PROVA.format(prova.abreEm), questoes: questoesDaProva(conteudo) }, alunos, cederOEventLoop)
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts › o log da recusa e o da falha
-if (!(erro instanceof DomainException)) this.#logger.error({ evento: 'prova_papel.pdf_falhou', escolaId, aplicacaoId, erro: summarizeError(erro) })
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts › o gerador recebe as questões
-this.#gerador = opcoes.gerador ?? generateCadernosEmPdf
+this.#gerador = generateCadernosEmPdf
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts › depois de um que terminou e de um que falhou
-await tentativa.vagas.release()
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts › a duração e o atraso saem só com
-this.#duracao.record((performance.now() - inicio) / 1_000, { [ROTULO_ESCOLA]: escolaId })
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts › a duração e o atraso saem só com
-this.#atraso.record(gerado.maiorTrechoMs / 1_000, { [ROTULO_ESCOLA]: escolaId })
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts › a duração e o atraso saem só com
-this.#recusas.add(1, { [ROTULO_ESCOLA]: escolaId, motivo: tipo })
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.module.ts
teste: apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts › dois do mesmo usuário
-const pdf = opcoes.pdf ?? {}
+const pdf = {}
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.module.ts
teste: apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts › dois do mesmo usuário
-porUsuario: new SchoolSemaphore(cliente, { prefixo: PREFIXO_VAGAS_DO_PDF_POR_USUARIO, maximo: PDFS_POR_USUARIO, validadeMs: VALIDADE_DA_VAGA_DO_PDF_MS, instancias: opcoes.instancias }),
+porUsuario: new SchoolSemaphore(cliente, { prefixo: PREFIXO_VAGAS_DO_PDF_POR_USUARIO, maximo: PDFS_POR_USUARIO, validadeMs: 1, instancias: opcoes.instancias }),
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.module.ts
teste: apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts › a escola recusa
-porEscola: new SchoolSemaphore(cliente, { prefixo: PREFIXO_VAGAS_DO_PDF_POR_ESCOLA, maximo: PDFS_POR_ESCOLA, validadeMs: VALIDADE_DA_VAGA_DO_PDF_MS, instancias: opcoes.instancias }),
+porEscola: new SchoolSemaphore(cliente, { prefixo: PREFIXO_VAGAS_DO_PDF_POR_ESCOLA, maximo: PDFS_POR_ESCOLA, validadeMs: 1, instancias: opcoes.instancias }),
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.module.ts
teste: apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts › os dois saem, e a duração e o atraso do event loop
-porInstancia: pdf.porInstancia ?? PDFS_POR_INSTANCIA,
+porInstancia: pdf.porInstancia ?? 1,
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.module.ts
teste: apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts › a duração e o atraso saem só com
-medidor: opcoes.medidor ?? globalMeter(),
+medidor: globalMeter(),
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.module.ts
teste: apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts › o log da recusa e o da falha
-logger: opcoes.logger ?? createLogger({ servico: 'api' }),
+logger: createLogger({ servico: 'api' }),
```

```mutacao
arquivo: packages/core/src/error/all-exceptions.filter.ts
teste: apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts › dois do mesmo usuário
-erro: { codigo: erro.codigo, mensagem: MENSAGENS_DE_ERRO[erro.codigo], requisicaoId, ...(erro.motivoDoPdf === undefined ? {} : { motivo: erro.motivoDoPdf }) },
+erro: { codigo: erro.codigo, mensagem: MENSAGENS_DE_ERRO[erro.codigo], requisicaoId },
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.controller.ts
teste: apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts › o download não fica em cache
 @Get('cadernos.pdf')
 @RequirePermissao('atividade_aplicada', 'imprimir')
-@Header('Cache-Control', 'no-store')
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.controller.ts
teste: apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts › o download não fica em cache
-return new StreamableFile(bytes, { type: 'application/pdf', disposition: `attachment; filename="${nome}"`, length: bytes.length })
+return new StreamableFile(bytes, { type: 'application/pdf', disposition: `inline; filename="${nome}"`, length: bytes.length })
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts › a duração também sai quando o gerador falha
 this.#atraso.record(gerado.maiorTrechoMs / 1_000, { [ROTULO_ESCOLA]: escolaId })
+this.#duracao.record((performance.now() - inicio) / 1_000, { [ROTULO_ESCOLA]: escolaId })
 return { nome: nomeDoArquivoDoPdf(`cadernos ${prova.titulo}`), bytes: gerado.pdf }
 } catch (erro) {
 // O erro esperado do domínio (o `404`) segue sem log próprio; o que quebrou o gerador ou a leitura vira uma linha só com os ids, sem nome, código nem professor.
 if (!(erro instanceof DomainException)) this.#logger.error({ evento: 'prova_papel.pdf_falhou', escolaId, aplicacaoId, erro: summarizeError(erro) })
 throw erro
 } finally {
 // A duração primeiro: se a devolução lançar, o erro dela sobe, mas a medida do PDF (inclusive o que falhou) já está registrada.
-this.#duracao.record((performance.now() - inicio) / 1_000, { [ROTULO_ESCOLA]: escolaId })
 await tentativa.vagas.release()
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| tenancy-guardian (1ª) | `alunosParaImprimir` não confere sozinho o vínculo do professor; prendê-lo ali por `#aplicacaoNoAlcance` numa junção com `atividade_aplicada` | `TODO.md`: muda a leitura do repository e o contrato dela (hoje o docblock diz que a aplicação já deve estar no alcance, e o caso "o repository, sozinho" cobre escola e ano); não é barata |
| tenancy-guardian (1ª) | `?alunoId=` fora do formato responde `FOLHA_NAO_E_DESTA_PROVA` antes do alcance; só a nota de que o código não diz nada sobre a aplicação | Sem ação: o próprio revisor diz que não vaza (a resposta é a mesma para qualquer `:id`) |
| conformidade-reviewer (1ª) | O `AVISO_DE_IA_NO_PDF` diz "que o exportou"; no caderno o professor aplicou a prova; texto próprio do caderno | `TODO.md`: o aviso é o do `pdf-do-artefato.ts`, compartilhado com o PDF do artefato e testado lá; texto de tela quem escolhe é quem implementa, em tarefa que toque o aviso |
| conformidade-reviewer (1ª), privacy-guardian (1ª) | Dizer em `docs/lgpd.md` (linha 61) que o download não é "exportação" auditável (regra 20, item 10) | `TODO.md`: `docs/lgpd.md` não é arquivo desta tarefa, e decidir que o download dos cadernos não é exportação é decisão do `privacy-guardian` com o Arquiteto |
| privacy-guardian (1ª) | Auditar a leitura nominal quando a coordenação passar a alcançar esta rota | Tarefa futura: a que abrir o lançamento à mão pela coordenação; hoje a matriz devolve `404` e há teste |
| infra-guardian (1ª) | Cenário k6 "impressão às 7h20" para dimensionar `PDFS_POR_INSTANCIA` e o momento da `api-2` | `TODO.md`: arquivo novo em `infra/k6/`, fora desta tarefa |
| infra-guardian (1ª) | Registrar também a medida com 200 alunos (`MAXIMO_DE_ALUNOS_NO_LOTE`) | `TODO.md`: o item 1 já refaz a medida; o teto de 200 é medida nova, de mais de poucas linhas e de mais tempo de suíte |
| infra-guardian (1ª) | Alerta de p95 de `prova_papel.pdf.duracao` acima de 2 s | `TODO.md`: alerta novo na infra (`infra/`), fora dos arquivos da tarefa |
| revisor-geral (1ª) | Mensagem padrão de `PDF_OCUPADO` ("Tente de novo em um minuto") não bate com o `Retry-After` de 5, 10 ou 15 s e serve mal ao motivo `usuario` | Tarefa 12.0: ela troca o texto pelo `motivo` (divergência 1 deste documento); texto de tela |
| revisor-geral (1ª) | O `cadernos.pdf` sai também para a aplicação já encerrada; registrar na §4 se for intencional | `TODO.md`, para o Arquiteto decidir na §4: é pergunta de desenho, não de código |
| test-engineer (1ª) | A medida [C] é sensível à carga (afirma 2 s e 100 ms em toda esteira) | `TODO.md`: reveja depois do item 1, com a prova de 20 questões; a folga que o revisor mediu era de 13 e 25 vezes |
| test-engineer (1ª) | Teste de dois alunos com o mesmo nome; do aluno transferido depois da prova; do dia da prova no fuso de São Paulo; da rede no caso da coordenação e do aluno; do clique duplo pela HTTP | `TODO.md`: cada um é caso novo com fixture própria, mais que poucas linhas |
| test-engineer (1ª) | Os números da medida diferem entre os documentos (147/160/4 ms e 155/168/5 ms) | Absorvida pelo item 1: a medida é refeita e os três lugares recebem os mesmos números |
| test-engineer (2ª) | O caso antigo "cede entre os alunos, e não só no fim" saiu inteiro: hoje só a contagem n − 1 está provada, e uma mutação que juntasse as cedências no fim do laço passaria; um caso com o `escreverCaderno` espionado fecharia | `TODO.md`: caso novo com espião no gerador, mais que poucas linhas; o próprio revisor diz que "não bloqueia: o caso antigo também não provava a ordem" |
| test-engineer (2ª), revisor-geral (2ª) | A folga da medida [C] caiu (cerca de 4 vezes no prazo de 2 s e 8 vezes no atraso de 100 ms); rever a sensibilidade à carga da esteira | `TODO.md`: já é a linha "A medida [C] é sensível à carga" de "Recomendações sem aplicar", agora com a folga nova |
| tenancy-guardian (2ª) | O `where` de `aplicacaoTravada` (3.0) ficou sem bloco nesta tarefa; conferir se o `3_task.md` ainda tem o dele | Sem ação desta tarefa: o código é da 3.0 e o bloco, se faltar, é do documento dela; o `tenancy-guardian` não a reprovou |
| privacy-guardian (2ª) | O filtro `matricula.length > 3` no teste do log só existe porque a matrícula podia ser curta; checar a `MAT-SINT-4471` sem filtro | Aplicada na rodada 3: a linha é a mesma do item 1, e o filtro `matricula.length > 3` saiu do teste (não vai ao `TODO.md`) |
| infra-guardian (2ª) | `try { record } finally { release }` dentro do `finally` do service, para a vaga da instância (contador do processo, que não vence sozinha) não ficar presa se `#duracao.record` lançasse | `TODO.md`: hoje nenhum dos dois lança (palavras do revisor), e a ordem já foi mudada na rodada 1 |
| revisor-geral (2ª) | O teste do `maiorTrechoMs` depende de exatamente 6 chamadas de `performance.now`; injetar o relógio no gerador | `TODO.md`: muda a assinatura do gerador (contrato), fora do que a tarefa pede |
| revisor-geral (2ª) | O caso "a vaga vence" escreve na chave do Redis com o formato interno do `SchoolSemaphore`; comentário apontando o `school-semaphore.ts`, ou ajudante de teste no core | `TODO.md`: ajudante de teste no `packages/core` é arquivo fora da tarefa |
| revisor-geral (3ª) | O comentário da linha 524 de `cadernos.int.test.ts` é longo e explica uma razão que só importava na rodada anterior; bastaria dizer que a credencial entra antes das requisições para o log ter como levá-la | `TODO.md`: comentário de teste, sem efeito em comportamento; o Implementador pode encurtá-lo se mexer no arquivo de novo |
| test-engineer (3ª) | As duas mutações novas da validade da vaga ficam vermelhas por tempo esgotado do caso (o pedido que devia levar `429` entra no gerador e para atrás da porta), e não na asserção; correr esse pedido contra `porta.esperarEntradas(2)` ou checar `porta.entradas` | `TODO.md`: reescreve dois casos de integração que já provam a regra; o vermelho é correto, só a mensagem é pior |
| test-engineer (3ª) | As pendências de teste da 2ª rodada (a ordem da cedência com espião, a folga da medida [C], o relógio injetado, o ajudante do `SchoolSemaphore`) | Já estão na tabela "Recomendações sem aplicar" do documento, com destino cada uma |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-11-29 15:36:30 | 2026-11-29 15:37:19 | `tenancy-guardian` | 1 | APROVADO | a855547e531953e67 |
| 2026-11-29 15:36:42 | 2026-11-29 15:37:47 | `conformidade-reviewer` | 1 | APROVADO | ab5b792573d2301ef |
| 2026-11-29 15:36:34 | 2026-11-29 15:38:14 | `privacy-guardian` | 1 | APROVADO | af426cfa90841ae44 |
| 2026-11-29 15:36:38 | 2026-11-29 15:38:25 | `infra-guardian` | 1 | APROVADO | abbc34a4293376ce4 |
| 2026-11-29 15:36:50 | 2026-11-29 15:38:53 | `revisor-geral` | 1 | REPROVADO | a2dd637bf4200223f |
| 2026-11-29 15:36:46 | 2026-11-29 15:41:04 | `test-engineer` | 1 | REPROVADO | a8ab546586dc6d31d |
| 2026-11-29 16:41:28 | 2026-11-29 16:42:03 | `tenancy-guardian` | 2 | APROVADO | adf28e700ed898cd4 |
| 2026-11-29 16:41:35 | 2026-11-29 16:42:04 | `privacy-guardian` | 2 | APROVADO | aa8a395fcbf8add31 |
| 2026-11-29 16:41:50 | 2026-11-29 16:42:12 | `conformidade-reviewer` | 2 | APROVADO | a139f8f61a721e612 |
| 2026-11-29 16:41:43 | 2026-11-29 16:42:13 | `infra-guardian` | 2 | APROVADO | aae958a9bccdedec4 |
| 2026-11-29 16:42:08 | 2026-11-29 16:42:46 | `revisor-geral` | 2 | APROVADO | ae0cd7369099240a1 |
| 2026-11-29 16:42:00 | 2026-11-29 16:44:21 | `test-engineer` | 2 | REPROVADO | a5f7475d9adf7d95f |
| 2026-11-29 17:07:20 | 2026-11-29 17:07:47 | `revisor-geral` | 3 | APROVADO | a7fcf0c0bf406dcd9 |
| 2026-11-29 17:07:13 | 2026-11-29 17:09:07 | `test-engineer` | 3 | APROVADO | af333e4ab74422dd8 |
