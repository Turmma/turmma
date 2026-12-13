# Achados das revisões — `tasks/prd-assistente-e-papel-na-discursiva/5_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-13 04:20:53 · `tasks/prd-assistente-e-papel-na-discursiva/5_task.md`

VEREDITO: APROVADO
Tabelas verificadas: nenhuma tabela nova nem migration nesta tarefa. As colunas lidas `atividade_aplicada.mostrar_rubrica` e `artefato.execucao_id` são de tabelas que já têm `escolaId` e `anoLetivoId`. O alias `artefato_de_origem` também.
Queries verificadas:
- `apps/api/src/atividade/prova-no-papel/folhas.repository.ts`
  - `aplicacao()` agora conta também as `discursivas` e continua sob `#aplicacaoNoAlcance`: escola e ano do token, `modo = papel_foto` e vínculo confirmado do professor.
  - `prova()` ganhou o `leftJoin` de `artefatoDeOrigem` por `naOrigemDoArtefato`. A junção amarra escola e ano ao artefato, que por sua vez está amarrado à aplicação no escopo, e a consulta segue sob `#aplicacaoNoAlcance`.
- `apps/api/src/artefato/artefato.repository.ts`: a junção com a origem só foi extraída para `naOrigemDoArtefato`, com as mesmas cláusulas de escola e ano.
- `apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts`
  - `discursivas()` confere o alcance antes de pedir vaga, e "inexistente" e "sem discursiva" dão o mesmo `NAO_ENCONTRADO`.
  - Em `cadernos()`, a prova sem objetiva também responde `NAO_ENCONTRADO` antes da vaga.
- `apps/api/src/atividade/prova-no-papel/prova-no-papel.controller.ts`: `GET discursivas.pdf` recebe só o `:id` pelo `IdPipe`. A query é `strictObject({})`, e qualquer parâmetro vira `404`, então nenhum `escolaId` entra pelo cliente.
- `apps/api/src/atividade/atividade-aplicada/atividade-aplicada.service.ts`: o `ENTRADA_INVALIDA` de `correcaoCega: true` no papel só sai depois do alcance do artefato e da turma, então não revela se o artefato existe.
- `apps/api/src/atividade/prova-no-papel/discursivas-em-pdf.ts` não acessa o banco.
- `tools/guardas/repositories-com-escopo.test.ts` passa (51/51).
- Nenhum `@Unscoped()` novo. Ids continuam UUID. Nada da camada rede é tocado: a rede recebe `404` pela matriz de permissões, como antes.

Teste de isolamento: presente e efetivo. O caso está em `apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts` (bloco "a folha das discursivas").
- **Casos cobertos:** aplicação da escola B no token da A e o caminho inverso, id inexistente, id fora do formato, sem vínculo, vínculo encerrado nela e aberto em outra turma, colega de outra turma, coordenação, aluno e ano encerrado. Todos esperam o mesmo `404` em JSON, com a dona recebendo o PDF como controle.
- **Cláusula de vínculo removida mentalmente:** o caso quebra pelos "sem vínculo" e "vínculo encerrado".
- **Cláusula de ano removida:** quebra pelo ano encerrado.
- **Cláusula de escola removida:** o cruzamento entre escolas ainda bate em `404`, porque o filtro de vínculo continua barrando. Isso é defesa em profundidade que já existia; esta tarefa não mexeu na cláusula.

Bloqueantes: nenhum

Recomendações:
- O caso de isolamento da folha das discursivas não separa o efeito da cláusula `atividadeAplicada.escolaId` do efeito do filtro de vínculo. Um caso com uma sessão que tenha vínculo de mesmo id de turma ou disciplina em B é difícil de montar com UUID. Se o `comVinculoConfirmadoDoProfessor` não filtrar por escola do token, vale registrar isso na retro como dependência das duas camadas.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-13 04:21:06 · `tasks/prd-assistente-e-papel-na-discursiva/5_task.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum campo novo. O PDF dos cadernos já trazia nome, turma e código da folha, e agora ganha só a linha "As questões N e M estão na folha das discursivas", sem dado de pessoa. O `discursivas.pdf` novo não recebe aluno, professor nem turma: "Nome" e "Turma" saem em branco, e o `Title` dos metadados e o nome do arquivo levam só o título do artefato. A gravação de `correcaoCega = false` no papel é escolha da aplicação, não dado de pessoa.

Fora da tabela de dados do docs/lgpd.md: nada. A folha das discursivas não guarda nem carrega pessoa: é montada em memória, sai como `attachment` com `no-store` e não fica no servidor. A linha 62 (o impresso do papel) fica para a 8.0, como a tarefa declara.

Autorização por objeto: ok.
- `GET …/papel/discursivas.pdf` passa por `FolhasRepository.aplicacao` → `#aplicacaoNoAlcance` (`apps/api/src/atividade/prova-no-papel/folhas.repository.ts:94-102`). Esse escopo exige a escola e o ano tirados do contexto, `modo = 'papel_foto'` e vínculo confirmado na turma e na disciplina. `folhas.prova` repete o escopo, e a junção com `artefatoDeOrigem` (`naOrigemDoArtefato`, `apps/api/src/artefato/artefato.repository.ts:64`) também fica presa à escola e ao ano.
- Trocar o id não abre nada. Escola B, colega sem vínculo, vínculo encerrado nela e aberto noutra, coordenação, aluno, ano encerrado, id inexistente e id fora do formato respondem todos o mesmo `404` JSON, sem PDF (`prova-no-papel-isolamento.int.test.ts`, bloco "a folha das discursivas").
- "Não encontrado" e "sem permissão" respondem igual, e o `404` vem antes de tomar vaga. A aplicação sem discursiva, a de outra escola, `?versao=1` e `?alunoId=` também dão o `404` (`discursivasDoPapelQuerySchema = z.strictObject({})` com `errorCode: NAO_ENCONTRADO`). Por isso a query não serve para descobrir se um `alunoId` existe.

