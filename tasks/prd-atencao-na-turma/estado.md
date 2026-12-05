# Estado da execução — atencao-na-turma

## Agora
- **Espero:** a palavra do Joaquim para o pouso na `develop` (parada 6). Vigia desligada.
- **Devo ainda:** o pouso (passo 8: `git fetch`, árvores limpas, `npm audit`, `maestri floor land`, push e a esteira da `develop`); desfazer os andares L1, L2 e L3; depois, a próxima spec e a retro da F6e juntas (D86).
- **Base:** `spec/atencao-na-turma` no commit de fechamento

## Concluídas
- 11.0 (L1), encontro em 05/12 ~08:05, 1ª tentativa, 2 rodadas, commit `57b347a1`; spec em `af11089f`. Esteira verde em `df27453` (12.0). Trouxe três pontos de texto da aba Hoje ao `TODO.md`, dono Joaquim.
- 12.0 (L2), encontro em 05/12 ~07:55, 1ª tentativa, 1 rodada, commit `f85992f1`; spec em `df274539`. Trouxe três perguntas para o Joaquim (D69 contra a D88, contestação de "Não enviou", o 6.8 da AIA).
- correção `2026-12-05-limpeza-do-painel-fk-orcamento` (L3), encontro em 05/12 ~07:50, commit `a4413573`; causa: a `OrcamentoGauge` regravava `orcamento_ia_do_mes` de uma escola semeada no meio da limpeza do e2e (corrida da correção de 21/11). Spec em `65d138b9`. Esteira verde em `522cadf` (cobre a 10.0).
- 10.0 (L2), encontro em 05/12 ~06:18, 1ª tentativa, 2 rodadas, commit `1aae36e6`; spec em `99fb1349`. Divergência de desenho no meio (texto da origem da ficha, RF2), resolvida pelo `Arquiteto` como detalhe e levada no commit da tarefa.
- 7.0 (L1), encontro em 05/12 ~05:00, 1ª tentativa, 2 rodadas, commit `16ea4c61`; spec em `4006f70f`.
- correção `lista-da-virada-em-laco-aninhado` (L3), encontro em 05/12 ~04:50, 2 rodadas, commit `e94de774`; causa: `daVirada` em laços aninhados sem a escola na estatística (2.098 ms com 6.000 → 33 ms). Spec em `9f5a961b`. Esteira verde em `1eff62ea` (cobre a 6.0).
- correção `transferencia-501-estoura-prazo-na-esteira` (L2), encontro em 05/12 03:20, commit `c7b61923`; causa: leitura dos aprovados quadrática com a escola fora da estatística (1,3 s → 1,6 ms com 3.000); não provado por que no runner passou de 2 s. Spec em `1eff62ea`.
- 6.0 (L1), encontro em 05/12 03:15, 1ª tentativa, 2 rodadas, commit `3d86cbe6`; spec em `e9b3f870`. Esteira verde em `3df2b6b` (5.0).
- 5.0 (L1), encontro em 05/12, 1ª tentativa (test-engineer reprovou na 1ª rodada; correção de portão `bdecb2d2` no meio), commit `3c08abf2`; spec em `3df2b6b2`.
- 9.0 (L3), encontro em 05/12, 1ª tentativa, commit `0446603b`; spec em `cea41120`.
| Tarefa | Commit | Modelo | Rodadas | Observação |
|---|---|---|---|---|
| correção `2026-12-04-faltando-arrow-e-references` (M1 da retro da F6d), linha 1 | `6348977b` | Sonnet 5.5 | 2 | encontro em `585054f6` |
| tarefa 1.0, linha 1 | `11d80da9` | Sonnet 5.5 | 2 | encontro em `8bef9f2b`; esteira verde em `f4d4b94`. Sessão caiu às 14:30 com o disco USB (`/mnt/turmma`, sda→sdb às 15:12), retomada às 15:19 |
| tarefa 2.0, linha 1 | `564cb9b6` | Sonnet 5.5 | 2 | encontro em `1661db09`; esteira verde em `8bef9f2` |
| correção `2026-12-04-explain-com-volume-na-juncao` (M2), linha 2 | `93eb51e4` | Sonnet 5.5 | 2 | encontro em `40d713ba`; esteira verde em `1661db0` |
| tarefa 8.0, linha 3 | `4ac99a5b` | Sonnet 5.5 | 2 | encontro em `97a13d20` às 18:50, depois de 38 min na fila da trava de carga (a suíte de diagnóstico da L2); esteira rodando em `97a13d2` |
| tarefa 3.0, linha 1 | `fe2aa5ac` | Sonnet 5.5 | 2 | encontro em `8e4fe8a5` às 18:59; esteira coberta pela verde em `83d6df9` |
| correção `2026-12-04-pulso-parado-40-min-intermitente`, linha 2 | `b3ef819a` | Sonnet 5.5 | 2 | encontro em `83d6df90`; causa: a queda gravada pelo `pela borda` do rate-limit.int ficava no banco (só teste corrigido); esteira verde em `83d6df9` |
| tarefa 4.0, linha 1 | `09797f1d` | Sonnet 5.5 | 2 | encontro em `e3646b9d` às 19:53; esteira rodando em `e3646b9` |

