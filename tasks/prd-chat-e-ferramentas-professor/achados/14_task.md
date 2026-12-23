# Achados das revisões — `tasks/prd-chat-e-ferramentas-professor/14_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-23 07:02:51 · `tasks/prd-chat-e-ferramentas-professor/14_task.md`

VEREDITO: APROVADO

Auditoria por leitura do diff, dos testes e das 16 fotos. Não rodei os testes.

**Caminhos de escrita em Nota:** nenhum. Não existe tabela `nota` nesta fatia (`packages/core/src/db/schema/correcao.ts:13`), e a tarefa não cria caminho novo. A geração do cartão grava só o artefato e a linha `artefato_gerado` na conversa. Todos com autor humano? Sim; não há escrita a contestar.

**Decisão autônoma sobre aluno:** ausente.

**Aprovação registrada:** ok.
- A tarefa não mexe em `entrega`, na validação do lote nem em "Aplicar à turma".
- O que o cartão gera vai para Criados, e só chega à turma por ato da professora.
- A linha nova traz, junto do link, "É um rascunho: revise antes de usar com a turma." (`apps/web/src/areas/professor/assistente/ArtefatoNaConversa.tsx:21`). Isso atende o que pedi na 4.0.
- A exceção do tutor (D47) não se estendeu a outro agente.

**Supervisão do tutor:** ok. O módulo do tutor não foi tocado.

**Autonomia declarada e visível:** sim, sem mudança nesta tarefa.

**Outros pontos conferidos:**
- **Discursiva e redação (D55):** a linha guarda só o título, a ferramenta e o id do artefato. A sentinela do aluno (`apps/api/src/atividade/discursiva/sentinela.int.test.ts:93`) agora lê a conversa pelo id e continua cobrindo a leitura. Nenhuma foto mostra nota, conceito ou sugestão de nota.
- **Conversa do professor (regra 70, item 8):** a saída de `GET /assistente/conversa` reduz a superfície. A coordenação e as outras sessões testadas seguem recebendo 404 na leitura por id.
- **Marca de IA nas fotos:** toda linha do Assistente sai com o nome de função e o selo "IA", e o rodapé diz "Nada chega à turma sem você aprovar".
- **Uso e saída (D59):** nada começa sozinho, "Usar a ferramenta" e "Só conversar" têm o mesmo peso, e a linha nova não puxa a rolagem.

**Bloqueantes:** nenhum.

**Recomendações:**
- **O aviso de rascunho é fixo.** `apps/web/src/areas/professor/assistente/ArtefatoNaConversa.tsx:21` diz "É um rascunho" mesmo quando a professora já revisou e aplicou a atividade, porque a linha não conhece o estado do artefato. Um texto que não envelhece resolve, por exemplo "Feito pela IA: revise antes de usar com a turma." Foto: `.processo/vitrine/mesa14--1-conversa-com-o-que-foi-criado--computador.png`.
- **"Rascunho" já tem outro sentido no produto.** Em `apps/web/src/areas/professor/artefatos/Artefato.tsx:226`, a palavra marca o PDF da versão adaptada que espera aprovação. O mesmo ajuste de texto evita a confusão.
- **Frase vencida na Tech Spec.** Em `tasks/prd-chat-e-ferramentas-professor/techspec.md` §9, ainda consta que a rota antiga "fica na API até a 14.0". Como ela sai aqui, vale passar para o passado.

## revisor-geral · 1ª rodada · REPROVADO · 2026-12-23 07:04:24 · `tasks/prd-chat-e-ferramentas-professor/14_task.md`

```
VEREDITO: REPROVADO
Escopo: respeitado
Aderência à Tech Spec: divergência em cenarios.md §3 ("linha do que o cartão gerou") e docs/interface.md 1.1
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
```

**Bloqueantes**

