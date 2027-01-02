# Achados das revisões — `tasks/correcoes/2027-01-01-testes-web-sob-carga.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## infra-guardian · 1ª rodada · APROVADO · 2027-01-01 14:27:27 · `tasks/correcoes/2027-01-01-testes-web-sob-carga.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum (só testes e ajudantes de teste da web)
Rate limit: não se aplica
Fila e prioridade: não se aplica
Concorrência: não se aplica
Índice e paginação: não se aplica
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: não se aplica
Bloqueantes: nenhum
Recomendações:
- **Esperas explícitas que ficaram de fora:** em `apps/web/src/areas/professor/turmas/AlunosDaTurma.test.tsx`, as linhas 301, 319, 440 e 869 passam `timeout: 4000`, e a 559 passa `timeout: 5_000`. Esses valores vencem o `configure` de 30 s da linha 24, então os casos não ganham a folga nova. Passaram com cota de 5% segundo a tabela do documento. Se um deles voltar a cair sob carga, o primeiro passo é tirar o `timeout` próprio.

**O que conferi:**
- Rodei uma vez os cinco arquivos citados na linha "Estabilidade" do documento, com carga da máquina entre 9 e 13: 98 de 98 passaram.
- Não refiz as corridas sob cota de CPU, nem as dez repetições, nem as mutações. Para essas, valem os números do documento.
- Nenhum arquivo de produção de `apps/`, `packages/` ou `infra/` mudou.
- Nenhum teste alterado chama provedor de IA.

## frontend-reviewer · 1ª rodada · APROVADO · 2027-01-01 14:27:47 · `tasks/correcoes/2027-01-01-testes-web-sob-carga.md`

VEREDITO: APROVADO

Tela vista: não (os arquivos em revisão são testes e ajudantes de teste, nenhum altera tela)

Estados: não se aplica. Nenhuma asserção de carregando, vazio, erro ou dado saiu ou mudou no diff.

Acessibilidade: não se aplica. As consultas por papel e nome acessível continuam as mesmas.

Chromebook fraco: não se aplica ao produto. `SCREEN_WAIT_TIMEOUT_MS` só é usado pelos ajudantes de teste.

Celular: não se aplica.

Ação oficial protegida: não se aplica (nenhum fluxo mudou).

Bloqueantes: nenhum

**O que conferi**
- Rodei `render-screen.test.tsx`, `render-operacao-screen.test.tsx`, `AlunosDaTurma.test.tsx`, `leitor.test.ts`, `Ferramentas.test.tsx` e `sino-por-area`. Passaram os 87 casos, em 6 arquivos. Não rodei a suíte web inteira, e não refiz as medições sob cota de CPU nem as mutações.
- Os dois casos que dependem de a espera estourar (`Ferramentas` e `sino-por-area`) passam `timeout: 300` explícito. A subida para 4 s não os afeta, e não achei outro caso que dependa do padrão de 1 s.
- Importar a constante de `render-screen` no ajudante da operação não traz efeito colateral de módulo.

**Recomendações**

1. Em `apps/web/src/areas/professor/turmas/AlunosDaTurma.test.tsx`, o comentário das linhas 20 a 24 diz que a espera de 30 s fica abaixo do prazo do caso. Isso é falso em cinco casos, que mantêm `}, 10_000)` (linhas 310, 330, 346, 447 e 887).
   - Nesses casos, uma falha numa espera padrão aparece como `Test timed out in 10000ms`, sem dizer o que faltou na tela.
   - Eles também não recebem o prazo de 60 s.
   - As esperas explícitas de 4 s e 5 s (linhas 301, 319, 440, 559 e 869) continuam valendo sob carga, sem a folga dos 30 s.
   - Sugiro remover os `10_000` e essas esperas explícitas, que a configuração do arquivo já cobre.
2. Em `apps/web/src/__fixtures__/render-screen.tsx:35`, o comentário promete que a falha ainda diz o que faltou. Isso só vale se a espera que falha começar no primeiro segundo do caso; depois disso, o prazo de 5 s estoura antes. Vale escrever a ressalva.

