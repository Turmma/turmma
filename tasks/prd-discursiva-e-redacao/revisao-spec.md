# Revisão de spec — discursiva-e-redacao

**Subagentes obrigatórios:** `test-engineer`, `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`, `infra-guardian`, `frontend-reviewer`, `pedagogia-reviewer`

## Rodada 1 — 05/12/2026

**Veredito: REPROVADA**

| Revisor | Veredito | Bloqueantes |
|---|---|---|
| `test-engineer` | REPROVADO | 16 |
| `tenancy-guardian` | REPROVADO | 1 |
| `privacy-guardian` | REPROVADO | 2 |
| `conformidade-reviewer` | REPROVADO | 2 |
| `infra-guardian` | REPROVADO | 4 |
| `frontend-reviewer` | AJUSTES NECESSÁRIOS | 2 |
| `pedagogia-reviewer` | APROVADO | 0 |

### Correções exigidas na Tech Spec
- §3: FK de `correcao_discursiva.validacao_id` composta pela escola e pela aplicação, com o índice único novo em `validacao_do_lote` (tenancy)
- §7b: a guarda com a lista inteira de permitidos e de proibidos, pegando também o nome da tabela em SQL e o import de `atividade/discursiva/` (privacy; conformidade e tenancy recomendam)
- §7: o texto não confirmado no `sessionStorage` revê a linha 77 do `docs/lgpd.md` e o cabeçalho do espelho, com teto, e apaga no outro dono, no "Sair" e na suspensão (privacy)
- §5 e §9: a atividade só discursiva não mostra "0 de 0" nem a assinatura da correção por IA em nenhuma tela, e sai do histórico do destaque e da memória; a parte discursiva leva só a assinatura do professor (conformidade)
- §4: ler e corrigir os textos só com a aplicação encerrada; o acompanhamento ao vivo segue só com a situação (conformidade)
- §7c: carga na escala da manhã (2.100 alunos), com a queda de 90 s e os critérios do `prova-online.js`; a rota nova no alerta de prova lenta e no runbook (infra)
- §5.7: reabrir com lote pendente prende a versão a ele, sem lote novo (infra; test-engineer)
- §4: `posicao` troca por identificador opaco e estável; o número fica só na tela (infra)
- §9: o diálogo de aprovar mostra o que vai para `apresentado.discursivas`, e "Corrigir de novo" tem confirmação; a tela de correção cabe a 1366 × 768 (R10), com o miolo rolando por dentro (frontend)
- §5: segunda chamada herda `mostrar_rubrica` e `correcao_cega`; a adaptação copia relendo com a trava do artefato; o lote rejeitado não leva as correções discursivas; `ATIVIDADE_ENCERRADA` e a corrida com o encerramento; o artefato à mão sem entrega (test-engineer)
- `cenarios.md`: escola sem ano em curso, vínculo encerrado com outro aberto e outra disciplina, papéis do PRD §4, discursiva sem linha, bordas do PRD §7, gabarito corrigido em atividade mista, reabrir dois alunos e rejeitar, a corrida das duas correções com ordem forçada, edição × adaptação, os padrões ligados, a cega em todas as respostas, `numero` fora do intervalo, o total de 20 na rota, "volta de onde parou" (test-engineer)

### Recomendações
- `cega` gravado por correção como `correcaoCega` e não revelada; texto do resultado em branco; destino da habilidade; ordem dos níveis; aviso de devolutiva vazia (pedagogia)
- Migration sem default volátil e com `NOT VALID`; a volta com runbook expira antes da primeira escola real (`TODO.md`); consulta agregada das pendentes; teto do `GET …/respostas`; PDF medido no máximo (infra)
- Arquivo do titular com as versões aprovadas e a pendente sem conteúdo; `corrigida_por` na ligação do professor; a sentinela nos caminhos recusados; rotas novas na `matriz.test.ts` (privacy)
- O artefato à mão sem `AgentSignature`; textos da AIA da correção (N5) e do `fazSozinha` (conformidade)
- Estados e textos de erro da tela de correção; alvos de toque e anúncios no `docs/interface.md` (frontend)

## Rodada 2 — 05/12/2026

**Veredito: REPROVADA** · Tech Spec com teto de 2.600 palavras (Joaquim, 05/12/2026)

| Revisor | Veredito | Bloqueantes |
|---|---|---|
| `test-engineer` | REPROVADO | 7 |
| `infra-guardian` | REPROVADO | 2 |
| `frontend-reviewer` | AJUSTES NECESSÁRIOS | 2 |
| `tenancy-guardian` | APROVADO | 0 |
| `privacy-guardian` | APROVADO | 0 |
| `conformidade-reviewer` | APROVADO | 0 |

