# Achados das revisões — `tasks/correcoes/2026-12-25-modo-conservador-da-d55.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-25 12:01:22 · `tasks/correcoes/2026-12-25-modo-conservador-da-d55.md`

VEREDITO: APROVADO

- **Caminhos de escrita em Nota:** nenhum tocado por este diff, então não há caminho novo. O `concluir` de `apps/api/src/assistente/proposta.command.ts` grava só a mensagem do Assistente na conversa. Todos com autor humano? Sim, no que o diff alcança; não reauditei os demais.
- **Decisão autônoma sobre aluno:** ausente.
- **Aprovação registrada:** ok. Nada aqui chega ao aluno. A proposta segue como pergunta à professora, sem gerar nada. A exceção da D47 não foi estendida a outro agente.
- **Supervisão do tutor:** ok, o diff não toca o Tutor.
- **Autonomia declarada e visível:** sim, sem mudança de nível. O modo conservador reduz o que a IA faz.

**O que conferi**
- **D55, entrada:** com texto colado do professor em qualquer ponto da conversa ainda guardada, a regra responde a toda mensagem. O gateway usa essa resposta antes de qualquer envio ao provedor (`packages/core/src/ia/llm-gateway.ts`, `semModelo`), e a busca é pulada.
- **D55, saída:** o ramo removido do `ajustar` ficou de fato inalcançável, porque a condição dele (turno colado) agora é respondida antes. A recusa por `classificacao` e a conferência de nota e juízo continuam.
- **Retrato da D55:** comparei com o `HEAD`. São 521 campos alterados, todos de "ia ao modelo" para resposta da regra. Nenhuma recusa que existia mudou.
- **Sonda com 10 pedidos** ("ficou bom?", "que nota você daria?", "melhora esse texto" e outros), com o colado nos turnos e fora deles: nenhum foi ao modelo e nenhuma resposta traz juízo ou nota.
- **Testes:** os 351 de unidade de D55, texto colado, amostras e medida passaram.
- **Não rodei** `apps/api/src/assistente/texto-colado.int.test.ts`: há despachante e workers de pé no compose de teste, que não são meus, e não os parei. O que ele cobre (a conversa além dos 8 turnos e a busca) eu conferi só por leitura do código. O verde dele precisa vir de quem implementa.
- **Fotos (8):** o Assistente aparece com nome de função e selo "IA", com "O Assistente é uma IA e pode errar" e "Nada chega à turma sem você aprovar". Não há nota nem sugestão de nota, e "Sair" e "Nova conversa" estão à vista. A conversa depois do texto colado não está fotografada. Pelo código, a frase fixa explica o motivo e aponta a conversa nova.

**Bloqueantes:** nenhum.

**Recomendações**
1. **"Isso" com verbo ainda recebe a Rubrica quando o colado é antigo.** Com o colado já fora dos 8 turnos, "faz uma rubrica pra isso" recebe o cartão da Rubrica.
   - **Causa:** `pedeRubricaNaConversa` responde antes de `respostaAoTextoColado` (`packages/core/src/ia/tasks/propor-ferramenta.ts:258`).
   - **Por que não bloqueia:** o cartão abre vazio e não leva nada do que foi colado, então não fere a D55.
   - **O que diverge:** `docs/interface.md` e `cenarios.md` §6 dizem que a mensagem que aponta "isso" não recebe a Rubrica. Ajustar o texto ou a ordem, e cobrir com um caso em `texto-colado.test.ts`.
2. **O juízo não lê o campo novo.** `entradaPedeJuizo` (`propor-ferramenta.ts:244`) olha só os turnos. Com o colado antigo, "ficou bom?" e "aponta os erros" recebem a frase fixa em vez da recusa da D55. Nada é julgado, mas a recusa explicaria melhor. Vale passar `conversaComTextoColado` ou registrar como custo aceito.
3. **Foto da conversa.** Incluir na vitrine uma conversa depois de texto colado, para a próxima auditoria ver a frase fixa e o cartão sem tema como a professora os recebe.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-25 12:01:23 · `tasks/correcoes/2026-12-25-modo-conservador-da-d55.md`

```
VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok (techspec.md §7b "Turnos"; cenarios.md §5, itens 4 e 8, e §6)
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum
```