1. **O resultado sai da tela na hora em que fica pronto.** O ponto é `apps/web/src/areas/professor/assistente/Conversa.tsx:166`, `:184`, `:253-258` e `:284`.
   - **O que está errado:** a tarefa escreveu em `docs/interface.md:177` que "quem está lendo o resultado no cartão continua nele". O `cenarios.md:138` e o docblock de `marcaDoFim` (`conversa.ts:81`) dizem o mesmo. A tela faz o contrário. A linha nova entra acima do cartão, e nada compensa a posição.
   - **O que as fotos mostram, a 1366 × 768:**
     - Em `mesa14--4-cartao-gerando--computador.png`, o cartão começa perto de 380 px e está inteiro à vista.
     - Em `mesa14--5-gerado-cartao-e-linha--computador.png`, "monta mais uma" está na mesma altura. A rolagem não mudou, mas o cartão desceu para cerca de 566 px.
     - A área visível termina em cerca de 578 px. Sobra só a borda do cartão, e nada do resultado aparece.
   - **Não é efeito da captura:** a sonda do `frontend-reviewer`, que não rola a tela, dá o mesmo em `/tmp/claude-1000/s/122925220247/scratchpad/frontend-reviewer-r1/computador-longa-depois.png`. No celular o cartão também é empurrado, e só o começo do resumo do pedido fica visível (`celular-longa-depois.png`).
   - **Quando acontece:** nas gerações que gravam a linha na conversa, quando a professora espera no "Gerando…". O defeito nasce nesta tarefa.
   - **Por que os testes não pegaram:** `conversa.test.ts:86` só compara a marca de rolagem. O e2e (`e2e/professor-conversa.spec.ts:659`) só conta links e confere que a página não rola.
   - **Correção exigida:**
     - Quando a geração do cartão aberto conclui e a linha entra, o cartão fica à vista pelo começo ou mantém a posição que tinha.
     - Quem rolou para outro ponto da conversa não pode ser puxada.
     - Incluir um caso de e2e, nos dois perfis, que meça a posição do cartão depois de a linha aparecer, com a mutação correspondente.
     - Se a escolha for outro comportamento, ele precisa ser declarado como divergência, com `cenarios.md` §3, `docs/interface.md` 1.1 e o docblock corrigidos.

**Recomendações**

- **Adaptação não documentada:** `docs/interface.md:169-174` diz que o cartão de uma conversa nascida "gera com o id dela" e que a conversa "ganha a linha do que foi criado". A Adaptação não faz nenhum dos dois, porque está fora do escopo. Vale registrar a exceção ali.
- **Conversa apagada em outra aba (para a 10.0):** agora que o cartão manda o `conversaId`, gerar numa conversa apagada mostra no cartão "Não encontramos o que você procurou. Confira o endereço…". O `cenarios.md` §3 só prevê a releitura da conversa ao enviar e ao renomear. Falta incluir o gerar.
- **Limpeza de teste:** em `Ferramenta.test.tsx:333`, as gerações das conversas só são apagadas no fim do caso. Se uma asserção falhar antes, o estado vaza. É o mesmo padrão que a tarefa corrigiu em `Conversa.test.tsx` com `'nova'`, e deve ir para o `beforeEach`.
- **Fotos repetidas:** `mesa14--5-*` e `mesa14--6-*` são o mesmo arquivo, nos dois tamanhos. Na próxima rodada, uma delas deveria mostrar o resultado do cartão.

## frontend-reviewer · 1ª rodada · AJUSTES NECESSÁRIOS · 2026-12-23 07:04:27 · `tasks/prd-chat-e-ferramentas-professor/14_task.md`

VEREDITO: AJUSTES NECESSÁRIOS

Tela vista: sim (16 fotos, cheia e vazia; a conversa só existe cheia). Medi também o fim da geração no ambiente de teste, com a API simulada.

Estados: ok. Carregando e erro conferidos pelo código. O vazio de Ferramentas convida e já traz o formulário. A turma que a professora não acompanha mais tem a frase própria, sem link.

Acessibilidade: ok. A linha é assinada, com o selo "IA" e o aviso de rascunho. O alvo do link é suficiente e o título sem espaços quebra bem. Há uma recomendação sobre o nome dos links.

Chromebook fraco: a 1366 × 768 a página não rola, mas o resultado gerado sai da área visível (bloqueante abaixo). A única leitura nova é a da conversa ao concluir o cartão.

Celular: sem rolagem horizontal a 360 px. O mesmo defeito do resultado aparece aqui.

Ação oficial protegida: sim. Nada oficial é criado nesta tarefa, e o artefato nasce como rascunho.

Bloqueantes:

