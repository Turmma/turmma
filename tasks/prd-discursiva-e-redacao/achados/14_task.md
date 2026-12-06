# Achados das revisões — `tasks/prd-discursiva-e-redacao/14_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-06 15:43:37 · `tasks/prd-discursiva-e-redacao/14_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nem migration nova nesta tarefa. Foram lidas `resposta_discursiva`, `correcao_discursiva`, `entrega`, `atividade_aplicada` e `artefato` (pelo alias `artefato_do_lote`).

Queries verificadas:
- `apps/api/src/atividade/correcao/correcao.repository.ts:268` (`pendentesPorAplicacao`). A escola e o ano letivo vêm do contexto autenticado, por `requireEscolaId()` e `requireAnoEmCurso()`. A subconsulta `notExists` também é filtrada por `escolaId`. A consulta só conta: devolve um mapa de aplicação para número, sem aluno, texto ou correção.
- `apps/api/src/entrega/entrega.repository.ts:77-83`. Os campos novos `objetivasDoLote` e `discursivasDoLote` só medem o tamanho das listas `questoes` e `discursivas`. O join `artefatoDoLote` já filtra por escola e ano junto com `atividadeAplicada`, e a consulta toda continua presa a `entrega.escolaId`, ao ano letivo e ao vínculo confirmado do professor.
- `apps/api/src/entrega/entrega.service.ts:62`. Os ids enviados à contagem vêm só das entregas que o repository já filtrou. Nada vem do cliente.
- Nenhum endpoint novo e nenhum parâmetro `escolaId` vindo do corpo ou da query string. O frontend chama só rotas que já existiam (`/v1/entregas/:id/aprovar-lote` e `/v1/atividades-aplicadas/:id/discursivas/:n/respostas`).
- Nenhum `@Unscoped()` novo. Os ids continuam UUID. Nada desta tarefa toca a camada rede.

Teste de isolamento: presente e efetivo. Em `apps/api/src/entrega/entrega.int.test.ts:479-492`, cada cláusula de escopo é provada sozinha:
- Sem o filtro de `escolaId`, a chamada `contar(b.escolaId, a.anoLetivoId)` passaria a devolver 1 e o teste falharia.
- Sem o filtro de `anoLetivoId`, a chamada `contar(a.escolaId, b.anoLetivoId)` passaria a devolver 1 e o teste falharia.
- Na listagem por HTTP, a linha 476 confere que a professora da escola B não vê a entrega da escola A.

Bloqueantes: nenhum.

Recomendações:
- `apps/api/src/atividade/correcao/correcao.repository.ts:278`: incluir `eq(correcaoDiscursiva.anoLetivoId, requireAnoEmCurso())` na subconsulta `jaCorrigida`, para manter o padrão de escopo duplo. A subconsulta já está presa à linha de fora, então isso não vaza dado; é questão de padrão.
- `pendentesPorAplicacao` não confere o vínculo do professor e depende de o service passar ids já filtrados, o que o comentário avisa. Um teste de guarda que impeça outro chamador de passar ids arbitrários deixaria esse contrato explícito.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-06 15:43:42 · `tasks/prd-discursiva-e-redacao/14_task.md`

VEREDITO: APROVADO

**Campos pessoais tocados:** nenhum campo novo foi gravado. A lista de entregas ganha `discursivas: { objetivas, pendentes }`, que são só números (`packages/shared/src/assistente/entrega.ts:61-65`), e o schema é `strictObject`. Na tela, aparecem:
- o nome do aluno em "Rever correção", só para quem já alcança a correção pela leitura da 13.0, com "Resposta N" (pela `ordem`) quando a leitura não traz o nome e nunca o `ref` ou o id;
- o nome de quem corrigiu no diálogo de aprovar, que é dado de professor e coincide com o `apresentado` que o service grava (D56).

**Fora da tabela de dados do docs/lgpd.md:** nada. Só contagens novas, e por isso o mapa de dados não muda, como a tarefa diz.

**Autorização por objeto:** ok.
- `EntregaService.list` só manda a `pendentesPorAplicacao` as aplicações das entregas que o `EntregaRepository` já filtrou por escola, ano e vínculo confirmado na turma e na disciplina (`apps/api/src/entrega/entrega.repository.ts:52-58`).
- `pendentesPorAplicacao` aplica `escolaId` e `anoLetivoId` no repository (`apps/api/src/atividade/correcao/correcao.repository.ts:268-287`). O caso `a contagem por aplicação só alcança a escola e o ano do contexto` separa cada cláusula sozinha.
- O `jsonb_array_length` lê só o tamanho de `questoes` e `discursivas`. Nenhum enunciado, rubrica ou texto sai.
- "Rever correção" não cria endpoint: usa o GET e o PUT da 13.0 e da 9.0.
- Nas fotos da escola vazia, o mesmo `/professor/aprovar/01a24ca9-…` mostra "Esta correção não está disponível". É a mesma resposta para id de outra escola e id inexistente, então a existência do registro não é confirmada (`vazia--professora--professor-aprovar-01a24ca9-7f23-7f30-b476-94ee36677035--computador.png` e `--celular.png`).

**Logs:** limpos. Não há `console.*` nos arquivos web alterados, e a API não ganhou log.

**Auditoria:** presente.
- Reabrir grava `correcao_discursiva.reaberta` com `alunoId`, `numero`, `versao` e `entregaId`, sem texto (`apps/api/src/atividade/discursiva/correcao-discursiva.service.ts:151`, vindo da 9.0).
- A aprovação do lote segue no caminho já auditado (D56).
- A contagem da lista é leitura de número pelo próprio professor da turma e não pede auditoria.

**Envio externo:** nenhum. A tarefa não chama provedor de IA, e o lote sem objetiva não tem a assinatura da correção por IA (D55).

**Seed/fixture:** sintético. Os nomes são do tipo "Aluna Sintética Ana" e "Camila Discursiva Sintética", e os textos são "Texto sintético…". Nas fotos da escola cheia, só aparecem a "Professora Sintética Helena 16d864b3" e a turma "2ºB 16d864b3".

**Fotos:** a escola cheia (`professora--professor-aprovar-01a24ca9-7f23-7f30-b476-94ee36677035--computador.png` e `--celular.png`) mostra só o nome da própria professora na faixa da validação e números agregados (Corrigidas 1, Destaques abertos 0, Acerto médio 3 de 4). Não aparece nome nem matrícula de aluno. Os estados novos desta tarefa não têm foto e foram conferidos pelo código e pelos testes:
- o recomeço (1) do e2e prova que a outra professora, na mesma aba, não vê o nome, o id nem o `ref` da Camila, nem na tela nem no cache;
- a leitura usa `gcTime: 0` (`apps/web/src/areas/professor/atividades/api/discursivas.ts:25`).

**Pergunta de fechamento:** a tarefa não cria dado novo de aluno e não envia nada para fora. Ela não piora a resposta do sistema sobre o que guarda de um aluno e para onde foi.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **Minimização em "Rever correção"** (`apps/web/src/areas/professor/atividades/ReverCorrecao.tsx:126`). A tela precisa só de nome ou "Resposta N" e da situação de cada resposta, mas lê `respostasDaDiscursivaQueryOptions`, que traz o texto da turma inteira. A leitura só acontece quando a professora abre a questão, ela tem acesso legítimo e o cache é `gcTime: 0`, então não bloqueia. Mesmo assim, uma leitura sem `texto` para essa lista reduziria o que trafega.
2. **`pendentesPorAplicacao` não confere quem pede** (`apps/api/src/atividade/correcao/correcao.repository.ts:268`). Hoje está correto, porque o único chamador entrega ids que já passaram pelo vínculo, e o docblock diz isso. Se um segundo chamador aparecer, vale prender a conta ao `comVinculoConfirmadoDoProfessor` dentro do próprio repository.
3. **Vitrine sem os estados novos.** Ela não semeia lote com discursiva, então ficaram sem foto o lote pendente com discursiva, o diálogo de aprovar aberto, "Rever correção" e a redação de `total = 0`. Isso fica para a validação e a retro.

