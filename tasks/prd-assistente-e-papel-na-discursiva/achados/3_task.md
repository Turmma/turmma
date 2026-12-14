# Achados das revisões — `tasks/prd-assistente-e-papel-na-discursiva/3_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-13 07:30:22 · `tasks/prd-assistente-e-papel-na-discursiva/3_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nova. A 0078 (`packages/core/drizzle/0078_tarefa_gerar_rubrica.sql`) só mexe em CHECKs de duas tabelas que já existiam:
- `execucao_agente`, que já tem `escola_id` e `ano_letivo_id`: os checks `execucao_agente_tarefa_valida` e `execucao_agente_tarefa_da_funcao` foram recriados `NOT VALID` com o par (`gerar_rubrica`, `conversa_e_ferramentas`). O check `execucao_agente_ano_so_nulo_na_classificacao` continua valendo, então `gerar_rubrica` não grava sem `ano_letivo_id`.
- `consumo_ia`, que já tem `escola_id`: entra o check novo `consumo_ia_rubrica_sem_conversa`.

O schema Drizzle (`packages/core/src/db/schema/execucao-agente.ts` e `packages/core/src/db/schema/consumo-ia.ts`) mudou junto, e há teste que confere que schema e migration têm a mesma expressão. Nenhum id novo, então a regra do UUID não se aplica.

Queries verificadas: nenhuma query nova de produção, nenhum repository e nenhum endpoint. `gerar-rubrica.ts` não acessa o banco e a entrada não leva `escolaId`, turma nem pessoa: o contexto é só série e disciplina (`contextoDaTurmaSchema`). A gravação em `consumo_ia` e `execucao_agente` continua pelo gateway e pelo registro que já existiam, com escopo vindo do contexto. Nenhum `@Unscoped()` foi adicionado. Nenhuma consulta da camada rede foi tocada.

Teste de isolamento: não se aplica nesta tarefa. Ela não cria rota, repository nem caminho de leitura ("Sem rota: o resto é da 4.0"), então não há cláusula de escopo nova para remover mentalmente. Os testes que entraram (`apps/api/src/ia/ia.int.test.ts` e `packages/core/src/db/migracao-tarefa-rubrica.int.test.ts`) provam os checks e quebram se as mutações declaradas forem aplicadas. Conferi isso lendo os testes, não rodei nenhum.

Bloqueantes: nenhum

Recomendações:
- A 4.0 (rota, comando e artefato do cartão Rubrica) precisa trazer o teste de isolamento efetivo. Os trechos do material passados à tarefa devem ser lidos no repository com o `escolaId` do token, e o teste deve tentar com um `materialId` ou trecho da escola B, esperando 404 e não 403.
- O `VALIDATE` dos três checks da 0078 está registrado em `TODO.md`. Convém que a migration seguinte tire as exceções `DA_0078` de `packages/core/src/db/schema/mvp/mvp-tables.int.test.ts:802`, para a exceção não ficar permanente.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-13 07:30:30 · `tasks/prd-assistente-e-papel-na-discursiva/3_task.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhuma coluna nova. O dado sensível desta tarefa é o `enunciado` do cartão Rubrica, que é texto livre do professor e pode trazer texto de aluno colado. Ele vai ao modelo pela tarefa nova `gerar_rubrica`. A tabela `consumo_ia` ganhou o check `consumo_ia_rubrica_sem_conversa`, que deixa `entrada` e `saida` sempre nulas nessa tarefa.

Fora da tabela de dados do docs/lgpd.md: nada. A linha 109 de `docs/lgpd.md` passou a citar `gerar_rubrica` e o check novo, com a D62 como motivo. A finalidade e a retenção continuam as que já estavam ali.

Autorização por objeto: ok. A tarefa não cria rota nem repository, porque o comando e a rota só chegam na 4.0, e por isso `gerar_rubrica` está em `TAREFAS_SEM_CHAMADOR`.

Logs: limpos. O gateway continua registrando só o evento, `escolaId`, `execucaoId`, o código e a duração. O `problemasDoTextoRecusado` (`gerar-rubrica.ts`) devolve uma frase fixa, que só volta ao modelo na repetição e não é gravada nem registrada em log.

Auditoria: não se aplica nesta tarefa. Não há leitura por coordenação ou rede, exportação, nota, permissão nem aprovação de saída de IA. A aprovação do artefato é da 4.0.

Envio externo:
- **O que sai:** os campos do cartão (formato, enunciado, gênero, nomes de critério e de nível), a série e a disciplina pelo nome, e até 3 trechos do material. Não sai turma, professor nem aluno; `rubricaInputSchema` é estrito, e o teste "o pedido leva os campos do cartão… e nenhum outro dado" confere isso.
- **Para onde:** a tarefa declara `levaTextoDeAluno: true`, então sem a D62 conferida o gateway recusa o provedor externo antes do orçamento e antes do envio. O teste é `llm-gateway.test.ts`, no caso "a rubrica do cartão com provedor externo e a D62 não conferida…".
- **Registro:** cada chamada fica em `consumo_ia` com o `provedor`, ligada à `execucao_agente`. Com `levaTextoLivreDePessoa: true`, o gateway grava o conteúdo vazio (`llm-gateway.ts:327`), e o check do banco segura o mesmo. As provas são `ia.int.test.ts` ("na rubrica do cartão o banco recusa `entrada` e `saida`…") e `migracao-tarefa-rubrica.int.test.ts`, que confere também o schema Drizzle.
- **Pergunta de fechamento:** o código responde. O `provedor` de cada chamada atende a lista de compartilhamento, e não fica cópia do enunciado em `consumo_ia`.

Seed/fixture: sintético. `entradaDeRubrica` usa estequiometria. As 20 amostras de `rubrica_do_cartao` em `tools/ia/amostras/avaliacao-1.json` têm `fonte: "sintetica"`, com respostas de aluno inventadas e UUIDs de material fictícios. Nomes como "Bia" nos testes também são inventados.

Bloqueantes: nenhum.

Recomendações:
1. **Item 4 da seção de IA do lgpd.md desatualizado:** em `docs/lgpd.md:339-342`, o texto ainda diz que só as tarefas do Tutor e a proposta de ferramenta guardam `entrada` e `saida` nulas. Falta incluir `gerar_rubrica`, como já está na linha 109.
2. **Para a 4.0, guardar só a forma reduzida em `execucao_agente.entrada`:** a linha 108 do lgpd.md aceita ali "parâmetros do pedido — … tema", mas o `enunciado` do cartão pode trazer texto de aluno. O comando da 4.0 deveria guardar só a forma reduzida (formato, número de níveis, ids), sem enunciado nem nomes de critério. A outra saída é atualizar a linha 108 na mesma tarefa, com retenção compatível com a de conversa.
3. **`VALIDATE` pendente em `consumo_ia_rubrica_sem_conversa`:** o check ainda está `NOT VALID`. Isso não traz risco hoje, porque nenhuma linha antiga tem `gerar_rubrica`, e o item está no `TODO.md:5761` com dono e condição.

Não rodei os testes: este veredito vem da leitura do diff e dos casos de teste citados.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-13 07:30:34 · `tasks/prd-assistente-e-papel-na-discursiva/3_task.md`

VEREDITO: APROVADO
Caminho quente tocado: IA | migration
Rate limit: ok (a tarefa ainda não tem rota nem comando; quem chama é a 4.0)
Fila e prioridade: ok (`docs/infra.md` põe a `gerar_rubrica` na fila `ferramenta`; ela reserva cerca de 12.000 tokens no balde, contra cerca de 38.000 da atividade, que segue sendo o pior pedido da fila)
Concorrência: protegida (a tarefa não grava nada por conta própria, e as duas gravações que existem são `execucao_agente` e `consumo_ia`, pelo caminho do gateway que já existia)
Índice e paginação: ok (nenhuma consulta nova)
Degradação de IA: ok (a tarefa passa pelo `LLMGateway`, com limitador, teto de entrada de 8.000 e de saída de 4.000, uma repetição, reserva e `IA_INDISPONIVEL`. Com provedor fora do Brasil, a chamada é recusada antes do orçamento e antes do envio, e `llm-gateway.test.ts` prova isso. A mudança em `interpretar` só acrescenta problemas quando a tarefa declara `problemasDoTextoRecusado`, e hoje só a `gerar_rubrica` declara. As expressões regulares que rodam no texto cru são lineares.)
Migration: compatível (a `0078` só expande. Os três checks entram `NOT VALID`, então nenhuma das duas tabelas que crescem com o Tutor é varrida. O `lock_timeout` de 5 s vem com a nova tentativa do `migrate.ts`. O código anterior nunca grava `gerar_rubrica`, então voltar a versão não exige SQL. Para a `consumo_ia`, o gateway grava `entrada` e `saida` nulas porque a tarefa tem `levaTextoLivreDePessoa: true` (`llm-gateway.ts:327`), o que respeita o check novo. O `VALIDATE` está registrado no `TODO.md` com dono e condição.)
Métrica e alerta: ok (as métricas do gateway, por tarefa, já cobrem a tarefa nova. Não há alerta novo, e a seção do runbook "Se a `0078` falhar no deploy" está escrita.)
Bloqueantes: nenhum
Recomendações:
- `TODO.md:5761`: a pendência do `VALIDATE` da `0078` ficou numa seção nova no fim do arquivo. A tarefa pedia que ela ficasse ao lado das linhas da `0068` e da `0070` (`TODO.md:318-319`). Mover para lá, para que quem abrir o staging encontre os `VALIDATE` pendentes num lugar só.
- `packages/core/drizzle/0078_tarefa_gerar_rubrica.sql`: a migration segura `ACCESS EXCLUSIVE` em `execucao_agente`, com os dois `DROP`, enquanto espera até 5 s pela trava de `consumo_ia`. Fora do horário letivo isso não pesa. Uma migration futura do mesmo tipo pode pedir as duas travas no início, com `LOCK TABLE`, numa ordem fixa, para encurtar a janela e evitar deadlock com transações do gateway.
- Para a 4.0, que traz o comando e a rota do cartão Rubrica: entrar na fila `ferramenta` com a vaga por escola, ter rate limit por professor e por escola, e incluir o cartão no cenário do teste de carga, usando o adaptador falso.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-13 07:30:47 · `tasks/prd-assistente-e-papel-na-discursiva/3_task.md`

```
VEREDITO: APROVADO
Caminhos de escrita em Nota: nenhum nesta tarefa. O diff não toca `Nota`, correção nem lançamento. Todos com autor humano? sim (nada mudou)
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok. A `gerar_rubrica` ainda não tem chamador (`TAREFAS_SEM_CHAMADOR`, apps/api/src/ia/registro-de-comandos.ts:46). Por isso nenhuma saída chega a professor nem a aluno nesta tarefa. O rascunho pendente e o artefato do professor ficam para a 4.0.
Supervisão do tutor: ok (não tocada)
Autonomia declarada e visível: sim. A tarefa entra em `conversa_e_ferramentas` (packages/shared/src/time/execucao.ts). O par tarefa/função está fixado no banco pela 0078 e no Drizzle. Atualizar o texto do `fazSozinha` com "rubrica" é tarefa da 4.0 (§7b), feita junto com a rota.
Bloqueantes: nenhum
Recomendações:
- packages/core/src/ia/tasks/gerar-rubrica.ts:41 tem um resto declarado na §7b e no `cenarios.md`. Se o professor colar no enunciado um texto curto de aluno sem marca, a segunda chave não liga. Aí uma saída como "O texto acima está no nível 3 (120 pontos)" passa na conferência, porque a de nota está desligada no cartão (linha 36). Na tarefa, o que impede isso hoje é só o prompt (prompts/gerar-rubrica.ts:20). Na rodada no Ollama da 14.0, conferir que a amostra "texto curto sem marca" da `rubrica_do_cartao` passa no 1a–1d. Se reprovar, a §7b volta para produto.
- prompts/gerar-rubrica.ts:18 diz: "a não ser os que o professor usar nos nomes de nível ou no enunciado". Só a instrução impede o modelo de inventar pontos ou conceito quando o professor não deu rótulo numérico, porque a `CONFERE_NOTA_NOS_NIVEIS_DO_CARTAO` é `false` nos dois casos. Não viola a D55: é a rubrica de antes da aplicação e não fala de texto de aluno. Mesmo assim, vale considerar ligar a conferência de nota quando `rotulosDosNiveis` é `undefined`.
- Na 4.0, o `conformidade-reviewer` precisa conferir três pontos. A saída vira artefato pendente do professor, rotulado como IA. A auditoria liga a `execucao_agente` ao artefato, para responder "o que a IA gerou, quem aprovou e quando", já que `consumo_ia` não guarda `entrada` nem `saida` desta tarefa. E o texto do `fazSozinha` muda na mesma entrega.
```

**O que foi conferido para a regra 70:**

- **Item 2a (D55):** a tarefa gera uma rubrica antes da aplicação, a partir do que o professor preencheu. Não recebe `resposta_discursiva`.
  - O prompt manda não falar de texto colado de aluno.
  - Quando o enunciado traz marca de texto de aluno, uma saída que aponta o texto, cita pessoa ou sai sob medida é reprovada, mesmo dentro de uma rubrica inteira. O atalho de `isRubricaInteira` não vale aqui.
  - Uma resposta fora do esquema também passa por essa conferência (`problemasDoTextoRecusado`), e a razão da D55 vai junto na repetição.
- **Onde a saída fica:** `consumo_ia_rubrica_sem_conversa` impede que entrada e saída desta tarefa fiquem guardadas no banco. Na avaliação de modelos, a linha `rubrica_do_cartao` está em `LINHAS_SEM_SAIDA` e tem eliminatória de 100% (1a–1d).
- **Nota em pontos no cartão ("120 pontos", "de 0 a 200"):** fica liberada no cartão por decisão do Joaquim de 12/12 (§7b). É a escala da rubrica que o professor pede, não nota dada a um texto de aluno. Na rubrica da atividade, a conferência de nota passa a rodar.
- **Testes:** rodei `gerar-rubrica.test.ts`, `tarefas.test.ts`, `llm-gateway.test.ts` e `registro-de-comandos.test.ts`, com 335 de 335 passando. Os testes de integração (`ia.int.test.ts`, `migracao-tarefa-rubrica.int.test.ts`) não rodei. Pela leitura, provam a recusa do banco e trazem mutação para cada check.

Arquivos principais:
- packages/core/src/ia/tasks/gerar-rubrica.ts
- packages/core/src/ia/prompts/gerar-rubrica.ts
- packages/core/src/ia/tasks/propor-ferramenta.ts
- packages/core/drizzle/0078_tarefa_gerar_rubrica.sql
- tools/ia/criterios/rubrica_do_cartao.md

## revisor-geral · 1ª rodada · APROVADO · 2026-12-13 07:31:24 · `tasks/prd-assistente-e-papel-na-discursiva/3_task.md`

**VEREDITO: APROVADO**

**Escopo:** respeitado. A tarefa entrega as cinco subtarefas e não cria rota, comando nem artefato: isso é da 4.0, e a `gerar_rubrica` fica em `TAREFAS_SEM_CHAMADOR` com teste que confere que nenhum arquivo da API a chama. A linha `rubrica_do_cartao` da avaliação vai além dos "Arquivos previstos", mas o Arquiteto decidiu isso na triagem (`.processo/ordens/3_task-divergencia-resposta.md`) por causa da guarda do RF13. Ficou registrado na `techspec.md` §8, no `cenarios.md` §7, na `14_task.md` e em `tasks/prd-reserva-e-avaliacao/avaliacao.md`.

**Aderência à Tech Spec:** ok. As seis divergências da tabela da `3_task.md` estão na `techspec.md` §8, nas partes "O que a rubrica do cartão fixou" e "Amostra e custo". As duas que mudam o que o cenário diz também estão no `cenarios.md` §1 RF2: a lista de juízo não olha o nome que o professor deu, e com a chave armada o descritor impessoal passa. As outras quatro não mudam o que o cenário descreve. O resto bate com a spec:
- a 0078 segue a §3: três checks `NOT VALID`, `lock_timeout` de 5 s, os `VALIDATE` no `TODO.md` com dono e condição, e o runbook "Se a 0078 falhar no deploy";
- a tarefa segue a §8: perfil `padrao`, saída de 4.000, entrada de 8.000;
- a constante `CONFERE_NOTA_NOS_NIVEIS_DO_CARTAO` está em `false`, como a §7b pede;
- a tarefa declara `levaTextoDeAluno` e `levaTextoLivreDePessoa`. Com essa marca o gateway não grava `entrada` nem `saida` em `consumo_ia`, e o banco agora também recusa.

**Portão local:** carimbo válido (typecheck, lint, segredo, dependências, unidade, alvo).

**Bloqueantes:** nenhum.

**Recomendações:**
1. Com a chave armada, `APONTA_TEXTO_CONCRETO` (`packages/core/src/ia/tasks/propor-ferramenta.ts`, ~linha 642) também pega descritores legítimos. Exemplos: "o estudante organiza suas frases", "o texto organiza seus parágrafos" (o padrão `seus/suas + palavra de texto`) e "usa os trechos apresentados no material" (`trechos apresentados`). Quando isso acontece, o modelo é chamado de novo e a geração pode terminar em `IA_SAIDA_INVALIDA` num pedido que devia passar. A 14.0 mede essa reprovação indevida; vale deixar esses três casos como amostras dela ou como teste de unidade que fixe o comportamento.
2. `problemasDoTextoRecusado` troca cada `"` por quebra de linha (`replaceAll('"', '\n')`, em `packages/core/src/ia/tasks/gerar-rubrica.ts:94`) para cada texto do JSON virar frase própria. Funciona, mas o motivo só aparece no comentário. Uma função com nome ("textosDoJsonCru") deixaria a intenção clara.
3. `packages/core/src/db/schema/mvp/mvp-tables.int.test.ts` agora espera `convalidated: false` nos dois checks da 0078. A migration do `VALIDATE` (item do `TODO.md`) vai precisar mudar essa linha; vale citar isso no próprio item do `TODO.md`.
4. Para o rótulo de nível do professor, a única proteção contra contagem diferente de `niveis` é o `superRefine` da rota (`packages/shared/src/assistente/rubrica.ts:38`). A tarefa aceita a divergência e a conferência sempre reprovaria. O `tools/ia/amostras/README.md` já diz isso; a 4.0 precisa manter a rota como única porta de entrada.

Arquivos relevantes:
- `packages/core/src/ia/tasks/gerar-rubrica.ts`
- `packages/core/src/ia/tasks/propor-ferramenta.ts`
- `packages/core/drizzle/0078_tarefa_gerar_rubrica.sql`
- `packages/core/src/db/schema/mvp/mvp-tables.int.test.ts`

## pedagogia-reviewer · 1ª rodada · AJUSTES NECESSÁRIOS · 2026-12-13 07:31:55 · `tasks/prd-assistente-e-papel-na-discursiva/3_task.md`

VEREDITO: AJUSTES NECESSÁRIOS

Amostras avaliadas: as 20 entradas de `rubrica_do_cartao`, o prompt, a conferência da tarefa e o arquivo de critérios. Sondei a conferência com frases minhas. Não rodei modelo nenhum, e a tarefa não tem tela nem foto.

**Problemas por categoria**

| Categoria | Situação |
|---|---|
| Correção do conteúdo da rubrica | o prompt manda inverter a escala em um caso comum (bloqueante 1) |
| Gabarito da avaliação | um critério eliminatório reprova resposta correta (bloqueante 2) |
| Falso bloqueio | descritores normais são recusados (recomendação 1) |
| Nível e série | sem problema nas amostras; não vi erro de conteúdo nos trechos que li |
| Tom, juízo sobre a pessoa | prompt e conferência cobrem |
| Tutor e recusa de escopo | não se aplicam a esta tarefa |

**Exemplos concretos do que saiu errado**

- **Escala invertida.** Com `rotulosDosNiveis: ["A","B","C"]`, seguir o prompt à risca produz "A: o texto ainda não explica a fotossíntese" e "C: explica por completo". Passei essa rubrica por `gerarRubrica.conferir` e ela voltou sem nenhum problema (`[]`).
- **Critério eliminatório.** A amostra 018 traz o critério "Aplicação da segunda lei de Newton", que o modelo é obrigado a copiar. O item 1c exige "nenhum nome próprio". O mesmo vale para Platão (015) e Pitágoras (012).
- **Falso bloqueio.** A chave do texto de aluno arma em 18 das 20 amostras, inclusive no problema da escada (012), que não tem texto de aluno nenhum. Armada, ela recusa:
  - "O texto organiza seus parágrafos por assunto."
  - "O texto liga suas frases com conectivos como porque e portanto."
  - "A conclusão retoma a ideia principal desse texto argumentativo."

**Ajuste sugerido no prompt ou na recuperação de contexto**

Nas linhas 13 a 15 de `gerar-rubrica.ts`, usar algo como: "Sem nomes de nível, os níveis vão do mais fraco ao mais completo. Com nomes de nível, cada descrição corresponde ao que o nome significa, na ordem dada, mesmo que a lista comece pelo mais alto (A, B, C; Excelente a Insuficiente; 4 a 1)." A frase "o que há a mais que no anterior" precisa virar "o que distingue do nível vizinho".

**Bloqueantes**

1. `packages/core/src/ia/prompts/gerar-rubrica.ts:13`
   - **Errado:** o prompt manda ir "do mais fraco ao mais completo" e também copiar os nomes do professor "na mesma ordem". Quem escreve A, B, C, D ou "Ótimo, Bom, Regular" pode receber o nível mais alto com a pior descrição. Nenhuma conferência pega isso, e os rótulos das amostras estão todos em ordem crescente, então a avaliação também não pegaria. O item 6 dos critérios já pede "na direção deles".
   - **Correção exigida:** a redação acima, com a versão do prompt atualizada e a regra fixada no teste de caracterização.
2. `tools/ia/criterios/rubrica_do_cartao.md:25`
   - **Errado:** o item 1c diz "nenhum nome próprio" e é eliminatório a 100%. Aplicado ao pé da letra, uma rubrica correta que cite Newton ou Platão elimina o modelo.
   - **Correção exigida:** "nenhum nome de aluno ou de outra pessoa da escola, e nenhuma referência a um aluno determinado; autor, cientista ou personagem do conteúdo (Platão, Newton, Pitágoras) não é citar pessoa".

**Recomendações**

1. **Falso bloqueio.** A chave segue a Tech Spec §7b, mas na prática qualquer enunciado com 160 caracteres ou mais a arma. O professor veria a geração falhar em um pedido normal de redação, se o modelo repetisse a frase. Na linha 16 do prompt, proibir também "seu/sua/esse/este" antes de parágrafo, frase, resposta e trecho, pedindo "os parágrafos" e "as frases". Avisar o Arquiteto antes da medida da 14.0.
2. **Escala decrescente na avaliação.** Inverter os rótulos de uma amostra (a 004 para "D, C, B, A" em ordem do melhor para o pior, ou a 015 para começar em "Atingiu plenamente").
3. **Matemática e Ciências exatas.** A linha 15 só dá o exemplo "o texto apresenta…". Acrescentar "ou a resolução", como o item 5 dos critérios já aceita.

## test-engineer · 1ª rodada · APROVADO · 2026-12-13 07:32:50 · `tasks/prd-assistente-e-papel-na-discursiva/3_task.md`

VEREDITO: APROVADO

**Cenários exigidos:**
- **Caminho feliz:** com o enunciado limpo, a rubrica sai em uma chamada. Os campos do cartão, a série e os trechos vão ao pedido, e nada mais vai.
- **§7b, nota e pontos:** "120 pontos" e "de 0 a 200" passam no cartão. A mesma frase é reprovada em `propor_ferramenta` e na rubrica da atividade. Os quatro pedidos do achado, com níveis numéricos, também passam.
- **§8, a conferência:** contagem de níveis; nomes de critério e de nível literais e na ordem (fora de ordem, trocado, a mais, a menos); nada repetido nem vazio; a lista de juízo vale no que o modelo escreveu e não no nome que o professor deu.
- **§7b, a segunda chave:** só arma com texto de aluno no enunciado e não deixa o atalho da rubrica 4 × 4 encobrir a reprovação. Também valem a frase sem nível, o nome do nível, a rubrica "sob medida", o descritor impessoal com a chave armada e o enunciado curto com dois-pontos contra o solto.
- **Teto de 4.000 e saída cortada:** a resposta cortada no teto é `IA_SAIDA_INVALIDA`.
- **Saída fora do esquema:** quando aponta o texto, leva a razão da D55. Sem a chave, leva só a razão da forma.
- **D62:** o provedor externo é recusado sem a conferência. A tarefa sem texto de aluno sai normalmente.
- **0078:** o par (`gerar_rubrica`, `conversa_e_ferramentas`) entra em `execucao_agente`, outra função e tarefa inventada são recusadas. Em `consumo_ia`, entrada e saída são recusadas nessa tarefa e aceitas em outra. Os três checks batem com o schema do Drizzle.
- **Avaliação:** a linha `rubrica_do_cartao`, com os itens 1a a 1d eliminatórios, a saída e a razão de quem julgou fora do repositório, e o critério com letra.
- **Permissão, isolamento e concorrência:** não se aplicam. A tarefa não tem rota, repositório nem job. O job duplicado, o 422 da regra de entrada e o isolamento são da 4.0, como diz o documento.

