# Achados das revisões — `tasks/prd-discursiva-e-redacao/13_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-06 12:38:46 · `tasks/prd-discursiva-e-redacao/13_task.md`

**VEREDITO: APROVADO**

A tarefa não traz campo pessoal novo e não abre nenhum furo de exposição. Não achei bloqueante.

**Campos pessoais tocados:** só os que a 7.0 já trouxe, agora lidos pela tela: o texto da resposta, `aluno.id` e `aluno.nome` (que só vêm na correção não cega ou depois de todas as respostas corrigidas), e os níveis e a devolutiva da professora. O campo novo, `questao` (enunciado, formato, gênero, texto motivador, limite e rubrica), é conteúdo da professora e não traz dado de aluno. A habilidade fica de fora, e o teste confere isso em `apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts:190-205` e em `packages/shared/src/assistente/discursiva.test.ts:709`.

**Fora da tabela de dados do `docs/lgpd.md`:** nada. Nenhuma migration e nenhum campo pessoal novo.

**Autorização por objeto:** ok.
- O `read` continua passando por `aplicacao(id)`, que exige escola, ano e vínculo confirmado na turma e na disciplina (`correcao-discursiva.repository.ts:60-96`). A `questao` só é montada depois das duas checagens de 404 (`correcao-discursiva.service.ts:84-86`).
- Questão objetiva e número inexistente respondem com o mesmo 404 do inexistente, e há teste novo para isso (`correcao-discursiva.int.test.ts:138-139`).
- Na tela, o 404 vira a mesma frase genérica, "Esta correção não está disponível", e ela não diz qual dos motivos é (`corrigir.ts:106-107`, `Corrigir.tsx:131-137`).
- O endereço leva só o id da aplicação e o número da questão (`paths.ts:71`). A resposta aberta fica no estado da tela, sem `ref` nem nome na URL.
- A `ref` continua sendo `md5(semente || aluno)`, com a semente lida no banco (código da 7.0, sem mudança).

**Logs:** limpos. Nenhum `console`, `logger`, `localStorage` ou `sessionStorage` em `Corrigir.tsx`, `corrigir.ts`, `api/discursivas.ts` nem no service. O rascunho fica só na memória do componente. A leitura usa `gcTime: 0` (`api/discursivas.ts:24`), e a troca de sessão esvazia os rascunhos e a resposta aberta (`Corrigir.tsx:183-211`).

**Auditoria:** nenhuma ação desta tarefa exige registro. Quem lê é a professora da própria turma, e não coordenação nem rede. A gravação da correção é da 7.0, e a aprovação do lote é da 8.0.

**Envio externo:** nenhum. Nenhuma chamada a modelo de IA, e a tela não manda o texto do aluno a lugar nenhum (D55).

**Seed/fixture:** sintéticos. Os nomes são "Ana Sintética" e "Maria Sintética", com ids de `randomUUID()`, em `e2e/professor-corrigir.spec.ts:153-154,232` e `Corrigir.test.tsx:208`. O e2e da cega confere que nem nome nem id aparecem no corpo da página nem no cache (`e2e/professor-corrigir.spec.ts:151-173, 248-250`).

**Fotos:** as quatro mostram só o estado "Esta correção não está disponível", nas escolas cheia e vazia, no computador e no celular. Não aparece dado de aluno. O nome que aparece é o da professora sintética, na barra lateral da casca, e não vem desta tela. A frase vem de `corrigir.ts:106-107`, mostrada por `Corrigir.tsx:131-137`.

**Pergunta de fechamento:** a tarefa não piora a resposta. Ela não grava nada novo nem envia nada para fora. A correção e quem a fez já estão nas tabelas da 7.0, que o arquivo do titular cobre.

**Bloqueantes:** nenhum.

**Recomendações:**
1. Semear na vitrine uma atividade discursiva encerrada com correção cega, para fotografar os estados cega, em branco e revelada. Hoje a ausência do nome na cega só é provada pelo e2e com a API simulada, e não pela foto.
2. A autoconferência (item 12) promete que nenhum nome aparece "no console", mas o e2e da cega confere só o corpo da página e o cache. Hoje não há escrita no console nesse código, mas um `page.on('console')` contra o nome e o id sintéticos prenderia isso.
3. A frase genérica do 404 (`corrigir.ts:107`) cita "a turma que não é mais sua" como um dos motivos possíveis. É o mesmo texto para todos os casos e não confirma nada, então está ok. Vale manter assim e nunca separar a frase por motivo.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-06 12:38:48 · `tasks/prd-discursiva-e-redacao/13_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta tarefa. A 13.0 não toca `Nota`. A única escrita alcançada é a correção da discursiva, pelo `PUT …/respostas/:ref`, que já existia desde a 7.0 e não mudou. Ela grava `corrigidaPor: requestSessao().usuarioId`, a pessoa da sessão, em `apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts:243` e `:248`. Todos os caminhos têm autor humano? sim.

Decisão autônoma sobre aluno: ausente. A tela não aprova, não reprova nem encaminha ninguém. A resposta já aprovada abre só para leitura (`TEXTO_DA_APROVADA`), e a aprovação continua no lote da 8.0.

Aprovação registrada: ok. Nenhuma saída de IA entra neste fluxo. O nível e a devolutiva são escritos pela professora e passam depois pela aprovação do lote, que já está registrada (8.0). A exceção do tutor (D47) não aparece aqui.

Supervisão do tutor: não se aplica. A tarefa não mexe no tutor.

Autonomia declarada e visível: sim, e não muda. A tela nova não tem agente. A seção nova em Aprovar diz em português comum: "A correção delas é sua, resposta por resposta. O Assistente não corrige nem sugere nível." (`apps/web/src/areas/professor/atividades/Aprovar.tsx:427`).

O que conferi sobre D55 e a regra 70, item 2a:
- **Nada vem preenchido.** `rascunhoDaResposta` começa com níveis `null` e devolutiva vazia, ou com o que a própria professora já gravou (`corrigir.ts:35-41`). Nenhuma chamada leva o texto do aluno a um modelo (`api/discursivas.ts`).
- **O campo novo não traz dado de aluno nem do modelo.** O `questao` no `GET` vem do `conteudo` da aplicação e tem só enunciado, formato, limite e rubrica, sem habilidade. O teste de integração prova a questão 5 e não a 4, e a ausência de `habilidade`.
- **Nota e selo de IA estão presos por teste.** Não há vocabulário de nota na tela nem selo de IA. Provam isso `Corrigir.test.tsx:431-438` e `e2e/professor-corrigir.spec.ts:147-148` e `:188`, com `VOCABULARIO_DE_NOTA` e `[data-selo-ia]`.
- **Devolutiva vazia avisa e não trava**, como pede o RF12.
- **Supervisão não vira vigilância.** A tela não mede tempo nem comportamento, não infere emoção e não tem indicador de professor.

Fotos da tela: as quatro fotos (computador e celular, escola cheia e vazia) mostram só "Esta correção não está disponível". Elas não mostram IA, selo, nota nem sugestão de nota, e o texto não induz uso. Nenhum achado veio das fotos.

Bloqueantes: nenhum.

Recomendações:
1. A vitrine não tem atividade discursiva encerrada semeada. Por isso nenhuma foto mostra o que a professora vê antes de salvar: a resposta cega, a em branco, a revelada e a rubrica sem marca. A regra 70 só é vista na tela pelo e2e com a API simulada. Semear uma aplicação discursiva encerrada nas duas escolas da vitrine deixaria a próxima auditoria ver na foto que "nada vem preenchido".
2. A frase nova da seção em Aprovar, "O Assistente não corrige nem sugere nível.", não tem teste que a prenda. Vale uma asserção em `Aprovar.test.tsx`, porque é o texto que responde "o que essa IA faz aqui?" para quem corrige.
3. `docs/regulacao.md` não mudou e não precisava mudar. Quando a 14.0 trouxer "Rever correção" e o diálogo, vale conferir de novo se a seção da discursiva continua sem nenhum campo de nota.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-06 12:38:49 · `tasks/prd-discursiva-e-redacao/13_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nova nem migration nesta tarefa. A leitura passa por `atividade_aplicada` e `artefato`, que já tinham `escolaId` e `anoLetivoId`; o join entre elas casa escola, ano e id (`correcao-discursiva.repository.ts:57`).

