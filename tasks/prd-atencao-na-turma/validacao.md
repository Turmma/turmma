# Validação — atencao-na-turma (F6e)

## Rodada 1 — 05/12/2026

**Escopo:** funcionalidade completa
**Commit validado:** `a966d5a4` (o último commit de código é `57b347a1`, tarefa 11.0; depois dele só estado)
**Veredito: APROVADA COM RESSALVAS** — ressalvas aceitas por Joaquim em 05/12/2026: a contestação de "Não enviou" e da habilidade classificada errada fica para o piloto, com o parecer do advogado antes do primeiro aluno real (D88 revista); a D69 foi revista com nota para a D88 (`ff56ec1c`)

Contexto lido: `docs/visao-produto.md` (o recorte), `prd.md`, `techspec.md` inteira (com os "Fixado na N.0"), `cenarios.md`,
`tasks.md`, o bloco F6e do `ROADMAP.md`, as regras 00, 10, 20, 40, 50, 60, 70 e 80, a D69 e a D88 em `docs/decisoes.md`,
`docs/aia/diagnostico-por-habilidade.md` (etapas 2 a 6), `docs/lgpd.md` (a nota nova) e `achados/indice.md`. Código lido por
inteiro: `apps/api/src/atividade/atencao/` (controller, repository e os três services), `packages/core/src/atividade/atencao.ts`,
`packages/core/src/atividade/envio-da-tentativa.ts`, `packages/shared/src/atividade/atencao.ts`, a matriz, `sinais.ts`,
`textos-da-atencao.ts` e as partes de `TurmaHoje.tsx` que a F6e mudou.

### 1. RF a RF

