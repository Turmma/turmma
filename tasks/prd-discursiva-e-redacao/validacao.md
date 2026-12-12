# Validação — discursiva-e-redacao (F6c)

## Rodada 1 — 12/12/2026

**Escopo:** funcionalidade completa
**Commit validado:** `37a1d75a` (último commit de código: `dadc639c`, correção `2026-12-06-situacao-da-redacao-no-aluno`)
**Veredito: REPROVADA**

Motivo em uma linha: dois casos de `apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts` ficaram vermelhos
(a prova do RF8, "texto que chega depois do limite não entra"), porque o teste não neutraliza a indisponibilidade da API que o
banco de teste já tinha; e a lista de Tarefas do aluno mostra "0 questões" e "Você respondeu 0 de 0" na atividade com
discursiva, que ele respondeu. O código da regra de cada RF está certo e tem teste efetivo; o resto da funcionalidade está
pronto.

### 1. RF a RF

Fotos em `.processo/vitrine/` (computador 1366 × 768 e celular 360 px), lidas uma a uma. Escola cheia da vitrine, que já
tinha "Redação da vitrine (aberta)", "(aprovada)", "Discursivas da vitrine (para corrigir)" e "(não aplicada)"; para a
Corrigir revelada e o diálogo de aprovar, montei pela API, na mesma escola, a "Redação da validação" (aplicada, respondida
pelo aluno Caio, encerrada, corrigida, aprovada e reaberta: ver §6). Abaixo, `P` = `professora--professor-`, `A` =
`aluno--aluno-`.

