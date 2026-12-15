# Correção — o toque no "Sair" da linha de Eu, no celular, caiu em "Rever a introdução" e foi a `/aluno/bem-vindo`

**Origem:** esteira run 49651385356 em `35b20b6`: job e2e 11/13, `[celular] e2e/minha-turma.spec.ts:233` (`toHaveURL(/\/entrar$/)` da linha 258 recebeu `/aluno/bem-vindo`, 20 s).
**Subagentes obrigatórios:** `privacy-guardian`, `frontend-reviewer`, `test-engineer`, `tenancy-guardian`, `conformidade-reviewer`, `infra-guardian`
<!-- Os dois primeiros vieram no PEDIDO do Orquestrador; `test-engineer` é de toda correção; os três últimos entram porque `portao-local.ts revisores` os traz como obrigatórios pelo caminho. Mudam `e2e/minha-turma.spec.ts`, `e2e/tamanho-da-letra.spec.ts` e `e2e/support/casca.ts`
     (menos de 5 arquivos fora de `tasks/`, sem `.github/`, `tools/ci/` nem `tools/processo/`): o `revisor-geral` não é obrigatório pelo passo 5 de `corrigir`. -->

## Sintoma

No celular, o `tap()` na linha "Sair" de Eu terminou, e a página foi a `/aluno/bem-vindo`: o toque caiu na linha de cima, "Rever a introdução" (as duas são vizinhas na coluna única, a 66 px cada).
O mesmo caso passa no `chromebook`, onde as linhas da conta ficam em grade 2 × 2 e o "Sair" não é vizinho de baixo do "Rever" na mesma coluna do deslocamento.

## Fora desta correção

Nada: a árvore estava limpa (o pedido diz "Arquivos da tarefa em curso: nenhum"). A spec foi trazida antes (`git merge spec/assistente-e-papel-na-discursiva`): já estava atualizada.

## Causa

**As duas coisas, e a de cima já estava no `TODO.md`.** A tela: "Como estou indo" (`ComoEstouIndo`) troca um `LoadingState` curto por um bloco mais alto (o vazio, ou as tarefas corrigidas) quando
`GET /v1/tutor/memoria` responde, e as linhas da conta, que vêm depois dele, descem. A correção `2026-12-13-meus-dados-celular-fica-no-eu` tirou só o salto da turma e deixou este escrito como "fica de fora"
(`TODO.md`, "As linhas da conta, em Eu do aluno, ainda descem enquanto 'Como estou indo' carrega"; dono: Joaquim, porque o conserto pede mudar a ordem da tela, que contraria `docs/interface.md`).
Não é da tarefa em curso nem de nenhuma da spec: vem da tela do aluno, de antes.

O teste: o caso de `minha-turma.spec.ts:233` mede a linha e toca nela **sem esperar a tela assentar**. Os dois irmãos que tocam numa linha de Eu logo depois de abri-la já esperam o último "Carregando…"
sair (`sairPelaLinha`, de `tamanho-da-letra.spec.ts`, e `tocarEmPrivacidade`, de `meus-dados.spec.ts`); este não, e o `[celular]` de 12/12 e o de 15/12 caíram pelo mesmo motivo que os outros dois já resolveram.
Se o ponto do toque é calculado antes de a leitura chegar e o toque é dado depois, ele acerta o vizinho de cima. O segundo caso do mesmo bloco (`o "Sair" de Eu continua à mão quando a leitura da turma falha`)
tinha o mesmo toque sem espera: a turma falha de propósito, mas "Como estou indo" ainda carrega.

**O que não resolvo aqui:** a tela continua a descer as linhas (o toque de uma pessoa numa rede lenta cai no vizinho do mesmo jeito). Está no `TODO.md` com dono e momento; esta correção não muda a ordem da tela
nem `docs/interface.md`, e o relatório diz isso ao Orquestrador.

**O mesmo padrão no repositório** (conferidos, a linha de Eu tocada logo depois de abrir):
`e2e/meus-dados.spec.ts` (`tocarEmPrivacidade`, espera), `e2e/tamanho-da-letra.spec.ts` (`sairPelaLinha`, espera), `e2e/aluno-eu.spec.ts` (só mede posição e conta; não toca), `e2e/aluno-introducao.spec.ts:237` ("Rever a introdução", depois de
esperar a leitura de `/v1/eu`, mas não "Como estou indo"). Este último não caiu na esteira e a linha tocada é a do alto da fatia; o risco existe e fica no `TODO.md` com o resto, **sem mudar aqui**: o limite da correção é o toque no "Sair".

## Teste que reproduz

`e2e/minha-turma.spec.ts › RF3: "Sair" a um clique em cada lugar do aluno › o "Sair" da linha de Eu espera "Como estou indo" chegar: com a leitura presa o toque não sai, e solta a saída vale`.
Prende `GET /v1/tutor/memoria`, abre Eu e pede a saída pelo ajudante: com a leitura presa a página segue em `/aluno/eu` (800 ms por evento), solta a leitura, e a saída vale.

