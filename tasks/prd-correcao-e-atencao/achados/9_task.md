# Achados das revisões — `tasks/prd-correcao-e-atencao/9_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-02 02:39:45 · `tasks/prd-correcao-e-atencao/9_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nova nem migration. As tabelas que a tarefa lê já têm escopo de escola e de ano: `gabarito_corrigido` (com `escola_id` e `ano_letivo_id`, id UUID), `usuario` (por escola, com `usuario_escola_id_unico`), `artefato` e `atividade_aplicada`.

Queries verificadas:
- `apps/api/src/artefato/artefato.repository.ts:188-195` (`correcoesDoGabarito`): escola e ano vêm do contexto (`requireEscolaId()` e `requireAnoEmCurso()`), não de parâmetro. O nome de quem corrigiu só sai se a pessoa for da mesma escola da correção (`usuario.escolaId = gabaritoCorrigido.escolaId`), e a saída expõe só o nome, nunca o id. Os três lugares que chamam o método recebem o artefato já filtrado por escola e ano pelo `porId`/`porIdTravado`: `artefato.service.ts:747` (o `read`), `artefato.service.ts:777` (o `pdf`) e `adaptacao.command.ts:577/589` (`preparar` e `concluir`).
- `packages/core/src/atividade/gabarito.repository.ts:31-39` (`registrosDaAplicacao`): a única mudança é a coluna `corrigidoEm` no select. O escopo de escola e ano continua o mesmo, e o aluno recebe só a data, sem o autor.
- Nenhum endpoint novo e nenhum `escolaId` aceito do corpo ou da query. O `GET /v1/artefatos/:id` e o PDF continuam passando pelo `porId`, então id de outra escola e id inexistente respondem o mesmo `NAO_ENCONTRADO`.
- Nada de `@Unscoped()` nem da camada de rede foi tocado.

Teste de isolamento: presente e efetivo. Os casos estão em `apps/api/src/atividade/correcao/explicacao.int.test.ts`:
- Linhas 306-324: a professora da A pede o artefato da B e recebe 404 `NAO_ENCONTRADO`, sem o nome da professora da B na resposta. As correções da B não aparecem no artefato da A.
- Linhas 326-339: removi mentalmente cada cláusula e o teste quebra em todas. Sem `escolaId`, a linha 337 quebra. Sem `anoLetivoId`, a 338. Sem `artefatoId`, a 336.
- Linhas 261-280: sem a cláusula de escola na junção com `usuario`, o nome da professora de outra escola apareceria, e o teste quebra.

Bloqueantes: nenhum.

Recomendações:
- `apps/api/src/artefato/artefato.repository.ts:188`: o método só é seguro se for chamado depois do `porId`, e hoje isso está garantido só pelo comentário e pela disciplina de quem chama, como já acontece em `fontesDosMateriais`. O escopo de escola e ano impede vazamento entre escolas, mas a checagem de turma e disciplina do professor depende de quem chama. Vale avaliar receber o `ArtefatoLido` em vez do id solto, para que essa ordem fique garantida pela assinatura.

## pedagogia-reviewer · 1ª rodada · APROVADO · 2026-12-02 02:39:51 · `tasks/prd-correcao-e-atencao/9_task.md`

VEREDITO: APROVADO

Amostras avaliadas: 7. São os fluxos do aluno (resultado com e sem questão corrigida), da professora (artefato com marca), do PDF, da adaptação (modelo e conferência), do contrato `meu-diagnostico`, do isolamento do artefato e da frase de data. Li o diff e os testes citados. Não rodei a suíte.

Problemas por categoria:
- Nível e linguagem: sem achado. Os textos novos são curtos e na linguagem da escola: "Gabarito anterior", "Gabarito corrigido de B para D por X em 01/12/2026" e "O gabarito desta questão foi corrigido por um professor da escola em 01/12/2026."
- Gabarito: correto. O aluno lê o gabarito do lote, o PDF e a visualização usam o efetivo, e a adaptação nasce e é conferida contra o efetivo.
- Tom: a frase ao aluno é neutra e não nomeia quem corrigiu. A professora vê o nome, e `docs/lgpd.md` foi atualizado para isso.
- Explicação ao lado de gabarito contraditório: não sobrou nenhum caso.
  - Aluno: `minha-atividade.service.ts` omite a `explicacao` quando o gabarito do lote difere do do artefato. A citação (D6) fica e a data só conta até a aprovação.
  - PDF: não traz explicação nenhuma, e `pdf-do-artefato.ts` diz a letra efetiva.
  - Professora: a explicação continua visível, mas marcada "(escrita para o gabarito anterior)", e a frase da correção vem antes dela.
- Regra 70, itens 3 e 6: nada novo chega ao aluno sem o lote aprovado. O recorrigido pendente não muda nada para ele.

Exemplos concretos do que saiu errado:
- Encadeamento de correções, na visualização da professora. Se o gabarito foi B (modelo) → D → C, o texto riscado "Gabarito anterior" é o B (`questao.gabarito`). A frase da última correção diz "de D para C" (`ConteudoDoArtefato.tsx`, `FraseDoGabaritoCorrigido`). Dois "anteriores" diferentes aparecem na mesma questão. O teste cobre B → D e o retorno B → D → B, mas não B → D → C (`ConteudoDoArtefato.test.tsx:81`). A professora pode estranhar, mas não é gabarito errado nem resposta entregue.

Ajuste sugerido no prompt ou na recuperação de contexto: nenhum. O fluxo não usa prompt novo. O modelo da adaptação só recebe o gabarito efetivo, que vem do repository no escopo da escola.

Bloqueantes: nenhum.

Recomendações:
1. Em `ConteudoDoArtefato.tsx`, no caso de correções encadeadas, diga na frase "de <gabarito do modelo> para <efetivo>". Outra opção é citar o histórico completo. Adicione um teste B → D → C.
2. Na tela do aluno, a frase "foi corrigido por um professor da escola" não diz se a nota dele mudou. Vale avaliar, com a pedagogia, uma linha curta como "Sua pontuação já considera a correção". Não bloqueia: o `acertos` já vem do gabarito do lote.

Arquivos principais:
- apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
- apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.tsx
- apps/web/src/areas/aluno/atividades.ts
- apps/api/src/artefato/pdf-do-artefato.ts

## frontend-reviewer · 1ª rodada · APROVADO · 2026-12-02 02:40:07 · `tasks/prd-correcao-e-atencao/9_task.md`

VEREDITO: APROVADO

Tela vista: sim (7 fotos lidas, da escola cheia; a escola vazia não tem artefato nem atividade aplicada). As fotos mostram só o estado sem correção. O estado novo da tarefa, com a marca, a alternativa anterior riscada, a explicação marcada e a frase ao aluno, foi julgado pelo código. Rodei os testes de componente e os 97 passaram.

Estados: ok. Esta tarefa não mexe em carregando nem em erro. O estado vazio não se aplica, e o com dado cobre os dois casos, a questão corrigida e a intacta.

Acessibilidade: ok. O gabarito é dito em ícone e texto ("Gabarito"). O anterior é dito em texto ("Gabarito anterior") e também riscado, então a cor e o traço não são o único sinal. A explicação marcada diz "(escrita para o gabarito anterior)" em texto. Não entram controles novos, nem alvo de toque, nem foco, nem dependência de hover.