| RF | Situação | Código | Teste | Observação |
|---|---|---|---|---|
| RF1 | ATENDIDO | `packages/shared/src/assistente/conteudo.ts:170-176` (total 1 a 20, redação sozinha), `:105` (limite 100 a 1.500); `apps/api/src/artefato/artefato.service.ts:276-284` (soma conferida na rota, sob a trava) | `packages/shared/src/assistente/discursiva.test.ts` ("aceita 3 objetivas e 2 discursivas…", "recusa 21 itens…", "o limite de caracteres da discursiva vai de 100 a 1.500…"); `apps/api/src/artefato/discursiva-a-mao.int.test.ts` ("a soma é conferida na rota: com 15 objetivas, 6 discursivas são recusadas…"); `apps/api/src/atividade/discursiva/aprovar-com-discursiva.int.test.ts` ("aplicar, responder, encerrar, corrigir e aprovar: o lote leva as 3 objetivas e as discursivas…"); `aplicar-com-discursiva.int.test.ts` ("com 3 objetivas e 2 discursivas e as questões embaralhadas… as discursivas seguem 4 e 5") | Foto: `P`-artefatos-01a24d62-a2e7…--computador.png (duas discursivas, limite e rubrica). A mista não está semeada na vitrine; a mista de ponta a ponta é provada pela integração acima |
| RF2 | ATENDIDO | `conteudo.ts:147` (gênero obrigatório), `:176`; `packages/core/src/atividade/encerramento.ts` (`total = 0`) | `discursiva.test.ts` ("a redação vem sozinha…", "os tetos… o gênero é obrigatório na redação"); `encerrar-com-discursiva.int.test.ts` ("encerrada, a correção de quem escreveu tem `total = 0`…"); `aplicar-com-discursiva.int.test.ts` ("a redação vem com o tema, o gênero, o texto motivador e o limite de 5.000…") | Fotos: `A`-atividades-01a24d62-a0dd…--computador.png e --celular-1.png (tema, gênero, texto motivador, "Sua redação") |
| RF3a | ATENDIDO | `artefato.service.ts:276-284` (`lockParaTrocar`, `CONFLITO` com aplicação ou versão); `POST /v1/artefatos/a-mao` | `discursiva-a-mao.int.test.ts` ("antes de aplicar a lista inteira substitui a gravada; depois de aplicar, mesmo encerrada, é CONFLITO e nada muda", "depois de adaptar é CONFLITO…", as duas corridas edição × aplicar) | Fotos: `P`-criados--button-name-Escrever-à-mão--computador.png (diálogo vazio, "Nenhum campo vem preenchido pelo Assistente"); `P`-artefatos-01a24d62-a2e7… ("Editar as discursivas"); `P`-artefatos-01a24d62-a0b7… (aplicada: "As discursivas e a rubrica não mudam depois que a atividade vai à turma…"). Ao vivo: `POST a-mao` 201 |
| RF4 | ATENDIDO | `conteudo.ts` (`rubricaSchema`: 1 a 6 critérios, 2 a 6 níveis, nome e descrição) | `discursiva.test.ts` ("tem de 1 a 6 critérios, cada um com 2 a 6 níveis; 5 competências com 6 níveis de "0" a "200" passam", "critério e nível têm nome e descrição…") | Foto: `A`-atividades-01a24d62-a1c0…--celular-3.png (5 critérios, níveis "0" a "200") |
| RF7 | ATENDIDO | `packages/shared/src/atividade/atividade-aplicada.ts:199-200` (os dois `default(true)`); rubrica travada com a aplicação (`artefato.service.ts:284`) | `aplicar-com-discursiva.int.test.ts` ("sem as duas chaves no corpo, a rubrica fica à vista e a correção é cega…", "com a rubrica escondida a prova traz as discursivas sem a rubrica…", "a segunda chamada herda…"); `discursiva-a-mao.int.test.ts` (CONFLITO depois de aplicar) | A rubrica fixa já na aplicação, antes do primeiro aluno: mais estrita que o PRD, decidida na Tech Spec §5.1. Foto: `P`-artefatos-01a24d62-a2e7…--tab-name-Na-turma-button-name-Aplicar-à-turma--computador.png (os dois interruptores ligados, com o porquê) |
| RF8 | **PARCIAL** | `apps/api/src/atividade/discursiva/resposta-discursiva.service.ts:18-33` (travas, `TEMPO_ESGOTADO` pelo relógio do banco, `ATIVIDADE_ENCERRADA`, `sequencia`); `apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts` (cadência, espelho) | `resposta-discursiva.int.test.ts`: 20 de 22 casos verdes (gravar e reler, `sequencia`, envio, encerramento, as três corridas, transferido); **vermelhos** "depois do limite, pelo relógio do banco, é TEMPO_ESGOTADO…" (linha 135) e "as três recusas registram o erro sem o texto…" (linha 364); `resposta-discursiva.test.ts` (cadência com relógio falso), `RespostaDiscursiva.test.tsx` ("salvando… nada de "Resposta salva"…", "diz que vale o último texto salvo…"); e2e `aluno-discursiva.spec.ts` (ver §3) | A parte "texto que chega depois do limite não entra" está sem prova verde neste ambiente (ver Críticos, C1). O código está certo: a causa é o teste. E a lista de Tarefas do aluno conta errado os itens da atividade com discursiva (C2). Foto: `A`-atividades-01a24d62-a0dd…--computador.png ("Resposta salva", contador); `A`-atividades--computador.png ("Redação da vitrine (aberta) · Química · 0 questões · Você respondeu 0 de 0") |
| RF9 | ATENDIDO | `resposta-discursiva.service.ts:31` (`countCaracteres` na API); `RespostaDiscursiva.tsx` (contador e corte) | `resposta-discursiva.int.test.ts` ("1.501 caracteres na discursiva de 1.500 é TEXTO_ACIMA_DO_LIMITE sem gravar…", "a contagem é a de `countCaracteres`… 1.500 emojis passam e 1.501 não…"); `RespostaDiscursiva.test.tsx` ("o contador diz "Faltam N caracteres"…", "o campo não passa do limite…") | Ao vivo: 1.001 caracteres numa redação de 1.000 → 422 `TEXTO_ACIMA_DO_LIMITE`. Foto: "Faltam 4.100 caracteres" (`A`-atividades-01a24d62-a0dd…) |
| RF10 | ATENDIDO | `RespostaDiscursiva.tsx:190` (sem o botão); `apps/api/src/tutor/turno.command.ts:78-83` (`questaoSemGabarito` lê só `questoes`) | `RespostaDiscursiva.test.tsx` ("a objetiva da mesma atividade oferece o caminho, e a discursiva não"); `apps/api/src/tutor/tutor.int.test.ts` ("o número de uma discursiva não é questão para o Tutor…"); `sentinela.int.test.ts`; `tools/guardas/discursiva-fora-da-ia.test.ts` | Foto: `A`-atividades-01a24d62-a0dd… sem "Pedir ajuda ao Tutor" |
| RF11 | ATENDIDO | `apps/api/src/atividade/correcao/correcao.repository.ts` (`discursivasPendentes`, `pendentesPorAplicacao`); `apps/api/src/entrega/entrega.service.ts` (`discursivas { objetivas, pendentes }`); `falaDaEntrega`, `fila-do-professor.ts` | `encerrar-com-discursiva.int.test.ts` ("com 30 alunos e 5 em branco na discursiva 4, a 4 tem 25 pendentes…"); `apps/api/src/entrega/entrega.int.test.ts` ("as discursivas na lista (… RF11)"); `fila-do-professor.test.ts`, `entregas.test.ts`; `sentinela.int.test.ts` (nenhum pedido ao modelo leva o texto) | Fotos: `P`-nova-conversa--button-name-Esperando-você-i--computador.png ("Correção para revisar · … · 1 discursiva espera a sua correção"); `P`-aprovar-01a24d62-a13e…--computador.png ("Questão 1 · Falta 1 resposta", "Questão 2 · Todas corrigidas") |
| RF12 | ATENDIDO | `apps/api/src/atividade/discursiva/correcao-discursiva.service.ts:136-158` (nível por critério contra a rubrica, teto da devolutiva por formato, autor da sessão, só com a aplicação encerrada) | `correcao-discursiva.int.test.ts` ("grava um nível por critério e a devolutiva com a professora e a hora do banco; salvar de novo muda a mesma linha, na versão 1", "o nível fora da rubrica… NIVEL_INVALIDO", "a devolutiva de 1.501… e a de 3.001…", "com a aplicação aberta, o `GET` e o `PUT` respondem o 404…"); `Corrigir.test.tsx` ("abre na 4ª quando 3 estão corrigidas…") | Ao vivo: aberta → 404; nível 2 numa rubrica de 2 níveis → 422 `NIVEL_INVALIDO`; antes de aprovar, `meu-diagnostico` → 404. Fotos: `P`-corrigir-01a24d62-a13e…-1--computador.png e --celular.png |
| RF13 | ATENDIDO | `correcao-discursiva.service.ts:113-114` (`comNome` só sem cega ou revelada), `:150` (`cega` gravado); `correcao-discursiva.repository.ts` (`ref` = `md5(semente‖aluno)` no banco) | `correcao-discursiva.int.test.ts` ("as respostas do `GET`, do `PUT` e dos erros dele não levam aluno, nome, id nem tentativa, nem a semente…", "a ordem é a mesma em duas leituras, e diferente da de nome, de id…", "o nome só volta com todas as discursivas do lote corrigidas…", "`cega` grava verdadeiro antes de revelar…") | Mutação 2 abaixo. Ao vivo: o `GET` cego sem `aluno`; corrigida a última, `revelada: true` com o nome. Fotos: `P`-corrigir-01a24d62-a13e… ("Resposta 1", "Correção às cegas…", sem nome) e `P`-corrigir-01a26aad-4eb7…-1--computador.png (revelada, "Aluno: …") |
| RF14 | ATENDIDO | `correcao-discursiva.service.ts:39-45` (em branco só sem nível); `discursivaEscrita` (`texto ~ '\S'`) | `correcao-discursiva.int.test.ts` ("o aluno que abriu e não tocou na questão 5 aceita a devolutiva, sem nível…", "em branco, vazia ou só de espaços…"); `encerrar-com-discursiva.int.test.ts` ("a mesma redação deixada em branco… é destacada como em branco…"); `Corrigir.test.tsx` ("em branco: "Sem resposta"…") | Foto: `P`-aprovar-01a24d62-a13e… ("Em branco: 1") |
| RF15 | ATENDIDO | `apps/api/src/atividade/correcao/correcao.service.ts:312` (`DISCURSIVAS_PENDENTES` depois das travas), `:327` (versões marcadas na mesma transação); gatilho `validacao_do_lote_discursivas_corrigidas` (`packages/core/drizzle/0075_discursiva_e_redacao.sql`) | `aprovar-com-discursiva.int.test.ts` ("uma discursiva pendente: `DISCURSIVAS_PENDENTES`, nada grava…", "dois professores no mesmo lote…", "`apresentado.cega`…", as quatro corridas); `packages/core/src/db/schema/discursiva.int.test.ts` ("resposta escrita sem correção segura a validação…"); `Aprovar.test.tsx` | Mutação 3 abaixo: sem a conferência do service, o gatilho do banco ainda segura (500), e o teste fica vermelho. Fotos: `P`-aprovar-01a24d62-a13e… ("Falta 1 discursiva", botão travado); `P`-aprovar-01a26aad-4eb7…--group-name-Aprovação-do-lote-role-button-name-Aprovar--computador.png (diálogo: atividade, turma, corrigidas 1, em branco 0, "Sim, todas sem o nome do aluno", quem corrigiu) |
| RF16 | ATENDIDO | `correcao-discursiva.service.ts:79-101` (`#reabre`, `#loteDaReabertura`); `packages/core/src/atividade/descarte-de-discursiva.ts` | `rever-correcao.int.test.ts` ("o lote aprovado, `PUT` sem `reabrir`: `CONFLITO`…", "com `reabrir`: a versão 2 nasce pendente… o aluno segue lendo a 1", "reaprovado: … as duas validações ficam…", "rejeitar o substituto…", as corridas) | Ao vivo: sem `reabrir` → 409 `CONFLITO`; com `reabrir` → versão nova pendente; o aluno segue lendo nível 1 e a devolutiva antiga. Foto: `P`-aprovar-01a24d62-a1c0…--computador.png ("Rever correção", "O aluno segue lendo a versão aprovada…") |
| RF17 | ATENDIDO | `meu-diagnostico` (`minha-atividade`), `apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.tsx` | `aprovar-com-discursiva.int.test.ts` ("`meu-diagnostico` aprovado traz o texto, a rubrica, o nível de cada critério, a devolutiva e quem corrigiu, sem nenhum total…", "a redação, só discursiva: …"); `ResultadoDaDiscursiva.test.tsx` ("nenhum total, soma, média, percentual nem vocabulário de nota…", "a redação só de discursiva… sem "0 de 0"…"); e2e `professor-discursiva.spec.ts` (ponta a ponta, ver §3) | Ao vivo: `meu-diagnostico` com texto, rubrica, `niveis`, devolutiva e `corrigidaPor`, sem total na parte discursiva. Fotos: `A`-atividades-01a24d62-a1c0…--celular-1/3/5.png (texto, "Nível marcado", devolutiva, "Corrigida por Professora…"); `A`-atividades-01a24d62-a13e… (pendente: "O resultado aparece aqui depois que ela aprovar") |

