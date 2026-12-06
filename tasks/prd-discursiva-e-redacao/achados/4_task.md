# Achados das revisões — `tasks/prd-discursiva-e-redacao/4_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-05 22:49:12 · `tasks/prd-discursiva-e-redacao/4_task.md`

VEREDITO: APROVADO

Tabelas verificadas: esta tarefa não cria tabela nem migration. Conferi as tabelas que ela passa a ler:
- `resposta_discursiva` (`packages/core/src/db/schema/discursiva.ts`): tem `escola_id` e `ano_letivo_id`. A chave única `resposta_discursiva_uma_por_numero` começa por `escola_id` e `ano_letivo_id`.
- `atividade_aplicada`, colunas `mostrar_rubrica`, `correcao_cega` e `semente_da_cega` (`packages/core/src/db/schema/atividade-aplicada.ts:74-77`): a tabela já tem escola e ano.
- Os ids são UUID, e a `semente_da_cega` também.

Queries verificadas:
- `apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts`:
  - `artefatoParaAplicar` (284-304): a contagem de `discursivas` saiu na mesma consulta, que já filtra por `escolaId` e pelo ano em curso, ambos do contexto, e pelo vínculo confirmado do professor.
  - `create`: as duas escolhas só entram no insert quando o artefato, lido com escopo, tem discursiva.
  - Leitura da original da segunda chamada: passa por `#noAlcance()`, que filtra escola, ano e vínculo.
- `apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts`:
  - `prova` (248-268): `mostrarRubrica` saiu na mesma consulta, filtrada por `#daMinhaTurma()`.
  - `consultaDasRespostasDiscursivas` e `respostasDiscursivas` (379-390): passam por `#minha()`, que filtra escola e ano do contexto, a aplicação e o aluno da sessão.
- `aplicar` testa `MODO_INVALIDO` só depois de resolver o alvo com escopo e conferir `canAplicarNaTurma`. Quem não alcança o artefato recebe `NAO_ENCONTRADO` e não fica sabendo que ele tem discursiva. O teste cobre isso com `a.colega`.
- Nenhum endpoint passou a aceitar `escolaId` no corpo ou na query string. A tarefa não usa `@Unscoped()`. Nada aqui toca a camada de rede.

Teste de isolamento: presente e efetivo (`apps/api/src/atividade/discursiva/aplicar-com-discursiva.int.test.ts`). Tirei cada cláusula de escopo mentalmente:
- Sem a cláusula de escola, quebra o teste da linha 315: no contexto da escola A, com ano, aplicação e aluno todos da B, o texto da B voltaria.
- Sem a cláusula de ano, quebra a linha 318: o texto do ano anterior voltaria.
- Sem a cláusula do aluno, quebra o caso da Bia (linhas 184-190).
- Sem a cláusula da aplicação, quebra o caso de "outra aplicação" (linha 177).
- Na rota, os casos de escola B, outra turma, ano anterior, id malformado e escola sem ano em curso respondem o mesmo 404 do id inexistente. O teste compara o corpo inteiro, sem o `requisicaoId`.
- O documento da tarefa declara as mutações de escola e de ano, e as duas apontam esses casos.

Bloqueantes: nenhum