## revisor-geral · 1ª rodada · APROVADO · 2027-01-01 14:29:35 · `tasks/correcoes/2027-01-01-testes-web-sob-carga.md`

VEREDITO: APROVADO

**Escopo:** respeitado. Só mudaram ajudantes e arquivos de teste. `ProvaEmFoco`, `Turmas` e os demais ficaram sem edição, e o prazo padrão de 5 s da unidade não mudou. Os arquivos da tarefa 10.0 estão listados em "Fora desta correção".

**Aderência à Tech Spec:** ok. A correção não cita seção da Tech Spec e não altera contrato, arquitetura nem comportamento de produto.

**Portão local:** carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo).

**Bloqueantes:** nenhum.

**Recomendações:**

1. **`tasks/correcoes/2027-01-01-testes-web-sob-carga.md`, seção "O mesmo padrão no repositório": a lista de arquivos fora dos ajudantes está incompleta.**
   - **O que o texto diz:** só `CascaPublica`, `CascaPublica.sem-cenario` e `Superficies` têm `findBy` ou `waitFor` fora dos dois ajudantes.
   - **O que existe:** outros sete usam `vi.waitFor`, que também desiste em 1 s por padrão e que o `configure({ asyncUtilTimeout })` não alcança:
     - `apps/web/src/api/pedidos.test.ts`
     - `apps/web/src/api/alunos-da-turma.test.ts`
     - `apps/web/src/api/meus-dados.test.ts`
     - `apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts`
     - `apps/web/src/areas/professor/prova-no-papel/leitor/leitor-folha.worker.test.ts`
     - `apps/web/src/areas/coordenacao/governanca/api/governanca.test.ts`
     - `apps/web/src/areas/coordenacao/privacidade/api/privacidade.test.ts`
   - **Mesmo caso dentro do ajudante:** `apps/web/src/components/CascaEmFoco.test.tsx:134` e `apps/web/src/areas/professor/atividades/ContestacoesDaQuestao.test.tsx:145` e `:147` chamam `setupScreen`, mas usam `vi.waitFor` nessas linhas e seguem com 1 s. O `Superficies.test.tsx` também usa `vi.waitFor`.
   - **Por que não bloqueia:** rodei esses arquivos e os `CascaPublica*` com 15% de um núcleo e um trabalhador. Passaram 157 de 157, em 13 arquivos.
   - **O que fazer:** corrigir a frase e registrar que a espera do `vi.waitFor` continua em 1 s.

2. **`apps/web/src/__fixtures__/render-screen.tsx:34-38`: o comentário promete mais do que os 4 s garantem.** Ele diz que a falha de verdade "ainda" dirá o que faltou na tela. Isso só vale se a espera que falha começar no primeiro segundo do caso. Num caso com várias esperas, ou com a máquina carregada, os 5 s do caso estouram antes e a mensagem volta a ser só a do prazo. Ajustar o texto para não prometer isso em todo caso. Ele também pode dizer que o `vi.waitFor` não é afetado.

## test-engineer · 1ª rodada · APROVADO · 2027-01-01 14:40:00 · `tasks/correcoes/2027-01-01-testes-web-sob-carga.md`

VEREDITO: APROVADO

**Cenários exigidos**
- a tela que demora mais de 1 s, nos dois ajudantes (`setupScreen` e `setupOperacaoScreen`)
- os três casos pesados do leitor (linhas 75, 168 e 177 do documento)
- o primeiro caso de `AlunosDaTurma`
- o mesmo padrão no resto da web
- nenhuma regra perde a prova por causa da espera maior

Permissão, isolamento, concorrência e IA não se aplicam: só mudam testes e ajudantes de teste.