Logs: limpos.
- `prova_papel.pdf_recusado` e `prova_papel.pdf_falhou` (`prova-no-papel.service.ts`, em `#comVaga`) levam só `escolaId`, `aplicacaoId` e o tipo ou o erro resumido.
- As métricas têm só `escola_id` e `documento`. O teste prova que nenhum ponto leva o id do professor nem o da aplicação (`cadernos.int.test.ts › a duração, o atraso e a recusa da folha das discursivas…`).

Auditoria: presente onde a regra exige, e nenhuma ação nova a exige. O PDF sem nome não é exportação de dado pessoal. Aplicar continua registrado em `atividade.aplicada`, sem mudança.

Envio externo: nenhum. Esta tarefa não chama modelo. O aviso de IA no PDF só lê `execucao_id` (`escritoAMao`) para rotular o que um modelo escreveu.

Seed/fixture: sintético ("Aluno Sintético da Folha NN", "Mista sintética do papel", "Texto motivador sintético", fotos geradas em `conjunto-da-mista.test.ts`).

Pergunta de fechamento: o código responde. A folha das discursivas não guarda nem envia nada sobre o aluno. O que é guardado (folha, resposta, origem) continua nos caminhos que já existiam e estão mapeados.

Bloqueantes: nenhum.

Recomendações:
1. Na 8.0, a linha 62 de `docs/lgpd.md` deve registrar a folha das discursivas, para o mapa responder por escrito o que hoje só o código e o teste mostram:
   - cópia única, sem nome, com "Nome" e "Turma" em branco;
   - rubrica só com `mostrarRubrica`;
   - retenção "nenhuma conosco";
   - o papel preenchido à mão é da escola.
2. Com a correção cega desligada no papel, o professor vê o nome do aluno ao corrigir a discursiva. Para LGPD está ok. Vale citar no dossiê de conformidade (D61) e na tela da 11.0, para a escola saber que no papel não há correção às cegas. O ponto é do `conformidade-reviewer`.
3. O log `prova_papel.pdf_recusado` (`apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts`, em `#comVaga`) poderia levar também o `documento`, que é rótulo fechado e não identifica ninguém, para casar com a métrica na triagem do runbook.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-13 04:21:31 · `tasks/prd-assistente-e-papel-na-discursiva/5_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum caminho novo. A tarefa só aplica a prova e gera dois PDFs, sem tocar em `Nota`, `correcao_discursiva` ou `validacao_do_lote`. O lote da prova no papel com discursiva continua barrado no banco pelo gatilho `validacao_do_lote_discursivas_corrigidas` da migration 0077 (tarefa 1.0). Ele exige uma linha de `correcao_discursiva` com `corrigida_por` humano para cada discursiva de cada aluno do lote. Todos com autor humano? Sim.

Decisão autônoma sobre aluno: ausente.

Aprovação registrada: ok.
- A folha das discursivas só existe depois de "aplicar", que é o ato humano com autor e auditoria (`atividade.aplicada`). A versão adaptada continua exigindo a entrega aprovada (`atividade-aplicada.service.ts:32`).
- A rubrica sai na folha só quando o professor escolheu `mostrarRubrica` (`discursivas-em-pdf.ts:488`). É rubrica antes da aplicação, o que a D55 permite.
- O PDF não leva nota, conceito, pontuação nem devolutiva da IA sobre texto de aluno. A folha é em branco: título, "Nome" e "Turma" vazios, enunciado e pautas.
- O aviso de IA (`AVISO_DE_IA_NO_PDF`) entra quando um modelo escreveu o artefato e sai na atividade escrita à mão (`discursivas-em-pdf.ts:539`, `prova-no-papel.service.ts:333`), conforme o item 4a. Os dois lados têm teste: `cadernos.int.test.ts`, "o que um modelo escreveu sai com o aviso de IA…".
- A folha das discursivas não tem código nem QR e não entra em nenhuma leitura automática. O teste `conjunto-da-mista.test.ts` cobre só a leitura das três objetivas, sem IA (D83).
- No papel, a correção cega fica em `false`, e o pedido com `true` é recusado (`atividade-aplicada.service.ts:65-68`). A D55 trata a correção cega como apoio que se oferece, não como obrigação, então isso não fere a regra 70. A segunda chamada herda o `false` da original.

Supervisão do tutor: ok. O diff não toca o tutor.

Autonomia declarada e visível: sim. Nada no diff altera agente nem governança.

Item 7 (supervisão não é vigilância): ok. Não há medida de comportamento nem inferência sobre o aluno.

Item 8 e D45 (medir o professor não é vigiar): ok. As métricas novas levam só `escola_id`, `documento` e `motivo`, sem professor, aluno nem prova no rótulo (`prova-no-papel.service.ts:347,354,363`), e há teste disso em `cadernos.int.test.ts`, "a duração, o atraso e a recusa da folha das discursivas…".

Bloqueantes: nenhum.

Recomendações:
1. Até as tarefas 7.0 e 8.0 entrarem, quem tentar aprovar o lote de uma prova mista no papel recebe a recusa do gatilho do banco, e não um erro tipado. O motivo é que `#discursivasPendentes` (`apps/api/src/atividade/correcao/correcao.service.ts:199`) só conta respostas digitadas online. Isso não fura a regra: o banco recusa e nada é gravado. O ponto é garantir que esse estado intermediário não chegue à `develop` sem a 8.0, que já tem a subtarefa 8.1 para "as pendentes com o ramo do papel".
2. O texto de `AVISO_DE_IA_NO_PDF` diz "revisado pela professora ou pelo professor que o exportou". Na folha das discursivas quem fez o ato humano foi quem aplicou a prova, não quem exportou. Vale ajustar a redação, ou criar uma variante do aviso para os PDFs do papel, na 11.0 ou numa tarefa de texto.

