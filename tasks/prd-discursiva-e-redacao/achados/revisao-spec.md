# Achados das revisões — `tasks/prd-discursiva-e-redacao/revisao-spec.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## frontend-reviewer · 1ª rodada · AJUSTES NECESSÁRIOS · 2026-12-05 16:17:01 · `tasks/prd-discursiva-e-redacao/revisao-spec.md`

VEREDITO: AJUSTES NECESSÁRIOS

Tela vista: não. A revisão é de spec, sem código desta funcionalidade e sem fotos. Li o `prd.md`, o `techspec.md` e o `cenarios.md`, e conferi o `docs/interface.md` nas regras R1 a R12 (R10 incluída), no seletor de escola e na validação do lote. A tela terá de ser vista na validação.

Estados: ok, com uma lacuna.
- O `cenarios.md` §6 exige carregando, vazio, erro e com dado em cada tela.
- O erro de gravação está coberto na Tech Spec §7c: "pode ter gravado", o texto fica no espelho, e a repetição é inofensiva por causa da `sequencia`.
- A tela Corrigir não diz o que mostra quando todas as respostas de uma questão estão em branco, nem quando não há resposta entregue. Veja a recomendação 1.

Acessibilidade: garantida só em parte. O `cenarios.md` §6 pede foco visível e rótulo em todo campo. A Tech Spec não diz como o contador e o "Resposta salva" são anunciados a leitor de tela. Também não diz que o grupo de rádio de cada critério tem legenda e navegação por teclado. Isso fica para o `docs/interface.md`, que a tarefa do editor escreve (§9). Veja a recomendação 2.

Chromebook fraco: ok, e a maior parte é "não se aplica".
- Corrigir mostra uma resposta por vez ("7 de 32"), então não há lista longa e a virtualização não é necessária.
- Não há imagem: a foto da folha discursiva está fora de escopo (D89).
- O texto fica no máximo em 5.000 caracteres e o corpo em até 20 KB.
- A gravação é em 3 s depois da última tecla, e a Tech Spec dimensiona a carga para 35 alunos (§7c).
- A rede cai por 30 s no cenário de carga.

Celular: parcial.
- A Tech Spec §9 diz "a 360 px, empilhado" e o `cenarios.md` §6 exige a foto a 360 px.
- Nada depende de hover, e nenhum fluxo exige o celular.
- Os alvos de toque ficam sem número. Eles são relevantes porque a rubrica do ENEM tem 5 critérios com 6 níveis, ou seja, 30 rádios. Veja a recomendação 2.
- O bloqueante 2 trata da regra de rolagem de tela de trabalho.

Ação oficial protegida: não, no desenho da tela. A regra no servidor está sólida: o gatilho `validacao_do_lote_discursivas_corrigidas` e o `DISCURSIVAS_PENDENTES`. Falta dizer o que a confirmação mostra (bloqueante 1).

Bloqueantes:

1. **Tech Spec §9 ("Aprovar") e §5 passo 6: a confirmação de aprovar e a de "Corrigir de novo" não dizem o que fica à vista.**
   - O que está errado: a spec só descreve "Faltam N discursivas" junto do botão travado. O registro da validação grava `apresentado.discursivas = { corrigidas, emBranco, cega, corrigidasPor[] }`, e `apresentado` é, por definição (D56 e `docs/interface.md:262`), o que foi mostrado ao professor. Nada na spec diz que a tela de aprovação ou o diálogo de confirmação mostra esses números. O registro pode então afirmar uma apresentação que a tela não fez, o que fere as regras 70.1 e 70.6.
   - O mesmo vale para "Corrigir de novo". Ele cria uma versão nova, substitui o lote aprovado e deixa o aluno lendo a versão anterior até a reaprovação (§5 passo 7). A spec não prevê confirmação nem a frase que diz isso.
   - Correção exigida: acrescentar à §9 que o diálogo "Aprovar o lote" mostra, antes do botão `oficial`, a turma e a avaliação, as discursivas corrigidas, as em branco, se foi às cegas e quem corrigiu. Esse conteúdo tem de ser o que alimenta `apresentado.discursivas`, com um teste que compara os dois (linha nova em `cenarios.md` §1, RF15).
   - Acrescentar também uma confirmação de "Corrigir de novo", que diz qual aluno e qual questão, que o aluno segue lendo a versão anterior e que o lote volta a pendente.

2. **Tech Spec §9 ("Corrigir"): a tela de correção não diz como cumpre a R10.**
   - A R10 (`docs/interface.md:1304`) diz que a tela de trabalho cabe a 1366 × 768 sem rolar a página.
   - A tela junta o texto de até 5.000 caracteres, até 30 rádios com descrição de nível de até 400 caracteres, a devolutiva de até 3.000 e o botão. Ela estoura a janela, e esse tipo de defeito já reprovou validações pelo mesmo motivo.
   - A spec só trata do 360 px. A PRD também não fala em 1366, então ninguém garante a medida.
   - Correção exigida: escrever na §9 que Corrigir é tela de trabalho. No computador, o texto e a rubrica rolam por dentro, em colunas, e o "Salvar e ir para a próxima" e o "7 de 32" ficam fixos no rodapé da tela. A 360 px a página rola só na vertical. Acrescentar ao `cenarios.md` §6 a medida de altura da página a 1366 × 768, com uma redação de 5.000 caracteres e a rubrica de 5 × 6, e a ausência de rolagem horizontal a 360 px.

Recomendações:
1. Corrigir, estados: dizer o texto de cada um. Vazio: "Nenhuma resposta nesta questão" com o próximo passo. Erro ao salvar a correção: a mesma regra do "pode ter gravado", que hoje só vale para o PUT do aluno em §7c. Rota aberta de outra escola: 404 com frase própria, ligada ao seletor da D87.
2. Nomear no `docs/interface.md`:
   - a medida de 44 px nas linhas dos rádios e no botão principal, e 24 px no círculo;
   - o anúncio do contador, com `aria-live="polite"` e sem anunciar a cada tecla;
   - o status "Salvando…" e "Resposta salva" com `role="status"`;
   - a legenda e o `fieldset` por critério.
3. Textos de erro, para o usuário final: `TEXTO_ACIMA_DO_LIMITE`, `TEMPO_ESGOTADO`, `CONFLITO`, `NIVEL_INVALIDO` e `DISCURSIVAS_PENDENTES` precisam de frase em português que diga o que fazer. Um exemplo é "Fechou o prazo. Vale o último texto salvo". Hoje a spec só dá os códigos. O PRD exige que o aluno veja por que o texto não entrou.
4. Seletor de escola: não se aplica diretamente, porque a tela herda a área do professor. Mesmo assim, escrever a linha "só a escola ativa (D87)" na §6 ou §9.
5. Rubrica longa: o limite de 400 caracteres por descrição de nível, a 360 px, empurra a tela para baixo. Considerar o nível escolhido ficar recolhível ou mostrar só o nome com a descrição aberta sob demanda.
6. O Tutor pausado em `aprovar.ts:141,151` e os textos que a mudança desmente (`AtividadesDaTurma.tsx:146`, `aprovar.ts:269`, `falaDaEntrega`) estão bem apontados. Falta ligar cada um a uma tarefa.

Arquivos lidos:
- `tasks/prd-discursiva-e-redacao/prd.md`
- `tasks/prd-discursiva-e-redacao/techspec.md`
- `tasks/prd-discursiva-e-redacao/cenarios.md`
- `docs/interface.md`

## pedagogia-reviewer · 1ª rodada · APROVADO · 2026-12-05 16:17:14 · `tasks/prd-discursiva-e-redacao/revisao-spec.md`

VEREDITO: APROVADO

Amostras avaliadas: 4 documentos (PRD, Tech Spec, cenários e o `revisao-spec.md` vazio). Auditei o desenho contra a lista "O que verificar". Não há texto de aluno nem saída de IA para amostrar, porque nesta fase a IA não gera nada.

**Item a item, com a seção da Tech Spec**

1. **Nível, série e turno: garantido, com folga.** O limite de 100 a 1.500 caracteres e o enunciado de até 1.200 (§3) servem ao 6º–9º e ao Ensino Médio. A redação de até 5.000 caracteres, com tema, gênero e texto motivador, serve à Camila (LP, 9ºA). A linguagem das telas ("Resposta salva", "faltam N caracteres", "7 de 32") é simples e adequada à idade (§9).
2. **Distratores: não se aplica.** Não há objetiva nova e nada é gerado.
3. **Gabarito: garantido onde existe.** As objetivas seguem pelo caminho da F6d, sem mudança (§1). O PRD §6 diz que o gabarito corrigido muda só as objetivas, e o `cenarios.md` §1 (RF16) prova que a reabertura recorrige as objetivas com o mesmo resultado.
4. **Alinhamento curricular: implícito, e com uma lacuna.** A habilidade da BNCC é opcional na discursiva (§3), mas o PRD §6 diz que o diagnóstico por habilidade fica só nas objetivas. O professor escolhe uma habilidade que nunca aparece em relatório algum.
5. **Correção de discursiva (a justificativa que o professor defende diante de um pai): garantida em parte.**
   - Garante: o nível por critério, com nome e descrição de nível (§3). A rubrica fica fixa desde o primeiro aluno (RF7), e cada correção tem autor e hora. Com isso o professor tem um critério escrito e imutável para citar.
   - Deixa implícito: a devolutiva é `text null` (§3). Não está dito se ela é obrigatória numa resposta com nível. Pode sair só uma grade de níveis, sem palavra alguma ao aluno.
6. **Tom: não se aplica à IA, já que quem escreve é o professor.** A Tech Spec não força nada sobre o texto da devolutiva, o que é correto (D55). O aluno lê a devolutiva assinada, sem soma, nota ou percentual (RF17, §9), o que evita desânimo por número.
7. **Tutor: garantido.**
   - O Tutor não oferece ajuda na discursiva (RF10, §9).
   - `turno.command` ignora `?questao=` de discursiva (cenários, RF10).
   - A guarda estática barra qualquer importação das tabelas fora do módulo `atividade/discursiva/` (§7b a).
   - Há teste de ponta a ponta com frase sentinela, que cobre `execucao_agente`, log, `apresentado` e relatório do lote (§7b b).
   - Não consegui testar o modo socrático. A política da turma nem entra aqui, porque o texto nunca chega ao Tutor.
8. **Recusa de escopo: não se aplica nesta fase.** Não há conversa nova.

**Correção cega: garantida no essencial.**
- A ordem vem de `md5(semente || aluno_id)` e a semente nunca sai da API (§4).
- A resposta não traz nome nem id (cenários, RF13).
- O nome só volta com o lote inteiro corrigido (RF13).
- O PRD §7 trata o aluno que escreve o próprio nome no texto: o sistema não lê o texto, o que é correto sob a D55.

**Problemas por categoria**
- Nível: nenhum.
- Gabarito: nenhum.
- Alinhamento curricular: o campo de habilidade sem destino.
- Justificativa de correção: devolutiva sem obrigatoriedade definida, e registro de "às cegas" ambíguo.
- Tom: nenhum.
- Tutor: nenhum.

**Exemplos concretos do que pode sair errado**
- A correção cega fica aberta depois do nome revelado. Quando a última discursiva é corrigida, `revelada` fica verdadeiro, mas a versão pendente ainda pode ser editada até a aprovação (§4, §5 passo 5).
  - O professor vê "Joana" e muda o nível dela.
  - O registro da validação ainda diz `cega: true` (§5 passo 6, RF15).
  - Em reunião com a família, isso é um registro que não reflete o que aconteceu.
  - O mesmo vale para a versão 2 da reabertura (RF16), feita já com o nome conhecido. O `cenarios.md` não define o valor de `cega` nesse caso.
- O resultado do aluno em branco não está definido. O RF14 diz "em branco, sem nível", mas nem o RF17 nem a §9 dizem o que o aluno lê. Ele pode ver uma rubrica toda vazia sem explicação, o que soa a punição.
- A numeração das discursivas é contínua (4, 5), mas se o professor usar o ENEM (níveis 0 a 200), o aluno vai somar de cabeça. Isso é inevitável e não é um defeito da spec.

**Ajuste sugerido no prompt ou na recuperação de contexto**
Nenhum prompt é afetado, porque não há IA. Os ajustes abaixo são na própria Tech Spec.

**Bloqueantes:** nenhum.

**Recomendações**
1. **`cega` por salvar.** Definir que `cega` é gravado a cada salvamento como `correcaoCega` da atividade E (não `revelada`). Assim a edição pós-revelação e a versão de reabertura gravam `false`, e o registro da validação (D56) diz a verdade. Acrescentar o cenário em `cenarios.md` §1, RF13 e RF16 (§4, §5).
2. **Devolutiva.** Decidir e declarar se ela é obrigatória com nível. Sugestão: avisar o professor ("sem devolutiva, o aluno só lê os níveis") em vez de travar, para a autonomia dele (§4, §9).
3. **Resultado do aluno em branco.** Escrever em §9 e RF17 o texto exato, por exemplo "Você não respondeu esta questão", sem rubrica vazia e com a devolutiva do professor, se houver.
4. **Habilidade na discursiva.** Remover o campo da F6c ou dizer onde ele aparece. Hoje é um campo que não leva a lugar nenhum (§3, PRD §6).
5. **Ordem dos níveis.** Declarar no editor que a ordem é do menor ao maior, e mostrá-la assim ao aluno. Hoje os níveis são só índices (`niveis smallint[]`) e a ordem é implícita.
6. **Rubrica escrita do zero.** Sem o Assistente (cortado para a F6f), a Camila escreve 5 critérios × 6 níveis à mão. Considerar um modelo estático e fixo, como o das 5 competências do ENEM, de conteúdo fixo e sem IA, e que o professor possa editar. Isso reduz a fricção sem violar a D55.
7. **Aviso ao aluno.** Dizer o que acontece quando a correção é reaberta depois de o aluno ter lido uma versão (o PRD diz que ele lê a anterior). Falta aviso de que existe uma versão nova, para não passar por inconsistência.
8. **Segunda chamada com poucos alunos.** Com 2 ou 3 alunos o lote próprio torna a correção cega quase transparente. Registrar a limitação no PRD §7.

Arquivos lidos, em `tasks/prd-discursiva-e-redacao/`: `prd.md`, `techspec.md`, `cenarios.md`, `revisao-spec.md`.

## tenancy-guardian · 1ª rodada · REPROVADO · 2026-12-05 16:18:45 · `tasks/prd-discursiva-e-redacao/revisao-spec.md`

VEREDITO: REPROVADO

Tabelas verificadas:
- `resposta_discursiva` e `correcao_discursiva`: as duas têm `escolaId*` e `anoLetivoId*`, e a FK composta para `tentativa_atividade` (§3). O desenho garante isso.
- `atividade_aplicada` ganha `mostrar_rubrica`, `correcao_cega` e `semente_da_cega`. Não se aplica: a tabela já tem escopo.
- `correcao` passa a aceitar `total = 0`. Não se aplica.
- `validacao_do_lote` é o destino da FK nova, e é nela que está o bloqueante.