1. **A linha do artefato empurra o cartão para fora da vista quando a geração termina.**
   - **Onde:** `apps/web/src/areas/professor/assistente/Conversa.tsx:253` (a linha entra entre as mensagens) e `:285` (o cartão vem depois de todas elas).
   - **O que se vê:** nas fotos `.processo/vitrine/mesa14--5-gerado-cartao-e-linha--computador.png` e `--celular.png`, sobra só a borda ou o topo do cartão onde antes estava o "Gerando…".
   - **Medido a 1366 × 768, na conversa longa:** o topo do cartão vai de 378 px para 565 px, e a área das mensagens termina em 578 px. Ficam 13 px de um cartão de 407 px.
   - **Medido a 360 × 740:** o topo vai de 75 px para 315 px, e ficam cerca de 90 px visíveis.
   - **Fotos da medição:** `computador-longa-depois.png` e `celular-longa-depois.png`, em `/tmp/claude-1000/s/122925220247/scratchpad/frontend-reviewer-r1/`.
   - **Efeito:** a professora espera a geração e, quando termina, não vê o resultado, as fontes, "Abrir o artefato" nem "Exportar em PDF".
   - **Contradiz:** `docs/interface.md:177` ("A linha não puxa a rolagem: quem está lendo o resultado no cartão continua nele") e o `cenarios.md` §3. O teste de `marcaDoFim` prova só que não há rolagem, e é justamente sem rolar que o cartão desce.
   - **Correção exigida:** o cartão tem de continuar onde estava quando a linha chega. Há duas saídas:
     - desenhar depois do cartão aberto a linha do artefato que ele está mostrando;
     - ou, com a geração concluída, repor o topo do cartão na área visível quando a linha entra.
   - **Teste exigido:** em `e2e/professor-conversa.spec.ts`, nos dois perfis, medir o topo do cartão em relação à área visível antes de concluir e depois de "Abrir em Criados" aparecer. `toBeVisible` não serve, porque passa com o cartão fora da janela.

Recomendações:

- `apps/web/src/areas/professor/assistente/memoria-do-professor.ts:70`: quando o cartão de `/conversa` já mandou gerar e o `202` chega, a tela vai para a conversa nascida e o "Gerando…" some sem aviso. A volta é só por "Voltar ao pedido", no Início. A janela é curta (o `POST` ainda no ar). Sugiro não trocar de endereço quando o cartão fica.
- `apps/web/src/areas/professor/assistente/ArtefatoNaConversa.tsx`: vários links "Abrir em Criados" têm o mesmo nome para o leitor de tela. Incluir o título no nome acessível.
- "Gerar atividade" continua meio coberto quando o cartão abre a 1366 × 768 (`mesa14--3-cartao-aberto--computador.png`). Já está no `TODO.md`.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-23 07:06:43 · `tasks/prd-chat-e-ferramentas-professor/14_task.md`

VEREDITO: APROVADO

**Tabelas verificadas:** nenhuma tabela nova e nenhuma migration na tarefa.
- `thread_agente` muda só no comentário do schema. Continua com `escola_id`, `ano_letivo_id`, FK composta com a escola e id `uuidv7`.
- `mensagem_agente`, `execucao_agente` e `artefato` são só lidas ou gravadas pelos caminhos que já existiam.

**Queries verificadas:**
- **`ConversaRepository`:** `conversaEmUso` e `#emUso` saíram, sem consumidor restante. `lista`, `resumo`, `propria`, `renomear`, `delete` e `anteriores` seguem filtrando por escola e usuário da sessão (`#daDona`). `saveDoAgente` segue passando por `#exigirDono`.
- **`conversaId` do cartão:** a web passa a enviá-lo no corpo. `#conversaDoCartao` confere o dono antes do ano, da turma e do material. `anotarNaConversa` confere de novo, com trava, na conclusão. Conversa alheia responde `NAO_ENCONTRADO`, e nunca "ano encerrado". O id não decide escopo.
- **`ArtefatoRepository.alcancados`:** filtra por escola, ano e vínculo confirmado. O artefato fora do alcance sai com `artefatoId` nulo.
- **`GET /v1/assistente/conversa`:** a rota saiu e responde 404. Nenhum endpoint aceita `escolaId` ou `usuarioId`. Não há `@Unscoped()` nem consulta de rede na tarefa.
- **Memória da aba:** a geração por conversa fica em `createTabStore`, esvaziada na troca de sessão. O `202` atrasado da escola A não escreve na escola B (`aceitarEnvio` sobre lugar vazio).

