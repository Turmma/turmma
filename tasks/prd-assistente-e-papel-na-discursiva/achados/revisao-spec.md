# Achados das revisões — `tasks/prd-assistente-e-papel-na-discursiva/revisao-spec.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## llm-integrator · 1ª rodada · APROVADO · 2026-12-12 21:41:35 · `tasks/prd-assistente-e-papel-na-discursiva/revisao-spec.md`

VEREDITO: APROVADO

Perfis usados: `padrao` em `gerar_atividade_objetiva` (já existe, ganha discursivas) e em `gerar_rubrica` (nova). `propor_ferramenta` segue em `rapido` e não muda de perfil. A conversa não chama o modelo para o pedido de rubrica (§5.3). O `padrao` para `gerar_rubrica` é defensável. A rubrica é saída estrita de até 6×6 com descritor observável e conferência pedagógica. Isso pede mais que classificar texto, e a amostra `rubrica_de_discursiva` da F5b mede no modelo local (§13).

Custo estimado por professor/mês: R$ 0,20 a R$ 1,00 a mais. A conta é de 8 atividades e 3 rubricas por mês, no perfil `padrao`, com preços da Maritaca `-br-sp` (§8, `llm-integrator`, 12/12). A estimativa está declarada e atende ao requisito. Falta só abrir o número de chamadas por tipo, o que fica como recomendação.

Prompt versionado: sim (§8: prompts em `packages/core/src/ia/prompts/`).
Validação de schema: sim. `rubricaSchema` estrito, esquema do modelo mais estreito que o do professor (§3), truncada vira `IA_SAIDA_INVALIDA`, e conferência de contagem, nomes e vocabulário (§8). Há cenário de teste para cada conferência (cenarios.md §1, RF1 e RF2).
Aprovação humana no caminho: sim.
- A saída nasce como artefato rascunho, sem entrega, e o professor edita e aplica (§5.1, §5.2). Isso cobre a regra 70, item 3.
- O lançamento da discursiva no papel é humano, com `lancadaPor` e a aprovação do lote pela F6c.
- Em discursiva, a IA nunca toca texto de aluno (D55, regra 70 item 2a). Isso fica garantido por quatro pontos: o papel não guarda texto (§3 e §7), a guarda `discursiva-fora-da-ia` fica mantida (§2, cenarios.md §4), a sentinela cobre a geração, e `levaTextoDeAluno` é declarado (D62).

Auditoria item a item:

1. SDK fora dos adaptadores: não há desvio. A tarefa nova usa o gateway e o motor único (D18), sem SDK novo.
2. Perfil declarado e o mais barato que resolve: garantido (§8). Ver o parecer sobre `padrao` acima.
3. Prompt em arquivo versionado: garantido. Falta explicitar as variáveis do prompt (recomendação 1).
4. Saída validada por schema, com caminho de erro: garantido (§3, §8). Os erros são `IA_SAIDA_INVALIDA` e a reserva `reservaQuandoInvalida`, e `julgaTextoDeAluno` reprova a saída (§7b).
5. Timeout, retry e limite de custo por escola: não se aplica à Tech Spec nova. Fica herdado do gateway, com `ResilientAdapter`, `prazo-da-execucao` e `orcamento-do-mes` já existentes. A geração entra na fila `ferramenta` com `IaRequestRateLimit` (§7c). Os tetos de saída (12.000 e 6.000) e de entrada estão declarados (§8).
6. Registro da execução: herdado do motor único (D18). A rubrica nasce como execução com `202` e `chaveEnvio` (§4). O log leva só ids (§7).
7. Teste sem provedor pago: garantido. O texto de cenarios.md usa o adaptador falso e declara "nenhum teste chama provedor pago".
8. Fila, idempotência e sobrevivência a reinício do worker: garantido (fila `ferramenta`, `chaveEnvio`, clique duplo em cenarios.md §3). O lançamento no papel é idempotente por upsert (§5.4).
9. Entrega nasce `pendente`: garantido. O artefato nasce rascunho, sem entrega, e a correção lançada nasce pendente até a aprovação do lote (§5.4, RF5).
10. O agente sabe parar: é uma chamada única, sem laço de passos. A rubrica e a atividade são tarefas de uma geração só, e o custo máximo por execução é limitado pelos tetos de tokens e pelo orçamento do gateway. Não há desvio.

Bloqueantes: nenhum.

Recomendações:
1. Em §8 ou na tarefa, listar as variáveis explícitas do prompt de `gerar_rubrica`: enunciado, gênero, critérios, níveis, série e disciplina. Também dizer que o prompt de `propor_ferramenta` ("a rubrica sai do cartão") é versionado junto.
2. Abrir a estimativa de custo por tipo: chamadas por professor por mês e custo por chamada de atividade e de rubrica. Hoje só o intervalo agregado está escrito (§8).
3. Dizer em uma linha que `gerar_rubrica` e a atividade com discursivas são uma chamada única, sem laço de passos (item 10), e que a falha de tamanho da saída não tem retry automático além do `ResilientAdapter`. Isso fecha o item 10 por escrito.
4. A conferência `julgaTextoDeAluno` na saída roda só quando `conversaTrazTextoDeAluno(enunciado)` é verdadeiro. O cenário de teste cobre o caso do enunciado longo colado, o que é bom. Vale um segundo cenário, em que o enunciado curto traz texto de aluno e a saída é reprovada. É a mutação "limiar do predicado".
5. A constante que desliga `atribuiNotaOuConceito` em nome e descrição de nível (§7b) deve ter teste que prove o escopo só em `gerar_rubrica`. Esse teste já existe em cenarios.md (RF2, segunda linha), mas a mutação "desligar para todas as tarefas" deve ficar vermelha nos testes de `propor_ferramenta` e de `corrigir`.

Arquivos lidos:
- `tasks/prd-assistente-e-papel-na-discursiva/prd.md`
- `tasks/prd-assistente-e-papel-na-discursiva/techspec.md`
- `tasks/prd-assistente-e-papel-na-discursiva/cenarios.md`

## frontend-reviewer · 1ª rodada · APROVADO · 2026-12-12 21:41:46 · `tasks/prd-assistente-e-papel-na-discursiva/revisao-spec.md`

VEREDITO: APROVADO

Tela vista: não. É revisão de spec e não há tela nem foto. As telas serão vistas na validação de cada tarefa. Li o PRD, a Tech Spec e o `cenarios.md`.

Estados: ok para o desenho. A Tech Spec §9 e o `cenarios.md` §6 nomeiam os estados de sucesso e de recusa, mas deixam os de carregando, vazio e erro de carga para a tarefa da tela. Veja as recomendações 1 e 2.

Acessibilidade: ok. A §9 prevê `fieldset` por critério, recusa em `role="alert"`, "Em branco" explícito e campos rotulados. Contraste e foco visível ficam com o `docs/interface.md`, na tarefa da tela.

Chromebook fraco: ok. Não há caminho quente. A geração vai para a fila `ferramenta`, o PDF tem medição (§7c, 45 alunos em redação de 5.000 e 20 discursivas no teto, limites de 2 s e 100 ms) e a lista é de uma turma, no máximo uns 45 alunos. Não há upload de imagem novo: a foto da folha segue a F6b, comprimida no navegador (D89). A lista de lançamento não prevê virtualização, o que é aceitável nesse tamanho.

Celular: parcial, sem bloqueio. O 360 px está coberto para "Ferramentas › Rubrica" e "Lançar as discursivas" (`cenarios.md` §6). Nenhum fluxo exige o celular.

Ação oficial protegida: sim.
- A rubrica e a discursiva geradas nascem como rascunho, sem entrega, e passam pelo professor ao aplicar (§5.1, §5.2).
- O lançamento no papel é do professor, com autor, e só vale com a aplicação encerrada.
- A aprovação do lote segue o gatilho da F6c, que a `0077` estende ao papel. Há teste de que a discursiva pendente trava a aprovação (RF5).
- A IA não recebe texto de aluno: a guarda `discursiva-fora-da-ia`, a sentinela e `levaTextoDeAluno` (D62) estão previstas.

Bloqueantes: nenhum.

Recomendações (ficam para a tarefa da tela e para a validação):
1. **Carregando e erro de carga.** A §9 e o `cenarios.md` §6 não os descrevem em nenhuma das telas novas ou alteradas. Faltam:
   - o carregando e a falha da geração de rubrica (`202` e depois fila);
   - o carregando e a falha de `GET …/discursivas`;
   - o vazio de "Lançar as discursivas", quando não há aluno no lote ou é o último aluno depois de "Salvar e ir para o próximo aluno".

   Cada um deve dizer o próximo passo. Vale um teste de tela por estado.
2. **Mensagens dos códigos de erro.** `NIVEL_INVALIDO`, `CONFLITO`, `FUNCAO_SUSPENSA`, `IA_SAIDA_INVALIDA` e o limite de `IaRequestRateLimit` (§4, §7c) não têm o texto de tela previsto. O texto precisa dizer o que fazer. Para `CONFLITO`, por exemplo, "A correção foi aprovada enquanto você lançava. Reabra para corrigir". Teste de que nenhum código cru aparece.
3. **Celular nas telas alteradas.** Só duas telas têm 360 px declarado. "Prova no papel" (com "Marcar presente"), "Aplicar", a proposta na Conversa, "Artefato" e "Resultado do aluno" também mudam. Declare o projeto Playwright `celular` e o alvo de 44 px nas ações principais ("Salvar e ir para o próximo aluno", "Marcar presente", gerar). Cobrir só as duas telas e ficar no desktop nas outras seria AJUSTES NECESSÁRIOS na tarefa.
4. **Marca de IA.** A Tech Spec não diz que o artefato de rubrica e de discursiva gerado leva o selo de IA (regra 70, item 4a), nem o que a "Rubrica sem página do material" mostra. Inclua uma linha no teste de tela do Artefato, com `avatar-com-funcao-e-selo` de precedente.
5. **Aprovar com discursivas.** Confirme na tela do Aprovar que o resumo mostra `corrigidas`, `emBranco` e "sem correção cega" antes de confirmar. O dado está em §5, mas falta a linha de tela em §6.
6. **Textos que a mudança desmente (§9).** A lista é boa. O `grep` vazio vale também para "Correção cega" no papel e para "0 de 0".
7. **Seletor de escola e feed.** Os dois não são tocados. Basta o cartão da Rubrica listar só turmas e disciplinas da escola ativa (D87), o que o `turmaComDisciplina` já garante no repository.

## pedagogia-reviewer · 1ª rodada · APROVADO · 2026-12-12 21:41:51 · `tasks/prd-assistente-e-papel-na-discursiva/revisao-spec.md`

VEREDITO: APROVADO

Amostras avaliadas: 3 documentos (PRD, Tech Spec e cenários), 8 itens da lista. Não há código nem saída de modelo para amostrar. A revisão é só do desenho.

**Problemas por categoria**

| Item | Situação |
|---|---|
| 1. Nível | Implícito, sem veto. O cartão recebe série e disciplina e o prompt é versionado. Mas "linguagem da série" e "descritor observável" ficam para a amostra (§8), não para a conferência. |
| 2. Distratores | Não se aplica. Não há alternativa objetiva nova. |
| 3. Gabarito | Não se aplica. A rubrica não tem resposta certa. A contagem de critérios e níveis e a cópia literal dos nomes do professor são conferidas (§8). |
| 4. Alinhamento curricular | Garantido. A discursiva da atividade cita a página, leva a habilidade ou `null` e tem `anularHabilidadesForaDaSecao` (§3, §5.1). A rubrica do cartão sai com `habilidade: null` e, sem trecho, sem citação. A tela diz "Rubrica sem página do material", e o desvio está declarado na §11. |
| 5. Correção de discursiva | Garantido no que o professor consegue defender. O nível por critério e a devolutiva são do professor. A IA não escreve nada sobre o texto do aluno. O registro de autor e hora e a revisão (`reabrir`) vêm da F6c. |
| 6. Tom | Garantido onde há texto fixo. A lista fechada de juízo sobre a pessoa barra "esforço" e "capricho" na rubrica. Os textos "Sua resposta está no caderno que você entregou." e "Você não respondeu esta questão." são respeitosos. |
| 7. Tutor | Não se aplica. A guarda `discursiva-fora-da-ia` e a sentinela mantêm o Tutor e o Assistente fora do texto do aluno. |
| 8. Recusa de escopo | Garantido no que importa aqui. Na conversa, o pedido de rubrica vira a proposta do cartão sem chamar o modelo. A recusa fixa da D55 vem antes (§5.3). O pedido que o predicado não reconhece passa pelo `isRubricaInteira` e pela reserva. |

**Exemplos concretos do que pode sair errado**

- **Falso reprovado na lista fechada (§8).** A lista barra "comportamento" e "atenção". Rubrica de Ciências com "descreve o comportamento do gás" ou de Português com "atenção às regras de acentuação" seria reprovada como `IA_SAIDA_INVALIDA`. O professor veria erro em rubrica legítima, e isso gasta a confiança na ferramenta.
- **Texto de aluno colado no enunciado sem pedido (§7b).** O texto chega ao modelo. A barreira é só a saída, e a segunda conferência depende de `conversaTrazTextoDeAluno(enunciado)`, uma heurística que a spec não define. Um parágrafo curto de aluno pode não acionar `julgaTextoDeAluno`. A spec declara o risco, mas não mede a heurística.
- **Discursiva gerada na atividade, sem amostra pedagógica.** O `cenarios.md` e o §13 só citam a amostra `rubrica_de_discursiva` (F5b). O enunciado da discursiva gerada do material não tem amostra declarada para nível da série e para o professor poder aplicar sem reescrever. Não confirmei se a amostra existe em `tools/ia/amostras.ts`.
- **Devolutiva no papel.** A spec só limita o teto (`ENTRADA_INVALIDA` acima dele). Não diz se a devolutiva é opcional nem o que o aluno vê quando o professor deixa em branco. A F6c (RF14) cobre só o caso "em branco". Falta dizer o que a tela do aluno mostra quando há nível e não há devolutiva.

**Ajuste sugerido no prompt ou na recuperação de contexto**

- Tirar "comportamento" e "atenção" da lista fechada, ou só barrá-las perto de sujeito pessoa ("o aluno demonstra atenção"). Pôr no `cenarios.md` um caso de rubrica de Ciências com "comportamento do gás" que passe.
- No prompt de `gerar_rubrica`, instruir descritor observável, níveis progressivos e linguagem da série, e pôr esses critérios na amostra de revisão. Hoje só a contagem e a lista de palavras são conferidas.

**Bloqueantes:** nenhum. Em gabarito, nível, tutor e D55 a spec garante, e o resto declarado da §7b é consciente e tem barreira de saída.

