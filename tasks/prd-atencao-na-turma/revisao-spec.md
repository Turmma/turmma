# Revisão de spec — atencao-na-turma

**Subagentes obrigatórios:** `test-engineer`, `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`, `frontend-reviewer`

## Rodada 1 — 04/12/2026

**Veredito: REPROVADA**

| Revisor | Veredito | Bloqueantes |
|---|---|---|
| `test-engineer` | REPROVADO | 7 |
| `tenancy-guardian` | APROVADO | 0 |
| `privacy-guardian` | REPROVADO | 1 |
| `conformidade-reviewer` | REPROVADO | 1 |
| `frontend-reviewer` | APROVADO | 0 |

### Correções exigidas na Tech Spec
- §4 e §5.6: o piso vale também para a soma da habilidade em `/evolucao`. A habilidade soma só os pontos com 3 ou mais corrigidos e ganha `alunosCorrigidos` em contagem projetada; sem isso, a barra projetada e a subtração entre a habilidade e o ponto devolvem o acerto de 1 ou 2 alunos (`privacy-guardian`)
- §5.3 e §4: a atividade foi entregue quando há tentativa enviada **ou** correção do aluno no lote aprovado. O aluno ainda no tempo quando a professora encerra é corrigido sem `enviada_em`, e não pode virar "Não enviou" ao lado do próprio acerto (`conformidade-reviewer`)
- `cenarios.md` §3: a corrida passa a ser numa requisição só, com a leitura parada por `lock table` num fato posterior; a §5.1 fixa a ordem dos fatos (`test-engineer`)
- `cenarios.md` §1: cenário e mutação para `no-store`, os tetos e `truncada`, o usuário desativado, o transferido fora de `/evolucao`, a tentativa começada e não enviada, o título e a data da atividade, e as entregas desde `desde` (`test-engineer`)
- `cenarios.md` §1: o piso de `alunosAbaixoDaMetade` na API e o schema que recusa 1 e 2 (`test-engineer`)
- `cenarios.md` §1: RF5 com uma mutação por consulta, nos fatos e nas contestações (`test-engineer`)
- §5.5: o vínculo de aluno `pendente`, `contestado` ou `recusado` dá `NAO_ENCONTRADO` na ficha (`test-engineer`, `tenancy-guardian`)
- `cenarios.md` §2: a rede nas três rotas e na matriz (`test-engineer`, `tenancy-guardian`, `privacy-guardian`)
- `cenarios.md` §4: arquivo, camada e mutação em cada linha de tela (`test-engineer`)

### Recomendações
- "Das correções aprovadas nas suas disciplinas", e não "que você aprovou" (`conformidade-reviewer`)
- O repository não lê `sinal_tutor`, `mensagem_tutor` nem a saída da aba; o cenário com sinal "travou" semeado (`conformidade-reviewer`, `test-engineer`)
- A tentativa no papel (`envio = 'papel'`) conta como enviada; na AIA, no papel, "Não enviou" é "sem folha lançada" (`conformidade-reviewer`, `test-engineer`)
- Etapa 6 da AIA: o que existe de suspensão e de contestação de cada motivo, com **[advogado]** sobre bastar para a D60 (`conformidade-reviewer`)
- A métrica do PRD §9, se medida, é agregada (D64) (`conformidade-reviewer`)
- A semente é sintética (regra 20, item 17); `docs/lgpd.md` no §2, com a nota "calculado na leitura" e a linha da lista de nomes (~94) alinhada ao "Saiu da turma"; "a alternativa que o aluno acha certa" no contrato (`privacy-guardian`)
- O isolamento no repository percorre cada método novo (`tenancy-guardian`, `test-engineer`)
- Hoje: os estados carregando, vazio e erro da evolução; o texto do erro; a escola ativa do seletor (D87); um teto de itens visíveis na ficha (`frontend-reviewer`)
- O desempate por id ordenando os ids; a fronteira `aplicada_em = decidido_em`; a ordem dos pontos em `/evolucao` (`test-engineer`)

## Rodada 2 — 04/12/2026

**Veredito: REPROVADA**

| Revisor | Veredito | Bloqueantes |
|---|---|---|
| `test-engineer` | REPROVADO | 5 |
| `privacy-guardian` | APROVADO | 0 |
| `conformidade-reviewer` | REPROVADO | 1 |

