# Achados das revisões — `tasks/prd-atencao-na-turma/5_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## test-engineer · 1ª rodada · REPROVADO · 2026-12-04 13:58:39 · `tasks/prd-atencao-na-turma/5_task.md`

VEREDITO: REPROVADO

Cenários exigidos: todas as linhas de `cenarios.md` §1 (RF1 a RF6 e `no-store`), §2 (os sete casos de alcance, nas três rotas), §3 (a corrida) e §4/§4b (estados, textos, 360 e 1366, e2e). Nas telas, os casos de recomeço, ou o motivo de cada um que não se aplica.

Cobertos (cada bloqueante da rodada de 13:53, pela numeração nova):
- **1.0:** resolvido. A linha do schema de `/atencao` com `posicao`, `media` ou `cor` está em `1_task.md:67`.
- **3.0:** os quatro estão resolvidos.
  - O §2 tem agora uma linha por caso (`3_task.md:68-74`).
  - A linha do RF5 tem o controle positivo, "a das duas vê os quatro" (`:66`).
  - O caso "voltou" diz o que o distingue: a atividade aplicada entre o primeiro vínculo e a volta não é devida (`:60`).
  - O transferido tem motivo na turma antiga (`:62`).
- **4.0:** resolvido. As linhas da indisponibilidade e do pulso dizem "base vencido há 5 min" e `iniciada_em` há 20 min, e a lacuna começa dentro da tentativa e antes do limite (`4_task.md:59-61`).
- **5.0:** resolvido.
  - A ficha tem as duas linhas do pulso (L29/L30) em `5_task.md:52-53`.
  - O aluno acima da metade, com sinal e saídas da aba, está sem motivo na ficha (`:54`).
  - O §2 tem uma linha por caso (`:60-64`).
  - O RF5 tem o positivo (`:58`).
- **6.0:** resolvido.
  - A contestação de outra turma diz o que a distingue (`6_task.md:48`).
  - A contestação em atividade de outra professora tem o controle positivo (`:49`).
  - Nas 701 contestações, as abertas são as mais antigas (`:53`).
- **7.0:** resolvido.
  - O §2 tem uma linha por caso (`7_task.md:61-65`).
  - As atividades são criadas fora da ordem de data, a mais nova primeiro (`:46`).
  - O transferido tem acerto aprovado na turma antiga (`:47`).
  - O RF5 tem o positivo (`:60`).
- **9.0, 10.0 e 11.0:** resolvido. Os quatro casos de recomeço estão lá, e o motivo escrito de "a mesma entrada de novo" está em `9_task.md:62-65`, `10_task.md:59-62` e `11_task.md:62-65`. O vocabulário proibido com a ficha aberta está em `10_task.md:63`.
- **Recomendações da rodada anterior:** todas foram aplicadas.
  - O precedente `semana-itens.int.test.ts:418-474` está em `4_task.md:72`.
  - Na L31, o limite base fica adiante (`3_task.md:53`).
  - A L43 entrou como leitura (`3_task.md:75`).
  - Na ficha, a correção suspensa (`5_task.md:48`) e o transferido com dado na turma (`:55`) estão lá.
  - A semente do piso, com 2 e com 3 ou mais corrigidos, está em `11_task.md:61`.
- **Dono de cada linha:** depois da divisão em 5.0 e 6.0, conferi uma a uma as linhas de `cenarios.md` §1, de L19 a L69. Todas têm dono.
  - L24 a L33 (as partes de ficha) estão na 5.0.
  - L44 e L48 a L50 estão na 6.0.
  - O quarto fato do RF5, a contestação, está na 6.0 (`6_task.md:49`).
  - L66 está na 8.0 e L58 na 11.0.
  - §3 está na 5.0 (`:59`).
  - §4 e §4b estão na 9.0, na 10.0 e na 11.0.
- **Palavras (`wc -w`):** todas as tarefas estão dentro do teto de 800. A maior é a 3.0, com 800 exatas. As outras: 10.0 com 799, 7.0 com 796, 11.0 com 792, 1.0 com 782, 4.0 com 777, 9.0 com 767, 5.0 com 738, 12.0 com 714, 8.0 com 681, 6.0 com 645 e 2.0 com 628.

Bloqueantes:
- **`5_task.md:60-64` (5.0).** Este bloqueante é novo e eu o deixei passar na rodada anterior. A §5.5 (`techspec.md:77-80`) decide a ficha pelo vínculo do aluno nesta turma, inclusive o `encerrado`. Já o fato (d) (`techspec.md:60-61`) só lê o `confirmado`. Então a 5.0 cria uma leitura nova, ou amplia o (d). A tabela da 5.0 lista `atencao-isolamento.int.test.ts` como alterado, mas não tem linha de §2 "repository com escola ou ano trocados" para essa leitura, e `cenarios.md:78` exige isso de cada método novo, o alcance incluído.
  - Os testes pela rota não derrubam a mutação. A turma já passou pelo alcance da professora. Um `alunoId` de outra escola não tem vínculo nessa turma, com ou sem o `eq` da escola. Tirar o escopo dessa consulta não muda nenhum teste da 5.0.
  - Correção: acrescentar a linha "§2: a leitura do vínculo do aluno (§5.5) com os ids da escola B no contexto da A, e com o ano trocado → nada", com o precedente `segunda-chamada.int.test.ts:425`. Há espaço: a 5.0 tem 738 palavras.

Recomendações:
- **`4_task.md:58`:** escrever "base vencido há 5 min" também na linha "a extensão de **outro** aluno de 10". Com o base vencido há 20 min, a mutação "ler a extensão de todos" passa igual, porque o efetivo também já venceu.
- **`3_task.md`:** a tarefa está com exatamente 800 palavras. Qualquer acréscimo numa rodada nova obriga a cortar antes. Dá para encurtar a 3.2, que repete a §5 da techspec.
- **`5_task.md:55`:** a linha junta quatro casos com ponto e vírgula ("transferido; desativado; `encerrado` e `pendente`"). Na seção "Mutações", cobrar um teste nomeado para cada um. A lição da X3 vale aqui.

