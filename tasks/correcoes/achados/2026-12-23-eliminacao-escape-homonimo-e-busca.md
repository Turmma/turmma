# Achados das revisões — `tasks/correcoes/2026-12-23-eliminacao-escape-homonimo-e-busca.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-23 20:47:58 · `tasks/correcoes/2026-12-23-eliminacao-escape-homonimo-e-busca.md`

VEREDITO: APROVADO
Escopo: respeitado. Os três itens do `TODO.md` foram feitos. O espaço sem quebra e o espaço repetido na busca são o mesmo padrão e estão declarados em "Causa".
Aderência à Tech Spec: ok. A `techspec.md` do F3 (busca, etapa 2 da eliminação, homônimo) e o `cenarios.md` acompanham o código. Não achei divergência que esteja só no documento da correção.
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum

Recomendações:

1. **Nome cadastrado com tabulação no meio não sai dos documentos.** Fica em `packages/core/src/titular/troca-de-nome.ts:124-126` (`padraoDoNome`).
   - No `jsonb`, os espaços do nome só são juntados depois do `JSON.stringify`. A tabulação já virou marca (`\u0003`) e o padrão passa a exigir essa marca.
   - Com "Ana⇥Souza" no cadastro, "Ana Souza" escrito num documento fica, e no texto solto sai. O pedido conclui com `nomeTrocado = true`.
   - `correcaoDeNomeSchema` aceita a tabulação interna, que pode vir de um nome colado de planilha.
   - O defeito é anterior a esta correção, e concluí pela leitura do código, sem rodar. A linha nova do `TODO.md` cobre só a quebra no documento, não no cadastro.
   - Correção: juntar os espaços do nome antes de escapar (`nome.trim().normalize('NFC').replace(/\s+/gu, ' ')`), com um caso de teste. Se ficar para depois, acrescentar o caso à linha do `TODO.md`.

2. **A tela da busca não faz mais o mesmo corte da API.** Fica em `apps/web/src/areas/coordenacao/privacidade/textos-dos-pedidos.ts:94-97` (`termoDaBusca`).
   - O comentário diz "o mesmo corte da API", mas a função conta as letras sem passar para NFC. "Jé" com o acento à parte passa na tela e volta como `ENTRADA_INVALIDA`, em vez de "Digite pelo menos 3 letras do nome."
   - Correção: aplicar `.normalize('NFC')` ali também, ou abrir linha no `TODO.md`.

3. **Os três casos do RF15 que faltam no `cenarios.md` cabiam nesta correção.** Eles seguem abertos no `TODO.md`: cadastro e texto em formas diferentes, nome que só difere pelo acento em NFD, e homônimo entre as duas formas.
   - A correção anterior os adiou porque não tocava no arquivo. Esta toca, na mesma seção, e são três linhas sobre comportamento que já tem teste.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-23 20:48:05 · `tasks/correcoes/2026-12-23-eliminacao-escape-homonimo-e-busca.md`

```
VEREDITO: APROVADO
Caminhos de escrita em Nota: nenhum. A busca por escrita em `nota` e por `lancadaPor`/`lancada_por` em apps, packages e tools não achou nada, não há schema de nota, e o diff não traz migration. Todos com autor humano? sim (não há caminho)
Decisão autônoma sobre aluno: ausente. A eliminação só roda sobre pedido registrado por pessoa da coordenação, agendado e vencido. O `homonimo` só impede a troca de nome.
Aprovação registrada: ok. O diff não toca entrega, aprovação nem validação.
Supervisão do tutor: ok, não tocada. A conversa do Tutor continua fora da troca de nome e sai inteira com o aluno.
Autonomia declarada e visível: sim (não alterada)
Bloqueantes: nenhum
Recomendações: uma, abaixo
```