Não havia fotos da tela no pedido, então o que a pessoa vê não foi conferido por imagem. As telas são da 11.0.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-13 04:21:35 · `tasks/prd-assistente-e-papel-na-discursiva/5_task.md`

VEREDITO: APROVADO
Caminho quente tocado: prova (o PDF das 7h20, agora também a folha das discursivas)
Rate limit: ok
Fila e prioridade: ok
Concorrência: protegida
Índice e paginação: ok
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok
Bloqueantes: nenhum

**Por que passa:**
- **Rate limit:** `discursivas.pdf` usa os mesmos três limites dos cadernos, pelo `#comVaga` (instância 2, usuário 1, escola 3, no Redis, com validade de 60 s). Nenhum limite é por IP. A aplicação que o professor não alcança, a que não tem discursiva e a query desconhecida respondem `404` antes de tomar vaga.
- **PDF dentro do request:** continua síncrono, como os cadernos, e cabe na triagem da §7c. Rodei a medida de novo: 20 discursivas no teto levaram 335 ms, com 36 ms no maior trecho sem ceder. O gerador cede o event loop antes de cada discursiva, e são 2 s e 100 ms os limites que mandariam o PDF para a fila.
- **Concorrência:** a rota é só leitura. No aplicar, a recusa de `correcaoCega: true` no papel acontece dentro da transação que já existia, e nenhum padrão "busca, verifica, grava" é novo.
- **Consulta:** `folhas.prova` ganhou uma junção com o artefato de origem pela chave primária, com escola e ano. É uma linha por aplicação e não precisa de índice novo.
- **Compatibilidade:** hoje a tela só manda `correcaoCega` quando a atividade tem discursiva, e o papel com discursiva segue desligado na tela até a 11.0. A nova recusa no papel não quebra o cliente que está no ar.
- **Métrica:** o atributo novo `documento` tem só dois valores (`cadernos` ou `discursivas`). Painel e runbook foram atualizados e não há alerta novo, então não há runbook de alerta a exigir.
- **Testes:** os unitários dos dois geradores (35) e as integrações de cadernos, aplicar com discursiva e isolamento (79) passam. A vaga, a recusa por escola e por instância e as métricas têm caso próprio. Nenhum teste afirma tempo de parede nem chama provedor pago.

Recomendações:
1. Para a 11.0: a vaga por usuário é uma só para os dois PDFs. Se a tela "Imprimir" disparar `cadernos.pdf` e `discursivas.pdf` juntos, o segundo volta `429 PDF_OCUPADO` com motivo `usuario`. A tela precisa baixar um depois do outro ou repetir pelo `Retry-After`, e é bom registrar isso na 11_task.md.
2. O PDF da prova no papel (cadernos e discursivas) segue sem cenário no teste de carga. Quando a X5 revisar a `rajada`, vale incluir as 7h20, com três professores da mesma escola imprimindo os dois PDFs.

Arquivos relevantes:
- apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
- apps/api/src/atividade/prova-no-papel/discursivas-em-pdf.ts
- apps/api/src/atividade/prova-no-papel/folhas.repository.ts
- apps/api/src/atividade/atividade-aplicada/atividade-aplicada.service.ts

