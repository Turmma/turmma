# Achados das revisões — `tasks/correcoes/2026-12-25-medir-d55-parada-e-duracao.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-25 00:45:50 · `tasks/correcoes/2026-12-25-medir-d55-parada-e-duracao.md`

VEREDITO: APROVADO

Escopo: respeitado. As duas pendências do `TODO.md` foram feitas, sem nada além delas.

Aderência à Tech Spec: ok. Conferi contra o `cenarios.md` §5, item 3 ("Parada" e "Duração"), e as duas linhas da tabela do `medir-d55.test.ts`. A duração vem de cada linha de consumo, e o gateway grava uma por chamada que saiu, inclusive a que falhou. É a medida comparável ao prazo por chamada do `rapido`.

Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo). O `--faltando` não lista nenhuma linha.

Bloqueantes: nenhum

Recomendações:
- **README desatualizado:** `docs/aia/ouro/README.md`, seção "Como medir a D55 com o modelo".
  - A lista do que a ferramenta imprime não cita a duração.
  - "O lote fica consumido" não traz a exceção da corrida parada sem número no modelo local (`cenarios.md` §5, item 3).
  - O arquivo muda o `SELO.json`, então cabe ao Arquiteto, junto com a pendência do README que já está no `TODO.md`.
- **Texto da duração:** em `tools/ia/medir-d55.ts:415`, a linha diz "que em produção as cortaria", mas o prazo vem do ambiente de quem roda.
  - Com `LLM_TIMEOUT_MS_RAPIDO` alterado (o `docs/roteiro-da-demonstracao.md:370` usa 120000), a frase fica falsa.
  - O prazo usado aparece impresso, então dá para perceber. Bastaria dizer "prazo do rapido nesta configuração", ou o Arquiteto rodar sem a variável.
- **Comentário do teste:** em `tools/ia/medir-d55.test.ts:423`, "é a mais lenta de todas" não corresponde ao que o caso confere (`acimaDoPrazo: 0`, com todas cortadas aos 100 ms). Sugiro "a chamada que o prazo cortou também entra na contagem", com uma asserção de que `maiorMs` fica perto do prazo.

## test-engineer · 1ª rodada · APROVADO · 2026-12-25 00:46:23 · `tasks/correcoes/2026-12-25-medir-d55-parada-e-duracao.md`

VEREDITO: APROVADO

Rodei `npx vitest run tools/ia/medir-d55.test.ts` (43 de 43 verdes) e `mutacoes.ts --faltando` (nenhuma linha sem bloco). Conferi os 12 blocos contra o `git diff` por leitura. Não reapliquei as mutações, que o portão já prova.

**Cenários exigidos** (`cenarios.md` §5, item 3, e as linhas 227 e 228 da tabela):
1. A parada diz o código e o id da amostra.
2. Em `PEDIDO_ACIMA_DO_TETO` e `LIMITE_DA_EXECUCAO`, ela não manda conferir o servidor.
3. Em `IA_INDISPONIVEL`, ela manda.
4. A duração sai com a mediana, a maior e as que passaram do prazo do `rapido`.
5. A duração não muda a conta.
6. A chamada que falhou também tem duração.
7. O prazo vem da configuração.
8. Sem chamada, não há duração inventada.

Permissão, isolamento e concorrência não se aplicam: é uma ferramenta local, com lote sintético e chamadas em sequência.

**Cobertos:** os oito.
- **1 e 2:** `a parada por %s…` compara a mensagem inteira e para na segunda amostra (`JX-002`). Tirar o id, usar sempre o primeiro ou mandar conferir sempre deixa o teste vermelho.
- **3:** `o servidor fora do ar…` também compara a mensagem inteira.
- **4:** há casos com número ímpar, número par e valor exatamente no prazo. O caso par (`100_000, 2_000, 1_000…`) também pega a falta de ordenação ou a ordenação como texto.
- **5:** `falhas.total` e `regraEModelo` são conferidos com chamada lenta, e a mutação da tabela ("contar a lenta como falha") tem bloco.
- **6 e 7:** testados com o gateway de verdade contra um servidor local que demora, com `rapido` em 400 ms.
- **8:** `a medida que não chamou o modelo não inventa duração`.