Queries verificadas: nenhuma query nova. O campo `questao`, que entrou na resposta de `GET /v1/atividades-aplicadas/:id/discursivas/:numero/respostas`, sai de `aplicacao.conteudo` (`correcao-discursiva.service.ts:85-94`). Esse conteúdo vem de `CorrecaoDiscursivaRepository.aplicacao`, cujo filtro `#noAlcance` (`correcao-discursiva.repository.ts:68-75`) tira escola e ano do contexto (`requireEscolaId()` e `requireAnoEmCurso()`) e exige vínculo `confirmado` do professor na turma e na disciplina. Nenhuma rota nova aceita `escolaId`. O cliente web (`apps/web/src/areas/professor/atividades/api/discursivas.ts`) e a rota `/corrigir/:atividadeAplicadaId/:numero` levam só o id da aplicação, que é UUID, e o número da questão. A rota não leva `ref` nem nome de aluno. Não há `@Unscoped()` novo. A tarefa não toca a camada de rede.

Teste de isolamento: presente e efetivo. O teste da 7.0, `apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts:210`, cobre a escola B, outra turma, outra disciplina, vínculo pendente ou encerrado e ano anterior no mesmo `GET`. O caso de `:285` faz o mesmo no repository. O `questao` só entra numa resposta 200. Sem a cláusula de escopo, a escola B receberia 200 com o enunciado e a rubrica, e esses dois testes falhariam. O caso novo em `correcao-discursiva.int.test.ts:138-139` confere que o número de uma objetiva ou de uma questão que não existe recebe o mesmo 404 do id inexistente. Assim a resposta não revela que a aplicação é da professora.

Bloqueantes: nenhum.