**O que conferi**
- **Auditoria (regra 70, item 6).** Toda linha alterada de execução, consumo, artefato e entrega continua gravando `titular.nome_trocado` na transação da faixa. O `where` e o `set` do `update` saem agora da mesma função, `trocaDoNome`, então só é assinada a linha em que o nome foi achado.
- **Saída de IA já aprovada.** A troca não corrompe mais o documento quando o nome começa pela letra de um escape. Um texto como `Alunos:\nElson Silva` fica intacto e o pedido de "Nelson Silva" conclui. As marcas não colidem com o conteúdo: no Postgres de teste, o `::text` do `jsonb` devolveu escapado o caractere de controle que testei (U+0001).
- **Nome de outro aluno.** O homônimo passou a comparar com os espaços e o acento lidos como a troca os lê. Isso fecha o caso em que eliminar "Ana  Souza" apagava "Ana Souza" do material aprovado.
- **Busca de titulares.** O diff não cria indicador de uso nem de professor. O termo continua fora do log e da auditoria.
- **Testes.** Rodei os dois arquivos de integração da correção: 95 de 95 passaram. Não rodei as mutações.

**Recomendação**
- **A tela pode afirmar uma troca que não foi completa.** O resíduo já anotado no `TODO.md` (nome partido por quebra de linha dentro de um `jsonb`) tem um efeito que a linha não cita. O pedido conclui com `nomeTrocado = true`, e a coordenação lê "O nome completo da pessoa foi trocado por uma marca neutra nos textos livres da escola".
  - Onde: `apps/web/src/areas/coordenacao/privacidade/textos-do-pedido.ts:176`.
  - É anterior a esta correção e não a bloqueia. Sugiro acrescentar esse efeito à linha do `TODO.md` e dar prioridade a ela, porque é a resposta que a escola repassa à família.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-23 20:48:30 · `tasks/correcoes/2026-12-23-eliminacao-escape-homonimo-e-busca.md`

VEREDITO: APROVADO

**Campos pessoais tocados:** nenhum campo novo e nenhuma migration. Mudou só a leitura do nome do titular em três lugares:
- busca da coordenação;
- comparação de homônimo;
- troca por `[nome removido]` nas oito colunas de texto livre.

**Fora da tabela de dados do docs/lgpd.md:** nada. As linhas de `consumo_ia`, `execucao_agente`, artefato e conversa do professor já citam a troca de nome.

**Autorização por objeto:** ok.
- `find` continua com `escola_id` do contexto e o filtro de papel, e o DTO de saída é explícito.
- Homônimo e troca levam `escola_id` do contexto em toda instrução, e o homônimo responde só sim ou não.

**Logs:** limpos. O termo da busca e o nome não vão a log nem à auditoria. Na falha do banco, `summarizeError` reduz o erro do Postgres a tipo, `sqlstate` e constraint, então o padrão com o nome não sai.

**Auditoria:** presente. `titular.buscado` grava ids e finalidade na mesma transação. `titular.nome_trocado` continua uma entrada por linha.

**Envio externo:** nenhum.

**Seed/fixture:** sintético.

**O que conferi**
- **Sonda própria:** chamei o código real no Postgres 18 de teste, só com leitura e texto sintético, e comparei com o padrão do HEAD.
- **Ida e volta dos escapes:** 1.500 documentos aleatórios com barras e controles, inclusive em chave, voltaram idênticos.
- **Homônimo contra troca:** cruzei 16 formas de espaço, com caixa e NFC/NFD diferentes. A troca nunca casou um nome que o homônimo não visse.
- **Mínimo de três letras:** no Postgres usado, não achei termo que passe pelo mínimo e vire vazio no banco.
- **Testes:** não rodei os dois arquivos de integração. O log do `tenancy-guardian` nesta rodada mostra 2 arquivos e 95 testes verdes.

**Pergunta de fechamento:** a correção melhora a resposta, porque quem está cadastrado em NFD agora é achado e pode ter o pedido registrado.

**Bloqueantes:** nenhum.

