# Achados das revisões — `tasks/prd-correcao-e-atencao/1_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## test-engineer · 1ª rodada · SEM VEREDITO · 2026-12-01 15:02:00 · `tasks/prd-correcao-e-atencao/1_task.md`

**Veredito: AJUSTES.** Há três problemas de ordem entre tarefas, um caso que só passa se a regra estiver errada, cinco cenários do `cenarios.md` sem tarefa e várias linhas sem o dado que distingue. Não editei nada.

Todos os arquivos citados existem, e todos os casos citados pelo nome também (`correcao.int.test.ts › aprovar o lote…`, `› dois cliques…`, `› destaque pelo histórico…`, `› a atividade sem lote…`, `› aluno transferido`, `› nada chega ao aluno…`, `› desempenho da turma › a professora lê…`, `› rastro`; `segunda-chamada.int.test.ts:415` e `:425`; `sala-rate-limits › L4, em paralelo`; `professor-aprovar.spec.ts`; `aluno-atividade.spec.ts`; `paginaNaoRola`; `VOCABULARIO_DE_NOTA`; `consultasDosItens`; `EXPLICACAO_DE_TESTE`). As linhas citadas batem, com folga de até 7 (`conferencia.ts:58` cai no corpo de `exigirAdaptacaoFiel`, que começa em `:51`).

## Cenários do `cenarios.md` sem tarefa ou com tarefa a mais

- **§2, linha 67 (professor de B em `GET …/contestacoes`):** nenhuma tarefa cobre. A rota nasce na 8.0, e a linha "quem está de fora" da 8.0 só testa a recusa.
- **§2, linhas 72 e 73 (vínculo encerrado e outra disciplina, "nas rotas de professor"):** na 8.0 só vale para `recusar`. `GET …/contestacoes` ficou sem tarefa.
- **§2, linha 77 ("aluno nas rotas de professor, por HTTP"):** nenhuma tarefa cobre. Falta na 6.0 (`gabarito`) e na 8.0 (`contestacoes`, `recusar`).
- **§1, linha 59 ("o expurgo do trabalho do aluno também"):** a 1.0 só testa a eliminação, e o "Como testar" não cita `ciclo-de-vida.int.test.ts`.
- **§1, linha 33 (rejeitar o recorrigido):** está na 4.0 (linha "rejeitado") e de novo na 5.0 (linha "rejeitar o recorrigido"), com o mesmo comportamento.
- **`loteApresentadoSchema` recusa acertos por aluno:** está na 1.0 (contratos) e na 5.0 (unidade), com o mesmo comportamento. Deve ficar numa só.

## Por tarefa

**1.0**
- A linha "eliminação" não traz o expurgo (ver acima).
- A coluna "O que distingue" está vazia em "matriz", "eliminação" e "classificação". Na classificação faz falta: o gabarito corrigido precisa sobreviver à eliminação do professor **e** guardar só o id dele.

**2.0**
- O "Como testar" diz para semear como "os casos de `correcao.int.test.ts` que semeiam lote rejeitado". Esse arquivo rejeita pela rota (`rotas.rejeitar`, `:337`, `:399`, `:476`), não por SQL. O precedente de `insert` em `entrega` com estado é `apps/api/test/arquivo-do-titular.int.test.ts:395` ou `apps/api/test/atividade.fixture.ts:94`.

**3.0**
- O texto de `docs/interface.md` 1.4 e 1.9 aparece também na 10.4 ("a Parte A de 1.4 e 1.9"). É preciso dizer o que cada uma muda.

**4.0**
- **Ordem, linha "rejeitado":** "depois de reaprovar, falso" exige aprovar o recorrigido, e isso é a 5.0. Sem a 5.0, o segundo aprovado da mesma aplicação dá 23505 pelo índice parcial. Essa parte vai para a 5.0, e a linha duplicada sai de uma das duas.
- **Ordem, linha "histórico":** um dos quatro casos tem "o lote de outra aplicação substituído (e o substituto aprovado)". A 4.5 só manda semear `gabarito_corrigido` por SQL. É preciso dizer que `substituida` e o substituto `aprovada` também vêm por SQL.
- **Isolamento:** `packages/core/src/atividade/gabarito.repository.ts` nasce aqui sem teste de isolamento (regra 10, item 5). Falta a linha "ids da B, com escola e ano trocados, cada um".
- **"pendente desatualizado", coluna vazia:** falta um aluno cujo acerto muda com o gabarito novo e a coluna `gabarito` conferida. Sem isso, "recalcular sem trocar o `gabarito`" passa.
- **"papel com 2 versões":** falta a parte "passa pelo gatilho `encerrar_papel`" do cenário.
- **"aprovado desatualizado":** o cenário fala de `meu-diagnostico`, desempenho e memória do Tutor. A linha só traz `meu-diagnostico`. Ou entra o desempenho sem o pendente, ou a linha diz por que basta.
- **"rejeitado", coluna vazia:** o que distingue é o artefato ainda em B com o lote em C. Falta também "na lista" e "`encerrar` cria outro recorrigido".
- **Coluna vazia em "suspensa, depois retomada" e "sem ano em curso no `encerrar`".**