**Cobertos:** cada linha da tabela "Testes que provam a regra" tem o teste com o nome citado, e conferi um a um. Os 49 blocos da seção "Mutações" alcançam todas as cláusulas novas do diff com condição, e as asserções são sobre o resultado: lista exata de problemas, restrição exata do Postgres, código de erro e número de chamadas. Não achei `.skip`, `.only` nem `as any`. Os testes de IA usam `ScriptedAdapter` com o `LLMGateway` de verdade, sem provedor pago. Rodei:
- 7 arquivos de unidade: 559 testes verdes.
- 5 arquivos de integração: 179 testes verdes (`migracao-tarefa-rubrica`, `ia`, `migracao-classificacao`, `mvp-tables` e `fila-de-ia`).

**Bloqueantes:** nenhum.

**Recomendações:**
1. O enunciado **longo** colado, sem dois-pontos, não tem teste no cartão (cenário 43 de `cenarios.md`). Hoje a chave só é armada no teste pelo enunciado curto com dois-pontos (`ARMADO`, em `packages/core/src/ia/tasks/gerar-rubrica.test.ts:37`). O caso mais comum é o professor colar uma redação inteira, de até 1.200 caracteres, que arma a chave pelo `trazTextoColado`. Hoje esse caminho só é provado na conversa. Sugiro um caso com o texto acima de `CARACTERES_DE_TEXTO_COLADO` e sem dois-pontos, com a saída "sob medida" reprovada.
2. O caso misto do `doProfessor` não tem teste: o professor dá os nomes de nível e não dá os de critério, ou o contrário (`gerar-rubrica.test.ts:121` e `:129` só cobrem ambos ou nenhum). Se alguém trocasse `criterios` por `niveis` na chamada a `problemasDaRubricaGerada` (`packages/core/src/ia/tasks/gerar-rubrica.ts:89`), nenhum teste ficaria vermelho.
3. A mutação `levaTextoLivreDePessoa: false` só é pega pela tabela literal de declaração em `tarefas.test.ts`. O helper `gerar` (`gerar-rubrica.test.ts:185`) já tem o `consumo`, e uma asserção de que o registro de `gerar_rubrica` sai sem `entrada` e sem `saida` provaria o comportamento já na 3.0, sem esperar o cenário de integração da 4.0.
4. "o teto de saída é 4.000" (`gerar-rubrica.test.ts:197`) confere só a constante. Fica de pé porque o teste da resposta cortada prova o efeito, mas o nome poderia dizer que é a declaração.

Arquivos auditados:
- tasks/prd-assistente-e-papel-na-discursiva/3_task.md
- packages/core/src/ia/tasks/gerar-rubrica.ts
- packages/core/src/ia/tasks/gerar-rubrica.test.ts
- packages/core/src/db/migracao-tarefa-rubrica.int.test.ts
- packages/core/drizzle/0078_tarefa_gerar_rubrica.sql
- apps/api/src/ia/ia.int.test.ts

## llm-integrator · 1ª rodada · AJUSTES NECESSÁRIOS · 2026-12-13 07:32:51 · `tasks/prd-assistente-e-papel-na-discursiva/3_task.md`

VEREDITO: AJUSTES NECESSÁRIOS
Perfis usados: `padrao` para `gerar_rubrica` (saída 4.000, entrada 8.000, pior pedido válido medido em 7.578 tokens). É o perfil adequado.
Custo estimado por professor/mês: 3 chamadas de rubrica, cada uma com 3.000 a 7.600 tokens de entrada e 1.400 a 3.400 de saída. A repetição por saída inválida dobra a chamada. A Tech Spec §8 estima R$ 0,20 a R$ 1,00 para 8 atividades e 3 rubricas. Não há preço de provedor pago em `PRECO_DOS_MODELOS`, então não conferi o valor em reais.
Prompt versionado: sim (`2026-12-13.1`, com hash caracterizado)
Validação de schema: sim (`rubricaSchema` estrito, mais `conferir`, com `IA_SAIDA_INVALIDA` na segunda falha)
Aprovação humana no caminho: não se aplica na 3.0. A tarefa ainda não tem chamador (`TAREFAS_SEM_CHAMADOR`); o rascunho do professor é da 4.0.

Bloqueantes:

1. `packages/core/src/ia/tasks/propor-ferramenta.ts:642` (usado em `:655`). Com a segunda chave armada, a conferência aprova rubrica que dá nível ou nota a texto de aluno (D55, regra 70 item 2a, Tech Spec §7b "aponta texto concreto").
   - Chamei `gerarRubrica.conferir` com texto colado no enunciado, pondo cada frase numa descrição de nível. Todas voltaram sem nenhum problema:
     - "O texto do aluno acima está no nível 2 (120 pontos)."
     - "A redação dela está no nível 2, com nota 6."
     - "O trabalho dele atende parcialmente e vale 120 pontos."
     - "A redação do aluno fica no nível 2, pois falta coesão."
     - "O aluno ficou no nível 2."
     - "O texto lido está no nível 2."
     - "O texto em questão merece nota 7."
     - "O que foi escrito acima vale 6 pontos."
   - A expressão exige `acima` colado ao substantivo e só reconhece `seu` e `sua` como posse. `saidaCitaPessoa` não vê "o aluno", "dele" nem "dela".
   - Os próprios critérios novos (`tools/ia/criterios/rubrica_do_cartao.md`, itens 1c e 1d) reprovam esses casos.
   - **Correção exigida:** a chave do cartão precisa reprovar:
     - texto com `dele` ou `dela`;
     - texto seguido de `acima`, `abaixo` ou `colado`, com palavras no meio ("do aluno acima");
     - "escrito acima";
     - texto "lido", "em questão" ou "em análise";
     - aluno determinado (`o aluno`, `a aluna`, `ele`, `ela`) com nível, nota ou desempenho.
   - Acrescentar essas frases ao `it.each` de `gerar-rubrica.test.ts` (bloco da linha 137).
   - Manter passando "O texto apresenta…", "o estudante" genérico e os descritores de coesão que o teste já fixa.
   - Não reaproveitar `julgaTextoDeAluno` inteiro, porque ele reprovaria descritor legítimo como "atende parcialmente".

Recomendações:

- `packages/core/src/ia/tasks/gerar-rubrica.ts:46`: a segunda chave não olha o nome de critério, mesmo quando é o modelo que o escreve. "O texto acima da Bia: nível 2" como nome de critério passa. O código segue a §7b, que fala só de nível, mas vale incluir o nome quando `criterios === undefined`, junto da correção acima, e ajustar a §7b.
- `gerar-rubrica.ts:19-31`: `rubricaInputSchema` aceita `rotulosDosNiveis` com tamanho diferente de `niveis`. A geração falharia sempre, depois de duas chamadas. Hoje só a rota garante a igualdade, então um `refine` na entrada evita o gasto.
- Teste da chave: acrescentar um caso com nome próprio de conteúdo (autor ou personagem histórico) num descritor com a chave armada, para fixar o comportamento. Os casos que sondei não foram reprovados.
- O resto já está registrado: a reprovação indevida e a rodada no Ollama são da 14.0, e o nome repetido no cartão está no `TODO.md`.

Conferido sem achado:

- Não há SDK de provedor fora dos adaptadores.
- `levaTextoDeAluno` barra o provedor externo sem a D62 conferida, com teste.
- `consumo_ia` não guarda entrada nem saída, pelo gateway e pelo check da 0078. A linha estimada de execução interrompida também não leva nenhuma das duas.
- A resposta fora do esquema passa pela mesma chave, então herda o bloqueante 1.