Chromebook fraco: sem impacto. O código não traz lista nova, imagem nem upload. A leitura das correções é uma consulta por artefato, e a questão virou componente próprio.

Celular: ok nas fotos de 360 px das duas telas. Não há rolagem horizontal, o texto não corta nem sobrepõe, e a ação principal tem 44 px ou mais. A marca nova usa `min-w-0`, `break-words` e `shrink-0`, e a frase "Gabarito corrigido…" quebra linha. A página do aluno rola 829 px a 1366 × 768. O `prd.md` não traz RF que diga que a tela cabe, e essa altura não vem desta tarefa. Não bloqueia.

Ação oficial protegida: sim. A tarefa não cria ação oficial. O aluno lê só o lote aprovado, e a explicação escrita para o gabarito anterior não chega a ele. A frase ao aluno não diz quem corrigiu. O nome de quem corrigiu só aparece para o professor.

Bloqueantes: nenhum.

Recomendações:
- `apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.tsx:78` e `:117`. O "Gabarito anterior" riscado é sempre o do modelo (`questao.gabarito`). A frase "corrigido de X para Y" usa a última correção, em que X é o gabarito anterior daquela correção. Com duas correções na mesma questão (B para D, depois D para C), a alternativa marcada como anterior é B e a frase diz "de D para C". Vale ter um teste desse caso e decidir se a frase diz "de B" ou se o rótulo passa a "Gabarito do modelo".
- A foto da professora a 1366 mostra a Folha cortada na quarta alternativa, com o "Explicação…" sob o corte. Isso vem do recorte da vitrine e do que já existia, não da tarefa.
- Seria bom a vitrine ter um artefato com gabarito corrigido, para a próxima rodada ver o estado novo em foto, nos dois tamanhos.
- A lacuna da explicação herdada pela adaptação criada depois da correção está registrada no `TODO.md`, com dono. Concordo que fique fora desta tarefa.

## llm-integrator · 1ª rodada · APROVADO · 2026-12-02 02:40:16 · `tasks/prd-correcao-e-atencao/9_task.md`

VEREDITO: APROVADO

Perfis usados: nenhum novo. A tarefa não adiciona chamada de modelo. A única tarefa de IA que ela toca é `adaptar_atividade`, que continua no perfil `padrao`, declarado em `packages/core/src/ia/tasks/adaptar-atividade.ts`.

Custo estimado por professor/mês: R$ 0 a mais. Nenhuma chamada nova, e o número de adaptações por professor não muda. A entrada da adaptação passa a levar o gabarito efetivo no lugar do gabarito do modelo, com o mesmo tamanho e o mesmo teto de tokens de entrada (22900). A leitura extra de `correcoesDoGabarito` é uma consulta por artefato, pelo índice de escola e artefato, sem custo de modelo.

Prompt versionado: sim. O prompt `PROMPT_ADAPTAR_ATIVIDADE` não foi alterado.

Validação de schema: sim.
- A saída do modelo passa por `conteudoDeAtividadeSchema` e por `conferir` na tarefa, que agora compara com o gabarito efetivo, porque a entrada já o traz.
- No `concluir`, `exigirAdaptacaoFiel` relê o efetivo com o artefato travado. O caminho de erro é `IA_SAIDA_INVALIDA`, sem versão e sem entrega.
- `artefatoResponseSchema` já tinha `gabaritoEfetivo` e `correcoesDoGabarito`. Os contratos vêm de tarefa anterior e o diff de `packages/shared` está vazio.

Aprovação humana no caminho: sim. A versão adaptada continua nascendo com a entrega `pendente`, na mesma transação. Nada nesta tarefa grava nota nem decide sobre aluno. O aluno só lê o lote aprovado, e o recorrigido pendente não muda nada para ele.

Bloqueantes: nenhum.

Verifiquei estes pontos de IA e de teste:
- Nenhum SDK de provedor foi tocado.
- Os testes novos de adaptação (`artefato.int.test.ts` e `conferencia.test.ts`) usam `comProvedor`, ou seja, um adaptador falso. Nenhum chama provedor pago.
- O caso da correção que chega durante a geração está provado: o adaptador falso grava a correção dentro da chamada, entre o `preparar` e o `concluir`. O resultado esperado é `falhou` com `IA_SAIDA_INVALIDA`, sem artefato nem entrega novos.
- A execução continua em fila, com idempotência pela `chaveEnvio`. Não há laço nem passo novo de agente.
- Não há log novo e não há dado de aluno na entrada do modelo. O nome de quem corrigiu só aparece em `GET /v1/artefatos/:id`, depois do `porId` no alcance do professor. A leitura é escopada por escola, ano e artefato, e a junção do `usuario` é feita pela escola.

Recomendações:
1. `apps/api/src/artefato/conferencia.ts:50` (`atividadeNoGabaritoEfetivo`): hoje o modelo recebe o gabarito novo junto da `explicacao` escrita para o gabarito anterior. É o buraco já registrado no `TODO.md` (dono: Arquiteto, antes do piloto).
   - Efeito: a versão adaptada pedida depois da correção herda essa explicação sem marca. No `meu-diagnostico`, `corrigida` fica falso e o aluno a lê ao lado do gabarito novo. A professora a vê ao aprovar, e a aprovação é humana, por isso não bloqueia.
   - Correção barata: tirar a `explicacao` das questões corrigidas da entrada do modelo. O campo é opcional no schema, e a tela do aluno já cobre a ausência com a frase do gabarito corrigido.
   - O que falta decidir: se a adaptação descarta ou marca a explicação. Enquanto não decidir, o RF2 não cobre a versão adaptada criada depois da correção.
2. Quando o modelo devolve o gabarito antigo, a conferência recusa e a professora precisa pedir a adaptação de novo. O `conferir` da tarefa já faz o modelo tentar de novo se errar contra a entrada, então o caso só aparece na correção durante a geração. Fica registrado como comportamento aceito, em `techspec.md` §5.7 e em `cenarios.md`. Se o piloto mostrar a janela frequente, avalie repetir a execução em vez de falhar.
3. O relatório da tarefa não traz a estimativa de custo em linha própria. Como não há chamada nova, bastava uma frase dizendo isso, como a que está acima.

Arquivos relevantes (todos em ``):
- `apps/api/src/artefato/adaptacao.command.ts`
- `apps/api/src/artefato/conferencia.ts`
- `apps/api/src/artefato/artefato.service.ts`
- `apps/api/src/artefato/artefato.repository.ts`
- `packages/core/src/ia/tasks/adaptar-atividade.ts`
- `TODO.md`

## infra-guardian · 1ª rodada · APROVADO · 2026-12-02 02:40:17 · `tasks/prd-correcao-e-atencao/9_task.md`