### Correções exigidas na Tech Spec
- §5: rejeitar o lote substituto deixava a versão reaberta pendente para sempre, ou publicada pelo lote seguinte sem decisão; a saída fica escrita, sob a trava da aplicação (test-engineer, infra)
- §5: o modo de cada trava: o texto ordena na tentativa (`for update`); corrigir e reabrir travam a aplicação `for update`; a aprovação, `for key share` e o lote (test-engineer; infra recomenda)
- §5.3: a cadência grava também durante a digitação contínua, aperta na janela final e no `pagehide`, e diz quanto texto pode estar fora do servidor; teste com relógio falso; o k6 com o último minuto (infra, test-engineer)
- `cenarios.md`: mutação em cada linha nova; a memória do Tutor sem o lote de total 0; a sessão vencida do mesmo aluno mantém o texto; o diálogo de aprovar e a confirmação de "Corrigir de novo" com mutação; a medida de 1366 × 768 e 360 px em e2e (test-engineer, frontend)

### Recomendações
- O teste `mvp-tables.int.test.ts` aceita a `devolutiva` só em `correcao_discursiva`, pelo nome; o lote de total 0 fora do "gerado por IA" da governança; o texto do `fazSozinha`; o artefato à mão sem selo nem aviso de IA no PDF (conformidade)
- A guarda pega o import pelo barril `@educa/core`; o arquivo do professor leva só o ato; o espelho apaga na recusa definitiva; `corrigida_por` sem FK na linha do `docs/lgpd.md` (privacy)
- `semente_da_cega` garantida por check; `ref` malformado dá o mesmo 404 (tenancy, infra)
- O alerta por `http_route`; critério para o WAL e o autovacuum; teto do corpo do `GET …/respostas`; o corte do histórico na recorreção; duas abas relendo o texto (infra)
- Papéis nas rotas de criação; o recurso na `matriz.test.ts`; colega da mesma turma; contagens do `apresentado` no gabarito corrigido; o índice parcial direto no banco (test-engineer)
- Estado de erro de Aprovar; alvo de 44 px no cenário; D87 na Corrigir (frontend)

## Rodada 3 — 05/12/2026

**Veredito: REPROVADA**

| Revisor | Veredito | Bloqueantes |
|---|---|---|
| `test-engineer` | REPROVADO | 4 |
| `infra-guardian` | REPROVADO | 1 |
| `frontend-reviewer` | APROVADO | 0 |

### Correções exigidas na Tech Spec
- §3 e §7c: a `semente_da_cega` com check e sem default quebrava o aplicar do código anterior (deploy e volta); ganha default num comando à parte, sem reescrever a tabela, com cenário do insert antigo (infra)
- §5.6 e §2: a ordem da rejeição (aplicação, lote, apagar com auditoria, decidir), onde mora a deleção, `entrega/` nos módulos; cenário aprovar × rejeitar o substituto nas duas ordens (test-engineer)
- §5.5 e §5.7: depois da aprovação, gravar numa resposta sem pendente (também a em branco sem correção) só por `reabrir`; sem ele, `CONFLITO` (test-engineer)
- `cenarios.md`: a janela final pelo relógio do servidor com o do cliente desviado; mutação nas linhas que ficaram sem (erro ao aprovar, arquivo do titular, expurgo, log) (test-engineer)

### Recomendações
- "Corrigir de novo" já nomeia a recorreção da objetiva; a reabertura da discursiva vira "Rever correção" (test-engineer)
- A última gravação ancorada no limite do servidor; critério para WAL, autovacuum e multixact; teto do corpo do `GET …/respostas`; alerta por `http_route` (infra)
- Medida de 360 px também em Aprovar, Aluno e Resultado; foco e teclado na confirmação (frontend)
- Estado final na "Rejeição × reabertura"; a cadência do espelho com relógio falso; o limite por escola na conta (test-engineer)

## Rodada 4 — 05/12/2026

**Veredito: REPROVADA**

| Revisor | Veredito | Bloqueantes |
|---|---|---|
| `test-engineer` | REPROVADO | 1 |
| `infra-guardian` | REPROVADO | 1 |

### Correções exigidas na Tech Spec
- §3 e §7c: as aplicações anteriores à `0075` ficavam com a semente nula, e o check `NOT VALID` recusaria o `encerrar` e o `saveJanela` delas; a migration preenche as antigas e só depois valida, com cenário (infra)
- §3: o gatilho de imutável da aprovada diz como deixa passar a cascata do expurgo e da eliminação; cenários com versão aprovada e substituída no expurgo, e as mutações dos dois lados (test-engineer)

### Recomendações
- Onde a aprovação para no "Aprovar × rejeitar o substituto" (depois do `lockLote`), com o 40P01 como vermelho do mutante; a guarda casa o nome da tabela em SQL, não o nome da ação de auditoria (test-engineer)
- Os números do limite por escola na §7c; critério para WAL, autovacuum e multixact (infra)

## Rodada 5 — 05/12/2026

**Veredito: APROVADA**