| RF | Situação | Código | Teste | Observação |
|---|---|---|---|---|
| RF1 | ATENDIDO | `packages/core/src/atividade/atencao.ts:37` (`abaixoDaMetade`), `:91` (`atividadesDevidas`); `apps/api/src/atividade/atencao/atencao.service.ts:101` (`motivosDosAlunos`), `:128` (rota, teto e `truncada`); `atencao.repository.ts:76` (ordem por nome e id) | `packages/core/src/atividade/atencao.test.ts` (as fronteiras da D88); `atencao.int.test.ts` ("dois lotes aprovados em EF07MA01 com 1 de 4…", "segunda chamada aberta com a tentativa começada e no tempo: segue nao_enviou; enviada pelo aluno, sai", "borda 1…", "a ordem é a do nome e, no nome repetido, a dos ids", "o teto: 201 alunos…"); `packages/shared/src/atividade/atencao.test.ts` (schema estrito); `AlunosDaTurma.test.tsx`; e2e `professor-turma-alunos.spec.ts` (34 casos verdes) | As duas provas do PRD: "uma questão só da habilidade não basta" é a fronteira `total ≥ 4` e `atividades ≥ 2` (unidade); "quem envia na segunda chamada sai" é o caso da segunda chamada. Sem cor de erro, média ou posição: contrato estrito e foto. Fotos: `.processo/vitrine/f6e-cheia--alunos--celular-1.png` (Bruno, Carla e Davi em ordem de nome, motivos em texto, cor neutra), `f6e-cheia--alunos--computador.png`, `vazia--…Abrir-a-turma-Alunos--celular.png` ("Ninguém precisa de atenção agora") |
| RF2 | ATENDIDO | `ficha.service.ts:131` (alcance, `saiuDaTurma`, motivos de `motivosDosAlunos`), `:58` (`entregasDoAluno`), `:115` (ficha de quem saiu, sem número); `atencao.repository.ts:208` (contestações sem justificativa nem quem decidiu); `FichaDoAluno.tsx:50` | `ficha.int.test.ts` ("os motivos são os mesmos de /atencao…", "a recusada: a ficha traz a situação e as datas, sem a justificativa nem quem decidiu", "o transferido, com dado na turma antiga: saiuDaTurma e nenhum número", "o sinal travou do Tutor e as saídas da aba não são motivo"); `atencao-isolamento.int.test.ts` ("ficha: o alunoId de outra turma da mesma professora, de outra escola, de professor da própria turma e o inexistente respondem o mesmo NAO_ENCONTRADO"); `FichaDoAluno.test.tsx` | "De onde vem cada número": a linha da origem e cada atividade com título, data e acertos. Sem média, colegas nem Tutor: schema estrito e o caso de leitura estática do repository. Fotos: `.processo/vitrine/f6e-cheia--ficha--button-name-Abrir-a-ficha-de-Bruno-Sintético--computador.png` e `…--celular-1.png` (o `Sheet`, a origem, os dois motivos, EF07MA01 atividade a atividade, "O que enviou" com o `desde`); `vazia--…Abrir-a-ficha-de-Aluno-Sintético-Téo-3c7095d0--computador.png` (os quatro vazios) |
| RF3 | ATENDIDO | `evolucao.service.ts:97` (só quem está na turma agora, sem id nem nome), `:53` (`habilidadeNaEvolucao`); `TurmaHoje.tsx:100` (lê `/evolucao`) | `evolucao.int.test.ts` ("o corpo não leva id nem nome de nenhum aluno da turma, nem do que saiu dela", "a original, a segunda chamada e a versão adaptada somam num ponto só…", "os pontos saem em ordem de data…"); `TurmaHoje.test.tsx:805` ("Hoje não pede `/desempenho`…"); e2e `professor-turma-aberta.spec.ts` (verde no portão da 11.0; não rodado por mim) | A prova do PRD ("a API de Hoje não devolve nome de aluno") é o caso do corpo e o schema estrito. Fotos: `.processo/vitrine/f6e-cheia--hoje--celular-1.png`, `f6e-cheia--hojeaberto--Atividade-a-atividade--celular-1.png` (pontos "9 de 16", "10 de 16", sem nome), `vazia--…Abrir-a-turma--celular.png` ("Ainda não há correção aprovada nesta turma") |
| RF4 | ATENDIDO | `packages/shared/src/atividade/atencao.ts:28` (`contagemProjetadaSchema`), `:32` (`pisoDeTres`); `evolucao.service.ts:37` (`entraNaSoma`); `apps/web/src/areas/professor/turmas/sinais.ts:47`, `:53`, `:70` | `packages/shared/src/atividade/atencao.test.ts` (0, 1, 2, 3 e o schema que recusa 1 e 2); `evolucao.int.test.ts`, bloco "o piso de 3" (8 casos, inclusive o "triângulo"); `sinais.test.ts`; `TurmaHoje.test.tsx:412` ("RF4: com dois alunos, o aviso e a fala do grupo dizem 'Menos de 3'…") | A prova do PRD ("2 alunos que travaram: 'menos de 3'") é o caso de `TurmaHoje.test.tsx:412`. O piso está na API (soma da habilidade, ponto, contagens), não só na tela. Foto: `f6e-cheia--hoje--celular-1.png` mostra "Menos de 3 alunos abaixo da metade nesta habilidade" (Bruno e Davi) e o ponto de 2 corrigidos de EF07MA08 sem número |
| RF5 | ATENDIDO | `atencao.repository.ts:137` e `:162` (filtro de disciplina nas aplicações e nos acertos); `DesempenhoRepository.disciplinasDaProfessora` (vínculo `confirmado` da professora da sessão) | `atencao.int.test.ts`, `ficha.int.test.ts` e `evolucao.int.test.ts`, os blocos "RF5: cada professor vê só a disciplina dele" (Física não vê o lote, a entrega, a não enviada nem a contestação de Química; a das duas vê); "o gabarito corrigido: com o recorrigido pendente vale o lote aprovado anterior…" | "Só correção aprovada": `eq(entrega.estado, 'aprovada')` e os casos do lote pendente, rejeitado e substituído |
| RF6 | ATENDIDO | `docs/aia/diagnostico-por-habilidade.md`, etapas 2 a 6 (2.1 a 6.8); `docs/aia/sinais-e-alertas.md` (1.4 item 6, 1.6, 1.7 ponto 3); `docs/lgpd.md` (a nota "calculado na leitura, e nunca gravado") | leitura (`conformidade-reviewer` APROVADO na 12.0) e a minha | Cada etapa preenchida ou marcada **[advogado]**, **[Joaquim]** ou **[pendente]**, reunidas em 6.8. Os riscos que o piso não cobre (R5, comparar leituras ao longo do tempo) e a contestação que falta (4.3) estão escritos |

Provas de mutação (aplicadas por mim, cada uma restaurada com `git checkout -- <arquivo>`; a árvore terminou limpa):

