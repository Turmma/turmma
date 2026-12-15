# Correção — a vitrine não semeia a prova no papel aprovada com discursivas, e o Validador não tem o que fotografar em `/aluno/atividades/:id`

**Origem:** `TODO.md`, o acréscimo da assistente-e-papel-na-discursiva, 13.0, ao item "A vitrine cheia semeia atividade aplicada" (`frontend-reviewer` 1ª, 15/12/2026): a Mesa não pôde fotografar o resultado do aluno na 1ª rodada da 13.0. Só o acréscimo; o resto do item (atividade aplicada comum, avaliativa, título sem espaço, "Para fazer", a medida de 44 px) segue aberto.
**Subagentes obrigatórios:** `privacy-guardian`, `conformidade-reviewer`, `test-engineer`, `revisor-geral`, `tenancy-guardian`, `infra-guardian`
<!-- Os dois primeiros vêm do PEDIDO do Orquestrador; `test-engineer` é de toda correção; `revisor-geral`, `tenancy-guardian` e `infra-guardian` são o que o `portao-local.ts revisores` pede (a correção toca `tools/` e `apps/api/test/`). -->

## Sintoma

`tools/vitrine/` não semeia nenhuma atividade aplicada. O resultado da discursiva no papel (`ResultadoDaDiscursiva`, "Sua resposta está na folha que você entregou.", o nível, a devolutiva e "Você não respondeu esta questão.") só existe depois de a professora aplicar a prova no papel, lançar as discursivas e aprovar o lote, e a vitrine não chega a esse ponto: `node tools/vitrine/vitrine.ts foto aluno /aluno/atividades/<id>` não tem `<id>` para abrir, e a tela da 13.0 ficou sem foto do Validador.

## Fora desta correção

Nada: o PEDIDO do Orquestrador diz que não há tarefa em curso na árvore. Ficam de fora o resto do item do `TODO.md` (a atividade aplicada comum, a avaliativa, o título sem espaço, a "Para fazer" aberta e a medida de 44 px com `boundingBox()`).

## Causa

A semente da escola cheia (`montarEscolaCheia`, `tools/vitrine/escola.ts`) monta a governança, a turma com "Precisam de atenção" e a sala, e nada de atividade aplicada no papel. A prova no papel não se grava à mão no banco: o gatilho `atividade_aplicada_encerrar_papel` só deixa encerrar com a marca do código do encerramento, a tentativa e a resposta do papel têm gatilho de origem e `validacao_do_lote_discursivas_corrigidas` recusa o lote com discursiva sem correção. O caminho que o banco aceita é o da professora, pelas rotas, e a vitrine não o fazia.

**Padrão procurado no repositório:** a mesma lacuna existe para a atividade aplicada comum (o resto do item do `TODO.md`, fora desta correção). Não há outra semente da vitrine que aplique prova: `tools/vitrine/` e `e2e/support/` conferidos.

## Teste que reproduz