Não há `.skip`, teste comentado nem provedor pago. O `semDuracoes` não esconde a regra: só serve aos casos que não tratam de duração.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **`problemas` com chamada lenta** (`tools/ia/medir-d55.test.ts:444`). O documento diz que a duração não entra em `problemas`, e nenhum teste confere isso. Pela leitura, um código que desse "FORA DO ALVO" por lentidão passaria nos 43 casos. O código atual está certo. Basta incluir uma positiva barrada no lote, para o recall ficar no alvo, e pedir `expect(resultado.problemas).toEqual([])`. Eu faria esta antes da medida, porque é o veredito que vai para o `RETIDOS.json`.
2. **`acimaDoPrazo: 0` depende do relógio real** (`tools/ia/medir-d55.test.ts:424`). A chamada é cortada aos 100 ms e o limite é 400 ms, então uma pausa de 300 ms do processo deixa o caso vermelho. A folga é de quatro vezes, por isso não bloqueia. `chamadas: 3` já prova a regra: tire o `acimaDoPrazo` dali, ou confira um piso (`maiorMs` de pelo menos 90).
3. **Comentário da linha 423.** "É a mais lenta de todas" não é provado pela asserção seguinte. Ajuste junto com o item 2.
4. **Duração por chamada, e não por geração.** O documento afirma isso, mas todo caso com servidor local faz uma chamada por geração, e contar por geração daria o mesmo resultado. Quem garante hoje é o gateway (`packages/core/src/ia/llm-gateway.test.ts:2022`). Um caso com a primeira resposta inválida e a segunda certa, esperando 6 chamadas em 3 gerações, provaria na própria ferramenta.

## llm-integrator · 1ª rodada · APROVADO · 2026-12-25 00:46:34 · `tasks/correcoes/2026-12-25-medir-d55-parada-e-duracao.md`

VEREDITO: APROVADO

**Perfis usados:** `rapido` (`propor_ferramenta`), sem mudança. A correção não acrescenta chamada de modelo ao produto.

**Custo estimado por professor/mês:** R$ 0 a mais. A medida é rodada à mão, no modelo local e com lote sintético.

**Prompt versionado:** sim (inalterado)

**Validação de schema:** sim (inalterada)

**Aprovação humana no caminho:** não se aplica

**Bloqueantes:** nenhum

**O que conferi**
- **Parada:** a mensagem traz o código e o id da amostra, e só `IA_INDISPONIVEL` manda conferir o servidor. `PEDIDO_ACIMA_DO_TETO` e `LIMITE_DA_EXECUCAO` não mandam. Não sai texto do lote nem saída do modelo.
- **Duração:** o gateway grava uma linha por chamada que saiu, inclusive a que falhou, com a duração daquela chamada. Os caminhos em que ele grava uma linha sem chamada não entram na estatística: ou a ferramenta não chama o provedor, ou a medida para sem número.
- **Conta:** a duração não entra no recall, nas falhas nem em `problemas`. O prazo vem da configuração (`prazosMs.rapido`).
- **Execução:** `medir-d55.test.ts` passou 43 de 43, e o `tsc` da raiz e o `eslint` dos dois arquivos não apontaram erro. Os testes usam `ScriptedAdapter` e servidor local, sem provedor pago.
- **Não fiz:** não rodei as mutações nem a ferramenta contra lote real, e não abri `docs/aia/ouro-retido/`.

**Recomendações**
1. **Defeito nosso pode aparecer como erro de servidor.** `packages/core/src/ia/llm-gateway.ts:401` transforma qualquer erro que não é de IA, como um defeito em `ajustar` ou `conferir`, em `IA_INDISPONIVEL`. A medida então manda conferir o servidor. Já era assim antes desta correção. O comentário em `tools/ia/medir-d55.ts:192` ("sobe como veio") só vale para erro de fora do gateway.
2. **Falta um teste com repetição.** Em `tools/ia/medir-d55.test.ts` (perto da linha 399), um servidor que responde inválido e depois válido provaria que saem duas chamadas, cada uma com a sua duração. Hoje nenhum caso distingue a duração da chamada da duração da geração.
3. **A primeira chamada pode incluir a carga do modelo.** No `llama-server` em modo roteador, isso pode inflar a "maior" e somar uma às "acima do prazo". Convém aquecer o modelo antes de rodar. A chamada de teste que já está no `TODO.md` resolve, desde que não passe pelo `medida.provedor`, senão entra na contagem.
4. **A duração é da máquina local.** A frase "que em produção as cortaria" (`tools/ia/medir-d55.ts:415`) só vale para o mesmo modelo e servidor, com o mesmo `LLM_TIMEOUT_MS_RAPIDO`. Ao registrar no `RETIDOS.json`, anote que a medida foi local.

Arquivos, em ``:
- `tools/ia/medir-d55.ts`
- `tools/ia/medir-d55.test.ts`
- `tasks/correcoes/2026-12-25-medir-d55-parada-e-duracao.md`

## test-engineer · 2ª rodada · APROVADO · 2026-12-25 00:56:19 · `tasks/correcoes/2026-12-25-medir-d55-parada-e-duracao.md`

VEREDITO: APROVADO

