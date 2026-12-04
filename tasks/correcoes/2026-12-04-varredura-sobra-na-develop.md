# Correção — o `esvaziarAsSobras` reprova o caso quando uma `rodando` vence o limiar entre a leitura que encerra o laço e a leitura da asserção

**Origem:** esteira run 47347287806 (`4b85f797`, `develop` depois do pouso da F6d), job de integração 3/3, `apps/api/src/ia/execucao-interrompida.int.test.ts` › "a varredura que está rodando não é repetida por cima: a segunda volta, com a primeira em curso, não faz nada". O mesmo código passou na spec (run 47339385121). Antecedente: `tasks/correcoes/2026-11-16-varredura-da-pendente-na-esteira.md`, que criou o `esvaziarAsSobras`.
**Subagentes obrigatórios:** `test-engineer`, `revisor-geral`, `infra-guardian`, `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`
<!-- Os três primeiros são os do pedido; os três últimos o caminho pede (`portao-local.ts revisores`). -->

## Sintoma

O caso caiu no `beforeEach`, dentro do `esvaziarAsSobras`: `sobra de outros arquivos passou de 20 voltas da varredura, ou um passo caiu no statement_timeout: expected 1 to be +0`. Os outros 1.690 testes do job passaram.

## Fora desta correção

Nada: a árvore estava limpa.

## Causa

O auxiliar lia o banco **duas vezes** para a mesma pergunta: uma na condição do laço e outra no `expect`. A conta das sobras depende do relógio do banco (a `rodando` entra nela ao passar de 300 s), então as duas leituras podem discordar. Os casos "varredura, limiar" e "varredura, execução sem ano nem pessoa" deixam cada um uma `rodando` de **299 s** de pé, que vira sobra 1 s depois. Na esteira, a primeira leitura do `beforeEach` deu 0 (o laço não rodou volta nenhuma) e a segunda deu 1.

O log do job sustenta isso: o caso caiu em **11 ms**, tempo em que não cabem 20 voltas; a soma das durações do caso "varredura, limiar" até o anterior ao que falhou é de **1.005 ms**, o instante em que a `rodando` de 299 s vence; e o Postgres não registra `statement_timeout` na janela do arquivo (13:50:3x; os dois do log são de 13:57, de outro arquivo). A mensagem do `expect` apontava as duas causas erradas. Falha da correção `2026-11-16-varredura-da-pendente-na-esteira`, no teste; a varredura está certa. Passar na spec e falhar na `develop` é o instante em que o 1 s cai.

## Teste que reproduz

`apps/api/src/ia/execucao-interrompida.int.test.ts` › "a conta das sobras, a `rodando` que vence o limiar depois da leitura que deu zero não reprova quem esvaziou". Passa ao auxiliar um leitor que, logo depois da primeira leitura que dá zero, envelhece uma `rodando` para 301 s: o mesmo que o relógio fez na esteira, sem depender do instante. O vermelho com a mensagem da esteira (`expected 1 to be +0`) é o do auxiliar já com o leitor injetado e ainda com as duas leituras (o formato do primeiro bloco de mutação), rodado antes da correção. No código antigo como estava, que ignora o segundo argumento, o caso cairia em `expect(venceu).toBe(true)`, com `expected false to be true`. Verde depois.

## Correção

Só teste (`apps/api/src/ia/execucao-interrompida.int.test.ts`); nenhum código de produção.

1. `esvaziarAsSobras` lê uma vez por volta, e o `expect` julga **a mesma leitura** que encerrou o laço. O leitor virou parâmetro (padrão `sobrasParaVarrer`), para o caso novo fazer o relógio andar na hora certa. A sobra que vence depois da última leitura é igual à que vence durante o caso, e não é falha de quem esvaziou.
2. Os dois casos que semeiam a `rodando` de 299 s a apagam ao terminar, passem ou caiam (`onTestFinished`): era a sobra com hora marcada que o arquivo deixava para os casos seguintes. Sem isso, "o log", que exige `varrer()` devolvendo 0, segue exposto ao mesmo vencimento entre as duas varreduras dele.

## Mutações

--faltando: 0 linhas (2 blocos, 0 motivos)

O `expect` julga a leitura que encerrou o laço, e não lê de novo:

```mutacao
arquivo: apps/api/src/ia/execucao-interrompida.int.test.ts
teste: apps/api/src/ia/execucao-interrompida.int.test.ts › a conta das sobras, a `rodando` que vence o limiar depois da leitura que deu zero não reprova quem esvaziou
-  expect(sobras, `sobra de outros arquivos passou de ${VOLTAS_PARA_ESVAZIAR} voltas da varredura, ou um passo caiu no statement_timeout`).toBe(0)
+  expect(await contar(), `sobra de outros arquivos passou de ${VOLTAS_PARA_ESVAZIAR} voltas da varredura, ou um passo caiu no statement_timeout`).toBe(0)
```

Cada volta atualiza a leitura que o laço e o `expect` julgam:

```mutacao
arquivo: apps/api/src/ia/execucao-interrompida.int.test.ts
teste: apps/api/src/ia/execucao-interrompida.int.test.ts › a conta do laço, `pendente`: o que passa do teto da volta fica para a volta seguinte, da mais antiga para a mais nova
     await fila.varredura().varrer()
-    sobras = await contar()
```