Recomendações:
- `discursiva-isolamento.int.test.ts:210`: acrescentar um `not.toContain` com o enunciado da questão da escola B no corpo do 404. Hoje isso já está coberto indiretamente, porque o corpo é comparado inteiro com o do inexistente, mas a asserção explícita deixaria claro que o campo novo `questao` não vaza.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-06 12:38:49 · `tasks/prd-discursiva-e-redacao/13_task.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum. A tarefa acrescenta uma tela de correção para o professor depois da prova encerrada e um campo derivado num `GET` que já existia.
Rate limit: ok. A tarefa não cria endpoint. O `GET …/discursivas/:numero/respostas` e o `PUT …/respostas/:ref` vêm da 7.0 e já passam pelo limite que vale para toda a API.
Fila e prioridade: ok. A tarefa não cria job. A IA não toca o texto do aluno (D55), e a tela só grava o que a professora marca.
Concorrência: protegida.
- No servidor, o `PUT` já existia: ele trava a aplicação com `for update` antes de ler (`apps/api/src/atividade/discursiva/correcao-discursiva.service.ts`, `corrigir`) e grava com `onConflictDoUpdate` (`apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts:245`). Salvar de novo muda a mesma linha.
- Na tela, o clique duplo é barrado pelo botão desligado e pelo `salvandoAgora`. O salvar que volta tarde é descartado pelas guardas `ativa` e `geracao`, e há teste de unidade e e2e para cada caso.
Índice e paginação: ok. O `read` não faz consulta nova: a `questao` sai do `conteudo` que a aplicação já trazia (`correcao-discursiva.service.ts`, linhas 85 a 92 do arquivo atual). A lista continua limitada por `MAXIMO_DE_ALUNOS_NA_LISTA_DA_PROVA`, como na 7.0.
Degradação de IA: não se aplica.
Migration: não se aplica.
Métrica e alerta: ok. Não há rota, job nem alerta novo; a medição das duas rotas é a que veio com a 7.0.
Bloqueantes: nenhum.
Recomendações:
- `apps/web/src/areas/professor/atividades/api/discursivas.ts:21-27`: o `queryOptions` usa o padrão do TanStack, que relê a lista sempre que a janela volta ao foco. Em redação, a lista inteira chega a centenas de kB (até `MAXIMO_DE_ALUNOS_NA_LISTA_DA_PROVA` × 5.000 caracteres), e a professora alterna de aba durante a correção. Vale avaliar `refetchOnWindowFocus: false` com `staleTime` curto, já que o `setQueryData` depois de cada `PUT` mantém a lista em dia.
- O `GET` de respostas traz a turma inteira de uma vez, sem paginar. Isso vem da 7.0 e está limitado pelo máximo da lista, então não bloqueia. Se esse máximo subir, ou se a redação passar a ter várias versões por aluno, a decisão de não paginar precisa ser revista.

## frontend-reviewer · 1ª rodada · AJUSTES NECESSÁRIOS · 2026-12-06 12:39:14 · `tasks/prd-discursiva-e-redacao/13_task.md`

VEREDITO: AJUSTES NECESSÁRIOS

Tela vista: sim (4 fotos lidas: computador e celular, escola cheia e vazia). Só aparece o estado "correção não disponível", porque a vitrine não tem discursiva semeada. Cega, em branco, revelada, com dado e o tamanho da tela de trabalho não foram vistos em foto. Os estados de carregando e erro eu conferi pelo código e pelo e2e, e não rodei o e2e. Não há rolagem a 1366 × 768 nem a 360 px. O título, o bloco tracejado e o link "Voltar para a correção" estão inteiros e sem corte. O link tem 44 px e a mensagem diz o que fazer.

Estados: ok no código (`Corrigir.tsx:131-144,213-219`). Carregando usa `LoadingState`, erro usa `ErrorState` com "Tentar de novo" e o vazio só aparece com a leitura terminada. Falta, na verdade, só o que está no bloqueante abaixo.

Acessibilidade: ok.
- Há um `fieldset` e uma `legend` por critério. O rádio é `sr-only` dentro de um rótulo de 44 px com `focus-within` visível.
- As regiões que rolam têm `tabIndex=0` e nome.
- A devolutiva tem rótulo e contador por `aria-describedby`.
- O foco vai ao título ao trocar de resposta.
- O aviso da devolutiva vazia sai num `role="status"` e o erro num `role="alert"`.

Chromebook fraco: ok. Mostra uma resposta por vez, então não precisa de virtualização. A página não rola a 1366 × 768, e o texto e a rubrica rolam por dentro. Não há imagem nem upload. Não vi throttling de CPU ou de rede na tarefa, e o e2e do perfil `chromebook` já aplica a CPU ×4.

Celular: ok no código, com uma coluna só, `min-w-0` e `break-words` em tudo, e alvos de 44 px. Nada depende de hover. O e2e cobre 360 px (`scrollWidth`) e a altura de cada alvo. Não vi a tela de trabalho a 360 px em foto.

Ação oficial protegida: sim. Salvar nível e devolutiva grava a versão pendente. A aprovação é de Aprovar e da tarefa 14.0. A tela não preenche nada (D55), não fala em nota e não leva selo de IA. Na cega o nome só aparece se a API o mandar, e a leitura tem `gcTime: 0`.

Bloqueantes:
1. `apps/web/src/areas/professor/atividades/Corrigir.tsx:309-319, 330, 302-305`. O erro de salvar fica na resposta errada.
   - Quando o salvar da resposta A falha, `salvar.isError` continua verdadeiro. Os botões "Anterior" e "Deixar para depois" ficam habilitados, porque `salvar.isPending` é falso. Quem muda a resposta aberta (`openResposta`) não chama `salvar.reset()`.
   - O alerta "Não foi possível confirmar se a correção desta resposta foi salva, e ela pode ter sido… Salve de novo." passa então a aparecer sobre a resposta B, que nunca foi enviada.
   - A professora fica sem saber qual resposta falhou: pode salvar B achando que repete A, e a falha de A some da tela sem ter sido resolvida.
   - O teste de erro (`Corrigir.test.tsx:349`) nunca sai da resposta que falhou, então não pega isso.
   - Correção exigida:
     - Zerar o erro ao mudar a resposta aberta, por `salvar.reset()` em `openResposta`, ou amarrar o erro à `ref` em que ele ocorreu e só mostrá-lo nela.
     - Acrescentar o caso de teste (falha em A, "Deixar para depois", B sem alerta, e de volta em A o rascunho mantido).
     - Acrescentar o bloco ` ```mutacao ` correspondente em `13_task.md`, porque a exigência RF17 vale para esta linha nova.

Recomendações:
- `Corrigir.tsx:258-261`. `aplicarNaLista` monta a lista nova a partir de `p.respostas`, a lista da hora do clique, e não da que está no cache (`lida`). Se uma releitura chegar com o salvar no ar, ela é sobrescrita pela lista velha até a próxima releitura. Mapeie `lida.respostas` dentro do `setQueryData` e calcule o `esperaCorrecao` sobre o resultado.
- `corrigir.ts:107`. "A atividade pode ainda estar aberta, a questão pode não ser discursiva, ser de uma turma que não é mais sua, ou o endereço está errado" tem a gramática quebrada. Uma lista com marcadores ou frases curtas lê melhor.
- A 360 px o rodapé tem três botões de 44 px mais a frase "Faltam N respostas", acima da barra de baixo. Quebrado em até três linhas, pode tomar uma parte grande da tela de um celular baixo. Vale fotografar quando a vitrine tiver discursiva semeada.
- `Corrigir.tsx:322`. O `lg:h-[calc(100dvh-13rem)]` vale a partir de 1024 px com qualquer altura. Em janela baixa, como 1024 × 500, o miolo fica sem espaço para a devolutiva, que é `shrink-0`. Prenda a altura mínima ou use `lg:` e `min-h` juntos.
- Quando a vitrine ganhar discursiva semeada, fotografe a tela de trabalho nos estados cega, em branco e revelada, cheia e vazia, nos dois tamanhos.

Arquivos de referência (todos sob ``):
- `apps/web/src/areas/professor/atividades/Corrigir.tsx`
- `apps/web/src/areas/professor/atividades/corrigir.ts`
- `apps/web/src/areas/professor/atividades/Corrigir.test.tsx`
- `apps/web/src/areas/professor/atividades/api/discursivas.ts`
- `apps/web/src/areas/professor/atividades/Aprovar.tsx`
- `e2e/professor-corrigir.spec.ts`
- `.processo/vitrine/*.png`

## revisor-geral · 1ª rodada · REPROVADO · 2026-12-06 12:39:21 · `tasks/prd-discursiva-e-redacao/13_task.md`

