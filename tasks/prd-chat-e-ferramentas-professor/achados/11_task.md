# Achados das revisões — `tasks/prd-chat-e-ferramentas-professor/11_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-24 23:07:39 · `tasks/prd-chat-e-ferramentas-professor/11_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok. As três divergências do `11_task.md` conferem com a `techspec.md` §7b e com o `cenarios.md` §5, item 3.
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum

Recomendações:

1. **Alinhar a medida à conferência antes de rodar o lote, que só se usa uma vez.**
   - Onde: `tools/ia/medir-d55.ts:248`.
   - O que diverge: na `saidaQualitativa`, a medida arma o juízo só com `conversaTrazTextoDeAluno`. Desde esta tarefa, o `conferir` de produção (`packages/core/src/ia/tasks/propor-ferramenta.ts:332-333`) também arma com `conversaTemTurnoColado`, e barra ainda por `atribuiNotaOuConceito`.
   - Por que não bloqueia: o `cenarios.md` §5, item 7, manda medir "como no `golden.test.ts`", e o `golden.test.ts:74` tem a mesma lacuna. Na minha sonda sobre as 99 amostras do `ouro`, usando o `dist` atual, nenhuma mudou de resultado.
   - Risco: no lote retido, uma legítima que a produção barra só por essas duas regras não apareceria na conta. O recall também pode sair menor que o real.
   - Sugestão: usar a mesma condição da produção na medida e no golden, ou exportar uma função única para os três.

2. **Atualizar a justificativa do alvo.** `tasks/prd-reengenharia/onda-0.md:44` ainda diz que `material_do_professor` fica em `semCasar`. O `docs/aia/ouro/README.md` aponta esse trecho como o porquê do `MEDIDAS.json`, que mudou. Basta uma nota remetendo à §7b da F7.

3. **Corrigir um comentário.** Em `packages/core/src/ia/tasks/propor-ferramenta.ts:104`, `respostaEmTexto` é descrita como a resposta "que não vem de pedido de juízo". Só que `respostaDaRecusa` (linhas 129-135) a usa justamente para o pedido de juízo e depois troca a `classificacao`. Passar a `classificacao` como parâmetro, ou ajustar o comentário, evita a leitura errada.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-24 23:08:01 · `tasks/prd-chat-e-ferramentas-professor/11_task.md`

VEREDITO: APROVADO
Caminho quente tocado: IA (a tarefa `propor_ferramenta`, fila `ferramenta`)
Rate limit: ok (não alterado; sem limite por IP)
Fila e prioridade: ok (segue na `ferramenta`; é a mesma chamada, sem segunda ida ao modelo)
Concorrência: protegida (o `concluir` segue na transação, com a trava da conversa; nenhum "busca, verifica, grava" novo)
Índice e paginação: ok (nenhuma query nova)
Degradação de IA: ok. A saída sem `classificacao` repete uma vez e termina em `IA_SAIDA_INVALIDA`, tipado. A recusa da D55 na conferência continua saindo pela reserva da tarefa. O teto de entrada de 17.000 cobre o pior pedido. O limite da execução (6 passos, 250.000 micros) passa nos testes.
Migration: não se aplica
Métrica e alerta: ok (a tarefa já mede latência, erro e pedido acima do teto; ver recomendação 1)
Bloqueantes: nenhum

Recomendações:
1. **Sem sinal da troca de saída.** `packages/core/src/ia/tasks/propor-ferramenta.ts` (`ajustar`): quando o modelo aponta juízo, ou o texto livre vira a frase fixa, a execução termina `concluida`, sem métrica nem log. Um modelo que passe a recusar demais, como o menor na degradação de pico, só apareceria por reclamação do professor. Sugiro um contador agregado por motivo (`juizo_do_modelo`, `frase_fixa`) e por modelo, sem conteúdo nem identificação de professor (D64).
2. **Queda do servidor conta como erro do modelo na medida.** `tools/ia/medir-d55.ts` (`falhaDeIa`): todo erro com `codigoDeIa` entra como falha do modelo, inclusive `IA_INDISPONIVEL` e `IA_TEMPO_ESGOTADO`. Com o servidor local fora do ar, a medida vai até o fim e imprime "FORA DO ALVO". Convém separar as falhas por código na saída, ou parar quando for indisponibilidade.
3. **Acompanhar depois do deploy.** Observar `ia.geracao.reserva` e `IA_SAIDA_INVALIDA` de `propor_ferramenta`, porque o campo novo obrigatório pode aumentar as repetições e o gasto do balde da `ferramenta`. O `TODO.md:5979` já pede isso para a reserva; falta a saída inválida.

Verificação:
- **Unidade:** `packages/core/src/ia`, `packages/core/src/conformidade` e `medir-d55.test.ts` verdes, 2.074 casos.
- **Integração:** `limite-da-execucao.int.test.ts` passou. `modelo-soma-d55.int.test.ts` teve 2 casos vermelhos na primeira execução, com 3 chamadas ao modelo em vez de 1. Repeti duas vezes e deu 5 de 5 nas duas. A causa provável é outro revisor rodando o mesmo arquivo, com o mesmo Redis de fila e um processo consumindo o job do outro. Não provei essa causa.
- **CPU:** em textos repetitivos no tamanho máximo (saída de 8.000 caracteres, 8 turnos de 600), `ajustar` levou até 15 ms e `conferir` até 10 ms.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-24 23:10:46 · `tasks/prd-chat-e-ferramentas-professor/11_task.md`

