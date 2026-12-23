# Achados das revisões — `tasks/correcoes/2026-12-23-nome-nfc-nfd-na-eliminacao.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-23 14:36:12 · `tasks/correcoes/2026-12-23-nome-nfc-nfd-na-eliminacao.md`

```
VEREDITO: APROVADO
Caminhos de escrita em Nota: nenhum neste diff — todos com autor humano? sim (não há escrita a auditar)
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok
Supervisão do tutor: ok (não tocada)
Autonomia declarada e visível: sim (não tocada)
Bloqueantes: nenhum
Recomendações: 2, abaixo
```

**O que conferi**

- **Nota (regra 70, itens 1 e 2a).** A busca por escrita direta na tabela `nota` em `packages` e `apps` não achou nada. O teste de esquema em `mvp-tables.int.test.ts` afirma que a tabela não existe. Existe a coluna `correcao_discursiva.nota`, exceção já prevista nesse teste. O diff não a toca, e não reauditei quem escreve nela.
- **Auditoria (item 6).**
  - Cada linha alterada de execução, consumo, artefato e entrega continua gravando `titular.nome_trocado` na mesma transação.
  - A conversa do professor segue trocada sem entrada por linha, como já era.
  - A troca só mexe no texto. Autor, data e estado da aprovação não mudam.
- **Aprovação registrada (item 3).** A justificativa de rejeição só perde o nome do titular. O resto do texto fica como foi escrito, e o teste novo prova isso nas duas formas do acento.
- **Dado de outro aluno.**
  - O homônimo passou a comparar em NFC junto com a troca. Sem isso, a troca ampliada apagaria o nome de outro aluno.
  - A fronteira de palavra agora inclui o acento solto, então "Ana Jose" não casa mais dentro de "Ana José".
  - Os dois casos têm teste.
- **Aviso à coordenação antes do pedido.** `titulares.repository.ts` usa a mesma `haHomonimoDoTitular`, então a prévia, o registro e o job continuam com a mesma regra.
- **Execução.** Rodei `apps/worker/test/eliminar-titular.int.test.ts`: 46 de 46 passaram. Não rodei as mutações da ficha.

**Recomendações**

1. **Espaço duplo no meio do nome** (`packages/core/src/titular/homonimo.ts:23` e `:28`). É anterior a esta correção.
   - **Problema:** a troca casa qualquer quantidade de espaços (`troca-de-nome.ts:109`), mas o homônimo só tira os das pontas. Pela leitura do código, "Ana  Souza" (dois espaços) e "Ana Souza" não são vistos como homônimos, e a eliminação de um apagaria o nome do outro no texto. Não rodei esse caso.
   - **Origem possível:** `correcaoDeNomeSchema` (`packages/shared/src/privacidade/titular.ts:180`) aceita espaço duplo.
   - **Sugestão:** juntar os espaços nos dois lados da comparação, com um teste, ou registrar no `TODO.md`.
2. **Ficha da correção.** A seção "Fora desta correção" diz "Nada", mas a busca de titulares ficou de fora e foi para o `TODO.md`. Vale citar ali. Vale também priorizar esse item: quem não é achado na busca não tem o pedido registrado.

**Arquivos relevantes**

- `packages/core/src/titular/homonimo.ts`
- `packages/core/src/titular/troca-de-nome.ts`
- `packages/shared/src/privacidade/titular.ts`
- `apps/api/src/privacidade/titulares.repository.ts`
- `apps/worker/test/eliminar-titular.int.test.ts`
- `tasks/correcoes/2026-12-23-nome-nfc-nfd-na-eliminacao.md`

## revisor-geral · 1ª rodada · APROVADO · 2026-12-23 14:36:20 · `tasks/correcoes/2026-12-23-nome-nfc-nfd-na-eliminacao.md`

```
VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok (as duas mudanças estão no bloco da 15.0 da techspec do F3)
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum
```

Rodei a expressão nova no Postgres de teste (PostgreSQL 18.6, UTF8). As quatro combinações de NFC e NFD casam, inclusive em maiúsculas. Casa também o nome com uma letra em cada forma, e "Joao Silva" não casa "João Silva" em NFD.

**Recomendações:**