## revisor-geral · 1ª rodada · APROVADO · 2026-12-13 04:21:38 · `tasks/prd-assistente-e-papel-na-discursiva/5_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido

Bloqueantes: nenhum

Escopo e aderência:
- As subtarefas 5.1 a 5.6 estão feitas. As divergências são o `CARACTERES_POR_PAUTA = 70`, o aviso de IA na folha, o atributo `documento` e o `distribuicao.ts` que ficou sem mudança. As quatro estão na `techspec.md` §5 ("A folha das discursivas, como a 5.0 a fez") e no `cenarios.md` §1 RF4.
- A mensagem antiga do `MODO_INVALIDO` e o comentário em `AplicacaoDoArtefato.tsx:182` ficaram para a 11.0, como está anotado no `11_task.md`.
- A tela só manda `correcaoCega` quando a atividade tem discursiva (`AplicacaoDoArtefato.tsx:318`). Por isso a nova recusa de `correcaoCega: true` no papel não quebra a aplicação de prova só com objetivas no papel.

Recomendações:
1. **O teste da folha da mista não toca o código que separa as objetivas.** Em `apps/web/src/areas/professor/prova-no-papel/leitor/conjunto-da-mista.test.ts:12,24`, o número 3 está fixo no teste e a folha usa `geometriaDaFolha(3)`, igual a uma prova de 3 objetivas. O teste não passa por código que separe objetivas de discursivas. O que distingue a mista é o `questoes` do `GET …/papel/folhas` contar só as objetivas (`folhas.repository.ts:110`). Também são só duas fotos, sem a taxa de leitura do conjunto da F6b que o `cenarios.md` cita ("a mesma taxa"). Sugestões:
   - fazer uma integração que leia `questoes: 3` e `discursivas: 2` no `GET …/papel/folhas` da mista;
   - ou ligar o caso ao conjunto gerado, com a taxa declarada.
2. **`folhas.repository.ts:5` importa fragmentos de SQL de `artefato.repository.ts`** (`artefatoDeOrigem`, `naOrigemDoArtefato`, `escritoAMao`). Funciona e respeita o escopo, mas prende os dois repositories um ao outro. Vale levar os três fragmentos para um módulo neutro, perto do schema, se um terceiro módulo também precisar deles.
3. **`escolhasDaDiscursiva` mistura duas coisas** (`atividade-aplicada.service.ts:63-70`): recusa o pedido (`ENTRADA_INVALIDA`) e monta o que vai ser gravado. Separar a recusa numa linha própria em `aplicar` deixa a regra do papel visível onde as outras recusas já estão.
4. **O comentário do `MODO_INVALIDO`** em `packages/shared/src/errors/error-code.ts:184` diz que a API não lança mais o código. Se a 11.0 decidir que ele não tem uso, o código deve sair junto com a mensagem, para não sobrar código de erro morto.

Arquivos relevantes:
- tasks/prd-assistente-e-papel-na-discursiva/5_task.md
- apps/api/src/atividade/prova-no-papel/discursivas-em-pdf.ts
- apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
- apps/api/src/atividade/prova-no-papel/folhas.repository.ts
- apps/api/src/atividade/atividade-aplicada/atividade-aplicada.service.ts

## test-engineer · 1ª rodada · APROVADO · 2026-12-13 04:22:31 · `tasks/prd-assistente-e-papel-na-discursiva/5_task.md`

VEREDITO: APROVADO

**Cenários exigidos:**
- **Caminho feliz:** a atividade com discursiva aplica no papel. As versões embaralham só as objetivas. O caderno aponta "As questões 4 e 5". `discursivas.pdf` sai como uma cópia sem nome, com pautas, a rubrica quando `mostrarRubrica` permite e o aviso de IA só no que um modelo escreveu.
- **Bordas:** a redação sem objetiva (`versoes: 2` recusada, `cadernos.pdf` em `404`), o limite fora do múltiplo de 70 (701 e 1.200), as pautas que passam de página, a redação de 5.000 com motivador no teto, 30 alunos para uma cópia só e a foto torta e com sombra da folha da mista.
- **Permissão:** `correcaoCega: true` no papel dá `ENTRADA_INVALIDA`. Quem não alcança a atividade recebe o `404` antes do `400`. Coordenação e aluno recebem `404`.
- **Isolamento:** a aplicação da escola B, o colega sem vínculo, o vínculo encerrado nela e aberto noutra, e o ano encerrado, todos sem tomar vaga.
- **Carga:** o usuário, a escola e a instância com vaga ocupada (`429` com o motivo), e a vaga devolvida.