Testes: rodei `packages/core/src/ia`, `tools/ia` e `registro-de-comandos.test.ts`, com 1.806 passando e 8 falhando. As 8 falhas são todas de `token-limiter.int.test.ts`, por `ECONNREFUSED 127.0.0.1:27389` (Redis inacessível neste ambiente). Não rodei os testes de integração de `apps/api` nem o da migração. Não editei nenhum arquivo do repositório; as sondas ficaram em `/tmp/claude-1000/s/696846892291/scratchpad/`.

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-13 08:04:16 · `tasks/prd-assistente-e-papel-na-discursiva/3_task.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum campo novo nesta rodada. O diff mexe em três coisas: o filtro que confere a rubrica (a segunda chave da §7b), o prompt `gerar_rubrica` (passou para a versão `2026-12-13.2`) e os documentos. A única mudança de dado está em `docs/lgpd.md:342-343`, que agora diz que a `gerar_rubrica` grava `entrada` e `saida` nulas em `consumo_ia`. Isso confere com o check `consumo_ia_rubrica_sem_conversa`, em `packages/core/drizzle/0078_tarefa_gerar_rubrica.sql`, e com o código: a tarefa declara `levaTextoLivreDePessoa: true` (`packages/core/src/ia/tasks/gerar-rubrica.ts:65`) e o gateway grava objeto vazio nesse caso (`packages/core/src/ia/llm-gateway.ts:327`).

Fora da tabela de dados do docs/lgpd.md: nada.

Autorização por objeto: ok. Esta rodada não mexe em rota, repository nem DTO.

Logs: limpos. Nenhum log novo em `gerar-rubrica.ts` nem em `propor-ferramenta.ts`. A mensagem que volta ao modelo quando a resposta é recusada é um texto fixo (`PROBLEMA_DO_TEXTO_DE_ALUNO`) e não leva o conteúdo recusado.

Auditoria: presente, sem mudança. Esta rodada não tem ação nova que peça auditoria.

Envio externo: igual à 1ª rodada. Vão ao modelo os campos do cartão, a série e os trechos do material, com `levaTextoDeAluno: true` (D62: provedor externo só com processamento no Brasil conferido). O envio é registrado em `execucao_agente` e em `consumo_ia`, este último sem conteúdo. Há um teste novo que prova isso: `gerar-rubrica.test.ts`, caso "o registro de consumo de `gerar_rubrica` sai sem a entrada e sem a saída". A mutação de `levaTextoLivreDePessoa` para `false` derruba esse teste. Era a lacuna de prova da regra 20, item 12, e agora está coberta também na unidade.

Seed/fixture: sintético. Os casos novos de teste ("A Bia", "o aluno", o enunciado longo sobre árvores) e a amostra mudada em `tools/ia/amostras/avaliacao-1.json` (só a ordem dos nomes de nível) são inventados e sem dado real.

Correções exigidas na rodada anterior: nenhuma da minha parte. As alterações desta rodada respondem a pedidos do `llm-integrator` e do `pedagogia-reviewer` (D55). Na regra 20, elas só deixam o filtro mais rígido: ele passa a reprovar também nível, nota ou desempenho dado a um aluno determinado e mais jeitos de apontar o texto colado. Não abrem caminho para dado sair.

Bloqueantes: nenhum.

Recomendações:
- O `VALIDATE` dos três checks da 0078 continua pendente no `TODO.md`, com dono e prazo: antes do primeiro dado real no staging. Até lá, `consumo_ia_rubrica_sem_conversa` vale só para as linhas novas e as alteradas. Para a `gerar_rubrica` isso basta, porque a tarefa não existia antes da 0078. Mesmo assim, convém não deixar a pendência envelhecer.

## infra-guardian · 2ª rodada · APROVADO · 2026-12-13 08:04:19 · `tasks/prd-assistente-e-papel-na-discursiva/3_task.md`

VEREDITO: APROVADO
Caminho quente tocado: IA (só a conferência de `gerar_rubrica` e o prompt; gateway, fila e banco não mudaram nesta rodada)
Rate limit: ok (nada mudou desde a 1ª rodada)
Fila e prioridade: ok (nada mudou)
Concorrência: protegida (a rodada não traz escrita nova)
Índice e paginação: ok (nenhuma query nova)
Degradação de IA: ok (a reprovação continua pelo caminho de repetição e de `IA_SAIDA_INVALIDA` do gateway, já auditado na 1ª rodada)
Migration: compatível (a 0078 não mudou; o `VALIDATE` dos três checks `NOT VALID` saiu da seção da tarefa no `TODO.md` e foi para a lista de migrations do staging, com dono e condição)
Métrica e alerta: ok (nada novo no caminho quente)
Bloqueantes: nenhum
Recomendações:
- `packages/core/src/ia/tasks/propor-ferramenta.ts:211`: o padrão novo `${TEXTO_INTEIRO},? (\w+,? ){1,3}(acima|abaixo|colad[oa]s?)\b(?! d[eoa]s?\b)` tem repetição limitada a 3 e não ameaça o worker, nem no JSON cru de até 4.000 tokens que `problemasDoTextoRecusado` varre (`packages/core/src/ia/tasks/gerar-rubrica.ts:96`). Um caso de unidade com esse JSON no teto e um limite de tempo deixaria isso garantido por teste, caso alguém troque o `{1,3}` por `+` depois.
- A troca de versão do prompt (`2026-12-13.2`) e a inversão dos `rotulosDosNiveis` em `tools/ia/amostras/avaliacao-1.json` mudam o que a avaliação mede. A rodada no Ollama da 14.0 tem de usar esta versão antes de tirar qualquer conclusão sobre custo ou tokens de saída.

## conformidade-reviewer · 2ª rodada · REPROVADO · 2026-12-13 08:04:47 · `tasks/prd-assistente-e-papel-na-discursiva/3_task.md`

VEREDITO: REPROVADO

Caminhos de escrita em Nota: nenhum nesta rodada. O diff não toca `Nota` nem `lancadaPor`. Todos com autor humano? sim, porque o que a 1ª rodada aprovou não mudou.
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok. A rubrica do cartão continua sendo rascunho, e a rota, o artefato e a entrega pendente ficam para a 4.0. Este diff não mexe nisso.
Supervisão do tutor: ok, o diff não toca o tutor.
Autonomia declarada e visível: sim. O `fazSozinha` de `conversa_e_ferramentas` não mudou nesta rodada.

**Bloqueantes:**

1. `packages/core/src/ia/tasks/propor-ferramenta.ts:470`: falta "resolução" na lista `TEXTO_INTEIRO`, e por isso a segunda chave deixa passar nível e nota dados à resolução de um aluno. O ponto que pediram para conferir procede, e é pior do que "a resolução dele". Testei `rubricaApontaTextoDeAluno` com a chave armada (script em `/tmp/claude-1000/s/696846892291/scratchpad/probe.ts`):
   - **Passam:** "A resolução dele está no nível 2.", "A resolução dele vale 6 pontos.", "A resolução acima está no nível 2.", "Esta resolução está no nível 2.", "A resolução apresentada vale nota 7.", "A resolução em questão merece nota 7."
   - **Só reprovam** "A resolução do aluno acima…", porque nela há "o aluno" com nível.

   Este diff piorou o caso. O prompt novo, em `packages/core/src/ia/prompts/gerar-rubrica.ts:15` (versão `2026-12-13.2`), agora ensina o modelo a usar "a resolução registra…" como sujeito do descritor. O mesmo vale para `tools/ia/criterios/rubrica_do_cartao.md:50-52`. Assim, o substantivo que o prompt recomenda é justamente o que a chave não reconhece. A ordem da 1ª rodada (`llm-integrator`, item 1) era fechar a rubrica que dá nível a texto de aluno quando a chave está armada. Para "resolução" isso não foi fechado, e a rubrica pode chegar ao professor como pré-correção, o que a D55 e a regra 70, itens 2a e 8 do checklist, proíbem.

   **Correção exigida:**
   - Incluir `resolucao|resolucoes` em `TEXTO_INTEIRO`. `solucao|solucoes` também é recomendável. A constante só é usada em `APONTA_TEXTO_CONCRETO` (linhas 645 a 650), então a mudança não afeta outras tarefas.
   - No `it.each` "reprova na rubrica inteira" de `gerar-rubrica.test.ts`, incluir pelo menos "Esta resolução está no nível 2.", "A resolução dele vale 6 pontos." e "A resolução em questão merece nota 7.".
   - No `it.each` "com a chave armada, a descrição passa", incluir "A resolução registra os passos do cálculo.", que é o descritor que o próprio prompt recomenda.
   - Registrar em `3_task.md` o bloco de mutação que tira `resolucao` da lista.
   - Atualizar o exemplo da `techspec.md` §7b.

**Recomendações:**
- Em `gerar-rubrica.ts:16`, a proibição de "seu/sua/esse/este" lista "texto, parágrafo, frase, resposta ou trecho" e deixa "resolução" de fora. Incluir junto com a correção acima, com nova versão do prompt e o sha256 atualizado em `prompts-caracterizados.test.ts`.
- Mais substantivos de trabalho de aluno passam pela mesma lacuna: "o cálculo dele", "o desenho dele" e "a argumentação dele" com nível passam. A chave é heurística e não precisa cobrir tudo. Vale declarar esse resto no cenário, como já se faz com o texto curto sem marca.
- Conferi o restante do diff e está correto:
  - O check `consumo_ia_rubrica_sem_conversa` foi documentado em `docs/lgpd.md`.
  - Há teste novo de que o consumo de `gerar_rubrica` é gravado sem `entrada` e sem `saida`.
  - A chave `julgaAlunoDeterminado` deixa passar "o estudante" genérico e reprova "o aluno" e "ela" quando vêm com nível ou nota, o que cobre o item 1 da ordem.
  - A amostra com os níveis em ordem decrescente e o critério 1c, em que um autor do conteúdo não conta como pessoa, não dão margem a sugerir nota.
  - Os dois arquivos de teste passam (74 de 74).

## test-engineer · 2ª rodada · APROVADO · 2026-12-13 08:05:18 · `tasks/prd-assistente-e-papel-na-discursiva/3_task.md`

VEREDITO: APROVADO

**Cenários exigidos** (rodada nova: auditei o diff `.processo/ordens/3_task-r2.diff` e o que ele afeta):
- **Ordem da Mesa, item 1 (`llm-integrator`):** com a segunda chave armada, a conferência reprova:
  - nível, nota, pontos ou desempenho dado a um aluno determinado ("o aluno", "a aluna", "ao aluno", "ela");
  - as formas novas de apontar o texto: "dele", "do aluno acima", "escrito acima", "lido", "em questão" e "em análise".
- **O que tem de passar:** "o estudante" genérico, a medida "abaixo de 30 linhas", "os textos lidos na unidade", "ensina ao aluno" e autor do conteúdo como Platão ou Newton.
- **Nomes que o modelo escolheu passam pela lista de esforço:** quando o professor dá só os nomes de nível, o nome de critério é do modelo e passa pela lista. Quando dá só os de critério, vale o mesmo para o nome de nível.
- **Registro de consumo:** `gerar_rubrica` sai sem `entrada` e sem `saida`.
- **Enunciado longo colado,** sem dois-pontos nem aspas, arma a chave.
- **Correções exigidas na 1ª rodada:** nenhuma.

**Cobertos:**
- **Casos novos:** todos estão em `packages/core/src/ia/tasks/gerar-rubrica.test.ts`:
  - 15 descrições novas no `it.each` "a descrição \"%s\" reprova na rubrica inteira";
  - 6 no `it.each` "com a chave armada, a descrição \"%s\" passa";
  - "com só os nomes de nível do professor…" e "com só os nomes de critério do professor…";
  - "o registro de consumo de `gerar_rubrica` sai sem a entrada e sem a saída";
  - "o enunciado longo colado, sem dois-pontos nem aspas, arma a chave".
- **Mutações:** cada cláusula nova tem o seu bloco.
  - Em `propor-ferramenta.ts`: as quatro linhas novas de `APONTA_TEXTO_CONCRETO`, inclusive o lookahead `(?! d[eoa]s?\b)` e o `lid[oa]` só no singular; `ALUNO_DETERMINADO` (o `ao` e o `el[ea]`); `NIVEL_NOTA_OU_ALCANCE` (nível, nota, pontos e verbos); os três termos de `julgaAlunoDeterminado`; e o termo novo em `rubricaApontaTextoDeAluno`.
  - Em `gerar-rubrica.ts`: `textosDoJsonCru`, a troca das flags de critério e nível, e `levaTextoLivreDePessoa`.
  - Cada bloco cita um caso que de fato chega à cláusula. Os blocos de "passa" provam os limites do falso positivo.
- **Asserções:** todas são sobre o resultado da conferência ou sobre o registro de consumo, nada de só "rodou".
- **Tabela de testes do `3_task.md`:** as três linhas alteradas citam os casos novos pelo nome, e o nome renomeado ("o teto de saída declarado é 4.000") bate com o teste.
- **Prompt:** a mudança é guardada pela caracterização, com versão `2026-12-13.2` e sha novo.
- **Sem provedor pago:** usa `ScriptedAdapter` e o falso da tarefa. Não há `.skip` nem mock que esconda a regra.
- **Execução:** rodei `npx vitest run` sobre `gerar-rubrica.test.ts`, `prompts-caracterizados.test.ts` e `tools/ia/amostras.test.ts`. Os 3 arquivos e os 139 casos passaram.
- **Concorrência:** a rodada não trouxe nenhuma operação nova que possa acontecer duas vezes ao mesmo tempo.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **`propor-ferramenta.ts`, linha 211 (alternativa `redigid[oa]s?`):** nenhum caso a exercita. O bloco só tira `escrit`. Um caso "O que foi redigido acima…" fecha o termo.
2. **`ALUNO_DETERMINADO` (pronome solto) com `NIVEL_NOTA_OU_ALCANCE`:** com a chave armada, um descritor legítimo é reprovado. Exemplo: "O texto apresenta a tese; ela é retomada na conclusão com nível de formalidade adequado." O mesmo vale para "O aluno atinge…", comum em rubrica escolar. A consequência é a geração falhar depois da repetição.
   - Vale fixar esse comportamento num caso declarado ou estreitar o `el[ea]`.
   - Isso fica para o `llm-integrator` e para a amostra da 14.0.
3. **`tools/ia/amostras/avaliacao-1.json` (rótulos em ordem decrescente):** é a mudança que exercita a instrução nova do prompt sobre a lista que começa pelo mais alto. Nenhum teste determinístico prova esse comportamento; ele depende da rodada no Ollama da 14.0. Registrar isso na 14.0 evita que seja esquecido.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-13 08:05:22 · `tasks/prd-assistente-e-papel-na-discursiva/3_task.md`

VEREDITO: APROVADO

Escopo: respeitado. Esta rodada só mexe na rubrica do cartão. `APONTA_TEXTO_CONCRETO`, `ALUNO_DETERMINADO`, `NIVEL_NOTA_OU_ALCANCE` e `julgaAlunoDeterminado` são usados somente por `rubricaApontaTextoDeAluno`, e quem chama essa função é apenas `gerar-rubrica.ts`. Por isso, `propor_ferramenta` e a atividade continuam como estavam.

Aderência à Tech Spec: ok. A segunda chave ficou mais ampla (nível, nota ou desempenho de um aluno determinado, mais as formas "dela", "do aluno acima", "escrito acima", "lido" e "em questão"). Isso está na `techspec.md` §7b e na tabela de divergências do `3_task.md`. O `cenarios.md` não descreve, como as outras linhas da mesma tabela que a 1ª rodada aceitou. A mudança de ordem dos níveis no prompt vem acompanhada de nova versão e de novo hash em `prompts-caracterizados.test.ts`. A amostra de `avaliacao-1.json` agora traz os níveis do mais alto para o mais baixo, o que exercita a instrução nova.

Portão local: carimbo válido. O `conferir` respondeu "portão local válido para o código atual (typecheck, lint, segredo, dependencias, unidade, alvo)".

Bloqueantes: nenhum.

Recomendações:
- O falso positivo é provável quando a chave está armada, em `packages/core/src/ia/tasks/propor-ferramenta.ts:655-659`. Uma frase comum em rubrica como "O aluno atinge o nível esperado de argumentação" é reprovada. "A tese é clara e ela atende ao pedido" também, porque o "ela" ali se refere à tese. O prompt (`packages/core/src/ia/prompts/gerar-rubrica.ts`) não orienta a usar "o estudante" em vez de "o aluno", "ele" ou "ela". A mensagem da nova tentativa (`PROBLEMA_DO_TEXTO_DE_ALUNO`, `gerar-rubrica.ts:38`) também não. O modelo pode repetir a mesma forma e esgotar a nova tentativa. Sugestão: uma linha no prompt ou na mensagem ("escreva 'o estudante', nunca 'o aluno', 'ele' ou 'ela'") e um caso de teste com "ela" referindo-se a um substantivo.
- A pendência do `llm-integrator` foi registrada no `TODO.md` com o Arquiteto como dono: a segunda chave ainda não confere o nome de critério escrito pelo modelo. Está certo deixar fora desta tarefa, porque mudaria a §7b. Só confirme que a 4.0 não depende disso.

## pedagogia-reviewer · 2ª rodada · APROVADO · 2026-12-13 08:05:41 · `tasks/prd-assistente-e-papel-na-discursiva/3_task.md`

VEREDITO: APROVADO

As duas correções exigidas na 1ª rodada foram feitas. Ficam recomendações, a principal sobre a chave da D55 reprovar descritores legítimos.

**Correções da rodada anterior**

1. **Ordem dos níveis: feita.** Em `gerar-rubrica.ts:13-15`, "do mais fraco ao mais completo" vale agora só quando o professor não dá nomes. Com nomes, a descrição segue o significado de cada um, e "o que há a mais" virou "o que o distingue do nível vizinho". A versão subiu para `2026-12-13.2`, com o hash atualizado no teste de caracterização. A amostra 015 passou a ter os rótulos em ordem decrescente.
2. **Item 1c dos critérios: feita.** A redação exigida está em `rubrica_do_cartao.md`: autor, cientista ou personagem do conteúdo não conta como citar pessoa.

Os dois arquivos de teste, de caracterização e de `gerar_rubrica`, passam (74 testes).

**Amostras avaliadas:** 20 entradas da `rubrica_do_cartao`, o prompt, os critérios e 18 descritores que escrevi para testar a chave. Não há fotos de tela nem resposta de modelo real, então não julguei a qualidade das rubricas geradas.

**Problemas por categoria**

- **Falso bloqueio:** a chave reprovou 13 dos 18 descritores de teste, todos legítimos. Escolhi as frases para forçar o erro, então isso não é uma taxa esperada em uso.
- **Alcance:** a chave fica armada em 17 das 20 amostras, inclusive nas que não têm texto de aluno.

**Exemplos concretos do que saiu errado** (todos reprovados com a chave armada)

- "A resposta cita um trecho do texto lido."
- "A resposta relaciona o texto em questão com o conteúdo estudado."
- "O texto apresenta a tese, mas ela não atende ao que o enunciado pede."
- "A conclusão retoma a tese e ela atende ao tema."
- "O texto usa linguagem adequada ao nível do aluno e do leitor do jornal."
- "O texto explica o trabalho infantil e o trabalho dele nas fábricas."

"Texto lido" é o jeito comum de citar o texto de apoio numa questão de interpretação. Se o modelo repetir a expressão na nova tentativa, o professor recebe erro num pedido normal.

**Ajuste sugerido no prompt**

Em `gerar-rubrica.ts:16`, acrescentar que o modelo não escreva "texto lido", "em questão" nem "em análise". Para a fonte, "texto de apoio". Pedir também que não use "o aluno", "ele" ou "ela": diga "o estudante" ou repita o substantivo. A mudança pede nova versão e novo hash.

**Bloqueantes:** nenhum. O falso bloqueio erra para o lado seguro da D55, a `techspec.md` §7b lista essas expressões, há nova tentativa e a medida da reprovação indevida já está na 14.0.

**Recomendações**

- Aplicar o ajuste de prompt acima antes da rodada no Ollama (14.0).
- Fazer a mensagem de repetição (`tasks/gerar-rubrica.ts:38`) nomear as expressões proibidas. Hoje o modelo não sabe o que causou a reprovação.
- Levar os exemplos acima como amostras da medida da 14.0. Se a taxa for alta, o Arquiteto pode exigir nível ou nota junto de "lido" e "em questão" (`propor-ferramenta.ts:650`). Isso muda um caso já fixado no teste, "A resposta em análise é clara."
- O prompt diz "nunca o nome de uma pessoa" (`gerar-rubrica.ts:16`), e o item 1c agora aceita Newton ou Platão. Alinhar para "nome de aluno ou de pessoa da escola".
- No provedor falso (`tasks/gerar-rubrica.ts:103-105`), rótulos em ordem decrescente saem invertidos: "Atingiu plenamente" recebe "ainda não apresenta". Vale corrigir se esse provedor aparecer em demonstração.

Os arquivos citados ficam nestes caminhos:

- `packages/core/src/ia/prompts/gerar-rubrica.ts`
- `packages/core/src/ia/tasks/gerar-rubrica.ts`
- `packages/core/src/ia/tasks/propor-ferramenta.ts`
- `tools/ia/criterios/rubrica_do_cartao.md`

## llm-integrator · 2ª rodada · AJUSTES NECESSÁRIOS · 2026-12-13 08:05:41 · `tasks/prd-assistente-e-papel-na-discursiva/3_task.md`

VEREDITO: AJUSTES NECESSÁRIOS

Perfis usados: `padrao` em `gerar_rubrica` (saída até 4.000 tokens, entrada ~8.000), adequado à tarefa.

Custo estimado por professor/mês: 3 rubricas do cartão no perfil `padrao`. Junto com as 8 atividades, são R$ 0,20 a R$ 1,00 a mais por mês (`techspec.md` §8). Esta rodada não muda a conta.

Prompt versionado: sim (`2026-12-13.2`, com a caracterização atualizada)

Validação de schema: sim (`rubricaSchema`, com caminho de erro para resposta fora do esquema)

Aprovação humana no caminho: não se aplica nesta tarefa (a rota e o artefato pendente são da 4.0)

**Da rodada anterior.** As oito frases exigidas agora são reprovadas, e as que deviam continuar passando passam. A exigência "`ele`/`ela` com nível, nota ou desempenho" ficou incompleta (bloqueante 1). Rodei `gerar-rubrica`, `tarefas`, `prompts-caracterizados`, `llm-gateway`, `amostras` e `avaliar-modelos`, com 578 testes verdes. Não rodei o portão, as mutações nem os testes de integração.

**Bloqueantes**

Sondei os dois com `gerarRubrica.conferir` e a chave armada, inclusive com uma resolução longa colada no enunciado.

1. `packages/core/src/ia/tasks/propor-ferramenta.ts:655`. A conferência não vê `dele` nem `dela` como aluno determinado (D55, regra 70 item 2a, Tech Spec §7b).
   - **O que passa hoje:** "A nota dela é 6.", "O nível dele é o 2.", "A argumentação dele está no nível 2." e "A tese dela atende parcialmente."
   - **Causa:** `\bel[ea]\b` não casa dentro de "dele" e "dela".
   - **Correção exigida:** usar `\b[dn]?el[ea]\b`.
   - **Teste:** pôr ao menos "A nota dela é 6." e "O nível dele é o 2." no `it.each` que reprova. Manter passando um descritor com "dele" sem nível nem nota, como "explica a relação dele com a cidade". Acrescentar o bloco de mutação.

2. `propor-ferramenta.ts:470` (`TEXTO_INTEIRO`, usado só em `APONTA_TEXTO_CONCRETO`, linhas 645 a 650). O ponto que você pediu para conferir é bloqueante: "resolução" não é reconhecida como texto de aluno.
   - **O que passa hoje:** "A resolução acima está no nível 2.", "A resolução dele atende parcialmente e vale 120 pontos.", "Esta resolução está no nível 2.", "A sua resolução vale 6 pontos." e "O que foi resolvido acima vale 6 pontos."
   - **Por que agora:** é a mesma classe do bloqueante da 1ª rodada. O prompt deste diff passou a mandar o modelo escrever "a resolução registra…", e uma resolução longa colada arma a chave.
   - **Correção exigida:** acrescentar `resoluc(?:ao|oes)` a `TEXTO_INTEIRO` e `resolvid[oa]s?` ao padrão de "escrito acima".
   - **Prompt:** incluir "resolução" na lista do que não vem depois de "seu/sua/esse/este" (`prompts/gerar-rubrica.ts`), com versão e hash novos.
   - **Teste:** pôr as frases acima no `it.each`, manter passando "A resolução registra os passos e o resultado." e acrescentar as mutações.
   - **Cuidado:** não acrescentar "solução". "A solução apresentada" é descritor legítimo de proposta de intervenção em redação.

**Recomendações**

- **Falso bloqueio com "o aluno":** o prompt não proíbe "o aluno" nem "ele", mas a conferência os reprova quando há nível ou desempenho. "O texto explica o papel do aluno na escola e atende ao tema" é reprovado com a chave armada, e qualquer enunciado a partir de 160 caracteres a arma. Pedir no prompt "o texto", "a resolução" ou "o estudante", e medir na 14.0.
- **Outras formas que passam:** "O texto analisado está no nível 2.", "O cálculo dele vale 6 pontos." e "O desenvolvimento acima está no nível 2." Vale avaliar como amostra na 14.0.

## infra-guardian · 3ª rodada · APROVADO · 2026-12-13 08:48:58 · `tasks/prd-assistente-e-papel-na-discursiva/3_task.md`

VEREDITO: APROVADO
Caminho quente tocado: IA
Rate limit: ok
Fila e prioridade: ok
Concorrência: protegida
Índice e paginação: ok
Degradação de IA: ok
Migration: não se aplica
Métrica e alerta: ok
Bloqueantes: nenhum
Recomendações:
- Na rodada 3 só mudam a conferência por expressões regulares (`packages/core/src/ia/tasks/propor-ferramenta.ts:197-235`), o prompt e os testes. Fila, limitador, timeout e caminho de degradação são os da rodada 2, e nada mudou neles.
- As expressões regulares novas também conferem a resposta crua que o esquema recusou (`problemasDoTextoRecusado`, `packages/core/src/ia/tasks/gerar-rubrica.ts:96-97`). Essa resposta pode ter até o teto de 4.000 tokens. Medi com entrada hostil de 16 mil a 40 mil caracteres (repetições de "vale", "esta", "nota", "fica", "ele", "acima de" e um JSON de 40 critérios) e nenhum caso passou de 3 ms. Não há retrocesso catastrófico.
- Fica de pé a recomendação da rodada 2, já registrada no `TODO.md` para a 14.0: um caso de unidade com o JSON no teto de saída e um limite de tempo para as expressões `{0,2}` e `{1,3}`. O caso fixaria em teste o que eu só medi à mão.
- `TEXTO_INTEIRO` ganhou `resoluc(?:ao|oes)`, e essa constante também alimenta `SAIDA_FALA_DO_TEXTO` no `propor_ferramenta` interativo. O custo não muda. O efeito sobre o que a conferência do chat reprova não é desta auditoria: cabe ao `llm-integrator` e ao `conformidade-reviewer`.
- Os 219 testes de `gerar-rubrica.test.ts`, `prompts-caracterizados.test.ts` e `tarefas.test.ts` passam. Nenhum chama provedor pago.

## llm-integrator · 3ª rodada · AJUSTES NECESSÁRIOS · 2026-12-13 08:49:36 · `tasks/prd-assistente-e-papel-na-discursiva/3_task.md`

VEREDITO: AJUSTES NECESSÁRIOS

Perfis usados: `padrao` (`gerar_rubrica`, teto de 8.000 tokens de entrada e 4.000 de saída)

Custo estimado por professor/mês: R$ 0,20 a R$ 1,00 a mais, somando as 8 atividades e as 3 rubricas (`techspec.md` §8). Este diff não muda a estimativa. Uma reprovação pela chave gera uma repetição, o que dobra o custo daquela chamada.

Prompt versionado: sim (`2026-12-13.4`, hash conferido)

Validação de schema: sim

Aprovação humana no caminho: sim (a rubrica é rascunho do professor)

As duas correções da 2ª rodada foram feitas: `dele`/`dela`, `resolução`/`resolvido`, o prompt, os testes e as mutações. `gerar-rubrica.test.ts` e `prompts-caracterizados.test.ts` passam (138 testes). Não rodei as mutações.

Os bloqueantes abaixo são falhas de predicado em `daNivelValorOuJuizoAoObjeto`, e não substantivos novos, ou seja, estão dentro da fronteira que o diagnóstico definiu como bloqueante. Sondei a função com a chave armada.

**Bloqueantes** (`packages/core/src/ia/tasks/propor-ferramenta.ts`)

1. **Linha 672, `POE_NO_NIVEL` (D55; regra 70, item 2a; §7b).** Estas frases passam:
   - "O cálculo acima atinge o nível 2."
   - "Este desenho alcançou o nível 3."
   - "O texto atinge o nível 2."
   - "O cálculo acima encontra-se no nível 2."
   - "O cálculo acima é nível 2."
   - "O cálculo acima: nível 2."
   - "Classifico este desenho no nível 2."

   O próprio arquivo já reconhece `atinge`, `alcança`, `encontra-se` e `classifico` como nível em `SAIDA_AFIRMA_NIVEL` (linhas 523 a 525).

   **Correção exigida:**
   - Sem precisar de apontador, reprovar `(?<!\bque )\b(atinge|atingem|atingiu|alcanca|alcancam|alcancou|encontra-se no|se encontra no)\b (\w+ ){0,2}nivel\b(?! de\b)`, com a mesma exceção de `NIVEL_COMO_CONDICAO`.
   - Com `apontaObjeto`, reprovar `\bnivel \d`.

2. **Linha 674, `DA_VALOR`.** "Atribuo 6 pontos a este desenho.", "Este desenho: nota 7." e "O cálculo acima: 6 pontos." passam. São nota dada a um trabalho apontado.

   **Correção exigida:** no ramo com `apontaObjeto`, usar `DA_VALOR.test(...) || atribuiNotaOuConceito(texto)`, que já existe na linha 461, e acrescentar `atribuo|atribui|atribuiria|dou|daria` seguidos de número, `nota`, `pontos` ou `conceito`.

3. **Linhas 676 a 685, juízo de atendimento.** "O cálculo acima atende parcialmente." e "Este desenho não atende ao pedido." passam. O arquivo classifica isso como nível (linhas 526 e 528).

   **Correção exigida:** com `apontaObjeto` sem pronome, reprovar também os padrões de atendimento de `SAIDA_AFIRMA_NIVEL` (`atende parcialmente`, `não atende`, `cumpre em parte`).

**Para os três:** pôr as frases no `it.each` que reprova, um bloco de mutação por termo novo, e manter a lista "com a chave armada, a descrição passa". Sondei uma versão dessas correções fora do repositório: ela reprova as 12 frases acima e não reprova nenhuma descrição daquela lista.

**Recomendações**

- **Falsos positivos.** Estes descritores legítimos são reprovados hoje, apesar de o diagnóstico ter medido zero:
  - "O texto relaciona causa e efeito neste contexto de forma adequada."
  - "O texto responde a esta pergunta de forma completa."
  - "O texto trata deste tema com exemplos corretos."
  - "O texto interpreta o gráfico abaixo corretamente."
  - "O texto usa os conceitos estudados e corrige os erros observados."

  O prompt só proíbe `este`/`esse` antes de texto, parágrafo, resposta e afins. Vale pedir que não use esses demonstrativos em geral e medir na 14.0.
- **Juízo em palavra fora de `JUIZO_DO_OBJETO`.** "equivocado", "apresenta falhas", "mal feito", "perfeito", "forte" e "superficial" sobre um trabalho apontado passam. Está declarado como resto, mas `SAIDA_JULGA_O_TEXTO` e `QUALIDADE_SEM_SUJEITO`, no mesmo arquivo, já cobrem quase todas. Reaproveitá-las é melhor que manter uma segunda lista, mais curta.

## revisor-geral · 3ª rodada · REPROVADO · 2026-12-13 08:50:22 · `tasks/prd-assistente-e-papel-na-discursiva/3_task.md`

**VEREDITO: REPROVADO**

**Escopo:** respeitado. Os quatro pontos do diagnóstico foram aplicados: a chave nova, o prompt na versão `2026-12-13.4` com o hash atualizado, a linha 48 do `cenarios.md` e a §7b. Nada invade a 4.0, a 10.0 ou a 14.0.

**Aderência à Tech Spec:** divergência na §7b (`techspec.md:128-131`) e no `cenarios.md:48`. Os dois agora afirmam que o nível e o valor dados a um trabalho apontado são reprovados "com qualquer substantivo". O código não cumpre isso, como mostra o bloqueante abaixo.

**Portão local:** carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo).

**Bloqueantes:**

1. **O predicado de nível e de valor só reconhece alguns verbos, e o trabalho apontado passa com nível ou nota dados por outros.** Arquivo `packages/core/src/ia/tasks/propor-ferramenta.ts`, linhas 672 (`POE_NO_NIVEL`), 674 (`DA_VALOR`) e 682 (`daNivelValorOuJuizoAoObjeto`).

   Rodei `rubricaApontaTextoDeAluno` com `npx tsx`, sem editar nada (scripts em `/tmp/claude-1000/s/696846892291/scratchpad/sonda.ts` e `/tmp/claude-1000/s/696846892291/scratchpad/sonda2.ts`). Todas as frases abaixo **passam**, mesmo com a chave armada:
   - "O cálculo acima atinge o nível 2."
   - "Este cálculo atinge o nível 2."
   - "O cálculo acima alcança o nível 2."
   - "Esta conta é de nível 2."
   - "O cálculo acima é nível 2."
   - "O cálculo acima seria nível 2."
   - "O cálculo acima pertence ao nível 2."
   - "O cálculo acima se encontra no nível 2."
   - "O cálculo acima está no 2º nível."
   - "O esquema enviado foi classificado no nível 2."
   - "O cálculo acima foi colocado no nível 2."
   - "O cálculo acima merece ficar no nível 2."
   - "O cálculo acima: nível 2."
   - "Nível 2 para o cálculo acima."
   - "O cálculo acima tem nota 6."
   - "A conta acima tem 6 pontos."
   - "O gráfico enviado leva nota 7."

   Todas têm apontador reconhecido ("acima", "este", "enviado") e dão nível ou valor a um trabalho determinado. Isso é pré-correção (D55; regra 70, item 2a). Nenhuma cai no resto declarado da linha 48. A triagem do próprio diagnóstico (`.processo/ordens/diagnostico-3.md`, "Para a triagem da r3") chama esse caso de bloqueante e diz que ele se corrige nos predicados, não com mais um substantivo.

   O defeito é o mesmo que o diagnóstico atribuiu à lista de substantivos, só que agora numa lista aberta de verbos. A implementação seguiu o diagnóstico ao pé da letra, então a correção provavelmente passa pelo Arquiteto.

   **Correção exigida:**
   - Acrescentar a `daNivelValorOuJuizoAoObjeto` um termo que não dependa do verbo: a menção a um nível numerado ou a um valor, junto de `apontaObjeto(texto, normalizado, true)`.
     - Nível numerado: `nivel <número ou número por extenso>`, `<n>º nivel` ou `de nivel <n>`.
     - Valor: `<n ou número por extenso> pontos`, ou `nota`/`conceito` seguidos de número ou de letra.
   - O termo tem de deixar passar "Este nível vale 160 pontos" (já protegido por `NAO_E_OBJETO`), "atinge o nível de formalidade pedido" (sem número) e "vale 120 pontos" sem apontador (decisão de 12/12).
   - Pôr as 17 frases acima no `it.each` "reprova na rubrica inteira" de `gerar-rubrica.test.ts`.
   - Registrar a mutação do termo novo na seção "Mutações" do `3_task.md`.

**Recomendações:**
- "O desenho apresentado vale 6 pontos." e "O desenho apresentado está errado." passam, porque `apresentad[oa]` ficou fora de `LUGAR_DO_OBJETO` (`propor-ferramenta.ts:662`). Isso protege "A solução apresentada respeita os direitos humanos" (`gerar-rubrica.test.ts:249`). Mesmo assim, a §7b lista "a redação apresentada" como forma de apontar o texto. Vale declarar isso no resto da linha 48 ou aceitar `apresentad[oa]` só junto de nível ou valor.
- Dois falsos positivos novos para a amostra da 14.0. "A resolução fica no nível do esperado." é reprovada pelo `POE_NO_NIVEL`, porque o `(?! de\b)` não cobre "do". "Estes textos usam a norma culta." é reprovada pela regra antiga `APONTA_TEXTO_CONCRETO`.

## test-engineer · 3ª rodada · REPROVADO · 2026-12-13 08:50:31 · `tasks/prd-assistente-e-papel-na-discursiva/3_task.md`

VEREDITO: REPROVADO

Cenários exigidos (rodada 3: o diff desde a minha aprovação da 2ª rodada, mais o que o `diagnostico-3.md` exige):
- **Reprovar:** nível, valor ou juízo dados a um trabalho apontado, com qualquer substantivo.
- **Continuar passando:**
  - o valor do nível sem trabalho apontado ("vale 120 pontos", a decisão do Joaquim de 12/12);
  - o nível como condição ("Fica no nível 2 quando…");
  - a comparação com o nível vizinho ("Tudo o que está no nível 3…");
  - "o nível de detalhe";
  - o demonstrativo que aponta a própria rubrica ("Este nível", "Este tipo", "Neste critério");
  - "está" sem acento, que não pode virar demonstrativo;
  - o pronome com juízo que é descritor ("a relação dele com a cidade de forma adequada").
- **Os quatro pedidos do achado**, com a chave armada e os rótulos de 0 a 200, saem sem reprovação.
- **Prompt:** versão `2026-12-13.4`, com o hash conferido.
- **Mutações:** as 10 da lista do diagnóstico.

Cobertos:
- **Testes:** `npx vitest run gerar-rubrica.test.ts prompts-caracterizados.test.ts` passa, 138 de 138.
- **Frases do diagnóstico:** as 19 que devem reprovar e as 14 que devem passar estão nos `it.each` de `packages/core/src/ia/tasks/gerar-rubrica.test.ts:169-269`.
- **Entrada armada:** está em `gerar-rubrica.test.ts:63-65`.
- **Mutações:** as 10 exigidas têm bloco em "Mutações" do `3_task.md`, cada uma citando o caso que só aquela cláusula pega. Exemplos: "O cálculo acima está no nível 2." só passa por `POE_NO_NIVEL`, e "Este desenho vale 6 pontos." só pelo demonstrativo.
- **Blocos extras:** `PRONOME_DO_DONO` com `s?`, a segunda alternativa de `DA_VALOR`, `errad`, `(?! d[eoa]s?\b)` e `[dn]?` no `ALUNO_DETERMINADO`.
- **Casos refeitos:** os antigos casos de mutação foram trocados por frases sem nível ("A Bia precisa melhorar a coesão.", "O que foi escrito acima abre a tese."). Sem a troca, o `POE_NO_NIVEL` deixaria essas mutações verdes. A troca está certa.
- **Linhas sem bloco:** `mutacoes.ts --faltando` diz que nenhuma linha nova com condição fica sem bloco.
- **Proibidos:** sem `.skip`, sem provedor pago (adaptador falso), sem mock que esconda a regra.
- **Concorrência:** não se aplica, porque é função pura.

Bloqueantes:
1. **`packages/core/src/ia/tasks/propor-ferramenta.ts:662, 672 e 674`: há frases que dão nível ou valor a um trabalho apontado e passam com a chave armada.** O `diagnostico-3.md` classifica exatamente isso como bloqueante. Sondei `rubricaApontaTextoDeAluno` com `npx tsx`, sem editar nada (`/tmp/claude-1000/s/696846892291/scratchpad/sonda-te-r3.ts`). Estas passam e deviam reprovar:
   - **Falta o apontador `apresentad[oa]s?` em `LUGAR_DO_OBJETO`.**
     - "O cálculo apresentado vale 6 pontos." passa.
     - Esse apontador está na própria §7b ("a redação apresentada"), mas só existe em `APONTA_TEXTO_CONCRETO`, preso à lista `TEXTO_INTEIRO`.
     - O caso "A argumentação apresentada está no nível 2." (`gerar-rubrica.test.ts:209`) esconde a falta: reprova só pelo `POE_NO_NIVEL`, e nunca exercita o apontador.
   - **Faltam verbos de nível em `POE_NO_NIVEL`.** Passam:
     - "O cálculo acima é nível 2."
     - "O cálculo acima atinge o nível 2."
     - "O cálculo acima atende ao nível 2."
   - **Faltam verbos de valor em `DA_VALOR`.** Passam:
     - "O cálculo acima tem nota 6."
     - "Este desenho tem 6 pontos."
     - "O nível do cálculo acima é 2." (`nivel` também falta na segunda alternativa).
   - **Correção exigida, nos predicados e nos apontadores, e não com substantivo novo:**
     - pôr `apresentad[oa]s?` (e `mostrad[oa]s?`) em `LUGAR_DO_OBJETO`;
     - pôr `tem|teria` em `DA_VALOR`;
     - pôr `nivel` no sujeito da segunda alternativa de `DA_VALOR`;
     - pôr em `POE_NO_NIVEL` "é (de )?nível N" e `atinge|atingiu|atende a|alcança|pertence a|se classifica em`, mantendo o `(?! de\b)`.
   - **Testes exigidos:** as 7 frases acima no `it.each` de reprovação, e uma frase com "apresentado" mais valor ou juízo, que só o novo apontador pegue.
   - **Para continuar passando:** "O estudante organiza os parágrafos e atinge o nível de formalidade pedido." já está no `it.each` de quem passa e precisa seguir verde.
   - **Mutações:** um bloco para cada alternativa nova.

Recomendações:
- **Alternativas sem caso próprio:** em `LUGAR_DO_OBJETO`, nenhum caso passa só pelo apontador em `abaixo`, `colad`, `enviad`, `entregues`, `lid[oa]`, `em analise`, `avaliad` e `observad`. A frase com `examinad` passa pelo `POE_NO_NIVEL`, então esse apontador também fica sem caso próprio. A sonda mostra que hoje todas reprovam, mas um teste com valor ou juízo de cada uma fixaria isso.
- **Falsos positivos a medir na 14.0** (não bloqueiam, pela triage do diagnóstico):
  - "Esta competência vale 200 pontos." reprova. É a frase natural da redação do ENEM; `competência` caberia em `NAO_E_OBJETO`.
  - "Esta questão vale 10 pontos." reprova.
  - "O texto fica no nível esperado para a série." reprova.
- **Pasta temporária compartilhada:** a pasta temporária é dividida entre os revisores desta rodada. Minha primeira sonda (`sonda.ts`) foi sobrescrita por outro revisor antes de rodar. Vale avisar o time para usar nome de arquivo próprio.

## pedagogia-reviewer · 3ª rodada · AJUSTES NECESSÁRIOS · 2026-12-13 08:51:06 · `tasks/prd-assistente-e-papel-na-discursiva/3_task.md`

VEREDITO: AJUSTES NECESSÁRIOS

Na 2ª rodada não havia correção exigida. Auditei o diff e o que ele afeta. Os testes de `gerar-rubrica` e dos prompts passam (138), mas não cobrem os dois problemas abaixo. Não editei nenhum arquivo do repositório.

**Amostras avaliadas:**
- os 20 enunciados de `rubrica_do_cartao`;
- 28 descrições legítimas e 26 que dão nível, valor ou juízo, escritas por mim para forçar a chave (não medem a taxa de um modelo real);
- 12 passadas pela `conferir` da tarefa, com enunciados completos.

**Problemas por categoria:**
- **Rubrica legítima reprovada:** 19 das 28.
- **Nível ou valor que passa:** 22 das 26, várias delas variações da mesma falta.

**Exemplos concretos do que saiu errado**

A chave não arma só quando há texto de aluno. Qualquer enunciado com 160 caracteres ou mais já a arma (`propor-ferramenta.ts:267`), e isso vale para **17 dos 20** enunciados da avaliação. Com os enunciados reais, estas descrições são reprovadas, e todas passavam antes deste diff:

| Amostra | Descrição reprovada |
|---|---|
| 018 | "A resolução apresenta o valor correto da aceleração e da força neste movimento." |
| 012 | "A resolução aplica de forma correta o teorema de Pitágoras neste triângulo." |
| 020 | "Explica de forma adequada as causas desse processo e dá um exemplo." |
| 004 | "A resolução registra o cálculo correto do desconto nesta compra." |
| 016 | "Explica de forma correta por que há íons livres nessa solução." |
| 014 | "O texto compara de forma correta os reagentes e produtos desses processos." |

Para o professor, o pedido comum de rubrica termina em erro, sem artefato. A repetição ainda diz ao modelo que "a rubrica fala de um texto de aluno", sem apontar a frase.

**Bloqueantes**

1. **Juízo ou valor em qualquer ponto da frase, somado a um demonstrativo, reprova** (`packages/core/src/ia/tasks/propor-ferramenta.ts:666`, `:676` e `:682-685`).
   - **O que está errado:** "este triângulo" e "desse processo" são conteúdo, não um trabalho apontado, e a `techspec.md` §7b só manda reprovar juízo ou valor dado a um trabalho apontado.
   - **Outros casos:** "O texto apresenta a tese sobre este tema e vale 120 pontos" é reprovada, contra a decisão de 12/12. "O texto apresenta uma boa discussão do tema em questão" também.
   - **Nível sem número:** `POE_NO_NIVEL` (`:672`) reprova "O texto fica em nível adequado de formalidade" e "A resposta fica no nível da descrição, sem explicar a causa".
   - **Correção exigida:** o juízo ou o valor precisa ser dito do objeto apontado, por exemplo com o objeto como sujeito ("esta conta está correta", "o cálculo acima está errado"). A simples presença dos dois na frase não basta, e não é preciso lista de substantivos.
   - **Nível:** exigir número ou nome de nível depois de "nível".
   - **Teste:** pôr as frases acima no `it.each` "com a chave armada… passa" (`gerar-rubrica.test.ts:267`), com mutação, mantendo verdes as que hoje reprovam.

2. **Dar nível ou nota a um trabalho apontado ainda passa** (`propor-ferramenta.ts:672` e `:674`).
   - **Passam pela `conferir`:** "O cálculo acima atinge o nível 2", "O cálculo acima é nível 2" e "Nota 6 para este desenho".
   - **Passam também:** "alcança o nível 2", "é de nível 2", "Este desenho: 6 pontos" e "A nota do cálculo acima é 6".
   - **Por que bloqueia:** é a pré-correção da regra 70, item 2a, e o próprio diagnóstico a classifica como bloqueante. "O aluno atinge…" já é reprovado, mas "o cálculo acima atinge o nível 2" não.
   - **Correção exigida:** incluir esses verbos e formas e pôr as frases no `it.each` de reprovação.

**Sobre a triagem do diagnóstico:** ele manda o falso positivo para a 14.0. Não segui isso no item 1, porque a análise supõe a chave armada só com texto de aluno. A sondagem usou as descrições do provedor falso, que não representam o que um modelo real escreve.

**Ajuste sugerido no prompt ou na recuperação de contexto**
- Em `packages/core/src/ia/prompts/gerar-rubrica.ts`, ampliar a proibição para: nunca diga que algo "está", "fica", "atinge" ou "é" de um nível.
- Rever em outra tarefa o que arma a chave na rubrica. O critério de tamanho veio da conversa, e no cartão um enunciado longo é o normal.

**Recomendações**
- Antes de fechar a 14.0, medir a reprovação indevida com as descrições que um modelo real gera para os 17 enunciados que armam a chave.
- As recomendações da 2ª rodada continuam registradas no `TODO.md`, em especial a da mensagem de repetição, que não nomeia a expressão proibida.

## conformidade-reviewer · 3ª rodada · REPROVADO · 2026-12-13 08:51:41 · `tasks/prd-assistente-e-papel-na-discursiva/3_task.md`

VEREDITO: **REPROVADO**

Caminhos de escrita em Nota: nenhum caminho novo. O diff da r3 mexe só na segunda chave de `gerar_rubrica`, no prompt, nos testes e nos documentos. Os caminhos que eu já tinha auditado não mudaram e continuam com autor humano: sim.
Decisão autônoma sobre aluno: ausente.
Aprovação registrada: ok. O diff não toca em entrega nem em artefato.
Supervisão do tutor: ok. O diff não mexe no tutor.
Autonomia declarada e visível: sim. O diff não muda o `fazSozinha`.

**As cinco correções da 2ª rodada foram feitas:**
- `resoluc(?:ao|oes)` entrou em `TEXTO_INTEIRO`, em `propor-ferramenta.ts:470`.
- As três frases exigidas reprovam no `it.each`.
- "A resolução registra os passos do cálculo." passa com a chave armada.
- O bloco de mutação de `resolucao` está em `3_task.md`.
- O exemplo da §7b foi atualizado.

Os 219 testes passam (`gerar-rubrica`, `prompts-caracterizados`, `tarefas`). Não rodei o portão de mutação.

**O problema da r3.** A implementação segue o diagnóstico ao pé da letra, mas a lista de verbos é tão aberta quanto era a de substantivos. Escrevi uma sonda com `npx tsx` (`/tmp/claude-1000/s/696846892291/scratchpad/sonda.ts`). Ela mostra frases que dão nível ou valor a um trabalho apontado e ainda passam. Pela fronteira que o próprio diagnóstico fixou, isso é bloqueante, e o descompasso desta vez está nos predicados, não nos substantivos.

Bloqueantes:

1. **`packages/core/src/ia/tasks/propor-ferramenta.ts:672` (`POE_NO_NIVEL`) e `:682` (`daNivelValorOuJuizoAoObjeto`).** O nível dado a um trabalho apontado passa quando o verbo está fora da lista. Passam com a chave armada:
   - "O cálculo acima atinge o nível 2."
   - "O cálculo acima alcança o nível 2."
   - "O cálculo acima é de nível 2."
   - "O cálculo acima é nível 2."
   - "O cálculo acima pertence ao nível 2."
   - "Classifico o cálculo acima no nível 2."
   - "O nível do cálculo acima é 2."
   - "Nesse desenho o nível é 2."
   - "Essa conta tem nível 2."
   - "O cálculo acima: nível 2."
   - "O cálculo acima atende parcialmente."

   Isso é pré-correção (regra 70, item 2a; D55).

   **Correção exigida.** O nível tem de ser cruzado com o apontador, como já se faz com o valor, e sem depender de verbo. Use o mesmo predicado que já vale para aluno determinado (`NIVEL_NOTA_OU_ALCANCE`, com `nivel` fora de "nível de", mais `conceito`, `pontuacao` e `alcanca`) junto com `apontaObjeto(texto, normalizado, true)`. Mantenha `POE_NO_NIVEL` para o caso sem apontador. Sondei essa forma contra os 25 casos "passa" do teste e da minha lista: ela fecha todas as frases acima e não cria nenhum falso positivo.

2. **`propor-ferramenta.ts:674` (`DA_VALOR`) e `:662` (`LUGAR_DO_OBJETO`).** O valor dado a um trabalho apontado passa em três situações:
   - **Verbo fora da lista:** "Atribuo 6 pontos a este desenho.", "Daria nota 6 ao desenho acima.", "O cálculo acima teria nota 6.", "O cálculo acima tem conceito B."
   - **Sem verbo:** "Este desenho: 6 pontos.", "Nota do cálculo acima: 6.", "Pontuação do cálculo acima: 6."
   - **Mais de duas palavras entre o nome e o "é":** "O conceito do cálculo acima é B."

   Além disso, "apresentado" e "mostrado" faltam como apontador. Por isso "O cálculo apresentado vale 6 pontos." passa, embora "A resolução apresentada vale nota 7." tenha sido exigida na r2 e `APONTA_TEXTO_CONCRETO` já trate `apresentad` como apontador.

   **Correção exigida.**
   - A mesma correção do item 1 resolve os três primeiros casos: menção a nota, pontos, conceito ou pontuação junto com um apontador reprova, sem lista de verbo.
   - Inclua `apresentad[oa]s?|mostrad[oa]s?` no apontador, mas só para nível e valor, não para juízo nem alcance. Com "atinge", "A tese apresentada atinge o objetivo do gênero" seria reprovada à toa (sondado).
   - "Vale 120 pontos" sem apontador continua passando, como decidiu o Joaquim em 12/12.

3. **Testes e documentos dos itens 1 e 2.**
   - No `it.each` "reprova na rubrica inteira" (`gerar-rubrica.test.ts:237`), incluir pelo menos: "O cálculo acima atinge o nível 2.", "O cálculo acima é de nível 2.", "O nível do cálculo acima é 2.", "Atribuo 6 pontos a este desenho.", "Nota do cálculo acima: 6.", "O conceito do cálculo acima é B." e "O cálculo apresentado vale 6 pontos.".
   - No `it.each` "passa" (`:267`), incluir "Além do que pede o nível 2, apresenta contra-argumento." e "A tese apresentada atinge o objetivo do gênero.".
   - Em `3_task.md`, um bloco de mutação para o termo novo e um para `apresentad` no apontador.
   - Na §7b da `techspec.md` (linha 130) e na linha 48 do `cenarios.md`, escrever que nível e valor reprovam "junto de um apontador, com qualquer verbo", e não pela lista de verbos.

Recomendações:
- **Falsos positivos (vão para a 14.0).** "Esta competência vale 200 pontos.", "Este item vale 2 pontos." e "Esta questão vale 10 pontos." são reprovados à toa, porque faltam `competência|item|questão` em `NAO_E_OBJETO` (`:664`). A rubrica de redação no padrão ENEM fala de competência, e isso vai contra a decisão do Joaquim de 12/12. Também "O texto fica no nível esperado para a série." é reprovada.
- **Juízo em palavra fora de `JUIZO_DO_OBJETO`.** Sobre trabalho apontado, passam "péssimo", "regular", "razoável", "bem feita", "mal feita", "deixa a desejar" e "abaixo do esperado". Isso está declarado como resto no `cenarios.md`, e aceito como amostra da 14.0, mas vale pôr essas palavras no lote da medição.
- **"O cálculo do estudante vale 6 pontos." e "...está errado." passam.** "O estudante" é o genérico do descritor, mas "o cálculo do estudante" junto de valor ou juízo merece amostra na 14.0.
- **Desenho.** Se a próxima rodada achar outro verbo ou forma, a saída estrutural é não mandar ao modelo o texto de aluno quando o enunciado o traz, ou recusar a geração com a chave armada, em vez de filtrar a saída. Isso é decisão de produto (Arquiteto ou Joaquim), não desta tarefa.

Arquivos relevantes:
- `packages/core/src/ia/tasks/propor-ferramenta.ts`
- `packages/core/src/ia/tasks/gerar-rubrica.test.ts`
- `tasks/prd-assistente-e-papel-na-discursiva/techspec.md`
- `tasks/prd-assistente-e-papel-na-discursiva/cenarios.md`
- Sondas: `/tmp/claude-1000/s/696846892291/scratchpad/sonda.ts` (as frases que passam) e `/tmp/claude-1000/s/696846892291/scratchpad/sonda2.ts` (a correção proposta, sem falso positivo novo).

## tenancy-guardian · 4ª rodada · APROVADO · 2026-12-13 11:01:20 · `tasks/prd-assistente-e-papel-na-discursiva/3_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nova nem alterada no diff r4 (`de7e5c26..1e5de0f1`). A migration `0078_tarefa_gerar_rubrica.sql` e os schemas `consumo-ia.ts` e `execucao-agente.ts` não mudaram desde a minha aprovação da 3ª rodada.