Recomendações:
- O papel com discursiva só foi testado contra fora do alcance com `a.colega`, da mesma escola. Vale acrescentar ao mesmo caso a professora da escola B aplicando o artefato da A em `papel_foto`, esperando `NAO_ENCONTRADO`. Hoje essa garantia vem do escopo de `artefatoParaAplicar`, já coberto por testes anteriores.
- `consultaDasRespostasDiscursivas` ficou pública só para o `EXPLAIN` do teste. O escopo é aplicado dentro dela, mas um service pode passar a chamá-la. Uma guarda ou um comentário com `@internal` ajudam a manter o uso restrito ao teste.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-05 22:49:13 · `tasks/prd-discursiva-e-redacao/4_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta tarefa. O diff não grava, não lê e não deriva `Nota`, `correcao` nem nível. As escritas são `atividade_aplicada.mostrar_rubrica` e `atividade_aplicada.correcao_cega`, no aplicar e na segunda chamada. A leitura de `resposta_discursiva` é só do texto do próprio aluno. Todos com autor humano? sim, não há caminho novo.

Decisão autônoma sobre aluno: ausente.

Aprovação registrada: ok. Nenhuma saída de IA nova chega ao aluno. A discursiva chega ao aluno só pelo aplicar, que já é o ato humano com autor e auditoria `atividade.aplicada` (`apps/api/src/atividade/atividade-aplicada/atividade-aplicada.service.ts:129`). A trava da versão adaptada continua antes do aplicar (`atividade-aplicada.service.ts:31-32`). A exceção do Tutor (D47) não aparece em outro fluxo.

Supervisão do tutor: ok. O Tutor não é tocado. As discursivas ficam fora de `questoes`, que segue só com as objetivas, e por isso não entram como questão do Tutor (RF10). O teste `aplicar-com-discursiva.int.test.ts:155-156` deixa isso escrito.

Autonomia declarada e visível: sim, sem alteração. A tarefa não cria agente nem muda o nível de nenhum.

Itens conferidos contra a D55 e a regra 70:
- **Nenhuma nota, conceito ou pré-correção em discursiva ou redação.** O `discursivaDaProvaSchema` é estrito e não tem campo de nível, soma ou nota. A IA não produz nada sobre o texto do aluno: o texto é só lido de volta para o próprio aluno (`minha-atividade.repository.ts:380-390`, com escopo de escola, ano, aplicação e aluno da sessão).
- **Rubrica e correção cega.** As duas estão entre o que a D55 deixa à ferramenta ("Sobram rubrica, organização do lote e correção cega"). A rubrica só sai com `mostrarRubrica` (`minha-atividade.service.ts:97`). A semente da correção cega não sai em nenhum corpo, e os testes conferem isso em `aplicar-com-discursiva.int.test.ts:193-208`.
- **Supervisão não é vigilância.** Nada mede tempo, navegação ou comportamento, e nada infere estado emocional.
- **Medir o professor.** Nenhuma métrica de professor foi tocada.
- **Papel com discursiva.** O papel com discursiva responde `MODO_INVALIDO` sem gravar nada (`atividade-aplicada.service.ts:118`), e o teste confere que não ficou aplicação, versão, folha nem auditoria.

Bloqueantes: nenhum.

Recomendações:
1. A auditoria `atividade.aplicada` (`apps/api/src/atividade/atividade-aplicada/atividade-aplicada.service.ts:131`) e a `atividade.segunda_chamada_aplicada` não registram `mostrarRubrica` nem `correcaoCega`. As duas são escolhas pedagógicas do professor, não saída de IA, e por isso isso não bloqueia. Mas incluí-las no `depois` deixaria o dossiê (D61) responder "a correção desta prova foi cega?" sem consulta à tabela.
2. `consultaDasRespostasDiscursivas` (`apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts:380`) ficou pública só para o `EXPLAIN` do teste. Vale conferir com o `tenancy-guardian` que nenhum chamador futuro a use fora do contexto do aluno. O escopo vem do `#minha`, então hoje está correto.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-05 22:49:28 · `tasks/prd-discursiva-e-redacao/4_task.md`

VEREDITO: **APROVADO**

A tarefa 4.0 não viola a regra 20 nem o `docs/lgpd.md`. Não encontrei bloqueante. Ficam duas recomendações, no fim.

**Campos pessoais tocados:** só um, o `resposta_discursiva.texto`, com a `sequencia`. A tarefa apenas lê esse campo; ele foi criado antes. `mostrar_rubrica`, `correcao_cega` e `semente_da_cega` são configuração da aplicação e não dizem nada sobre a pessoa.