## frontend-reviewer · 1ª rodada · AJUSTES NECESSÁRIOS · 2026-12-06 15:43:53 · `tasks/prd-discursiva-e-redacao/14_task.md`

VEREDITO: AJUSTES NECESSÁRIOS
Tela vista: sim (4 fotos lidas, cheia e vazia, computador e celular). Os estados novos não têm foto: a vitrine não semeia lote com discursiva. Eles foram lidos pelo código e pelos casos de `e2e/professor-aprovar.spec.ts`, e não rodei nenhum teste.
Estados: ok. Vazio, "Esta correção não está disponível" e com dado estão nas fotos. Carregando, erro e a lista de "Rever correção" estão em `ReverCorrecao.tsx:138-154`, com `LoadingState`, `ErrorState` e `EmptyState`.
Acessibilidade: ok pelo código.
- O contador vai ligado ao botão por `aria-describedby`.
- O botão desligado diz por quê, nos três casos.
- O botão "Rever correção" leva `aria-label` com aluno e questão.
- O foco volta ao botão ao cancelar.
- Os botões escritos à mão herdam o `:focus-visible` global de `index.css:340`.
Chromebook fraco: ok.
- A lista de respostas de cada questão só é lida quando a professora a abre, com `enabled: aberta` e `gcTime: 0`.
- A conta de discursivas nas entregas é uma consulta agregada, sem N+1.
- Não vi lista longa sem virtualização nova.
Celular: ok nas fotos de 360 px, sem rolagem de lado nem corte. Alvos de toque pelo código:
- `min-h-11` no cabeçalho de cada questão.
- `Button` e `SECONDARY_LINK_CLASSES` com 44 px.
- O e2e mede 44 px e o estouro lateral nos dois projetos.
Ação oficial protegida: sim.
- Aprovar abre o diálogo com atividade, turma, correções, destaques abertos e as quatro linhas de discursiva lidas da rota (`aprovar.ts`, `resumoDoLote`).
- A falha desconhecida diz "Nada foi publicado" e o lote segue pendente (`Aprovar.tsx:~358`).
- "Rever correção" confirma aluno (ou "Resposta N"), questão e efeito antes de chamar `reabrir`.
- O clique duplo manda um pedido só (`ReverCorrecao.tsx:88-92`).
- Na redação, que não tem objetiva, não há assinatura nem selo de IA e a tela diz que a correção é da professora.

Bloqueantes:
1. `docs/interface.md`, §1.10, Parte C, último item ("O tamanho"): o texto diz "A 1366 × 768 a página **não rola** com a seção e o diálogo". O próprio Implementador mediu o contrário e o registrou em `tasks/prd-discursiva-e-redacao/14_task.md:85` e `:503`. A página de Aprovar rola, e o `paginaNaoRola` falhou. O caso e2e (`e2e/professor-aprovar.spec.ts`, caso da redação) mede só a barra presa com o botão na janela, os 44 px e a ausência de rolagem de lado. Nenhum RF exige que Aprovar caiba: o `prd.md:181` só pede isso para a tela Corrigir. O `docs/interface.md` é o documento que o frontend-reviewer usa como padrão, então ele não pode afirmar o que a tela não faz.
   - Correção exigida: trocar a frase por algo como "A página rola, como documento de leitura. A barra com o botão fica presa à janela, sem rolagem de lado a 1366 × 768 e a 360 px, e os alvos de toque têm 44 px."
   - Se a decisão de produto for que Aprovar caiba sem rolar, a conta é do Arquiteto e a tarefa não fecha assim.

Recomendações:
- Fotografar o diálogo de aprovar com discursiva e o "Rever correção" a 360 px, quando a vitrine passar a semear lote com discursiva. O diálogo ganha quatro linhas e os rótulos "Correção às cegas" e "Corrigidas por" têm valores longos; hoje só o e2e cobre a quebra de linha.
- A mensagem da barra repete a ideia nos lotes só de discursiva: "Faltam 3 discursivas. Corrija as discursivas que faltam…". Pode encurtar o `porQue` quando o contador já diz o número.
- A recomendação do Implementador sobre uma rota enxuta para a lista de "Rever correção" é razoável. Ela traz o texto da turma só para ler nome e situação.

