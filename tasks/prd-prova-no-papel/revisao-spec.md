# Revisão de spec — prova-no-papel

**Subagentes obrigatórios:** `test-engineer`, `revisor-geral`, `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`, `infra-guardian`, `frontend-reviewer`

## Rodada 1 — 29/11/2026

**Veredito: REPROVADA**

| Revisor | Veredito | Bloqueantes |
|---|---|---|
| `test-engineer` | REPROVADO | 22 (cenários faltando: ano sem curso, vínculo encerrado, `alunoId`, depois de encerrar, feriado, Tutor, suspensa, homônimos, aluno que entrou depois, meia bolinha, conjunto real, código reproduzível, alternativas embaralhadas, versão no 409, autor, checks por camada, corridas, relógio do RF13, RF14, telas, arquivo do titular) |
| `revisor-geral` | REPROVADO | 5 (aluno vê a leitura antes da aprovação; branco conferido e anulada sem desenho; aluno que entrou depois; limite do PDF inexistente; valor de `modo`) |
| `tenancy-guardian` | REPROVADO | 2 (`alunoId` sem autorização por objeto; mutação que não derruba) |
| `privacy-guardian` | REPROVADO | 3 (`alunoId`; trava e auditoria do lançamento e do desfazer; foto da galeria fica no aparelho) |
| `conformidade-reviewer` | REPROVADO | 1 (`registrada_por` sem garantia estrutural) |
| `infra-guardian` | REPROVADO | 5 (PDF no event loop sem limite; travas do manual e do desfazer; volta do código; o medidor da prova vencida; Tutor) |
| `frontend-reviewer` | AJUSTES NECESSÁRIOS | 5 (RF14 sem fonte; ações sem confirmação; estados e erros; leitor fora da thread principal; acessibilidade e celular) |

### Correções exigidas na Tech Spec
- §3: `modo` com os valores do modelo (`online_objetiva`, `papel_foto`); marca com origem para letra, branco e anulada; `registrada_por` amarrado à origem por check; tentativa do papel sem `limite_base_em`; gatilho contra tentativa do papel sem `envio = 'papel'`; só artefato objetivo; versões > 1 exigem embaralhar (revisor-geral, conformidade, infra, test-engineer)
- §4 e §6: `alunoId` resolvido na turma da aplicação; aluno sem folha e a versão dele; 409 na posição do caderno; rotas do aluno mudas até a aprovação (tenancy, privacy, revisor-geral, test-engineer)
- §5 e §7c: uma ordem de travas para toda escrita; manual e desfazer até encerrar e auditados por cima de leitura; feriado; PDF com limite em Redis, cedendo o event loop; volta do código; as três consultas das vencidas; Tutor (infra, privacy, test-engineer)
- §9: estados e textos de todas as telas, confirmações, leitor em worker, acessibilidade, 360 px, aviso das fotos da galeria (frontend, privacy)
- `cenarios.md`: os casos e as mutações pedidos (test-engineer, tenancy, conformidade, infra)

### Recomendações
- Glossário com caderno, versão da prova, conferência e anulada; EXIF das fotos reais; rodapé de IA no caderno; métricas só com `escola_id`; `VALIDATE` sob trava; segunda chamada com `envio = 'papel'`

## Rodada 2 — 29/11/2026

**Veredito: REPROVADA** (três aprovados; nenhuma correção muda o desenho nem critério do PRD)

| Revisor | Veredito | Bloqueantes |
|---|---|---|
| `frontend-reviewer` | APROVADO | — |
| `tenancy-guardian` | APROVADO | — |
| `conformidade-reviewer` | APROVADO | — |
| `privacy-guardian` | REPROVADO | 2 (segunda chamada: `alunoId` fora dos convocados; aviso da galeria sem teste) |
| `infra-guardian` | REPROVADO | 3 (PDF sem teto por instância; primeira folha em paralelo; volta do código encerra a prova no papel) |
| `revisor-geral` | REPROVADO | 2 (`situacao` da lista revela a leitura; anulada no resultado do aluno e nos destaques) |
| `test-engineer` | REPROVADO | 7 (contrato sem versão nas rotas do professor; gatilho de `registrada_por`; reimpressão em paralelo; transferido; só convocados na segunda chamada; manual sem folha; vaga do PDF solta) |