**Cobertos:** todas as 11 linhas da tabela "Testes que provam a regra" têm teste citado pelo nome, e conferi cada nome contra os arquivos. Os itens juntados por ponto e vírgula também batem: são as três asserções do caso da aplicação, os três casos de `cadernos-em-pdf.test.ts` e os seis de `discursivas-em-pdf.test.ts`. As linhas de `cenarios.md` §1 RF4 (54 a 65) e §2 (96) estão cobertas.
- **Mutações:** `--faltando` deixa uma linha sem bloco, `prova === undefined` em `prova-no-papel.service.ts:267`, e ela tem motivo escrito no documento: só a perda do vínculo entre as duas leituras chegaria ali. As duas cláusulas de `naOrigemDoArtefato` também têm motivo: o código só mudou de lugar.
- **Concorrência:** os três limites são provados com chamadas paralelas de verdade, presas pela `Porta`, e não em sequência.
- **Sem vaga:** a query desconhecida (`?versao=1`, `?alunoId=`), a aplicação sem discursiva e a da outra escola respondem `404` com a vaga do usuário ocupada. Se tomassem vaga, viraria `429`, então o teste distingue.
- **Tempo:** a medida imprime os números sem afirmar tempo de parede. Rodei aqui: 316 ms e 33 ms, 16 ms e 15 ms, 239 ms e 9 ms, próximos dos números do documento.
- **Execução:** rodei os testes da tarefa e todos passaram: a unidade (35), a integração (105, nos 4 arquivos) e o web (2). Não há `.skip`, `.only` nem `any` nos arquivos de teste alterados. Nada chama provedor de IA.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **`conjunto-da-mista.test.ts:24`:** o teste fixa `geometriaDaFolha(3)` e não passa por nenhum código que saiba da discursiva, então não falharia se a folha da mista contasse as discursivas. Quem prova essa regra é `cadernos.int.test.ts › o caderno de cada aluno só tem as objetivas…` (a lista `/papel/folhas` devolve `questoes` igual a 3) e `cadernos-em-pdf.test.ts › a folha de respostas segue só com as objetivas…`. Vale citar esses dois na linha "a leitura da mista" da tabela, e opcionalmente montar a geometria a partir do `questoes` da resposta da API.
2. **Caso que falta:** não há teste do aviso de IA na folha das discursivas para a versão adaptada aplicada no papel (o `else` de `escritoAMao`, cuja origem foi escrita por modelo). A expressão já tem teste no artefato. Um caso em `cadernos.int.test.ts` fecharia a junção nova de `folhas.repository.ts:140`.
3. **Duração na falha:** "a duração também sai quando o gerador falha" só cobre os cadernos, porque o gerador das discursivas não é injetável. Como o `#comVaga` é compartilhado, o risco é baixo, mas injetar o gerador permitiria um caso com `documento: discursivas`.
4. **O caso da medida** afirma só `%PDF-`. Está correto para uma medida, mas uma asserção sobre o número de páginas (140 e 11) evitaria regressão silenciosa no pior caso.

Arquivos principais:
- tasks/prd-assistente-e-papel-na-discursiva/5_task.md
- apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts
- apps/api/src/atividade/prova-no-papel/discursivas-em-pdf.test.ts
- apps/web/src/areas/professor/prova-no-papel/leitor/conjunto-da-mista.test.ts

## tenancy-guardian · 2ª rodada · APROVADO · 2026-12-13 04:38:59 · `tasks/prd-assistente-e-papel-na-discursiva/5_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nova nesta rodada. A fixture `criarVersaoAdaptada` (`apps/api/test/atividade.fixture.ts:85`) continua gravando o `artefato` com `escola_id` e `ano_letivo_id` da escola do teste. A mudança dela só troca a base do conteúdo.

Queries verificadas:
- `AtividadeAplicadaService.aplicar` (`apps/api/src/atividade/atividade-aplicada/atividade-aplicada.service.ts:122-134`): a recusa de `correcaoCega: true` no papel saiu de `escolhasDaDiscursiva` e foi para a linha 128. Ela continua depois de `artefatoParaAplicar` (lido com escopo) e de `canAplicarNaTurma`. Assim, artefato ou turma fora do alcance ainda responde `NAO_ENCONTRADO` antes de qualquer `ENTRADA_INVALIDA`, e o erro de validação não revela que o recurso de outra escola existe. O escopo continua vindo do repository, nunca do corpo.
- `escolhasDaDiscursiva` mudou só no comentário e na retirada do `throw`. Nenhuma query nova.
- O novo caso em `cadernos.int.test.ts:665-671` lê o banco direto só para preparar e conferir o teste (`select … where id = $1`). Não é código de produção.

Teste de isolamento: presente e efetivo. Esta rodada não alterou `prova-no-papel-isolamento.int.test.ts` nem as cláusulas de escopo dos repositories. O que foi aprovado na 1ª rodada continua valendo.

Bloqueantes: nenhum. A 1ª rodada não exigiu correção.

Recomendações:
- A recomendação da 1ª rodada sobre a dependência de duas camadas (a cláusula `atividadeAplicada.escolaId` e `comVinculoConfirmadoDoProfessor`, que amarra a escola à linha e não ao token) foi registrada no `TODO.md`, como pedido. Continua em aberto para a retro.