**Teste de isolamento:** presente e efetivo.
- **Cláusula de escola:** o caso "no contexto de outra pessoa, a colega ou a escola B com o usuário da dona" (`apps/api/src/assistente/assistente.int.test.ts:1563`) quebra sem ela, porque repete o mesmo usuário em outra escola.
- **Cláusula de dono:** a colega, no mesmo caso, e os casos por rota da linha 1669 quebram sem ela.
- **Cartão:** "gerar na conversa de outra pessoa é NAO_ENCONTRADO" e o caso de ano encerrado cobrem o `conversaId` enviado pelo cliente.
- **Troca de escola na web:** coberta em `e2e/professor-conversa-geracao.spec.ts`, que li e não executei.
- **Execução:** `assistente.int.test.ts` e `cartao-na-conversa.int.test.ts` passaram, 147 de 147, na única rodada sem outro Vitest ativo. As rodadas anteriores dos arquivos inteiros falharam em casos variados de fila, modelo e limite de pedidos. Atribuo isso a outros processos rodando os mesmos arquivos no mesmo ambiente.

**Bloqueantes:** nenhum

**Recomendações:**
- **`apps/api/src/assistente/assistente.int.test.ts:315`:** a asserção `conversaDe(a.colega, '?antes=…')` ficou vazia. O auxiliar novo volta sem ler mensagem quando a pessoa não tem conversa, e o resultado repete o da linha 312. Tire-a, ou troque por uma leitura pela rota com o id da conversa de A.
- **`apps/api/src/assistente/assistente.int.test.ts:311`:** o comentário "têm a própria thread, vazia" não descreve mais o caso. Agora elas não têm conversa nenhuma na lista.
- **`apps/api/src/assistente/assistente.int.test.ts:309`:** o caso de isolamento depende da conversa gravada por casos anteriores do arquivo e falha quando roda filtrado. Criar a própria conversa no início dele resolve.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-23 07:07:22 · `tasks/prd-chat-e-ferramentas-professor/14_task.md`

```
VEREDITO: APROVADO
Caminho quente tocado: IA (geração pelo cartão, fila `ferramenta`)
Rate limit: ok
Fila e prioridade: ok
Concorrência: protegida
Índice e paginação: ok
Degradação de IA: ok
Migration: não se aplica
Métrica e alerta: ok
Bloqueantes: nenhum
```

**O que sustenta cada item**
- **Rate limit:** 12 pedidos de IA por minuto por pessoa e 120 por escola, contados no Redis antes de gravar a execução. Nada é contado por IP.
- **Fila:** `generate` e `generateRubrica` respondem `202` e a geração segue na fila `ferramenta`. A tarefa não põe trabalho novo dentro do request.
- **Clique duplo:** `comecarEnvio` barra o segundo envio em cada conversa, e a `chaveEnvio` garante a idempotência no servidor.
- **Conversa expurgada antes de o cartão concluir:** o artefato é gravado, sem erro e sem linha na conversa. O caso novo cobre a atividade e a rubrica.
- **Query:** nenhuma nova. A que saiu (`conversaEmUso`) não tem mais chamador. A releitura ao fim da geração usa a leitura paginada, com o índice `(escola_id, thread_id, id)`.
- **Teste de carga:** nenhum cenário em `infra/` chama a rota que saiu, e o caminho da geração no servidor não mudou.

**Testes que rodei**
- Unidade: 366 de 366 passaram (conversa, ferramentas, ciclo de execução, `packages/shared`, contratos).
- Integração, em `cartao-na-conversa.int.test.ts` e `assistente.int.test.ts`: 147 de 147 passaram, sem outra corrida ao mesmo tempo.
- Minhas corridas anteriores desses dois arquivos falharam, cada vez em casos diferentes. Vi outro revisor rodando os mesmos arquivos no mesmo banco e na mesma fila durante uma delas. Se alguém relatou falha neles por volta das 07:04, repita com o ambiente livre antes de tratar como defeito.
- Não rodei o e2e.

**Recomendações**
- **Aba aberta durante a subida:** em `docs/runbook.md`, seção "Subir o código da F7", falta dizer que a API nova já não tem `GET /v1/assistente/conversa`. A aba aberta com a web anterior recebe 404 na conversa até recarregar. Basta uma frase. A `techspec.md` §7c só cita o caso do `202`.
- **Vagas da escola (para o piloto):** a mesma ferramenta agora pode gerar em várias conversas ao mesmo tempo. Uma professora sozinha consegue ocupar as 4 vagas `ferramenta` da própria escola (`VAGAS_ESCOLA_FERRAMENTA=4`), e as colegas esperam. Outras escolas não são afetadas, e antes já dava para chegar a 4 com ferramentas diferentes. Vale acompanhar a espera da fila por escola.