**Cobertos**
- **Espera dos ajudantes:** os dois testes novos usam um relógio de 1,5 s, não a carga. Com a espera de volta a 1 s, os dois falham em "chegou depois", que é o motivo certo. Os dois blocos de mutação cobrem as duas linhas novas de `configure`.
- **Prazos de 60 s sem bloco de mutação:** aceito o motivo escrito no documento. São prazos de travamento, e nenhuma asserção depende deles.
- **Execução:** os 4 arquivos juntos deram 71 de 71. Os testes de tela da web e os de `apps/web/src/api`, sem mutação, não tiveram nenhuma falha.
- **Espera que precisa estourar:** só achei dois pontos com `rejects` sobre espera de tela, `sino-por-area` e `Ferramentas`. Os dois já passam `timeout: 300`.
- **Regras de "não repete sozinho":** sondei duas regras em memória, sem alterar a árvore, com a espera antiga e com a nova.
  - Repetir o 404 (`shouldRetry`) ainda derruba cerca de 30 casos com a espera nova.
  - Repetir a prova que não começou continua pego por `atividades-do-aluno.test.ts:111`.
- Não há `.skip`, teste comentado, mock novo nem asserção retirada.

Não repeti a tabela de cota de CPU nem as dez corridas seguidas, porque a auditoria não põe a máquina sob carga. Para esses números vale o registro do documento.

**Bloqueantes:** nenhum

**Recomendações**
1. **`AlunosDaTurma.test.tsx:475-476`:** o comentário diz que o 404 da turma "não se repete sozinho", mas o caso não prova mais isso.
   - Antes, a espera de 1 s o derrubava se houvesse repetição. Com 30 s, ele passa mesmo com o 404 repetido.
   - A regra segue provada em outros arquivos, por isso não bloqueia.
   - Correção: acrescentar `expect(chamadasA(rede, 'alunos')).toHaveLength(1)`.
   - A frase "o que o caso afirma é o mesmo" (`render-screen.tsx:37`) também não vale para casos assim.
2. **`client.test.ts:232-239`:** incluir `shouldRetry(0, new ApiError(ErrorCode.NAO_ENCONTRADO))` igual a `false`. Hoje o 404 só é provado de forma indireta, pelas telas.
3. **`AlunosDaTurma.test.tsx:310, 330, 346, 447 e 887`:** esses cinco casos têm prazo próprio de `10_000`, que vence o `vi.setConfig` de 60 s.
   - Neles, a espera padrão de 30 s fica acima do prazo do caso, ao contrário do que diz o comentário da linha 22.
   - Quatro deles (linhas 301, 319, 440 e 869) ainda esperam só `timeout: 4000`, com 1 s já gasto na nova tentativa automática. São os candidatos a cair de novo sob carga.
   - Correção: tirar os `10_000` e os `timeout: 4000`, ou ajustar o comentário.
4. **Documento, "O mesmo padrão no repositório":** o `vi.waitFor` do Vitest tem o próprio padrão de 1 s, e o `configure` não o alcança.
   - Ele está em `pedidos`, `privacidade`, `alunos-da-turma`, `meus-dados`, `governanca`, `leitor-folha.worker`, `resposta-discursiva`, `CascaEmFoco`, `ContestacoesDaQuestao` e `Superficies`.
   - A frase sobre "três arquivos com `findBy` ou `waitFor` fora dos dois ajudantes" deveria citar esses arquivos, mesmo que nenhum mude agora.

Arquivos das sondas (configuração e resultados): `/tmp/claude-1000/s/489711679132/scratchpad/test-engineer-r1/`

## revisor-geral · 2ª rodada · APROVADO · 2027-01-01 15:02:23 · `tasks/correcoes/2027-01-01-testes-web-sob-carga.md`

VEREDITO: APROVADO

**Escopo:** respeitado. O diff desta rodada só toca testes, ajudantes de teste, o documento e uma linha no `TODO.md`. Nenhum arquivo de produção mudou.

**Aderência à Tech Spec:** ok. A correção não cita seção da Tech Spec e não altera contrato nem arquitetura.

**Portão local:** carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo).

**Bloqueantes:** nenhum.