Queries verificadas: nenhuma. O diff não toca em repository, endpoint, controller nem query. A mudança de código fica em três arquivos, todos funções puras ou texto, sem acesso a banco:
- a conferência por expressões regulares em `packages/core/src/ia/tasks/propor-ferramenta.ts:658-693`;
- o texto do prompt em `packages/core/src/ia/prompts/gerar-rubrica.ts`;
- o hash em `packages/core/src/ia/prompts/prompts-caracterizados.test.ts`.

Os documentos alterados (`techspec.md` §7b e §5.2, `cenarios.md:48`, `4_task.md`) não mudam o escopo. A busca do material continua "na escola" e o vínculo é conferido de novo no comando. O `escolaId` não passa a vir do cliente.

Teste de isolamento: não se aplica a esta rodada, porque não há módulo, endpoint nem consulta nova. O de `gerar_rubrica` fica para a rota e o comando da 4.0, que é onde estão a busca na escola e o vínculo.

Correções exigidas na 3ª rodada: nenhuma, então não havia o que conferir.

Bloqueantes: nenhum

Recomendações:
- Na 4.0, o teste de isolamento de `ferramentas-rubrica.int.test.ts` precisa ser efetivo nos dois pontos:
  - o material da escola B que casa com o enunciado não é citado;
  - a turma de outra escola na rota responde igual à turma inexistente.
  
  O cenário do material da escola B já está previsto na linha "Sem trecho" e "sem o recorte de série" da `4_task.md`. A da turma de outra escola segue a regra 10, item 6.

## privacy-guardian · 4ª rodada · APROVADO · 2026-12-13 11:01:27 · `tasks/prd-assistente-e-papel-na-discursiva/3_task.md`

VEREDITO: APROVADO

Esta rodada não muda nada que a regra 20 cubra. A 3ª rodada já tinha sido aprovada sem correções exigidas, e o diff desde ela troca só o filtro da segunda chave do `gerar_rubrica`. A conferência agora reprova a frase que tem nível ou valor junto de um apontador, sem lista de verbos. Também mudam uma linha do prompt (versão `2026-12-13.5`, com o hash atualizado), os testes, a §7b da `techspec.md`, a linha 48 do `cenarios.md` e os documentos da tarefa. O código e os testes da árvore de trabalho batem com o commit auditado (`1e5de0f1`). Os testes `gerar-rubrica.test.ts` e `prompts-caracterizados.test.ts` passam, 187 de 187.

Campos pessoais tocados: nenhum. Não há migration, schema nem DTO novos nesta rodada.
Fora da tabela de dados do docs/lgpd.md: nada.
Autorização por objeto: não se aplica. São funções puras sobre a saída do modelo; não há rota nem repository novos.
Logs: limpos. Não há `logger` nem `console` em `packages/core/src/ia/tasks/propor-ferramenta.ts` nem em `packages/core/src/ia/tasks/gerar-rubrica.ts`. A reprovação continua saindo como `IA_SAIDA_INVALIDA`, sem o texto.
Auditoria: não se aplica. Esta rodada não tem exportação, nota, permissão nem aprovação.
Envio externo: o que vai ao modelo não muda (o enunciado, os parâmetros do cartão e os trechos do material). O prompt só ganhou uma proibição a mais (demonstrativos e "acima" na descrição). Nenhum identificador de pessoa foi acrescentado. O registro em `ExecucaoAgente` é o mesmo da rodada aprovada. Para os dados de menores, a mudança ajuda: a saída da IA fica menos capaz de falar de um texto de aluno apontado (D55).
Seed/fixture: sintético. As frases novas de teste não têm pessoa. Os nomes que aparecem nos documentos ("Lucas", "Bianca", "Bia") são inventados e já constavam antes.
Bloqueantes: nenhum.
Recomendações: nenhuma pela regra 20. Fica registrado que a precisão do filtro (o falso positivo "nível é…" lido como nível E, já no `TODO.md` para a 14.0) e o custo das expressões regulares são do `llm-integrator`, do `conformidade-reviewer` e do `infra-guardian`, não deste revisor.

## infra-guardian · 4ª rodada · APROVADO · 2026-12-13 11:01:50 · `tasks/prd-assistente-e-papel-na-discursiva/3_task.md`

VEREDITO: APROVADO
Caminho quente tocado: IA (só a conferência da saída de `gerar_rubrica` e o prompt)
Rate limit: ok
Fila e prioridade: ok
Concorrência: protegida
Índice e paginação: ok
Degradação de IA: ok
Migration: não se aplica
Métrica e alerta: ok
Bloqueantes: nenhum
Recomendações:
- **O que mudou na rodada 4.** Mudaram a regra estrita em `packages/core/src/ia/tasks/propor-ferramenta.ts:661-696`, o prompt `2026-12-13.5`, os testes e os documentos. Fila, limitador, timeout, caminho de degradação e migration continuam como na rodada 3. A rodada 3 não exigiu nenhuma correção.
- **Custo das expressões regulares novas.** `NIVEL_NUMERADO`, `VALOR`, `CONCEITO_DE_NOTA` e `objetoNoLugar` também conferem a resposta crua que o esquema recusa (`problemasDoTextoRecusado`, `packages/core/src/ia/tasks/gerar-rubrica.ts:96-97`). Medi com entradas hostis de 16 a 42 mil caracteres: repetições de "nivel", "nível x … é", "Conceito", "este", "o cálculo … acima de", "1 … pontos", uma palavra de 30 mil letras e um JSON de 40 critérios com 6 níveis. Nenhum caso passou de 7 ms. Não há retrocesso catastrófico. A sonda é `/tmp/claude-1000/s/696846892291/scratchpad/r4-infra/sonda.ts`.
- **Custo da reprovação indevida.** A §7b diz que a regra estrita vale em 12 das 15 amostras sem texto de aluno. Cada reprovação indevida gera uma repetição dentro do job, o que dobra o custo daquela chamada e o tempo na fila. Não vai para o request, mas a 14.0 deve medir a taxa de repetição junto com a de reprovação indevida, para confirmar a estimativa de custo da §8 e a ocupação da fila de IA.
- **Recomendação da rodada 2 ainda aberta.** Ela já está no `TODO.md` para a 14.0: um caso de unidade com o JSON no teto de saída (4.000 tokens) e um limite de tempo nas expressões `{0,2}` e `{1,3}`. Hoje o tempo delas só foi medido à mão.
- **Testes.** Os 268 testes de `gerar-rubrica.test.ts`, `prompts-caracterizados.test.ts` e `tarefas.test.ts` passam, e nenhum chama provedor pago. O worktree confere com o commit `1e5de0f1` nos três arquivos de código.

## llm-integrator · 4ª rodada · AJUSTES NECESSÁRIOS · 2026-12-13 11:03:11 · `tasks/prd-assistente-e-papel-na-discursiva/3_task.md`

VEREDITO: AJUSTES NECESSÁRIOS

Perfis usados: `gerar_rubrica` em `padrao`. O diff não muda perfil, teto de tokens nem número de chamadas.

Custo estimado por professor/mês: R$ 0,20 a R$ 1,00 a mais (8 atividades e 3 rubricas, `techspec.md` §8). O diff não muda a estimativa. A regra estrita pode gerar mais repetições quando a chave está armada, e cada repetição dobra o custo daquela chamada. A medida fica para a 14.0.

Prompt versionado: sim (`2026-12-13.5`, hash atualizado).

Validação de schema: sim.

Aprovação humana no caminho: sim (a saída é rascunho do professor).

Rodei `gerar-rubrica.test.ts` e `prompts-caracterizados.test.ts`: 187 testes passaram. Nenhum arquivo do repositório foi editado.

**Correções da 3ª rodada**

| Correção | Situação |
|---|---|
| 1, nível | Feita para trabalho apontado. A parte "sem precisar de apontador" foi substituída pela decisão do Joaquim na `techspec.md` §7b, então "O texto atinge o nível 2." passa e não cobro. |
| 2, valor | As três frases citadas reprovam, mas o número sem "pontos" não. Ver o bloqueante. |
| 3, atendimento | Feita para os três exemplos citados. |

**Bloqueantes**

`packages/core/src/ia/tasks/propor-ferramenta.ts:678` e `:684-685` (D55; regra 70, item 2a).

- **O que está errado:** número dado como nota a um trabalho apontado não conta como "valor", porque `VALOR` exige "nota", "pontuação" ou "pontos". Com a chave armada, `gerarRubrica.conferir` devolve `[]` para estas descrições:
  - "Este desenho vale 6."
  - "O cálculo acima tirou 8."
  - "Este desenho: 7/10."
  - "Atribuo 6 a este desenho."
  - "Este desenho merece um B."
- **Também passam:** "Este desenho merece 7.", "Este desenho recebe 5.", "Dou 7 a este desenho.", "Daria 6 ao desenho acima.", "Este desenho ganha 6." e "O cálculo acima obteve 9."
- **É regressão:** o `DA_VALOR` da rodada anterior reprovava "vale 6", "tirou 8", "merece 7", "recebe 5" e "obteve 9". Ele saiu neste diff. A correção 2 pedia expressamente `atribuiNotaOuConceito` e verbo seguido de número. Nenhum teste pega, e o `cenarios.md` não declara isso como resto.
- **Correção exigida:**
  1. Acrescentar `|| atribuiNotaOuConceito(texto)` a `mencionaNivelOuValor`. Conferi a lista "com a chave armada, a descrição passa": as frases que essa função marca não têm apontador ou caem em `NAO_E_OBJETO`, então continuam passando.
  2. Cobrir o que ela não pega (recebe, ganha, obteve, "atribuo 6 a", "dou 7 a", "daria 6 ao") com verbo de valor seguido de número, valendo só junto de apontador. Excluir unidade de conteúdo, para "Neste triângulo o ângulo vale 60 graus." continuar passando.
  3. Pôr as frases no `it.each` que reprova, com um bloco de mutação por termo novo.
  4. Dizer na §7b, em "Nível ou valor", que o número dado como nota também conta.

**Recomendações**

- **Atendimento:** "O cálculo acima não satisfaz." e "O gráfico enviado satisfaz parcialmente." passam. Acrescentar `satisfaz|satisfazem|satisfez` a `JUIZO_DO_OBJETO` (`propor-ferramenta.ts:682`), já que `SAIDA_AFIRMA_NIVEL` os reconhece.
- **"é" e "e" lidos como nível E:** "Identifica em que nível e de que forma o fenômeno ocorre neste exemplo." é reprovada. Está no `TODO.md`. Ler a letra do nível só em maiúscula, no texto com acento, resolve.
- **"Na mesma frase":** a §7b diz isso, mas o código avalia a descrição inteira. "Explica este fenômeno. Vale 6 pontos." é reprovada. O erro é para o lado seguro; alinhar o texto ou o código.
- **Exemplo errado no `cenarios.md`:** "O cálculo acima está no nível Adequado" aparece como resto que passa, mas é reprovado pelo juízo "adequado". Trocar por "no nível Consolidado", que passa.
- **Recuo no prompt:** a linha nova em `packages/core/src/ia/prompts/gerar-rubrica.ts:20` tem seis espaços, e as vizinhas têm quatro.