## test-engineer · 1ª rodada · APROVADO · 2026-12-23 07:08:06 · `tasks/prd-chat-e-ferramentas-professor/14_task.md`

VEREDITO: APROVADO

A unidade alterada passa: 14 arquivos, 300 testes. `cartao-na-conversa.int.test.ts` e `assistente.int.test.ts` passam com a fila livre: 147 de 147.

Nas duas primeiras rodadas de integração tive 20 e 7 vermelhos. O conjunto de falhas mudou de uma para a outra. Na segunda, confirmei o `tenancy-guardian` rodando `assistente.int.test.ts` sobre a mesma fila do Redis de teste. Sozinhos, os dois arquivos passaram inteiros, então trato os vermelhos como interferência, e não como defeito. Não rodei os e2e: li os casos e confio no portão da tarefa para o verde deles.

**Cenários exigidos:** as 13 linhas da tabela do documento, mais permissão, isolamento e concorrência (vindos da 4.0) e a volta da rota removida.

**Cobertos:** todos.
- **Tabela:** cada linha tem o caso citado pelo nome, com asserção sobre o resultado (corpo do `POST`, link, ausência do "Gerando…", artefato no banco).
- **Mesma ferramenta em duas conversas e na página Ferramentas:** unidade e e2e. O `irPara` navega por `pushState`, então a memória da aba sobrevive e a prova vale.
- **Recomeço (segunda pessoa e troca de escola):** o `202` fica preso, e a ausência só é afirmada depois de `data-202-lido`. Os casos falhariam se a geração não saísse com a sessão.
- **Conversa expurgada antes de o cartão concluir:** atividade e rubrica, com o job segurado e a linha apagada do banco.
- **Rota que saiu:** 404 para a professora que tem conversa. Os outros usos passaram para a lista e a leitura por id sem perder força, e `sentinela.int.test.ts` e `volta-da-f6f.int.test.ts` conferem 200.
- **Permissão, isolamento e concorrência:** colega, coordenação e escola B recebem `NAO_ENCONTRADO` sem execução. Também há quatro cliques com a mesma chave, concluir × concluir e apagar × concluir.
- **Mutações:** o `--faltando` lista só os dois termos de estreitamento de tipo, com motivo aceitável. Nenhuma condição nova ficou sem bloco.
- **Proibidos:** nenhum `.skip`, teste comentado ou provedor pago.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **Cartão que passa à conversa nascida e só então gera.** `Conversa.test.tsx:809` prova que o cartão passa, mas não que o `POST` seguinte leva o `conversaId` novo. O componente não é remontado, e só a dependência `[conversa]` em `memoria-do-professor.ts:117` garante isso. Basta clicar em "Gerar" no fim do caso e conferir o corpo.
2. **"Tentar de novo" de uma geração que falhou dentro da conversa.** Nenhum caso afirma que a repetição mantém o `conversaId`. Hoje funciona, porque usa a mesma função de envio.
3. **Proposta sem resposta seguida de uma linha de artefato.** `propostaQuePergunta` (`conversa.ts:103`) olha a última mensagem, e não a última fala. Se a professora ignora a proposta e gera pelo menu "Ferramenta", a pergunta perde os botões. Pela leitura do código é defensável, mas falta decidir e escrever um caso de unidade.
4. **Espera do `202` repetida.** `e2e/professor-ferramentas.spec.ts:600-609` mantém uma cópia do que agora é `soltarEEsperarO202Lido(page, segura.abrir, '/rubrica/gerar')`, em `e2e/support/o-202-lido.ts`.
5. **Revisores em paralelo na mesma fila de teste.** Dois `vitest` de integração ao mesmo tempo roubam jobs um do outro e dão vermelho falso. Vale registrar para a retro: um ambiente por revisor, ou uma trava.

Arquivos relevantes:
- `apps/web/src/areas/professor/assistente/memoria-do-professor.ts`
- `apps/web/src/areas/professor/assistente/conversa.ts`
- `apps/web/src/areas/professor/assistente/Conversa.test.tsx`
- `e2e/professor-ferramentas.spec.ts`
- `e2e/support/o-202-lido.ts`

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-23 08:11:32 · `tasks/prd-chat-e-ferramentas-professor/14_task.md`