**Recomendações**
1. **A barra e a letra `n` escritas literalmente antes do nome deixaram de casar no `jsonb`** (`packages/core/src/titular/troca-de-nome.ts:92`, `ANTES_DO_NOME`).
   - O texto `Alunos:\nAna Souza`, com `\n` como dois caracteres, saía trocado no HEAD e agora fica com o nome, com `nomeTrocado = true`.
   - Não bloqueio por três motivos. Não achei caminho nosso que grave JSON serializado dentro de string (`consumo_ia.saida` guarda o objeto já lido). As colunas `text` sempre se comportaram assim. O comportamento novo tem teste.
   - Um modelo que escape a quebra duas vezes produz esse texto. Na dúvida, apagar é o lado seguro: sugiro aceitar o começo do nome depois da marca `\u0001` seguida de `n`, `t`, `r`, `b` ou `f`. Se não for feito, registrar no `TODO.md`, porque a correção não declara que esse caso mudou.
2. **Tratar com prioridade o nome partido por quebra de linha no `jsonb`**, já no `TODO.md`. A sonda confirmou que é anterior a esta correção. Com as marcas ficou simples: no `jsonb`, os espaços do nome podem aceitar também `\u0002`, `\u0003`, `\u0004` e `\u0006`.
3. **Incluir na mesma linha do `TODO.md` os controles que o `jsonb` escreve como `\u00XX`.** O caso real é a tabulação vertical (`\u000b`), comum em texto colado do Word. O nome logo depois dela, ou partido por ela, não é trocado. Também é anterior.

## test-engineer · 1ª rodada · REPROVADO · 2026-12-23 20:49:18 · `tasks/correcoes/2026-12-23-eliminacao-escape-homonimo-e-busca.md`

VEREDITO: REPROVADO

Há um bloqueante, e a correção é só de teste e de documento: o código de produção está certo. Os dois arquivos de integração rodam verdes (95 de 95).

**Cenários exigidos**
1. Caminho feliz: o próprio nome sai solto, depois de quebra de linha e depois de barra escrita.
2. Borda: o texto de outra pessoa depois de cada escape (`\n`, `\t`, `\r`, `\b`, `\f`, `\\`) fica, e o documento continua JSON válido.
3. Borda: homônimo com espaço repetido ou sem quebra, dos dois lados, em aluno ativo e em nome livre, **inclusive em nome de três ou mais palavras**.
4. Borda: busca com NFC e NFD, com espaço repetido e com espaço sem quebra; mínimo de três letras contado em NFC.
5. A eliminação inteira conclui, com `where` e `set` lendo o mesmo texto.
6. Isolamento entre escolas na busca, no homônimo e na troca.
7. Permissão da busca.
8. Concorrência do job.

**Cobertos**
- **1, 2, 4 e 5:** cobertos, com asserção sobre o resultado.
- **3:** coberto só para nome de duas palavras (ver o bloqueante).
- **6:** pelos testes que já existiam:
  - "a prévia, a busca, o detalhe, o concluir e o corrigir de B…"
  - "o homônimo não olha a escola B…"
  - "isolamento: cada método com o id de A no contexto de B…"
- **7:** o diff não muda autorização, e não reauditei esse ponto.
- **8:** pelos dois casos `[P]` que já existiam.
- Os testes citados em "Teste que reproduz" existem com o nome dado. Não há `.skip`, teste comentado, mock que esconda a regra nem provedor de IA. O `--faltando` dá zero linhas.

