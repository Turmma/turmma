# Achados das revisões — `tasks/prd-prova-no-papel/revisao-spec.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## frontend-reviewer · 1ª rodada · AJUSTES NECESSÁRIOS · 2026-11-29 02:12:10 · `tasks/prd-prova-no-papel/revisao-spec.md`

VEREDITO: AJUSTES NECESSÁRIOS
Tela vista: não. A revisão é de spec e ainda não existe tela, então não há fotos. Li `prd.md`, `techspec.md` (§9, §5, §7c, §11), `cenarios.md` (§5), a regra 50, o `chunk-names.ts` e a seção 1.7 do `docs/interface.md`.

**Estados:** faltando. A Tech Spec garante os quatro estados só para o painel e a leitura (`cenarios.md` §5). Aplicar, Conferência, Lote, Aluno e "Lançar à mão" aparecem com "—" ou sem estado. Também não há texto para os erros `409 LEITURA_DIFERENTE`, `429` do PDF e falha de `GET /papel/folhas` na leitura.

**Acessibilidade:** implícito, e não há nada escrito. Faltam o aviso falado quando uma linha vira "Lida", "Confira" ou "Não enviada" (`aria-live`), o texto alternativo do recorte da conferência, o foco ao abrir e fechar a conferência e a leitura da folha por quem não enxerga a cor. Só a regra "estado em texto" está atendida (§5 de `cenarios.md`).

**Chromebook fraco:** parcial.
- A Tech Spec garante o que o leitor sobe: só código e letras, nada de imagem (RF6). Garante também a imagem reduzida a 1280 px (§5.3), o `import()` do leitor e o teto de 40 kB (§9, §11).
- Compressão antes do upload não se aplica, porque nada de imagem sobe.
- O resto fica implícito: web worker, fila de fotos, limite de memória, teste com throttling de rede e CPU e virtualização da lista.

**Celular (D51):** parcial.
- Garantido: o fluxo não exige o celular. A Tech Spec dá câmera do computador ou fotos (§9), a tela de leitura "em pé", e e2e nos projetos `celular` e `chromebook`.
- Implícito: alvo de toque, layout a 360 px da folha de baixo "Lançar à mão" (até 20 linhas × 6 opções) e os 6 botões da conferência.

**Ação oficial protegida:** parcial. Encerrar e desfazer têm confirmação escrita. Reimprimir, "Lançar à mão" (que troca o conjunto de respostas) e a escolha da leitura que vale (RF11) não têm.

**Bloqueantes** (referências à Tech Spec e a `cenarios.md`):

1. **RF14 sem fonte de dado (§4 e §9).**
   - O PRD pede "quantas estão em conferência" no painel.
   - `GET /papel/folhas` devolve só `falta|lida|manual`, e a conferência existe só no navegador (§5.3). O texto do painel em `cenarios.md` §5 também omite "em conferência".
   - Correção: dizer que a contagem de conferência é local à tela de leitura, ou mudar o RF14. Dizer também o que acontece com folhas em conferência se o professor sair da tela. Hoje a perda é silenciosa, e a confirmação do "Encerrar" só conta quem está sem tentativa.

2. **Ações que sobrescrevem ou invalidam sem decisão à vista (§9, `cenarios.md` §5).**
   - Falta a tela de RF11: mostrar as marcas gravadas (do `409`) ao lado das novas e deixar escolher.
   - "Reimprimir" invalida a folha antiga sem confirmação. Falta o texto, por exemplo "a folha atual deixa de valer".
   - "Lançar à mão" sobre um aluno já lido sobrescreve a leitura sem mostrar o que muda. A confirmação deve mostrar aluno, prova e a origem anterior.
   - Regra 50, item 8.

3. **Estados e erros de cinco telas faltando (§9, `cenarios.md` §5).**
   - Escrever carregando, vazio, erro e com dado para Aplicar, Conferência, Lote (origem), Aluno e Lançar à mão.
   - Escrever o texto do `409`, do `429` ("um PDF por vez", em português, com a ação) e da falha do `GET /papel/folhas` dentro da leitura.
   - Regra 50, itens 5 e 8 da seção "O que verificar".

4. **Desempenho do leitor sem desenho (§5.3, §9, §10).**
   - O `leitor/` é "puro, sem React", mas não diz onde roda. Em Chromebook fraco, 12 MP a 1280 px na thread principal trava a tela e o foco.
   - Falta: decodificação em worker, `createImageBitmap` com redução, fila sequencial para "Escolher fotos" (35 a 45 arquivos de vários MB) e liberação do bitmap.
   - Falta também dizer que o e2e `chromebook` roda com throttling de CPU e rede. RF10 só é medido na 12.0 (fotos reais), sem pré-condição na spec.
   - Regra 50, item 1.

5. **Acessibilidade e celular sem critério escrito (§9).**
   - Escrever: alvo de 44 px nos botões da conferência e em "Ler folhas" e "Encerrar", e de 24 px no resto.
   - A conferência em uma coluna a 360 px, e a folha de baixo "Lançar à mão" rolando dentro do contêiner, sem rolagem horizontal.
   - `aria-live` nas linhas da leitura e nome acessível no recorte (imagem).
   - Rótulo textual em cada estado (não só cor), foco visível e retorno do foco ao fechar a conferência.
   - Regras 50 itens 2a e 6.

**Recomendações:**
- Virtualizar a lista de leitura e a do painel acima de ~50 linhas. Uma turma de 45 cabe sem isso, mas a regra 50, item 1 pede a decisão escrita.
- Dizer se o teto de 40 kB do `leitor-folha-*` é gzip, e nomear o chunk conforme a convenção do `chunk-names.ts` (`parte-` ou `tela-professor-…`). Incluir na Tech Spec o teste do build que prova que o leitor e o `jsqr` não entram no primeiro carregamento.
- "Anulada (duas marcas)" (`cenarios.md` §5) é rótulo restrito: anulada também vale para rasura. Usar "Anulada (conta como erro)".
- Dizer o que fazer com a câmera aberta ao trocar de aba do navegador (parar o `getUserMedia`).
- O seletor de escola (D87) não se aplica à tela de leitura. Basta dizer que ela usa a escola ativa e que código de outra escola dá o mesmo aviso do RF7.
- O feed de agentes não se aplica.

Arquivos: `tasks/prd-prova-no-papel/techspec.md`, `tasks/prd-prova-no-papel/cenarios.md`, `tasks/prd-prova-no-papel/prd.md`.

## tenancy-guardian · 1ª rodada · REPROVADO · 2026-11-29 02:12:42 · `tasks/prd-prova-no-papel/revisao-spec.md`

VEREDITO: REPROVADO

Tabelas verificadas:
- `versao_da_prova` e `folha_resposta` (§3) são novas. As duas têm `escola_id` e `ano_letivo_id`, ids uuidv7 e FKs compostas com escola e ano.
- Em `atividade_aplicada`, `tentativa_atividade` e `resposta_atividade` só entram colunas ou valores novos. As três já têm escola e ano no schema atual (`packages/core/src/db/schema/tentativa-atividade.ts` e `packages/core/src/db/schema/resposta-atividade.ts`).
- `codigo` não é id, é segredo opaco de 60 bits. É único por `(escola, codigo)`.

Queries verificadas:
- **Aplicação:** o escopo da escola e do ano vem do contexto, no repository, com `turma_vinculada` (§6).
- **Código da folha:** a busca usa `escola_id` do contexto mais `atividade_aplicada_id` da rota (§6, §5 passo 4).
- **Rotina das provas vencidas:** é a consulta `@Unscoped` que já existe, com justificativa (`packages/core/src/atividade/provas-vencidas.repository.ts:27`). A spec só acrescenta o filtro `modo = 'online'` e não cria `@Unscoped` novo.
- **`escolaId` vindo do cliente:** nenhuma rota recebe. `aplicarAtividadeRequestSchema` só ganha `modo` e `versoes`.
- **Erro sem vazamento:** o `404 FOLHA_NAO_E_DESTA_PROVA` é um só para as cinco recusas (RF7). O `409 LEITURA_DIFERENTE` só sai depois de validar o código. O 403 para aluno e coordenação vem da matriz, não do objeto, então não revela se o registro existe.
- **Camada de rede:** as ações novas são só do professor. O teste genérico "a rede nunca tem alcance individual" (`packages/shared/src/permissao/matriz.test.ts:34`) já cobre as células novas.

Teste de isolamento: presente, mas uma linha é inútil, e falta uma dimensão inteira (o `alunoId`).

Bloqueantes:

1. **O `alunoId` na URL não tem autorização por objeto.** Onde: Tech Spec §4 (rotas `GET /papel/cadernos.pdf?alunoId=`, `POST /papel/folhas/:alunoId/reimpressao`, `PUT /papel/alunos/:alunoId/respostas` e `DELETE /papel/alunos/:alunoId/respostas`), §5 passo 1 ("Quem chega depois entra pela reimpressão") e §6.
   - **O que está errado:** a spec não diz que o `alunoId` precisa ser aluno da turma da aplicação. A §6 e a §2 de `cenarios.md` só trocam o id da aplicação, nunca o do aluno. A reimpressão para "aluno que entrou depois" cria uma folha nova, ou seja, cria a linha a partir do `alunoId` do cliente. O mesmo vale para o lançamento à mão, que cria a tentativa.
   - **O risco:** um professor com a aplicação dele pode passar o id de um aluno de outra turma da mesma escola. Com isso ele gera folha e PDF com o nome desse aluno, ou grava tentativa e respostas para ele. A FK composta com a escola só barra aluno de outra escola, e mesmo assim como erro `23503` cru.
   - **Correção exigida:**
     - Na §6, declarar que toda rota com `:alunoId` confere, no repository e dentro da mesma transação, que o aluno tem vínculo `aluno` `confirmado` e ativo na turma da aplicação, no ano do contexto (o padrão `alunosDaTurmaEntre`). Desfazer e lançar à mão exigem também folha ativa ou tentativa nessa aplicação.
     - Fora disso, a resposta é `404` com o corpo idêntico ao de id inexistente.
     - Na §2 de `cenarios.md`, acrescentar os casos "professor de A, aplicação dele, `alunoId` de outra turma da escola A" e "`alunoId` da escola B", nas quatro rotas, cada um com a mutação "tirar a checagem do vínculo do aluno".

2. **A mutação declarada na primeira linha do isolamento não derruba o teste.** Onde: `cenarios.md` §2, linha 1, e Tech Spec §6.
   - **O que está errado:** o caso é "professor de A lê código de B, com o id da aplicação de A", e a mutação declarada é "tirar `escola_id` do `where` do código". Sem essa cláusula, o `where` ainda filtra por `atividade_aplicada_id = A`. A folha de B pertence à aplicação de B, então a resposta continua `404` e o teste continua verde.
   - **Correção exigida:** trocar a mutação dessa linha por "procurar o código só por `codigo`", sem escola e sem aplicação, que de fato deixa o teste vermelho. Ou então registrar que o `escola_id` ali é redundância defensiva, já provada pelo escopo da aplicação (linha 2) e pela unicidade do UUID, e tirar a linha do papel de teste da cláusula de escola.

Recomendações:
- Na §3, escrever explicitamente que a FK de `folha_resposta.aluno` é composta `(escola_id, aluno_id)`, como na `tentativa_atividade`, e não só "aluno on delete cascade".
- No caso "aluno e coordenação nas rotas novas" (`cenarios.md` §2, linha 5), incluir a rede, mesmo que o teste genérico da matriz já a cubra.
- Na §5, dizer que lançar à mão, desfazer e reimprimir passam pela mesma trava da leitura: `FOR SHARE` na aplicação aberta, de modo papel, do professor. Assim os três ficam presos a "até encerrar" pelo mesmo caminho e o `404` sai igual.

Arquivos auditados:
- `tasks/prd-prova-no-papel/techspec.md`
- `tasks/prd-prova-no-papel/cenarios.md`
- `tasks/prd-prova-no-papel/prd.md`

## conformidade-reviewer · 1ª rodada · REPROVADO · 2026-11-29 02:13:50 · `tasks/prd-prova-no-papel/revisao-spec.md`

VEREDITO: REPROVADO

Caminhos de escrita em Nota: nenhum. A Tech Spec não grava `Nota` em nenhum caminho: o PRD diz "Sem `Nota` (D46)" na §3 e na §6, o modelo de dados (§3) não tem tabela nem coluna de nota, a §8 não usa IA e a §4 só tem rotas de leitura, lançamento à mão, desfazer, encerrar e segunda chamada. Todos com autor humano? Sim, porque não existe caminho nenhum.

Decisão autônoma sobre aluno: ausente. A segunda chamada (RF18, §4) convoca quem ficou sem folha, mas é o professor que abre; a anulada conta como erro só por escolha do professor na conferência (RF8). Nada decide aprovação, reprovação ou encaminhamento.

Aprovação registrada: falta no registro da conferência e do lançamento à mão (bloqueante 1). O que vai ao aluno continua passando pelo lote da F6 (D33, D56; §5 passo 5 e §7b), e o resultado só sai depois da aprovação (RF17, com teste de 404 antes). A exceção da D47 não se estende ao papel, que nem tem agente.

Supervisão do tutor: ok. O Tutor não muda. A trava durante a prova vale para o papel pela consulta que já existe, `avaliativaAberta` em `apps/api/src/tutor/tutor.repository.ts:242-308`: ela filtra por avaliativa aberta e janela, sem olhar o `modo`. Como a tentativa do papel não tem `limiteBaseEm`, a trava termina no `fecha_em`. Falta um cenário que prove isso (recomendação 1).

Autonomia declarada e visível: sim. A leitura é algoritmo sem modelo (§8, AIA §1.10) e não é função de agente. A correção continua sendo `correcao_de_objetiva`, nível 2. O texto dela em `packages/shared/src/time/funcoes.ts:43-50` já serve para o papel. Nível 3 e nível 4 não entram.

**Item a item da lista**

1. **Nota com autor humano:** não se aplica, a Tech Spec garante que não há `Nota`.
2. **Decisão autônoma sobre o aluno:** garantido, ausente.
3. **Aprovação registrada:** o lote está garantido (§5.5, §7b, RF16). O autor da conferência e do lançamento à mão está implícito (bloqueante 1).
4. **Tutor supervisionado:** não muda. A trava está implícita, mas é coberta pelo código atual (recomendação 1).
5. **Autonomia declarada:** não se aplica, a leitura não é agente.
6. **Auditoria:** garantida para desfazer e para leitura substituída (§7). Falta no lançamento à mão por cima de uma leitura (recomendação 2).
7. **Supervisão não é vigilância:** garantido. Nada de caligrafia nem de texto livre (N22), a origem não vira medida (N23), a imagem fica só na memória do aparelho (N20, RF6), nada de saída da aba no papel (cenário "saidas-da-aba recusados").
8. **D55:** garantido. Só objetiva, sem área de texto, discursiva fora (F6c).
9. **Medir o professor:** garantido. A métrica é por escola, nunca por professor (PRD §9), e N23 proíbe somar a origem por professor.

Bloqueantes:

1. **Tech Spec §3 (`resposta_atividade + origem text?, registrada_por uuid?`) e `cenarios.md` §1.**
   - **O que está errado:** o PRD §6 diz que "conferir, lançar à mão e desfazer são atos do professor, com autor e hora". A §7b da Tech Spec e a §8b do PRD contam a conferência como o primeiro ponto da validação humana, e a D56 exige que essa validação seja documentada. Mas no desenho `registrada_por` é opcional e nada liga essa coluna à `origem`. Assim, uma resposta com `origem = 'conferida'` ou `'manual'` pode ser gravada sem autor. Nenhum cenário confere que `registrada_por` é o professor da sessão. A regra 70 manda garantir isso pela estrutura e não pela disciplina, e hoje a regra fica sem teste que a prove.
   - **Correção exigida, na §3:**
     - um check `(origem is null) = (registrada_por is null)`, com a FK composta pela escola;
     - o que acontece com `registrada_por` quando a conta do professor é eliminada, sem quebrar o check (por exemplo, o padrão de `incidente.confirmado_por`, ou um autor que se mantém);
     - um parágrafo dizendo que `registrada_por` vem do contexto autenticado, nunca do corpo.
   - **Correção exigida, em `cenarios.md`:** um caso de integração mostrando que leitura, conferida e manual gravam `registrada_por` igual ao professor da sessão, e que um insert com `origem` e sem autor é recusado pelo banco. As mutações que derrubam: tirar o check, e gravar `registrada_por` nulo no `PUT /papel/leituras`.

Recomendações:

1. **Trava do Tutor no papel.** O PRD §6 diz que "o dia e o horário travam o Tutor só durante a prova", mas nenhum cenário prova isso. Sugiro um caso de integração em `cenarios.md` com três momentos: Tutor travado entre `abre_em` e `fecha_em` da prova no papel, destravado depois do `fecha_em` mesmo com folhas já lidas, e destravado com a prova ainda aberta antes do encerramento. A mutação seria acrescentar `modo = 'online'` ao filtro de `consultaDasAvaliativasAbertas`. É fácil cair nisso por analogia com a mudança que a §2 faz em `provas-vencidas.repository.ts`.
2. **Auditoria do lançamento à mão por cima de uma leitura.** A §4 diz que `PUT /papel/alunos/:alunoId/respostas` "troca o conjunto". Por cima de uma leitura que já existe, isso faz o mesmo que o `substituir` do RF11, que é auditado em `prova_papel.leitura_substituida`, mas sem deixar auditoria. Sugiro auditar também esse caso, ou exigir desfazer antes de lançar à mão.
3. **Aviso de IA no caderno.** O precedente que a Tech Spec cita para o PDF, `apps/api/src/artefato/pdf-do-artefato.ts:22-23,232`, tem o aviso de IA (regra 70, item 4a). A §5 passo 2 e o RF2 não dizem se o caderno do aluno leva esse aviso. Melhor decidir na Tech Spec e manter o mesmo critério da prova online.
4. **Labels das métricas.** Na §7c, `prova_papel.leitura` e `prova_papel.pdf.duracao` deveriam declarar que o único label é `escola_id`, nunca professor nem aluno, como em `apps/api/src/tutor/trava-duration.ts`. Isso deixa D45, D64 e N23 explícitos.
5. **N23 sem teste.** As contagens de origem em `validacao_do_lote` (RF16) não deveriam ser somadas por professor em nenhuma consulta de governança ou do dossiê. Hoje isso só se confere lendo as consultas (AIA §1.10). Um cenário que garanta isso fecharia a lacuna.
6. **Papel só com objetiva.** Uma linha na §3 ou no check de aplicar dizendo que `modo = 'papel'` só aceita artefato `atividade_objetiva`. Assim a F6c não abre papel com discursiva sem reabrir a AIA (N22) e a D55.

Os arquivos lidos foram `prd.md`, `techspec.md` e `cenarios.md` em `tasks/prd-prova-no-papel/`, e a §1.10 de `docs/aia/correcao-de-objetiva.md`.

## privacy-guardian · 1ª rodada · REPROVADO · 2026-11-29 02:13:54 · `tasks/prd-prova-no-papel/revisao-spec.md`

VEREDITO: REPROVADO

Esta é a revisão da spec (PRD, Tech Spec, cenários, as linhas novas de `docs/lgpd.md` e a D89), e não de código. Ela fica reprovada por três bloqueantes. Os três são pequenos, mas a spec deixa implícitas regras que têm veto.

**Campos pessoais tocados:**
- Nome do aluno no PDF e em `GET /papel/folhas`.
- Respostas (`resposta_atividade`, agora com `origem`, `registrada_por` e a alternativa nula como "anulada").
- `folha_resposta`, com aluno, versão e código opaco.
- A imagem da folha, que não sai do aparelho.
- O PDF de cadernos.
- As contagens de origem no registro da validação.

**Fora da tabela de dados do docs/lgpd.md:** nada. As quatro linhas novas estão lá, com finalidade, base e retenção. Uma delas, porém, não é exata: a da imagem diz que ela "existe só na memória da página". Isso não vale quando as fotos vêm da galeria (bloqueante 3).

**Autorização por objeto:** falha em `/papel/folhas/:alunoId/reimpressao`, `/papel/alunos/:alunoId/respostas` (PUT e DELETE) e `/papel/cadernos.pdf?alunoId=` (bloqueante 1). A aplicação é conferida pelo vínculo (§6). Já o `alunoId` da rota não é conferido contra a turma da aplicação.

**Logs:** limpos. A §7 diz "só ids e contagens", e as métricas da §7c não levam aluno. O `codigo` e o `alunoId` aparecem no caminho da URL, mas são identificadores, e a regra permite.

**Auditoria:**
- Presente para `prova_papel.respostas_desfeitas` e `prova_papel.leitura_substituida`, por alvo (D85) e sem letras (§7).
- Ausente quando o lançamento à mão troca uma leitura que já existe. Ausente também a trava de prova encerrada no lançamento e no desfazer (bloqueante 2).

**Envio externo:** nenhum. Não há IA (§8) nem provedor, e por isso não se aplica `ExecucaoAgente`. Para o servidor sobem só o código e as marcas, e o schema `strict` recusa campo a mais (cenários RF6).

**Seed/fixture:** sintético. São a turma sintética e as fotos da 12.0 "sem aluno real" (cenários §3). Fica uma recomendação sobre o EXIF.

### Item a item