`apps/api/test/vitrine-prova-no-papel.int.test.ts` (novo: sobe a API em processo, e a vitrine é montada contra ela; mora em `apps/api/test/` porque o `typecheck` da raiz só cobre `tools/`, e importar o `test-api.ts` de lá arrastava a API inteira para a configuração dele):
- `a escola cheia tem a prova no papel aprovada, só de discursivas: …`: o aluno da vitrine entra pela matrícula e lê `GET …/meu-diagnostico`: total zero, duas discursivas, a primeira com `texto` nulo, níveis `[2, 1]`, devolutiva **igual à `DEVOLUTIVA_DA_VITRINE`** e `corrigidaPor` a professora; a segunda em branco, sem texto e sem nível;
- `a escola cheia tem a prova no papel aprovada, e a única discursiva corrigida do lote é a do aluno da vitrine`: entre as linhas de `correcao_discursiva` da aplicação, a única com nível ou devolutiva é a do aluno da vitrine, com os níveis `[2, 1]` e a devolutiva da professora (a em branco também grava linha, com nível e devolutiva nulos, e por isso o filtro). **Limite:** a turma 2ºB da vitrine tem um aluno só (a governança cria o Caio e mais nenhum), então a cláusula "os outros ficam em branco" não tem alcance hoje, e a mutação `respondeu = true` fica verde até lá (motivo abaixo). Com um colega no 2ºB, a linha dele com nível e devolutiva derrubaria este caso; a prova de verdade da cláusula pede uma escola de teste com dois alunos na turma, e está no `TODO.md`. Não se acrescentou aluno à turma só para isso: mudaria a lista, o lote e as fotos de outras telas;
- `a escola vazia não tem prova no papel nem aplicação nenhuma`: **guarda de regressão**, e não prova de regra: nenhuma cláusula desta correção a derruba (a vazia nunca recebe a prova), e ela existe para a prova não vazar para a escola vazia se a semente mudar;
- `o lote da prova no papel é o sétimo da escola cheia…`: o `apresentado` do lote dela passa pelo `loteApresentadoSchema` (a tela Aprovar não responde 500), sem questão objetiva, e a escola cheia passa a ter 7 lotes. O caso dos 6 de `tools/vitrine/escola.int.test.ts` segue valendo, com `provaNoPapel: false` (a integração dali só tem o banco).

`tools/vitrine/escola.test.ts › dá o endereço do resultado da prova no papel só na escola que a tem`: o resumo traz `/aluno/atividades/<id>` na cheia e nada na vazia.

Vermelho antes: `expected undefined to be defined` (`vitrine.provaNoPapel`) e `expected [ …(6) ] to have a length of 7 but got 6` (medidos no teste de integração da vitrine, antes de a prova ir para o arquivo novo). Verde depois: 3 casos do arquivo novo, 11 de `tools/vitrine/escola.int.test.ts` e 16 da unidade.

## Correção

- `tools/vitrine/prova-no-papel.ts` (novo): `semearProvaNoPapel(url, escola)`. Cria o artefato de duas discursivas sem objetiva (`criarAtividadeNoBanco`, rubrica de dois critérios e três níveis) e, **pelas rotas, com a sessão da professora** (`fetch`, sem Playwright, para `montar` não carregar o navegador): aplica no papel (uma versão: sem objetiva não há caderno para trocar), marca a presença de cada aluno da turma (`PUT …/respostas` sem marca), encerra, lança as duas discursivas (a primeira do aluno da vitrine com níveis `[2, 1]` e devolutiva da professora; a segunda em branco; os outros alunos, se houver, as duas em branco, porque a aprovação exige a folha de todos) e aprova o lote. Não abre destaque nenhum: a prova só de discursivas não tem (o destaque é da correção de objetiva), e a semente recusa se passar a ter. O aluno da vitrine é reconhecido pelo **id** que a credencial de matrícula dele guarda (`matriculaDoAluno`), e não pelo nome.
- `tools/vitrine/escola.ts`: `Acessos.provaNoPapel` (só a cheia), `montarVitrine({ provaNoPapel })` (padrão ligado; pede a API alcançável em `url`) e a linha do resumo com o endereço `/aluno/atividades/<id>`.
- `tools/vitrine/escola.int.test.ts`: a vitrine do banco só passa a montar com `provaNoPapel: false`; o resto do arquivo não muda.
- `apps/api/test/vitrine-prova-no-papel.int.test.ts` (novo): sobe a API em processo (`subirApi`), monta a vitrine contra ela (a falha da montagem reprova cada caso, em vez de derrubar a suíte, para a mutação da semente ser um caso vermelho) e lê o que o aluno recebe.

**O que a semente não traz (regras 20 e D55):** nenhum texto de aluno (no papel a resposta fica na folha), nenhum dado pessoal novo (alunos, professora e turma já eram da vitrine), nenhuma nota nem soma: o nível e a devolutiva são da professora, escritos por ela pela rota, e a IA não escreve nada na prova. A devolutiva é texto sintético sobre o trabalho, sem juízo sobre a pessoa.