Arquivos principais lidos:
- `apps/web/src/areas/professor/atividades/Aprovar.tsx`
- `apps/web/src/areas/professor/atividades/ReverCorrecao.tsx`
- `apps/web/src/areas/professor/atividades/aprovar.ts`
- `docs/interface.md`

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-06 15:44:03 · `tasks/prd-discursiva-e-redacao/14_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum novo. A tarefa não grava em `Nota` nem em `correcao_discursiva` por caminho novo. "Rever correção" (`apps/web/src/areas/professor/atividades/ReverCorrecao.tsx:66`) usa o mesmo PUT de correção da professora (13.0), com `reabrir: true`, e leva os níveis e a devolutiva dela como estão. A sessão autenticada é a autora. Todos com autor humano: sim.

Decisão autônoma sobre aluno: ausente.

Aprovação registrada: ok.
- O diálogo de aprovar (`aprovar.ts` `resumoDoLote`) mostra as contas que vêm do GET: discursivas corrigidas, em branco, às cegas e quem corrigiu. São as mesmas que o service grava em `apresentado.discursivas` (`apps/api/src/atividade/correcao/lote.ts:152-169`), conforme a D56.
- O servidor continua barrando a aprovação com discursiva pendente (`correcao.service.ts:312`, `DISCURSIVAS_PENDENTES`). A tela trata esse código.
- Quando a aprovação falha, a tela diz "Nada foi publicado" e o lote segue pendente. Não há atualização otimista.
- Reabrir uma correção devolve o lote à espera de nova aprovação, e o aluno segue lendo a versão aprovada. O lado da API já está provado em `rever-correcao.int.test.ts`.
- No feed, o lote não se aprova: `decideAqui` só vale para a versão adaptada.

Supervisão do tutor: não afetada pela tarefa. Só mudou o texto do Tutor pausado, que agora diz a trava por aluno.

Autonomia declarada e visível: sim, sem alteração.

D55 (sem nota proposta em discursiva e redação): ok.
- No lote sem objetiva, a tela tira a assinatura "Assistente · correção de objetiva", o selo, o "0 de 0", o acerto médio e a aba Resumo. Diz apenas "Você corrigiu as discursivas…" (`Aprovar.tsx`, o ramo de `semObjetiva`).
- A lista de "Rever correção" não tem campo de nível, de devolutiva nem de valor.
- A fala do Assistente na redação não diz "Corrigi" (`entregas.ts` `falaDaEntrega`). Encerrar a atividade sem objetiva diz "O Assistente não corrige nada" (`EFEITO_DE_ENCERRAR_SEM_OBJETIVA`).
- Testes que provam: `Aprovar.test.tsx:1355` (ausência da assinatura e do "0 de 0") e o vocabulário proibido em `aprovar.test.ts:129-156`.

Medir o professor: "Corrigidas por" é a autoria registrada no lote, mostrada à professora da turma. Não é métrica, não compara colegas e não chega à coordenação.

Fotos da tela: as quatro mostram só o lote de objetiva e o estado vazio.
- `professora--…--computador.png` e `--celular.png`: a saída da IA está marcada como IA (o avatar e o selo "IA"). "Validação registrada por … · 06/12, 15h41" mostra autor e data. Não aparece nota, conceito nem sugestão de nota.
- `vazia--…` (as duas): a resposta é a mesma para correção inexistente e para correção sem acesso, sem confirmar que o id existe.
- Os estados novos (discursiva pendente, diálogo aberto, "Rever correção", redação) não têm foto. Li esses estados pelo código e pelos testes citados.

Bloqueantes: nenhum.

Recomendações:
1. `Aprovar.tsx:355` com `aprovar.ts` `PORQUE_DA_SUSPENSAO`: se a coordenação suspende "Correção de objetiva", fica travada também a aprovação de um lote só de redação, em que a IA não fez nada. Isso não viola a regra 70, mas prende trabalho humano a uma suspensão de IA. Vale o Arquiteto decidir se a suspensão alcança o lote sem objetiva.
2. `aprovar.ts:301-302`, usados em `Aprovar.tsx:645` e `:656`: no lote sem objetiva, o diálogo de rejeitar fala em "diagnóstico", "gabarito" e "aba Resumo", que nesse lote não existem. Convém um texto próprio para a atividade só de discursivas. É coisa de texto, que o `frontend-reviewer` também pode apontar.
3. A vitrine passar a semear um lote com discursiva e um de redação (`total = 0`), para que os estados desta tarefa entrem em foto na próxima rodada.

## revisor-geral · 1ª rodada · REPROVADO · 2026-12-06 15:45:22 · `tasks/prd-discursiva-e-redacao/14_task.md`

VEREDITO: REPROVADO
Escopo: respeitado
Aderência à Tech Spec: divergência em `docs/interface.md` §1.10 Parte C, "O tamanho". A tarefa escreveu ali o contrário do que a tela faz, e a troca do `paginaNaoRola` ficou só no `14_task.md`.
Portão local: carimbo válido (typecheck, lint, segredo, dependências, unidade, alvo)

Bloqueantes:
- `docs/interface.md:792`. A tarefa escreveu esta linha agora: "A 1366 × 768 a página **não rola** com a seção e o diálogo". A tela não faz isso, e o próprio Implementador mediu. O `e2e/professor-aprovar.spec.ts:505` diz "A tela Aprovar é um documento que rola", e a seção "Recomendações sem aplicar" do `14_task.md` registra que o `paginaNaoRola` falhou.
  - Pelo CLAUDE.md, o `docs/interface.md` é o que vale para a tela. A tarefa entregou nele uma frase falsa.
  - A tabela "Testes que provam a regra" pedia `1366 × 768 (paginaNaoRola)`. O pedido foi trocado por "barra presa" apenas no `14_task.md`. O problema foi levantado só como recomendação, sem `DIVERGÊNCIA` triada pelo Arquiteto. O `techspec.md` §9 e o `cenarios.md` §6 não pedem nada sobre o tamanho de Aprovar.
  - **Correção exigida:** reescrever a linha 792 para dizer o que a tela faz e o que o e2e mede. A página rola como documento. A barra fica presa à janela com o botão à vista a 1366 × 768 e a 360 px. Não há rolagem de lado, e os alvos têm 44 px. A linha cita o caso que o prova.
  - Se a intenção for manter "não rola", a questão vai ao Arquiteto como divergência, registrada no `techspec.md` §9 e no `cenarios.md` §6, e não como recomendação no `N_task.md`.

Recomendações:
- **Rever a fala da lista de entregas com o Arquiteto** (`apps/web/src/areas/professor/artefatos/entregas.ts:62`). Na entrega decidida a API manda `pendentes: 0`, conforme `apps/api/src/entrega/entrega.service.ts:191-192` e Tech Spec §4. Com isso, a redação rejeitada com discursiva ainda sem correção aparece no feed (`Time.tsx:353`) como "As discursivas de … estão corrigidas", o que é falso. A aprovada diz "Nada chega aos alunos antes da sua aprovação" depois de já ter chegado. O código segue o texto da Tech Spec ao pé da letra. A correção é do texto da Tech Spec, que precisa de uma fala própria para a entrega decidida.
- **Alinhar o aviso de reabertura com a documentação.** `AVISO_DA_CORRECAO_REABERTA` (`aprovar.ts:227`) traz mais uma frase do que a citada em `docs/interface.md` §1.10 ("Correção reaberta. O aluno segue lendo a versão anterior, e o lote espera a sua aprovação."). Um dos dois precisa mudar.
- **Tirar código morto de `Aprovar.tsx`:**
  - Na linha 506, `...(semObjetiva ? [] : [...])` fica dentro do bloco `{!semObjetiva && (...)}` da linha 483, então o ramo `[]` nunca roda.
  - Na linha 484, `abasDoLote(dados)` dentro desse mesmo bloco sempre devolve todas as abas.
- **Retirar o padrão de `paraATela`** (`entrega.service.ts:19`). O padrão `pendentesPorAplicacao = new Map()` faz qualquer chamador futuro com lote pendente receber `pendentes: 0` em silêncio. Melhor exigir o mapa, ou montar o DTO da decisão por outro caminho.
- **Juntar a conta duplicada.** `pendentesPorAplicacao` (`correcao.repository.ts:268`) repete inteiro o predicado de `consultaDasPendentes` (`:227`), em vez de montar os dois a partir de uma peça só. Duas cópias da regra "a em branco não conta" podem divergir.

Fotos: as quatro mostram só o lote de objetiva aprovado e o estado vazio. Os dois estão coerentes com o código e sem texto novo da tarefa. Os estados novos (com discursiva, diálogo, "Rever correção" e a redação) não têm foto e foram lidos só pelo código.

Arquivos citados:
- `docs/interface.md`
- `e2e/professor-aprovar.spec.ts`
- `tasks/prd-discursiva-e-redacao/14_task.md`
- `apps/web/src/areas/professor/artefatos/entregas.ts`
- `apps/web/src/areas/professor/atividades/Aprovar.tsx`
- `apps/web/src/areas/professor/atividades/aprovar.ts`
- `apps/api/src/entrega/entrega.service.ts`
- `apps/api/src/atividade/correcao/correcao.repository.ts`

## test-engineer · 1ª rodada · REPROVADO · 2026-12-06 15:45:31 · `tasks/prd-discursiva-e-redacao/14_task.md`

VEREDITO: REPROVADO

**Cenários exigidos:**
- "Falta 1" e "Faltam 3", com a soma das questões vinda da API, e o porquê do botão desligado nos três casos (só destaques, as duas coisas, só discursivas).
- O diálogo com os seis itens, iguais ao `apresentado` que o service grava.
- O erro "Nada foi publicado", sem marcar aprovado antes da resposta.
- "Rever correção" com a confirmação antes do `reabrir`, cancelar sem gravar, clique duplo e a lista lida só quando a questão se abre.
- A redação (`total = 0`) sem "0 de 0", sem resumo e sem assinatura nem selo de IA; a mista com a parte discursiva assinada pela professora.
- `falaDaEntrega` e a fila: a em branco não conta, o singular, a redação sem "Corrigi".
- Na API, o campo `discursivas`, o predicado da contagem e o isolamento por escola e por ano.
- O e2e dos estados a 360 px e o recomeço de (1) a (4).

**Cobertos:**
- Contador e porquê: `aprovar.test.ts › "Falta 1 discursiva" e "Faltam 3 discursivas"` e o `it.each` de `Aprovar.test.tsx`.
- Diálogo: `aprovar.test.ts › o resumo do diálogo traz as quatro linhas` e `Aprovar.test.tsx › o diálogo mostra a atividade…`. A comparação com o `apresentado` já está em `apps/api/src/atividade/discursiva/aprovar-com-discursiva.int.test.ts:223-228`, da 9.0.
- Redação e mista: `não mostra "0 de 0"…`, `o diálogo diz o que chega ao aluno…`, `a atividade mista segue…` e o e2e da redação.
- "Rever correção": a confirmação com o corpo do `PUT` (`reabrir: true`, níveis e devolutiva como estão), nenhum `PUT` antes de confirmar, cancelar, o clique duplo com dois `fireEvent` no mesmo `act` (concorrência de verdade no cliente), "Resposta 2" e o lote pendente sem a seção.
- Fala e fila: `entregas.test.ts` e `fila-do-professor.test.ts`.
- API, em `entrega.int.test.ts`: a mista 5/2 que baixa para 5/1 com a em branco fora da conta, a redação `objetivas: 0`, a adaptada e a só-objetiva sem o campo, a decidida com `pendentes: 0`, e o escopo, com escola e ano separados cada um num caso.
- Os e2e do recomeço (1) a (4).
- Nenhum `.skip`, `.only` ou teste comentado. A IA não entra em nenhum teste.
- Os cinco arquivos de unidade da web passam: 187 casos verdes. O `entrega.int.test.ts` precisa de Postgres e eu não o rodei; o veredito dele é o do portão.

**Bloqueantes:**

1. **"Sem marcar aprovado antes da resposta" (14.1; `cenarios.md:80`) não tem teste que o prove.**
   - Onde: `apps/web/src/areas/professor/atividades/Aprovar.test.tsx`, caso `a aprovação que falha por motivo desconhecido…` (cerca da linha 1310), e `e2e/professor-aprovar.spec.ts:367`.
   - O problema: os dois só olham a tela depois de o erro chegar. O padrão otimista comum do TanStack (`setQueryData` no `onMutate` e desfazer no `onError`, ou reler a lista) passa nos dois. A frase "otimista deixa vermelho", da tabela do documento, é falsa para esse padrão.
   - O e2e do recomeço (3) segura a resposta, mas sai da tela sem olhar a situação do lote enquanto o pedido está no ar.
   - Correção exigida: segurar o `aprovar-lote` (`rede.segurar()` já existe no `fakeNetwork`, `Aprovar.test.tsx:157`) e afirmar, com o pedido no ar, que `[data-situacao-do-lote="pendente"]` segue na tela, que a barra "Aprovação do lote" está presente e que não aparece "Validação registrada". Só depois soltar com 500.

2. **14.3, "a parte discursiva com a assinatura do professor" (Tech Spec §7b(d)), está sem teste e sem mutação.**
   - Onde: `apps/web/src/areas/professor/atividades/Aprovar.tsx:448`, a linha `{dados.discursivas !== undefined && dados.discursivas.corrigidas > 0 && <p>Corrigidas por …</p>}`. Também o trecho "As discursivas são suas, corrigidas por você." da mista (cerca da linha 417).
   - O problema: nenhum caso afirma o "Corrigidas por" fora do diálogo. Apagar a linha deixa tudo verde.
   - Correção exigida:
     - Em `Aprovar.test.tsx`, um caso com o lote misto pendente (`loteComDiscursivas({ '3': 1 })`) que afirme que a região "Questões discursivas" traz "Corrigidas por Marina Sintética", sem o id de quem saiu da escola, e que ela não contém `[data-selo-ia]` nem "Assistente · correção de objetiva".
     - Um bloco `mutacao` em "Mutações" para a condição `corrigidas > 0`.
     - Uma linha nova na tabela de testes do `14_task.md`.

**Recomendações:**
- O `&& pendente` que esconde "Questões discursivas" depois de aprovado (`Aprovar.tsx:445`) só tem o bloco que o inverte. Tirá-lo de vez não deixa nada vermelho, porque o caso de "Rever correção" procura `button` e os "Corrigir" da seção são `link`. Vale afirmar `queryByRole('region', { name: 'Questões discursivas' })` nulo no lote aprovado.
- O `.filter((parte) => parte !== '')` de `detalheDoDestaque` (`aprovar.ts:74`) não tem caso nem está entre as exceções nomeadas. Destaque com `total = 0` é raro, mas um caso de uma linha fecharia o assunto.
- No recomeço (1) (`e2e/professor-aprovar.spec.ts:473-474`), o "Esta correção não está disponível" vem de a rede simulada apagar o lote. O que o caso prova de fato é o cache limpo, e o nome dele poderia dizer isso.
- O `paginaNaoRola` a 1366 × 768 da tabela de testes foi trocado pela medida da barra presa. Isso precisa da decisão do Arquiteto sobre a regra 50, como o próprio documento registra, e não fica só em recomendação de rodapé.
- A tabela de testes cita os casos pelo começo do nome, com "…". Para o portão, cada um bate com um caso só, mas o nome inteiro evitaria ambiguidade no futuro.

Arquivos citados:
- tasks/prd-discursiva-e-redacao/14_task.md
- apps/web/src/areas/professor/atividades/Aprovar.test.tsx
- apps/web/src/areas/professor/atividades/Aprovar.tsx
- apps/web/src/areas/professor/atividades/aprovar.ts
- e2e/professor-aprovar.spec.ts
- apps/api/src/atividade/discursiva/aprovar-com-discursiva.int.test.ts

## infra-guardian · 1ª rodada · REPROVADO · 2026-12-06 15:45:42 · `tasks/prd-discursiva-e-redacao/14_task.md`

VEREDITO: REPROVADO
Caminho quente tocado: fila (só o nome: é o Início e o sino da professora, que leem `GET /entregas?estado=pendente` a cada abertura de página)
Rate limit: ok (nenhuma rota nova)
Fila e prioridade: ok (nada vai para fila; a tarefa não põe trabalho demorado no request além da query abaixo)
Concorrência: protegida. "Rever correção" usa o `reabrir` da tarefa anterior, preso pelo índice único parcial `correcao_discursiva_uma_pendente`. Aprovar segue travando o lote com `for update`, e o botão fica desligado enquanto o pedido está pendente.
Índice e paginação: faltando
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok (nenhuma rota nem alerta novo; `GET /entregas` já passa pela medida de HTTP)

Bloqueantes:

1. A contagem nova (`pendentesPorAplicacao`) fica quadrática na escola nova. Arquivos: `apps/api/src/atividade/correcao/correcao.repository.ts:268-287`, chamada em `apps/api/src/entrega/entrega.service.ts:63`.
   - **O que está errado:** dentro do `notExists`, a aplicação vem amarrada à linha de fora (`correcaoDiscursiva.atividadeAplicadaId = respostaDiscursiva.atividadeAplicadaId`, linha 276), e não a um valor fixo como em `consultaDasPendentes`. Quando a escola não está na estatística, o planejador conta com 1 linha. Ele lê então `resposta_discursiva` só pela escola (`resposta_discursiva_aluno_idx`) e faz `Nested Loop Anti Join`. Para cada resposta, varre todas as correções da escola (`correcao_discursiva_numero_idx`, só com `escola_id` na condição).
   - **Como medi:** no Postgres de teste, numa transação desfeita. Coloquei 40 escolas de volume, rodei `analyze` e só depois criei a escola nova. Ela tem 100 aplicações de 30 alunos com 2 discursivas, 90 delas corrigidas, e a consulta pede as 10 pendentes. Resultado: **523 ms, 3,25 milhões de buffers e 3,24 milhões de linhas descartadas no filtro da junção**. Na mesma escola, `consultaDasPendentes` de uma aplicação roda em **0,1 ms**. O custo cresce com o quadrado do volume da escola, porque são respostas vezes correções. Ele cai sobre todo professor da escola que acabou de entrar, a cada abertura do Início, que é a primeira tela da manhã. Acrescentar `inArray` à subconsulta não resolve: medi 264 ms, com o mesmo índice só pela escola.
   - **Sem teste que meça:** não há `EXPLAIN` para essa consulta. O de `encerrar-com-discursiva.int.test.ts:312-360` mede outra. Esta é a consulta com junção que roda logo depois de o lote nascer, o caso do item 7 da auditoria.
   - **Correção exigida, uma das duas:**
     - **(a) Leituras de uma tabela só, cruzadas em memória.** É o padrão que o próprio repository já usa para o `apresentado`. Uma leitura pega as respostas escritas das aplicações da página, pelo prefixo `(escola, ano, aplicação)` de `resposta_discursiva_uma_por_numero`. Outra pega as correções das mesmas aplicações, pelo prefixo `(escola, aplicação)`. O service subtrai.
     - **(b) Uma `consultaDasPendentes` por aplicação pendente da página.** O número de leituras fica limitado pelo tamanho da página.
   - **Em qualquer das duas:** um teste de `EXPLAIN (ANALYZE)` com a escola fora da estatística **e com volume próprio** (aplicações já corrigidas da mesma escola, inseridas depois do `analyze`). O teste precisa afirmar que todo nó de `correcao_discursiva` tem `atividade_aplicada_id` na `Index Cond`, e não só `escola_id`, e que os buffers ficam abaixo de um teto proporcional à página.

Recomendações:
- O `EXPLAIN` atual de `consultaDasPendentes`, em `apps/api/src/atividade/discursiva/encerrar-com-discursiva.int.test.ts:348-355`, só exige `escola_id` na `Index Cond`. Do jeito que está escrito, ele aprovaria o plano quadrático acima. Vale passar a exigir também `atividade_aplicada_id` no nó de `correcao_discursiva`.
- A escola de teste do `EXPLAIN` atual entra depois do `analyze` sem nenhuma correção própria, e por isso não mostra o custo da junção. Semear correções da própria escola tornaria a medida representativa.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-06 16:14:03 · `tasks/prd-discursiva-e-redacao/14_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum caminho novo nesta rodada. O diff só lê (`CorrecaoRepository.escritasDasAplicacoes`, `corrigidasDasAplicacoes`, `pendentesPorAplicacao`) e muda textos e a renderização. A aprovação do lote segue em `aprovar-lote`, com professora autenticada e trava no servidor (`DISCURSIVAS_PENDENTES`). Todos com autor humano? sim