### Correções feitas
- §3: gatilho do encerramento no papel com `set_config` (volta do código); check `limite_base_em` nulo no papel; gatilho da tentativa também no `UPDATE OF envio`; resposta do papel exige origem; anulada só conferida ou manual; `alternativa` perde o not null
- §4 e §6: o `alunoId` (rota ou query) vale pela folha ativa nesta aplicação (o transferido continua); a primeira folha só para aluno da turma e, na segunda chamada, convocado; PDF só de folhas ativas; `meu-diagnostico` com `anulada`
- §5.2: primeira folha com `ON CONFLICT DO NOTHING`; §7b: `situacao` pelo estado da aplicação, `prova` muda também depois, anulada respondida e errada, fora de "mesma alternativa"
- §7c: vagas `SET NX PX` soltas no `finally`, dois PDFs por instância; `encerrarPeloLimite` `nao_aplicavel`; o job do PDF reabre a §7 e o mapa
- `cenarios.md`: os casos e as mutações pedidos (§1, §2, §3, §4, §6, §7 novo); AIA N20 e 1.10 (o teste do aviso; o que a marca "conferida" prova)

## Rodada 3 — 29/11/2026

**Veredito: REPROVADA** (só os quatro que reprovaram na 2; nenhuma correção muda o desenho nem critério do PRD)

| Revisor | Veredito | Bloqueantes |
|---|---|---|
| `privacy-guardian` | APROVADO | — |
| `revisor-geral` | REPROVADO | 1 (o aluno nunca via o resultado: `prova` mudo também depois da aprovação; a anulada na tela) |
| `infra-guardian` | REPROVADO | 2 (vaga da escola numa chave só; gatilhos novos no caminho da prova online sem k6) |
| `test-engineer` | REPROVADO | 3 (teto da escola sem teste possível; "mesmas marcas" contraditório; recuo sem teste) |

### Correções feitas
- §7b e §9: aprovado o lote, `prova` responde como a online corrigida, na ordem do caderno, sem `versao` nem origem; a tela mostra "Anulada (conta como erro)"; `respondidas` 0 antes; `anuladas` opcional no lote gravado
- §7c: PDF pelo `SchoolSemaphore` (`rl:pdf:e` 3, `rl:pdf:u` 1, token, seguro em memória), instância com teto configurável, recusa por motivo; k6 da prova online com a 0070; o que é esperado na volta do código
- §4 e §5.5: igualdade pelas marcas por posição (`conferida` não conta), sem mudar a origem; `ON CONFLICT` com alvo
- `cenarios.md`: os casos e as mutações pedidos (recuo, vagas, idempotência do manual, resultado do aluno, ceder o event loop, piso de 0,60, encerrar × leitura, textos do `429`)

## Rodada 4 — 29/11/2026

**Veredito: REPROVADA** (nenhuma correção muda o desenho nem critério do PRD)

| Revisor | Veredito | Bloqueantes |
|---|---|---|
| `revisor-geral` | REPROVADO | 1 (`prova` aprovado com linha de `alternativa` nula quebra o contrato) |
| `infra-guardian` | REPROVADO | 1 (vaga tomada não devolvida quando um limite seguinte recusa) |
| `test-engineer` | REPROVADO | 1 (o mesmo do `infra-guardian`) |

### Correções feitas
- §7c: ordem dos limites do PDF (instância, usuário, escola), devolução das vagas já tomadas na recusa, chave `rl:pdf:u:{usuarioId}`, base do k6 na `develop` sem a 0070
- §7b: as rotas de escrita e o `tempo` mudas sempre; `prova` aprovado leva em `respostas` só as linhas com letra; branco e anulada pelo `meu-diagnostico`; "Prova no papel · dia" no lugar de "Você respondeu" e "Enviada em"
- §5: recuo com ±20%
- `cenarios.md`: casos das vagas devolvidas, do `prova` com branco e anulada, da lista depois da aprovação, de `substituir` com as mesmas marcas, e mutações nas linhas que tinham "—"