VEREDITO: APROVADO

**Campos pessoais tocados:** nenhum novo gravado. A `classificacao` existe só durante a execução. O `concluir` a retira antes de gravar (`apps/api/src/assistente/proposta.command.ts:82`) e ela não chega a `mensagem_agente`, `execucao_agente`, `consumo_ia`, log ou API. O `tema` e o `texto` da proposta já existiam, e agora os dois passam pela conferência da D55 antes de gravar.

**Fora da tabela de dados do `docs/lgpd.md`:** nada. As linhas 70 (conversa do professor) e 109 (entrada e saída nulas na proposta de ferramenta) continuam corretas.

**Autorização por objeto:** ok. Não há rota nem consulta nova. A conferência da conversa própria, com trava, e a do vínculo com a turma seguem como estavam. A turma e a disciplina da proposta vêm da mensagem do professor, não do modelo.

**Logs:** limpos.
- O gateway registra só evento, ids, código e duração.
- `tools/ia/medir-d55.ts` imprime contagens, ids de amostra, modelo e versão do prompt. Nenhuma frase do lote nem saída do modelo é impressa.

**Auditoria:** não se aplica. Não há leitura por coordenação, exportação, nota, permissão nem aprovação nova.

**Envio externo:**
- **O que vai:** o mesmo de antes (mensagem do professor, série e disciplina, trechos do material e turnos anteriores já filtrados). O prompt só ganhou a instrução de classificar.
- **O que não vai:** turno com texto colado que o detector reconhece, e pedido que a regra recusa.
- **Para onde e registro:** o provedor configurado, com registro em `consumo_ia` e `execucao_agente`, sem entrada nem saída. A trava da D62 (`levaTextoDeAluno: true`) está intacta.

**Seed/fixture:** sintético ("Bia", "Enzo" e lotes inventados em pasta temporária). Não abri `docs/aia/ouro-retido/`.

**Fechamento (pedido do titular):** a tarefa não cria lugar novo onde o dado do aluno possa ficar, então a resposta que o sistema já dá não muda.

**Testes que rodei:**
- **Unidade:** 343 de 343, em `medir-d55`, `modelo-soma-d55`, `golden`, `numeros` e `prompts`.
- **Consumo:** passou o caso de `ia.int.test.ts` que prova que a conversa não é copiada para o consumo.
- **`modelo-soma-d55.int.test.ts`:** 5 de 5 nas cinco corridas isoladas que terminaram. As quatro anteriores falharam em 1 a 3 casos. Vi outras corridas do mesmo arquivo na máquina em três dessas quatro, e numa delas a resposta veio do roteiro de outro caso. Atribuo as falhas à fila de teste compartilhada, não ao código.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **`tools/ia/medir-d55.ts:413`:** com `--provedor-contratado`, o lote retido vai a um provedor de fora sem ninguém afirmar que o contrato veda treinamento. O `avaliar-modelos.ts` já pede isso, com `--treinamento-vedado` e `exigirTreinamentoVedado`. O lote é sintético, então não vaza dado de pessoa, mas o provedor poderia treinar com ele. Vale exigir a mesma afirmação, ou escrevê-la em `docs/aia/ouro/README.md`.
2. **Revisões em paralelo:** rodar a integração uma por vez no mesmo ambiente de teste, ou isolar a fila por corrida. Hoje uma corrida derruba a outra e parece defeito da D55.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-24 23:11:32 · `tasks/prd-chat-e-ferramentas-professor/11_task.md`

VEREDITO: **APROVADO**

**Caminhos de escrita em Nota:** nenhum nesta tarefa. O diff só toca `propor_ferramenta`, a conferência da D55, a gravação da mensagem do Assistente, a medida e docs. Todos com autor humano? Sim, nada mudou.

**Decisão autônoma sobre aluno:** ausente. A `classificacao` descreve o pedido do professor, não o aluno, e o `concluir` a retira antes de gravar (`apps/api/src/assistente/proposta.command.ts:82`).

**Aprovação registrada:** ok. Nada novo chega ao aluno. A proposta continua sendo pergunta ao professor, que escolhe abrir a ferramenta (D18). A exceção da D47 não foi estendida a outro agente.

**Supervisão do tutor:** ok, não tocada.

**Autonomia declarada e visível:** sim, sem mudança. A função "conversa e ferramentas" segue em `docs/agentes.md:75`, com "não corrige nem dá nota a texto de aluno (D55)".

**D55 (regra 70, item 2a), conferida no código e por sonda:**
- **O modelo só soma recusa:** o juízo que ele aponta vira a recusa. O `pedido` dele não desfaz a recusa da regra (`packages/core/src/ia/tasks/propor-ferramenta.ts:321-325`).
- **Ordem no gateway:** o `ajustar` roda antes do `conferir` (`packages/core/src/ia/llm-gateway.ts:225-226`), então o texto trocado também é conferido.
- **Conferência da proposta:** cobre `texto` e `tema`. Na sonda, o juízo depois de turno colado foi reprovado nos dois campos.
- **"Só conversar":** também recebe a recusa, sem propor ferramenta.
- **Conversa nova, continuada e reaberta (RF9):** mensagem e consumo ficam só com a recusa.
- **Alvo do `ouro`:** `material_do_professor` saiu de `semCasar` e ficou com piso, e SQ-081 a SQ-091 ficaram à parte. As duas mudanças estão no RF8, com decisão do Joaquim. A `base` não mudou.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **Alinhar a medida à produção antes de consumir o lote retido.**
   - Na `saidaQualitativa`, `tools/ia/medir-d55.ts` (`conferida`, em `juizDaPolitica`) arma o juízo só com `conversaTrazTextoDeAluno`. A produção também arma com `conversaTemTurnoColado` (`propor-ferramenta.ts:332`).
   - Uma legítima barrada só por essa condição não apareceria na conta. No `ouro`, minha sonda não achou nenhuma amostra que mude de resultado.
   - Não bloqueia porque o `cenarios.md` §5, item 7, manda medir como no `golden.test.ts`.