1. **Homônimo e troca ainda divergem no espaço interno.** Isso é anterior a esta correção.
   - **Defeito:** a troca casa qualquer sequência de espaços (`[[:space:]]+`), mas `packages/core/src/titular/homonimo.ts:23` e `:28` só tiram o espaço das pontas. No banco, "Ana  Souza" (dois espaços) e "Ana Souza" não são homônimos, e a troca de um apaga o nome do outro nos textos livres.
   - **Como chega ao banco:** `correcaoDeNomeSchema` (`packages/shared/src/privacidade/titular.ts:180`) aceita espaço duplo no meio do nome.
   - **Por que importa:** é o mesmo risco que a "Causa" usa para mudar os dois arquivos juntos.
   - **O que fazer:** compactar o espaço nos dois lados da comparação, ou abrir linha no `TODO.md` com dono.

2. **O JSDoc de `padraoDoNome` está desatualizado e com uma frase ilegível** (`packages/core/src/titular/troca-de-nome.ts:94-102`).
   - O exemplo `[éÉ]` não existe mais: letra com acento agora vira `(?:é|É|é|É)`, com as duas últimas em NFD.
   - "A letra com dois acentos só casa inteira (NFC) ou toda separada (NFD), que é o que o português não tem" não se entende. Sugestão: "A letra com dois acentos, que o português não tem, só casa inteira (NFC) ou toda separada (NFD)".

3. **A techspec do F3 ficou com a mesma imprecisão.** `tasks/prd-lgpd-e-titular/techspec.md`, no bloco "A troca de nome", ainda diz "cada letra vira `[aA]`". Isso só vale para a letra sem acento.

4. **O `cenarios.md` do F3 não ganhou os casos novos.** Em `tasks/prd-lgpd-e-titular/cenarios.md:325-342` (RF15, troca de nome) nada contradiz a correção. Faltam estas linhas:
   - cadastro e texto em formas diferentes;
   - nome que só difere pelo acento, em NFD;
   - homônimo entre as duas formas.

5. **O documento da correção se contradiz.** "Fora desta correção" diz "Nada", mas "Mesmo padrão" deixa de fora a busca de titulares (`apps/api/src/privacidade/titulares.repository.ts:76`), que foi para o `TODO.md`. Cite-a nas duas seções.

6. **Priorize essa linha do `TODO.md`.** Sem achar a pessoa na busca, a coordenação não registra o pedido, e a eliminação corrigida aqui não chega a rodar para quem está cadastrado em NFD.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-23 14:36:31 · `tasks/correcoes/2026-12-23-nome-nfc-nfd-na-eliminacao.md`

VEREDITO: APROVADO

**Campos pessoais tocados:** nenhum novo. A correção muda só a comparação de `usuario.nome` e `lista_nome.nome` e a busca do nome completo nas oito colunas de texto livre já cobertas.

**Fora da tabela de dados do docs/lgpd.md:** nada.

**Autorização por objeto:** ok. As duas consultas de `homonimo.ts` seguem presas a `escola_id` do contexto. A resposta continua só sim ou não, sem dizer quem é o outro. Nenhuma rota mudou.

**Logs:** limpos. Nenhuma linha de log nova.

**Auditoria:** presente e inalterada (`titular.nome_trocado` por linha, `pedido.concluido`).

**Envio externo:** nenhum.

**Seed/fixture:** sintético.

**O que conferi**
- Rodei o padrão novo no Postgres de teste, só com `select`. Foram dez nomes, nas duas formas de cadastro, nas duas de texto e em três caixas, em `text` e `jsonb`.
- O nome saiu em todas as combinações, menos no `İ` turco em minúscula, que não é caso do português.
- "Ana Jose" não casa "Ana José" em nenhuma das duas formas.
- A mudança do homônimo junto com a da troca é necessária: sem ela, a troca apagaria o nome do outro aluno.
- Não rodei a suíte nem as mutações. O teste para os workers do compose, e o ambiente é compartilhado.

**Bloqueantes:** nenhum.

**Recomendações**

1. **Abrir `/corrigir` próprio, com prioridade: um nome comum pode travar a eliminação.**
   - **Onde:** `packages/core/src/titular/troca-de-nome.ts`, `ANTES_DO_NOME_EM_JSON`. O defeito é anterior a esta correção; reproduzi no HEAD e no código novo.
   - **O que acontece:** a letra do escape JSON é lida como a primeira letra do nome. Titular "Nelson Silva" e texto `Alunos:\nElson Silva` viram `\[nome removido]`, e o `::jsonb` falha com `22P02`. O mesmo ocorre com "Taline" e "Aline" depois de uma tabulação.
   - **Efeito:** o job falha em toda tentativa e o titular não é eliminado. É a causa 4 do runbook, em "Eliminação do titular agendada há mais de 48 h do prazo".
   - **Correção sugerida:** a fronteira não pode aceitar começo logo depois de uma barra invertida que abre escape, preservando a barra literal (`\\`). Pede um teste com Nelson/Elson. Até lá, registrar no `TODO.md`.