VEREDITO: APROVADO
Caminho quente tocado: prova (`meu-diagnostico`, a leitura do resultado pelo aluno) e IA (a adaptação, que continua na fila de execução)
Rate limit: ok (nenhuma rota nova; as rotas tocadas mantêm os limites que já tinham)
Fila e prioridade: ok (a adaptação continua no `ExecucaoCommand`, com `preparar` e `concluir`; nada de lote entrou em fila interativa)
Concorrência: protegida (o `concluir` relê as correções com o artefato travado por `porIdTravado`. O teste `artefato.int.test.ts › o gabarito corrigido **enquanto o modelo gera**…` força a ordem com o adaptador falso e prova que nem a versão nem a entrega nascem)
Índice e paginação: ok (as duas consultas novas filtram por escola e artefato, e o índice `gabarito_corrigido_questao_idx (escola_id, artefato_id, questao, id)` atende a ambas. A tabela cresce por correção de professor, não por aluno)
Degradação de IA: ok (o caminho do gateway não mudou; muda só o conteúdo que vai ao modelo)
Migration: não se aplica
Métrica e alerta: ok (nenhum endpoint, job ou alerta novo; as rotas tocadas já são medidas pela métrica HTTP que existe)
Bloqueantes: nenhum
Recomendações:
- `apps/api/src/artefato/artefato.repository.ts:170` (`correcoesDoGabarito`): a consulta não tem `.limit`, mas o `artefatoResponseSchema.correcoesDoGabarito` tem teto (`MAXIMO_DE_QUESTOES_POR_ATIVIDADE * MAXIMO_DE_VERSOES_NO_ARTEFATO`, 1000). Se um artefato passar desse número de correções, o `GET /v1/artefatos/:id` cai com erro no parse. Há dois jeitos de resolver: pôr `.limit` igual ao teto na consulta, ou limitar quantas correções a gravação aceita por questão quando a 5.0 criar o caminho de escrita. Registrar para a 5.0.
- `apps/api/src/atividade/minha-atividade/minha-atividade.service.ts:377`: o `registrosDaAplicacao` roda em sequência, antes das leituras de respostas e anuladas. Juntá-lo a elas num `Promise.all` tira uma ida ao banco da latência do aluno. É ganho pequeno e não bloqueia.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-02 02:40:35 · `tasks/prd-correcao-e-atencao/9_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: esta tarefa não cria nem altera nenhum. O diff só lê: `meu-diagnostico`, `GET /v1/artefatos/:id`, o PDF e a entrada e a conferência da adaptação. Os lotes e a aprovação deles vêm das tarefas 4.0 e 5.0 e não mudaram. Todos com autor humano? sim, nada novo a conferir.

Decisão autônoma sobre aluno: ausente.

Aprovação registrada: ok.
- O aluno só lê o lote aprovado. Com o lote recorrigido ainda pendente, nada muda para ele, e há teste que prova isso: `explicacao.int.test.ts › com o recorrigido ainda pendente nada muda…`, que exige `depois` igual a `antes`.
- A versão adaptada continua nascendo como entrega pendente junto do artefato (`adaptacao.command.ts:56-57`, sem mudança).
- Se o gabarito é corrigido enquanto o modelo gera a adaptação, a conferência recusa com `IA_SAIDA_INVALIDA` e não nasce versão nem entrega (`artefato.int.test.ts`, caso "enquanto o modelo gera").
- A exceção D47 do tutor não aparece fora dele.

Supervisão do tutor: ok. O diff não toca o tutor.

Autonomia declarada e visível: sim, sem mudança. O resultado da atividade do aluno segue com `AgentSignature` e `ApprovalLine` (`Atividade.tsx:333-334`). A frase nova, "O gabarito desta questão foi corrigido por um professor da escola em …", atribui a correção a uma pessoa, não à IA, e não diz o nome.

Auditoria ("o que a IA gerou, quem aprovou, quando"): a resposta melhora. `correcoesDoGabarito` diz quem corrigiu e quando, e só a professora que alcança o artefato vê isso (`RequirePermissao('artefato','ler')`, só para professor). O aluno nunca recebe o nome (`registrosDaAplicacao` não seleciona `usuario`).

Supervisão não é vigilância e medir o professor não é vigiar: nada novo. A coordenação não lê o artefato, e o nome de quem corrigiu é autoria de um ato, não métrica nem ranking.

D46/D55: não se aplica. Tudo aqui é objetiva, e não há campo nem tela que sugira nota em discursiva ou redação.

Bloqueantes: nenhum.

Recomendações:
1. **Versão adaptada pedida depois da correção: a explicação antiga chega ao aluno sem aviso.** O gabarito dela já nasce no efetivo, então em `ConteudoDoArtefato.tsx` (`QuestaoDaAtividade`) a questão tem `corrigida === false`. Em `minha-atividade.service.ts:396`, `gabarito !== doArtefato[indice]` também dá falso. Resultado: a professora aprova a versão vendo o gabarito C ao lado de uma explicação escrita para B, sem nenhuma marca, e o aluno recebe a mesma coisa. A aprovação humana existe, então a regra 70 item 3 está cumprida e por isso não bloqueia. Mas a professora aprova sem saber da contradição. O caso está no `TODO.md` com dono (Arquiteto, antes do piloto). A sugestão é que a correção marque a explicação na tela de aprovação da versão adaptada com o mesmo "(escrita para o gabarito anterior)", olhando as `correcoesDoGabarito` do original, ou que a descarte.
2. **Frase da correção pode não bater com a alternativa riscada.** Em `ConteudoDoArtefato.tsx`, `FraseDoGabaritoCorrigido` usa o `anterior` da última correção. Numa sequência B → C → D, a frase diz "de C para D", mas a alternativa riscada e a explicação marcada como "escrita para o gabarito anterior" se referem a B. Vale dizer a letra para a qual a explicação foi escrita (`questao.gabarito`), ou mostrar a sequência inteira.
3. **Falta provar no teste que o nome de quem corrigiu não chega ao aluno.** Hoje isso é garantido pela estrutura, não por teste. Em `explicacao.int.test.ts`, no caso "reaprovado", cabe um `expect(JSON.stringify(depois)).not.toContain(NOME_DA_PROFESSORA_DE_TESTE)` restrito às questões, já que `aprovadoPor` traz o nome da mesma professora de propósito.

Arquivos relevantes:
- apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
- apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.tsx
- apps/api/src/artefato/adaptacao.command.ts
- apps/api/src/atividade/correcao/explicacao.int.test.ts
- TODO.md

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-02 02:40:35 · `tasks/prd-correcao-e-atencao/9_task.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum campo novo no banco. A API passa a mostrar dois dados que já existiam:
- O nome de quem corrigiu o gabarito e a data. Vem de `gabarito_corrigido.corrigido_por` com `usuario.nome` e sai em `GET /v1/artefatos/:id`, no campo `correcoesDoGabarito`. É dado do professor como autor do ato.
- A data da correção ao aluno, no campo `gabaritoCorrigidoEm` do `meu-diagnostico`. Não diz quem corrigiu.

Fora da tabela de dados do docs/lgpd.md: nada. A linha "Gabarito corrigido pelo professor" (`docs/lgpd.md:101`) foi atualizada na mesma tarefa. Ela diz quem vê o nome (a professora que alcança o artefato) e que o aluno nunca vê o autor, só "um professor da escola" e a data.

