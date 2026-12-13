# Achados das revisões — `tasks/correcoes/2026-12-13-testes-de-tempo-sob-carga.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-13 12:33:17 · `tasks/correcoes/2026-12-13-testes-de-tempo-sob-carga.md`

VEREDITO: APROVADO
Tabelas verificadas: nenhuma. A correção não traz migration nem schema.
Queries verificadas: nenhuma. O diff altera só cinco arquivos de teste (`pdf-do-artefato.test.ts`, `RespostaDiscursiva.test.tsx`, `ImportarPlanilha.test.tsx`, `EditorDeDiscursivas.test.tsx`, `synthetic.test.ts`). Não muda repository, endpoint, guard, `@Unscoped()` nem consulta agregada da camada rede.
Teste de isolamento: não se aplica. Não há módulo, tabela nem endpoint novo. Nenhum teste de escopo foi removido ou afrouxado, e as asserções dos cinco arquivos ficaram como estavam, mudando só a medida de tempo e o prazo do caso.
Bloqueantes: nenhum
Recomendações:
- `apps/web/src/areas/coordenacao/importacao/ImportarPlanilha.test.tsx:22` e `apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.test.tsx:37`: o diff trocou `const id = (n` por `const id =(n`. A mudança não tem relação com a correção e quebra a formatação. Desfazer nas duas linhas. Os ids dos fixtures continuam em formato UUID.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-13 12:33:33 · `tasks/correcoes/2026-12-13-testes-de-tempo-sob-carga.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum. A correção só altera cinco arquivos de teste. Muda como eles medem o tempo, sobe o limite de tempo de cada caso e passa a parar a fila e o gravador de cada atividade depois do caso. Não entrou nenhuma migration, DTO, rota ou código de produção.

Fora da tabela de dados do docs/lgpd.md: nada, porque não há campo novo.

Autorização por objeto: ok. Nenhuma rota, repository ou query mudou. A parada em `afterEach` (`RespostaDiscursiva.test.tsx`) só alcança atividades que o próprio caso abriu e não mexe na limpeza por troca de sessão, que fica em `apps/web/src/areas/aluno/fila-de-respostas.ts:220-226`. A leitura sem conferir o dono, descrita em `fila-de-respostas.ts:212`, continua protegida por essa limpeza.

Logs: limpos. Nenhum log foi adicionado.

Auditoria: não se aplica. Nenhuma ação desta correção exige registro de auditoria.

Envio externo: nenhum. Nada passa pelo gateway de IA nem por provedor.

Seed/fixture: sintético. Os dados de teste existentes não mudaram. Os ids seguem UUID sintético (`0197a1c0-...`), e o texto da tarefa não traz dado de pessoa.

Bloqueantes: nenhum.

Recomendações:
- A mudança introduziu `const id =(n: number) => ...`, sem espaço depois do `=`, em `apps/web/src/areas/coordenacao/importacao/ImportarPlanilha.test.tsx:22` e em `apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.test.tsx:37`. É só formatação, que não tem relação com esta correção. Vale desfazer para o diff ficar só com o que interessa.
- Ainda em `RespostaDiscursiva.test.tsx`, o `afterEach` cria um `QueryClient` só para chamar `filaDaAtividade`/`gravadorDaAtividade`. Como as duas devolvem a instância que já existe para aquele id, o cliente nem é usado. As entradas paradas também continuam nos mapas do módulo. Com um id por caso isso não causa problema, mas uma função de teste que pare e remova as entradas deixaria a intenção mais clara.

Pergunta de fechamento: a correção não muda o que o sistema guarda sobre um aluno nem para onde isso vai. O arquivo do titular e a lista de compartilhamento ficam como estavam.

Arquivos auditados:
- tasks/correcoes/2026-12-13-testes-de-tempo-sob-carga.md
- apps/api/src/artefato/pdf-do-artefato.test.ts
- apps/web/src/areas/aluno/discursiva/RespostaDiscursiva.test.tsx
- apps/web/src/areas/coordenacao/importacao/ImportarPlanilha.test.tsx
- apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.test.tsx
- apps/worker/src/processors/synthetic.test.ts

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-13 12:33:39 · `tasks/correcoes/2026-12-13-testes-de-tempo-sob-carga.md`

```
VEREDITO: APROVADO
Caminhos de escrita em Nota: nenhum alterado. A correção só mexe em cinco arquivos de teste, e nenhum deles grava, lê ou monta Nota. Todos com autor humano? sim (nada mudou)
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok (nenhum fluxo de entrega ou artefato foi tocado)
Supervisão do tutor: ok (não foi tocado)
Autonomia declarada e visível: sim (não foi tocada)
Bloqueantes: nenhum
Recomendações:
- apps/web/src/areas/coordenacao/importacao/ImportarPlanilha.test.tsx:22 e apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.test.tsx:37: o diff trocou `const id = (n` por `const id =(n`. É uma sobra de edição, sem efeito na regra 70. Convém desfazer, e quem cuida disso é o revisor-geral.
- apps/web/src/areas/aluno/discursiva/RespostaDiscursiva.test.tsx:30-37: a parada depende de `filaDaAtividade` e `gravadorDaAtividade` devolverem a instância que já existe, porque o mapa é por atividade e ignora o `QueryClient` (apps/web/src/areas/aluno/fila-de-respostas.ts:239-277). Hoje funciona. Se um dia a chave passar a incluir o cliente, a parada para de alcançar o gravador do caso sem nenhum aviso. Uma função de teste exportada pelo módulo seria mais direta, no mesmo molde do `aoTrocarDeSessao` (fila-de-respostas.ts:220-226).
```

O que conferi, pela regra 70:

- **Asserções:** nenhum `expect`, `it` ou `test` saiu do diff. Os limites continuam os mesmos: 2 s, 100 ms, um `PUT` e nenhum `PUT`.
- **PDF:** em `apps/api/src/artefato/pdf-do-artefato.test.ts`, os testes do selo de IA (`AVISO_DE_IA_NO_PDF`, `AVISO_DE_IA_NO_RASCUNHO`) e da `MARCA_DE_RASCUNHO` ficaram intactos. Só mudou o relógio dos dois casos que medem tempo. O resto, que inclui o `describe` de discursivas e redação, ficou como estava.
- **Resposta do aluno:** em `apps/web/src/areas/aluno/discursiva/RespostaDiscursiva.test.tsx` entrou só a parada da fila e do gravador entre um caso e outro. Isso não muda o que o teste prova sobre a resposta do aluno, e a discursiva continua sem nenhuma saída de IA (D55).
- **Prazos:** os novos `vi.setConfig({ testTimeout: 60_000 })`, no editor de discursivas, na importação e no `synthetic`, não mexem em nenhuma checagem da regra 70. A regra 70 lista os arquivos que a provam (`mvp-tables.int.test.ts`, `assistente.int.test.ts`, `discursiva-fora-da-ia.test.ts`, `sentinela.int.test.ts`, `entrega.int.test.ts`, `tutor.int.test.ts`, `governanca.int.test.ts`), e nenhum deles foi alterado.
- **Fotos e docs:** a tarefa não muda tela, então não há fotos para conferir. `docs/regulacao.md` não está no diff.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-13 12:33:43 · `tasks/correcoes/2026-12-13-testes-de-tempo-sob-carga.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum. A correção só mexe em arquivos de teste.
Rate limit: não se aplica, nenhum limitador foi alterado.
Fila e prioridade: ok. Nenhuma fila nem prioridade mudou. O `synthetic.test.ts` só ganhou prazo maior e os tetos por relógio dele continuam os mesmos.
Concorrência: protegida. O `afterEach` de `RespostaDiscursiva.test.tsx` para a fila e o gravador de cada atividade aberta. Cada caso usa um id próprio (`idDaAtividade(201..216)`, sem repetição), então nenhum caso recebe um gravador já parado. O `createQueryClient()` do `afterEach` não cria um segundo registro, porque `filaDaAtividade` e `gravadorDaAtividade` buscam pelo id da atividade (`apps/web/src/areas/aluno/fila-de-respostas.ts:239-241`, `:263-265`).
Índice e paginação: não se aplica.
Degradação de IA: não se aplica.
Migration: não se aplica.
Métrica e alerta: não se aplica. O teto do PDF síncrono no request continua de pé (2 s no total, 100 ms sem ceder). Ele passou a ser medido em tempo de CPU da thread, que é o que segura o event loop às 10h. Nenhum limite foi afrouxado. As duas mutações do documento provam que a medida ainda pega geração lenta e trecho longo sem ceder.
Bloqueantes: nenhum.
Recomendações:
- O `package.json` aceita Node `>=22.18.0`, mas o `process.threadCpuUsage`, que o teste do PDF passou a usar, só existe a partir do 22.19 (o próprio documento da correção diz isso). Em 22.18 o teste quebra com `TypeError` em vez de medir. A dependência já existia em `apps/worker/src/processors/synthetic.sandbox.ts:17`. Vale subir o piso do `engines` para `>=22.19.0` numa tarefa própria.
- Duas linhas mudaram só de espaçamento e ficaram fora do padrão de formatação: `const id =(n: number)` em `apps/web/src/areas/coordenacao/importacao/ImportarPlanilha.test.tsx:22` e em `apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.test.tsx:37`. É ruído no diff: o certo é voltar a `const id = (n: number)`.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-13 12:33:49 · `tasks/correcoes/2026-12-13-testes-de-tempo-sob-carga.md`

