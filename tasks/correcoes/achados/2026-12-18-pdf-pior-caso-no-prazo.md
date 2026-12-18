# Achados das revisões — `tasks/correcoes/2026-12-18-pdf-pior-caso-no-prazo.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-18 12:00:44 · `tasks/correcoes/2026-12-18-pdf-pior-caso-no-prazo.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum. A correção mexe só em testes e no `TODO.md`. O código de produção (`pdf-do-artefato.ts`, `cadernos-em-pdf.ts`) não mudou, e nenhuma migration, DTO, rota ou repository foi alterado.

Fora da tabela de dados do docs/lgpd.md: nada. A correção não traz campo novo.

Autorização por objeto: ok. Nenhuma rota é nova ou alterada. O `cadernos.int.test.ts` usa o mesmo `baixar(api, c.professora, idDaMedida)` de antes e só troca os tetos.

Logs: limpos. A única saída é a linha `[medida 4.0]` do `cadernos.int.test.ts`, que já existia e não mudou. Ela imprime só as durações e o maior atraso do event loop, sem nome, matrícula, resposta ou nota. O `teto-de-tempo.fixture.ts` e o `teto-de-tempo.test.ts` não escrevem nada no log nem na saída.

Auditoria: não se aplica. A correção não traz leitura por coordenação, exportação, nota, permissão nem aprovação de saída de IA.

Envio externo: nenhum. A referência de tempo é um PDF gerado na memória pelo `pdfkit`, que vai para um `on('data', () => undefined)` e não é gravado nem enviado. A correção não chama provedor de IA.

Seed/fixture: sintético. O texto da referência é fixo e sem pessoa (`'agua e vapor em equilibrio com gelo; '` e `Nivel N`). O `cadernos.int.test.ts` continua com os nomes de teste que já existiam (`NOME_DA_PROFESSORA_DE_TESTE`, `NOME_DO_ALUNO_DE_TESTE`), e a correção não os toca.

Bloqueantes: nenhum.

Recomendações:
- O item novo do `TODO.md` manda medir na VPS a métrica `artefato.pdf.atraso_event_loop`. Quando essa medida for registrada, ela deve continuar só com `escola_id` e números, sem o título da atividade nem o enunciado. Isso não está no diff e é só uma observação para o ensaio de carga.

Pergunta de fechamento: a correção não muda o que o sistema guarda sobre um aluno nem para onde isso vai. O arquivo do titular e a lista de compartilhamento ficam como estavam.