Arquivos:
- `tasks/prd-atencao-na-turma/5_task.md`
- `tasks/prd-atencao-na-turma/4_task.md`
- `tasks/prd-atencao-na-turma/3_task.md`
- `tasks/prd-atencao-na-turma/cenarios.md`
- `tasks/prd-atencao-na-turma/techspec.md`

## test-engineer · 2ª rodada · APROVADO · 2026-12-04 13:59:19 · `tasks/prd-atencao-na-turma/5_task.md`

VEREDITO: APROVADO

**Cenários exigidos**
- O bloqueante da segunda rodada: falta, na §2, a linha para a leitura do vínculo do aluno da §5.5, com os ids da escola B no contexto da A e com o ano trocado.
- A recomendação para a 4.0: a linha da extensão de outro aluno precisa dizer quanto tempo faz que o limite base venceu.
- A recomendação para a 5.0: transferido, desativado e `encerrado`/`pendente` em linhas separadas.

**Cobertos**
- **Bloqueante da 5.0, resolvido.** A linha 67 de `tasks/prd-atencao-na-turma/5_task.md` pede a leitura do vínculo do aluno da §5.5 com os ids da escola B no contexto da A e com o ano trocado, esperando "nada". O modelo que ela cita, `apps/api/src/atividade/segunda-chamada.int.test.ts:425`, existe e é o certo. Ele faz a leitura no repository por `runInContext` com três contextos trocados: a escola, o ano de ninguém, e a escola da B com a professora da A. Também lê no contexto da dona e espera achar o registro.
- **Recomendação da 4.0, aplicada.** A linha 58 de `tasks/prd-atencao-na-turma/4_task.md` agora diz "base vencido há 5 min, a extensão de **outro** aluno de 10". A extensão de 10 minutos ainda estaria valendo, então o caso realmente separa "ler a extensão de todos" de "ler só a deste aluno".
- **Recomendação da 5.0, aplicada.** Transferido, desativado e vínculo `encerrado` com outro `pendente` estão agora nas linhas 55, 56 e 57 da 5.0, uma para cada.
- **Tamanho.** Sem a seção "## Revisões", a 5.0 tem 786 palavras (contei as linhas 1 a 91 com `wc -w`), dentro das 800.

**Bloqueantes:** nenhum.

**Recomendações**
- Na linha 67 de `tasks/prd-atencao-na-turma/5_task.md`, dizer também que, no contexto da dona, a mesma leitura acha o vínculo. O modelo citado já faz isso, mas sem essa leitura de controle um repository que nunca devolve nada passaria no "nada". As linhas de transferido e desativado cobrem isso só indiretamente, pelo service.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-05 00:52:33 · `tasks/prd-atencao-na-turma/5_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nem migration nova. As leituras novas passam por `vinculo`, `usuario`, `correcao`, `entrega` e `atividade_aplicada`, e todas filtram por `escola_id` e `ano_letivo_id`.

Queries verificadas:
- `AtencaoRepository.vinculosDoAluno` (`apps/api/src/atividade/atencao/atencao.repository.ts:84-98`). Escola e ano saem do contexto (`requireEscolaId`, `requireAnoEmCurso`), e a busca filtra também por turma, aluno, papel `aluno` e estado `confirmado` ou `encerrado`.
- `AtencaoRepository.acertos`, com o `alunoId` opcional (`:132-153`). Escola e ano vêm do contexto, e a consulta segue presa à turma e às disciplinas da professora.
- `AtencaoRepository.lotesDoAluno` (`:173-179`). Escola e ano vêm do contexto, e os ids das aplicações são os que `aplicacoes()` devolveu com escopo e disciplina.
- `FichaService.read` (`apps/api/src/atividade/atencao/ficha.service.ts:90-125`):
  - Primeiro confere o alcance com `alcanceDe(...,'ler_ficha')`.
  - Depois `disciplinasDaProfessora` usa o `usuarioId` da sessão e exige vínculo `confirmado`. Lista vazia responde `NAO_ENCONTRADO`.
  - Aluno sem vínculo `confirmado` nem `encerrado` também responde `NAO_ENCONTRADO`.
  - Nenhum `escolaId` vem do corpo ou da query. `:id` e `:alunoId` só identificam o objeto e passam por `IdPipe`.
- Não há `@Unscoped()`.
- Camada de rede: `rede` tem `ler_ficha: 'nunca'` na matriz, e o teste que chama o service direto prova a recusa.
- Mensagem de erro: turma de outra escola, turma sem vínculo, aluno de outra turma, de outra escola, professor no lugar do aluno, vínculo pendente ou contestado, id inexistente e id malformado respondem todos o mesmo 404 com o mesmo corpo. O teste compara com a resposta do id inexistente, tirando só o `requisicaoId`.

Teste de isolamento: presente e efetivo.
- `atencao-isolamento.int.test.ts`, caso "no repository, cada leitura com os ids da B não acha nada": cobre `vinculosDoAluno`, `acertos` de um aluno e `lotesDoAluno`. Exige achar no contexto da B e não achar em três outros: o da A, a escola da A com o ano da B, e a escola da B com um ano que não existe.
  - Sem a cláusula `escolaId`, o contexto "escola da A com o ano da B" passaria a achar e o teste quebra.
  - Sem a cláusula `anoLetivoId`, o contexto "escola da B com outro ano" passaria a achar e o teste quebra.
- Pela HTTP, os casos da ficha leem com sucesso o dado da própria escola antes de cada recusa, então a recusa não é falta de dado.
- As mutações declaradas no `5_task.md` cobrem cada termo do escopo das leituras novas. Só três igualdades de junção ficam sem bloco, cada uma com motivo escrito.

Bloqueantes: nenhum.

Recomendações:
- `ficha.service.ts:108`: `fatos.tentativas(ids)` e `comLimiteEfetivo` leem as tentativas, as extensões e o pulso de todos os alunos da turma para montar a ficha de um só. Nada disso sai na resposta, mas filtrar pelo `alunoId` no repository reduz o dado tratado (minimização) e a carga em turma grande.
- `atencao.repository.ts:173`: `lotesDoAluno` não tem o atalho `atividadeAplicadaIds.length === 0` que `tentativas` tem. A turma sem aplicação está coberta por teste, mas vale alinhar para não depender de como o Drizzle trata `inArray` com lista vazia.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-05 00:52:52 · `tasks/prd-atencao-na-turma/5_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum. A tarefa 5.0 só lê. `FichaService.read` roda numa transação `repeatable read, read only`, e as leituras novas do repository (`vinculosDoAluno`, `lotesDoAluno`, o filtro por aluno em `acertos`) são `select`. Todos com autor humano? Não se aplica, porque a tarefa não abre nenhum caminho de escrita em Nota.