VEREDITO: APROVADO

Escopo: respeitado. Só arquivos de teste mudaram, e são os cinco que o documento nomeia (os três do pedido, mais `ImportarPlanilha` e `synthetic`). Nenhuma asserção foi removida ou afrouxada: os limites de 2 s, 100 ms, 1 `PUT` e nenhum `PUT` continuam.

Aderência à Tech Spec: ok. É uma correção de teste e não toca a arquitetura. O que o documento descreve como causa e como correção é o que o diff faz:
- O PDF passa a medir tempo de CPU da thread.
- O `afterEach` para a fila e o gravador de cada atividade aberta.
- O prazo do caso sobe para 60 s nos cinco arquivos.

O `afterEach` do `RespostaDiscursiva` para os objetos certos. `filaDaAtividade` e `gravadorDaAtividade` buscam pelo id no mapa do módulo e devolvem a instância que já existe, então passar um `createQueryClient()` novo não cria outra.

Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo).

Bloqueantes: nenhum.

Recomendações:
- **Edição acidental de espaço:** `apps/web/src/areas/coordenacao/importacao/ImportarPlanilha.test.tsx:22` e `apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.test.tsx:37` mudaram de `const id = (n: number)` para `const id =(n: number)`. A mudança não tem relação com a correção e deixa o estilo diferente do resto do repositório. Volte ao original.
- **Versão do Node:** o documento diz que `process.threadCpuUsage` exige Node 22.19 ou mais novo, mas o `package.json` (`engines`) aceita `>=22.18.0`. Em 22.18 o teste do PDF quebraria com `TypeError`. O `apps/worker/src/processors/synthetic.sandbox.ts` já depende disso fora de teste, então o problema é anterior a esta correção. Vale subir o piso de `engines` para `>=22.19.0` numa tarefa própria.
- **Parada dos gravadores só neste arquivo:** a fila e o gravador vivem no módulo, e a parada ficou só no `RespostaDiscursiva.test.tsx`. Se outro arquivo de tela do aluno passar a deixar texto por salvar, o mesmo vazamento entre casos volta. Um ponto único de parada para testes (no `setupScreen` ou exportado por `fila-de-respostas.ts`, junto ao `aoTrocarDeSessao`) evitaria uma segunda cópia desse código. O documento não pediu isso, então fica como sugestão.

