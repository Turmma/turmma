# Revisão de spec — chat-e-ferramentas-professor

**Subagentes obrigatórios:** `test-engineer`, `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`, `infra-guardian`, `llm-integrator`, `frontend-reviewer`

## Rodada 1 — 18/12/2026

**Veredito: REPROVADA**

| Revisor | Veredito | Bloqueantes |
|---|---|---|
| `tenancy-guardian` | REPROVADO | gerar com conversa de ano encerrado; o `concluir` sem reconferir o ano |
| `privacy-guardian` | REPROVADO | título na aba; ordem do 404 e do 409; turnos de outra conversa ou de apagada |
| `conformidade-reviewer` | REPROVADO | texto colado que chega ao modelo; `tema` da proposta fora da conferência; limiar do bloco |
| `infra-guardian` | REPROVADO | `titulo` sem padrão; tolerância da 1.0 sem o índice único; volta do código sem procedimento |
| `test-engineer` | REPROVADO | 13 cenários ausentes ou sem mutação que os derrube |
| `frontend-reviewer` | AJUSTES NECESSÁRIOS | estados de falha, "Mostrar mais", pé da lateral à vista |
| `llm-integrator` | APROVADO | — |

### Correções exigidas na Tech Spec
- §3: `titulo` com padrão; check do conteúdo `not valid` e depois `validate` (`infra-guardian`)
- §4: `artefatoId` nulo fora do alcance do professor (`test-engineer`; decisão 2 abaixo)
- §5: a conferência da conversa, com dono e apagada antes do ano, no envio e no gerar, antes do `202`; o `concluir` reconfere
  dono, apagada e ano; escola sem ano em curso (`tenancy-guardian`, `privacy-guardian`, `test-engineer`)
- §5 item 2: turnos só da conversa da pergunta, nunca de apagada (`privacy-guardian`)
- §7b: o bloco colado sai antes do modelo; teto do limiar; nota com bloco de qualquer tamanho; a saída cobre o `tema`; a medida
  por inteiro (`conformidade-reviewer`, `test-engineer`)
- §7c: tolerância da 1.0 e volta do código com bloco testado (`infra-guardian`)
- §9: a aba nunca leva o título (`privacy-guardian`); estados, textos e foco das telas (`frontend-reviewer`)
- `cenarios.md`: corridas com ordem forçada, troca de nome, arquivo do titular, DTO, telas, volta e medida (`test-engineer`)

### Recomendações
- Aplicadas na spec: cursor com microssegundos, expurgo em lotes, 600 também no `assistenteInputSchema`, custo na §8,
  `classificacao` como primeiro campo, `artefato_gerado` fora dos turnos, apagar sem auditoria declarado na §11, modo
  conservador pronto se a medida ficar fora do alvo
- Ficam para as tarefas: os acertos nos testes que contam `thread_agente` e a linha da retenção em `docs/lgpd.md`

### Decisões do Joaquim (22/12/2026)
1. **Falsa recusa na D55 (RF8):** com texto de aluno colado, o Assistente só propõe ferramenta ou recusa; as 11 legítimas do
   `ouro` nessa situação saem do alvo. No resto, zero barrada no `ouro` e até 3 por política no lote retido novo.
2. **Artefato de conversa de ano encerrado:** só o título e o ano, sem link. Abrir e copiar é da F7f.

## Rodada 2 — 22/12/2026

**Veredito: REPROVADA**

| Revisor | Veredito | Bloqueantes |
|---|---|---|
| `tenancy-guardian` | APROVADO | — |
| `privacy-guardian` | APROVADO | — |
| `infra-guardian` | APROVADO | — |
| `conformidade-reviewer` | REPROVADO | o bloco colado não pegava o texto antes da quebra de linha nem o parágrafo sem separador |
| `test-engineer` | REPROVADO | conversa apagada e ainda não expurgada: nada provava que não vai ao modelo |
| `frontend-reviewer` | AJUSTES NECESSÁRIOS | o cartão e o pedido de Início sem lugar na rota por id; renomear só pelo teclado |
| `llm-integrator` | AJUSTES NECESSÁRIOS | tirar o bloco podia tirar o tema, e o modelo o inventaria |

### Correções exigidas na Tech Spec
- §7b: texto colado passa a incluir tudo o que a regra de hoje reconhece, dos dois lados do separador; a mensagem que o traz é
  respondida sem modelo e sem busca, com a proposta sem `tema` ou uma frase fixa; o limite que sobra vai ao PRD §8b
  (`conformidade-reviewer`, `llm-integrator`; decisão 3 abaixo)
- `cenarios.md` §1: apagada sem expurgo entre o `202` e o `preparar`, com a mutação (`test-engineer`)
- §9 e `cenarios.md` §3: `/conversa` sem id é a conversa que ainda não nasceu; ciclo e cartão por conversa; "Salvar" e
  "Cancelar" ao renomear (`frontend-reviewer`)

### Recomendações
- Aplicadas: `artefatoId` nulo sem ano em curso, reenvio de conversa apagada, contador no lugar do evento, `validate` em
  migration à parte, expurgo por mensagens e depois threads, roll-forward com `atualizada_em`, mutações trocadas, tetos da
  tarefa recalculados, título à vista no cabeçalho, `ConfirmDialog` existente
- Ficam para as tarefas: o índice da troca de nome em `thread_agente` (1.0)

### Decisão do Joaquim (22/12/2026)
3. **Pedido longo num parágrafo só:** nunca vai ao modelo, como o texto colado com separador. Citando uma ferramenta, o Assistente
   oferece abri-la com o tema em branco; senão, uma frase fixa pede o pedido em uma frase curta.