Autorização por objeto: ok.
- `ArtefatoService.read` e `pdf` passam pelo `porId`, que exige escola e ano do contexto mais vínculo confirmado na turma e na disciplina do próprio artefato. Coordenação e aluno não acham nada.
- `correcoesDoGabarito` (`apps/api/src/artefato/artefato.repository.ts:170-177`) aplica escola e ano do contexto e só junta `usuario` da mesma escola. Só é chamada depois do `porId` ou do `porIdTravado`.
- `registrosDaAplicacao` no `meu-diagnostico` só roda depois de achar o diagnóstico do próprio aluno, com lote aprovado.
- Troquei o id mentalmente e o caso está provado em teste: a professora da A pede o artefato da B e recebe `NAO_ENCONTRADO`, igual ao inexistente, sem o nome da professora da B. Também há casos com o id da B, a escola trocada e o ano trocado, e com um `corrigido_por` que aponta para outra escola, que volta sem nome (`apps/api/src/atividade/correcao/explicacao.int.test.ts:261-327`).
- As saídas têm DTO explícito: `artefatoResponseSchema` e `correcaoDoGabaritoSchema` são `strict`, com `corrigidoPor` como `{ nome } | null` e sem id do autor. `questaoDoDiagnosticoSchema` também é `strict`.

Logs: limpos. O diff não acrescenta nenhum log.

Auditoria: presente onde a regra exige. A tarefa não cria leitura de dado de aluno por coordenação ou rede, nem exportação, alteração de nota ou alteração de permissão. A versão adaptada continua nascendo com entrega pendente, pelo mesmo caminho de antes (`createDaVersaoAdaptada`).

Envio externo: a adaptação manda ao modelo o conteúdo da atividade com o gabarito já corrigido. Não vai dado de aluno nem de professor. Segue pela porta `ExecucaoCommand` e fica registrado na execução, como antes. O provedor não mudou.

Seed/fixture: sintético ("Professora Sintética Helena Prado", "Professora da outra escola sintética", UUIDs aleatórios).

Pergunta de fechamento: o código responde. Nenhuma tabela nova. A correção do gabarito já está no arquivo do professor como ato dele, e o aluno não ganha dado novo guardado sobre ele. A data que ele lê é derivada do registro do gabarito.

Bloqueantes: nenhum.

Recomendações:
1. Os nomes de dois testes não batem com o que eles fazem.
   - O teste "a correção de quem saiu da escola vem sem nome" (`apps/api/src/atividade/correcao/explicacao.int.test.ts:244`) simula um autor **eliminado** (`corrigido_por` sem linha em `usuario`). Quem só foi desativado continua com a linha e o nome, e o nome continua aparecendo. Isso segue o padrão que já existe para `aprovadoPor` e `nomeDeQuemDecidiu`, e o `docs/lgpd.md` fala certo em "eliminado". O título do teste e o comentário do `ConteudoDoArtefato` ("o autor eliminado da escola") deveriam dizer "eliminado", para ninguém ler o teste como prova de que o desativado sai sem nome.
   - Alternativa: se o produto quiser esconder também o nome do desativado, isso vira decisão própria e vale para todos os "quem aprovou/quem corrigiu".
