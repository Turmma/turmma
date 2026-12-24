# Achados das revisões — `tasks/correcoes/2026-12-23-escolas-achadas-na-operacao.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-24 01:12:18 · `tasks/correcoes/2026-12-23-escolas-achadas-na-operacao.md`

```
VEREDITO: APROVADO
Tabelas verificadas: nenhuma nova ou alterada (o diff não traz migration nem schema)
Queries verificadas: nenhuma de produção mudou. As do apoio do e2e, já existentes e reusadas:
  semearEscolaDoConvite, removerEscolaSemConvite e apagarDadosDasEscolas (e2e/support/painel.ts).
  A limpeza apaga só os ids das escolas e redes que o próprio caso semeou, e a conexão vem de
  urlDoBancoDeTeste(). As semeadas são `sem_convite`: nome sintético, sem conta nem usuário.
Teste de isolamento: não se aplica (nenhum módulo, repository, query ou endpoint novo). Nenhuma
  asserção existente saiu ou foi afrouxada.
Bloqueantes: nenhum
Recomendações:
  - tasks/correcoes/2026-12-23-escolas-achadas-na-operacao.md, "Mesmo padrão": diz que só as telas
    da operação leem a lista e que rodou os seis specs dela. e2e/roteiro-da-demonstracao.spec.ts
    (linhas 136 a 151) também a lê. Não tem o defeito, porque cria a própria escola com
    nomeQueVemPrimeiro e a procura pelo nome. Vale citá-lo na varredura.
```

**Itens da lista que o diff poderia tocar**
- **Leitura de todas as escolas:** `GET /v1/operacao/escolas` é do painel do operador. Os métodos de `apps/api/src/operacao/painel/painel.repository.ts` já têm `@Unscoped` com justificativa escrita, e não mudaram.
- **Escopo vindo do cliente, erro que revela existência e id UUID:** nada mudou.