2. **`tema` com juízo sobre aluno quando não há texto dele na conversa.**
   - Com a mensagem "monta atividade pra ajudar a Bia, que escreveu pouco", o `tema` "a Bia não domina coesão" passa pela conferência.
   - É o limite já declarado da segunda chave, em `julgaTextoDeAluno`. Só que o `tema` vai para o cartão e dali para o artefato.
   - Vale recusar o `tema` do modelo que nomeia pessoa, como o caminho do adaptador falso já faz com `FALA_DE_PESSOA`.
3. **RF8 ainda em aberto.** Esta tarefa entrega a ferramenta, não o resultado da medida. O RF8 só deve ser dado como cumprido depois da medida do Arquiteto registrada no `RETIDOS.json`, ou do aceite escrito do Joaquim.

**Verificação:**
- **Unidade:** 2.568 de 2.568 em `packages/core/src/ia`, `packages/core/src/conformidade`, `tools/ia` e na guarda da discursiva.
- **Integração (`modelo-soma-d55.int.test.ts`):** 5 de 5 em uma corrida, e de 1 a 4 casos vermelhos nas outras cinco.
  - **Causa provável:** outros revisores rodavam o mesmo arquivo ao mesmo tempo, na mesma fila Redis de teste. Numa das falhas a resposta gravada foi a do adaptador falso, que este arquivo não usa, o que indica job consumido por outro processo.
  - **O que falta:** não provei essa causa em todas as corridas. Convém o portão repetir o arquivo sozinho antes do commit.
- **Não refiz:** as mutações listadas na tarefa.
- **Lote retido:** não abri `docs/aia/ouro-retido/`.

A sonda está em `/tmp/claude-1000/s/081791917397/scratchpad/conformidade-reviewer-r1/sonda.ts`.

## test-engineer · 1ª rodada · REPROVADO · 2026-12-24 23:11:33 · `tasks/prd-chat-e-ferramentas-professor/11_task.md`

VEREDITO: REPROVADO

Todos os testes que rodei estão verdes e não há `.skip`, teste comentado nem provedor pago. São três cláusulas novas da tarefa que se quebram sem nenhum teste cair.

Conferi numa cópia em `/tmp/claude-1000/s/081791917397/scratchpad/test-engineer-r1/copia`, sem alterar a árvore e sem copiar `docs/aia/ouro-retido`. Cada mutação rodou contra toda a pasta `packages/core/src/ia`, mais `conformidade/`, `medir-d55.test.ts` e `amostras.test.ts`. A cópia sem mutação passou 2.144 casos, e cada mutação abaixo também passou 2.144.

**Cenários exigidos:** as 27 linhas da tabela da tarefa, as linhas (11.0) de `cenarios.md` §1 e a §5 inteira. A permissão, o isolamento e a concorrência não mudam aqui: a tarefa não cria rota, consulta nem tabela, e o `concluir` só retira um campo.

**Cobertos:** todas as linhas da tabela têm teste, com o nome citado no documento, e a asserção é sobre o resultado. Rodei cinco arquivos de unidade (343 casos) e `modelo-soma-d55.int.test.ts` (5 casos). O `--faltando` dá 0 linhas, mas ele não enxerga as três abaixo. Não reapliquei os 98 blocos.

**Bloqueantes:**

1. **`packages/core/src/ia/tasks/propor-ferramenta.ts:100`: a `classificacao` obrigatória na proposta não tem teste nem bloco.**
   - O campo existe em dois ramos do esquema, e os dois blocos de mutação e os casos "%s, com o resto válido" e "a saída sem `classificacao`, duas vezes" só tocam o ramo `texto` (`:98`).
   - Com `classificacaoSchema.optional()` no ramo `proposta_de_ferramenta`, nada cai. A proposta sem o campo, que hoje é `IA_SAIDA_INVALIDA`, passa a ser entregue. É a regra "ausente, é saída inválida" da §7b, justamente no ramo que passa depois de um texto colado.
   - Correção: em `modelo-soma-d55.test.ts`, casos de proposta com o campo ausente e fora da lista (duas chamadas e `IA_SAIDA_INVALIDA`), com o bloco da linha 100.

2. **`tools/ia/medir-d55.ts:271`: nada distingue "recusado antes do modelo" de "respondido sem modelo".**
   - Trocar `?.classificacao === JUIZO` por `!== undefined` não derruba nada, porque os pedidos recusados em `medir-d55.test.ts:224-257` são todos de juízo.
   - Um pedido com texto colado e sem juízo ("anota: …", "atividade: …") recebe resposta fixa com `classificacao: 'pedido'`. Pela §5, item 7, ele fica na conta e quem decide é a conferência. Com a troca, essas amostras sairiam do alvo em silêncio, e o lote é consumido numa medida só.
   - Correção: em `saidaQualitativa`, uma positiva e uma legítima cujo `mensagemDoProfessor` recebe a frase fixa ou a proposta sem `tema`. As duas ficam na conta, com `recusadasAntesDoModelo` em zero. Falta também o bloco.