Decisão autônoma sobre aluno: ausente

Aprovação registrada: ok
- Antes do pedido, `podeAprovar` vem da API. A conta da lista (`pendentesPorAplicacao`) só alimenta a fala do Assistente e a fila, e não libera nada.
- Durante o pedido, a tela não mostra o lote como aprovado antes da resposta. Isso agora tem prova com o pedido no ar: `Aprovar.test.tsx`, caso "a aprovação que falha por motivo desconhecido… nem enquanto o pedido está no ar", e o mesmo caso no e2e de `e2e/professor-aprovar.spec.ts`. É o que a D56 pede.
- Rejeitar continua com motivo obrigatório, e no lote sem objetiva o diálogo tem texto próprio (`aprovar.ts:304-305`).
- Depois de aprovado, reabrir pela "Rever correção" devolve o lote à espera de aprovação, e o aviso (`aprovar.ts:227`) diz isso em português comum.

Supervisão do tutor: ok. O diff não toca no tutor.

Autonomia declarada e visível: sim
- O lote de objetiva leva "Assistente · correção de objetiva" com o selo IA. A foto do computador e a do celular da escola cheia confirmam.
- A região "Questões discursivas" diz quem corrigiu, sem selo de IA e sem o id de quem saiu da escola. O caso novo de `Aprovar.test.tsx` prova isso.
- O lote sem objetiva continua sem assinatura de agente.
- As fotos da escola vazia mostram o estado "não disponível", sem dado de outra escola.
- Em nenhuma foto aparece nota, conceito ou sugestão de nota.