## infra-guardian · 2ª rodada · APROVADO · 2026-12-13 04:39:08 · `tasks/prd-assistente-e-papel-na-discursiva/5_task.md`

```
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
- O cenário de carga dos dois PDFs do papel (três professores imprimindo às 7h20) continua só no TODO.md. Ele precisa entrar no k6 "impressão às 7h20" quando a prova-no-papel 4.0 chegar. A geração segue síncrona no request, apoiada só nas medidas de apps/api/src/atividade/prova-no-papel/discursivas-em-pdf.test.ts. Agora essas medidas também conferem o número de páginas do pior caso (140 e 11).
- Pela nota da 11_task.md, os dois PDFs do papel dividem uma única vaga por usuário. A tela da 11.0 precisa baixá-los um depois do outro, ou respeitar o `Retry-After`. Se disparar os dois juntos, o professor recebe `429 PDF_OCUPADO` no segundo.
```

Nesta rodada auditei só o diff da r2. A rodada 1 não exigiu nenhuma correção.

- **Recusa da correção cega no papel** (apps/api/src/atividade/atividade-aplicada/atividade-aplicada.service.ts:128): é uma conferência só em memória. Roda dentro da mesma transação, depois da leitura do artefato pelo repository com o escopo da escola e antes de qualquer gravação. Não abre corrida e não faz consulta a mais.
- **Mudança no `escolhasDaDiscursiva`**: só saiu de lugar e ficou depois de todas as conferências. O que ele grava não mudou.
- **Fixture `criarVersaoAdaptada`**: sem `base`, ela produz o mesmo conteúdo de antes. Os 18 testes que já a chamavam não mudam de comportamento.
- **Novo caso de integração em cadernos.int.test.ts**: roda contra o banco de teste e não chama provedor de IA.

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-13 04:39:13 · `tasks/prd-assistente-e-papel-na-discursiva/5_task.md`

VEREDITO: APROVADO

Esta é a 2ª rodada. Auditei só o diff `.processo/ordens/5_task-r2.diff` e o que ele afeta. A 1ª rodada não deixou bloqueante, então não havia correção exigida a conferir.

Campos pessoais tocados: nenhum novo. O diff não muda migration, schema nem DTO de saída.

Fora da tabela de dados do docs/lgpd.md: nenhum. Continua pendente a recomendação da 1ª rodada de registrar a folha das discursivas no `docs/lgpd.md`. Ela foi encaminhada à subtarefa 8.5.

Autorização por objeto: ok. A recusa de `correcaoCega: true` no papel saiu de `escolhasDaDiscursiva` e foi para `apps/api/src/atividade/atividade-aplicada/atividade-aplicada.service.ts:128`. Agora ela vem depois da conferência de alcance da linha 125. Na ordem anterior, quem não alcança o artefato ou a turma podia receber `ENTRADA_INVALIDA` antes do `NAO_ENCONTRADO`. Agora recebe sempre `NAO_ENCONTRADO`, o que fecha esse oráculo e fica de acordo com o item 6 da regra 20. `escolhasDaDiscursiva` (linha 133) também passou a rodar depois da conferência dos alunos do tempo adicional. Antes de passar por todas as conferências, nada é gravado.

Logs: limpos. O diff não acrescenta nenhuma chamada de log.

Auditoria: presente. O diff não cria leitura por coordenação ou rede, exportação, mudança de nota nem mudança de permissão.

Envio externo: nenhum. O PDF é gerado no servidor, sem modelo de IA. O caso novo em `cadernos.int.test.ts:665-671` só prova que a versão adaptada de uma atividade escrita por modelo continua saindo com o aviso de IA: a origem é que responde.

Seed/fixture: sintético. `criarVersaoAdaptada` em `apps/api/test/atividade.fixture.ts:84-99` passou a aceitar um `base`. Os títulos são sintéticos ("Mista sintética adaptada", "versão adaptada sintética"). A adaptação é gravada como `tipos: ['fonte_ampliada']`, sem nenhum diagnóstico, como pede a D35. A justificativa também é sintética.

Bloqueantes: nenhum.