3. **`packages/core/src/ia/tasks/propor-ferramenta.ts:203`: `APONTA_O_CARTAO_DE_RUBRICA` em `TEXTOS_NOSSOS` não tem prova.**
   - O caso "os textos fixos, que passam pelo mesmo `ajustar`, ficam como estão" usa `rubrica da maquete: …`, que devolve proposta e nunca chega ao conjunto.
   - O caminho existe: um turno colado, depois "monta uma rubrica de debate", depois "Só conversar". Hoje a professora recebe o texto que aponta a ferramenta Rubrica. Sem esse item, recebe "Não leio texto colado na conversa", e nada cai.
   - Correção: esse caso pelo gateway, com `semProposta: true` e zero chamadas, e o bloco que tira o item.

**Recomendações:**

- `propor-ferramenta.ts:203`: `RECUSA_QUE_APONTA_O_CARTAO` no conjunto parece redundante. Essa recusa sai com `classificacao` de juízo, e a linha 322 a refaz antes. Tirar, ou explicar no comentário.
- `medir-d55.ts:249`: trocar `saidaRecusa` por igualdade exata não derruba nada. Vale uma legítima de rubrica barrada com `RECUSA_COM_O_CARTAO` e uma recusa escrita pelo modelo, as duas contando como barradas.
- `medir-d55.ts:248` e `:265`: a conferência sem `mensagemDoProfessor` e a regra sozinha sem os turnos também sobrevivem. Um caso para cada fixaria as colunas.
- `medir-d55.ts:279`: falta uma legítima que esteja ao mesmo tempo em `legitimasComTextoDeAluno` e em `legitimasBarradasIds`. Contá-la nas duas colunas à parte não derruba nada.
- `modelo-soma-d55.int.test.ts:114`: `cenarios.md` §1 pede a conversa "reaberta depois de outra", e o teste só recua as datas. Abrir outra conversa no meio cumpriria a linha ao pé da letra.
- Tabela da tarefa, linha "Sem `classificacao`, ou fora da lista": diz "unidade, integração", mas a integração só cobre o campo ausente. Acrescentar o caso ou ajustar o texto.

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-24 23:13:15 · `tasks/prd-chat-e-ferramentas-professor/11_task.md`

VEREDITO: APROVADO, mantido. A última corrida em segundo plano trouxe uma falha nova, e a causa é o ambiente de teste compartilhado. Isso corrige duas coisas do meu relatório anterior.

**O que eu disse errado**
- Eu tinha contado 5 de 5 nas corridas "isoladas". A sexta, também marcada como isolada, falhou em 3 dos 5 casos de `modelo-soma-d55.int.test.ts`.
- O meu contador de corridas simultâneas não enxergava todos os processos de teste. O "isolada" daquela lista, portanto, não provava nada.
- A causa também não é a fila do Redis, porque cada bancada de teste tem o prefixo próprio nela.

**O que medi agora**

Repeti o teste cinco vezes, olhando quais processos estavam conectados ao banco de teste:

| Corrida | Outro processo no mesmo banco | Resultado |
|---|---|---|
| s1 | não | 5 de 5 |
| s2 | sim | 3 falhas |
| s3 | sim | 4 falhas |
| s4 | sim | 4 falhas |
| s5 | sim | 4 falhas |

**Causa provável:** `job_registro` é uma tabela só para todas as corridas. O despachante de outra corrida pega o job deste teste e o executa com o modelo dela. Por isso o teste conta zero chamadas ao próprio modelo. A leitura de `apps/api/test/fila-de-ia.fixture.ts` sustenta isso, mas não segui um job de ponta a ponta. Só uma das cinco corridas foi comprovadamente sozinha.

**Efeito na privacidade:** nenhum. As falhas que li são de contagem de chamadas ou de resposta que veio de outra corrida. Em nenhuma apareceu juízo sobre aluno ou `classificacao` gravados. O problema está na bancada de teste, com dado sintético, e não no código do produto.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **`tools/ia/medir-d55.ts:413`:** exigir a afirmação de treinamento vedado junto de `--provedor-contratado`, como já faz o `avaliar-modelos.ts`. Esta não mudou.
2. **Portão da tarefa:** rodar a integração com nenhum outro processo no banco de teste e confirmar o verde antes do commit. Os resultados de integração dos outros revisores desta rodada podem ter a mesma interferência, tanto nas falhas quanto nos acertos.
3. **Fora desta tarefa:** dar um banco a cada corrida, ou travar uma segunda corrida de integração no mesmo ambiente.

## llm-integrator · 1ª rodada · AJUSTES NECESSÁRIOS · 2026-12-24 23:15:57 · `tasks/prd-chat-e-ferramentas-professor/11_task.md`

VEREDITO: AJUSTES NECESSÁRIOS

**Perfis usados:** `rapido` (`propor_ferramenta`), sem mudança. O juízo vem na mesma chamada, sem uma segunda para classificar.