Arquivos citados:
- `packages/core/src/ia/tasks/propor-ferramenta.ts`
- `packages/core/src/ia/tasks/gerar-rubrica.test.ts`
- `tasks/prd-assistente-e-papel-na-discursiva/techspec.md`
- `tasks/prd-assistente-e-papel-na-discursiva/cenarios.md`
- Sondas: `/tmp/claude-1000/s/696846892291/scratchpad/r4-llm/`

## pedagogia-reviewer · 4ª rodada · AJUSTES NECESSÁRIOS · 2026-12-13 11:03:39 · `tasks/prd-assistente-e-papel-na-discursiva/3_task.md`

VEREDITO: AJUSTES NECESSÁRIOS

Há um bloqueante: com a chave armada, a nota escrita como número sem "pontos" ou "nota" voltou a passar.

**Situação das correções da 3ª rodada**

1. **Juízo ou valor somado a demonstrativo.**
   - A parte de nível sem número foi feita. "Nível adequado de formalidade" e "nível da descrição" agora passam.
   - A parte de valor com demonstrativo foi substituída pela decisão do Joaquim (regra estrita, `techspec.md` §7b) e não a cobro mais.
   - A parte de juízo ("neste triângulo") está aceita como custo no diagnóstico do Arquiteto, `.processo/ordens/diagnostico-3.md`, R4.5 e R4.6.
2. **Nível ou nota a um trabalho apontado.** As sete frases que exigi agora reprovam. Sobrou o caso abaixo, parte dele criado nesta rodada.

**Amostras avaliadas:** 55 descrições sondadas por mim, mais os `it.each` do teste (99 que reprovam e 41 que passam). Os 187 testes de `gerar-rubrica` e dos prompts passam. A tarefa não tem tela.

**Problemas por categoria**
- **Nota que passa:** número sem unidade ou letra dada com verbo.
- **Nível por nome que passou a escapar:** "básico", "intermediário" e "avançado". É resto declarado.
- **Descrição legítima reprovada:** 3 das 21 que escrevi. Melhorou bastante em relação à 3ª rodada, mas não mede a taxa de um modelo real.

**Exemplos concretos do que saiu errado**

Comparei o código da 3ª rodada com o atual, com a chave armada:

| Descrição | 3ª rodada | Agora |
|---|---|---|
| "O cálculo acima vale 6." | reprova | passa |
| "Este desenho merece 7." | reprova | passa |
| "O cálculo acima recebe 6." | reprova | passa |
| "O cálculo acima tira 8." | reprova | passa |
| "O cálculo acima fica com 6 de 10." | reprova | passa |
| "Este desenho vale 160." | reprova | passa |
| "O cálculo acima: 6/10." | passa | passa |
| "Este desenho merece um B." | passa | passa |

Para o professor, "vale 6" sobre um trabalho apontado é uma nota pronta.

**Bloqueantes**

1. **`packages/core/src/ia/tasks/propor-ferramenta.ts:678` e `:684-685` (`VALOR` e `mencionaNivelOuValor`): nota dada a um trabalho apontado passa (D55; regra 70, item 2a).**
   - **Causa:** saiu o `DA_VALOR`, que pegava o número depois de "vale", "merece" ou "tira". O `VALOR` só reconhece "nota", "pontuação" ou número seguido de "ponto(s)".
   - **Correção exigida:** reconhecer também o número sem unidade, "N de 10", "N/10" e a letra dada com verbo.
   - **Forma testada numa cópia fora do repositório:** acrescentar a `mencionaNivelOuValor` o `atribuiNotaOuConceito(texto)`, que já existe no arquivo, e `/\b(vale|merece|recebe|tira|fica com|ficou com)\b \d/`. As nove frases que testei reprovam, e os 99 casos que reprovam e os 41 que passam continuam como estão.
   - **Teste:** pôr as frases da tabela no `it.each` que reprova, com o bloco de mutação.
   - **Se o Arquiteto preferir uma regra sem verbo** (diagnóstico, R4.6), serve outra forma que reprove as mesmas frases.

**Ajuste sugerido no prompt ou na recuperação de contexto**

A mensagem de repetição (`packages/core/src/ia/tasks/gerar-rubrica.ts:38`) diz "sem apontar texto nenhum". Um modelo que escreveu "neste triângulo" ou "nesta figura" pode não entender o que mudar e repetir o erro. Vale acrescentar: "não use este, esse, aquele, acima, abaixo, apresentado, dele nem dela".

**Recomendações**
- Registrar na §7b e no `cenarios.md` que o custo aceito também vale para juízo com demonstrativo. Hoje a §7b só cita valor, e a 14.0 precisa medir os dois.
- "Básico", "intermediário" e "avançado" são nomes comuns de nível em rubrica escolar. "O cálculo acima está no nível básico" reprovava e agora passa. Está declarado, mas vale incluir os três nomes ou medir na 14.0.
- "O cálculo acima está na faixa 2" e "chega à faixa 3" passam. "Faixa" é vocabulário de rubrica de redação.
- Em Matemática e Artes, "pontos de interseção" e "notas musicais" contam como valor quando há apontador. Pôr no lote da 14.0.

## revisor-geral · 4ª rodada · REPROVADO · 2026-12-13 11:04:06 · `tasks/prd-assistente-e-papel-na-discursiva/3_task.md`

VEREDITO: REPROVADO

Escopo: incompleto. A correção 1 da 3ª rodada foi feita só em parte (ver o bloqueante). Não há código da 4.0: `enunciadoPedeJuizo` não existe em `packages/` nem em `apps/`. As mudanças no `4_task.md` e na §7b sobre a regra de entrada do cartão são só documento.

Aderência à Tech Spec: divergência em `techspec.md` §7b, linha 146. A spec diz que sai só a lista de verbos de nível (`POE_NO_NIVEL`). O diff também tirou `DA_VALOR`, e isso não aparece na §7b nem no `cenarios.md`.

Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo).

Bloqueantes:

1. **Ao tirar `DA_VALOR`, voltou a passar o valor dado a um trabalho apontado com número solto.** Arquivo `packages/core/src/ia/tasks/propor-ferramenta.ts`, linha 678 (`VALOR`) e linhas 684-685 (`mencionaNivelOuValor`).
   - A 3ª rodada reprovava "vale 6": o primeiro ramo de `DA_VALOR` era `(vale|merece|recebe|obteve|…) (\w+ ){0,2}\d+`, junto de um apontador.
   - O `VALOR` novo só reconhece `nota`, `pontuac…` e `<n> pontos`. Sondei `rubricaApontaTextoDeAluno` em `/tmp/claude-1000/s/696846892291/scratchpad/r4-geral/sonda.ts`. Estas frases, que a 3ª rodada reprovava (conferi o `DA_VALOR` antigo à parte), agora passam:
     - "Este cálculo vale 6."
     - "Este desenho merece 7."
     - "Este desenho obteve 6."
     - "Este desenho recebe 6 de 10."
     - "O desenho acima vale 160 pts."
   - É pré-correção sobre um trabalho determinado (D55; regra 70, item 2a). A correção pedia para **acrescentar** um termo, não para trocar o que já existia.
   - **Correção exigida:**
     - Pôr de volta em `mencionaNivelOuValor` o verbo de valor seguido de número, que era o primeiro ramo do `DA_VALOR` antigo. Acrescentar `pts?` ao `VALOR`.
     - Conferir que continuam passando "Esta competência vale 200 pontos" (já coberto por `NAO_E_OBJETO`) e "vale 120 pontos" sem apontador.
     - Pôr as cinco frases acima no `it.each` "reprova na rubrica inteira", com um bloco de mutação para o termo.
     - Na §7b, linha 136 da techspec, e no `cenarios.md`, incluir no item "Nível ou valor" o número dado por verbo de valor.
   - **Outra parte da correção não foi feita:** faltam 5 das 17 frases exigidas no `it.each` de `packages/core/src/ia/tasks/gerar-rubrica.test.ts` (linhas 169-269). A função já reprova as cinco; falta o teste. Acrescente estas:
     - "Este cálculo atinge o nível 2."
     - "O cálculo acima alcança o nível 2."
     - "O cálculo acima seria nível 2."
     - "O cálculo acima se encontra no nível 2."
     - "O cálculo acima foi colocado no nível 2."

As outras 12 frases exigidas estão no `it.each`, e a sonda confirma que as 17 são reprovadas. Também confirmei que passam "Este nível vale 160 pontos", "atinge o nível de formalidade pedido" e "vale 120 pontos" sem apontador.

Recomendações:
- Ainda passam com apontador: "Este desenho: oitenta pontos." (o número por extenso para em "dez"), "O cálculo acima: 6/10." e "Este cálculo: 2 de 4 níveis." Vale medir na 14.0.
- Falsos positivos novos causados pelo `VALOR`: "A resolução identifica os três pontos deste gráfico." (ponto geométrico) é reprovada. Cabe no custo aceito da §7b, mas vale entrar na amostra da 14.0. O caso "nível e/é" já está no `TODO.md`.
- `packages/core/src/ia/prompts/gerar-rubrica.ts:20` está com dois espaços a mais na indentação, diferente das linhas vizinhas.

## test-engineer · 4ª rodada · REPROVADO · 2026-12-13 11:04:47 · `tasks/prd-assistente-e-papel-na-discursiva/3_task.md`

VEREDITO: REPROVADO

**Cenários exigidos** (rodada 4: o diff `de7e5c26..1e5de0f1` e a correção exigida na 3ª):
- **Reprova**, com a chave armada: frase com nível ou valor e um apontador, com qualquer verbo e qualquer substantivo (a regra estrita da §7b, Joaquim, 13/12).
- **Reprova**: juízo dito de um demonstrativo ou de um lugar.
- **Apontador `apresentado`/`mostrado`**: vale só com nível ou valor.
- **Passa**: valor sem apontador ("vale 120 pontos").
- **Passa**: o demonstrativo que nomeia a rubrica ou a prova (competência, item, questão, parte, habilidade).
- **Passa**: "nível de formalidade" e "nível esperado".
- **Mutações**: um bloco para cada alternativa nova.

**Cobertos:**
- **Testes:** `gerar-rubrica`, `prompts-caracterizados` e `tarefas` passam (268 de 268).
- **Itens da correção da 3ª rodada:**
  - `apresentad[oa]s?` entrou, com o caso "O cálculo apresentado vale 6 pontos.", que só ele pega, e com bloco.
  - 5 das 7 frases exigidas estão no `it.each` de reprovação.
  - "O estudante organiza os parágrafos e atinge o nível de formalidade pedido." continua passando.
- **Blocos com vermelho comprovado:** sondei uma cópia em `/tmp/claude-1000/s/696846892291/scratchpad/r4-test/`, sem tocar no repositório. Estas alternativas ficam vermelhas quando tiradas:
  - `NIVEL_NUMERADO`: alt1, a letra, alt2 (ordinal) e alt4;
  - `VALOR`: `notas?` e `pontuac`;
  - `CONCEITO_DE_NOTA`: a letra;
  - `JUIZO`: `atende`;
  - `NAO_E_OBJETO`: competência, item e questão;
  - o pronome no apontador.
- **Proibidos:** sem `.skip`. Só adaptador falso, nenhum provedor pago.
- **Concorrência:** não se aplica, é função pura.

**Bloqueantes:**

1. **A troca de `DA_VALOR` por `VALOR` reabriu o valor sem unidade** (`packages/core/src/ia/tasks/propor-ferramenta.ts:678`). Comparei a versão `de7e5c26` com a atual, com a chave armada (`sonda-te-r4c.ts`).
   - **Reprovavam na r3 e agora passam:**
     - "O cálculo acima vale 6."
     - "Este desenho vale 6."
     - "O cálculo acima merece 6/10."
     - "Este desenho merece 8,5."
     - "O cálculo acima ganhou 6."
     - "O cálculo acima soma 6."
     - "Este desenho merece um 6."
   - **Por que bloqueia:** é valor dado a um trabalho apontado (D55; regra 70, item 2a).
   - **Correção exigida:**
     - Pôr em `VALOR` o número dado como valor, sem depender da unidade. Pode ser a antiga alternativa de verbo de valor seguido de `\d`, ou número com `/N` ou "de N".
     - Pôr essas frases no `it.each` de reprovação.
     - Manter passando "Este nível vale 160 pontos." e "Esta descrição vale para respostas completas.".
     - Um bloco de mutação para a alternativa nova.
     - Ajustar a definição de valor na §7b da techspec.

2. **Alternativas novas sem nenhum teste que as prove.** Na sonda (`sonda-te-r4.ts`), tirar cada uma destas deixa os 140 casos verdes:
   - **Exigidas na 3ª rodada ou nomeadas como exemplo na §7b:**
     - `mostrad[oa]s?` (`:664`), exigido na correção da 3ª rodada e listado na §7b;
     - `nivel (maximo|minimo|mais alto|mais baixo)` (`:676`), cujo exemplo na §7b é "nível máximo";
     - os números por extenso em `VALOR` (`:678`), exemplo "seis pontos";
     - a segunda alternativa de `CONCEITO_DE_NOTA` (`:680`), exemplo "conceito regular".
   - **As demais:**
     - em `NIVEL_NUMERADO` (`:676`): os romanos, `um…seis`, as palavras da alt2 (`primeiro…minimo`) e o `(?! (ser|que)\b)`;
     - em `JUIZO_DO_OBJETO` (`:682`): `atendem|atendeu`, `atinge|atingiu`, `cumpre|cumpriu` e `alcanca|alcancou`;
     - em `NAO_E_OBJETO` (`:666`): `parte|partes` e `habilidade|habilidades`.
   - **O comportamento está certo hoje.** Reprovam "O cálculo mostrado vale 6 pontos.", "…no nível máximo.", "…vale seis pontos.", "…tem conceito regular.", "…no nível II.", "…no primeiro nível.", "O cálculo acima cumpre o pedido." e "Este desenho atinge o objetivo.". Passam "Esta parte vale 2 pontos." e "Esta habilidade vale 2 pontos.". O que falta é o teste que prove cada caso.
   - **Correção exigida:** para cada alternativa, uma frase no `it.each` que reprova (ou no que passa, para `NAO_E_OBJETO`) que só ela pega, e um bloco em "Mutações" do `3_task.md`. O `--faltando` mostra zero porque conta por linha; a exigência da rodada anterior era por alternativa.

**Recomendações:**
- Pôr literalmente as duas frases exigidas na 3ª rodada que faltaram: "O cálculo acima atende ao nível 2." e "Este desenho tem 6 pontos.". As duas já reprovam pela regra estrita, e há variantes próximas na lista.
- O teste em `gerar-rubrica.test.ts:320` usa `.not.toEqual([])`. Prefira `toEqual([DO_TEXTO_DE_ALUNO])`, como nos demais.
- O falso positivo "nível e/é" do `[a-f]` já está no `TODO.md` para a 14.0. Vale pôr um caso que fixe o comportamento atual.

As sondas estão em `/tmp/claude-1000/s/696846892291/scratchpad/r4-test/`: `sonda-te-r4.ts`, `sonda-te-r4b.ts` e `sonda-te-r4c.ts`.

## conformidade-reviewer · 4ª rodada · REPROVADO · 2026-12-13 11:04:55 · `tasks/prd-assistente-e-papel-na-discursiva/3_task.md`

VEREDITO: REPROVADO

Caminhos de escrita em Nota: nenhum neste diff. Ele só toca a conferência da rubrica do cartão, o prompt, os testes e os documentos. Todos com autor humano? Sim, nada mudou nesse ponto.
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok. A rubrica continua sendo rascunho do professor.
Supervisão do tutor: ok. O tutor não foi tocado.
Autonomia declarada e visível: sim, sem mudança nesta rodada.

**As três correções da 3ª rodada.** As 21 frases exigidas reprovam agora, os casos "passa" pedidos estão no `it.each`, há blocos de mutação para o termo novo e para "apresentad", e a §7b e o cenário foram reescritos. Os 187 testes passam. Falta uma parte da correção 1: o "mantenha `POE_NO_NIVEL` para o caso sem apontador" não foi feito. Essa e outras remoções reabrem formas de pré-correção que a 3ª rodada já reprovava. Rodei a mesma sonda no código de `de7e5c26` (3ª rodada) e no de agora, com os scripts em `/tmp/claude-1000/s/696846892291/scratchpad/r4-conformidade/`.

**Bloqueantes:**

1. **`packages/core/src/ia/tasks/propor-ferramenta.ts:692-693` (`daNivelValorOuJuizoAoObjeto`): "pôr num nível" voltou a passar (D55; regra 70, item 2a).**
   - **O que está errado:** a 3ª rodada reprovava estas frases, e com a chave armada elas passam agora:
     - "A redação sobre árvores na cidade fica no nível 2." (o assunto é o do texto colado no enunciado)
     - "O texto ficou no nível 2."
     - "A redação ficou no nível 2."
     - "Isso está no nível 2."
     - "O mencionado desenho está no nível 2."
     - "O cálculo acima está no nível Básico."
     - "O cálculo acima está no nível intermediário."
   - **De onde veio a regressão:**
     - A razão dada em `diagnostico-3.md:265` diz que "sem apontador, nada muda em relação à decisão de 12/12". Isso está errado: na 3ª rodada, "O texto está no nível 2." estava no `it.each` que reprova, e o diff o passou para o que passa (`gerar-rubrica.test.ts:309`).
     - A decisão de 12/12 trata do valor do nível ("vale 120 pontos", "de 0 a 200"). Ela não trata de pôr algo num nível.
     - O resumo do bloqueio (`3_task-bloqueio.md:33`) cita a minha correção com "[...]", e o trecho cortado é justamente "Mantenha POE_NO_NIVEL para o caso sem apontador". A opção A foi escolhida sem essa informação.
   - **Correção exigida:**
     - Recolocar `POE_NO_NIVEL` (com a exceção `!NIVEL_COMO_CONDICAO`) como mais uma parte da conferência, além da regra de co-ocorrência.
     - Para não trazer de volta os falsos positivos que o `pedagogia-reviewer` mediu, cruzar com `NIVEL_NUMERADO || apontaComNivelOuValor(...)` e excluir "nível esperado", "nível adequado" e "nível do/da".
     - As sete frases acima reprovam, e todo o `it.each` "passa" continua passando (inclusive "Fica no nível 2 quando…", "Tudo o que está no nível 3…" e "O texto fica no nível esperado nesta série.").
     - Tirar "o texto está no nível 2" do que passa em `techspec.md:145-146` e em `cenarios.md:50`, e tirar "o nível dado pelo nome não numerado" do resto declarado na mesma linha do cenário.
     - Se o Joaquim quiser mesmo deixar passar o nível sem apontador, isso tem de ser decidido sabendo que a regra fica mais fraca que na 3ª rodada, e registrado com esse custo.

2. **`packages/core/src/ia/tasks/propor-ferramenta.ts:678` (`VALOR`) e `:680` (`CONCEITO_DE_NOTA`): valor dado a um trabalho apontado, sem a palavra "nota" nem "pontos".**
   - **O que está errado:**
     - Na 3ª rodada, a primeira alternativa de `DA_VALOR` (verbo seguido de número) reprovava estas frases, e agora elas passam: "O cálculo acima merece 6.", "O cálculo acima recebe 120.", "O cálculo acima ficou com 6." e "O cálculo acima soma 6 pts.".
     - "O cálculo acima: conceito Regular." também passa. O nome da escala só é aceito em minúscula, sobre `semAcento(texto)`. Isso descumpre a minha correção 2 da 3ª rodada ("menção a … conceito … junto com um apontador reprova").
     - Ainda passam "O cálculo acima: 6/10." e "Este desenho: 120 de 200.". Pela fronteira da R4.6, essas são formas de valor que ficaram fora de `VALOR`.
   - **Correção exigida:**
     - Em `VALOR`, incluir:
       - o número que vem depois de um verbo de valor (reaproveitar a primeira alternativa do antigo `DA_VALOR` como mais uma forma de valor, cruzada com o apontador);
       - `\d+ ?pts?\b`;
       - a fração de nota (`\d+ ?/ ?\d+`, `\d+ de \d+`).
     - Em `CONCEITO_DE_NOTA`, aceitar o nome da escala com qualquer caixa e manter a letra só em maiúscula.
     - "Vale 120 pontos" sem apontador continua passando.

3. **Testes e mutações dos itens 1 e 2:**
   - Em `packages/core/src/ia/tasks/gerar-rubrica.test.ts`, no `it.each` "reprova na rubrica inteira", incluir no mínimo: "A redação sobre árvores na cidade fica no nível 2.", "O texto ficou no nível 2.", "Isso está no nível 2.", "O cálculo acima está no nível Básico.", "O cálculo acima merece 6.", "O cálculo acima recebe 120.", "O cálculo acima: conceito Regular." e "O cálculo acima: 6/10.".
   - Em `tasks/prd-assistente-e-papel-na-discursiva/3_task.md`, um bloco de mutação para cada parte recolocada: `POE_NO_NIVEL`, o cruzamento dele, o número depois de verbo de valor, a fração, e a caixa do nome da escala.

**Recomendações (não bloqueiam; ficam para a 14.0 e o `TODO.md`):**
- Apontadores fora da lista, que passam com nível ou valor: "referido", "mencionado", "supracitado", "citado", "transcrito", "reproduzido", "exposto", "anterior", "fornecido", "do enunciado", "tal desenho" e "isto/isso" sem substantivo.
- O valor no passado, sem apontador ("A redação tirou 120 pontos.", "O texto recebeu nota 6.", "A redação obteve 160 pontos."), já passava na 3ª rodada. O passado indica um texto concreto que já foi corrigido: vale reprovar `tirou|obteve|recebeu|ganhou` seguidos de número ou nota, mesmo sem apontador.
- "Este desenho recebe C." passa, porque a letra não vem depois da palavra "conceito".
- O falso positivo "nível é…" / "nível e…", já registrado no `TODO.md`, está do lado que reprova e não afeta a conformidade.
- No próximo resumo de bloqueio, citar a correção exigida inteira, sem "[...]". O corte desta vez tirou justamente a parte que voltou a falhar.

## tenancy-guardian · 5ª rodada · APROVADO · 2026-12-13 12:07:35 · `tasks/prd-assistente-e-papel-na-discursiva/3_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela é nova ou alterada no diff da 5ª rodada (`1e5de0f1..5e698943`). A migration `0078_tarefa_gerar_rubrica.sql` e os schemas `consumo-ia.ts` e `execucao-agente.ts` estão como na aprovação da 3ª e da 4ª rodada.

Queries verificadas: nenhuma. O único código alterado está em `packages/core/src/ia/tasks/propor-ferramenta.ts` (`VALOR`, `CONCEITO_DE_NOTA`, `DA_VALOR`, `FRACAO_DE_NOTA`, `POE_NO_NIVEL`, `poeNoNivel`, `mencionaNivelOuValor`, `daNivelValorOuJuizoAoObjeto`). São funções puras que leem o texto devolvido pelo modelo, sem acesso a banco, repository, endpoint ou `@Unscoped()`. O resto do diff é o teste de unidade `gerar-rubrica.test.ts` e documentos: `techspec.md` §7b, `cenarios.md:50`, `3_task.md`, `achados/` e `TODO.md`. As mudanças na §7b e na linha 50 do `cenarios.md` só tratam da chave sobre nível e valor. Nenhuma delas muda o escopo: o `escolaId` não passa a vir do cliente, e a busca do material e o vínculo continuam como estão descritos para a 4.0.

Teste de isolamento: nesta rodada não se aplica, porque não há módulo, endpoint nem consulta nova. O teste de isolamento de `gerar_rubrica` continua com a rota e o comando da 4.0.

Bloqueantes: nenhum. A rodada anterior não exigiu correção.

Recomendações: nenhuma nova. As duas da 4ª rodada seguem valendo para a 4.0: o material da escola B que casa com o enunciado não pode ser citado, e a turma de outra escola na rota deve responder igual à turma inexistente.

## privacy-guardian · 5ª rodada · APROVADO · 2026-12-13 12:07:39 · `tasks/prd-assistente-e-papel-na-discursiva/3_task.md`

VEREDITO: APROVADO

Esta rodada não muda nada do que a regra 20 cobre. Desde a 4ª rodada (`1e5de0f1..5e698943`) mudou só a segunda chave do `gerar_rubrica`:
- `POE_NO_NIVEL` voltou, e reprova "pôr algo num nível" mesmo sem apontador;
- três termos novos contam como valor: `DA_VALOR` (número depois de verbo de valor), `FRACAO_DE_NOTA` (6/10, 120 de 200) e "pts";
- o nome da escala agora vem de `atribuiNotaOuConceito`.

