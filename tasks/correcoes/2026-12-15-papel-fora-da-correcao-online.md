# Correção — as rotas online `GET` e `PUT …/discursivas/:numero/respostas` abrem a prova do papel

**Origem:** `TODO.md`, seção "Da assistente-e-papel-na-discursiva, tarefa 12.0, fora dela", linha 1 (12.0 da assistente-e-papel-na-discursiva).
**Subagentes obrigatórios:** `tenancy-guardian`, `conformidade-reviewer`, `test-engineer`, `privacy-guardian`, `infra-guardian`
<!-- Os dois primeiros guardiões vieram no PEDIDO do Orquestrador; `test-engineer` é de toda correção; os dois últimos, do `portao-local.ts revisores`, que lista quem o caminho pede. -->

## Sintoma

A URL direta `/professor/corrigir/:id/:numero` de uma prova `papel_foto` encerrada abre a correção online: o `GET …/atividades-aplicadas/:id/discursivas/:numero/respostas`
responde `200` com a lista dos alunos que têm tentativa (todos em branco, porque o texto do papel não entra no sistema), e o `PUT …/respostas/:ref` com nível marcado
responde `NIVEL_INVALIDO` (a "em branco" não tem nível). A prova do papel tem tela e rota próprias de lançamento (`…/papel/alunos/:alunoId/discursivas/:numero`).

## Fora desta correção

Nada: a árvore estava limpa.

## Causa

`CorrecaoDiscursivaService.read` e o `acharOAluno` de `corrigir` só conferem o `estado` (encerrada) e o `numero` de discursiva; nenhum confere o `modo`. O `modo` já vem na
`AplicacaoParaCorrigir` (`#aplicacao` o seleciona), e o lançamento do papel (`exigirAlunoDoLote`) faz a conferência inversa (`modo !== 'papel_foto'` é 404). A F6c
(discursiva-e-redacao, 7.0) nasceu antes da prova no papel ter discursiva, e a assistente-e-papel-na-discursiva (7.0) reaproveitou o núcleo `corrigirDiscursiva`, que é
compartilhado: por isso o filtro não pode ir para o núcleo, e sim para os dois caminhos online.

**O mesmo padrão no repositório:** as outras rotas de correção online da aplicação (`correcao.service.ts`, lote de objetivas) servem os dois modos de propósito (o papel
tem lote); a única outra leitura de discursiva por `ref` é esta. Conferido: `correcao-discursiva.service.ts` (`read`, `corrigir`) e `discursivas-do-papel.service.ts`.

## Teste que reproduz

`apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts` › "a prova do papel não abre a correção online: o `GET` e o `PUT` respondem o 404 do inexistente, sem gravar,
e o lançamento do papel segue valendo": vermelho no `HEAD` (o `GET` responde `200`), verde depois.

## Correção

`read` e o `acharOAluno` de `corrigir` passam a lançar `NAO_ENCONTRADO` quando `aplicacao.modo === 'papel_foto'`, pela mesma função (`exigirProvaOnline`), antes de ler
nome, resposta ou correção. O núcleo `corrigirDiscursiva` não muda, e o lançamento do papel continua passando por ele.

## Mutações

--faltando: 0 linhas (3 blocos, 0 motivos)

Cada rota online tem a sua chamada de `exigirProvaOnline`; tirar uma delas faz o mesmo caso cair, na asserção da rota tirada (o `GET` na lista, o `PUT` na correção).
O `PUT` do caso vai com `niveis: null` (a correção em branco), o único pedido que a rota online gravaria numa prova do papel: com níveis a resposta em branco já dá `NIVEL_INVALIDO` com ou sem o filtro, e por isso o segundo bloco cai na asserção do `PUT` (`doPapel`), e não mais na de `gravadas`.
O trecho do caso depois do lançamento do papel (o `GET` e os dois `PUT` online, e a versão 1 de `[5, 1]` que não muda) repete a recusa com a correção já gravada: tirar a chamada de `exigirProvaOnline` de uma rota derruba o caso antes, nas asserções de cima, e por isso o bloco não cita a asserção nova; ela guarda o estado em que a rota online faria dano (versão nova por cima do lançamento).
O terceiro bloco tira a condição `modo === 'papel_foto'` de dentro de `exigirProvaOnline`: as duas rotas passam a abrir a prova do papel, e o caso cai no `GET`.

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › a prova do papel não abre a correção online
falha: expect(semRequisicao(await ler(a.professora, id, 1))).toEqual(inexistente)
       if (aplicacao === undefined || aplicacao.estado !== 'encerrada') throw new DomainException(ErrorCode.NAO_ENCONTRADO)