Recomendações:
- O `TODO.md` agora registra a pendência do dossiê (D61) sobre não haver correção às cegas no papel. Esse destino é suficiente, e não peço nada a mais nesta tarefa.
- Na 11.0, a tela não deve mandar `correcaoCega: true` no modo papel. O `11_task.md` já anota isso.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-13 04:39:29 · `tasks/prd-assistente-e-papel-na-discursiva/5_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum novo nesta rodada. O diff não toca `Nota`, a correção nem o lote. Todos com autor humano? Sim, como na 1ª rodada.

Decisão autônoma sobre aluno: ausente.

Aprovação registrada: ok. O caso novo em `cadernos.int.test.ts:665-671` aplica uma versão adaptada com entrega `aprovada`. A regra de que só se aplica o que foi aprovado continua valendo, e a única exceção segue sendo a do tutor (D47).

Supervisão do tutor: ok. O diff não toca o tutor.

Autonomia declarada e visível: sim. Não mudou nesta rodada.

O que conferi no diff desde a rodada aprovada:
- **`atividade-aplicada.service.ts:127-128`**: a recusa de `correcaoCega: true` no papel saiu de `escolhasDaDiscursiva` e foi para o `aplicar`. Fica depois da checagem de escopo e de vínculo, que responde `NAO_ENCONTRADO` igual nos dois casos, e antes de qualquer gravação. `escolhasDaDiscursiva` (linhas 79-84) continua gravando `correcaoCega: false` no papel. O que a regra 70 pede não muda: nada grava nota, conceito ou pré-correção, e a discursiva segue fora da IA (D55). As duas mutações em `5_task.md` acompanham a linha nova.
- **`cadernos.int.test.ts:665-671`**: este caso reforça o item 4a. Uma versão adaptada sem execução própria, feita de uma atividade escrita por modelo, sai na folha das discursivas com `AVISO_DE_IA_NO_PDF`, e o aviso vem da origem. A mutação registrada em `artefato.repository.ts:67` (comparar `execucaoId` com o próprio artefato em vez de com `artefatoDeOrigem`) faz esse caso falhar, então a regra "saída de IA rotulada como IA" tem teste que a prova.
- **`apps/api/test/atividade.fixture.ts:120-122`**: `criarVersaoAdaptada` ganhou o parâmetro `base`. O padrão é o mesmo conteúdo de antes, com o título trocado depois, então os outros 20 chamadores ficam iguais.
- **`discursivas-em-pdf.test.ts`**: só passa a fixar quantas páginas tem o pior caso. Não afeta a regra 70.
- **`TODO.md`, `11_task.md`, `5_task.md`**: os encaminhamentos estão bem registrados. A recomendação da 1ª rodada (aprovar o lote de uma mista no papel cai na recusa do gatilho do banco, não num erro tipado) foi para a 8.1. O texto do aviso de IA já estava no `TODO.md`. A falta de correção cega no papel vai para o dossiê (D61) pelo `TODO.md` e para a tela na 11.1.

Bloqueantes: nenhum.

Recomendações:
- Não chegar à `develop` sem a 8.0 (subtarefa 8.1): aprovar o lote de uma prova mista no papel tem que responder com erro tipado, não com a recusa crua do gatilho do banco. Já está encaminhado e repito só como lembrete.
- Na 11.0, a tela não pode mandar `correcaoCega: true` no papel, e o "sem correção cega" precisa vir com o porquê em português comum (o nome do aluno está na folha). Já está na 11.1 e no `11_task.md`.

Arquivos relevantes:
- apps/api/src/atividade/atividade-aplicada/atividade-aplicada.service.ts
- apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts
- apps/api/src/artefato/artefato.repository.ts
- apps/api/test/atividade.fixture.ts

## revisor-geral · 2ª rodada · APROVADO · 2026-12-13 04:39:41 · `tasks/prd-assistente-e-papel-na-discursiva/5_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido. O `conferir` respondeu "portão local válido para o código atual (typecheck, lint, segredo, dependencias, unidade, alvo)".
Bloqueantes: nenhum.

Nesta rodada auditei só o diff desde a rodada 1 (`.processo/ordens/5_task-r2.diff`) e o que ele afeta.

- **`atividade-aplicada.service.ts:128`:** a recusa de `correcaoCega: true` no papel saiu de `escolhasDaDiscursiva` e foi para o próprio `aplicar`. Ela continua depois do `NAO_ENCONTRADO` da linha 125, então o pedido sem alcance não fica sabendo pelo `ENTRADA_INVALIDA` que o artefato existe. Agora ela vem antes de `camposInvalidosDaProva` e da conferência dos alunos, e a função ficou pura. Os dois blocos de mutação em `5_task.md` trazem o texto da linha nova.
- **`cadernos.int.test.ts:668-674`:** o caso novo da versão adaptada mata a mutação nova de `escritoAMao` (`artefato.repository.ts`). A versão tem `execucao_id` nulo e a origem aponta uma execução, então a mutação tiraria o aviso de IA e a asserção da linha 673 falharia. O próprio teste confere a premissa na linha 671 (`execucao_id is null and origem_id is not null`).
- **`apps/api/test/atividade.fixture.ts:85`:** o novo parâmetro `base` tem valor padrão e o título continua sobrescrito como antes. As chamadas que já existiam em outros módulos não mudam de comportamento.
- **`discursivas-em-pdf.test.ts`:** a medida agora fixa o número de páginas (140 e 11), e a folha não pode encolher sem alguém ver.
- **`11_task.md`, `TODO.md` e a tabela de recomendações:** só registram para a tarefa seguinte e para a retro, sem código novo. Não invadem a 11.0.

