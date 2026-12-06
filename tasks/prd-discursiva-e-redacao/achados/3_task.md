# Achados das revisões — `tasks/prd-discursiva-e-redacao/3_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-05 22:35:17 · `tasks/prd-discursiva-e-redacao/3_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nova nem migration nesta tarefa. A tabela `artefato` já tinha `escolaId` e `anoLetivoId`. O `escritoAMao` vem do alias `artefato_de_origem`, que é ligado por `escolaId`, `anoLetivoId` e `id` em `apps/api/src/artefato/artefato.repository.ts:102`. Esse alias veio da tarefa 2.0 e esta tarefa não o altera.

Queries verificadas: `ArtefatoService.pdf` (`apps/api/src/artefato/artefato.service.ts:326-343`). A única mudança é passar `lido.escritoAMao` ao gerador. Esse valor vem de `ArtefatoRepository.porId`, que usa `#noAlcance`: a escola e o ano vêm do contexto (`requireEscolaId()`, `requireAnoEmCurso()`), e o vínculo confirmado do professor é conferido na turma e na disciplina do próprio artefato. `pdf-do-artefato.ts` é função pura: recebe só o conteúdo já alcançado e o mapa de fontes, e não lê o banco. Nenhum endpoint novo. Nenhum parâmetro de `escolaId` vindo do corpo ou da query. Nenhum `@Unscoped()` novo. Nada desta tarefa toca a camada rede.

Teste de isolamento: presente e efetivo. A tarefa não cria módulo nem rota. A rota `GET /v1/artefatos/:id/pdf` já está no caso de isolamento de `apps/api/src/artefato/artefato.int.test.ts:239-260`. Ele testa a professora de B, a colega de outra turma, a professora de outra disciplina, a coordenação e o aluno, e exige 404 `NAO_ENCONTRADO`, a mesma resposta do id inexistente. O caso do ano anterior está em `artefato.int.test.ts:317-329`. Se a cláusula de escola, de ano ou de vínculo sair de `#noAlcance`, o PDF de A volta 200 para a sessão de B e o teste quebra. As discursivas e o `escritoAMao` saem do mesmo `porId`, então ficam cobertos pelo mesmo caso.

Bloqueantes: nenhum.

Recomendações:
- Em `apps/api/src/artefato/discursiva-a-mao.int.test.ts:386`, o bloco "o PDF (3.0)" poderia ter um caso de defesa em profundidade: a versão adaptada de um artefato escrito à mão da escola B, pedida pela professora de A, responde igual ao inexistente. Isso amarra o join `artefato_de_origem` ao escopo pelo lado do PDF. Hoje esse escopo só é provado pelo caso genérico do `porId`.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-05 22:35:29 · `tasks/prd-discursiva-e-redacao/3_task.md`

VEREDITO: APROVADO

A tarefa 3.0 só muda o que vai dentro do PDF de um artefato, que é um material escrito pelo professor. Ela não cria campo de pessoa, não escreve log, não manda nada para fora do sistema e não altera quem tem acesso. Rodei `npx vitest run apps/api/src/artefato/pdf-do-artefato.test.ts` e os 32 testes passaram. O teste de integração eu não rodei.

Campos pessoais tocados: nenhum. O PDF passa a mostrar enunciado, gênero, texto motivador, limite de caracteres, habilidade e a rubrica (critérios e níveis). Tudo isso faz parte do conteúdo do artefato, que o professor escreve. O único sinal novo que o PDF recebe é `escritoAMao`, um campo calculado de sim ou não (`artefato.repository.ts:75`). A página "Para o professor" mostra só os tipos de adaptação (`adaptacaoAplicadaSchema`: `tipos` e `tempoExtraPercentual`), sem aluno nem diagnóstico, como pede o D35. Os tipos ficam fora da folha do aluno, e o teste confere isso em `pdf-do-artefato.test.ts`, no caso "a versão adaptada do escrito à mão".

Fora da tabela de dados do docs/lgpd.md: nada, porque não há campo novo.

Autorização por objeto: ok. A rota e o `ArtefatoService.pdf` (`artefato.service.ts:331`) continuam lendo o artefato por `ArtefatoRepository.porId`. Essa leitura exige escola, ano letivo e vínculo confirmado do professor na turma e na disciplina do próprio artefato. O que é de outra pessoa ou não existe responde o mesmo `NAO_ENCONTRADO`. A junção nova com o artefato de origem (`artefato.repository.ts:101`) também se limita à mesma escola e ao mesmo ano, então `escritoAMao` não lê nada de outra escola.

Logs: limpos. Não há logger nem console em `pdf-do-artefato.ts` nem na linha alterada do service.

Auditoria: nada novo é exigido. O que mudou foi o conteúdo de um PDF que já existia, sobre material do professor. Não é dado de aluno nem alteração de nota, permissão ou aprovação.

Envio externo: nenhum. O PDF é gerado na hora, em memória, e nada é guardado. Os metadados continuam sem autor: o caso "a atividade com discursivas não tem de onde tirar autor" confere que não existe `/Author`.

Seed/fixture: sintético ("Tema sintético da redação", "Um bairro sintético ficou dois dias sem água", descrições "Descrição sintética de ...").

Bloqueantes: nenhum.