### Correções exigidas na Tech Spec
- §5.3, §4 e §7b: a entrega é tentativa com `enviada_em` ou qualquer tentativa em aplicação encerrada, como `envioDaTentativa`, sem depender de lote. Com `correcao_de_objetiva` suspensa o encerramento não cria lote, e o aluno no tempo viraria "Não enviou" enquanto a tela dele diz "enviada" (`conformidade-reviewer`)
- §4: `enviadaEm` nula no encerramento e no papel (`test-engineer`, `conformidade-reviewer`)
- §4: em que rota vale cada teto e sai `truncada`; cenários dos tetos de 200 alunos e 60 habilidades (`test-engineer`)
- §5.6: o `alunosCorrigidos` da habilidade conta só os alunos dos pontos que entram na soma, com cenário (`test-engineer`; recomendação do `privacy-guardian`)
- `cenarios.md` RF5: a mutação do fato (c), com uma tentativa enviada na outra disciplina (`test-engineer`)
- `cenarios.md` §4: "Ficha, carregando" de volta; a troca de escola (D87) com teste e mutação (`test-engineer`)

### Recomendações
- "Nenhuma contestação"; o desativado fora de `/evolucao`; as nove células da matriz; a mutação do e2e de 44 px; o vínculo `encerrado` com outro `pendente` (`test-engineer`): entraram
- O piso vale por leitura, e não resiste a comparar leituras de dias diferentes: vai à etapa 6 da AIA (`privacy-guardian`)

## Rodada 3 — 04/12/2026

**Veredito: REPROVADA**

| Revisor | Veredito | Bloqueantes |
|---|---|---|
| `test-engineer` | REPROVADO | 2 |
| `conformidade-reviewer` | APROVADO | 0 |

### Correções exigidas na Tech Spec
- §5.6: de quais pontos sai o `alunosAbaixoDaMetade` da habilidade, com os dois casos que separam as leituras (`test-engineer`). Decidido: sobre todos os pontos, os mesmos alunos de `/atencao`
- `cenarios.md` RF1: o papel com `enviadaEm: null` na ficha, com a mutação "devolver o `enviada_em` do banco" (`test-engineer`)

### Recomendações (entraram)
- Os tetos cortados na saída, depois dos motivos; quais itens ficam (as 200 atividades mais recentes, as 60 habilidades por código) (`test-engineer`)
- A entrega inclui a tentativa de limite vencido em aplicação aberta, como `envioDaTentativa`; não reaproveitar `quemEnviou`; `enviou` também na aplicação aberta já enviada (`test-engineer`, `conformidade-reviewer`)
- "Quem começou a prova"; o precedente `atividade.int.test.ts:531` (`conformidade-reviewer`)

## Rodada 4 — 04/12/2026

**Veredito: REPROVADA**

| Revisor | Veredito | Bloqueantes |
|---|---|---|
| `test-engineer` | REPROVADO | 2 |

### Correções exigidas na Tech Spec
- §5.3: o limite vencido "como `envioDaTentativa`" é o limite efetivo (extensões e queda), e o cenário só olhava o base (`test-engineer`). **Decidido:** a entrega na aplicação aberta é só a de `enviada_em`; o limite vencido entra quando `encerrar-provas-vencidas` grava o envio (cerca de 1 min), janela declarada. Sai a cláusula, e com ela a leitura das extensões e das quedas. Chama-se o `conformidade-reviewer` de novo, porque a regra da entrega mudou
- `cenarios.md`: os tetos de `/evolucao` e da ficha dizem quais itens ficam, com a semente que derruba "cortar as mais antigas" e "cortar antes de somar ou dos motivos" (`test-engineer`)

### Recomendações (entraram)
- O caso do "triângulo"; os estados carregando e vazio da evolução em Hoje (`test-engineer`)

## Rodada 5 — 04/12/2026

**Veredito: REPROVADA**

| Revisor | Veredito | Bloqueantes |
|---|---|---|
| `test-engineer` | REPROVADO | 2 |
| `conformidade-reviewer` | REPROVADO | 1 |