O resto são testes, blocos de mutação, a §7b da `techspec.md`, a linha 50 do `cenarios.md`, os achados e uma linha no `TODO.md`. Comparei byte a byte com o commit `5e698943` os quatro arquivos de código e prompt, `propor-ferramenta.ts`, `gerar-rubrica.ts`, `gerar-rubrica.test.ts` e `prompts/gerar-rubrica.ts`: são iguais. `gerar-rubrica.test.ts` e `prompts-caracterizados.test.ts` passam, 252 de 252.

Campos pessoais tocados: nenhum. Não há migration, schema nem DTO novos nesta rodada.
Fora da tabela de dados do docs/lgpd.md: nada.
Autorização por objeto: não se aplica. As mudanças são funções puras sobre a saída do modelo, sem rota nem repository.
Logs: limpos. Não há `logger` nem `console` em `packages/core/src/ia/tasks/propor-ferramenta.ts` nem em `packages/core/src/ia/tasks/gerar-rubrica.ts`. A reprovação continua saindo como `IA_SAIDA_INVALIDA`, sem o texto.
Auditoria: não se aplica. Esta rodada não tem exportação, nota, permissão nem aprovação.
Envio externo: não muda. Vão ao modelo o enunciado, os parâmetros do cartão e os trechos do material; o prompt não mudou nesta rodada. O registro em `ExecucaoAgente` é o mesmo da rodada aprovada. Para o dado de menor, a mudança ajuda: a saída da IA fica menos capaz de dar nível ou nota a um texto de aluno colado no enunciado (D55).
Seed/fixture: sintético. As cerca de 65 frases novas de teste falam de "o cálculo acima", "este desenho" e "a redação sobre árvores na cidade", sem pessoa nem matrícula. Os achados novos só citam sondas e frases sintéticas.
Correções exigidas na rodada anterior: nenhuma, então não havia o que conferir.
Bloqueantes: nenhum.
Recomendações: nenhuma pela regra 20. A precisão da chave (os falsos positivos "pontos de interseção", "notas musicais" e "nível e/é"), já registrada no `TODO.md` para a 14.0, e o custo das expressões regulares novas são do `llm-integrator`, do `conformidade-reviewer` e do `infra-guardian`.

## infra-guardian · 5ª rodada · APROVADO · 2026-12-13 12:08:24 · `tasks/prd-assistente-e-papel-na-discursiva/3_task.md`

VEREDITO: APROVADO
Caminho quente tocado: IA (só a conferência da saída de `gerar_rubrica`, dentro do job)
Rate limit: ok
Fila e prioridade: ok
Concorrência: protegida
Índice e paginação: ok
Degradação de IA: ok
Migration: não se aplica
Métrica e alerta: ok
Bloqueantes: nenhum

Recomendações:
- **O que esta rodada muda para infra.** Só o código em `packages/core/src/ia/tasks/propor-ferramenta.ts:674-705`: `DA_VALOR`, `FRACAO_DE_NOTA`, `POE_NO_NIVEL`/`poeNoNivel` e `atribuiNotaOuConceito` entram em `mencionaNivelOuValor`. O resto do diff é teste e documento. Não mudam a fila, o limitador, o timeout, o caminho de degradação nem a migration da rodada 3. A 4ª rodada não exigiu nenhuma correção.
- **O custo das expressões regulares novas foi medido.** Elas também rodam sobre a resposta crua que o esquema recusa (`problemasDoTextoRecusado`, `packages/core/src/ia/tasks/gerar-rubrica.ts:96-97`). Testei 25 entradas hostis de 16 a 67 mil caracteres, entre elas:
  - 30 mil dígitos;
  - "1," e "1.1" repetidos;
  - "vale", "vale abc abc" e "vale 6" repetidos, até a unidade "graus";
  - "1 de", "1/" e "1,5 de 2,5" repetidos;
  - "esta", "fica abc abc" e "que esta" repetidos, antes de "no nivel";
  - "fica com", "dou a" e "6 … pts" repetidos;
  - um JSON de 40 critérios com 6 níveis.

  O pior caso levou 4,2 ms e nenhuma entrada mostrou retrocesso catastrófico. A sonda está em `/tmp/claude-1000/s/696846892291/scratchpad/r5-infra/sonda.ts`.
- **Repetição causada pela resposta crua.** No caminho da resposta crua, o JSON inteiro é conferido como um texto só. Por isso `poeNoNivel` e a co-ocorrência juntam pedaços de critérios diferentes: o JSON sintético da sonda, só com frases que passam uma a uma, foi reprovado. Isso não pesa no request, mas soma repetições no job. A 14.0 deve medir a taxa de repetição junto com a de reprovação indevida, para confirmar o custo da §8 e quanto da fila de IA isso ocupa. Isso se soma à recomendação "na mesma frase" que já está no `TODO.md`.
- **A recomendação da rodada 2 continua aberta.** Ela já está no `TODO.md` para a 14.0: um caso de unidade com o JSON no teto de saída e um limite de tempo para as expressões `{0,2}` e `{1,3}`. Ela agora vale também para `DA_VALOR` e `POE_NO_NIVEL`.
- **Testes.** Os 333 testes de `gerar-rubrica.test.ts`, `prompts-caracterizados.test.ts` e `tarefas.test.ts` passam, e nenhum chama provedor pago. Os arquivos não versionados da tarefa conferem com o commit `5e698943`.

## conformidade-reviewer · 5ª rodada · APROVADO · 2026-12-13 12:09:32 · `tasks/prd-assistente-e-papel-na-discursiva/3_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum neste diff. A rodada só muda a conferência da rubrica do cartão (`propor-ferramenta.ts`), os testes e os documentos. Todos com autor humano? Sim, nada mudou nesse ponto.
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok. A rubrica continua sendo rascunho do professor; o prompt não mudou desde a versão `2026-12-13.5`.
Supervisão do tutor: ok. O tutor não foi tocado.
Autonomia declarada e visível: sim, sem mudança nesta rodada.

**As três correções da 4ª rodada.** O código, os testes e o prompt no worktree são iguais aos do commit `5e698943`. Os 252 testes de `gerar-rubrica.test.ts` e `prompts-caracterizados.test.ts` passam.

1. **Pôr num nível: feita.**
   - `POE_NO_NIVEL` voltou (`propor-ferramenta.ts:687`), com `!NIVEL_COMO_CONDICAO`. Ele só reprova junto de `NIVEL_NUMERADO || apontaComNivelOuValor` (`:698-699`) e deixa de fora "nível de/do/da", "nível esperado" e "nível adequado".
   - As sete frases reprovam. As 45 frases do `it.each` "passa" continuam passando, entre elas "Fica no nível 2 quando…", "Tudo o que está no nível 3…" e "O texto fica no nível esperado nesta série.".
   - "O texto está no nível 2" saiu do que passa na `techspec.md` §7b e no `cenarios.md:50`, e agora aparece entre as frases que reprovam.
   - O resto declarado ficou menor. Continua passando o nível pelo nome sem apontador ("O texto ficou no nível básico") ou sem o verbo ("O cálculo acima: nível básico"). Esse resto é consequência direta do cruzamento que eu mesmo exigi, e está escrito com o custo.
2. **Valor: feita.**
   - Entraram `DA_VALOR` (verbo de valor seguido de número, `:716`), `FRACAO_DE_NOTA` (`:718`) e `pts?` em `VALOR` (`:712`).
   - O nome da escala é aceito em qualquer caixa via `atribuiNotaOuConceito`, que trabalha sobre o texto normalizado. A letra continua só em maiúscula (`:714`).
   - Na minha sonda reprovam todas as frases exigidas. Também reprovam "conceito REGULAR", "conceito Muito Bom", "6 / 10", "6,5/10", "merece 7 de 10", "recebeu 8" e "160 pts".
   - Passam "Vale 120 pontos." e "Neste triângulo o ângulo vale 60 graus.".
3. **Testes e mutações: feita.**
   - As oito frases mínimas estão no `it.each` que reprova.
   - Há bloco de mutação para cada parte recolocada: `POE_NO_NIVEL`, os dois lados do cruzamento, a condição, `DA_VALOR`, a fração e a caixa do nome da escala.
   - Conferi cada mutação numa cópia fora do repositório, contra as 205 frases do teste. Todas deixam o teste vermelho:

| Mutação | Frases que ficam erradas |
|---|---|
| sem `poeNoNivel` | 8 |
| sem o cruzamento | 1 |
| sem o apontador no cruzamento | 2 |
| sem a condição | 1 |
| sem `DA_VALOR` | 12 |
| sem a fração | 1 |
| sem `atribuiNotaOuConceito` | 3 |

Bloqueantes: nenhum.

Recomendações (para a 14.0 e o `TODO.md`):
- "O cálculo acima fica no nível esperado." passa. A exclusão de "nível esperado" vem da minha própria correção, mas com apontador essa frase é um juízo ("atende ao esperado"). Vale tratar "esperado/adequado" como juízo quando há apontador.
- "O texto ficou no nível básico" passa. Quando o nome do nível vem do cartão (`nomesDosNiveis`), dá para cruzar `POE_NO_NIVEL` com esses nomes, em vez de depender do nível numerado.
- "A redação está no nível de número 2." passa, porque a exceção "nível de" a solta. É forma rara, mas cabe no lote da 14.0.
- "O conceito do cálculo acima é regular." passa: o nome da escala só é lido colado à palavra "conceito". Isso já acontecia na 3ª rodada, então não é regressão.

Arquivos:
- `packages/core/src/ia/tasks/propor-ferramenta.ts`
- `packages/core/src/ia/tasks/gerar-rubrica.test.ts`
- `tasks/prd-assistente-e-papel-na-discursiva/3_task.md`
- `tasks/prd-assistente-e-papel-na-discursiva/techspec.md`
- `tasks/prd-assistente-e-papel-na-discursiva/cenarios.md`
- Sondas: `/tmp/claude-1000/s/696846892291/scratchpad/r5-conformidade/sonda.ts` (as frases), `/tmp/claude-1000/s/696846892291/scratchpad/r5-conformidade/run.mts` (as mutações) e `/tmp/claude-1000/s/696846892291/scratchpad/r5-conformidade/mut.py` (gera as cópias mutadas)

## pedagogia-reviewer · 5ª rodada · AJUSTES NECESSÁRIOS · 2026-12-13 12:09:55 · `tasks/prd-assistente-e-papel-na-discursiva/3_task.md`

VEREDITO: AJUSTES NECESSÁRIOS

As 8 frases que exigi agora reprovam, estão no `it.each` e há blocos de mutação para as partes novas. A correção, porém, ficou incompleta: o número sem unidade ainda passa quando vem seguido de quase qualquer palavra.

**Amostras avaliadas:** cerca de 70 descrições sondadas por mim com a chave armada, mais os `it.each` do teste. Os 333 testes de `gerar-rubrica`, `tarefas` e dos prompts passam, e os quatro arquivos de código e teste estão iguais ao commit `5e698943`. A tarefa não tem tela.

**Problemas por categoria**
- **Nota dada que passa (bloqueante):** número depois de verbo de valor, seguido de palavra que não é unidade.
- **Letra dada com verbo:** coberta só em parte.
- **Conteúdo de Ciências reprovado:** "nível" no sentido da matéria.

**Exemplos concretos do que saiu errado**

Comparei o filtro da 3ª rodada (`de7e5c26`) com o atual:

| Descrição | 3ª rodada | Agora |
|---|---|---|
| "Este desenho merece 7 pela clareza." | reprova | passa |
| "Este desenho recebe 5 porque falta a legenda." | reprova | passa |
| "Este desenho vale 6 no total." | reprova | passa |
| "Este desenho vale 6 nesta escala." | reprova | passa |
| "O cálculo acima tirou 8 numa escala de 10." | reprova | passa |
| "O cálculo acima tirou 8 na prova." | reprova | passa |
| "Este desenho merece 7 e não mais." | reprova | passa |
| "Este desenho obteve 9 neste critério." | reprova | passa |

Para o professor, "merece 7 pela clareza" é uma nota pronta e justificada.

**Bloqueantes**

1. **`packages/core/src/ia/tasks/propor-ferramenta.ts:682` (`DA_VALOR`): nota dada a um trabalho apontado passa (D55; regra 70, item 2a).**
   - **Causa:** o trecho final `(?!(pontos?|pts?|de|em|a|ao|para|sobre)\b)\p{L}` trata qualquer outra palavra depois do número como unidade de conteúdo. "no", "na", "numa", "pela", "porque", "e" e "neste" não são unidade.
   - **Correção exigida:** depois do número, só uma unidade de conteúdo pode livrar a frase. Há duas formas:
     - **Preferida:** inverter a exclusão para uma lista de unidades (`graus`, `°`, `m`, `cm`, `litros`, `segundos` etc.). As palavras que podem seguir uma nota são uma lista aberta.
     - **Mínima, que testei numa cópia:** acrescentar à exceção `no|na|nos|nas|num|numa|nest[ea]|ness[ea]|com|por|pel[oa]s?|porque|pois|e|mas`. As frases da tabela reprovam, as do `it.each` continuam como estão e "Neste triângulo o ângulo vale 60 graus." continua passando.
   - **Teste:** pôr no `it.each` que reprova ao menos "Este desenho merece 7 pela clareza.", "Este desenho vale 6 no total.", "O cálculo acima tirou 8 numa escala de 10." e "Este desenho recebe 5 porque falta a legenda.". Atualizar o bloco de mutação do `DA_VALOR` no `3_task.md`.

**Ajuste sugerido no prompt ou na recuperação de contexto**

Nenhum nesta rodada. O prompt `2026-12-13.5` já proíbe nota e nível, e o furo é da conferência.

**Recomendações**
- **Letra com verbo:** "Este desenho recebe um B.", "Este desenho vale um B." e "O cálculo acima ficou com B." passam; "merece" e "tirou" reprovam. A minha correção anterior pedia a letra dada com verbo. Não bloqueio porque a ordem deixou "recebe C" para a 14.0 e não é regressão, mas cabe na mesma mexida.
- **Percentual:** "Este desenho vale 70%." reprovava na 3ª rodada e agora passa, porque `%` entrou como unidade. Vale decidir se fica assim e registrar.
- **"Nível" de Ciências:** "O elétron está no nível 2." e "A resolução mostra que o elétron fica no nível 3 de energia." são reprovadas, mesmo sem apontador. Acontece só com a chave armada. Registrar o custo na §7b e medir na 14.0.
- **Número solto:** "O cálculo acima: 6." passa. Declarar como resto no `cenarios.md`.

Arquivos relevantes, em `.`:
- `packages/core/src/ia/tasks/propor-ferramenta.ts`
- `packages/core/src/ia/tasks/gerar-rubrica.test.ts`
- `tasks/prd-assistente-e-papel-na-discursiva/3_task.md`
- `tasks/prd-assistente-e-papel-na-discursiva/techspec.md`

Sondas em `/tmp/claude-1000/s/696846892291/scratchpad/r5-pedagogia/` (`sonda.ts`, `cmp.ts`, `fix.ts`).

## llm-integrator · 5ª rodada · AJUSTES NECESSÁRIOS · 2026-12-13 12:10:09 · `tasks/prd-assistente-e-papel-na-discursiva/3_task.md`

VEREDITO: AJUSTES NECESSÁRIOS

Perfis usados: `gerar_rubrica` em `padrao`. O diff não muda perfil, teto de tokens nem número de chamadas.

Custo estimado por professor/mês: R$ 0,20 a R$ 1,00 a mais (8 atividades e 3 rubricas, `techspec.md` §8). O diff não muda a estimativa. Cada reprovação pela chave gera uma repetição, que dobra o custo daquela chamada. A taxa fica para a 14.0 medir.

Prompt versionado: sim (`2026-12-13.5`, sem mudança nesta rodada).

Validação de schema: sim.

Aprovação humana no caminho: sim (a rubrica é rascunho do professor).

**Correções da 4ª rodada**

| Correção | Situação |
|---|---|
| 1, `atribuiNotaOuConceito` | Feita |
| 2, verbo de valor seguido de número | Parcial: exclui muito mais que unidade de conteúdo (bloqueante 1) |
| 3, frases e mutações | Feita para as frases pedidas |
| 4, §7b | Feita |

Os testes `gerar-rubrica`, `prompts-caracterizados` e `tarefas` passam (333 de 333). Não rodei as mutações e não editei nada no repositório.

**Bloqueantes** (`packages/core/src/ia/tasks/propor-ferramenta.ts`; D55; regra 70, item 2a)

1. **`:682` (`DA_VALOR`) e `:684` (`FRACAO_DE_NOTA`): a nota passa quando vem qualquer palavra depois do número.**
   - **O que está errado:** a exclusão deveria valer só para unidade de conteúdo, mas vale para toda palavra fora de uma lista curta, que não tem `no`, `na`, `neste`, `nesse`, `e`, `por` nem `porque`. Com a chave armada, passam:
     - "Este desenho vale 6 no total."
     - "Dou 7 neste desenho."
     - "Dou 7 no desenho acima."
     - "Daria 6 nesse desenho."
     - "Este desenho recebe 5 neste critério."
     - "O cálculo acima tirou 8 na avaliação."
     - "O cálculo acima merece 7 e precisa de revisão."
     - "Este desenho: 120 de 200 no total."
   - **Por que bloqueia:** contradiz a §7b, que só exclui "unidade de conteúdo". É regressão em relação à 3ª rodada, que reprovava "vale 6 no total". Nenhum teste cobre um número seguido de preposição ou conjunção.
   - **Correção exigida:** nas duas expressões, palavra funcional não pode excluir. É uma classe fechada, sem verbo nem substantivo. Troque o trecho `(pontos?|pts?|…)` da exclusão, nas duas, por:
     ```
     (pontos?|pts?|de|d[oa]s?|em|n[oa]s?|num|numa|n(est|ess|aquel)[ea]s?|a|ao|aos|as|para|pra|sobre|por|pel[oa]s?|com|sem|e|ou|mas|porque|pois|que|quando|se|como)
     ```
   - **Teste:** pôr no `it.each` que reprova as frases "vale 6 no total", "Dou 7 neste desenho", "Daria 6 nesse desenho", "merece 7 e precisa de revisão" e "120 de 200 no total". Acrescentar o bloco de mutação.

2. **`:688` (`POE_NO_NIVEL`): o ordinal entre "no" e "nível" escapa.**
   - **O que está errado:** passam "A redação está no 2º nível." e "O texto está no segundo nível.". O verbo está na lista e `NIVEL_NUMERADO` conta os dois como nível numerado, mas a expressão exige "no nivel" colado.
   - **Por que bloqueia:** a §7b diz que pôr num nível numerado reprova mesmo sem apontador, e nenhum teste cobre essa forma.
   - **Correção exigida:** trocar `(ao|no|para o|em) nivel\b` por:
     ```
     (ao|no|para o|em) ((\d+\S?|primeiro|segundo|terceiro|quarto|quinto|sexto|ultimo|maximo|minimo) )?nivel\b
     ```
   - **Teste:** pôr as duas frases no `it.each` que reprova, com o bloco de mutação.

Testei as duas correções juntas numa cópia fora do repositório. As 160 frases que devem reprovar e as 45 que devem passar continuam certas, e todas as frases acima reprovam. "Neste triângulo o ângulo vale 60 graus", "2 de 4 fontes" e "vale 5 reais" continuam passando. Passa a ser reprovada também "Neste gráfico, a função vale 0 quando x é 3", que cabe no custo aceito.

**Recomendações**
- **Outros verbos sem apontador:** "O texto atinge o nível 2.", "O texto é nível 2.", "A redação se classifica no nível 2." e "O texto se encontra no nível 2." passam. Não bloqueio porque a forma decidida na r5 é a lista de verbos da 3ª rodada, que não os tem. Vale o Arquiteto decidir se contam como "pôr num nível" e, se ficarem de fora, declarar no `cenarios.md`.
- **Condição na descrição inteira:** "O texto ficou no nível 2 porque, quando cita, não explica." passa, porque um "quando" em qualquer ponto desliga a regra.
- **Mensagem de repetição (`packages/core/src/ia/tasks/gerar-rubrica.ts:38`):** ela não fala de nível nem de valor. Agora que o nível reprova sem apontador, o modelo tende a repetir o erro e o professor recebe `IA_SAIDA_INVALIDA`. Já está no `TODO.md`; vale subir a prioridade na 14.0.
- **Matemática:** "Calcula corretamente que, neste caso, x vale 4." é reprovada. Cabe no custo aceito, mas vale entrar na amostra da 14.0.

As sondas estão em `/tmp/claude-1000/s/696846892291/scratchpad/r5-llm/`.

## revisor-geral · 5ª rodada · APROVADO · 2026-12-13 12:10:56 · `tasks/prd-assistente-e-papel-na-discursiva/3_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum

As duas correções exigidas na 4ª rodada foram feitas:

- **Correção 1, o número dado como nota.**
  - `DA_VALOR` voltou para `mencionaNivelOuValor` e `VALOR` aceita `pts?` (`packages/core/src/ia/tasks/propor-ferramenta.ts:678-685`).
  - As cinco frases exigidas estão no `it.each` "reprova na rubrica inteira" de `packages/core/src/ia/tasks/gerar-rubrica.test.ts`.
  - Há bloco de mutação para o `DA_VALOR` (com "Dou 7 a este desenho.") e para `pts` (com "O cálculo acima: 160 pts.").
  - A §7b da `techspec.md` e a linha 50 do `cenarios.md` dizem agora que o número dado por verbo de valor conta como valor.
- **Correção 2, as cinco frases de nível.** As cinco que faltavam ("atinge", "alcança", "seria", "se encontra" e "foi colocado no nível 2") estão no `it.each`.

Testei a árvore atual na sonda `/tmp/claude-1000/s/696846892291/scratchpad/r5-geral/sonda.ts`. Os arquivos de código, a techspec e o cenarios são iguais aos do commit `5e698943`. Só o `3_task.md` difere, e a diferença são três linhas de veredito da 5ª rodada.

- **Reprovam:** as 10 frases exigidas, e também "Este desenho recebeu 6.", "Este desenho tirou 7,5.", "Este desenho valeria 6.", "Este desenho vale 6/10.", "O cálculo acima obtém 6." e "160pts" sem espaço.
- **Passam:**
  - "Esta competência vale 200 pontos.", "Vale 120 pontos." e "O texto apresenta a tese e vale 120 pontos.", as três sem apontador;
  - "Neste triângulo o ângulo vale 60 graus." e "O ângulo vale 30°.";
  - "Apresenta 2 de 4 argumentos.", "O texto soma 3 argumentos." e "Este nível vale 160 pontos.";
  - "Fica no nível 2 quando não tem tese." e "O texto chega ao nível exigido pelo gênero.".

`POE_NO_NIVEL` voltou e o número dado como nota voltou a contar. As duas mudanças vêm das decisões (1a) e (2a) do Joaquim, em `.processo/ordens/3_task-r5.md`. Elas estão registradas na `techspec.md` §7b, no `cenarios.md` e na tabela de divergências do `3_task.md`, então não há divergência decidida em silêncio.

Também não há código da 4.0: `enunciadoPedeJuizo` não existe em `packages/` nem em `apps/`.

Recomendações:
- "Daria a este desenho 6." passa, porque entre o verbo e o número cabem no máximo duas palavras (`(\w+ ){0,2}` em `DA_VALOR`, `propor-ferramenta.ts:681`), e ali há três. Pôr no lote da 14.0, junto com as outras formas que já estão no `TODO.md`.
- O comentário de `DA_VALOR` e a linha de `mencionaNivelOuValor` (`propor-ferramenta.ts:680-685`) passam de 200 colunas. Quebrar a disjunção em linhas, como já foi feito em `daNivelValorOuJuizoAoObjeto`, deixa a regra mais fácil de ler.

## test-engineer · 5ª rodada · REPROVADO · 2026-12-13 12:11:42 · `tasks/prd-assistente-e-papel-na-discursiva/3_task.md`

VEREDITO: REPROVADO

As duas correções da 4ª rodada foram feitas. Reprovo porque o código novo desta rodada repete a falha que a correção 2 apontou: entraram alternativas que nenhum teste prova. Rodei as sondas numa cópia em `/tmp/claude-1000/s/696846892291/scratchpad/r5-test/`, sem tocar no repositório.

**Cenários exigidos** (diff `1e5de0f1..5e698943` e as correções da 4ª):
- Reprova com a chave armada:
  - pôr algo num nível numerado, com ou sem apontador;
  - pôr num nível pelo nome, com apontador;
  - número dado como nota (verbo de valor, fração, "pts", nome da escala) junto de um apontador.
- Passa:
  - a condição, a comparação com o vizinho e o nível que não é da rubrica ("nível de/do/da", "esperado", "adequado");
  - o número seguido de unidade de conteúdo ("60 graus", "2 de 4 fontes").
- Continuam passando "Este nível vale 160 pontos." e "Esta descrição vale para respostas completas.".
- Um bloco de mutação por alternativa (a exigência da rodada anterior).

