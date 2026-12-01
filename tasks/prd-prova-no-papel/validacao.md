# Validação — prova-no-papel (F6b)

## Rodada 1 — 30/11/2026

**Escopo:** funcionalidade completa
**Commit validado:** `53f0c68f`
**Veredito: REPROVADA**

Dois motivos, os dois com caminho curto (seção 5): o RF10 está **PARCIAL** (o tempo por folha foi medido em
Chromium headless com CPU emulada, nunca em aparelho, e o PRD não foi emendado como o RF8 foi), e um teste rodado
como evidência ficou **vermelho** duas vezes, isolado (`apps/worker/test/encerrar-provas.int.test.ts:1059`, o
EXPLAIN da rotina das provas vencidas), por depender do que outras suítes deixam no banco acumulado. Os outros 17 RF
estão atendidos, com código, teste efetivo e tela vista.

Fotos lidas: `.processo/vitrine/validador-f6b/` (fora do git), 118 PNG da página inteira, uma por caso de e2e, a
1366 × 768 (`-chromebook`) e a 360 px (`-celular`). A vitrine não tem prova no papel aplicada (`estado.md`, "Para o
Validador"), por isso as fotos saíram dos specs de e2e da funcionalidade, com uma config de Playwright fora do
repositório (a do projeto mais `screenshot: { mode: 'on', fullPage: true }`). Os nomes abaixo são os desses arquivos.

### 1. RF a RF

| RF | Situação | Código | Teste | Observação |
|---|---|---|---|---|
| RF1 | ATENDIDO | `apps/api/src/atividade/atividade-aplicada/atividade-aplicada.service.ts` (aplicar no papel), `apps/api/src/atividade/prova-no-papel/distribuicao.ts` | `aplicar-no-papel.int.test.ts:138` (3 versões, uma folha por aluno ativo, ficam de fora o que saiu e o pendente), `:191`, `:205` (sorteio equilibrado), `:216`, `:280`; `packages/core/src/db/schema/prova-no-papel.int.test.ts:226,240`; `distribuicao.test.ts`; `e2e/professor-prova-no-papel.spec.ts` | Foto: `professor-prova-no-papel-a-e-nenhum-texto-fala-em-nota-chromebook.png` (diálogo com "No papel", texto da prova no papel, sem nota) |
| RF2 | ATENDIDO | `prova-no-papel.service.ts:234` (`cadernos`), `cadernos-em-pdf.ts` | `cadernos.int.test.ts:175` (sem explicação, "gabarito" nem "versão" no texto do PDF), `:186`, `:207` (ordem alfabética), `:214`, `:237`; `cadernos-em-pdf.test.ts` | O PDF não é tela; conferido pelo texto extraído no teste |
| RF3 | ATENDIDO | `cadernos-em-pdf.ts`, `codigo-da-folha.ts` | `cadernos.int.test.ts:296` (o QR decodificado pelo `jsqr` é o código da folha ativa, e só ele); `aplicar-no-papel.int.test.ts:223` (código não derivado de aluno e versão); `codigo-da-folha.test.ts` | |
| RF4 | ATENDIDO | `prova-no-papel.service.ts:93` (`reimprimir`) | `folhas.int.test.ts:267,288,298`; `prova-no-papel-isolamento.int.test.ts:213`; `leituras.int.test.ts:572` (o código antigo espera e é `404`); `cadernos.int.test.ts:271` | Foto: `professor-painel-no-papel--lavra-de-nota-nem-de-versão-chromebook.png` ("Imprimir cadernos", "0 lidas · 2 faltam") |
| RF5 | ATENDIDO | `apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx`, `leitura-de-folhas.ts` | `e2e/professor-leitura-de-folhas.spec.ts` ("…lê Lida, nome e um PUT"); `leitura-de-folhas.test.ts` | Fotos: `professor-conferencia-a-co-da-sobe-com-conferida-true--chromebook.png` ("Lida: Ana Souza"), as de `professor-leitura-de-folha-*` |
| RF6 | ATENDIDO | `packages/shared/src/atividade/prova-no-papel.ts` (esquemas `strict`), `leitor/leitor.ts:113` (sem rede, sem guardar imagem) | `leituras.int.test.ts:200` (corpo fora do contrato é `400`); `e2e/professor-leitura-de-folhas.spec.ts` ("…nada do navegador guarda a prova": armazenamento vazio, corpo do `PUT` só com código e marcas) | |
| RF7 | ATENDIDO | `folhas.repository.ts:89` (`#aplicacaoNoAlcance`) e a busca da folha pelo código **e** pela aplicação | `leituras.int.test.ts:360` (as cinco recusas com o corpo inteiro igual ao do inexistente, nada gravado), `:396`, `:459`; `prova-no-papel-isolamento.int.test.ts:255,284` | Mutação 2. Foto: `professor-leitura-de-folha-antigo-já-não-é-desta-prova-celular.png` ("Foto 1: Esta folha não é desta prova.") |
| RF8 | ATENDIDO | `leitor/bolinhas.ts:25-27` (`decidirQuestao`: dúvida vai à conferência), `leitor/constantes.ts:11,18` (3072 px, vazia até 0,15) | `leitor/conjunto-gerado.test.ts:55` (nenhuma letra errada sem conferência nas 200), `:69`, `:86` (≥ 90% das boas sem conferência); `leitor/folhas-reais.test.ts` (18 fotos reais a 3072: 0 errada, 7 das 14 boas, a taxa declarada no RF8 emendado) | Mutação 1. Fotos: `professor-conferencia-a-co-a-coluna-sem-violação-séria-{chromebook,celular}.png` (recorte da linha, A–D, "Em branco", "Anulada (conta como erro)") |
| RF9 | ATENDIDO | `leitor/leitor.ts` (homografia pelas marcas; "A folha inteira na foto", "Mais luz") | `leitor/leitor.test.ts:47` (15°), `:52` (perspectiva), `:57` (sombra), `:61`; `leitor/conjunto-gerado-com-fundo.test.ts:76`; `leitura-de-folhas.test.ts:338,392` (o texto da falha e o lançamento oferecido) | A falha do leitor é estado de erro: conferida pelo código e pelo teste de componente, sem foto (o e2e não a alcança) |
| RF10 | **PARCIAL** | `leitor/leitor-folha.worker.ts`, `leitor/constantes.ts:11` | Nenhum teste no repositório; a medida está em `19_task.md`, "Medidas da 19.4" | Medido só em Chromium headless, com o worker rodado na thread da página para a CPU emulada valer: ×4 (o "Chromebook de entrada do projeto") pior leitura 2,08 s foto e 2,2 s câmera, abaixo de 4 s; ×2 ("celular intermediário, aproximado", fator não definido no projeto) 1,12 s, abaixo de 2 s. **"Nenhuma medida foi feita em aparelho"** (19_task.md). O critério do PRD diz "num celular intermediário" e "no Chromebook de referência"; o RF8 foi emendado para dizer "não em aparelho", o RF10 não. Ver crítico C1 |
| RF11 | ATENDIDO | `prova-no-papel.service.ts:132` (`readFolha`), `respostas-do-papel.repository.ts` | `leituras.int.test.ts:236` (mesmo `PUT` duas vezes, uma tentativa), `:271` (`409` com as marcas gravadas), `:289`, `:527`, `:551` | Fotos: `professor-conferencia-as-d--44-px-e-a-página-sem-rolar-{chromebook,celular}.png` ("Duas leituras", anterior × nova, "Ficar com a anterior" / "Usar a nova") |
| RF12 | ATENDIDO | `prova-no-papel.service.ts:168` (`lancar`), `:181` (`desfazer`) | `lancamento.int.test.ts:163,180` (lançar = ler), `:337`, `:363` (desfazer auditado, sem as letras), `:394` (folhas trocadas entre colegas); `encerrar-no-papel.int.test.ts:285`; `e2e/professor-lancar-a-mao.spec.ts` | Foto: `professor-lancar-a-mao-lan-lado-360-px-folha-de-baixo--celular.png` |
| RF13 | ATENDIDO | `fila-de-envio.ts`, `LeituraDeFolhas.tsx:558-573` (aviso ao sair com pendência) | `fila-de-envio.test.ts:113` (503 recua e reenvia com o mesmo código), `:128`, `:137`, `:142`, `:194`; `e2e/professor-leitura-de-folhas.spec.ts:180` (quem sai com "Não enviada" não manda nada depois) | O diálogo "Terminar a leitura?" não ficou em foto (a do fim do caso pegou a página já saindo); conferido pelo e2e e por `LeituraDeFolhas.test.tsx` |
| RF14 | ATENDIDO | `painel-no-papel.ts:52`, `leitura-de-folhas.ts:58` | `folhas.int.test.ts:134` (as contagens batem com o SQL), `:154` (a folha substituída conta uma vez) | Fotos: `professor-painel-no-papel--lavra-de-nota-nem-de-versão-chromebook.png`, `professor-painel-no-papel---só-nenhuma-palavra-de-nota-celular.png`. Menor M3 (plural) |
| RF15 | ATENDIDO | `packages/core/src/atividade/encerramento.ts`, `packages/core/drizzle/0070_prova_no_papel.sql` (marca `educa.encerra_papel`) | `encerrar-no-papel.int.test.ts:198` (só quem tem tentativa), `:222`, `:242` (sem correção antes do encerrar, D33), `:267` (a mesma resposta lógica em duas versões, os mesmos acertos), `:302`, `:605`, `:627`; `e2e/prova-no-papel-ponta-a-ponta.spec.ts` (passos 4 e 5) | Fotos: `professor-painel-no-papel---só-nenhuma-palavra-de-nota-celular.png` ("Correção para revisar"), `professor-painel-no-papel--a-no-papel-não-fala-em-nota-chromebook.png` (lote, por questão com "Anuladas") |
| RF16 | ATENDIDO | `correcao.service.ts` (origem por aluno) | `encerrar-no-papel.int.test.ts:355` (origem na numeração original), `:368`, `:398` (o registro guarda as três contagens, diferentes entre si) | Foto: `professor-painel-no-papel--janela-1366-×-768-e-360-px--celular.png` ("Como entrou: lida" por aluno) |
| RF17 | ATENDIDO | `minha-atividade.service.ts:208`, `apps/web/src/areas/aluno/prova-no-papel/ProvaNoPapel.tsx` | `prova-no-papel-aluno.int.test.ts:198,211,257,274` (antes da aprovação, como o inexistente), `:292,302,315` (depois, sem versão nem origem); `e2e/aluno-prova-no-papel.spec.ts` | Mutação 3. Fotos: `aluno-prova-no-papel-a-pro--já-lida-nenhum-comecar-sai-celular.png` (antes), `prova-no-papel-ponta-a-pon-hoje-sem-Começar-e-sem-nota-chromebook.png` (depois, com o selo da aprovação) |
| RF18 | ATENDIDO | `segunda-chamada.service.ts` | `segunda-chamada-no-papel.int.test.ts:146` (só quem não tem tentativa), `:160`, `:179`, `:198`, `:213`, `:223`, `:252`, `:272-301` | Foto: `professor-painel-no-papel---só-nenhuma-palavra-de-nota-celular.png` ("Segunda chamada" no painel encerrado) |

Provas de mutação (cada arquivo restaurado com `git checkout -- <arquivo>`; árvore limpa ao fim):

| RF | Cláusula removida | Teste que ficou vermelho |
|---|---|---|
| RF8 | `bolinhas.ts:27`, `if (classes.includes('duvida')) return { resultado: 'conferencia' }` | `leitor/conjunto-gerado.test.ts` e `leitor/folhas-reais.test.ts` (letra errada sem conferência) |
| RF7 (regra 10) | em `folhas.repository.ts`, o termo `eq(folhaResposta.atividadeAplicadaId, aplicacaoId)` da busca da folha pelo código | `leituras.int.test.ts:360` e `:396`, e o caso dos repositories sozinhos de `prova-no-papel-isolamento.int.test.ts` (3 vermelhos) |
| RF17 (regra 70) | em `minha-atividade.service.ts:208`, o `\|\| (prova.modo === 'papel_foto' && !(await atividades.hasDiagnostico(id)))` | `prova-no-papel-aluno.int.test.ts` (o aluno lido alcança a prova antes da aprovação) |

### 2. Regras de negócio, casos de borda e critério de pronto

| Item | Situação | Evidência |
|---|---|---|
| Regra 10: escola, ano em curso, vínculo e disciplina no repository | cumprida | `folhas.repository.ts:89`; `prova-no-papel-isolamento.int.test.ts:93-284`; `encerrar-no-papel.int.test.ts:643,663,675`; mutação 2 |
| Regra 10, item 6: um `404` só | cumprida | `leituras.int.test.ts:360` (corpo inteiro igual ao inexistente); `prova-no-papel-isolamento.int.test.ts:151,158` |
| Regra 20: imagem não sai do aparelho; log só com id | cumprida | RF6; `leituras.int.test.ts:502` (log sem nome, código nem marcas); `apps/api/test/arquivo-do-titular.int.test.ts`; `apps/worker/test/expurgo-da-escola.int.test.ts` |
| Regra 20, item 10: troca e desfazer auditados, sem letras | cumprida | `leituras.int.test.ts:289`; `lancamento.int.test.ts:303,363,374` |
| Regra 70: nota só com aprovação; sem modelo no caminho | cumprida | `encerrar-no-papel.int.test.ts:242,253`; RF17; `grep` do módulo sem `LLMProvider` |
| D70: o lote do papel não traz "Saiu da aba" | cumprida | `encerrar-no-papel.int.test.ts:474` |
| Regra 80: limites do PDF por instância, usuário e escola | cumprida | `cadernos.int.test.ts:309,328,347` |
| Regra 80: concorrência leitura × reimpressão × encerrar | cumprida | `leituras.int.test.ts:527-596`; `encerrar-no-papel.int.test.ts:555-627`; `lancamento.int.test.ts:536,555` |
| Borda: duas "Ana Souza" na turma | coberta | `folhas.int.test.ts:194`; `leituras.int.test.ts:215` |
| Borda: aluno transferido depois da prova; saiu antes do dia | coberta | `leituras.int.test.ts:406,428`; `lancamento.int.test.ts:470-489` |
| Borda: turma sem aluno ativo | coberta | `aplicar-no-papel.int.test.ts:231` |
| Borda: feriado (mudar o dia antes da leitura) | coberta | `aplicar-no-papel.int.test.ts:335` |
| Borda: virada do ano com a prova aberta | coberta | `leituras.int.test.ts:459` |
| Borda: aluno que entrou depois, sem folha | coberta | `folhas.int.test.ts:96`; `lancamento.int.test.ts:425,435`; RF18 |
| Borda: prova com menos questões que a folha | coberta | `leituras.int.test.ts:193`; `lancamento.int.test.ts:200` |
| Borda: Tutor trava só no dia e horário da prova | coberta | `apps/api/src/tutor/tutor-trava-da-prova.int.test.ts` |
| Pronto: aplicar com 1 a 4 versões por sorteio equilibrado | cumprido | RF1 |
| Pronto: PDF sem gabarito, explicação nem versão; QR só com o código | cumprido | RF2, RF3 |
| Pronto: reimpressão troca o código | cumprido | RF4 |
| Pronto: leitura no navegador, imagem não sai | cumprido | RF6 |
| Pronto: nenhuma duvidosa sem conferência; 90% no gerado; 7 das 14 no real | cumprido | RF8 |
| Pronto: uma folha em até 2 s no celular e 4 s no Chromebook | **faltando** | RF10 PARCIAL: medida só emulada, nunca em aparelho |
| Pronto: folha de fora com uma resposta só; ler de novo não duplica | cumprido | RF7, RF11 |
| Pronto: lançar = ler; desfazer auditado | cumprido | RF12 |
| Pronto: encerrar pela versão de cada aluno, lote com as três contagens | cumprido | RF15, RF16 |
| Pronto: aluno nada antes, depois sem versão nem origem | cumprido | RF17 |
| Pronto: segunda chamada só para quem ficou sem folha | cumprido | RF18 |
| Pronto: a rotina das vencidas não toca o papel | cumprido | `apps/worker/test/encerrar-provas.int.test.ts:700-763`; `provas-vencidas.repository.ts` filtra `online_objetiva` |
| Pronto: nenhum campo guarda nota nem devolutiva de IA | cumprido | §8 da Tech Spec; não há modelo no caminho |
| Pronto: roteiro da demonstração conferido na 11.0 e na 18.0 | cumprido | `11_task.md` 11.3, `18_task.md` 18.3 (não rerodado aqui) |
| Roadmap "Pronto quando" (QR sem gabarito, imagem não sai, duvidosa na conferência, nenhum campo de IA) | cumprido | RF3, RF6, RF8, regra 70 acima |

### 3. Portão

| Portão | Resultado |
|---|---|
| `npm ci` | precisou: o `node_modules` era anterior ao `package-lock.json` (exit 0) |
| `npm run typecheck` / `npm run lint` | não rodados: escopo de funcionalidade completa, ficam com a esteira |
| Testes de unidade da funcionalidade (evidência dos RF) | ✅ 76 arquivos verdes (leitor, fila de envio, leitura, painel, PDF, código, distribuição, marcas) |
| Testes de integração da funcionalidade | ✅ 120/120 nos arquivos do módulo; ❌ **1 vermelho em 298** no conjunto ampliado: `apps/worker/test/encerrar-provas.int.test.ts:1059` ("…descem pelo índice da prova aberta, sem varrer as encerradas"), `expected 54 to be less than or equal to 1`, na suíte e de novo isolado; verde à noite, isolado, depois que a rotina do worker do ambiente de e2e encerrou as provas vencidas de 28/11 (crítico C2) |
| e2e da funcionalidade | ✅ 40/40, e de novo 90/90 e 28/28 nas rodadas das fotos (`professor-prova-no-papel`, `professor-painel-no-papel`, `professor-lancar-a-mao`, `professor-conferencia`, `prova-no-papel-ponta-a-ponta`, `professor-leitura-de-folhas`, `aluno-prova-no-papel`) |
| Esteira do GitHub | esteira: conferida no fechamento (D79): não entra no veredito |
| Revisões com veto registradas e aprovadas | ✅ nas 19 tarefas, a última rodada de cada revisor com veto é APROVADO; `revisao-spec.md` APROVADA (rodada 7) |

### 4. Achados

**Críticos**

- **C1.** `tasks/prd-prova-no-papel/prd.md:62` (RF10) contra `19_task.md`, "Medidas da 19.4": o critério pede a folha
  lida em até 2 s "num celular intermediário" e em até 4 s "no Chromebook de referência", e a única medida é em
  Chromium headless, com a CPU emulada e o worker rodado na thread da página (o Chrome não limita CPU de worker). O
  fator do "celular intermediário" nem existe no projeto (×2 é aproximação declarada). O RF8 foi emendado em 30/11
  para dizer que a taxa é a medida e "não em aparelho"; o RF10 não teve a mesma emenda, e a `techspec.md:178` ainda
  diz que a 19.4 "mede no celular intermediário […] e no Chromebook de referência". **Correção:** uma das duas: (a)
  medir as 18 fotos num celular intermediário e no Chromebook de referência de verdade e registrar a tabela; ou (b)
  decisão do Joaquim (`registrar-decisao` ou emenda do PRD pelo Arquiteto) dizendo que o RF10 vale como medido em
  emulação até o piloto, com a medida no aparelho no `TODO.md` (o `estado.md` já prevê levá-la para lá no fechamento),
  e o mesmo ajuste na `techspec.md:178`.
- **C2.** `apps/worker/test/encerrar-provas.int.test.ts:1059-1068`: `removidasNoFiltro(…) <= 1` depende de nenhuma
  outra suíte ter deixado prova aberta e vencida no banco de integração. Hoje havia 54, online, de 28/11, de fora da
  funcionalidade; o caso caiu com `expected 54 to be less than or equal to 1`, na suíte e isolado, e só ficou verde
  depois que a rotina do worker de pé no ambiente de e2e as encerrou (uma delas com `encerrada_em` 30/11 19:52). O
  próprio teste avisa disso no comentário de `:1053-1055`. A regra 40 pede o teste verde no banco novo e no acumulado,
  e este arquivo foi mexido duas vezes nesta spec (`3cf62a54`, `941e79b6`). **Correção:** fazer a asserção
  independente do resto do banco, contando só as linhas que o próprio bloco semeou (por exemplo, restringir a conta
  a `escola_id` da escola A, ou comparar o plano com e sem as 5.000 encerradas) e, se a intenção é provar que as
  encerradas não são varridas, afirmar isso diretamente (as removidas no filtro não crescem com as `SEMEADAS`).

**Maiores**

- Nenhum além dos críticos.

**Menores** (dono: Orquestrador, para o `TODO.md` no fechamento)

- **M1.** `tasks/prd-prova-no-papel/tasks.md:149-151,161`: na tabela "Subagentes por tarefa", as linhas 2.0, 3.0,
  4.0 e 14.0 trazem dependências no lugar dos revisores (`| 2.0 | 1.0 | — |`). Os revisores certos rodaram (seção
  "Revisões" de cada `N_task.md`), mas a tabela não serve de conferência. Correção: refazer as quatro linhas.
- **M2.** `tasks/prd-prova-no-papel/techspec.md:4`: "**Status:** rascunho (rodada 7 da revisão)", com a revisão da
  spec aprovada e as 19 tarefas feitas. Correção: o Arquiteto marca a versão final no fechamento.
- **M3.** `apps/web/src/areas/professor/prova-no-papel/painel-no-papel.ts:52` e `leitura-de-folhas.ts:58`: "1 lidas
  · 1 faltam" sem concordância (fotos `professor-painel-no-papel---só-nenhuma-palavra-de-nota-celular.png`,
  `professor-conferencia-a-co-da-sobe-com-conferida-true--chromebook.png`). Correção: singular para 1 ("1 lida · 1
  falta"), com o teste das contagens cobrindo o 1.
- **M4.** O rótulo "Anulada (conta como erro)" repetido em três lugares: já está no `TODO.md:4983`, sem mudança.
- **M5.** `TODO.md:4985` (anotação "leitura da Ana"): conferida aqui. O caso `e2e/aluno-prova-no-papel.spec.ts:198`
  passou nos dois projetos e a anotação registrou "entregue à página depois de a Bia estar na tela" nos dois, que é a
  ordem que o caso quer provar. A linha pode fechar.
- **M6.** O "Voltar" sem histórico da leitura vai a `/turmas`, a área do professor
  (`LeituraDeFolhas.tsx:569-570,616`; `LeituraDeFolhas.test.tsx:586,663`): conferido, como o `estado.md` pediu. Sem
  ação.

**Positivos**

- Mutação de isolamento pegou três testes de uma vez, um deles nos repositories sozinhos: o desenho "repository que se
  prova sem o service" vale repetir.
- O RF8 emendado com a taxa medida, o lugar da medida e o "não é promessa comercial" (D61) é o jeito de declarar
  limite de leitor sem prometer o que não se mediu.
- `leituras.int.test.ts:360`: as cinco recusas do RF7 comparadas pelo corpo inteiro, não só pelo status.

### 5. Conclusão

REPROVADA por dois críticos, nenhum deles defeito de comportamento do produto: o que a funcionalidade faz bate com o
PRD em 17 dos 18 RF, com teste que pega a remoção da regra (três mutações, três vermelhos) e com as telas vistas a 1366
e a 360 px sem defeito da lista do `frontend-reviewer` (só o plural, M3).

O caminho até APROVADA:

1. Uma correção (`corrigir`) do `encerrar-provas.int.test.ts:1059`, com a asserção presa ao que o bloco semeia, e
   prova de que fica verde com provas abertas e vencidas de outra escola no banco (C2).
2. O RF10 resolvido por medida em aparelho ou por decisão do Joaquim emendando o critério, como foi feito no RF8, com a
   `techspec.md:178` acompanhando (C1).

Feitos os dois, a revalidação é curta: o RF10 e o teste do C2.

### 6. Pendências herdadas

- Medida de tempo e memória do leitor a 3072 px no Chromebook de referência e num celular de entrada, e a redução de
  memória do worker (303 a 328 MB com a foto inteira): `TODO.md`, pelo Orquestrador no fechamento (já previsto no
  `estado.md`); se a decisão do C1 for a (b), é aqui que a medida do RF10 mora.
- Separar rasura em X de rabisco cheio pela forma, quando houver foto real de rasura (pode levar o RF8 a 13/14 no
  real): `TODO.md`, no fechamento.
- As linhas do `TODO.md` triadas em 30/11 (15.0, 17.0, 18.0) e os itens que o Arquiteto deixou como estão: no
  fechamento, como o `estado.md` registra.
- M1 a M3: `TODO.md`, pelo Orquestrador.

**Commits fora do processo:** nenhum. Os 100 commits de `develop..53f0c68f` são de tarefa (19), de correção marcada
(`(correção …)`) ou de registro de estado; nenhum `Fora do processo:` toca `apps`, `packages`, `infra`, `e2e` ou
`tools`.