**Bloqueantes**
1. **A flag `'g'` de `nomeComparavel` não tem teste nem bloco de mutação** (`packages/core/src/titular/nome-comparavel.ts:13`).
   - **Prova:** tirei só o `, 'g'`, em memória, sem tocar na árvore, e os 95 testes dos dois arquivos continuaram verdes.
   - **Causa:** todos os nomes dos casos novos têm um único espaço entre palavras ("Ana  Souza", "Conceição   d'Ávila"). Sem a flag, o Postgres junta só a primeira sequência.
   - **Efeito:** "Ana Maria  Souza" continua com o espaço duplo (conferido por `select` no banco de teste) e deixa de ser homônimo de "Ana Maria Souza". A troca casa os dois, e a eliminação de um apaga o nome do outro. É o sintoma 2 desta correção, no formato de nome mais comum da escola.
   - **Correção exigida:**
     - Em `apps/worker/test/eliminar-titular.int.test.ts:736-741`, acrescentar ao `it.each` do homônimo um caso com a repetição depois da primeira palavra, como `doTitular: 'Ana Maria  Souza'` e `doOutro: 'Ana Maria Souza'`.
     - Acrescentar o bloco de mutação que tira o `'g'`, citando esse caso.

**Recomendações**
- **Classe `[\\ntrbf]` de `emJson`** (`packages/core/src/titular/troca-de-nome.ts:125`):
  - Reduzida só à barra, os 63 testes do worker continuam verdes. As letras `ntrbf` só importam para nome cadastrado com caractere de controle no meio.
  - Esse nome é possível: `correcaoDeNomeSchema` (`packages/shared/src/privacidade/titular.ts:181`) aceita tabulação no meio, e `nomeDigitadoSchema` recusa.
  - Pela leitura do código, um "Ana⇥Souza" cadastrado sai do texto solto "Ana Souza", mas não do `jsonb`. Isso é anterior a esta correção, e a linha nova do `TODO.md` só cobre a quebra dentro do documento.
  - Sugestão: juntar os `\s+` do nome antes do `JSON.stringify` e deixar só a barra na classe, com um caso de teste. Outra saída é recusar controle no `correcaoDeNomeSchema`. Se ficar para depois, registrar no `TODO.md`.
- **Busca com espaço sem quebra no termo:** só o cadastro com U+00A0 é testado (`apps/api/test/pedido-titular.int.test.ts:857`). O `cenarios.md` diz "de um lado só", que se lê como os dois sentidos. Falta o caso do termo.
- **Busca com nome de três palavras:** um caso com a repetição no segundo espaço provaria o `'g'` também na busca.
- **Nome seguido de escape:** nenhum caso novo tem o nome do titular imediatamente antes de uma quebra de linha no `jsonb` ("Nelson Silva\nElson Silva"). O código trata, e basta acrescentar ao documento do caso "o nome que começa pela letra de um escape é trocado quando é ele mesmo".

A configuração da sonda está em `/tmp/claude-1000/s/026253562316/scratchpad/test-engineer-r1/vitest.config.ts`. Para repetir a prova, rode da raiz do andar:

`MUT=semG npx vitest run --config /tmp/claude-1000/s/026253562316/scratchpad/test-engineer-r1/vitest.config.ts --project integracao apps/worker/test/eliminar-titular.int.test.ts apps/api/test/pedido-titular.int.test.ts`