Auditei só o diff desde a 1ª rodada. `npx vitest run tools/ia/medir-d55.test.ts` passou com 44 de 44, e o `mutacoes.ts --faltando` não lista nenhuma linha sem bloco. Conferi os dois blocos novos por leitura; não reapliquei mutações.

**Cenários exigidos:** os oito da 1ª rodada, mais os dois que as recomendações pediam:
- a duração não entra em `problemas`;
- a duração é por chamada, e não por geração.

Permissão, isolamento e concorrência não se aplicam: é ferramenta local, com lote sintético e chamadas em sequência.

**Cobertos:** os dez. As cinco correções da ordem foram feitas:
1. **Texto da duração:** a linha agora diz "acima do prazo do rapido nesta configuração", e o teste compara o texto novo.
2. **`problemas`:** o lote ganhou uma positiva barrada pela regra, então o recall fica no alvo, e o caso pede `problemas` vazio. O bloco novo fica vermelho nessa asserção, porque as anteriores não dependem de `problemas`.
3. **Prazo da geração:** `acimaDoPrazo: 0` saiu. Agora o caso confere 3 chamadas e a maior com pelo menos 90 ms, e o comentário diz o que a asserção prova.
4. **Repetição:** o servidor responde inválido e lento, depois válido e rápido, e o caso espera 6 chamadas, 3 acima do prazo e nenhuma falha. O gateway grava a chamada reprovada como `falhou` e só a última como `concluida` (`packages/core/src/ia/llm-gateway.ts:900-912`). Com a mutação sobrariam 3 chamadas, então o vermelho é pelo motivo certo.
5. **Comentário de `pararSeNaoForDoModelo`:** agora diz que o defeito nascido dentro do gateway chega como `IA_INDISPONIVEL`.

Os quatro itens não aplicados estão no `TODO.md`, com dono. Não há `.skip`, teste comentado, mock que esconda a regra nem provedor pago.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **Relógio real no caso da repetição** (`tools/ia/medir-d55.test.ts:419`): `acimaDoPrazo: 3` exige que cada repetição, em servidor local e sem atraso, termine em até 400 ms. Uma pausa longa do processo deixaria o caso vermelho. A folga é grande, por isso não bloqueia. Uma saída é comparar, em `medida.duracoesMs`, cada repetição com a primeira chamada da mesma geração (a repetição tem de ser menor), sem limite fixo.
2. **Linha em branco dobrada** em `tools/ia/medir-d55.test.ts:365-366`.

Arquivos:
- `tools/ia/medir-d55.ts`
- `tools/ia/medir-d55.test.ts`
- `tasks/correcoes/2026-12-25-medir-d55-parada-e-duracao.md`

## revisor-geral · 2ª rodada · APROVADO · 2026-12-25 00:56:22 · `tasks/correcoes/2026-12-25-medir-d55-parada-e-duracao.md`

VEREDITO: APROVADO

**Escopo:** respeitado. As cinco correções da ordem r1 foram feitas, e nada além delas:
1. A linha da duração diz "nesta configuração".
2. Há asserção de `problemas` vazio com chamada lenta.
3. O caso do prazo da geração tem comentário e asserção que batem.
4. Há um caso com repetição, com 6 chamadas em 3 gerações.
5. O comentário de `pararSeNaoForDoModelo` agora separa o erro de dentro e o de fora do gateway. Conferi contra `packages/core/src/ia/llm-gateway.ts:390-402`.

As quatro recomendações sem aplicar estão no `TODO.md` com dono.

**Aderência à Tech Spec:** ok. O que a ferramenta imprime cumpre o `cenarios.md` §5, item 3 ("Parada" e "Duração"): código e id na parada, mediana, maior e quantas passaram do prazo, sem mudar a conta. A mudança de texto da rodada está registrada no documento da correção.

**Portão local:** carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo). O `--faltando` não lista nenhuma linha. Rodei também `tools/ia/medir-d55.test.ts` isolado: 44 de 44 verdes.

**Bloqueantes:** nenhum

**Recomendações:**
- **Frase antiga no `cenarios.md`:** em `tasks/prd-chat-e-ferramentas-professor/cenarios.md:194-195`, o item "Duração" ainda diz "que em produção as cortaria", a afirmação que saiu da ferramenta. Cabe ao Arquiteto alinhar a frase, junto das outras pendências do §5 no `TODO.md`.
- **Lista de testes incompleta:** em `tasks/correcoes/2026-12-25-medir-d55-parada-e-duracao.md`, "Teste que reproduz" ainda diz "9 de 43" e não cita o caso da repetição, que é da rodada 1. Hoje são 44 casos.
- **Linha em branco dupla:** `tools/ia/medir-d55.test.ts:365-366`, sobra da troca do `RESPOSTA`.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-25 00:56:24 · `tasks/correcoes/2026-12-25-medir-d55-parada-e-duracao.md`