### Correções exigidas na Tech Spec
- §5.3: a janela "cerca de 1 min" é falsa. A rotina só grava o envio da vencida ao encerrar a aplicação inteira, no fim efetivo, e sem `fecha_em` nunca. Por dias, a tela do aluno diria "enviada" e o acompanhamento "Tempo esgotado", e "Precisam de atenção" diria "Não enviou" (`conformidade-reviewer`, `test-engineer`). **Decidido:** volta o limite efetivo, pela mesma `limiteDaTentativa`, com extensões, indisponibilidades e pulso lidos no fato (c); `envioDaTentativa` passa a `packages/core`, uma função para o aluno e para a ficha; na ficha, `enviou` com `enviadaEm` = o limite
- `cenarios.md` RF1: quatro casos na segunda chamada aberta (limite base vencido; extensão do aluno; extensão da turma; indisponibilidade), cada um com a mutação (`conformidade-reviewer`, `test-engineer` da rodada 4)
- `cenarios.md` RF2 e RF3, tetos: a semente que existe (202 atividades, uma habilidade com 201; o `nao_enviou` e o `abaixo_da_metade` em atividades diferentes; o ponto mais antigo com 3 ou mais), a mutação "ficar com as mais antigas", "habilidades por id" também na ficha (`test-engineer`)

### Recomendações (entraram)
- §7b: "quem começou a prova" vale na encerrada; `truncada` também no corte das 61 habilidades; os códigos semeados fora da ordem; as contestações decididas mais recentes entre as 700 (`test-engineer`, `conformidade-reviewer`)

## Rodada 6 — 04/12/2026

**Veredito: REPROVADA**

| Revisor | Veredito | Bloqueantes |
|---|---|---|
| `test-engineer` | REPROVADO | 3 |
| `conformidade-reviewer` | APROVADO | 0 |

### Correções exigidas na Tech Spec
- `cenarios.md` RF1: o limite vencido com uma extensão já vencida (base há 20 min, extensão de 10), para "`enviadaEm` = `limite_base_em`" morrer (`test-engineer`, `conformidade-reviewer`)
- `cenarios.md` RF1: `pulsoFresco` nos precedentes e em toda leitura com limite; a linha do pulso parado, com a mutação "passar `pulso: null`" (`test-engineer`, `conformidade-reviewer`)
- §4: quando a entrega é `aberta`: sem entrega e a atividade ainda não devida (§5.3); com a segunda chamada aberta, `nao_enviou`, também para o não convocado; mutação nas linhas da extensão e da borda 1 (`test-engineer`)

### Recomendações (entraram)
- §7b: a entrega com a suspensão diz os dois casos; "tempo de uso" em vez de "tempo" (`conformidade-reviewer`, `test-engineer`)
- O teto da ficha com a correção aprovada nas 201 e `atividades` = 201; indisponibilidade e pulso globais, semeados e apagados no teste; guarda de que `minha-atividade.service.ts` importa `envioDaTentativa` do core (`test-engineer`)

## Rodada 7 — 04/12/2026

**Veredito: REPROVADA**

| Revisor | Veredito | Bloqueantes |
|---|---|---|
| `test-engineer` | REPROVADO | 1 |

### Correções exigidas na Tech Spec
- `cenarios.md` RF1, indisponibilidade e pulso parado: os números, sem extensão herdada do "Idem" e com a queda começando antes do limite base (base vencido há 5 min; indisponibilidade de 10 min; `ultimo_em` há 10 min), para "não ler as indisponibilidades" e "passar `pulso: null`" morrerem (`test-engineer`)

### Recomendações (entraram)
- O par oposto do pulso (parado há 2 min, base vencido há 5: `enviou`); a célula duplicada da linha da extensão; `pulsoFresco` na `:110`; a tentativa preparada antes de envelhecer o pulso, e o pulso devolvido no fim (`test-engineer`)

## Rodada 8 — 04/12/2026

**Veredito: REPROVADA**

| Revisor | Veredito | Bloqueantes |
|---|---|---|
| `test-engineer` | REPROVADO | 1 |

### Correções exigidas na Tech Spec
- `cenarios.md` RF1, o par oposto do pulso: "sem extensão", e a mutação trocada por uma que o cenário derruba ("com o pulso velho, dar a prova como no tempo"); a lacuna depois do limite nunca o leva além de agora (`test-engineer`)