Recomendações:
- `pdf-do-artefato.ts:43`: hoje, quando `escritoAMao` não é informado, o PDF sai com o aviso de IA. É o lado seguro para a regra 70, item 4a, e o service passa o valor que vem do repository, que é sempre preenchido. Vale manter esse padrão se o campo virar obrigatório no contrato. Isso já está anotado no `TODO.md` para a tarefa 11.0.
- O texto do professor (enunciado, texto motivador, descrição da rubrica) vai ao PDF exatamente como foi escrito. Se em alguma tarefa da tela o editor for avisar para não pôr nome de aluno no enunciado, o mesmo aviso cobre o PDF. Não há bloqueio agora: os enunciados das objetivas já funcionavam assim.

Pergunta de fechamento: a resposta à secretaria não muda. Esta tarefa não guarda nada sobre aluno nem envia nada a terceiros, e o PDF é feito na hora sem ficar gravado.

Arquivos auditados:
- apps/api/src/artefato/pdf-do-artefato.ts
- apps/api/src/artefato/artefato.service.ts
- apps/api/src/artefato/artefato.repository.ts
- apps/api/src/artefato/pdf-do-artefato.test.ts
- apps/api/src/artefato/discursiva-a-mao.int.test.ts

## revisor-geral · 1ª rodada · APROVADO · 2026-12-05 22:35:31 · `tasks/prd-discursiva-e-redacao/3_task.md`

VEREDITO: APROVADO

Escopo: respeitado

Aderência à Tech Spec: ok. As duas divergências da tarefa estão escritas na `techspec.md` §7b(d) e nas duas linhas novas do `cenarios.md` §1: o à mão adaptado e pendente sai sem aviso de IA, e a atividade sem objetiva não tem página de gabarito, só a página "Para o professor" com os tipos de adaptação. A numeração das discursivas segue a §3, `questoes.length + índice + 1`. A medida da §7c, com 20 discursivas e rubricas 6 × 6, está no teste, com o mesmo teto de 2 s do caso de 20 objetivas. O pior caso escolhido está certo: 20 discursivas com enunciado de até 1.200 caracteres pesam mais que a redação, que vem sozinha.

Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)

Bloqueantes: nenhum