2. A explicação que a versão adaptada herda do original, quando a versão é pedida depois da correção, já está no `TODO.md` com dono. Não é questão de dado pessoal, mas convém o `conformidade-reviewer` confirmar que ela não chega ao aluno sem marca antes do piloto.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-02 02:41:52 · `tasks/prd-correcao-e-atencao/9_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok. As duas divergências estão registradas. A do PDF está na `techspec.md` §5.7 e no `cenarios.md` RF2. A explicação herdada pela versão adaptada está na `techspec.md` §5.7 e no `TODO.md`. O `cenarios.md` não descreve esse segundo caso, o que é coerente, porque a tarefa não implementa esse comportamento.
Portão local: carimbo válido (typecheck, lint, segredo, dependências, unidade, alvo)
Bloqueantes: nenhum

Recomendações:
1. **A versão adaptada pedida depois da correção leva ao aluno uma explicação que contradiz o gabarito.** A linha registrada no `TODO.md` cobre o caso. Por que pesa:
   - A `techspec.md` §7b diz que "a explicação da IA não fica ao lado de um gabarito que ela contradiz", e a §5.7 agora admite a exceção. A spec fica com duas frases que se contradizem.
   - O modelo recebe uma entrada contraditória (`adaptacao.command.ts:39`): o gabarito novo junto com a explicação escrita para o anterior.
   - A versão adaptada vai justamente ao aluno com adaptação registrada.

   A aprovação humana da versão (regra 70, item 3) segura o pior, por isso não reprovei. Mesmo assim, o prazo "antes do piloto" é frouxo: convém o Arquiteto decidir ainda nesta spec se a explicação dessas questões sai da entrada ou vem marcada. Até lá, a §7b devia ganhar a ressalva.
2. **A subtarefa 9.5 está marcada como feita sem o resultado do `grep` no documento.** Ela pede o `grep -rn '\.gabarito\b\|explicacao' apps packages` com cada ocorrência conferida no documento, e o `9_task.md` não lista nenhuma. Rodei a busca e nenhum leitor ficou sem o efetivo:
   - `correcao.service.ts`, `lote.ts` e `relatorio-da-correcao.ts` leem o lote.
   - `cadernos-em-pdf.ts` não tem gabarito nem explicação.
   - `Aprovar.tsx` mostra o gabarito do lote.

   Registrar o resultado na autoconferência.
3. **O `GET /v1/artefatos/:id` pode cair em 500 com muitas correções.** A consulta `ArtefatoRepository.correcoesDoGabarito` (`artefato.repository.ts:170-177`) não tem `limit`. O contrato limita `correcoesDoGabarito` a `MAXIMO_DE_QUESTOES_POR_ATIVIDADE * MAXIMO_DE_VERSOES_NO_ARTEFATO`, e um histórico longo de idas e vindas na mesma questão passaria desse teto. É improvável, mas o limite devia valer também na consulta, ou o contrato devia trazer só a última correção de cada questão.
4. **A consulta das correções roda em todo `meu-diagnostico`.** Em `minha-atividade.service.ts:386`, `registrosDaAplicacao` é chamada sempre, mesmo quando o gabarito do lote é igual ao do artefato em todas as questões. Dá para pular a consulta quando nenhuma questão difere.
5. **A recusa por corrida pode contar como falha do modelo.** Uma correção feita enquanto o modelo gera a versão termina em `IA_SAIDA_INVALIDA` (`adaptacao.command.ts:53-55`). Convém conferir se esse código entra em alguma métrica de qualidade do modelo ou da função, porque a causa é um ato humano e não uma saída ruim.
6. **Agora há dois repositories lendo `gabarito_corrigido`:** `GabaritoRepository`, que lê por aplicação, e `ArtefatoRepository.correcoesDoGabarito`, que lê por artefato e junta o nome de quem corrigiu. A justificativa está na autoconferência, item 9, e é aceitável. Se surgir um terceiro leitor, juntar os dois no `GabaritoRepository`.

## test-engineer · 1ª rodada · REPROVADO · 2026-12-02 02:42:21 · `tasks/prd-correcao-e-atencao/9_task.md`

VEREDITO: REPROVADO

**Cenários exigidos:**
- **Aluno, lote reaprovado:** a questão corrigida vem sem `explicacao` e com `gabaritoCorrigidoEm`. A citação fica, e as outras questões continuam com a explicação.
- **Versão adaptada aplicada:** ela lê as correções do original pelo `origem_id`.
- **Recorrigido ainda pendente:** nada muda para o aluno.
- **Data da correção:** é a da correção que o lote leu. Uma correção posterior à aprovação não conta. Com B → C → D, a data é a da última correção para a alternativa do lote.
- **`GET /v1/artefatos/:id`:**
  - traz o gabarito efetivo e as correções;
  - o plano de aula não traz nenhum dos dois;
  - o autor que saiu da escola, ou que é de outra escola, vem sem nome.
- **PDF:** diz o gabarito efetivo nas duas versões e não traz explicação nenhuma.
- **`ConteudoDoArtefato`:** a alternativa efetiva marcada, a anterior riscada e a marca na explicação. A questão sem correção fica sem marca, e o interruptor "Gabarito" desliga tudo.
- **Adaptação:** o modelo recebe o gabarito efetivo, e a conferência compara com ele. Uma correção feita enquanto o modelo gera faz a conferência recusar.
- **Tela do aluno:** sem `explicacao` não quebra, mostra a frase do gabarito corrigido e mantém a citação.
- **Isolamento:** a professora da A pede o artefato da B e recebe `NAO_ENCONTRADO`. No repository, testei o id da B, a escola trocada e o ano trocado.
- **Bordas:**
  - a correção que volta ao gabarito do artefato (B → D → B);
  - o efetivo diferente sem nenhuma correção na lista;
  - duas correções na mesma questão.

**Cobertos:** todas as linhas da tabela "Testes que provam a regra" têm o teste citado pelo nome, e conferi cada título no arquivo. Os testes de unidade e de componente passaram aqui:
- `gabarito.test.ts`, `conferencia.test.ts` e `pdf-do-artefato.test.ts`: 62 testes;
- `ConteudoDoArtefato.test.tsx`, `Artefato.test.tsx`, `Atividade.test.tsx` e `atividade.test.ts`: 124 testes.

Não rodei o `explicacao.int.test.ts`. O compose de teste está com despachante e workers de pé, e não os derrubei porque podem ser de outra sessão. Vale o que o portão provou. O `--faltando` está limpo.

Não há `.skip`, teste comentado nem chamada a provedor pago. A adaptação usa adaptador falso via `comProvedor`. Toda asserção olha o resultado: a resposta, o texto do PDF página a página, a versão gravada e as contagens no banco.

**Bloqueantes:**

1. **`apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.tsx:143`**
   - **O que está errado:** a condição `correcao.questao === indice + 1` não tem teste nem bloco. Em todos os testes de `ConteudoDoArtefato.test.tsx` e `Artefato.test.tsx`, as correções são só da questão 1. Se a condição virar `true`, nenhum teste fica vermelho. Na questão intacta a frase nem aparece, porque `corrigida` é falso. O defeito que isso esconde é real: com duas questões corrigidas, a frase de uma diria as letras, o autor e a data da correção da outra. O `--faltando` não aponta essa linha porque a condição está dentro do callback do `findLast`, mas ela é cláusula nova.
   - **Correção exigida:** um caso com correções em duas questões. Por exemplo, a questão 1 de B para D e depois a questão 2 de A para C, com autores ou datas diferentes. O caso afirma que cada questão diz a própria frase ("de B para D" na 1, "de A para C" na 2). E um bloco `mutacao` que troca `correcao.questao === indice + 1` por `true`, apontando para esse caso.

2. **`apps/api/src/atividade/correcao/explicacao.int.test.ts:198-204`** (`a data é a da última correção para a alternativa que o lote tem…`)
   - **O que está errado:** este teste pode ficar vermelho sem o código estar errado. `paraC` e `paraD` são dois `insert` seguidos, e o `corrigido_em` de cada um é o `now()` do próprio insert. O `pg` devolve a data com precisão de milissegundo, e a comparação usa `toISOString()`. Se os dois inserts caírem no mesmo milissegundo, o que é plausível com o banco local e sem nada entre eles, a linha 204 (`not.toBe(await dataDaCorrecao(paraC))`) falha. A linha 203 passaria mesmo com a data errada, então é só a 204 que mostra a diferença entre as duas correções.
   - **Correção exigida:** separar as duas datas por construção. Por exemplo, recuar o `corrigido_em` de `paraC` por SQL (`update gabarito_corrigido set corrigido_em = corrigido_em - interval '1 minute' where id = $1`) antes de `encerrar`, e só então comparar.

**Recomendações:**
- **Frase e risco desencontrados com várias correções na mesma questão** (`ConteudoDoArtefato.tsx`). Com B → C → D, a alternativa riscada como "Gabarito anterior" é B, a do modelo e para a qual a explicação foi escrita. Já a frase diz "corrigido de C para D". A professora lê duas "anteriores" diferentes. Vale ou dizer "de B para D" (o do conteúdo para o efetivo) ou chamar o riscado de "Gabarito da IA". Também falta um teste de componente com duas correções na mesma questão; hoje esse caso só existe no teste da API.
- **`ConteudoDoArtefato.tsx:142`** (`const corrigida = efetivo !== questao.gabarito`) não tem bloco. Os testes atuais o pegam nos dois sentidos ("marca a alternativa efetiva" e "a questão que ninguém corrigiu"), então um bloco só deixaria isso registrado.
- **Concorrência de verdade com a rota de correção:** quando a 6.0 trouxer a rota de correção do gabarito, entra um teste com a correção e o `concluir` da adaptação em paralelo (`Promise.all`). Ele prova que a trava do artefato serializa os dois. Hoje a ordem é forçada pelo adaptador falso, e a correção por SQL não toma a trava.
- **`recorrecao.int.test.ts:686`:** o `expect.any(Date)` afrouxa a asserção. Comparar com a data lida do banco provaria que a data é a de cada linha.
- **Linha "o PDF" da tabela:** a coluna "O que distingue" ("outra questão com explicação") não se aplica, porque o PDF nunca teve explicação, como a própria divergência registra. Vale ajustar o texto da linha.

## tenancy-guardian · 2ª rodada · APROVADO · 2026-12-02 03:28:52 · `tasks/prd-correcao-e-atencao/9_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nova nesta rodada. `gabarito_corrigido` foi lida só pelos repositories que a rodada 1 já tinha auditado.

Queries verificadas:
- `apps/api/src/atividade/minha-atividade/minha-atividade.service.ts:378`: as três leituras (`registrosDaAplicacao`, `respostas`, `anuladas`) agora rodam juntas num `Promise.all`. São os mesmos métodos de repository, sem mudança, e o escopo continua vindo do contexto autenticado. Elas só rodam depois de `atividades.diagnostico(id)`, que responde `NAO_ENCONTRADO` fora do alcance. Nenhum parâmetro novo vem do cliente.
- `apps/api/src/artefato/artefato.repository.ts:38`: muda só o comentário. A query não mudou.
- `apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.tsx:49-57,122`: muda só a apresentação (a letra do gabarito do modelo). O frontend não ganha acesso novo a dado.
- `apps/api/src/atividade/correcao/recorrecao.int.test.ts:673-689`: a asserção ficou mais forte, comparando a data exata em vez de `expect.any(Date)`. O caso entre escolas continua: os ids da B no contexto da A devolvem `[]`.

Teste de isolamento: presente e efetivo. Os casos da rodada 1 seguem intactos em `apps/api/src/atividade/correcao/explicacao.int.test.ts` (linhas 322 e 338) e em `recorrecao.int.test.ts`. O caso novo da linha 130 também conta: ele confere que o nome de quem corrigiu não chega ao aluno, e o teste quebraria se o nome passasse a sair na questão.