2. **A correção abre uma variante rara do mesmo defeito, que o documento diz evitar.** Cadastro "Ñato Lima" e texto com quebra de linha seguida de til solto e "ato Lima" agora geram JSON inválido; no HEAD não geravam. A entrada é degenerada, e a correção do item 1 resolve as duas. Vale ajustar a seção "Causa".

3. **Nome com dois acentos na mesma letra, escrito pela metade, deixou de casar.**
   - "Nguyễn" gravado como `ê` + til, no cadastro e no texto, casava no HEAD e agora não casa. O pedido ainda conclui com `nomeTrocado = true`.
   - O documento declara o limite, mas não que é uma perda.
   - Basta incluir nas alternativas da letra as formas intermediárias, ou ao menos a grafia original do cadastro.

4. **O homônimo não vê espaço interno repetido (anterior à correção).**
   - "Ana  Souza" e "Ana Souza" não são homônimos em `homonimo.ts`, mas a troca casa os dois e apagaria o nome do outro.
   - A importação de alunos compacta os espaços; o nome avulso (`nomeDigitadoSchema`) não. Registrar no `TODO.md`.

5. **Busca de titulares** (`apps/api/src/privacidade/titulares.repository.ts`, `find`): já está no `TODO.md`, com dono. Convém fazer logo, porque quem não é achado não tem o pedido registrado.

## test-engineer · 1ª rodada · APROVADO · 2026-12-23 14:37:39 · `tasks/correcoes/2026-12-23-nome-nfc-nfd-na-eliminacao.md`

VEREDITO: APROVADO

**Execuções**
- `apps/worker/test/eliminar-titular.int.test.ts`: na 1ª execução, 45 passaram e 1 falhou. Na 2ª, os 46 passaram.
- A falha foi em "o log leva só o evento e o resultado…" (linha 1163), caso anterior a esta correção e fora do diff. Ver a recomendação 1.
- `apps/api/test/pedido-titular.int.test.ts`: 26 de 26. É o outro consumidor de `haHomonimoDoTitular`.
- `mutacoes.ts --faltando`: nenhuma linha nova sem bloco. Não reexecutei as mutações; conferi por leitura os 15 blocos contra o diff e contra os cenários.

**Cenários exigidos:**
1. Cadastro em NFC com texto em NFD, e o contrário, em `jsonb` e em `text`
2. O resto do texto fica na forma em que foi escrito
3. Nome que só difere pelo acento é outra pessoa, antes e depois do nome
4. Homônimo nas duas formas, por aluno ativo e por nome livre na lista
5. Letra cuja maiúscula são duas letras
6. Metacaracteres, com o JSON ainda válido
7. Permissão e isolamento entre escolas
8. Job do mesmo pedido em paralelo

**Cobertos:** todos.
- **1 e 2:** "o nome cadastrado em $cadastro sai do texto escrito em $escrita…". O trecho "Revisão da aplicação" confere que nada foi normalizado, e as caixas alta e baixa também passam por ali.
- **3:** "o nome sem acento não casa o de outra pessoa…", em NFC e NFD. Usa `execucao_agente` e `entrega`, e assim chega às quatro constantes de fronteira.
- **4:** "o homônimo é visto com o titular em $cadastro…". As escolas `c` (aluno ativo) e `d` (lista) são separadas, então cada comparação de `homonimo.ts` tem prova própria, nos dois lados.
- **5 e 6:** o caso novo do `ß` e o caso já existente dos metacaracteres.
- **7:** casos já existentes: "o pedido de outra escola não é alcançado…", o bloco de isolamento (inclui `haHomonimoDoTitular` com o id de A no contexto de B) e, na API, "o homônimo não olha a escola B…". A correção não mexe em permissão.
- **8:** "[P] dois jobs do mesmo pedido ao mesmo tempo…", já existente.

As asserções são sobre o texto gravado e as marcas do pedido, em Postgres real. O diff não tem `.skip`, mock nem provedor pago.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **Caso instável, anterior à correção** (`eliminar-titular.int.test.ts:1136` e `1163`).
   - **O que vi:** falhou uma vez em duas, com um campo `jobId` inesperado.
   - **Causa provável, por leitura:** o despachante ligado na linha 1136 usa o mesmo `log` do arquivo e só para no `afterAll`. Ele registra `{ evento, jobId }` (`apps/despachante/src/outbox-relay.ts:307`) no meio do caso seguinte. Outra execução no mesmo banco, como a dos revisores em paralelo, pode provocar isso. Não capturei a linha de log que causou a falha.
   - **Correção:** dar um `InMemoryLog` próprio ao caso do worker, ou encerrar o despachante no `onTestFinished`. Como o arquivo está alterado, essa falha pode derrubar o portão desta correção. Não é bloqueante porque não envolve a regra corrigida.