**Coleta**
- **Tabela de dados:** garantida (§7, mais as linhas em `docs/lgpd.md`).
- **Campos proibidos para aluno:** garantido. Nenhum é criado. A folha não tem área de texto e nada lê o que foi escrito à mão (AIA N22).
- **Adaptação em vez de diagnóstico:** não se aplica. O caderno ampliado foi adiado para a F9 (PRD §3).

**Exposição**
- **DTO explícito:** garantido (§4 e §7). Nenhuma rota devolve versão, ordem ou gabarito, e o aluno recebe o resultado sem `versao` nem `origem` (RF17).
- **Autorização por objeto:** falha. Ver o bloqueante 1.
- **404 igual para inexistente e sem permissão:** garantido para o código: `404 FOLHA_NAO_E_DESTA_PROVA` tem corpo idêntico nas cinco recusas (cenários RF7).
- **Bucket privado e URL assinada:** não se aplica. Nada vai a storage. O PDF sai em memória, como `attachment` com `no-store`. O plano B da §13 (job com URL assinada de 5 minutos) está declarado.
- **Convite:** não se aplica. O código da folha tem 60 bits de `crypto.randomBytes`, é invalidado na reimpressão e recusado depois do encerramento. É o que vale aqui.
- **Exportação:** não se aplica. O PDF é a lista da turma do próprio professor, com finalidade operacional.
- **Erro sem stack trace e sem dado:** garantido. Os erros são tipados, e o `409` devolve as marcas só ao professor dono da prova.

**Log e rastro**
- **Logs:** limpos (§7).
- **Auditoria:** parcial. Ver o bloqueante 2.

**IA**
- Não se aplica: não há IA na leitura nem na correção (D83).

**Ciclo de vida**
- **Exclusão e eliminação:** garantidas. `folha_resposta` é `trabalho_do_aluno`, com `on delete cascade` no aluno, e `versao_da_prova` não tem pessoa. O arquivo do titular traz a folha e a origem, deixando de fora `codigo` e `registrada_por`, como no precedente.
- **Retenção:** garantida, pela da tentativa, configurável por escola.

**Pergunta de fechamento:** o código responde. O arquivo do titular passa a ter a folha (versão e datas) e a origem de cada resposta. A auditoria por alvo cobre desfazer e substituir, e nada é enviado a terceiro. O que o sistema não alcança são as fotos que ficam na galeria do professor, e é por isso que o mapa precisa dizer isso (bloqueante 3).

### Bloqueantes

1. **Techspec §4 e §6, e cenarios.md §2: o `alunoId` da rota não é conferido contra a turma da aplicação.**
   - **O problema:** o banco só garante que o aluno é da escola. O próprio repository diz isso em `apps/api/src/atividade/atividade-aplicada/acompanhamento.repository.ts:152`. A §5.1 ainda manda o aluno que chega depois "pela reimpressão", ou seja, a reimpressão cria folha para um `alunoId` que não tinha nenhuma.
   - **O ataque:** o professor da turma 3ºA troca o `alunoId` pelo de um aluno do 1ºB, da mesma escola. Ele recebe um PDF com o nome, a turma e o caderno desse aluno, e pode criar tentativa e respostas para ele na prova dele.
   - **Correção exigida:** a §6 deve dizer que `reimpressao`, `respostas` (PUT e DELETE) e `cadernos.pdf?alunoId=` resolvem o aluno por `alunosDaTurmaEntre` (vínculo `confirmado`, conta ativa, turma da aplicação). PUT e DELETE também podem resolver pela folha ativa da aplicação. Fora disso, a resposta é o mesmo `404` do inexistente. Os cenários §2 devem ganhar o caso "aluno de outra turma da mesma escola, nas quatro rotas: `404`", com a mutação "conferir o aluno só pela escola".

2. **Techspec §4, §5 e §7c(c), e cenarios.md: o lançamento à mão e o desfazer não têm a trava da prova aberta, e o lançamento por cima de uma leitura não é auditado.**
   - **A trava:** o `FOR SHARE` na aplicação "aberta, papel, do professor" e a recusa depois do encerramento só estão escritos para o `PUT /papel/leituras` (§5.4 e corrida c). O PRD (RF12, §4 "não pode mudar leitura depois de encerrar") pede a mesma coisa para lançar e desfazer. Do jeito que está, as respostas de um aluno mudam depois do lote, sem rastro.
   - **A auditoria:** o `PUT /papel/alunos/:alunoId/respostas` "troca o conjunto". Sobre uma tentativa já lida, é o mesmo ato que a `leitura_substituida`, e escapa da auditoria que a própria spec exigiu.
   - **Correção exigida:**
     - a §5 deve ganhar o passo de lançar e desfazer com a mesma trava e o mesmo `404` depois do encerramento;
     - a §7 deve auditar como `prova_papel.leitura_substituida` (ou uma ação própria, por alvo e sem letras) o lançamento à mão sobre tentativa que já existe;
     - os cenários devem ganhar "lançar e desfazer depois de encerrar: `404`, respostas intactas" e "lançar sobre leitura: auditado", com as mutações correspondentes.

3. **`docs/lgpd.md` (linha da imagem da folha), PRD RF6, AIA N20 e Techspec §9 (Leitura): a promessa "nada da prova fica no aparelho" vale só para a câmera dentro da página.**
   - **O problema:** "Escolher fotos" (`input file multiple`) lê fotos que o professor tirou com o app de câmera. Essas fotos já estão na galeria dele, com o nome impresso de menores, e muitas vezes vão para o backup em nuvem fora do Brasil (Google Fotos, iCloud). O mapa de dados afirma algo que o desenho não garante, e o próprio produto oferece esse caminho.
   - **Correção exigida:**
     - a linha de `docs/lgpd.md` e o N20 devem declarar que a foto escolhida da galeria é criada fora do produto e fica sob a orientação da escola;
     - a câmera da página deve ser o caminho principal. No celular, o seletor deve usar `capture="environment"` quando houver;
     - a tela de leitura por fotos deve mostrar um texto fixo, nos cenários §5, por exemplo: "Essas fotos têm o nome dos alunos. Apague-as do aparelho e da nuvem depois da leitura.";
     - um cenário de tela deve provar esse texto.

### Recomendações
- As JPEGs da 12.0 em `apps/web/src/areas/professor/prova-no-papel/leitor/__fixtures__/` vão para um repositório público. Tire o EXIF antes do commit (GPS e aparelho são dado do Joaquim) e recorte a foto na folha (cenarios.md §3).
[… 11 linhas cortadas]

## test-engineer · 1ª rodada · REPROVADO · 2026-11-29 02:14:51 · `tasks/prd-prova-no-papel/revisao-spec.md`

VEREDITO: REPROVADO

Cenários exigidos:
- **Caminho feliz:** aplicar no papel, imprimir, ler, conferir, encerrar e aprovar o lote, em e2e nos projetos `chromebook` e `celular`.
- **Cada RF1 a RF18, cláusula por cláusula.** Por exemplo, "até encerrar" em RF4 e RF12, e "quantas estão em conferência" em RF14.
- **Os 11 casos de borda do PRD §7.** Inclui: aluno que entrou depois, aluno transferido, dois alunos com o mesmo nome, marca no caderno e não na folha, colegas que trocaram de folha, feriado, câmera negada e função de correção suspensa.
- **Permissão:** o professor não vê a versão de ninguém nem muda a leitura depois de encerrar. Aluno e coordenação recebem 403 nas rotas novas.
- **Isolamento:** a escola B; o mesmo professor em outra turma ou em outra disciplina; o `alunoId` de fora da turma; a escola sem ano letivo em curso; o vínculo encerrado numa turma e aberto em outra.
- **Corridas em paralelo, com a ordem forçada:** leitura × leitura, leitura × reimpressão, leitura × encerrar, lançar à mão ou desfazer × encerrar, mudar o dia × leitura, aplicar duas vezes, reimprimir duas vezes, dois PDFs do mesmo usuário (o 429).
- **O conjunto fixo de fotos (regra 40),** com amostra e taxa declaradas, no conjunto gerado e no real.

Cobertos:
- **RF1:** as contagens 8, 8, 7, 7.
- **RF2:** sem explicação, sem "versão", em ordem alfabética, com a ordem da versão no PDF.
- **RF3:** o QR traz só o código.
- **RF4:** o código antigo dá 404.
- **RF5:** três fotos fixas dão "Lida: <nome>".
- **RF6:** schema `strict` e armazenamento do navegador vazio depois da leitura.
- **RF7:** o mesmo 404, com corpo idêntico, nas cinco recusas.
- **RF8:** o conjunto gerado declara amostra e taxa: 200 folhas (120 boas, 80 com dúvida), zero letra errada sem conferência, ao menos 90% das boas sem conferência, semente fixa, resposta esperada vinda do gerador.
- **RF9:** inclinação, perspectiva, sombra e as mensagens.
- **RF11, RF12, RF13, RF14:** cobertos no essencial.
- **RF15:** posições diferentes no caderno e a anulada contando como erro.
- **RF16, RF17, RF18:** cobertos.
- **A rotina das vencidas:** não lista a prova no papel.
- **Isolamento (cenarios §2):** escola B, outra aplicação e professor sem vínculo.
- **Corridas (cenarios §4):** as três primeiras, com a ordem forçada e a troca que deixa o teste vermelho.
- **IA:** nenhuma, então não há provedor a falsear.

Bloqueantes:

1. **Escola sem ano letivo em curso** (Tech Spec §4, §6; cenarios §2). Nenhuma das seis rotas novas tem esse cenário: GET `folhas`, GET `cadernos.pdf`, POST `reimpressao`, PUT `leituras/:codigo`, PUT e DELETE `respostas`. O aplicar com `modo = 'papel'` também não. O precedente já existe em `apps/api/src/atividade/segunda-chamada.int.test.ts:415` e em `prova-online.int.test.ts:393`.
   - Correção: uma linha por rota em cenarios §2, esperando 404 sem gravar, com a mutação "trocar `requireAnoEmCurso()` pelo ano da aplicação".

2. **Vínculo encerrado numa turma e aberto em outra** (cenarios §2). Só existe o caso "sem vínculo", e esse não pega o filtro de estado do vínculo. O precedente está em `segunda-chamada.int.test.ts:399`.
   - Faltam dois casos: o professor com o vínculo encerrado na turma X e aberto na Y, usando a aplicação de X (404); e o professor com vínculo na turma da aplicação, mas em outra disciplina (404, o caso "duas disciplinas na mesma turma").
   - Mutações: "tirar `estado = 'confirmado'` do exists" e "ignorar a disciplina no exists".
   - Do lado do aluno, falta a borda do PRD §7 "transferido depois da prova": a folha lida grava na turma de origem, e a prova da turma nova não a vê. Falta também o RF1 "cada aluno ativo": aluno com matrícula encerrada não recebe folha. Mutação: "não filtrar aluno ativo ao distribuir".

3. **Autorização pelo `:alunoId`** (Tech Spec §4, §6). As rotas `reimpressao` e PUT/DELETE `respostas` recebem `alunoId`. Não há caso com a aplicação de A e um `alunoId` de outra turma do mesmo professor ou da escola B.
   - Correção: 404 sem gravar, com a mutação "não exigir o aluno na turma da aplicação".

4. **"Mudar a leitura depois de encerrar"** (PRD §4, uma permissão negada). Só o PUT `leituras` está coberto, pelo RF7. O PUT e o DELETE `respostas` e a `reimpressao` depois do encerrar não têm teste. A Tech Spec §5.4 também não diz que trava o lançamento à mão e o desfazer tomam.
   - Correção: definir a trava na §5 e adicionar duas coisas: o caso 404 depois de encerrar, para as três rotas, e as corridas "lançar à mão × encerrar" e "desfazer × encerrar" em cenarios §4, com a ordem forçada (`esperarNaTrava`) e a mutação "tirar o `FOR SHARE`".

5. **Feriado: "muda o dia enquanto nenhuma folha foi lida"** (PRD §7). Não há teste nem mutação, e a Tech Spec não diz em que rota isso entra.
   - Correção: um caso de integração que muda a janela antes da primeira leitura e é recusado depois dela, com a mutação "tirar a condição de nenhuma tentativa". Mais a corrida "mudar o dia × leitura" em §4, com a ordem forçada.

6. **"O dia e o horário travam o Tutor da turma só durante a prova"** (PRD §6). A Tech Spec não fala do Tutor e os cenários não o testam. O repository atual trava "até o limite dele, o que vier depois", pela tentativa (`apps/api/src/tutor/tutor.repository.ts:275`). No papel, a tentativa nasce na leitura, depois da aula, e o lock pode voltar ou se estender.
   - Correção: em `tutor-trava-da-prova.int.test.ts`, provar que o Tutor fica travado dentro da janela da prova no papel e destravado depois do `fecha_em`, mesmo com folha lida e a prova ainda aberta. Mutação: "usar o limite da tentativa no papel".

7. **Função de correção suspensa** (PRD §7). Não há teste para "ler e lançar continuam; encerrar não corrige".
   - Correção: um caso de integração, com a mutação "não consultar a suspensão no encerrar do papel".

8. **Dois alunos com o mesmo nome** (PRD §7). Não há teste.
   - Correção: integração ou e2e com duas "Ana Souza" na turma. O código de cada uma resolve o `alunoId` certo, e "Lida:" mostra o nome como a lista da turma o mostra. Mutação: "resolver o aluno pelo nome".

9. **Aluno que entrou depois da impressão** (PRD §7, RF4). A Tech Spec §5.1 diz que ele "entra pela reimpressão", mas não diz qual versão ele recebe, já que ainda não tem folha.
   - Correção: definir a versão (por exemplo, a de menor contagem) e testar a `reimpressao` para o aluno sem folha. A folha é criada, a versão segue a regra definida e o sorteio continua equilibrado. Mutação: "versão fixa 1".

10. **Bolinha meio preenchida** (PRD RF8, cenarios §3). O PRD manda à conferência. Com a faixa da Tech Spec §5.3 (≥ 0,45 é "preenchida"), uma bolinha meio cheia (cerca de 0,5) vira letra. O conjunto gerado só desenha dúvida entre 0,2 e 0,4, e por isso não vê o conflito.
   - Correção: pôr no conjunto bolinhas meio preenchidas (meia lua, e fração entre 0,45 e 0,6), com a conferência como resultado esperado. Depois, ajustar a faixa ou a definição na §5.3 até o teste passar.

11. **Conjunto real sem amostra nem taxa declaradas** (cenarios §3, Tech Spec §10). "~24 folhas" não é uma amostra fixa. Também não se diz quantas são boas e quantas são de dúvida, qual taxa vale para esse conjunto, nem se ele roda como teste vermelho no portão.
   - Correção: número exato e composição (N boas, M de dúvida, por condição), com a taxa em número absoluto. Por exemplo: "0 letras erradas sem conferência; ao menos ⌈0,9·N⌉ boas sem conferência". O conjunto roda na unidade e falha como qualquer teste.

12. **RF3, "sem relação com versão ou aluno"** (cenarios §1, linha RF3, a do código). A mutação "gerar o código a partir de aluno e versão" sobrevive ao teste. Um hash de `(aluno, versão)` dá 12 caracteres de Crockford, todos diferentes e sem prefixo em comum. O critério "maior que o acaso" também não é verificável.
   - Correção: provar que o código não se reproduz. O mesmo aluno, na mesma versão, em duas aplicações ou na reimpressão, recebe códigos diferentes. Mutação: "código = base32(sha256(alunoId‖versão))".

13. **RF15 com as alternativas embaralhadas** (cenarios §1, linha RF15). O caso cobre só a posição da questão. Falta: com "embaralhar alternativas" ligado, a mesma alternativa lógica, marcada com letras diferentes em cada versão, corrige igual. Mutação: "converter a questão e não a alternativa".

14. **O 409 `LEITURA_DIFERENTE` e os DTOs entregam a versão?** (PRD §4: o professor não pode ver a versão; Tech Spec §4). Se o 409 devolve "as marcas gravadas" na numeração original, comparar com o que foi enviado revela a ordem da versão. Nenhum cenário confere isso.
   - Correção: um caso que exige o 409 na posição do caderno, igual ao primeiro envio.
   - Mais um teste de contrato: nenhuma resposta das rotas novas, nem do `GET /correcao`, traz `versao`, `ordem` ou `gabarito`. Mutação: "incluir `versao` no item de `GET /papel/folhas`".

15. **Autor dos atos do professor** (PRD §6: "com autor e hora"; Tech Spec §3, a coluna `registrada_por`). Não há teste de que a resposta lida, conferida ou lançada à mão grava `registrada_por` com o professor do contexto. Também não há teste de que o gatilho `exigir_equipe_da_escola` recusa um uuid de aluno.
   - Correção: um caso de integração, com a mutação "gravar `registrada_por` nulo".

16. **Checks do banco sem bloco próprio** (Tech Spec §3; cenarios §1, linha 10). O RF1 espera "400 com o campo". Isso é a validação do serviço ou do schema, e não o check do banco. A mutação "tirar o check `papel ⇒ avaliativa`" deixa esse caso verde.
   - Correção: uma mutação por camada. No serviço, um 400 por campo: `duracaoMin`, sem janela, `avaliativa = false`, `versoes` fora de 1 a 4, online com `versoes`. No banco, um INSERT direto que dá `23514`, para cada check novo: `papel ⇒ …`, `online ⇒ versoes nulo`, `alternativa nula só com origem`.
[… 41 linhas cortadas]

## infra-guardian · 1ª rodada · REPROVADO · 2026-11-29 02:15:30 · `tasks/prd-prova-no-papel/revisao-spec.md`

VEREDITO: REPROVADO
Caminho quente tocado: prova (rotina das vencidas e o alerta dela), tutor (a trava da avaliação), migration
Rate limit: ok. O `rl:u` (120 por minuto) e o `rl:e` cobrem as 45 leituras e não há limite por IP. O limite do PDF citado na Tech Spec não existe (bloqueante 1).
Fila e prioridade: problema. O PDF é síncrono no processo da API e não tem limite por escola (bloqueante 1).
Concorrência: corrida em §7c "Corridas", no lançamento à mão e no desfazer (bloqueante 2)
Índice e paginação: ok
Degradação de IA: não se aplica
Migration: bloqueante (a volta do código, bloqueante 3)
Métrica e alerta: faltando (o alerta "Prova vencida ainda aberta" fica sem teste do filtro, bloqueante 4)

Bloqueantes:

1. **Tech Spec §7c, "Limite por escola", com §5 passo 2 e §11 (regra 00, item 4).**
   - **O que está errado:**
     - O "um por usuário por vez (`429`), pelo contador do PDF do artefato" não existe. `GET /artefatos/:id/pdf` (`apps/api/src/artefato/artefato.controller.ts:82`) não tem contador, e entre os baldes `rl:*` do código não há nenhum de PDF.
     - O `pdfkit` em memória ocupa o event loop da instância da API. Com 45 cadernos e folhas são perto de 90 páginas, e o teto declarado é 2 s.
     - A impressão acontece antes da aula, em horário letivo, às 7h20, no mesmo minuto da rajada de login. Sem limite por escola e por instância, dez professores imprimindo travam o login e o Tutor das outras escolas. Isso viola a regra 80, item 3.
     - Por isso "Caminho quente? não" está errado para o PDF.
   - **Correção exigida:**
     - Criar o limite em Redis, com validade: um PDF por usuário e um teto por escola e por instância, com `429` tipado.
     - Gerar caderno por caderno, devolvendo o event loop entre um aluno e outro (`setImmediate`).
     - A medida da 3.0 passa a incluir o atraso do event loop, não só a duração. Se passar do teto, vira job na fila `normal`, como a §13 já prevê.
     - Teste: o segundo PDF simultâneo do mesmo usuário recebe `429`, e o da mesma escola acima do teto também.

2. **Tech Spec §7c, "Corridas", e cenarios.md §4.**
   - **O que está errado:**
     - Só a leitura tem trava declarada (`FOR SHARE` na aplicação, `FOR UPDATE` na folha).
     - `PUT /papel/alunos/:alunoId/respostas`, que troca o conjunto, e o `DELETE` não declaram trava nenhuma. Ficam no padrão "busca, verifica, grava" em quatro corridas:
       - **Manual × leitura do mesmo aluno:** duas tentativas, ou `23505` cru na chave da tentativa.
       - **Manual × manual (clique duplo):** os dois apagam e os dois inserem, o que dá conjunto misturado ou `23505`.
       - **Manual ou desfazer × encerrar:** grava depois do lote corrigido, o que o PRD §4 proíbe.
       - **Desfazer × leitura.**
     - A ordem das travas também não está declarada. Se a reimpressão travar a folha antes da aplicação, há impasse (`40P01`) com a leitura e o encerrar enfileirado.
   - **Correção exigida:**
     - Todo caminho que escreve faz, na mesma transação, `FOR SHARE` na aplicação (aberta, papel, do professor) e depois `FOR UPDATE` na folha ativa do aluno. Essa ordem fica escrita na §7c e vale também para a reimpressão.
     - O manual e o desfazer conferem a tentativa debaixo da trava.
     - Em cenarios.md §4, uma linha para cada corrida, com a ordem forçada e a mutação que tira a trava: manual × leitura, manual × manual, manual × encerrar e desfazer × encerrar.