Recomendações:
- **`cadernos.int.test.ts:669-670`:** `geradaDaOrigem?.origem as string` só cala o compilador. Se a consulta voltar vazia, o erro aparece longe dali, dentro da fixture. Prefira afirmar antes `expect(geradaDaOrigem).toBeDefined()` ou usar o `artefatoDoModelo` do `beforeAll` como variável do `describe`. Assim a releitura no banco sai.
- **`atividade-aplicada.service.ts:91`:** o comentário da classe ainda diz que no papel "o pedido que a liga é `ENTRADA_INVALIDA`". É verdade, mas agora quem faz essa checagem é `aplicar`, não `escolhasDaDiscursiva`. Vale ajustar na próxima vez que alguém mexer no arquivo, para quem lê ir direto ao lugar certo.

## test-engineer · 2ª rodada · APROVADO · 2026-12-13 04:40:24 · `tasks/prd-assistente-e-papel-na-discursiva/5_task.md`

VEREDITO: APROVADO

**Cenários exigidos:** nesta rodada são os que o diff toca.
- No papel, `correcaoCega: true` é recusado. A conferência saiu de `escolhasDaDiscursiva` e passou a ser feita direto no service, logo depois do 404 de alcance.
- A versão adaptada de uma atividade escrita por modelo, que não tem execução própria, sai com o aviso de IA.
- Na medida do PDF, o número de páginas do pior caso fica preso, para que a folha não encolha sem ninguém ver.
- A fixture `criarVersaoAdaptada` aceita um conteúdo base e continua dando o mesmo resultado para quem já a usava.

**Cobertos:**
- **A recusa de `correcaoCega: true` no papel:** a conferência mudou de lugar, mas a ordem em relação às outras não mudou. Ela continua depois do 404 de alcance e antes de `camposInvalidosDaProva` e da gravação. Os dois blocos de mutação foram apontados para o texto novo, que confere com `atividade-aplicada.service.ts:128`. Três casos cobrem a regra, em `aplicar-com-discursiva.int.test.ts:118`, `:132` e `:142`: mista, só redação e só objetiva, sem gravar nada; no computador vale; e o 404 igual para quem não alcança a atividade. Rodei o arquivo: 16 de 16 passaram.
- **O aviso de IA na versão adaptada:** o caso novo está em `cadernos.int.test.ts:668`. Ele afirma a premissa (`execucao_id is null and origem_id is not null`) e depois o resultado (`AVISO_DE_IA_NO_PDF` no texto do PDF). A mutação nova troca a origem pelo próprio artefato no ramo `else` de `escritoAMao`. Ela confere com `artefato.repository.ts:67` e deixa o caso vermelho pelo motivo certo: sem a origem, a versão adaptada é lida como escrita à mão e o aviso some. Rodei o arquivo: 32 de 32 passaram.
- **A fixture:** quem chama sem o novo parâmetro recebe exatamente o mesmo conteúdo de antes (o `conteudoDeTeste` padrão com o título sobrescrito). Os outros nove arquivos que usam a fixture não mudam de comportamento.
- **A medida:** `discursivas-em-pdf.test.ts` agora afirma 140 e 11 páginas. O número de páginas não depende da velocidade da máquina, e nenhum tempo de parede vira asserção. Rodei o arquivo: 17 de 17 passaram, com 140 e 11 páginas.
- **Tabela de testes do `5_task.md`:** as duas linhas alteradas citam testes que existem pelo nome. Na linha da leitura da mista, os itens juntados por ponto e vírgula têm cada um o seu teste: `cadernos.int.test.ts:625` afirma `questoes` 3, e o teste de `cadernos-em-pdf.test.ts` está citado.
- **Fora dos testes:** não há `.skip` nem mock de coisa nossa, e nenhum dos casos alterados chama provedor de IA. O diff não traz operação nova que possa rodar duas vezes ao mesmo tempo.

**Bloqueantes:** nenhum.

**Recomendações:**
1. Falta o caso contrário do ramo `else` de `escritoAMao`: a versão adaptada de uma atividade escrita à mão, sem execução própria, sai sem o aviso. Hoje a mutação `else false end` passaria despercebida. Essa cláusula já existia antes desta tarefa, então não bloqueia, mas o caso fecha o ramo nas duas direções.
2. A terceira chamada de `medir`, a dos 45 cadernos da mista (`discursivas-em-pdf.test.ts`, depois da linha 191), ficou sem `esperadas`. Pela mesma razão das outras duas, vale prender as 225 páginas que ela mede hoje.
3. O comentário de `escolhasDaDiscursiva` (`atividade-aplicada.service.ts:76`) ainda diz que "No papel a correção cega fica `false`". Vale dizer também que o pedido com `true` já foi recusado antes, na linha 128, para quem ler só a função não achar que o `true` vira `false` em silêncio.

Arquivos lidos:
- `.processo/ordens/5_task-r2.diff`
- `apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts`
- `apps/api/src/atividade/discursiva/aplicar-com-discursiva.int.test.ts`
- `apps/api/test/atividade.fixture.ts`