```
VEREDITO: APROVADO
Caminhos de escrita em Nota: nenhum (não há tabela `nota` nem `lancadaPor` gravado no código; o diff não cria nada disso) — todos com autor humano? sim (não há escrita)
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok (o cartão gera em Criados e nada vai à turma sem a professora; entrega, auditoria e exceção do tutor não mudaram)
Supervisão do tutor: ok (nenhum arquivo do tutor mudou)
Autonomia declarada e visível: sim (governança e catálogo de agentes não mudaram)
Bloqueantes: nenhum
Recomendações:
- O aviso "É um rascunho" é fixo, mesmo depois de a atividade ser revisada e aplicada (minha recomendação da 1ª rodada). Já está no TODO.md, com dono, e trocar exige mudar a spec. Não peço nada nesta tarefa.
```

**Escopo.** A rodada 1 não deixou correções exigidas. Auditei o diff da 1ª para a 2ª rodada, o que ele afeta e as 16 fotos. Não rodei testes: a parte de integração é do `test-engineer`, e o que digo sobre testes vem da leitura do código.

**O que mudou e conferi**
- **Linha depois do cartão** (`ficaDepoisDoCartao` em `conversa.ts`, `anotarGeradoNoCartao` em `memoria-do-professor.ts`): muda só a ordem do desenho. A linha continua assinada pelo Assistente e com o selo "IA". A tela guarda só o id do artefato, em memória, e ele some na troca de sessão.
- **`aria-label` do link** (`ArtefatoNaConversa.tsx:23`): agora diz o título. O aviso de rascunho continua ao lado do link.
- **Conversa do professor fora do alcance da coordenação** (regra 70, item 8): segue assim. A rota `GET /assistente/conversa` saiu e nenhuma outra entrou no lugar. O teste de isolamento ficou mais forte: colega e professora de outra escola recebem 404 com o id da conversa na mão.

**O que vi nas fotos**
- **Selo de IA:** aparece em todas as falas do Assistente, na linha do artefato e no resultado do cartão, no computador e no celular.
- **Antes de usar com a turma:** toda linha com link diz "É um rascunho: revise antes de usar com a turma.". O pé da conversa diz "Nada chega à turma sem você aprovar", e a página da ferramenta, "Só vai à turma quando você escolher 'Aplicar à turma'".
- **Turma que ela não acompanha mais:** fica sem link e com o motivo.
- **Nota:** nenhuma foto mostra nota, conceito ou sugestão de nota. As discursivas são questões com rubrica, feitas antes da aplicação, o que a D55 permite.
- **Uso e saída:** nada começa sozinho nem induz uso. "Sair" está sempre à vista, e a escolha entre a ferramenta e "Só conversar" tem o mesmo peso.

## frontend-reviewer · 2ª rodada · APROVADO · 2026-12-23 08:12:09 · `tasks/prd-chat-e-ferramentas-professor/14_task.md`

VEREDITO: APROVADO
Tela vista: sim (16 fotos lidas: a conversa em 6 passos e a ferramenta Atividade na escola cheia e na vazia, a 1366 e a 360 px; a conversa não tem foto na escola vazia)
Estados: ok
Acessibilidade: ok. Cada "Abrir em Criados" agora diz o título ao leitor de tela, e o nome acessível começa pelo texto visível.
Chromebook fraco: sem mudança de peso (dois filtros sobre uma lista paginada). Não medi com throttling nesta rodada.
Celular: ok. Nas fotos desta tarefa não há corte novo nem rolagem lateral.
Ação oficial protegida: sim. O que foi gerado segue marcado como rascunho e como IA.
Bloqueantes: nenhum

**Correção da 1ª rodada: feita.**
- **Código:** a linha do que o cartão aberto gerou é desenhada depois dele (`apps/web/src/areas/professor/assistente/Conversa.tsx:298`), e volta ao lugar na conversa quando o cartão fecha.
- **Fotos:** nos passos 4 ("Gerando…") e 5 (concluído, sem rolar), o topo do cartão fica no mesmo lugar, no computador e no celular. A linha nova aparece abaixo dele no passo 6.
- **Teste:** `e2e/professor-conversa.spec.ts:655-664` mede o topo do cartão antes de concluir e depois de a linha entrar, com tolerância de 1 px, e não há filtro por perfil. Não rodei o e2e; conferi pelo código e pelas fotos, que são posteriores ao build.