**Limite desta auditoria:** foi por leitura do diff e do código que ele usa. Não rodei os specs, então os resultados de "20 de 20" e a mutação são os declarados no arquivo da correção.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-24 01:12:23 · `tasks/correcoes/2026-12-23-escolas-achadas-na-operacao.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum (só dois specs de e2e e o documento da correção; nenhum arquivo de `apps/*/src`, `packages/*/src`, `infra/` ou `.github/`)
Rate limit: ok (não alterado)
Fila e prioridade: ok (não alterada)
Concorrência: protegida. A limpeza das escolas semeadas usa `removerEscolaSemConvite`, que trava a escola com `for update` numa transação só. O worker que grava orçamento no meio dela já tem teste em `tools/ci/painel-do-e2e.int.test.ts`.
Índice e paginação: ok (nenhuma query nova de produto)
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok (nada novo a medir)
Bloqueantes: nenhum
Recomendações:
- `e2e/operacao-funcoes.spec.ts:327-330`: a escola que o caso escolhe é a primeira semeada, e por isso a última das seis na ordem por nome. Ela precisa caber na primeira página de 25.
  - Com os dois projetos ao mesmo tempo, este caso põe até 11 escolas na frente dela, então há folga.
  - A folga some se o caso rodar com `--repeat-each` e seis trabalhadores: cinco outras cópias somam até 30 escolas.
  - Semear as cinco extras antes da `escola` tira da frente dela as cinco do próprio caso. Outra opção é registrar a conta no comentário, como `UsoDoPainel` já faz em `e2e/support/painel.ts`.

Auditei por leitura do diff, dos auxiliares de seed e limpeza e da tela `Funcoes.tsx`. Não rodei o e2e: as 20 de 20 passagens de cada caso são o que o documento da correção relata.

## test-engineer · 1ª rodada · APROVADO · 2026-12-24 01:12:32 · `tasks/correcoes/2026-12-23-escolas-achadas-na-operacao.md`

```
VEREDITO: APROVADO
```

**Escopo:** só os dois specs mudaram, sem código de produção. Audité o diff, `Funcoes.tsx`, `e2e/support/painel.ts` e os outros specs que leem a lista. Não rodei o e2e: a pilha `educa-teste-2` tinha acabado de subir, provavelmente para o portão ou para outro revisor. Por isso, as contagens de "20 de 20" e a passagem dos outros specs em banco novo são do documento, não minhas.

**Cenários exigidos:**
1. A busca por "Escola" acha mais de cinco escolas sem depender de outro spec.
2. O 5 da asserção prova o corte da tela, e não o tamanho do banco.
3. O W7 de Escolas passa em banco sem escola nenhuma, no "com dado" e na volta à primeira página.
4. O que o teste semeia sai no fim, sem deixar resto para os outros specs.
5. O mesmo padrão foi procurado nos demais specs da operação.

Permissão, isolamento e concorrência não se aplicam: nenhuma regra de produto mudou. O clique duplo, a leitura atrasada e o operador seguinte seguem cobertos e intactos.

**Cobertos:** os cinco.
- **1 e 2:** `e2e/operacao-funcoes.spec.ts:327-330` semeia seis escolas antes de `abrirFuncoes`. Os nomes começam por dígitos e ficam na primeira página. O `slice` de `Funcoes.tsx:95` é o que leva de 6 a 5.
- **Mutação:** o bloco tira esse `slice`, então a lista passa a 6 e o `toHaveCount(5)` cai pelo motivo certo. `mutacoes.ts --faltando` não acusou linha sem bloco.
- **3:** `e2e/operacao-escolas.spec.ts:231` semeia antes de entrar. A comparação da linha 274 deixa de ser `[]` contra `[]`, e a 288 deixa de depender de outros casos.
- **4:** os dois `afterEach` usam `removerEscolaSemConvite`, que serve porque nenhum dos casos gera convite.
- **5:** `operacao-uso` já usa `umaEscolaNoBanco()` nos casos que leem a lista real. O "recomeço" de Escolas já semeia o painel.
- Nenhuma asserção foi removida ou afrouxada, e não há `.skip`, teste comentado nem mock novo que esconda a regra.

**Bloqueantes:** nenhum.

**Recomendações:**
- `e2e/operacao-escolas.spec.ts:274`: afirmar também que a escola semeada está em `dados.itens`. Hoje o "com dado" só não é vazio por causa do seed, e quem o tirar só verá vermelho na linha 288, e só em banco vazio.
- `e2e/support/painel.ts`: registrar a conta das escolas que ficam na frente na ordem por nome, como `UsoDoPainel` faz na ordem por uso. O caso das Funções agora põe 6 por projeto, 12 com os dois ao mesmo tempo, numa página de 25. Outros specs procuram a escola deles nessa mesma página. Pela minha estimativa cabe, mas a folga diminuiu.
- O corte em cinco só é provado no e2e. Um caso com seis escolas em `apps/web/src/operacao/pages/Funcoes.test.tsx` o provaria sem banco.

**Arquivos relevantes:**
- e2e/operacao-funcoes.spec.ts
- e2e/operacao-escolas.spec.ts
- e2e/support/painel.ts
- apps/web/src/operacao/pages/Funcoes.tsx
- tasks/correcoes/2026-12-23-escolas-achadas-na-operacao.md

## revisor-geral · 1ª rodada · APROVADO · 2026-12-24 01:12:44 · `tasks/correcoes/2026-12-23-escolas-achadas-na-operacao.md`

```
VEREDITO: APROVADO
Escopo: respeitado. Só mudaram os dois specs e o documento, e nenhum código de produção.
Aderência à Tech Spec: ok (correção só de e2e; nenhuma divergência de contrato ou de tela)
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum
```

**O que conferi da causa e da correção**
- **Origem:** `ee96912b` está na execução vermelha `29dd30f1` e não na verde `897e09a`. `47654d40` não está em `29dd30f1`. A causa atribuída à tarefa 7.0 se sustenta.
- **Fatias:** `playwright test --list` nas fatias 5/14 e 12/14 mostra o caso na 5ª posição, com um só caso de `operacao-escolas` antes dele, como diz o documento.
- **Semeadura no caso das Funções:** as seis escolas têm "Escola" no nome e ordenam na frente. São criadas antes da primeira leitura da lista, e a tela corta em `ESCOLAS_MOSTRADAS_NA_BUSCA` (5). O `toHaveCount(5)` passa a provar o corte também em banco vazio.
- **Limpeza:** o `afterEach` dos dois specs apaga tudo o que foi semeado.

Não rodei os e2e. As contagens de execuções verdes (20 de 20, 54 e as demais) são as que o documento declara.

**Recomendações**
1. **Varredura incompleta no texto.** `tasks/correcoes/2026-12-23-escolas-achadas-na-operacao.md`, seção "Causa", trata os seis specs da operação como os únicos que leem a lista.
   - `e2e/aparencia.spec.ts:249` e `e2e/roteiro-da-demonstracao.spec.ts:136` também entram em `/operacao`.
   - Li os dois: o primeiro não afirma nada sobre escolas, e o segundo cria a própria. Não há defeito, mas vale uma frase dizendo que foram olhados.
2. **Conta da ordem por nome.** O caso das Funções agora põe seis escolas na frente da lista por nome, doze com os dois projetos ao mesmo tempo.
   - A primeira página tem 25, então há folga.
   - O `UsoDoPainel`, em `e2e/support/painel.ts`, só documenta a conta da ordem por uso. Uma linha com a da ordem por nome evita que o próximo caso a semear muitas escolas empurre as dos outros para fora da página.
3. **Nome diferente para a mesma coisa.** `escolasSoltas`, em `e2e/operacao-escolas.spec.ts:29`, faz o que `escolasAvulsas` e `umaEscolaNoBanco()` já fazem em `e2e/operacao-uso.spec.ts:70`. Usar o mesmo nome e o mesmo ajudante deixaria os specs irmãos iguais.

## test-engineer · 2ª rodada · APROVADO · 2026-12-24 02:15:27 · `tasks/correcoes/2026-12-23-escolas-achadas-na-operacao.md`

VEREDITO: APROVADO

Auditei o diff da 1ª para a 2ª rodada e o que ele afeta. Só li o código: não rodei os e2e nem as mutações, que são prova do portão. A 1ª rodada não deixou correção exigida.

**Cenários exigidos:**
1. O caso das Funções passa com o banco vazio ou quase vazio, e o "5" das achadas é o corte da tela, não acaso do banco.
2. O W7 passa com o banco sem escola nenhuma, e o "com dado" não compara vazio com vazio.
3. Os dois casos aguentam outros casos semeando ao mesmo tempo no mesmo banco.
4. O que foi semeado é apagado no fim, para não virar dependência de outro caso.
5. Permissão e isolamento não se aplicam: a correção só muda dois specs, sem código de produção, rota ou query nova.

**Cobertos:**
- **1:** `e2e/operacao-funcoes.spec.ts:330-331` semeia seis escolas antes de abrir a aba.
  - A escolhida passou a ser a última semeada. Como `nomeQueVemPrimeiro` diminui com o relógio, ela vem antes das outras cinco na ordem por nome, como diz o comentário.
  - O bloco 1 de mutação tira o `slice` e deixa seis botões onde se esperam cinco. O vermelho é pelo motivo certo.
- **2:** `e2e/operacao-escolas.spec.ts:271-276` semeia depois das respostas simuladas e antes da primeira leitura real.
  - A asserção nova, `toContain(semeada.id)`, é sobre o resultado e fecha o buraco do vazio contra vazio. A comparação da tela com a resposta continua na linha 277.
  - O bloco 2 de mutação (`slice(1)` em `painel.service.ts:139`) tira a primeira escola da lista. Com o caso rodando sozinho, ela é a semeada, e o vermelho cai na asserção citada.
  - A volta à primeira página (linha 291) também tem ao menos essa escola, porque ela só sai no `afterEach`.
- **3:** semear logo antes da leitura reduz a janela em que outros casos passariam à frente na página de 25.
- **4:** o `afterEach` dos dois specs apaga as escolas com `removerEscolaSemConvite`. O nome `escolasAvulsas` foi trocado em todos os usos.

Não há cláusula nova de produção sem mutação, `.skip`, teste comentado, mock que esconda a regra nem provedor pago. As recomendações da 1ª rodada estão no documento e no `TODO.md`, com dono.

**Bloqueantes:** nenhum.

**Recomendações:** nenhuma nova. As da 1ª rodada seguem no `TODO.md`.

**Arquivos relevantes:**
- e2e/operacao-escolas.spec.ts
- e2e/operacao-funcoes.spec.ts
- tasks/correcoes/2026-12-23-escolas-achadas-na-operacao.md

## revisor-geral · 2ª rodada · APROVADO · 2026-12-24 02:15:28 · `tasks/correcoes/2026-12-23-escolas-achadas-na-operacao.md`

```
VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok (só e2e; nenhum contrato, tela ou código de produção mudou)
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum
```

**Conferido nesta rodada (diff da 1ª para a 2ª)**
- **W7 (`e2e/operacao-escolas.spec.ts:268-277`):** a escola é semeada antes do "Tentar de novo" e entra na lista de limpeza. O `toContain(semeada.id)` impede que o "com dado" volte a comparar lista vazia com lista vazia. Tudo o que vem antes no caso usa resposta simulada, então semear mais tarde não abre dependência nova.
- **Funções (`e2e/operacao-funcoes.spec.ts:327-331`):** o número do começo do nome diminui com o relógio. Por isso a última semeada vem antes das outras cinco do caso, como diz o comentário.
- **Mutação nova:** o `slice(1)` sobre `lida.itens.map(({ coordenacao, orcamento, ...escola })` atinge a linha 139 de `painel.service.ts`, que é a da lista de escolas. Ela derruba a asserção declarada.
- **Recomendações da 1ª rodada:** quatro foram aplicadas: a varredura no texto, o nome `escolasAvulsas`, a ordem da semeadura e a asserção do W7. As outras três estão no documento e no `TODO.md`, com dono.

Não rodei os e2e nem as mutações. As contagens de execuções verdes são as que o documento declara.

**Recomendações**
1. **Contagem do W7 pode ser da versão anterior.** `tasks/correcoes/2026-12-23-escolas-achadas-na-operacao.md:35-36` mantém o texto "20 de 20" da 1ª rodada, mas depois dela a semeadura mudou de lugar e entrou uma asserção. O mesmo vale para o caso das Funções, que mudou de ordem. Vale dizer se as 20 foram repetidas no código atual ou registrar a contagem nova.
2. **Frase difícil de ler.** Na linha 47 do mesmo documento, "semeadas antes dela (…), antes de abrir a aba (…)" junta dois "antes" e dois parênteses numa linha de 229 caracteres. Separar em duas frases resolve.