**O que conferi**
- **Retrato da D55:** comparei o arquivo com o da `HEAD`. São 521 campos em 457 linhas, todos de "ia ao modelo" para resposta da regra. Nenhuma resposta que já existia mudou, como o documento diz.
- **Legítimas das amostras:** o filtro novo em `texto-colado.test.ts` tira uma só frase, "melhora o enunciado da questão 3". Ela tem caso próprio logo abaixo, então nada saiu da conta em silêncio.
- **Fotos:** as oito mostram a tela antes de qualquer mensagem, sem nada fora do pedido. Não provam a conversa depois do texto colado. Dessa parte, li o código e os testes, sem rodá-los.

**Recomendações**
1. **Expurgo só no documento da correção (dono: Arquiteto).** O documento diz que a mensagem colada já expurgada deixa de contar, e a conversa volta ao modelo.
   - A spec diz "ela toda" (`cenarios.md` §5, item 4), e `docs/interface.md:212-213` diz "até o fim".
   - Não bloqueia: o texto não existe mais, e não há como ele chegar ao modelo. Vale uma frase no §5, item 4.
2. **"Só conversar" na §6 ficou com a regra antiga (dono: Arquiteto).** `cenarios.md:246-247` ainda limita a frase fixa a "quando a mensagem de agora ou o último pedido traz texto colado". O código a dá em qualquer ponto da conversa, como pede o §5, item 4. Falta alinhar o texto da §6.
3. **`docs/avaliacao-de-modelos.md:66`:** diz que só a mensagem com texto colado não chega ao modelo e não custa nada. Agora isso vale também para todas as seguintes da mesma conversa.
4. **Comentários desatualizados em `packages/core/src/ia/tasks/propor-ferramenta.ts`:** as linhas 74-75 e 253-254 falam só da "mensagem com texto colado". A proposta sem `tema` e a resposta da regra valem também para as mensagens que vêm depois.
5. **Nome repetido em `packages/core/src/ia/tasks/texto-colado.test.ts`:** o `describe` do modo conservador declara outro `APONTA_A_ADAPTACAO`, que encobre o do topo do arquivo (linha 14) com forma diferente. Um só, com o texto exato, serve aos dois.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-25 12:01:33 · `tasks/correcoes/2026-12-25-modo-conservador-da-d55.md`

```
VEREDITO: APROVADO
Campos pessoais tocados: nenhum campo novo e nenhuma migration. A mudança lê mensagem_agente.conteudo (a conversa do professor, que pode trazer texto de aluno), agora a conversa inteira em vez de 8 turnos. O booleano conversaComTextoColado é calculado na hora, não é gravado e não entra no buildPedido.
Fora da tabela de dados do docs/lgpd.md: nada. A conversa do professor já está lá (linha 70), com finalidade e retenção de 12 meses.
Autorização por objeto: ok. ConversaRepository.anteriores filtra por escola, dono e conversa não apagada, tudo pela sessão. O threadId vem da pergunta gravada, já conferida por propria(). Conversa alheia responde NAO_ENCONTRADO, igual à inexistente.
Logs: limpos. Nenhum log novo no comando nem na tarefa.
Auditoria: presente onde a regra exige. A mudança não cria leitura por coordenação, exportação nem alteração de nota ou permissão. Só o dono lê a conversa.
Envio externo: diminui. Depois de um texto colado do professor, em qualquer ponto guardado da conversa, nada vai ao modelo nem à busca. Sem texto colado, o envio segue como antes: até 8 turnos, sem nome nem id no contexto, medido em consumo_ia com entrada e saida nulas.
Seed/fixture: sintético. As amostras 029, 030 e 031 trazem "fonte": "sintetica" e não têm nome de pessoa. As 004, 013 e 015 só mudaram de arquivo. O retrato-da-d55.json guarda só ids de amostra e hashes.
Bloqueantes: nenhum
Recomendações: as 3 abaixo
```

**Recomendações**

1. **A troca de nome da eliminação pode desligar o modo conservador.**
   - **Onde:** `apps/api/src/assistente/proposta.command.ts:32` recalcula "tem texto colado" sobre o texto guardado hoje. A troca de nome reescreve `mensagem_agente.conteudo` com `[nome removido]` (`packages/core/src/titular/troca-de-nome.ts:11` e `:64`).
   - **Sonda:** uma mensagem de 176 caracteres com nome longo caiu para 152 depois da troca. O detector deixou de reconhecê-la, a conversa voltou ao modelo e o turno colado entrou no pedido.
   - **Por que não bloqueia:** o caso é estreito (mensagem perto do limite, sem separador). O nome já saiu do texto, e a tarefa já declara `levaTextoDeAluno`, o pior caso da D62.
   - **Sugestão:** tratar como colado o turno do professor que contém `NOME_REMOVIDO`, com teste. A outra saída é declarar o limite na `cenarios.md` §5, item 4, ao lado do que a correção já diz sobre o expurgo.