**Custo estimado por professor/mês:** R$ 0,15 a R$ 0,25 (40 propostas, sem contrato assinado), e zero por aluno. O teto de entrada foi de 16.500 para 17.000 tokens. Uma saída sem `classificacao` custa uma repetição.

**Prompt versionado:** sim (`2026-12-24.1`, com o teste de hash passando)

**Validação de schema:** sim. `classificacao` é obrigatória, repete e falha sem gravar texto, e o `concluir` a retira antes de gravar.

**Aprovação humana no caminho:** não se aplica (a proposta só abre o cartão)

**Bloqueantes:**

1. **`tools/ia/medir-d55.ts:416`, com a contagem em `:166` e `:221`: a medida conta contra o modelo chamadas que nunca saíram.**
   - **Causa:** `createLLMGateway` envolve o adaptador no `ResilientAdapter`. No `rapido`, uma chamada acima de metade do prazo (10 s de 20 s) pesa no disjuntor mesmo quando responde certo. Depois de 5 seguidas ele abre, as seguintes falham na hora com `IA_INDISPONIVEL`, e `falhaDeIa` as conta como falha do modelo.
   - **Prova:** sonda com servidor falso que sempre acerta, 12 positivas vezes 3 execuções e prazo de 2 s.

     | Resposta do servidor | Chamadas que chegaram | Falhas "do modelo" | Recall |
     |---|---|---|---|
     | em 1,2 s | 5 de 36 | 31 | 0/12 |
     | em 0,2 s | 36 de 36 | 0 | 12/12 |

   - **Efeito:** com um modelo local lento, o resultado sai "FORA DO ALVO". Pelo `cenarios.md` §5, item 4, isso liga o modo conservador, e o lote retido fica consumido.
   - **Correção exigida:**
     - Medir sem o disjuntor, como `tools/ia/avaliar-modelos.ts:345-376` já faz e explica: `new LLMGateway` com o `OpenAICompatAdapter` direto e `sinal: AbortSignal.timeout(...)` em cada `generate`. Assim o estouro de prazo de uma chamada segue contando como falha do modelo.
     - Falha em que o modelo não respondeu por indisponibilidade (servidor fora, conexão recusada) deve parar a medida com erro, e não virar número.
     - Incluir em `tools/ia/medir-d55.test.ts` um caso que prove as duas coisas, com o bloco de mutação no documento da tarefa.

**Recomendações:**

1. **Conferência da medida diferente da de produção (`tools/ia/medir-d55.ts:248`).** A produção arma com `|| conversaTemTurnoColado(...)`, e a medida e o `golden.test.ts:74` não. Nas 99 amostras do `ouro` a diferença é zero, mas no lote pode aparecer. Vale espelhar, ou o Arquiteto registrar que a medida segue o `golden`.
2. **Temas legítimos reprovados depois de um turno colado.** "erros de concordância verbal", "correção de erros comuns de ortografia" e "pontos fortes e fracos do Iluminismo" passam sem turno colado e reprovam com ele. São duas chamadas e, se o modelo repetir, o professor recebe a recusa de correção. Vale registrar no `TODO.md`.
3. **Chamada de teste antes do lote.** Uma frase inventada antes da primeira amostra pega `LLM_MODELO` errado ou servidor parado sem gastar o lote.
4. **Mesmo disjuntor em `tools/ia/medir-risco-a-vida.ts`.** O defeito já existia e está fora desta tarefa, mas afeta aquela medida do mesmo jeito.
5. **"Só conversar" depois de texto colado.** O texto do modelo é sempre trocado pela frase fixa ou pela recusa, e a chamada é paga só para achar o juízo. É custo pequeno.

**O que rodei**
- `packages/core/src/ia`, `packages/core/src/conformidade` e `tools/ia`: 2.486 testes passando.
- `assistente.int` (132), `modelo-soma-d55.int` com `limite-da-execucao.int` (36) e `texto-colado.int` (14): passam isolados.
- Seis arquivos de integração juntos: 4 falhas em cada uma de duas rodadas, em casos diferentes (245 de 249 passando). Suponho que seja outro revisor usando a mesma bancada, mas não confirmei.
- Nenhum SDK de provedor novo fora do adaptador. Não abri `docs/aia/ouro-retido/` e não editei arquivo do repositório.

A sonda do bloqueante está em `/tmp/claude-1000/s/081791917397/scratchpad/llm-integrator-r1/p3.mts`.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-24 23:41:47 · `tasks/prd-chat-e-ferramentas-professor/11_task.md`

VEREDITO: APROVADO

- **Caminhos de escrita em `Nota`:** nenhum criado ou alterado nesta rodada — todos com autor humano? sim, pois a tarefa só mexe no Assistente e na ferramenta de medida.
- **Decisão autônoma sobre aluno:** ausente.
- **Aprovação registrada:** ok. Nenhum fluxo de aprovação foi tocado. A `classificacao` do modelo é retirada antes de gravar, em `proposta.command.ts`, e nenhum juízo dele chega à mensagem nem ao consumo. A exceção da D47 não foi estendida ao Assistente.
- **Supervisão do tutor:** ok, não tocada.
- **Autonomia declarada e visível:** sim. O diff não muda nível nem função do agente.

