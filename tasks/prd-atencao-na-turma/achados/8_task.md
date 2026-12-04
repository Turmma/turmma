# Achados das revisões — `tasks/prd-atencao-na-turma/8_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-04 17:24:52 · `tasks/prd-atencao-na-turma/8_task.md`

VEREDITO: APROVADO
Tabelas verificadas: nenhuma. A tarefa não cria nem altera migration ou schema. O diff só toca `apps/web`, `e2e/`, `docs/` e `tasks/`.
Queries verificadas: nenhuma nova. `TurmaHoje.tsx` continua lendo os mesmos sinais da turma, pela mesma chamada de antes. Nenhum parâmetro novo vai à API, nenhum `escolaId` sai do cliente, e não há repository, endpoint nem `@Unscoped()` novo. A mudança é só de texto, em `sinais.ts`: `quantosNaTelaProjetada`, `tituloDaAtencaoHumana`, o novo `tituloDaAtencaoHumanaNoPainel`, e `falaDoGrupo` e `textoDaAtencaoHumana` alterados.
Teste de isolamento: não se aplica. Não há módulo, repository nem endpoint novo para isolar. O escopo por escola e por turma dos sinais e do "Ver quem" é o que já existia antes desta tarefa, e esta tarefa não mexe nele.
Bloqueantes: nenhum
Recomendações:
- O piso de 3 só existe na tela. A API continua mandando ao navegador a contagem exata e o nome de cada aluno, e o "Ver quem" depende disso (decisão 3 da techspec). Isso não vaza nada entre escolas, porque esses dados só chegam à professora da turma. Mas "Menos de 3" não protege nada contra quem abre as ferramentas de desenvolvedor com o projetor ligado. Vale escrever essa limitação na techspec §9, para ninguém ler o piso como controle de acesso no servidor.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-04 17:24:56 · `tasks/prd-atencao-na-turma/8_task.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum. A mudança é de texto e apresentação na aba Hoje (`apps/web/src/areas/professor/turmas/sinais.ts`, `apps/web/src/areas/professor/turmas/TurmaHoje.tsx`). Não há request, query, job, chamada de modelo, WebSocket nem migration nova. As leituras de sinais e do uso por aluno seguem as mesmas, e o piso de 3 é aplicado no cliente sobre a contagem que já vinha.
Rate limit: ok (não muda)
Fila e prioridade: ok (não se aplica)
Concorrência: protegida (nenhuma operação de escrita nova)
Índice e paginação: ok (nenhuma query nova)
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok (nada novo no caminho quente)
Bloqueantes: nenhum
Recomendações:
- `e2e/professor-tutor.spec.ts:88-90`: o caso agora entra pela API (`prepararSemEntrar` e `abrirJaEntrando`) para caber nos 15 s do portão. O login pela tela continua coberto pelos outros casos do arquivo. Se o motivo foi o tempo do portão, vale registrar isso na retro, porque é sinal de que o e2e de Hoje está ficando caro.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-04 17:25:14 · `tasks/prd-atencao-na-turma/8_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta tarefa. A mudança mexe só em textos da web, em testes, no e2e e na documentação. Nenhum módulo, job, seed, importação ou webhook foi tocado. Todos com autor humano? Sim, porque o diff não cria nem altera escrita em `Nota`.

Decisão autônoma sobre aluno: ausente. O aviso de atenção humana (D36) continua sem consequência automática. Ele só diz à professora o que fazer: "procure cada aluno pessoalmente, ou a coordenação".

Aprovação registrada: ok. Nenhuma saída de IA nova chega ao aluno. As falas dos grupos são do Tutor para a professora, levam o rótulo "IA" e são supervisão (D47). A exceção do Tutor não passou para outro agente.

Supervisão do tutor: ok.
- A tarefa reduz o que a tela projetada em sala identifica. Com 1 ou 2 alunos, aparece "Menos de 3", que é o piso da D88.
- O número exato e os nomes continuam ao alcance da professora pelo "Ver quem" e pelo painel "O que o Tutor viu".
- O e2e confirma que nada some da supervisão: nenhum nome em Hoje, o texto ainda acha o aviso, o vocabulário de nota não aparece (`VOCABULARIO_DE_NOTA`) e as palavras de ociosidade e tempo parado também não.
- O caso de componente "RF4: com dois alunos" prova as duas coisas na mesma cena: sem nome no aviso, com o número exato e os dois nomes no painel.

Autonomia declarada e visível: sim, sem mudança. Em Hoje, o bloco recolhido "O que o Tutor faz sozinho, e o que você vê aqui" segue presente nas fotos, tanto na escola cheia quanto na vazia.

O que as fotos mostram, item por item da regra 70:
- **Saída de IA marcada:** as falas dos grupos aparecem sob "Tutor · sinais para o professor" com o selo IA, no computador e no celular.
- **Sem nota:** não há nota, conceito nem sugestão de nota em nenhuma das fotos.
- **Item 7, sem vigilância:** nada de emoção, tempo parado ou navegação, nem na escola cheia nem na vazia. O aviso fala só em "precisa de um adulto", sem o que foi dito.
- **D59:** o aviso não pisca nem chama atenção para si, e não há nada que induza uso.
- **Fora da regra 70 nesta tarefa:** o bloco "Acerto por habilidade" ("1 de 2", "Nenhum aluno acertou menos da metade…") pertence à 11.0 e não foi auditado aqui.