Decisão autônoma sobre aluno: ausente. Os motivos continuam sendo só os dois da D88, abaixo da metade numa habilidade e atividade devida não enviada. Saem pela mesma `motivosDosAlunos` de `/atencao` e não mudam nada na trajetória do aluno. O contrato estrito em `packages/shared/src/atividade/atencao.ts` não tem nota, média, posição, cor nem texto sobre o aluno.

Aprovação registrada: ok.
- O acerto em `porHabilidade[]` e nos motivos vem só de lote `aprovada`. Pendente, rejeitado e substituído ficam fora, e o aprovado anterior vale até o recorrigido ser aprovado (`atencao.repository.ts`, `acertos`).
- `correcao: 'esperando_voce'` só informa que o lote está pendente e não expõe nenhum valor da correção ainda não aprovada.
- Teste de corrida em `ficha.int.test.ts:554`: uma aprovação gravada no meio da leitura não aparece pela metade.
- D55: a tabela `correcao` só guarda objetiva (`packages/core/src/db/schema/correcao.ts:14`). Nenhuma discursiva ou redação chega à ficha.

Supervisão do tutor: ok, e a tarefa não muda nada nela. A ficha não lê Tutor nem saída da aba (regra 70, item 7). O teste `ficha.int.test.ts:241` insere um `sinal_tutor` `travou` e três `saida_da_aba` e prova que nenhum dos dois vira motivo. A contagem de saída da aba também não é somada por aluno, como pede a D70.

Autonomia declarada e visível: sim. A tarefa não cria agente nem muda autonomia.

Outros pontos conferidos:
- O aluno nomeado só chega ao professor da turma (D34). `ler_ficha` é `turma_vinculada` para o professor e `nunca` para coordenação, rede e aluno (`packages/shared/src/permissao/matriz.expectativa.ts:124,272,420,568`). O service recusa de novo quando é chamado direto (`atencao-isolamento.int.test.ts:224`).
- Cada professor vê só a própria disciplina (RF5), com um teste por fato em `ficha.int.test.ts:508-528`.
- A resposta sai com `no-store`.

Bloqueantes: nenhum.

Recomendações:
- A ficha é perfilização acadêmica individual, que a regra 70 classifica como alto risco: pede explicação acessível e caminho de contestação, e está coberta pela AIA `docs/aia/sinais-e-alertas.md` (D88). As contestações chegam na 6.0 e a tela na 10.0. A auditoria dessas tarefas precisa conferir que a contestação aparece na ficha e que a tela explica cada motivo em português comum.
- Na tela (10.0), o rótulo de `esperando_voce` não deve dar a entender que já existe resultado. Ele indica só que falta a aprovação do professor.
- O comentário em `ficha.service.ts` registra que a leitura do professor da própria turma não gera auditoria. Isso está de acordo com a regra 20, item 10, que exige auditoria só na leitura pela coordenação ou rede. Se um dia a ficha for aberta a outro papel, esse ponto precisa ser revisto.

Arquivos auditados:
- `apps/api/src/atividade/atencao/ficha.service.ts`
- `apps/api/src/atividade/atencao/atencao.repository.ts`
- `apps/api/src/atividade/atencao/atencao.service.ts`
- `apps/api/src/atividade/atencao/atencao.controller.ts`
- `apps/api/src/atividade/atencao/ficha.int.test.ts`
- `apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts`
- `packages/core/src/atividade/atencao.ts`

## revisor-geral · 1ª rodada · APROVADO · 2026-12-05 00:53:00 · `tasks/prd-atencao-na-turma/5_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependências, unidade, alvo)
Bloqueantes: nenhum

**Escopo.** As subtarefas 5.1 a 5.4 estão feitas. A tarefa não invade a 6.0: `contestacoes: []` e `truncada: false` estão fixos, sem teto. Também não invade a 7.0 nem a tela.

**Tech Spec.** O alcance vem antes de tudo, e as leituras seguem a ordem da §5, numa transação `repeatable read, read only`. O passo 5 está seguido: a ficha inteira só com `confirmado` e usuário ativo; `saiuDaTurma` com o vínculo `encerrado` ou o usuário desativado; `NAO_ENCONTRADO` sem nenhum dos dois. Os motivos saem da mesma `motivosDosAlunos` de `/atencao`.

**Divergências.** As seis da tabela do `5_task.md` estão na `techspec.md` §4, "Fixado na 5.0". Cinco também estão no `cenarios.md` §1. A que fica fora do `cenarios.md` é a extração de `atividadesAplicadasDesde`, que é refatoração sem efeito sobre o comportamento, então não bloqueia.

**Arquivos fora da tabela de previstos.** `atencao.service.ts`, `packages/core/src/index.ts`, `atencao.int.test.ts` e `input-boundary-late-modules.int.test.ts` são consequência direta de usar a mesma função dos motivos e de registrar a rota nova. Não invadem outra tarefa.

**Achados nos arquivos alterados.**
- **Regra 00:** o controller só valida com `IdPipe` e chama o service. O banco é tocado só no repository. Não há código de erro novo.
- **Regra 40:** não achei `.skip`, `.only`, `any` nem `TODO` nos testes novos e alterados.