Queries verificadas (pelo desenho, §4, §5, §6 e §7; ainda não há código):
- Leitura e escrita do aluno (`GET :id/prova`, `PUT :id/discursivas/:numero`, `meu-diagnostico`): a tentativa vem do token, nenhuma rota recebe `alunoId`. Garante (§6).
- Rotas do professor (`GET …/respostas`, `PUT …/respostas/:posicao`, `PUT /v1/artefatos/:id/discursivas`, `POST /v1/artefatos/a-mao`, `aprovar-lote`): escola e ano vêm do token, e a turma e a disciplina exigem vínculo confirmado. Nenhuma recebe `escolaId` no corpo ou na query (§4, §6). Garante.
- A trava do artefato com `for update`: o precedente `ArtefatoRepository.porIdTravado` e `lockParaTrocar` já trava dentro do escopo e responde `NAO_ENCONTRADO` antes de `CONFLITO`. Garante por precedente.
- Upsert do texto com `on conflict` no índice único que começa por `(escola, ano, …)`. Garante.
- Arquivo do titular, expurgo e eliminação: saem em cascata com a tentativa, sem query nova fora do escopo (§7). Garante.
- Camada rede: a guarda da §7b(a) só permite importar as tabelas em `atividade/discursiva/`, titular, retenção e schema. Assim a rede, a governança e o painel não alcançam o dado individual. Garante, com a ressalva da Recomendação 2.
- UUID: nenhum id novo vai para URL ou DTO. `numero` e `posicao` são posições dentro de uma aplicação que o professor já está autorizado a ver, e na correção cega o DTO não leva nem o id da tentativa. A chave primária das tabelas novas não está declarada (Recomendação 3).
- `@Unscoped()`: o desenho não introduz nenhum.
- Respostas de erro: 404 igual para id inexistente e id alheio (§6, `cenarios.md` §2). Garante.

Teste de isolamento: presente e efetivo.
- `cenarios.md` §2, `discursiva-isolamento.int.test.ts`, cobre toda rota nova e toda leitura que ganhou discursiva: id da escola B, turma sem vínculo, vínculo encerrado, pendente ou contestado, outro aluno, `posicao` de outro lote e id malformado.
- Inclui o teste no repository com o contexto da escola A e os ids da B, declarando que tirar o `eq(escolaId)` deixa o teste vermelho.
- Pelo HTTP sozinho, o vínculo esconderia a falta da cláusula. É o teste no repository que cobre esse caso.

Bloqueantes:
1. **Tech Spec §3, "Tabelas novas", `correcao_discursiva.validacaoId null (FK validacao_do_lote)`.**
   - **O que está errado:** a FK é de coluna única para `validacao_do_lote(id)`. Toda FK entre tabelas de escola no repositório é composta pela escola. Exemplos:
     - `validacao_do_lote_lote_da_aplicacao_da_escola_fk` em `packages/core/src/db/schema/validacao-do-lote.ts`
     - `correcao_lote` em `packages/core/src/db/schema/correcao.ts`
     - `contestacao_de_questao` → `gabarito_corrigido`
     
     Do jeito que está escrito, o banco aceita uma correção da escola A marcada como aprovada por uma validação da escola B, ou por uma validação de outra aplicação da mesma escola. Este segundo caso é o risco real na reabertura (RF16), que cria lote e validação novos. Hoje `validacao_do_lote` não tem chave única que aceite FK composta (só `id` e `(escola_id, entrega_id)`, na `0022`), então a spec precisa dizer como resolver.
   - **Correção exigida:** declarar na §3 a FK `(escola_id, validacao_id, atividade_aplicada_id)` → `validacao_do_lote (escola_id, id, atividade_aplicada_id)`, com o índice único novo em `validacao_do_lote` na migration `0075`. Acrescentar em `cenarios.md` §4 ou §2 o cenário do banco recusando `validacao_id` de outra escola e de outra aplicação, com a mutação "FK de coluna única".

Recomendações:
1. `cenarios.md` §2: incluir a mutação de tirar `eq(anoLetivoId)`, com uma aplicação do ano anterior da mesma escola. A §6 da Tech Spec cita o ano, mas o cenário só nomeia a escola.
2. §7b(a): a guarda conta só import. Ela deveria pegar também o nome da tabela em SQL cru, como as guardas C45 e F3 de `apps/api/test/architecture.test.ts`; sem isso, uma query crua da rede ou do painel passa pela guarda. A lista de exceções da guarda também não bate com o próprio desenho. `packages/core/src/atividade/encerramento.ts` (o `em_branco` com discursiva, §5.4), `fila-do-professor.ts`, `falaDaEntrega` e o `GET :id/correcao` (`discursivasPendentes`) precisam ler as tabelas, e estão fora da lista. Ou a spec acrescenta esses leitores à lista, ou diz que eles leem só pelo repository de `atividade/discursiva/`.
3. §3: declarar `id uuid primaryKey default uuidv7()` nas duas tabelas novas, como em `resposta_atividade`. Os gatilhos novos (`…_discursivas_corrigidas` e `…_aprovada_imutavel`) devem ler por `escola_id` e id, como os da `0023`.
4. §6 e §4, `PUT /v1/artefatos/:id/discursivas`: dizer se a edição é só do dono (`lockParaTrocar`, `criado_por`) ou de quem tem vínculo (`porIdTravado`). O precedente de editar conteúdo é só do dono. A §6 diz vínculo, o que abre a edição ao colega da mesma turma e disciplina. Isso fica dentro da escola, então não é vazamento entre escolas, mas a escolha deve ficar escrita.
5. §6: escrever "nenhum `@Unscoped()` novo", para a revisão de código ter contra o que conferir.

## privacy-guardian · 1ª rodada · REPROVADO · 2026-12-05 16:19:55 · `tasks/prd-discursiva-e-redacao/revisao-spec.md`

VEREDITO: REPROVADO

Tenho dois bloqueantes. O desenho está correto no essencial: nenhum texto vai a modelo, a correção cega guarda a semente fora da API, autorização por objeto com 404 igual, retenção e expurgo pelo caminho já existente, arquivo do titular sem o autor (D85). Os dois furos são a garantia estrutural de "nada vai à IA", que se contradiz, e o texto do aluno no navegador, que vai contra uma linha já escrita do `docs/lgpd.md`.

**Campos pessoais tocados:**
- `resposta_discursiva.texto`, de até 5.000 caracteres.
- `correcao_discursiva`: `niveis`, `devolutiva`, `cega`, `corrigida_por`, `corrigida_em`, `aprovada_em`.
- `validacao_do_lote.apresentado.discursivas`, com `corrigidasPor[]`, que são ids de professor.
- O texto não confirmado da resposta no `sessionStorage` do navegador (§7, última linha).

**Fora da tabela de dados do docs/lgpd.md:**
- As duas tabelas e a mudança na linha "Resposta de avaliação" estão previstas na §7 ("na 1.0"). Isso está certo, desde que entrem na mesma tarefa da migration `0075`.
- Fica de fora a linha "Escolha pendente da prova no navegador" (`docs/lgpd.md:77`). Ela diz "nunca nome, enunciado, **texto**", e a Tech Spec passa a guardar texto ali sem revisá-la. Detalhe no bloqueante 2.

**Autorização por objeto:** ok.
- A §6 e a §7 cobrem os casos. O aluno só alcança a própria tentativa. O professor só alcança aplicação de turma e disciplina com vínculo confirmado.
- O `cenarios.md` §2 troca o id em cada rota nova: escola B, turma sem vínculo, vínculo encerrado, pendente ou contestado, outro aluno, `posicao` de outro lote, id malformado. Todos devolvem o mesmo 404.
- A rede não tem rota nova, e a guarda da §7b a mantém longe das tabelas.

**Logs:** limpos no desenho. A §7 diz "só ids" e o `cenarios.md` §5 procura a sentinela no log capturado.

**Auditoria:** presente onde a regra exige.
- A reabertura grava `correcao_discursiva.reaberta`, por alvo e sem texto.
- A aprovação continua em `lote.aprovado`, com a validação (D56).
- O arquivo do titular baixado pela coordenação já é auditado (`titular.arquivo_baixado`).
- Não há leitura nova de dado de aluno pela coordenação ou pela rede.

**Envio externo:** nenhum. A §7b prova isso de dois jeitos: (a) uma guarda estática e (b) um teste de ponta a ponta com a sentinela, que olha `execucao_agente`, log, `apresentado` e o relatório do lote. A guarda (a), como está escrita, se contradiz e tem uma brecha (bloqueante 1).

**Seed/fixture:** sintético. O `cenarios.md`, no cabeçalho, pede nomes e textos inventados e `SENTINELA-<uuid>`.

**Bloqueantes:**

1. **§7b(a), em confronto com a §2 e a §5: a guarda "discursiva fora da IA" contradiz o desenho e deixa passar SQL cru.**
   - **O que está errado:** a guarda só aceita as duas tabelas em `apps/api/src/atividade/discursiva/`, no titular, na retenção e no schema. Mas o próprio desenho precisa ler as tabelas fora dessa lista:
     - `packages/core/src/atividade/encerramento.ts`, porque o `em_branco` passa a contar as discursivas. Esse arquivo roda também no worker, por `apps/worker/src/processors/encerrar-provas-vencidas.ts`, e a guarda diz que "pega o worker".
     - `correcao/` (`aprovarLote`, `discursivasPendentes`), `minha-atividade/` (o texto salvo em `GET prova`, `meu-diagnostico`), `fila-do-professor.ts` e `falaDaEntrega`.
   - **Consequência:** quem implementar vai alargar a lista sem critério escrito, e a garantia estrutural deixa de ser estrutural.
   - **A brecha:** a guarda olha só o *import* do objeto Drizzle. O código já usa SQL cru com nome de tabela: `packages/core/src/titular/leitura-do-titular.ts` faz `select … from resposta_atividade`, e há 31 `sql\`` em `ia/`, `tutor/` e `assistente/`. Assim, um `sql\`select texto from resposta_discursiva\`` num módulo de IA passa pela guarda.
   - **Correção exigida, na §7b e no `cenarios.md` §4:**
     - Listar a lista de permitidos completa e coerente com a §2: `atividade/discursiva/`, `atividade/correcao/`, `atividade/minha-atividade/`, `packages/core/src/atividade/` (encerramento), titular, retenção/expurgo, ciclo de vida e schema.
     - Listar também os proibidos, cada um com teste: `packages/core/src/ia/`, `apps/api/src/ia/`, `tutor/`, `assistente/`, `governanca/` (Analista) e os processadores de IA.
     - Fazer a guarda procurar também os nomes `resposta_discursiva` e `correcao_discursiva` em literais e templates SQL, com um caso de teste que injeta SQL cru num arquivo temporário em `ia/`.

2. **§7 (última linha) e §13: o texto da redação vai para o `sessionStorage` "como a alternativa", sem revisar a regra que hoje proíbe texto ali.**
   - **O que está errado:** a regra está escrita em dois lugares:
     - `docs/lgpd.md:77`: "nunca nome, enunciado, texto nem o e-mail".
     - O cabeçalho de `apps/web/src/api/espelho-da-fila.ts` (linhas 10-11): "**Só ids e números** (regra 20) … Nunca o enunciado, o nome nem texto". O `espelhoDaFilaSchema` (`packages/shared/src/atividade/prova.ts:111`) é estrito e só aceita alternativa.
   - **Não é "como a alternativa":** uma letra B não diz nada sobre o aluno. Até 5.000 caracteres de redação podem conter relato pessoal.
   - **Onde a exposição é maior:** o espelho **fica de propósito quando a sessão vence** (`docs/lgpd.md:77`). No Chromebook do carrinho, o texto continua legível no navegador até alguém entrar e a casca apagar o espelho dos outros donos.
   - **Correção exigida:**
     - (a) A Tech Spec declara a revisão desse invariante, com o motivo (regra 80, item 6: nenhum texto confirmado se perde).
     - (b) A §7 inclui a revisão da linha 77 do `docs/lgpd.md` na mesma tarefa: o texto não confirmado entra, com teto de caracteres, e a retenção diz se a sessão vencida continua sem apagar quando há texto, decidindo isso de forma explícita.
     - (c) O comentário do módulo e o esquema estrito mudam junto.
     - (d) O `cenarios.md` §5 ganha os testes do texto: outro `dono` entra e o texto é apagado sem ser mostrado; o "Sair" e a suspensão apagam o texto de todas as atividades; o texto nunca vai para o `localStorage`, para a URL ou para o log. Hoje só existe "some ao confirmar".

**Recomendações:**
- **Arquivo do titular, versões:** a §7 diz "a correção só aprovada". Escreva que entram **todas** as versões aprovadas, inclusive a substituída depois de uma reabertura, que o aluno chegou a ler. O precedente de `correcao` já faz isso com `substituida_por_nova_correcao`. Para a versão pendente, mostre a linha com a situação "em validação pelo professor" e sem conteúdo, como `correcao` faz hoje (`leitura-do-titular.ts:414-424`). Assim, o arquivo responde "tudo o que o sistema guarda" sem omitir que a linha existe.
- **Classificação de `correcao_discursiva`:** em `classificacao.ts`, ponha `corrigida_por` na ligação, como `correcao` faz com `destaque_aberto_por`, para que a correção entre no arquivo do professor. Diga também, na §3, que a coluna fica sem FK e sobrevive à eliminação do professor só com o id, como `destaque_aberto_por` e `confirmada_por`.
- **Teste de log com a sentinela:** inclua os caminhos recusados (`TEXTO_ACIMA_DO_LIMITE`, `TEMPO_ESGOTADO`, `NIVEL_INVALIDO`), não só o feliz. Confira também que o corpo do erro não ecoa o texto.
- **Reabertura no arquivo do aluno (D85):** avalie se `correcao_discursiva.reaberta` entra na lista por alvo do arquivo do aluno, porque é ato de outra pessoa que muda dado dele.
- **Coletor de erros:** o comentário de `apps/web/src/api/client.ts:15` manda futuro coletor de erros tirar `marcas`. Estenda a instrução ao texto da discursiva.
- **Matriz de papéis:** acrescente as rotas novas a `matriz.test.ts`, para provar que rede e coordenação não as alcançam.
- **Para o `conformidade-reviewer`, não para mim:** a §7b(d) diz que `mvp-tables.int.test.ts` "segue valendo como está". Só que a tabela nova tem a coluna `devolutiva`, que o teste proíbe nas tabelas do MVP. Vale dizer onde fica a prova de que essa devolutiva só tem autor humano.

**Pergunta de fechamento:** com os dois bloqueantes corrigidos, sim. O arquivo do titular traz o texto e a correção aprovada. A lista de compartilhamento fica vazia, e isso é provado pela sentinela e pela guarda. A guarda precisa fechar a brecha do SQL cru para que a resposta "para onde foi enviado" continue verdadeira nas próximas fases.

Arquivos lidos:
- tasks/prd-discursiva-e-redacao/techspec.md
- tasks/prd-discursiva-e-redacao/cenarios.md
- tasks/prd-discursiva-e-redacao/prd.md
- docs/lgpd.md (linha 77)
- apps/web/src/api/espelho-da-fila.ts
- packages/core/src/titular/leitura-do-titular.ts
- packages/shared/src/privacidade/classificacao.ts

## test-engineer · 1ª rodada · REPROVADO · 2026-12-05 16:20:29 · `tasks/prd-discursiva-e-redacao/revisao-spec.md`