## infra-guardian · 1ª rodada · APROVADO · 2026-12-23 20:50:51 · `tasks/correcoes/2026-12-23-eliminacao-escape-homonimo-e-busca.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum (busca da coordenação, prévia do pedido e job de lote `titular.eliminar`, fora da janela letiva)
Rate limit: ok (`rl:busca-titular`, 30 por minuto por usuário, além do balde do F0; não mudou)
Fila e prioridade: ok (`titular.eliminar` segue na fila de lote, por escola, com a janela conferida antes de cada faixa; não mudou)
Concorrência: protegida (a troca segue em transação por faixa e é idempotente; o diff não abre corrida nova)
Índice e paginação: ok
- O homônimo e a busca leem as linhas da escola por índice começando em `escola_id`; a busca é limitada a 20.
- Medi em Postgres descartável, com esquema reduzido, sem estatística da escola e depois com `analyze`.
- Homônimo: até 18 ms com 900 alunos e até 89 ms com 5.000. Busca: até 7 ms e até 25 ms.
- O plano do homônimo é uma linha do titular contra as da escola, nos dois casos.

Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok (nenhum caminho quente novo; o job continua com o alerta de 48 h)
Bloqueantes: nenhum
Recomendações:
1. **O pior caso da faixa ainda passa de 2 s.** Fica em `packages/core/src/titular/troca-de-nome.ts:15-22`.
   - O comentário de `ORCAMENTO_DA_FAIXA_EM_BYTES` cita 0,7 s como teto, mas o custo cresce também com o tamanho do nome.
   - Não é regressão relevante: a versão nova é mais rápida ou equivalente à do HEAD, dentro do ruído. Medi 1.000 linhas, cerca de 4 MB, na máquina sob carga:

   | Nome e repetição por linha | Agora | HEAD |
   |---|---|---|
   | 55 letras, 1 vez | 186 ms | 1.087 ms |
   | 55 letras, 30 vezes | 836 ms | 1.181 ms |
   | 55 letras, 68 vezes | 1.738 ms | 2.338 ms |
   | cerca de 199 letras, 19 vezes | 3.663 ms | 3.967 ms |
   | 199 letras, muitos acentos, 12 vezes | 4.108 ms | 3.968 ms |

   - Os dois últimos casos estouram o `statement_timeout` e falhariam o job em toda tentativa, mas são improváveis em texto real.
   - Corrigir o comentário e levar esses números à linha já aberta no `TODO.md`, "Medir a faixa da troca de nome na VPS". A saída é baixar o orçamento ou reduzir a faixa pela metade quando der timeout.
2. **O nome colado a um caractere de controle raro não é trocado no `jsonb`** (`troca-de-nome.ts:103-110`).
   - Os escapes `\u00XX` (por exemplo `\u001f`) não viram marca, e o último dígito conta como letra da palavra.
   - Em 6.000 documentos sorteados, nenhum JSON saiu inválido. Houve 49 diferenças da referência; as 8 que imprimi são todas desse tipo.
   - Não trava a eliminação, e pela leitura do código o HEAD já se comportava assim. Cabe junto da linha nova do `TODO.md` sobre o nome partido por quebra de linha.

Não rodei as suítes de integração nem as mutações da tarefa. O que afirmo vem da leitura do diff e das sondas em `/tmp/claude-1000/s/026253562316/scratchpad/infra-guardian-r1/p.mts` e `/tmp/claude-1000/s/026253562316/scratchpad/infra-guardian-r1/q.cjs`.

## test-engineer · 2ª rodada · APROVADO · 2026-12-23 21:07:09 · `tasks/correcoes/2026-12-23-eliminacao-escape-homonimo-e-busca.md`

VEREDITO: APROVADO

**Correção exigida na 1ª rodada (a flag `'g'` de `nomeComparavel`): feita.**
- **Caso novo:** está em `apps/worker/test/eliminar-titular.int.test.ts:738`, com o titular "Ana Maria  Souza" e o outro "Ana Maria Souza". Ele cobre o aluno ativo e o nome livre na lista.
- **O teste falharia sem a regra:** sem o `'g'`, o Postgres junta só a primeira sequência de espaços e o duplo antes de "Souza" fica. Os nomes deixam de ser iguais, a troca acontece e as asserções caem pelo motivo certo: o texto do outro intacto, `nomeTrocado: false` e `homonimo: true`.
- **Bloco de mutação:** o 25º bloco tira só o `'g'`. A linha removida é idêntica à de `packages/core/src/titular/nome-comparavel.ts:13`, e o teste citado existe com esse nome. Concluí isso por leitura; não rodei a mutação, que é do portão.

**Cenários exigidos (o que o diff mudou):**
1. Homônimo com espaço repetido depois da segunda palavra.
2. Busca com o mesmo formato de nome.
3. Busca com espaço sem quebra no termo.
4. Nome do titular logo antes de uma quebra de linha seguida do nome de outro.