3. **Tech Spec §7c, "Migration e volta" (regra 80, item 9).**
   - **O que está errado:** a análise cobre só a rotina das vencidas. O código anterior, lendo linhas `modo = 'papel'`, também:
     - deixa o aluno começar a prova no papel online. O `comecar` antigo aceita avaliativa com janela e `duracao_min` nulo.
     - lê `resposta_atividade.alternativa` nula na correção, no diagnóstico e no arquivo do titular, que a tipam como `not null`.
     - mostra ao professor a prova no papel como prova online.
   - **Correção exigida:**
     - Listar essas consequências na §7c.
     - Proteger no banco o que dá para proteger, porque o código antigo não muda. Exemplo: um gatilho que recusa tentativa em aplicação `modo = 'papel'` sem `envio = 'papel'`, o que fecha o `comecar` antigo.
     - O que não der para proteger vai para o parágrafo do runbook, com o passo de reverter.
     - Um teste de migration que prova o gatilho.

4. **cenarios.md §1, linha "a rotina das provas vencidas não lista prova no papel", com Tech Spec §2 (`provas-vencidas.repository.ts`).**
   - **O que está errado:**
     - Com a rotina cega ao papel, a prova no papel fica `aberta` dias depois do `fecha_em`. Isso passa a ser o estado normal.
     - O mesmo repository alimenta três consultas: `escolasComProvaVencida`, `vencidasDaEscola` e `abertasComJanelaVencidaHa`. A última é a do medidor `prova.aberta_alem_do_fim` (`apps/worker/src/prova-aberta-gauge.ts`), que dispara o alerta "Prova vencida ainda aberta".
     - O cenário tem uma mutação só. Se o filtro faltar em `#abertasAte`, o operador recebe alerta falso por toda prova no papel, de madrugada.
   - **Correção exigida:** um caso e uma mutação por consulta, com a prova no papel vencida:
     - a rotina não grava job;
     - o job da escola não a encerra;
     - o medidor não a conta.

5. **cenarios.md, falta o caso, e Tech Spec §3 e §5 (PRD §6: "travam o Tutor da turma só durante a prova"; regra 30, item 10).**
   - **O que está errado:**
     - A trava do Tutor (`apps/api/src/tutor/tutor.repository.ts:289`) olha a avaliativa `aberta` e solta no `fecha_em` só se a tentativa não tem `limite_base_em`.
     - Na prova no papel, `aberta` além do `fecha_em` é o normal, e a leitura cria tentativa. A Tech Spec não diz que a tentativa lida fica com `limite_base_em` nulo, e nenhum teste prova que o Tutor trava na janela e solta depois dela.
   - **Correção exigida:**
     - Escrever na §3 que a tentativa `envio = 'papel'` tem `limite_base_em` nulo.
     - Em cenarios.md, dois casos de integração do Tutor: com a prova no papel aberta dentro da janela, `TUTOR_PAUSADO_EM_AVALIACAO`; depois do `fecha_em`, ainda aberta e com tentativa lida, o Tutor libera.
     - Mutação: dar `limite_base_em` à tentativa do papel, ou ignorar o `fecha_em`.

Recomendações:
- **`VALIDATE` debaixo da trava.** A 0070 roda numa transação só, então o `VALIDATE` em `resposta_atividade` e `tentativa_atividade` varre a tabela com a trava `ACCESS EXCLUSIVE` tomada. Dizer isso na §3, citar o `lock_timeout` de 5 s e a pendência do `TODO.md` (o `VALIDATE` em arquivo próprio a partir do staging ou piloto), como fazem a 0049, a 0063 e a 0068.
- **Gatilho de `registrada_por`.** Declarar o gatilho em `resposta_atividade` com `WHEN (NEW.registrada_por IS NOT NULL)`, para não pagar a função em cada resposta da prova online.
- **Reenvio no cliente.** A §5 diz "a cada 10 s" e a §7c diz "com recuo": fixar recuo com jitter e um teto de PUTs simultâneos no lote de fotos. O `429` deve virar "Não enviada", nunca "Esta folha não é desta prova". Com 45 folhas presas, reenviar a cada 10 s passa dos 120 por minuto.
- **Reimpressão em dobro, item (e) das corridas.** Dizer o que o segundo clique recebe (o código da folha ativa, nem `404` nem `23505`) e testar.
- **"Feriado: muda o dia".** O caso de borda do PRD §7 não tem rota na §4. Se entrar, `FOR UPDATE` na aplicação e "nenhuma tentativa" conferido debaixo da trava.
- **Métricas.** `prova_papel.pdf.duracao` e `prova_papel.leitura` com o rótulo `escola_id`, como as outras.
- **Prova no papel esquecida aberta.** Ela ocupa o índice das abertas e entra na consulta do Tutor a cada turno (até duas consultas a mais por candidata). Considerar tirar no SQL a prova no papel com `fecha_em` passado e medir, sem alerta, as que estão abertas há mais de N dias.

Arquivos auditados:
- tasks/prd-prova-no-papel/techspec.md
- tasks/prd-prova-no-papel/cenarios.md
[… 2 linhas cortadas]

## revisor-geral · 1ª rodada · REPROVADO · 2026-11-29 02:17:17 · `tasks/prd-prova-no-papel/revisao-spec.md`

VEREDITO: REPROVADO

**Escopo:** respeitado. Nada na Tech Spec passa do PRD nem invade a F6c, a F6d, a F9 ou a F17.

**Aderência à Tech Spec:** a spec diverge do PRD em três pontos (§3, §4 e §7b) e do modelo de dados no valor de `modo` (§3). Os detalhes estão nos bloqueantes abaixo.

**Portão local:** não se aplica. É revisão de spec e ainda não há código. O `conferir` respondeu "portão local: nunca passou nesta árvore", o esperado nesta fase.

**Bloqueantes:**

1. **§3, §4 e §7b: o aluno vê a leitura da folha antes da aprovação.**
   - A leitura cria a `tentativa_atividade`. A partir daí, `GET /v1/atividades-aplicadas/:id/prova` (`minha-atividade.service.ts`, `prova()`) segue para `#emAndamento`.
   - Essa resposta devolve as questões na ordem da versão, com `ordemDasAlternativas`, e as letras gravadas pela leitura. Isso expõe a versão e a leitura antes da aprovação, o que o PRD veda ao aluno (§4 e RF17).
   - A listagem do aluno também conta as `respondidas` e expõe `iniciadaEm` e `enviadaEm` da leitura.
   - A §7b só recusa `comecar`, e o cenário de RF17 só cobre `meu-diagnostico` e `comecar`.
   - Correção exigida: a §7b e a §4 dizem que, em `modo` papel, todas as rotas do aluno respondem como hoje responde a prova não começada, sem questão, sem resposta e sem contagem, até o lote ser aprovado. As rotas são `prova`, `tempo`, `respostas/:questao`, `enviar`, `saidas-da-aba` e a contagem da lista. O `cenarios.md` ganha o caso "lida e não aprovada: `GET prova` sem questões nem respostas".

2. **§3: o modelo não representa "em branco" conferido, e "anulada" não tem desenho nos leitores que já existem.**
   - Em branco não tem linha em `resposta_atividade`. Quando o professor confere uma questão e escolhe "Em branco", não há onde guardar `origem = 'conferida'`. A posição some de `conferidas` (RF16) e da contagem no registro da validação (D56).
   - A "anulada" vira `alternativa` nula, mas a §2 não lista os módulos que leem `alternativa` como número:
     - `packages/core/src/atividade/correcao-de-objetiva.ts` (`RespostasDaTentativa = Map<number, number>`);
     - `apps/api/src/atividade/correcao/lote.ts`: em `porAlternativa[marcada]`, o nulo cai fora de `porAlternativa` e de `emBranco`, e o relatório por questão deixa de fechar;
     - `packages/shared/src/atividade/correcao.ts` (`questaoDoLoteSchema` não tem contagem de anuladas);
     - `meuDiagnostico` (`?? null` mostra a anulada ao aluno como se fosse em branco);
     - o arquivo do titular.
   - Correção exigida: a §3 escolhe como gravar as três marcas com origem. Uma saída é uma coluna `marca` com letra, branco ou anulada, e linha também para o branco quando há origem. A §2 passa a listar os módulos acima. A §4 diz o que o relatório por questão, os destaques e o resultado do aluno mostram para a anulada.

3. **§4 e §5.1: o aluno que entra depois da impressão fica sem desenho.**
   - O PRD (RF4 e casos de borda) manda imprimir caderno e folha para quem entrou depois.
   - A `POST …/reimpressao` supõe uma folha anterior ("a anterior ganha `substituida_em`", "a versão se mantém"). Não diz qual versão o aluno novo recebe, nem se o sorteio continua equilibrado.
   - A `situacao` de `GET /papel/folhas` (`falta|lida|manual`) não distingue o aluno sem folha.
   - Correção exigida: definir a rota, a regra da versão (por exemplo, a versão com menos folhas ativas), a situação "sem folha" na lista e o cenário correspondente.

4. **§7c, linha "Limite por escola": a Tech Spec reaproveita um mecanismo que não existe.**
   - O texto diz "um por usuário por vez (`429`), pelo contador do PDF do artefato".
   - `GET /v1/artefatos/:id/pdf` (`artefato.controller.ts`, `artefato.service.ts` `pdf()`) não tem contador nem limite. Não há nada parecido em `apps/api/src`.
   - Correção exigida: desenhar o limite, em Redis e nunca em memória do processo (regra 80, item 5), com chave, teto e resposta, ou tirá-lo. A frase sobre o precedente sai.

5. **§3, `modo text … (online | papel)`: valor de `modo` diferente do que o projeto já documenta.**
   - `docs/modelo-de-dados.md` define `modo` com os valores `online_objetiva · online_discursiva · papel_foto · entrega · presencial`.
   - O glossário e a regra 60, item 3, falam em "papel com foto".
   - A Tech Spec cria `online | papel` sem declarar a divergência na §11 e sem atualizar o modelo de dados.
   - Correção exigida: usar `papel_foto` (e `online_objetiva`), ou registrar o desvio na §11 com o motivo e atualizar `docs/modelo-de-dados.md` e o glossário na mesma spec.

**Recomendações:**

- **§5 e §7b:** a trava do Tutor "só durante a prova" (PRD §6) funciona hoje sem mudança, porque segue a janela (`tutor.repository.ts`, `#quemTrava`) e a tentativa do papel não tem `limite_base_em`. Vale dizer isso na Tech Spec e prever o cenário "aplicação aberta depois do `fecha_em` não trava o Tutor".
- **§3:** falta um check para `versoes > 1` exigir algum embaralhamento. Vale também decidir se versões iguais por acaso podem existir.
- **§4, `PUT …/respostas`:** o lançamento à mão por cima de uma leitura troca o conjunto sem auditoria, enquanto a troca de leitura (`leitura_substituida`) é auditada. O critério devia ser um só.
- **§4:** falta a ação da matriz para `GET /papel/folhas`, e falta o erro do lançamento e do desfazer depois de encerrar.
- **§4, `origem`:** o nome é `manual` na §4 e `manuais` no `cenarios.md` (RF16). Também falta dizer se `conferidas: posicoes[]` usa a numeração do caderno ou a original.
- **§5.5 e segunda chamada:** `quemEnviou` (`segunda-chamada.service.ts`) só considera `aluno` e `limite`. Com `envio = 'papel'`, o aluno com folha lida passaria a ser convocável. O cenário de RF18 cobre o caso; vale nomear a mudança na §2. Falta dizer também se as versões da segunda chamada são sorteadas de novo.
- **§2:** o `qrcode-generator` hoje só existe em `apps/web`. A API passa a depender dele, e a Tech Spec devia dizer isso.
- **§11:** dizer onde foi medido o "`jsqr` sozinho tem 26,6 kB", ou marcar como não verificado na §12.
- **Glossário:** faltam "Caderno", "Versão da prova" (para não se confundir com "versão adaptada"), "Conferência" e "Anulada".
- **§5 e §13:** a spec cita as tarefas 2.0, 3.0, 6.0 e 12.0 antes de o `criar-tasks` existir. A numeração pode não bater depois.

Arquivos de referência:
- tasks/prd-prova-no-papel/techspec.md
- apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
- apps/api/src/atividade/correcao/lote.ts
- packages/core/src/atividade/correcao-de-objetiva.ts
- apps/api/src/artefato/artefato.service.ts
- docs/modelo-de-dados.md

## frontend-reviewer · 2ª rodada · APROVADO · 2026-11-29 02:22:56 · `tasks/prd-prova-no-papel/revisao-spec.md`

VEREDITO: APROVADO
Tela vista: não (revisão de spec, rodada 2, ainda não há tela). Li `techspec.md` §4 e §9 e `cenarios.md` §5 e §6.
Estados: ok. Faltam só erros de ação, nas recomendações.
Acessibilidade: ok (`cenarios.md` §6)
Chromebook fraco: ok (§6 e `techspec.md` §9)
Celular: ok, com uma ressalva nas recomendações
Ação oficial protegida: sim

**Os cinco bloqueantes da rodada 1**
1. **RF14 sem fonte de dado: resolvido.**
   - `techspec.md` §4 define `GET /papel/folhas` com `situacao` por aluno e `contagens`, que dão lidas e quem falta.
   - `techspec.md` §9 diz que as contagens locais da leitura (lidas, em conferência, não enviadas) e o painel atendem o RF14.
   - `cenarios.md` §5 dá o texto "<n> lidas · <n> faltam".
2. **Ações que sobrescrevem sem confirmação: resolvido.**
   - Reimprimir, desfazer leitura, lançar à mão por cima de leitura e encerrar têm confirmação (`cenarios.md` §5).
   - Cada confirmação cita o aluno ou a contagem de alunos afetados.
   - O `409 LEITURA_DIFERENTE` mostra as duas leituras e deixa escolher entre "Ficar com a anterior" e "Usar a nova".
   - Sair com folha em conferência confirma (§9).
3. **Estados e erros de cinco telas: resolvido em grande parte.**
   - `cenarios.md` §5 cobre Painel (carregando, vazio que convida, erro, com dado), PDF (gerando, `429`, erro), Leitura (câmera, sem câmera, lista não carregada, não enviada), Lançar à mão e Duas leituras.
   - Os textos dizem o que fazer.
   - Sobram lacunas menores, listadas nas recomendações.
4. **Leitor fora da thread principal: resolvido.** `techspec.md` §9 e `cenarios.md` §6 põem o leitor e o `jsqr` num Web Worker, carregado por `import()` em chunk próprio, com fotos uma por vez. O build tem teste de que o chunk fica fora do primeiro carregamento.
5. **Acessibilidade e celular sem critério: resolvido.** `cenarios.md` §6 traz:
   - `aria-live`, nome acessível do recorte, foco preso e devolvido, estado em texto e foco visível;
   - alvos de 44 px nas ações principais e 24 px no resto;
   - 360 px sem rolagem horizontal;
   - e2e `chromebook` com CPU 4× mais lenta e rede reduzida, e e2e `celular`.

No Chromebook sem câmera, o fluxo cabe nas fotos pelo seletor de arquivos. Nenhum fluxo exige celular.

**Bloqueantes:** nenhum.

**Recomendações (a corrigir antes do código)**
- `cenarios.md` §5, "Duas leituras (`409`)": diz "as duas lado a lado", e o §6 só prevê coluna única para a conferência. A 360 px isso gera rolagem horizontal. Peça empilhar abaixo de um ponto de quebra e acrescente ao §6.
- `cenarios.md` §5 não traz estado de erro para as ações que gravam. Faltam o texto e o que fazer em reimpressão, desfazer, salvar o lançamento à mão e confirmar a conferência (falha do `PUT`). Um texto padrão resolve, por exemplo "Não foi possível salvar. Tente de novo em instantes."
- Painel e "Por aluno": falta o vazio de turma sem alunos. "Por aluno" pode tratar a falta de internet na leitura como em "Não enviada, tentando de novo".
- A contagem "em conferência" é só local (`techspec.md` §9). Ela se perde ao recarregar a página e não aparece em outro aparelho. Documente isso no texto do painel, ou considere guardar a conferência pendente no servidor.
- Os alvos de 44 px do §6 citam "Ler folhas", "Encerrar e corrigir" e a conferência. "Imprimir cadernos" também é ação principal do painel e deveria entrar na lista.

Pelo desenho, nenhum arquivo foi alterado por mim. Os documentos revisados estão em `tasks/prd-prova-no-papel/`.

## tenancy-guardian · 2ª rodada · APROVADO · 2026-11-29 02:23:15 · `tasks/prd-prova-no-papel/revisao-spec.md`

VEREDITO: APROVADO

Tabelas verificadas: `versao_da_prova` e `folha_resposta` (techspec §3) têm `escola` e `ano_letivo`, ids uuidv7 e FKs compostas com escola e ano. A FK de `folha_resposta.aluno` agora está escrita como composta `(escola, aluno)`, que era a recomendação da rodada 1. `atividade_aplicada`, `tentativa_atividade` e `resposta_atividade` só ganham colunas, checks e gatilho. O `registrada_por` não tem FK, mas o gatilho `exigir_equipe_da_escola` prende o autor à escola.

Queries verificadas:
- **Bloqueante 1 da rodada 1 (o `alunoId` sem autorização por objeto): resolvido.**
  - Techspec §6: toda rota com `:alunoId` resolve o aluno, na mesma transação, por `alunosDaTurmaEntre`, com o mesmo `404` fora dele.
  - A função existe em `apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts:297`. Ela filtra `requireEscolaId()`, `requireAnoEmCurso()`, a turma da aplicação lida do banco, papel `aluno`, vínculo `confirmado` e conta ativa.
  - Techspec §4: o `404 FOLHA_NAO_E_DESTA_PROVA` é um só para o código e para o `alunoId`.
  - Techspec §5 passo 5: o lançamento à mão e o desfazer exigem folha ativa.
  - Techspec §5 passo 2: a primeira folha de um aluno sem folha só sai pela reimpressão, então passa pela mesma checagem.
  - `cenarios.md` §2, linha 67: cobre o `alunoId` de outra turma da escola A e o da escola B, com "nada gravado", em todas as rotas novas, `cadernos.pdf` incluído. A mutação "conferir o aluno só pela escola" deixa vermelho o caso da outra turma da mesma escola.
- **Bloqueante 2 da rodada 1 (a mutação que não derrubava): resolvido.** Em `cenarios.md` §2, linha 64, a mutação agora é "procurar o código só por `codigo`". Sem escola e sem aplicação no filtro, a folha de B é encontrada e o `404` esperado quebra.
- **O que a correção mexeu, sem lacuna nova:**
  - A disciplina entrou no `turma_vinculada` (§6), com caso e mutação em `cenarios.md` §2, linha 66.
  - Há caso de escola sem ano em curso (linha 69, mutação `requireAnoEmCurso()` trocado pelo ano da aplicação).
  - A rede entrou no `403` da matriz (linha 70).
  - Toda escrita segue uma ordem de travas: `FOR SHARE` na aplicação aberta, no papel e do professor, depois `FOR UPDATE` na folha (§7c). Por esse caminho, o manual, o desfazer e a reimpressão também dão `404` depois de encerrar (`cenarios.md` §1, RF12, e §4).
  - O `409 LEITURA_DIFERENTE` só sai depois de o código ser resolvido no escopo.
  - Nenhuma rota recebe `escolaId`.
  - A rotina das vencidas continua no `@Unscoped` que já existe, com o filtro `online_objetiva` e sem `@Unscoped` novo (§7c).
  - As ações novas são `nunca` para a rede (§2).

Teste de isolamento: presente e efetivo

Bloqueantes: nenhum

Recomendações:
- `tasks/prd-prova-no-papel/techspec.md:103`: o texto diz "Toda rota com `:alunoId`", mas o PDF recebe o aluno por `?alunoId=`, na query string. Escrever "`:alunoId` ou `?alunoId=`" para o implementador não ler a regra como só do parâmetro de rota. O caso em `cenarios.md` §2 já cobre `cadernos.pdf`.
- `tasks/prd-prova-no-papel/cenarios.md:67`: separar as duas variantes do caso e dar a cada uma a sua mutação. Para a escola B, "conferir o aluno só pela escola" não deixa vermelho: ou a checagem toda sai, ou a FK composta barra e o erro sai como `23503`, diferente do `404`.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-11-29 02:23:31 · `tasks/prd-prova-no-papel/revisao-spec.md`

VEREDITO: APROVADO

Esta rodada conferiu só a revisão da spec, sem código: o diff desde `c6a95ead` mais `techspec.md` e `cenarios.md` lidos por inteiro.

**O bloqueante da rodada 1 está resolvido.** Antes, o autor só tinha o gatilho `exigir_equipe_da_escola`, e nada obrigava a conferência e o lançamento à mão a terem autor. A Tech Spec (§3, linhas 42–50) agora garante isso no banco:
- O check `(origem is null) = (registrada_por is null)` faz toda resposta com origem (`leitura`, `conferida` ou `manual`) ter autor. A conferência e o lançamento à mão deixam de poder entrar sem ele.
- `registrada_por` vem do contexto autenticado, nunca do corpo da requisição, e o gatilho de equipe da escola roda sempre que o campo vem preenchido.
- Branco e anulada só existem com origem (`alternativa nula só com origem`, `anulada ⇒ alternativa nula`), então também levam autor.
- Os testes provam isso: `cenarios.md` linha 13 testa cada check com INSERT direto, e a linha 42 confere que `registrada_por` é o professor da sessão nas três origens, com a mutação "gravar nulo" barrada pelo check.
- A §7b explica a aprovação humana em duas etapas: na conferência, só o professor transforma dúvida em marca, e o lote segue a D33 e a D56.