| RF | Cláusula removida | Teste que ficou vermelho |
|---|---|---|
| Isolamento (regra 10) | `eq(vinculo.escolaId, requireEscolaId())` em `AtencaoRepository.alunos` (`atencao.repository.ts:76`) | `atencao-isolamento.int.test.ts` › "no repository, cada leitura com os ids da B não acha nada no contexto da A…" (`alunos com a escola da A e o ano da B: expected [ { …(3) } ] to deeply equal []`) |
| RF5 | `inArray(artefato.disciplinaId, [...disciplinas])` em `AtencaoRepository.acertos` (`atencao.repository.ts:162`) | `atencao.int.test.ts` › "o lote de Química aprovado abaixo da metade não aparece para a professora só de Física; a das duas vê" |
| RF4 (regra 20) | piso da soma: `corrigidos.length >= PISO_DA_TELA_PROJETADA` → `>= 1` (`evolucao.service.ts:37`) | `evolucao.int.test.ts` › bloco "o piso de 3": 6 casos vermelhos (o ponto de 2, a habilidade de um ponto de 2, dois pontos de 2, 25 + 2, 25 + 2 com abaixo da metade, o triângulo) |

### 2. Regras de negócio, casos de borda e critério de pronto

| Item | Situação | Evidência |
|---|---|---|
| Regra: "Precisa de atenção" só de correção aprovada e entrega, nunca de Tutor, tempo ou saída da aba | cumprida | `atencao.int.test.ts` ("o sinal travou do Tutor e as saídas da aba não são motivo…" e a leitura estática "o repository e o service da atenção não leem o sinal do Tutor…"); `ficha.int.test.ts` (o mesmo caso). A leitura estática não lista `evolucao.service.ts` (menor, já no `TODO.md`); li o arquivo: não lê Tutor nem aba |
| Regra: tudo por escola e ano letivo, em turma e disciplina de vínculo confirmado | cumprida | `atencao-isolamento.int.test.ts` (as três rotas: escola B, turma alheia, vínculo encerrado, pendente e contestado, escola sem ano, id malformado, coordenação, aluno e rede; cada método do repository com escola e ano trocados); mutação 1 acima |
| Borda 1: faltou, "Não enviou" até enviar na segunda chamada | coberta | `atencao.int.test.ts` ("borda 1…", "segunda chamada aberta com a tentativa começada e no tempo…"), e os nove casos do limite efetivo |
| Borda 2: transferido, "Saiu da turma" e fora da lista | coberta | `atencao.int.test.ts` ("o transferido e o desativado ficam fora…"); `ficha.int.test.ts` ("o transferido, com dado na turma antiga…"); `evolucao.int.test.ts` (fora dos números); e2e da ficha do transferido |
| Borda 3: duas disciplinas na turma | coberta | os blocos RF5 ("a das duas vê"), nas três rotas |
| Borda 4: chegou em maio | coberta | `atencao.int.test.ts` ("borda 4: quem chegou depois não deve o que foi aplicado antes…", "quem saiu e voltou à turma…"); `ficha.int.test.ts` ("só as atividades aplicadas desde que ele está na turma…") |
| Borda 5: gabarito corrigido, recorrigido esperando | coberta | `atencao.int.test.ts`, `ficha.int.test.ts` e `evolucao.int.test.ts` ("o gabarito corrigido…", "a nota alterada depois de lançada…") |
| Pronto: as três rotas só do professor da turma, nas disciplinas dele, só lote aprovado | cumprido | linhas RF5 e isolamento; mutações 1 e 2 |
| Pronto: "Precisam de atenção" e a ficha com a mesma regra e a mesma entrega que a tela do aluno | cumprido | `motivosDosAlunos` usado pelas duas rotas (`ficha.service.ts:131`); `envioDaTentativa` em `packages/core/src/atividade/envio-da-tentativa.ts:22`, importado por `minha-atividade.service.ts`; guarda `tools/guardas/envio-da-tentativa-unico.test.ts` (verde) |
| Pronto: `/evolucao` sem id nem nome, nenhuma contagem projetada 1 ou 2 | cumprido | linhas RF3 e RF4; mutação 3 |
| Pronto: AIA do diagnóstico com as etapas 2 a 6, a de sinais revista | cumprido | linha RF6 |
| Pronto: roteiro da demonstração conferido contra `e2e/roteiro-da-demonstracao.spec.ts` na 11.0 | cumprido | `docs/roteiro-da-demonstracao.md` (passo 4 e passo do Tutor com "Menos de 3"), o spec com o texto novo; 11.0 aprovada por todos os revisores |
| Pronto (roadmap): "com o motivo e o caminho de contestação" | cumprido em parte | o motivo de habilidade tem a contestação da F6d, e a ficha a mostra; o "Não enviou" não tem contestação no sistema (AIA 4.3). Ver o primeiro achado maior |

### 3. Portão