Bloqueantes: nenhum.

Recomendações:
1. **Título singular com texto no plural no painel.** Dentro do "Ver quem" com um aluno só, o título diz "Um aluno precisa de um adulto", mas o texto logo abaixo diz "mostrou a cada um… procure cada aluno pessoalmente".
   - Fotos: `.processo/vitrine/professora--professor-turmas-01a2426d-cb71-7283-aa3a-1dab936dac50--Ver-quem--computador.png` e `…--Ver-quem--celular-1.png`.
   - Código: `apps/web/src/areas/professor/turmas/TurmaHoje.tsx:370` usa `textoDaAtencaoHumana()` (`apps/web/src/areas/professor/turmas/sinais.ts:80`).
   - O texto no plural é o certo no aviso de Hoje, para não revelar que é um só. No painel o número já está exposto, então a versão no singular pode voltar ali.
   - Não é violação da regra 70. Fica para o `frontend-reviewer` decidir a redação.
2. **A professora ainda recebe o número exato dos grupos.** O piso é aplicado só no navegador: `grupo.alunos` chega exato do servidor e é convertido em `sinais.ts`. Para a regra 70 basta, porque é a professora da turma e ela já tem os nomes no painel. Se o piso precisar valer para outro consumidor (rede, projeção fora da web), ele deve ir para a API. Registro para o `privacy-guardian` e a retro.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-04 17:25:16 · `tasks/prd-atencao-na-turma/8_task.md`

**VEREDITO: APROVADO**

A tarefa 8.0 só muda texto no frontend (falas de Hoje e documentação), sem tocar em API, banco, log ou envio externo. As fotos mostram o piso de 3 aplicado no aviso e nas falas dos sinais, sem nome antes do "Ver quem".

**Campos pessoais tocados:** nenhum campo novo. Não muda schema, migration, DTO nem contrato do `shared`. A tela usa os dados que já recebia: a contagem de alunos e o `aluno.id` e o `aluno.nome` dos sinais, que pela decisão 3 da techspec seguem até o "Ver quem".

**Fora da tabela de dados do docs/lgpd.md:** nada.

**Autorização por objeto:** ok. Nenhuma rota nova nem alterada; o escopo da turma continua o mesmo.

**Logs:** limpos. `sinais.ts` e `TurmaHoje.tsx` não logam nada.

**Auditoria:** sem ação nova que a exija. É a professora da turma lendo os sinais da própria turma, não coordenação nem rede.

**Envio externo:** nenhum.

**Seed/fixture:** sintético. Unidade e componente usam "Aluno sintético 01", CAIO, DELA e ANA. O e2e cria a equipe e a turma com `criarEquipeComSenha` e `criarAlocacaoDoProfessor` (`e2e/support/professor/scenario.ts:134-147`). As fotos mostram "Colégio sintético da vitrine" e "Aluno Sintético Caio 92f4113d".

**O que conferi nas fotos:**
- **Hoje, escola cheia** (`professora--…--computador.png`, `--celular-1.png`): o aviso diz "Menos de 3 alunos precisam de um adulto", sem nome. As falas dizem "Menos de 3 alunos travaram…" e "Menos de 3 alunos pediram a resposta pronta…" (`sinais.ts`, `quantosNaTelaProjetada` e `falaDoGrupo`). O texto do que fazer vem no plural (`textoDaAtencaoHumana()`) e não revela que é um aluno só.
- **"Ver quem"** (`…--Ver-quem--computador.png`, `--celular-1.png`): o painel mostra o número exato ("Um aluno precisa de um adulto", de `tituloDaAtencaoHumanaNoPainel`), o nome e a hora. Não mostra o que foi dito nem caminho para a conversa. Nome só aparece por ação explícita, como a regra 20 (item 5) e a regra 70 (item 7) pedem.
- **Escola vazia** (`vazia--…--computador.png`, `--celular.png`): sem aviso e sem nome.
- O `aria-label` da região do aviso também usa o título com o piso (`TurmaHoje.tsx:~124`), então o leitor de tela não recebe a contagem exata.

**O que os testes provam:**
- 1, 2 e 3 alunos no título e nos três verbos (`sinais.test.ts`).
- Sem singular no aviso, com 1 e com 2 alunos.
- Sem nome no DOM antes do "Ver quem", e com o número exato e os dois nomes depois (`TurmaHoje.test.tsx`).
- O e2e confere o novo texto e que nenhum nome aparece em Hoje.

**Pergunta de fechamento:** a tarefa não muda o que o sistema guarda sobre o aluno nem para onde envia. A resposta continua com o arquivo do titular e a `ExecucaoAgente`.

**Bloqueantes:** nenhum.