**Fora da tabela de dados do docs/lgpd.md:** nenhum. O texto da discursiva e da redação já está em `docs/lgpd.md:48`, com finalidade, base legal e retenção de 12 meses ajustável por escola. A tabela também diz que o texto nunca vai a modelo, a log nem a auditoria.

**Autorização por objeto:** ok.
- **Prova do aluno:** a leitura do texto salvo filtra por escola, ano em curso, aplicação e aluno da sessão. O aluno vem do token, nunca do pedido. Isso está em `#minha`, `apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts:192` e `:509-519`.
- **Trocar o id na URL:** o aluno da escola B, o de outra turma, o do ano anterior e o id malformado recebem o mesmo 404 que um id inexistente. A comparação é pelo corpo inteiro, sem o id da requisição. O texto de um colega da mesma aplicação não volta, e um texto com `sequencia` 0 continua contando como salvo. Os testes estão em `apps/api/src/atividade/discursiva/aplicar-com-discursiva.int.test.ts:170-191` e `:271-319`, e há mutações declaradas para cada cláusula do filtro.
- **Aplicar no papel:** a recusa `MODO_INVALIDO` só acontece depois da conferência que devolve "não encontrado" (`atividade-aplicada.service.ts:115-123`). Um professor que não alcança a atividade recebe o 404 e não fica sabendo que ela tem discursiva (teste `:120`).

**DTO de saída:** explícito. A discursiva é copiada campo a campo (`minha-atividade.service.ts:558-575`), e o `discursivaDaProvaSchema` é estrito (`packages/shared/src/atividade/discursiva.ts:48`). A habilidade e a semente não saem: o teste procura a palavra "semente" e o próprio valor da semente nos corpos de aplicar, da listagem e da prova. A rubrica só sai quando o professor deixou o aluno lê-la.

**Logs:** limpos. O diff não acrescenta nenhum log, e o texto do aluno só vai para o DTO da prova do próprio aluno.

**Auditoria:** presente. A ação existente `atividade.aplicada` continua na mesma transação. No papel com discursiva, o teste confirma que nada é gravado: nem aplicação, nem versão, nem folha, nem auditoria. A tarefa não tem leitura por coordenação ou rede, exportação nem mudança de nota que peçam auditoria nova.

**Envio externo:** nenhum. Não há chamada de modelo, e o texto do aluno não sai do sistema.

**Seed/fixture:** sintético. Nomes como "Aluna Sintética Ana" e textos como "Texto sintético da Ana na segunda", gerados no próprio teste.

**Pergunta de fechamento:** o sistema responde. `resposta_discursiva` entra no arquivo do titular (`packages/core/src/titular/leitura-do-titular.ts`) e sai com o expurgo e com a eliminação do aluno, porque é apagada junto com a tentativa (`on delete cascade`). Para onde o texto foi enviado: a lugar nenhum fora do sistema.

**Bloqueantes:** nenhum.

**Recomendações:**
1. `consultaDasRespostasDiscursivas` (`minha-atividade.repository.ts:509`) ficou pública só para o teste de `EXPLAIN`. A consulta é filtrada pelo contexto e não vaza nada, mas cria uma segunda porta para ler o texto do aluno. Vale uma trava (lint ou teste de arquitetura) para que nenhum código de produção chame esse método além de `respostasDiscursivas`.
2. Quando a 5.0 gravar o texto, falta um teste que prove que o texto não aparece no `depois` de nenhuma auditoria nem no corpo de erro (por exemplo, no `TEXTO_ACIMA_DO_LIMITE`). Hoje isso só se afirma no `docs/lgpd.md:48`.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-05 22:49:34 · `tasks/prd-discursiva-e-redacao/4_task.md`