Recomendações:
- `apps/api/src/artefato/pdf-do-artefato.ts:349`: uma atividade gerada pela IA que ganhou discursivas escritas à mão sai com o `AVISO_DE_IA_NO_PDF`, que diz que todo o conteúdo foi gerado por IA. A tarefa pede isso na 3.2. Mesmo assim, o aviso afirma sobre as discursivas uma coisa que não aconteceu. O `TODO.md` já registra esse problema na tela, com marca item a item na 11.0, mas não registra o do PDF. Vale acrescentar ao mesmo item que o PDF também deve dizer quais itens a IA gerou.
- `apps/api/src/artefato/pdf-do-artefato.ts:268-270`: `escreverAviso` vira uma linha vazia quando o aviso não existe. Daria para decidir o aviso inteiro em `generatePdfDoArtefato`: o tipo seria `string | undefined`, calculado uma vez a partir de `rascunho` e `escritoAMao`. Hoje são dois ternários, nas linhas 348 e 349, e quem lê precisa juntar os dois para saber qual aviso sai.
- `apps/api/src/artefato/pdf-do-artefato.test.ts`, no caso do pior caso: a verificação `not.toContain('…')` só funciona se o pdfkit marcar o corte com reticências. Seria mais firme conferir o fim da última descrição de cada critério, por exemplo o trecho final de `Descrição 20.6.6`, e não só o começo dela.
- No `3_task.md`, a linha `--faltando: 3 linhas (30 blocos, 2 motivos)` da seção de mutações não diz quais são as três linhas sem bloco. A seção dá dois motivos para três linhas, então um leitor não sabe se alguma ficou sem motivo. A cobertura das mutações é do `test-engineer`; aqui é só uma questão de deixar o texto legível.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-05 22:36:24 · `tasks/prd-discursiva-e-redacao/3_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta tarefa. A mudança só gera o PDF a partir de `artefato.conteudo` e não grava nada no banco. Todos com autor humano? Sim, nenhum caminho novo.

Decisão autônoma sobre aluno: ausente.

Aprovação registrada: ok. A regra de `apps/api/src/artefato/artefato.service.ts:333-341` não mudou. A versão adaptada ainda pendente sai como rascunho, com a marca em toda página, e a rejeitada não sai. A tarefa só passou `escritoAMao: lido.escritoAMao` ao gerador do PDF.

Supervisão do tutor: ok. A tarefa não toca o tutor.

Autonomia declarada e visível: sim. A tarefa não muda nada nisso.

Bloqueantes: nenhum.

O que conferi:
- **A regra que tira o aviso de IA (4a) depende de um sinal confiável.** O `escritoAMao` vem do repository e não do contrato opcional (`apps/api/src/artefato/artefato.repository.ts:75`). É verdadeiro só para o artefato sem execução, ou para a versão adaptada de um artefato assim.
- **O sinal coincide com o que o modelo deixa de fazer.** O único caminho que grava artefato sem execução é `escrever`, que sempre grava `questoes: []` (`artefato.service.ts:254`). A edição de discursivas não acrescenta objetivas. A adaptação de uma atividade sem objetiva vai por `concluirSemModelo` (`apps/api/src/artefato/adaptacao.command.ts:46,68-72`), e nenhum modelo escreve essa versão.
- **Seed e expurgo não criam um falso "escrito à mão".** Nenhum seed fora de teste insere artefato. O expurgo de execução guarda a linha e só tira a pessoa (`packages/core/src/retencao/expurgo-da-escola.repository.ts:392`), então `execucao_id` não volta a ficar nulo.
- **Na dúvida, o aviso sai.** O padrão de `generatePdfDoArtefato` é `escritoAMao = false` (`apps/api/src/artefato/pdf-do-artefato.ts:333`). A atividade gerada que ganhou discursiva continua com o aviso, e há teste de unidade e de integração da rota para isso.
- **Nenhuma nota proposta em discursiva ou redação (D55).** O PDF traz enunciado, gênero, texto motivador, limite, habilidade e a rubrica que o professor escreveu. Não há campo de nota, soma nem conversão: o nível "120" sai como texto, e o teste confere que "Total", "Nota", "Conceito" e "pontos" não aparecem (`apps/api/src/artefato/pdf-do-artefato.test.ts:507-513`). Nenhum modelo é chamado.
- **Os tipos de adaptação ficam fora da folha do aluno (D35).** Eles vão numa página à parte, "Para o professor".
- **Supervisão não vira vigilância (itens 7 e 9).** Nada de sinal de comportamento nem métrica de professor. Os metadados do PDF seguem sem autor, e há teste para isso.
- **Os testes passam.** Rodei `npx vitest run apps/api/src/artefato/pdf-do-artefato.test.ts`: 32 de 32. O caso da rota está em `discursiva-a-mao.int.test.ts:364-382`. Não rodei esse teste de integração.
- **Sem tela nesta tarefa,** então não houve foto para conferir.

Recomendações:
1. O PDF agora tira o aviso de IA com base em "`execucao_id` nulo quer dizer que nenhum modelo escreveu". Isso hoje se sustenta por disciplina, e não por estrutura. Um caminho futuro que grave artefato sem execução e com conteúdo de modelo sairia sem aviso. Isso reforça o item já registrado no `TODO.md` (dono: Arquiteto): uma regra no banco para que `execucao_id is null` só exista com `origem_id is null` e zero objetivas.
2. No rascunho da versão adaptada de um artefato escrito à mão, saiu junto com o aviso de IA a frase "Ainda não foi aprovado: não entregue aos alunos". Sobra a marca "Rascunho — aguardando a aprovação da professora" em toda página. Vale avaliar um texto de rascunho sem menção a IA, que mantenha o "não entregue aos alunos".
3. O PDF sempre põe a rubrica na folha do aluno, sem olhar o `mostrarRubrica` da aplicação. Isso segue a spec (RF1, §3) e não fere a regra 70. Ainda assim vale que a 4.0 ou a 11.0 deixem claro ao professor que o PDF exportado leva a rubrica.
4. A atividade gerada com discursiva escrita à mão leva o aviso de IA no PDF inteiro, inclusive na parte que o professor escreveu. É um excesso de rótulo, não uma omissão, e já está no `TODO.md` para a 11.0 (marcar item a item). Quando a 11.0 fizer isso na tela, o PDF deve seguir a mesma regra.

## infra-guardian · 1ª rodada · REPROVADO · 2026-12-05 22:36:43 · `tasks/prd-discursiva-e-redacao/3_task.md`

VEREDITO: REPROVADO
Caminho quente tocado: nenhum dos listados. A rota síncrona de exportação de PDF (`GET /v1/artefatos/:id/pdf`) ficou mais cara.
Rate limit: ok. A rota passa pelo limite global por usuário e por escola. Ela não tem o limite de PDF por instância, usuário e escola que o PDF da prova no papel tem.
Fila e prioridade: problema.
Concorrência: protegida. A tarefa não cria escrita nem caminho de "busca, verifica, grava".
Índice e paginação: ok. Não há query nova. A leitura continua sendo `ArtefatoRepository.porId`.
Degradação de IA: não se aplica.
Migration: não se aplica.
Métrica e alerta: faltando. O PDF do artefato não mede duração nem atraso do event loop.

Bloqueantes:

1. **`apps/api/src/artefato/pdf-do-artefato.ts:333`, com o custo vindo de `escreverDiscursivas` (249) e `Folha.tabela` (191).**
   - **O que está errado:** o pior caso que a tarefa aceita (20 discursivas, rubricas 6 × 6, os textos no teto, fonte ampliada) prende o event loop da API num bloco só, de cerca de 300 ms por PDF nesta máquina. Na VPS deve passar disso.
     - Medi três vezes: 307 a 315 ms, e um `setInterval` de 1 ms não disparou nenhuma vez durante a geração. A medida foi um teste temporário, já apagado.
     - O caso de 20 objetivas inteiro, aquecimento e extração de texto incluídos, leva 104 ms no teste.
     - O gerador não cede o event loop, e a rota não tem limite de PDF por instância, usuário ou escola.
     - Às 10h, dez professores de escolas diferentes exportando ao mesmo tempo param a instância por uns 3 s. Nesse tempo travam a gravação de prova, o login e o streaming do tutor de todas as escolas. Isso viola a regra 80, item 3 ("uma escola não degrada outra"), e a regra 00, item 4.
     - A casa já tem critério escrito para PDF dentro da requisição (`docs/arquitetura.md`, "O PDF dos cadernos da prova no papel: síncrono enquanto couber"): acima de 2 s **ou de 100 ms de atraso do event loop** na medida, vira job.
     - A medida da tarefa (`pdf-do-artefato.test.ts:372`, assert em 397) confere só o teto de 2 s e não mede o atraso do event loop.
   - **Correção exigida:**
     - (a) Medir o maior trecho sem ceder no pior caso, no teste ou na medida registrada da §7c.
     - (b) Se passar de 100 ms, como passa hoje: o gerador cede com `setImmediate` entre uma discursiva e a seguinte, ou entre critérios, no padrão de `cederOEventLoop` (`cadernos-em-pdf.ts`). A rota entra atrás de um limite por instância, usuário e escola, no molde de `LimiteDoPdf`, com `429` e `Retry-After`. A outra saída é levar a exportação para job.
     - (c) Criar uma métrica de duração e de maior trecho sem ceder por `escola_id`, como `prova_papel.pdf.atraso_event_loop`.
     - (d) Registrar na linha "PDF" da `techspec.md` §7c o número medido e o limite que vale.

Recomendações:
- `pdf-do-artefato.test.ts:397`: o `not.toContain('…')` só pega o corte se o pdfkit marcar com reticências. Conferir também o trecho final da última descrição de cada critério.
- `discursiva-a-mao.int.test.ts`, bloco "o PDF (3.0)": incluir o caso da versão adaptada de um artefato escrito à mão da escola B, pedida pela professora de A, que deve responder igual ao inexistente.

## test-engineer · 1ª rodada · APROVADO · 2026-12-05 22:37:16 · `tasks/prd-discursiva-e-redacao/3_task.md`

VEREDITO: APROVADO

**Cenários exigidos:**
- **Caminho feliz.** Numa atividade mista, as discursivas saem depois das objetivas, com o número da §3, e cada uma com limite, habilidade e rubrica. A redação sai com tema, gênero, texto motivador e rubrica.
- **Aviso de IA.** O artefato escrito à mão sai sem o aviso em página nenhuma. A versão adaptada dele, ainda pendente, sai sem o aviso e com a marca de rascunho em toda página. A atividade gerada que ganhou discursiva continua com o aviso.
- **Casos de borda:**
  - discursiva sem gênero;
  - redação sem texto motivador;
  - discursiva sem habilidade;
  - atividade sem objetiva, que fica sem página de gabarito; a versão adaptada dela leva a página "Para o professor";
  - nível de rubrica com nome de número ("120"), sem soma e sem espaço para nota;
  - critério que cairia sozinho no pé da página;
  - descrição com 190 quebras de linha;
  - pior caso no teto, dentro do prazo da requisição.
- **Permissão e isolamento.** A rota do PDF e a autorização não mudaram e estão fora do escopo declarado. A tarefa não tem operação concorrente: o PDF só lê.

**Cobertos:** todas as linhas da tabela de testes da 3_task.md têm o seu teste, citado pelo nome, também os itens juntados por ponto e vírgula:
- linha 1: as quatro citações existem;
- linha 2 (a redação), linha 4 (o "120") e linha 6 (metadados sem autor): uma citação cada, todas presentes;
- linha 3: os dois testes de unidade e o de integração da rota;
- linha 5: o pior caso.

Os testes passam:
- `npx vitest run apps/api/src/artefato/pdf-do-artefato.test.ts`: 32 de 32 passaram.
- `discursiva-a-mao.int.test.ts -t "PDF"`: passou, com o Postgres do compose de teste.

Nas mutações, `node tools/processo/mutacoes.ts --faltando` lista só três linhas sem bloco. São as duas de `estilo.recuo ?? 0` e a de `this.documento.y += estilo.depois ?? 0`, em `pdf-do-artefato.ts:192`, `:201` e `:207`. As três são geometria e têm o motivo escrito no documento. Os 30 blocos chegam às cláusulas pelo motivo certo, e os blocos que declaram `falha:` apontam a asserção que distingue.

Não há `.skip`, teste comentado nem mock que esconda a regra. Na integração, o provedor de IA é o adaptador falso (`fila.falso()`), e nenhum teste chama provedor pago. As asserções leem o texto extraído do PDF, não a chamada.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **O teste da fonte ampliada não prova a parte da rubrica.** O nome dele é "a fonte ampliada da versão adaptada alcança as discursivas e a rubrica" (`apps/api/src/artefato/pdf-do-artefato.test.ts:180`). Ele só compara o número de páginas, e quem cresce são os enunciados. Se a chamada de `folha.tabela` passasse a usar `estilosDoPdf(false).item` (`pdf-do-artefato.ts:360`), o teste continuaria verde. O código hoje está certo: o pdfkit usa o `fontSize(estilo.tamanho)` do documento na célula sem `font.size`. Sugestões, por ordem: uma atividade com uma discursiva de enunciado curto e rubrica 6 × 6 com descrições longas, comparando páginas com e sem a fonte ampliada; ou um bloco de mutação nessa linha; ou tirar "e a rubrica" do nome.
2. **O pior caso não tem o maior texto que o schema aceita** (`pdf-do-artefato.test.ts:217`). Ele usa 20 discursivas com enunciado de 1.200 caracteres. A redação aceita tema de 600 e texto motivador de 3.000, cerca de 2.400 caracteres a mais por item, ou 16% a mais de texto. Com as rubricas no teto, o caso todo levou 705 ms, contando a extração do texto, contra o teto de 2 s. A folga é grande e não chega a bloquear, mas vale misturar redações com o motivador no teto, para o caso ser o pior de fato.
3. **A medida é de relógio real, contra 2 s**, no mesmo padrão do caso de 20 objetivas já existente. A folga hoje está entre 3 e 5 vezes. Registrar a duração no `MedidorDeTeste` deixaria a retro ver se a folga encolhe.
4. **Um único `it` de integração cobre três cenários** (`discursiva-a-mao.int.test.ts:45`): o original à mão, a adaptada pendente e a gerada com discursiva. Se falhar, a primeira asserção esconde as outras. Separar em três casos ajuda a diagnosticar e não muda o que se prova.

Arquivos auditados:
- `tasks/prd-discursiva-e-redacao/3_task.md`
- `apps/api/src/artefato/pdf-do-artefato.ts`
- `apps/api/src/artefato/pdf-do-artefato.test.ts`
- `apps/api/src/artefato/discursiva-a-mao.int.test.ts`
- `apps/api/src/artefato/artefato.service.ts`

## tenancy-guardian · 2ª rodada · APROVADO · 2026-12-06 00:27:04 · `tasks/prd-discursiva-e-redacao/3_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela ou migration nova nesta rodada. O PDF continua lendo `artefato` e, através de `fontesDoConteudo` e `gabaritoDoDocumento`, as tabelas de material e gabarito pelo `ArtefatoRepository`, com escopo. As novas chaves `rl:pdfa:u:<usuarioId>` e `rl:pdfa:e:<escolaId>` ficam no Redis e não guardam dado de domínio.