## Rodada 5 — 29/11/2026

**Veredito: REPROVADA** (nenhuma correção muda o desenho nem critério do PRD)

| Revisor | Veredito | Bloqueantes |
|---|---|---|
| `revisor-geral` | REPROVADO | 1 (o contrato do aluno não diz o modo nem o dia; `AntesDeComecar` mostraria "Começar"; `tempo.envio` do papel) |
| `infra-guardian` | REPROVADO | 1 (a vaga da instância devolvida sem teste) |
| `test-engineer` | REPROVADO | 1 (o mesmo, nos três pontos de devolução e no `finally`) |

### Correções feitas
- §4: `GET prova` do aluno com `modo` nos dois ramos, `janela` no `comecou: true`, `tempo.envio` `papel` em `ENVIOS_DA_TENTATIVA`; rota do `meu-diagnostico` corrigida
- §9: `ProvaNoPapel` no lugar de `AntesDeComecar` no papel
- §7c: o mesmo `finally` solta as três vagas
- `cenarios.md`: casos da vaga da instância (recusa do usuário, recusa da escola, `finally` com teto 1), tela e contrato do aluno no papel

## Rodada 6 — 29/11/2026

**Veredito: REPROVADA** (nenhuma correção muda o desenho nem critério do PRD)

| Revisor | Veredito | Bloqueantes |
|---|---|---|
| `infra-guardian` | APROVADO | — |
| `revisor-geral` | REPROVADO | 1 (`provaQueryOptions` chama `comecar` antes de ler; o aluno do papel nunca veria o resultado) |
| `test-engineer` | REPROVADO | 1 (a vaga da escola no `finally` do caminho que falha) |

### Correções feitas
- §9: a tela do resultado recebe a prova que a porta já leu; `provaQueryOptions` só chama `comecar` na online com `comecou: false`
- §3: tentativa do papel iniciada e enviada na leitura, com o check do envio trocado
- `cenarios.md`: o `finally` com teto da escola em 1, mutação com as duas chaves; tela sem `POST comecar`; "Enviada em" fora no papel

## Rodada 7 — 29/11/2026

**Veredito: APROVADA**

| Revisor | Veredito | Bloqueantes |
|---|---|---|
| `revisor-geral` | APROVADO | — |
| `test-engineer` | APROVADO | — |

Os outros cinco aprovaram nas rodadas 2, 3 e 6, e o que mudou depois não toca o que eles auditaram. Recomendações aplicadas ao
`cenarios.md`: rota de foco no papel, lançamento à mão cria a tentativa do papel, a online não começada continua chamando
`comecar`, o check do envio exige `enviada_em` e `iniciada_em` no papel.