**A correção não abriu lacuna que bloqueie.** Há uma lacuna menor, registrada como recomendação: nada no banco obriga uma resposta de tentativa do papel a ter origem. Hoje nenhum caminho consegue escrever uma resposta assim, porque:
- o gatilho da §3 (linha 41) só aceita tentativa em `papel_foto` com `envio = 'papel'`;
- as rotas do aluno ficam mudas até a aprovação (§7b).

Por isso a garantia vale pelo desenho das rotas, mas não pelo esquema.

```
VEREDITO: APROVADO
Caminhos de escrita em Nota: aprovação do lote pelo professor (D33/D56, fluxo da F6, sem mudança); a F6b só grava resposta_atividade (leitura, conferida, manual) e a Nota continua nascendo da aprovação do lote — todos com autor humano? sim (registrada_por obrigatório por check em toda resposta com origem; Nota pelo lote com o autor de hoje)
Decisão autônoma sobre aluno: ausente (aluno sem tentativa fica de fora do lote; a segunda chamada é aberta pelo professor; nada decide promoção ou retenção)
Aprovação registrada: ok (conferência com autor, origem no lote e no GET /correcao, contagens em loteApresentado; substituir e desfazer auditados por alvo; §8: nenhum uso de IA; o caderno, vindo de um artefato já aprovado, leva o rodapé de IA)
Supervisão do tutor: ok (pausa dentro da janela e libera no fecha_em, como na prova online por #quemTrava em apps/api/src/tutor/tutor.repository.ts:289; caso em cenarios.md linha 51 com mutação)
Autonomia declarada e visível: sim (sem agente novo; a leitura das bolinhas é determinística, sem modelo, AIA §1.10)
Bloqueantes: nenhum
Recomendações:
- techspec.md §3 (linhas 40–44): gatilho em resposta_atividade que exija origem não nula quando a tentativa tem envio = 'papel', com caso "banco" em cenarios.md. Assim o autor obrigatório vale pelo esquema, não só pelas rotas.
- techspec.md §3: check `anulada ⇒ origem in ('conferida','manual')`. O leitor nunca produz anulada sozinho (§5, item 4), e isso deixa no banco que a anulada é sempre escolha do professor.
- techspec.md §4, linha 68: o servidor confia no `conferida` que o cliente manda. Declarar isso na AIA §1.10, deixando claro que o registro da validação prova o autor, não a tela que ele viu.
- techspec.md §3, linha 49: registrada_por sem FK, como aplicada_por. Confirmar que a consulta de auditoria "quem registrou" ainda responde depois que o professor é eliminado (id sem nome).
```

Arquivos lidos:
- tasks/prd-prova-no-papel/techspec.md
- tasks/prd-prova-no-papel/cenarios.md
- tasks/prd-prova-no-papel/revisao-spec.md
- docs/lgpd.md
- docs/aia/correcao-de-objetiva.md
- apps/api/src/tutor/tutor.repository.ts

## privacy-guardian · 2ª rodada · REPROVADO · 2026-11-29 02:24:18 · `tasks/prd-prova-no-papel/revisao-spec.md`

VEREDITO: REPROVADO

As três correções da rodada 1 foram feitas. A spec fica reprovada por dois bloqueantes. O primeiro nasceu da própria correção do bloqueante 1. O segundo é um item que exigi e que ficou pela metade: o teste que prova o aviso da galeria.

**Os bloqueantes da rodada 1**

1. **`alunoId` sem autorização por objeto: resolvido, com uma lacuna nova.** A §6 (`techspec.md:103-104`) resolve o aluno por `alunosDaTurmaEntre`, na mesma transação, e responde o mesmo `404` quando ele não é da turma. Conferi a função em `apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts:297`: ela exige vínculo `confirmado`, ano em curso, turma da aplicação e conta ativa. O caso de teste está em `cenarios.md:67` e vale para `cadernos.pdf` (`cenarios.md:60`). A lacuna é a segunda chamada (bloqueante 1 abaixo).
2. **Trava e auditoria do lançamento à mão e do desfazer: resolvido.**
   - Toda escrita segue a mesma ordem de travas (§5.5, `techspec.md:91-92`, e §7c, `techspec.md:131`).
   - O lançamento à mão por cima de tentativa é auditado como `leitura_substituida` (§7, `techspec.md:112`).
   - Os cenários cobrem os três casos: depois de encerrar dá `404` com as respostas intactas (`cenarios.md:36`), o lançamento por cima de leitura é auditado (`cenarios.md:33`) e a corrida com o encerrar está em `cenarios.md:96`.
3. **Foto da galeria: resolvido no mapa, na AIA e na tela, mas sem teste.**
   - A linha da imagem em `docs/lgpd.md` declara a exceção.
   - O N20 também (`docs/aia/correcao-de-objetiva.md:309-310`).
   - A §9 pede `capture="environment"` e o aviso fixo (`techspec.md:151`), e o texto está em `cenarios.md:113`.
   - Falta o teste que exigi (bloqueante 2 abaixo).

```
Campos pessoais tocados: nome no PDF e em GET /papel/folhas; resposta_atividade (origem, registrada_por, anulada); folha_resposta (aluno, versão, código opaco, datas); versao_da_prova (sem pessoa); imagem da folha (não sai do aparelho; a exceção da galeria está declarada); PDF de cadernos; contagens de origem no registro da validação
Fora da tabela de dados do docs/lgpd.md: nenhum. As quatro linhas da F6b estão lá, e a da imagem agora diz a verdade sobre a galeria
Autorização por objeto: falha em /papel/folhas/:alunoId/reimpressao e /papel/alunos/:alunoId/respostas (PUT e DELETE) quando a aplicação é de segunda chamada (bloqueante 1)
Logs: limpos (§7: só ids e contagens; métricas só com escola_id)
Auditoria: presente para desfazer, leitura substituída e lançamento à mão sobre tentativa; ausente, por consequência do bloqueante 1, na troca de nota de quem não foi convocado para a segunda chamada
Envio externo: nenhum. Não há IA (§8) nem provedor, e por isso não se aplica ExecucaoAgente. Ao servidor sobem só o código e as marcas, com schema strict
Seed/fixture: sintético (turma sintética; fotos reais com o EXIF tirado e recortadas na folha, cenarios.md:83)
```

**Bloqueantes**

1. **`techspec.md:103-104` (§6), `techspec.md:79-81` (§5.1 e 5.2) e `cenarios.md:45` e `:67`: na segunda chamada, o aluno é conferido contra a turma, quando devia ser contra os convocados.**
   - **O problema:** a segunda chamada é outra aplicação, só com os convocados. Isso está em `segunda-chamada.service.ts:35-46`, que chama `saveConvocados`. A §6 nova, porém, aceita qualquer `alunoId` que `alunosDaTurmaEntre` devolva. A reimpressão dá folha a quem não tem nenhuma (`techspec.md:67`, `:80`).
   - **O ataque:** o professor troca o `alunoId` pelo de um aluno que já fez a prova original e já tem nota aprovada. Na aplicação de segunda chamada, ele reimprime para esse aluno, que ganha folha nova, e depois lança à mão. O aluno passa a ter uma segunda tentativa e uma segunda nota da mesma prova. Com isso, a nota dele muda sem a auditoria de alteração de nota (regra 20, item 10) e contra o RF18.
   - **Ponto em aberto:** a §5.1 também não diz se as folhas e o `GET /papel/folhas` da segunda chamada trazem só os convocados ou a turma inteira.
   - **Correção exigida:**
     - a §6 deve dizer que, quando há `segunda_chamada_de`, o aluno precisa estar em `alunosDaTurmaEntre` **e** nos convocados da aplicação; fora disso, o mesmo `404`;
     - a §5.1 e o `GET /papel/folhas` devem trazer, na segunda chamada, só os convocados;
     - o `cenarios.md` §2 deve ganhar o caso "segunda chamada no papel, `alunoId` da turma não convocado, nas rotas `reimpressao`, `respostas` PUT e DELETE e `cadernos.pdf?alunoId=`: `404`, nada gravado", com a mutação "conferir só pela turma".
2. **`cenarios.md:113`, `:49` e `:22`, e `docs/aia/correcao-de-objetiva.md:311-312`: nenhum teste prova o aviso da galeria.**
   - **O problema:** o texto aparece só na tabela de textos do §5, que não tem camada nem mutação. O "Como se confere" do N20 também não o cita. Esse aviso é a única proteção da exceção que o mapa de dados declara. Sem teste, ele pode sumir sem que nada fique vermelho.
   - **Correção exigida:**
     - um caso no §1, por exemplo junto do `cenarios.md:49` ou do RF6, em unidade de tela ou em e2e, que ache o texto "Essas fotos têm o nome dos alunos. Apague-as do aparelho e da nuvem depois da leitura." junto do seletor "Escolher fotos", com a mutação "tirar o aviso";
     - o mesmo teste citado no "Como se confere" do N20.

**Recomendações**
- **`techspec.md:103`:** a §6 fala em "toda rota com `:alunoId`", e o `cadernos.pdf` recebe o aluno por query (`?alunoId=`). Escreva "com `alunoId` no caminho ou na query". O cenário já cobre esse caso, então não bloqueia.
- **`techspec.md:130` (plano B do PDF):** se o PDF virar job, ele passa a ficar guardado em storage, com nome de menor. Na mesma tarefa, a linha "Caderno e folha impressos" de `docs/lgpd.md` (hoje "nenhuma conosco") precisa ganhar a retenção do arquivo e a validade da URL.
- **`capture="environment"` junto com `multiple` (`techspec.md:151`):** no Chrome do Android, isso costuma abrir a câmera direto e tirar a escolha da galeria. Para a privacidade é bom, mas muda o fluxo. Deixe o `frontend-reviewer` decidir, e o aviso continua valendo nos dois casos.
- **Fotos reais em `__fixtures__/`:** o repositório é público. Uma guarda que falhe se algum JPEG da pasta tiver EXIF ou GPS sustenta o que hoje é só disciplina (`cenarios.md:83`).
- **Leitura repetida:** a §5.5 ("mesmas marcas: `200` sem escrever") e o `cenarios.md:31` ("mesmas letras com `conferida` diferente: troca a origem") dizem coisas diferentes. Alinhe os dois textos. Nenhum dos dois caminhos pede auditoria, e isso está certo, porque as letras não mudam.

## infra-guardian · 2ª rodada · REPROVADO · 2026-11-29 02:25:04 · `tasks/prd-prova-no-papel/revisao-spec.md`

VEREDITO: REPROVADO
Caminho quente tocado: prova (o PDF perto das 7h20, a rotina das vencidas e o medidor dela), tutor (a trava da avaliação), migration
Rate limit: ok. Há limite por usuário e por escola, e nenhum só por IP. Falta o teto por instância do PDF (bloqueante 1).
Fila e prioridade: problema. O PDF continua no processo da API sem teto por instância (bloqueante 1).
Concorrência: corrida em `tasks/prd-prova-no-papel/techspec.md` §5 passo 2 e §7c "Ordem das travas" (a primeira folha do aluno sem folha, bloqueante 2)
Índice e paginação: ok
Degradação de IA: não se aplica
Migration: bloqueante (volta do código com a rotina das vencidas antiga, bloqueante 3)
Métrica e alerta: ok

**Conferência dos 5 bloqueantes da rodada 1**

1. **PDF no event loop sem limite por escola: resolvido em parte.**
   - Feito: o limite em Redis, um por usuário e três por escola, com `429 PDF_OCUPADO` (§7c "Limite"). O gerador cede o event loop com `setImmediate` e mede o atraso (§5 passo 3). O caminho quente agora é declarado (§7c). A corrida está em `cenarios.md` §4.
   - Falta: o teto por instância que eu exigi. Ver bloqueante 1 abaixo.
2. **Travas do lançamento à mão e do desfazer: resolvido.** A ordem única está na §7c "Ordem das travas" e vale também para a reimpressão. A §5 passo 5 e o "409 e 404 vêm antes de gravar" cobrem a conferência debaixo da trava. As quatro corridas estão em `cenarios.md` §4, cada uma com a mutação. A combinação `FOR SHARE` na aplicação, `FOR UPDATE` na folha e o encerrar com `FOR UPDATE` na aplicação não forma ciclo.
3. **Volta do código: resolvido em parte.**
   - Feito: o gatilho em `tentativa_atividade` (§3), com o teste de banco (`cenarios.md` RF17). As consequências estão listadas na §7c.
   - Falta: o passo do runbook não desfaz a consequência mais grave. Ver bloqueante 3 abaixo.
4. **As três consultas das vencidas e o medidor: resolvido.** A §7c "Rotina das vencidas" e `cenarios.md` §1 linha 50 cobrem as três consultas, com uma mutação por consulta.
5. **Trava do Tutor: resolvido.** O `limite_base_em` nulo está na §3. Os dois casos estão em `cenarios.md` §1 linha 51, com a mutação. Conferi no código: `limiteDaTentativa` devolve `null` com `limiteBase` nulo, então o `#quemTrava` (`apps/api/src/tutor/tutor.repository.ts:289`) trava até o `fecha_em` e solta depois dele.

Bloqueantes:

1. **`tasks/prd-prova-no-papel/techspec.md` §7c "Limite", com §5 passo 3 e `cenarios.md` §4 última linha.**
   - **O que está errado:**
     - "Três por escola" sem teto por instância dá, com dez escolas, até 30 PDFs ao mesmo tempo. Isso cai sobre 2 instâncias da API com 1 CPU cada (`docs/infra.md`, linhas 164 a 182), umas 15 por instância.
     - O `setImmediate` não ajuda nesse caso. Todos os imediatos pendentes rodam na mesma fase *check*: 15 cadernos de uns 44 ms (2 s / 45) somam perto de 650 ms de atraso em cada volta do event loop, bem na rajada de login das 7h20. A regra 80, item 3, diz que uma escola não degrada outra.
     - A medida da 3.0 ("medido com 45 alunos", 100 ms de atraso) é de um PDF sozinho e não revela isso.
     - A própria casa já resolveu o mesmo problema na ingestão: "um PDF por vez por réplica" (`docs/infra.md:272`).
   - **Correção exigida:**
     - Um teto por instância, 1 ou 2 PDFs ao mesmo tempo. Pode ser um semáforo do processo, porque protege um recurso da própria instância e não é estado que outra precise. Acima dele, `429 PDF_OCUPADO`.
     - A medida da 3.0 roda com o teto de PDFs simultâneos na instância e compara o atraso do event loop com os 100 ms.
     - Uma linha em `cenarios.md` §4: PDF acima do teto da instância recebe `429`, com a mutação "sem teto da instância".

2. **`techspec.md` §5 passo 2 e §7c "Ordem das travas", com `cenarios.md` RF4 (linhas 18 e 19) e §4. Lacuna nova.**
   - **O que está errado:**
     - Para o aluno sem folha (o que entrou depois), o `FOR UPDATE` na folha ativa não trava nada, porque a folha não existe.
     - Clique duplo em "Imprimir caderno" faz duas `POST .../reimpressao` que veem "sem folha" e inserem as duas. A segunda bate no único parcial e devolve `23505` cru.
     - É o padrão "busca, verifica, grava" que a §7c diz ter fechado. O caso "segundo clique devolve o código da folha ativa, sem `23505`" está escrito só para quem já tem folha.
   - **Correção exigida:**
     - Escrever na §5 e na §7c que a primeira folha nasce com `INSERT ... ON CONFLICT` no índice parcial `(escola, atividade_aplicada, aluno) where substituida_em is null` `DO NOTHING`, relendo a folha ativa e devolvendo o código dela. Outra opção é uma trava consultiva por aplicação e aluno, tomada depois do `FOR SHARE` na aplicação.
     - Uma linha em `cenarios.md` §4: "reimpressão × reimpressão, aluno sem folha". Esperado: um código, uma folha, nenhum `23505`. Mutação: tirar o `ON CONFLICT` ou a trava.

3. **`techspec.md` §7c "Volta do código" (regra 80, itens 6 e 9).**
   - **O que está errado:**
     - Com o código anterior, a rotina por minuto encerra, em até um minuto, toda prova no papel com `fecha_em` passado, que é o estado normal dela. Ela usa `encerrarPeloLimite`, em `packages/core/src/atividade/encerramento.ts:94`.
     - O encerramento cria lote pendente com as tentativas lidas até ali. Quando o código novo volta, a leitura, o lançamento à mão e o desfazer dão `404`, porque a prova está encerrada (`cenarios.md` RF12, linha 36).
     - As folhas que ainda não foram lidas não entram mais no sistema. É resposta de prova perdida.
     - O passo do runbook ("não aprovar lote de papel até voltar") não desfaz o encerramento. Falta o passo de reverter que eu exigi na rodada 1.
   - **Correção exigida, uma das duas:**
     - (a) Proteger no banco: um gatilho em `atividade_aplicada` que recusa `aberta → encerrada` em `papel_foto` sem um `set_config` local que só o código novo põe. O job antigo falha e tenta de novo, e nada fecha. Com teste de banco.
     - (b) O parágrafo do runbook com o passo de reverter: antes de voltar o código, pausar `atividade.encerrar-vencidas`, ou depois reabrir a prova (`estado`, `encerrada_em`) e descartar o lote pendente não aprovado, com o comando e a auditoria.

Recomendações:
- Os contadores `rl:pdf:u` e `rl:pdf:e`: liberar no `finally`, e usar uma vaga por chave (`SET NX PX`) ou um ZSET com validade em vez de `INCR`/`DECR`. Um contador que vaza com a validade renovada trava a escola.
- O gatilho de `tentativa_atividade` deve valer em `BEFORE INSERT OR UPDATE OF envio`, não só no `INSERT`.
- Fazer `encerrarPeloLimite` devolver `nao_aplicavel` para `papel_foto`, como defesa além do filtro das três consultas.
- Escrever `limite_base_em` nulo no papel como check, e não só no texto da §3.
- Com a volta do código, as rotas antigas do aluno mostrariam a tentativa lida antes da aprovação. Citar isso no mesmo parágrafo do runbook.
- Continua da rodada 1: a prova no papel esquecida aberta entra na consulta do Tutor a cada turno. Considerar tirá-la no SQL quando o `fecha_em` já passou, e medir, sem alerta, as que estão abertas há mais de N dias.

Arquivos auditados:
- tasks/prd-prova-no-papel/techspec.md
- tasks/prd-prova-no-papel/cenarios.md
- packages/core/src/atividade/provas-vencidas.repository.ts
- packages/core/src/atividade/encerramento.ts
- apps/api/src/tutor/tutor.repository.ts
- packages/shared/src/atividade/limite-da-tentativa.ts

## revisor-geral · 2ª rodada · REPROVADO · 2026-11-29 02:25:09 · `tasks/prd-prova-no-papel/revisao-spec.md`

VEREDITO: REPROVADO
Escopo: respeitado
Aderência à Tech Spec: divergência em §7b, porque a lista do aluno ainda deixa ver a leitura, e em §4, porque o resultado do aluno não diz o que mostra para a anulada
Portão local: "portão local: nunca passou nesta árvore". É o esperado numa revisão de spec, sem código, e não bloqueia.

**Os cinco bloqueantes da rodada 1**

1. **O aluno via a leitura antes da aprovação: resolvido em parte.** A §7b agora deixa mudas as rotas `comecar`, `prova`, `tempo`, `respostas/:questao`, `enviar` e `saidas-da-aba`. A lista perde `respondidas`, `iniciadaEm` e `enviadaEm`. O caso de RF17 em `cenarios.md`, linha 43, prova isso. Sobra o campo `situacao` da lista, no bloqueante novo 1 abaixo.
2. **Branco conferido e anulada sem desenho: resolvido em parte.** A §3 resolve a gravação: `alternativa` nula com origem, a coluna `anulada` e os checks. A §2 lista `correcao/lote.ts`, a correção em `packages/core` e o titular. A §4 traz `anuladas` por questão, e o caso de RF15, linha 40, cobre isso. Falta dizer o que o resultado do aluno e os destaques fazem com a anulada (bloqueante novo 2).
3. **O aluno que entrou depois: resolvido.** A §4 põe a reimpressão para quem está sem folha e a `situacao` `sem_folha`. A §5.2 sorteia a versão com menos folhas ativas, e o empate vai para a de menor número. O caso de RF4 está em `cenarios.md`, linha 19.
4. **O limite do PDF que não existia: resolvido.** A §7c põe o limite em Redis, com as chaves `rl:pdf:u` e `rl:pdf:e`, validade de 60 s, tetos de 1 por usuário e 3 por escola e a resposta `429 PDF_OCUPADO`. A corrida está em `cenarios.md` §4. O prefixo `rl:` já é o padrão do código (`apps/api/src/credencial/senha-provisoria.service.ts:28`).
5. **O valor de `modo`: resolvido.** A §3 usa `online_objetiva | papel_foto`, os valores de `docs/modelo-de-dados.md:502`.

Também conferi no código o que a spec afirma sobre o Tutor (§7c). Está certo: `limiteDaTentativa` devolve `null` quando a tentativa não tem `limite_base_em` (`packages/shared/src/atividade/limite-da-tentativa.ts:66`). Com isso, `#quemTrava` solta o Tutor no `fecha_em` (`apps/api/src/tutor/tutor.repository.ts:300-305`).