**Cobertos:** os quatro.
- O 1 está no caso acima.
- O 2 e o 3 são os dois casos novos de "a busca acha o titular com …", em `apps/api/test/pedido-titular.int.test.ts`. Conferem o id e o nome gravado, não só o status.
- O 4 é o campo `f` de "o nome que começa pela letra de um escape é trocado quando é ele mesmo…".

**Conferências:**
- Os dois arquivos passaram na árvore atual: 98 testes, contra 95 na rodada anterior.
- Não há `.skip`, `.only` nem `.todo` neles.
- No código de produção, este diff só mudou o comentário de `ORCAMENTO_DA_FAIXA_EM_BYTES`, então nenhuma cláusula nova ficou sem bloco.
- As três linhas novas do `cenarios.md` descrevem casos da correção `2026-12-23-nome-nfc-nfd-na-eliminacao`. Não reauditei esses testes.

Bloqueantes: nenhum

Recomendações: nenhuma nova. A da 1ª rodada (nome cadastrado com tabulação ou outro controle no meio, que não sai do `jsonb`) está no `TODO.md`, com dono, e em "Recomendações sem aplicar".

Arquivos relevantes:
- `packages/core/src/titular/nome-comparavel.ts`
- `apps/worker/test/eliminar-titular.int.test.ts`
- `apps/api/test/pedido-titular.int.test.ts`
- `tasks/correcoes/2026-12-23-eliminacao-escape-homonimo-e-busca.md`

## revisor-geral · 2ª rodada · APROVADO · 2026-12-23 21:07:10 · `tasks/correcoes/2026-12-23-eliminacao-escape-homonimo-e-busca.md`

VEREDITO: APROVADO

Escopo: respeitado. O diff da 2ª rodada traz o caso e a mutação que o `test-engineer` exigiu, casos extras de teste, o comentário de custo, três linhas no `cenarios.md` e as linhas do `TODO.md`. O único código de produção alterado é um comentário, em `troca-de-nome.ts`.

Aderência à Tech Spec: ok. A `techspec.md` e o `cenarios.md` do F3 descrevem o que o código faz. Os três cenários de NFC e NFD acrescentados têm teste em `apps/worker/test/eliminar-titular.int.test.ts:659-717`.

Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo). O `--faltando` não aponta nenhuma linha sem mutação.

Bloqueantes: nenhum

Correções da rodada anterior: eu não tinha exigido nenhuma. Das minhas três recomendações, a dos cenários foi feita. As outras duas (tabulação no nome cadastrado e NFC em `termoDaBusca`) viraram linha no `TODO.md`, com dono.

Recomendações:

1. **Mudança de comportamento fora da Tech Spec e do `cenarios.md`.**
   - A barra e a letra `n` escritas literalmente antes do nome deixaram de casar no `jsonb`. Isso está no teste (`apps/worker/test/eliminar-titular.int.test.ts:303-306`), no `TODO.md` e na tabela de recomendações da correção.
   - Falta uma linha no RF15 de `tasks/prd-lgpd-e-titular/cenarios.md` e meia frase na etapa 2 da eliminação da `techspec.md`.
   - Não bloqueia: a Tech Spec já define que cada escape vira uma marca, e esse caso é consequência disso.

2. **O documento da correção se contradiz.** Em `tasks/correcoes/2026-12-23-eliminacao-escape-homonimo-e-busca.md:16-18`, "Fora desta correção" diz "Nada.". As linhas 36-37 e a tabela "Recomendações sem aplicar" listam o que ficou de fora. A seção deveria apontar para as linhas novas do `TODO.md`.

3. **O comentário de `ORCAMENTO_DA_FAIXA_EM_BYTES` tem medida demais** (`packages/core/src/titular/troca-de-nome.ts:15-23`). São nove linhas, com números de três momentos diferentes. Bastam a regra (o custo cresce com o tamanho do nome e com as repetições por linha, e o pior caso passa dos 2 s) e a referência ao `TODO.md`, que já guarda os números.

Não rodei as suítes nem as mutações. O veredito vem da leitura dos arquivos, do diff e do carimbo.