O `apagar` das duas `rodando` de 299 s é limpeza, sem condição e sem bloco: o que ela evita depende do instante em que o 1 s vence, e não há ordem determinística que a prove.

## Estabilidade

O arquivo inteiro (a falha depende da ordem dos casos dentro dele), rodado sozinho dez vezes seguidas depois da correção: **10 de 10 verdes**, 40 de 40 casos em cada.

## Divergências

Ordem `.processo/ordens/2026-12-04-varredura-sobra-na-develop-r1.md`. O texto exigido nos itens 3 e 4 não conferia com o código. **Resolvido** pela triagem do Arquiteto (`.processo/ordens/triagem-2026-12-04-varredura-sobra-na-develop.md`, 04/12/2026): é detalhe, sem mudança de desenho. Vale a redação proposta; no item 3, com a precisão da triagem, para não afirmar que a produção nunca apaga: "Atalho só de teste: não copie para a produção. Lá, a execução é o rastro do que a IA gerou (regra 70, item 6), e o expurgo a anonimiza em vez de apagar. O único delete é o da execução que perdeu a corrida no agendamento, na mesma transação, antes de existir job." No item 4, o texto proposto, como está. Os cinco itens da ordem estão aplicados.

| Item | O que a ordem exige no comentário | O que o código faz | Redação proposta |
|---|---|---|---|
| 3 | "em produção, a execução nunca é apagada fora do expurgo por retenção" | O expurgo não apaga `execucao_agente`: anonimiza (`expurgo-da-escola.repository.ts`, lotes `execucao_agente` e `execucao_agente_do_tutor`). E a produção apaga fora dele: `agendamento-da-classificacao.repository.ts` apaga, na própria transação, a execução recém-criada que ficou sem seção e sem job | "Atalho só de teste. Não copie para a produção: lá o expurgo anonimiza a execução, o rastro do que a IA gerou, e não a apaga." |
| 4 | "toda `rodando` com `haSegundos` entre 1 e 300 que fica de pé até o fim do caso precisa ser apagada" | O arquivo tem caso que deixa `rodando` de 20 s de pé ("isolamento, reentrega"): ela só venceria 280 s depois, além do tempo do arquivo, e o `limpar` do bloco a leva. A regra com "toda" nasceria descumprida | "A `rodando` semeada perto do limiar que o caso deixa de pé vira sobra no meio de um caso seguinte: apague-a ao terminar (`onTestFinished` com `apagar`)." |

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| infra-guardian (1ª) | O caso novo depende de o contador devolver 0 alguma vez dentro das 20 voltas | Recusada: o próprio revisor diz que a mensagem continua apontando a causa certa e que "só fica registrado". |
| conformidade-reviewer (1ª) | Apagar `vence` no fim do caso novo, por consistência | Recusada: ela termina em `falhou` e, nas palavras do revisor, "não vira sobra, então não afeta os casos seguintes". |
| revisor-geral (1ª) | `sobrasParaVarrer` continua sendo cópia em SQL das condições de `ExecucaoRepository` (registro para a retro) | `TODO.md`, que já tem a entrada "Fonte única para o predicado" (correção `2026-11-16-varredura-da-pendente-na-esteira`); para a retro, por ser o segundo conserto no auxiliar. |
| test-engineer (1ª) | "o log" exige `varrer()` devolvendo 0 e uma `rodando` de outro arquivo pode vencer no meio; ver se deveria julgar a execução do próprio caso | `TODO.md`, para a retro, como o revisor pede: exposição anterior a esta correção, de risco baixo, e mexe no que outro caso prova. |
| revisor-geral (2ª) | O comentário do `apagar` quebra a linha no meio da frase ("perdeu a corrida no" / "agendamento"); quebrar entre frases | A próxima tarefa que tocar `execucao-interrompida.int.test.ts`: só forma de comentário, de revisor que aprovou, depois da única ordem de recomendações. |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-04 11:36:50 | 2026-12-04 11:37:01 | `tenancy-guardian` | 1 | APROVADO | a232671f5fe6c0960 |
| 2026-12-04 11:36:49 | 2026-12-04 11:37:05 | `infra-guardian` | 1 | APROVADO | a1391784fcfeea657 |
| 2026-12-04 11:36:52 | 2026-12-04 11:37:07 | `conformidade-reviewer` | 1 | APROVADO | acba50fd02a797ebe |
| 2026-12-04 11:36:51 | 2026-12-04 11:37:08 | `privacy-guardian` | 1 | APROVADO | aca39b124bd5f1afd |
| 2026-12-04 11:36:48 | 2026-12-04 11:37:16 | `revisor-geral` | 1 | APROVADO | a217b7aaffa168b65 |
| 2026-12-04 11:36:47 | 2026-12-04 11:38:10 | `test-engineer` | 1 | APROVADO | aa07ebe6b26c48634 |
| 2026-12-04 11:51:53 | 2026-12-04 11:52:13 | `revisor-geral` | 2 | APROVADO | a719922335ad68ee1 |
| 2026-12-04 11:51:56 | 2026-12-04 11:52:24 | `conformidade-reviewer` | 2 | APROVADO | ad1983eb563e9095b |
| 2026-12-04 11:51:51 | 2026-12-04 11:52:30 | `test-engineer` | 2 | APROVADO | abe2e257566b3f499 |