2. **Homônimo com espaço duplo no meio do nome, também anterior.** A troca casa qualquer sequência de espaços (`[[:space:]]+`), mas `homonimo.ts:23` e `:28` só tiram os das pontas. Com "Ana  Souza" e "Ana Souza" na mesma escola, o homônimo não seria visto e a troca apagaria o nome do outro aluno. É a mesma classe do defeito corrigido aqui ("os dois mudam juntos"). Não verifiquei se toda entrada de nome já junta os espaços. Vale um item no `TODO.md`, com teste.
3. **Texto com as duas formas misturadas no mesmo nome** (uma letra em NFC e outra em NFD). O padrão trata letra a letra e deve casar, mas nenhum caso prova.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-23 14:38:52 · `tasks/correcoes/2026-12-23-nome-nfc-nfd-na-eliminacao.md`

```
VEREDITO: APROVADO
Caminho quente tocado: nenhum (job de lote `titular.eliminar`, fora da janela letiva; prévia e registro do pedido na coordenação)
Rate limit: ok (não alterado)
Fila e prioridade: ok (segue na fila de lote, janela letiva conferida antes de cada faixa)
Concorrência: protegida (trava do pedido na etapa 3 e troca idempotente, não alteradas; nas duas formas do acento, o `[nome removido]` não volta a casar)
Índice e paginação: ok (a troca segue em faixas por `(escola_id, id)`; o homônimo já não usava índice de nome, parte do titular por id e varre só a escola)
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok (nada novo no caminho quente)
Bloqueantes: nenhum
Recomendações:
1. tasks/correcoes/2026-12-23-nome-nfc-nfd-na-eliminacao.md, seção "Correção", item "Custo medido": o texto diz 12 a 13 ms na busca e 20 a 22 ms na troca, iguais nos dois padrões. Não reproduzi isso. Corrigir o número, porque é ele que justifica a folga até o `statement_timeout` de 2 s.
2. packages/core/src/titular/troca-de-nome.ts, `ORCAMENTO_DA_FAIXA_EM_BYTES`: o comentário traz só a medida do padrão antigo (580 ms). Atualizar com a do padrão novo. Se a VPS for mais lenta que a máquina de teste, baixar o orçamento da faixa: a faixa que passa de 2 s falha o job, e a repetição tende a falhar no mesmo ponto.
```

**Medida que sustenta o veredito.** Rodei o `update` real em `jsonb`, com cerca de 4 MB por faixa, no `educa-teste-3-postgres-1`. Usei tabela temporária com `rollback`, e a máquina estava com carga entre 15 e 19.

| Caso | Padrão antigo | Padrão novo |
|---|---|---|
| Nome real acentuado, uma vez por linha, texto em NFC | 470 a 499 ms | 504 a 550 ms |
| Nome real acentuado, uma vez por linha, texto em NFD | 410 a 430 ms (não casava) | 494 a 520 ms |
| Nome repetido 90 vezes por linha, texto em NFC | 1.391 a 1.415 ms | 1.510 a 1.533 ms |
| Nome repetido 90 vezes por linha, texto em NFD | 411 a 422 ms (não casava) | 1.533 a 1.564 ms |
| Nome de 200 caracteres que não aparece no texto | 1.013 a 1.102 ms | 1.234 a 1.474 ms |

- **Folga:** o pior caso dentro do orçamento da faixa ficou em 1,56 s, abaixo dos 2 s.
- **Homônimo:** comparar 20 mil nomes passou de 9 ms para 49 ms, aceitável fora do caminho quente.
- **Banco:** o de teste está em `UTF8`, que o `normalize()` exige.

Não rodei a suíte de testes nem as mutações; a auditoria foi por leitura do diff e por essas medidas. As sondas estão em `/tmp/claude-1000/s/173816183243/scratchpad/infra-guardian-r1/`.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-23 15:11:30 · `tasks/correcoes/2026-12-23-nome-nfc-nfd-na-eliminacao.md`