```
VEREDITO: APROVADO
Caminho quente tocado: prova
Rate limit: ok
Fila e prioridade: ok
Concorrência: protegida
Índice e paginação: ok
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok
Bloqueantes: nenhum
Recomendações:
- apps/api/src/atividade/minha-atividade/minha-atividade.service.ts:300 — quando o aluno começa a prova pela primeira vez, a tentativa acabou de nascer e não pode ter texto salvo, mas o código ainda faz uma consulta a mais pelo índice. Às 7h30, com a turma inteira começando junta, são cerca de 30 consultas que voltam vazias. O custo é baixo. Dá para pular a leitura quando a tentativa foi criada nesse mesmo pedido.
- apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts:380 — `consultaDasRespostasDiscursivas` é pública só para o teste do `EXPLAIN` conseguir ler o SQL. O comentário já diz isso. Se surgir uma segunda consulta exposta do mesmo jeito, vale ter um caminho só de teste em vez de abrir o repository.
- O cenário `prova-online.js` (k6) e o alerta `prova-put-p95` ficam para a 5.0, como está na techspec §2 e §7c. Nesta tarefa a leitura da prova ganhou só uma consulta, numa tabela só, que entra pela chave única. A validação deve confirmar que a 5.0 entrega esse cenário antes de a discursiva chegar ao aluno.
```

Conferido nesta rodada:
- **Leitura do texto salvo:** é uma consulta numa tabela só, sem junção, com igualdade nas quatro colunas de `resposta_discursiva_uma_por_numero` (escola, ano, aplicação, aluno). O `EXPLAIN` do teste foi medido com volume de 200 aplicações e confirma o uso desse índice. Por ser uma tabela só, não depende da estimativa do planejador.
- **Aplicar:** a contagem de discursivas é lida sob `FOR UPDATE` do artefato, na mesma transação. A recusa do papel com discursiva acontece antes de qualquer gravação.
- **Segunda chamada:** continua protegida pelo índice único parcial. A semente nova vem do default do banco.
- **Estado e IA:** não há estado novo em memória nem chamada de modelo.
- **Testes:** os 14 testes de `apps/api/src/atividade/discursiva/aplicar-com-discursiva.int.test.ts` passaram quando rodei.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-05 22:50:00 · `tasks/prd-discursiva-e-redacao/4_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependências, unidade, alvo)
Bloqueantes: nenhum

Conferi o seguinte.

- **As cinco subtarefas foram feitas, e só elas.** Nada da 5.0 (gravar o texto), da 9.0 (`…/respostas`) nem das telas 11.0 e 12.0 entrou. O teste grava o texto direto no banco, como o documento pede.
- **O código segue a Tech Spec §4 e §5.2.**
  - O papel com discursiva responde `MODO_INVALIDO` antes da conta das versões. É por isso que a redação com 2 versões não cai em `ENTRADA_INVALIDA`.
  - A segunda chamada copia as duas escolhas da original, e a semente vem do default do banco.
  - `semente_da_cega` não aparece em nenhum `select` nem no insert.
  - A prova monta a discursiva campo a campo, sem a habilidade, contra o `discursivaDaProvaSchema` estrito. A numeração é `questoes.length + índice + 1`, e o embaralhamento continua só nas objetivas.
  - A lista `questoes` segue só com objetivas, então a discursiva não vira questão para o Tutor (RF10).
- **A leitura do texto salvo fica no repository** e usa o mesmo `#minha` das outras tabelas: escola e ano do contexto, a aplicação e o aluno da sessão. Os DTOs são explícitos, e não há `any`, `.skip` nem `TODO`.
- **"Divergências: nenhuma" está correto.** Onde o `cenarios.md` cita a parte de `…/respostas` (RF7 e RF13), o caso depende da 9.0. O documento da tarefa já trocava isso pela leitura da coluna e da semente no banco antes desta implementação.