VEREDITO: REPROVADO
Escopo: respeitado
Aderência à Tech Spec: ok. A única divergência, a `questao` no `GET …/respostas`, está registrada em `techspec.md` §4 (linha da tabela e parágrafo novo) e no `cenarios.md` §1.
Portão local: carimbo válido

Bloqueantes:

- `apps/web/src/areas/professor/atividades/Corrigir.tsx:254` e `:330`. **A mensagem de erro de uma resposta aparece na resposta seguinte.**
  - **O defeito:** o `useMutation` do salvar fica no `AreaDeTrabalho`, que não remonta quando a resposta aberta muda (o `TelaDeTrabalho` o renderiza sem `key`). O `FormularioDaCorrecao` recebe o erro por `salvar.isError ? salvar.error : undefined`. Nem `openResposta` nem `irParaAProxima` chamam `salvar.reset()`.
  - **O que a professora vê:** se o salvar da Resposta 3 falha e ela clica em "Deixar para depois" ou em "Anterior" (os dois ficam ligados depois da falha), a Resposta 4 ou a 2 abre com o `role="alert"`. O alerta é anunciado de novo, porque o `form` remonta pela `key`. O texto é "Não foi possível confirmar se a correção desta resposta foi salva… O que você marcou e escreveu continua aqui. Salve de novo.", e isso é falso para a resposta aberta. Com `CONFLITO`, o alerta manda voltar à correção por causa de uma resposta que não é a que está na tela. A professora é induzida a achar que uma correção ficou incerta quando não ficou.
  - **Correção exigida:** prender o erro à resposta que o gerou. Duas formas servem: chamar `salvar.reset()` ao trocar de resposta, em `openResposta`, ou mostrar o erro só quando `salvar.variables?.ref === atual.ref`.
  - **Teste exigido:** um caso em `Corrigir.test.tsx` em que o salvar falha, a professora vai a outra resposta, o alerta não está lá, e ao voltar à resposta que falhou o rascunho continua.

Recomendações:

- **Cache sobrescrito com lista velha** (`Corrigir.tsx:260-261`): `aplicarNaLista` monta `depois` a partir de `p.respostas`, a lista do momento do clique, e grava essa lista inteira no cache por `setQueryData`. Se a lista for relida enquanto o `PUT` está no ar, o cache volta à versão antiga com só esta correção aplicada. É melhor aplicar a correção sobre `lida.respostas` dentro do atualizador e calcular `esperaCorrecao` sobre o resultado.
- **Comentário que descreve código que não existe** (`Corrigir.tsx:418`): o comentário fala do `maxLength` do `textarea`, mas o atributo não está lá. O mesmo vale para o motivo da linha `--faltando` em `13_task.md`: "o `maxLength` e o `limitarADevolutiva` já impedem passar do teto" afirma o que o código não faz. Ajustar os dois textos.
- **Nome do arquivo e2e diverge do `cenarios.md`**: o §6 (linha 176) põe a medida da tela de trabalho em `e2e/professor-discursiva.spec.ts`, mas a 13.0 a entrega em `e2e/professor-corrigir.spec.ts`, como o próprio `13_task.md` prevê. Alinhar o `cenarios.md` para a 15.0 não procurar a medida no lugar errado.
- **Parecido com o texto da 14.0**: a seção nova de Aprovar diz "Faltam N respostas" por questão, e a 14.0 vai pôr "Faltam N discursivas" junto do botão travado. Vale a 14.0 conferir que as duas frases não se contradizem nem se repetem na mesma tela.
- **Função sem efeito**: `porqueDoBotao` tem o ramo "A devolutiva passou do teto.", que a tela nunca alcança porque `limitarADevolutiva` corta o texto antes. Pode sair, ou ficar documentado como defesa.
- **Duplicação** (`Corrigir.tsx:122`): o título da aba repete a lógica de `tituloDaTela`. Usar a função.

## test-engineer · 1ª rodada · APROVADO · 2026-12-06 12:41:49 · `tasks/prd-discursiva-e-redacao/13_task.md`

VEREDITO: APROVADO

**Cenários exigidos:**
- **Caminho feliz:** com 3 corrigidas, a tela abre na 4ª. "Salvar e ir para a próxima" grava os níveis e a devolutiva e abre a seguinte com o foco no título. A última resposta volta à correção.
- **Casos de borda do domínio:**
  - resposta em branco (sem rádios, devolutiva opcional, `niveis: null`)
  - devolutiva vazia com os níveis marcados (avisa e salva com `devolutiva: null`)
  - nível 0, que conta como marcado
  - teto de 1.500 e 3.000 contado por pontos de código, com o emoji contando 1
  - aluno transferido ou tentativa apagada: a resposta sai da lista relida, a tela diz isso e vai à primeira pendente
  - correção já aprovada, só de leitura (a nota alterada depois de lançada)
  - redação contra discursiva (gênero e texto motivador)
  - número do endereço inválido
- **Permissão:** a correção que não é dela, ou a atividade ainda aberta, responde 404, e a tela mostra "não disponível". Na API, o número de objetiva ou inexistente responde o mesmo 404.
- **Isolamento e sessão:** troca de escola (D87), outra professora na mesma aba, cache com `gcTime: 0`.
- **Carga e concorrência (regra 80):** queda de rede no salvar (`TEMPO_ESGOTADO` diz "pode ter gravado" e mantém o texto), salvar atrasado depois de sair da tela, salvar atrasado depois da troca de escola, clique duplo em salvar.
- **Medida da tela:** 1366 × 768 sem a página rolar, 360 px sem rolar de lado, alvos de 44 px.
- **Contrato e API:** `questao` com rubrica mesmo com `mostrarRubrica` falso, a 5 e não a 4, sem habilidade, com os pisos do schema.