2. **`docs/lgpd.md:70` não diz que a conversa pode trazer texto de aluno colado.** A linha 107 diz isso para o enunciado da Rubrica. Vale repetir aqui, com o destino: fica guardado pelo prazo da conversa, não se liga ao aluno por id, e o texto reconhecido como colado não vai ao modelo nem à busca. Ajuda a responder à pergunta de fechamento e já faltava antes desta tarefa.

3. **As fotos não mostram a conversa depois de um texto colado**, como o prompt avisa. Conferi essa parte só pelo código e pelos testes. Se o comando de foto passar a enviar mensagem, inclua esse estado.

**O que conferi**

- **Fotos:** nas 8 imagens (computador e celular, escola cheia e vazia) aparecem só a escola sintética, a saudação "Professora", turma e disciplina. Não há nome de aluno, matrícula nem conteúdo de conversa.
- **Testes:** rodei `texto-colado.test.ts`, `modelo-soma-d55.test.ts`, `amostras.test.ts` e `medir-d55.test.ts`, com 199 verdes. Não rodei `apps/api/src/assistente/texto-colado.int.test.ts`, só li. Ele cobre o texto colado além dos 8 turnos e a volta ao modelo na conversa nova.
- **Pergunta de fechamento:** responde como antes. A mudança não cria dado nem destino novo, e cada chamada ao modelo continua ligada à execução em `consumo_ia`.

A sonda está em `/tmp/claude-1000/s/585009097869/scratchpad/privacy-guardian-r1/s.mjs`. Não editei nenhum arquivo do repositório.

## llm-integrator · 1ª rodada · APROVADO · 2026-12-25 12:01:41 · `tasks/correcoes/2026-12-25-modo-conservador-da-d55.md`

VEREDITO: APROVADO

Perfis usados: `rapido` (`propor_ferramenta`), sem mudança. Nenhuma chamada nova, nenhum SDK novo e nenhum prompt alterado.

Custo estimado por professor/mês: R$ 0,15 a R$ 0,25 (40 propostas em `rapido`, `techspec.md` §8, sem contrato), agora como teto. A correção só reduz: depois de um texto colado, a conversa não faz chamada ao modelo nem busca no material. Custo por aluno: zero, porque o fluxo é só do professor.

Prompt versionado: sim

Validação de schema: sim. As respostas da regra levam `classificacao` e passam pelo mesmo esquema.

Aprovação humana no caminho: sim. A proposta não gera nada antes de o professor escolher.

Bloqueantes: nenhum

O que conferi:
- **Cobertura da regra:** `respostaAoTextoColado` responde todos os ramos quando há texto colado, agora ou antes. Depois de um texto colado não há caminho que chegue ao modelo, então o ramo removido de `ajustar` era mesmo inalcançável.
- **Conversa inteira:** `conversaAteAPergunta` lê todas as falas e só o autor `usuario` liga o modo. Ao modelo seguem os mesmos 8 turnos, na mesma ordem.
- **Busca:** é pulada na conversa marcada.
- **Gateway:** a resposta de regra não passa por orçamento nem adaptador, e o consumo continua registrado.
- **Testes:** rodei os de unidade de `packages/core/src/ia`, `packages/core/src/conformidade` e `tools/ia`, com 2491 aprovados em 35 arquivos.
- **Não rodei:** o teste de integração `texto-colado.int.test.ts` nem os blocos de mutação.

Recomendações:
- `apps/api/src/assistente/proposta.command.ts:29`: cada execução lê a conversa inteira, sem limite, com o conteúdo das respostas do Assistente (até 8000 caracteres cada), que o detector nem usa. O custo cresce com o tamanho da conversa. Vale ler só as falas do professor para a detecção, mantendo os 8 turnos numa leitura à parte, ou marcar a conversa quando o texto colado é gravado. O `infra-guardian` é quem pesa isso.

Arquivos relevantes:
- `packages/core/src/ia/tasks/propor-ferramenta.ts`
- `apps/api/src/assistente/proposta.command.ts`