**Recomendações:**
1. No painel "Ver quem", com um aluno só, o texto do que fazer fica no plural ("mostrou a cada um", "procure cada aluno") embaixo de "Um aluno precisa de um adulto", como se vê em `…--Ver-quem--computador.png`. Ali o número exato já está na tela, então o singular voltaria sem expor nada. A decisão de texto é do `frontend-reviewer`.
2. O e2e (`e2e/professor-tutor.spec.ts`, no caso da atenção humana) poderia afirmar que `page.locator('body')` não contém "Um aluno precisa de um adulto" antes do "Ver quem". Isso trava no navegador o mesmo que o teste de componente já prova.
3. `falaDoGrupo` com `alunos: 0` escreveria "0 alunos…". Hoje a API não manda grupo vazio, mas um caso de unidade ou um tipo que exclua o zero deixaria isso explícito.
4. "Acerto por habilidade" ainda mostra contagens cruas, como "1 de 2" (`…--celular-1.png`). Isso está fora desta tarefa (11.0). Fica o registro para a revisão dela: aplicar o piso de 3 nesse bloco quando o número for de alunos.

Arquivos auditados:
- `apps/web/src/areas/professor/turmas/sinais.ts`
- `apps/web/src/areas/professor/turmas/TurmaHoje.tsx`
- `apps/web/src/areas/professor/turmas/sinais.test.ts`
- `apps/web/src/areas/professor/turmas/TurmaHoje.test.tsx`
- `e2e/professor-tutor.spec.ts`
- `packages/shared/src/atividade/atencao.ts`

## frontend-reviewer · 1ª rodada · APROVADO · 2026-12-04 17:25:34 · `tasks/prd-atencao-na-turma/8_task.md`

VEREDITO: APROVADO

Tela vista: sim (8 fotos lidas, cheia e vazia; o "Ver quem" no computador e no celular)

Estados: ok
- Com dado: nas fotos, o aviso e as duas falas dos grupos dizem "Menos de 3 alunos…", sem nome, e o painel "Ver quem" dá o número exato ("Um aluno") com o nome e a hora.
- Vazio: visto na escola vazia. "Nenhum sinal desta turma ainda" explica o próximo acontecimento, e o acerto por habilidade diz o que fazer.
- Carregando e erro: conferidos pelo código (`LoadingState` e `ErrorState` em `TurmaHoje.tsx`, não alterados nesta tarefa).

Acessibilidade: ok.
- O `aria-label` da seção e o `h2` usam o mesmo texto com o piso, então o leitor de tela não recebe o número exato antes do "Ver quem".
- A região `aria-live="polite"` e o tratamento do foco não mudaram.
- "Ver quem" mede cerca de 44 px de altura a 360 px.

Chromebook fraco: ok pelo código. A tarefa não traz leitura, lista nem imagem nova. Nenhuma tela está na lista `Rolam a 1366 × 768`, e não achei exigência de `1366` no `prd.md`. Não rodei o e2e com throttling. O caso alterado em `e2e/professor-tutor.spec.ts` mede a rolagem lateral e o `soOPainelDaAbaRola` nos projetos `chromebook` e `celular`.

Celular: ok. A 360 px não há rolagem horizontal, e o título do aviso quebra em duas linhas sem cortar. O painel vira folha de baixo, e a tabela vira cartões. Nada depende de hover.

Ação oficial protegida: sim (a tarefa não cria nem altera ação oficial).

Testes: rodei `sinais`, `TurmaHoje`, `Turma` e `aprovar` no projeto `unidade`, com 5 arquivos e 169 testes passando.

Bloqueantes: nenhum

Recomendações:
- `apps/web/src/areas/professor/turmas/sinais.ts:80` (usado em `TurmaHoje.tsx:370`): no painel com um aluno só, a foto `professora--professor-turmas-01a2426d-cb71-7283-aa3a-1dab936dac50--Ver-quem--computador.png` mostra o título "Um aluno precisa de um adulto" seguido de "mostrou a cada um… procure cada aluno pessoalmente". Dá para entender, mas soa estranho. No painel o número já é exato, então o texto poderia voltar ao singular só ali, mantendo o plural único no aviso projetado.
- `TurmaHoje.tsx`, `detalheDaHabilidade`: "Acerto por habilidade", na mesma aba projetada, ainda pode dizer "1 aluno acertou menos da metade". O RF4 inclui o acerto, e isso está previsto na 11.0. A fase não deve fechar sem ela.
- Fora do diff, na casca: a 360 px a barra de baixo mostra "FERRAMEN…" (foto `…1dab936dac50--celular-1.png`). Vale registrar para um ajuste próprio.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-04 17:25:48 · `tasks/prd-atencao-na-turma/8_task.md`

**VEREDITO: APROVADO**

**Escopo:** respeitado. Todas as subtarefas, da 8.1 à 8.6, foram feitas. Nada da 11.0 ("Acerto por habilidade", contagem abaixo da metade) foi implementado. A linha `docs/roteiro-da-demonstracao.md:248` e o `e2e/professor-turma-aberta.spec.ts:72-73`, citados na techspec §9, ficaram sem mudança, e está certo: os dois tratam do acerto por habilidade, que é da 11.0.

**Aderência à Tech Spec:** ok.
- **Piso:** o aviso de atenção humana e as falas dos grupos passam pelo `pisoDeTres` e pelo `PISO_DA_TELA_PROJETADA`, ambos de `packages/shared`.
- **Painel "Ver quem":** continua com o número exato e os nomes, como pede a decisão 3 do cabeçalho.
- **Documentos:** `docs/interface.md` 1.7 e `docs/fluxos.md` foram atualizados. A tarefa declara não ter divergência, e não achei nenhuma.