### Recomendações (entraram)
- `iniciada_em` há 20 min nas linhas da indisponibilidade e do pulso; "pulso fresco" na própria linha da indisponibilidade (`test-engineer`)

## Rodada 9 — 04/12/2026

**Veredito: APROVADA**

| Revisor | Veredito | Bloqueantes |
|---|---|---|
| `test-engineer` | APROVADO | 0 |

Os outros quatro aprovaram na última rodada que fizeram: `tenancy-guardian` e `frontend-reviewer` na 1, `privacy-guardian` na 2,
`conformidade-reviewer` na 6. Nenhuma correção mudou o desenho nem um critério de aceite do PRD.

### Recomendações (para o `criar-tasks`)
- `cenarios.md` RF1, o par oposto do pulso: conferir as duas pontas (sem `nao_enviou` na lista; na ficha, `enviadaEm` = o limite base) e devolver o pulso ao fim do teste (`test-engineer`)
- O piso vale por leitura, e não resiste a comparar leituras de dias diferentes: etapa 6 da AIA (`privacy-guardian`)
- A etapa 6 da AIA descreve a entrega com a correção suspensa nos dois casos (encerrada; aberta com o limite efetivo vencido) (`conformidade-reviewer`)

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-04 13:12:27 | 2026-12-04 13:12:57 | `frontend-reviewer` | 1 | APROVADO | a517e120d05d81900 |
| 2026-12-04 13:12:20 | 2026-12-04 13:13:20 | `tenancy-guardian` | 1 | APROVADO | a8f2823901d69bbff |
| 2026-12-04 13:12:22 | 2026-12-04 13:14:13 | `privacy-guardian` | 1 | REPROVADO | ad762ca6aa6a77895 |
| 2026-12-04 13:12:24 | 2026-12-04 13:15:09 | `conformidade-reviewer` | 1 | REPROVADO | a2ba4b5a1c06c122c |
| 2026-12-04 13:12:17 | 2026-12-04 13:15:17 | `test-engineer` | 1 | REPROVADO | a4488b5370368d5af |
| 2026-12-04 13:17:30 | 2026-12-04 13:18:27 | `privacy-guardian` | 2 | APROVADO | af29d0c183c04349f |
| 2026-12-04 13:17:34 | 2026-12-04 13:19:20 | `conformidade-reviewer` | 2 | REPROVADO | a5317159f86850051 |
| 2026-12-04 13:17:39 | 2026-12-04 13:20:01 | `test-engineer` | 2 | REPROVADO | a8f76a53acbc993ad |
| 2026-12-04 13:21:12 | 2026-12-04 13:22:16 | `conformidade-reviewer` | 3 | APROVADO | a5c6dbbd9c113b676 |
| 2026-12-04 13:21:16 | 2026-12-04 13:23:32 | `test-engineer` | 3 | REPROVADO | a2b4f01bc47ec85ce |
| 2026-12-04 13:24:17 | 2026-12-04 13:26:15 | `test-engineer` | 4 | REPROVADO | a6607ea3873ace76b |
| 2026-12-04 13:27:04 | 2026-12-04 13:28:35 | `conformidade-reviewer` | 4 | REPROVADO | ab71c57a1a09f8040 |
| 2026-12-04 13:27:00 | 2026-12-04 13:29:40 | `test-engineer` | 5 | REPROVADO | ac747cb46350753b7 |
| 2026-12-04 13:30:49 | 2026-12-04 13:31:44 | `conformidade-reviewer` | 5 | APROVADO | ad1f7204c8faa373d |
| 2026-12-04 13:30:44 | 2026-12-04 13:32:41 | `test-engineer` | 6 | REPROVADO | ada8b8769440c468e |
| 2026-12-04 13:33:37 | 2026-12-04 13:35:23 | `test-engineer` | 7 | REPROVADO | a15a5a3118ecfced8 |
| 2026-12-04 13:35:41 | 2026-12-04 13:37:44 | `test-engineer` | 8 | REPROVADO | a875594098ba7c534 |
| 2026-12-04 13:38:00 | 2026-12-04 13:39:12 | `test-engineer` | 9 | APROVADO | aed50beb15628c5c4 |
| 2026-12-04 13:49:12 | 2026-12-04 13:53:24 | `test-engineer` | 10 | REPROVADO | a121b9f93d4173aee |