Arquivos auditados:
- tasks/correcoes/2026-12-13-testes-de-tempo-sob-carga.md
- apps/api/src/artefato/pdf-do-artefato.test.ts
- apps/web/src/areas/aluno/discursiva/RespostaDiscursiva.test.tsx
- apps/web/src/areas/coordenacao/importacao/ImportarPlanilha.test.tsx
- apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.test.tsx
- apps/worker/src/processors/synthetic.test.ts

## test-engineer · 1ª rodada · APROVADO · 2026-12-13 12:34:47 · `tasks/correcoes/2026-12-13-testes-de-tempo-sob-carga.md`

VEREDITO: APROVADO

**Cenários exigidos.** Esta correção não traz regra de negócio nova. Ela tira de testes já existentes a dependência da carga da máquina. Para isso, cada teste precisa:
- continuar pegando a regressão que já pegava: o PDF passar de 2 s ou segurar o event loop por mais de 100 ms sem ceder;
- deixar de cair só porque a máquina está carregada;
- não ser contaminado por outro caso do mesmo arquivo: um caso enviando o texto que outro deixou por salvar pela rede falsa do caso seguinte;
- manter as asserções e os limites, sem afrouxar nada.

Isolamento entre escolas, permissão e concorrência não entram: nada foi alterado em código de produção, endpoint ou repository.