**5.0**
- Recebe da 4.0 o "depois de reaprovar, `gabaritoDesatualizado` falso".
- A linha de unidade do `loteApresentadoSchema` está duplicada com a 1.0.
- Coluna vazia em "rejeitar", "runbook" e "log".

**6.0**
- **Erro na linha "B → C → D; C de novo":** com o efetivo em D, corrigir para C **não** é `GABARITO_JA_E_ESTE`, é uma correção válida. Do jeito que está, o teste passa com a mutação "efetivo pelo primeiro registro" e falha com o código certo. O correto é "D de novo".
- **Ordem, "Recusar × corrigir a questão" (§3):** a rota de recusa é da 8.0. Ou a trava da recusa é simulada por SQL numa transação à parte (`select … for update` na contestação e `update` para `recusada`), e isso vai escrito na tarefa, ou o cenário passa para a 8.0.
- **"as corridas da §3" é uma linha só para quatro cenários.** Cada um precisa da sua linha com o resultado: clique duplo dá uma linha e um `GABARITO_JA_E_ESTE`; questões diferentes dão as duas no `gabarito` e duas linhas; correção × encerrar nunca deixa lote no gabarito antigo sem substituto; recusar × corrigir deixa a recusada intacta.
- **"adaptada e segunda chamada", coluna vazia:** falta corrigir **pelo `:id` da adaptada** e conferir que o lote da aplicação do original e o da segunda chamada foram recorrigidos. Sem isso, "listar só as aplicações do artefato do `:id`" passa.
- **"7A e 7B…":** "a resposta por aplicação" não distingue nada. É preciso conferir no banco que o lote da 7B virou pendente com `substitui_id`.
- **"`sem_lote`, `esperando_a_funcao`…":** com a função suspensa, falta conferir que o `gabarito_corrigido` foi gravado e que as abertas da alternativa nova foram aceitas. Sem isso, a mutação "conferir a suspensão antes de gravar" passa. No `:id` sem lote, faltam os dois casos (aberta e encerrada sem tentativa).
- **Sem linha na tabela, só no parágrafo:** sem ano em curso (`gabarito`, `correcao`); repository de gabarito e de aplicações do artefato, com escola e ano trocados; vínculo encerrado e outra disciplina.
- **"auditoria", coluna vazia:** com uma recusada e uma aberta de outra alternativa presentes, a lista de aceitas só traz as aceitas. A linha "aceitar por alternativa" também não confere o `gabarito_corrigido_id`.
- **"a medida":** só registrar no documento, sem asserção de tempo. Ninguém deve rodar isso com a máquina carregada.

**7.0**
- **"a alternativa do gabarito, a 5, chave a mais", coluna vazia:** falta um lote com gabarito diferente do artefato. Marcar a alternativa do **lote** dá `ENTRADA_INVALIDA`, e a do artefato passa.
- **"já corrigida de B para C":** para provar "o último `gabarito_corrigido`", são precisos dois registros na questão.
- **"contesta a 3 marcando C":** a segunda tentativa deveria marcar outra alternativa, conferindo que a linha continua em C. Isso pega o upsert também pelo dado, não só pelo status.

**8.0**
- Faltam os gaps da §2 listados acima: B, vínculo encerrado e outra disciplina em `GET …/contestacoes`, e o aluno nas rotas de professor.
- **"recusar a aceita ou a recusada":** é preciso conferir que a justificativa original da recusada ficou igual. Sem isso, "sem `where estado = 'aberta'`" passa no caso da recusada.
- **Sem linha na tabela, só no parágrafo:** repository.
- Coluna vazia em "auditoria e log" e "coordenação e sem ano". O "Como testar" não cita a guarda `guardas/log-sem-conteudo-montado` do cenário.

**9.0**
- **Ordem, linha "reaprovado":** exige o recorrigido aprovado, que é a 5.0. Mas a 9.0 depende só da 4.0 e corre em paralelo com a 5.0. Ou passa a depender da 5.0, ou semeia por SQL o anterior `substituida` e o novo `aprovada` com `gabarito` C, e diz isso no "Como testar".
- **"isolamento do artefato":** falta o que distingue. O artefato da B precisa ter correção, e a leitura das correções no artefato de A não pode trazê-la.
- Coluna vazia em `GET /v1/artefatos/:id`, `ConteudoDoArtefato` e na tela do aluno.

**10.0**
- O rótulo "Substituída" (10.3) é pedido também à 1.0 (1.4) e, no `tasks.md`, à 2.0 (2.3). A 2.0 diz que é da 1.0. Uma tarefa só.
- "Parte A de 1.4 e 1.9": ver a 3.0.

**11.0**
- A 12.0 manda para a 11.0 os e2e "estados da tela do aluno (o foco depois de enviar)" e "360 px". A tabela da 11.0 não os tem: falta a linha do aluno.
- **"Aceitar", coluna vazia:** com duas abertas de alternativas diferentes, o diálogo abre com a do aluno clicado.

**12.0**
- Os dois e2e "(na 11.0)" não têm onde cair (ver a 11.0).

**13.0**
- Sem observação.
[… 7 linhas cortadas]