Bloqueantes: nenhum. A rodada 1 não exigiu nenhuma correção, então não há pendência a conferir.

Recomendações:
- A recomendação da rodada 1 (`correcoesDoGabarito` receber o `ArtefatoLido` em vez do id solto) está registrada no `TODO.md` com dono. Fazer junto do `fontesDosMateriais`, como o próprio `TODO.md` propõe.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-02 03:29:08 · `tasks/prd-correcao-e-atencao/9_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum novo nesta rodada. O diff não toca `Nota`, correção nem lote. Os caminhos auditados na 1ª rodada continuam iguais. Todos com autor humano? sim
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok
Supervisão do tutor: ok (o diff não toca o tutor)
Autonomia declarada e visível: sim (o diff não muda nada aqui)

**O que esta rodada auditou** (diff `f0079123..e224ad19`, que é o que está no checkout agora):

- **Frase "Gabarito corrigido de X para Y"** (`apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.tsx:53` e `:122`). Agora o "de" é a letra que o modelo escreveu (`questao.gabarito`), e não o `anterior` da última correção. Essa letra é a mesma da alternativa riscada e da explicação marcada "(escrita para o gabarito anterior)". Com isso, a professora vê, sem contradição, o que a IA produziu e o que um humano mudou depois. O autor e a data são os da última correção. Um autor eliminado aparece sem nome, e a frase continua. Os dois casos novos estão em `ConteudoDoArtefato.test.tsx`: duas questões corrigidas, cada uma com a própria frase, e B → D → C dizendo "de B para C". Rodei o arquivo e os 12 casos passaram. As três mutações novas estão declaradas no `9_task.md`.
- **Tela do aluno** (`apps/api/src/atividade/correcao/explicacao.int.test.ts:129-130`). Entrou a asserção de que `questoes` não traz o nome da professora. O aluno lê que "um professor da escola" corrigiu, nunca quem corrigiu. Isso é coerente com supervisão sem exposição nominal.
- **`minha-atividade.service.ts:378`**. Só junta três leituras em um `Promise.all`. A semântica não muda: o aluno continua lendo o gabarito do lote aprovado, e um recorrigido pendente não muda nada para ele.
- **`recorrecao.int.test.ts`**. A asserção da data ficou mais forte: agora compara a data exata de cada correção em vez de `expect.any(Date)`.
- **`techspec.md` §7**. Declara como exceção conhecida a versão adaptada pedida depois da correção, que herda a explicação antiga sem marca. A exceção fica coberta pela aprovação humana da versão (regra 70, item 3). Não é exceção à aprovação, então não cai na proibição de estender a D47 a outro agente.
- **`TODO.md`**. As seis recomendações da 1ª rodada estão registradas, cada uma com dono.

Bloqueantes: nenhum.

Recomendações:
1. **Versão adaptada depois da correção** (`ConteudoDoArtefato.tsx:145`). A marca só aparece quando `corrigida = efetivo !== questao.gabarito`. Como o gabarito da versão adaptada já é o efetivo, a professora aprova uma explicação escrita para o gabarito antigo e não vê nenhuma marca. A aprovação existe, então não bloqueia. Mas a validação exigida pela regra 70 é "efetiva", e ela depende de a professora ver o descompasso. Já está no `TODO.md`, com dono Arquiteto e prazo "antes do piloto". Vale tratar isso como pré-condição do piloto, e não como melhoria.
2. As demais recomendações da 1ª rodada estão no `TODO.md`, nos donos indicados. Nada a acrescentar sobre elas.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-02 03:29:09 · `tasks/prd-correcao-e-atencao/9_task.md`

VEREDITO: APROVADO

Escopo: respeitado

Aderência à Tech Spec: ok. A exceção da versão adaptada que herda a explicação já estava na §5.7 e agora também está na §7b (`tasks/prd-correcao-e-atencao/techspec.md:147-149`). A frase "de <gabarito do modelo> para <efetivo>" segue a mesma letra da alternativa riscada e da explicação marcada, sem contrariar a §5.7.

Portão local: carimbo válido (typecheck, lint, segredo, dependências, unidade, alvo).

Bloqueantes: nenhum.

Nesta rodada conferi:
- **`minha-atividade.service.ts:378`**: as três leituras viraram `Promise.all` sobre `this.banco`, sem transação. O contexto da requisição segue para cada uma das três, e o `NAO_ENCONTRADO` do lote sem aprovação continua sendo checado antes.
- **`ConteudoDoArtefato.tsx:161-166`**: a frase recebe `doModelo={questao.gabarito}`. Dois testes novos cobrem a mudança: correções em duas questões, cada uma com a própria frase, e a questão corrigida duas vezes (B → D → C diz "de B para C", com o autor e a data da última correção). Os três blocos de mutação novos estão no `9_task.md`.
- **`explicacao.int.test.ts`**: o teste da data agora fixa por construção a ordem das duas correções (recua um minuto na primeira), o que tira a dependência do milissegundo de cada insert. Também ganhou a asserção de que o nome da professora não chega às questões que o aluno lê.
- **`recorrecao.int.test.ts:684-689`**: o teste passou a comparar a data exata de cada correção, no lugar de `expect.any(Date)`.
- **Renomeação de "saiu da escola" para "foi eliminado da escola"**: está igual nos títulos dos testes, no doc do repository e nos blocos de mutação. Bate com o comportamento: quem foi eliminado não tem linha em `usuario`, e quem foi desativado continua com o nome.
- **`TODO.md`**: cada recomendação da rodada 1 que ficou para depois tem linha com dono.

Recomendações:
- `cenarios.md` não registra a exceção conhecida da versão adaptada pedida depois da correção, que herda a explicação sem marca. Ela está na techspec (§5.7 e §7b) e no `TODO.md`. Vale uma linha em `cenarios.md`, perto da linha 41, dizendo que esse comportamento é aceito e ainda não tem teste, para quem validar a spec não tratar como esquecimento.
- `9_task.md:552`: a frase "o item 5 acima só acerta a §7b" não aponta para nada que dê para identificar. O item 5 da autoconferência fala de asserção, não da §7b. Trocar por uma referência direta ao trecho da `techspec.md` que foi mudado.

## infra-guardian · 2ª rodada · APROVADO · 2026-12-02 03:29:16 · `tasks/prd-correcao-e-atencao/9_task.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum. A única mudança de código de produção que pesa em carga é a leitura do diagnóstico pelo aluno, e ela não é login, tutor, sala, prova em andamento, fila, IA, migration nem deploy.
Rate limit: ok. Esta rodada não mexe em rate limit.
Fila e prioridade: ok. Nada pesado roda no request, e a rodada não toca a fila.
Concorrência: protegida. O diff não traz escrita nova. A corrida entre a correção do gabarito e o `concluir` da adaptação ficou registrada no `TODO.md` para a 6.0, que é a tarefa que cria a rota de escrita.
Índice e paginação: ok. As consultas são as mesmas da rodada 1, e `correcoesDoGabarito` sem `.limit` está registrado no `TODO.md` para a 6.0.
Degradação de IA: não se aplica.
Migration: não se aplica.
Métrica e alerta: ok. O diff não traz rota nova nem alerta novo.
Bloqueantes: nenhum.
Recomendações:
- `apps/api/src/atividade/minha-atividade/minha-atividade.service.ts:378`: o `Promise.all` com três leituras faz cada `meuDiagnostico` ocupar até três conexões do pool ao mesmo tempo, em vez de uma de cada vez. Não bloqueia: o padrão já existe em `artefato.service.ts:164` e em `material.service.ts:707`, há `statement_timeout`, e a espera do pool é medida em `observeDatabasePool`. O risco é o diagnóstico ser liberado para várias turmas de uma vez, com todos os alunos abrindo no mesmo minuto. Quando essa leitura entrar num cenário de carga, conferir a espera do pool contra o limite de 100 ms (R40).
- Os testes mudaram só a montagem e as asserções. O `update ... - interval '1 minute'` em `explicacao.int.test.ts:203` e as datas exatas em `recorrecao.int.test.ts:687-689` deixam de depender de duas gravações caírem no mesmo milissegundo, então nada a apontar ali.