Provas de mutação (cada uma restaurada com `git checkout -- <arquivo>`; a árvore terminou limpa):

| RF | Cláusula removida | Teste que ficou vermelho |
|---|---|---|
| RF12, RF13 (regra 10, item 4) | `comVinculoConfirmadoDoProfessor(...)` em `CorrecaoDiscursivaRepository.#noAlcance` (`correcao-discursiva.repository.ts:68`) | `discursiva-isolamento.int.test.ts` › "a escola B, a outra turma, a outra disciplina, sem vínculo…": "GET: o professor da outra turma: expected { status: 200 … } to deeply equal { status: 404 … }" |
| RF13 | `comNome = !aplicacao.correcaoCega \|\| revelada` trocado por `true \|\| …` (`correcao-discursiva.service.ts:114`) | `correcao-discursiva.int.test.ts` › "as respostas do `GET`… não levam aluno, nome, id…": o corpo cego trouxe o id da aluna |
| RF15 | a linha do `DISCURSIVAS_PENDENTES` em `aprovarLote` (`correcao.service.ts:312`) | `aprovar-com-discursiva.int.test.ts` › "uma discursiva pendente…": 500 `ERRO_INTERNO` (o gatilho do banco recusou) em vez de 409 `DISCURSIVAS_PENDENTES` |