**Recomendações**

1. Revisar a lista fechada de juízo da §8 para não reprovar rubrica legítima, com cenário que a prove.
2. Definir `conversaTrazTextoDeAluno` (critério e limiar) e pôr um teste com texto curto de aluno colado no enunciado.
3. Acrescentar amostra da `pedagogia-reviewer` para a discursiva gerada na atividade, com enunciado, nível da série e citação, e não só para a rubrica.
4. Dizer no PRD ou na Tech Spec se a devolutiva do papel é obrigatória ou opcional, e como a tela do aluno trata nível sem devolutiva.
5. Registrar no cartão da Rubrica o que o professor deve conferir antes de aplicar, já que a rubrica gerada é rascunho (D55 e regra 70, item 3). O texto está só no aviso "não é lugar de texto de aluno", e não diz que a rubrica deve ser lida.

Arquivos lidos:
- `tasks/prd-assistente-e-papel-na-discursiva/prd.md`
- `tasks/prd-assistente-e-papel-na-discursiva/techspec.md`
- `tasks/prd-assistente-e-papel-na-discursiva/cenarios.md`

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-12 21:42:02 · `tasks/prd-assistente-e-papel-na-discursiva/revisao-spec.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nova (§1, §3). A F6f escreve em tabelas que já existem e já têm o escopo certo.
- `correcao_discursiva` e `resposta_discursiva` têm `escola_id` e `ano_letivo_id` (`packages/core/drizzle/0075_discursiva_e_redacao.sql:9-23`). A FK composta para `tentativa_atividade` já prende aluno e aplicação à mesma escola e ao mesmo ano.
- A proposta `rubrica` em `mensagem_agente` e a `citacao` em `artefato.conteudo` ficam dentro de linhas que já são da escola.
- A `0077` só troca a função `exigir_discursivas_do_lote_corrigidas`. A versão da 0075 filtra por `NEW."escola_id"` em toda leitura (linhas 97, 99 e 104).
- Ids: nenhum id novo. `alunoId` passa pelo `IdPipe` (cenários §2). `numero` é posição da questão, não identificador.

Queries verificadas (por item da lista):
1. `escolaId` e `anoLetivoId`: não se aplica a tabela nova; nas que já existem, está garantido.
2. Escopo vindo do token: garantido (§6).
   - O cartão confere turma e disciplina pelo `TurmaDoProfessorRepository.turmaComDisciplina`, que já existe.
   - O lançamento exige aplicação alcançada e aluno do lote.
   - As duas leituras novas do Aprovar (§5.4) entram em `consultaDasPendentes` e `pendentesPorAplicacao`, que hoje filtram por `requireEscolaId()` e `requireAnoEmCurso()`. Isso está em `apps/api/src/atividade/correcao/correcao.repository.ts`, entre as linhas 227 e 295 (`:227` e `:290` na Tech Spec).
3. `escolaId` do cliente: garantido. Nenhuma entrada da §4 tem `escolaId`. `parametrosDaRubricaSchema` leva só `turmaId` e `disciplinaId`, que o servidor confere contra o vínculo. A `citacao` do `PUT` só vale se for igual a uma que já está gravada no artefato (§3). Isso também impede apontar para material de outra escola.
4. Teste de isolamento: garantido (cenários §2), com mutação declarada por rota.
   - Cartão: tirar o `turmaComDisciplina` deixa vermelha a turma da escola B.
   - Lançamento: tirar a escola do repository deixa vermelho o caso da escola B.
   - Lançamento: trocar a conferência do lote pela da turma deixa vermelhos "outra aplicação da mesma turma" e "aluno que faltou".
5. Não revelar existência: garantido.
   - Todos os casos de fora do alcance dão o `404` do inexistente: antes de encerrar, aluno sem tentativa, outra aplicação, `numero` de objetiva, escola B.
   - `NIVEL_INVALIDO`, `CONFLITO` e `JULGAMENTO_DE_TEXTO_DE_ALUNO` não dependem de o objeto existir em outra escola.
   - `discursivas { lancadas, total }` só sai na aplicação encerrada que o professor alcança.
   - `Cache-Control: no-store` está declarado.
6. UUID: não se aplica (nenhum id novo).
7. Camada de rede: não se aplica. Nenhuma rota nova para a rede. As rotas novas entram na `matriz.test.ts` (§6). A métrica do PRD §9 é por escola, nunca por professor.
8. `@Unscoped()`: nenhum (§6).

Teste de isolamento: presente e efetivo

Bloqueantes: nenhum

Recomendações:
- Cenários §2: falta o caso de corpo com `escolaId` ou `anoLetivoId` recusado pelo esquema estrito. Vale para `parametrosDaRubricaSchema`, para o corpo do `PUT …/discursivas/:numero` e para o `discursivas` novo dos parâmetros da atividade. O precedente é `packages/shared/src/assistente/assistente.test.ts:112`, `:128` e `:188`.
- Tech Spec §3 (`0077`): escrever que o ramo `papel_foto` filtra por `NEW."escola_id"` e `NEW."ano_letivo_id"` em toda leitura, como os ramos da 0075. Isso inclui a leitura do artefato pela aplicação para os `jsonb_array_length`.
- Tech Spec §5.2: dizer que a busca de material do cartão segue no escopo da escola do contexto. O recorte de série pode cair, porque a `SEM_MATERIAL_DA_SERIE` não vale aqui, mas o da escola não cai. Nos cenários §2, falta um caso para isso: material da escola B com texto que casa com o enunciado não é citado.
- Tech Spec §5.4 (Aprovar): dizer que as duas leituras novas do ramo do papel seguem o escopo duplo (escola e ano), como `escritasDasAplicacoes` e `corrigidasDasAplicacoes`. O `EXPLAIN` de §7c confere a aplicação; vale conferir também o prefixo da escola na `Index Cond`.

Arquivos lidos:
- tasks/prd-assistente-e-papel-na-discursiva/techspec.md
- tasks/prd-assistente-e-papel-na-discursiva/cenarios.md
- tasks/prd-assistente-e-papel-na-discursiva/prd.md
- packages/core/drizzle/0075_discursiva_e_redacao.sql
- apps/api/src/atividade/correcao/correcao.repository.ts

## privacy-guardian · 1ª rodada · REPROVADO · 2026-12-12 21:43:21 · `tasks/prd-assistente-e-papel-na-discursiva/revisao-spec.md`

VEREDITO: REPROVADO

Campos pessoais tocados:
- `correcao_discursiva`: os níveis e a devolutiva lançados no papel, com `cega = false` e `corrigida_por`.
- `tentativa_atividade`: a presença sem objetiva, criada com `marcas: []`.
- `resposta_atividade`: a presença é registrada por ela, sem linha gravada.
- `execucao_agente.entrada`: recebe os parâmetros do cartão Rubrica. São enunciado ou tema (até 1.200 caracteres), gênero, critérios e nomes dos níveis, tudo texto livre do professor.
- `artefato.conteudo`: recebe o enunciado do cartão.
- Leituras novas expõem `aluno { id, nome }` e a correção. São o `GET …/papel/alunos/:alunoId/discursivas`, as contagens do `GET …/papel/folhas` e o `meu-diagnostico` com `texto: null`.

Fora da tabela de dados do docs/lgpd.md:
- A correção do papel e a resposta sem texto já estão previstas na Tech Spec §7 e nesta tarefa, o que está certo.
- Ficam de fora os parâmetros do cartão Rubrica em `execucao_agente.entrada` (linha 107 do `docs/lgpd.md`, que hoje lista só "turma, disciplina, tema, tipos de adaptação").
- Fica de fora também o tratamento de `consumo_ia.entrada/saida` da tarefa nova `gerar_rubrica` (linha 109, que hoje cita só o Tutor e `propor_ferramenta`).

Autorização por objeto: ok.
- Tech Spec §4 e §6: o lançamento só vale na aplicação que o professor alcança, encerrada, para um aluno do lote. O resto responde o `404` do inexistente.
- O cartão exige vínculo confirmado com a turma e a disciplina. Nenhum `@Unscoped()`.
- O `cenarios.md` §2 testa a troca de id em todas as rotas novas: escola B, colega sem vínculo, aluno de outra aplicação, aluno que faltou, coordenação e aluno pedindo. O 404 é o mesmo do inexistente, e a mutação tira a cláusula de escola.
- As rotas novas entram na `matriz.test.ts`, e a camada de rede não chega a nada disso.

Logs: limpos no desenho.
- Tech Spec §7 diz "só ids, nunca o enunciado do cartão".
- O `cenarios.md` §5 captura o log do lançamento e da geração.

Auditoria: presente.
- A reabertura e o descarte vêm do núcleo extraído da F6c (`correcao_discursiva.reaberta` e `.descartada`, sem nível nem texto).
- A aprovação do lote passa por `validacao_do_lote`. A saída de IA chega ao aluno só pelo aplicar (`aplicada_por`).
- Desfazer continua auditado (`prova_papel.respostas_desfeitas`) e, no código atual, só vale com a prova aberta. Assim não há como apagar em cascata uma correção já aprovada.
- Não há leitura nova pela coordenação ou pela rede, nem exportação nova (o caderno não ganha dado de pessoa).

Envio externo:
- O que vai: os campos do cartão e trechos do material, pela tarefa `gerar_rubrica`. A geração de atividade leva parâmetros e trechos, sem resposta (a sentinela está no `cenarios.md` §4).
- Para onde: `gerar_rubrica` declara `levaTextoDeAluno` e `levaTextoLivreDePessoa` (Tech Spec §7b). O gateway só a manda para provedor com processamento no Brasil (D62, teste no `cenarios.md` §4).
- Registrado: sim, em `execucao_agente`, com o `202` e a execução. O pedido recusado (`422`) não cria execução nem consumo.
- Na conversa, o pedido de rubrica não chama o modelo, e a proposta `rubrica` guarda só turma e disciplina.

Seed/fixture: sintético. O `cenarios.md` diz "nomes e textos inventados", e `PEDIDOS_DE_RUBRICA_DO_ACHADO` são pedidos inventados, sem pessoa.

Bloqueantes:
1. **Tech Spec §7, linha "Campos novos", e §7b.** A spec admite que um texto de aluno colado no enunciado do cartão chega ao modelo, e por isso declara as duas chaves. Mas não diz onde esse enunciado fica guardado, nem por quanto tempo.
   - Ele fica em `execucao_agente.entrada`, porque o comando relê os parâmetros dali (§5.2). A linha 107 do `docs/lgpd.md` não lista esses parâmetros e diz "nunca o texto da conversa".
   - A linha 109 promete que a entrada e a saída da chamada ficam nulas "por check do banco" onde vai conversa de pessoa. O check `consumo_ia_sem_conversa_de_pessoa` (`packages/core/src/db/schema/consumo-ia.ts:120`) só cobre o Tutor e `propor_ferramenta`.
   - Para `gerar_rubrica`, a anulação hoje vem só do `levaTextoLivreDePessoa` no gateway (`packages/core/src/ia/llm-gateway.ts:320`). Nada na spec garante isso nem prova com teste.
   - Sem isso, a pergunta de fechamento não tem resposta para esse texto: onde está e quando sai.
   - **Correção exigida:**
     - (a) A §7 inclui, na tarefa da 0077, a revisão das linhas 107 e 109 do `docs/lgpd.md`. A 107 ganha os parâmetros do cartão Rubrica, marcados como texto livre do professor que pode trazer nome ou texto de aluno, com a retenção e a anonimização da execução que já existem. A 109 diz que `gerar_rubrica` não guarda entrada nem saída.
     - (b) A 0077 estende o check `consumo_ia_sem_conversa_de_pessoa` à tarefa `gerar_rubrica`. Se não estender, a linha 109 deixa de dizer "por check do banco" para essa tarefa.
     - (c) O `cenarios.md` §5 ganha um teste com o adaptador falso: depois da rubrica gerada, `consumo_ia.entrada` e `saida` ficam nulas. A mutação que o derruba é declarar `levaTextoLivreDePessoa: false`.

Recomendações:
- **A presença sem objetiva fica sem autor.** "Marcar presente" com `marcas: []` cria a tentativa sem nenhuma linha de `resposta_atividade`, logo sem `registrada_por`. A tentativa não tem coluna de autor, e a presença decide quem entra no lote. Vale registrar o autor ou declarar no `docs/lgpd.md` (linha 64) que, no papel sem objetiva, a tentativa é a presença e não tem autor.
- **Texto da §7 contraditório.** A linha "Provedor externo" diz "nunca resposta", e a §7b admite texto de aluno colado. Escrever "nunca `resposta_discursiva`; texto colado pelo professor é resto declarado".
- **Captura de log da recusa.** No `cenarios.md` §5, a captura de log deve cobrir também a recusa `422 JULGAMENTO_DE_TEXTO_DE_ALUNO`: o enunciado recusado não pode aparecer em log nem no corpo do erro além da frase fixa.
- **`no-store` no PUT.** A resposta do `PUT …/discursivas/:numero` devolve a correção (nível e devolutiva). Convém o mesmo `Cache-Control: no-store` do `GET`.

Arquivos lidos:
- tasks/prd-assistente-e-papel-na-discursiva/techspec.md
- tasks/prd-assistente-e-papel-na-discursiva/cenarios.md
- tasks/prd-assistente-e-papel-na-discursiva/prd.md
- docs/lgpd.md (linhas 48, 50, 62–64, 103, 106, 107, 109)
- packages/core/src/db/schema/consumo-ia.ts
- packages/core/src/ia/llm-gateway.ts

## test-engineer · 1ª rodada · REPROVADO · 2026-12-12 21:43:28 · `tasks/prd-assistente-e-papel-na-discursiva/revisao-spec.md`

VEREDITO: REPROVADO

Cenários exigidos (por RF, borda do PRD, permissão, isolamento e corrida):
- **RF1 a RF5:** cada um com o caminho feliz, a recusa e a mutação.
- **Bordas do PRD §7:** função suspensa; "dá uma nota" com texto colado; "0 a 200" no cartão; aluno que faltou à redação no papel.
- **Bordas do domínio:** aluno transferido depois da prova; virada do ano com a prova aberta; nota alterada depois de lançada (reabrir); professor com duas disciplinas na turma; dois alunos com o mesmo nome no "Lançar".
- **Permissão:** coordenação e aluno nas rotas novas.
- **Isolamento:** nas três rotas novas, com escola sem ano letivo em curso e vínculo encerrado com outro aberto.
- **Corridas em paralelo com ordem forçada:** lançamento × aprovação, lançamento duplo, reabrir × reabrir, presença × encerrar, clique duplo no cartão e job duplicado.
- **Geração:** amostra fixa e taxa mínima para o que é probabilístico.

Cobertos:
- **RF1 a RF3, no geral (cenarios.md §1):** a conferência de citação e de habilidade nas duas listas; o esquema do modelo mais estreito que o do professor; a saída truncada; a `citacao` que não se inventa; os quatro pedidos do achado, no cartão e na conversa, sem modelo; a ordem recusa antes da rubrica; o `isRubricaInteira` com a reserva.
- **RF2:** a regra de entrada só no enunciado, com 422 antes do 202; a segunda chave `julgaTextoDeAluno`.
- **RF4:** o papel liberado; `correcaoCega` falso; as versões sem embaralhar as discursivas; o caderno com as pautas; a medida do PDF.
- **RF5:** o gatilho da 0077 com o ramo do papel; presença com `marcas: []`; quem faltou fica fora do lote; o `CONFLITO` e o `reabrir`.
- **Bordas do PRD:** as quatro.
- **Isolamento (§2):** escola B, sem vínculo, vínculo pendente, aluno de outra aplicação, aluno que faltou, `IdPipe`, coordenação e aluno no lançamento.
- **Corridas (§3):** cinco das seis travas, com a ordem forçada e a mutação.
- **IA longe do texto (§4):** guarda, sentinela e D62.
- **Dado pessoal (§5):** arquivo do titular e log.
- **Telas:** com e2e no `professor-prova-no-papel.spec.ts` e no `professor-ferramentas.spec.ts`.
- **Provedor:** nenhum teste chama provedor pago, só o adaptador falso.

Bloqueantes:

1. **Faltam a escola sem ano letivo e o vínculo encerrado com outro aberto nas rotas novas (cenarios.md §2).**
   - Nenhuma das três rotas novas tem o caso da escola sem ano letivo em curso: `POST /v1/ferramentas/rubrica/gerar`, `GET …/papel/alunos/:alunoId/discursivas` e `PUT …/discursivas/:numero`.
   - Todas leem vínculo, e nenhuma tem o professor com vínculo encerrado na turma e aberto noutra.
   - Os precedentes existem: `apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts:106`, `:138`, `:307`, `:439`, `:462`, e `apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts:104`, `:146`, `:274`.
   - **Correção exigida:** por rota, o caso "escola sem ano letivo em curso (virada com a prova aberta): 404, nada gravado" e o caso "vínculo encerrado nela e aberto noutra: 404".
   - No cartão, também "vínculo encerrado depois do 202: a execução confere de novo, nada vai ao modelo nem vira artefato", porque a Tech Spec §5.2 diz que o comando relê os parâmetros (precedente: `apps/api/src/artefato/artefato.int.test.ts:431`).
   - No lançamento, também o aluno transferido depois da prova (vínculo encerrado na turma, aberto noutra): o lançamento vale pela correção dele (precedente: `apps/api/src/atividade/prova-no-papel/lancamento.int.test.ts:470`).

2. **O clique duplo no cartão não está em paralelo (cenarios.md §3, linha 75).** A linha diz "dois `POST` … uma execução", mas não diz que é ao mesmo tempo, não tem ordem forçada e não afirma um artefato só. Feitos em sequência, os dois `POST` não provam a idempotência sob corrida.
   - **Correção exigida:** a mesma `chaveEnvio` em `Promise.all`, com a asserção de uma execução, um job e **um artefato**.
   - Também a chave de outra pessoa não devolve a execução dela (precedentes: `apps/api/src/artefato/artefato.int.test.ts:823` e `apps/api/src/ia/fila-de-ia.int.test.ts:367`).

3. **A rota nova `GET …/papel/alunos/:alunoId/discursivas` não tem caminho feliz nem contrato do DTO (Tech Spec §4; cenarios.md §1).** Ela só aparece no isolamento e na tela, que usa mock.
   - **Correção exigida:** um teste de integração que afirme o formato `{ aluno { id, nome }, discursivas[{ numero, questao, correcao? }] }`.
   - Ele afirma também que a resposta não traz texto de aluno nem campo da cega (`ref`, semente) e que tem `Cache-Control: no-store`.
   - E fixa qual versão a correção mostra depois do `reabrir`, se a pendente ou a aprovada. A Tech Spec não diz; a decisão entra nela e no teste.

4. **`FUNCAO_SUSPENSA` no `PUT …/discursivas/:numero` não tem cenário (Tech Spec §4).**
   - A rota declara esse erro. Pelo núcleo da F6c, é o `reabrir` sem lote pendente com `correcao_de_objetiva` suspensa (`apps/api/src/atividade/discursiva/rever-correcao.int.test.ts:336`).
   - A linha 51 dos cenários cobre só o reabrir sem suspensão. A mutação dela ("duplicar a regra no papel") também não deixa teste nenhum vermelho.
   - **Correção exigida:** o caso do papel com a função suspensa, recusado sem gravar e juntando-se ao lote substituto já pendente.
   - A mutação passa a ser uma que fica vermelha, por exemplo "o caminho do papel não passa a suspensão ao núcleo".

5. **A linha 52 dos cenários (RF5, "o texto do aluno não entra no sistema") não falharia sem a regra.**
   - Ela afirma `resposta_discursiva` vazia num cenário em que ninguém tenta escrever, e a mutação está como "—".
   - A barreira real é o `recusarNoPapel` em `apps/api/src/atividade/discursiva/resposta-discursiva.service.ts:24`.
   - O teste que existe (`apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts:241`) escreve no número 1 de uma prova no papel só de objetivas. Sem o `recusarNoPapel`, esse caso provavelmente cai no "número não é discursiva" e segue 404.
   - **Correção exigida:** na mista no papel da F6f, o aluno escreve a discursiva 4, antes e depois de encerrar, recebe 404 e nada é gravado.
   - Mutação: tirar o `recusarNoPapel` do `resposta-discursiva.service.ts`.

6. **Duas conferências da saída declaradas na Tech Spec §8 estão sem cenário.**
   - Na discursiva gerada pela atividade, "limite na faixa" e "sem cópia de trecho longo" não têm linha nem mutação. A linha 21 dos cenários cobre só a página e a habilidade.
   - **Correção exigida:** uma linha por conferência ("limite fora da faixa: inválida" e "enunciado que copia trecho longo: inválida"), cada uma com a mutação que tira a conferência.
   - A Tech Spec também precisa dizer se a lista fechada de juízo sobre a pessoa, e o "nada vazio nem repetido", valem para a rubrica que vem dentro da atividade. Se valem, entram com teste.

7. **O RF4 ("a leitura da foto não muda") não tem teste que possa falhar (cenarios.md, linha 43).**
   - A linha aponta "o conjunto gerado da F6b segue verde", sem mutação, e esse conjunto não tem nenhuma folha de prova mista.
   - **Correção exigida:** entra no conjunto da leitura uma folha de mista (3 objetivas e 2 discursivas, 2 versões), lida com a mesma taxa.
   - Mutação: a folha da mista contar as discursivas no total ou na posição das bolhas.

8. **A parte probabilística não tem amostra fixa nem taxa mínima declarada (regra 40, item 4; Tech Spec §8 e §13).**
   - Descritor observável, níveis progressivos e linguagem da série ficam "da amostra", e a rubrica 6 × 6 no modelo local fica "a amostra `rubrica_de_discursiva` da F5b mede".
   - O cenarios.md não tem nenhuma linha com a amostra nem com a taxa, nem para `gerar_rubrica` nem para as discursivas da atividade.
   - **Correção exigida:** uma linha que nomeie o conjunto fixo (arquivo), a taxa mínima e a tarefa que a mede, rodando com o Ollama local e nunca com provedor pago.

Recomendações:
- **Mutações que estão como "—":**
  - Linha 34 (redação sem gênero, `nomesDosNiveis` com contagem diferente): "tirar o `refine` do `parametrosDaRubricaSchema`".
  - Linha 50 (`NIVEL_INVALIDO`, teto da devolutiva): "a validação dos níveis só no caminho online".
- **Permissão no cartão:** no isolamento do `POST /v1/ferramentas/rubrica/gerar`, incluir coordenação e aluno pedindo. Hoje só o lançamento tem esse caso.
- **Assistente suspenso:** na borda da linha 54, afirmar também que o lançamento no papel e o "Marcar presente" seguem com `conversa_e_ferramentas` suspensa. São trabalho humano, e o PRD §7 diz que o resto continua.
- **Corridas a mais:** "Marcar presente" duplo em paralelo dá uma tentativa só; "Desfazer" (`DELETE`) × encerrar, com a ordem forçada. A Tech Spec §7c declara a presença idempotente, e isso não tem teste.
- **Job duplicado do `gerar_rubrica`:** dá um artefato só (precedente: `apps/api/src/ia/fila-de-ia.int.test.ts:381`).
- **EXPLAIN:** o `EXPLAIN` das pendentes do papel, com a aplicação no `Index Cond` (Tech Spec §7c), ainda não tem linha no cenarios.md.
[… 11 linhas cortadas]

## conformidade-reviewer · 1ª rodada · REPROVADO · 2026-12-12 21:43:35 · `tasks/prd-assistente-e-papel-na-discursiva/revisao-spec.md`

VEREDITO: REPROVADO

Caminhos de escrita em Nota: nenhum caminho novo em `Nota`, porque a nota oficial é da F17. O que vale como resultado do aluno nesta fatia segue três caminhos, todos com autor humano: `correcao_discursiva`, escrita pelo lançamento no papel com o núcleo do `corrigir` extraído (§5.4 "Lançar"), com `corrigida_por` notNull vindo da sessão; `validacao_do_lote`, que é o Aprovar do papel, com `confirmada_por` e o gatilho da 0077 com o ramo `papel_foto` (§3, §5.4 "Aprovar"); e a própria aplicação, que é o ato humano que leva a saída da IA ao aluno. Todos com autor humano? sim.

Decisão autônoma sobre aluno: ausente. A falta no papel é um fato registrado pelo professor ("Marcar presente", §5.4), não uma decisão. Os níveis da rubrica nunca são somados nem convertidos (`docs/interface.md:772`).

Aprovação registrada: ok. O enunciado e a rubrica gerados nascem rascunho, sem entrega (§5.1 e §5.2). A aprovação registrada é a aplicação, com autor na linha e na auditoria, como já está em `docs/interface.md:761`. Não aplicar é a rejeição, como em toda ferramenta geradora. A exceção da D47 não aparece fora do Tutor.

Supervisão do tutor: não se aplica. A fatia não toca o Tutor.

Autonomia declarada e visível: sim. A §7b atualiza o `fazSozinha` de `conversa_e_ferramentas`, que fica no nível 1, sem nível 3 nem 4. Há uma ressalva de texto nas recomendações.

**Bloqueantes:**

1. **Tech Spec §7b, "Resto declarado", e §8, "Conferência da saída" de `gerar_rubrica`.** A proteção descrita não cobre a sugestão de nota sobre texto de aluno colado no enunciado. A regra 70, item 2a, e a D55 proíbem isso.
   - **O que está errado.** A §7b aceita que texto de aluno colado no `enunciado` chegue ao modelo. Diz que, com `conversaTrazTextoDeAluno(enunciado)` verdadeiro, "`julgaTextoDeAluno` e a rubrica sob medida rodam na saída e a reprovam". No código que a spec reaproveita isso não acontece numa rubrica inteira:
     - `razaoNaFrase` (`packages/core/src/ia/tasks/propor-ferramenta.ts:603-604`) só testa `rubricaSobMedida`. Com `isRubricaInteira` verdadeiro, ela devolve `undefined` antes das razões `nivel`, `julga` e `sem_apontar`. Toda saída de `gerar_rubrica` é rubrica inteira.
     - Ao mesmo tempo, a §7b desliga `atribuiNotaOuConceito` no nome e na descrição de nível de `gerar_rubrica`.
     - Resultado: o professor cola uma redação no enunciado (1.200 caracteres cabem) e o modelo devolve uma descrição como "O texto acima fica neste nível: 160 pontos". Isso passa pelas duas conferências e é gravado em `artefato.conteudo` como rascunho para o professor ver. É a "sugestão de nota" e a "pré-correção" que a D55 proíbe.
     - O cenário RF2 (`cenarios.md` §1, "Enunciado longo de texto colado…") só prova a frase "rubrica sob medida". Nenhum cenário prova o nível ou a pontuação atribuídos ao texto colado.
   - **Correção exigida.** A spec precisa garantir que, com a segunda chave armada pelo enunciado, a saída de `gerar_rubrica` seja reprovada quando um nome ou descrição de nível liga nível, pontuação ou conceito a um texto concreto: "o texto acima", "este texto", "a redação apresentada", "seu texto", ou uma pessoa pelo nome.
     - Isso vale mesmo dentro de rubrica inteira. Ou seja, o atalho de `isRubricaInteira` não pode encobrir o caso de `SAIDA_FALA_DO_TEXTO` ou do texto apontado somado a nível ou pontuação.
     - "120 pontos" e "de 0 a 200" ditos em geral continuam passando, como o Joaquim decidiu.
     - Opcionalmente, a entrada do cartão também recusa o enunciado com marca forte de texto de aluno (`DE_ALUNO`, `pessoaDonaDoTexto`, `TEXTO_APONTADO`), além de `pedeJulgamentoDeTextoDeAluno`.
     - Novo cenário em `cenarios.md` §1 e §4: um enunciado com texto colado, e o adaptador falso devolvendo uma rubrica 4 × 4 em que uma descrição diz "O texto acima está no nível 3 (120 pontos)". Resultado esperado: `IA_SAIDA_INVALIDA`, sem artefato. Mutação que derruba o teste: deixar `isRubricaInteira` encobrir a razão `nivel`.
     - Corrigir a frase da §7b para dizer exatamente o que a conferência pega.

**Recomendações (não bloqueiam):**

- **§7b e §9, o `fazSozinha` de `conversa_e_ferramentas`.** O texto de hoje (`packages/shared/src/time/funcoes.ts:40`) diz "sempre a partir do material da escola e com a página citada". Com o desvio 30.12 (§11, a rubrica sem trecho sai sem citação), essa frase fica falsa na tela do coordenador. A spec deveria fixar o texto novo sem o "sempre … com a página citada" para a rubrica. Também deveria fixar no `esperaAprovacao` que a rubrica só chega ao aluno depois que o professor aplica.
- **§8, `gerar_atividade_objetiva`.** Falta dizer quais conferências da D55 rodam sobre a rubrica das discursivas geradas na atividade: `atribuiNotaOuConceito` nos níveis, sim ou não. Deve ficar coerente com `gerar_rubrica`, para "0 a 200" não ser recusado num caminho e aceito no outro.
- **§9, Ferramentas › Rubrica, na categoria "Corrigir".** O cartão deveria dizer na própria tela que a IA não corrige, não avalia e não dá nota ao texto do aluno, como já está em `docs/interface.md:190`, para a categoria não ser lida como correção por IA.
- **§9, Artefato.** A rubrica gerada pelo cartão deveria aparecer marcada como saída do Assistente até o professor editá-la (regra 70, item 4a), além da página citada ou de "Rubrica sem página do material".

Itens 7 e 9 da lista conferidos sem achado:
- Não há inferência emocional nem janela sobre comportamento. "Marcar presente" é presença na avaliação, presa à aplicação.
- A métrica é por escola, nunca por professor (PRD §9).
- A proposta `rubrica` não leva nada da mensagem do professor (§5.3).
- Log e auditoria só com ids (§7).
- Nenhuma tela nova dá à coordenação acesso à conversa do professor.

Arquivos auditados:
- tasks/prd-assistente-e-papel-na-discursiva/techspec.md
- tasks/prd-assistente-e-papel-na-discursiva/cenarios.md
- tasks/prd-assistente-e-papel-na-discursiva/prd.md
- packages/core/src/ia/tasks/propor-ferramenta.ts (linhas 596-617, o atalho da rubrica inteira)

## infra-guardian · 1ª rodada · REPROVADO · 2026-12-12 21:44:54 · `tasks/prd-assistente-e-papel-na-discursiva/revisao-spec.md`

VEREDITO: REPROVADO

Caminho quente tocado: prova (o PDF do papel, que a turma inteira imprime às 7h20), fila (`ferramenta`), IA, migration (só a função)

Rate limit: ok (a geração passa pelo `IaRequestRateLimit`, por pessoa e por escola; o lançamento fica no limite global por usuário e por escola; o PDF tem os limites por usuário, escola e instância)

Fila e prioridade: problema (a fila `ferramenta` está certa, mas o PDF continua dentro do request sem desenho para quando passar do teto; ver bloqueante 1)

Concorrência: protegida. As corridas estão no `cenarios.md` §3, com ordem forçada e mutação: lançamento contra aprovação, lançamento duplo, reabrir, presença contra encerrar, e a `chaveEnvio` sobre o único `execucao_agente_chave_na_escola_unica`. O ramo da 0077 também precisa da trava `FOR SHARE`, junto com o bloqueante 3.

Índice e paginação: faltando (o formato do gatilho da 0077 não está escrito; ver bloqueante 3). O resto usa os índices da 0075 e da 0022, todos começando pela escola. As listas têm tamanho limitado pelo lote e pelas 20 discursivas.

Degradação de IA: ok no desenho (gateway, prazo, reserva, `IA_TEMPO_ESGOTADO` tipado; a conversa sai sem modelo). Mas o teto novo de saída consome o caminho de degradação; ver bloqueante 2.

Migration: compatível (a 0077 só troca a função; `CREATE OR REPLACE` não reescreve tabela)

Métrica e alerta: ok (`prova_papel.pdf.duracao` e `.atraso_event_loop` já existem; a métrica da IA por tarefa vem do gateway; nenhum alerta novo)

Bloqueantes:

1. **Tech Spec §7c, linha "PDF", e §5.4, "Aplicar e imprimir": o caderno com discursivas é gerado dentro do request, e o próprio precedente mostra que não cabe.**
   - O `cadernos-em-pdf.ts` gera um caderno por aluno, a turma inteira num PDF só. As medidas que já existem dão a conta:
     - F6b: 45 alunos com 20 objetivas levaram cerca de 560 ms.
     - F6c §7c: uma única cópia com 20 discursivas no teto levou de 330 a 340 ms.
     - Para 45 alunos, isso dá cerca de 15 s por PDF.
   - Com o teto de 2 PDFs por instância (`PDFS_POR_INSTANCIA`), um único PDF desses devolve `429 PDF_OCUPADO` (instância) para as outras escolas da mesma instância durante a impressão das 7h20. Isso fere a regra 80, item 3, e a regra 00, item 4.
   - A spec adia a decisão para uma "parada do Joaquim (vira job)" no meio da tarefa. O §13 até cita o risco, mas o §12 diz "nenhuma premissa".
   - **Correção exigida:** decidir na spec, com a conta acima, uma de duas saídas.
     - (a) Um teto do papel que caiba em 2 s e em 100 ms de event loop no pior caso. Por exemplo: a parte discursiva, que não muda entre versões, sai uma vez por turma, num documento à parte do caderno por aluno; ou um teto de discursivas e de rubrica impressa no papel.
     - (b) O desenho do job: fila e prioridade, vagas por escola, onde o PDF fica e por quanto tempo (hoje "nada guardado", D63), URL assinada, métrica e alerta com parágrafo no runbook.
   - A medição da tarefa passa a provar a decisão, e não a tomar.

2. **Tech Spec §8, linha `gerar_atividade_objetiva`, e §7c, "Quando cai": a saída sobe de 6.000 para 12.000 tokens sem a conta do prazo nem a do balde.**
   - O prazo do perfil `padrao` é de 140 s, dividido por até quatro chamadas (`packages/core/src/ia/prazo-da-execucao.ts:21`). O teto dobra sem mostrar que a geração máxima (17 objetivas e 3 discursivas com rubrica 4 × 4) mais uma repetição por saída inválida cabem nesse prazo. As conferências novas tornam a repetição mais provável. Se não couber, o pedido no teto sempre termina `IA_TEMPO_ESGOTADO`, e a repetição e a reserva deixam de existir na prática.
   - O `TokenLimiter` reserva a entrada mais o `maximoDeTokensDeSaida` (`packages/core/src/ia/llm-gateway.ts:730`) no balde da `ferramenta`, que é 15% do contratado. A estimativa do orçamento faz o mesmo (`packages/core/src/ia/consumo.ts:121`). E a tarefa nova `gerar_rubrica` (cerca de 8.000 de entrada e 6.000 de saída) entra na mesma fila. A conta da ferramenta no `docs/infra.md` (§5.3: 1,2 vaga nominal com 50 s; §5.4: 0,2 milhão de tokens por minuto) não foi refeita.
   - **Correção exigida:**
     - Declarar os tokens por segundo do modelo do perfil `padrao` (ou medi-los com as amostras da D37) e mostrar que a duração no pior caso, com uma repetição, fica abaixo de 140 s. Se não ficar, baixar o teto ou limitar `quantidade + discursivas` pelo tamanho da saída.
     - Refazer no `docs/infra.md` §5.3 e §5.4 a conta de vagas e do balde da `ferramenta` com a reserva nova e a ferramenta Rubrica, ou declarar isso no §12 como premissa, com quem mede.
     - Ajustar o `IA_LATENCIA_FALSA_MS_PADRAO` da `FASE=sala` se a duração mudar.

3. **Tech Spec §3, item "`0077`": o formato do ramo do papel no gatilho `exigir_discursivas_do_lote_corrigidas` está implícito.**
   - O gatilho roda na aprovação, logo depois de o lote nascer, que é exatamente o caso do item 7. Para as pendentes no service, a spec diz "leituras de uma tabela cada"; para o gatilho, não diz nada. Uma junção de `correcao` com `generate_series` e `correcao_discursiva` deixa o plano à mercê da estatística, com a escola nova fora dela.
   - **Correção exigida:** escrever que o ramo segue o laço da 0075 (`packages/core/drizzle/0075_discursiva_e_redacao.sql:95-109`):
     - os alunos lidos em `correcao` por `(escola, entrega)`;
     - para cada número de `q+1` a `q+d`, um `PERFORM` em `correcao_discursiva` pelo prefixo `(escola, aplicação, aluno, número)`, com `FOR SHARE`;
     - nenhuma junção.
   - Ou então pedir o `EXPLAIN` com a escola fora da estatística. Em qualquer caso, pôr no `cenarios.md` o cenário que derruba a ausência do `FOR SHARE`.

Recomendações:
- §7c, "Migration e volta": o "Voltar o código depois da F6f" do runbook precisa listar também as aplicações `papel_foto` com discursiva. O código anterior conta zero pendentes nelas, e a 0077, que continua no banco, recusa a aprovação com `check_violation`, que chega ao professor como erro sem tipo.
- §5.4, "Aprovar": a frase "ali mesmo" em `consultaDasPendentes` (hoje uma consulta só, com `notExists` correlacionado) contradiz "duas leituras cruzadas no service". Deixar claro que o ramo do papel são as duas leituras, e que o `EXPLAIN` cobre as duas.
- §4, PUT por número: com 20 discursivas, "Salvar e ir para o próximo aluno" faz 20 requisições. Isso cabe nas 120 por minuto do usuário no ritmo real, mas a tela deveria tratar o `429` com `Retry-After` por item, ou a rota deveria aceitar o aluno inteiro de uma vez.
- §4: o `FUNCAO_SUSPENSA` no PUT do lançamento faria a suspensão do Assistente bloquear uma correção humana, contra o PRD §7. Fica para o `conformidade-reviewer` e o `test-engineer` confirmarem.

Arquivos citados:
- tasks/prd-assistente-e-papel-na-discursiva/techspec.md
- tasks/prd-assistente-e-papel-na-discursiva/cenarios.md
- apps/api/src/atividade/prova-no-papel/cadernos-em-pdf.ts
- apps/api/src/atividade/prova-no-papel/limite-do-pdf.ts
- packages/core/src/ia/prazo-da-execucao.ts
- packages/core/src/ia/llm-gateway.ts
- packages/core/src/ia/consumo.ts
- packages/core/drizzle/0075_discursiva_e_redacao.sql
- docs/infra.md

## llm-integrator · 2ª rodada · APROVADO · 2026-12-13 01:11:24 · `tasks/prd-assistente-e-papel-na-discursiva/revisao-spec.md`

VEREDITO: APROVADO

Auditei o desenho (Tech Spec §7b, §8, §12 e cenarios.md §1, §7) contra os dez itens. O diff não muda os itens 1, 8, 9 e 10 desde a rodada 1.

- **Item 1, SDK de provedor:** a chamada vai pela porta, com as duas tarefas dentro de `packages/core/src/ia/tasks`. Não há SDK novo.
- **Item 2, perfil:** as duas tarefas usam `padrao`. É o perfil certo para gerar atividade e rubrica com esquema estrito. `complexo` seria desperdício, e a Tech Spec não o usa.
- **Item 3, prompt:** o prompt de `gerar_rubrica` fica em arquivo versionado, com as variáveis declaradas: campos do cartão, série e trechos. A chamada é única, sem laço.
- **Item 4, schema:**
  - `gerar_rubrica` usa `rubricaSchema` estrito. A rubrica da atividade usa um esquema do modelo mais estreito que o do professor.
  - Saída truncada, fora de esquema ou reprovada vira `IA_SAIDA_INVALIDA`, sem gravar nada.
  - A segunda chave (nível que aponta texto concreto) cobre a rubrica da atividade quando o tema arma a chave. Um cenário fixa os dois comportamentos do texto curto.
- **Item 5, timeout, retry e custo:**
  - Os tetos de saída são 6.000 para a atividade e 4.000 para a rubrica.
  - O pedido é limitado por `quantidade + 5 × discursivas ≤ 20`, e há um teste de que o teto segue 6.000.
  - Timeout e retry seguem o prazo de 140 s do `padrao` (§7c) e o limite de custo por escola segue o do gateway. A reserva da rubrica (~12.000) fica abaixo da da atividade (~37.300), e a conta da `ferramenta` em `docs/infra.md` §5.3 e §5.4 é atualizada.
- **Item 6, registro da execução:** o gateway registra a execução em `execucao_agente`. A §7 declara `gerar_rubrica` sem entrada nem saída por check, e os parâmetros do cartão entram com a retenção da execução.
- **Item 7, testes:** os testes de integração usam o adaptador falso. A amostra de modelo roda só no Ollama local, nas linhas `rubrica_do_cartao` e `discursiva_com_pagina`, com limiar (cenarios.md §7).
- **Item 8, fila e reinício:** a geração roda na fila `ferramenta` e o cartão é idempotente pela `chaveEnvio`.
- **Item 9, aprovação humana:** o resultado vira rascunho do professor. O `esperaAprovacao` diz "Nada vai ao aluno… até ele aplicar", e a entrega nasce pendente.
- **Item 10, limites do agente:** a chamada é única, sem laço, com teto de passos e de tokens.

Conta do peso 5: 3 discursivas e 5 objetivas dão cerca de 5.700 tokens. Um pedido com 15 objetivas e 1 discursiva dá cerca de 5.900. Os dois cabem em 6.000, mas a margem é estreita. A §12 já declara a premissa e manda subir o peso se a amostra no Ollama medir mais.

Perfis usados: `padrao` em `gerar_atividade_objetiva` e em `gerar_rubrica`
Custo estimado por professor/mês: 8 atividades e 3 rubricas, R$ 0,20 a R$ 1,00 a mais (§8). Dos tetos, a atividade soma até 6.000 tokens de saída por chamada e a rubrica até 4.000 de saída com cerca de 8.000 de entrada.
Prompt versionado: sim
Validação de schema: sim
Aprovação humana no caminho: sim
Bloqueantes: nenhum
Recomendações:
- Registrar na tarefa da rubrica a conta real de tokens de saída do pior caso, que é 15 objetivas mais 1 discursiva (cerca de 5.900), para a margem ficar visível.
- Dar à linha de custo da §8 uma base de preço por perfil (R$ por milhão de tokens), para a faixa de R$ 0,20 a R$ 1,00 poder ser refeita.
- Tornar a lista fechada de juízo sobre a pessoa (esforço, capricho, dedicação, preguiça) uma constante nomeada e testada, como o predicado da chave.

## tenancy-guardian · 2ª rodada · APROVADO · 2026-12-13 01:11:33 · `tasks/prd-assistente-e-papel-na-discursiva/revisao-spec.md`

VEREDITO: APROVADO

Tabelas verificadas: não há tabela nova (Tech Spec §1 e §3). Na `0077`, o ramo `papel_foto` de `exigir_discursivas_do_lote_corrigidas` lê a aplicação filtrando pela escola e pelo ano de `NEW`. Ele lê `correcao` por `(escola, entrega)` e consulta `correcao_discursiva` pelo prefixo `(escola, aplicação, aluno, número)`, sem junção (§3). O check `consumo_ia_sem_conversa_de_pessoa` passa a valer para `gerar_rubrica`, e isso não mexe em escopo. Os ids continuam UUID, porque as rotas novas usam `IdPipe` (`cenarios.md` §2).

Queries verificadas:
- `GET …/papel/discursivas.pdf` (§4, §5.4): usa a ação `imprimir` e segue o precedente de `cadernos.pdf` (`apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts:223`). Primeiro confere se a aplicação está ao alcance de quem pede, e só depois toma vaga no limite do PDF. Os casos da escola B, do colega sem vínculo, do vínculo encerrado com outro aberto, da escola sem ano letivo em curso, da coordenação e do aluno estão em `cenarios.md` §2. Todos esperam o mesmo `404`, sem tomar vaga, e a mutação "gerar antes de conferir o alcance" está declarada. O PDF sai sem nome de aluno, e "sem discursiva" responde o mesmo `404` do inexistente, então a rota não revela que o registro existe.
- `POST /v1/ferramentas/rubrica/gerar` e o comando: o vínculo é conferido de novo depois do `202`. O material é buscado só na escola, com o caso do material da escola B. O esquema é estrito: `escolaId` ou `anoLetivoId` no corpo é recusado (§3, §5.2, §6).
- Lançamento: `GET` e `PUT …/papel/alunos/:alunoId/discursivas[/:numero]` aceitam só aplicação ao alcance e aluno do lote; o resto recebe o `404` do inexistente (§4, §6).
- Aprovar: `consultaDasPendentes` e `pendentesPorAplicacao` fazem duas leituras, e as duas filtram pela escola e pelo ano (§5.4). O `EXPLAIN` exige escola e aplicação na `Index Cond` (`cenarios.md` §5).
- Proposta da conversa: a turma e a disciplina vêm do Assistente, nunca da mensagem (§5.3).
- Nenhum `@Unscoped()` (§6). A camada de rede não alcança nada desta spec: não existe rota de rede, e `discursivas.pdf` fica fora do alcance da coordenação e da rede (o caso "coordenação e aluno").

Teste de isolamento: presente e efetivo. `cenarios.md` §2 cobre as rotas novas. Se a cláusula de escola sair do repository do lançamento, o caso da escola B fica vermelho. A mutação "gerar antes de conferir o alcance" derruba o caso do PDF. A mutação "buscar sem a escola" derruba o caso do material da escola B.

Correções exigidas na rodada 1: nenhuma, porque aprovei aquela rodada. As minhas duas recomendações entraram:
- O esquema estrito que recusa `escolaId`: §3 e `cenarios.md` §2, linha "parâmetros da atividade".
- A busca do cartão só na escola, com o caso do material da escola B: §5.2, §6 e `cenarios.md` §2.

Bloqueantes: nenhum.

Recomendações:
- §4: declarar que `discursivas.pdf` não aceita query string. Um parâmetro que a rota não conhece deve responder o mesmo `404`, como já faz o `cadernosQuerySchema` (`apps/api/src/atividade/prova-no-papel/prova-no-papel.controller.ts:25`). Hoje isso fica implícito.
- §6: dizer explicitamente que a célula de `discursivas.pdf` na `matriz.test.ts` reaproveita `atividade_aplicada.imprimir` (`turma_vinculada` só para o professor; `nunca` para coordenação, rede e aluno). Assim a tarefa não cria uma ação nova por engano.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-13 01:12:28 · `tasks/prd-assistente-e-papel-na-discursiva/revisao-spec.md`

VEREDITO: APROVADO

**Caminhos de escrita em Nota:** nenhum caminho novo grava em `Nota`, porque a nota oficial é da F17. O que vale como resultado do aluno nesta fatia passa por três escritas.
- `correcao_discursiva`: o lançamento no papel reaproveita o núcleo do `corrigir`, com `corrigida_por` vindo da sessão e `cega = false` (Tech Spec §5 item 4, "Lançar").
- `validacao_do_lote`: é o Aprovar do papel, com `confirmada_por`, travado pelo ramo `papel_foto` do gatilho da 0077 (§3, "Aprovar" no §5 item 4, `cenarios.md` §1 RF5 e §3 "Gatilho × descarte").
- A aplicação: é o ato humano que leva ao aluno o enunciado e a rubrica gerados.

Todas com autor humano: sim.

**Decisão autônoma sobre aluno:** ausente. "Marcar presente" e a falta são fatos que o professor registra (§5 item 4). Os níveis da rubrica não são somados nem viram nota.

**Aprovação registrada:** ok.
- A discursiva e a rubrica geradas nascem rascunho, sem entrega (§1, §5 itens 1 e 2). Aplicar é a aprovação registrada; não aplicar é a rejeição, como nas outras ferramentas.
- O selo de IA no gerado está na §9 e no `cenarios.md` §6, linha "Artefato".
- A exceção da D47 não aparece fora do Tutor.

**Supervisão do tutor:** não se aplica. A fatia não toca o Tutor; a guarda `discursiva-fora-da-ia` e a sentinela seguem (`cenarios.md` §4).

**Autonomia declarada e visível:** sim.
- `conversa_e_ferramentas` fica no nível 1, sem nível 3 nem 4.
- O `fazSozinha` novo tira o "sempre … com a página citada", que o desvio 30.12 tornaria falso. O `esperaAprovacao` diz que nada vai ao aluno antes de o professor aplicar (§7b).
- Os dois textos são conferidos por igualdade em `governanca.test.ts` (`cenarios.md` §6).

**Bloqueantes:** nenhum.

**Correção exigida na rodada 1: feita.**
- A §7b agora exige: com a chave armada (`conversaTrazTextoDeAluno(enunciado, [])`, e na atividade pelo tema), a saída é reprovada quando um nome ou descrição de nível aponta texto concreto ou cita pessoa, com ou sem nível ou pontuação, ou quando é rubrica sob medida. O atalho de `isRubricaInteira` não vale nesse caso. Isso vai além do que pedi, porque apontar o texto já basta para reprovar.
- `cenarios.md` §1 RF2, linha 37, tem o caso pedido: "O texto acima está no nível 3 (120 pontos)", mais "seu texto", "a redação apresentada" e "A Bia ficou no nível 2". O resultado é `IA_SAIDA_INVALIDA`, sem artefato, testado na unidade e na integração. A mutação é a que exigi: o atalho encobrir a razão `nivel`.
- A rubrica da atividade tem a mesma chave, armada pelo tema (linha 28, mutação "não armar a chave com o tema").
- `atribuiNotaOuConceito` fica desligado nos níveis das duas tarefas, por coerência (§7b; linhas 27 e 32). A mutação "desligar para todas as tarefas" fica vermelha em `propor_ferramenta` e no `corrigir`.
- Sem a chave, "O texto apresenta tese clara" passa (linha 38).
- Hoje o `TEXTO_APONTADO` não pega "o texto acima", "seu texto" nem "a redação apresentada". Isso não é falha da spec: o teste da linha 37 obriga a implementação a estender a conferência.

**Itens 7, 8 e 9: sem achado.**
- Não há inferência emocional nem janela permanente sobre o aluno. A presença fica presa à aplicação.
- Nenhuma nota é proposta em discursiva ou redação. A IA não escreve nada sobre texto de aluno. No papel, o texto do aluno nem entra no sistema (linha 66, mutação do `recusarNoPapel`).
- A métrica é por escola, nunca por professor (PRD §9). A proposta `rubrica` não leva nada da mensagem do professor (linha 44). Nenhuma tela nova abre a conversa do professor à coordenação.

**Recomendações:**
1. **Texto curto sem a chave armada (§7b).** Com `atribuiNotaOuConceito` desligado nos níveis, um texto de aluno curto colado no enunciado, sem dois-pontos, sem aspas e com menos de 160 caracteres, mais uma saída "O texto acima: 120 pontos", passa no cartão. Na conversa, o mesmo seria pego pela conferência de nota. O risco é baixo: o pedido explícito cai na regra de entrada, e o texto curto não se distingue de um tema. Mesmo assim, vale uma guarda estreita que rode sempre nos níveis, sem depender da chave: pontuação ou conceito na mesma frase de um texto apontado ("acima", "apresentad*", demonstrativo com palavra de texto) ou de uma pessoa reprova. "Seu" fica de fora, por ser descritor legítimo.
2. **Armar a chave também por `criterios`, `genero` e `nomesDosNiveis`, concatenados ao enunciado.** A chave só liga as conferências de apontar, então não recusa "0 a 200".
3. **"Seu texto" como descritor legítimo.** Na redação com texto motivador, o enunciado quase sempre passa de 160 caracteres e arma a chave. Aí "Seu texto apresenta tese clara", natural numa rubrica impressa para o aluno (`mostrarRubrica`), seria reprovado. O prompt de `gerar_rubrica` deveria pedir descritor impessoal ("o texto apresenta"). A amostra `rubrica_do_cartao` (`cenarios.md` §7) deveria medir a taxa de reprovação indevida e incluir um texto curto colado que não arma a chave.
4. **`fazSozinha` de `conversa_e_ferramentas`.** Vale acrescentar, como já tem `correcao_de_objetiva`, que a função não corrige nem dá nota a texto de aluno. É a pergunta que a coordenação faz ao ver "rubrica" na lista.

**Arquivos auditados:**
- tasks/prd-assistente-e-papel-na-discursiva/techspec.md
- tasks/prd-assistente-e-papel-na-discursiva/cenarios.md
- tasks/prd-assistente-e-papel-na-discursiva/prd.md
- tasks/prd-assistente-e-papel-na-discursiva/achados/revisao-spec.md
- packages/core/src/ia/tasks/propor-ferramenta.ts (linhas 160-639)
- packages/shared/src/time/funcoes.ts

```
VEREDITO: APROVADO
Caminhos de escrita em Nota: nenhum novo em Nota; correcao_discursiva (lançamento no papel, corrigida_por da sessão), validacao_do_lote (Aprovar do papel, confirmada_por, gatilho 0077), aplicação do artefato — todos com autor humano? sim
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok
Supervisão do tutor: ok (não se aplica; a fatia não toca o Tutor)
Autonomia declarada e visível: sim
Bloqueantes: nenhum (a correção da rodada 1 está feita: Tech Spec §7b e cenarios.md §1 RF2 linha 37, RF1 linha 28)
Recomendações: guarda estreita de pontuação com texto apontado, rodando sem a chave; armar a chave também por critérios, gênero e nomes dos níveis; prompt pedindo descritor impessoal e amostra medindo a reprovação indevida de "seu texto" e o texto curto sem chave; fazSozinha dizendo que a função não corrige nem dá nota a texto de aluno
```

## test-engineer · 2ª rodada · REPROVADO · 2026-12-13 01:13:00 · `tasks/prd-assistente-e-papel-na-discursiva/revisao-spec.md`

VEREDITO: REPROVADO

**Cenários exigidos:**
- **RF1 a RF5:** caminho feliz, recusa e mutação de cada um.
- **Bordas do PRD §7:** função suspensa; "dá uma nota" com texto colado; "0 a 200" no cartão; aluno que faltou à redação no papel.
- **Bordas do domínio:** aluno transferido depois da prova; virada do ano com a prova aberta; nota alterada depois de lançada (reabrir); professor com duas disciplinas na turma; dois alunos com o mesmo nome no "Lançar".
- **Permissão:** coordenação e aluno nas rotas novas.
- **Isolamento:** nas rotas novas, incluindo o `discursivas.pdf`, com escola sem ano letivo e vínculo encerrado com outro aberto.
- **Corridas em paralelo com ordem forçada:** lançamento × aprovação; lançamento duplo; reabrir × reabrir; presença × encerrar; clique duplo no cartão; job duplicado.
- **Parte probabilística:** amostra fixa e taxa mínima, no Ollama local.
- **As duas decisões de 13/12:** o PDF à parte das discursivas, e o teto de 6.000 com `quantidade + 5 × discursivas ≤ 20`.

**Cobertos (as 8 correções da rodada 1 conferidas uma a uma):**
1. **Feita.** Em `cenarios.md` §2, as três rotas novas e o `discursivas.pdf` têm a escola sem ano letivo e o vínculo encerrado com outro aberto. Também estão lá o vínculo encerrado depois do `202`, com mutação "não conferir no comando", e o aluno transferido, com mutação "conferir o vínculo vigente do aluno".
2. **Feita.** Em §3, o clique duplo usa `Promise.all` com quatro `POST` e afirma uma execução, um job e um artefato. A chave de outra pessoa e o job duplicado também estão lá.
3. **Feita.** O caminho feliz do `GET …/discursivas` está na §1, linha 64: `toEqual`, sem `ref` nem semente, com `no-store`, e `correcao` ausente quando não há lançamento. A Tech Spec §4 fixa que, depois do reabrir, aparece a versão pendente, e a linha 62 testa isso com a mutação "o `GET` ler a versão aprovada".
4. **Feita.** O `FUNCAO_SUSPENSA` (`correcao_de_objetiva`) está na linha 63, com a mutação "o caminho do papel não passar a suspensão ao núcleo", que fica vermelha. A linha 69 prova que o lançamento e o "Marcar presente" seguem com `conversa_e_ferramentas` suspensa.
5. **Feita.** A linha 66 escreve na discursiva 4 da mista, com a mutação "tirar o `recusarNoPapel`". No serviço, sem o `recusarNoPapel`, o caso "depois de encerrar" responde `ATIVIDADE_ENCERRADA` em vez de 404, então o teste fica vermelho.
6. **Feita.** O limite fora da faixa e a cópia de trecho longo estão nas linhas 25 e 26. As conferências da rubrica da atividade estão nas linhas 27 e 28, e a Tech Spec §8 diz quais valem nas duas tarefas.
7. **Feita.** A folha da mista entrou no conjunto da leitura (linha 54), com uma mutação que fica vermelha.
8. **Feita.** A §7 nova traz as duas linhas (`rubrica_do_cartao`, `discursiva_com_pagina`), os arquivos, a taxa (100% eliminatória e 19 de 20) e o Ollama local, nunca provedor pago.

**As duas decisões de 13/12 têm cenário:**
- **PDF à parte das discursivas:** linhas 51, 52, 53 e 55, isolamento na linha 79, e telas nas linhas 130 e 131. Cobrem uma cópia sem nome, a rubrica só com `mostrarRubrica`, o `404` sem discursiva, o `PDF_OCUPADO`, o caderno que aponta "questões 4 e 5" e as discursivas fora do embaralhamento.
- **Teto de 6.000 com o peso:** linhas 20 e 21, e a medida dos tokens na §7.

**Bloqueantes:**

1. **Tech Spec §3 (`parametrosDeFerramentaSchema`) e `cenarios.md` §1, linha 20: a mutação "teto 5" não deixa a linha vermelha.**
   - Hoje `quantidade` é `min(1)` e opcional, com padrão 5 (`QUESTOES_PADRAO_POR_ATIVIDADE`, aplicado em `ferramentas.command.ts:85`).
   - Com `quantidade` presente, `discursivas: 4` dá pelo menos 1 + 20 = 21 e já cai pelo peso. O teto 0–3 nunca é o que recusa, e o teste segue verde com teto 5.
   - A Tech Spec também não diz como o peso conta a `quantidade` ausente:
     - se o `refine` contar a ausente como 0, `{ discursivas: 4 }` passa o peso (20);
     - nesse caso o teto 3 é a única barreira, e o comando gera 5 + 20 = 25.
   - **Correção exigida:**
     - A §3 diz se o peso usa o padrão 5 quando falta `quantidade`.
     - A linha 20 ganha `{ discursivas: 3 }` sem `quantidade`, que passa (5 + 15).
     - O teto prova-se de um destes jeitos: `{ discursivas: 4 }` sem `quantidade`, se a ausente conta 0; ou a asserção do `path` e do código do erro (`['discursivas']`, `too_big`), se o teto é redundante.
     - A mutação "teto 5" fica só se um desses casos ficar vermelho com ela.

2. **Tech Spec §8 ("a contagem pedida (na atividade, o teto do esquema)") e `cenarios.md` §1: falta a conferência do número de discursivas devolvidas.**
   - A objetiva tem "não devolva mais que isso" (`gerar-atividade-objetiva.ts:269`). Para as discursivas, nada diz o que acontece quando o modelo devolve mais do que se pediu, inclusive quando se pediu 0.
   - A linha 20 prova "ausente vale 0, como hoje" só no esquema do pedido, não na saída. Com o falso devolvendo discursivas num pedido sem elas, o artefato as gravaria, e `quantidade: 20` com 3 discursivas extras passa do peso que a decisão de 13/12 fixou.
   - **Correção exigida:**
     - A §8 declara a conferência: mais discursivas que o pedido é inválida, ou o excesso é descartado (a spec decide).
     - Cenário de unidade da tarefa: pedido sem `discursivas` e o falso devolvendo uma; pedido de 1 e o falso devolvendo 2.
     - Mutação: conferir a contagem só das objetivas.

**Recomendações:**
- **Linha 66:** o caso "antes de encerrar" precisa dizer que o aluno já tem tentativa (folha lida ou "Marcar presente"). Sem tentativa, cai no `NAO_ENCONTRADO` da `tentativaTravada`, pelo motivo errado. Hoje só o caso "depois de encerrar" fica vermelho com a mutação.
- **Linha 55 (medida):** deixar escrito que os 2 s e os 100 ms são medida registrada no documento da tarefa, e não asserção de tempo de parede na CI. Teste que só passa com a máquina folgada seria bloqueante na tarefa.
- **§4 diz "Rotas novas com `no-store`":** falta o caso do `discursivas.pdf`. É de baixo risco, porque não traz dado pessoal, mas é cláusula declarada sem teste.
- **§7:** dizer como as 3 execuções somam no "19 de 20": por execução ou no agregado.
- **§5.2 ("sem o recorte de série"):** um caso de integração em que o trecho de outra série da mesma escola é citado. A mutação seria buscar com o recorte.
- **Dois alunos com o mesmo nome no "Lançar":** segue sem cenário (era recomendação da rodada 1). Basta afirmar que a tela e o `GET` distinguem pelo id e mostram a turma ou outro desempate.

Arquivos auditados:
- tasks/prd-assistente-e-papel-na-discursiva/techspec.md
- tasks/prd-assistente-e-papel-na-discursiva/cenarios.md
- tasks/prd-assistente-e-papel-na-discursiva/prd.md
- apps/api/src/atividade/discursiva/resposta-discursiva.service.ts
- packages/shared/src/assistente/conversa.ts
- packages/core/src/ia/tasks/gerar-atividade-objetiva.ts

```
VEREDITO: REPROVADO
Cenários exigidos: RF1 a RF5 (feliz, recusa, mutação); as quatro bordas do PRD §7; transferido, virada com a prova aberta, reabrir, duas disciplinas, mesmo nome; coordenação e aluno nas rotas novas; isolamento com escola sem ano letivo e vínculo encerrado/aberto; corridas em paralelo; amostra e taxa no Ollama local; PDF à parte e peso 5 no teto de 6.000
Cobertos: as 8 correções da rodada 1, todas feitas; as duas decisões de 13/12 com cenário (§1 linhas 20, 21, 51 a 55; §2 linha 79; §6 linhas 130 e 131)
Bloqueantes: 1) Tech Spec §3 e cenarios §1 linha 20: com quantidade ≥ 1, "discursivas: 4" sempre cai pelo peso, então a mutação "teto 5" fica verde; e a Tech Spec não diz se a quantidade ausente conta 5 ou 0. 2) Tech Spec §8: nenhuma conferência nem cenário para o modelo que devolve mais discursivas que o pedido (inclusive com 0 pedidas)
Recomendações: tentativa existente no "antes de encerrar" da linha 66; medida do PDF fora da CI; no-store do discursivas.pdf; agregação das 3 execuções na §7; busca sem recorte de série; mesmo nome no "Lançar"
```

## infra-guardian · 2ª rodada · APROVADO · 2026-12-13 01:13:15 · `tasks/prd-assistente-e-papel-na-discursiva/revisao-spec.md`

VEREDITO: APROVADO
Caminho quente tocado: prova (o PDF do papel às 7h20), fila (`ferramenta`), IA, migration (função e check)
Rate limit: ok
Fila e prioridade: ok
Concorrência: protegida
Índice e paginação: ok
Degradação de IA: ok
Migration: compatível
Métrica e alerta: ok

**As três correções exigidas na rodada 1**

1. **Caderno com discursivas dentro do request: feita.**
   - A Tech Spec decide o caso nas seções §4 (`discursivas.pdf`), §5.4 "Imprimir" e §7c.
   - O caderno de cada aluno leva só as objetivas, como a F6b (45 alunos em cerca de 560 ms).
   - A folha das discursivas sai em uma cópia por aplicação, nos três limites do PDF. A F6c mediu essa cópia no teto, com rubrica 6 × 6: de 330 a 340 ms, com no máximo 42 ms sem ceder o event loop.
   - A medida da tarefa agora confirma uma decisão já tomada, em vez de decidir (cenarios.md §1, RF4: as linhas da folha, dos três limites e da medida).
2. **Saída de 12.000 tokens sem conta: feita.**
   - O teto de saída segue em 6.000 (§8) e o peso de cada discursiva é 5 (`quantidade + 5 × discursivas ≤ 20`). O pior caso fica perto de 5.700 tokens.
   - `gerar_rubrica` tem saída de 4.000. Com cerca de 12.000 tokens reservados por chamada, fica abaixo da atividade (cerca de 37.300). Por isso o prazo de 140 s e a conta do balde da `ferramenta` (`docs/infra.md` §5.3 e §5.4) continuam valendo pela atividade.
   - A premissa do peso está declarada em §12, com quem a mede: cenarios.md §7, os tokens de saída no Ollama local.
   - Há teste que fixa o teto em 6.000 (cenarios.md §1, RF1, com a mutação "subir o teto").
   - O `IA_LATENCIA_FALSA_MS_PADRAO` não precisa mudar.
3. **Formato do ramo do papel no gatilho da 0077: feita.**
   - O laço da 0075 está descrito em §3: `correcao` lida por `(escola, entrega)`, e um `PERFORM … FOR SHARE` em `correcao_discursiva` pelo início do índice `correcao_discursiva_uma_por_versao`. Nenhuma junção.
   - O cenário "Gatilho × descarte" está em cenarios.md §3, com a mutação "tirar o `FOR SHARE`".
   - O Aprovar (§5.4) usa duas leituras de uma tabela cada, e o `EXPLAIN` está em cenarios.md §5.

Bloqueantes: nenhum.

Recomendações:
1. **§3 e §7c, o check de `consumo_ia`.** O `migrar` roda tudo numa transação só. Por isso o `ADD … NOT VALID` seguido do `VALIDATE` varre a `consumo_ia` inteira com a tabela travada (`ACCESS EXCLUSIVE`) até o commit. Essa tabela ganha uma linha por chamada de modelo, inclusive cada turno do Tutor, e é a maior em que este padrão já foi aplicado.
   - Hoje cabe: o dado é sintético, o deploy roda fora do horário letivo e há `lock_timeout` de 5 s.
   - Mesmo assim, a §7c deveria dizer isso, e a 0077 deveria entrar na lista do `TODO.md` (linhas 249 e 318–319).
   - Melhor ainda: um check à parte só para `gerar_rubrica`. A tabela não tem nenhuma linha dessa tarefa, e o `VALIDATE` iria para um arquivo próprio quando houver staging ou piloto.
2. **§4 e §7c, `discursivas.pdf`.** Escrever que a rota registra `prova_papel.pdf.duracao`, `.atraso_event_loop` e `.recusa`, com um atributo que separe `cadernos` de `discursivas`. Hoje só o método dos cadernos registra essas métricas (`apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts:68-70`). Sem isso, a latência genérica por rota não mostra o atraso do event loop no PDF novo.
3. **§3, `0077`.** Dizer que a leitura do modo e dos `jsonb_array_length` são duas buscas por chave (a aplicação por `(escola, id)`, depois o artefato por `(escola, id)`), para "nenhuma junção" valer também ali.
4. **cenarios.md §5, `EXPLAIN`.** Na leitura de `correcao`, o que deve aparecer na `Index Cond` são a escola e a entrega (`correcao_uma_por_aluno_no_lote`), não a aplicação. Ajustar o texto da asserção.
5. **§7c, "Migration e volta".** O roteiro de volta do runbook apaga as aplicações `papel_foto` com discursiva. Ele deveria listar antes as que já têm correção aprovada, porque apagá-las apaga trabalho do professor.

Arquivos lidos:
- tasks/prd-assistente-e-papel-na-discursiva/techspec.md
- tasks/prd-assistente-e-papel-na-discursiva/cenarios.md
- tasks/prd-assistente-e-papel-na-discursiva/achados/revisao-spec.md
- packages/core/drizzle/0075_discursiva_e_redacao.sql
- packages/core/drizzle/0058_fila_ferramenta.sql (cabeçalho)
- packages/core/drizzle/0023_mvp_restricoes.sql (linha 54)
- packages/core/src/db/schema/discursiva.ts
- packages/core/src/db/schema/correcao.ts
- apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
- docs/infra.md (§3.6, §5.3, §5.4, §9)
- TODO.md (linhas 249 e 305–319)

## privacy-guardian · 2ª rodada · REPROVADO · 2026-12-13 01:13:16 · `tasks/prd-assistente-e-papel-na-discursiva/revisao-spec.md`

VEREDITO: REPROVADO

As três correções da rodada 1 estão feitas. A reprovação vem de um furo novo que esta rodada abriu: a §7b agora reconhece que o tema da atividade pode trazer texto de aluno, mas a tarefa que o envia segue liberada para provedor fora do Brasil e guarda esse texto no consumo.

**Correções da rodada 1**
- **(a) Linhas 107 e 109 do `docs/lgpd.md`: feita.** A §7 põe na tarefa da 0077 a linha 107 (parâmetros do cartão em `execucao_agente.entrada`, texto livre que pode trazer texto de aluno, com a retenção da execução) e a linha 109 (`gerar_rubrica` sem entrada nem saída, por check). A eliminação do aluno também alcança esse texto, porque `execucao_agente.entrada`, `consumo_ia.entrada/saida`, `artefato.titulo` e `artefato.conteudo` já estão em `COLUNAS_DA_TROCA_DE_NOME`.
- **(b) Check `consumo_ia_sem_conversa_de_pessoa`: feita.** A §3 estende o check à `gerar_rubrica`, com `ADD … NOT VALID` e depois `VALIDATE`. Hoje ele está em `packages/core/drizzle/0023_mvp_restricoes.sql:54` e `packages/core/src/db/schema/consumo-ia.ts:120`, e o schema Drizzle precisa mudar junto.
- **(c) Teste das colunas nulas: feita.** O `cenarios.md` §5 tem o teste das nulas e o insert direto recusado pelo check, com as duas mutações.
- **Recomendações da rodada 1, todas atendidas:**
  - a presença sem autor está declarada (linha 64);
  - a §7 agora diz "nunca `resposta_discursiva`";
  - o log e o corpo da recusa `422` estão cobertos (§5.2 e `cenarios.md` §5);
  - o `no-store` vale para as rotas novas, com teste no PUT.

**Rota nova `GET …/papel/discursivas.pdf`**
- **Sem dado pessoal:** é uma cópia por aplicação, com "Nome" e "Turma" em branco. O teste confere que não há nome de aluno no texto nem nos metadados (`cenarios.md` §1, linha 52). O título do artefato não leva o enunciado (§5.2).
- **Acesso:** fica na permissão `imprimir` (`turma_vinculada` na `matriz.ts`). O isolamento completo dá o mesmo `404` sem tomar vaga (`cenarios.md` §2), e a rota respeita os três limites do PDF.
- **Papel preenchido:** fica com a escola. A folha não tem QR e nunca passa pela leitura por foto, então o que o aluno escreve não entra no sistema.

Campos pessoais tocados:
- `correcao_discursiva`: nível e devolutiva lançados no papel, com `cega = false` e `corrigida_por`.
- `tentativa_atividade`: a presença sem objetiva, sem autor.
- `execucao_agente.entrada` e `artefato.conteudo`: o enunciado do cartão.
- `consumo_ia.entrada/saida`: nulas em `gerar_rubrica`, mas não em `gerar_atividade_objetiva`, que agora pode levar texto de aluno pelo tema.
- Leituras novas: `aluno { id, nome }` no `GET …/discursivas`, e as contagens em `…/folhas`.

Fora da tabela de dados do docs/lgpd.md:
- Nada da rodada 1 ficou de fora.
- Falta o texto de aluno colado no tema da atividade. A linha 109 trata o tema como texto livre que pode trazer um nome, mas guarda a entrada e não fala em texto de menor.

Autorização por objeto: ok.
- O lançamento só vale em aplicação encerrada que o professor alcança e para aluno do lote; o PDF só com o alcance conferido; o cartão só com vínculo conferido de novo no comando.
- Tudo o que está fora dá o mesmo `404`, e a camada de rede não alcança nenhuma rota nova (§4, §6, `cenarios.md` §2).

Logs: limpos no desenho.
- Só ids, sem o enunciado, inclusive na recusa (§5.2, §7).
- O log é capturado no lançamento, na geração e no `422` (`cenarios.md` §5).

Auditoria: presente.
- Reabrir e descartar usam o núcleo da F6c.
- A aprovação do lote passa por `validacao_do_lote`, com o gatilho da 0077.
- O PDF novo não tem pessoa, então não é exportação de dado pessoal.

Envio externo:
- **`gerar_rubrica`:** campos do cartão e trechos, com `levaTextoDeAluno` e `levaTextoLivreDePessoa`. Vai só a provedor com processamento no Brasil, com entrada e saída nulas por check, e fica registrado em `execucao_agente`. A conversa não chama o modelo.
- **`gerar_atividade_objetiva`:** tema, parâmetros e trechos. Pelo que a própria spec diz, o tema pode levar texto de aluno, e a tarefa declara `levaTextoDeAluno: false` (`packages/core/src/ia/tasks/gerar-atividade-objetiva.ts:241-242`). Ver o bloqueante.

Seed/fixture: sintético (`cenarios.md`, cabeçalho: "nomes e textos inventados").

Bloqueantes:
1. **Tech Spec §7b, "Resto declarado", e §7, linha "Provedor externo"; `cenarios.md` §1, linha 28 (nova nesta rodada).**
   - **O que está errado.** A spec admite que o tema da atividade, de até 300 caracteres (`TAMANHO_MAXIMO_DO_TEMA`), traz texto de aluno. É por isso que a chave de saída dispara com ele ("na atividade, com o tema"). Mas a tarefa que o envia segue com `levaTextoDeAluno: false` e `levaTextoLivreDePessoa: false` (`packages/core/src/ia/tasks/gerar-atividade-objetiva.ts:241-242`). Isso tem duas consequências:
     - A trava da D62 no gateway (`packages/core/src/ia/llm-gateway.ts:404`) não vale para ela. Pela D62, essa tarefa pode ir a provedor fora do Brasil, como o Gemini, cujos termos ainda vedam uso provável por menor. A D62 diz "qualquer prompt com texto escrito por menor de idade" vai a provedor no Brasil.
     - O texto fica em `consumo_ia.entrada` por até 12 meses.
   - **Por que é desta rodada.** A F6f cria o motivo para colar o texto: a atividade passa a gerar discursiva e rubrica a partir do tema. E a §7b trata o mesmo risco de dois jeitos: na `gerar_rubrica` declara as duas marcas pela D62, e na atividade não.
   - **Correção exigida (escolher uma e escrever na §7 e na §7b):**
     - **(a)** `gerar_atividade_objetiva` declara `levaTextoDeAluno` e `levaTextoLivreDePessoa`. A 0077 estende o check `consumo_ia_sem_conversa_de_pessoa` a ela. As linhas 107 e 109 do `docs/lgpd.md` passam a dizer que a entrada da atividade não fica guardada. O `cenarios.md` §4 e §5 ganham o teste da D62 e o das nulas, com as mesmas mutações da rubrica.
     - **(b)** O tema que dispara `conversaTrazTextoDeAluno` é recusado na entrada, antes do `202`: nada vai ao modelo e nenhuma execução é criada, com o mesmo teste do `422` da rubrica. Nesse caso, a linha 109 do `docs/lgpd.md` registra o texto curto sem marca como resto declarado, com dono e com a D62 citada.

Recomendações:
- **§7c, "Migration e volta".** A versão anterior dizia "só dado sintético", e esta frase sumiu. Hoje o runbook "lista e apaga" aplicações `papel_foto` com discursiva e as correções delas. Restaure a condição, ou diga que, com dado real, a remoção passa pelo ciclo de vida com auditoria, nunca por `DELETE` solto.
- **`docs/lgpd.md`, linha 62.** Na mesma tarefa, registre que a folha das discursivas é um PDF sem pessoa, montado em memória (`attachment`, `no-store`), e que o caderno por aluno deixa de levar as discursivas.
- **Metadados do PDF novo.** O caderno usa `Title: Cadernos — ${prova.titulo}` (`apps/api/src/atividade/prova-no-papel/cadernos-em-pdf.ts:148`). O teste de "sem nome nos metadados" deve cobrir também o nome do professor (`Author`), não só o do aluno.

Arquivos lidos:
- tasks/prd-assistente-e-papel-na-discursiva/techspec.md
- tasks/prd-assistente-e-papel-na-discursiva/cenarios.md
- tasks/prd-assistente-e-papel-na-discursiva/prd.md
- tasks/prd-assistente-e-papel-na-discursiva/achados/revisao-spec.md
- docs/lgpd.md (linhas 61–64, 107, 109)
- docs/decisoes.md (D62)
- packages/core/src/db/schema/consumo-ia.ts
- packages/core/src/ia/tasks/gerar-atividade-objetiva.ts
- packages/core/src/ia/task.ts
- packages/core/src/ia/llm-gateway.ts
- packages/shared/src/permissao/matriz.ts
- apps/api/src/atividade/prova-no-papel/cadernos-em-pdf.ts

## privacy-guardian · 3ª rodada · APROVADO · 2026-12-13 01:17:09 · `tasks/prd-assistente-e-papel-na-discursiva/revisao-spec.md`

VEREDITO: APROVADO

A correção que exigi na rodada 2 foi aplicada. Ela não seguiu a opção (a) nem a (b): a spec retirou a premissa que gerava o furo. A §7b não arma mais a chave da saída pelo tema da atividade e, portanto, não afirma mais que esse tema traz texto de aluno. A trava `atribuiNotaOuConceito` continua rodando na rubrica da atividade, e o `cenarios.md` §1 linha 29 prova isso com a mutação "desligar a conferência também na atividade". O envio de `gerar_atividade_objetiva` fica igual ao de hoje.

Conferi no código que esse "igual a hoje" já tem cobertura:
- O tema tem até 300 caracteres e está registrado na linha 109 do `docs/lgpd.md` como texto livre do professor, com retenção e troca de nome na eliminação.
- O tema que vem da conversa já é filtrado por `temaDaMensagem` (`packages/core/src/ia/tasks/propor-ferramenta.ts:653-666`): quando a mensagem fala de pessoa, o texto não é copiado.

A F6f não abre canal novo. O pedido de rubrica com texto de aluno vai para o cartão, que tem a recusa `422` antes do `202`, as marcas da D62 e a 0077.

Correções que fiz na rodada 2 e como ficaram:
- **Bloqueante (tema da atividade):** resolvido pela retirada da premissa, na §7b e no `cenarios.md` §1, linhas 28 e 29.
- **Volta do código:** a §7c voltou a dizer "Só dado sintético". Com dado real, a remoção passa pelo ciclo de vida, auditada.
- **Linha 62 do `docs/lgpd.md`:** a §7 manda registrar que a folha das discursivas é um PDF sem pessoa, montado em memória.
- **Metadados do PDF:** o `cenarios.md` §1 linha 55 cobre `Title` e `Author`, sem nome de aluno nem de professor.

Também está certo o check da 0077: é um check novo, `consumo_ia_rubrica_sem_conversa`, criado `NOT VALID` e válido para toda linha nova. O `cenarios.md` §5 linha 118 prova as colunas nulas, o insert direto recusado e o insert de `gerar_atividade_objetiva` aceito, como hoje.

Campos pessoais tocados:
- `correcao_discursiva`: nível e devolutiva lançados no papel, com `cega = false` e `corrigida_por`.
- `tentativa_atividade`: a presença sem objetiva, sem autor (linha 64).
- `execucao_agente.entrada` e `artefato.conteudo`: o enunciado do cartão.
- `consumo_ia.entrada/saida`: nulas por check em `gerar_rubrica`.
- Leituras novas: `aluno { id, nome }` no `GET …/discursivas` e as contagens em `…/folhas`.

Fora da tabela de dados do docs/lgpd.md: nada. A §7 põe as linhas 62, 64, 107 e 109 e as linhas da correção e da resposta na tarefa que toca cada uma.

Autorização por objeto: ok.
- O lançamento só vale em aplicação encerrada que o professor alcança, para aluno do lote e número de discursiva. Todo o resto recebe o mesmo `404` do inexistente.
- O cartão confere o vínculo duas vezes: no `POST` e no comando.
- O `discursivas.pdf` confere o alcance antes de tomar vaga.
- A camada de rede não alcança nenhuma rota nova (§4, §6, `cenarios.md` §2).

Logs: limpos no desenho. Só ids, sem o enunciado nem na recusa (§5.2, §7). O log é capturado no lançamento, na geração e no `422` (`cenarios.md` §5).

Auditoria: presente. Reabrir e descartar usam o núcleo da F6c. A aprovação do lote passa pela `validacao_do_lote`, com o gatilho da 0078. O PDF novo não tem pessoa, então não é exportação.

Envio externo:
- **`gerar_rubrica`:** leva os campos do cartão e trechos do material. Declara `levaTextoDeAluno` e `levaTextoLivreDePessoa`, então vai só a provedor com processamento no Brasil (D62, `cenarios.md` §4). Fica registrado em `execucao_agente`, com `consumo_ia` nulo por check.
- **`gerar_atividade_objetiva`:** como hoje, com tema, parâmetros e trechos.
- **Conversa:** o pedido de rubrica não chama o modelo.
- **`resposta_discursiva`:** nunca vai ao modelo (guarda e sentinela, `cenarios.md` §4).

Seed/fixture: sintético. O cabeçalho do `cenarios.md` diz "nomes e textos inventados", e a amostra do §7 usa texto de aluno inventado, rodando só no Ollama local.

Bloqueantes: nenhum.

Recomendações:
- **§7, linha "Provedor externo":** escrever na própria Tech Spec o que hoje só está no consolidado do `revisao-spec.md`. A atividade segue como hoje: o tema conforme a linha 109 do `docs/lgpd.md`, sem as marcas da D62. Assim quem implementar não reabre o assunto.
- **Tarefa da 0077:** mudar o schema Drizzle (`packages/core/src/db/schema/consumo-ia.ts`) junto com o check novo, e pôr o `VALIDATE` no `TODO.md` com dono.

Pergunta de fechamento: sim, o código responde.
- **O que se guarda sobre o aluno:** o lançamento do papel entra no arquivo do titular, sem `resposta_discursiva` e sem o autor (`cenarios.md` §5).
- **Para onde foi enviado:** está em `execucao_agente`.
- **Texto colado pelo professor:** fica em `execucao_agente.entrada`, com a retenção da execução e a troca de nome na eliminação (linha 107).

Arquivos lidos:
- tasks/prd-assistente-e-papel-na-discursiva/prd.md
- tasks/prd-assistente-e-papel-na-discursiva/techspec.md
- tasks/prd-assistente-e-papel-na-discursiva/cenarios.md
- tasks/prd-assistente-e-papel-na-discursiva/revisao-spec.md
- tasks/prd-assistente-e-papel-na-discursiva/achados/revisao-spec.md (blocos privacy-guardian, rodadas 1 e 2)
- docs/lgpd.md (linhas 62, 64, 107, 109)
- docs/decisoes.md (D62)
- packages/core/src/ia/tasks/gerar-atividade-objetiva.ts
- packages/core/src/ia/tasks/propor-ferramenta.ts

## conformidade-reviewer · 3ª rodada · APROVADO · 2026-12-13 01:17:12 · `tasks/prd-assistente-e-papel-na-discursiva/revisao-spec.md`

VEREDITO: APROVADO

A rodada 3 está aprovada, sem bloqueante. As correções e as minhas recomendações da rodada 2 entraram no desenho. Ficam três recomendações, todas sobre o texto da spec ou sobre um resto ainda não declarado.

Caminhos de escrita em Nota: o lançamento da discursiva no papel (`PUT …/papel/alunos/:alunoId/discursivas/:numero`, que usa o núcleo do `corrigir` da F6c, §5.4); a aprovação do lote com o ramo do papel (§5.4 e o gatilho da 0078, §3); a nota da objetiva lida por foto, que não muda. Todos têm autor humano? Sim. "Marcar presente" cria só a tentativa, que não é nota nem tem autor (§5.4 e §7), e o professor é quem aprova o lote.

Decisão autônoma sobre aluno: ausente. A IA escreve só no `artefato.conteudo`, antes da aplicação (§1 e §5).

Aprovação registrada: ok. O que a IA gera é rascunho do professor até ele aplicar. O texto do `esperaAprovacao` está fixado na §7b, e a correção no papel passa pela versão e pelo lote da F6c, com `reabrir`, lote substituto e `FUNCAO_SUSPENSA` (`cenarios.md` §1, RF5). A exceção do tutor (D47) não aparece em nenhum outro agente.

Supervisão do tutor: ok. Esta spec não mexe no tutor.

Autonomia declarada e visível: sim. Na §7b, o `fazSozinha` de `conversa_e_ferramentas` passa a dizer "Não corrige nem dá nota a texto de aluno.". A `cenarios.md` §6 (Governança) confere esse texto e o do `esperaAprovacao` por igualdade.

**O que conferi nesta rodada**

- **A chave não é mais armada pelo tema da atividade (§7b).** A chave só é armada pelo `enunciado` do cartão. A tarefa que leva esse texto declara as marcas da D62 (`levaTextoDeAluno`, `levaTextoLivreDePessoa`), e a tarefa da atividade fica sem elas, como hoje. Com isso a contradição que o privacy-guardian apontou sumiu.
- **Nível numérico só sai do cartão.** Em `gerar_rubrica`, `atribuiNotaOuConceito` fica desligada só nos níveis, como o Joaquim decidiu em 12/12. Nada atribui nível a texto de aluno: a regra de entrada barra o pedido, e a chave na saída reprova o texto que aponta para um texto concreto ou cita uma pessoa, sem o atalho de `isRubricaInteira`. Na rubrica da atividade, "120 pontos" é reprovado, e os cenários do RF1 e do RF2 têm mutação que derruba isso.
- **Discursiva e redação (D55, item 8).** Nenhum campo, tela ou prompt propõe nota sobre texto de aluno. O prompt de `gerar_rubrica` pede descritor impessoal (§8). O resultado do papel mostra só o nível e a devolutiva que o professor lançou (`cenarios.md` §6).
- **Auditoria (item 6).** A trilha da F6c (versão, lote, quem aprovou) vale também para o papel. O que a IA gerou fica no artefato, com o selo de IA.
- **Supervisão e indicador de professor (itens 7 e 9).** Não entra nenhuma métrica nova, de aluno ou de professor.
- **Amostra (`cenarios.md` §7).** O resto declarado tem amostra: o texto curto sem marca e a reprovação indevida. O juízo sobre texto de aluno é eliminatório (100%).

Bloqueantes: nenhum.

Recomendações:
1. **A palavra "segue" na §7b está errada.** Hoje a conferência de nota (`atribuiNotaOuConceito`) só roda em `propor_ferramenta` (`packages/core/src/ia/tasks/propor-ferramenta.ts:754`). O `conferir` de `gerar_atividade_objetiva` (`packages/core/src/ia/tasks/gerar-atividade-objetiva.ts:267`) não a chama. Troque por "passa a rodar". Não bloqueia porque o cenário do RF1, com a mutação "desligar a conferência também na atividade", obriga a implementar. Mas quem implementa pode achar que a conferência já existe.
2. **O cenário do RF2 cita "a mesma frase numa saída … do `corrigir`".** Não existe hoje uma tarefa de IA com esse nome que rode a conferência de nota. Diga qual saída é (a repetição do gateway?) ou tire do cenário.
3. **Falta declarar na §7b o resto da atividade.** O `tema` tem até 300 caracteres (`packages/shared/src/assistente/conversa.ts:13`), não arma a chave e não passa por regra de entrada. O que protege hoje é a página obrigatória, a conferência de cópia, a de nota e a lista de juízo. Uma opção barata: passar `pedeJulgamentoDeTextoDeAluno` também sobre o `tema` antes do `202`. É recusa, não envio, então não pede as marcas da D62. A outra é declarar esse resto ao lado do texto curto do cartão.
4. **Fica para as tarefas, como na rodada 2:** armar a chave também pelos outros campos do cartão.

## test-engineer · 3ª rodada · APROVADO · 2026-12-13 01:17:37 · `tasks/prd-assistente-e-papel-na-discursiva/revisao-spec.md`

VEREDITO: APROVADO

Cenários exigidos:
- **RF1 a RF5:** caminho feliz, recusa e mutação de cada um.
- **Bordas do PRD §7:** função suspensa; "dá uma nota" com texto colado; "0 a 200" no cartão; aluno que faltou à redação no papel.
- **Bordas do domínio:** aluno transferido depois da prova; virada do ano com a prova aberta; nota alterada depois de lançada (reabrir); professor com duas disciplinas na turma; dois alunos com o mesmo nome no "Lançar".
- **Permissão:** coordenação e aluno nas rotas novas.
- **Isolamento:** em todas as rotas novas, com a escola sem ano letivo e o vínculo encerrado com outro aberto.
- **Corridas em paralelo, com ordem forçada:** lançamento × aprovação, lançamento duplo, reabrir × reabrir, presença × encerrar, presença dupla, desfazer × encerrar, clique duplo no cartão, job duplicado, gatilho × descarte.
- **Parte probabilística:** amostra fixa e taxa mínima, no Ollama local.
- **Desta rodada:** o peso com a `quantidade` ausente, o teto 3 que não fica encoberto, e mais discursivas devolvidas que as pedidas.

Cobertos (as 2 correções exigidas na rodada 2 conferidas, e depois o que o diff mexeu):
1. **Feita: o teto 3 deixou de ficar encoberto pelo peso.**
   - A Tech Spec §3 agora diz que a `quantidade` ausente conta o padrão 5.
   - A linha 21 do `cenarios.md` tem `{ discursivas: 3 }` passando (5 + 15) e `{ discursivas: 4 }` recusado, com a asserção de `too_big` e do caminho `['discursivas']`.
   - Com a mutação "teto 5", o `{ discursivas: 4 }` sem `quantidade` deixa de cair no teto e passa a cair no peso, que tem outro código e o caminho `['quantidade']` (linha 20). A asserção fica vermelha.
   - A linha 20 prova o peso: "peso 1" deixa passar `6 + 3`.
2. **Feita: mais discursivas que as pedidas.**
   - A Tech Spec §8 declara: "na atividade, mais discursivas que as pedidas é inválida".
   - A linha 30 tem o pedido sem `discursivas` com o falso devolvendo uma, e o pedido de 1 com o falso devolvendo 2. A mutação "conferir a contagem só das objetivas" fica vermelha nos dois.
3. **§7b: a chave não é mais armada pelo tema.**
   - A linha 29 prova que `atribuiNotaOuConceito` segue rodando na rubrica da atividade, com a mutação "desligar a conferência também na atividade". A linha 34 prova o mesmo de outro lado.
   - Não sobrou nenhum cenário que arme a chave pelo tema.
4. **§3, a 0077 com o check novo `NOT VALID`.**
   - A linha 118 tem o insert direto de `gerar_rubrica` recusado e o de `gerar_atividade_objetiva` aceito, o que prova o escopo do check.
   - As duas mutações ficam vermelhas: declarar `levaTextoLivreDePessoa: false`, e o check sem a tarefa.
5. **§3, a 0078 (o gatilho).** As linhas 61 e 100 cobrem o ramo do papel e o `FOR SHARE`.
6. **RF2, busca sem o recorte de série.** Linha 45, com a mutação "buscar com o recorte".
7. **RF4, o `discursivas.pdf`.**
   - A linha 55 cobre o `no-store`.
   - A linha 59 cobre a métrica, com a mutação "registrar só nos cadernos".
   - A linha 58 deixa a medida fora da CI: os números ficam no documento da tarefa, e nenhum teste afirma tempo de parede.
8. **RF5, o aluno com tentativa.** A linha 70 diz "aluno com tentativa (folha lida)". Assim, o caso antes de encerrar fica vermelho pelo motivo certo com a mutação "tirar o `recusarNoPapel`".
9. **§5 e §7 do `cenarios.md`.**
   - A linha 117 cobre o log da recusa `422`.
   - A §7 conta por amostra × execução e registra os tokens de saída no teto, que é a premissa da Tech Spec §12.

Bloqueantes: nenhum.

Recomendações:
1. **`cenarios.md` §1, linha 21: tirar a mutação "ausente contando 0" da coluna, ou dizer que ela não muda o resultado.**
   - Com o teto 3 e o padrão 5, a conta dá `5 + 5 × 3 = 20 ≤ 20`. A ausente contar 5 ou 0 nunca muda o resultado, então nenhuma entrada fica vermelha com essa mutação sozinha.
   - Se ficar declarada, o portão de mutações da tarefa (`tools/processo/mutacoes.ts`) vai parar nela.
   - Quem prova o teto é a mutação "teto 5", e essa basta.
2. **Tech Spec §4, `discursivas.pdf` "sem query (`404`)": é cláusula nova desta rodada e não tem cenário.**
   - Na linha 55 ou na 83, falta um caso como `?versao=1`, que deve dar o mesmo `404` sem tomar vaga.
   - A mutação seria "aceitar query", e o precedente é o `cadernosQuerySchema` (`apps/api/src/atividade/prova-no-papel/prova-no-papel.controller.ts:30`).
   - O risco é baixo, porque o PDF não tem dado pessoal.
3. **Tech Spec §8, teto de saída de 4.000 de `gerar_rubrica`: não tem linha.** A atividade tem a linha 22 e a 25. Falta o equivalente para a rubrica, em `tarefas.test.ts`: o teto fixado, com a mutação "subir o teto", e a saída truncada de `gerar_rubrica` virando `IA_SAIDA_INVALIDA`.
4. **Tech Spec §7b, "com ou sem nível ou pontuação": a linha 39 só tem casos com nível.**
   - O texto já estava assim na rodada 2, e eu não vi lá.
   - Falta um caso sem nível, como "O texto acima apresenta tese clara, mas falta coesão", que tem de ser reprovado. A mutação seria "exigir nível ou pontuação junto do texto apontado".
   - Sem esse caso, a parte da cláusula que mais parece pré-correção (D55) fica sem prova. Deve entrar na tarefa de `gerar_rubrica`.
5. **Dois alunos com o mesmo nome no "Lançar": segue sem cenário.** Já estava nas recomendações para as tarefas. Basta afirmar que o `GET …/discursivas` e a tela distinguem os dois pelo id e mostram um desempate.

Arquivos auditados:
- tasks/prd-assistente-e-papel-na-discursiva/techspec.md
- tasks/prd-assistente-e-papel-na-discursiva/cenarios.md
- tasks/prd-assistente-e-papel-na-discursiva/revisao-spec.md
- tasks/prd-assistente-e-papel-na-discursiva/achados/revisao-spec.md

## infra-guardian · 3ª rodada · REPROVADO · 2026-12-13 01:17:48 · `tasks/prd-assistente-e-papel-na-discursiva/revisao-spec.md`

VEREDITO: REPROVADO
Caminho quente tocado: migration | IA | fila
Rate limit: ok
Fila e prioridade: ok
Concorrência: protegida
Índice e paginação: ok
Degradação de IA: ok
Migration: bloqueante
Métrica e alerta: ok

Bloqueantes:
- **Tech Spec §3 ("Migrations", item `0077`) e §7c ("Migration e volta").** A spec diz que a 0077 cria só o check `consumo_ia_rubrica_sem_conversa`. Isso não basta. O banco limita as tarefas de `execucao_agente` a uma lista fechada, em dois checks: `execucao_agente_tarefa_valida` e `execucao_agente_tarefa_da_funcao` (0062, e o snapshot da 0076). `gerar_rubrica` não está nessa lista. Hoje, gravar a execução do `POST /v1/ferramentas/rubrica/gerar` (o `202`) falha no check.
  - Quem implementar vai ter de trocar os dois checks em `execucao_agente`, que cresce a cada turno do Tutor. O precedente da casa (0062) faz isso com `DROP`, `ADD … NOT VALID` e `VALIDATE` na mesma transação, e varre a tabela sob `ACCESS EXCLUSIVE`. É a varredura que esta rodada tirou da `consumo_ia`, voltando por outra tabela sem estar declarada.
  - **Correção exigida:** a §3 declara na 0077, a migration da tarefa que traz `gerar_rubrica`, o `DROP` e `ADD … NOT VALID` desses dois checks, com o par `('gerar_rubrica', 'conversa_e_ferramentas')`. O `VALIDATE` vai ao `TODO.md`, como o do check novo. Tudo roda sob o `SET LOCAL lock_timeout = '5s'` da casa.
  - Na mesma tarefa entram a atualização de `TAREFAS_DE_IA` e de `FUNCAO_DA_TAREFA_DE_IA` (`packages/shared/src/time/execucao.ts`) e o parágrafo do runbook "Se a 0077 falhar no deploy", tomando o da 0067 como precedente.
  - A §7c passa a contar, na volta do código, as linhas de `execucao_agente` e de `consumo_ia` com `tarefa = 'gerar_rubrica'`. O código anterior lê a execução com `z.enum(TAREFAS_DE_IA)` (`execucaoResponseSchema`, `execucao.ts:146`) e não conhece essa tarefa.
  - O `cenarios.md` §5 ganha um cenário: o insert direto em `execucao_agente` com `gerar_rubrica` e `conversa_e_ferramentas` passa, e com outra função é recusado. A mutação que o derruba é o check sem a tarefa.

Recomendações:
- §3: escrever o `SET LOCAL lock_timeout = '5s'` na 0077 e na 0078, para não depender de quem implementa lembrar do padrão das 0075 e 0076. A 0078 só troca a função, sem trava de tabela.
- §3, 0078: "na escola e no ano de `NEW`" vale para a aplicação. O artefato se lê por `(escola, id)`; dizer isso para o `EXPLAIN` não procurar um ano que a chave não usa.

As correções desta rodada que conferi estão na spec:
- a 0077 `NOT VALID` sem `VALIDATE`;
- a 0078 com leitura por chave, um `PERFORM … FOR SHARE` pelo prefixo de `correcao_discursiva_uma_pendente` e o laço sobre `correcao_uma_por_aluno_no_lote`;
- o `EXPLAIN` com escola e entrega, e com a escola fora da estatística;
- as métricas do `discursivas.pdf` com atributo próprio;
- o runbook listando primeiro as aplicações com correção aprovada;
- o padrão 5 no peso;
- mais discursivas devolvidas que as pedidas, inválida.

Arquivos relevantes:
- tasks/prd-assistente-e-papel-na-discursiva/techspec.md
- tasks/prd-assistente-e-papel-na-discursiva/cenarios.md
- packages/core/drizzle/0062_execucao_classificacao.sql
- packages/shared/src/time/execucao.ts

## infra-guardian · 4ª rodada · APROVADO · 2026-12-13 01:19:48 · `tasks/prd-assistente-e-papel-na-discursiva/revisao-spec.md`

VEREDITO: APROVADO
Caminho quente tocado: migration | IA | fila
Rate limit: ok
Fila e prioridade: ok
Concorrência: protegida
Índice e paginação: ok
Degradação de IA: ok
Migration: compatível
Métrica e alerta: ok
Bloqueantes: nenhum

A correção exigida na rodada 3 foi feita.
- **Tech Spec §3, "Migrations", item 0077.** A migration declara a troca de `execucao_agente_tarefa_valida` e de `execucao_agente_tarefa_da_funcao` para aceitar o par (`gerar_rubrica`, `conversa_e_ferramentas`). Os checks entram `NOT VALID`, sob `SET LOCAL lock_timeout = '5s'`, e os `VALIDATE` vão ao `TODO.md`. A atualização de `TAREFAS_DE_IA` e de `FUNCAO_DA_TAREFA_DE_IA` e o parágrafo "Se a 0077 falhar no deploy" (precedente: a 0067) também estão declarados. Nenhuma tabela é varrida sob `ACCESS EXCLUSIVE`.
- **§7c, "Migration e volta".** A volta do código passa a contar as execuções de `gerar_rubrica` e o runbook as apaga.
- **`cenarios.md` §5.** O cenário do insert direto em `execucao_agente` está lá, com a mutação "o check sem a tarefa".

Conferi também se a tarefa nova não esbarra em outra lista fechada do banco.
- **`consumo_ia.tarefa`:** só tem o check de formato `consumo_ia_tarefa_e_nome` (0022), e `gerar_rubrica` o atende.
- **Resultado da execução:** grava `tipo: 'artefato'`, que `execucao_agente_resultado_so_na_concluida` (0063) já aceita.
- **Outros checks de tarefa:** fora da 0062 não há.

Recomendações:
- **§7c, volta do código.** Pode haver job de `gerar_rubrica` ainda na fila `ferramenta` quando o código anterior voltar. O worker anterior não conhece a tarefa, e o runbook deveria mandar esvaziar ou remover esses jobs antes de apagar as execuções. Assim nenhuma tentativa fica rodando para o retry, de acordo com a D49.
- **§3, 0077.** O schema Drizzle dos dois checks de `execucao_agente` e do check de `consumo_ia` deve mudar junto com a migration. Sem isso, o próximo `drizzle-kit generate` recria os checks com `VALIDATE` na mesma transação, que é o que a 0077 evita.
- **Para a tarefa, `TODO.md`.** A entrada dos `VALIDATE` da 0077 deveria ficar na lista em que já estão a 0068 e a 0070, com dono e a condição "a partir do staging, em migration própria, fora do horário letivo".

Arquivos relevantes:
- tasks/prd-assistente-e-papel-na-discursiva/techspec.md
- tasks/prd-assistente-e-papel-na-discursiva/cenarios.md
- packages/core/drizzle/0062_execucao_classificacao.sql
- packages/core/drizzle/0063_resultado_da_classificacao.sql
- docs/runbook.md