Recomendações:
1. `apps/api/src/atividade/atividade-aplicada/atividade-aplicada.service.ts:127-130`: a auditoria `atividade.aplicada` não guarda `mostrarRubrica` nem `correcaoCega`. A Tech Spec §7 não pede isso, mas a escolha da correção cega pesa no `cega` que a 9.0 grava. Vale ver se ela entra no `depois`, só com os dois valores, quando a 9.0 chegar.
2. `tasks/prd-discursiva-e-redacao/4_task.md:4`: a linha "Subagentes obrigatórios" foi alterada na própria implementação, que acrescentou `conformidade-reviewer` e `infra-guardian`. Pedir mais revisão não é problema. Mesmo assim, o cabeçalho da tarefa deveria mudar pelo Orquestrador, e não por quem implementa.
3. `apps/api/src/atividade/minha-atividade/minha-atividade.service.ts:76`: `textosDasDiscursivas` só embrulha uma condição de uma linha, e daria para escrevê-la no ponto onde é chamada. A versão atual também é legível, então isto é só gosto.
4. `apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts:379`: o método público só para o `EXPLAIN` tem precedente (`contestacao.repository.ts:109`, `gabarito.repository.ts:126`). Fica a nota de que esse padrão se espalha a cada tarefa.

## test-engineer · 1ª rodada · APROVADO · 2026-12-05 22:50:26 · `tasks/prd-discursiva-e-redacao/4_task.md`

**VEREDITO: APROVADO**

Rodei uma vez `npx vitest run --project integracao apps/api/src/atividade/discursiva/aplicar-com-discursiva.int.test.ts`: os 14 casos passaram.

**Cenários exigidos (tarefa 4.0, `cenarios.md` §1 e §2)**
- **Caminho feliz:** aplicar sem as duas chaves deixa a rubrica à vista e a correção cega. A segunda chamada herda as duas escolhas.
- **Bordas:** a redação sozinha (só pode ser recusada pelo modo). Três objetivas e duas discursivas com as questões embaralhadas. Texto salvo com sequência 0. O texto do colega na mesma aplicação e o da própria aluna em outra aplicação. A virada do ano.
- **Permissão:** o colega professor que tenta aplicar no papel recebe `NAO_ENCONTRADO`, não `MODO_INVALIDO`. O aluno de outra turma recebe 404.
- **Isolamento:** escola B, ano anterior, escola sem ano letivo em curso, id malformado, e o repository chamado direto com os ids da escola B no contexto da A.
- **Concorrência:** a tarefa não traz operação nova que possa rodar duas vezes. A segunda chamada dupla e o clique duplo em aplicar já tinham trava.

**Cobertos**
- Cada uma das 11 linhas da tabela "Testes que provam a regra" tem o seu caso, com o mesmo nome. Os itens juntados por ponto e vírgula nas linhas 2 e 10 também têm caso próprio.
- Conferi os 33 blocos de "Mutações" contra o `git diff`. Toda cláusula nova tem bloco, e cada um cai num caso que chega à cláusula pelo motivo certo:
  - **Papel e discursiva:** o bloco que zera `discursivas` faz o papel aplicar e responder 201. O bloco `> 1` falha na redação, que tem uma discursiva só. O bloco que move a recusa para depois de `camposInvalidosDaProva` faz a redação responder `ENTRADA_INVALIDA`.
  - **Repository:** cada termo do `#minha` tem um caso que distingue. A escola e o ano são provados pelo repository chamado sozinho. A aplicação e o aluno são provados pelo texto da Ana em `outra` e pelo da Bia.
  - **Os dois pontos de leitura:** `prova` e `comecar` são afirmados em separado no caso do texto salvo.
- Os três motivos "sem bloco próprio" se sustentam. `discursivaDaProvaSchema` é estrito, a semente não é lida, e a condição `=== undefined` só poupa uma ida ao banco.
- **Asserções sobre o resultado:**
  - colunas lidas no banco;
  - corpo comparado inteiro com `toEqual`;
  - sentinela da rubrica e da habilidade procuradas no JSON;
  - semente lida no banco e procurada no corpo;
  - contagens de aplicação, versão, folha e auditoria. Conferi que `depois.artefatoId` existe na auditoria de `atividade.aplicada`, então essa contagem não passa sempre.