### 2. Regras de negócio, casos de borda e critério de pronto

| Item | Situação | Evidência |
|---|---|---|
| Regra: nenhum texto de resposta vai a modelo de IA | cumprida | `sentinela.int.test.ts` (verde: Tutor, Assistente e Analista contra o modelo de mentira, nenhum pedido, tabela da IA, log, `apresentado` ou relatório leva a sentinela); `tools/guardas/discursiva-fora-da-ia.test.ts` (verde, na unidade da esteira) |
| Regra: nenhum campo guarda nível, nota ou devolutiva de IA | cumprida | `mvp-tables.int.test.ts` ("D46 e D55: …fora a devolutiva do professor em `correcao_discursiva`…", verde); `core/…/discursiva.int.test.ts` ("correção sem autor, com um aluno ou com o professor de outra escola é recusada…") |
| Regra: sem `Nota`; diagnóstico só das objetivas | cumprida | `mvp-tables.int.test.ts`; `encerrar-com-discursiva.int.test.ts` (`por_habilidade` vazio na redação) |
| Regra: a IA não escreve nada novo nesta fase | cumprida | `discursiva-a-mao.int.test.ts` ("…sem execução e sem entrega", "a versão adaptada de uma atividade mista leva as discursivas iguais, e o modelo não recebe nada delas", "a atividade sem objetiva ganha a versão sem chamar o modelo…") |
| Regra: o gabarito corrigido muda só as objetivas | cumprida | `aprovar-com-discursiva.int.test.ts` ("o gabarito corrigido (F6d) numa mista aprovada…") |
| Regra: escola, ano, turma e disciplina de vínculo confirmado | cumprida | `discursiva-isolamento.int.test.ts` (verde), `discursiva-a-mao.int.test.ts` (isolamento), mutação 1 |
| Borda: aluno escreve o nome no texto | coberta | `correcao-discursiva.int.test.ts` ("o aluno que escreveu o próprio nome no texto…") |
| Borda: tempo acaba no meio da redação | **sem prova verde** | `resposta-discursiva.int.test.ts:135` vermelho (C1); a tela: `RespostaDiscursiva.test.tsx` ("diz que vale o último texto salvo…", verde) |
| Borda: aluno cola texto | coberta | `RespostaDiscursiva.test.tsx` ("colar não mostra aviso nem chama nada além do `PUT` do texto") |
| Borda: segunda chamada com lote e cega próprios | coberta | `aplicar-com-discursiva.int.test.ts` ("a segunda chamada herda… e nasce com outra semente"); o lote é da aplicação, por construção |
| Borda: transferido com a discursiva aberta | coberta | `resposta-discursiva.int.test.ts` ("o aluno transferido…"), `encerrar-com-discursiva.int.test.ts`, `correcao-discursiva.int.test.ts` |
| Pronto: sentinela e guarda na esteira | cumprido | acima |
| Pronto: `corrigida_por` sempre da equipe; `devolutiva` só em `correcao_discursiva` | cumprido | acima |
| Pronto: o lote não aprova com pendente, e o registro traz as contagens | cumprido | RF15 |
| Pronto: reabrir cria versão e validação novas; o aluno lê a anterior | cumprido | RF16 |
| Pronto: o aluno lê texto, rubrica, nível e devolutiva assinada, sem total | cumprido | RF17 |
| Pronto: lote de `total = 0` sem "0 de 0" nem assinatura da IA, e fora da conta da IA | cumprido | `ResultadoDaDiscursiva.test.tsx`, `aprovar-com-discursiva.int.test.ts` (histórico do destaque), `governanca.int.test.ts` ("…o lote de `total = 0`… não como gerado pela IA"), `tutor.int.test.ts` (memória), todos verdes; foto `A`-atividades-01a24d62-a1c0… sem "0 de 0". O "0 de 0" que sobra é o da lista de Tarefas na atividade **aberta** (C2), que não é o lote |
| Pronto: `docs/lgpd.md`, runbook "Voltar o código depois da F6c", `TODO.md` antes da escola real | cumprido | `docs/lgpd.md:48,50,78,103`; `docs/runbook.md:1423`; `TODO.md` (item da 1.0, dono Joaquim) |
| Pronto: carga do grupo em redação registrada contra a §7c | **faltando** | a corrida da 5.0 (06/12, 00:26) foi verde, mas o próprio `5_task.md` a chama de ensaio (máquina em uso, sem as condições do runbook); a corrida de registro está no `TODO.md` (dono Orquestrador). Ver M1 |
| Pronto: roteiro da demonstração conferido na 11.0 e na 14.0 | cumprido | `11_task.md:33`, `14_task.md:43` |