**Portão local:** carimbo válido para o código atual (typecheck, lint, segredo, dependências, unidade, alvo).

**Fotos:** na tela do computador e na do celular, o aviso aparece como "Menos de 3 alunos precisam de um adulto" e as falas como "Menos de 3 alunos travaram…" e "Menos de 3 alunos pediram a resposta pronta…", sem nome na aba Hoje. O painel "Ver quem" mostra "Um aluno precisa de um adulto" com o nome. A escola vazia não mostra o aviso. A tela não mostra nada fora do que a tarefa pede.

**Bloqueantes:** nenhum.

**Recomendações:**
1. Em `apps/web/src/areas/professor/turmas/sinais.ts:80`, o `textoDaAtencaoHumana()` ficou sem parâmetro e devolve um texto fixo. Ficaria mais claro como constante exportada, no mesmo padrão de `QUANDO_O_TUTOR_AVISA`.
2. No painel, com um aluno só, o título está no singular ("Um aluno precisa de um adulto") e o texto logo abaixo está no plural ("mostrou a cada um… procure cada aluno"). A tarefa pediu um texto só, e a mistura é aceitável. Mesmo assim, vale passar ao `frontend-reviewer` e à validação para ver se o texto do painel pode seguir o número exato do título.
3. Em `apps/web/src/areas/professor/turmas/sinais.ts:75`, `tituloDaAtencaoHumanaNoPainel(0)` devolveria "Um aluno precisa de um adulto". Hoje o painel só mostra o título quando há sinal de atenção, então isso não chega à tela. Uma condição `alunos === 1` explícita deixaria a regra legível sem depender de quem chama.
4. Em `e2e/professor-tutor.spec.ts:88-90`, o caso deixou de entrar pela tela (`prepararSemEntrar`/`abrirJaEntrando`) para caber nos 15 s do portão. O `infra-guardian` já registrou isso. Fica para a retro, como sinal de que o e2e de Hoje está ficando caro.
5. Vale levar à techspec §9 o ponto do `tenancy-guardian`: o piso de 3 é só de tela. A API continua mandando a contagem exata e os nomes, por causa do "Ver quem".

Arquivos relevantes:
- apps/web/src/areas/professor/turmas/sinais.ts
- apps/web/src/areas/professor/turmas/TurmaHoje.tsx
- e2e/professor-tutor.spec.ts
- tasks/prd-atencao-na-turma/8_task.md

## test-engineer · 1ª rodada · APROVADO · 2026-12-04 17:25:53 · `tasks/prd-atencao-na-turma/8_task.md`

VEREDITO: APROVADO

Cenários exigidos:
- Caminho feliz: na aba Hoje, quando 1 ou 2 alunos precisam de um adulto, o aviso diz "Menos de 3 alunos precisam de um adulto". Com 3 ou mais, diz o número.
- Os três tipos de grupo (`travou`, `resposta_pronta`, `duvida_repetida`) com 1, 2 e 3 alunos: com 1 ou 2, a fala começa por "Menos de 3 alunos…", com o verbo no plural.
- O texto do que fazer não diz quantos são nem usa o singular ("o aluno", "ao aluno", "um aluno"), mesmo com um aluno só.
- Positivo e negativo na mesma cena: antes do "Ver quem", nenhum nome e nenhum "2 alunos" na página; depois dele, o número exato e os dois nomes.
- Caso de borda: o mesmo aluno com dois avisos conta uma vez só.
- Casos de borda: os limites do piso, 2 e 3 alunos.
- Permissão e isolamento: não se aplicam. A tarefa só troca texto no frontend e não mexe em leitura, endpoint nem escopo. A regra de quem pode abrir o "Ver quem" continua coberta pelos testes de antes (`Turma.test.tsx`, vínculo encerrado).
- Concorrência: não se aplica.

Cobertos (todas as linhas da tabela, uma a uma, citadas pelo nome):
- `sinais.test.ts`:
  - "RF4: o título do aviso de 1 e de 2 alunos diz 'Menos de 3', e o de 3 diz o número"
  - "o título do painel 'Ver quem' diz o número exato, no singular e no plural"
  - "o que fazer fala no plural, sem dizer quantos são nem o que foi dito"
  - "RF4: o grupo de 1 e de 2 alunos em '%s' sai como 'Menos de 3', e o de 3 com o número", que roda os três tipos
- `TurmaHoje.test.tsx`:
  - "recém-aberta, com sinal de atenção de %s", com os casos `um aluno` e `dois alunos`. Ele tem a asserção nova `not.toMatch(/\b(o|ao|um) aluno\b/i)`.
  - "três avisos de dois alunos". Esse teste ainda prova que os avisos repetidos contam um aluno: sem essa conta, o aviso diria "3 alunos precisam…", que não contém "Menos de 3 alunos precisam…".
  - "três alunos: o aviso diz o número"
  - "RF4: com dois alunos…". Ele prova a cena inteira: o aviso, a fala do grupo de 2, nenhum "2 alunos" nem nome antes do clique, e o painel com o título "2 alunos precisam de um adulto" e os dois nomes.