**Bloqueantes:**

1. **`techspec.md:120-122` (§7b) e `cenarios.md:43`: o campo `situacao` da lista continua contando que a folha foi lida.**
   - Hoje `situacao()` devolve `'enviada'` sempre que `enviadaEm !== null` (`apps/api/src/atividade/minha-atividade/minha-atividade.service.ts:64-69`).
   - O check `tentativa_atividade_envio_valido` exige `enviada_em` quando há `envio`. Por isso a tentativa criada pela leitura, com `envio = 'papel'`, terá `enviada_em`.
   - Mesmo sem o campo `enviadaEm`, a lista mostraria "enviada" para quem já foi lido e "para fazer" para os outros. É a leitura antes da aprovação que o PRD veda (§4, linha 39), e a §7b promete "rotas mudas".
   - Correção exigida: a §7b diz que, em `papel_foto` e antes do lote aprovado, `situacao` vem só do estado da aplicação (`para_fazer` enquanto aberta, `encerrada` depois), nunca `enviada` nem `em_andamento`. O caso de RF17 passa a conferir `situacao`, com a mutação "deixar `situacao` ler `enviadaEm` no papel".

2. **`techspec.md:73` (§4) e `cenarios.md:40-43`: a anulada no resultado do aluno e nos destaques continua sem desenho. Isso foi exigido na rodada 1 (bloqueante 2) e não foi feito.**
   - `meuDiagnostico` monta `alternativa: marcadas.get(n) ?? null` (`minha-atividade.service.ts:341`). Do jeito que está, o aluno, e depois a família, veria a questão anulada como "em branco", e o PRD (RF8) diz que ela conta como erro, não como branco.
   - O destaque `em_branco` hoje quer dizer "nenhuma questão respondida" (`packages/core/src/atividade/correcao-de-objetiva.ts:135`). A spec não diz se a anulada conta como respondida para esse destaque, nem para o `padrao_de_erro`.
   - Correção exigida: a §4 diz o que `GET meu-diagnostico` devolve para a questão anulada, por exemplo um `anulada: true` no contrato, sem `origem`. Diz também que a anulada conta como respondida e errada para `em_branco` e `padrao_de_erro`. O `cenarios.md` ganha os dois casos, com a mutação "tratar anulada como branco no resultado do aluno".

**Recomendações:**

- **`GET prova` depois da aprovação (§7b).** "Depois, só o resultado" fica ambíguo. Hoje `prova()` com tentativa sempre vai para `#emAndamento` (`minha-atividade.service.ts:198-199`), e isso devolveria ao aluno a ordem da versão e as respostas. RF17 diz "sem versão". Vale escrever que `prova` continua como não começada também depois da aprovação.
- **Cadernos em job (§7c).** O plano de contingência "vira job … com a URL assinada do arquivo do titular" grava o PDF em storage. Isso contradiz a §7 e a linha "nenhuma conosco" de `docs/lgpd.md`. Vale escrever que esse caminho reabre a §7 e o mapa de dados.
- **Origem da anulada (§3).** Falta o check `anulada ⇒ origem in ('conferida', 'manual')`, porque o leitor nunca anula. Falta também recusar `marca: anulada` com `conferida: false` no `PUT /papel/leituras`.
- **`alternativa` sem `not null` (§3).** Dizer na §3 que a migration tira o `not null` de `resposta_atividade.alternativa` e que o comentário "questão em branco não tem linha" (`packages/core/src/db/schema/resposta-atividade.ts:7-8`) muda.
- **PDF de todos (§4).** Falta dizer se `cadernos.pdf` sem `alunoId` deixa de fora quem está `sem_folha` ou cria a folha dele.
- **Rotina das vencidas (§7c).** A linha diz "as três consultas" e cita quatro nomes. Vale acertar a contagem.

Arquivos:
- tasks/prd-prova-no-papel/techspec.md
- tasks/prd-prova-no-papel/cenarios.md
- apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
- packages/core/src/atividade/correcao-de-objetiva.ts
- packages/core/src/db/schema/resposta-atividade.ts

## test-engineer · 2ª rodada · REPROVADO · 2026-11-29 02:26:26 · `tasks/prd-prova-no-papel/revisao-spec.md`

**VEREDITO: REPROVADO**

Rodada 2 da revisão de spec. Dos 22 bloqueantes da rodada 1, 19 foram resolvidos e 3 ficaram pela metade. A correção abriu 4 lacunas novas.

Uma ressalva: no registro da rodada 1 (`tasks/prd-prova-no-papel/achados/revisao-spec.md`), o texto dos itens 17 a 22 foi cortado pelo hook. Conferi esses itens pelo resumo em `revisao-spec.md`: corridas, relógio do RF13, RF14, telas e arquivo do titular.

**Bloqueantes da rodada 1, um a um**

| # | Item | Situação | Onde |
|---|---|---|---|
| 1 | ano letivo não em curso | resolvido | cenarios §2 l.69; techspec §6 |
| 2 | vínculo encerrado, outra disciplina, aluno ativo | resolvido | cenarios §2 l.66; §1 l.11 e l.48 |
| 3 | `alunoId` resolvido na turma da aplicação | resolvido | techspec §6; cenarios §2 l.67 |
| 4 | o que acontece depois de encerrar, e a trava | resolvido | techspec §7c "Ordem das travas"; cenarios §1 l.36; §4 l.96 |
| 5 | feriado | resolvido | techspec §4 `PATCH /janela`; cenarios §1 l.46; §4 l.100 |
| 6 | Tutor | resolvido | techspec §7c "Tutor"; cenarios l.51 (a mutação dele vai nas recomendações) |
| 7 | função de correção suspensa | resolvido | cenarios l.47 |
| 8 | dois alunos com o mesmo nome | resolvido | cenarios l.21 |
| 9 | aluno que entrou depois | resolvido | techspec §5.2; cenarios l.19 |
| 10 | bolinha meio preenchida | resolvido | techspec §5.4 (faixas 0,15 e 0,65); cenarios l.25 e §3 |
| 11 | conjunto real | resolvido | cenarios §3 "Real" (24 folhas, 14 boas, ao menos 13 sem conferência) |
| 12 | código que não se reproduz | resolvido | cenarios l.17 |
| 13 | alternativas embaralhadas | resolvido | cenarios l.39 |
| 14 | versão no 409 e nas respostas | **pela metade** | o 409 na posição do caderno está em l.31; o teste de contrato não existe (bloqueante A) |
| 15 | autor (`registrada_por`) | **pela metade** | l.42 cobre o autor; falta o gatilho (bloqueante B) |
| 16 | checks por camada | resolvido | cenarios l.12 e l.13 |
| 17 | corridas | **pela metade** | cenarios §4 está muito mais completo; falta reimprimir duas vezes (bloqueante C) |
| 18 | relógio do RF13 | resolvido | cenarios l.37 (`page.clock`) |
| 19 | RF14 | resolvido | techspec §9; cenarios l.38 |
| 20 | telas | resolvido | cenarios §5 e §6 |
| 21 | arquivo do titular | resolvido | techspec §7; cenarios l.55 |

**Cenários exigidos**
- **Caminho feliz:** aplicar, imprimir, ler, conferir, encerrar, aprovar o lote e o aluno ver o resultado.
- **Cada RF1 a RF18, cláusula por cláusula,** e os 11 casos de borda do PRD §7.
- **Permissão:** ninguém vê a versão; ninguém mexe nas respostas depois de encerrar; aluno, coordenação e rede recebem `403`.
- **Isolamento:** escola B, outra turma, outra disciplina, `alunoId` de fora, ano letivo não em curso.
- **Corridas com ordem forçada,** inclusive reimprimir duas vezes e o limite do PDF.
- **Conjuntos de fotos fixos,** com taxa declarada.

**Cobertos:** tudo o que a tabela acima marca como resolvido.

**Bloqueantes**

A. **Falta o teste de contrato sem versão.** A techspec §4 (l.75) diz que nenhuma resposta nova, nem a do `GET /correcao` nem a do aluno, traz `versao`, `ordem` ou gabarito. Os cenários só conferem isso do lado do aluno (cenarios.md:43) e no PDF (l.14). Falta a mesma garantia nas rotas do professor.
- Correção: uma linha nova em `cenarios.md`. As saídas de `GET /papel/folhas`, `PUT /papel/leituras`, do 409, da `reimpressao` e do `GET /correcao` não têm `versao`, `ordem`, `gabarito` nem `explicacao`. Mutação: "incluir `versao` no item de `GET /papel/folhas`".

B. **O gatilho de `registrada_por` não tem bloco.** A techspec §3 (l.50) liga o gatilho `exigir_equipe_da_escola` a `registrada_por`. A linha de banco (cenarios.md:13) cobre só os checks, e gatilho não é check.
- Correção: um INSERT direto em `resposta_atividade` com `registrada_por` sendo o uuid de um aluno, e outro com o uuid de uma pessoa da escola B. Os dois são recusados pelo gatilho. Mutação: "tirar o gatilho de `registrada_por`".

C. **Reimprimir duas vezes ao mesmo tempo não tem corrida forçada.** A techspec §7c (l.132) diz que a reimpressão repetida devolve o código da folha ativa. O caso está em cenarios.md:18 como "segundo clique", sem ordem forçada. Feito em sequência, o segundo clique deve trocar a folha de novo, então esse teste mede a coisa errada. O `23505` só aparece em paralelo, e sobretudo para o aluno sem folha: os dois pedidos inserem ao mesmo tempo.
- Correção: duas linhas em cenarios §4.
  - reimpressão × reimpressão com folha ativa: a primeira segura a folha. Esperado: o mesmo código nas duas respostas, uma folha ativa, uma substituída.
  - primeira folha × primeira folha (aluno sem folha): a primeira segura. Esperado: o mesmo código, uma folha.
  - Mutações: "tirar o `FOR UPDATE`" e "não tratar o `23505`".
- Ajuste também o texto de l.18 e da §7c: reimprimir em sequência gera código novo; só o pedido repetido em paralelo devolve o código da folha ativa.

D. **O aluno transferido depois da prova bate em contradição.** O PRD §7 diz que a folha dele é lida. Mas:
- O `GET /papel/folhas` tem `sem_folha`, então é montado pelos alunos ativos da turma. O código atual tira o vínculo `encerrado` dessas listas (`apps/api/src/atividade/extensao.int.test.ts:141` e `:362`).
- A techspec §5.4 (l.90) manda o código fora da lista dar o aviso do RF7 sem ir à API.
- Resultado: a tela diz "Esta folha não é desta prova." para o transferido. O cenário de cenarios.md:48 só passa na integração, não chega a essa tela, e não tem mutação ("—").
- Pela techspec §6 (l.103), o lançamento à mão e o desfazer dele também dão `404`. Isso tira dele o caso "colegas trocaram de folha".
- Correção: a techspec diz que a lista inclui o aluno com folha ativa nesta aplicação, mesmo com o vínculo encerrado (sem `sem_folha` para ele). Decida também o manual e o desfazer do transferido.
  - Teste de tela ou e2e: o código do transferido está na lista, sai "Lida: <nome>" e há um `PUT`. Mutação: "montar a lista só pelos alunos ativos".
  - Na l.48, a mutação "exigir vínculo ativo na leitura".

E. **A segunda chamada perdeu a linha "imprime só os convocados".** É do PRD RF18 e estava na rodada 1 ("as folhas novas são só dos convocados"). A l.45 de cenarios.md agora não tem mais isso.
- Correção: devolver o caso. Na segunda chamada, a aplicação só tem folhas dos convocados, e o PDF sem `alunoId` só traz eles. Mutação: "criar folha para a turma inteira".

F. **"Manual e desfazer exigem folha ativa" não tem cenário.** A cláusula é nova, na techspec §5.5 (l.92).
- Correção: manual e desfazer para um aluno `sem_folha` dão `404`, sem gravar. Mutação: "não exigir folha ativa".

G. **Ninguém prova que a chave do PDF é solta.** A techspec §7c (l.130) diz "um por usuário ao mesmo tempo". O caso de cenarios.md:102 só testa o `429` com a chave presa. A mutação "não apagar a chave ao terminar" passa nesse teste e deixa o professor 60 s sem PDF.
- Correção: depois que o primeiro PDF termina, e também quando ele falha, o segundo do mesmo usuário sai com `200`. Mutação: "não apagar a chave ao terminar e no erro".

**Recomendações**
- **Faixa das bolinhas (techspec §5.4 l.87 e cenarios l.25):** a dúvida é desenhada até 0,6, e o limiar de preenchida pode ir até 0,60 na calibração. Com desfoque e ruído, isso fica na borda e o teste fica instável. Limite a dúvida desenhada a 0,55, ou suba o piso para 0,65.
- **Mutação do Tutor (l.51):** está vaga. Se o `limite_base_em` vier igual à hora da leitura, a mutação sobrevive. Se §3 virar check, ela fica vermelha pelo motivo errado. Fixe a mutação (por exemplo, `limite_base_em = leitura + 60 min`) e diga se "`limite_base_em` nulo no papel" é check; se for, ele ganha linha de banco.
- **RF17 (l.43):** é uma linha com sete cláusulas e uma só mutação. Uma linha por rota (`prova`, `tempo`, `respostas/:questao`, `enviar`, `saidas-da-aba`, lista, `comecar`), cada uma com a sua mutação. Junte também l.43 ("como prova não começada") e l.54 ("recusada") num comportamento só para `saidas-da-aba`.
- **Colegas que trocaram de folha (l.35):** está sem mutação. Proposta: "lançar à mão na numeração original", com os dois alunos em versões diferentes da original.
[… 20 linhas cortadas]

## privacy-guardian · 3ª rodada · APROVADO · 2026-11-29 02:29:37 · `tasks/prd-prova-no-papel/revisao-spec.md`

**VEREDITO: APROVADO**

Os dois bloqueantes da rodada 2 estão resolvidos, e a correção não abriu lacuna nova.

**Bloqueante 1 (na segunda chamada, o `alunoId` era conferido contra a turma e não contra os convocados): resolvido.**
- **techspec §6:** o `alunoId`, na rota ou na query, vale pela folha ativa nesta aplicação. A primeira folha só sai para aluno de `alunosDaTurmaEntre` e, com `segunda_chamada_de`, só para convocado. Fora disso, o mesmo `404`.
- **techspec §5.2 e §4:** a primeira folha é criada com `ON CONFLICT DO NOTHING`. O PDF e a lista trazem só folhas ativas e, sem folha, só os alunos da §6.
- Como as folhas da segunda chamada nascem só para convocados (cenarios RF18, linha 58), "tem folha ativa nesta aplicação" já implica convocado. A regra fecha nos dois caminhos: folha existente e primeira folha.
- **Testes:** cenarios §2, linha 86, cobre o não convocado em `reimpressao`, `respostas` (PUT e DELETE) e `cadernos.pdf?alunoId=`, esperando `404` sem nada gravado, com a mutação "conferir só pela turma". A linha 58 cobre o PDF sem `alunoId` e o `GET /papel/folhas`. A leitura por código passa pela folha ativa, então também só alcança convocados.

**Bloqueante 2 (nenhum teste do aviso das fotos da galeria): resolvido.**
- **cenarios §1, RF6, linha 23:** teste de tela que acha o aviso, com o texto exato, junto do seletor "Escolher fotos". A mutação é "tirar o aviso".
- **cenarios §5:** o mesmo texto está na tela de Leitura.
- **AIA N20** (`docs/aia/correcao-de-objetiva.md:309-314`): declara a exceção da galeria e acrescenta esse teste ao "Como se confere".
- **`docs/lgpd.md`:** a linha da imagem da folha declara a exceção, inclusive a ida ao backup em nuvem do aparelho, que o Turmma não cria nem alcança.

**Lacuna nova:** nenhuma bloqueante. Regra nova de isolamento que aceita o transferido traz o teste dela: cenarios §7, linha 62 (a turma nova não vê a tentativa) e linha 63 (e2e). O vínculo do professor continua exigido no ano em curso (§2, linha 83).

```
VEREDITO: APROVADO
Campos pessoais tocados: folha_resposta (aluno, versão, código, criada_em, substituida_em); resposta_atividade.origem, registrada_por, anulada; nome no PDF e na lista; imagem da folha (só na memória da página; a foto da galeria é exceção declarada)
Fora da tabela de dados do docs/lgpd.md: nenhum (as linhas da F6b cobrem todos, com finalidade e retenção; a exceção da galeria entrou na linha da imagem)
Autorização por objeto: ok (techspec §6; cenarios §2, inclusive a linha 86 do não convocado e as linhas 84 e 85 de outra turma e da escola B)
Logs: limpos (só ids e contagens; métricas só com escola_id, com teste na linha 71)
Auditoria: presente (prova_papel.respostas_desfeitas e prova_papel.leitura_substituida, por alvo e sem letras; registro da validação com as contagens)
Envio externo: nenhum; ao servidor sobem só o código e as letras; nenhuma rota aceita imagem (e2e na linha 22, RF6)
Seed/fixture: sintético (turma sintética; JPEGs sem EXIF, com guarda, em repositório público)
Bloqueantes: nenhum
Recomendações:
- cenarios §1: um caso para o aluno que saiu da turma antes do dia da prova, com folha criada no aplicar. Pela §6 ele continua lido e lançado; deixar dito se é o esperado.
- cenarios RF11, linha 34: a troca de origem com as mesmas letras ("conferida" diferente) não vai à auditoria. Aceitável antes do lote; vale um registro no PRD de que não é alteração de nota.
- techspec, linha 4: o cabeçalho ainda diz "rodada 2 da revisão".
```

## revisor-geral · 3ª rodada · REPROVADO · 2026-11-29 02:31:11 · `tasks/prd-prova-no-papel/revisao-spec.md`

VEREDITO: REPROVADO
Escopo: respeitado
Aderência à Tech Spec: divergência em §7b e §9 contra o RF17 do PRD ("o aluno vê o resultado só depois da aprovação, como online") e contra o `cenarios.md` §7 ("e o aluno ver o resultado")
Portão local: não se aplica. É revisão de spec e não há código na árvore. O `conferir` responde "nunca passou nesta árvore", o que é esperado aqui.

**Os dois bloqueantes da rodada 2**

1. **`situacao` da lista revela a leitura: resolvido.** A §7b agora diz "a lista não traz `respondidas`, `iniciadaEm` nem `enviadaEm`, e a `situacao` vem só do estado da aplicação". O `cenarios.md` §1, RF17 (linha 53), prova `para_fazer` com a prova aberta e já lida, e a mutação "ler `enviadaEm` no papel" derruba o teste. Conferi no código: `situacao()` em `apps/api/src/atividade/minha-atividade/minha-atividade.service.ts:65` daria `enviada` sem essa regra.

2. **Anulada no resultado do aluno e nos destaques: resolvido na API e nos destaques, não na tela.**
   - API: §4 (`meu-diagnostico` com `anulada: true`) e §3 (anulada só conferida ou manual, `alternativa` perde o not null).
   - Destaques: §7b ("conta como respondida e errada; fora de 'mesma alternativa em todas'") e cenários RF17, linhas 54 e 55. Isso bate com `mesmaAlternativaEmTodas` e `destaquesDaTentativa` em `packages/core/src/atividade/correcao-de-objetiva.ts`.
   - Tela: o que sobra está no bloqueante novo abaixo.

**Bloqueantes**

- **`techspec.md` §7b (linha 122) e `cenarios.md` §1, RF17 (linha 48): a correção da rodada 2 calou o `GET prova` "também depois" da aprovação, e com isso o aluno nunca vê o resultado.**
  - **O problema.** A tela de hoje só mostra o diagnóstico assim: `Atividade` → `SemMaisRespostas` → `Diagnostico` (`apps/web/src/areas/aluno/Atividade.tsx:321-429`).
    - O caminho depende do `GET prova` com `comecou: true`. A fase vem de `faseDaAtividade(prova)` (`apps/web/src/areas/aluno/atividade.ts:21`).
    - A posição de cada questão sai de `posicaoDaQuestao(prova, …)`.
    - O texto das alternativas ("Você marcou", "A resposta é") sai de `questaoPorNumero(prova, …)`. O `meu-diagnostico` não traz enunciado nem alternativas.
    - Com o `prova` respondendo "não começada, sem questão nem resposta" também depois da aprovação, a tela fica no estado de não começada e o diagnóstico nunca aparece.
  - **Por que é furo da spec.** A §9 só diz "Aluno: 'Prova no papel · dia', sem 'Começar'" e o §5 diz "Aluno | o de hoje". Nenhum dos dois descreve a tela do resultado no papel. A spec contradiz o RF17 e o e2e do §7.
  - **A anulada ainda aparece como branco.** Mesmo que o diagnóstico fosse mostrado, `Atividade.tsx:364` escreve "Ficou em branco" para `alternativa === null`. O `anulada: true` da §4 não tem quem o mostre, e o caso do RF17 (linha 54, "não 'em branco'") só prova a API.
  - **Correção exigida:**
    - Na §7b, definir o que o aluno recebe depois do lote aprovado. Ou o `GET prova` passa a devolver as questões depois da aprovação (sem `respostas`, `ordem` e versão), ou o `meu-diagnostico` passa a trazer enunciado e alternativas.
    - Na §9 e no §5, descrever a tela do aluno no papel: o estado antes da aprovação (sem "Começar"), o resultado depois, e "Anulada (conta como erro)" no lugar de "Ficou em branco".
    - Dizer qual numeração o aluno vê: a original, que difere do caderno dele, ou outra.
    - Acrescentar ao `cenarios.md` um caso de tela (unidade ou e2e) com a anulada mostrada como anulada e o resultado visível depois da aprovação. A mutação que deve derrubar o caso: "prova mudo depois da aprovação" e "anulada rotulada como em branco".