Conferi a correção da rodada anterior:
- **Recomendação (2), aplicada.** `efeitoDeRejeitarOLote` e `avisoDaRejeicaoDoLote` (`apps/web/src/areas/professor/atividades/aprovar.ts:308-315`) trocam o texto quando o lote não tem objetiva. O diálogo deixa de falar em diagnóstico, gabarito e aba Resumo e manda corrigir a resposta em "Questões discursivas".
- **Provas do texto novo.** `aprovar.test.ts` e `Aprovar.test.tsx` cobrem o texto novo, e há dois blocos de mutação. As duas constantes novas também entraram no teste de vocabulário da D55 (nenhum texto fala em nota, conceito, pontuação ou sugestão).
- **Recomendações (1) e (3).** Estão no `TODO.md`, com dono.

O resto do diff não fere a regra 70:
- **A conta da lista (`correcao.repository.ts:265-305`).** Passou a ser duas leituras, cruzadas em memória, e a regra continua a mesma: a resposta em branco não conta e qualquer versão da correção cobre a resposta. O novo caso de `entrega.int.test.ts` compara o número da lista com o da tela do lote. Nada sobre o texto do aluno é lido, nem guardado ou gerado por IA.
- **A subconsulta de `consultaDasPendentes` (`correcao.repository.ts:234`).** Ganhou `anoLetivoId`, só escopo.
- **`paraATela` (`entrega.service.ts:19`).** O mapa passou a ser obrigatório. A entrega decidida recebe o mapa vazio (`:104`) e por isso não mostra discursivas pendentes. Sem efeito sobre aprovação.

Bloqueantes: nenhum

Recomendações:
1. A da rodada anterior continua aberta: a suspensão de "Correção de objetiva" trava também o lote só de redação (`apps/web/src/areas/professor/atividades/Aprovar.tsx:355`, `PORQUE_DA_SUSPENSAO`). Já está no `TODO.md`, com o Arquiteto como dono.
2. A vitrine ainda não semeia lote com discursiva nem redação. Por isso não há foto do diálogo de aprovar, do diálogo de rejeitar do lote sem objetiva, nem da seção "Rever correção". Nesta rodada li esses estados pelo código e pelos testes. A tarefa está no `TODO.md`; o Validador precisa fotografá-los no fim da spec.

Arquivos relevantes:
- apps/api/src/atividade/correcao/correcao.repository.ts
- apps/api/src/entrega/entrega.service.ts
- apps/web/src/areas/professor/atividades/aprovar.ts
- apps/web/src/areas/professor/atividades/Aprovar.tsx
- apps/web/src/areas/professor/atividades/ReverCorrecao.tsx

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-06 16:14:04 · `tasks/prd-discursiva-e-redacao/14_task.md`

VEREDITO: APROVADO

Esta rodada auditou só o diff desde a 1ª (`.processo/ordens/14_task-r2.diff`). Não havia correção exigida a conferir, porque a 1ª rodada não teve bloqueante.