- `professor-tutor.spec.ts`: "a atenção humana está no alto de Hoje…", com "Menos de 3", `VOCABULARIO_DE_NOTA`, `horizontalOverflow` e `soOPainelDaAbaRola`.
- `Turma.test.tsx` e `aprovar.test.ts` foram ajustados ao texto e à assinatura novos. `textoDaAtencaoHumana()` agora não recebe argumento, e o teste do vocabulário proibido continua passando por todos os textos.

Conferi os 12 blocos de mutação contra o `git diff`. Toda cláusula nova tem o seu bloco:
- `quantosNaTelaProjetada`, nos dois sentidos.
- `tituloDaAtencaoHumana` e `falaDoGrupo`.
- `tituloDaAtencaoHumanaNoPainel`, com o limite em `> 0` e em `> 2`.
- `textoDaAtencaoHumana`.
- As três trocas em `TurmaHoje.tsx`: o `aria-label` da seção, o título do aviso e o título do painel.
- O parágrafo do que fazer.

O bloco com `falha: not.toContain('Menos de 3')` fica vermelho pelo motivo certo: a primeira asserção do caso passa sob a mutação, porque é substring do texto mutado, e quem reprova é a segunda.

Rodei `npx vitest run --project unidade` sobre `sinais.test.ts`, `TurmaHoje.test.tsx`, `Turma.test.tsx` e `aprovar.test.ts`: 169 testes, todos passando. Não há `.skip`, teste comentado nem mock que esconda a regra. A rede falsa (`fakeNetwork`) só substitui a API, e a regra testada está no texto que a tela monta. Não há chamada a provedor de IA.

Bloqueantes: nenhum.

Recomendações:
1. Em `apps/web/src/areas/professor/turmas/TurmaHoje.test.tsx:265`, a asserção `toContain('3 alunos precisam de um adulto')` também passaria com "Menos de 3 alunos precisam de um adulto", porque um texto contém o outro. Hoje quem segura o caso é só o `not.toContain('Menos de 3')` da linha seguinte. Ficaria mais direto conferir o nome exato do título, `getByRole('heading', { name: '3 alunos precisam de um adulto' })`, como já faz o caso de dois alunos.
2. O e2e só monta a cena com 1 aluno de atenção humana e um grupo de 8. Valeria um grupo de 1 ou 2 em `comSinaisEUso`, para o e2e ver também a fala "Menos de 3 alunos travaram…" na tela de verdade. Hoje isso está provado só na unidade e no componente.
3. Caso de borda do domínio sem teste: dois alunos com o mesmo nome, ambos de atenção humana. O aviso diz "Menos de 3", e o "Ver quem" deveria mostrar duas linhas e o título "2 alunos". Isso mostraria que a contagem é por id e a lista não junta nomes iguais. Não bloqueia, porque a contagem por `aluno.id` já está provada pelo caso dos avisos repetidos.
4. `tituloDaAtencaoHumana(0)` não tem teste. A tela não mostra o aviso sem sinal de atenção ("o aviso some quando não há sinal de atenção"), então não há caminho que chegue lá. Um teste de unidade com 0 documentaria o limite.

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-04 18:10:32 · `tasks/prd-atencao-na-turma/8_task.md`

VEREDITO: APROVADO

Na 2ª rodada auditei o diff `.processo/ordens/8_task-r2.diff` e as fotos. A 1ª rodada não exigiu nenhuma correção, então não havia correção a conferir.

**O que o diff muda:**
- `textoDaAtencaoHumana()` virou a constante `TEXTO_DA_ATENCAO_HUMANA`, com o mesmo texto, no plural e sem número.
- Um caso de componente novo cobre dois alunos com o mesmo nome. A tela conta por id, e as fotos não mostram nenhum nome em Hoje.
- O e2e ganhou um grupo de 2 alunos, que aparece como "Menos de 3", e passou a conferir que o título do painel ("Um aluno precisa de um adulto") não aparece antes do "Ver quem".
- Uma recomendação foi registrada no `TODO.md`.

O diff não toca API, schema, DTO, log nem envio externo.

**Respostas do formato:**
- **Campos pessoais tocados:** nenhum novo. A tela lê o mesmo `sinal.aluno.id` e `sinal.aluno.nome` do contrato já aprovado. A contagem por id está em `apps/web/src/areas/professor/turmas/TurmaHoje.tsx`, e o caso que a prova está em `TurmaHoje.test.tsx`.
- **Fora da tabela de dados do docs/lgpd.md:** nenhum.
- **Autorização por objeto:** ok. O diff só mexe no front. A autorização da leitura dos sinais é a da API, que não mudou.
- **Logs:** limpos. O diff não adiciona nenhum log.
- **Auditoria:** presente. Nenhuma ação nova a exige, porque a leitura é do professor da turma, e não de coordenação ou rede.
- **Envio externo:** nenhum.
- **Seed/fixture:** sintético. São "Aluno sintético NN", `alunoDoLote(n)` e um homônimo com id `id(905)`. As fotos mostram "Colégio sintético da vitrine", "Professora Sintética Helena" e "Aluno Sintético Caio".