## Mutações

--faltando: 0 linhas (13 blocos, 3 motivos)

```mutacao
arquivo: tools/vitrine/escola.ts
teste: apps/api/test/vitrine-prova-no-papel.int.test.ts › a escola cheia tem a prova no papel aprovada
-    ? await semearProvaNoPapel(url, {
+    ? undefined && await semearProvaNoPapel(url, {
```

```mutacao
arquivo: tools/vitrine/escola.ts
teste: apps/api/test/vitrine-prova-no-papel.int.test.ts › a escola cheia tem a prova no papel aprovada
-    ...(provaNoPapel === undefined ? {} : { provaNoPapel }),
+    ...(provaNoPapel === undefined ? {} : {}),
```

```mutacao
arquivo: tools/vitrine/escola.ts
teste: tools/vitrine/escola.test.ts › dá o endereço do resultado da prova no papel
-    ...(provaNoPapel === undefined ? [] : [`    prova no papel aprovada, só de discursivas ("${provaNoPapel.titulo}"; uma com nível e devolutiva, outra em branco): ${url}/aluno/atividades/${provaNoPapel.atividadeAplicadaId}`]),
+    ...(provaNoPapel === undefined ? [] : []),
```

```mutacao
arquivo: tools/vitrine/escola.ts
teste: tools/vitrine/escola.test.ts › dá o endereço do resultado da prova no papel
falha: not.toContain('prova no papel')
-    ...(provaNoPapel === undefined ? [] : [`    prova no papel aprovada, só de discursivas ("${provaNoPapel.titulo}"; uma com nível e devolutiva, outra em branco): ${url}/aluno/atividades/${provaNoPapel.atividadeAplicadaId}`]),
+    ...(provaNoPapel === undefined ? ['    prova no papel (sem)'] : [`    prova no papel aprovada, só de discursivas ("${provaNoPapel.titulo}"; uma com nível e devolutiva, outra em branco): ${url}/aluno/atividades/${provaNoPapel.atividadeAplicadaId}`]),
```

```mutacao
arquivo: tools/vitrine/prova-no-papel.ts
teste: apps/api/test/vitrine-prova-no-papel.int.test.ts › a escola cheia tem a prova no papel aprovada
-    const resposta = await fetch(`${url}/v1/sessao/email`, {
+    const resposta = await fetch(`${url}/v1/sessao/emailx`, {
```