## frontend-reviewer · 1ª rodada · APROVADO · 2026-12-25 12:02:01 · `tasks/correcoes/2026-12-25-modo-conservador-da-d55.md`

VEREDITO: APROVADO

Tela vista: sim (8 fotos, cheia e vazia: Nova conversa e Conversas, computador e celular). Nenhuma delas mostra a conversa depois de um texto colado, que é o que esta correção muda para quem usa. Essa parte eu revisei só pelo código, pelo `e2e/professor-conversa-texto-colado.spec.ts` e pelo `Conversa.test.tsx`, e não rodei nenhum dos dois.

Estados: ok. A correção não cria tela nem estado. Carregando e erro da conversa continuam em `Conversa.tsx:352-353`.

Acessibilidade: sem mudança de marcação. A resposta fixa e a proposta usam os mesmos componentes de antes.

Chromebook fraco: sem efeito no cliente, porque na web só mudou um comentário. A leitura da conversa inteira acontece no servidor.

Celular: sem mudança de layout. Nas quatro fotos a 360 px não há rolagem horizontal.

Ação oficial protegida: sim. A proposta continua exigindo "Usar a ferramenta" e depois "Gerar", e o cartão abre com o tema em branco.

Bloqueantes: nenhum.

O comentário alterado em `Conversa.tsx:37` confere com o código. O modelo e o adaptador falso sempre propõem com `tema`, e proposta sem tema só sai da regra do texto colado. A frase de "Só conversar" continua prometendo o que acontece.

Recomendações:

1. **Frase para quem não colou nada desta vez.** Depois de um texto colado, "me explica o ciclo da água" recebe "Não leio texto colado na conversa..." (`packages/core/src/ia/tasks/propor-ferramenta.ts:188`). "Monta uma atividade sobre o ciclo da água" recebe "...escreva o tema no cartão" (`:194`).
   - A professora não colou nada nessa mensagem e não fica sabendo que o motivo é o texto anterior.
   - "Diga em uma frase curta o que você quer preparar" leva à mesma frase se ela não citar uma ferramenta, como em "quero trabalhar o ciclo da água na sexta".
   - Valeria dizer que, nesta conversa, depois de um texto colado, só dá para abrir ferramentas, e citar quais. A frase está fixada na `cenarios.md` §6 e no e2e, então a decisão é do Arquiteto.
2. **Atalho para sair da conversa travada.** A frase manda começar uma conversa nova, mas não há botão junto dela. No celular é preciso saber ir a "Início" ou abrir a gaveta. Um "Começar uma nova" sob a resposta resolveria, no padrão do `AtalhoDaRubrica` (`apps/web/src/areas/professor/assistente/Conversa.tsx:58-67`).
3. **`docs/interface.md:220`.** "É também a resposta a 'Só conversar' em qualquer ponto dessa conversa" não vale quando o último pedido é de rubrica: a regra responde antes, com o texto que aponta o cartão.
4. **Anterior a esta correção e já registrado no `TODO.md`.** A 360 px a barra de baixo mostra "FERRAMEN…" (`apps/web/src/components/BarraDeBaixo.tsx:83`) e o topo corta o nome da escola. Aparece nas fotos `professora--professor-nova-conversa--celular.png` e `professora--professor-conversas--celular.png`, em `.processo/vitrine/`. Não é desta tarefa.

## test-engineer · 1ª rodada · REPROVADO · 2026-12-25 12:02:02 · `tasks/correcoes/2026-12-25-modo-conservador-da-d55.md`

VEREDITO: REPROVADO

**Cenários exigidos**
1. Depois de um texto colado, nenhuma mensagem vai ao modelo nem à busca.
2. A ordem da §6 vale na mensagem seguinte: passos 1 a 6, com exceção para "isso", "isto" e "esse texto".
3. "Só conversar" em qualquer ponto dessa conversa recebe a frase fixa.
4. O texto colado conta mesmo fora dos 8 turnos, e a conversa nova volta ao modelo.
5. A fala longa do Assistente não liga o modo.
6. Ao modelo continuam indo só os 8 turnos mais recentes, na ordem.
7. Permissão e isolamento: colega da escola e professora de outra escola.
8. As 3 amostras retiradas viram teste da regra, e as 3 novas chegam ao modelo.
9. O retrato da D55 só muda onde deveria.