**Cobertos.**
- **`pdf-do-artefato.test.ts`.** O tempo agora é medido em CPU da thread (`process.threadCpuUsage`). Na geração, o `performance.now` passa a ler esse mesmo relógio, e é restaurado no `finally`. Os limites de 2 s e de 100 ms continuam. Os dois blocos de mutação provam que a medida nova ainda pega a geração lenta e o trecho que não cede: o primeiro queima CPU dentro da thread, o segundo tira o `inicio = performance.now()` depois do `ceder`.
- **`RespostaDiscursiva.test.tsx`.** Depois de cada caso, a fila e o gravador de cada atividade que ele abriu são parados.
  - `filaDaAtividade` e `gravadorDaAtividade` buscam pelo id da atividade (`fila-de-respostas.ts:239-241` e `263-265`), sem olhar o cliente. Por isso o `createQueryClient()` novo do `afterEach` devolve a instância que já existe, e o `stop()` atinge a fila certa.
  - Os 17 `montar` usam ids diferentes (201 a 217), então parar um caso não mexe em outro.
  - A parada acontece depois das asserções do caso, e nenhuma asserção saiu.
- **Prazo de 60 s.** Vale nos cinco arquivos pelo `vi.setConfig`, e nenhuma asserção nem limite mudou.
- **Rodada local.** Os cinco arquivos passaram com a máquina livre: 135 de 135. Não reproduzi a cota de CPU, como manda a instrução.
- Não há `.skip`, teste comentado ou provedor de IA. O `eslint` passou limpo nos cinco arquivos.

**Bloqueantes:** nenhum.