**Cobertos:** todas as 13 linhas da tabela "Testes que provam a regra" têm o caso citado pelo nome. Conferi um a um em `Corrigir.test.tsx`, `corrigir.test.ts`, `Aprovar.test.tsx`, `e2e/professor-corrigir.spec.ts`, `correcao-discursiva.int.test.ts` e `discursiva.test.ts`. Não há `.skip`, teste comentado nem provedor de IA. Os testes de unidade rodam verdes: 4 arquivos, 134 casos. O e2e e o de integração não rodei; foram provados pelo portão. Os 57 blocos de mutação batem com o diff, e cada um cita um caso cuja asserção olha o resultado: título, foco, corpo do `PUT`, histórico do `wouter`, `scrollHeight` e altura dos alvos. O `vi.mock` de `api/sessao` só expõe o gatilho da troca de sessão e não esconde regra.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **`e2e/professor-corrigir.spec.ts:295-310`, recomeço (4).** A primeira metade não separa "a releitura mantém a resposta aberta pela `ref`" de duas outras implementações. Depois da releitura, a primeira pendente já é a Resposta 2 e a posição dela continua 1. Assim, abrir a primeira pendente a cada leitura, ou guardar a posição em vez da `ref`, passaria do mesmo jeito.
   - A regressão "abre a primeira pendente" só é pega por tabela no e2e de "às cegas", porque o nome Maria não apareceria.
   - Proposta: reler com a Resposta 1 ainda pendente, ou sem ela, e afirmar que a 2 continua aberta, com o rascunho e sem o aviso de saída.
2. **`e2e/professor-corrigir.spec.ts:270-293`, recomeço (3).** Com duas respostas, o salvar atrasado só chamaria `definirRefAberta` numa tela já desmontada. A URL não muda mesmo sem a guarda `ativa`, então o caso fica verde sem ela. Quem prova a guarda é o teste de unidade com uma resposta só. Há ainda um efeito sem teste: sem a guarda, o `setQueryData` recriaria no cache a lista com o texto dos alunos depois de a tela sair. Proposta: conferir com `queryCache` que nenhum texto de aluno fica depois da resposta atrasada. A linha (3) da tabela diz "depois de ir à próxima", mas o caso trata de sair da tela; vale alinhar o texto.
3. **`e2e/professor-corrigir.spec.ts:254-268`, recomeço (2).** O rascunho ficou na Resposta 2, e o `toHaveValue('')` é conferido na Resposta 1, que nunca teve rascunho. "Sem o rascunho de antes" só está provado contra `sessionStorage` e `localStorage`, e não contra um rascunho guardado em memória fora do componente. Proposta: depois de reabrir, ir à Resposta 2 e conferir a devolutiva vazia.
4. **Mutação de `Aprovar.tsx` (`dados.discursivasPendentes !== undefined &&` virando `(`).** Fica vermelha porque `Object.entries(undefined)` lança `TypeError` e a tela quebra (o `lote()` padrão não tem `discursivasPendentes`). Não é a asserção de ausência da seção que falha, e o próprio documento classifica esse tipo de mutação como a que não prova a cláusula (item b). O teste é bom; o bloco é que não. Proposta: trocar por `(dados.discursivasPendentes ?? {}) && (`, que renderiza a seção vazia e deixa a asserção de ausência vermelha.
5. **Às cegas, no e2e (`:151-167`).** A ausência de nome e de id na tela e no cache vale porque o `AssistenteApiMock.comoALeitura` tira o `aluno`, e não por algo do cliente. Quem garante isso é a API, no teste de integração da 7.0 (`cenarios.md` RF13). Vale dizer isso no caso, para ninguém ler como prova do cliente.
6. **Clique duplo em salvar (regra 80).** Não há caso com dois cliques seguidos, antes da nova renderização, afirmando um só `PUT`. O `salvandoAgora` está declarado como equivalente, e o `PUT` é idempotente no servidor, mas um caso com dois `fireEvent.click` seguidos fecharia a questão.
7. **`Corrigir.test.tsx:413`.** O título diz "rádios e devolutiva fechados", mas só o `readOnly` da devolutiva é conferido. Falta afirmar que os rádios ficam desligados (o `fieldset disabled`).
8. **Texto do `--faltando` em `13_task.md:116`.** Duas coisas não batem:
   - Ele lista `erro.codigo === CONFLITO` como equivalente, mas há um bloco para essa linha (`:245`).
   - Ele diz que o `.trim()` de `semDevolutiva` é equivalente, mas `corrigir.test.ts:67` e `:73` o pegam. Cabe um bloco para ele.

Arquivos auditados:
- apps/web/src/areas/professor/atividades/Corrigir.tsx
- apps/web/src/areas/professor/atividades/corrigir.ts
- apps/web/src/areas/professor/atividades/Corrigir.test.tsx
- apps/web/src/areas/professor/atividades/corrigir.test.ts
- e2e/professor-corrigir.spec.ts
- tasks/prd-discursiva-e-redacao/13_task.md

## frontend-reviewer · 2ª rodada · APROVADO · 2026-12-06 13:07:40 · `tasks/prd-discursiva-e-redacao/13_task.md`

VEREDITO: APROVADO
Tela vista: sim (4 fotos lidas, cheia e vazia, a 1366 e a 360 px). A vitrine só alcança o estado "correção não disponível". Cega, em branco e revelada, e o rodapé a 360 px, foram revistos pelo código e pelo e2e. A foto confere com o código da árvore: `DESCRICAO_DA_INDISPONIVEL` em `corrigir.ts:107` tem o texto novo.
Estados: ok. O vazio, o "não disponível" e o erro de salvar existem. O carregando e o erro de leitura foram conferidos pelo código e não aparecem na vitrine.
Acessibilidade: ok. O alerta do erro segue em `role="alert"`, e o teste novo confere que os rádios ficam desabilitados na correção já aprovada.
Chromebook fraco: sem mudança desde a 1ª rodada. O diff só toca a escrita no cache e a derivação do erro.
Celular: ok. A 360 px não há rolagem horizontal nem texto cortado. O bloco "não disponível" quebra bem em 5 linhas, e o link "Voltar para a correção" fica à vista. As duas telas na vitrine não rolam a 1366 × 768.
Ação oficial protegida: sim. A tarefa não grava nota. A correção é da professora, e a IA não propõe nada (D55).

Correção exigida da 1ª rodada, conferida:
- `Corrigir.tsx:293-296` tem a função `erroDaResposta`. Ela só devolve o erro quando `salvar.variables?.ref` é a resposta aberta. `Corrigir.tsx:341` passa `erroDaResposta(salvar, atual.ref)` ao formulário. A `ref` entra nas `variables` da mutação (`Corrigir.tsx:262-264`), então o alerta fica preso à resposta que falhou.
- `Corrigir.test.tsx` ganhou o caso pedido. A quarta falha, "Deixar para depois", a quinta fica sem alerta, e ao voltar à quarta o alerta e o rascunho (devolutiva e dois níveis) estão lá.
- `13_task.md` ganhou o bloco `mutacao` que troca por `salvar.isError ? salvar.error : undefined`.
- As recomendações aplicadas ficaram corretas. `comACorrecao` escreve sobre a lista do cache de agora, e há teste e bloco `mutacao` para isso. O teste de duplo clique manda um pedido só. O texto de `DESCRICAO_DA_INDISPONIVEL` ficou mais natural.