Recomendações:
- `apps/api/src/atividade/atencao/ficha.service.ts:65` e `:115`: `atividadesPorData(aplicacoes)` é calculado duas vezes por leitura. Basta calcular uma vez em `read` e passar o resultado para `porHabilidade` e `entregasDoAluno`.
- `apps/api/src/atividade/atencao/ficha.service.ts:5`: a ficha importa funções puras e auxiliares (`entregas`, `comLimiteEfetivo`, `habilidadeDe`, `entregaDe`) de outro service. Ficaria mais claro movê-las para um módulo próprio de fatos e regras da atenção, que os dois services importam.
- `apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts`, no caso "chamado direto": `'rede' as unknown as PapelDeUsuario` contorna o tipo. O comentário explica o motivo, mas vale um auxiliar de teste tipado, para não repetir o cast em outras suítes.
- O mesmo arquivo usa `daOutra?.usuarioId ?? ''` e `aluno?.usuarioId ?? ''`. Se a fixture não devolver o aluno, o teste vira uma recusa de id vazio em vez de falhar de forma clara. É melhor fazer a asserção de existência antes.
- `tasks/prd-atencao-na-turma/techspec.md` §12 ainda marca "a ficha ... abaixo de 500 ms" como NÃO VERIFICADO. A tarefa não pedia a medida, mas a pendência continua aberta para a validação.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-05 00:53:04 · `tasks/prd-atencao-na-turma/5_task.md`

VEREDITO: APROVADO

A tarefa 5.0 cria só a rota de leitura `GET /v1/turmas/:id/alunos/:alunoId/ficha`. Não muda o banco, não grava nada e não envia nada para provedor de IA. Não achei nenhum bloqueante.

**Campos pessoais tocados:** nome e id do aluno, e o início do vínculo dele na turma (`desde`). Também o acerto por habilidade das correções aprovadas, a hora do envio e o estado do lote de correção. Tudo é só lido de tabelas que já existem.

**Fora da tabela de dados do `docs/lgpd.md`:** nenhum campo guardado novo (techspec §3 e §7). As notas do mapa "calculado na leitura" e "Saiu da turma" ficaram para a subtarefa 12.3 (`tasks/prd-atencao-na-turma/tasks.md:85`). Não reprovo por isso, porque nenhuma coluna nova foi criada.

**Autorização por objeto:** ok.
- **Papel:** em `ficha.service.ts:91` só passa quem tem alcance `turma_vinculada`. Coordenação, rede e aluno estão como `nunca` em `packages/shared/src/permissao/matriz.ts`, e o service recusa os três mesmo chamado direto, sem a guarda da rota.
- **Turma:** em `ficha.service.ts:95-96`, a professora precisa de vínculo `confirmado` na turma, na escola e no ano do contexto.
- **Aluno:** `atencao.repository.ts:125-140` exige vínculo de aluno `confirmado` ou `encerrado` nesta turma, com escola e ano tirados do contexto. Por isso não funciona trocar o `alunoId` por aluno de outra turma da mesma professora, de outra escola, por um professor, por um id que não existe, nem por quem tem vínculo `pendente` ou `contestado`. Os testes em `atencao-isolamento.int.test.ts` provam esses casos, e as mutações registradas na tarefa os derrubam.
- **Disciplina (RF5):** só entra o que é das disciplinas da professora na turma. As tentativas e os lotes são lidos pelos ids das aplicações já filtradas.
- **Quem saiu da turma:** em `ficha.service.ts:76`, o transferido ou desativado recebe só `{ id, nome }`, sem número nenhum.
- **Respostas de recusa:** recusa e inexistência respondem igual, com o mesmo `NAO_ENCONTRADO`. Os ids malformados respondem como o inexistente (`atencao-isolamento.int.test.ts`, caso "o :id e o :alunoId malformados").
- **Formato da saída:** a resposta é montada campo a campo e conferida por `fichaDoAlunoResponseSchema`, que é um `z.strictObject` (`packages/shared/src/atividade/atencao.ts:94`). Sai com `Cache-Control: no-store` (`atencao.controller.ts:26`).

**Logs:** limpos. Não há logger em `ficha.service.ts`, em `atencao.service.ts` nem em `atencao.repository.ts`.

**Auditoria:** a ausência está correta. Quem lê é a professora da própria turma, e a regra 20, item 10, não pede auditoria nesse caso (techspec §7). Coordenação e rede, que exigiriam auditoria, não alcançam a rota.

**Envio externo:** nenhum. A ficha não alimenta prompt, memória do Tutor nem indicador de professor. O teste em `atencao.int.test.ts:608-613`, que agora inclui `ficha.service.ts`, confirma que não há leitura de `sinal_tutor`, `mensagem_tutor` nem de saída da aba.

**Seed/fixture:** sintético. Os testes usam `apps/api/test/atividade.fixture.ts` e nomes de teste.

**Pergunta de fechamento:** sim, o código responde. A ficha não guarda nem envia nada novo. Os dados que ela lê (acerto, entrega, vínculo) já estão no arquivo do titular (techspec §7).

**Bloqueantes:** nenhum.

**Recomendações:**
1. `ficha.service.ts:108` lê as tentativas de todos os alunos da turma (`fatos.tentativas(ids)`) e só usa as do aluno pedido. Nada disso sai na resposta, porque o schema é estrito e a resposta é montada só para `alunoId`. Mesmo assim, filtrar pelo `alunoId` no repository segue o princípio de ler o mínimo, como já se faz em `acertos` e `lotesDoAluno`, e também alivia a consulta.
2. Garantir que a 12.3 registre no `docs/lgpd.md` o "calculado na leitura" e o "Saiu da turma", com o nome de quem saiu visível à professora da turma. A regra 20, item 1, pede que a tabela ande junto da tarefa, e essa pendência já atravessa várias tarefas.
3. Os tetos (`truncada`) ficaram para a 6.0. Até lá, uma turma com mais atividades ou habilidades que o `max` do schema faz o `parse` da `ficha.service.ts:124` falhar com erro genérico, em vez de cortar a lista. Isso não vaza dado, mas fica registrado para o `infra-guardian` e para a 6.0.

Arquivos auditados:
- `apps/api/src/atividade/atencao/ficha.service.ts`
- `apps/api/src/atividade/atencao/atencao.repository.ts`
- `apps/api/src/atividade/atencao/atencao.controller.ts`
- `apps/api/src/atividade/atencao/atencao.service.ts`
- `apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts`
- `packages/shared/src/atividade/atencao.ts`