- **Os 404 de isolamento valem de verdade:** o aluno da turma que ainda não começou recebe 200 com `comecou: false` (`minha-atividade.service.ts:227`). Por isso o 404 do aluno de outra turma e o da escola B provam o alcance.
- **EXPLAIN:** roda numa transação desfeita, com o volume de 200 aplicações. A consulta é montada pelo próprio repository (`consultaDasRespostasDiscursivas`). O caso afirma o índice `resposta_discursiva_uma_por_numero` e as quatro colunas do escopo.
- Não há `.skip`, teste comentado nem mock de código nosso. A tarefa não envolve IA, e todo dado é sintético.

**Bloqueantes:** nenhum.

**Recomendações**
1. A §2 do `cenarios.md` pede, para `prova`, também a turma sem vínculo, o vínculo encerrado e o vínculo pendente ou contestado. A tabela desta tarefa ficou com cinco variantes. Esse caminho de alcance não mudou na 4.0, mas vale confirmar que `discursiva-isolamento.int.test.ts` (tarefa futura) cobre `prova` com as variantes que faltam.
2. Três blocos de "Mutações" mexem no `#minha`, um helper usado também pela tentativa, pelas respostas e pelo tempo adicional. O vermelho é legítimo, porque o caso que falha lê `respostasDiscursivas`. Mesmo assim, o bloco que remove o `.where` de `consultaDasRespostasDiscursivas` é o que prova a leitura nova sozinha. Vale ter um bloco igualmente específico para cada termo, se o `#minha` um dia for separado.
3. O registro de `atividade.aplicada` na auditoria (`atividade-aplicada.service.ts:131`) não guarda `mostrarRubrica` nem `correcaoCega`. A Tech Spec não exige isso. Fica a pergunta para o `conformidade-reviewer`: o dossiê precisa mostrar que a correção foi feita sem a cega por escolha do professor?
4. O caso da semente procura no corpo do aplicar, da listagem e da prova. A linha RF13 do `cenarios.md` fala de "nenhuma rota". Quando existir `GET :id/correcao`, o caso da tarefa que criar a rota deve procurar a semente também no corpo dela.

Arquivos auditados:
- `apps/api/src/atividade/discursiva/aplicar-com-discursiva.int.test.ts`
- `apps/api/src/atividade/atividade-aplicada/atividade-aplicada.service.ts`
- `apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts`
- `apps/api/src/atividade/atividade-aplicada/segunda-chamada.service.ts`
- `apps/api/src/atividade/minha-atividade/minha-atividade.service.ts`
- `apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts`
- `tasks/prd-discursiva-e-redacao/4_task.md`

## revisor-geral · 2ª rodada · APROVADO · 2026-12-05 23:04:03 · `tasks/prd-discursiva-e-redacao/4_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido ("portão local válido para o código atual (typecheck, lint, segredo, dependencias, unidade, alvo)")
Bloqueantes: nenhum

Esta rodada conferiu só o diff desde a minha aprovação anterior. Não havia correção exigida.

- **Teste novo** (`apps/api/src/atividade/discursiva/aplicar-com-discursiva.int.test.ts:122`): a professora da escola B aplica, na turma dela, o artefato da escola A. A única coisa alheia no pedido é o artefato, e a resposta esperada é `NAO_ENCONTRADO`, igual à do colega sem acesso. O teste quebraria se o escopo de escola caísse na busca do artefato, e não muda o escopo da tarefa.
- **Comentário com `@internal`** (`apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts:379`): mudou só o texto. O método continua chamado só em dois lugares, o próprio repository (linha 389) e o `EXPLAIN` do teste (linha 243). Nenhum outro código o chama.
- **`TODO.md` e `4_task.md`**:
  - Cada recomendação da 1ª rodada tem destino, com dono, ou motivo de recusa. As recusas citam o próprio revisor ou um motivo verificável.
  - A pendência que a 4.0 fechou foi marcada como feita.
  - Na pendência dividida com a 3.0, ficou anotado que a parte do papel foi feita e que falta a do PDF, que é da 3.0.