Arquivos auditados:
- apps/api/test/teto-de-tempo.fixture.ts
- apps/api/test/teto-de-tempo.test.ts
- apps/api/src/artefato/pdf-do-artefato.test.ts
- apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts
- TODO.md
- tasks/correcoes/2026-12-18-pdf-pior-caso-no-prazo.md

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-18 12:00:45 · `tasks/correcoes/2026-12-18-pdf-pior-caso-no-prazo.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta tarefa. A correção só mexe em testes e no `TODO.md`. Nenhum arquivo de produção mudou, nada está no stage, e a fixture e o teste novos não tocam em `Nota`, `Correcao` nem em `lancadaPor`. Todos com autor humano? sim, porque nenhum caminho foi criado ou alterado.

Decisão autônoma sobre aluno: ausente.

Aprovação registrada: ok. A tarefa não muda nenhum fluxo de saída de IA. O teste do pior caso das discursivas mudou só nas duas linhas de tempo, que passaram para `2_000 * lentidao` e `100 * lentidao` em `apps/api/src/artefato/pdf-do-artefato.test.ts:489-492`. As outras afirmações do caso continuam iguais.

Supervisão do tutor: ok. O tutor não é tocado.

Autonomia declarada e visível: sim, sem mudança.

Bloqueantes: nenhum.

- **D55:** a fixture `apps/api/test/teto-de-tempo.fixture.ts` desenha tabelas sintéticas direto no `pdfkit`. Não passa pelo gerador, nem por texto de aluno ou chamada de modelo. Nenhum campo, prompt ou tela de nota, conceito ou pré-correção em discursiva ou redação foi criado.
- **Itens 7 a 9:** as medidas novas são de tempo de máquina, não de pessoa. Não há métrica de aluno ou de professor, inferência de comportamento nem indicador de uso.
- **Medida [C]:** em `apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts:796-824`, só o teto de tempo mudou. As afirmações do conteúdo do PDF continuam iguais.

Recomendações (fora da regra 70, para a retro):

- O item novo do `TODO.md`, medir na VPS o maior trecho sem ceder, cobre o que o teste proporcional deixou de provar. Se a medida passar de 100 ms, o PDF vira job, e aí entra a regra 80. Vale para o `infra-guardian`, não para mim.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-18 12:00:58 · `tasks/correcoes/2026-12-18-pdf-pior-caso-no-prazo.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum. A tarefa só muda testes e o TODO. `pdf-do-artefato.ts` e `cadernos-em-pdf.ts` não mudaram, e a fixture nova não é importada por código de produção.
Rate limit: ok. Nada mudou: os três limites do PDF (instância, `rl:pdf:u:{usuarioId}` e `rl:pdf:e:{escolaId}`) continuam como estavam.
Fila e prioridade: ok, não se aplica
Concorrência: protegida, não se aplica
Índice e paginação: ok, não se aplica
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok para esta tarefa. As métricas `artefato.pdf.atraso_event_loop` e `prova_papel.pdf.atraso_event_loop` já existem (`packages/core/src/telemetry/metrics.ts:311,323`) e têm painel.
Bloqueantes: nenhum
Recomendações:
- O teto agora acompanha a velocidade da máquina, então o teste deixou de avisar quando o PDF passa dos 100 ms sem ceder em máquina lenta. Esse é o gatilho de "vira job" em `docs/arquitetura.md:203`. O aviso passa a depender só da medida na VPS, e hoje `atraso_event_loop` tem painel, mas não tem alerta em `infra/grafana/alertas/`. Falta um alerta de p95 de `artefato.pdf.atraso_event_loop` e de `prova_papel.pdf.atraso_event_loop` acima de 100 ms, com parágrafo no `docs/runbook.md`. O item novo do TODO, "Medir o maior trecho sem ceder do PDF na máquina de produção", está sem dono nomeado ("quem fizer o ensaio de carga na VPS"); vale prender esse item ao alerta ou à tarefa de ensaio de carga.
- O runner carregado deu 116 ms, e o maior trecho é sempre o último, o que fecha o arquivo. A medida na VPS pode concluir que é preciso ceder antes do `documento.end()`, em `apps/api/src/artefato/pdf-do-artefato.ts`. Se concluir, isso vira tarefa de código, e o desvio declarado em `docs/arquitetura.md` precisa ser revisto.

Rodei `apps/api/test/teto-de-tempo.test.ts` e `apps/api/src/artefato/pdf-do-artefato.test.ts` nesta máquina: 42 de 42 passaram. Não rodei o `cadernos.int.test.ts`, porque ele precisa da API de integração no ar.

Arquivos auditados:
- apps/api/test/teto-de-tempo.fixture.ts
- apps/api/test/teto-de-tempo.test.ts
- apps/api/src/artefato/pdf-do-artefato.test.ts
- apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts
- TODO.md

## revisor-geral · 1ª rodada · APROVADO · 2026-12-18 12:01:18 · `tasks/correcoes/2026-12-18-pdf-pior-caso-no-prazo.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum

O que conferi:
- O código de produção não mudou. Os 2 s e os 100 ms de `docs/arquitetura.md` (linha 203), da techspec da discursiva-e-redacao (linha 226) e da §7c da prova-no-papel (linha 249) são a régua para decidir se o PDF vira job. A correção não muda essa régua: muda o teste que mede, e deixa a medida na produção registrada no `TODO.md` com dono.
- Na medida [C] do `cadernos.int.test.ts`, a segunda medida de referência só roda depois do `clearInterval(vigia)`, na linha 822. Por isso o trabalho de referência, de uns 100 ms, não entra no `pior`. A API sobe no mesmo processo (`NestFactory` em `test-api.ts`), então usar o relógio de parede na referência e na medida é coerente.
- No `pdf-do-artefato.test.ts`, as duas medidas de referência ficam fora do intervalo em que o `performance.now` está espionado (linhas 482 a 489). Elas usam o mesmo `cpuEmMs` da medida que corrigem.
- A versão do pdfkit em `apps/api/package.json` é a 0.20.2, que tem `documento.table`.
- As mutações cobrem o que importa: tirar a cedência, deixar o gerador mais pesado, tirar o piso de 1 e trocar a menor medida pela maior.