## infra-guardian · 1ª rodada · APROVADO · 2026-12-05 00:53:11 · `tasks/prd-atencao-na-turma/5_task.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum (é uma leitura do professor, fora da sala e da prova; ver techspec §7c)
Rate limit: ok (a rota passa pelo `RateLimitGuard` global, que limita por usuário e por escola; o controller não tem exceção)
Fila e prioridade: ok (a tarefa não cria job)
Concorrência: protegida (a rota só lê, numa transação `repeatable read, read only`; a corrida tem teste com `lock table` e `esperarNaTrava` em `apps/api/src/atividade/atencao/ficha.int.test.ts:554`)
Índice e paginação: ok
- `vinculosDoAluno` usa o índice `vinculo_usuario_idx` (escola, ano, usuário, estado).
- `lotesDoAluno` usa `correcao_aluno_idx` (escola, aluno, id).
- `acertos` só ganhou um filtro por aluno na consulta que já existia.
- Os tetos de 200 atividades e 60 habilidades, com `truncada`, foram deixados de propósito para a 6.0.
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok (fora do caminho quente, nenhum alerta novo, e o `statement_timeout` de 2 s da API vale para estas consultas)
Bloqueantes: nenhum

Recomendações:
1. `apps/api/src/atividade/atencao/ficha.service.ts:108`: a ficha de um aluno lê as tentativas da turma inteira, e `comLimiteEfetivo` busca pulso, indisponibilidades e extensões para as tentativas abertas de todos os alunos. Por isso a ficha custa quase o mesmo que `/atencao`. Filtrar por `alunoId` antes de `comLimiteEfetivo` deixa só as tentativas dele, porque `motivosDosAlunos` e `entregas` só usam a chave desse aluno.
2. `apps/api/src/atividade/atencao/ficha.service.ts:124`: o schema já tem `.max(200)` em `entregas[]` e em `atividades[]`, e `.max(60)` em `porHabilidade[]`, mas a resposta ainda não é cortada. Uma turma acima desses tetos faz o `parse` falhar e devolve 500 ao professor. A 6.0 precisa entrar antes de a spec ir para a `develop`.
3. A techspec §12 ainda marca como não verificado que a ficha responde abaixo de 500 ms. Vale medir com o mesmo caso de 45 alunos e 40 atividades usado em `/atencao`, de preferência na 6.0, quando os tetos e as contestações entrarem.

## test-engineer · 3ª rodada · APROVADO · 2026-12-05 00:55:29 · `tasks/prd-atencao-na-turma/5_task.md`

VEREDITO: APROVADO

**Cenários exigidos:**
- **Caminho feliz:** a ficha por habilidade, atividade a atividade em ordem de data, com o título do original e a data da menor `aplicada_em` fora das segundas chamadas. Os motivos são os mesmos de `/atencao`.
- **Entregas:** só as aplicadas desde `desde`. Os três estados `enviou`, `aberta` e `nao_enviou`. A correção `aprovada`, `esperando_voce` ou nenhuma.
- **Bordas do domínio:**
  - aluno transferido no meio do bimestre, aluno desativado, vínculo encerrado com outro pendente
  - aluno que perdeu a avaliação (segunda chamada aberta com a original encerrada)
  - nota alterada depois de lançada (o recorrigido pendente)
  - professora com duas disciplinas na turma (RF5)
  - prova no papel
  - encerrada com o aluno ainda no tempo, com a correção ativa e com ela suspensa
  - limite efetivo com extensão
  - queda de rede no meio da prova (pulso parado há 10 min e há 2 min)
  - quem saiu e voltou à turma
  - turma sem aplicação
- **Permissão:** coordenação e aluno pela rota; coordenação, aluno e rede chamando o service direto; professora sem vínculo `confirmado` (encerrado, pendente, contestado, ou vínculo só em outra turma).
- **Isolamento:**
  - turma da escola B pelo token da A
  - `alunoId` de outra turma, de outra escola, de professor e inexistente
  - escola sem ano em curso
  - cada leitura nova do repository com os ids da B no contexto da A e com o ano trocado
  - ids malformados
- **Concorrência:** a aprovação gravada com a leitura parada no meio (§3). Clique duplo e job duplicado não se aplicam: a rota só lê.

**Cobertos:** todas as linhas da tabela "Testes que provam a regra" têm teste com o nome citado. Conferi cada item separado por ponto e vírgula, um a um:
- na linha 48, os dois testes de "encerrada com o aluno no tempo";
- na linha 58, pendente, contestado, sem vínculo e o aluno de outra turma;
- na linha 60, os três casos do RF5;
- nas linhas 65 e 66, a rota e o service direto, e cada tipo de `alunoId`.

O que mais vi:
- Os quatro achados dos "Casos a mais" estão nos testes.
- As 51 mutações casam com o `git diff`. Toda cláusula nova com condição tem bloco, e as três junções sem bloco têm o motivo escrito (chave primária e FK).
- O teste de corrida é concorrência de verdade: uma conexão de apoio segura `lock table tentativa_atividade`, o `esperarNaTrava` confirma que a leitura parou, e a aprovação é gravada por SQL. A mutação para `read committed` muda a resposta.
- Sem `.skip`, sem teste comentado e sem mock de coisa nossa. Não há IA nesta tarefa.
- Os prazos (pulso, limite base, extensão) são feitos no banco, e nenhum depende da folga da máquina. Pela lacuna de 30 s, os casos de 10 min e de 2 min não dependem de quanto tempo o teste leva.
- Rodei `npx vitest run --project integracao` em `ficha.int.test.ts` e `atencao-isolamento.int.test.ts`: os 2 arquivos e os 43 testes passaram.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **Filtro do aluno nos acertos.** A mutação `eq(correcao.alunoId, alunoId)` → `undefined` em `apps/api/src/atividade/atencao/atencao.repository.ts:148` só falha porque a linha do colega sobrescreve a da aluna no `Map` de `porHabilidade` (`apps/api/src/atividade/atencao/ficha.service.ts:28-29`). Isso depende de a linha do colega chegar por último dentro do código. O `orderBy` é só por `habilidade.codigo`. O plano de hoje no PG 18 (`GroupAggregate` pela chave código, aluno, atividade) e a ordem do `uuidv7()` deixam o vermelho estável, mas se o plano virar `HashAggregate` ele passa a depender do hash. Sugestão: uma asserção direta no repository, de preferência no caso "os lotes de um aluno" de `apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts:171`: `acertos(turma, disciplinas, alunoId)` devolve só linhas daquele aluno, com um colega que tem lote aprovado. Depois, apontar o bloco para esse teste.
2. **Ordem dos vínculos.** `vinculosDoAluno` não tem `orderBy`. Uma regressão que usasse `lido.desde` em vez de `naTurma.desde` (`ficha.service.ts:114`) no caso "quem saiu e voltou" passaria ou falharia conforme a ordem física das linhas. Vale um `orderBy`, ou um bloco de mutação para o `desde`.
3. **`atividadesAplicadasDesde`** (`packages/core/src/atividade/atencao.ts:83`) é exportada nova e não tem teste de unidade próprio. Hoje ela é provada pelos testes de `atividadesDevidas` e pelo caso de integração "só desde".
4. **Duas variantes da ficha que só a lista testa:**
   - `cenarios.md` linha 26: limite base vencido há 5 min com extensão de 10 dá `nao_enviou`;
   - `cenarios.md` linha 32: folha no papel não lançada dá `nao_enviou`.

   Na ficha, a derivação é a mesma do caso da segunda chamada aberta, então isso é cobertura extra.