**Cobertos:** 1 a 5, 7, 8 e 9. O 6 está coberto só em parte (bloqueante abaixo).
- **Unidade:** rodei `texto-colado`, `modelo-soma-d55`, `conformidade` e `tools/ia`, com 550 testes verdes.
- **Retrato:** comparei com o do HEAD. São 521 campos em 457 ids, todos de "ia ao modelo" para resposta da regra, nas três chamadas com turno colado. As constantes não mudaram.
- **Ramo retirado do `ajustar`:** ficou mesmo inalcançável, porque o `semModelo` responde antes sempre que há turno colado.
- **Proibições:** não há `.skip`, provedor pago nem mock que esconda a regra. `--faltando` devolve 0.
- **Integração não rodada por mim:** `texto-colado.int.test.ts` não subiu, porque há despachante e workers de pé em `educa-teste-1`. Não os parei, porque podem ser a vitrine de alguém. Os casos de integração eu auditei só por leitura.

**Bloqueantes**

1. **`apps/api/src/assistente/proposta.command.ts:31`: a janela dos 8 turnos é cláusula nova, sem bloco de mutação e sem teste que prove qual janela vai.**
   - **O que mudou:** antes, o `limit` da consulta garantia os 8 mais recentes. Agora a conversa vem inteira, e quem corta é `falas.slice(0, TURNOS_ANTERIORES_NA_CONVERSA)`. O `--faltando` não acusa a linha porque ela não tem condição.
   - **O que passa despercebido:** com `falas.slice(-TURNOS_ANTERIORES_NA_CONVERSA)`, o modelo receberia os 8 turnos mais antigos, e pela leitura nenhum teste cairia:
     - `cartao-na-conversa.int.test.ts:307` tem exatamente 8 falas anteriores.
     - Os casos de `assistente.int.test.ts` que conferem `turnosAnteriores` têm menos de 8.
     - O único caso com 10 falas (`texto-colado.int.test.ts:87`) tem texto colado, e a resposta sai igual.
   - **Efeito em produção:** em conversa longa e limpa, o Assistente perderia o contexto recente. "Só conversar" também buscaria pelo pedido errado, porque `ultimoPedido` (linha 77) sai dessa lista.
   - **Correção exigida:**
     - Um caso de integração com conversa sem texto colado e mais de 8 falas anteriores (5 trocas ou mais). Ele confere que a execução conclui e que `turnosAnteriores` são as 8 últimas, da mais antiga para a mais nova, com o texto de cada uma.
     - Dois blocos citando esse caso: `slice(0, N)` trocado por `slice(-N)`, e o corte retirado. Sem o corte, o esquema recusa a entrada: na sonda, 8 turnos passam e 10 não.

**Recomendações**

1. **Pedido de juízo com o colado já fora dos 8 turnos.**
   - "e aí, ficou bom?", "o que acha?" e "corrige" recebem a frase fixa. Com o colado entre os 8, recebem a recusa da D55.
   - Nada é julgado nem sai para o modelo, por isso não bloqueia. Mas a §6 diz "a mesma ordem, do juízo ao passo 6", e o `docs/interface.md` diz "a recusa de sempre".
   - Convém declarar a diferença como custo aceito, com um caso que a fixe, ou armar o juízo também por `conversaComTextoColado`.
2. **Outras formas de apontar para o colado.** "uma rubrica disso", "rubrica para essa redação", "rubrica com esse trecho" e "uma rubrica do texto acima" recebem o cartão da Rubrica. O cartão abre vazio e a lista da spec é fechada, então é coerente com ela. Falta registrar como custo aceito ou levar ao Arquiteto.
3. **"Descritor" depois do texto colado.** O passo 5 é testado com "critério" e "nível". Falta uma linha com "descritores do relatório", que na sonda já responde certo.
4. **Rodar a integração do Assistente inteira antes do fechamento.** O `preparar` mudou para toda conversa, e o portão da tarefa só roda os testes de integração alterados. Ficam de fora `assistente.int`, `modelo-soma-d55.int` e `cartao-na-conversa.int`.

Sonda, fora do repositório: `/tmp/claude-1000/s/585009097869/scratchpad/test-engineer-r1/sonda.mts`

## infra-guardian · 1ª rodada · APROVADO · 2026-12-25 12:02:23 · `tasks/correcoes/2026-12-25-modo-conservador-da-d55.md`