Recomendações:
- A trava para métodos de repository públicos só por causa do `EXPLAIN` ficou para a retro. O `@internal` é só convenção: hoje nada impede uma chamada nova a `consultaDasRespostasDiscursivas` de fora do repository, e o mesmo padrão já existe em `contestacao.repository.ts` e `gabarito.repository.ts`.

## test-engineer · 2ª rodada · APROVADO · 2026-12-05 23:04:20 · `tasks/prd-discursiva-e-redacao/4_task.md`

VEREDITO: APROVADO

**Rodada 2.** O diff desde a 1ª, que foi aprovada, tem duas mudanças de código. Uma é uma asserção nova em `apps/api/src/atividade/discursiva/aplicar-com-discursiva.int.test.ts:122`. A outra só reescreve o comentário de `consultaDasRespostasDiscursivas` em `apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts:379`. O resto do diff são documentos: `TODO.md`, a seção "Recomendações sem aplicar" do `4_task.md` e os achados. A rodada anterior não exigiu nenhuma correção.

Cenários exigidos (no que o diff toca):
- Isolamento: a professora da escola B pede a aplicação, na turma dela, de um artefato da escola A que tem discursiva, no modo papel. Ela deve receber `NAO_ENCONTRADO` e não `MODO_INVALIDO`, para não ficar sabendo que o artefato existe nem que ele tem discursiva (regra 10, item 6).
- Cláusula nova no código de produção: não há. A mudança no repository é só comentário (`@internal`), sem condição nova, e por isso não pede bloco de mutação.

Cobertos:
- A linha 122 pede `NAO_ENCONTRADO` para `b.professora` com `turmaId: b.turma`. No service, `atividade-aplicada.service.ts:112-114` confere o escopo do artefato e da turma antes do `MODO_INVALIDO` da linha 118. Se alguém puser a conferência do modo antes da do escopo, o teste falha, tanto nesta linha quanto na 120, a do `a.colega`.
- `npx vitest run apps/api/src/atividade/discursiva/aplicar-com-discursiva.int.test.ts` passou: 14 de 14.
- Nada em `.skip`, nenhum mock novo, nenhuma chamada a provedor de IA.

Bloqueantes: nenhum.

Recomendações:
1. A linha 122 não prova sozinha o escopo de `artefatoParaAplicar`. A disciplina é da escola (`packages/core/src/db/schema/disciplina.ts:20`), então, se o escopo de escola sair dessa consulta, `canAplicarNaTurma(b.turma, disciplina da escola A)` continua recusando com o mesmo `NAO_ENCONTRADO`. A linha prova a ordem das conferências, e não o escopo do artefato. Se a ideia é que ela prove também o escopo, falta um bloco de mutação que tire o `escolaId` de `artefatoParaAplicar` com um cenário em que a segunda conferência não segure o pedido. Do contrário, basta dizer no comentário da linha que ela guarda a ordem.
2. As contagens de "sem aplicação, versão, folha nem auditoria" (linhas 114-118) rodam antes da chamada da escola B, então não alcançam um efeito dela. Como a resposta é `NAO_ENCONTRADO` e não 201, o risco é baixo. Uma contagem depois da linha 122 fecharia isso.
3. As recomendações da 1ª rodada estão todas no `4_task.md`, cada uma com destino no `TODO.md`, numa tarefa seguinte ou com o motivo da recusa. A minha da 1ª, sobre vínculo encerrado, pendente ou contestado no `prova`, ficou com a 5.0, e a validação confirma lá.