A 1ª rodada não exigiu correções. Conferi no código se as recomendações foram atendidas:
- **`vi.waitFor`:** a lista do documento bate com a busca em `apps/web/src`, com os mesmos dez arquivos. O documento agora registra que essa espera segue em 1 s.
- **Comentário de `render-screen.tsx`:** não promete mais a mensagem da tela em todo caso e avisa que o `vi.waitFor` fica de fora.
- **`AlunosDaTurma.test.tsx`:** não sobrou `10_000` nem `timeout:` próprio. O comentário das linhas 20 a 22 agora vale para todos os casos do arquivo.
- **404 da turma:** a contagem de chamadas em `AlunosDaTurma.test.tsx:477` tem bloco de mutação próprio, sobre o `shouldRetry`.
- **`client.test.ts`:** o `NAO_ENCONTRADO` de fato não está coberto ali. Ficou no `TODO.md`, com dono.

Não refiz as corridas sob cota de CPU nem as mutações. Para essas, valem os números do documento.

**Recomendações:**
1. `tasks/correcoes/2027-01-01-testes-web-sob-carga.md`, seção "Correção", primeiro item: o texto ainda diz que os 4 s ficam abaixo dos 5 s do caso "para a falha de verdade ainda dizer o que faltou na tela". A ressalva entrou só no comentário do código. Repetir no documento que isso vale para a espera que falha no começo do caso.

## test-engineer · 2ª rodada · APROVADO · 2027-01-01 15:02:39 · `tasks/correcoes/2027-01-01-testes-web-sob-carga.md`

VEREDITO: APROVADO

**Cenários exigidos** (diff desde a 1ª rodada e o que ele afeta):
1. A espera dos dois ajudantes passa do 1 s padrão.
2. Os prazos próprios tirados do `AlunosDaTurma` não levam asserção junto.
3. O 404 da turma não se repete, mesmo com a espera de 30 s.
4. Cláusula nova tem bloco de mutação.
5. Não há `.skip`, teste comentado, mock que esconda a regra nem provedor pago.

Permissão, isolamento e concorrência não se aplicam: não muda código de produção, endpoint nem query.

**Cobertos:**
- **Cenário 1:** `render-screen.test.tsx` e `render-operacao-screen.test.tsx`, "aguenta o que demora mais que o padrão de 1 s da testing-library". O atraso é um relógio de 1,5 s, então o vermelho não depende da carga. Cada `configure` tem o seu bloco.
- **Cenário 2:** saíram só os cinco `10_000` e as cinco esperas próprias. Os casos herdam os 60 s e os 30 s do arquivo, e todas as asserções continuam.
- **Cenário 3:** `AlunosDaTurma.test.tsx:477` conta uma chamada a `alunos`. Lendo `query-client.ts:15-20`, a mutação declarada faria o 404 ser lido duas vezes antes do aviso. O `toHaveLength(1)` cairia pelo motivo certo, o mesmo que o bloco declara em `falha:`.
- **Cenário 4:** três blocos, um por cláusula. O prazo de 60 s segue sem bloco, com motivo aceitável: o vermelho dele depende da carga, e a prova é a tabela sob cota de CPU.
- **Cenário 5:** nada encontrado no diff.
- **Lista do `vi.waitFor`:** os dez arquivos do documento conferem com a busca em `apps/web/src`.
- **Recomendação da 1ª rodada** (`client.test.ts` e o `NAO_ENCONTRADO`): registrada no `TODO.md` com dono e na tabela do documento.

Rodei juntos os quatro arquivos de teste da correção (`AlunosDaTurma`, `leitor` e os dois novos): 71 de 71. Não repeti as mutações, que são do portão, nem as medições sob cota de CPU.

**Bloqueantes:** nenhum.

**Recomendações:**
- `tasks/correcoes/2027-01-01-testes-web-sob-carga.md:83`: o texto ainda diz, sem ressalva, que os 4 s deixam a falha dizer o que faltou na tela. O comentário de `render-screen.tsx` já explica que, com várias esperas ou com carga, o prazo do caso pode estourar antes. Vale alinhar o documento ao comentário.