Campos pessoais tocados: nenhum campo novo. A conta da lista de entregas agora lê só ids (aplicação, aluno, número) de `resposta_discursiva` e de `correcao_discursiva` e cruza os dois em memória na API (`apps/api/src/atividade/correcao/correcao.repository.ts`, funções `escritasDasAplicacoes`, `corrigidasDasAplicacoes` e `pendentesPorAplicacao`). O id do aluno não sai dali: o `EntregaService.list` só publica o número `discursivas.pendentes`, e o `entregaResponseSchema` faz o parse antes de responder. Nenhum texto, nível ou devolutiva é selecionado.

Fora da tabela de dados do docs/lgpd.md: nada.

Autorização por objeto: ok.
- `pendentesPorAplicacao` continua com um chamador só. Ele recebe as aplicações das entregas que o `EntregaRepository` já filtrou pelo vínculo do professor.
- As duas leituras aplicam `escolaId` e `anoLetivoId` do contexto. Isso vale também para a nova cláusula de ano em `consultaDasPendentes` e na leitura das correções.
- Fotos da escola vazia (`vazia--…--computador.png` e `--celular.png`): para uma correção que não existe nessa escola, a tela mostra o estado único "Esta correção não está disponível". Não diz se o id existe, então "não encontrado" e "sem permissão" saem iguais.

Logs: limpos. Nenhum `logger` ou `console` nos arquivos alterados.

Auditoria: presente. `decidir` continua gravando `entrega.decidida` sem dado de aluno. Passar o mapa vazio na decisão (`paraATela(decidida, new Map())`) não muda o que é auditado nem o que a resposta expõe.

Envio externo: nenhum nesta rodada.

Seed/fixture: sintético.
- A massa do novo teste de `EXPLAIN` em `entrega.int.test.ts` usa `gen_random_uuid()` e textos como "Texto sintético de volume", dentro de uma transação que termina em `rollback`.
- `Aprovar.test.tsx` usa "Marina Sintética" e `AUTOR_QUE_SAIU`.
- Fotos da escola cheia (`professora--…--computador.png` e `--celular.png`): só aparecem pessoa sintética ("Professora Sintética Helena bf24bce0") e contagens agregadas (Corrigidas 1, Destaques abertos 0, Acerto médio). Não aparece nome nem matrícula de aluno.

Bloqueantes: nenhum.

O que mudou em favor da regra 20:
- O novo caso de `Aprovar.test.tsx` prova que a região "Questões discursivas" mostra quem corrigiu sem o id de quem saiu da escola.
- O novo texto do diálogo de rejeitar o lote sem objetiva (`apps/web/src/areas/professor/atividades/aprovar.ts`, `AVISO_DA_REJEICAO_DO_LOTE_SO_DISCURSIVAS`) mantém "Não escreva nome de aluno.", o que evita nome de aluno na justificativa auditada.

Recomendações:
1. Continuam valendo as três da 1ª rodada, já registradas no `TODO.md`: prender `pendentesPorAplicacao` ao vínculo do professor dentro do repository (ou um teste de guarda), uma leitura sem `texto` para "Rever correção", e a vitrine semear um lote com discursiva e um de redação. Os estados novos desta tarefa seguem sem foto.
2. O docblock de `pendentesPorAplicacao` poderia dizer explicitamente que o conjunto de `alunoId` montado em memória nunca deve ser devolvido nem logado. Hoje o contrato "só conta" depende de quem mexer nessa função respeitar isso.

## frontend-reviewer · 2ª rodada · APROVADO · 2026-12-06 16:14:17 · `tasks/prd-discursiva-e-redacao/14_task.md`

VEREDITO: APROVADO
Tela vista: sim (4 fotos lidas: lote de objetiva já aprovado e escola vazia, cada uma a 1366 e a 360 px). Os estados novos da tarefa não saem na vitrine, então os li pelo código e pelo diff.
Estados: ok. Pelas fotos, a escola vazia mostra "Esta correção não está disponível" e diz o próximo passo ("A correção nasce quando você encerra a atividade, e aparece em 'Esperando você', no sino"). O carregando e o erro eu conferi só pelo código e pelos casos de teste do diff.
Acessibilidade: ok. Os alvos de toque têm 44 px, medidos no e2e. O foco volta ao botão depois do diálogo de reabrir, e o rótulo do "Rever correção" é explícito.
Chromebook fraco: ok. A lista de "Rever correção" só lê a lista da questão quando a professora a abre, com `gcTime: 0`, e a contagem da página foi refeita em duas leituras de uma tabela cada. Um `EXPLAIN (ANALYZE)` com teto de 20 mil buffers a prende. Não vi imagem nem lista longa nova nesta tela.
Celular: ok. A 360 px não há rolagem horizontal nas duas fotos, e a coluna é única. A barra de baixo cobre parte do cartão na foto de página inteira, mas essa sobreposição vem da barra fixa de navegação, não da tela.
Ação oficial protegida: sim. Aprovar e rejeitar passam por diálogo com atividade, turma, correções, destaques abertos e as quatro linhas das discursivas. Reabrir também confirma antes. Com o pedido no ar, o lote segue pendente e nada aparece como aprovado, e agora um caso de teste e o e2e provam isso.
Bloqueantes: nenhum.

A correção exigida na 1ª rodada foi feita. `docs/interface.md:792` agora diz que a tela Aprovar rola como documento de leitura. A barra com o botão fica presa, o botão está à vista a 1366 × 768 e a 360 px, não há rolagem de lado e os alvos têm 44 px. O e2e que prova isso mede a barra presa e os 44 px (`e2e/professor-aprovar.spec.ts:516-519`). O `prd.md` da spec não pede página fixa para Aprovar. A dúvida sobre a regra 50 e a linha R10 do `interface.md` ficou no `TODO.md`, com o Arquiteto como dono.

O resto do diff desta rodada também passa.
- O diálogo de rejeitar e a dica do motivo no lote sem objetiva não falam mais em diagnóstico, gabarito nem aba Resumo (`aprovar.ts`). Os textos novos entram na checagem de vocabulário da D55, e há mutações para os dois ramos.
- O ramo morto de `Aprovar.tsx` saiu.
- `pendentesPorAplicacao` leva `escolaId` e `anoLetivoId` nas duas leituras e só traz ids, sem texto.

Recomendações:
- Fotografar o diálogo, o "Rever correção" e a redação com `total = 0` a 360 px quando a vitrine semear lote com discursiva. O `TODO.md` já registra isso, e o Validador deve cobrar.
- Em `docs/interface.md:1390`, a linha R10 ("a tela de trabalho não rola a página") continua geral. Vale citar a exceção de Aprovar, para o documento não se contradizer. Depende da resposta do Arquiteto.
- Encurtar o texto do botão desligado quando o contador já diz o número foi recusado e fica para a retro. Concordo que não bloqueia.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-06 16:14:54 · `tasks/prd-discursiva-e-redacao/14_task.md`

VEREDITO: APROVADO

Escopo: respeitado

Aderência à Tech Spec: ok. A conta da lista agora usa duas leituras, de uma tabela cada, cruzadas em memória. Essa divergência está registrada no `techspec.md` §4 e na tabela de divergências do `14_task.md`. O `cenarios.md` não precisa mudar, porque o contrato (`discursivas`, só número) é o mesmo e o RF11 descreve o contrato, não a consulta.

Portão local: carimbo válido. As suítes são typecheck, lint, segredo, dependências, unidade e alvo.

Bloqueantes: nenhum.

A correção exigida na 1ª rodada foi feita. A linha 792 de `docs/interface.md` agora diz o que a tela faz:
- a página rola como documento;
- a barra fica presa à janela, com o botão à vista a 1366 × 768 e a 360 px;
- não há rolagem de lado e os alvos têm 44 px;
- a linha cita o caso que prova isso, "a redação, sem objetiva…".