VEREDITO: REPROVADO

**Cenários exigidos:**
- **Caminho feliz de cada RF que ficou na F6c:** RF1, RF2, RF3a, RF4, RF7 a RF17.
- **Os cinco casos de borda do PRD §7:** nome no texto, tempo esgotado, texto colado, segunda chamada, aluno transferido.
- **Os casos de borda do domínio que a funcionalidade alcança:**
  - aluno que faltou
  - professor de outra disciplina na mesma turma
  - nota alterada depois de lançada (RF16)
  - virada do ano
  - queda de rede
  - clique duplo em aprovar
- **Permissão:** aluno, coordenação e professor de outra disciplina, cada um tentando o que não pode (PRD §4).
- **Isolamento** de cada rota nova, incluindo a escola sem ano letivo em curso e o vínculo encerrado com outro aberto.
- **Concorrência em paralelo com ordem forçada** em toda escrita que pode chegar duas vezes.
- **A sentinela da IA, ponta a ponta** (§7b).

**Cobertos (garantidos no desenho, com teste e mutação na `cenarios.md`):**
- **RF1:** schema, limite, numeração e a atividade mista do começo ao fim.
- **RF2, RF3a e RF4:** cobertos inteiros.
- **RF7:** a rubrica escondida e a trava depois de aplicar.
- **RF8:** o texto relido, `TEMPO_ESGOTADO` e o e2e de queda de rede.
- **RF9 e RF10:** cobertos inteiros.
- **RF11:** a contagem no encerramento.
- **RF12:** autor, upsert, `NIVEL_INVALIDO`, os dois tetos de devolutiva e a correção invisível ao aluno.
- **RF13:** sem aluno no `GET`, ordem estável, a semente nunca sai pelas rotas do professor, revelação por lote, e a cega desligada.
- **RF14:** a resposta só de espaços.
- **RF15:** o service, o gatilho e o `apresentado` na mesma transação.
- **RF16:** sem `reabrir` dá `CONFLITO`, versão 2, `substituiId`, auditoria, reaprovação e a aprovada imutável.
- **RF17:** a rota, o contrato e o e2e.
- **§3 (Corridas):** 5 das 6 linhas estão certas, em paralelo com `esperarNaTrava` e nas duas ordens.
- **§4 e §5:** a guarda estática, a sentinela, `corrigida_por` só de pessoa, o arquivo do titular, o expurgo, o log e o espelho.
- **Isolamento:** escola B, turma sem vínculo, vínculo pendente e contestado, `posicao` de outro lote, id malformado e o repository com escopo trocado.

**Bloqueantes** (seção da Tech Spec ou da `cenarios.md`, o que falta e a correção exigida):

1. **Escola sem ano letivo em curso, sem cenário** (`cenarios.md` §2, Tech Spec §6). Nenhuma rota nova tem o caso. Já existe precedente em `prova-no-papel-isolamento.int.test.ts:138`, `segunda-chamada.int.test.ts:415` e outros.
   - Correção: incluir, para cada rota (`POST a-mao`, `PUT :id/discursivas`, o `PUT` do aluno, `GET …/respostas`, o `PUT` da correção, e a parte nova de `prova` e `meu-diagnostico`), "ano encerrado: `404` e nada gravado".

2. **Vínculo encerrado na turma e aberto noutra, e vínculo na mesma turma noutra disciplina** (`cenarios.md` §2). Hoje está escrito só "vínculo encerrado" e "turma sem vínculo". O furo comum é a consulta que acha o vínculo aberto da outra turma, ou que confere a turma sem conferir a disciplina. Precedentes: `prova-no-papel-isolamento.int.test.ts:106` e `contestacao/recusa.int.test.ts:436`.
   - Correção: os dois casos, nomeados em cada rota do professor, com `404` igual ao do inexistente.

3. **Os papéis do PRD §4 sem teste de permissão** (`cenarios.md` §2).
   - O aluno, inclusive o dono da resposta, chamando `GET …/respostas` e o `PUT` da correção.
   - A coordenação chamando essas mesmas rotas. O PRD diz que ela não lê texto, nível nem devolutiva em tela.
   - O professor chamando o `PUT` do aluno: o PRD diz "não pode mudar o texto do aluno".
   - Correção: cada um recebe `404` e nada é gravado.

4. **Envio e encerramento contra o `PUT` do texto** (Tech Spec §4 e §5.3, `cenarios.md` §1 RF8 e §3).
   - Na objetiva, a resposta depois do envio ou do encerramento é recusada com `ATIVIDADE_ENCERRADA`, e a recusa é decidida com a aplicação travada (`minha-atividade.service.ts:100`).
   - Na discursiva, o §4 só lista `TEXTO_ACIMA_DO_LIMITE` e `TEMPO_ESGOTADO`, e não há cenário de texto chegando depois do envio, nem depois do encerramento numa atividade sem relógio.
   - Também não há corrida "`PUT` de texto × encerramento". Sem ela, um texto pode entrar depois de o `em_branco` e as pendências terem sido calculados, e o gatilho da validação passa a cobrar a correção de um texto que a lista não mostrou.
   - Correção: o código de erro no §4; os dois cenários de recusa; e uma linha em §3 com ordem forçada nas duas ordens (o texto é gravado antes do encerramento ou é recusado). Mutação: conferir o estado antes da trava.

5. **Discursiva sem linha em `resposta_discursiva`** (Tech Spec §3 e §4, `cenarios.md` RF11 e RF14). O RF14 cobre só o texto vazio ou de espaços. O aluno que abriu a prova e nunca tocou na discursiva 5 não tem linha nenhuma.
   - Correção, num cenário só:
     - essa tentativa aparece em `…/respostas` como em branco, com `posicao`;
     - conta em `emBranco` e não em pendentes;
     - aceita devolutiva com `niveis` nulo.
   - E, ao lado, o aluno que faltou, sem tentativa, fica fora da lista e das contagens.
   - Mutação: listar só as linhas que existem na tabela.

6. **Casos de borda do PRD §7 sem teste previsto:**
   - **Segunda chamada.** Falta provar que o complemento tem lote próprio, semente própria e revelação calculada só pelas respostas dele. A Tech Spec também não diz se `mostrar_rubrica` e `correcao_cega` vêm da original. Com o padrão `true`, a segunda chamada mostraria uma rubrica que a professora escondeu. Correção: decidir isso no §3 ou no §5, e testar ao lado de `segunda-chamada.int.test.ts:314`.
   - **Aluno transferido com a discursiva aberta.** Correção:
     - o `PUT` dele depois de sair é recusado;
     - o texto já confirmado fica no lote da turma de origem, entra nas pendências e é corrigido pela professora de lá;
     - a professora da turma nova não alcança a tentativa.
     Precedente: `prova-no-papel/leituras.int.test.ts:406`.
   - **Aluno escreve o nome no texto.** Correção: o texto volta idêntico, e o teste de busca do RF13 exclui esse texto da busca pelo nome. Sem isso, o próprio teste fica contraditório.
   - **Texto colado.** É uso vedado, e a D57 pede que o vedado seja testado, não só ausente (regra 70, item 7). Correção: num teste de tela, colar no campo não mostra aviso e não chama nada além do `PUT` do texto.

7. **A regra 6 do PRD §6, o gabarito corrigido da F6d numa atividade mista, sem cenário.** Correção:
   - o lote recorrigido pela F6d leva as correções discursivas aprovadas;
   - aprovar não responde `DISCURSIVAS_PENDENTES`;
   - o aluno continua lendo a devolutiva;
   - e em §3, a corrida "reabrir × gabarito corrigido", que deixa um lote pendente só.

8. **A reabertura além da mesma resposta** (Tech Spec §5.7, `cenarios.md` RF16 e §3). Só "reabrir duas vezes a mesma resposta" está coberto. Faltam desenho e teste para:
   - Reabrir a resposta A e depois a B, com o substituto ainda pendente. Correção: um lote pendente só, como em `substituicao.int.test.ts:348`.
[… 49 linhas cortadas]

## infra-guardian · 1ª rodada · REPROVADO · 2026-12-05 16:20:31 · `tasks/prd-discursiva-e-redacao/revisao-spec.md`

VEREDITO: REPROVADO
Caminho quente tocado: prova | migration
Rate limit: ok
Fila e prioridade: ok (nenhum job novo; a reabertura recorrige no request, como a F6d, com até uma turma)
Concorrência: corrida em techspec §5 item 7 (reabertura) e em §4 (`posicao` usada como chave de gravação)
Índice e paginação: ok
Degradação de IA: não se aplica
Migration: compatível
Métrica e alerta: faltando

Bloqueantes:

1. **techspec §7c, linhas "Manhã de segunda" e "Métrica e carga": a carga foi medida para uma turma, não para a manhã.**
   - **O que está errado:** a spec conta 35 alunos em redação. O cenário de prova que já existe (`infra/k6/prova-online.js`) tem 2.100 alunos (10 escolas × 6 turmas × 35) e soma cerca de 117 req/s, com uma resposta por item a cada 18 s. A redação grava até 20 vezes por minuto por aluno e reescreve até 5.000 caracteres a cada vez. Na mesma escala, passa de 700 req/s, umas 6 vezes a objetiva, contra os mesmos 500 ms de p95. A queda simulada também é mais fraca que a de hoje: a API cai 30 s, contra 90 s no cenário existente. E o critério "fila vazia em 60 s" é diferente do `LIMITE_DA_VOLTA_S` que o cenário já usa.
   - **Correção exigida:**
     - declarar na §7c quantos dos 2.100 alunos estão em redação ao mesmo tempo;
     - colocar esse grupo no `prova-online.js`, com texto que cresce até o limite;
     - manter a API fora por 90 s e os critérios atuais: p95 do fluxo normal até 500 ms, `LIMITE_DA_VOLTA_S` e zero texto perdido, conferido contra `resposta_discursiva`;
     - se não passar, rever a cadência de 3 s.

2. **techspec §7c, linha "Métrica e carga": a gravação nova fica fora do alerta de prova lenta.**
   - **O que está errado:** a spec só põe a rota nova no painel. O alerta `infra/grafana/alertas/prova-put-p95.yaml` filtra `http_route="/v1/atividades-aplicadas/:id/respostas/:questao"`, a rota da objetiva. Uma gravação de redação lenta, que é justamente o caminho em que nenhuma resposta pode se perder, não dispara nada para quem opera sozinho.
   - **Correção exigida:**
     - incluir `PUT /v1/atividades-aplicadas/:id/discursivas/:numero` nesse alerta, ou criar um alerta próprio;
     - atualizar o parágrafo "Salvamento de resposta de prova lento" do `docs/runbook.md`;
     - citar os dois na §7c.

3. **techspec §5 item 7 (Reabrir) e cenarios.md §3: a segunda reabertura bate no índice único.**
   - **O que está errado:** reabrir chama `createLote` com `substituiId`. Se já existe um lote pendente na aplicação, a inserção viola o índice `entrega_um_pendente_por_aplicacao` (`packages/core/src/db/schema/entrega.ts:101`). Isso acontece quando o professor reabre um segundo aluno, ou quando o gabarito corrigido da F6d deixou um lote recorrigido esperando. O resultado é erro 500 ou recusa no caso mais comum de reabertura. O cenário §3 "Reabrir duas vezes" cobre só a mesma resposta.
   - **Correção exigida:**
     - com a aplicação travada, se já há lote pendente, a versão nova se prende a ele e nenhum lote é criado, como `corrigirLote` faz no ramo `pendente`;
     - acrescentar à §3 do `cenarios.md`:
       - reabrir dois alunos diferentes, uma vez em sequência e uma vez em concorrência: fica um lote pendente só, e a aprovação dele marca as duas versões;
       - reabrir com o lote recorrigido da F6d ainda pendente.

4. **techspec §4, parágrafo da `posicao`, e §6: a correção pode ser gravada no aluno errado.**
   - **O que está errado:** `posicao` é o índice na ordem `md5(semente || aluno_id)` sobre as tentativas da aplicação, e o `PUT …/respostas/:posicao` grava a correção por esse índice. Se o conjunto muda entre o `GET` e o `PUT`, o índice passa a apontar outro aluno. Isso acontece, por exemplo, quando a eliminação do titular apaga uma tentativa em cascata no meio da correção. É o padrão "busca e grava" sem conferência. O efeito: nível e devolutiva escritos sobre o texto de um aluno são aprovados e mostrados a outro aluno.
   - **Correção exigida:**
     - usar um identificador estável e opaco, por exemplo o próprio hash `md5(semente || aluno_id)` ou um HMAC, que continua sem levar ao aluno sem a semente, e deixar o número "7 de 32" só na tela;
     - ou fazer o `PUT` levar uma conferência que responda `CONFLITO` quando a resposta mudou;
     - cenário no `cenarios.md`: apagar uma tentativa entre o `GET` e o `PUT`; nada é gravado em outro aluno.

Recomendações:
- **Migration 0075, `semente_da_cega uuid default gen_random_uuid()`.** O default volátil faz o Postgres reescrever `atividade_aplicada` inteira sob `ACCESS EXCLUSIVE`. A tabela é pequena e o deploy é fora do horário, mas é melhor criar a coluna anulável e preencher depois, ou gerar a semente no `insert`. Para afrouxar o check de `correcao`, usar `NOT VALID` seguido de `VALIDATE`, que é o padrão já usado nas migrations do repositório.
- **§7c, "Migration e volta".** A volta que apaga as atividades com discursiva só vale enquanto o dado é sintético. Escrever no runbook e no `TODO.md` que ela expira antes da primeira escola real; a partir daí, ou o código anterior tolera `discursivas`, ou entra o pouso.
- **§5 item 2, a adaptação.** Dizer que o `concluir` de `apps/api/src/artefato/adaptacao.command.ts` copia as discursivas do `origem` relido com a trava, e não do `lido` do `preparar`. Acrescentar o cenário "edição das discursivas com a adaptação em andamento".
- **§5 item 4, a contagem de pendentes.** `falaDaEntrega` e `fila-do-professor.ts` precisam de uma consulta agregada por página da lista de entregas, não uma por item. Anexar o `EXPLAIN` na tarefa.
- **`GET …/respostas` não é paginado.** O limite é o tamanho da turma; declarar o teto na §4.
- **PDF gerado no request** (`apps/api/src/artefato/pdf-do-artefato.ts`). Com 20 discursivas e rubricas de 6×6 níveis são centenas de KB de texto: medir o tempo com o conteúdo no máximo. Também vale passar ao `conformidade-reviewer`: o aviso "gerado por inteligência artificial" sai no PDF de um artefato escrito à mão.
- **Volume no banco.** Reescrever o texto inteiro a cada 3 s gera WAL e inchaço de TOAST. Pôr o WAL por minuto no relatório da carga.

Arquivos citados:
- tasks/prd-discursiva-e-redacao/techspec.md
- tasks/prd-discursiva-e-redacao/cenarios.md
- infra/k6/prova-online.js
- infra/grafana/alertas/prova-put-p95.yaml
- packages/core/src/db/schema/entrega.ts
- packages/core/src/atividade/encerramento.ts
- apps/api/src/artefato/adaptacao.command.ts