| Portão | Resultado |
|---|---|
| `npm run typecheck`, `npm run lint`, `npm run test`, `npm run test:e2e`, `npm run test:infra` | não rodados pelo Validador: escopo de funcionalidade completa, a esteira roda as suítes (D79). **Esteira: conferida no fechamento** |
| Testes de evidência, isolados | ✅ unidade: 5 arquivos, 117 casos (`packages/core/src/atividade/atencao.test.ts`, `envio-da-tentativa.test.ts`, `packages/shared/src/atividade/atencao.test.ts`, `permissao/matriz.test.ts`, `tools/guardas/envio-da-tentativa-unico.test.ts`); integração: os 4 arquivos de `apps/api/src/atividade/atencao/`, 128 casos (medidas impressas: `/atencao` 56 a 102 ms, ficha 19 a 27 ms, `/evolucao` 44 a 57 ms); web: 5 arquivos, 156 casos (`AlunosDaTurma.test.tsx`, `FichaDoAluno.test.tsx`, `TurmaHoje.test.tsx`, `sinais.test.ts`, `textos-da-atencao.test.ts`); e2e `e2e/professor-turma-alunos.spec.ts`: 34 casos verdes, `chromebook` e `celular` |
| Provas de mutação | ✅ as 3 ficaram vermelhas, árvore limpa ao fim |
| Telas vistas | ✅ Alunos, ficha e Hoje, escola cheia e vazia, 1366 px e 360 px; "Nenhuma tela rola a 1366 × 768" em todas as rodadas do `foto` |
| Dependências | `node_modules` posterior ao `package-lock.json`: sem `npm ci` |
| Esteira do GitHub | roda no fechamento, depois desta validação (D78): não entra no veredito |
| Revisões com veto registradas e aprovadas | ✅ as 12 tarefas têm rodada de todo revisor obrigatório, e a última de cada revisor com veto é APROVADO (o `test-engineer` da 1.0 e o da 5.0 reprovaram e aprovaram depois). `revisao-spec.md`: APROVADA na rodada 9 |

### 4. Achados

**Críticos**
- nenhum

**Maiores**
- `tasks/prd-atencao-na-turma/prd.md:18` (§2) e `:71` (§8b), e o "Pronto quando" de `ROADMAP.md:710`: prometem "caminho de
  contestação" para "Precisa de atenção". O que existe é a contestação de questão da F6d, que cobre só o motivo de habilidade (e
  não a habilidade classificada errada); o motivo "Não enviou" não tem contestação no sistema (`docs/aia/diagnostico-por-habilidade.md`,
  4.3, que o diz). A D88, item 7, só prevê a contestação de questão, então o código está dentro da decisão, mas a distância entre o
  PRD e o entregue não está registrada como aceita: é a pergunta 3 de "Esperando o Joaquim" no `estado.md`. Correção: o Joaquim
  responde a pergunta 3; se aceitar levar ao piloto, registrar na D88 (ou numa nota do PRD §8b, pela `registrar-decisao`) que "Não
  enviou" e habilidade classificada errada não têm contestação no sistema até o piloto, com o **[advogado]** de 6.8; se não, tarefa
  nova na F6e e nova rodada desta validação.
- `docs/decisoes.md:929` (D69): ainda diz que "aluno que precisa de atenção" sai de "acerto por habilidade, entrega, **onde
  travou**", sem a nota "Revista em 23/11/2026 (D88)" que as outras revisões da D69 têm. O código (e a D88, o PRD §6 e a regra 70,
  item 7) não usa o Tutor; quem ler a D69 sozinha implementa o contrário. Correção: revisão da D69 com nota que aponta a D88, pela
  `registrar-decisao` na branch da spec (pergunta 2 do `estado.md`).

**Menores** (não mudam o veredito; o Orquestrador os leva ao `TODO.md`)
- `tools/vitrine/vitrine.ts` (`foto`), dono Arquiteto: dois endereços que só diferem na busca (`?aba=alunos` e `?aba=hoje`) dão o
  mesmo nome de arquivo, e a segunda foto sobrescreve a primeira sem aviso; precisei de uma chamada por aba. Correção: pôr a busca
  no nome do arquivo.
- `TODO.md:5368`, dono Orquestrador: o item "Medir a ficha abaixo de 500 ms" segue `[ ]` sob a 5.0, e o mesmo item está `[x]` em
  `:5403`, sob o título da correção `lista-da-virada-em-laco-aninhado` (o que o `privacy-guardian` já apontou em `:5400`). Correção:
  um item só, `[x]`, sob a 5.0.