## pedagogia-reviewer · 2ª rodada · APROVADO · 2026-12-02 03:29:20 · `tasks/prd-correcao-e-atencao/9_task.md`

VEREDITO: APROVADO

Amostras avaliadas: 4 situações de texto no diff desta rodada.
- Correções em duas questões da mesma atividade.
- A mesma questão corrigida duas vezes (B → D → C).
- Autor eliminado, sem nome.
- Devolutiva do aluno sem o nome de quem corrigiu.

Rodei `ConteudoDoArtefato.test.tsx` e os 12 testes passaram. O prompt não trouxe fotos da tela, então não conferi nada visualmente no computador nem no celular. Não rodei os testes de integração.

Problemas por categoria:
- Nível, distratores e tutor: não se aplicam a este diff.
- Gabarito: sem erro. Em `apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.tsx:164`, a frase usa agora a letra que o modelo escreveu e a efetiva. Isso bate com a alternativa riscada ("Gabarito anterior") e com a explicação marcada. Em B → D → C, a tela diz "de B para C", e a alternativa D não leva marca.
- Várias questões corrigidas: cada uma mostra as próprias letras, o próprio autor e a própria data, e há caso de teste que prova isso.
- Aluno: o comportamento da devolutiva não muda. A questão corrigida continua sem a explicação antiga, com a data e a citação. O caso novo confere que o nome de quem corrigiu não aparece nas questões. Em `minha-atividade.service.ts`, a mudança só passa as três leituras para paralelo, sem alterar o que o aluno lê.
- Comentários e nomes de teste: a troca de "saiu da escola" por "eliminado" está correta. O professor desativado continua com o nome.

Exemplos concretos do que saiu errado: nada errado que bloqueie. A única imprecisão de texto está na recomendação 1.

Ajuste sugerido no prompt ou na recuperação de contexto: nenhum nesta rodada, que não mexe em prompt nem em recuperação.

Bloqueantes: nenhum.

Recomendações:
1. `ConteudoDoArtefato.tsx:164-166`: em B → D → C, a frase "Gabarito corrigido de B para C por Professor Marcos" atribui a Marcos a passagem inteira, mas ele mudou de D para C. Um texto como "Gabarito corrigido de B para C (última correção: Professor Marcos, em 02/12)" deixa a professora explicar o caso a um pai sem atribuir a um colega uma troca que ele não fez.
2. A versão adaptada pedida depois da correção continua podendo levar ao aluno a explicação escrita para o gabarito anterior, sem marca. A `techspec.md` agora declara essa exceção e o `TODO.md` a mantém com o Arquiteto, antes do piloto. A aprovação humana só cobre o risco se a professora perceber a contradição, e a tela da versão adaptada não a avisa. Sugiro que a decisão inclua ao menos um aviso na aprovação dessa versão, nas questões com gabarito corrigido.
3. A frase ao aluno sobre a pontuação já considerar a correção continua pendente no `TODO.md`, e concordo com esse destino.

## llm-integrator · 2ª rodada · APROVADO · 2026-12-02 03:29:24 · `tasks/prd-correcao-e-atencao/9_task.md`

VEREDITO: APROVADO

Perfis usados: nenhum novo. A tarefa não adiciona chamada de modelo. `adaptar_atividade` continua no perfil `padrao`, e o diff desta rodada não toca nele.

Custo estimado por professor/mês: R$ 0 a mais. O número de chamadas, o prompt e a entrada do modelo são os mesmos que aprovei na 1ª rodada.

Prompt versionado: sim (não alterado)

Validação de schema: sim

Aprovação humana no caminho: sim. A versão adaptada continua nascendo com a entrega `pendente`.

Bloqueantes: nenhum

**Escopo desta rodada.** Auditei o diff `f0079123..e224ad19` e o que ele afeta na IA. A 1ª rodada não me deixou correção exigida.
- Em `apps/api/src/artefato`, a única mudança é um comentário em `artefato.repository.ts`.
- Nada mudou em `packages/core/src/ia`, em `adaptacao.command.ts`, em `conferencia.ts`, no worker ou na fila.
- O `Promise.all` em `minha-atividade.service.ts` junta três leituras de banco e não envolve modelo.
- A ressalva nova da `techspec.md` §7b descreve corretamente a lacuna da versão adaptada pedida depois da correção.
- Depois do `e224ad19`, o `9_task.md` só ganhou a tabela "Revisões" do hook, e o `explicacao.int.test.ts` está igual ao do snapshot.
- A auditoria foi estática: não rodei testes nem os blocos de mutação.

Recomendações:
1. `apps/api/src/artefato/conferencia.ts` (`atividadeNoGabaritoEfetivo`): a recomendação da 1ª rodada continua aberta, registrada no `TODO.md` (dono: Arquiteto, antes do piloto). O modelo recebe o gabarito efetivo junto da explicação escrita para o anterior. A saída barata é tirar `explicacao` das questões corrigidas da entrada do modelo.
2. Na mesma decisão, vale considerar o caso inverso. A versão é adaptada depois de B para D, herda a explicação escrita para B, e o gabarito volta para B. A visualização marca então "escrita para o gabarito anterior" uma explicação que serve ao atual, e o aluno deixa de recebê-la se o lote aprovado estiver em B. O erro é para o lado seguro.
3. A recusa `IA_SAIDA_INVALIDA` quando a correção chega durante a geração segue como comportamento aceito. A conferência sobre métrica de qualidade do modelo está no `TODO.md` para a tarefa 6.0.

## test-engineer · 2ª rodada · APROVADO · 2026-12-02 03:29:44 · `tasks/prd-correcao-e-atencao/9_task.md`

VEREDITO: APROVADO

Esta é a 2ª rodada. Auditei o diff `f0079123..e224ad19` e o que ele afeta, e conferi as duas correções exigidas.

**Cenários exigidos (desta rodada):**
- Com correções em duas questões, cada questão mostra a própria frase: as letras, o autor e a data da sua correção, e nada da outra.
- A data que o aluno lê é a da última correção para a alternativa do lote, mesmo quando as duas correções caem perto uma da outra.
- O que o diff acrescentou e precisa de prova:
  - A frase agora diz "de <gabarito do modelo> para <efetivo>" (`doModelo`), também na questão corrigida duas vezes.
  - O bloco novo `corrigida = false`.
  - O `Promise.all` em `minha-atividade.service.ts`, com o bloco reescrito.
  - O aluno não lê o nome de quem corrigiu.