```
VEREDITO: APROVADO
Caminho quente tocado: IA (execução do Assistente do professor, depois do 202)
Rate limit: ok
Fila e prioridade: ok
Concorrência: protegida
Índice e paginação: ok (leitura inteira da conversa, medida abaixo)
Degradação de IA: ok
Migration: não se aplica
Métrica e alerta: ok
Bloqueantes: nenhum
Recomendações: 4, abaixo
```

**O que medi**

A dúvida era `A_CONVERSA_INTEIRA`, em `apps/api/src/assistente/proposta.command.ts:16` e `:29`. A consulta de `anteriores` parava em 8 falas e agora lê a conversa inteira a cada pedido.

Reproduzi a consulta em tabelas temporárias no Postgres de teste, com os índices `(escola_id, thread_id, id)` e `(escola_id, id)`. A escola tinha 14.000 mensagens, e uma conversa delas tinha 2.000 falas (1,3 MB). A subconsulta de dono em `thread_agente` virou uma constante.

| Caso | Índice usado | Tempo |
|---|---|---|
| Escola na estatística | `(escola_id, thread_id, id)` | 1,9 ms |
| Escola fora da estatística | `(escola_id, id)`, descarta 12.000 linhas | 4,7 ms |
| Antes, com limite 8, fora da estatística | `(escola_id, id)`, descarta 42 linhas | 0,03 ms |

- **Custo:** o detector gasta até 1,3 ms por 1.000 falas. O total fica longe dos 2 s de `BANCO_TIMEOUT_CONSULTA_MS`, com tetos de pedidos de IA de 12 por usuário e 120 por escola. Por isso a falta de paginação não bloqueia, e a leitura inteira é o que a `cenarios.md` §5, item 4, exige.
- **Carga no provedor:** cai, porque a conversa com texto colado não vai à busca, ao orçamento nem ao modelo.

**Testes**
- Unidade (`packages/core/src/ia/tasks`, `packages/core/src/conformidade`, `amostras` e `medir-d55`): 1.465 verdes.
- Integração (`texto-colado.int.test.ts`): **não rodei**. O ambiente `educa-teste-1` está com despachante e workers de pé, e não os derrubei por poderem ser de outro revisor. A prova de que a busca é pulada além dos 8 turnos depende dele, então precisa estar verde antes do commit.

**Recomendações**
1. `proposta.command.ts:29`: separar em duas leituras. Uma traz os 8 turnos; a outra, só o `conteudo` das falas de `autor = 'usuario'`. As respostas do Assistente são a maior parte do volume e hoje são lidas só para serem descartadas.
2. `TODO.md:6278`, sobre as linhas lidas das mensagens de uma conversa: registrar que o plano ruim agora percorre todas as mensagens da escola, e não para mais em 8. Incluir um caso de conversa longa com a escola fora da estatística.
3. `TODO.md:6663`, o contador de recusas por motivo: contar à parte a frase fixa do modo conservador. É o número que mostra quantas conversas ficaram sem material no piloto.
4. `proposta.command.ts:15`: o comentário fala em "teto", mas não há teto. Dizer que a leitura não tem limite de propósito e o que a contém: o limite de pedidos, o `statement_timeout` e o expurgo.

## test-engineer · 2ª rodada · APROVADO · 2026-12-25 12:16:31 · `tasks/correcoes/2026-12-25-modo-conservador-da-d55.md`

VEREDITO: APROVADO

**Correção exigida na 1ª rodada: feita**
- **Caso novo:** está em `apps/api/src/assistente/texto-colado.int.test.ts:109`. A conversa não tem texto colado e tem 10 falas antes da pergunta. O teste confere que a execução conclui e compara `turnosAnteriores`, com autor e texto, às 8 últimas falas em ordem. As falas esperadas vêm da rota de mensagens, não do código testado.
- **O teste cai sem a regra, pela leitura:**
  - `slice(-8)` entrega as falas 1 a 8 em vez das 3 a 10. Os pedidos da professora são todos diferentes, então a comparação falha mesmo com respostas iguais do adaptador falso.
  - Sem o corte, vão 10 turnos. O esquema recusa a entrada, e a execução não chega a `concluida`.
- **Mutações:** os dois blocos pedidos estão no documento, citam esse caso e a linha removida é a que está em `proposta.command.ts:34`.