Recomendações:
- O teste prova que o cartão não se move, mas passaria se ele já estivesse fora da vista antes de concluir. Vale conferir também que `comOGerando` está dentro da área visível.
- "Gerar atividade" continua abrindo meio coberto a 1366 × 768 (foto 3). Já está registrado em `tasks/prd-chat-e-ferramentas-professor/14_task.md` e no `TODO.md`.

## infra-guardian · 2ª rodada · APROVADO · 2026-12-23 08:12:15 · `tasks/prd-chat-e-ferramentas-professor/14_task.md`

```
VEREDITO: APROVADO
Caminho quente tocado: nenhum no diff r1-r2 (a tarefa toca a fila `ferramenta` e a leitura da conversa)
Rate limit: ok
Fila e prioridade: ok
Concorrência: protegida
Índice e paginação: ok
Degradação de IA: ok
Migration: não se aplica
Métrica e alerta: ok
Bloqueantes: nenhum
Recomendações:
- apps/web/src/areas/professor/assistente/memoria-do-professor.ts, `anotarGeradoNoCartao`: cada volta à conversa com o cartão concluído remonta a tela e anexa de novo o mesmo `artefatoId` em `gerados`. É inofensivo (só memória da aba, e o `includes` dá o mesmo resultado). Basta não anexar quando o id já está na lista.
```

**Base desta rodada**
- **Escopo:** auditei o diff r1-r2 e o que ele afeta. Não havia correção exigida na 1ª rodada. Não rodei teste nenhum: li código e diff.
- **Servidor:** o diff r1-r2 não altera código de produção da API, do worker nem dos `packages/`, só `assistente.int.test.ts`. Rate limit, fila, concorrência, índice e degradação de IA seguem como auditados na 1ª rodada.
- **Web:** o `useLayoutEffect` novo em `Conversa.tsx` depende só de `chave` e `artefatoDoCartao`. Ele não entra em laço e não dispara requisição a mais.
- **Runbook:** a frase nova sobre o 404 da aba antiga confere com o código. A rota `GET /v1/assistente/conversa` saiu, e nenhum código de `apps/`, `packages/`, `e2e/`, `tools/` ou `infra/` a chama. Só o teste que prova o 404 e o próprio runbook a citam.
- **Recomendação da 1ª rodada:** uma professora sozinha pode ocupar as 4 vagas `ferramenta` da escola. Está no `TODO.md`, com dono.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-23 08:12:19 · `tasks/prd-chat-e-ferramentas-professor/14_task.md`

```
VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok (as quatro divergências do 14_task.md estão na techspec.md §4/§9 e, quando descrevem tela, no cenarios.md §3 e em docs/interface.md 1.1)
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum
```

**Correção exigida na 1ª rodada: feita**

- **O cartão mantém a posição.** A linha do que ele gerou passa a ser desenhada depois dele (`apps/web/src/areas/professor/assistente/Conversa.tsx:281` e `:298`, com `ficaDepoisDoCartao` em `conversa.ts:93`). Nas fotos `mesa14--4-cartao-gerando--computador.png` e `mesa14--5-gerado-cartao-e-linha--computador.png`, o topo do cartão está nos mesmos 378 px. O título do resultado já aparece à vista. No celular, a foto 5 mostra o cartão pelo começo, com a linha nova abaixo dele.
- **Ninguém é puxado.** A correção não acrescenta rolagem, e `marcaDoFim` continua ignorando a linha do artefato.
- **Há e2e com medida.** `e2e/professor-conversa.spec.ts:651-664` compara o topo do cartão no "Gerando…" com o topo depois de a linha aparecer. A mutação correspondente está declarada no `14_task.md`. Não rodei o e2e.
- **Os documentos dizem o que a tela faz.** Conferi `cenarios.md` §3, `docs/interface.md` 1.1, `techspec.md` §9 e o docblock.

As recomendações da 1ª rodada também foram tratadas:
- a exceção da Adaptação está em `docs/interface.md`;
- a limpeza das gerações foi para o `beforeEach` de `Ferramenta.test.tsx`;
- gerar numa conversa apagada está no `TODO.md`, com dono;
- as fotos 5 e 6 agora são diferentes.

**Recomendações**