Recomendações:
1. O item do `TODO.md` da discursiva-e-redacao 3.0 (test-engineer, 2ª) mandava, se o caso caísse, "imprimir a medida e deixar o teto para o portão de carga, sem afrouxar o número". A correção fez outra coisa: o teto passa a crescer com a máquina. Isso está escrito no próprio item e no documento da correção, então não foi decidido em silêncio. Mas o que agora vale para todo teste de tempo de PDF, o teto proporcional à máquina e o porquê, só está no TODO e no comentário da fixture. Convém o Arquiteto pôr uma linha na techspec da discursiva-e-redacao (linha 226) e na §7c da prova-no-papel (linha 249). Assim ninguém volta a comparar com 100 ms fixos achando que é a regra.
2. `tasks/correcoes/2026-12-18-pdf-pior-caso-no-prazo.md` diz que na máquina de referência o teste prova "os mesmos 2 s e 100 ms". Mas lá a referência mede de 94 a 113 ms, e o fator pode chegar a cerca de 1,13: o teto fica entre 100 e 113 ms. É uma diferença pequena, só que a frase está errada. Corrija para "os mesmos, ou até ~13% acima".
3. `REFERENCIA_EM_MS = 100`, em `apps/api/test/teto-de-tempo.fixture.ts:12`, foi calibrado em uma máquina só. O comentário da constante devia dizer qual máquina e em que data, como a techspec faz nas medidas dela ("WSL2, 29/11"). Quem recalibrar precisa saber contra o que compara.
4. Na medida [C], a referência em relógio de parede pega a carga de antes e de depois dos dois PDFs, mas não a do meio. Se a carga subir só enquanto os PDFs são gerados, o fator fica baixo e o caso pode cair de novo. Não é defeito desta correção. Se ele voltar a cair na esteira, o próximo passo é registrar a medida (o `process.stdout.write` já está ali), não subir mais o fator.

## test-engineer · 1ª rodada · APROVADO · 2026-12-18 12:01:51 · `tasks/correcoes/2026-12-18-pdf-pior-caso-no-prazo.md`

VEREDITO: APROVADO

Cenários exigidos:
- O pior caso das discursivas passa na máquina de referência com os mesmos 2 s e 100 ms de antes, e passa num runner mais lento com um teto que cresce na mesma proporção.
- A geração que deixa de ceder o event loop continua vermelha com o teto novo, no artefato e nos cadernos.
- A geração que fica mais pesada continua vermelha com o teto novo, no artefato e nos cadernos.
- O fator nunca fica abaixo de 1, então máquina rápida não aperta o teto.
- Um soluço numa das duas medidas de referência não sobe o teto (vale a menor).
- A referência é medida no mesmo relógio da medida que ela corrige: CPU no artefato, relógio de parede nos cadernos.
- Isolamento, permissão, concorrência e IA não se aplicam. A correção só mexe em teste, e nenhum código de produção mudou: o `git diff` só toca teste, fixture, `TODO.md` e o documento.

Cobertos:
- O pior caso aceito em `apps/api/src/artefato/pdf-do-artefato.test.ts:482-492` afirma `2_000 * lentidao` e `100 * lentidao`, medidos em CPU. Os blocos de mutação 1 e 2 cobrem o caso sem ceder e o caso mais pesado.
- A medida [C] em `apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts:797,822-824` mede em relógio de parede. As duas medidas de referência ficam fora da janela do vigia, então o trabalho de referência não entra no "pior". Os blocos 3 e 4 cobrem.
- O piso de 1, a proporção, a menor das duas medidas e o relógio do chamador estão em `apps/api/test/teto-de-tempo.test.ts`. Os blocos 5 e 6 provam as duas cláusulas do `lentidaoDaMaquina`. O arquivo entra na suíte de unidade (`**/*.test.{ts,tsx}`).
- O `--faltando` dá 0 linhas e os seis blocos batem com o `git diff`.
- Rodei aqui:
  - `teto-de-tempo.test.ts` e `pdf-do-artefato.test.ts`: 42 de 42 verdes.
  - Caso [C] do `cadernos.int.test.ts`: verde, com 494 e 507 ms e atraso de 15 ms.
- Não há `.skip`, teste comentado nem mock que esconda a regra. O `vi.spyOn(performance, 'now')` já existia e é restaurado antes da segunda medida de referência.

Bloqueantes: nenhum