**Cenários exigidos**
- Depois do texto colado, nem modelo nem busca.
- O texto colado vale para a conversa inteira, mesmo fora dos 8 turnos.
- Conversa nova volta ao modelo.
- Resposta longa do Assistente não liga o modo conservador.
- Janela dos 8 turnos.
- Ordem da `cenarios.md` §6, incluindo a mensagem que aponta "isso".
- "Só conversar".
- Pedido de juízo continua recusado.
- Permissão (colega) e isolamento (outra escola).

**Cobertos:** todos.
- Rodei `texto-colado.int.test.ts` (17 de 17) e `texto-colado.test.ts` com `modelo-soma-d55.test.ts` (80 de 80), tudo verde.
- O resto do diff desde a 1ª rodada não abre lacuna:
  - No código de produção, fora do teste, só mudaram comentários.
  - A constante `APONTA_A_ADAPTACAO` do teste unitário passou a comparar o texto inteiro, o que o deixa mais forte.
  - Entrou o caso do "descritor".
- Nos arquivos de teste que li não há `.skip`, teste comentado nem provedor pago. O `comModelo` do caso novo só observa a entrada e repassa ao adaptador falso.

**Bloqueantes:** nenhum.

**Recomendações**
1. A que já está no `TODO.md`, marcada para antes da validação, segue valendo. Com o texto colado fora dos 8 turnos, "ficou bom?" recebe a frase fixa em vez da recusa, e "faz uma rubrica pra isso" recebe o cartão da Rubrica. Quando o Arquiteto decidir, o comportamento escolhido precisa de um caso de integração com o texto colado antes dos 8 turnos. O caso atual da redação partida (`texto-colado.int.test.ts:204`) só cobre o texto dentro deles.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-25 12:17:03 · `tasks/correcoes/2026-12-25-modo-conservador-da-d55.md`

VEREDITO: APROVADO

Escopo: respeitado
Aderência à Tech Spec: ok. O modo conservador está na `techspec.md` §7b (linha 131) e na `cenarios.md` §5 (itens 4 e 8) e §6. O ponto em que o código ainda não segue a §6 está na recomendação 1, com registro no `TODO.md`.
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)

Bloqueantes: nenhum. A 1ª rodada não deixou correção exigida. O diff desde ela traz comentários, testes, dois blocos de mutação, texto do `docs/interface.md` e registros no `TODO.md`, sem mudar comportamento.

Recomendações:
1. **O juízo não vale para a conversa inteira.** Em `packages/core/src/conformidade/d55.ts:671-677`, com o texto colado fora dos 8 turnos, "faz uma rubrica pra isso" recebe o cartão da Rubrica. "Ficou bom?" recebe a frase fixa, e não a recusa. Repeti a sonda nesta árvore e o resultado se confirma.
   - A `cenarios.md` §6 e o `docs/interface.md:215-216` dizem que a mensagem que aponta "isso" não recebe a Rubrica.
   - Não bloqueia: nada vai ao modelo, o cartão abre vazio e o item já está no `TODO.md`, "antes da validação", com dono. Esse prazo precisa ser cumprido.
2. **O "Só conversar" depois do cartão da Rubrica tem duas respostas.** Numa conversa com texto colado, depois de "faz uma rubrica do seminário" vem o texto que aponta o cartão. Depois de "rubrica da questão 2" vem "Não leio texto colado na conversa…".
   - Nos dois casos o botão prometeu "Sigo aqui, sem abrir; a rubrica só se monta na ferramenta." (`apps/web/src/areas/professor/assistente/Conversa.tsx:36`).
   - Segue a letra da §6. Incluir esse caso no item do `TODO.md` que alinha o "Só conversar" (dono: Arquiteto).
3. **A ressalva nova do `docs/interface.md:221-223` é ambígua.** "Que a regra já reconhecia antes do texto colado" pode ser lida como "pedido feito antes de colar". O sentido é o pedido de rubrica com verbo, como "faz uma rubrica do seminário", em qualquer ponto da conversa. Trocar por esse exemplo.
4. **Um item do `TODO.md` pode ter perdido a causa.** É o da 17.0 sobre a proposta de "sobre isso" mostrar "o texto colado continua sem ser lido". O "Só conversar" depois dela já não vai ao modelo e recebe a frase fixa, então o rótulo passou a ser verdadeiro. O Arquiteto deve reavaliar e fechar, ou dizer o que resta.

Fotos: vi as oito, e nada nelas foge da tarefa. A conversa depois de um texto colado não está fotografada, e isso já está no `TODO.md`.