- **A linha pode aparecer acima do cartão por um instante.** `gerados` só é preenchido quando o cartão lê a conclusão (`Conversa.tsx:114-118`). Se a conversa for lida antes disso, a linha entra acima e só depois passa para baixo. Isso pode acontecer quando a professora volta à conversa com a geração já terminada no servidor. A posição se corrige sozinha. Vi isso no código e não medi na tela. Vale um caso de teste ou uma nota no `TODO.md`.
- **Subtarefas desmarcadas.** As subtarefas 14.1 a 14.6 seguem com `[ ]` em `tasks/prd-chat-e-ferramentas-professor/14_task.md`, enquanto as da 4.0 e da 5.0 estão marcadas. Falta marcar no fechamento.

## test-engineer · 2ª rodada · APROVADO · 2026-12-23 08:16:01 · `tasks/prd-chat-e-ferramentas-professor/14_task.md`

VEREDITO: APROVADO

**Um erro meu nesta rodada.** Rodei `node tools/processo/portao-local.ts --help` para ver as opções, mas o script ignora o `--help` e começou o portão completo.
- **Parada:** encerrei só o grupo de processos que eu tinha aberto, cerca de dois minutos depois, com ele ainda no lint. Ele não chegou às mutações nem aos testes de integração e e2e.
- **Estado depois:** a árvore tem os mesmos arquivos alterados, `.processo/portao.json` é o das 08:09, `e2e-duracao.json` está no lugar e o ambiente de teste segue de pé.
- **Efeito possível:** o typecheck e o lint deram carga extra na máquina entre 08:13 e 08:16. Um teste de prazo de outro revisor que tenha falhado nesse intervalo merece ser repetido.

**O que rodei e o que não rodei**
- **Unidade:** 92 arquivos e 1767 testes verdes (`apps/web/src/areas/professor` e `ciclo-de-execucao.test.ts`).
- **Integração:** não rodou. O setup recusa enquanto há despachante e workers de pé no `educa-teste-1`, e não os derrubei porque não são meus. Li o caso alterado, e o carimbo do portão lista `assistente.int.test.ts` e `cartao-na-conversa.int.test.ts` entre os alvos.
- **E2e:** não rodei. O relatório das 08:06 traz os casos da tabela como `ok` nos dois perfis.

**Cenários exigidos:** os da 1ª rodada, mais os que nasceram da ordem `14_task-r1.md`:
- posição do cartão quando a linha chega;
- linha depois do cartão, também com os campos de volta;
- cartão já fechado;
- repetição com o id da conversa;
- cartão que passa à conversa nascida e gera nela.

**Cobertos:** todos.
- **Posição do cartão:** o e2e mede o topo com "Gerando…" e depois de a linha entrar, com tolerância de 1 px. A mutação exige a mensagem própria do caso. A foto `mesa14--5` a 1366 px mostra o resultado à vista.
- **Linha depois do cartão:** a unidade compara a ordem no documento, inclusive depois de "Editar os campos", e confere que a linha antiga não muda de lugar.
- **Minhas recomendações 1, 2 e 4:** aplicadas. A 3 e a 5 estão no `TODO.md`, com dono.
- **Isolamento:** o caso agora cria a própria conversa e lê pela rota com o id de A. A colega e a escola B recebem 404 `NAO_ENCONTRADO`.
- **Mutações:** toda condição nova tem bloco ou motivo. As linhas que o `--faltando` ainda lista já existiam no HEAD dentro do `map`. A dependência `[conversa]` sem bloco está justificada.
- **Proibidos:** no diff desta rodada, nenhum `.skip`, teste comentado, mock que esconda a regra ou provedor pago.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **Fechar o cartão sem caso próprio.** O `cenarios.md` §3 diz que, fechado o cartão, a linha vai para o lugar dela, e o docblock de `gerados` diz que cartão novo começa sem nenhum. Hoje funciona, porque fechar ou abrir substitui o cartão inteiro. Um caso em `Conversa.test.tsx` que feche o cartão, abra outro e confira a ordem fixaria isso.
2. **Contagem do `--faltando`.** O documento diz 14 linhas, e o comando me devolveu 6. Os motivos escritos cobrem as 6; falta só acertar o número.
3. **`portao-local.ts` com argumento desconhecido.** Ele deveria recusar em vez de rodar tudo. Vale registrar para a retro.

Arquivos relevantes:
- `apps/web/src/areas/professor/assistente/Conversa.test.tsx`
- `apps/web/src/areas/professor/assistente/memoria-do-professor.ts`
- `apps/api/src/assistente/assistente.int.test.ts`
- `e2e/professor-conversa.spec.ts`
- `tasks/prd-chat-e-ferramentas-professor/14_task.md`
- `tools/processo/portao-local.ts`