Bloqueantes: nenhum.

Recomendações:
- O TODO.md já registra semear na vitrine uma discursiva encerrada, para fotografar cega, em branco e revelada. A validação deve fotografar esses estados, principalmente o rodapé fixo a 360 px, que nunca foi visto em foto.
- O link "Voltar para a correção" é só texto sublinhado. Vale conferir na foto da tela de trabalho se a área de toque chega a 24 px.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-06 13:07:54 · `tasks/prd-discursiva-e-redacao/13_task.md`

**VEREDITO: APROVADO**

**Escopo:** respeitado. Entre a 1ª e a 2ª rodada mudaram só a Corrigir e os seus testes, a frase de `corrigir.ts`, um comentário no e2e, o caminho em `cenarios.md`, `TODO.md` e `13_task.md`. Nada entra em tarefa futura. A conferência de "Rever correção" no Aprovar foi deixada para a 14.0, na tabela de recomendações.

**Aderência à Tech Spec:** ok. O diff não introduz divergência, e a correção do caminho do e2e em `cenarios.md` alinha o documento ao arquivo que existe.

**Portão local:** carimbo válido. O `conferir` respondeu "portão local válido para o código atual (typecheck, lint, segredo, dependencias, unidade, alvo)".

**A correção exigida na 1ª rodada foi feita:**
- **Erro preso à resposta que falhou.** Em `apps/web/src/areas/professor/atividades/Corrigir.tsx:293-296`, `erroDaResposta` só devolve o erro quando `salvar.variables?.ref === ref`. Na linha 341 o `FormularioDaCorrecao` passa a receber `erro={erroDaResposta(salvar, atual.ref)}`.
  - Foi escolhida a segunda opção que eu tinha aceitado. Ela é melhor que o `reset()`: ao voltar à resposta que falhou, o alerta continua, e trocar de resposta não apaga o erro.
  - Um salvar seguinte em outra resposta troca `variables` e limpa o erro antigo, como deve ser.
- **Teste exigido.** O caso "o erro do salvar é da resposta que falhou…", em `apps/web/src/areas/professor/atividades/Corrigir.test.tsx:372-390`, faz o que foi pedido:
  - o salvar falha na Resposta 4;
  - "Deixar para depois" abre a 5, onde não há `alert`;
  - "Anterior" volta à 4, onde o alerta, a devolutiva "Texto da quarta." e os dois níveis marcados continuam.
  - A mutação dele está registrada em `13_task.md` e troca a condição por `salvar.isError ? salvar.error : undefined`, o que tiraria o `alert` da Resposta 5 do lugar certo.

**O resto do diff:**
- **`aplicarNaLista`.** Nas linhas 263-272, a correção entra sobre a lista que está no cache agora, por meio de `comACorrecao(lida.respostas, …)`. A decisão de reler a lista usa o cache depois da escrita. O caso "a lista relida com o salvar no ar…" prova isso, e a mutação registrada volta para `p.respostas`.
- **Dois cliques seguidos.** O caso novo prova que eles mandam um pedido só.
- **Rádios na correção aprovada.** O caso novo confere que ficam desligados.

Nada disso traz bug novo.

**Bloqueantes:** nenhum.

**Recomendações:**
- `Corrigir.tsx:294`: o tipo do parâmetro de `erroDaResposta` foi escrito à mão (`{ isError; error; variables? }`). O `ReturnType` do `useMutation` do próprio `useSalvarCorrecao` daria esse tipo direto, e ele não se perderia se a assinatura do mutate mudar.

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-06 13:08:15 · `tasks/prd-discursiva-e-redacao/13_task.md`

VEREDITO: APROVADO

Esta é a 2ª rodada. Auditei só o que mudou desde a 1ª, que foi aprovada sem bloqueantes, e não havia correção exigida para conferir. A árvore atual difere da revisada (`2afc7f14`) só em `13_task.md` e `achados/`. Nenhum código mudou depois do diff que recebi.

Campos pessoais tocados: nenhum novo. A API, o contrato em `packages/shared` e o schema não mudaram nesta rodada. O diff mexe só no cache da tela e na exibição do erro.
- `apps/web/src/areas/professor/atividades/Corrigir.tsx:251-252`: `comACorrecao` grava a correção sobre a lista que está no cache agora, e não sobre a da hora do clique. O `aluno` só entra quando a resposta do servidor o traz (`salva.aluno === undefined ? {}`), como já era antes. Por isso a mudança não leva nome nem id ao cache na correção às cegas. Ela também tira um risco: uma lista antiga deixava de sobrescrever a releitura.
- `Corrigir.tsx:294` e `:341`: `erroDaResposta` limita o alerta de "pode ter sido salva" à resposta em que o salvar falhou. O texto é a constante `TEXTO_DO_SALVAMENTO_INCERTO` e não leva nada do corpo do erro.

Fora da tabela de dados do `docs/lgpd.md`: nada.

Autorização por objeto: ok. O 404 continua com uma frase única para todos os motivos. A nova `DESCRICAO_DA_INDISPONIVEL` (`apps/web/src/areas/professor/atividades/corrigir.ts:107`) só reescreve o texto: continua sem dizer qual motivo se aplica e não confirma se o registro existe.

Logs: limpos. Não há `console.` nem logger no diff.

Auditoria: não se aplica a esta rodada, porque nenhuma ação auditável foi criada ou alterada.

Envio externo: nenhum.

Seed/fixture: sintético. Os novos casos de `Corrigir.test.tsx` usam respostas montadas sem nome. O e2e usa "Ana Sintética" e "Maria Sintética" com `randomUUID()`.

Fotos da tela (os 4 arquivos em `.processo/vitrine/`: escola cheia e vazia, computador e celular): só o estado "não está disponível" aparece. A tela não mostra nenhum dado de aluno: nem nome, nem matrícula, nem conteúdo. Mostra só a frase única de `corrigir.ts:107`. A professora e a escola que aparecem são sintéticas.