## conformidade-reviewer · 1ª rodada · REPROVADO · 2026-12-05 16:21:44 · `tasks/prd-discursiva-e-redacao/revisao-spec.md`

VEREDITO: REPROVADO

Caminhos de escrita em Nota: nenhum. A F6c não cria `Nota` (D46, F17), e o teste `mvp-tables.int.test.ts:1211` continua exigindo que a tabela `nota` não exista. O equivalente nesta spec é `correcao_discursiva` (nível e devolutiva). A escrita vem só do `PUT …/respostas/:posicao`, com a reabertura criando a versão seguinte. Ela é sempre do professor da sessão: `corrigida_por NOT NULL` mais o gatilho da equipe (§3, §7b c) e o teste em `cenarios.md` §4. A spec não traz seed, job, importação nem webhook que escreva nela. Todos com autor humano? sim.

Decisão autônoma sobre aluno: ausente. "Em branco" é conferência de entrega, que a D55 permite (RF14, §5.4). Ele não dá nível e não decide nada sobre o aluno.

Aprovação registrada: ok. A IA não produz nada novo nesta fase (§8). O registro da validação (D56) ganha `apresentado.discursivas` (§5.6). A reabertura gera uma nova validação e fica na auditoria (§5.7). Rejeitar o lote com justificativa continua possível (`entrega.service.ts:56-58`), mas a spec não diz o que acontece com as correções discursivas depois disso (ver recomendação 1).

Supervisão do tutor: ok. O Tutor não aparece na discursiva (RF10). O `turno.command` não leva a discursiva (cenário RF10). Há uma guarda estática e um teste de ponta a ponta com frase sentinela (§7b a e b). A exceção da D47 não se estende a nenhum outro agente.

Autonomia declarada e visível: sim. Não há agente nem função nova. O texto da `correcao_de_objetiva` na governança fica desatualizado (ver recomendação 3).

Bloqueantes:

1. **Redação aparece com resultado numérico e com a assinatura da IA de correção** (item 8, D55; e saída de IA marcada como IA). Trechos: Tech Spec §3 (linha `correcao`, "check aceita total = 0"), §5.4 e §9 ("Resultado do aluno", "Aprovar").
   - **O problema.** Numa atividade só de discursiva ou de redação, a spec cria a `correcao` com `total = 0`, dentro de uma `entrega` da função `correcao_de_objetiva` (`correcao-de-objetiva.repository.ts:220`). O código atual exibiria:
     - para o aluno, "Você acertou 0 de 0 questões" sob `AgentSignature funcao="correcao_de_objetiva"` e "Correção aprovada por" (`apps/web/src/areas/aluno/Atividade.tsx:334-337`);
     - na tela Aprovar, "Corrigi pelo gabarito e somei os acertos por habilidade" sob a assinatura da IA (`apps/web/src/areas/professor/atividades/Aprovar.tsx:396-397`);
     - por aluno, "0 de 0 acertos" (`apps/web/src/areas/professor/atividades/aprovar.ts:132-135`);
     - no histórico do destaque de um lote posterior, "Redação X: 0 de 0 acertos" (`Aprovar.tsx:139`);
     - em "Como estou indo", na memória do Tutor, "0 de 0 certas" com barra (`apps/web/src/areas/aluno/ComoEstouIndo.tsx:35`).

     Ou seja, uma redação chega ao aluno e ao professor com uma contagem e com o selo de uma correção feita por IA. É o que a D55 e a N5 da AIA (`docs/aia/correcao-de-objetiva.md:118`) dizem que não acontece. A §9 só troca `AtividadesDaTurma.tsx:146`, `aprovar.ts:269` e `falaDaEntrega`, e o cenário RF17 só cobre a parte discursiva do resultado.
   - **Correção exigida.**
     - a) A §9 deve dizer que, com `total = 0`, nenhuma tela mostra resumo de acerto nem a assinatura ou o texto da correção por IA: resultado do aluno, Aprovar, histórico do destaque, "Como estou indo" e lista de trabalhos da memória do Tutor. O lote com `total = 0` sai do `historicoAprovado` e dos trabalhos da memória.
     - b) Na atividade mista, o bloco discursivo fica fora do bloco assinado pela IA e leva só a assinatura do professor.
     - c) O `cenarios.md` ganha: contrato do `meu-diagnostico` de redação sem acerto nem total; teste de tela do resultado e do Aprovar sem "0 de 0" e sem `AgentSignature` de correção; integração mostrando que histórico e memória não trazem o lote com `total = 0`. Cada um com a mutação que o derruba.

2. **A rota de leitura dos textos não tem precondição de encerramento** (item 7, supervisão não é vigilância). Trechos: Tech Spec §4 (linhas `GET` e `PUT …/discursivas/:numero/respostas`) e §5.5.
   - **O problema.** O aluno grava a cada 3 s (§5.3). Nada na spec impede o professor de ler o texto enquanto ele é escrito. Isso seria uma janela ao vivo sobre o processo de escrita. Hoje, durante a prova, o professor só vê a situação de cada aluno (`acompanhamentoDoAlunoSchema`, `packages/shared/src/atividade/atividade-aplicada.ts:262-267`). O RF11 diz "Fechada a atividade", mas a §4 e a §5 não transformam isso em regra, e nenhum cenário testa.
   - **Correção exigida.**
     - A §4 deve declarar que o `GET` e o `PUT` de respostas só respondem com o lote da aplicação já criado, isto é, atividade encerrada. Antes disso, o corpo é o mesmo 404 de id inexistente.
     - A §9 deve confirmar que o acompanhamento ao vivo continua só com a situação de cada aluno.
     - O `cenarios.md` ganha: "durante a prova, `GET …/respostas` responde `NAO_ENCONTRADO` e o corpo não contém a sentinela", com a mutação "tirar a conferência do lote".

Conferência dos itens que não reprovam:
- Item 6: ok. A auditoria responde pela validação do lote, pela autoria e hora de cada correção e pelo registro `correcao_discursiva.reaberta`.
- Item 8, D55: ok, fora o bloqueante 1. Não há campo, prompt nem tarefa com nota ou devolutiva de IA. A adaptação copia as discursivas sem passar pelo modelo (cenário RF3a).
- Item 9: ok. A métrica é por escola, nunca por professor (PRD §9). O `corrigidasPor` só vai para o registro da validação. A spec não traz ranking.

Recomendações:
1. **Rejeição do lote misto.** A §5 deve dizer o que acontece com as correções discursivas pendentes quando o professor rejeita o lote (a IA errou o gabarito). Elas seguem para o próximo lote, e é preciso um teste disso. Também deve dizer se a suspensão de `correcao_de_objetiva` deixa a redação sem lote (`encerramento.ts:134`, `esperando_a_funcao`), mesmo sem IA nenhuma no caminho.
2. **A guarda do §7b (a) só barra o import das tabelas.** Hoje, se `tutor/` ou `assistente/` importar o repository ou service de `atividade/discursiva/`, ela não pega. Deve barrar também o import de qualquer coisa sob `atividade/discursiva/` vindo de `tutor/`, `assistente/`, `governanca/` e do worker.
3. **Atualizar textos da conformidade.** Na AIA da correção de objetiva, a N5 diz "No MVP, não existe item discursivo" e a lista "Fica para a fase definitiva" (linha 752) inclui discursiva. Na governança, o `fazSozinha` (`packages/shared/src/time/funcoes.ts:48`) deveria dizer que, nas discursivas, a função só conta, marca o que ficou em branco e embaralha, sem ler o texto.
4. **Artefato escrito à mão.** `Artefato.tsx:212` põe `AgentSignature` em todo artefato. O artefato feito à mão, e as discursivas do professor dentro de um artefato gerado pela IA, não deveriam levar o selo de IA. A §9 deveria dizer isso.
5. **D66 (memória do Tutor).** Deixar escrito que, quando a F9 trouxer a devolutiva do professor para a memória, isso exige mudar a guarda de propósito. Lembrar também que o aluno pode colar o texto no Tutor por conta própria, assunto que fica para o PRD da F9.
6. **Fora da regra 70, para o `test-engineer` e o `revisor-geral`.** `atividadeAplicadaSchema.questoes` tem `min(1)` (`packages/shared/src/atividade/atividade-aplicada.ts:291`) e quebra com redação sozinha.

Arquivos lidos:
- tasks/prd-discursiva-e-redacao/prd.md
- tasks/prd-discursiva-e-redacao/techspec.md
- tasks/prd-discursiva-e-redacao/cenarios.md

## frontend-reviewer · 2ª rodada · AJUSTES NECESSÁRIOS · 2026-12-05 17:40:50 · `tasks/prd-discursiva-e-redacao/revisao-spec.md`

VEREDITO: AJUSTES NECESSÁRIOS
Tela vista: não. É revisão de spec e não existe tela. Revisei o desenho na Tech Spec §9 e nos cenários §5 e §6, e li o diff e a "Rodada 1".
Estados: ok no desenho. A tela Corrigir cita carregando, vazio ("Nenhuma resposta nesta questão"), erro ("pode ter gravado") e com dado (§9, cenários §6). Falta o estado de erro de Aprovar e do diálogo de confirmar.
Acessibilidade: ok no desenho. Alvo de 44 px, `role="status"` sem anunciar cada tecla e `fieldset` por critério vão para o `docs/interface.md`. Foco visível e rótulo em todo campo constam nos cenários §6.
Chromebook fraco: sem achado novo. Falta só a medida de 1366 × 768 sob throttling de CPU, o que é recomendação.
Celular: ok. A 360 px a Corrigir empilha e só rola na vertical. O cenário mede 360 px sem rolagem horizontal.
Ação oficial protegida: sim, com uma ressalva (bloqueante 1).

**Bloqueantes**

1. **Tech Spec §9, "Aprovar", contra cenários RF15 (linha 65) e §6 (linha 137).** O diálogo mostra turma, avaliação, discursivas corrigidas, em branco, se foi às cegas e quem corrigiu, e "Corrigir de novo" confirma antes. Isso corrige o ponto 1 da rodada 1 no texto. O teste que o prova cobre só "os mesmos números" que o service grava em `apresentado.discursivas`. Turma e avaliação não estão nesse objeto (`{ corrigidas, emBranco, cega, corrigidasPor[] }`, §5.6). A mutação "o diálogo contar no cliente" não pegaria um diálogo sem turma, sem avaliação ou sem o nome de quem corrigiu. A confirmação de "Corrigir de novo" também não tem cenário com mutação: o aluno, a questão, "segue lendo a versão anterior" e "o lote volta a esperar aprovação" só aparecem em §6 como foto.
   Correção exigida: acrescentar um cenário de unidade de tela, com mutação própria, que afirme no diálogo de aprovar a presença de turma, avaliação, corrigidas, em branco, cega e `corrigidasPor`. Acrescentar outro cenário que exija a confirmação antes da chamada de `reabrir`, com aluno, questão e as duas frases. A mutação desse segundo é tirar a confirmação e chamar direto.

2. **Tech Spec §9 e cenários §6, "Corrigir": a medida está só na foto.** O desenho agora diz "cabe a 1366 × 768 sem rolar a página (R10)", com miolo rolando por dentro, rodapé preso e 360 px só na vertical. Isso resolve o texto do ponto 2. A "medida" ainda não é teste: §6 só descreve "o que a foto mostra". O cenário diz "a página sem rolar (só o miolo)", mas não diz como se mede. O Playwright de `docs/interface.md` e da regra 50 mede `document.scrollHeight <= innerHeight` e `scrollWidth <= innerWidth`, e a vitrine lista as telas que rolam. Foto não reprova sozinha.
   Correção exigida: acrescentar a linha de e2e, no projeto desktop (1366 × 768) e no `celular` (360 px). Ela deve afirmar que a página não rola na vertical em 1366 × 768 com redação de 5.000 caracteres e rubrica 5 × 6, que o rodapé "Salvar e ir para a próxima" fica visível, e que o `scrollWidth` não passa de 360 px. A mutação é tirar o `overflow` do miolo.

**Recomendações**
- §9 usa "7 de 32" e "Resposta 7" na tela. Confira que a ordem cega não vaza o nome pelo número; o identificador opaco já cobre isso na API.
- Dar a Aprovar e ao diálogo de confirmar um estado de erro com texto que diz o que fazer (ex.: "Não foi possível aprovar. Nada foi publicado. Tente de novo em instantes").
- O alvo de 44 px do botão principal ("Salvar e ir para a próxima") deve constar no cenário da Corrigir e não só na regra do `docs/interface.md`.
- A rodada 1 pediu a D87 como recomendação (escola ativa). Não vi resposta no diff. Confirme que "Corrigir" respeita o seletor de escola.
- A Tech Spec está em 2.598 palavras, dentro do teto de 2.600 por 2. Qualquer acréscimo deve ir para o `cenarios.md`.

Arquivos: `tasks/prd-discursiva-e-redacao/techspec.md` (§9), `.../cenarios.md` (linhas 65, 129 a 137), `.../revisao-spec.md`.

## tenancy-guardian · 2ª rodada · APROVADO · 2026-12-05 17:41:01 · `tasks/prd-discursiva-e-redacao/revisao-spec.md`

VEREDITO: APROVADO

Tabelas verificadas:
- `resposta_discursiva` e `correcao_discursiva` (§3). As duas têm `escolaId` e `anoLetivoId`, id `uuid` com `uuidv7()`, FK composta para `tentativa_atividade` (escola, ano, aplicação, aluno) com `on delete cascade` como em `resposta_atividade`, e todo índice único começando pela escola.
- O bloqueante da rodada 1 foi resolvido. A FK `(escola, validacao, aplicação) → validacao_do_lote (escola, id, aplicação)` com índice único novo está declarada na §3. Ela é viável: `validacao_do_lote` já tem `atividade_aplicada_id NOT NULL` (`packages/core/src/db/schema/validacao-do-lote.ts`). Com MATCH SIMPLE, a correção pendente (`validacao_id` nulo) não é conferida, e a aprovada sempre é.
- `cenarios.md` §1 (RF15) traz o caso em que o banco recusa `validacao_id` de outra escola ou de outra aplicação. A mutação "FK de coluna única" deixa o teste vermelho.
- `atividade_aplicada` ganha `mostrar_rubrica`, `correcao_cega` e `semente_da_cega`.
- `correcao` só muda o check de contagem.
- Os gatilhos leem por `escola_id` e id.

Queries verificadas:
- §4: as rotas novas e as leituras alteradas (`prova`, `meu-diagnostico`, `GET :id/correcao` com a contagem agregada).
- §5: o `PUT` do aluno pela trava da aplicação, e o `PUT` da correção, que acha o aluno recalculando o `ref` sob a trava.
- §6: o escopo vem do contexto no repository (escola e ano do token, turma e disciplina de vínculo confirmado, a própria tentativa). Nenhuma rota recebe `escolaId` do cliente. Nenhum `@Unscoped()` novo.
- A troca de `posicao` por `ref = md5(semente_da_cega || aluno_id)` não abre vazamento entre escolas. A semente nunca sai da API, `ref` de outra aplicação dá 404, e tentativa apagada entre o `GET` e o `PUT` dá 404 sem gravar em outro aluno (ambos em `cenarios.md`).
- As rotas do professor com a aplicação aberta respondem o mesmo 404 de id inexistente.
- Não há consulta da camada rede nesta funcionalidade.