### Resumo das correções (rodadas 1 a 7)
Nenhuma mudou o desenho decidido pelo Joaquim nem um critério de aceite do PRD. A Tech Spec ganhou: `modo` com os valores do
modelo; marcas com origem e autor garantidos no banco; o `alunoId` pela folha ativa (o transferido continua; na segunda
chamada, só convocados); rotas do aluno mudas até a aprovação, com `ProvaNoPapel` e o resultado sem `comecar`; uma ordem de
travas; PDF pelo `SchoolSemaphore`, com teto por instância e devolução das vagas; gatilhos contra a volta do código; k6 da
prova online com a 0070; leitor em Web Worker; estados, textos e acessibilidade das telas.

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-11-29 02:11:22 | 2026-11-29 02:12:10 | `frontend-reviewer` | 1 | AJUSTES NECESSÁRIOS | ab35cfa053db35caf |
| 2026-11-29 02:11:12 | 2026-11-29 02:12:42 | `tenancy-guardian` | 1 | REPROVADO | afd89c45582f71593 |
| 2026-11-29 02:11:17 | 2026-11-29 02:13:50 | `conformidade-reviewer` | 1 | REPROVADO | a760541bd046f65e3 |
| 2026-11-29 02:11:14 | 2026-11-29 02:13:54 | `privacy-guardian` | 1 | REPROVADO | a52b367eabc6a9724 |
| 2026-11-29 02:11:06 | 2026-11-29 02:14:51 | `test-engineer` | 1 | REPROVADO | abe3cf02af8e182f0 |
| 2026-11-29 02:11:19 | 2026-11-29 02:15:30 | `infra-guardian` | 1 | REPROVADO | a8dc229c9791e4616 |
| 2026-11-29 02:11:10 | 2026-11-29 02:17:17 | `revisor-geral` | 1 | REPROVADO | a09e81f5e43126899 |
| 2026-11-29 02:22:35 | 2026-11-29 02:22:56 | `frontend-reviewer` | 2 | APROVADO | abdbeb4e4a0e3afdb |
| 2026-11-29 02:22:24 | 2026-11-29 02:23:15 | `tenancy-guardian` | 2 | APROVADO | a62f4bf858a437f91 |
| 2026-11-29 02:22:30 | 2026-11-29 02:23:31 | `conformidade-reviewer` | 2 | APROVADO | a2bd9eb12b597831e |
| 2026-11-29 02:22:27 | 2026-11-29 02:24:18 | `privacy-guardian` | 2 | REPROVADO | aaa3bc768d5281f95 |
| 2026-11-29 02:22:33 | 2026-11-29 02:25:04 | `infra-guardian` | 2 | REPROVADO | ab5d674815e2e6e5a |
| 2026-11-29 02:22:21 | 2026-11-29 02:25:09 | `revisor-geral` | 2 | REPROVADO | aec32e38b51ed6944 |
| 2026-11-29 02:22:18 | 2026-11-29 02:26:26 | `test-engineer` | 2 | REPROVADO | ac61127b5f7c02eb8 |
| 2026-11-29 02:28:59 | 2026-11-29 02:29:37 | `privacy-guardian` | 3 | APROVADO | aa3773974317747ee |
| 2026-11-29 02:29:06 | 2026-11-29 02:31:11 | `revisor-geral` | 3 | REPROVADO | a8f17bda569f14d9f |
| 2026-11-29 02:29:03 | 2026-11-29 02:31:55 | `infra-guardian` | 3 | REPROVADO | a049f707a8486b670 |
| 2026-11-29 02:29:10 | 2026-11-29 02:31:59 | `test-engineer` | 3 | REPROVADO | a78014325bfceddf3 |
| 2026-11-29 02:33:54 | 2026-11-29 02:34:45 | `infra-guardian` | 4 | REPROVADO | a1c09595b2aae8590 |
| 2026-11-29 02:33:51 | 2026-11-29 02:35:39 | `revisor-geral` | 4 | REPROVADO | a814ed1d3ef4cdc4a |
| 2026-11-29 02:33:58 | 2026-11-29 02:36:03 | `test-engineer` | 4 | REPROVADO | a1fcc7e60aae3e78d |
| 2026-11-29 02:36:32 | 2026-11-29 02:37:50 | `infra-guardian` | 5 | REPROVADO | a5c8f65fe93854281 |
| 2026-11-29 02:36:36 | 2026-11-29 02:38:01 | `test-engineer` | 5 | REPROVADO | a331e730be21dfd10 |
| 2026-11-29 02:36:29 | 2026-11-29 02:38:56 | `revisor-geral` | 5 | REPROVADO | af6f79d47cf26c4b3 |
| 2026-11-29 02:39:37 | 2026-11-29 02:40:34 | `infra-guardian` | 6 | APROVADO | a6adb2f2e2830694a |
| 2026-11-29 02:39:40 | 2026-11-29 02:41:00 | `test-engineer` | 6 | REPROVADO | a016317df8184b763 |
| 2026-11-29 02:39:34 | 2026-11-29 02:41:43 | `revisor-geral` | 6 | REPROVADO | a84c2f0cdeb23f573 |
| 2026-11-29 02:42:14 | 2026-11-29 02:43:49 | `revisor-geral` | 7 | APROVADO | afead8948e24db0a9 |
| 2026-11-29 02:42:18 | 2026-11-29 02:44:10 | `test-engineer` | 7 | APROVADO | a2a7ea5915588ddca |