```
VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok (o bloco da 15.0 em techspec.md do F3 já descreve a letra com acento como alternação das duas formas e o homônimo em NFC)
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum
Recomendações: 2, abaixo
```

Auditei o diff desde a 1ª rodada e li por completo `troca-de-nome.ts` e `homonimo.ts`. Não rodei testes nem mutações.

**Desde a 1ª rodada**
- **Código de produção:** só mudaram comentários em `troca-de-nome.ts`. O comportamento é o mesmo que aprovei.
- **Teste novo:** o caso das duas formas misturadas confere o texto gravado, em `jsonb` e em `text`, nos dois sentidos.
- **Caso instável:** o log próprio do caso "montado no worker de lote" impede que o despachante escreva no log conferido pelo caso seguinte. Nenhuma asserção foi afrouxada.
- **Minhas recomendações da 1ª rodada:**
  - O JSDoc e a techspec foram corrigidos.
  - O espaço duplo no homônimo, a busca de titulares e os três casos do `cenarios.md` foram para o `TODO.md`, com dono.
  - A recusa de citar a busca em "Fora desta correção" está justificada.

**Recomendações**
1. **O `TODO.md` esconde uma tarefa dentro de outra.** Os três casos do `cenarios.md` (RF15) ficaram dentro da linha do escape JSON (`ANTES_DO_NOME_EM_JSON`). Eles descrevem comportamento que já está no código desta correção e não dependem do escape. Uma linha própria evita que sumam quando a outra for fechada.
2. **Corrija o homônimo com espaço duplo junto com o escape JSON.** A linha do `TODO.md` está sem a marca de prioridade. O defeito é anterior a esta correção, mas a eliminação de um aluno pode apagar o nome de outro nos textos, sem erro visível.

**Arquivos relevantes**
- `packages/core/src/titular/troca-de-nome.ts`
- `packages/core/src/titular/homonimo.ts`
- `apps/worker/test/eliminar-titular.int.test.ts`
- `TODO.md`

## test-engineer · 2ª rodada · APROVADO · 2026-12-23 15:11:46 · `tasks/correcoes/2026-12-23-nome-nfc-nfd-na-eliminacao.md`

VEREDITO: APROVADO

**O que mudou desde a 1ª rodada**
- Teste: entrou o caso das duas formas misturadas, e o caso do worker de lote ganhou um log próprio.
- Produção: só comentários de `troca-de-nome.ts`. A lógica é a que já estava aprovada, e `homonimo.ts` não mudou.
- Documentos: a ficha, a `techspec.md` e o `TODO.md`.

**Execuções**
- `npx vitest run apps/worker/test/eliminar-titular.int.test.ts`: 47 de 47, em uma execução.
- `mutacoes.ts --faltando`: nenhuma linha nova de produção com condição sem bloco. Não reexecutei as mutações. Os 15 blocos continuam batendo com o código, por leitura.

**Cenários exigidos:** os oito da 1ª rodada, mais o nome com uma letra em NFC e outra em NFD.

**Cobertos:** todos.
- **Formas misturadas:** "o nome com as duas formas misturadas, uma letra em NFC e outra em NFD, sai do texto, em jsonb e em texto" (`eliminar-titular.int.test.ts:652`).
  - Cobre os dois sentidos da mistura e confere o texto gravado em `execucao_agente` (jsonb) e em `entrega` (texto).
  - Por leitura, falharia se o padrão casasse só o nome inteiro em NFC ou inteiro em NFD. Os outros casos não pegam isso.
- **Os outros oito:** seguem com os mesmos testes, que o diff não tocou.

**Recomendações da 1ª rodada**
1. **Caso instável: feita.** O worker e o despachante desse caso usam `logDoWorker` (linhas 1145 a 1152), e nenhum outro despachante do arquivo escreve no `log` compartilhado. As asserções do caso do log não foram afrouxadas. A ficha registra dez execuções seguidas verdes; não as repeti.
2. **Homônimo com espaço duplo:** está no `TODO.md`, com dono e pedido de teste. É anterior a esta correção.
3. **Formas misturadas no mesmo nome: feita**, com o caso acima.

O diff não tem `.skip`, teste comentado, mock que esconda a regra nem provedor pago.

**Bloqueantes:** nenhum.

**Recomendações:** nenhuma nova.

**Arquivos relevantes**
- `apps/worker/test/eliminar-titular.int.test.ts`
- `packages/core/src/titular/troca-de-nome.ts`
- `packages/core/src/titular/homonimo.ts`
- `tasks/correcoes/2026-12-23-nome-nfc-nfd-na-eliminacao.md`