**A corrida em si não é determinística** (o `tap()` do Playwright confere a estabilidade e a janela é de milissegundos): com atraso aleatório de 100 a 600 ms em `/v1/tutor/memoria`, 12 + 30 execuções do caso antigo no `celular`
passaram. O vermelho que vale é o da cláusula: a mutação abaixo tira a espera do ajudante, e o caso novo cai; a evidência da falha real é a esteira 49651385356. 

## Correção

- `e2e/support/casca.ts`: o ajudante `sairPelaLinhaDeEu` (o `sairPelaLinha` de `tamanho-da-letra.spec.ts`, movido): espera o último "Carregando…" sair do `main`, toca no "Sair" da linha e exige a entrada.
- `e2e/minha-turma.spec.ts`: os dois casos que tocavam no "Sair" da linha passam pelo ajudante; o caso novo, acima, prende a leitura de "Como estou indo".
- `e2e/tamanho-da-letra.spec.ts`: usa o ajudante compartilhado; o caso que o prova (com a turma presa) continua lá.

## Mutações

--faltando: 0 linhas (0 blocos, 0 motivos)

```mutacao
arquivo: e2e/support/casca.ts
teste: e2e/minha-turma.spec.ts › o "Sair" da linha de Eu espera "Como estou indo" chegar: com a leitura presa o toque não sai, e solta a saída vale
falha: rejects.toThrow()
  const principal = page.getByRole('main')
-  await expect(principal.getByText(/^Carregando/)).toHaveCount(0, { timeout: SIGN_IN_TIMEOUT_MS })
  await activate(principal.getByRole('button', { name: 'Sair' }), hasTouch)
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| test-engineer (1ª) | Esperar também a resposta de `/acesso` (ou o atributo no DOM) no `sairPelaLinhaDeEu`, porque `ContaDaEscola` não mostra "Carregando" e pode descer as linhas | `TODO.md`, o item já citado: o título dele já diz "(e quando aparece "Conta da escola" ou o erro da turma)" e ele já pede o atributo no DOM que diga que Eu terminou de carregar. Esperar `/acesso` muda o que o ajudante espera, e o cache da entrada pode nem trazer resposta: não é barata. Dono: Joaquim, na próxima tarefa que mexer em Eu |
| test-engineer (1ª) | Trocar a janela de 800 ms por contagem de `page.on('request')` | Recusada: o portão provou o vermelho da mutação (`rejects.toThrow()`), no sentido verde o caso é determinístico (o próprio revisor diz), e o irmão de `tamanho-da-letra.spec.ts` tem o mesmo desenho. Trocar o desenho muda a prova de dois casos; não é barata |
| frontend-reviewer (1ª) | Medir a altura do "Sair" depois da espera, em `minha-turma.spec.ts:253-255` | Recusada: o revisor diz que é inofensivo (as linhas têm altura fixa), e a espera mora dentro do ajudante, que também toca: medir depois pediria separar o ajudante em dois |
| frontend-reviewer (1ª), conformidade-reviewer (1ª), privacy-guardian (1ª), infra-guardian (1ª) | Resolver a causa na tela (reservar a altura de "Como estou indo" ou subir as linhas da conta) | `TODO.md`, o item já citado, dono Joaquim, "na próxima tarefa que mexer em Eu": contraria `docs/interface.md` e a correção não muda tela. As duas notas de prioridade entram no item 1 da ordem, e foram registradas no `TODO.md` |
| infra-guardian (1ª) | Confirmar que `GET /v1/tutor/memoria` só lê do banco e nunca aciona o gateway de IA | Conferido pela Mesa: `TutorService.memoria()` (`apps/api/src/tutor/tutor.service.ts:223`) só usa `TutorDoAlunoRepository`; o gateway não aparece nessa leitura. Nada a fazer |
| conformidade-reviewer (1ª) | O caso novo prova o ajudante, não regra do produto: não citar como prova de conformidade | Já é o que o comentário do caso diz; nada a aplicar |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-15 19:31:19 | 2026-12-15 19:31:29 | `tenancy-guardian` | 1 | APROVADO | aa5f31b709fa07eb9 |
| 2026-12-15 19:31:13 | 2026-12-15 19:31:33 | `privacy-guardian` | 1 | APROVADO | ae73f0fa438cf285e |
| 2026-12-15 19:31:24 | 2026-12-15 19:31:38 | `infra-guardian` | 1 | APROVADO | a99202d5676cac7db |
| 2026-12-15 19:31:15 | 2026-12-15 19:31:42 | `frontend-reviewer` | 1 | APROVADO | a2de29f5437a2eda1 |
| 2026-12-15 19:31:22 | 2026-12-15 19:31:47 | `conformidade-reviewer` | 1 | APROVADO | ab196aab59a6f16cb |
| 2026-12-15 19:31:17 | 2026-12-15 19:32:42 | `test-engineer` | 1 | APROVADO | a331b0b5c9f7fc597 |