## tenancy-guardian · 2ª rodada · APROVADO · 2026-12-05 01:49:53 · `tasks/prd-atencao-na-turma/5_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma nova nesta rodada. O diff da 2ª rodada não traz migration nem tabela. Seguem com `escolaId` e `anoLetivoId` as tabelas que o diff toca: `vinculo`, `correcao`, `entrega`, `atividade_aplicada`, `tentativa_atividade` e `extensao_de_tempo`.

Queries verificadas:
- `AtencaoRepository.vinculosDoAluno` (`apps/api/src/atividade/atencao/atencao.repository.ts:84-100`): só ganhou o `orderBy`. O escopo `requireEscolaId()` e `requireAnoEmCurso()` continua igual.
- `AtencaoRepository.lotesDoAluno` (`.../atencao.repository.ts:174-181`): ganhou o retorno antecipado quando a lista vem vazia. Quando há aplicações, o escopo do token não mudou.
- `AtencaoRepository.acertos` (`.../atencao.repository.ts:133-154`): o código não mudou nesta rodada. O teste novo prova o filtro por `alunoId`.
- `FichaService.read` (`apps/api/src/atividade/atencao/ficha.service.ts`): `atividadesPorData` passou a ser calculada uma vez só. É refatoração pura, sem leitura nova e sem parâmetro de escopo vindo do cliente.
- Nenhum endpoint mudou nesta rodada. Nenhum `escolaId` entra por corpo ou query string, e não aparece `@Unscoped()`.

Teste de isolamento: presente e efetivo.
- `apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts:55-86`: o caso novo de `acertos` confirma antes que o colega tem acerto em lote aprovado e depois exige que o recorte devolva só o aluno pedido. Sem a cláusula `eq(correcao.alunoId, alunoId)`, o conjunto incluiria o colega e o teste quebraria. Isso está registrado como bloco de mutação na `5_task.md`.
- A troca de `?? ''` por `alunoNovo` e de `'rede' as unknown` por `PAPEL_DE_REDE` deixa os casos de recusa (aluno da outra turma, aluno da escola B, rede) mais rígidos. Antes, um aluno que não viesse da fixture fazia o teste passar recusando um id vazio. Agora o teste falha dizendo por quê.

Correções exigidas na 1ª rodada: nenhuma.

Bloqueantes: nenhum.

Recomendações:
- Continua aberta a da 1ª rodada, já registrada no `TODO.md` para a 6.0: a ficha deve ler só as tentativas do aluno pedido antes de `comLimiteEfetivo`. Hoje ela lê as da turma inteira, mas nada dos colegas sai na resposta.
- `AtencaoRepository.extensoes` (`.../atencao.repository.ts:184-189`) não tem o retorno antecipado para lista vazia que `tentativas` e `lotesDoAluno` agora têm. Vale alinhar, para não depender de como o Drizzle trata `inArray` com lista vazia.

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-05 01:50:00 · `tasks/prd-atencao-na-turma/5_task.md`

VEREDITO: APROVADO

Esta é a 2ª rodada. Auditei só o diff desde a 1ª (`.processo/ordens/5_task-r2.diff`) e o que ele afeta. A 1ª rodada não exigiu correção, então não havia correção a conferir.

Campos pessoais tocados: nenhum campo novo. O diff só mexe na leitura do que já existia: o vínculo do aluno na turma, o nome que vem com ele, as tentativas, os lotes e os acertos.

Fora da tabela de dados do docs/lgpd.md: nada, porque o diff não traz migration nem coluna nova.

Autorização por objeto: ok.
- `FichaService.read` continua pedindo `turma_vinculada` e as disciplinas da professora, e sem elas responde `NAO_ENCONTRADO`.
- `vinculosDoAluno` agora devolve os vínculos do mais antigo para o mais novo (`atencao.repository.ts:99`). O `[lido]` passa a ser o vínculo mais antigo, mas a pessoa é a mesma. O `desde` continua saindo do vínculo `confirmado` ativo (`ficha.service.ts:115`), e um bloco de mutação novo prova isso.
- Os testes de isolamento ganharam uma constante `PAPEL_DE_REDE` (`apps/api/test/escola-assistente.fixture.ts:127`), e a recusa da rede continua provada para a lista e para a ficha.
- O recorte de um aluno só em `acertos` tem agora teste efetivo (`atencao-isolamento.int.test.ts:194-197`): sem o aluno pedido aparecem os dois, com ele só o dele. A mutação que tira o filtro faz o teste falhar.

Logs: limpos. O diff não acrescenta log. O registro de consultas em `atencao-isolamento.int.test.ts:199` existe só no teste, guarda as consultas numa lista em memória e não imprime nada.

Auditoria: presente onde a regra exige, e esta tarefa não traz nenhuma dessas ações. A ficha é lida só pelo professor da própria turma, e a regra 20, item 10, não pede auditoria para essa leitura.

Envio externo: nenhum.

Seed/fixture: sintético. Os nomes novos são "Aluno Sintético No Tempo Estendido", "Aluno Sintético Sem Folha" e "Aluna Sintética Da Outra Turma".

Pergunta de fechamento: a ficha não grava nada e não envia nada para fora, então o diff não muda o que o sistema guarda sobre um aluno nem para onde isso já foi. A resposta continua a mesma da 1ª rodada.