**Recomendações (não bloqueiam)**

- **§7b, `situacao` depois da aprovação.** Ela não vem "só do estado da aplicação": `com_diagnostico` depende de haver correção do aluno no lote aprovado, e o ausente fica `encerrada`. Basta escrever "até a aprovação". Vale também um caso com a prova encerrada e não aprovada, lido e ausente, os dois `encerrada`.
- **§4 e §7b, "a lista não traz `respondidas`".** Hoje `minhaAtividadeSchema.respondidas` é obrigatório (`packages/shared/src/atividade/prova.ts:61`). Falta dizer se o campo vira opcional ou vai zerado no papel.
- **§3 e §4, `anuladas` por questão no lote.** O `questaoDoLoteSchema` entra no `loteApresentadoSchema`, que é cópia gravada em `validacao_do_lote.apresentado`. O campo novo precisa ser opcional para os registros de antes continuarem válidos.
- **As correções das recomendações da rodada 2 foram feitas:** PDF de todos só com folhas ativas (§4), o job do PDF reabre a §7 e o mapa de dados (§7c), as três consultas das vencidas (§7c e `cenarios.md` linha 65).

Arquivos:
- `tasks/prd-prova-no-papel/techspec.md`
- `tasks/prd-prova-no-papel/cenarios.md`
- `apps/web/src/areas/aluno/Atividade.tsx`
- `apps/api/src/atividade/minha-atividade/minha-atividade.service.ts`

## infra-guardian · 3ª rodada · REPROVADO · 2026-11-29 02:31:55 · `tasks/prd-prova-no-papel/revisao-spec.md`

VEREDITO: REPROVADO

Os três bloqueantes da rodada 2 foram resolvidos. Duas das correções abriram lacunas novas, e elas reprovam a spec.

**Os três bloqueantes da rodada 2**
- **(1) Teto do PDF por instância: resolvido.** §7c, "Limite": dois PDFs por instância, num semáforo do processo; `cenarios.md` §4 tem o caso dos três PDFs na mesma instância. O mecanismo escrito para o limite por escola tem defeito (bloqueante novo 1).
- **(2) Primeira folha em paralelo: resolvido.** §5.2: `INSERT … ON CONFLICT DO NOTHING` no índice parcial, relendo a folha ativa. §7c põe as travas sempre na mesma ordem. `cenarios.md` §4 tem a corrida "primeira folha × primeira folha", sem `23505`.
- **(3) A volta do código encerrando a prova no papel: resolvido.** O gatilho do §3 só deixa a prova no papel passar de aberta a encerrada com o `set_config` da transação. O gatilho da tentativa barra o `comecar` do código anterior, e o da resposta barra a escrita do aluno numa tentativa do papel. §7c traz o parágrafo de runbook, e `cenarios.md` §1 (linhas 67 e 69) tem o teste. Conferi no código anterior: em `apps/worker/src/processors/encerrar-provas-vencidas.ts`, cada prova encerra numa transação própria. A prova no papel barrada falha sozinha, e as provas online da mesma escola continuam encerrando.

Caminho quente tocado: prova, migration (e o PDF perto das 7h20)
Rate limit: ok no desenho (por usuário, por escola e por instância); o mecanismo por escola tem defeito (bloqueante 1)
Fila e prioridade: ok (sem job; o PDF vira job se passar da medida)
Concorrência: protegida
Índice e paginação: ok
Degradação de IA: não se aplica
Migration: compatível
Métrica e alerta: ok
Bloqueantes:
1. **`tasks/prd-prova-no-papel/techspec.md:132` e `tasks/prd-prova-no-papel/cenarios.md:125`.** A spec promete "três por escola", mas o mecanismo é um `SET NX PX` na chave única `rl:pdf:e`, e uma chave só guarda uma vaga. Na prática a escola fica com um PDF por vez.
   - Soltar a vaga no `finally` sem token apaga a vaga de outro pedido quando a validade já venceu.
   - A spec não diz o que acontece com o Redis fora.
   - O teste "quatro da mesma escola: `429`" passa mesmo com uma vaga só, então não prova as três.
   - **Correção exigida:** usar o `SchoolSemaphore` que já existe (`packages/core/src/rate-limit/school-semaphore.ts`): prefixo `rl:pdf:e` com máximo 3 e `rl:pdf:u` com máximo 1, chaveado pelo usuário, validade de 60 s. Ele já solta a vaga pelo token e cai para a conta em memória com o Redis fora. Em `cenarios.md` §4, acrescentar:
     - três PDFs da mesma escola em paralelo dão `200`, e o quarto dá `429`;
     - o `finally` de um PDF cuja vaga venceu não solta a vaga de outro.
2. **`tasks/prd-prova-no-papel/techspec.md:42-46` e `:161`.** Os gatilhos novos entram no caminho mais quente da prova online:
   - o de `resposta_atividade` roda em todo salvamento por item e lê a tentativa;
   - o de `tentativa_atividade` roda no `INSERT` do `comecar`.
   
   O `docs/infra.md` §10 manda rodar o teste de carga de novo sempre que uma funcionalidade mexe no caminho quente. A spec não pede isso.
   - **Correção exigida:** em §7c, §10 e `cenarios.md`, exigir o cenário "a prova da manhã" (`infra/k6/prova-online.js`) rodado com a 0070 aplicada:
     - p95 de `put_fluxo_normal_ms` abaixo de `LIMITE_P95_DO_PUT_MS` e comparado com a base;
     - `put_falhas_fora_da_queda` zero e nenhuma resposta perdida;
     - resultado registrado no documento da tarefa.
     
     Os gatilhos leem só pela chave primária, sem `FOR SHARE`.

Recomendações:
- `techspec.md:84`: dar ao `ON CONFLICT` o alvo explícito `(escola_id, atividade_aplicada_id, aluno_id) WHERE substituida_em IS NULL`. Sem alvo, uma colisão no único de `codigo` também cai no `DO NOTHING` sem aviso.
- O parágrafo de runbook "Voltar o código da prova no papel" (§7c) deveria dizer o que é esperado durante a volta: o `atividade.encerrar-vencidas` falha a cada minuto nas escolas com prova no papel vencida, e o alerta "Prova vencida ainda aberta" do código anterior conta a prova no papel. Os dois são esperados, e não é preciso agir.
- `cenarios.md:135`: o `429` causado por outro professor da mesma escola mostra "Já tem um PDF sendo gerado. Espere ele baixar.", texto que soa como se o PDF fosse dele. Separar o texto da vaga do usuário do texto da vaga da escola e da instância.
- Contar a recusa do PDF por motivo (usuário, escola, instância), só com `escola_id`, para saber se o teto aperta às 7h20.
- O `VALIDATE` dos checks em `resposta_atividade` roda na mesma transação que o `ADD`, então a escrita fica parada durante a varredura. É a mesma exceção da 0068, já anotada no `TODO.md`. É a tabela que mais cresce: a partir do staging, levar para arquivo próprio.

## test-engineer · 3ª rodada · REPROVADO · 2026-11-29 02:31:59 · `tasks/prd-prova-no-papel/revisao-spec.md`

VEREDITO: REPROVADO

**Os 7 bloqueantes da rodada 2**

| | Bloqueante | Situação | Onde |
|---|---|---|---|
| A | contrato sem versão nas rotas do professor | resolvido | `cenarios.md:24` cobre `folhas`, `leituras` e o `409`, `reimpressao`, `correcao` e `meu-diagnostico`, e diz qual mutação derruba |
| B | gatilho de `registrada_por` sem caso de banco | resolvido | `cenarios.md:68`, com um uuid de aluno e um de pessoa da escola B |
| C | reimpressão e primeira folha em paralelo | resolvido | `cenarios.md:123-124`, contra `techspec.md:69` e `:84` (`ON CONFLICT DO NOTHING`); as duas corridas têm ordem forçada |
| D | o transferido | resolvido | `cenarios.md:62` (integração) e `:63` (e2e), contra `techspec.md:67` e `:103-104` |
| E | só os convocados na segunda chamada | resolvido | `cenarios.md:58` e `:86`, contra `techspec.md:105` |
| F | manual e desfazer sem folha | resolvido | `cenarios.md:39`, contra `techspec.md:92` |
| G | a vaga do PDF que não era solta | resolvido | `cenarios.md:127`, com a mutação "não soltar no `finally`" |

**Cenários exigidos:** caminho feliz; os de borda (entrou depois, transferido, homônimos, feriado, quem faltou, segunda chamada, foto torta ou com sombra, leitura alterada depois de gravada, virada do ano, correção suspensa, prova vencida, Tutor, volta do código); permissão (matriz, vínculo e disciplina); isolamento (escola B, outra turma, outra aplicação, `alunoId`, convocados, ano em curso); corridas (leitura, manual, desfazer, reimpressão, primeira folha, encerrar, janela, aplicar duas vezes, PDF); queda de rede e recuo; os textos das telas e a acessibilidade.

**Cobertos:** todos os acima, menos o que está nos três bloqueantes. O caminho feliz agora tem o seu e2e (`cenarios.md:156-159`).

**Bloqueantes**

1. **O teto da escola não tem teste possível, por causa do teto por instância** (`techspec.md:132`, `cenarios.md:125-126`). A correção da rodada 2 abriu esta lacuna.
   - O problema: a regra é três PDFs por escola e dois por instância. O teste de integração roda numa instância só. Lá, o terceiro PDF da mesma escola já leva `429` pelo semáforo do processo.
   - Consequência: o caso "quatro da mesma escola: `429`" passa mesmo com a mutação "não gravar a vaga" da escola. E um teste que exija os três primeiros em `200` fica vermelho com a regra inteira.
   - Falta também o mecanismo. Um `SET NX` numa chave só (`rl:pdf:e`) segura uma vaga, não três.
   - Correção exigida, em três partes:
     - Na §7c, dizer como se guardam as três vagas: três chaves `rl:pdf:e:<escola>:1..3`, ou um contador com prazo.
     - No §4 dos cenários, um caso com o teto da instância injetado acima de 3, ou com duas instâncias da API no mesmo Redis. O esperado: três `200` e o quarto `429 PDF_OCUPADO`.
     - A linha "solta no `finally`" (`cenarios.md:127`) passa a valer também para a vaga da escola.

2. **Duas leituras do que é "mesmas marcas" se contradizem, e uma delas quebra a idempotência** (`techspec.md:71`, `:91-92`, `:138` contra `cenarios.md:34`, `:36`, `:119`).
   - O manual com as mesmas marcas tem três respostas no documento:
     - a §4 diz que manual por cima de tentativa existente sem `substituir` dá `409`;
     - a §7c diz "PUT e DELETE idempotentes";
     - a corrida diz "`409` (ou `204` se iguais)".
   - O efeito real: o professor lança à mão, a rede cai, o cliente reenvia e recebe `409` "já tem respostas" pela própria escrita.
   - A leitura tem o mesmo problema. A §5.5 diz que as mesmas marcas dão `200` sem escrever, e o resto dá `409` sem `substituir`. Já `cenarios.md:34` diz que mesmas letras com `conferida` diferente trocam a origem sem auditoria, e não diz se pede `substituir`.
   - Correção exigida:
     - Na §4 e na §5.5, definir a igualdade: só as letras por posição, ou letras e `conferida`. Dizer o que acontece com a origem quando as letras são iguais e a origem muda (leitura para manual, leitura para conferida).
     - No RF12, um caso sequencial: o mesmo `PUT /papel/alunos/:alunoId/respostas` duas vezes, sem `substituir`, dá `204` nas duas, uma tentativa e nenhuma auditoria. Mutação: "comparar só pela existência da tentativa".
     - Tirar o "ou" de `cenarios.md:119`. Uma corrida com dois esperados não prova nada.

3. **O recuo do reenvio entrou sem teste** (`techspec.md:96-97`; `cenarios.md:41` só anda até o teto do primeiro intervalo).
   - O problema: "10 s dobrando até 60 s, com variação", também no `429`, é regra 80. Evita que 45 folhas batam juntas na API que acabou de voltar.
   - O e2e de hoje passa com um intervalo fixo de 10 s.
   - Correção exigida: um caso de unidade (tela) com relógio falso e variação de semente fixa, ou injetada. Ele confere os intervalos sucessivos (cerca de 10, 20, 40, 60 e 60 s, cada um dentro da faixa da variação) e confere que o `429` também recua. Mutação: "intervalo fixo de 10 s".

**Recomendações**

- `cenarios.md:96` ainda diz que a dúvida vai de 0,2 a 0,6, e `:105` e `:27` dizem até 0,55. Unificar em 0,55. Vale também um teste de unidade de que a constante de "preenchida" nunca fica abaixo de 0,60: o teste a 0,55 não prova esse piso.
- `cenarios.md:47`: a mutação "gravar nulo" é pega pelo check do banco, não pela asserção. Ler com um segundo professor vinculado à turma e à disciplina, diferente de quem aplicou. Mutação: "`registrada_por` = `aplicada_por`".
- Falta a corrida ao contrário: a leitura segura o `FOR SHARE`, o encerrar espera, e o aluno entra no lote. O texto antigo da §7c tinha esse caso.
- O `setImmediate` entre alunos (`techspec.md:86`, §11 sobre as regras 00 e 80) não tem prova. Um caso determinístico resolve: o gerador recebe uma função de ceder, espionada, chamada n−1 vezes, ou uma callback agendada antes termina antes do último aluno. A medida de 2 s e de 100 ms pode virar uma linha "medida", como a do RF10.
- PDF que "segura a vaga" e PDF que "falhou" (`cenarios.md:125-127`): dizer como se forçam, com um gerador falso que espera uma promessa ou que lança erro. A vaga do Redis deve ser solta só por quem a pegou (apagar comparando o token).
- `cenarios.md:19`: montar o caso para que a versão com menos folhas não seja a 1 (com 8, 8, 7, 7, é a 3). Senão a mutação "versão fixa 1" não derruba nada.
- `cenarios.md:86`: no PUT e no DELETE, quem não foi convocado já leva `404` por não ter folha ativa. A mutação "conferir só pela turma" só derruba pela `reimpressao` e pelo `cadernos.pdf?alunoId=`. Vale dizer isso na linha.
- `cenarios.md:49-50`: a §7b diz "também depois", mas `tempo`, `respostas/:questao` e `enviar` só são testados antes da aprovação. Incluir o depois, como em `:48` e `:51`.
- `cenarios.md:73` (virada do ano) não tem mutação. Sugestão: "usar o ano da aplicação em vez do ano em curso".

Arquivos: `tasks/prd-prova-no-papel/techspec.md`, `tasks/prd-prova-no-papel/cenarios.md`

## infra-guardian · 4ª rodada · REPROVADO · 2026-11-29 02:34:45 · `tasks/prd-prova-no-papel/revisao-spec.md`

VEREDITO: REPROVADO

Os dois bloqueantes da rodada 3 foram resolvidos:
- **(1) Vaga da escola numa chave só.** Resolvido em `techspec.md` §7c, linha "Limite" (linha 133). A spec agora usa o `SchoolSemaphore` que já existe em `packages/core/src/rate-limit/school-semaphore.ts`: um conjunto ordenado no Redis, cada vaga com token, a hora tirada do próprio Redis e um seguro em memória com `max(1, floor(máximo ÷ instâncias))`. Os casos estão em `cenarios.md` §4, linhas 137 a 141: o usuário, a escola com o teto da instância injetado, a instância, o `finally` e o token.
- **(2) Gatilhos na prova online sem o k6.** Resolvido em §7c, linha "Prova online" (linha 134), e em `cenarios.md` §1, linha 83. O script `infra/k6/prova-online.js` existe e já tem `put_fluxo_normal_ms`, `LIMITE_P95_DO_PUT_MS` (500) e `put_falhas_fora_da_queda == 0`, e o cenário passa pelo `comecar`.

A correção abriu uma lacuna nova, descrita no bloqueante abaixo.

```
VEREDITO: REPROVADO
Caminho quente tocado: prova | migration
Rate limit: ok
Fila e prioridade: ok
Concorrência: corrida em techspec.md:133 (vaga ocupada e não devolvida quando outra camada recusa)
Índice e paginação: ok
Degradação de IA: não se aplica
Migration: compatível
Métrica e alerta: ok
Bloqueantes:
- techspec.md:133 e cenarios.md:137-140. O PDF agora passa por três limites: a vaga do usuário, a vaga da escola e o teto da instância. A spec não diz em que ordem eles são ocupados, nem que a vaga já ocupada volta quando um limite seguinte recusa. O `finally` só cobre o PDF que chegou a rodar. Às 7h20, a instância cheia com PDFs de outras escolas recusa três pedidos da escola X. Se a vaga da escola X foi ocupada antes do teto da instância, cada recusa prende uma vaga por 60 s. A escola X fica bloqueada sem nenhum PDF dela rodando: o limite por escola vira trava contra a própria escola. Os casos do §4 não pegam isso. No "quarto PDF da mesma escola" e nos "três PDFs na mesma instância", nada confere se a vaga já ocupada foi devolvida.
  Correção exigida: em §7c, fixar a ordem (o teto da instância primeiro, porque é local e barato, depois o usuário, depois a escola) e dizer que toda vaga ocupada antes de uma recusa é devolvida na hora, antes do `429`. Em cenarios.md §4, acrescentar: (a) a instância recusa e a mesma escola e o mesmo usuário conseguem gerar logo depois, com `200`; (b) a escola recusa e o mesmo usuário consegue logo depois que uma vaga da escola abre. A mutação que derruba os dois: não devolver a vaga anterior na recusa.
Recomendações:
- §7c "Prova online" diz "comparado à base", mas não diz qual é a base. Ela deve ser a mesma rodada do k6 na `develop` antes da 0070, na mesma máquina, com a diferença tolerada escrita no documento da tarefa.
- §7c: dizer a validade da vaga do PDF (60 s) ao lado da regra "acima de 2 s vira job", para quem implementa não reaproveitar o `VALIDADE_DA_VAGA_DA_PLANILHA_MS` de 30 s.
- O `rl:pdf:u` reaproveita o `SchoolSemaphore` com o id do usuário no lugar da escola. Vale uma linha na spec dizendo que a chave é `rl:pdf:u:{usuarioId}`, para ninguém montá-la com a escola.
```

## revisor-geral · 4ª rodada · REPROVADO · 2026-11-29 02:35:39 · `tasks/prd-prova-no-papel/revisao-spec.md`

VEREDITO: REPROVADO

Escopo: respeitado

Aderência à Tech Spec: divergência em §7b, onde o `GET prova` aprovado responde "como a online corrigida" com um contrato que não aceita as linhas que a §3 cria no papel.

Portão local: a mensagem do `conferir` é "portão local: nunca passou nesta árvore. Rode `node tools/processo/portao-local.ts --tarefa`.". Esta revisão é de spec e não tem código na árvore, então não conto isso como bloqueante. O carimbo passa a valer nas tarefas de código.

**O bloqueante da rodada 3 foi resolvido no texto**
- §7b (techspec.md:124-126): depois do lote aprovado, o `prova` responde como a online corrigida, na ordem do caderno, sem `versao` nem origem. A tela mostra "Anulada (conta como erro)".
- §4 (techspec.md:75): o `meu-diagnostico` ganha `anulada: true`.
- §9 (techspec.md:156): a tela do aluno mostra o resultado depois da aprovação.
- cenarios.md:50-60 e §5:156 cobrem antes e depois da aprovação, a anulada na tela e os destaques.
- Conferi no código que a tela já ordena o diagnóstico pela ordem do caderno a partir do `prova` (`apps/web/src/areas/aluno/Atividade.tsx:355-363`). Por isso a escolha de reabrir o `prova` resolve o problema.

**Mas a correção abriu uma lacuna que traz o mesmo problema de volta**

Bloqueantes:
- **techspec.md:124-125 (§7b) e cenarios.md:51.** O texto diz que o `prova` aprovado traz "as respostas" como a online. O contrato dessas respostas não aceita alternativa nula.
  - O contrato é `respostaSalvaSchema`, com `alternativa: alternativaSchema`, que não aceita nulo (`packages/shared/src/atividade/prova.ts:101`, usado em `provaResponseSchema`, :137).
  - A §3 (techspec.md:44-45, 49-50) grava branco e anulada do papel como linhas com `alternativa` nula.
  - `MinhaAtividadeService.#emAndamento` passa `respostas(id)` inteiro para `provaOnlineResponseSchema.parse` (`apps/api/src/atividade/minha-atividade/minha-atividade.service.ts:172`). A consulta (`minha-atividade.repository.ts:350`) não filtra essas linhas.
  - Resultado: todo aluno do papel com uma questão em branco ou anulada recebe erro interno no `GET prova`. A tela fica em `ErrorState` e não chega ao `Diagnostico`. É justamente o caso mais comum na correção.
  - O cenário da linha 51 não pega isso: não fala de branco nem de anulada. A linha 52 é unidade de tela com dado falso.
  - Correção exigida: decidir na §4 e na §7b o que o `prova` do papel leva em `respostas` e registrar no `cenarios.md`. Por exemplo: só as linhas com letra, com branco e anulada fora, e o resultado vindo do `meu-diagnostico`. Ou então o schema aceita nulo, mas aí é preciso dizer como isso afeta o cliente online. Dizer também o que "Você respondeu n de m" conta no papel, já que a §7b manda contar a anulada como respondida (`apps/web/src/areas/aluno/atividade.ts:170`). Na linha 51 do `cenarios.md`, o caso de integração precisa ter um branco e uma anulada. A mutação que deve derrubá-lo é "passar a linha de `alternativa` nula ao contrato do `prova`".