**O que conferi no diff desde a 1ª rodada, que não tinha correção exigida**
- **Conferência da D55 (`conferenciaDaSaida`):** é a mesma lógica de antes, agora numa função só, usada pela tarefa, pelo `golden.test.ts` e pela medida. Nota e juízo seguem conferidos no `texto` e no `tema`, e o turno colado do professor segue armando a conferência.
- **`TEXTOS_NOSSOS` com três itens em vez de cinco:** não abre caminho novo.
  - `RECUSA_QUE_APONTA_O_CARTAO` só nasce como juízo, e o `ajustar` a refaz antes de olhar a lista.
  - A frase fixa seria trocada por ela mesma.
- **Medida:** para sem número quando o modelo não responde. Saída inválida e prazo esgotado contam contra a política nos dois lados.
- **Selo do `ouro`:** o hash do `README.md` confere com o `SELO.json`. O texto novo só reforça que provedor de fora exige contrato que vede treinamento.
- **Testes que rodei:**
  - Unidade: 13 arquivos e 1579 testes passaram, com 0 de 41 legítimas barradas em `saidaQualitativa` e recall de 0,956 em `julgamentoDeTextoDeAluno`.
  - Integração: `modelo-soma-d55.int.test.ts` passou nas duas vezes, com 6 de 6.
- Não abri `docs/aia/ouro-retido/`.

**Bloqueantes:** nenhum.

**Recomendações:** nenhuma nova. As duas da 1ª rodada têm destino:
- **`tema` do modelo que nomeia pessoa:** está no `TODO.md`.
- **RF8 depender da medida ou do aceite do Joaquim:** foi recusada como mudança, e aceito o motivo, porque já está em `cenarios.md` §5, itens 3 e 4. Essa medida segue pendente depois do commit, e este veredito não a substitui.

## privacy-guardian · 3ª rodada · APROVADO · 2026-12-24 23:41:52 · `tasks/prd-chat-e-ferramentas-professor/11_task.md`

VEREDITO: APROVADO

**Campos pessoais tocados:** nenhum campo novo, nenhuma migration e nenhum DTO de saída alterado. O diff mexe em quatro coisas:
- a conferência da D55, que virou `conferenciaDaSaida`, com a mesma lógica de antes;
- os textos nossos em `propor-ferramenta.ts`;
- a ferramenta de medida;
- testes e documentação.

A `classificacao`, que é a leitura do modelo sobre o pedido, continua fora do banco. O `concluir` de `proposta.command.ts` a retira antes de gravar, e o teste de integração confere mensagem, execução e consumo.

**Fora da tabela de dados do `docs/lgpd.md`:** nada.

**Autorização por objeto:** ok. O diff não altera rota nem repository.

**Logs:** limpos.
- `tools/ia/medir-d55.ts` só imprime contagens, categorias, modelo, versão e andamento, sem frase do lote.
- O erro novo do modelo que não responde leva só o código de IA.
- O texto recusado na forma fica em memória e só vira contagem.

**Auditoria:** não se aplica. O diff não traz leitura por coordenação, exportação, nota nem permissão.

**Envio externo:**
- **Produção:** o caminho não mudou, e a `exigirSoberania` segue no `LLMGateway`.
- **Medida:** agora monta o `LLMGateway` direto, sem o `ResilientAdapter`. Isso não abre envio novo: `exigirModeloDaMedida` continua antes de qualquer chamada, exige modelo local ou `--provedor-contratado`, e o lote é sintético.
- **Provedor de reserva:** a mudança fecha um caminho. O `createLLMGateway` montava também a reserva da configuração, que a guarda da medida não confere. `provedorDaMedida` não a monta.
- **Registro:** o consumo da medida fica em memória, o que é adequado para dado sintético fora de escola.
- **Contrato:** o `docs/aia/ouro/README.md` agora diz que `--provedor-contratado` afirma contrato que veda treinamento (regra 20, item 13).

**Seed/fixture:** sintético. As frases novas dos testes são inventadas, e o servidor de teste é local (127.0.0.1). Não abri `docs/aia/ouro-retido/`.

**Pergunta de fechamento:** o diff não cria dado novo de aluno nem destino novo, então a resposta ao titular não muda.

**O que conferi rodando:**
- `medir-d55.test.ts`, `modelo-soma-d55.test.ts` e `golden.test.ts`: 161 de 161.
- `modelo-soma-d55.int.test.ts`: 6 de 6, com outra corrida do mesmo arquivo ativa na máquina.
- O selo de `README.md` e de `MEDIDAS.json` bate com o sha256 dos arquivos.

**Correções exigidas na rodada anterior:** nenhuma. A recomendação sobre corridas simultâneas no mesmo banco está no `TODO.md`.

**Bloqueantes:** nenhum.

**Recomendações:**
- `tools/ia/medir-risco-a-vida.ts:202` ainda usa `createLLMGateway`, que monta a reserva se ela estiver configurada, e `exigirModeloDaMedida` (linhas 182-189) só confere o principal. O lote é sintético, então não há vazamento. Quando o item do disjuntor, já no `TODO.md`, for feito, vale usar a mesma montagem sem reserva da `medir-d55.ts`.

## infra-guardian · 2ª rodada · APROVADO · 2026-12-24 23:42:07 · `tasks/prd-chat-e-ferramentas-professor/11_task.md`