## Rodada 3 — 22/12/2026

**Veredito: REPROVADA**

| Revisor | Veredito | Bloqueantes |
|---|---|---|
| `llm-integrator` | APROVADO | — |
| `test-engineer` | APROVADO | — |
| `conformidade-reviewer` | REPROVADO | fora da quebra de linha, só contava o texto depois do separador; o PRD §8b afirmava garantia que não há |
| `frontend-reviewer` | AJUSTES NECESSÁRIOS | a geração do cartão uma só por ferramenta; o link de Início para `/conversa` sem destino |

### Correções exigidas na Tech Spec
- §7b e `cenarios.md` §6: o trecho de 10 palavras conta antes ou depois de qualquer separador; a sonda não pegou legítima nova
  (`conformidade-reviewer`)
- PRD §8b: o que de fato protege o texto não reconhecido (`conformidade-reviewer`)
- §9 e `cenarios.md` §3: a geração por conversa, a página Ferramentas com a dela, e o link "Voltar ao pedido"
  (`frontend-reviewer`)

### Recomendações
- Aplicadas: a ordem das classes e o texto da Adaptação, "sobre isso" depois de texto colado, frase fixa no lugar da recusa para o
  texto livre sem juízo, "dá nota" no vocabulário, a conta das respostas fixas na medida, o `202` que chega depois da saída, a
  releitura antes de dizer que a conversa não existe, o recomeço com pedido, cartão e geração

## Rodada 4 — 22/12/2026

**Veredito: APROVADA**

| Revisor | Veredito | Bloqueantes |
|---|---|---|
| `conformidade-reviewer` | APROVADO | — |
| `frontend-reviewer` | APROVADO | — |

Os outros cinco já estavam aprovados: `tenancy-guardian`, `privacy-guardian` e `infra-guardian` na rodada 2, `test-engineer` e
`llm-integrator` na 3.

### Recomendações
- Aplicadas: o trecho é tudo antes ou tudo depois do separador, o apóstrofo entre letras não separa, "dá nota" e "é do meu aluno"
  no vocabulário, o PRD §7 e §8b com o custo e a garantia exatos, o pedido que passa para a conversa que nasceu
- Fica para a 5.0: o comentário de `memoria-do-professor.ts` que diz que o cartão e a página Ferramentas olham o mesmo lugar

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-18 16:59:35 | 2026-12-18 17:00:32 | `frontend-reviewer` | 1 | AJUSTES NECESSÁRIOS | ab427e7427ab4a508 |
| 2026-12-18 16:59:32 | 2026-12-18 17:00:49 | `llm-integrator` | 1 | APROVADO | ad63189242629fbdd |
| 2026-12-18 16:59:21 | 2026-12-18 17:01:53 | `tenancy-guardian` | 1 | REPROVADO | aeedff78fe93e2400 |
| 2026-12-18 16:59:23 | 2026-12-18 17:02:32 | `privacy-guardian` | 1 | REPROVADO | a6db0c12ad6780ad8 |
| 2026-12-18 16:59:26 | 2026-12-18 17:03:28 | `conformidade-reviewer` | 1 | REPROVADO | af3fb58f346c09809 |
| 2026-12-18 16:59:29 | 2026-12-18 17:03:29 | `infra-guardian` | 1 | REPROVADO | a589436fb563a56aa |
| 2026-12-18 16:59:18 | 2026-12-18 17:04:00 | `test-engineer` | 1 | REPROVADO | a419cfb1bebc7d430 |
| 2026-12-22 10:41:54 | 2026-12-22 10:42:53 | `tenancy-guardian` | 2 | APROVADO | a0ddb4f400c6530cf |
| 2026-12-22 10:42:19 | 2026-12-22 10:43:23 | `frontend-reviewer` | 2 | AJUSTES NECESSÁRIOS | a0937c6e26558c79d |
| 2026-12-22 10:42:09 | 2026-12-22 10:43:55 | `infra-guardian` | 2 | APROVADO | a1687f74f72834149 |
| 2026-12-22 10:42:24 | 2026-12-22 10:43:56 | `llm-integrator` | 2 | AJUSTES NECESSÁRIOS | ab6c8c8d11392e749 |
| 2026-12-22 10:42:04 | 2026-12-22 10:43:58 | `conformidade-reviewer` | 2 | REPROVADO | a73067b67a39b48d1 |
| 2026-12-22 10:41:59 | 2026-12-22 10:44:07 | `privacy-guardian` | 2 | APROVADO | ae6c91761358b6bc1 |
| 2026-12-22 10:42:15 | 2026-12-22 10:44:38 | `test-engineer` | 2 | REPROVADO | a125b40de32a327d7 |
| 2026-12-22 10:57:14 | 2026-12-22 10:58:16 | `frontend-reviewer` | 3 | AJUSTES NECESSÁRIOS | afac07af6af7f3d36 |
| 2026-12-22 10:57:19 | 2026-12-22 10:58:42 | `llm-integrator` | 3 | APROVADO | a9cc3ca01b1e59567 |
| 2026-12-22 10:57:04 | 2026-12-22 10:59:11 | `conformidade-reviewer` | 3 | REPROVADO | a0305b95926117ee8 |
| 2026-12-22 10:57:09 | 2026-12-22 10:59:23 | `test-engineer` | 3 | APROVADO | a6a2e16e6737cecf3 |
| 2026-12-22 11:00:31 | 2026-12-22 11:01:14 | `frontend-reviewer` | 4 | APROVADO | ad03b7890ab97159a |
| 2026-12-22 11:00:26 | 2026-12-22 11:02:18 | `conformidade-reviewer` | 4 | APROVADO | af006ffd386e1f3de |