| Revisor | Veredito | Bloqueantes |
|---|---|---|
| `test-engineer` | APROVADO | 0 |
| `infra-guardian` | APROVADO | 0 |

Os demais aprovaram antes: `pedagogia-reviewer` (rodada 1), `tenancy-guardian`, `privacy-guardian` e `conformidade-reviewer`
(rodada 2), `frontend-reviewer` (rodada 3). Tamanho: PRD 1.676 palavras · Tech Spec 2.598 (teto de 2.600, Joaquim).

### Recomendações (entram nas tarefas, pelo `criar-tasks`)
- A guarda com um caso do nome da ação de auditoria (`'correcao_discursiva.reaberta'`) fora dos permitidos passando, e `from correcao_discursiva` no mesmo arquivo falhando; mutação: casar qualquer ocorrência (test-engineer)
- O expurgo com outra tentativa do mesmo aluno, em outro ano, que fica; os testes da migration em `packages/core/src/db/migracao-f6c.int.test.ts`, com `migracao-f4b.int.test.ts` de precedente; o comentário da `0075` sobre o gatilho que deixa a cascata passar e o `VALIDATE` sob a trava (test-engineer, infra)
- Da rodada 4 em diante, abertas: os números do limite por escola na §7c; o critério que reprova WAL, autovacuum e multixact no cenário de carga; o teto do corpo do `GET …/respostas`; o alerta por `http_route` (infra)
- As recomendações das rodadas 1 a 4 que não viraram correção (acima), nas tarefas que tocam o arquivo

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-05 16:16:13 | 2026-12-05 16:17:01 | `frontend-reviewer` | 1 | AJUSTES NECESSÁRIOS | a71cc8bf0ba372f81 |
| 2026-12-05 16:16:16 | 2026-12-05 16:17:14 | `pedagogia-reviewer` | 1 | APROVADO | a5901729dd2fd5e3d |
| 2026-12-05 16:15:59 | 2026-12-05 16:18:45 | `tenancy-guardian` | 1 | REPROVADO | ae1ecb1fb36c4b5a6 |
| 2026-12-05 16:16:02 | 2026-12-05 16:19:55 | `privacy-guardian` | 1 | REPROVADO | a1ec5e7765d7382a3 |
| 2026-12-05 16:15:56 | 2026-12-05 16:20:29 | `test-engineer` | 1 | REPROVADO | a858ee969bb7a4ab2 |
| 2026-12-05 16:16:09 | 2026-12-05 16:20:31 | `infra-guardian` | 1 | REPROVADO | a9bcfc566f43ac19e |
| 2026-12-05 16:16:06 | 2026-12-05 16:21:44 | `conformidade-reviewer` | 1 | REPROVADO | a406415e530382ed1 |
| 2026-12-05 17:40:28 | 2026-12-05 17:40:50 | `frontend-reviewer` | 2 | AJUSTES NECESSÁRIOS | a59a6a4888a2ac132 |
| 2026-12-05 17:40:07 | 2026-12-05 17:41:01 | `tenancy-guardian` | 2 | APROVADO | af5881e9c0999a989 |
| 2026-12-05 17:40:13 | 2026-12-05 17:42:27 | `privacy-guardian` | 2 | APROVADO | a4a3088925b3b0bae |
| 2026-12-05 17:40:18 | 2026-12-05 17:42:54 | `conformidade-reviewer` | 2 | APROVADO | ab3bc8b6a93462be0 |
| 2026-12-05 17:40:03 | 2026-12-05 17:43:37 | `test-engineer` | 2 | REPROVADO | a20aeadccd779a1a6 |
| 2026-12-05 17:40:23 | 2026-12-05 17:44:55 | `infra-guardian` | 2 | REPROVADO | a177982dbccc219b7 |
| 2026-12-05 17:47:23 | 2026-12-05 17:47:39 | `frontend-reviewer` | 3 | APROVADO | a01633337679f500d |
| 2026-12-05 17:47:17 | 2026-12-05 17:49:10 | `infra-guardian` | 3 | REPROVADO | ad7995a4899dc85ad |
| 2026-12-05 17:47:10 | 2026-12-05 17:50:37 | `test-engineer` | 3 | REPROVADO | a8d37ed30d134b171 |
| 2026-12-05 17:51:54 | 2026-12-05 17:53:10 | `infra-guardian` | 4 | REPROVADO | a440f3280e9d1bef4 |
| 2026-12-05 17:51:49 | 2026-12-05 17:54:06 | `test-engineer` | 4 | REPROVADO | aa9ce68d8e4d4bdef |
| 2026-12-05 17:54:54 | 2026-12-05 17:55:58 | `infra-guardian` | 5 | APROVADO | aaf101355e5212a88 |
| 2026-12-05 17:54:49 | 2026-12-05 17:56:56 | `test-engineer` | 5 | APROVADO | a74fdbc55d4768205 |