**Cobertos:**
- **Correção 1, feita.** O caso novo `ConteudoDoArtefato.test.tsx:78` (`com correções em duas questões, cada uma diz a própria frase…`) corrige a questão 1 de B para D (Helena, 01/12) e a questão 2 de C para A (Marcos, 02/12). Ele confere a frase de cada questão e que o nome da outra pessoa não aparece. O bloco `findLast((correcao) => true)` aponta para esse caso. Com a mutação, as duas questões pegam a correção de Marcos, e a 1 passaria a dizer "de B para A por Marcos em 02/12". O teste cai pela asserção da linha 83, não por exceção.
- **Correção 2, feita.** Em `explicacao.int.test.ts:203`, o `corrigido_em` de `paraC` recua um minuto por SQL antes do `encerrar`. As duas datas ficam diferentes por construção, e a linha 208 (`not.toBe(dataDaCorrecao(paraC))`) não depende mais do relógio.
- **Mudança de `correcao.anterior` para `doModelo`.** O caso `a questão corrigida duas vezes (B → D → C)`, na linha 89, confere "de B para C" e que "de D para C" não aparece. Confere também a alternativa riscada e a marcada como certa. O bloco que volta a usar `correcao.anterior` aponta para ele e cai pela asserção.
- **Bloco `corrigida = false`.** Cai em `marca a alternativa efetiva como Gabarito`, pela asserção de "Gabarito anterior".
- **`minha-atividade.service.ts`.** O bloco foi reescrito para a linha nova (`.then(() => [])` no `registrosDaAplicacao`) e continua apontando para `a data é a da correção que o lote leu`.
- **`explicacao.int.test.ts:130`.** A asserção nova confere que o nome da professora não sai nas questões que o aluno lê. É asserção sobre o resultado.
- **`recorrecao.int.test.ts:676-689`.** O teste trocou `expect.any(Date)` pela data exata de cada correção. Agora ele falharia se a data viesse da correção errada.
- **Tabela de testes do 9_task.md.** A linha `ConteudoDoArtefato` cita os dois casos novos pelo nome. A linha do PDF foi reescrita, e os nomes renomeados ("foi eliminado da escola") batem com os títulos dos `it`.
- **`--faltando`:** "Nenhuma linha nova de produção com condição fica sem bloco". Os dois termos sem bloco seguem com o motivo escrito, e o segundo foi atualizado para a linha com `doModelo`.
- **O que rodei:** `ConteudoDoArtefato.test.tsx` (12 casos) e `Artefato.test.tsx` (27 casos), todos verdes.
- **O que não rodei:** `explicacao.int.test.ts`. O setup de integração recusou subir porque há despachante e workers de pé no compose `educa-teste-2`, provavelmente a vitrine ou o e2e de outro revisor. Não derrubei nada. As mutações desse arquivo foram provadas pelo portão.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **Ordem das correções pelo id.** `registrosDaAplicacao` e `registrosDosOriginais` ordenam por `gabaritoCorrigido.id` (`packages/core/src/atividade/gabarito.repository.ts:30` e `:44`). A fixture `corrigirGabaritoNoBanco` (`apps/api/test/atividade.fixture.ts:261`) também escolhe a última correção por `g.id desc`. A regra 40 diz que o id v7 "não desempata duas linhas do mesmo milissegundo". Isso é anterior a esta rodada (vem da 4.0), mas vale registrar no índice de achados. Se a gravação da 6.0 também ordenar por id, duas correções quase simultâneas da mesma questão podem trocar de ordem. O lugar de provar isso é o teste de concorrência da 6.0, que já está no `TODO.md`.
2. **Integração não confirmada nesta máquina.** Na validação, convém rodar `explicacao.int.test.ts` com o compose de teste livre para confirmar o caso das duas datas por fora do portão.

Arquivos:
- apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.tsx
- apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.test.tsx
- apps/api/src/atividade/correcao/explicacao.int.test.ts
- apps/api/src/atividade/correcao/recorrecao.int.test.ts
- packages/core/src/atividade/gabarito.repository.ts
- tasks/prd-correcao-e-atencao/9_task.md

## frontend-reviewer · 2ª rodada · APROVADO · 2026-12-02 03:29:51 · `tasks/prd-correcao-e-atencao/9_task.md`

VEREDITO: APROVADO

Tela vista: sim (7 fotos lidas, só da escola cheia). A escola vazia não tem artefato nem atividade aplicada. As fotos mostram só o estado sem correção de gabarito, então a marca, a alternativa riscada, a explicação marcada e as frases foram julgadas pelo código e pelos testes de componente.

**O que mudou na tela desde a 1ª rodada**
- A frase passou a dizer "de <gabarito do modelo> para <efetivo>" (`apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.tsx:53-59` e `:122`). Com B, depois D, depois C, ela diz "de B para C", a mesma letra que a alternativa "Gabarito anterior" e a explicação ao lado usam. Autor e data são os da última correção.
- Isso aplica a minha recomendação da 1ª rodada, e há teste para a questão corrigida duas vezes e para correções em duas questões.
- Em `minha-atividade.service.ts`, as três leituras passaram a rodar em `Promise.all`, sem mudar o que o aluno lê.
- A 1ª rodada não exigiu nenhuma correção.

**Testes que rodei**
- `ConteudoDoArtefato.test.tsx`, `Artefato.test.tsx` e `Atividade.test.tsx` passaram (89 testes).
- `atividade.test.ts` não carregou porque `packages/shared/dist` não existe agora neste checkout. É falta de build, e não verifiquei esse arquivo.

Estados: ok. O diff não mexe em carregando nem em erro. O estado vazio não se aplica ao que mudou, e o estado com dado cobre a questão corrigida, a intacta, duas correções e o autor eliminado.

Acessibilidade: ok. O gabarito e o gabarito anterior são ditos em texto, além da cor e do traço. A explicação marcada e a frase da correção também são texto. Não entrou controle, foco nem dependência de hover.

Chromebook fraco: sem impacto na interface, pois não há lista, imagem nem upload novo. A tela do aluno rola 829 px a 1366 × 768, e o `prd.md` não tem requisito que diga que ela cabe.

Celular: ok nas fotos de 360 px. Não há rolagem horizontal nem sobreposição no conteúdo das duas telas. A frase nova usa `min-w-0` e `break-words`, e o layout não mudou.

Ação oficial protegida: sim. A tarefa não cria nem altera ação oficial. A tela do aluno mostra quem aprovou a correção e quando, com a marca de IA.

Bloqueantes: nenhum.

Recomendações:
- Fora desta tarefa, já existente na casca e na tela do artefato a 360 px: o rótulo "FERRAME…" sai truncado na barra de baixo e a aba "NA TURMA" cai para uma segunda linha. Nada fica escondido. Não achei o rótulo truncado no `TODO.md`, e vale registrar.
- A foto do aluno diz "respondeu 0 de 4" e "acertou 3 de 4". O dado vem do seed sintético (`e2e/support/governanca.ts`, que grava a correção sem respostas), e isso já está no `TODO.md`, linha 272.
- A vitrine com um artefato de gabarito corrigido já está registrada no `TODO.md`. Até lá, o estado novo não foi visto em foto e deve ser fotografado na validação.