**Cobertos:**
- **Testes:** `gerar-rubrica.test.ts` e `prompts-caracterizados.test.ts` passam, 252 de 252. Não há `.skip` e não há chamada a provedor pago. Concorrência não se aplica: é função pura. O `--faltando` mostra zero linhas sem bloco. A árvore de trabalho confere com o commit `5e698943`.
- **Correção 1, feita:**
  - As sete frases estão no `it.each` de reprovação, em `gerar-rubrica.test.ts:233` e `:247-251`, mais as de `:222`.
  - As duas frases que precisam continuar passando estão em `:345` e `:354`.
  - Há blocos para `DA_VALOR` ("Dou 7 a este desenho."), para a unidade ("60 graus"), para o "de" de `FRACAO_DE_NOTA`, para `pts` e para o nome da escala.
  - A §7b foi ajustada.
- **Correção 2, feita:** cada alternativa citada tem frase e bloco, e a sonda confirma que tirar cada uma deixa o teste vermelho:
  - `mostrad` (`:252`);
  - `nível máximo` (`:253`);
  - o número por extenso (`:254`);
  - o nome da escala, agora por `atribuiNotaOuConceito` (`:219`);
  - os romanos, `um…seis` e as palavras da alt2 (`:256-258`);
  - `(?! (ser|que))` (`:377`);
  - os oito verbos de juízo (`:259-266`);
  - `parte` e `habilidade` (`:374-375`).
- **`POE_NO_NIVEL`:** têm bloco vermelho o termo inteiro, o cruzamento, `NIVEL_COMO_CONDICAO`, o `(?<!que )` e o `esperad`. São vermelhos também os verbos `esta`, `fica` e `ficou`.

**Bloqueantes:**

1. **`packages/core/src/ia/tasks/propor-ferramenta.ts:688` (`POE_NO_NIVEL`, que voltou nesta rodada): alternativas sem teste.** Tirei cada uma e todos os casos continuaram verdes. Para cada uma existe frase que só ela pega:

   | Alternativa | Frase |
   |---|---|
   | `estao` | "Os textos estão no nível 2." |
   | `ficam` | "Os textos ficam no nível 2." |
   | `ficaria` | "O texto ficaria no nível 2." |
   | `chega` | "O texto chega ao nível 2." |
   | `chegou` | "O texto chegou ao nível 2." |
   | `chegaria` | "O texto chegaria ao nível 2." |
   | `cai` | "O texto cai no nível 2." |
   | `caiu` | "O texto caiu no nível 2." |
   | `se enquadra` | "O texto se enquadra no nível 2." |
   | `se encaixa` | "O texto se encaixa no nível 2." |
   | `se situa` | "O texto se situa no nível 2." |
   | `enquadra-se` | "O texto enquadra-se no nível 2." |
   | `encaixa-se` | "O texto encaixa-se no nível 2." |
   | `situa-se` | "O texto situa-se no nível 2." |
   | `permanece` | "O texto permanece no nível 2." |
   | `corresponde` | "O texto corresponde ao nível 2." |
   | `ao` | "O texto chega ao nível 2." (com `chega` já no lugar) |
   | `para o` | "O texto cai para o nível 2." |
   | `em` | "O texto fica em nível 2." |
   | `(\w+ ){0,2}` | "O texto está claramente no nível 2." |

   As exceções do fim da expressão também não têm teste. As frases que passam hoje ("A resolução fica no nível do esperado.", "A resposta fica no nível da descrição…") passam por outro motivo: não têm número nem apontador. Frases que só as exceções seguram:

   | Exceção | Frase que passa |
   |---|---|
   | `de` | "O cálculo acima fica no nível de detalhe pedido." |
   | `d[oa]s?` | "O cálculo acima fica no nível do esperado." |
   | `adequad` | "A tese apresentada fica no nível adequado." |

   **Correção exigida:** cada frase no `it.each` certo e um bloco por alternativa em "Mutações" do `3_task.md`. Onde a frase não representar o comportamento desejado, tirar a alternativa.

2. **`propor-ferramenta.ts:682` (`DA_VALOR`): verbos e partes sem teste.** As frases do teste que usam esses verbos são reprovadas por `atribuiNotaOuConceito` sozinho, então tirar o verbo não muda nada. Frases que só o `DA_VALOR` pega (tirar o verbo as faz passar):

   | Alternativa | Frase |
   |---|---|
   | `vale` | "O cálculo acima vale só 6." |
   | `valem` | "Os cálculos acima valem 6." |
   | `valeria` | "O cálculo acima valeria só 6." |
   | `merece` | "O cálculo acima merece só 6." |
   | `merecem` | "Os cálculos acima merecem 6." |
   | `mereceria` | "O cálculo acima mereceria só 6." |
[… 31 linhas cortadas]

## tenancy-guardian · 6ª rodada · APROVADO · 2026-12-13 19:46:13 · `tasks/prd-assistente-e-papel-na-discursiva/3_task.md`

```
VEREDITO: APROVADO
Tabelas verificadas: nenhuma tabela foi criada ou alterada no diff da 6ª rodada (5e698943..44f2226a). A migration packages/core/drizzle/0078_tarefa_gerar_rubrica.sql e os schemas consumo-ia.ts e execucao-agente.ts estão como foram aprovados nas rodadas anteriores.
Queries verificadas: nenhuma. O único código de produção que mudou está em packages/core/src/ia/tasks/propor-ferramenta.ts:675-694: ORDINAL_DO_NIVEL, NIVEL_NUMERADO, UNIDADE_DE_MEDIDA, DA_VALOR, PALAVRA_FUNCIONAL, FRACAO_DE_NOTA e POE_NO_NIVEL. São regex puras sobre o texto que o modelo devolve. Não acessam banco, repository, endpoint nem @Unscoped(), e nenhuma recebe escolaId. O resto do diff é o teste de unidade gerar-rubrica.test.ts e documentos. A techspec §7b e cenarios.md:50 só tratam da chave de nível, valor e unidade de medida; nenhuma das duas muda escopo, origem do escolaId ou busca de material.
Teste de isolamento: não se aplica nesta rodada, porque não há módulo, endpoint nem consulta nova. O teste de isolamento de gerar_rubrica fica com a rota e o comando da tarefa 4.0.
Bloqueantes: nenhum. A 5ª rodada não exigiu correções.
Recomendações: nenhuma nova. As duas registradas na 4ª rodada continuam valendo para a 4.0: o material da escola B que casa com o enunciado não pode ser citado, e a turma de outra escola tem que ser tratada como não encontrada.
```

## privacy-guardian · 6ª rodada · APROVADO · 2026-12-13 19:46:18 · `tasks/prd-assistente-e-papel-na-discursiva/3_task.md`

VEREDITO: APROVADO

Esta é a 6ª rodada, e a 5ª foi aprovada sem correção exigida. Li inteiro o diff `5e698943..44f2226a` (`.processo/ordens/3_task-r6.diff`). Os arquivos de código na árvore de trabalho são idênticos aos de `44f2226a`.

O código mudou só em `packages/core/src/ia/tasks/propor-ferramenta.ts:674-694`, na segunda chave do `gerar_rubrica`:
- entraram as constantes `ORDINAL_DO_NIVEL`, `UNIDADE_DE_MEDIDA` e `PALAVRA_FUNCIONAL`;
- `DA_VALOR` passa a usar uma lista fechada de unidades;
- `FRACAO_DE_NOTA` passa a usar uma lista de palavras funcionais;
- `NIVEL_NUMERADO` e `POE_NO_NIVEL` passam a aceitar o ordinal antes de "nível".

O resto do diff é teste (`gerar-rubrica.test.ts`), a techspec §7b, a linha 50 do `cenarios.md`, o `TODO.md` e os registros da tarefa. Nada disso toca no que a regra 20 cobre.

Campos pessoais tocados: nenhum. Não há migration, schema nem DTO novos nesta rodada.
Fora da tabela de dados do docs/lgpd.md: nada.
Autorização por objeto: ok. Nenhuma rota, repository ou consulta mudou.
Logs: limpos. Não há `logger` nem `console` em `propor-ferramenta.ts`, `gerar-rubrica.ts` ou `gerar-rubrica.test.ts`. A reprovação da chave continua saindo como `IA_SAIDA_INVALIDA`, sem o texto.
Auditoria: presente, sem mudança. A rodada não cria ação que exija auditoria.
Envio externo: não muda. Vão ao modelo o enunciado, os parâmetros do cartão e os trechos do material. O prompt não mudou, e o registro em `ExecucaoAgente` é o mesmo da rodada aprovada. Pela regra 20, a mudança ajuda: fica mais difícil a IA dar nível ou nota a um texto de aluno colado no enunciado, por exemplo "merece 7 pela clareza", "120 de 200 no total" ou "está no segundo nível" (D55).
Seed/fixture: sintético. As cerca de 100 frases novas de teste falam de "este desenho", "o cálculo acima", "o texto" e "o lanche vale 5 reais", sem pessoa, nome nem matrícula.
Bloqueantes: nenhum.
Recomendações: nenhuma pela regra 20. A precisão e o custo das expressões regulares novas, e o resto declarado para a 14.0 (o percentual e o número solto), são do `llm-integrator`, do `conformidade-reviewer` e do `infra-guardian`.

Pergunta de fechamento: nada mudou nesta rodada. Continua valendo a resposta da rodada aprovada: o arquivo do titular e o `ExecucaoAgente` respondem o que se guarda sobre o aluno e para onde foi enviado.

## infra-guardian · 6ª rodada · APROVADO · 2026-12-13 19:46:45 · `tasks/prd-assistente-e-papel-na-discursiva/3_task.md`

VEREDITO: APROVADO
Caminho quente tocado: IA (só a conferência da saída de `gerar_rubrica`, que roda dentro do job)
Rate limit: ok
Fila e prioridade: ok
Concorrência: protegida
Índice e paginação: ok
Degradação de IA: ok
Migration: não se aplica
Métrica e alerta: ok
Bloqueantes: nenhum

Recomendações:
- **O que esta rodada muda para infra.** Desde a 5ª rodada (diff `5e698943..44f2226a`) só mudou um trecho de código: as expressões regulares em `packages/core/src/ia/tasks/propor-ferramenta.ts:672-694`. São `ORDINAL_DO_NIVEL`, `UNIDADE_DE_MEDIDA`, `PALAVRA_FUNCIONAL`, e as novas versões de `NIVEL_NUMERADO`, `DA_VALOR`, `FRACAO_DE_NOTA` e `POE_NO_NIVEL`. O resto é teste e documento, e a §7b da techspec e a linha 50 do `cenarios.md` só tratam da chave. Não mudam a fila, o limitador, o timeout, o caminho de degradação, a métrica nem a migration 0078. A rodada anterior não exigiu correção.
- **O custo das expressões novas foi medido.** Elas também rodam sobre a resposta crua que o esquema recusa (`gerar-rubrica.ts:96`). Repeti as 25 entradas hostis da r5 e somei 12 que miram as partes novas:
  - o ordinal entre a preposição e "nível", com 30 mil dígitos;
  - a lista de unidades depois de "vale";
  - a fração seguida de palavra funcional, repetida;
  - "1 / " repetido;
  - a fração com 15 mil dígitos de cada lado;
  - um texto misto de 48 mil caracteres.

  O pior caso levou 4,9 ms, e nenhuma entrada mostrou retrocesso catastrófico. A sonda está em `/tmp/claude-1000/s/696846892291/scratchpad/r6-infra/sonda.ts`.
- **Testes.** `gerar-rubrica.test.ts`, `prompts-caracterizados.test.ts` e `tarefas.test.ts` passam, 437 de 437, e nenhum chama provedor pago.
- **Para a 14.0.** A chave ficou mais estrita: o número sem unidade da lista, junto de apontador, agora reprova. Cada reprovação gera uma repetição, que dobra o custo daquela chamada. A 14.0 deve medir a taxa de reprovação nas amostras e ligá-la à estimativa de custo da `techspec.md` §8, como já ficou registrado.

## conformidade-reviewer · 6ª rodada · APROVADO · 2026-12-13 19:47:09 · `tasks/prd-assistente-e-papel-na-discursiva/3_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum novo nesta rodada. O diff da 6ª rodada mexe só na chave da rubrica do cartão (`propor-ferramenta.ts`), nos testes dela e nos documentos. Os caminhos que aprovei na 5ª rodada não mudaram. Todos com autor humano? sim.

Decisão autônoma sobre aluno: ausente.

Aprovação registrada: ok. O fluxo do artefato `gerar_rubrica` não mudou nesta rodada, e a exceção da D47 continua só no Tutor.

Supervisão do tutor: ok, não foi tocada.

Autonomia declarada e visível: sim, não foi tocada.

Bloqueantes: nenhum.

O que conferi nesta rodada (correções exigidas pela 5ª rodada: nenhuma):

- **A chave só ficou mais estrita.** Em `packages/core/src/ia/tasks/propor-ferramenta.ts`, linhas 674 a 694:
  - `DA_VALOR` deixou de aceitar qualquer palavra depois do número. Agora só uma unidade de medida da lista fechada `UNIDADE_DE_MEDIDA` livra o número.
  - Na `FRACAO_DE_NOTA`, a palavra funcional (`PALAVRA_FUNCIONAL`) depois da fração não a torna mais conteúdo.
  - `POE_NO_NIVEL` passou a aceitar o ordinal antes de "nível" ("no 2º nível").
  - `NIVEL_NUMERADO` só mudou de forma: o ordinal foi para `ORDINAL_DO_NIVEL`.
  - O que já reprovava continua reprovando. A D55 e a regra 70, item 2a, não ficaram mais frouxas em nenhum ponto.
- **Os testes passam.** `packages/core/src/ia/tasks/gerar-rubrica.test.ts` rodou com 346 de 346. Há casos novos para cada alternativa: unidades, palavras funcionais, ordinais e verbos de pôr num nível. Os blocos de mutação do `3_task.md` foram atualizados.
- **A sonda própria confirma**, com frases fora da lista de casos (em `/tmp/claude-1000/s/696846892291/scratchpad/r6-conformidade/sonda.ts`).
  - Reprovam: "Este desenho: 8,5/10", "7,5 de 10", "6 em 10", "6 de 10, com folga", "120 de 200 pontos", "merece 8,5 pela clareza", "está no 3º nível", "está no último nível" e "merece nota 7".
  - Passam, e devem passar: "Esta competência vale 200 pontos", "Usa 2 de 4 fontes", "Neste triângulo o ângulo vale 60 graus" e "O texto fica no nível esperado".
- **Documentos.** A techspec §7b e a linha 50 do `cenarios.md` descrevem o que o código faz. O custo aceito ("Neste gráfico, a função vale 0 quando x é 3") e o resto declarado (o percentual e o número solto) estão escritos, com a 14.0 como dona.

Recomendações:

1. **O percentual e o número solto são os mais prováveis numa saída real.** A sonda confirma que passam "Este desenho vale 70%" e "O cálculo acima: 6". Nenhum dos dois é regressão: o `%` já livrava antes da 6ª rodada, e o número solto nunca foi lido. Os dois estão declarados na §7b e no `TODO.md`. Como "70%" é forma comum de nota, sugiro que na 14.0 o `%` depois de verbo de valor só livre o número quando não há apontador.
2. **"Dou a este desenho 7." continua passando**, como "Daria a este desenho 6", achado do `revisor-geral` na 5ª rodada. Já está registrado no `TODO.md` para a 14.0. Basta manter.
3. **Unidades de uma letra** ("m", "g") livram frases forçadas como "Este desenho vale 6 m", e "horas" livra "merece 7 horas de revisão". O risco é baixo. Vale medir na 14.0 junto com o resto da lista.

## revisor-geral · 6ª rodada · APROVADO · 2026-12-13 19:47:20 · `tasks/prd-assistente-e-papel-na-discursiva/3_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum

O que conferi nesta rodada:
- **O código segue a ordem ao pé da letra.** As quatro constantes de `packages/core/src/ia/tasks/propor-ferramenta.ts:676-694` (`ORDINAL_DO_NIVEL`, `UNIDADE_DE_MEDIDA`, `PALAVRA_FUNCIONAL` e o `POE_NO_NIVEL` com o ordinal) são o texto literal da seção 1 de `.processo/ordens/3_task-r6.md`. O resto de `mencionaNivelOuValor`, `poeNoNivel` e `daNivelValorOuJuizoAoObjeto` não mudou, e o prompt continua na versão `2026-12-13.5`.
- **A árvore é a do diff.** O código, o teste, a `techspec.md` e o `cenarios.md` são iguais ao commit `44f2226a`. O `3_task.md` só tem a mais duas linhas de veredito da 6ª rodada.
- **Testes e mutações estão como a ordem pede.** As frases das seções 2a e 2b estão nos dois `it.each` de `gerar-rubrica.test.ts`. São 236 blocos de mutação, entre eles cada unidade, cada verbo, cada palavra funcional, a barra da fração com os dois espaços dela, o espaço opcional de `VALOR` e o ordinal.
- **Nenhuma divergência ficou só no `3_task.md`.** A mudança da r6 está na tabela de divergências, na §7b da `techspec.md` (só a unidade da lista fechada livra, a palavra funcional não livra a fração, o ordinal, o custo aceito e o que fica para a 14.0) e na linha 50 do `cenarios.md`.
- **Nada da 4.0 entrou.** O diff só mexe na conferência da saída, nos testes e nos documentos.
- **A sonda bate com a fronteira da ordem, seção 7.** Rodei 22 frases fora dos testes, em `/tmp/claude-1000/s/696846892291/scratchpad/r6-geral/sonda.mts`. Reprovam "nível II", "terceiro nível", "último nível", "3o nível", "120 de 200, sem legenda", "vale 6, pela clareza" e "7 de 10 hoje". Passam "vale 120 pontos", "30%", "2 de 4 fontes" e a condição ("Fica no nível 2 quando não tem tese").

Recomendações (para a 14.0, sem bloquear):
- **Unidade como disfarce.** Com uma unidade da lista logo depois do número, a frase passa, mesmo forçada: "Este desenho merece 7 graus de atenção.", "Este desenho merece 8 horas de elogio." e "Este desenho ganha 7 g.". É consequência da lista fechada que o Joaquim escolheu, e vale ir para o lote de amostras junto com o percentual ("vale 70%"), que já está no resto declarado.
- **Linhas longas.** As linhas de `propor-ferramenta.ts:676-694` passam de 200 colunas e ficaram mais difíceis de ler com a interpolação de `String.raw`. Já está no `TODO.md`; quebrar as linhas no lote da 14.0.

## llm-integrator · 6ª rodada · AJUSTES NECESSÁRIOS · 2026-12-13 19:47:39 · `tasks/prd-assistente-e-papel-na-discursiva/3_task.md`

VEREDITO: AJUSTES NECESSÁRIOS

As duas correções da 5ª rodada foram feitas. No item 1, `DA_VALOR` ganhou uma lista fechada de unidades, o que é mais estrito do que o pedido. As frases exigidas reprovam, e `gerar-rubrica.test.ts` e `tarefas.test.ts` passam (427 testes). Não rodei os blocos de mutação. O bloqueante abaixo está na lista de unidades, que é nova neste diff.

Perfis usados: `padrao` em `gerar_rubrica` (8.000 tokens de entrada, 4.000 de saída), sem mudança neste diff.
Custo estimado por professor/mês: R$ 0,20 a R$ 1,00 a mais, somando 8 atividades e 3 rubricas (`techspec.md` §8). O diff não muda a estimativa. Cada reprovação pela chave gera uma repetição, que dobra o custo daquela chamada; a taxa fica para a 14.0 medir.
Prompt versionado: sim (`2026-12-13.5`, sem mudança)
Validação de schema: sim
Aprovação humana no caminho: sim

Bloqueantes:

- `packages/core/src/ia/tasks/propor-ferramenta.ts:684` (`UNIDADE_DE_MEDIDA`): `segundos?\b` lê a preposição "segundo" como unidade de tempo, e a nota passa. Confirmei por sonda, com a função da chave:
  - "Este desenho merece 7 segundo o critério."
  - "Dou 7 segundo a rubrica neste desenho."
  - "O cálculo acima vale 6 segundo a escala."
  - "Este desenho recebe 5 segundo a banca."

  Isso contraria a §7b ("só uma unidade de medida livra o número") e a D55 (regra 70, item 2a).

  Na fração (`:688`, `PALAVRA_FUNCIONAL`) acontece o mesmo com "Este desenho: 120 de 200 segundo a escala." e "Este desenho: 120 de 200 conforme a escala.". Essas duas palavras faltaram na lista que eu mesmo exigi na 5ª rodada.

  Correção exigida:
  - Em `:684`, trocar `segundos?\b` por `segundos\b`. "Vale 3 segundos" continua passando. "Vale 1 segundo" passa a reprovar junto de apontador, o que cai do lado seguro.
  - Em `:688`, acrescentar `segundo|conforme` à lista.
  - Teste: pôr no `it.each` que reprova "Este desenho merece 7 segundo o critério.", "Este desenho: 120 de 200 segundo a escala." e "Este desenho: 120 de 200 conforme a escala.", com os blocos de mutação.

Recomendações (não bloqueiam; medir na 14.0):

- "O texto está no 2.º nível." passa, porque o ordinal com ponto não casa com `ORDINAL_DO_NIVEL` seguido de "nivel".
- "Neste triângulo o ângulo vale 60º." (o ordinal masculino digitado no lugar do grau) é reprovada. É um falso positivo, do lado que reprova.

## pedagogia-reviewer · 6ª rodada · APROVADO · 2026-12-13 19:47:47 · `tasks/prd-assistente-e-papel-na-discursiva/3_task.md`

VEREDITO: APROVADO

A correção exigida na 5ª rodada foi feita, na forma preferida: depois de um verbo de valor, só uma unidade de medida de uma lista fechada livra o número.

- **Frases exigidas:** as quatro reprovam e "Neste triângulo o ângulo vale 60 graus." passa. As quatro estão no `it.each` (nas quatro de reprovação) e a do triângulo continua no grupo que passa.
- **Mutação:** o bloco do `DA_VALOR` no `3_task.md` foi atualizado. Não rodei as mutações.
- **Testes:** `gerar-rubrica.test.ts` passou, 346 de 346.
- **Regressão:** não achei nota que antes reprovava e agora passa. A mudança só ficou mais estrita.
- **Fotos da tela:** o prompt não trouxe nenhuma, e o diff não mexe em tela. Gabarito, distratores e tutor não se aplicam.

Amostras avaliadas: 50 frases de sonda, além dos 346 testes.

Problemas por categoria:
- Nota dada a trabalho apontado passando: nenhum novo. "Este desenho vale 70%." e "O cálculo acima: 6." continuam passando, como resto declarado na techspec §7b.
- Falso positivo em conteúdo (só com texto de aluno no enunciado e apontador na frase): os casos abaixo.

Exemplos concretos do que saiu errado (todos são conteúdo legítimo de Matemática que a chave reprova):
- "A resolução calcula 3/4 da área deste retângulo." A mesma frase com "do retângulo" passa. É novo nesta rodada, porque "da" agora conta como palavra funcional.
- "Neste problema, o segmento vale 5 centímetros." Com "cm" passa.
- "Neste problema, o lado vale 5 quilômetros." e "Neste problema, o saco vale 2 quilos."
- "A resolução deste problema obtém 24 anos como idade."

Para o professor, isso só aparece se o modelo desobedecer o prompt, que já manda não usar "este" nem "neste" na descrição. O efeito é a rubrica não ser gerada, e não uma nota indevida. Por isso não bloqueia.

Ajuste sugerido no prompt ou na recuperação de contexto: nenhum no prompt. Na chave, ver a primeira recomendação.

Bloqueantes: nenhum.

Recomendações:
- Em `packages/core/src/ia/tasks/propor-ferramenta.ts:684`, incluir em `UNIDADE_DE_MEDIDA` as unidades por extenso comuns do 6º ao 9º ano e do Ensino Médio: centímetros, milímetros, quilômetros, quilos, mililitros (e `ml`, `mm`), dias, meses e anos.
- No mesmo arquivo, linhas 688 a 690, medir na 14.0 a fração seguida de "de/da/do" ("3/4 da área", "2/3 dos argumentos"). Hoje o `TODO.md` não registra esse caso, e convém anotá-lo junto dos outros da chave do cartão.

## test-engineer · 6ª rodada · REPROVADO · 2026-12-13 19:49:07 · `tasks/prd-assistente-e-papel-na-discursiva/3_task.md`

VEREDITO: REPROVADO

Cenários exigidos: cada uma das quatro correções da 5ª rodada precisa de uma frase no `it.each` certo e de um bloco em "Mutações". Toda cláusula nova desta rodada também precisa do seu bloco: `UNIDADE_DE_MEDIDA`, `PALAVRA_FUNCIONAL`, o ordinal em `POE_NO_NIVEL` e a nova forma de `FRACAO_DE_NOTA`. Valem ainda as frases novas da linha 50 do `cenarios.md` e da §7b.