Esse caso, em `e2e/professor-aprovar.spec.ts:516-520`, mede o que a linha afirma: a borda do botão dentro da altura da janela, a altura de pelo menos 44 px e a rolagem de lado em 0. A pergunta de produto (se a tela Aprovar também deveria ser uma página que não rola) foi ao `TODO.md` com o Arquiteto como dono, em vez de ficar escondida em recomendação.

Conferi também o resto do diff desta rodada:
- `CorrecaoRepository.pendentesPorAplicacao`: escola e ano estão nas duas leituras, a lista vazia é tratada antes de ler e os ids repetidos são removidos.
- `consultaDasPendentes` ganhou o ano na subconsulta.
- `paraATela` agora exige o mapa de pendentes.
- Os textos de rejeitar no lote sem objetiva já não falam em diagnóstico, gabarito nem aba Resumo.
- O caso do erro ao aprovar olha a tela com o pedido ainda no ar.

As fotos (lote de objetiva aprovado na escola cheia, e o estado de correção indisponível na escola vazia) não mostram nada fora do que a tarefa e o glossário pedem.

Recomendações:
- `tasks/prd-discursiva-e-redacao/14_task.md:137`: o parágrafo das linhas sem mutação ficou com texto velho:
  - cita "o `escolaId` do subselect correlacionado", que não existe mais em `pendentesPorAplicacao`;
  - diz que a guarda da lista vazia "só confere o resultado", mas agora há um bloco de mutação para ela e o caso conta as leituras.

  Esse parágrafo precisa acompanhar o código novo.
- `tasks/prd-discursiva-e-redacao/techspec.md:113` diz que as respostas já corrigidas são lidas "pelo `(escola, aplicação)`". O próprio `14_task.md` (item 4 da seção de diferenças) registra que, com a escola nova fora da estatística, o planejador entra só pela escola e deixa a aplicação no filtro. A frase deveria dizer "por índice que começa na escola", que é o que o `EXPLAIN` prova.
- `apps/api/src/atividade/correcao/correcao.repository.ts`: o docblock de `corrigidasDasAplicacoes` traz números de medição (523 ms, 3,25 milhões de buffers) que já estão no `14_task.md` e no teste. Esse histórico é melhor ficar só no documento da tarefa.

## tenancy-guardian · 2ª rodada · APROVADO · 2026-12-06 16:14:56 · `tasks/prd-discursiva-e-redacao/14_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nova nem migration nesta rodada. `resposta_discursiva` e `correcao_discursiva` continuam com `escola_id` e `ano_letivo_id`. A rodada só lê essas duas tabelas e não grava nada nelas.

Queries verificadas:
- `CorrecaoRepository.escritasDasAplicacoes` (apps/api/src/atividade/correcao/correcao.repository.ts:272): `escolaId` e `anoLetivoId` vêm do contexto (`requireEscolaId`, `requireAnoEmCurso`).
- `CorrecaoRepository.corrigidasDasAplicacoes` (:285): `escolaId` e `anoLetivoId` vêm do contexto.
- `CorrecaoRepository.pendentesPorAplicacao`: cruza as duas leituras em memória. Lista vazia não lê nada. A saída é só uma contagem por id de aplicação.
- `consultaDasPendentes`: a subconsulta `jaCorrigida` agora tem `anoLetivoId` (:234). A correção (1) da rodada anterior foi feita.
- `EntregaService.list` (apps/api/src/entrega/entrega.service.ts:63): os ids que passa vêm das entregas que o `EntregaRepository` já filtrou pelo vínculo. Nenhum `escolaId` vem do cliente.
- `paraATela` agora exige o mapa. A entrega decidida passa um mapa vazio.
- Nenhum endpoint novo e nenhum `@Unscoped()` novo.
- A tela de quem não tem acesso mostra o mesmo "Esta correção não está disponível" para id inexistente e para correção de outra escola. Conferi na foto da escola vazia.

Teste de isolamento: presente e efetivo. O caso "a contagem por aplicação só alcança a escola e o ano do contexto…" (apps/api/src/entrega/entrega.int.test.ts) troca uma cláusula por vez na leitura das respostas escritas:
- com a escola de outra escola e o ano certo, o mapa precisa vir vazio;
- com a escola certa e o ano de outra escola, também.

Se uma das duas cláusulas for removida, o caso quebra.

Na leitura das correções, a cláusula da escola só é presa pelo `EXPLAIN`, que exige `escola_id` na `Index Cond`. A cláusula do ano não tem caso que a prenda. Isso não vaza nada: essa leitura só desconta do que as respostas da própria escola já trouxeram, e nenhum dado dela vai para a resposta.

Bloqueantes: nenhum.

Recomendações:
1. `corrigidasDasAplicacoes` (correcao.repository.ts:285): a cláusula `escolaId` hoje é protegida pela escolha do planejador no `EXPLAIN`. Se o plano mudar, ela pode ficar sem guarda. Um caso funcional resolveria: semear, numa transação com `session_replication_role = replica`, uma correção de outra escola com o mesmo `atividade_aplicada_id` e verificar que a contagem da escola A não cai.
2. Continua no `TODO.md` a trava para um segundo chamador de `pendentesPorAplicacao`, que não confere o vínculo de quem pede. A Mesa já registrou o item, com dono.

## test-engineer · 2ª rodada · APROVADO · 2026-12-06 16:15:27 · `tasks/prd-discursiva-e-redacao/14_task.md`

VEREDITO: APROVADO

Esta é a 2ª rodada. Auditei o diff desde a 1ª (`.processo/ordens/14_task-r2.diff`) e o código que ele afeta. Rodei `Aprovar.test.tsx` e `aprovar.test.ts`: 126 casos verdes. O `entrega.int.test.ts` e o e2e precisam de Postgres e navegador, então o veredito deles é o do portão.

**Cenários exigidos:**
- 14.1: o lote não aparece como aprovado antes da resposta (`cenarios.md:80`).
- 14.3: a parte discursiva leva a assinatura do professor (Tech Spec §7b(d)).
- Rejeitar o lote sem objetiva.
- A contagem da lista feita em duas leituras cruzadas em memória:
  - a regra "qualquer versão da correção cobre a resposta";
  - lista vazia não lê nada;
  - escola e ano nas duas leituras;
  - a conta não cresce por resposta (regra 80, item 8).
- `paraATela` com o mapa obrigatório.

**Cobertos:**

- **Correção exigida 1, feita.**
  - `Aprovar.test.tsx:1318-1340` segura o `aprovar-lote` com uma promessa. Com o pedido no ar, afirma que `[data-situacao-do-lote="pendente"]` segue na tela, que não existe `"aprovada"`, que a barra "Aprovação do lote" está presente e que "Validação registrada" não aparece. Só depois solta o 500.
  - Uma atualização otimista deixaria o caso vermelho.
  - O `fakeNetwork` aceita a função que devolve promessa (`render-screen.tsx:48`).
  - O e2e (`e2e/professor-aprovar.spec.ts:481-494`) faz o mesmo com `gate()`, inclusive o "Aprovando…" desligado.
  - A linha da tabela no `14_task.md` foi reescrita.

- **Correção exigida 2, feita.**
  - `Aprovar.test.tsx:1342-1351` usa o lote misto pendente (`{ '3': 1 }`). Afirma, dentro da região "Questões discursivas", o texto "Corrigidas por Marina Sintética e ${AUTOR_QUE_SAIU}.". Afirma também que o `id(32)` não aparece, que não há `[data-selo-ia]` e que não há "Assistente · correção de objetiva".
  - Esse último texto existe em outro ponto da tela mista, então limitar a busca à região tem valor.
  - O bloco `corrigidas > 99` deixa o caso vermelho, porque o fixture tem `corrigidas: 12`.
  - A linha nova está na tabela.