### 3. Portão

| Portão | Resultado |
|---|---|
| Suítes inteiras (`typecheck`, `lint`, `test`, `test:e2e`, `test:infra`) | não rodadas aqui (D79): esteira conferida no fechamento |
| Integração de evidência: `apps/api/src/atividade/discursiva/` (8 arquivos), `discursiva-a-mao.int.test.ts`, `core/…/discursiva.int.test.ts` | ❌ 195 de 197; vermelhos os dois casos de `resposta-discursiva.int.test.ts` (C1) |
| Integração de evidência, segundo lote (`mvp-tables`, `tutor`, `governanca`, `arquivo-do-titular`, `entrega`, filtrados pelos casos da F6c) | ✅ 38 de 38 |
| Unidade de evidência (22 arquivos: shared, guardas, PDF, Tutor, as telas do aluno e do professor, a fila, o espelho) | ✅ 698 de 698 |
| E2E de evidência (`professor-discursiva`, `aluno-discursiva`, `professor-corrigir`, com a API de verdade, Chromebook e celular) | ✅ 70 de 70 (1,3 min) |
| Esteira do GitHub | conferida no fechamento, pelo Orquestrador (D78, D79): não entra no veredito |
| Revisões com veto registradas e aprovadas | ✅ as 15 tarefas e as 4 correções da spec têm rodada de todo revisor obrigatório, e a última de cada revisor com veto é APROVADO |