Queries verificadas: `ArtefatoService.pdf` (`apps/api/src/artefato/artefato.service.ts:329-345`):
- `porId` aplica o escopo antes de `exportacao.exportar`. Quem não alcança o artefato recebe 404 e não ocupa vaga.
- As leituras de fontes e gabarito passaram para dentro do callback `ler`. Elas continuam pelo repository e rodam no mesmo contexto da requisição.
- `ExportacaoDoPdf.exportar` (`apps/api/src/artefato/exportacao-do-pdf.ts:31-50`) tira `escolaId` de `requireEscolaId()` e o usuário de `requestSessao()`. Nada vem do cliente. A rota recebe só o `:id`, validado pelo `IdPipe` (UUID), e não aceita `escolaId` no corpo nem na query string.
- As métricas `artefato.pdf.duracao` e `artefato.pdf.atraso_event_loop` usam só o rótulo `escola_id`, e o teste exige que as chaves sejam exatamente `[ROTULO_ESCOLA]`.
- O log de recusa leva só ids.
- Não aparece nenhum `@Unscoped()` novo.
- Nada desta rodada toca a camada rede.

Teste de isolamento: presente e efetivo.
- `apps/api/src/artefato/discursiva-a-mao.int.test.ts`: a versão adaptada de um artefato escrito à mão da escola B, pedida pela professora de A, responde com o mesmo erro e o mesmo envelope do id inexistente. A dona do artefato consegue exportar. Sem o escopo de escola no `porId`, a professora de A receberia 200 e o teste quebraria. Com isso, a recomendação 2 da ordem r1 foi atendida.
- `apps/api/src/artefato/exportacao-do-pdf.int.test.ts:470`: com a instância cheia, o artefato de outra escola responde 404, e não 429. Isso prova que o limite não confirma a existência do id. Se a ocupação da vaga passasse para antes do `porId`, o teste quebraria.
- O teste "três por escola" mostra que uma escola com a cota cheia não recusa o pedido de outra escola. As vagas por escola são separadas pelo `escolaId` do token.