**Fotos da tela:**
- **`.processo/vitrine/professora--professor-turmas-01a2426d-cb71-7283-aa3a-1dab936dac50--computador.png`:** Hoje mostra só "Menos de 3 alunos precisam de um adulto", a hora e o que fazer. Não aparece nome nem o que foi dito, e nada abre a conversa. Cumpre D34, D36 e RF4.
- **`.processo/vitrine/professora--professor-turmas-01a2426d-cb71-7283-aa3a-1dab936dac50--Ver-quem--computador.png`:** os nomes aparecem só no painel "Ver quem", aberto pela professora da turma. Aparecem só o fato e o lugar ("Travou na questão 1…", "Pediu a resposta pronta…"), sem conteúdo de conversa. O título do painel tem o número exato. É o esperado.
- **`.processo/vitrine/vazia--professora--professor-turmas--Abrir-a-turma--celular.png`:** com a escola vazia, nada aparece além dos estados vazios.

**Pergunta de fechamento:** a resposta não muda em relação à 1ª rodada. O diff não cria nenhum dado nem envio que o arquivo do titular deixe de alcançar.

Bloqueantes: nenhum.

Recomendações:
1. A divergência entre o título no singular e o texto no plural no painel, com um aluno só, já está registrada no `TODO.md` com dono. Não há nada a acrescentar.