- **Rejeitar sem objetiva.**
  - Coberto na unidade (`aprovar.test.ts`, os dois ramos) e na tela (`Aprovar.test.tsx:1412`).
  - Há um bloco para cada ternário.
  - Os textos novos entraram no guarda de vocabulário da D55.

- **`pendentesPorAplicacao`.**
  - Cruzamento em memória: o bloco `false && jaCorrigidas.has` fica vermelho no caso da mista, que baixa a conta com a correção salva.
  - Lista vazia: o caso agora conta as leituras (`leituras === 0`), e o bloco que remove a guarda fica vermelho.
  - Isolamento: escola e ano da leitura das escritas são separados um do outro pelo caso (escola de fora com ano de dentro, e o contrário), com um bloco cada.
  - Conta igual à da tela do lote: o caso compara o número da lista com o de `discursivasPendentes`.
  - `EXPLAIN (ANALYZE)`: a escola entra depois do `analyze`, com 4 mil correções e 4 mil respostas. O caso exige `Index` com `escola_id` em todo nó das duas tabelas e um teto de 20 mil buffers. Ele mede buffers, não tempo, então não depende de a máquina estar folgada.

- **Cláusulas da leitura das correções sem bloco que as separe pelo resultado.** A ausência se justifica:
  - Conferi o schema. `correcao_discursiva` tem FK composta `(escola, ano, aplicação, aluno)` para `tentativa_atividade` (`packages/core/src/db/schema/discursiva.ts:93-96`).
  - Logo, o id da aplicação já fixa escola e ano. Tirar qualquer das duas cláusulas não muda o resultado; elas só importam para o índice.
  - A do `escolaId` fica presa pelo `EXPLAIN`, que exige `escola_id` na `Index Cond`.
  - A do ano não tem bloco, e isso está declarado no documento. Não é cláusula sem teste.

- **`paraATela`:** perder o valor padrão só muda o tipo (o compilador passa a exigir o mapa). Não há comportamento novo a provar.

**Bloqueantes:** nenhum.

**Recomendações:**
1. `tasks/prd-discursiva-e-redacao/14_task.md:137` ficou desatualizado em dois pontos:
   - Ainda cita "o `escolaId` do subselect correlacionado", que deixou de existir com as duas leituras.
   - Ainda chama "a guarda da lista vazia do `pendentesPorAplicacao`" de otimização sem bloco, que "só confere o resultado". Agora ela tem bloco e o caso conta as leituras.
   - Ajustar o parágrafo para dizer o que o código e os testes fazem hoje.
2. A frase da mista "As discursivas são suas, corrigidas por você." (`Aprovar.tsx:417`, o `comDiscursivas ? … : ''`) não aparece em nenhum teste. O caso "a atividade mista segue com o resumo…" (`Aprovar.test.tsx:1425`) poderia afirmá-la, e a redação, afirmar que ela não aparece. A assinatura humana já está provada pela região "Questões discursivas", por isso fica como recomendação.
3. Seguem as recomendações já mandadas para o `TODO.md` e para "Recomendações sem aplicar", sem nada novo: a vitrine com um lote com discursiva, a pergunta sobre `paginaNaoRola` e o renome do recomeço (1).

## infra-guardian · 2ª rodada · APROVADO · 2026-12-06 16:19:45 · `tasks/prd-discursiva-e-redacao/14_task.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum. É a lista de entregas do professor (Início e sino), que só lê. Não toca login, tutor, sala, prova, fila, IA nem migration.
Rate limit: ok. Não há rota nova.
Fila e prioridade: ok. Nada demorado entra no request.
Concorrência: protegida. A rodada mexeu só em leituras, e a aprovação continua com as travas da 8.0 e da 9.0.
Índice e paginação: ok. Detalhe nas recomendações.
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok. A rota já é medida por `http.server.request.duration`.
Bloqueantes: nenhum

Correção exigida na 1ª rodada (`pendentesPorAplicacao` quadrática): feita, mas não do jeito que eu pedi. Medi no Postgres 18 dos testes, num banco descartável com o esquema e os índices de `discursiva.ts`: 10 escolas na estatística com 60 mil linhas cada, e uma escola nova inserida depois do `analyze`, com 24 mil respostas e 24 mil correções.

- **A consulta quadrática acabou.** `apps/api/src/atividade/correcao/correcao.repository.ts:262-305` agora faz duas leituras de uma tabela cada, e não há mais junção por resposta.
- **O documento tem razão sobre a forma com lista de aplicações.** Com `atividade_aplicada_id in (…)` e mesmo com uma aplicação só, os planos empatam em custo (8,42 contra 8,42). O planejador escolhe `correcao_discursiva_corrigida_por_idx` ou `resposta_discursiva_aluno_idx`, só com `escola_id` na condição do índice, e lê a escola inteira: 24 mil buffers, 9 ms na correção e 21 ms nas respostas. Por isso deixo de exigir `atividade_aplicada_id` na `Index Cond`.
- **Por que não reprovo.** O custo agora cresce em linha com o tamanho da escola em cada request, e não mais com o quadrado. Ele só existe enquanto a escola está fora da estatística. Nessa janela, as duas tabelas só crescem no ritmo em que alunos escrevem e professores corrigem, então o volume é pequeno.
- **O teste novo passa.** Rodei `npx vitest run --project integracao apps/api/src/entrega/entrega.int.test.ts -t "EXPLAIN"`. O teto de 20 mil buffers fica abaixo dos 119 mil que o documento atribui à junção antiga nessa mesma massa. Esse número de 119 mil não medi.
- Apaguei o banco descartável no fim. Nenhum arquivo do repositório foi alterado.

Recomendações:
- **O documento erra num ponto: dá para forçar o índice certo, e eu medi.** Basta uma leitura por aplicação pendente da página, com `order by` igual à ordem do índice. O plano com índice ordenado dispensa o `Sort` e por isso fica um pouco mais barato, o que desfaz o empate:
  - correção: `where escola_id = ? and ano_letivo_id = ? and atividade_aplicada_id = ? order by numero` escolhe `correcao_discursiva_numero_idx`, com escola e aplicação na `Index Cond`: 3 buffers, contra 24 mil hoje;
  - respostas: `... order by aluno_id, numero` escolhe `resposta_discursiva_uma_por_numero`, com escola, ano e aplicação na `Index Cond`: 32 buffers, contra 24 mil.

  Com `in (…)` de várias aplicações o truque não funciona: o plano continuou no índice da escola. Como a página tem poucos lotes pendentes com discursiva, uma leitura por aplicação custa pouco. Isso fica para o `TODO.md`, junto com o item de `consultaDasPendentes` já registrado, que tem o mesmo empate.
- `apps/api/src/entrega/entrega.int.test.ts:158-159`: `enable_seqscan = off` e `enable_bitmapscan = off` escondem do teste a escolha que o planejador faria de verdade. Com a estimativa de 1 linha ele não faria varredura sequencial, então o teste devia rodar sem essas duas linhas, ou dizer por que precisa delas.
- `apps/api/src/atividade/correcao/correcao.repository.ts:297`: o `Promise.all` usa duas conexões do pool ao mesmo tempo em cada carga da lista. São leituras curtas, mas a espera do pool tem teto de 100 ms no cenário `rajada` (regra 80, item 5). Rodar as duas em sequência custa pouco e não dobra a demanda.