Bloqueantes: nenhum.

Recomendações:
- `apps/api/src/artefato/artefato.module.ts:148`: a vaga por usuário usa só a chave `usuarioId`, sem a escola. Um professor com vínculo em duas escolas divide uma única vaga entre as duas. Isso não vaza dado e é o mesmo critério dos cadernos. Mesmo assim, vale registrar na Tech Spec §7c que essa vaga é por pessoa, não por vínculo, para ninguém depois achar que é engano e "corrigir" a chave.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-06 00:27:19 · `tasks/prd-discursiva-e-redacao/3_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta rodada. O diff mexe só no PDF do artefato, no limite de exportação e nas métricas, e não cria nem altera nenhuma escrita em `Nota`, `correcao_discursiva` ou `devolutiva`. Todos com autor humano? sim, nada mudou aqui.

Decisão autônoma sobre aluno: ausente.

Aprovação registrada: ok.
- A versão adaptada pendente continua saindo com `MARCA_DE_RASCUNHO` em toda página. Quando foi a IA que gerou o conteúdo, sai também `AVISO_DE_IA_NO_RASCUNHO`, que diz "Ainda não foi aprovado: não entregue aos alunos".
- O caminho de aprovação não mudou.
- A exceção do tutor (D47) não aparece neste diff.

Supervisão do tutor: ok, fora do alcance do diff.

Autonomia declarada e visível: sim, não mudou.

**Na minha área:**
- **O aviso de IA no PDF agora é decidido num lugar só, e o resultado é o mesmo de antes.** A decisão fica em `apps/api/src/artefato/pdf-do-artefato.ts:374`: `escritoAMao ? undefined : rascunho ? AVISO_DE_IA_NO_RASCUNHO : AVISO_DE_IA_NO_PDF`. O plano continua com `AVISO_DE_IA_NO_PDF` próprio (linha 318).
- **Os testes ainda provam o aviso.**
  - Em `pdf-do-artefato.test.ts`: linhas 90, 163, 168, 178, 200 e 310 a 332.
  - Em `discursiva-a-mao.int.test.ts`, separados em casos próprios: o escrito à mão sai sem aviso; a versão adaptada pendente dele sai com a marca de rascunho e sem aviso; a atividade gerada pela IA que ganhou discursiva sai com o aviso.
- **O PDF continua sem nota ou conceito em discursiva e redação (D55).** O teste "o nível com nome de número sai como texto" (`pdf-do-artefato.test.ts:360-365`) continua no lugar. O diff não acrescenta campo, texto nem prompt que sugira nota.
- **Medir o professor não virou vigiar (regra 70, itens 8 e 9).**
  - `artefato.pdf.duracao` e `artefato.pdf.atraso_event_loop` têm só o rótulo `escola_id` (`metrics.ts:304` e seguintes).
  - O log `artefato.pdf_recusado` leva `escolaId`, `artefatoId` e o tipo do limite, sem o usuário (`exportacao-do-pdf.ts:36`).
  - O limite de um PDF por usuário só serve à vaga, no Redis. Não gera indicador nem lista nominal.
- **Recomendação 3 da rodada 1 atendida.** O item do `TODO.md` sobre o selo item a item agora diz que o PDF também deve dizer quais itens a IA gerou, pela mesma regra da tela, com dono na tarefa 11.0.
- **Recomendação 2 da rodada 1 atendida.** A versão adaptada de um artefato escrito à mão da escola B, pedida pela professora da escola A, recebe o mesmo `404` de um id que não existe (`discursiva-a-mao.int.test.ts`). A professora da escola B exporta o PDF normalmente.

Bloqueantes: nenhum.

Recomendações: nenhuma nova. O excesso de rótulo de IA no PDF da atividade gerada que ganhou discursiva escrita à mão já está registrado no `TODO.md` para a tarefa 11.0.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-06 00:28:32 · `tasks/prd-discursiva-e-redacao/3_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum

**O bloqueante da 1ª rodada (ordem r1, item 1) foi resolvido nas quatro partes:**
- **(a) Medida.** O pior caso confere `maiorTrechoMs < 100` em `pdf-do-artefato.test.ts`. A linha "PDF" da §7c registra 34 a 42 ms no maior trecho sem ceder, contra 307 a 315 ms antes.
- **(b) Ceder e limitar.** `escreverDiscursivas` cede antes de cada discursiva. A rota fica atrás de três limites, montados no módulo e aplicados pelo service: 2 por instância, 1 por usuário e 3 por escola, com vagas próprias (`rl:pdfa:*`) e resposta `429 PDF_OCUPADO` com `Retry-After`. O alcance é conferido antes de ocupar a vaga, e o teste prova o `404` com a instância cheia. As leituras de `ler()` rodam dentro do `try`, então a vaga volta mesmo quando a leitura falha. `artefato.controller.ts` não mudou.
- **(c) Métricas.** `artefato.pdf.duracao` e `artefato.pdf.atraso_event_loop` saem só com `escola_id`, têm painel e entram no teste do Prometheus.
- **(d) Registro.** A divergência está no `3_task.md`, na `techspec.md` §7c e em três linhas novas "§7c" do `cenarios.md`.

**As recomendações que a ordem pediu foram feitas:**
- Item 2: o caso da versão adaptada da outra escola existe, e a dona consegue exportar o mesmo id.
- Item 3: o `TODO.md` passou a cobrir também o PDF.
- Item 4: o aviso é decidido uma vez só, na linha `const aviso = escritoAMao ? undefined : rascunho ? …`.
- Item 5: o teste confere o fim da última descrição de cada um dos 120 critérios.
- Item 6: as linhas 205, 214 e 220 batem com `Folha.tabela`.
- Item 7: o caso da rubrica 6 × 6 com fonte ampliada ganhou bloco de mutação próprio.
- Item 8: o caso foi separado em três.

**Recomendações:**
- **Risco de derrubar o processo.** Em `apps/api/src/artefato/pdf-do-artefato.ts`, a promessa `terminou` é criada antes dos `await ceder()` e só ganha tratador no `return`. Se o documento emitir `error` durante uma cedência, a rejeição fica sem tratador e pode derrubar o processo. Em `cadernos-em-pdf.ts`, o mesmo caso é tratado com `terminou.catch(() => undefined)` e `documento.end()` no `catch`. Vale usar o mesmo padrão aqui.
- **Dois caminhos de import.** `cadernos-em-pdf.ts` passou a reexportar o que vem de `pdf-do-artefato.ts` (`export { cederOEventLoop, type Ceder }`). `prova-no-papel.service.ts` ainda importa por ele, e assim há dois caminhos para a mesma função. É melhor importar direto de `pdf-do-artefato.ts` e tirar a reexportação.
- **Dependência cruzada entre os módulos.** `artefato.module.ts` e `exportacao-do-pdf.ts` importam `LimiteDoPdf` e `ESPERA_DO_PDF_OCUPADO_SEGUNDOS` de `atividade/prova-no-papel/`, e `cadernos-em-pdf.ts` importa de `artefato/`. Vale mover o limite e a função de ceder para um lugar comum aos dois PDFs.
- **Nome em inglês.** `closeTrecho`, em `generatePdfDoArtefato`, mistura inglês num corpo todo em português. Sugestão: `fecharTrecho`.
- **Teto por instância não é somado.** O teto "2 por instância" é contado separado para os cadernos e para o artefato, porque cada um tem o seu `LimiteDoPdf`. Uma instância pode, portanto, gerar até 4 PDFs ao mesmo tempo. A §7c diz "vagas próprias", mas não diz que os tetos não se somam. Vale registrar isso por escrito.
- **Lista "Sem aplicar" sem registro.** A tabela "Sem aplicar" da ordem r1 manda três itens para o `TODO.md`, e nenhum deles aparece lá:
  - o aviso do editor sobre nome de aluno, que cobre também o PDF (11.0);
  - o texto do rascunho sem menção a IA (Arquiteto);
  - o PDF sempre com a rubrica, sem olhar `mostrarRubrica` (11.0).

  Além disso, a seção "Recomendações sem aplicar" do `3_task.md` está vazia. Registre os três antes do commit, se o hook não fizer isso.