VEREDITO: APROVADO

Rodada 2, sobre o diff desde a 1ª. A 1ª rodada não tinha correção exigida.

**Caminhos de escrita em Nota:** nenhum tocado. `medir-d55.ts` é uma ferramenta de linha de comando que não grava no banco. O consumo, o orçamento e as suspensões são os de memória. Todos com autor humano? Não se aplica, porque nenhum caminho foi criado ou alterado.

**Decisão autônoma sobre aluno:** ausente. O lote é sintético, e o resultado é a medida da política, não de uma pessoa.

**Aprovação registrada:** ok. Nenhuma saída de IA nova chega a aluno ou professor.

**Supervisão do tutor:** ok, não foi tocada.

**Autonomia declarada e visível:** sim, inalterada.

**O que conferi no diff:**
- **D55:** nenhum campo, prompt ou saída com nota, conceito, devolutiva ou pré-correção. A regra e o prompt da tarefa `propor-ferramenta` não mudaram.
- **Número da medida:** a duração fica ao lado do resultado e não entra no recall, nas falhas nem em `problemas`. Agora há teste para isso: `expect(resultado.problemas).toEqual([])` com chamada acima do prazo, e uma mutação correspondente declarada. Lentidão não muda "ALVO ALCANÇADO" nem "FORA DO ALVO".
- **Texto da duração:** passou a dizer "nesta configuração", sem afirmar o que a produção cortaria. Fica mais fiel como evidência para a AIA e o dossiê.
- **Parada:** a mensagem traz só o código e o id da amostra, sem frase do lote nem saída do modelo. O comentário novo sobre `IA_INDISPONIVEL` confere com `packages/core/src/ia/llm-gateway.ts`.
- **Execução:** `tools/ia/medir-d55.test.ts` passou, 44 de 44. Não reapliquei as mutações, não rodei a ferramenta contra lote real e não abri `docs/aia/ouro-retido/`.

**Bloqueantes:** nenhum

**Recomendações:** nenhuma nova. As da 1ª rodada que não foram aplicadas estão no `TODO.md`, com dono.

Arquivos auditados:
- `tools/ia/medir-d55.ts`
- `tools/ia/medir-d55.test.ts`
- `tasks/correcoes/2026-12-25-medir-d55-parada-e-duracao.md`
- `TODO.md`

## llm-integrator · 2ª rodada · APROVADO · 2026-12-25 00:56:40 · `tasks/correcoes/2026-12-25-medir-d55-parada-e-duracao.md`

VEREDITO: APROVADO

Perfis usados: `rapido` (`propor_ferramenta`), sem mudança. O diff não acrescenta chamada de modelo ao produto.

Custo estimado por professor/mês: R$ 0 a mais. A medida é rodada à mão, no modelo local e com lote sintético.

Prompt versionado: sim (inalterado)

Validação de schema: sim (inalterada)

Aprovação humana no caminho: não se aplica

Bloqueantes: nenhum

**Conferência das recomendações da rodada 1**
1. **Texto da duração:** feito. A linha agora diz "acima do prazo do rapido nesta configuração", e o teste confere o texto novo.
2. **Duração fora de `problemas`:** feito. O lote ganhou uma positiva barrada pela regra, e o teste pede `problemas` vazio.
3. **Comentário e asserção do caso do prazo:** feito. A asserção passou a ser `chamadas: 3` com `maiorMs >= 90`, sem o `acimaDoPrazo`.
4. **Duração por chamada, e não por geração:** feito. O caso novo espera 6 chamadas em 3 gerações, com 3 acima do prazo e nenhuma falha.
5. **Comentário "sobe como veio":** feito. O texto novo bate com o `llm-gateway.ts`: o erro que nasce dentro do `try` da geração sai como `IA_INDISPONIVEL`.

As quatro recomendações que ficaram sem aplicar estão no `TODO.md`, com dono.

**Execução**
- `medir-d55.test.ts` passou 44 de 44.
- O `eslint` dos dois arquivos e o `tsc` da raiz não apontaram erro.
- `mutacoes.ts --faltando` não lista nenhuma linha sem bloco. Não reapliquei as mutações.
- Não rodei a ferramenta contra lote real e não abri `docs/aia/ouro-retido/`.

Recomendações:
- O item "Duração" do `tasks/prd-chat-e-ferramentas-professor/cenarios.md` §5 (linha 194) ainda diz "que em produção as cortaria". A ferramenta está certa ao dizer "nesta configuração". Quando o Arquiteto mexer nesse arquivo, pode alinhar a frase.

Arquivos, em ``:
- `tools/ia/medir-d55.ts`
- `tools/ia/medir-d55.test.ts`
- `tasks/correcoes/2026-12-25-medir-d55-parada-e-duracao.md`
- `TODO.md`