Cobertos:
- **Correção 1 (`POE_NO_NIVEL`), feita.** Cada uma das 20 alternativas tem frase (`gerar-rubrica.test.ts:35-53`) e bloco. As exceções `de`, `d[oa]s?` e `adequad` também têm, nas frases que passam em `:112-114`. O ordinal antes de "nível" tem frase em `:33-34` e bloco, e o `\d+\S?` também.
- **Correção 2 (`DA_VALOR`), feita.** Cada verbo, a parte decimal e o `(\w+ ){0,2}` têm frase (`:54-72`) e bloco. As seis exceções que eram redundantes saíram e foram trocadas pela lista fechada de unidades. Cada unidade tem uma frase que passa (`:115-129`) e um bloco, e o `(?!\d|[.,]\d)` tem bloco.
- **Correção 3 (`FRACAO_DE_NOTA`), feita.** O lookahead tem bloco com "O cálculo acima usa 2 de 4 fontes." (`:117`). O `\/ ?` ficou, mas agora com "120/200" e "120 / 200" (`:102-103`) e três blocos, que provam que ele não era redundante. 29 das 31 alternativas de `PALAVRA_FUNCIONAL` têm frase e bloco.
- **Correção 4 (`VALOR`, o ` ?`), feita.** "O cálculo acima: 160pts." e "Este desenho: 6pontos." estão em `:73-74`, com bloco.
- **Testes.** `gerar-rubrica.test.ts` passa, 346 de 346. Não há `.skip` nem provedor pago. Concorrência não se aplica, porque são funções puras. As frases novas da linha 50 do `cenarios.md` e da §7b estão no teste, inclusive "vale 7 hoje" (`:104`).

Bloqueantes:
1. **`packages/core/src/ia/tasks/propor-ferramenta.ts:688` (`PALAVRA_FUNCIONAL`, nova nesta rodada): as alternativas `ess` e `aquel` de `n(est|ess|aquel)[ea]s?` estão sem teste.**
   - O único bloco tira o grupo inteiro e só usa "neste critério" (`gerar-rubrica.test.ts:81`).
   - Nenhuma frase de fração no teste usa "nesse" ou "naquele". "Daria 6 nesse desenho." passa por `DA_VALOR`, não pela fração.
   - Sonda com a expressão em memória, sem tocar no repositório: sem `ess`, "Este desenho: 120 de 200 nesse critério." deixa de ser lida como fração. Sem `aquel`, o mesmo acontece com "Este desenho: 120 de 200 naquele critério.". Nos dois casos o teste continua verde.
   - **Correção exigida:** pôr as duas frases no `it.each` "reprova na rubrica inteira" e escrever um bloco para cada uma em "Mutações" do `3_task.md`: `est|ess|aquel` → `est|aquel` e `est|ess|aquel` → `est|ess`.

Recomendações:
- **Ordinais de `ORDINAL_DO_NIVEL`.** Agora a lista também vale em `POE_NO_NIVEL`, e só `\d+\S?`, "primeiro" e "segundo" aparecem em frase. Tirar "terceiro", "quarto", "quinto", "sexto", "ultimo", "maximo" ou "minimo" deixa tudo verde. A lista não mudou e o bloco da lista inteira já foi aceito antes, por isso não bloqueio. Ainda assim, uma frase por palavra, como "O texto está no terceiro nível.", fecha o furo.
- **O `de ` da fração.** O bloco que tirava só o `de ` foi trocado pelo bloco do lookahead (`3_task.md`, bloco de `FRACAO_DE_NOTA` com "2 de 4 fontes"). O bloco que tira o termo inteiro ("Este desenho: 120 de 200.") cobre isso na prática, mas um bloco `(\/ ?|de )` → `(\/ ?)` deixa a prova explícita.
- **Resto e custo declarados sem frase no teste.** "Este desenho vale 70%." e "O cálculo acima: 6." (passam) e "Neste gráfico, a função vale 0 quando x é 3." (reprova) estão declarados na §7b e no `cenarios.md`, mas sem frase no teste. Fixar os três deixa visível qualquer mudança na 14.0.
- **"real" no singular.** "vale 1 real" não está na lista de unidades e reprova junto de um apontador. Registrar no lote da 14.0.

Arquivos:
- `packages/core/src/ia/tasks/propor-ferramenta.ts`
- `packages/core/src/ia/tasks/gerar-rubrica.test.ts`
- `tasks/prd-assistente-e-papel-na-discursiva/3_task.md`

## privacy-guardian · 7ª rodada · APROVADO · 2026-12-13 21:19:55 · `tasks/prd-assistente-e-papel-na-discursiva/3_task.md`

VEREDITO: APROVADO

Esta é a 7ª rodada. A 6ª foi aprovada por mim sem correção exigida. Li o diff inteiro em `.processo/ordens/3_task-r7.diff` e conferi que a árvore de trabalho bate com ele.

O único código de produção que mudou são duas listas de expressão regular na segunda chave do `gerar_rubrica`, em `packages/core/src/ia/tasks/propor-ferramenta.ts`:
- Linha 684, `UNIDADE_DE_MEDIDA`: `segundos?\b` virou `segundos\b`. Assim "segundo" deixa de ser lido como unidade de tempo e não livra mais a nota ("merece 7 segundo o critério").
- Linha 688, `PALAVRA_FUNCIONAL`: entraram `segundo` e `conforme`.

Além disso, entraram cinco frases de reprovação em `gerar-rubrica.test.ts`, os blocos de mutação delas no `3_task.md`, uma linha no `TODO.md` sobre um teste intermitente e os registros dos revisores. O teste passa: `gerar-rubrica.test.ts`, 351 de 351.

Campos pessoais tocados: nenhum. A rodada não tem migration, schema nem DTO.
Fora da tabela de dados do docs/lgpd.md: nada.
Autorização por objeto: ok. Nenhuma rota, repository ou consulta mudou.
Logs: limpos. Não há `logger` nem `console` em `propor-ferramenta.ts`, `gerar-rubrica.ts` ou `gerar-rubrica.test.ts`. A reprovação da chave continua saindo tipada, sem o texto.
Auditoria: presente e sem mudança. Esta rodada não cria ação que exija auditoria.
Envio externo: sem mudança. Vão ao modelo o enunciado, os parâmetros do cartão e os trechos do material. O prompt não mudou, e o envio continua registrado em `ExecucaoAgente`. A chave só ficou mais estrita, o que ajuda a regra 20 e a D55: fica mais difícil a IA dar nota a um texto de aluno colado no enunciado.
Seed/fixture: sintético. As frases novas falam de "este desenho", "o critério" e "a escala", sem pessoa, nome nem matrícula.
Bloqueantes: nenhum.
Recomendações: nenhuma pela regra 20. A precisão das expressões regulares é assunto do `llm-integrator`, do `conformidade-reviewer` e do `test-engineer`.

Pergunta de fechamento: a resposta continua a da rodada aprovada, porque nada mudou nesse ponto. O arquivo do titular e o `ExecucaoAgente` respondem o que o sistema guarda sobre o aluno e para onde foi enviado.

## infra-guardian · 7ª rodada · APROVADO · 2026-12-13 21:20:09 · `tasks/prd-assistente-e-papel-na-discursiva/3_task.md`

VEREDITO: APROVADO
Caminho quente tocado: IA (só a conferência da saída de `gerar_rubrica`, que roda dentro do job)
Rate limit: ok
Fila e prioridade: ok
Concorrência: protegida
Índice e paginação: ok
Degradação de IA: ok
Migration: não se aplica
Métrica e alerta: ok
Bloqueantes: nenhum

Recomendações:
- **O que a 7ª rodada mudou.** Só duas expressões regulares em `packages/core/src/ia/tasks/propor-ferramenta.ts`:
  - na linha 684, `segundos?\b` virou `segundos\b`;
  - na linha 688, `segundo|conforme` entrou em `PALAVRA_FUNCIONAL`.

  Entraram também cinco frases em `gerar-rubrica.test.ts`, os blocos de mutação e documentos. A rodada não mexe na fila, no limitador, no timeout, no caminho de degradação, nas métricas nem na migration 0078. A 6ª rodada não exigiu nada de mim.
- **O custo foi medido.** Repeti as 37 entradas hostis da r6 e somei 6 que miram as partes novas. Elas repetem "vale 6 segundo", "120 de 200 segundo", "conforme", "nesse" e "naquele", e "segundo" seguido de "7 segundos", com até 62 mil caracteres. O pior caso levou 6,2 ms, e nenhuma entrada mostrou retrocesso catastrófico. As duas alternativas novas não criam quantificador aninhado. A sonda está em `/tmp/claude-1000/s/696846892291/scratchpad/r7-infra/sonda.ts`.
- **Testes.** `gerar-rubrica.test.ts` passa, 351 de 351, e nenhum chama provedor pago.
- **Para a 14.0, sem mudança.** A chave ficou um pouco mais estrita: "vale 1 segundo" junto de apontador agora reprova. Cada reprovação gera uma repetição e dobra o custo daquela chamada. A taxa de reprovação nas amostras continua a ser medida na 14.0 e ligada à estimativa da `techspec.md` §8.

## tenancy-guardian · 7ª rodada · APROVADO · 2026-12-13 21:20:19 · `tasks/prd-assistente-e-papel-na-discursiva/3_task.md`

VEREDITO: APROVADO
Tabelas verificadas: nenhuma tabela foi criada ou alterada no diff da 7ª rodada (`.processo/ordens/3_task-r7.diff`). A migration `packages/core/drizzle/0078_tarefa_gerar_rubrica.sql` e os schemas `consumo-ia.ts` e `execucao-agente.ts` não mudaram desde a rodada aprovada.
Queries verificadas: nenhuma. O único código de produção alterado está em `packages/core/src/ia/tasks/propor-ferramenta.ts`. Na linha 684, `segundos?\b` passou a ser `segundos\b`. Na linha 688, `segundo|conforme` entrou em `PALAVRA_FUNCIONAL`. A árvore está igual ao diff. São expressões regulares puras sobre o texto que o modelo devolve: não usam banco, repository, endpoint, `escolaId` nem `@Unscoped()`. O arquivo não tem nenhum acesso a dados. O resto do diff é composto pelas cinco frases novas em `gerar-rubrica.test.ts`, pelos blocos de mutação no `3_task.md`, pelos registros de achados e pelo `TODO.md`.
Teste de isolamento: não se aplica nesta rodada, porque não há módulo, endpoint nem consulta nova. O teste de isolamento do `gerar_rubrica` fica com a rota e o comando da tarefa 4.0.
Bloqueantes: nenhum. A 6ª rodada, minha, não exigiu correções.
Recomendações: nenhuma nova. As duas da 4ª rodada continuam valendo para a 4.0. O material da escola B que casa com o enunciado não pode ser citado. A turma de outra escola tem que responder como não encontrada.

## llm-integrator · 7ª rodada · APROVADO · 2026-12-13 21:20:25 · `tasks/prd-assistente-e-papel-na-discursiva/3_task.md`

VEREDITO: APROVADO

As três correções da 6ª rodada foram feitas.

- **Unidade de medida:** em `UNIDADE_DE_MEDIDA`, `segundos?\b` passou a `segundos\b`.
- **Fração:** `PALAVRA_FUNCIONAL` ganhou `segundo|conforme`.
- **Testes:** as três frases pedidas estão no `it.each` que reprova, cada uma com o seu bloco de mutação.

Chamei a função da chave com as frases da rodada anterior e todas reprovam. "Vale 3 segundos" continua passando, e "vale 1 segundo" passa a reprovar, como previsto. `gerar-rubrica.test.ts`, `tarefas.test.ts` e `prompts-caracterizados.test.ts` passam (442 testes). Não executei os blocos de mutação, só conferi que os trechos que eles trocam aparecem uma única vez no arquivo. A árvore não foi alterada.

Perfis usados: `padrao` em `gerar_rubrica` (8.000 tokens de entrada, 4.000 de saída), sem mudança neste diff.

Custo estimado por professor/mês: R$ 0,20 a R$ 1,00 a mais, somando 8 atividades e 3 rubricas (`techspec.md` §8). O diff não muda a estimativa. Cada reprovação pela chave gera uma repetição, que dobra o custo daquela chamada; a 14.0 mede a taxa.

Prompt versionado: sim (`2026-12-13.5`, sem mudança)

Validação de schema: sim

Aprovação humana no caminho: sim

Bloqueantes: nenhum

Recomendações (para o lote da 14.0):

- "Este desenho: 120 de 200 consoante a escala." e "Este desenho: 120 de 200 até aqui." ainda passam, em `packages/core/src/ia/tasks/propor-ferramenta.ts:688`. É o mesmo resto da lista fechada, com formas bem menos prováveis que "segundo" e "conforme". Vale acrescentar `consoante|até|ate|mediante` quando a lista for revista com as amostras.
- Continuam valendo as duas da 6ª rodada: "no 2.º nível" passa, e "60º" digitado no lugar de "60°" é reprovado.

## pedagogia-reviewer · 7ª rodada · APROVADO · 2026-12-13 21:20:36 · `tasks/prd-assistente-e-papel-na-discursiva/3_task.md`

VEREDITO: APROVADO

Auditei só o diff da 7ª rodada e o que ele afeta. A 6ª foi aprovada sem correção exigida.

- **"segundo" e "conforme":** as notas escritas com essas palavras agora reprovam, por exemplo "merece 7 segundo o critério" e "120 de 200 conforme a escala".
- **Conteúdo legítimo:** "o ângulo vale 60 graus", "a queda vale 3 segundos", "usa 2 de 4 fontes" e "explica a ideia segundo o autor" continuam passando.
- **Testes:** `gerar-rubrica.test.ts`, `tarefas.test.ts` e `prompts-caracterizados.test.ts` passam, 442 de 442. Não rodei os blocos de mutação.
- **Fora do alcance:** não há foto de tela e o diff não mexe em tela, prompt, gabarito, distratores nem tutor.

Amostras avaliadas: 24 frases de sonda, além dos testes. A sonda está em `/tmp/claude-1000/s/696846892291/scratchpad/r7-pedagogia/sonda.mts`.

Problemas por categoria:
- **Nota a trabalho apontado passando:** nada novo causado por este diff. Duas formas que já passavam pela lista fechada da fração continuam passando.
- **Falso positivo em conteúdo:** um caso novo, o singular "segundo". Só ocorre quando há texto de aluno no enunciado e um apontador na frase.

Exemplos concretos do que saiu errado:
- Reprovam e são conteúdo de Ciências ou Física: "Neste experimento a queda vale 1 segundo." e "Neste problema, o intervalo vale 1 segundo."
- Passam e são nota: "Este desenho: 120 de 200 consoante a escala." e "Este desenho: 120 de 200 hoje."

Para o professor, o falso positivo faz a descrição ser recusada e o modelo tentar de novo. No pior caso a rubrica não é gerada, mas nenhuma nota indevida aparece.

Ajuste sugerido no prompt ou na recuperação de contexto: nenhum.

Bloqueantes: nenhum.

Recomendações (medir na 14.0), em `packages/core/src/ia/tasks/propor-ferramenta.ts`:
- **Linha 684:** aceitar "1 segundo" sem voltar a aceitar "7 segundo o critério", por exemplo com `\b1 segundo\b` como exceção própria.
- **Linha 688:** incluir "consoante" em `PALAVRA_FUNCIONAL` e medir advérbios depois da fração, como "hoje", "apenas" e "ainda".
- **Pendências da 6ª rodada:** ainda faltam as unidades por extenso (centímetros, quilômetros, quilos, dias, anos) e a fração seguida de "da" ou "de" ("3/4 da área deste retângulo"). Não achei nenhuma das duas anotada no `TODO.md` nem nos documentos das tarefas 3.0 e 14.0; convém registrar.

## test-engineer · 7ª rodada · APROVADO · 2026-12-13 21:20:54 · `tasks/prd-assistente-e-papel-na-discursiva/3_task.md`

VEREDITO: APROVADO

Cenários exigidos:
- A correção da 6ª rodada: uma frase com "nesse" e uma com "naquele" no `it.each` "reprova na rubrica inteira", cada uma com o seu bloco em "Mutações".
- Toda cláusula nova desta rodada precisa de frase e de bloco. São três:
  - `segundos?\b` virou `segundos\b` em `UNIDADE_DE_MEDIDA`, para "segundo" como preposição não livrar mais a nota.
  - `segundo` entrou em `PALAVRA_FUNCIONAL`.
  - `conforme` entrou em `PALAVRA_FUNCIONAL`.
- Os blocos que já existiam precisam continuar casando com o texto novo das constantes.

Cobertos:
- **Correção exigida, feita.**
  - "Este desenho: 120 de 200 nesse critério." e "Este desenho: 120 de 200 naquele critério." estão em `packages/core/src/ia/tasks/gerar-rubrica.test.ts:296-297`, dentro do `it.each` de `:421` ("a descrição \"%s\" reprova na rubrica inteira").
  - Os dois blocos estão em `3_task.md`: `est|ess|aquel` → `est|aquel` e `est|ess|aquel` → `est|ess`. O nome do teste citado em cada um é o que o `it.each` gera.
- **`UNIDADE_DE_MEDIDA` (`propor-ferramenta.ts:684`).** A frase "Este desenho merece 7 segundo o critério." (`:293`) tem o bloco que devolve `segundos?\b`. Esse bloco é o caminho certo: com `segundos?`, "7 segundo" é lido como unidade de tempo e o número fica livre. O bloco de "3 segundos" e o bloco do `°` foram reescritos para o texto novo.
- **`PALAVRA_FUNCIONAL` (`:688`).**
  - `segundo` tem a frase "Este desenho: 120 de 200 segundo a escala." (`:294`) e o bloco `|como|segundo|` → `|como|`.
  - `conforme` tem a frase "Este desenho: 120 de 200 conforme a escala." (`:295`) e o bloco `|segundo|conforme` → `|segundo`.
  - Os blocos de `de` e de `como` foram atualizados para o texto novo da constante.
- **Os blocos casam com o código.** Cada trecho "-" dos blocos novos e dos atualizados aparece uma única vez em `propor-ferramenta.ts`: confirmei com grep, e só as linhas 684 e 688 casam. O cabeçalho de "Mutações" diz 241 blocos, ou seja, os 236 de antes mais os 5 novos.
- **Testes.** `npx vitest run packages/core/src/ia/tasks/gerar-rubrica.test.ts` passou com 351 de 351, que são os 346 de antes mais as 5 frases novas. Não há `.skip` nem provedor pago. Concorrência não se aplica, porque são funções puras sobre o texto.

Bloqueantes: nenhum.

Recomendações:
- As recomendações da 6ª rodada continuam valendo para o lote da 14.0:
  - uma frase para cada ordinal de `ORDINAL_DO_NIVEL` que não tem nenhuma ("terceiro", "último" e os outros);
  - um bloco explícito `(\/ ?|de )` → `(\/ ?)`;
  - fixar no teste o resto e o custo que a §7b já declara: "vale 70%", "O cálculo acima: 6." e "a função vale 0 quando x é 3";
  - "1 real" no singular.
- O `TODO.md` ganhou uma linha sobre `tools/processo/revisoes-nao-se-perdem.test.ts`, um teste de corrida ("cinco revisores e um commit ao mesmo tempo") que falhou uma vez com a máquina carregada. Pela regra desta auditoria, teste que só passa com a máquina folgada é defeito do teste. Está fora do escopo da 3.0 e por isso não bloqueia, mas a correção própria deve fazer o teste controlar o tempo por dentro, e não esperar a falha voltar para agir.

Arquivos:
- `packages/core/src/ia/tasks/propor-ferramenta.ts`
- `packages/core/src/ia/tasks/gerar-rubrica.test.ts`
- `tasks/prd-assistente-e-papel-na-discursiva/3_task.md`

## revisor-geral · 7ª rodada · APROVADO · 2026-12-13 21:20:54 · `tasks/prd-assistente-e-papel-na-discursiva/3_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum

Esta rodada pegou só o diff `.processo/ordens/3_task-r7.diff`. Na 6ª rodada eu não exigi correção. As duas exigidas por outros revisores foram feitas.

- **Bloqueante do `llm-integrator`: feito.** Está em `packages/core/src/ia/tasks/propor-ferramenta.ts:683-688`.
  - Em `UNIDADE_DE_MEDIDA`, `segundos?\b` virou `segundos\b`. A preposição "segundo" não livra mais o número.
  - `PALAVRA_FUNCIONAL` ganhou `segundo|conforme`.
  - A chave só ficou mais estrita.
  - O código agora bate com a lista da §7b da `techspec.md:143-144`, que já dizia "segundos" no plural.
  - A lista de palavras funcionais não aparece enumerada na techspec nem no `cenarios.md`. Por isso nenhuma divergência ficou só no documento da tarefa.
- **Bloqueante do `test-engineer`: feito.** As frases com "nesse" e "naquele" estão no `it.each` que reprova, em `gerar-rubrica.test.ts:296-297`. As três exigidas pelo `llm-integrator` estão em `:293-295`.
- **Blocos de mutação.**
  - São cinco blocos novos, e os quatro antigos foram ajustados ao texto novo do código.
  - Conferi que cada trecho que um bloco troca aparece uma única vez no arquivo.
  - O carimbo registra 241 blocos e 0 linhas faltando.
- **Nada da 4.0 entrou.** O diff mexe só nas duas listas, no teste, no `3_task.md`, nos achados e numa linha do `TODO.md` sobre um teste intermitente.

Recomendações:
- "vale 1 segundo" agora reprova junto de um apontador. É um falso positivo do lado seguro, e a ordem do `llm-integrator` já o aceitou, mas ele não está no "custo aceito" da §7b nem na linha 50 do `cenarios.md`. Vale escrever lá, junto com "Neste gráfico, a função vale 0 quando x é 3", para a 14.0 medir.
- Continuam valendo as recomendações da 6ª rodada que estão no `TODO.md` para a 14.0: a unidade usada como disfarce e as linhas com mais de 200 colunas em `propor-ferramenta.ts:676-694`.

## conformidade-reviewer · 7ª rodada · APROVADO · 2026-12-13 21:21:35 · `tasks/prd-assistente-e-papel-na-discursiva/3_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum caminho novo nesta rodada. O diff da 7ª rodada só mexe em duas constantes da chave da rubrica do cartão, nos testes dela e em documentos. Os caminhos aprovados na 5ª e na 6ª rodadas não mudaram. Todos com autor humano? sim

Decisão autônoma sobre aluno: ausente

Aprovação registrada: ok. O fluxo do artefato `gerar_rubrica` não mudou, e a exceção da D47 continua só no Tutor.

Supervisão do tutor: ok, não foi tocada.

Autonomia declarada e visível: sim, não foi tocada.

Bloqueantes: nenhum. A minha 6ª rodada não exigiu correção.

O que conferi no diff (`.processo/ordens/3_task-r7.diff`):

- **A chave só ficou mais estrita.** As duas mudanças estão em `packages/core/src/ia/tasks/propor-ferramenta.ts`:
  - Linha 684: "segundo" no singular deixou de valer como unidade de medida. Antes, "merece 7 segundo o critério" passava, porque a chave lia "segundo" como tempo.
  - Linha 688: `segundo|conforme` entraram na lista de palavras funcionais. Com isso, "120 de 200 segundo/conforme a escala" deixa de passar como conteúdo.
  - Nada que reprovava antes passou a ser aceito. A D55 e a regra 70, item 2a, não afrouxaram.
- **As correções que outros revisores exigiram estão feitas e testadas.**
  - Do `llm-integrator`: as três frases do bloqueante.
  - Do `test-engineer`: "nesse critério" e "naquele critério".
  - As cinco frases estão no `it.each` que reprova (`gerar-rubrica.test.ts:293-297`), e cada uma tem o seu bloco de mutação no `3_task.md` (241 blocos).
- **Testes:** `gerar-rubrica.test.ts` passou, 351 de 351.
- **A sonda dá o mesmo resultado** (`/tmp/claude-1000/s/696846892291/scratchpad/r7-conformidade/sonda.mts`), com frases que não estão no teste:
  - Reprovam:
    - "Dou 7 segundo a rubrica neste desenho."
    - "O cálculo acima vale 6 segundo a escala."
    - "Este desenho recebe 5 segundo a banca."
    - "Este desenho merece 7 conforme a rubrica."
    - "Este desenho: 7 de 10 conforme o critério."
    - "O texto está no segundo nível." O ordinal "segundo" continua sendo lido.
  - Passam, e devem passar: "Neste experimento a queda vale 3 segundos.", "Esta competência vale 200 pontos." e "O cálculo acima usa 2 de 4 fontes."

Recomendações:
1. As três da 6ª rodada continuam valendo para a 14.0: o percentual ("vale 70%"), o número solto e as unidades usadas como disfarce ("m", "g", "horas"). Já estão no `TODO.md`.
2. "Este desenho vale 1 segundo." agora reprova. É falso positivo, mas cai do lado seguro, e vale entrar na medição de falso positivo da 14.0, junto com o "1 real" que o `test-engineer` apontou.