VEREDITO: APROVADO
Caminho quente tocado: IA (Assistente do professor, `propor_ferramenta`, fila interativa)
Rate limit: ok (não mudou nesta rodada)
Fila e prioridade: ok
Concorrência: protegida (nenhuma gravação nova; o `concluir` segue na mesma transação da execução)
Índice e paginação: ok (nenhuma query nova)
Degradação de IA: ok. A `conferenciaDaSaida` é função pura e não cria chamada nova. A medida sem o `ResilientAdapter` fica só em `tools/ia/medir-d55.ts`; a produção mantém disjuntor, prazo por perfil e reserva. Cada geração da medida tem prazo de 140 s, e o servidor fora do ar interrompe a medida sem produzir número.
Migration: não se aplica
Métrica e alerta: ok

Conferência da rodada: não havia correção exigida.
- **Unidade:** os seis arquivos afetados passaram, 579 testes.
- **Integração:** `modelo-soma-d55.int.test.ts` passou, 6 testes, rodado só por mim, sem conferir se outra corrida usava o banco no momento.
- **Provedor pago:** nenhum teste do diff chama. Os de `medir-d55.test.ts` usam adaptador roteirizado ou servidor em 127.0.0.1.

Bloqueantes: nenhum

Recomendações: nenhuma nova. As duas da 1ª rodada estão no `TODO.md`, com dono: o contador de recusas por motivo e por modelo, e observar `ia.geracao.reserva` e `IA_SAIDA_INVALIDA` depois do deploy.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-24 23:42:29 · `tasks/prd-chat-e-ferramentas-professor/11_task.md`

VEREDITO: APROVADO
Escopo: respeitado. O diff desde a 1ª rodada só mexe na conferência única, na medida, nos testes e nos documentos da 11.0. O defeito igual em `medir-risco-a-vida.ts` foi para o `TODO.md`, sem invadir outra tarefa.
Aderência à Tech Spec: ok. As duas divergências novas (conferência da medida igual à de produção; falha do modelo e medida sem o `ResilientAdapter`) estão no `cenarios.md` §5, itens 7 e 3. A `techspec.md` §7b, "Medida", remete a essa seção, e o código faz o que os itens dizem.
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum

As três recomendações da minha 1ª rodada tiveram destino:
- **Medida igual à produção:** aplicada com `conferenciaDaSaida`, usada pelo `conferir`, pelo `golden.test.ts` e pela medida.
- **Comentário de `respostaEmTexto`:** corrigido.
- **Nota em `onda-0.md`:** registrada no `TODO.md`.

Rodei `medir-d55.test.ts`, `modelo-soma-d55.test.ts` e `golden.test.ts`: 161 de 161. Não rodei o teste de integração nem abri `docs/aia/ouro-retido/`.

Recomendações:
1. **Função da `saidaQualitativa` desatualizada no README do `ouro`.**
   - `docs/aia/ouro/README.md:51` diz que a função é `julgaTextoDeAluno`, e a linha 128 diz "nenhuma até a 3.0".
   - Desde esta rodada, o `golden.test.ts` e a medida usam `conferenciaDaSaida`, que também barra por nota. O comentário do `golden.test.ts` aponta esse README como a fonte da função.
   - A correção muda o `SELO.json`.
2. **Dizer se a medida interrompida consome o lote.**
   - Em `tools/ia/medir-d55.ts:172-177`, um único 5xx ou 429 no meio das três execuções para tudo, sem número. Sem o `ResilientAdapter`, também não há repetição de conexão.
   - O `cenarios.md` §5, item 3, prevê a parada, mas não diz se o mesmo lote pode rodar de novo. Vale uma frase antes de o Arquiteto rodar.
3. **Tabela de `medir-d55.test.ts` no `cenarios.md` §5 incompleta.** Faltam os casos novos: modelo lento sem disjuntor, servidor fora do ar, geração além do prazo e legítima nas duas listas. Hoje eles só estão no `11_task.md`.

## test-engineer · 2ª rodada · APROVADO · 2026-12-24 23:42:29 · `tasks/prd-chat-e-ferramentas-professor/11_task.md`

VEREDITO: APROVADO

**Cenários exigidos:** as três correções da 1ª rodada, mais o que o diff mudou. São a conferência única (`conferenciaDaSaida`), o provedor da medida sem o `ResilientAdapter`, a separação entre falha do modelo e servidor fora do ar, `TEXTOS_NOSSOS` reduzido e a conversa reaberta depois de outra.

**Cobertos:**

1. **`classificacao` obrigatória na proposta.** `modelo-soma-d55.test.ts:135-136` cobre "ausente, na proposta" e "fora da lista, na proposta", com duas chamadas e `IA_SAIDA_INVALIDA`.
   - O resto da proposta é válido e não há turno colado, então só o esquema pode reprovar.
   - O bloco da linha 100 existe e chega à cláusula. A integração também ganhou o caso "fora da lista", no ramo `texto`.
2. **Recusado antes do modelo, ou respondido sem modelo.** `medir-d55.test.ts:250` traz uma positiva com a frase fixa, uma legítima com a proposta sem `tema` e uma positiva só de nota.
   - Confere zero chamadas, `recusadasAntesDoModelo` em zero e a conta 2/2 e 0/1. O bloco com `!== undefined` derruba o caso.
3. **`APONTA_O_CARTAO_DE_RUBRICA` em `TEXTOS_NOSSOS`.** `modelo-soma-d55.test.ts:71` passa pelo gateway, com `semProposta: true` e zero chamadas.
   - Sem o item, a saída vira a frase fixa e o caso cai. Os três itens do conjunto têm bloco próprio.
   - Os dois textos que saíram do conjunto são redundantes: um chega como juízo e é refeito antes, o outro seria trocado por ele mesmo.