Teste de isolamento: presente e efetivo. `cenarios.md` §2 cobre escola B, escola sem ano letivo em curso, aplicação do ano anterior, vínculo encerrado, vínculo em outra disciplina, vínculo pendente ou contestado, aluno de outra turma, `ref` de outra aplicação, `numero` fora das discursivas, id malformado, e os papéis do PRD §4. Tirar o `eq(escolaId)` deixa o teste vermelho, e tirar o `eq(anoLetivoId)` deixa vermelho o caso do ano anterior. As recomendações da rodada 1 entraram todas: a mutação do ano, a guarda pegando SQL cru, `uuidv7`, os gatilhos por escola e id, o dono da edição (`lockParaTrocar`) e nenhum `@Unscoped()` novo.

Bloqueantes: nenhum

Recomendações:
- **§3 e §4, semente nula.** `semente_da_cega uuid null` depende de todo caminho de insert de `atividade_aplicada` (aplicar, segunda chamada, papel) gerar a semente. Se algum caminho esquecer, `md5(null || aluno_id)` dá `ref` nulo para todos e o `PUT` não consegue distinguir os alunos. Duas saídas, e uma delas basta:
  - um check `semente_da_cega is not null` com `NOT VALID`, que vale para as linhas novas sem reescrever a tabela nem usar default volátil;
  - ou as rotas de correção respondendo 404 com a semente nula, mais um cenário para a segunda chamada.
- **`cenarios.md` §2, `ref` malformado.** Explicitar que um `ref` que não tem 32 caracteres hexadecimais responde o mesmo corpo de 404, e não 400 de validação. Hoje o texto diz só "id malformado".

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-05 17:42:27 · `tasks/prd-discursiva-e-redacao/revisao-spec.md`

VEREDITO: APROVADO

Os dois bloqueantes da rodada 1 foram resolvidos. As correções não criaram bloqueante novo. Ficam cinco recomendações, duas delas sobre precisão de texto que vale fechar antes das tarefas.

**Bloqueante 1, a guarda do §7b(a): resolvido.**
- A lista de permitidos e a de proibidos agora estão escritas, e a guarda falha em qualquer arquivo fora dos permitidos. Ela pega o import das tabelas, o import de `atividade/discursiva/` e o nome `resposta_discursiva` ou `correcao_discursiva` em SQL cru.
- O `cenarios.md` §4 tem, para cada pasta proibida, três casos que falham: import da tabela, import do módulo e SQL cru. As mutações são "tirar uma pasta" e "procurar só o import".
- Conferi as pastas permitidas (`packages/core/src/atividade/`, `apps/api/src/atividade/correcao/`, `minha-atividade/`). Nenhuma chama o gateway de IA; quem chama fica em `apps/api/src/ia/`, `governanca/` e `packages/core/src/ia/`, que são proibidas.

**Bloqueante 2, o texto no `sessionStorage`: resolvido.**
- O §7 revê, na tarefa 5.0, a linha "Escolha pendente da prova no navegador" do `docs/lgpd.md`, o cabeçalho de `espelho-da-fila.ts` e o `espelhoDaFilaSchema`, e dá o motivo (regra 80, item 6).
- Há teto de 5.000 caracteres e o mesmo `dono` da alternativa. O texto some ao confirmar, no "Sair", na suspensão e quando outra pessoa entra. Nunca vai a `localStorage`, URL ou log.
- O §11 registra o desvio e o §13 registra o risco da aba esquecida.
- O `cenarios.md` §5 testa cada saída: outro dono, Sair, suspensão, o teto e nunca `localStorage` nem URL.

**As quatro recomendações da rodada 1 foram atendidas.** O arquivo do titular traz as versões aprovadas e a pendente sem conteúdo. `corrigida_por` passa ao arquivo do professor. A sentinela é testada nos caminhos recusados. As rotas novas entram na `matriz.test.ts`.

```
VEREDITO: APROVADO
Campos pessoais tocados: resposta_discursiva.texto (aluno); correcao_discursiva.niveis, devolutiva, cega,
  corrigida_por, corrigida_em (aluno; professor como autor); apresentado.discursivas.corrigidasPor (professor);
  texto não confirmado no sessionStorage (aluno)
Fora da tabela de dados do docs/lgpd.md: nenhum no desenho. A tabela muda na tarefa 1.0 (§7) e a linha do
  espelho na 5.0 (§7), as duas já previstas; o PRD §8 marca os dois como "entra"
Autorização por objeto: ok. §6 escopo por escola, ano, turma e disciplina de vínculo confirmado, nenhum
  @Unscoped novo. cenarios §2 cobre escola B, ano anterior, vínculo encerrado e de outra disciplina, `ref`
  de outra aplicação, `numero` fora do intervalo, os papéis do PRD §4, tudo com o mesmo 404. As rotas do
  professor só respondem com a aplicação encerrada (§4)
Logs: limpos no desenho (§7 "só ids, também nos recusados"; cenarios §5 com sentinela nos erros e corpo
  de erro sem eco)
Auditoria: presente. Reabertura `correcao_discursiva.reaberta` por alvo, sem texto; a aprovação já
  audita; a coordenação não alcança as rotas novas, e a leitura dela pelo arquivo do titular já é auditada
Envio externo: nenhum. A F6c não chama modelo (§8); §7b(a) guarda e §7b(b) sentinela de ponta a ponta
  contra execucao_agente, log, apresentado e relatório
Seed/fixture: sintético. A volta do código no runbook vale só com dado sintético, com portão antes da
  primeira escola real (§7c, TODO.md)
Bloqueantes: nenhum
Recomendações:
  1. §7b(a) e cenarios §4: no código as tabelas são importadas pelo barril `@educa/core`
     (ex.: apps/api/src/tutor/supervisao.repository.ts:1-21). O "caso com o import da tabela" precisa
     ser `import { respostaDiscursiva } from '@educa/core'`, e não só o caminho de db/schema. Senão a
     guarda passa vazia justamente no jeito como apps/api importa.
  2. §7 e cenarios §5, "O arquivo do professor traz as correções que ele fez": prender ao critério 2 de
     packages/core/src/titular/leitura-do-titular.ts:20-24. Só o ato (id, aplicação, número, versão,
     corrigida_em), sem aluno_id, niveis nem devolutiva, como o destaque_aberto_por na linha 428.
  3. §7 espelho: na recusa definitiva (`ATIVIDADE_ENCERRADA`, `TEMPO_ESGOTADO`), apagar o texto do
     espelho. Hoje a fila guarda a pendente em qualquer falha (fila-de-respostas.ts:101-108), e o texto
     que o servidor não aceita mais ficaria na aba até ela fechar.
  4. Linha nova do docs/lgpd.md (1.0): dizer que corrigida_por fica sem FK e que o id permanece depois
     da eliminação do professor, como já diz a linha da contestação.
  5. A `ref` é a mesma em todas as discursivas da aplicação e liga as respostas do mesmo aluno entre
     questões durante a correção cega. Não é furo da regra 20; fica com o conformidade-reviewer e o
     pedagogia-reviewer decidirem se a cega deve ter semente por questão.
```

Pergunta de fechamento: o código responde. As duas tabelas entram no arquivo do titular, com toda versão aprovada e a pendente só como "em validação pelo professor". Nada vai a provedor externo, e a guarda junto com o teste da sentinela prova isso.