- `apps/web/src/areas/professor/turmas/textos-da-atencao.ts:37`, dono Arquiteto (já no `TODO.md`, 10.0): a 360 px o motivo quebra
  o placar ("3 de / 8"), visível em `.processo/vitrine/f6e-cheia--ficha--button-name-Abrir-a-ficha-de-Bruno-Sintético--celular-1.png`.
  Correção: `ESPACO_FIXO` também em `textoDoMotivo`.
- `apps/web/src/areas/professor/turmas/textos-da-atencao.ts:52`, dono Joaquim (já no `TODO.md`, 10.0): "Por que está em atenção" na
  ficha de quem não está, seguido de "Nenhum motivo de atenção agora" (foto `vazia--…Abrir-a-ficha-de-Aluno-Sintético-Téo-3c7095d0--computador.png`).
- `apps/web/src/areas/professor/turmas/TurmaHoje.tsx`, dono Joaquim (já no `TODO.md`, 11.0; pergunta 4 do `estado.md`): os três
  pontos de texto de Hoje, entre eles "Nenhum aluno abaixo da metade nesta habilidade" sob a habilidade sem barra (foto
  `f6e-cheia--hoje--celular-1.png`, EF07MA08), que pode ser lido como boa notícia.
- `apps/api/src/atividade/atencao/atencao.int.test.ts:611`, dono Implementador (já no `TODO.md`, 12.0): a leitura estática de "não
  lê o Tutor nem a aba" não inclui `evolucao.service.ts`. Conferi à mão: não lê.
- `docs/aia/diagnostico-por-habilidade.md`, 6.8, dono Joaquim (já no `TODO.md`, 12.0; pergunta 1 do `estado.md`): os itens
  **[advogado]**, **[Joaquim]** e **[pendente]** antes do primeiro aluno real.

**Positivos**
- A regra da D88 é uma função pura só, no `core`, usada pela lista, pela ficha e pela evolução, e a entrega é a mesma função da tela
  do aluno, com guarda contra cópia em `apps/`: as três leituras e o aluno não têm como discordar.
- O piso de 3 está no contrato (`contagemProjetadaSchema` não aceita 1 nem 2) e na soma da habilidade, não só no texto da tela.
- O teste de isolamento do repository percorre cada método com escola e ano trocados num laço, e exige achar no contexto certo:
  a mutação de um `eq` qualquer cai nele.

### 5. Conclusão

Os seis RF estão atendidos, com código, teste que pega a remoção da regra (três mutações vermelhas nos pontos de maior risco) e
foto lida de cada tela, na escola cheia e na vazia. Os casos de borda do PRD estão todos cobertos, nenhum teste rodado ficou
vermelho e todas as revisões com veto estão aprovadas. Não há crítico.

Ficam duas ressalvas maiores, as duas de texto e decisão, sem código a mudar: a promessa de "caminho de contestação" do PRD e do
roadmap só vale para o motivo de habilidade, e a D69 ainda diz que a atenção sai do Tutor. Nenhuma bloqueia a próxima
funcionalidade, e as duas já esperam o Joaquim (perguntas 2 e 3 do `estado.md`). Caminho até APROVADA: a revisão da D69 e o
registro da decisão sobre a contestação do "Não enviou". Se a resposta à pergunta 3 for "tarefa nova", a validação roda de novo
depois dela.

### 6. Pendências herdadas

- Esteira verde no último commit de código (`57b347a1`, coberto pela spec em `a966d5a4`) e o censo do e2e: o Orquestrador, no fechamento.
- Perguntas 1 a 4 de "Esperando o Joaquim" (`estado.md`): a 2 e a 3 são os dois maiores acima; a 1 e a 4 são menores já no `TODO.md`.
- Recomendações dos revisores: todas as de `achados/indice.md` com destino; as abertas estão no `TODO.md`, nas seções "Da
  atencao-na-turma, tarefa N.0" (cenário de carga das três rotas antes de liberá-las, dono Arquiteto; plano de
  `AtencaoRepository.acertos` com estatística velha, perto de 900 ms contra o `statement_timeout` de 2 s; a rede testada só no
  service, para a retro; os limites de 500 ms impressos e não conferidos, para a retro).
- Commits `Fora do processo:` com código da spec: nenhum (`git log origin/develop..HEAD -i --grep='^Fora do processo:'` vazio).
  Commits de código sem `(tarefa N.0)` nem `(correção <slug>)`: nenhum.