## infra-guardian · 2ª rodada · APROVADO · 2026-12-04 18:10:42 · `tasks/prd-atencao-na-turma/8_task.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum. A mudança desde a 1ª rodada fica toda na tela do professor (`apps/web`). Ela troca `textoDaAtencaoHumana()` pela constante `TEXTO_DA_ATENCAO_HUMANA` e acrescenta casos de componente e de e2e com dados simulados. Não muda rota, consulta, job, polling nem chamada de modelo.
Rate limit: ok. Nada mudou nesta rodada.
Fila e prioridade: ok. Nada mudou nesta rodada.
Concorrência: protegida. Não há escrita nova.
Índice e paginação: ok. Não há query nova.
Degradação de IA: não se aplica.
Migration: não se aplica.
Métrica e alerta: ok nesta rodada. Nenhum código novo no caminho quente. A pendência da 1ª rodada (métrica de latência e erro de `/atencao`, da ficha e de `/evolucao`) segue registrada em `TODO.md`.
Bloqueantes: nenhum. A 1ª rodada não exigiu correção, então não há nada a conferir.
Recomendações: nenhuma nova.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-04 18:10:44 · `tasks/prd-atencao-na-turma/8_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta rodada. A diff só mexe em textos e testes da aba Hoje, mais o TODO. Todos com autor humano? Sim, porque a diff não escreve nada em Nota.
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok. A diff não traz saída de IA nova que chegue ao aluno.
Supervisão do tutor: ok. A atenção humana continua no alto de Hoje sem nome. Os nomes só aparecem no "Ver quem", e a contagem é feita por id do aluno, não por nome (`apps/web/src/areas/professor/turmas/TurmaHoje.tsx:89`). Um teste novo cobre dois alunos com o mesmo nome. O e2e passou a cobrir também o grupo de 2 alunos ("Menos de 3") e confere que o título do painel não aparece antes do "Ver quem".
Autonomia declarada e visível: sim. Na escola vazia, Hoje mostra "O que o Tutor faz sozinho, e o que você vê aqui" (foto `vazia--professora--professor-turmas--Abrir-a-turma--computador.png`).
Bloqueantes: nenhum

O que conferi nesta rodada, em relação à 1ª:
- **A troca de `textoDaAtencaoHumana()` pela constante `TEXTO_DA_ATENCAO_HUMANA` não deixou nenhuma chamada antiga.** O caso da regra 70, item 7, em `apps/web/src/areas/professor/turmas/sinais.test.ts:67`, continua cobrindo o texto. Ele tirou a chamada explícita, mas a constante agora é uma string exportada e entra pela varredura de `Object.values(textos)`. O vocabulário de ociosidade e emoção continua barrado.
- **Fotos.**
  - `professora--...--computador.png`: o aviso diz "Menos de 3 alunos precisam de um adulto", sem nome. O Tutor aparece com o selo "IA". Não há nota nem relógio de "há X minutos".
  - `professora--...--Ver-quem--computador.png`: o painel diz quem precisa de um adulto sem mostrar o que foi dito, e não há caminho para a conversa.
  - `professora--...--celular-2.png`: mostra só uma contagem por habilidade, sem nota nem conceito.
  - Não vi nada que induza uso nem que dificulte sair.

Recomendações:
- O singular e o plural misturados no painel "Ver quem" com um aluno só ("Um aluno precisa de um adulto", seguido de "mostrou a cada um", em `apps/web/src/areas/professor/turmas/sinais.ts:80`) já estão anotados no `TODO.md`. Dá para ver na foto `professora--professor-turmas-01a2426d-cb71-7283-aa3a-1dab936dac50--Ver-quem--computador.png`. Não bloqueia.
- A recomendação da 1ª rodada sobre a techspec §9 foi recusada com justificativa em `tasks/prd-atencao-na-turma/8_task.md`. A justificativa é aceitável: o piso de 3 é só da tela, e a API continua mandando o nome para o "Ver quem", como a decisão 3 da techspec já registra.

Arquivos relevantes:
- apps/web/src/areas/professor/turmas/sinais.ts
- apps/web/src/areas/professor/turmas/TurmaHoje.tsx
- apps/web/src/areas/professor/turmas/TurmaHoje.test.tsx
- e2e/professor-tutor.spec.ts

## frontend-reviewer · 2ª rodada · APROVADO · 2026-12-04 18:10:47 · `tasks/prd-atencao-na-turma/8_task.md`

VEREDITO: APROVADO

Tela vista: sim (8 fotos lidas, cheia e vazia)

Estados: ok. Com dado e vazio foram vistos nas fotos. Carregando e erro não aparecem na vitrine; o diff não toca neles, e no código o painel mantém o `LoadingState` e a mensagem de erro que aponta para "Tentar de novo", que o e2e de `professor-tutor.spec.ts` aciona.

Rodada nova (diff desde a 1ª):
- Não havia correção exigida.
- Em tela, a única mudança é `textoDaAtencaoHumana()` virar a constante `TEXTO_DA_ATENCAO_HUMANA`, com o mesmo texto, usada no aviso e no painel. A busca não achou referência ao nome antigo.
- O teste da regra 70, item 7, em `sinais.test.ts` continua cobrindo o texto, porque a constante exportada entra por `Object.values(textos)`.
- O resto são testes (caso dos homônimos, grupo de 2 no e2e, título do painel fora da página antes do "Ver quem"), a linha no `TODO.md` e o arquivo da tarefa. Não rodei os testes.
- Os caminhos `apps`, `e2e`, `docs` e `packages` da árvore não diferem do commit `ae5bb20` do diff.

O que as fotos mostram:
- Em Hoje, o aviso e as falas dos grupos dizem "Menos de 3 alunos…", sem nome de aluno.
- O "Ver quem" mostra "Um aluno precisa de um adulto", com nome e hora.
- As saídas do Tutor levam a marca "IA".
- Na escola vazia, o estado vazio diz o que vai aparecer ali e quando.
- O `prd.md` não cita 1366, e nenhuma tela está na lista das que rolam.

Acessibilidade: sem mudança neste diff. A região do aviso segue rotulada e dentro de `aria-live`, e o "Ver quem" é um botão com altura de cerca de 44 px na foto.

Chromebook fraco: sem requisição, dependência ou lista nova. Não medi com throttling de rede e de CPU nesta rodada.

Celular: ok em 360 px nas fotos, sem rolagem horizontal nem conteúdo cortado no miolo. As cartas dos sinais quebram o texto corretamente, e a tabela do painel vira lista. A barra de baixo no meio das fotos compridas é efeito da captura de página inteira.

Ação oficial protegida: sim (a aba não tem ação oficial, e o diff não cria nenhuma).

Bloqueantes: nenhum

Recomendações:
- No painel "Ver quem" com um aluno só, o título está no singular e o texto abaixo no plural ("mostrou a cada um", "procure cada aluno"). A foto `.processo/vitrine/professora--professor-turmas-01a2426d-cb71-7283-aa3a-1dab936dac50--Ver-quem--computador.png` mostra isso. O texto é o de `apps/web/src/areas/professor/turmas/sinais.ts:80`, usado em `TurmaHoje.tsx:370`. Já está no `TODO.md`, com o Arquiteto como dono.
- O corte de "FERRAMEN…" na barra de baixo a 360 px é da casca, fora deste diff, e o arquivo da tarefa informa que já está no `TODO.md`.

## test-engineer · 2ª rodada · APROVADO · 2026-12-04 18:11:09 · `tasks/prd-atencao-na-turma/8_task.md`

VEREDITO: APROVADO

Cenários exigidos:
- **Caminho feliz:** o aviso de atenção humana e as falas dos grupos dizem "Menos de 3" quando são 1 ou 2 alunos, e o número quando são 3 ou mais. O "Ver quem" mostra o número exato e os nomes.
- **Bordas:** um aluno com vários sinais conta uma vez, porque a contagem é por id. Dois alunos com o mesmo nome contam dois e aparecem em duas linhas. Grupo de 2 na fala do Tutor. Os três verbos do grupo.
- **Permissão:** nenhum nome em Hoje antes do "Ver quem". O título do painel, com o número exato, também não aparece na página antes do clique.
- **Isolamento:** não se aplica. A tarefa só muda texto de tela, e a API não mudou.

Cobertos (nesta rodada, conferi o diff desde a 1ª rodada):
- **A troca de `textoDaAtencaoHumana()` pela constante `TEXTO_DA_ATENCAO_HUMANA`:** o teste da regra 70, item 7, em `sinais.test.ts`, tirou a chamada explícita. A constante continua coberta, porque o `Object.values(textos)` pega todo texto exportado. Os dois blocos de mutação desse texto foram reescritos para a constante e continuam válidos.
- **O caso novo "dois alunos com o mesmo nome contam dois"**, em `TurmaHoje.test.tsx`:
  - O bloco novo troca a contagem por id (`sinal.aluno.id`) pela contagem por nome (`sinal.aluno.nome`), em `TurmaHoje.tsx:89`.
  - Essa mutação mata o caso: a contagem cai para 1 e o título do painel vira "Um aluno precisa de um adulto", em vez do "2 alunos" que o teste pede.
  - O aviso continuaria "Menos de 3", e por isso só a asserção do painel distingue. É a que está lá.
  - A asserção das duas linhas da lista prova que nomes iguais não se juntam: a lista usa `key={sinal.id}`, em `TurmaHoje.tsx:365`.
- **"Três alunos: o aviso diz o número":** passou a conferir o título pelo papel (`getByRole('heading', { name: '3 alunos…' })`). O bloco de mutação foi atualizado para esse ponto de falha.
- **O e2e agora tem um grupo de 2** (`grupoDeDois`) e confere "Menos de 3 alunos travaram na questão 4…" na lista de sinais. Ele também confere que "Um aluno precisa de um adulto" não está na página antes do "Ver quem". O parâmetro só vale no caso que precisa dele, então os outros casos não mudam.
- **Tabela de testes:** a linha nova (homônimos) e a linha do e2e, ampliada, citam o caso pelo nome. A seção "Mutações" diz 13 blocos, e há 13.
- **Rodada:** `npx vitest run` de `sinais.test.ts`, `TurmaHoje.test.tsx` e `aprovar.test.ts`: 4 arquivos, 161 testes, todos verdes. O e2e não rodei. Sem `.skip`, sem mock que esconda a regra, sem IA nem concorrência no escopo.

Bloqueantes: nenhum.

Recomendações:
- **O que a 1ª rodada recusou foi recusado com motivo verificável.** Sobre o `alunos: 0`, o contrato tem `min(1)` em `packages/shared/src/tutor/sinal.ts`. Sobre o `tituloDaAtencaoHumana(0)`, o bloco só aparece com `alunosQuePrecisam > 0`, em `TurmaHoje.tsx:122`. Nada a acrescentar.
- **O singular e o plural misturados no painel "Ver quem" com um aluno só** já estão no `TODO.md`, com dono.

Arquivos auditados:
- .processo/ordens/8_task-r2.diff
- tasks/prd-atencao-na-turma/8_task.md
- apps/web/src/areas/professor/turmas/TurmaHoje.tsx
- apps/web/src/areas/professor/turmas/TurmaHoje.test.tsx
- apps/web/src/areas/professor/turmas/sinais.test.ts
- e2e/professor-tutor.spec.ts

## revisor-geral · 2ª rodada · APROVADO · 2026-12-04 18:11:11 · `tasks/prd-atencao-na-turma/8_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependências, unidade, alvo)
Bloqueantes: nenhum