### 4. Achados

**Críticos**

- **C1** `apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts:135` e `:364`: teste vermelho. Saída: "expected
  { status: 200, codigo: undefined } to deeply equal { status: 503, … TEMPO_ESGOTADO }" (linha 142) e "expected undefined to
  be 'TEMPO_ESGOTADO'" (linha 378). Causa, conferida no banco de teste: `indisponibilidade` tinha a linha de 06/12 19:03 a
  12/12 11:27 (o ambiente parado por cinco dias, fechada na subida de hoje); o teste fabrica a tentativa com `iniciada_em`
  41 min atrás (`posicionar(id, ana, -41, -1)`), a queda real cai dentro dessa janela, e `limiteDaTentativa` devolve o
  tempo, como a regra 80 manda. O produto está certo; o teste depende de não haver queda da API registrada nos últimos
  41 min. O `beforeAll` guarda as indisponibilidades que já existiam e só apaga as novas no fim (`:83`, `:88`), mas não as
  tira do caminho; o precedente `apps/api/src/atividade/prova-online-aluno.int.test.ts:469` apaga as das últimas 3 h e
  `apps/api/src/tutor/tutor-trava-da-prova.int.test.ts:157` apaga todas antes do caso. Na esteira, com o banco vazio, passa;
  no portão local de quem acabou de subir o compose depois de uma pausa, cai. Correção: nos dois casos (e em
  `pulsar()`), tirar do caminho as indisponibilidades que terminam depois do `iniciada_em` fabricado (guardando-as para
  devolver no `afterAll`, como hoje), ou fabricar a tentativa depois da última queda; e um caso que prove o vermelho com uma
  queda antiga no banco. Intermitência de ambiente é achado, não desculpa: sem essa prova verde, a borda "o tempo da prova
  acaba no meio da redação" e a parte do RF8 sobre o limite ficam sem evidência.
- **C2** `apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts:235` (`questoes` =
  `jsonb_array_length(conteudo -> 'questoes')`) e `apps/web/src/areas/aluno/atividades.ts:101-117`
  (`resumoDaAtividade`, `detalheDaSituacao`): a lista de Tarefas do aluno conta só as objetivas. Na foto
  `aluno--aluno-atividades--computador.png`, a "Redação da vitrine (aberta)", que o aluno já respondeu ("Resposta salva",
  "1 de 1 questão com resposta" dentro da prova), aparece como "Química · 0 questões · Você respondeu 0 de 0. Dá para
  continuar de onde parou."; as outras duas, "0 questões". Na mista de 3 objetivas e 2 discursivas, quem marcou as
  objetivas lê "Você respondeu 3 de 3" com as duas discursivas vazias. É bug que a F6c trouxe (antes dela não havia
  atividade sem objetiva), numa tela que o aluno usa para responder (RF8), e diz a um menor o contrário do que ele fez.
  Está no `TODO.md:5696` (dono Implementador, "numa correção própria"), aberto pela correção
  `2026-12-06-situacao-da-redacao-no-aluno`, que corrigiu só a linha da aprovada. Correção: `questoes` e `respondidas` da
  lista contam também as discursivas (as respondidas pela `resposta_discursiva` com `texto ~ '\S'`, a mesma regra do
  gatilho), com o caso na integração da lista e em `atividades.test.ts`.

**Maiores**