## infra-guardian · 2ª rodada · APROVADO · 2026-12-06 00:29:28 · `tasks/prd-discursiva-e-redacao/3_task.md`

VEREDITO: APROVADO
Caminho quente tocado: deploy (o PDF do artefato gerado dentro da requisição da API)
Rate limit: ok
Fila e prioridade: ok
Concorrência: protegida
Índice e paginação: ok
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok
Bloqueantes: nenhum

As quatro exigências da 1ª rodada, conferidas na árvore de agora (ela bate com `82f360b8`, inclusive os dois arquivos não rastreados):

- **(a) Medida do maior trecho sem ceder.** O pior caso de `pdf-do-artefato.test.ts` confere `maiorTrechoMs < 100`, e o teste passa (37 de 37 verdes). Medi de novo à parte, com `setInterval` de 1 ms e `monitorEventLoopDelay`, num teste temporário em `/tmp/claude-1000/s/371565570451/scratchpad/medida/`, fora do repositório. O valor que o gerador informa bate com o atraso real do event loop:

  | Caso | Total | Maior trecho sem ceder |
  |---|---|---|
  | 20 discursivas, rubricas 6 × 6, textos no teto, fonte ampliada, rascunho | 312 a 340 ms | 37 a 41 ms |
  | 20 objetivas no teto | 27 a 36 ms | 27 a 36 ms |
  | 19 objetivas e 1 discursiva | 45 a 49 ms | 23 a 27 ms |
  | Redação sozinha no teto | 18 a 21 ms | 16 a 20 ms |

- **(b) Ceder o event loop e limitar a rota.** O gerador cede com `setImmediate` antes de cada discursiva (`pdf-do-artefato.ts`, em `escreverDiscursivas`). A rota passa por `ExportacaoDoPdf` (`exportacao-do-pdf.ts`), que usa o mesmo `LimiteDoPdf` dos cadernos com chaves próprias (`rl:pdfa:u` e `rl:pdfa:e`): 2 PDFs por instância, 1 por usuário e 3 por escola. A recusa devolve `429 PDF_OCUPADO` com o motivo e `Retry-After` (instância 10 s, usuário 5 s, escola 15 s).
  - A vaga é devolvida no `finally`, também quando o gerador falha.
  - O alcance é conferido antes de tomar a vaga (`artefato.service.ts`, em `pdf`): quem não alcança o artefato recebe `404`, e não `429`. O teste cobre isso com a instância cheia.
  - O web já trata `PDF_OCUPADO` com o motivo em `baixarPdf`.

- **(c) Métricas.** Foram criadas `artefato.pdf.duracao` e `artefato.pdf.atraso_event_loop`, em segundos e só com `escola_id`. Entraram em `METRICS_WITH_ESCOLA`, nos nomes do Prometheus e em dois painéis do Grafana. A recusa vai ao log `artefato.pdf_recusado` só com ids.

- **(d) Registro na Tech Spec.** A linha "PDF" da §7c traz o número medido, o critério para virar job (2 s no total ou 100 ms de atraso) e os limites que valem. As medidas que fiz conferem com ela.

As recomendações da rodada anterior também foram feitas: o fim da última descrição de cada critério é conferido, e entrou o caso da versão adaptada da escola B pedida pela professora de A.

Não rodei os testes de integração. Os ambientes de teste estavam ocupados por outras sessões. O portão registrado em `.processo/portao.json` inclui `exportacao-do-pdf.int.test.ts` nos alvos, mas não mostra o resultado.

Recomendações:
- Contar a recusa por `escola_id` e `motivo`, como faz o `prova_papel.pdf.recusa`, e escrever em `docs/runbook.md` um parágrafo sobre "PDF do artefato recusado ou lento", no molde do que existe para os cadernos (linha 1873). Hoje a recusa do artefato só aparece no log, e o operador não tem o recorte por motivo.
- Os PDFs de cadernos e de artefato têm cada um o seu teto de 2 por instância, então a instância pode gerar 4 PDFs ao mesmo tempo. Com a cedência isso não prende o event loop, mas um teto único por instância para os dois daria um número só para dimensionar a API.

## test-engineer · 2ª rodada · APROVADO · 2026-12-06 00:29:33 · `tasks/prd-discursiva-e-redacao/3_task.md`

**VEREDITO: APROVADO**

**Cenários exigidos (2ª rodada, sobre o diff de `d7a90ec` a `82f360b`):**
- O PDF do pior caso cede o event loop, e o maior trecho sem ceder fica abaixo de 100 ms.
- A cedência usa o `setImmediate` de verdade, e não só a função injetada.
- O maior trecho é medido certo: é o mais longo entre duas cedências, não conta a espera e inclui o trecho final, com o `end()`.
- Concorrência de verdade, com pedidos em paralelo:
  - um PDF por usuário, que é o clique duplo;
  - três por escola, com a outra escola passando;
  - dois por instância, com o padrão sem nada injetado.
  - Em cada recusa, `429 PDF_OCUPADO` com o motivo e o `Retry-After`.
- A vaga volta em toda saída: no sucesso, na recusa parcial e na falha do gerador.
- Permissão e isolamento: quem não alcança o artefato recebe `404`, e não `429`, mesmo com a instância cheia. A versão adaptada de um artefato escrito à mão da escola B, pedida pela professora de A, responde como o inexistente, e a dona a exporta.
- Métricas só com `escola_id`, o atraso em segundos, a duração também do PDF que falhou, e o log da recusa só com ids.
- As recomendações da 1ª rodada: a rubrica com fonte ampliada, a separação do `it` em três, e o fim da última descrição de cada critério.