```mutacao
arquivo: tools/vitrine/prova-no-papel.ts
teste: apps/api/test/vitrine-prova-no-papel.int.test.ts › a escola cheia tem a prova no papel aprovada
-      headers: { authorization: `Bearer ${this.#token}`, ...(corpo === undefined ? {} : { 'content-type': 'application/json' }) },
+      headers: { authorization: `Bearer ${this.#token}`, ...(corpo === undefined ? {} : {}) },
```

```mutacao
arquivo: tools/vitrine/prova-no-papel.ts
teste: apps/api/test/vitrine-prova-no-papel.int.test.ts › a escola cheia tem a prova no papel aprovada
-      ...(corpo === undefined ? {} : { body: JSON.stringify(corpo) }),
+      ...(corpo === undefined ? {} : {}),
```

```mutacao
arquivo: tools/vitrine/prova-no-papel.ts
teste: apps/api/test/vitrine-prova-no-papel.int.test.ts › a escola cheia tem a prova no papel aprovada
-    return resposta.status === 204 ? (undefined as T) : (JSON.parse(texto) as T)
+    return resposta.status === 0 ? (undefined as T) : (JSON.parse(texto) as T)
```

```mutacao
arquivo: tools/vitrine/prova-no-papel.ts
teste: apps/api/test/vitrine-prova-no-papel.int.test.ts › a escola cheia tem a prova no papel aprovada
-  const { alunos } = await dela.chamar<{ alunos: { alunoId: string }[] }>('GET', `${base}/papel/folhas`)
+  const { alunos } = await dela.chamar<{ alunos: { alunoId: string }[] }>('GET', `${base}/papel/folha`)
```

```mutacao
arquivo: tools/vitrine/prova-no-papel.ts
teste: apps/api/test/vitrine-prova-no-papel.int.test.ts › a escola cheia tem a prova no papel aprovada
-  for (const { alunoId } of alunos) await dela.chamar('PUT', `${base}/papel/alunos/${alunoId}/respostas`, { marcas: [], substituir: false })
+  for (const { alunoId } of alunos) await dela.chamar('PUT', `${base}/papel/alunos/${alunoId}/respostasx`, { marcas: [], substituir: false })
```

```mutacao
arquivo: tools/vitrine/prova-no-papel.ts
teste: apps/api/test/vitrine-prova-no-papel.int.test.ts › a escola cheia tem a prova no papel aprovada
-    await dela.chamar('PUT', `${base}/papel/alunos/${alunoId}/discursivas/1`, respondeu ? { niveis: [...NIVEIS_DA_DISCURSIVA_RESPONDIDA], devolutiva: DEVOLUTIVA_DA_VITRINE } : { niveis: null, devolutiva: null })
+    await dela.chamar('PUT', `${base}/papel/alunos/${alunoId}/discursivas/1`, false ? { niveis: [...NIVEIS_DA_DISCURSIVA_RESPONDIDA], devolutiva: DEVOLUTIVA_DA_VITRINE } : { niveis: null, devolutiva: null })
```

```mutacao
arquivo: tools/vitrine/prova-no-papel.ts
teste: apps/api/test/vitrine-prova-no-papel.int.test.ts › a escola cheia tem a prova no papel aprovada
-    await dela.chamar('PUT', `${base}/papel/alunos/${alunoId}/discursivas/2`, { niveis: null, devolutiva: null })
+    await dela.chamar('PUT', `${base}/papel/alunos/${alunoId}/discursivas/1`, { niveis: null, devolutiva: null })
```

```mutacao
arquivo: tools/vitrine/escola.ts
teste: apps/api/test/vitrine-prova-no-papel.int.test.ts › a escola cheia tem a prova no papel aprovada
-  const cheia = await montarEscolaCheia(url, ativarMfa, opcoes.provaNoPapel !== false)
+  const cheia = await montarEscolaCheia(url, ativarMfa, opcoes.provaNoPapel === false)
```

Sem bloco, com o motivo (as recusas da semente, que só disparam quando a API não responde como a vitrine espera; nenhum cenário do teste de integração as alcança sem quebrar o ambiente):

- `corpo.etapa !== 'pronta'`: a professora da vitrine entra sem segundo fator; se um dia o exigir, o `token` falta junto e a recusa vem igual pela outra metade da linha.
- `corpo.token === undefined`: só estreita `corpo.token` para `string`; sem a `etapa` pronta ele também não existe, e a primeira chamada seguinte responderia 401.

- `alunoId === alunoDaVitrineId`: a cláusula que deixa os outros alunos da turma em branco não tem alcance hoje (o 2ºB tem um aluno só), e a mutação `respondeu = true` é equivalente até entrar um colega; com um colega, o caso `…a única discursiva corrigida do lote é a do aluno da vitrine` a derruba (a linha do colega teria nível e devolutiva); hoje ele não a protege, porque não há colega.

As outras recusas da semente são `assert` (a ferramenta não as lista, mas dizem o passo que falhou): a linha que a consulta não achou (`id !== undefined`), a resposta que não foi ok (com o corpo do erro, lido uma vez), o aluno da vitrine sem folha na prova (`includes`), o encerramento que passe a enfileirar a correção (`execucaoId === null`) e o lote que passe a ter destaque (`destaques.length === 0`; a mutação da rota `/abrir` ficou verde, porque a prova só de discursivas não tem destaque, e por isso o laço virou recusa). Tiradas, o passo seguinte falha do mesmo jeito, longe da causa; o caso de integração do resultado pega a que importa (o aluno da vitrine sem folha: o `meu-diagnostico` dele não teria a discursiva corrigida).

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-15 16:23:24 | 2026-12-15 16:23:45 | `tenancy-guardian` | 1 | APROVADO | ac434fdc0e76c502c |
| 2026-12-15 16:23:18 | 2026-12-15 16:23:48 | `privacy-guardian` | 1 | APROVADO | a37e4bd5c3c13cdb7 |
| 2026-12-15 16:23:26 | 2026-12-15 16:23:49 | `infra-guardian` | 1 | APROVADO | afc92d29e8a562dae |
| 2026-12-15 16:23:19 | 2026-12-15 16:23:50 | `conformidade-reviewer` | 1 | APROVADO | a68e6e1bd3bfac1d3 |
| 2026-12-15 16:23:23 | 2026-12-15 16:23:57 | `revisor-geral` | 1 | APROVADO | aa8f251860f62a04d |
| 2026-12-15 16:23:21 | 2026-12-15 16:24:32 | `test-engineer` | 1 | APROVADO | a81f643ed906ce785 |

## Recomendações sem aplicar

Copiadas de "Sem aplicar" da ordem da rodada 1 (`.processo/ordens/2026-12-15-vitrine-com-prova-no-papel-r1.md`).

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| tenancy-guardian (1ª) | `prova-no-papel.ts:89-90`: "passar os ids direto para `EscolaDaProva` dispensa as duas buscas" (a turma pelo nome e a professora pelo e-mail) | `TODO.md`, item da vitrine: as buscas já estão presas a `escola_id` (o revisor aprovou) e mexem no contrato `EscolaDaProva` e no `escola.ts`; a vitrine cheia não tem outra turma "2ºB" |
| revisor-geral (1ª) | A vitrine tem dois clientes HTTP (`pedir`, em `escola.ts:198`, e `ProfessoraDaVitrine.chamar`); generalizar um só. `consultarId` repete o `consultar` que já existe nos testes | `TODO.md`, item da vitrine: refatoração que atravessa arquivos fora da correção |
| infra-guardian (1ª) | `consultarId` abre e fecha uma conexão a cada consulta; usar o `comBanco` de `e2e/support/atividade-db.ts` | `TODO.md`, junto com a anterior: roda duas vezes por montagem, e o revisor diz que não pesa |
| revisor-geral (1ª) | `montar` passa a depender da API por trás do proxy `/v1`; `SEM_WEB` (`tools/vitrine/vitrine.ts:28`) pode citar a API também | `TODO.md`, item da vitrine: `vitrine.ts` não é tocado por esta correção e a mensagem do `assert` já diz o passo que falhou |
| privacy-guardian (1ª) | `tools/vitrine/escola.ts:368`: lembrar no comentário do `vitrine.ts` que o resumo nunca deve ser colado em canal externo | Recusada: o resumo já trazia matrícula e senha sintéticas antes desta correção, a linha nova só acrescenta o título e o id da aplicação, e `vitrine.ts` está fora do que a correção toca |
| conformidade-reviewer (1ª) | `criarAtividadeNoBanco` grava o `artefato` direto no banco, sem a entrega pendente do agente; se a vitrine for usada para mostrar a tela de aprovação do Assistente, o artefato precisa nascer pela entrega | `TODO.md`, item da vitrine: o helper é de teste e já existia; só passa a valer quando a vitrine mostrar a tela de aprovação do Assistente |
| 2026-12-15 16:36:47 | 2026-12-15 16:37:04 | `privacy-guardian` | 2 | APROVADO | a2cc67fb056a8ed6c |
| 2026-12-15 16:36:51 | 2026-12-15 16:37:10 | `conformidade-reviewer` | 2 | APROVADO | a188a5e76c5c8772e |
| 2026-12-15 16:37:05 | 2026-12-15 16:37:18 | `infra-guardian` | 2 | APROVADO | a27adeae2183d0541 |
| 2026-12-15 16:36:59 | 2026-12-15 16:37:23 | `revisor-geral` | 2 | APROVADO | a48c1250b4b834bed |
| 2026-12-15 16:37:02 | 2026-12-15 16:37:24 | `tenancy-guardian` | 2 | APROVADO | abf2e79ecdd80876d |
| 2026-12-15 16:36:56 | 2026-12-15 16:38:01 | `test-engineer` | 2 | REPROVADO | a01b6e06f7835fb67 |

Da ordem da rodada 2 (`.processo/ordens/2026-12-15-vitrine-com-prova-no-papel-r2.md`):

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| test-engineer (2ª) | "A prova de verdade da cláusula dos outros alunos sai sem mexer nas fotos de outras telas: um caso que chama `semearProvaNoPapel` direto numa escola de teste com dois alunos na turma, com o bloco `respondeu = true` apontando para ele." | `TODO.md`, no item (e) da vitrine, que o item 2 reescreve: é um cenário e uma fixture novos (uma escola de teste com dois alunos na turma), e mexe no desenho da montagem, fora do que a correção toca |
| revisor-geral (2ª) | `apps/api/test/vitrine-prova-no-papel.int.test.ts:89-90`: as duas asserções se sobrepõem; "vale manter só a primeira, ou dizer no nome do caso que a segunda é intencional" | Atendida pelo item 1, que tirou a asserção da linha 85 |
| revisor-geral (2ª) | `prova-no-papel.ts:9`: a linha do comentário do topo ficou bem mais longa que as vizinhas ("só formatação") | Recusada: o arquivo não passa por formatador de linha longa e mexer nele caduca os outros cinco revisores por uma quebra de linha; o `lint` do portão passou |
| revisor-geral (2ª) | O documento e o item (e) do `TODO.md` repetem o mesmo limite; "basta um deles apontar para o outro" | Atendida pelo item 2, que reescreve os dois; o do `TODO.md` aponta para o documento |
| conformidade-reviewer (2ª), privacy-guardian (2ª), tenancy-guardian (2ª), infra-guardian (2ª) | Confirmar a mutação `respondeu = true` quando entrar um colega; as sobras (a) e (b) já no `TODO.md` | Já têm destino no `TODO.md` (itens (a), (b) e (e)); nenhuma pede ação nesta correção |
| 2026-12-15 16:48:18 | 2026-12-15 16:48:35 | `revisor-geral` | 3 | APROVADO | a92f2c275a828891b |
| 2026-12-15 16:48:13 | 2026-12-15 16:48:43 | `test-engineer` | 3 | APROVADO | aaf8d2723de2f3707 |

Da ordem da rodada 3 (`.processo/ordens/2026-12-15-vitrine-com-prova-no-papel-r3.md`). As linhas de rodada que o hook escreveu dentro das tabelas acima são dele, e ficam como estão:

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| test-engineer (3ª) | "A cláusula `respondeu = alunoId === alunoDaVitrineId` continua sem teste que a derrube hoje. […] o caso com `semearProvaNoPapel` numa escola de teste com dois alunos é a única coisa que tira a mutação `respondeu = true` de "equivalente". Vale fazê-lo antes de a vitrine ganhar um colega no 2ºB." | `TODO.md`, item (e) das sobras da vitrine, que já o diz; o limite está declarado no documento |
| test-engineer (3ª) | No item (e) do `TODO.md`, o trecho "com o bloco `respondeu = true` apontando para ele, a prova" ficou truncado; "seria o caso que a prova" fica mais claro | Só redação de uma linha do `TODO.md`, de revisor que aprovou na rodada: o item (e) é reescrito quando alguém fizer o caso de dois alunos (dono: Orquestrador, na passada própria em `tools/vitrine/`) |
| revisor-geral (3ª) | A frase nova do item (e) no `TODO.md` ficou longa e encaixa um parêntese dentro de outro; "basta apontar para o documento e tirar a repetição do limite" | Mesmo destino da anterior: é redação do `TODO.md`, e a passada própria reescreve o item |