- **M1** Critério de pronto "A carga do grupo em redação registrada contra os critérios da §7c (5.0)": a única corrida é a
  de ensaio da 5.0 (`5_task.md:72`, máquina em uso, WAL do minuto mais pesado 179 MB contra o teto de 205 MB). A corrida de
  registro com as condições do runbook está no `TODO.md:5590` (dono Orquestrador). Correção: a corrida de registro antes de
  fechar a spec, ou a decisão escrita de fechar sem ela (o WAL está a 13% do teto).

**Menores**

- `docs/mvp-rapido.md:149`: define o destaque `em_branco` como "nenhuma questão respondida"; desde a 6.0 é a prova inteira em
  branco, objetivas e discursivas. Documento histórico do MVP, mas está em `docs/`. Dono: Arquiteto (já anotado no
  `estado.md` para ir ao `TODO.md` no fechamento).
- `apps/web/src/areas/professor/atividades/aprovar.ts:238-240` (`corrigidosDoLote`): no lote sem objetiva com discursiva
  pendente o botão travado diz "Aprovar 0 correções" (foto `P`-aprovar-01a24d62-a13e…--computador.png), ao lado de "Falta 1
  discursiva"; a turma tem 1 aluno com a correção esperando. Lê como se não houvesse nada a aprovar. Dono: Implementador,
  junto da C2 ou da próxima tarefa que tocar Aprovar.
- `tasks/prd-discursiva-e-redacao/tasks.md:76-84`: as subtarefas 12.1 a 12.4 e 13.1 a 13.3 seguem `[ ]` com as tarefas
  `[x]`. Dono: Orquestrador, no fechamento.
- `apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts:65-71`: a cláusula `eq(atividadeAplicada.escolaId, …)`
  do `#noAlcance` não tem mutação própria (o vínculo confirmado também prende a escola); já registrado pelo
  `tenancy-guardian` na 2.0 e na 7.0. Dono: retro.

**Positivos**

- A conferência das pendentes no service com o gatilho do banco por baixo: tirar a do service ainda deixa o banco recusar
  (mutação 3). Defesa em profundidade que vale repetir onde há aprovação humana.
- A sentinela de ponta a ponta contra o modelo de mentira, com o Tutor, o Assistente e o Analista rodando de verdade, prova a
  D55 pelo caminho que a guarda estática não vê.

### 5. Conclusão

REPROVADA por dois críticos. C1 é um teste vermelho: a regra está certa no código, mas a prova dela depende do estado do banco
de teste, e caiu aqui; C2 é um bug de tela, já conhecido e deixado no `TODO.md`, que mostra ao aluno "0 questões" e "0 de 0"
na atividade com discursiva. Todos os outros RF têm código, teste efetivo e foto; as três mutações nos RF de maior risco
ficaram vermelhas; as revisões estão completas. Caminho até APROVADA: uma correção para C1 (o teste neutraliza a queda já
registrada) e uma para C2 (a lista conta as discursivas), cada uma com revisores e teste, e a corrida de registro da carga
(M1) ou a decisão escrita de fechar sem ela; depois, revalidação só desses pontos.

### 6. Pendências herdadas

- Dados que esta validação deixou no banco de teste (ambiente 0, sintéticos): na escola cheia da vitrine, a atividade
  "Redação da validação" (`01a26aad-4eb7-742d-9499-65cf75dc9560`), aplicada à 2ºB, respondida pelo aluno Caio, encerrada,
  corrigida, aprovada e **reaberta** (a versão 2 espera num lote substituto pendente). As semeadas pela vitrine não mudaram.
  Os workers do ambiente 0 foram parados para a integração e subiram de novo com o e2e.
- Commits `Fora do processo:` com código da spec: nenhum. Commits de código sem `(tarefa N.0)` nem `(correção <slug>)`:
  nenhum (os demais são merges das linhas).
- A revisão da spec existe (`revisao-spec.md`, aprovada na rodada 5).
- Do `TODO.md`, sem bloquear: a reescrita de `pendentesPorAplicacao`; a pergunta da regra 50 sobre a tela Aprovar, que rola
  a 1366 × 768 (medido aqui: 784 px na "Discursivas da vitrine (para corrigir)"); o byte NUL que dá 500 no `PUT` do texto
  (ainda não está no `TODO.md`: o `estado.md` o leva no fechamento, dono Implementador); `docs/mvp-rapido.md:149`.