**Recomendações**
1. **Mudança de formatação solta.** Em `apps/web/src/areas/coordenacao/importacao/ImportarPlanilha.test.tsx:22` e em `apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.test.tsx:37`, `const id = (n` virou `const id =(n`, sem motivo e fora do que a correção descreve. O lint não reclama, mas convém desfazer.
2. **Versão do Node.** O `package.json` declara `"node": ">=22.18.0 <23"`, mas `process.threadCpuUsage` só existe a partir da 22.19. Quem roda na 22.18 vê o teste do PDF quebrar com `TypeError`. O próprio documento cita 22.19. O `.nvmrc` (22.23.2) e o `apps/worker/src/processors/synthetic.sandbox.ts`, que já usa a função, escondem o problema. Subir o `engines` para `>=22.19.0` resolve, em tarefa à parte, porque isto aqui é só de teste.
3. **O que a medida de CPU não vê.** O comentário em `pdf-do-artefato.test.ts:24-32` e o documento dizem que fica de fora "espera sem trabalho (um `setTimeout`)". Esse exemplo não serve: um `await` num `setTimeout` cede o event loop. O ponto cego que importa é a espera síncrona sem CPU, como I/O síncrono lento, `execSync` ou `Atomics.wait`. Ela trava o request e não aparece no relógio de CPU. Vale escrever isso no comentário.
4. **Tetos de parede do `synthetic.test.ts`.** As linhas 108, 128 e 148 seguem medindo `< 2 s` e `< 3 s` em tempo de parede. Passaram a 15% de CPU, mas é o mesmo tipo de asserção que esta correção tirou do PDF, e criar thread de Worker com a máquina carregada pode chegar perto de 3 s. O que esses casos provam é que "60 s de CPU não chegam ao fim". Um teto bem maior, como 20 a 30 s, continuaria provando isso com margem. Fica registrado para a retro.
5. **A prova do vazamento entre casos.** A prova do vermelho de "15 chamadas onde espera 1" ficou só no texto do documento, feita numa cópia temporária. Não há bloco de mutação, o que é aceitável porque nada mudou em produção. Se aparecer um jeito determinístico de mostrar isso, com relógio falso no recuo do gravador, ele valeria mais do que a descrição.

Arquivos auditados:
- `tasks/correcoes/2026-12-13-testes-de-tempo-sob-carga.md`
- `apps/api/src/artefato/pdf-do-artefato.test.ts`
- `apps/web/src/areas/aluno/discursiva/RespostaDiscursiva.test.tsx`
- `apps/web/src/areas/coordenacao/importacao/ImportarPlanilha.test.tsx`
- `apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.test.tsx`
- `apps/worker/src/processors/synthetic.test.ts`

## revisor-geral · 2ª rodada · APROVADO · 2026-12-13 12:45:24 · `tasks/correcoes/2026-12-13-testes-de-tempo-sob-carga.md`

VEREDITO: APROVADO

Escopo: respeitado. Nesta rodada só mudaram três coisas. O comentário e o texto do documento sobre o que `process.threadCpuUsage` não vê foram corrigidos. O espaço depois do `id =` foi acertado em dois arquivos de teste. E as recomendações da 1ª rodada foram registradas no documento da correção e no `TODO.md`. Nenhum código de produção mudou.

Aderência à Tech Spec: ok. A correção é só de teste, não toca arquitetura e não traz divergência nova.

Portão local: carimbo válido. Passaram typecheck, lint, segredo, dependências, unidade e alvo.

Bloqueantes: nenhum.

Conferi o diff:
- **Comentário em `pdf-do-artefato.test.ts:27-28`:** está mais exato que o anterior. O relógio de CPU já não pega a espera síncrona sem CPU (I/O síncrono, `execSync`, `Atomics.wait`), e o comentário diz isso. O trecho equivalente do documento da correção diz o mesmo.
- **Linhas citadas no `TODO.md` para `synthetic.test.ts` (108, 128, 148):** batem com os três `toBeLessThan` de parede.
- **`engines` no `package.json`:** continua em `>=22.18.0 <23`, como o item do TODO descreve.
- **Recomendações:** cada uma das quatro tem destino ou motivo. Aceito a recusada, a prova do vazamento entre casos com relógio falso, pelo motivo registrado: o pedido era condicional e nada mudou em produção.

Recomendações:
- **Prazo do `engines`:** o item do `TODO.md` que sobe o `engines` para `>=22.19.0` deveria ganhar prazo antes da próxima subida de Node no CI ou na VPS. Hoje uma máquina com 22.18 passa na checagem do `engines` e cai no teste com `TypeError`, sem mensagem que explique.

Arquivos:
- tasks/correcoes/2026-12-13-testes-de-tempo-sob-carga.md
- apps/api/src/artefato/pdf-do-artefato.test.ts
- TODO.md