Arquivos lidos:
- tasks/prd-discursiva-e-redacao/techspec.md
- tasks/prd-discursiva-e-redacao/cenarios.md
- tasks/prd-discursiva-e-redacao/prd.md
- apps/web/src/api/espelho-da-fila.ts
- apps/web/src/areas/aluno/fila-de-respostas.ts
- packages/core/src/titular/leitura-do-titular.ts
- docs/lgpd.md

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-05 17:42:54 · `tasks/prd-discursiva-e-redacao/revisao-spec.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum. A F6c não cria `Nota` (D46, F17). O que faz o papel dela é `correcao_discursiva` (nível e devolutiva), gravada por um caminho só: o `PUT …/respostas/:ref` do professor, e a reabertura cria a versão seguinte pelo mesmo caminho (§4, §5.5, §5.7). Não há seed, job, importação nem webhook que escreva nela. `corrigida_por NOT NULL` e o gatilho da equipe garantem o autor (§3, §7b c), com teste no `cenarios.md` §4. Todos com autor humano? sim.

Decisão autônoma sobre aluno: ausente. O "em branco" só confere se houve entrega (RF14, §5.4). Ele não dá nível, não aprova nem encaminha.

Aprovação registrada: ok. O lote da D56 ganha `apresentado.discursivas`, e o diálogo mostra o mesmo que o service grava (§5.6, §9, cenário RF15). O lote rejeitado mantém as versões pendentes, que vão ao lote seguinte, e isso tem teste (§5.6, cenários RF15 e RF16). A reabertura gera validação nova e fica na auditoria (§5.7). A exceção da D47 continua só no Tutor.

Supervisão do tutor: ok. O Tutor não aparece na discursiva (RF10). Duas peças impedem que o texto chegue a ele: a guarda, que agora pega também o import de `atividade/discursiva/` e o SQL cru (§7b a), e a frase sentinela de ponta a ponta (§7b b).

Autonomia declarada e visível: sim. Não há agente nem função nova. A §7b(e) atualiza o `fazSozinha` de `correcao_de_objetiva` e a N5 da AIA.

**Os dois bloqueantes da rodada 1**
- **1. Redação mostrada como correção da IA: resolvido.**
  - §7b(d): com `total = 0` não aparece resumo de acerto, "0 de 0", nem a assinatura ou o texto da correção por IA. Isso vale no resultado do aluno, em Aprovar, no histórico do destaque e em "Como estou indo".
  - O lote sai do histórico e da memória.
  - Na atividade mista, a parte discursiva leva só a assinatura do professor.
  - Testes: cenários RF17, linhas 76 e 77 (contrato, tela e integração).
  - Conferi no código que "Como estou indo" e a memória que vai ao Tutor leem a mesma fonte, `TutorDoAlunoRepository.trabalhos` (`apps/api/src/tutor/tutor.service.ts:223`). Com `por_habilidade` vazio, `memoriaDoTrabalho` não leva nada ao turno (`turno.command.ts:89`). A integração "Como estou indo não traz esse lote" cobre os dois.
- **2. Leitura dos textos durante a prova: resolvido.**
  - §4: as rotas do professor só respondem com a aplicação encerrada; antes disso, devolvem o mesmo 404 de id inexistente.
  - §9: o acompanhamento ao vivo continua só com a situação de cada aluno.
  - Teste: cenário RF12, linha 54, com a sentinela fora do corpo e a mutação "tirar a conferência do encerramento".

**Problema novo criado pelas correções:** nenhum que viole a regra 70.

Bloqueantes: nenhum.

Recomendações:
1. **Teste da D55 (Tech Spec §3 e §7b).** O teste `packages/core/src/db/schema/mvp/mvp-tables.int.test.ts:1211` recusa qualquer coluna `devolutiva` nas tabelas do MVP. A linha `:381` obriga toda tabela do schema `mvp` a estar em `TABELAS_DO_MVP`. A coluna `correcao_discursiva.devolutiva` derruba esse teste, e a spec não diz como ele muda. A §7b deveria fixar a mudança: o teste aceita só o par (`correcao_discursiva`, `devolutiva`), pelo nome, e o resto da expressão continua igual. O item 2a da regra 70 passa a citar o teste de `corrigida_por` (cenários §4). Sem isso, quem implementa pode afrouxar a checagem da regra 2a ou pôr as tabelas fora do schema `mvp` para escapar dela.
2. **Governança e dossiê (§7b d).** O lote de redação (`total = 0`) entra em `geradoPorIa` e aparece na lista de entregas como "lote de correção" da `correcao_de_objetiva` (`apps/api/src/governanca/governanca.repository.ts:92,105`). Quem lê o dossiê pode entender que a IA corrigiu uma redação. Seria melhor tirar esse lote da contagem de "gerado por IA" ou dar a ele um rótulo próprio, com teste.
3. **Texto do §7b(e).** "Embaralha" e "sem ler o texto" não descrevem bem o que acontece. A ordem cega é calculada pela API (`md5(semente || aluno)`), e o "em branco" confere se o texto está vazio. Uma redação mais precisa: "só confere se ficou vazio e conta, sem julgar o conteúdo". Também vale um teste nos textos da governança (`textos-da-governanca.test.ts`).
4. **Assinatura de IA no que o professor escreveu (§7b d).** Falta um cenário para "artefato à mão sem `AgentSignature`". Faltam ainda o aviso "gerado por inteligência artificial" no PDF do artefato feito à mão e as discursivas que o professor escreveu dentro de um artefato gerado pela IA, que hoje ficariam sob o selo de IA.
5. **Função suspensa (§5.4).** Com `correcao_de_objetiva` suspensa, a correção humana da redação não chega ao aluno até a função voltar. Isso prende trabalho humano a uma função de IA, num caso em que a IA não faz nada. Vale registrar como pendência de produto, ou deixar a redação sozinha aprovar sem o lote da função.
6. **D66, para a F9.** Repito a recomendação da rodada 1: quando a devolutiva do professor for para a memória do Tutor, a guarda precisa mudar de propósito.

Arquivos lidos:
- tasks/prd-discursiva-e-redacao/prd.md
- tasks/prd-discursiva-e-redacao/techspec.md
- tasks/prd-discursiva-e-redacao/cenarios.md
- tasks/prd-discursiva-e-redacao/revisao-spec.md
- /tmp/claude-1000/s/789160868059/scratchpad/rodada1.diff
- packages/core/src/db/schema/mvp/mvp-tables.int.test.ts
- apps/api/src/governanca/governanca.repository.ts
- apps/api/src/tutor/tutor.service.ts
- apps/api/src/tutor/turno.command.ts
- apps/web/src/areas/aluno/ComoEstouIndo.tsx

## test-engineer · 2ª rodada · REPROVADO · 2026-12-05 17:43:37 · `tasks/prd-discursiva-e-redacao/revisao-spec.md`

VEREDITO: REPROVADO

**Cenários exigidos:** os da rodada 1 e os que as correções criaram: a ordem forçada de cada corrida, sobre a trava que existe de fato no código; o caminho da versão pendente depois que o lote substituto é rejeitado; e um teste e uma mutação para cada cláusula nova da Tech Spec (memória do Tutor, espelho, ritmo das gravações).

**Cobertos:** os 16 bloqueantes da rodada 1 viraram linhas no `cenarios.md`, quase todas com mutação.
- **Isolamento (§2):** escola sem ano em curso, aplicação do ano anterior, vínculo encerrado com outro aberto em outra turma, vínculo em outra disciplina, `ref` de outra aplicação, `numero` de uma objetiva ou além da última discursiva. Os papéis estão lá: aluno e coordenação nas rotas de correção, professor no `PUT` do aluno.
- **Resposta do aluno:** `PUT` depois do envio ou do encerramento, e a corrida texto × encerramento. Discursiva sem linha e aluno ausente. Segunda chamada herdando as opções, com semente própria. Transferido, nome no texto, texto colado.
- **Gabarito e reabertura:** gabarito corrigido (F6d) numa mista, e reabrir × gabarito. Reabrir A e depois B, e rejeitar o substituto.
- **Corridas:** duas correções com ordem forçada; edição × adaptação.
- **Rotas e telas:** os padrões com os campos omitidos; aluno cego no `PUT` e nos erros; 15 + 6 e redação com objetivas pela rota; entrega pendente com discursiva no aplicar; a tela que abre na primeira pendente.
- **Correções que vieram de outros revisores** também têm cenário: FK composta, lote rejeitado, correção suspensa, saídas do espelho, carga a 2.100 alunos com a API fora por 90 s, diálogo igual ao `apresentado`, rotas fechadas durante a prova, `cega` gravado, arquivo do titular.

**Bloqueantes:**

1. **`cenarios.md` §3, linha "Texto em duas abas": a trava descrita não segura a segunda gravação.**
   - A correção trocou "trava da tentativa" por "trava da aplicação". Só que o `responder` trava a aplicação em `for share` (`apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts:255` e `:273`), e duas travas `for share` convivem.
   - O `PUT` de 5 não espera na aplicação. Ele espera na tentativa, que é `for update` (`:313`). Como o `esperarNaTrava` (`apps/api/test/write-block-trigger.ts:23`) só conta quem está de fato esperando trava, ele procura a consulta da aplicação e estoura o prazo. O teste fica vermelho pelo motivo errado.
   - **Correção exigida:** voltar a "a trava da tentativa (`for update`)", casando com a consulta da tentativa.

2. **Tech Spec §5 (passo 5, Corrigir) e §4: o modo da trava da correção e da reabertura não está escrito, e as corridas da §3 dependem dele.**
   - A rodada 2 tirou da §7c "as duas travam a aplicação `for update`" e mandou ler "a trava de cada uma na §5". O passo 5 da §5 não fala em trava.
   - O `aprovarLote` de hoje trava a aplicação em `for key share` e o lote em `for update` (`apps/api/src/atividade/correcao/correcao.repository.ts:150-157`). `for key share` só conflita com `for update`.
   - Se a correção travar em `for share`, como o `responder`, nada se ordena. Pior: a edição que chega junto da aprovação refaz o upsert depois do `update` de `aprovada_em`. O índice parcial já não conflita, e nasce uma versão 2 pendente sem `reabrir` e sem lote.
   - **Correção exigida:** escrever no passo 5 e no passo 7 que o `PUT` da correção trava a aplicação em `for update` antes de ler a versão. Na linha "Correção × aprovação", acrescentar a mutação "a correção trava em `for share`".

3. **RF16 + §5, passo 7: depois de rejeitado o lote substituto, a versão 2 fica pendente para sempre.**
   - O cenário "Rejeitar o lote substituto" para em "a versão 2 segue pendente". Só que nada leva essa versão a um lote:
     - o encerrar é idempotente e, com o aprovado vigente, não cria lote (`packages/core/src/atividade/encerramento.ts:65`);
     - editar uma versão pendente não cria lote;
     - "Corrigir de novo" só existe na versão aprovada.
   - **Correção exigida:** a Tech Spec define o caminho. Ou a edição de uma versão pendente sem lote pendente cria o substituto, ou a rejeição descarta as pendentes, com auditoria. O cenário vai até o fim: o aluno lê a versão 2 depois da nova aprovação, ou a versão 2 some, a tela não a mostra e o aluno segue na 1. Com mutação.

4. **Linhas novas com a mutação "—" em cláusula nova** (o portão não tem o que provar):
   - RF8, "`PUT` do aluno antes da janela e sem tentativa começada". Mutação: tirar a conferência da janela, e a da tentativa, no `PUT` novo.
   - RF8, "Tempo esgotado na tela". Mutação: mostrar "Resposta salva", ou nenhuma frase.
   - RF12, "Nível negativo". Mutação: tirar o piso 0.
   - RF16, "Rejeitar o lote substituto" (junto do item 3). Mutação: o `meu-diagnostico` ler a versão do lote mais novo.
   - RF17, "A parte discursiva fica fora do bloco assinado pela IA". Mutação: renderizar a discursiva dentro do bloco com a `AgentSignature`.

5. **Tech Spec §7b (d), "esse lote sai do histórico e da memória": a memória do Tutor (D66) não tem cenário.**
   - A linha da RF17 cobre o histórico do destaque e "Como estou indo".
   - O teste de ponta a ponta (b) procura só a frase sentinela, e não um "0 de 0" no contexto do Tutor.
   - **Correção exigida:** com o adaptador falso, a entrada do turno do Tutor (`execucao_agente.entrada`) não traz o lote da redação, nem o total 0. Mutação: a memória lê o lote sem olhar o `total`.

6. **Tech Spec §7, espelho: "com a sessão vencida do mesmo aluno, fica" não tem cenário.**
   - É a cláusula que segura a regra 80, item 6. A linha do espelho em §5 do `cenarios.md` prova só o que apaga.
   - A mutação "apagar o espelho em qualquer troca de sessão" passa em todos os testes listados.
   - **Correção exigida:** um caso em `espelho-da-fila.test.ts` em que a sessão vence, o mesmo `dono` volta e o texto continua lá, com essa mutação.

7. **Tech Spec §5, passo 3: o ritmo das gravações não tem teste, e é a premissa da conta da §7c.**
   - As regras "3 s depois da última tecla", "no mínimo 10 s entre duas gravações do mesmo item" e "grava ao sair do item e ao enviar" é que sustentam os 210 req/s do pior caso. O k6 simula o próprio ritmo, não o do web.
   - **Correção exigida:** teste de unidade com relógio falso:
     - 60 s digitando sem parar dão no máximo 6 `PUT`;
     - parar de digitar grava 3 s depois;
     - sair do item e enviar gravam na hora, mesmo dentro dos 10 s, porque o envio não pode perder texto.
   - Mutações: tirar o mínimo de 10 s; fazer o envio respeitar os 10 s.

**Recomendações:**
- **"Aprovar duas vezes" sem mutação:** aceitável, o `lockLote` já cobre. Se quiser, a mutação é "marcar `aprovada_em` sem filtrar `aprovada_em is null`".
- **Papéis nas rotas de criação:** aluno e coordenação em `POST a-mao` e em `PUT :id/discursivas` ficaram fora da lista de papéis da §2.
- **`matriz.test.ts` é por recurso, não por rota:** nomear o recurso novo e as células, com coordenação `nunca` para texto, nível e devolutiva, e rede `nunca`.
- **Colega da mesma turma:** a sentinela do aluno B não aparece em `prova` nem em `meu-diagnostico` do aluno A.
- **Gabarito corrigido (F6d) numa mista:** afirmar que o `apresentado.discursivas` da segunda validação traz as contagens das correções aprovadas, e não zero.
- **Índice parcial único:** um caso de banco, duas pendentes inseridas direto dão 23505. A mutação da corrida agora prova o upsert, não o índice.
- **Reabrir × gabarito, na ordem inversa:** citar o precedente que mostra o gabarito corrigido aceitando um lote substituto já pendente.

Os arquivos auditados estão em tasks/prd-discursiva-e-redacao/ (`techspec.md`, `cenarios.md`, `prd.md`).

## infra-guardian · 2ª rodada · REPROVADO · 2026-12-05 17:44:55 · `tasks/prd-discursiva-e-redacao/revisao-spec.md`

VEREDITO: REPROVADO
Caminho quente tocado: prova | migration
Rate limit: ok
Fila e prioridade: ok
Concorrência: corrida em `tasks/prd-discursiva-e-redacao/techspec.md` §5.6 e §5.7 (a versão reaberta fica pendente depois que o lote substituto é rejeitado)
Índice e paginação: ok
Degradação de IA: não se aplica
Migration: compatível
Métrica e alerta: ok

**Bloqueantes da rodada 1**
1. Carga na escala da manhã: resolvido (§7c, "Manhã de segunda" e "Cenário de carga"; `cenarios.md` §5). O cenário usa os 2.100 alunos, a cerca de 210 req/s. A API fica fora por 90 s, e valem os critérios do `prova-online.js`: p95 até 500 ms fora da volta, `LIMITE_DA_VOLTA_S` e nenhum texto perdido. A conta cabe nos limites: 6 gravações por minuto por aluno contra 120 por usuário, e cerca de 1.260 por minuto por escola contra 30.000.
2. Alerta e runbook: resolvido (§2 e §7c, "Métrica e alerta").
3. Segunda reabertura: resolvido (§5.7, que junta a reabertura ao lote pendente; `cenarios.md` §3, "Reabrir dois alunos" e "Reabrir × gabarito corrigido"). Isso é coerente com `corrigirLote`, que recalcula o pendente no lugar (`packages/core/src/atividade/encerramento.ts:118`).
4. `posicao` como chave: resolvido (§4). O `ref` vem de `semente_da_cega` e do aluno, é recalculado sob a trava, e a tentativa apagada no meio dá 404.

**Bloqueantes novos**
- **§5.3, a cadência nova deixa texto sem gravar.** A gravação sai 3 s depois da última tecla, e não há prazo máximo enquanto o aluno digita sem parar. Quem digita de forma contínua não grava nada e não alimenta o espelho, que só recebe o texto quando ele entra na fila. Isso contraria o RF8 ("salvo no servidor enquanto escreve") e a regra 80, item 6. Além disso, o mínimo de 10 s entre gravações faz perder até cerca de 13 s de texto no limite da prova, justamente quando o aluno escreve com pressa: o que chega depois recebe `TEMPO_ESGOTADO`. O k6 não enxerga isso, porque mede só o que o cliente confirmou contra o banco. Nenhum cenário testa a cadência.
  **Correção exigida:**
  - Uma gravação no máximo a cada 10 s durante digitação contínua.
  - Na janela final, pelo relógio do servidor (por exemplo, o último minuto), o intervalo mínimo cai, e a gravação também sai no `pagehide` e no `visibilitychange`.
  - Na §5.3, quanto texto pode estar fora do servidor no limite.
  - Cenário de unidade com relógio falso: 30 s de digitação contínua geram ao menos 3 gravações; fora da janela final, até 6 por minuto; o texto digitado 5 s antes do limite grava antes do limite.
  - O `prova-online.js` inclui o último minuto com o grupo terminando junto.
- **§5.6 e §5.7, e `cenarios.md` "Rejeitar o lote substituto", deixam a versão reaberta presa.** Rejeitado o lote substituto, a versão 2 fica pendente e sem saída:
  - Encerrar de novo devolve `ja_no_gabarito` (`encerramento.ts:131`), porque o aprovado continua vigente com o mesmo gabarito.
  - O `PUT` sem `reabrir` só atualiza a pendente e não cria lote.
  - A próxima reabertura de outro aluno, ou um gabarito corrigido, cria um lote, e a aprovação dele (`aprovada_em` em "as versões pendentes") publica a correção que o professor tinha rejeitado. O diálogo mostra só contagens.
  - A rejeição (`apps/api/src/entrega/entrega.service.ts:57`) não trava a aplicação, então a reabertura que se junta ao lote corre contra ela e chega ao mesmo estado.
  
  **Correção exigida:** definir a saída, sob a trava da aplicação. Uma opção: rejeitar o substituto descarta as versões pendentes nascidas dele, e a rejeição passa a travar a aplicação. A outra: salvar uma pendente sem lote pendente, com aprovado vigente, cria o lote substituto. Cenários: rejeitar e depois reabrir outro aluno, sem que a versão rejeitada vá ao aluno sem decisão nova; e rejeição × reabertura com ordem forçada.

**Recomendações**
- `cenarios.md` §3, "Texto em duas abas": o `PUT` do aluno trava a aplicação em `for share`, que não bloqueia outro `for share` (`apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts:273`). A ordem forçada precisa segurar a tentativa em `for update` (linha 313). Corrija também o "trava a aplicação" da §5.3.
- §5.6: dizer que a trava da aplicação no `aprovarLote` é a `key share` do `lockLote` (`apps/api/src/atividade/correcao/correcao.repository.ts:150-160`), tomada antes do lote e nunca subida para `for update` com o lote na mão. Subir a trava entra em deadlock em "Aprovar duas vezes". A ordem aplicação → lote é a que `apps/api/src/atividade/gabarito/gabarito.service.ts:107-111` exige de quem cria um "reabrir".
- Duas abas: quando o `{ sequencia }` devolvido é maior que o enviado, o web relê o texto e avisa, em vez de mostrar "Resposta salva".
- `infra/grafana/alertas/prova-put-p95.yaml`: medir por `http_route`, para que a rota do texto não se dilua no volume da objetiva. No "Primeiro olhar" do runbook, citar a `resposta_discursiva`.
- §4: declarar o teto do `GET …/respostas` (maior turma × 5.000 caracteres) e medir o tamanho do corpo.
- §7c: dar critério ao WAL, não só registrar. No pior caso são cerca de 2 MB/s de TOAST reescrito. Olhar também o autovacuum da `resposta_discursiva`.
- §5.7: para as objetivas saírem "iguais", o histórico dos destaques usa o corte do `criada_em` do lote aprovado, não o de agora.
- §3: garantir que toda aplicação com discursiva tem `semente_da_cega` (um check, ou a recusa no aplicar).

Arquivos: `tasks/prd-discursiva-e-redacao/techspec.md`, `tasks/prd-discursiva-e-redacao/cenarios.md`

## frontend-reviewer · 3ª rodada · APROVADO · 2026-12-05 17:47:39 · `tasks/prd-discursiva-e-redacao/revisao-spec.md`

VEREDITO: APROVADO
Tela vista: não. É revisão de spec e ainda não existe tela, então revisei o desenho em `techspec.md` §9, `cenarios.md` RF15 a RF17, §6 e a medida da tela de trabalho. O `techspec.md` tem 2.597 palavras, dentro do teto de 2.600.
Estados: ok. O `cenarios.md` §6 exige carregando, vazio, erro e com dado em toda tela. A Corrigir tem vazio com convite ("Nenhuma resposta nesta questão") e erro que diz o que fazer ("pode ter gravado"). O erro de aprovar está em RF15: "Não foi possível aprovar. Nada foi publicado. Tente de novo em instantes."
Acessibilidade: ok. §9 prevê `role="status"` sem anunciar cada tecla, `fieldset` por critério, foco visível e rótulo em todo campo (§6). Os textos ficam em português do Brasil.
Chromebook fraco: a Corrigir rola por dentro (texto e rubrica) e o botão fica preso embaixo. O e2e mede 1366 × 768. Não vi menção a throttling nem a virtualização de lista longa na Corrigir, mas ela mostra uma resposta por vez, então não vira bloqueante.
Celular: a Corrigir a 360 px tem só rolagem vertical e o e2e confere `scrollWidth <= 360` no projeto `celular`. O botão principal é de 44 px e a §6 pede a foto a 360 px.
Ação oficial protegida: sim. O diálogo de aprovar mostra turma, avaliação, corrigidas, em branco, se foi às cegas e quem corrigiu. "Corrigir de novo" confirma antes de `reabrir`.

Bloqueantes: nenhum. Os dois da rodada 2 foram resolvidos.
1. O diálogo de aprovar tem cenário próprio em `cenarios.md` RF15, com a mutação "tirar um dos seis". A confirmação de "Corrigir de novo" tem cenário em RF16, com a mutação "chamar `reabrir` direto". O erro de aprovar também tem cenário (RF15).
2. A medida de 1366 × 768 e 360 px agora é e2e, em `e2e/professor-discursiva.spec.ts`, com a mutação "tirar o `overflow` do miolo". Isso cobre o RF de cabimento da Corrigir.

A correção não criou problema novo. Encurtar a §9 só moveu os textos para o `cenarios.md` §6, e os dois documentos não se contradizem.

Recomendações:
- O e2e de medida só cobre a Corrigir. Vale estender o `scrollWidth <= 360` ao Aprovar, ao Aluno (editor com redação longa) e ao Resultado, e checar alvo de toque (24 px; 44 px na ação principal) por medida, não só pela foto.
- A confirmação de "Corrigir de novo" é nova. O `interface.md` deve exigir que ela aceite teclado e devolva o foco ao botão que a abriu.
- Se houver alguma lista longa de respostas ou alunos na Corrigir ou no Aprovar, declare virtualização ou paginação.

## infra-guardian · 3ª rodada · REPROVADO · 2026-12-05 17:49:10 · `tasks/prd-discursiva-e-redacao/revisao-spec.md`

VEREDITO: REPROVADO
Caminho quente tocado: prova | migration
Rate limit: ok
Fila e prioridade: ok
Concorrência: protegida
Índice e paginação: ok
Degradação de IA: não se aplica
Migration: bloqueante
Métrica e alerta: ok

**Os dois bloqueantes da rodada 2:**
- **(1) Cadência: corrigido.** A §5.3 grava em quatro situações: a cada pausa de 3 s, a cada 10 s de digitação contínua, a cada 5 s no último minuto (pelo relógio do servidor) e na hora em `pagehide`, `visibilitychange`, ao sair do item e ao enviar. Fora do servidor ficam no máximo 10 s de texto, 5 s no fim. O espelho no navegador guarda o texto a cada segundo de pausa. O cenário RF8 testa isso com relógio falso e a mutação de cada limite. A conta de carga fecha: 420 req/s no último minuto dá 12 gravações por minuto por aluno, contra `LIMITE_REQ_USUARIO_MIN=120`, e cerca de 2.520 por minuto por escola, contra `LIMITE_REQ_ESCOLA_MIN=30000`. O k6 agora inclui o último minuto com todos juntos.
- **(2) Rejeição × reabertura: corrigido.** Pela §5.6 e §5.7, rejeitar trava a aplicação `for key share` antes do lote, na mesma ordem do `lockLote` que já existe (`apps/api/src/atividade/correcao/correcao.repository.ts:152`). Corrigir e reabrir travam a aplicação `for update`, e as duas travas se excluem. Rejeitar o primeiro lote mantém as pendentes. Rejeitar o substituto apaga as pendentes, com auditoria. A aprovação não sobe a trava, então não entra em impasse com o `encerrar`. O `cenarios.md` §3 tem "Rejeição × reabertura" nas duas ordens, com mutação, e a RF16 tem o caminho da versão descartada.

Bloqueantes:
- **Tech Spec §3 (linha de `atividade_aplicada`, `semente_da_cega`) e §7c ("Migration e volta").** Este problema nasceu na correção da rodada 2.
  - **O que está errado:** a coluna ganha `check not null NOT VALID` e não tem default no banco ("gerada pela API no insert"). O `NOT VALID` só poupa as linhas que já existem; todo insert novo é conferido. O código anterior não manda a coluna, então todo `POST /v1/atividades-aplicadas` dele falha na check. Isso acontece em dois momentos:
    - na janela do deploy em que o código velho roda sobre o banco já migrado;
    - na volta do código que a §7c promete por runbook. O runbook "Voltar o código depois da F6c" só manda apagar as atividades com discursiva, mas aplicar quebra para toda escola, mesmo sem nenhuma discursiva.
  - Isso viola a regra 80, item 9, e o `docs/infra.md` §6.2 ("Nunca uma migration que obriga API e banco a mudarem no mesmo segundo").
  - **Correção exigida:** dar à coluna um default que o insert antigo herde. Pode ser `ALTER COLUMN semente_da_cega SET DEFAULT gen_random_uuid()` num comando separado do `ADD COLUMN`: não reescreve a tabela e vale só para linhas novas. A outra saída é deixar a check para a fase de contrair, depois que a volta deixar de ser possível. O `cenarios.md` ganha um caso de integração: um insert em `atividade_aplicada` sem a coluna, como o código anterior faz, passa e recebe semente. A mutação que o deixa vermelho é tirar o default.

Recomendações:
- §5.3: ancorar a última gravação no limite pelo relógio do servidor (por exemplo, limite menos 1 a 2 s, já contando o tempo de ida e volta). Assim o texto digitado nos últimos segundos não depende da batida de 5 s. O cenário RF8 hoje só prova o texto digitado 5 s antes do limite.
- §7c: o WAL por minuto aparece no relatório, mas falta o critério que reprova (e o do autovacuum em `resposta_discursiva`). Hoje "Não passando, a cadência muda" só aponta para o p95. Também medir multixact: são cerca de 7 `for share` por segundo em cada linha de aplicação no último minuto.
- §4: dar um teto ao corpo do `GET …/respostas`, que vem sem página. Hoje é limitado só pelo tamanho da turma, até cerca de 35 × 5.000 caracteres.
- O alerta `prova-put-p95.yaml` deveria separar por `http_route`, para que a rota do texto não se esconda atrás da rota da objetiva.
- O cabeçalho da Tech Spec ainda diz "rodada 1 reprovada".

Arquivos: `tasks/prd-discursiva-e-redacao/techspec.md`, `tasks/prd-discursiva-e-redacao/cenarios.md`

## test-engineer · 3ª rodada · REPROVADO · 2026-12-05 17:50:37 · `tasks/prd-discursiva-e-redacao/revisao-spec.md`

VEREDITO: REPROVADO

**Os 7 bloqueantes da rodada 2**

| # | Bloqueante | Situação |
|---|---|---|
| 1 | Duas abas ordenadas pela trava da tentativa | **Corrigido.** A §5.3 e a §3 "Texto em duas abas" usam a tentativa em `for update`. Isso bate com `minha-atividade.repository.ts:309`. |
| 2 | Modo da trava na correção e na reabertura | **Corrigido.** Correção e reabertura travam a aplicação em `for update`. A aprovação trava a aplicação em `for key share` e depois o lote em `for update`. Isso bate com `correcao.repository.ts:146`. A mutação "a correção travar em `for share`" deixa o cenário vermelho. |
| 3 | Versão 2 presa depois do substituto rejeitado | **Corrigido no desenho**, mas a correção abriu um problema novo (bloqueante 1 abaixo). |
| 4 | Linhas novas sem mutação | **Parcial** (bloqueante 4 abaixo). |
| 5 | Memória do Tutor sem o lote de total 0 | **Corrigido**, na linha RF17/D66. |
| 6 | Sessão vencida do mesmo aluno mantém o texto | **Corrigido**, no §5 do espelho, com a mutação "apagar em qualquer troca de sessão". |
| 7 | Cadência das gravações sem teste | **Parcial** (bloqueante 3 abaixo). |

**Cenários exigidos:**
- Caminho feliz misto e redação à mão.
- Bordas: transferido no meio da prova, sem tentativa, em branco sem linha, emoji no limite, colar texto, função suspensa, gabarito corrigido (F6d), tentativa apagada entre o `GET` e o `PUT`, segunda chamada.
- Permissão pelos papéis do PRD §4.
- Isolamento por escola, ano, vínculo e disciplina.
- Concorrência em todas as travas da §5.
- A IA não chega ao texto.
- Espelho e carga.

**Cobertos:** todos os que estão na §1, na §2 e na §3 do `cenarios.md`, menos os quatro bloqueantes abaixo.

**Bloqueantes:**

1. **Tech Spec §5.6 e §2; `cenarios.md` §3 (problema novo, nascido da correção do bloqueante 3).**
   - Hoje o lote se rejeita por `EntregaService.decidir`, em `apps/api/src/entrega/entrega.service.ts:51-68`. Essa função não trava nem a aplicação nem o lote. Ela faz só o `update` condicional da entrega.
   - Agora a rejeição do substituto também apaga as versões pendentes. Ao mesmo tempo, a aprovação marca essas mesmas linhas como aprovadas.
   - A Tech Spec não diz em que ordem a rejeição trava as coisas: aplicação, lote ou entrega, a deleção e a decisão. Se a rejeição apagar antes de travar o lote, ela e a aprovação podem se travar mutuamente (`40P01`). Também pode sair uma aprovação de versões já apagadas.
   - O módulo `entrega/` não está na §2. Também não está na lista de permitidos da guarda §7b(a): a deleção de `correcao_discursiva` escrita nele faz a guarda falhar.
   - **Correção exigida:**
     - Escrever na §5.6 a ordem: aplicação em `for key share`, depois o lote em `for update` (`lockLote`), depois a deleção com auditoria, depois a decisão. Escrever também onde mora a deleção: uma função em `packages/core/src/atividade/` chamada por `decidir`.
     - Pôr `entrega/` na §2.
     - Pôr na §3 o cenário "Aprovar × rejeitar o substituto", em paralelo e nas duas ordens:
       - Aprovação primeiro: a rejeição responde `ENTREGA_JA_DECIDIDA` e a versão 2 fica aprovada.
       - Rejeição primeiro: a aprovação é recusada, a versão 2 é apagada e não há validação nova.
       - Mutação: apagar antes de travar o lote.

2. **Tech Spec §5.5 e §5.7 (RF14 com RF16).**
   - A reabertura só existe "numa versão aprovada". Uma resposta em branco que ficou sem correção não tem versão aprovada.
   - Se o professor escreve a devolutiva dela depois de o lote ser aprovado, o `PUT` sem `reabrir` cria uma versão 1 pendente fora de qualquer lote.
   - Ela não conta em "Faltam N", porque em branco não é pendência. Fica presa. Ou então entra na aprovação de um substituto que não tem nada a ver com ela, sem decisão sobre ela.
   - A RF16 exige uma validação nova para "mudar a devolutiva depois da aprovação".
   - **Correção exigida:** depois da aprovação, toda gravação numa resposta sem pendente passa pelo caminho da reabertura: `reabrir`, versão pendente, e entrar num lote pendente ou criar um. Sem `reabrir`, a resposta é `CONFLITO`. Cenário na §1 (RF14/RF16) com a mutação "upsert fora de lote depois da aprovação".

3. **Tech Spec §5.3; `cenarios.md` §1, linha "Cadência" (resto do bloqueante 7).**
   - A cláusula "no último minuto da janela, **pelo relógio do servidor**" não tem cenário.
   - "A cada 5 s no último minuto" não tem mutação.
   - Um Chromebook com o relógio errado é uma borda real. Com o relógio do cliente, a aceleração acontece fora do último minuto, e o texto dos últimos segundos fica fora do servidor.
   - **Correção exigida:** caso com o relógio do cliente 2 min adiantado e 2 min atrasado em relação ao servidor. A aceleração começa no último minuto do servidor. Mutações: "usar `Date.now()` sem o desvio do servidor" e "não apertar no último minuto".

4. **`cenarios.md` §1 e §5 (resto do bloqueante 4: mutação em cada linha nova ou alterada).**
   - A linha RF15 "Erro ao aprovar" tem a mutação "— (texto)". **Exigido:** "a tela marcar como aprovado antes da resposta da API (atualização otimista)" ou "liberar o botão travado depois do erro".
   - A tabela §5 tem três linhas sem mutação. **Exigido:**
     - Arquivo do titular: "trazer a pendente com conteúdo", "trazer `corrigida_por`" e "omitir a versão substituída".
     - Expurgo e eliminação: "FK sem `on delete cascade`".
     - Log: "logar o texto no recusado" e "ecoar o texto no corpo do erro".

**Recomendações:**
- "Corrigir de novo" já é o nome da recorreção da objetiva depois de um lote rejeitado: `atividade-aplicada.service.ts:87` e `apps/web/src/areas/professor/atividades/corrigir-de-novo.ts`. Usar o mesmo rótulo para reabrir a discursiva confunde o professor e o seletor do teste de tela. Trocar o rótulo, por exemplo "Rever correção".
- "Rejeição × reabertura": além de esperar na trava, conferir o estado final, isto é, nenhuma versão pendente presa a lote rejeitado. Assim a mutação fica vermelha pelo resultado, e não pelo prazo do harness.
- A cadência do espelho, gravar a cada segundo de pausa (§5.3), não tem caso. Pôr um caso com relógio falso no `espelho-da-fila.test.ts`.
- A §7c fala do limite por usuário. Citar também o limite por escola (`LIMITE_REQ_ESCOLA_MIN=30000` contra 210 alunos × 12 por minuto) para fechar a conta da regra 80.

Arquivos auditados:
- `tasks/prd-discursiva-e-redacao/techspec.md`
- `tasks/prd-discursiva-e-redacao/cenarios.md`
- `apps/api/src/entrega/entrega.service.ts`
- `apps/api/src/atividade/correcao/correcao.repository.ts`

## infra-guardian · 4ª rodada · REPROVADO · 2026-12-05 17:53:10 · `tasks/prd-discursiva-e-redacao/revisao-spec.md`

VEREDITO: REPROVADO
Caminho quente tocado: prova | migration
Rate limit: ok
Fila e prioridade: ok
Concorrência: protegida
Índice e paginação: ok
Degradação de IA: não se aplica
Migration: bloqueante
Métrica e alerta: ok

**Bloqueantes:**

- **Tech Spec §3, linha `atividade_aplicada`, e §7c, "Migration e volta"**
  - **Status da correção da rodada 3:** o insert do código anterior ficou resolvido. `ADD` sem default, depois `SET DEFAULT gen_random_uuid()` em comando à parte, e o insert antigo recebe a semente.
  - **Problema novo:** o desenho não preenche as linhas que já existem. Depois do `ADD COLUMN`, toda aplicação anterior à `0075` fica com `semente_da_cega` nula. O Postgres aplica um check `NOT VALID` a todo insert **e a todo update** posterior, inclusive em linha antiga. Toda escrita numa aplicação anterior à migration passa a falhar com 23514:
    - `encerrar`, em `packages/core/src/atividade/encerramento.repository.ts:92`;
    - `saveJanela`, em `apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts:473`.
  - **Às 10h:** uma prova ou atividade de casa aberta antes do deploy não encerra. O job de encerramento repete sem sucesso, a correção não nasce e o professor não consegue mudar a janela. O mesmo acontece com o código anterior depois da volta.
  - **Correção exigida:**
    1. Na `0075`, depois do `SET DEFAULT`, preencher as linhas antigas: `UPDATE atividade_aplicada SET semente_da_cega = gen_random_uuid() WHERE semente_da_cega IS NULL`. Nenhum gatilho atrapalha, porque os da `0070` e da `0071` só disparam em `estado`, `modo` e `versoes`.
    2. Só depois, o check com `NOT VALID` seguido de `VALIDATE`, como a `correcao` na mesma seção.
    3. A §7c diz que o `UPDATE` roda dentro da transação do `migrar`, numa tabela de uma linha por aplicação, fora do horário letivo, como a `0049`.
    4. O `cenarios.md` §5 ganha um cenário: aplicação gravada antes da migration, depois da `0075` encerra e muda a janela sem erro e tem semente. Mutação: tirar o preenchimento.

**Recomendações:**

- **Travas da rejeição e da aprovação (§5.6) e "Aprovar × rejeitar" no `cenarios.md` §3:** sem problema novo. A ordem é sempre aplicação antes de lote em aprovar, rejeitar, corrigir e reabrir. O `for key share` da rejeição bloqueia contra o `for update` da reabertura, então não há impasse entre elas. O cenário cobre as duas ordens.
- **"Resposta sem pendente só muda com `reabrir`" (§5.5):** está coerente com §5.7 e com o cenário "RF14, RF16" do `cenarios.md` §1.
- **Limite por escola na §7c:** a conta fecha. São 210 alunos por escola a até 12 gravações por minuto no último minuto, cerca de 2.520 por minuto contra `LIMITE_REQ_ESCOLA_MIN=30000`, e 12 por minuto por aluno contra 120. Vale escrever os números na tabela.
- **Teto da Tech Spec:** está em 2.599 de 2.600 palavras, e a correção acima precisa de espaço. Dá para enxugar a §9 ou a §13.
- **Seguem das rodadas anteriores:** critério para multixact, WAL e autovacuum no cenário de carga. O motivo é o `for share` de milhares de gravações na mesma linha da aplicação.

Arquivos auditados:
- `tasks/prd-discursiva-e-redacao/techspec.md`
- `tasks/prd-discursiva-e-redacao/cenarios.md`

## test-engineer · 4ª rodada · REPROVADO · 2026-12-05 17:54:06 · `tasks/prd-discursiva-e-redacao/revisao-spec.md`

VEREDITO: REPROVADO

**Cenários exigidos:**
- Os quatro bloqueantes da rodada 3:
  - a ordem da rejeição do substituto, onde mora a deleção e `entrega/` entre os módulos;
  - a gravação depois da aprovação, inclusive na resposta em branco sem correção;
  - a janela final pelo relógio do servidor;
  - mutação nas linhas que estavam sem ela.
- Mais o que essas correções afetam: o default da semente e as travas da rejeição contra as de aprovar, reabrir e corrigir. Também as recomendações da rodada 3: "Rever correção", o estado final na rejeição × reabertura e o espelho com relógio falso.

**Cobertos:**
- **(1) Rejeição.** A §5.6 fixa a ordem do `lockLote`: aplicação em `for key share`, lote em `for update`, as pendentes do substituto apagadas por função em `packages/core/src/atividade/`, e por último a decisão. A §2 traz `entrega.service.ts`. A §3 dos cenários tem "Aprovar × rejeitar o substituto" nas duas ordens, com mutação. O `FOR UPDATE` de reabrir e de corrigir conflita com o `KEY SHARE` da rejeição, então a ordem "Rejeição × reabertura" se sustenta. Hoje `EntregaService.decidir` não trava nada (`apps/api/src/entrega/entrega.service.ts:51-68`), e o desenho novo é coerente com isso: a decisão que falha com `ENTREGA_JA_DECIDIDA` desfaz a deleção na mesma transação.
- **(2) Gravação depois da aprovação.** A §5.5 e a §5.7 dizem: depois da primeira aprovação, resposta sem pendente só muda com `reabrir`, senão `CONFLITO`; na em branco, reabrir cria a versão 1. A linha RF14/RF16 tem mutação ("upsert fora de lote depois da aprovação"). A corrida "Correção × aprovação" ficou coerente com isso.
- **(3) Janela final.** A linha RF8 testa o relógio do cliente 2 min adiantado e 2 min atrasado, com a mutação "`Date.now()` sem o desvio". O precedente existe: `apps/web/src/areas/aluno/atividade.test.ts:279`, e `ProvaEmFoco.tsx` já usa o `agora` que a prova devolve.
- **(4) Mutações que faltavam.** Erro ao aprovar (otimista), arquivo do titular (três mutações), expurgo (FK sem cascade) e log (logar no recusado, ecoar no erro) agora têm mutação.
- **Default da semente.** Está na §3 e na §7c, com o cenário do insert antigo e a mutação "tirar o default".
- **Recomendações da rodada 3.** "Rever correção" está na §9 e nos cenários RF16 e §6. O estado final da rejeição × reabertura e o espelho a cada segundo com relógio falso estão nos cenários.

**Bloqueantes:**
1. **Tech Spec §3 (gatilho `correcao_discursiva_aprovada_imutavel`) × §7 Retenção × cenários §1 RF16 e §5 "Expurgo e eliminação". É um problema que a correção criou.**
   - **O que está errado.** O enxugamento da §3 tirou o "(aprovada não muda nem some, fora a cascata)" que estava no último commit. O cenário RF16 continua exigindo que a aprovada não suma por `delete` direto. A §7 continua dizendo que as duas tabelas saem em cascata com a tentativa no expurgo e na eliminação. No Postgres, um gatilho de linha `BEFORE DELETE` dispara também no delete feito pela cascata. Então um gatilho que barra o `delete` da aprovada barra o expurgo e a eliminação do titular (regra 20, itens 15 e 16). E um gatilho só de `UPDATE` deixa a metade "nem some" do RF16 sem cláusula. Nenhum gatilho de imutabilidade da casa trata `DELETE` hoje: os de `0032` e `0071` são só `BEFORE UPDATE`, então não há precedente a seguir.
   - **Por que o teste não pega.** O cenário de expurgo e eliminação não diz que há versão aprovada. Com só a pendente, ele passa nas duas leituras do gatilho e não prova a cascata onde ela importa.
   - **Correção exigida:**
     - a §3 volta a dizer como o gatilho distingue a cascata, por exemplo: deixa o `delete` passar quando a tentativa já não existe, e recusa nos outros casos;
     - o cenário §5 de expurgo e eliminação semeia uma versão aprovada e uma substituída, além da pendente;
     - esse cenário ganha a mutação "o gatilho recusa também o delete da cascata";
     - o RF16 ganha a mutação "gatilho só em `UPDATE`".

**Recomendações:**
- **Cenários §3, "Aprovar × rejeitar o substituto".** Diga onde a aprovação fica parada: depois do `lockLote` e antes de marcar `aprovada_em`.
  - Se ela parar antes, a mutação "apagar antes de travar o lote" passa verde. O `delete … where aprovada_em is null` é reavaliado depois do commit da aprovação e não acha nada.
  - Com a pausa nesse ponto, o mutante cai em 40P01 (deadlock). Escreva que esse é o vermelho esperado.
- **§7b(a).** A guarda procura `correcao_discursiva` "em SQL". Os nomes de ação `correcao_discursiva.reaberta` e `.descartada` vão morar no catálogo de `packages/core/src/auditoria/`, que está fora dos permitidos. Diga que o casamento é em contexto SQL, ou ponha a auditoria entre os permitidos, com um caso no teste da guarda.
- **§3.** Diga que as aplicações anteriores à `0075` ficam com a semente nula e que o check `NOT VALID` nunca recebe `VALIDATE`. Hoje não quebra nada, porque elas não têm discursiva, mas evita que uma tarefa futura rode o `VALIDATE`.
- **Pendências das rodadas anteriores, sem mudança:** o teto do corpo do `GET …/respostas`, o critério para WAL, autovacuum e multixact, e o alerta por `http_route` (infra).

Arquivos auditados:
- tasks/prd-discursiva-e-redacao/techspec.md
- tasks/prd-discursiva-e-redacao/cenarios.md

## infra-guardian · 5ª rodada · APROVADO · 2026-12-05 17:55:58 · `tasks/prd-discursiva-e-redacao/revisao-spec.md`

VEREDITO: APROVADO
Caminho quente tocado: prova, migration
Rate limit: ok
Fila e prioridade: ok
Concorrência: protegida
Índice e paginação: ok
Degradação de IA: não se aplica
Migration: compatível
Métrica e alerta: ok
Bloqueantes: nenhum

O bloqueante da rodada 4 foi corrigido, e a correção não abriu problema novo.

- **Tech Spec §3 (`semente_da_cega`).** A coluna entra sem default. O `SET DEFAULT gen_random_uuid()` vem em comando separado e não reescreve a tabela. O `UPDATE` dá semente às aplicações antigas, e o check not null entra `NOT VALID` e só depois passa por `VALIDATE`. Com isso, `encerrar` e `saveJanela` das aplicações antigas não batem no check, e o insert do código anterior recebe a semente pelo default.
- **O `UPDATE` não dispara nenhum gatilho existente.** Os gatilhos de `atividade_aplicada` só reagem a colunas específicas (`0022`, `0023`, `0070`, `0071`), e nenhum deles é a semente.
- **Trava durante a migration (§7c).** O `migrar` aplica tudo numa transação, segura a tabela com `ACCESS EXCLUSIVE` e roda com `lock_timeout` de 5 s. Não há intervalo em que um insert fique sem semente. Para tabela pequena, com deploy fora do horário letivo, a `0049` já fez igual e funcionou.
- **Cenários §5.** Existem os dois cenários, a aplicação gravada antes da `0075` e o insert do código anterior, cada um com a sua mutação. O repositório já tem como testar migration aplicando só até a anterior (`packages/core/src/db/migracao-f4.int.test.ts` e outros).
- **Gatilho de imutável no `delete` (§3, `correcao_discursiva_aprovada_imutavel`).** Ele deixa a cascata passar, porque o Postgres apaga a tentativa antes das linhas filhas. A busca pela tentativa dentro do gatilho é feita pela chave primária, então o expurgo em lote não pesa. O cenário §5 cobre a mutação do lado oposto: o gatilho recusar também o `delete` da cascata.
- **Tamanho.** A Tech Spec tem 2.598 palavras, dentro do teto de 2.600.

Recomendações:
- **Arquivo do teste (cenários §5).** As duas linhas da migration dizem só "integração, a migration". Vale nomear o arquivo, por exemplo `packages/core/src/db/migracao-f6c.int.test.ts`, seguindo os `migracao-*.int.test.ts` que já existem.
- **Comentário na `0075`.** Vale anotar, como a `0049` faz, que hoje o `VALIDATE` corre segurando a trava exclusiva e que passa para uma migration separada quando houver staging ou piloto.
- **Pendências da rodada 4 que continuam abertas na §7c.**
  - O limite por escola ainda não tem número: falta o `LIMITE_REQ_ESCOLA_MIN` contra cerca de 420 req/s no último minuto de uma escola grande.
  - O WAL por minuto é medido, mas falta dizer qual valor faz o cenário de carga falhar, e a mesma coisa para autovacuum e multixact.

Arquivos auditados:
- tasks/prd-discursiva-e-redacao/techspec.md
- tasks/prd-discursiva-e-redacao/cenarios.md
- packages/core/drizzle/0049_material_extracao_no_worker.sql

## test-engineer · 5ª rodada · APROVADO · 2026-12-05 17:56:56 · `tasks/prd-discursiva-e-redacao/revisao-spec.md`

VEREDITO: APROVADO

**Cenários exigidos:** o bloqueante da rodada 4 tinha três partes:
- o gatilho `correcao_discursiva_aprovada_imutavel` precisa deixar passar a cascata do expurgo e da eliminação;
- o expurgo precisa ser testado com versão aprovada;
- cada lado do gatilho precisa de uma mutação que o deixe vermelho.

Além disso, conferi se as mudanças da rodada criaram problema novo: o preenchimento da semente antes do `VALIDATE`, a exceção da guarda para o nome da ação de auditoria e o ponto de parada do "Aprovar × rejeitar o substituto".

**Cobertos:**
- **Como o gatilho deixa a cascata passar (Tech Spec §3).** O gatilho cobre `update` e `delete`, e o `delete` passa quando a tentativa já não existe. No Postgres isso funciona como esperado: o expurgo apaga a `tentativa_atividade` (`packages/core/src/retencao/expurgo-da-escola.repository.ts:293`), e a cascata roda depois que a tentativa já saiu. Quando o gatilho da `correcao_discursiva` dispara, ele consulta a tentativa e não a acha mais. Só há uma FK em cascata, a da tentativa, como em `resposta_atividade` e `correcao`. A FK para `validacao_do_lote` não atrapalha, porque nenhuma rota apaga validação.
- **Os dois lados têm mutação.** No RF16 (cenarios.md:78), o `delete` direto com a tentativa ainda existindo fica vermelho se o gatilho cobrir só `update`. No §5, linha do expurgo (cenarios.md:135), o teste tem uma versão aprovada, uma substituída e uma pendente, e fica vermelho se o gatilho recusar também o `delete` da cascata. O descarte do substituto rejeitado só apaga pendentes, então não esbarra no gatilho.
- **Aplicações anteriores à `0075` (§3 e cenarios.md:137).** A migration preenche a semente das linhas antigas e só depois roda o `VALIDATE`; a mutação "tirar o preenchimento" fica vermelha. Esse `UPDATE` não dispara os dois gatilhos de `atividade_aplicada`, porque eles só olham as colunas `estado`, `modo` e `versoes`.
- **Aprovar × rejeitar o substituto (cenarios.md:119).** O ponto de parada fica depois do `lockLote` e antes de marcar `aprovada_em`. A mutação "apagar antes de travar o lote" leva a um deadlock: a rejeição segura as linhas que apagou, a aprovação segura o lote, e o vermelho esperado é o 40P01. As duas ordens têm o estado final dito.
- **Teto:** a Tech Spec tem 2.598 palavras, dentro das 2.600.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **cenarios.md:126 (§4, guarda).** A Tech Spec §7b(a) ganhou a exceção "não o nome da ação de auditoria", mas a tabela não tem um caso para ela. Falta um caso em que o texto `'correcao_discursiva.reaberta'`, num arquivo fora dos permitidos (o catálogo de ações da auditoria, por exemplo), passa pela guarda, enquanto `from correcao_discursiva` no mesmo arquivo falha. A mutação seria "casar qualquer ocorrência do nome". Hoje só a execução da guarda sobre o repositório real pegaria esse erro.
2. **cenarios.md:135 (expurgo).** Vale manter o mesmo aluno com outra tentativa, do ano em curso, enquanto a do ano encerrado sai. Assim fica vermelho um gatilho que procure a tentativa só pelo aluno, e não pela chave inteira (escola, ano, aplicação, aluno).
3. **cenarios.md:136-137 (migration).** Citar como precedente o teste que migra até um ponto e insere dado antigo, por exemplo `packages/core/src/db/migracao-f4b.int.test.ts`.
4. **Migration `0075`.** O repositório não tem precedente de gatilho em `delete` que deixa a cascata passar: os de `0032` e `0071` só cobrem `update`. Vale explicar no comentário da migration por que o gatilho não acha mais a tentativa durante a cascata, como a `0032` fez com o "sem precedente".

Arquivos lidos:
- `tasks/prd-discursiva-e-redacao/techspec.md`
- `tasks/prd-discursiva-e-redacao/cenarios.md`
- `packages/core/src/retencao/expurgo-da-escola.repository.ts`
- `packages/core/src/db/schema/validacao-do-lote.ts`