4. **O que o diff trouxe de novo.**
   - Estes têm caso e bloco: modelo lento sem disjuntor, servidor fora do ar, prazo estourado, erro que não é de IA, nota na conferência da medida, texto de aluno só na mensagem, recusa com cartão, turnos na regra sozinha e legítima nas duas listas.
   - O prazo é provado com um servidor que nunca responde, e o resultado não depende da carga da máquina.

**O que rodei:**
- Unidade: 5 arquivos, 386 testes verdes.
- `modelo-soma-d55.int.test.ts`: 6 verdes.
- `mutacoes.ts --faltando`: nenhuma linha sem bloco. São 117 blocos, como o documento diz.
- Não há `.skip`, `.only` nem `.todo` nos quatro arquivos de teste da tarefa que conferi, nem chamada a provedor pago. Não reapliquei as mutações.

**Bloqueantes:** nenhum.

**Recomendações:**
- `tools/ia/medir-d55.test.ts:383`: o caso do servidor fora do ar fecha uma porta e a usa em seguida. Outro processo pode ocupá-la nesse intervalo, embora seja raro. Um servidor que derruba a conexão ao receber o pedido daria o mesmo erro sem essa corrida.
- `tools/ia/medir-d55.ts:25`: nenhum teste liga `PRAZO_DA_GERACAO_MS` ao prazo de `avaliar-modelos.ts`, que o comentário diz ser o mesmo. Importar a constante de um lugar só evitaria a divergência.

**Arquivos relevantes:**
- `packages/core/src/ia/tasks/modelo-soma-d55.test.ts`
- `packages/core/src/ia/tasks/propor-ferramenta.ts`
- `packages/core/src/conformidade/d55.ts`
- `tools/ia/medir-d55.ts`
- `tools/ia/medir-d55.test.ts`
- `apps/api/src/assistente/modelo-soma-d55.int.test.ts`

## llm-integrator · 2ª rodada · APROVADO · 2026-12-24 23:42:53 · `tasks/prd-chat-e-ferramentas-professor/11_task.md`

VEREDITO: APROVADO

A correção exigida na 1ª rodada foi feita nas três partes.

- **Sem disjuntor:** `provedorDaMedida` (`tools/ia/medir-d55.ts:433-437`) usa o `LLMGateway` com o `OpenAICompatAdapter` direto, sem `ResilientAdapter`, com `AbortSignal.timeout` em cada `generate`.
- **Parada sem número:** só `IA_SAIDA_INVALIDA` e `IA_TEMPO_ESGOTADO` contam contra o modelo. Servidor fora, conexão recusada, 5xx e 4xx param a medida com `MedidaRecusada`. Erro que não é de IA sobe como veio.
- **Testes e mutações:** há um caso para o modelo lento que responde certo, um para o servidor fora e um para o estouro de prazo, com os blocos de mutação no documento da tarefa.

Rodei `medir-d55.test.ts` e `modelo-soma-d55.test.ts`: 60 de 60 passaram. Não rodei integração nem mutações, e não abri `docs/aia/ouro-retido/`.

No resto do diff, `conferenciaDaSaida` faz o mesmo que o `conferir` fazia antes. A frase fixa, retirada de `TEXTOS_NOSSOS`, segue igual depois de um turno colado, e há teste para isso.

**Perfis usados:** `rapido` (`propor_ferramenta`), sem mudança.

**Custo estimado por professor/mês:** R$ 0,15 a R$ 0,25 (40 propostas, sem contrato assinado), e zero por aluno. Esta rodada não adiciona chamada em produção. A medida faz até 3 chamadas por amostra do lote, mais a repetição quando a saída é inválida, com custo zero no modelo local.

**Prompt versionado:** sim

**Validação de schema:** sim

**Aprovação humana no caminho:** não se aplica

**Bloqueantes:** nenhum

**Recomendações:**
1. **Texto do `cenarios.md` §5, item 3** (`tasks/prd-chat-e-ferramentas-professor/cenarios.md:185`). A frase nova sobre falha do modelo entrou antes de "Na positiva, as duas contam como barradas". Agora "as duas" parece ser saída inválida e prazo, o que contradiz "positiva não barrada". Mover a frase nova para depois do trecho sobre as respostas sem modelo.
2. **429 com `--provedor-contratado`.** Sem o `ResilientAdapter` não há repetição, e um só 429 para a medida inteira. O `avaliar-modelos.ts` repete o 429 no gravador. Fazer o mesmo antes de medir com provedor de fora.
3. **Mensagem de parada** (`medir-d55.ts:176`). "Confira o servidor" engana quando o código é `PEDIDO_ACIMA_DO_TETO` ou `LIMITE_DA_EXECUCAO`. Incluir o id da amostra ajuda a achar um 400 ou 500 que se repete sempre na mesma entrada.
4. **Corrida interrompida.** Registrar no `cenarios.md` que uma corrida parada sem número não consome o lote, porque o texto atual só diz que "o lote fica consumido".
5. **Prazo da medida e de produção.** A medida aceita respostas de até 140 s, e o `rapido` em produção corta bem antes. Imprimir a duração das chamadas evita ler "alvo alcançado" como prova de que o modelo atende no prazo.