Recomendações:
- **§7b contra o cenarios.md, linhas 53-55.** A §7b diz que `tempo`, `respostas/:questao`, `enviar` e `saidas-da-aba` ficam mudas "até o lote aprovado". Os cenários dizem "antes e depois da aprovação". Ajustar a frase da §7b para "sempre", como está nos cenários.
- **Cartão "Enviada em …".** Depois da aprovação, a tela de hoje mostra "Atividade enviada. Enviada em <data>" (`Atividade.tsx:400-404`). No papel, essa data seria a hora da leitura, não a do aluno. Vale a §9 e o `cenarios.md` §5 dizerem que no papel o cartão mostra "Prova no papel · <dia>".
- **Cabeçalho da techspec.md:4.** Ainda diz "rodada 3 da revisão".
- **Ordem do `cenarios.md` §1.** Há linhas de RF12, RF16 e RF1 (49, 58, 64) fora da ordem dos requisitos. Agrupar ajuda quem for escrever os testes.

## test-engineer · 4ª rodada · REPROVADO · 2026-11-29 02:36:03 · `tasks/prd-prova-no-papel/revisao-spec.md`

VEREDITO: REPROVADO

**Os três bloqueantes da rodada 3 foram resolvidos.**

1. **Teto da escola sem teste possível: resolvido.**
   - O mecanismo agora é o `SchoolSemaphore`, que já existe em `packages/core/src/rate-limit/school-semaphore.ts` e já tem testes. Ele guarda as vagas num conjunto ordenado no Redis, cada uma com token, e cai num seguro em memória sem Redis (`techspec.md:133`).
   - O caso com o teto da instância injetado em 10 está em `cenarios.md:138`: três `200`, o quarto `429` com motivo escola. A mutação "`maximo` 1 na escola" derruba o caso.
   - O `finally` vale para o usuário e para a escola, com gerador falso que espera ou que lança (`cenarios.md:140`). Soltar só com o token está em `cenarios.md:141`.
2. **"Mesmas marcas" contraditório: resolvido.**
   - A igualdade está definida em `techspec.md:91-92`: marcas por posição, `conferida` não conta, nada muda, nem a origem.
   - A §4 (`techspec.md:70`) só exige `substituir` com outras marcas.
   - `cenarios.md:34` cobre a leitura, com a mutação "comparar `conferida`".
   - O caso sequencial que pedi está em `cenarios.md:49`: o mesmo PUT manual duas vezes dá `204` nas duas, uma tentativa e nenhuma auditoria. Manual igual a uma leitura mantém a origem `leitura`. A mutação é "comparar só pela existência da tentativa".
   - O "ou" da corrida virou duas linhas, cada uma com um esperado (`cenarios.md:130-131`).
3. **Recuo do reenvio sem teste: resolvido.** O caso está em `cenarios.md:43`: unidade da tela, relógio falso, variação com semente fixa, intervalos de 10, 20, 40, 60 e 60 s, e o `429` também recua. A mutação é "intervalo fixo de 10 s".

**Todas as recomendações da rodada 3 foram feitas:**
- o 0,55 unificado (`:27`, `:106`, `:115`);
- o piso de 0,60 (`:81`);
- o segundo professor (`:48`);
- a corrida encerrar × leitura (`:128`);
- a função de ceder (`:80`) e a medida (`:82`);
- a versão 3 (`:19`);
- a nota na linha dos convocados (`:96`);
- o "antes e depois" de `tempo`, `respostas` e `enviar` (`:53-55`);
- a mutação da virada do ano (`:79`).

**Cenários exigidos:**
- caminho feliz;
- borda:
  - entrou depois;
  - transferido;
  - homônimos;
  - feriado;
  - quem faltou e a segunda chamada;
  - foto torta ou com sombra;
  - leitura alterada depois de gravada;
  - virada do ano;
  - correção suspensa;
  - prova vencida;
  - Tutor;
  - volta do código;
  - resultado do aluno depois da aprovação;
- permissão: matriz, vínculo e disciplina;
- isolamento: escola B, outra turma, outra aplicação, `alunoId`, convocados, ano em curso;
- corridas: leitura, manual, desfazer, reimpressão, primeira folha, encerrar, janela, aplicar duas vezes, PDF nas três camadas;
- queda de rede e recuo;
- textos das telas e acessibilidade.

**Cobertos:** todos os acima, menos o bloqueante abaixo. A mudança da §7b, com `prova` respondendo depois da aprovação, tem testes em `cenarios.md:50-53` e `:59-60`.

**Bloqueantes:**
1. **A correção da rodada 3 abriu uma lacuna: a vaga ocupada não é devolvida quando um limite seguinte recusa** (`techspec.md:133`; `cenarios.md:137-140`). Concordo com o `infra-guardian` da rodada 4.
   - O problema: o PDF passa por três limites (usuário, escola, instância). A spec não diz em que ordem eles são ocupados, nem que a vaga já ocupada volta na recusa. O `finally` de `cenarios.md:140` só cobre o PDF que chegou a rodar.
   - Por que o teste atual não pega: em `cenarios.md:138`, o quarto professor pode ficar com a vaga do usuário presa por 60 s depois do `429` da escola, e o caso continua verde. Em `cenarios.md:139`, a escola do terceiro pode ficar com a vaga presa, e o caso continua verde também.
   - Correção exigida, na §7c: fixar a ordem (instância, depois usuário, depois escola) e dizer que toda vaga já ocupada é devolvida antes do `429`.
   - Correção exigida, no §4 dos cenários, dois casos novos:
     - (a) a instância recusa, e logo depois a mesma escola e o mesmo usuário geram com `200`;
     - (b) a escola recusa, e o mesmo professor recusado gera com `200` assim que uma vaga da escola abre.
   - Mutação dos dois casos: "não devolver a vaga anterior na recusa".

**Recomendações:**
- **`cenarios.md:43`:** a faixa da variação não está na spec ("com variação", `techspec.md:96`). Do jeito que está, a mutação "sem variação" passa. Fixar a faixa (por exemplo ±20%) e conferir que duas sementes dão intervalos diferentes.
- **`techspec.md:121-124`:** o texto diz que `tempo`, `respostas`, `enviar` e `saidas-da-aba` ficam mudos "até o lote aprovado", e os cenários (`:53-55`) exigem "antes e depois". Escrever na §7b que, depois da aprovação, só `prova` e `meu-diagnostico` mudam.
- **Lista do aluno depois da aprovação:** `respondidas` e `situacao` não estão definidas nem testadas (`cenarios.md:57` só cobre o antes). O mesmo vale para `prova` do aluno ausente depois da aprovação.
- **`cenarios.md:128`:** a mutação "encerrar sem `FOR UPDATE`" só derruba o caso se o `encerrarProva` ler as tentativas antes do `UPDATE`, porque o `UPDATE` sozinho já espera o `FOR SHARE`. Dizer isso na linha.
- **`techspec.md:113`:** manual ou leitura com as mesmas marcas e `substituir: true` gera `leitura_substituida`? Dizer que não (nada muda) e pôr o caso na linha do RF11 ou do RF12.
- **Linhas com "—" que aceitam mutação:**
  - `:35`: "Usar a nova" sem mandar `substituir`;
  - `:69`: não tratar o `NotAllowedError`;
  - `:126`: a reimpressão apaga a tentativa.
- **`cenarios.md:51`:** pôr também a mutação "numeração original no lugar da ordem do caderno". A asserção já cobre o caso, mas a coluna só cita uma mutação.

Arquivos: `tasks/prd-prova-no-papel/techspec.md`, `tasks/prd-prova-no-papel/cenarios.md`

## infra-guardian · 5ª rodada · REPROVADO · 2026-11-29 02:37:50 · `tasks/prd-prova-no-papel/revisao-spec.md`

VEREDITO: REPROVADO
Caminho quente tocado: prova | migration
Rate limit: ok
Fila e prioridade: ok
Concorrência: protegida
Índice e paginação: ok
Degradação de IA: não se aplica
Migration: compatível
Métrica e alerta: ok
Bloqueantes:
- **O bloqueante da rodada 4 foi resolvido no texto da spec, mas metade da regra ficou sem teste.** O `techspec.md` §7c, linha "Limite" (`tasks/prd-prova-no-papel/techspec.md:134`), agora fixa a ordem instância, usuário, escola e diz que a recusa devolve na hora as vagas já tomadas. A falha está nos testes.
  - **`cenarios.md:144` se contradiz.** A coluna de ordem diz "idem", que copia "dois de outras escolas seguram a instância" da linha anterior. Com a instância cheia, quem recusa é a instância, e o caso "a escola recusa" não chega a acontecer.
  - **A devolução da vaga da instância não tem teste.** Essa vaga é o semáforo do processo, sem validade e sem Redis. Em `:144`, com o teto injetado em 10 (como em `:140`), uma vaga de instância presa não muda o resultado.
  - **`cenarios.md:139` não confere o que sobra depois da recusa por usuário.** Ali a recusa vem depois de a vaga da instância ter sido tomada.
  - **A consequência às 7h20:** basta devolver o `rl:pdf:u` e esquecer a vaga da instância para os testes passarem. Na segunda-feira, cada recusa por escola ou por usuário prende uma vaga da instância para sempre. Com o teto de produção em 2, duas recusas deixam a instância sem gerar PDF para nenhuma escola até reiniciar.
  - **Correção exigida, item 1:** em `:144`, troque "idem" por "três professores da escola seguram, com o teto da instância injetado em 4". O quarto pedido toma a última vaga da instância e a vaga do usuário, e a escola recusa. Quando um dos três termina, o mesmo usuário recebe `200`, o que só é possível se a vaga da instância foi devolvida. Mutação: "devolver só as vagas do Redis, não a da instância".
  - **Correção exigida, item 2:** em `:139`, com o teto da instância em 2 (o de produção), depois do `429` com motivo usuário, um PDF de outra escola recebe `200`. Mutação: "não devolver a vaga da instância quando o usuário recusa".

Recomendações:
- `cenarios.md:143`: com a ordem da §7c, a instância recusa antes de qualquer vaga ser tomada, então a mutação escrita ("não devolver a vaga anterior na recusa") não derruba o caso. A mutação que o derruba é "ocupar usuário e escola antes da instância". Vale reescrever também "depois, a escola e o usuário recusados", que não diz o que acontece.
- §7c: escreva a validade da vaga do usuário (60 s) separada da validade da escola, para a tarefa não ler as duas como uma só configuração.
- §7c: diga que o semáforo da instância é devolvido no mesmo `finally` que solta as vagas do Redis, para a tarefa não precisar adivinhar a estrutura.

Sem lacuna nova nas outras mudanças:
- **k6 (§7c, "Prova online"):** a comparação com a `develop` sem a 0070 bate com o `LIMITE_P95_DO_PUT_MS` e o `put_falhas_fora_da_queda` de `infra/k6/prova-online.js`.
- **Recuo de ±20% (§5):** espalha os reenvios, para as fotos que falharam juntas não voltarem todas no mesmo instante, e tem teste em `cenarios.md:44`.
- **`prova` do aluno aprovado (§7b):** não mexe em carga.

## test-engineer · 5ª rodada · REPROVADO · 2026-11-29 02:38:01 · `tasks/prd-prova-no-papel/revisao-spec.md`

VEREDITO: REPROVADO

A correção da §7c está certa. Os casos novos de `cenarios.md` §4, porém, não provam a parte mais perigosa dela: a vaga da instância devolvida. O resto da rodada está resolvido.

**Cenários exigidos:**
- Limites do PDF na ordem instância, usuário e escola, com as vagas já tomadas devolvidas quando um limite seguinte recusa.
- Cada ponto de devolução com um caso e uma mutação próprios:
  - a recusa do usuário devolve a vaga da instância;
  - a recusa da escola devolve a vaga da instância e a do usuário;
  - o `finally` solta as três vagas, inclusive a da instância.
- `prova` depois do lote aprovado só com as linhas que têm letra (o pedido do revisor-geral).
- As recomendações da rodada 4.

**Cobertos:**
- **Texto da correção:** a §7c está em `tasks/prd-prova-no-papel/techspec.md:134`: "PDF, nesta ordem: 2 por instância (…), `rl:pdf:u:{usuarioId}` 1, `rl:pdf:e` 3 por escola (…); recusa devolve na hora as vagas já tomadas". Ordem e devolução estão escritas.
- **Vaga do usuário na recusa da escola:** provada em `cenarios.md:144`. Uma vaga da escola abre e o mesmo usuário recebe `200`. Se a vaga do usuário ficasse presa (60 s), ele levaria `429` de usuário, e o teste ficaria vermelho.
- **§7b:** `techspec.md:124-126` ficou com "em `respostas`, só as linhas com letra". O caso está em `cenarios.md:52`, com a mutação "passar a linha de `alternativa` nula ao contrato do `prova`", que chega à cláusula. A tela está em `:53` e o `meu-diagnostico` em `:61`.
- **Recomendações da rodada 4, todas feitas:**
  - recuo com ±20% e duas sementes (`:44`);
  - `substituir` com as mesmas marcas (`:36`);
  - a lista depois da aprovação (`:58`);
  - a nota da mutação do encerrar × leitura (`:130`);
  - as mutações nas linhas que tinham "—" (`:72-78`, `:80-83`).

**Bloqueantes:**

1. **A vaga da instância nunca é provada devolvida.** Esse é o vazamento mais grave da §7c. O semáforo da instância fica na memória do processo e não vence, ao contrário das vagas no Redis, que vencem em 60 s. Com o teto em 2, dois vazamentos travam todo PDF da instância até o processo reiniciar, às 7h20 de uma segunda. São três pontos sem prova:
   - **`cenarios.md:143`: o caso não chega à cláusula.** A instância é o primeiro limite, então quando ela recusa ainda não há vaga tomada para devolver. A mutação "não devolver a vaga anterior na recusa" sobrevive a esse caso. O trecho "depois, a escola e o usuário recusados" também não pode ser montado: com dois de outras escolas segurando a instância, qualquer pedido para nela e nunca chega ao usuário nem à escola. A recusa do usuário, que é a que deveria devolver a vaga da instância, fica sem caso. **Correção exigida:** trocar este caso por este outro. Teto 2. O usuário U segura um PDF, o que ocupa uma vaga da instância. Um segundo PDF de U é recusado com motivo usuário. Logo depois, um PDF de outra escola recebe `200`. Com o vazamento, a instância fica em 2 de 2 e esse PDF leva `429` de instância. Mutação: "não devolver a vaga da instância na recusa do usuário".
   - **`cenarios.md:144`: o "idem" da ordem forçada contradiz o próprio caso.** "Dois de outras escolas seguram a instância" com o teto em 2 faz a recusa vir da instância, não da escola. E, mesmo com o teto injetado em 10, como em `:140`, uma vaga da instância presa não muda nenhum resultado. **Correção exigida:** escrever a ordem forçada por extenso. Teto da instância injetado em 4. Três professores da escola E seguram vagas. U, da mesma escola, toma a quarta vaga da instância e a do usuário, e a escola recusa. Duas asserções:
     - um PDF de outra escola recebe `200` (mutação "não devolver a vaga da instância na recusa da escola");
     - quando uma vaga da escola abre, U recebe `200` (mutação "não devolver a vaga do usuário na recusa da escola").

     Hoje uma mutação só, "idem", cobre os dois pontos de devolução. Uma devolução parcial, que solte o usuário e esqueça a instância, passaria em todos os casos.
   - **`cenarios.md:142`: o `finally` não prova a vaga da instância.** O caso refaz o PDF "do mesmo usuário e da escola", e isso prova só as chaves no Redis. Com o teto em 2, um único vazamento da instância deixa o PDF seguinte passar. **Correção exigida:** nesse caso, injetar o teto da instância em 1, ou fazer três PDFs em sequência, um deles com o gerador falso que lança. O último deve receber `200`. Mutação: "não soltar a vaga da instância no `finally`". Esse ponto não estava na rodada 4. Ele entra agora porque é o mesmo semáforo, e é a correção desta rodada que o expõe.

**Recomendações:**
- `cenarios.md:79` ainda tem "—" na mutação. Sugestão: "exigir vínculo ativo para quem tem folha ativa".
- `techspec.md:4` ainda diz "rodada 4 da revisão".
- `cenarios.md:139` poderia também afirmar que a vaga da instância voltou depois do `429` do usuário. O caso novo do bloqueante 1 já cobre isso, então basta citá-lo ali.

## revisor-geral · 5ª rodada · REPROVADO · 2026-11-29 02:38:56 · `tasks/prd-prova-no-papel/revisao-spec.md`

VEREDITO: REPROVADO

Escopo: respeitado

Aderência à Tech Spec: divergência em §7b, §4 e §9. O contrato que o aluno recebe não tem como produzir a tela que a própria spec descreve.

Portão local: não se aplica. É revisão de spec e nenhum código mudou. O `conferir` responde "nunca passou nesta árvore", o que é esperado aqui.

**O bloqueante da rodada 4 foi resolvido.** Em `techspec.md` §7b (linhas 124 a 126), o `prova` aprovado leva em `respostas` só as linhas com letra. Branco e anulada chegam ao aluno pelo `meu-diagnostico`. As rotas de escrita e o `tempo` ficam mudas sempre. Em `cenarios.md` §1, a linha 52 tem a mutação "passar a linha de `alternativa` nula ao contrato do `prova`", e as linhas 54 a 56 cobrem o resto. Conferi no código: `respostaSalvaSchema` (`packages/shared/src/atividade/prova.ts:101`) não precisa mudar. A tela já tira "Ficou em branco" e "Você marcou" de `questao.alternativa === null` do diagnóstico (`apps/web/src/areas/aluno/Atividade.tsx:364-365`), e a anulada entra por `anulada: true`.

Bloqueantes:

1. **A correção deixou uma lacuna nova: o aluno não recebe nada que diga que a prova é no papel, nem o dia dela.**
   - **Antes da aprovação.** `techspec.md:123` diz que o `prova` "responde como a prova não começada". Isso é o ramo `comecou: false` de `provaAntesDeComecarResponseSchema` (`packages/shared/src/atividade/prova.ts:239-245`), que traz só `janela` e `duracaoMin`. Com `comecou: false` e janela não nula, a porta monta `AntesDeComecar` (`apps/web/src/areas/aluno/AntesDeComecar.tsx:137`). Essa tela mostra "Começar" sempre que a janela está aberta (`AntesDeComecar.tsx:90-93`). Isso contradiz `techspec.md:157` e `cenarios.md:160`, que pedem "Prova no papel · dia", sem "Começar". No dia da prova o aluno clica e recebe a recusa do `comecar`.
   - **Depois da aprovação.** `techspec.md:124-126` manda o `prova` responder "como a online corrigida" e a tela trocar "Você respondeu" e "Enviada em" por "Prova no papel · dia". Mas `provaResponseSchema` (`prova.ts:130-139`) não tem `modo` nem janela. Pior: o `Atividade` recebe a prova já sem o `tempo` (`apps/web/src/api/atividades-do-aluno.ts:87-90`). Então `SemMaisRespostas` (`Atividade.tsx:410-414`) não tem como saber que é papel, nem qual foi o dia.
   - **Valores da tentativa do papel.** O check de hoje exige `enviada_em` sempre que há `envio` (`packages/core/src/db/schema/tentativa-atividade.ts:56`). `envio = 'papel'` também obriga a pôr `'papel'` em `ENVIOS_DA_TENTATIVA` (`packages/shared/src/atividade/atividade-aplicada.ts:14`), porque é dele que sai o tipo da coluna. Esse enum alimenta `tempoDaProvaSchema.envio` (`prova.ts:231`), que vai ao aluno dentro do `prova`. A spec não diz o que `enviadaEm` e `tempo.envio` levam no `prova` aprovado do papel. Hoje isso fica para o implementador resolver mexendo num contrato estrito do `packages/shared` (regra 00.6), e é justamente a divergência decidida em silêncio.

   **Correção exigida.**
   - **Em `techspec.md` §4:** uma linha para `GET /atividades-aplicadas/:id/prova` (e o item de `minhas-atividades`, se a tela usar a lista) com o campo que diz o modo nos dois ramos, e de onde vem o dia no ramo `comecou: true`.
   - **Em `techspec.md` §7b:** o que `enviadaEm` e `tempo.envio` levam no papel, se `'papel'` entra em `ENVIOS_DA_TENTATIVA` (e com isso em `tempoDaProvaSchema`) ou é traduzido antes de sair para o aluno.
   - **Em `techspec.md` §9:** qual componente o aluno vê antes da aprovação no lugar de `AntesDeComecar`.
   - **Em `cenarios.md` §1:**
     - um caso de tela "prova no papel aberta, antes da aprovação: sem 'Começar', com 'Prova no papel · <dia>'", com a mutação "montar `AntesDeComecar` no papel";
     - um caso de contrato que prove que o `prova` aprovado passa por `provaOnlineResponseSchema` com o `envio` da tentativa do papel.