Recomendações:
1. **Os blocos 2 e 4 dependem da máquina.** Os dois usam espera ativa fixa de 3.000 ms contra um teto de `2_000 * lentidao`. Numa máquina com fator acima de 1,5 no bloco 2, ou de cerca de 3 no bloco 4 (dois PDFs em série), a mutação fica verde. O portão provou os blocos na máquina local. Uma mutação que multiplique o trabalho (por exemplo, desenhar duas vezes) escalaria com a máquina, como a regra.
2. **O fator não é impresso, e nos cadernos ele seria útil.** Nenhum dos dois testes imprime o `lentidao`, e o `pdf-do-artefato.test.ts` também não imprime o `maiorTrechoMs`. O gatilho antigo do `TODO.md` pedia para imprimir a medida. Uma linha `[medida]` com o fator e o maior trecho deixaria na esteira o número que o item novo do `TODO.md` (medir na VPS) vai querer comparar.
3. **O nome do teste promete mais do que ele prova.** O caso "a medida é a da segunda corrida" de `apps/api/test/teto-de-tempo.test.ts:18` só prova que a medida usa o relógio de quem chamou. Se a linha de aquecimento (`teto-de-tempo.fixture.ts:26`) for apagada, ele continua verde, porque o relógio é chamado duas vezes do mesmo jeito. Ou renomear, ou espionar o desenho para provar que ele roda antes do `inicio`.
4. **Um item do `TODO.md` vencia nesta tarefa e ficou para trás.** O item "Na atividade de 20 objetivas, o teste descarta o `maiorTrechoMs`" (`TODO.md`, perto da linha 5615) tinha como dono "na próxima tarefa que tocar `pdf-do-artefato.test.ts`", e esta tarefa tocou o arquivo. Ou fazer agora (afirmando `maiorTrechoMs < 100 * lentidao` no caso de 20 objetivas), ou registrar no documento, em "Fora desta correção", por que fica para depois.
5. **O caso de 20 questões ainda usa o teto fixo.** Ele segue com `toBeLessThan(2_000)` fixo e em CPU (`pdf-do-artefato.test.ts:97`). Passou sob `--max-opt=0`, mas, se cair num runner lento, vai precisar do mesmo fator. Vale pôr junto com o item 4.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-18 12:13:45 · `tasks/correcoes/2026-12-18-pdf-pior-caso-no-prazo.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum

As recomendações da minha 1ª rodada foram tratadas:
- **Frase sobre a máquina de referência:** corrigida no documento, que agora diz "até cerca de 20% acima". Bate com os 94 a 119 ms anotados no comentário de `REFERENCIA_EM_MS`.
- **Máquina e data no comentário da constante:** registradas em `apps/api/test/teto-de-tempo.fixture.ts:11-14`.
- **Linha nas Tech Specs:** virou item no `TODO.md`, com o Arquiteto como dono.
- **Carga no meio da medida [C]:** a recusa tem motivo escrito, e a medida [C] agora imprime o fator.

O que mudou desta rodada para a anterior não muda o código de produção (`pdf-do-artefato.ts` e `cadernos-em-pdf.ts` estão iguais). O caso de 20 questões passou a usar o mesmo relógio de CPU e o mesmo teto proporcional do pior caso. As duas mutações novas desse caso conferem com `pdf-do-artefato.ts:388-390`: o `closeTrecho()` roda depois do `documento.end()`, então os 600 ms de espera entram no `maiorTrechoMs` e só o teto de 100 ms cai. A mutação que tira o aquecimento em `teto-de-tempo.fixture.ts` muda a sequência para `[0, 1]`, e a afirmação `toEqual([1, 2])` cai. Os dois itens do `TODO.md` que venciam nesta tarefa foram fechados com a data e o que foi feito.

Recomendações:
1. Em `apps/api/test/teto-de-tempo.test.ts:27`, o `fechados.mockRestore()` não está num `finally`. Se o `medirReferencia` lançar erro, o espião em `PDFDocument.prototype.end` fica ligado para os outros casos do arquivo. Convém usar `.finally(() => fechados.mockRestore())`, como o `pdf-do-artefato.test.ts` faz com o `relogio`.
2. No item novo do `TODO.md` (dono Arquiteto), o trecho "§7c da Tech Spec da prova-no-papel (`apps/api/test/teto-de-tempo.fixture.ts`)" cita entre parênteses o arquivo da fixture onde devia estar o caminho da Tech Spec. Isso confunde quem for fazer o item. Trocar pelo caminho da `techspec.md` da prova-no-papel.
3. O nome do caso "a atividade de 20 questões sai bem abaixo de dois segundos" (`apps/api/src/artefato/pdf-do-artefato.test.ts:91`) promete 2 s fixos, mas o teto agora cresce com a máquina. Uma menção a "na máquina de referência" alinharia o nome com o que o caso afirma.

## test-engineer · 2ª rodada · APROVADO · 2026-12-18 12:13:56 · `tasks/correcoes/2026-12-18-pdf-pior-caso-no-prazo.md`

VEREDITO: APROVADO

**Cenários exigidos:**
- **O que mudou desde a 1ª rodada:**
  - O caso de 20 objetivas passa a usar o teto proporcional à máquina, no total e no maior trecho sem ceder.
  - O teste "a medida é a da segunda corrida" agora prova que a corrida de aquecimento acontece antes da primeira leitura do relógio.
  - O fator da máquina passa a ser impresso no pior caso e na medida [C].
- **Minhas recomendações da 1ª rodada:**
  - Itens 2, 3, 4 e 5: aplicados.
  - Item 1: recusado com motivo escrito. A espera fixa de 3 s nos blocos 2 e 4 não acompanha a velocidade da máquina. A recusa diz que a alternativa (desenhar duas vezes) não passaria dos 2 s vezes o fator, e que uma mutação que ficar verde derruba o portão à vista. O motivo é aceitável, e o ponto não é bloqueante.
- Isolamento, permissão, concorrência e IA não se aplicam. O código de produção não mudou: `git diff --stat HEAD` só mostra testes, `TODO.md` e o índice. A fixture e o teste da fixture ainda não estão no git.

**Cobertos:**
- **Caso de 20 objetivas** (`apps/api/src/artefato/pdf-do-artefato.test.ts:94-103`):
  - O espião em `performance.now` é desfeito no `.finally`, antes da segunda medida de referência.
  - O teste afirma `2_000 * lentidao` e `100 * lentidao`.
  - Conferi no `pdf-do-artefato.ts`, linhas 349-390: objetiva não passa por `escreverDiscursivas`, que é onde se cede. O `closeTrecho()` roda depois do `documento.end()`. Por isso a espera de 600 ms que o bloco 8 põe antes do `end()` cai no único trecho, e esse trecho é o `maiorTrechoMs`.
  - Com isso, o bloco 8 fica vermelho pela cláusula certa: 600 ms está abaixo dos 2 s, então só a afirmação `toBeLessThan(100 * lentidao)` falha.
  - O bloco 7 fica vermelho no total.
- **Aquecimento** (`apps/api/test/teto-de-tempo.test.ts:19-31`):
  - O espião em `PDFDocument.prototype.end` conta quantos desenhos aconteceram em cada leitura do relógio, e o teste espera `[1, 2]`.
  - Sem a linha de aquecimento (bloco 9), a contagem vira `[0, 1]`: o teste fica vermelho pela asserção, não por erro de carga.
  - Isso fecha a minha recomendação 3 da 1ª rodada.
- **Mutações:** `--faltando` dá 0 linhas e o documento tem 9 blocos. Os três blocos novos citam testes que existem, pelo prefixo do nome.
- **Rodei aqui:** `teto-de-tempo.test.ts` e `pdf-do-artefato.test.ts`, da raiz, deram 42 de 42 verdes. A linha impressa foi `[medida] pior caso das discursivas: 300 ms, maior trecho sem ceder 34 ms, fator da máquina 1.01`. Não rodei o `cadernos.int.test.ts` nesta rodada: ali só mudou a posição do `process.stdout.write`, que agora vem depois do cálculo do fator e leva o fator.
- Não há `.skip`, teste comentado nem mock que esconda a regra. O espião em `end` só observa: não troca a implementação.

**Bloqueantes:** nenhum

**Recomendações:**
1. Em `apps/api/test/teto-de-tempo.test.ts:27`, o `fechados.mockRestore()` não está num `finally`. Se `medirReferencia` lançar erro, o espião em `PDFDocument.prototype.end` continua ativo nos casos seguintes do mesmo arquivo. Vale o mesmo `.finally` que o caso de 20 questões já usa.
2. O bloco 7 repete o problema que recusaram no item 1 da 1ª rodada: espera fixa de 3 s contra `2_000 * lentidao`. A recusa está registrada e o motivo vale para os dois casos. Fica anotado para a retro: a cobertura da mutação depende do fator da máquina em que o portão roda.