**Cobertos:**
- **Cedência**, em `apps/api/src/artefato/pdf-do-artefato.test.ts`:
  - "cede o event loop antes de cada discursiva" conta as chamadas: três discursivas dão três, e só objetivas ou o plano dão zero.
  - "sem a função injetada, o que cede é o event loop de verdade" prova o `setImmediate`. Um `setImmediate` que gira prova a volta do loop de forma determinística.
  - "o maior trecho sem ceder é o mais longo…" usa relógio falso (`performance.now` com marcas fixas) e `toHaveBeenCalledTimes(6)`. Isso pega tirar o `Math.max`, tirar o reinício do `inicio` e tirar qualquer um dos dois `closeTrecho()`.
- **Pior caso:**
  - Confere o fim da última descrição de cada um dos 120 critérios, além da ausência de `…`.
  - O bloco "sem `await ceder()`" falha em `expect(maiorTrechoMs).toBeLessThan(100)`.
- **Limites**, em `apps/api/src/artefato/exportacao-do-pdf.int.test.ts`:
  - A `Porta` segura o gerador, então os pedidos ficam de fato em paralelo.
  - Os `zcard` provam que as vagas são as chaves `rl:pdfa:*` e não as dos cadernos.
  - "dois por instância" prova que o alcance é conferido antes do limite: dá `404` com a instância cheia.
  - "o gerador que falha devolve as vagas", na instância de 1, prova o `release` no `finally` e a duração medida também do PDF que falhou.
  - O valor injetado de 1.234 ms sai como 1,234 s, o que pega a troca de unidade.
  - O rótulo é só `escola_id`.
  - O log da recusa tem `toHaveLength(1)`, os ids, e nenhum título no log.
- **Isolamento**, em `apps/api/src/artefato/discursiva-a-mao.int.test.ts`:
  - A versão adaptada da escola B responde `naoEncontrado`, com a mesma forma de resposta de um UUID aleatório, e a dona exporta o mesmo id.
  - O `it` antigo virou três casos, cada um com o seu nome.
- **Fonte ampliada na rubrica:** o teste novo usa enunciado curto e rubrica 6 × 6, e tem bloco na linha do `folha.tabela`.
- **Tabelas e mutações:**
  - Cada linha nova da tabela "Testes que provam a regra" e das linhas §7c do `cenarios.md` tem o seu teste, citado pelo nome.
  - Rodei `node tools/processo/mutacoes.ts --faltando` contra a árvore. Só ficam sem bloco as três linhas de geometria do `Folha.tabela`, nas linhas 205, 214 e 220, agora identificadas com motivo, como a recomendação da 1ª pedia.
  - Nenhum `.skip`, `.only` ou `.todo`, e nenhum mock esconde a regra.
  - O modelo de IA é o adaptador falso (`fila.comModelo`), nunca provedor pago.
- **Árvore conferida:**
  - A árvore de trabalho é igual a `82f360b` nos arquivos da tarefa. Os dois arquivos novos, ainda sem commit, têm o mesmo hash da rodada.
  - O `3_task.md` só ganhou a tabela de Revisões.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **Não consegui rodar os testes aqui.** O `packages/shared/dist` está velho: foi gerado às 19:01 e o código-fonte é das 22:07, então o schema de lá não conhece `discursivas`. Por isso 15 casos de `pdf-do-artefato.test.ts` caem num `ZodError` ao montar o conteúdo, antes de qualquer asserção. Não rodei o build porque ele altera arquivos. A prova de que os testes passam fica com o portão, que monta a árvore antes.
2. **`pdf-do-artefato.test.ts`, no pior caso:** o `expect(maiorTrechoMs).toBeLessThan(100)` mede tempo real com folga de cerca de 2,5 vezes, porque a §7c registra de 34 a 42 ms. A casa tem precedente igual em `cadernos.int.test.ts:604`, e o relógio falso já prova a lógica do trecho, por isso não bloqueia. Se cair sob carga (como o teste da câmera em `aba50d77`), a saída é imprimir a medida, como o `[medida 4.0]` dos cadernos, e deixar a `ESTA_FORA_DO_TETO` para o portão de carga, sem afrouxar o número.
3. **Na atividade de 20 objetivas,** o teste usa `pdfDe` e descarta o `maiorTrechoMs`. Objetivas e plano nunca cedem (o próprio teste diz zero cedências), e a §7c diz que todo PDF de artefato vale pelo critério de 100 ms. Valeria conferir também ali que `maiorTrechoMs < 100`.
4. **Em `exportacao-do-pdf.ts`,** a afirmação "`ler` roda já sob as vagas: o recusado não faz as leituras" não tem teste. Por exemplo: o gerador segura o primeiro PDF, e um `ler` que conta chamadas não é chamado no segundo pedido, o recusado. É eficiência e não regra, por isso fica como recomendação.

Arquivos relevantes:
- apps/api/src/artefato/exportacao-do-pdf.int.test.ts
- apps/api/src/artefato/exportacao-do-pdf.ts
- apps/api/src/artefato/pdf-do-artefato.test.ts
- apps/api/src/artefato/pdf-do-artefato.ts
- apps/api/src/artefato/discursiva-a-mao.int.test.ts
- tasks/prd-discursiva-e-redacao/3_task.md