Recomendações:
- `techspec.md:75`: a rota aparece como `/minhas-atividades/:id/meu-diagnostico` debaixo do prefixo `/v1/atividades-aplicadas/:id`. A rota real é `GET v1/atividades-aplicadas/:id/meu-diagnostico` (`apps/api/src/atividade/minha-atividade/minha-atividade.controller.ts:109`).
- `cenarios.md:143`: a instância é o primeiro limite, então quando ela recusa nenhuma vaga foi tomada antes. A mutação "não devolver a vaga anterior na recusa" não derruba este caso, só o da linha 144. Vale trocar por "o usuário e a instância tomados, a escola recusa" ou tirar a linha. A decisão é do `test-engineer`.
- `techspec.md:134`: "seguro em memória" está ambíguo ao lado da regra 80.5. Vale uma frase dizendo o que acontece com a vaga da escola quando o Redis cai. Isso é com o `infra-guardian`.

## infra-guardian · 6ª rodada · APROVADO · 2026-11-29 02:40:34 · `tasks/prd-prova-no-papel/revisao-spec.md`

VEREDITO: APROVADO
Caminho quente tocado: prova | migration
Rate limit: ok
Fila e prioridade: ok
Concorrência: protegida
Índice e paginação: ok
Degradação de IA: não se aplica
Migration: compatível
Métrica e alerta: ok
Bloqueantes: nenhum.

O bloqueante da rodada 5 foi resolvido. Cada ponto em que a vaga da instância e as outras são devolvidas agora tem um caso que fica vermelho se a devolução for tirada:

- **O usuário recusa**, em `tasks/prd-prova-no-papel/cenarios.md:141`. O teto da instância é 2. O segundo PDF do mesmo usuário toma a última vaga da instância e recebe `429`. Logo depois, um PDF de outra escola precisa receber `200`. Se a vaga da instância não voltar na recusa do usuário, esse PDF recebe `429`.
- **A instância recusa**, em `cenarios.md:145`. Quando a instância abre, o mesmo usuário recebe `200`. A mutação "ocupar usuário e escola antes da instância", sem devolver as duas vagas, deixa o caso vermelho pelo limite de 1 por usuário.
- **A escola recusa**, em `cenarios.md:146`, com teto 4 na instância e as duas asserções:
  - um PDF de outra escola logo depois recebe `200`. Isso prova que a vaga da instância voltou.
  - quando um dos três professores termina, o quarto recebe `200`. Isso prova que a vaga do usuário voltou e que o `finally` soltou a vaga da escola.
- **O `finally` com teto 1**, em `cenarios.md:144`. Com um PDF que terminou e outro que lançou erro, o pedido seguinte do mesmo usuário recebe `200`. Isso prova que a vaga da instância e a do usuário saem nos dois caminhos.
- **A Tech Spec**, em `tasks/prd-prova-no-papel/techspec.md:132`. A ordem é instância, usuário e escola. Na recusa, as vagas já tomadas voltam na hora, e o mesmo `finally` solta as três. Isso bate com os casos acima.

A correção não abriu lacuna nova que bloqueie. Os tetos injetados (1, 4 e 10) dependem do "teto configurável" da §7c, e o caso do token (`cenarios.md:147`) continua valendo.

Recomendações:
- `cenarios.md:144`: falta provar que a vaga da escola sai no `finally` quando o gerador lança erro. Cada semáforo devolve a própria vaga separadamente (`packages/core/src/rate-limit/school-semaphore.ts`), e o teto da escola é 3. Por isso dois PDFs que vazam a vaga da escola ainda deixam o seguinte receber `200`. Hoje só o caminho de sucesso prova a vaga da escola (`cenarios.md:146`). Para provar também o caminho de erro, injete o teto da escola em 1 nesse caso, ou rode três falhas seguidas antes do pedido que espera `200`. Hoje esse vazamento prenderia a escola por no máximo os 60 s de validade.
- `cenarios.md:146`: diga se o PDF de outra escola segura a vaga ou termina antes de o quarto professor tentar de novo. As duas leituras levam ao mesmo `200`, mas a pessoa que implementar não precisa adivinhar.

## test-engineer · 6ª rodada · REPROVADO · 2026-11-29 02:41:00 · `tasks/prd-prova-no-papel/revisao-spec.md`

VEREDITO: REPROVADO

O bloqueante da rodada 5 foi resolvido para a vaga da instância nos três pontos. A correção abriu uma lacuna pequena, na vaga da escola, no `finally` do caminho que falha.

**O bloqueante da rodada 5, ponto a ponto**
- **Recusa do usuário:** resolvido em `cenarios.md:141`. Com teto 2 e o primeiro PDF segurando, o segundo do mesmo usuário toma a última vaga da instância e é recusado pelo usuário. Logo depois, um PDF de outra escola recebe `200`. Se a vaga da instância vazasse, essa outra escola receberia `429` pela instância.
- **Recusa da escola:** resolvido em `cenarios.md:146`. Com teto 4, o quarto toma a última vaga da instância e é recusado pela escola. O PDF de outra escola recebe `200`, o que prova a volta da vaga da instância. Quando um dos três termina, o quarto recebe `200`, o que prova a volta da vaga do usuário.
- **`finally`:** resolvido para a instância em `cenarios.md:144`. Com teto 1, depois de um PDF que terminou e de outro que falhou, o seguinte recebe `200`. A Tech Spec diz a mesma coisa em `techspec.md:132` ("recusa devolve na hora as já tomadas, e o mesmo `finally` solta as três").

**Cenários exigidos:**
- devolução das três vagas do PDF (instância, usuário, escola) na recusa e no `finally`, tanto quando o gerador termina quanto quando ele lança;
- contrato do aluno no papel: `modo` nos dois ramos, `janela` no `comecou: true` e `tempo.envio` `papel` aceito pelo schema;
- tela `ProvaNoPapel` no lugar de `AntesDeComecar`;
- aluno que saiu da turma antes da prova.

**Cobertos:**
- `cenarios.md:141`, `:144` (instância e usuário), `:146` e `:147`;
- RF17 em `:53` e `:54`, com uma mutação que chega à cláusula (tirar `papel` de `ENVIOS_DA_TENTATIVA` faz o `provaOnlineResponseSchema` recusar). Batem com `techspec.md:74` e `:155`;
- o aluno que saiu da turma em `cenarios.md:81`, coerente com `techspec.md:102-103`.

**Bloqueantes:**
- `cenarios.md:144`: a coluna de mutação diz que a linha derruba "não soltar no `finally` a vaga do Redis". Para `rl:pdf:u` isso vale. Para `rl:pdf:e`, não:
  - **O problema:** a escola aceita 3 PDFs. O teste faz duas rodadas (uma termina, outra falha) e depois pede um terceiro PDF. Mesmo que as duas rodadas vazem a vaga da escola, o terceiro ainda entra e recebe `200`.
  - **O que fica sem teste:** a linha `:146` só prova a volta da vaga da escola quando o PDF termina. Por isso a mutação "soltar a vaga da escola fora do `finally`" continua verde. É a cláusula nova da `techspec.md:132` ("o mesmo `finally` solta as três") sem bloco para uma das três vagas.
  - **Correção exigida:** em `:144`, provar a volta da vaga da escola também quando o gerador lança. Serve qualquer uma destas:
    - três PDFs de três professores da mesma escola, todos com o gerador que lança, e depois um quarto: `200`;
    - ou, depois de cada rodada, conferir no Redis que `rl:pdf:e:{escolaId}` e `rl:pdf:u:{usuarioId}` não têm ninguém segurando;
    - e, nos dois casos, corrigir o texto da mutação para nomear as duas chaves.

**Recomendações:**
- **`cenarios.md:141`:** escrever que o primeiro PDF ainda segura a vaga quando chega o PDF da outra escola. Hoje só o "logo depois" garante isso; se o primeiro já tiver terminado, o teste não prova a devolução.
- **`cenarios.md:145`:** a mutação "ocupar usuário e escola antes da instância" não derruba a linha se a recusa também devolve as vagas. O que a linha prova é a devolução, não a ordem. Ajustar o texto ou trocar a mutação.
- **`cenarios.md:55`:** conferir na tela aprovada que "Você respondeu" e "Enviada em" não aparecem e que "Prova no papel · dia" aparece. É a regra de `techspec.md:124`, hoje só listada no §5 (`:162`), sem mutação.
- **`cenarios.md:56`:** deixar claro que o `tempo` como não começada é a rota `tempo`, e que o `tempo.envio` `papel` da linha `:54` é o campo dentro da resposta do `prova`. Os dois nomes iguais confundem quem implementa.
- **`techspec.md:4`:** o status ainda diz "rodada 5 da revisão".

Arquivos:
- tasks/prd-prova-no-papel/cenarios.md
- tasks/prd-prova-no-papel/techspec.md

## revisor-geral · 6ª rodada · REPROVADO · 2026-11-29 02:41:43 · `tasks/prd-prova-no-papel/revisao-spec.md`

VEREDITO: REPROVADO
Escopo: respeitado
Aderência à Tech Spec: divergência em §7b e §9. A tela do resultado do aluno no papel, como está escrita, chama uma rota que a própria spec recusa.
Portão local: não se aplica. Esta rodada revisa a spec, sem código; o `conferir` responde "nunca passou nesta árvore", o que é esperado.

**O bloqueante da rodada 5 foi resolvido nos três pontos:**
- **O modo e o dia no contrato:** §4, linha 74 de `tasks/prd-prova-no-papel/techspec.md`. A spec põe `modo` nos dois ramos do `GET prova` e `janela` no `comecou: true`. Hoje o `provaAntesDeComecarResponseSchema` já tem `janela`, então o dia chega também antes de começar.
- **"Começar" na prova no papel:** §9, linhas 155 e 156. `ProvaNoPapel` substitui `AntesDeComecar`. O cenário de `cenarios.md` linha 53 cai se alguém montar `AntesDeComecar` no papel.
- **`tempo.envio` do papel:** §4, linha 74, com `papel` em `ENVIOS_DA_TENTATIVA`, e cenário na linha 54. O "envio + 'papel'" da §3 tem de alargar o check `tentativa_atividade_envio_valido`, que hoje exige `enviada_em` não nulo. Com isso, `envioDaTentativa` devolve `'papel'`, e não `'encerramento'`. A spec fecha, mas só por implicação.

Bloqueantes:

1. **O aluno nunca vê o resultado da prova no papel.** A falha está em `techspec.md` §7b (linha 120) e §9 (linhas 155 e 156), e em `cenarios.md` §1, linha 55.
   - **O caminho no código de hoje:**
     - Aprovado o lote, o `GET prova` do papel devolve `comecou: true` com `tempo.limiteEm` nulo, porque o papel não tem `limite_base_em`.
     - `AbrirAtividade` então monta `<Atividade>`, em `apps/web/src/areas/aluno/AntesDeComecar.tsx:138`.
     - `Atividade` lê por `provaQueryOptions`, em `apps/web/src/areas/aluno/Atividade.tsx:444`.
     - `provaQueryOptions` chama `await comecarProva(...)` antes de ler, em `apps/web/src/api/atividades-do-aluno.ts:188`.
   - **Por que quebra:** a §7b diz que, no papel, o `comecar` recusa sempre. A §3 (linha 42) põe o gatilho do banco para barrar a tentativa sem `envio = 'papel'`. O cenário da linha 59 prova a recusa. Resultado: a tela cai no `ErrorState`, e o diagnóstico, o "Anulada (conta como erro)" e o "Prova no papel · dia" nunca aparecem.
   - **Por que os testes previstos não pegam:** o cenário da linha 55 é de tela, com o dado pronto, e não passa por isso. Só o e2e da §7 cairia, e quem implementa teria de escolher o conserto sozinho.
   - **Correção exigida:** a §9 precisa dizer como a tela do resultado lê a prova no papel sem chamar `comecar`. Um jeito: `provaQueryOptions` lê o `GET prova` primeiro e só chama `comecar` quando a prova é `online_objetiva` e veio `comecou: false`. Outro: a porta passa ao resultado a prova que já leu. A recusa do `comecar` no papel fica como está, porque abri-la exporia a leitura antes da aprovação. O `cenarios.md` §1 ganha um caso: tela do aluno, lote aprovado no papel, nenhum `POST comecar` é feito e o diagnóstico aparece. A mutação que derruba o caso é chamar `comecar` antes de ler no papel.

Recomendações:
- **§3:** diga com todas as letras que a tentativa do papel nasce com `iniciada_em` e `enviada_em` no momento da leitura. Diga também que o check `tentativa_atividade_envio_valido` é trocado (com `NOT VALID` e depois `VALIDATE`) para aceitar `papel`. Hoje as duas coisas só se deduzem do texto.
- **A lista de Tarefas do aluno** (`apps/web/src/areas/aluno/atividades.ts:79-82`) não recebe `modo`. Na prova no papel lida e ainda não aprovada, ela diz "Fechou" depois do `fecha_em`. Vale decidir se a lista também leva `modo` e diz "Prova no papel".
- **`extensao.service.ts:16`** mapeia todo envio diferente de `limite` para `enviou`. Com `papel` entrando em `ENVIOS_DA_TENTATIVA`, confira se o acompanhamento "Na turma" pode receber uma tentativa do papel, ou exclua o papel dali com um teste.

## revisor-geral · 7ª rodada · APROVADO · 2026-11-29 02:43:49 · `tasks/prd-prova-no-papel/revisao-spec.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: não se aplica. É revisão de spec e não há código na árvore. O `conferir` responde "nunca passou nesta árvore", o que é o esperado nesta etapa.
Bloqueantes: nenhum

O bloqueante da rodada 6 foi resolvido. Três trechos tratam dele:

- **techspec.md §9 (linhas 155 a 157).** No papel, antes da aprovação, a porta monta `ProvaNoPapel`. Depois da aprovação, a tela do resultado recebe a prova que a porta já leu, e `provaQueryOptions` só chama `comecar` quando a prova é online e ainda não começou. Hoje a função chama `comecar` sempre, em `apps/web/src/api/atividades-do-aluno.ts:184-196`. Conferi o caminho no código: o papel sempre tem janela pelo check da §3. Por isso, com `comecou: false`, `AbrirAtividade` em `apps/web/src/areas/aluno/AntesDeComecar.tsx` nunca cai no ramo "sem janela", que levaria a `Atividade`. Com `comecou: true` e `enviadaEm` preenchido, `estaEmProva` dá falso e a tela vai para `Atividade` e `SemMaisRespostas`. Se algo reler a prova na mesma chave, a releitura também não chama `comecar`, porque a guarda vale para qualquer leitura da função.
- **techspec.md §3 (linha 41).** A tentativa do papel é iniciada e enviada na leitura, e o check do envio passa a aceitar `papel`. Isso fecha com o check de hoje, `tentativa_atividade_envio_valido`, que exige `enviada_em` preenchido, e com `envio_depois_do_inicio`, em `packages/core/src/db/schema/tentativa-atividade.ts:55-56`. Tem outro efeito bom: `encerrarProva` não encontra tentativa aberta no papel, então o gatilho de `UPDATE OF envio` não entra em conflito com o encerramento.
- **cenarios.md §1 (linhas 55 e 56).** Há um caso de tela que prova que nenhum `POST comecar` sai, com a mutação "chamar `comecar` antes de ler no papel". "Enviada em" sai da tela no papel, e há mutação para isso.

A correção não abriu lacuna nova que bloqueie.

Recomendações:
1. **Rota de foco depois da aprovação.** Se o aluno do papel digitar a rota de foco (`/prova`), `provaEmFocoQueryOptions` recebe `comecou: true` e monta `ProvaAberta`. Com `envio = 'papel'`, `textoDoFimDaProva` cai no texto de tempo esgotado (`apps/web/src/areas/aluno/ProvaEmFoco.tsx:241-242`). Além disso, a leitura de `tempo` responde como prova não começada. Vale escrever na §9 que, no papel, a rota de foco devolve para a porta, e pôr um caso em `cenarios.md`. Isso não nasceu desta correção: vem de `tempo.envio` `papel`, da rodada 5.
2. **Lançamento à mão.** A §3 diz "iniciada e enviada na leitura". Falta dizer que o lançamento à mão também cria a tentativa assim, já com `envio = 'papel'`, para quem implementa não deixar esse caminho fora do gatilho.
3. **Mudança no caminho de hoje.** Ler antes de chamar `comecar` muda a atividade online sem janela. Vale registrar em `cenarios.md` que os testes de `Atividade.test.tsx` e `e2e/aluno-prova.spec.ts` que provam o `comecar` nesse caso continuam valendo. A mutação seria "não chamar `comecar` na online não começada".

Arquivos lidos: `tasks/prd-prova-no-papel/techspec.md` e `tasks/prd-prova-no-papel/cenarios.md`.

## test-engineer · 7ª rodada · APROVADO · 2026-11-29 02:44:10 · `tasks/prd-prova-no-papel/revisao-spec.md`

VEREDITO: APROVADO

**O bloqueante da rodada 6 está resolvido.** Ficou em `tasks/prd-prova-no-papel/cenarios.md:145`. A linha do `finally` agora roda com teto da instância em 1 e da escola em 1, cobre o PDF que termina e o que falha (gerador falso que lança), e espera `200` no pedido seguinte do mesmo usuário e da mesma escola. A mutação nomeia as três vagas: `rl:pdf:u:{usuarioId}`, `rl:pdf:e:{escolaId}` e a da instância. Com teto 1 nas três, se qualquer uma não for solta, o pedido seguinte recebe `429`, cada uma com o seu motivo. Então a linha fica vermelha para cada vaga separada. Dá para montar o teste: o `SchoolSemaphore` recebe o `maximo` pelas opções do construtor (`packages/core/src/rate-limit/school-semaphore.ts:54-59`).

**As recomendações da rodada 6 foram feitas:**
- **Outra escola enquanto o primeiro ainda segura a vaga:** `cenarios.md:142`. Com teto 2, se a vaga da instância não voltar quando o usuário é recusado, a outra escola recebe `429`. A linha prova isso.
- **A mutação da vaga da instância:** `cenarios.md:142`, `cenarios.md:147` e `cenarios.md:145`.
- **A rota `tempo`:** `cenarios.md:57`. A tentativa agora nasce iniciada, então a mutação "ler a tentativa no papel" passa a derrubar o teste.
- **"Enviada em" na tela:** fica fora no papel, em `cenarios.md:56` e na tela "Aluno" da §5, linha 163.

**O que mudou nesta rodada também tem caso:**
- **Tela sem `POST comecar` (RF17):** `cenarios.md:55`, com o lote aprovado, nenhum `POST comecar` sai e o diagnóstico aparece. Ela derruba quem chama `comecar` antes de ler no papel, que é o código de hoje (`apps/web/src/api/atividades-do-aluno.ts:188`). Antes da aprovação, a porta de entrada mostra `ProvaNoPapel` e não chega ao `provaQueryOptions`; isso é coberto por `cenarios.md:53`.
- **§3, tentativa do papel iniciada e enviada na leitura:**
  - O `'papel'` entra no check `tentativa_atividade_envio_valido` (`packages/core/drizzle/0068_prova_online.sql:107`). Sem ele, toda leitura falha, então essa parte já está coberta.
  - A tentativa iniciada reforça a `cenarios.md:62`: a lista sai sem `iniciadaEm` e sem `enviadaEm`, e a `situacao` não pode ler `enviadaEm` no papel.
  - Ela reforça também a `cenarios.md:54`, que exige que o contrato aprovado passe pelo `provaOnlineResponseSchema`.

**Nenhuma lacuna nova bloqueante.**

Cenários exigidos: caminho feliz; casos de borda do domínio (transferido, aluno que entrou depois, homônimos, feriado, virada do ano, nota trocada depois de lançada, foto torta ou com sombra, troca de folha entre colegas, meia bolinha); permissão; isolamento; corridas (leitura, manual, desfazer, reimpressão, encerrar, aplicar duas vezes, vagas do PDF, incluindo o `finally` e a vaga vencida); contrato e tela do aluno sem `comecar` no papel; o check do `envio` trocado.

Cobertos: todos acima. Cada um tem caso e mutação em `cenarios.md` §1 a §7, e a correção desta rodada está nas linhas 55, 56, 57, 142, 145 e 147.

Bloqueantes: nenhum.

Recomendações:
1. `cenarios.md:77`: incluir no caso do banco "tentativa com `envio = 'papel'` sem `enviada_em` (ou sem `iniciada_em`): recusada". Se o check trocado for escrito como `envio = 'papel' or (...)`, o ramo do papel perde a exigência de `enviada_em` e nenhuma linha nomeia essa cláusula. Hoje ela só é coberta de forma indireta, pela `cenarios.md:54`.
2. `techspec.md:132`: dizer que o teto da escola (`maximo` do `SchoolSemaphore`) é injetável no teste, como já está dito para o da instância. A `cenarios.md:145` depende disso.
3. `cenarios.md:55`: citar o par do lado da prova online, para a condição nova do `provaQueryOptions` ("só na online com `comecou: false`"). Com a prova online não começada sai um `POST comecar` e a prova aparece. Com a prova online corrigida, nada quebra. Hoje isso é coberto pelos testes que já existem (`apps/web/src/areas/aluno/ProvaEmFoco.test.tsx`, `e2e/aluno-prova.spec.ts`), que precisam continuar verdes sem ajuste que esconda a regra.