Pergunta de fechamento: a resposta é a mesma da 1ª rodada. A rodada não mexe na API, na persistência nem no arquivo do titular, então a correção e a devolutiva continuam aparecendo no arquivo do titular como antes.

Bloqueantes: nenhum.

Recomendações:
- A vitrine ainda não tem uma atividade discursiva encerrada. Por isso os estados cega, em branco e revelada ficaram sem foto e só o Validador consegue fotografá-los. Já está no `TODO.md`.
- O `page.on('console')` no e2e da correção às cegas também já está no `TODO.md`.
- É opcional, mas um caso de teste poderia afirmar que, na correção às cegas, `comACorrecao` não acrescenta `aluno` quando a resposta do salvar não o traz. Hoje isso só é provado pelo e2e.

## tenancy-guardian · 2ª rodada · APROVADO · 2026-12-06 13:08:19 · `tasks/prd-discursiva-e-redacao/13_task.md`

VEREDITO: APROVADO
Tabelas verificadas: nenhuma. O diff desde a 1ª rodada não tem migration nem schema.
Queries verificadas: nenhuma no servidor. Não há repository, service ou endpoint novo ou alterado, e a mudança fica no frontend. Em `apps/web/src/areas/professor/atividades/Corrigir.tsx`:
- `aplicarNaLista` (linhas 263-272) agora grava a correção sobre a lista que já está no cache. A chave é a de antes, `chaveDasRespostas(atividadeAplicadaId, numero)`. A trava de geração (`p.vida.geracao.current !== dosAlunos`, linha 282) continua antes de qualquer escrita no cache. Por isso, um salvar que volta depois da troca de escola não grava na lista da outra escola.
- `erroDaResposta` só limita o alerta à `ref` em que o salvar falhou, e não mexe no escopo.
- O texto de "não disponível" (`corrigir.ts:107`) continua uma frase só para todos os motivos. Assim ele não diz se a atividade existe em outra escola.

Teste de isolamento: presente e efetivo. É o da 7.0 (`discursiva-isolamento.int.test.ts`), já aprovado na 1ª rodada. Esta rodada não alterou nada que ele cubra.
Bloqueantes: nenhum. A 1ª rodada não exigiu correções.
Recomendações:
- A chave `chaveDasRespostas` (`apps/web/src/areas/professor/atividades/api/discursivas.ts:15`) não leva a escola. Hoje quem protege na troca de escola é a trava de geração junto com a limpeza do cache feita pela casca. Pôr a escola ativa na chave daria uma segunda proteção, que não depende dessa disciplina. Não bloqueia. Registro para a validação.

## infra-guardian · 2ª rodada · APROVADO · 2026-12-06 13:08:23 · `tasks/prd-discursiva-e-redacao/13_task.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum. A rodada 2 mexe só no front da tela Corrigir: o cache da lista, o alerta de erro por resposta, textos e testes. Não muda API, fila, IA nem migration.
Rate limit: ok. Nenhuma rota nova nem alterada desde a 1ª rodada.
Fila e prioridade: ok. Não se aplica a este diff.
Concorrência: protegida.
- O clique duplo em "Salvar e ir para a próxima" faz um pedido só. O `salvandoAgora` cuida disso e agora tem teste ("dois cliques seguidos ... mandam um pedido só").
- O salvar que volta depois de a lista ser relida aplica a correção na lista que está no cache naquele momento, e não na da hora do clique (`Corrigir.tsx`, `aplicarNaLista`/`comACorrecao`). Por isso não desfaz a correção que outra janela gravou. Há teste e mutação para esse caso.
- Do lado do servidor, o salvar continua idempotente (a mesma linha é atualizada), como na 1ª rodada.
Índice e paginação: ok. Nenhuma query nova. A lista vem da 7.0 e tem teto em `MAXIMO_DE_ALUNOS_NA_LISTA_DA_PROVA`.
Degradação de IA: não se aplica.
Migration: não se aplica.
Métrica e alerta: ok. Nada novo no caminho quente do servidor.
Bloqueantes: nenhum.
Recomendações:
- A minha recomendação da 1ª rodada (`refetchOnWindowFocus: false` com `staleTime` curto em `apps/web/src/areas/professor/atividades/api/discursivas.ts`) foi para o `TODO.md` de forma correta. Ao fazer a medida, confira quantas leituras saem quando a professora volta à aba durante a correção em lote.
- Em `apps/web/src/areas/professor/atividades/Corrigir.tsx`, `aplicarNaLista`: a lista só é relida quando a resposta salva era a última que esperava correção, e essa conta é feita sobre o cache de agora. Está certo, mas isso pode disparar uma releitura que estava prevista para o fim e chegou antes, se outra janela já tiver zerado a lista. Custa uma leitura a mais e não traz risco.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-06 13:08:23 · `tasks/prd-discursiva-e-redacao/13_task.md`

VEREDITO: APROVADO

A rodada 1 aprovou sem bloqueantes, então não havia correção exigida. Auditei só o diff `a5574dbc..2afc7f14`. Ele muda apenas a tela da professora: o erro do salvar agora fica preso à resposta em que ocorreu, a correção salva entra sobre a lista atual do cache, a frase do "não disponível" foi reescrita, há testes novos e o `cenarios.md` foi alinhado. Não toca API, schema, prompt, agente nem caminho que grava `Nota`.

Caminhos de escrita em Nota: nenhum novo nesta rodada — todos com autor humano? sim. Nada no diff grava `Nota`. A correção que `comACorrecao` (`apps/web/src/areas/professor/atividades/Corrigir.tsx:251`) põe no cache é a que a professora acabou de salvar, devolvida pelo servidor. Não é saída de IA.

Decisão autônoma sobre aluno: ausente.

Aprovação registrada: ok. O diff não muda fluxo de aprovação. A seção de Aprovar continua dizendo, e o teste agora confere a frase exata (`apps/web/src/areas/professor/atividades/Aprovar.test.tsx:141`, contra `Aprovar.tsx:427`): "A correção delas é sua, resposta por resposta. O Assistente não corrige nem sugere nível." Era a minha recomendação 10 da rodada 1, e foi aplicada.

Supervisão do tutor: ok. O diff não toca o tutor.