-      exigirProvaOnline(aplicacao)
       const discursiva = discursivaDoNumero(aplicacao.conteudo, numero)
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › a prova do papel não abre a correção online
falha: expect(semRequisicao(doPapel)).toEqual(
       const { salva, alunoId, cega } = await corrigirDiscursiva(tx, id, numero, pedido, async (repositorio, aplicacao) => {
-        exigirProvaOnline(aplicacao)
         const alunoId = await repositorio.alunoDaRef(id, ref)
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › a prova do papel não abre a correção online
falha: expect(semRequisicao(await ler(a.professora, id, 1))).toEqual(inexistente)
 function exigirProvaOnline({ modo }: Pick<AplicacaoParaCorrigir, 'modo'>): void {
-  if (modo === 'papel_foto') throw new DomainException(ErrorCode.NAO_ENCONTRADO)
 }
```

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-15 04:14:03 | 2026-12-15 04:14:14 | `infra-guardian` | 1 | APROVADO | a9e4af6850ffadcac |
| 2026-12-15 04:13:59 | 2026-12-15 04:14:19 | `tenancy-guardian` | 1 | APROVADO | a9a2ff7b839643ccb |
| 2026-12-15 04:14:00 | 2026-12-15 04:14:22 | `conformidade-reviewer` | 1 | APROVADO | a2fb7c0cd48af62f8 |
| 2026-12-15 04:14:02 | 2026-12-15 04:14:25 | `privacy-guardian` | 1 | APROVADO | a60fadf94099ca85b |
| 2026-12-15 04:14:01 | 2026-12-15 04:15:22 | `test-engineer` | 1 | APROVADO | aa3e3541f763d31b0 |

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| infra-guardian (1ª) | No `PUT`, `exigirProvaOnline` roda dentro do `acharOAluno`, depois de `aplicacaoTravada` já ter travado a linha; a recusa poderia subir para antes da trava | Recusada: o núcleo `corrigirDiscursiva` é compartilhado com o lançamento do papel e a Correção do documento diz que ele não muda; o revisor mesmo diz que a transação desfaz tudo, não bloqueia, e o custo é uma trava curta num pedido indevido. Reabrir só se o núcleo aceitar uma conferência antes da trava |
| conformidade-reviewer (1ª) | Verificar como a web reage ao 404 em `/professor/corrigir/:id/:numero` numa prova do papel (levar ao lançamento do papel ou dizer que a página não existe) | `TODO.md`, seção "Da assistente-e-papel-na-discursiva, tarefa 12.0, fora dela": linha nova para a tela da URL direta (é `apps/web`, fora do escopo desta correção, que é de API; o próprio revisor diz que é do `frontend-reviewer` e não afeta a regra 70) |
| privacy-guardian (1ª) | Caso explícito para a prova do papel ainda aberta, para documentar que as duas condições respondem igual | Recusada: a prova aberta já cai no 404 pelo `estado`, antes do filtro de `modo`, comportamento anterior a esta correção e coberto pelo caso da linha 131-132 do mesmo arquivo; o revisor mesmo diz que não há lacuna de vazamento |
| 2026-12-15 04:24:27 | 2026-12-15 04:25:17 | `test-engineer` | 2 | APROVADO | a430b6983ab5bd862 |
| test-engineer (2ª) | Tornar o trecho depois do lançamento (`correcao-discursiva.int.test.ts`, `GET` e dois `PUT` online depois de `[5, 1]`) um `it` próprio, com um quarto bloco de mutação que o cite: hoje nenhuma das 3 mutações o alcança, porque cada uma derruba o caso antes | `TODO.md`, seção "Da assistente-e-papel-na-discursiva, tarefa 12.0, fora dela": o próprio revisor aprovou, a cláusula de produção já tem bloco vermelho pelo motivo certo e nenhuma cláusula nova ficou sem bloco; o trecho fica como guarda do estado "versão nova por cima do lançamento" |
| test-engineer (2ª) | O nome do caso ainda diz "sem gravar"; mencionar também "nem por cima do lançamento", ou deixar só o caso separado da recomendação acima | Junto com a linha de cima no `TODO.md`: o nome muda quando o trecho virar `it` próprio |