Esta rodada auditou só o diff desde a 1ª rodada aprovada, que não tinha correção exigida, e as fotos.

- **Texto do que fazer:** a função `textoDaAtencaoHumana()` virou a constante `TEXTO_DA_ATENCAO_HUMANA`. Não sobrou nenhuma referência à função antiga em `apps`, `e2e` nem `docs`. O nome segue o padrão das constantes que o arquivo já tem (`QUANDO_O_TUTOR_AVISA`, `PISO_DA_TELA_PROJETADA`). O teste da regra 70, item 7, continua cobrindo o texto: agora ele entra pela varredura das exportações de texto do arquivo.
- **Homônimos:** o caso novo em `TurmaHoje.test.tsx` prova que a contagem vai por id (`TurmaHoje.tsx:89`). A mutação de id para nome está registrada no `8_task.md`. A lista do painel usa `key={sinal.id}`, então dois nomes iguais aparecem em duas linhas.
- **e2e:** o grupo de 2 só entra no caso que o confere. Também há uma verificação nova de que o título do painel, "Um aluno precisa de um adulto", não aparece na página antes do "Ver quem". As duas coisas cabem no RF4.
- **`TODO.md` e `8_task.md`:** a recomendação da 1ª rodada (singular e plural misturados no painel) foi anotada com dono. O `TODO.md` está na lista de arquivos da tarefa. As recusas têm motivo, e os motivos que cheguei a conferir procedem: o contrato exclui grupo com zero alunos (`alunos: z.number().int().min(1)`), e o bloco do painel só aparece com `atencao.length > 0`.
- **Fotos:** batem com o RF4. Em Hoje, o aviso no alto diz "Menos de 3 alunos precisam de um adulto", sem nome. No "Ver quem", o título dá o número exato e aparece o nome. Na escola vazia, sem sinal, o aviso não aparece.

Recomendações:
- Dúvida que vem de antes desta tarefa: a lista do "Ver quem" mostra uma linha por aviso, não por aluno (`TurmaHoje.tsx:364`). Já o título conta alunos únicos (`TurmaHoje.tsx:89`). Um aluno com dois avisos aparece em duas linhas sob o título "Um aluno precisa de um adulto". Pode ser intencional, porque cada linha traz a hora do aviso. Vale confirmar com o Arquiteto se a lista não deveria agrupar por aluno.
- A 360 px, a barra de baixo cobre um trecho do conteúdo de Hoje (`vazia--professora--professor-turmas--Abrir-a-turma--celular.png`). É da casca e cabe ao `frontend-reviewer`; o corte do "FERRAMEN…" já está no `TODO.md`. Fica só o registro.

Arquivos relevantes:
- apps/web/src/areas/professor/turmas/sinais.ts
- apps/web/src/areas/professor/turmas/TurmaHoje.tsx
- apps/web/src/areas/professor/turmas/TurmaHoje.test.tsx
- e2e/professor-tutor.spec.ts
- tasks/prd-atencao-na-turma/8_task.md