Autonomia declarada e visível: sim. Pelo item 5, a tela de Aprovar diz em português comum o que a IA não faz nas discursivas, e agora isso tem teste. O diff não muda nível de agente.

Item 8 (D46, D55): nada no diff abre campo, texto ou prompt de nota, conceito ou pré-correção. O teste novo da resposta já aprovada (`Corrigir.test.tsx`, a linha nova depois de `:486`) confirma que rádios e devolutiva ficam fechados.

Item 9 (D45, medir o professor): o diff não toca governança nem indicador de professor.

Fotos (todas da professora em `/professor/corrigir/<id>/1`):
- `.processo/vitrine/professora--professor-corrigir-00000000-0000-4000-8000-000000000001-1--computador.png`
- `.processo/vitrine/professora--professor-corrigir-00000000-0000-4000-8000-000000000001-1--celular.png`
- `.processo/vitrine/vazia--professora--professor-corrigir-00000000-0000-4000-8000-000000000001-1--computador.png`
- `.processo/vitrine/vazia--professora--professor-corrigir-00000000-0000-4000-8000-000000000001-1--celular.png`

As quatro mostram só o estado "Esta correção não está disponível", que vem de `corrigir.ts:106-107` e é exibido em `Corrigir.tsx:134`. É uma frase só para todos os motivos. Não aparece nota, conceito, sugestão de nota nem saída de IA. Não há nada que induza uso, e voltar e sair estão à vista nos dois tamanhos.

Bloqueantes: nenhum.

Recomendações:
- O estado de trabalho da Corrigir continua sem foto: cega, em branco, revelada e aprovada, cheia e vazia, nos dois tamanhos. É nele que se confere, na tela, que não há campo de nota nem texto de IA sobre a resposta. A semeadura da vitrine já está no `TODO.md` (13.0, 1ª), e até lá o Validador fotografa. Mantenho a recomendação.
- A 14.0 ainda precisa conferir "Rever correção" e o diálogo sem campo de nota (registrado em `13_task.md`, "Recomendações sem aplicar").

## test-engineer · 2ª rodada · APROVADO · 2026-12-06 13:08:43 · `tasks/prd-discursiva-e-redacao/13_task.md`

VEREDITO: APROVADO

**Cenários exigidos:** os mesmos da 1ª rodada. Caminho feliz, os casos de borda (em branco, devolutiva vazia, nível 0, teto por pontos de código, resposta que sai da lista, correção já aprovada, redação contra discursiva, número inválido), permissão (404 como "não disponível"), isolamento e sessão (troca de escola), carga e concorrência (queda de rede no salvar, salvar atrasado, clique duplo em salvar) e a medida da tela. Esta rodada traz um cenário novo de concorrência: a lista relida enquanto o salvar está no ar.

**Cobertos:** conferi as correções da 1ª rodada, uma a uma.
- **(4) Bloco de `Aprovar.tsx`:** feito. O mutante agora é `(` mais `?? {}`. A seção aparece vazia, e quem fica vermelha é a asserção de ausência, não um `TypeError`. A asserção da frase passou de regex para o texto inteiro.
- **(5) Comentário no e2e às cegas:** feito, em `e2e/professor-corrigir.spec.ts:152`. Diz que quem prova a ausência do nome é a API (RF13).
- **(6) Clique duplo:** feito. São dois `fireEvent.click` seguidos, sem esperar nova renderização, e a asserção é `salvamentos()` com tamanho 1 depois de a tela chegar à Resposta 5 (`Corrigir.test.tsx`, "dois cliques seguidos em …").
- **(7) Rádios da correção aprovada:** feito. O caso agora afirma que todos os rádios estão `:disabled`.
- **(8) Texto do `--faltando`:** feito. O `CONFLITO` e o `.trim()` saíram da lista de equivalências, e o `.trim()` ganhou bloco. O caso citado tem `devolutiva: '  \n '` com `null` esperado (`corrigir.test.ts:73`), então fica vermelho sem o `.trim()`.

O código novo do diff também tem cobertura:
- **`comACorrecao` sobre a lista que está no cache:** tem bloco e caso novo. O caso relê a lista, com a quinta corrigida por outra janela, enquanto o PUT da quarta está no ar. Depois afirma que a quinta continua com os dois níveis e a devolutiva. O mutante `p.respostas` traz de volta a lista da hora do clique.
- **`erroDaResposta`:** tem bloco e caso novo. Na Resposta 5 o alerta não aparece; ao voltar à 4, o alerta, a devolutiva e os dois rádios estão lá.
- **Bloco do `invalidateQueries`:** atualizado para a linha nova.

Não há `.skip` nem provedor de IA. A unidade roda verde: 3 arquivos, 108 casos. O e2e e a integração não rodei; quem os prova é o portão.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **`13_task.md:116`, item (d), o `salvandoAgora.current` como equivalente.** O caso novo de clique duplo exercita justamente a janela entre o clique e a renderização. Os dois `fireEvent.click` são seguidos, e o `isPending` do TanStack Query chega por notificação agendada. Então é provável que o segundo clique encontre o botão ainda ligado, e que só o ref segure o segundo PUT (`Corrigir.tsx:275`). Se for assim, a linha tem teste, e cabe um bloco (`salvandoAgora.current ||` virando nada), apontando para "dois cliques seguidos em …". Ela sai, então, da lista de equivalências. Não mutei para confirmar.
2. **Tabela "Testes que provam a regra" de `13_task.md`.** Vale citar pelo nome os três casos novos: o erro preso à resposta, o clique duplo e a releitura com o salvar no ar. São cenários de regra 80, e hoje só os blocos de mutação os nomeiam.
3. As recomendações 1 a 3 da 1ª rodada (os três casos de recomeço do e2e) estão no `TODO.md` com dono. Nada a fazer nesta tarefa.

Arquivos auditados:
- apps/web/src/areas/professor/atividades/Corrigir.tsx
- apps/web/src/areas/professor/atividades/Corrigir.test.tsx
- apps/web/src/areas/professor/atividades/corrigir.ts
- apps/web/src/areas/professor/atividades/corrigir.test.ts
- apps/web/src/areas/professor/atividades/Aprovar.test.tsx
- e2e/professor-corrigir.spec.ts
- tasks/prd-discursiva-e-redacao/13_task.md
- tasks/prd-discursiva-e-redacao/cenarios.md
- TODO.md