Bloqueantes: nenhum.

Recomendações:
- A ficha ainda lê as tentativas da turma inteira antes de calcular o limite efetivo, embora nenhuma tentativa de colega saia na resposta. A mudança já está registrada no `TODO.md` para a tarefa 6.0, com a linha da Tech Spec §4 junto, e eu mantenho a recomendação.
- `PAPEL_DE_REDE` força um tipo para um papel que não existe como papel de usuário. Isso é aceitável em fixture de teste, mas a constante não deve ser importada por código fora de `apps/api/test/`.

Arquivos relevantes:
- apps/api/src/atividade/atencao/ficha.service.ts
- apps/api/src/atividade/atencao/atencao.repository.ts
- apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts
- apps/api/test/escola-assistente.fixture.ts

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-05 01:50:01 · `tasks/prd-atencao-na-turma/5_task.md`

VEREDITO: APROVADO

Esta foi a 2ª rodada. Auditei só o diff em `.processo/ordens/5_task-r2.diff` e o que ele afeta. A 1ª rodada não tinha deixado nenhuma correção a fazer.

O diff traz quatro tipos de mudança:
- **Refatoração em `ficha.service.ts`**: `atividadesPorData` agora é calculada uma vez e passada a `entregasDoAluno`. O resultado não muda.
- **Ajustes no repository**: `vinculosDoAluno` passa a devolver os vínculos em ordem estável (`criadoEm`, `id`), e `lotesDoAluno` não consulta o banco quando a lista de aplicações vem vazia.
- **Testes novos ou mais fortes**: o recorte de `acertos` pelo aluno, a folha de papel não lançada aparecendo como `nao_enviou`, e a extensão com o tempo ainda correndo seguindo `nao_enviou`. Entrou também a constante `PAPEL_DE_REDE` na fixture.
- **Documentação**: a tabela de testes, os blocos de mutação, as recomendações e o `TODO.md`.

A leitura da ficha continua dentro de uma transação `read only` (`apps/api/src/atividade/atencao/ficha.service.ts:121`). Não há escrita, nenhum campo de nota e nada de IA.

Caminhos de escrita em Nota: nenhum no diff. A ficha só lê, e `correcao` diz apenas em que estado está o lote (`aprovada` ou `esperando_voce`), sem valor de nota. Todos com autor humano? sim, porque não há escrita.

Decisão autônoma sobre aluno: ausente. `saiuDaTurma` e `nao_enviou` são fatos tirados do vínculo e da entrega, e não decidem aprovação, reprovação nem encaminhamento.

Aprovação registrada: ok. Não há saída de IA nova, e `aprovada` continua vindo só de lote que a professora aprovou.

Supervisão do tutor: ok. O tutor não está no diff, e o sinal `travou` e as saídas da aba continuam fora dos motivos (o caso de teste da 1ª rodada não mudou).

Autonomia declarada e visível: sim, sem mudança nesta rodada. Nenhum agente foi tocado.

Os itens 7, 8 e 9 também seguem atendidos:
- Supervisão sem vigilância: o diff não infere emoção nem mede navegação.
- D55: nada sobre discursiva ou redação.
- D45 e D64: nenhuma métrica de professor.

Bloqueantes: nenhum.

Recomendações: nenhuma nova. As da 1ª rodada estão registradas na tarefa (`tasks/prd-atencao-na-turma/5_task.md:552-554`), com destino nas tarefas 6.0 e 10.0, ou recusada com motivo.

## infra-guardian · 2ª rodada · APROVADO · 2026-12-05 01:50:01 · `tasks/prd-atencao-na-turma/5_task.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum
Rate limit: ok
Fila e prioridade: ok
Concorrência: protegida
Índice e paginação: ok
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok
Bloqueantes: nenhum
Recomendações:
- A ficha ainda lê as tentativas da turma inteira (com extensões e pulso) antes de `comLimiteEfetivo`, em `apps/api/src/atividade/atencao/ficha.service.ts`. A medição abaixo de 500 ms (45 alunos, 40 atividades) também falta. As duas já estão no `TODO.md` para a 6.0 e continuam valendo. Não faça os tetos da 6.0 antes delas.

Este diff não traz nada de novo para o modelo de carga:
- O `orderBy(criadoEm, id)` em `vinculosDoAluno` filtra por escola, ano letivo, turma e pessoa. Isso devolve poucas linhas, cobertas por `vinculo_turma_idx` ou `vinculo_usuario_idx`.
- O retorno antecipado de `lotesDoAluno` para lista vazia corta uma consulta inútil, e há um teste que prova isso.
- A ficha agora calcula `atividadesPorData` uma vez só.
- O resto são testes: o recorte de `acertos` por aluno, a folha não lançada no papel e a extensão com o tempo ainda correndo. Nenhum deles chama provedor pago.