## Esperando o Joaquim

### 05/12 ~09:40 — F6e, pouso
Decisão: pousar a F6e na `develop`?
Contexto: validada com as ressalvas aceitas por Joaquim em 05/12; esteira verde em `2ccb1ad` (depois só documento); censo sem caso da spec, 8 de fora (o `alocacao:85` a 91%) no `TODO.md`; nenhum commit `Fora do processo:`.
Opções: pousar | esperar
Recomendo: pousar.

### 05/12 08:55 — F6e, validação rodada 1: APROVADA COM RESSALVAS (respondida; aceite escrito na linha do veredito). Os maiores são as perguntas 2 e 3 abaixo (corrigir agora ou aceitar, uma a uma, parada 3); a 1 e a 4 são menores, já no `TODO.md`.
**Respondida em 05/12 ~09:05 pelo Joaquim:** pergunta 3, (a) aceitar e levar ao piloto, com o registro na D88 ou no PRD §8b e o [advogado] antes do primeiro aluno real; pergunta 2, rever a D69 com nota que aponta a D88. Pedido ao `Arquiteto` (`registrar-decisao`, na branch da spec).

### 05/12 07:45 — F6e, relatório da 12.0 (L2, `f85992f1`), linha "Para o Joaquim"
Nenhuma tarefa espera por isto: a 11.0 (L1) não lê Tutor nem contestação, e a 12.0 era a última a partir. O encontro da L2 segue. A validação vem depois da 11.0, e o item 3 pode voltar nela como ressalva.

1. Decisão: o que a AIA do diagnóstico deixou aberto antes do primeiro aluno real fica com você no `TODO.md`?
   Contexto: `docs/aia/diagnostico-por-habilidade.md` 6.8, com os itens [advogado], [Joaquim] e [pendente]. Não trava o MVP, porque o dado é sintético (D71).
   Opções: fica no TODO, para antes do piloto | ver agora
   Recomendo: deixar no TODO. Nada do 6.8 vale antes de um aluno real.
2. Decisão: rever o texto da D69, que diz que a atenção sai de "onde travou" (o Tutor)?
   Contexto: `docs/decisoes.md:928-929`. A D88 e o código usam só acerto por habilidade e entrega.
   Opções: rever a D69 com nota que aponta a D88 (`registrar-decisao`, na branch da spec) | deixar como está
   Recomendo: rever. A D69 fica coerente com a D88, e os sinais do Tutor continuam no F10, como a própria D69 diz.