Não entrou migration nem rota nova.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-05 01:50:12 · `tasks/prd-atencao-na-turma/5_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum

Esta rodada conferiu só o diff desde a 1ª rodada, que foi aprovada sem correções exigidas.

O que conferi no diff:
- **Ordem dos vínculos:** `vinculosDoAluno` agora devolve os vínculos do mais antigo para o mais novo (`orderBy` por `criadoEm` e `id`, em `apps/api/src/atividade/atencao/atencao.repository.ts:99`). Isso fixa qual vínculo vira o `lido` em `apps/api/src/atividade/atencao/ficha.service.ts`. Sem a ordem, a escolha dependia do banco. A mutação nova (`lido.desde` no lugar de `naTurma.desde`) cai no caso "quem saiu e voltou à turma", porque o `lido` passa a ser o vínculo encerrado e antigo.
- **Lista de aplicações vazia:** `lotesDoAluno` não consulta o banco quando não recebe nenhuma aplicação. O teste prova isso contando as consultas feitas, e a mutação correspondente cai nele.
- **Mutação que antes não caía em teste nenhum:** o filtro `eq(correcao.alunoId, alunoId)` em `acertos` agora tem teste próprio. O teste primeiro mostra que o colega tem acerto em lote aprovado e depois confirma que, com o aluno pedido, ele fica de fora.
- **Casos novos no `ficha.int.test.ts`:** a folha não lançada na prova no papel dá `nao_enviou`, e a extensão que ainda não venceu (base há 5 min mais 10 min) também dá `nao_enviou`, pela original encerrada. Os dois batem com a tabela de cenários do `5_task.md`.
- **Fixture:** a constante `PAPEL_DE_REDE` substitui o cast repetido nos testes, e o helper `alunoNovo` tira o `?? ''` que podia esconder falha da fixture.
- **Recomendações da 1ª rodada:** cada uma tem destino. As que ficam para depois estão no `TODO.md`, com dono e tarefa.

Recomendações:
- O helper `alunoNovo` está no `atencao-isolamento.int.test.ts`, e o `ficha.int.test.ts` ainda desestrutura `turma.alunos as [TestSessao, ...]`. Os dois arquivos poderiam usar o mesmo jeito de criar o aluno de teste. Não é urgente.
- Na mesma rodada que move `comLimiteEfetivo` para o módulo próprio (item já no `TODO.md`), vale juntar o caso de passar `[]` para `tentativas` ao novo comportamento de `lotesDoAluno` quando não há aplicação.

## test-engineer · 4ª rodada · APROVADO · 2026-12-05 01:51:12 · `tasks/prd-atencao-na-turma/5_task.md`

VEREDITO: APROVADO

Cenários exigidos: nesta rodada audito só o diff desde a minha 3ª rodada aprovada (`.processo/ordens/5_task-r2.diff`). A rodada anterior não pediu nenhuma correção.

- **Saída cedo de `lotesDoAluno`:** quando não há aplicação nenhuma, não pode haver consulta ao banco.
- **`acertos` com o aluno pedido:** devolve só os acertos desse aluno. O bloco de mutação foi movido para um teste que realmente chega a essa cláusula.
- **Ficha, linha do papel:** a folha não lançada aparece como `nao_enviou`.
- **Ficha, linha do limite efetivo:** limite base vencido há 5 min, com extensão de 10 min ainda correndo, segue `nao_enviou`.
- **Na ficha, o `desde` vem do vínculo atual (`naTurma`), e não do primeiro vínculo lido (`lido`).**
- **Ordem de `vinculosDoAluno`:** do vínculo mais antigo para o mais novo.

Cobertos: rodei `npx vitest run` nos dois arquivos de teste. Passaram 44 de 44.

- **Saída cedo de `lotesDoAluno`:** o caso "no repository, os lotes de um aluno são os dele…" em `apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts` grava as consultas pelo logger do drizzle. Ele confere primeiro que uma chamada normal gera uma consulta, e depois que a chamada com lista vazia não gera nenhuma. Se a guarda sair, o drizzle faz a consulta com `inArray` vazio e o teste falha em `expect(consultas).toHaveLength(1)`, como o bloco diz.
- **`acertos` com o aluno pedido:** o lote `comColega` agora é aprovado, então o colega também tem acerto em lote aprovado. O teste confere que, sem filtro, saem os dois alunos, e com o filtro, sai só o aluno pedido. Se a cláusula `eq(correcao.alunoId, alunoId)` sair, o colega aparece no resultado, e as asserções anteriores do caso não dependem dela. O bloco aponta para o expect certo.
- **Ficha, linha do papel:** coberta pelo caso "prova no papel… a folha não lançada é nao_enviou". A aplicação é encerrada antes da leitura, então para o aluno sem folha a atividade já é devida, e `nao_enviou` é o resultado correto, não `aberta`.
- **Ficha, linha do limite efetivo:** coberta pelo caso "o limite base vencido há 5 min e a extensão do aluno de 10". Sem a extensão em `comLimiteEfetivo`, o pulso está fresco e o limite base já venceu, então o resultado seria `enviou` e o teste ficaria vermelho. Esse caso complementa o de 20 min. O prazo de 5 min no futuro é largo para um teste que dura segundos.
- **O `desde` do vínculo atual:** novo bloco de mutação (`naTurma.desde` trocado por `lido.desde`) contra o caso "quem saiu e voltou à turma", que monta um vínculo encerrado antigo e um confirmado novo.
- **Refatoração de `atividadesPorData`:** o cálculo foi apenas trazido para uma variável e reaproveitado. Não há cláusula nova.
- **`PAPEL_DE_REDE` e o helper `alunoNovo`:** tiram o `?? ''` que antes podia deixar o caso seguir com um id vazio. Com `alunoNovo`, se a fixture não devolver o aluno, o caso falha dizendo por quê. É uma melhora.
- **Tabela de testes do documento:** as duas linhas alteradas citam os casos pelo nome, e os dois casos existem.

Bloqueantes: nenhum.

Recomendações:
1. **`orderBy` sem bloco nem motivo.** Em `apps/api/src/atividade/atencao/atencao.repository.ts:99` entrou `.orderBy(asc(vinculo.criadoEm), asc(vinculo.id))`. Ele não tem bloco de mutação nem aparece em "Sem bloco" com motivo. O `--faltando` não o acusa porque não é condição. Tirar o `orderBy` não muda nada que o usuário vê, já que `lido` só fornece id e nome, que são os mesmos em todos os vínculos da pessoa. Mas o bloco novo `lido.desde` só falha com segurança por causa dele, e a docstring promete essa ordem. Sugestão: provar a ordem no caso do repository, com um aluno que saiu e voltou, ou escrever em "Sem bloco" por que ela não tem bloco.
2. **Conversões forçadas de tipo nos testes.** Em `atencao-isolamento.int.test.ts` há `as unknown as Database`, e em `escola-assistente.fixture.ts` (`PAPEL_DE_REDE`) há `as unknown as PapelDeUsuario`. Ambas têm justificativa, e a de rede tem comentário. Mesmo assim, vale um tipo de teste próprio para o banco com logger, em vez de conversão dupla, para manter o espírito da regra 40, item 5.
3. **Contar consultas pelo logger.** Para provar a saída cedo, isso funciona, mas prende o teste à implementação. Se `lotesDoAluno` passar a usar a transação do contexto, o logger do banco à parte deixa de ver a consulta. Hoje a primeira asserção (uma consulta numa chamada normal) protege contra isso, e vale manter essa asserção se alguém mexer no caso.