3. Decisão: a falta de contestação de "Não enviou" e de habilidade classificada errada em atividade já aplicada basta para a F6e?
   Contexto: `docs/aia/diagnostico-por-habilidade.md` 4.3. A D69 e o PRD (§2 e §8b) prometem atenção contestável, e a D88 (7) só cobre a questão corrigida errado.
   Opções: aceitar na F6e e levar ao piloto (D84), com [advogado] antes do primeiro aluno real | tarefa nova na F6e (ex.: o professor marca "entregou fora do sistema" ou "falta justificada")
   Recomendo: aceitar e levar ao piloto. O MVP roda com dado sintético, e o canal certo depende do parecer do advogado.

4. Decisão: os três pontos de texto da aba Hoje que a 11.0 deixou no `TODO.md` (dono Joaquim) ficam para depois da F6e?
   Contexto: o apoio do acerto não diz quem fica abaixo da metade; o bloco do Tutor ainda diz "na sua disciplina"; "Nenhum aluno abaixo da metade" sob habilidade sem barra pode soar como boa notícia. Nenhum contradiz decisão.
   Opções: ficam no TODO | correção de texto na F6e antes do pouso
   Recomendo: ficam no TODO. Nenhum contradiz decisão, e mudar texto agora pede outra rodada do Validador.
   A validação segue sem esperar: nenhuma das quatro muda o código já feito, e a do item 3 com "tarefa nova" pede outra rodada do Validador depois.

## O que falhou
- 05/12: esteira VERMELHA em `4006f70` (execução 47497247386, depois da 7.0): e2e `operacao-escolas.spec.ts:595` [celular], a limpeza `removerPainel` caiu na FK `orcamento_ia_do_mes` → escola, mesmo com `apagarDadosDasEscolas` antes. Correção na L3 antes das partidas de tarefa.
- 05/12: esteira VERMELHA em `cea4112` (push da 9.0): `apps/worker/test/transferencia-pela-planilha.int.test.ts`, 501 transferidos, statement timeout 57014; teste anterior à spec. Correção na L2.
- 05/12: o 1º relatório da 9.0 (L3) disse "Telas vistas: sim, por mim e pela Mesa" antes de o Implementador 3 abrir as fotos na sessão retomada; ele corrigiu num 2º relatório (viu 6 fotos depois do commit, sem defeito novo). Encontro já feito, nada a refazer. Para a retro: o relatório afirmou o que ainda não tinha acontecido.
- 05/12: divergência de portão na 5.0 (L1): `Turmas.test.tsx:488` intermitente sob carga, fora da tarefa; correção `turmas-nao-lida-intermitente` na mesma linha.
## O que decidi sem perguntar
- 05/12 03:22: a linha 3 não tinha tarefa liberada (11.0 e 12.0 esperam 7.0 e 10.0); abri nela a correção `lista-da-virada-em-laco-aninhado`, do item urgente do infra-guardian no TODO.md (`ListaRepository.daVirada`, mesmo vício da `paraReimportar`, a virada de ano é agora). Guardiões ditados: infra, tenancy, privacy, test-engineer. Medida que não confirma fecha sem código.
- 05/12: divergência de portão na 5.0 tratada como correção na própria L1 (`turmas-nao-lida-intermitente`, `bdecb2d2`; causa: cursor `mais` fora do contrato no teste). Sem encontro próprio: o commit segue com o da 5.0.
- 04/12 14:05: a 1.0 partiu antes das 14:29 e antes do encontro da M2, por palavra do Joaquim no terminal do Orquestrador ("pode começar a 1.0 agora"). A 1.0 é código puro; a M2 mexe só em testes de integração.
- 04/12 17:45: a linha 2 ficou ociosa sem tarefa liberada (todas presas em 3.0 e 8.0); abri nela a correção `2026-12-04-pulso-parado-40-min-intermitente`, do caso de `pulso.int.test.ts` ("parado 40 min e de volta") que caiu uma vez na suíte inteira da M2 e passa sozinho (anotado no documento da M2). Guardiões ditados: `infra-guardian` e `tenancy-guardian`.
