# Validação — correcao-e-atencao (F6d: a correção)

## Rodada 2 — 04/12/2026

**Escopo:** funcionalidade completa (tarefas 1.0 a 13.0), depois das correções das ressalvas M1 e M2 da rodada 1
**Commit validado:** `78ba347b` (último commit com código: `c795eed8`, levado à spec no encontro `0400bbef`)
**Veredito: APROVADA**

Desde a rodada 1 (`746c8dcf`), só duas correções levaram código à spec, além dos registros de estado:
- `0181684b`, correção `2026-12-04-explicacao-na-adaptada` (M1);
- `c795eed8`, correção `2026-12-04-aprovar-com-correcao-suspensa` (M2).

Li os dois documentos de correção, o diff inteiro de cada uma (código, testes, `docs/aia/correcao-de-objetiva.md`,
`docs/mvp-rapido.md`, `docs/mvp-contratos.md`, `docs/interface.md`, `techspec.md` §5.7 e §7b, `cenarios.md`, `TODO.md`) e
os arquivos centrais tocados por inteiro: `conferencia.ts`, `adaptacao.command.ts`, `correcao.service.ts` (`aprovarLote`),
`correcao.repository.ts` (`aprovar`), `entrega.service.ts` (`decidir`) e `Aprovar.tsx`. Reli as regras 00, 10, 20, 40, 50,
60, 70 e 80. O resto da funcionalidade não mudou desde a rodada 1, e a evidência dela foi rodada de novo neste commit
(seção 3).

### 1. RF a RF

| RF | Situação | Código | Teste | Foto lida (`.processo/vitrine/`) |
|---|---|---|---|---|
| RF1 (destaques pela D88; "quase todos acertaram" por questão) | ATENDIDO | Sem mudança desde a rodada 1: `packages/core/src/atividade/correcao-de-objetiva.ts:85` (`quaseTodosAcertaram`), `:129` (`destaquesDaTentativa`, sem comparar com a turma) | `correcao-de-objetiva.test.ts`, `lote.test.ts`; `correcao.int.test.ts` › "o destaque não compara o aluno com a turma" (verdes nesta rodada) | `professora--professor-aprovar-01a240f0-87f9-…--computador-1/-2.png` (tabela "Por questão", aviso do gabarito errado). Como na rodada 1, o lote da vitrine tem 1 aluno, e o rótulo só aparece com 5 corrigidos: a regra está provada por teste |
| RF2 (corrigir o gabarito → recorreção; "para revisar"; o anterior vale até reaprovar; dois registros; auditoria) | ATENDIDO | Como na rodada 1 (`gabarito.service.ts:55`, `encerramento.ts` `corrigirLote`, `correcao.service.ts` `#substituirOAprovado`, `minha-atividade.service.ts` lendo `gabaritoDoLote`). **Novo (M2):** `correcao.service.ts:273`, `exigirFuncaoAtiva(new SuspensaoRepository(tx), 'correcao_de_objetiva')` depois do alcance (`lockLote`) e do estado. É o único caminho que aprova lote: `correcao.repository.ts:239` (`aprovar`), chamado só por `aprovarLote`; `entrega.service.ts:56` recusa aprovar `lote_de_correcao` (`ENTRADA_INVALIDA`). Isso vale também para o lote da prova no papel | `gabarito.int`, `recorrecao.int`, `substituicao.int`, `explicacao.int`, `core/db/schema/correcao-e-atencao.int`. **Novos:** `correcao.int.test.ts` › "com a função suspensa na escola o lote pendente não se aprova, e nada é gravado; rejeitar continua valendo" (sem validação, sem auditoria, aluno sem diagnóstico; o de fora continua `NAO_ENCONTRADO`; o já decidido, `ENTREGA_JA_DECIDIDA`), "retomada a função, o lote que ficou pendente volta a se aprovar", "o recorrigido pendente também não se aprova… o aprovado segue valendo", "a suspensão de outra função, e a da correção em outra escola, não seguram a aprovação"; `governanca.int.test.ts` (o caso da suspensão); `Aprovar.test.tsx` (aviso, botão desligado, recusa da API relendo o time); e2e `professor-aprovar.spec.ts` (a API recusa com a tela aberta) | A correção feita **pela tela** nesta rodada (questão 1, de A para B): `r2/corrigido--computador-1/-2.png`, `r2/corrigido--celular-1..3.png`. No banco nasceu `pendente`, com `substitui_id` e `gabarito {1,1,2,3}`, e o aprovado continua `aprovada`. Depois, com a correção de objetiva suspensa na escola da vitrine: `r2/suspensa--professora--professor-aprovar-…--computador-1/-2.png` e `…--celular-1..3.png`. A tela mostra o aviso "A coordenação suspendeu… por ora, só pode ser rejeitada…", o quadro "Gabarito corrigido: questão 1, de A para B (…, 04/12, 09h06)", "1 aluno mudou" e "O resultado anterior vale até você aprovar.". O contador diz "A aprovação está parada: a função está suspensa nesta escola.", o "Aprovar 1 correção" está desligado e o "Rejeitar a correção" ligado. "Criados", no celular (`r2/suspensa--professora--professor-criados--celular.png`), segue listando a entrega pendente. O aluno continua lendo o aprovado ("Você acertou 3 de 4", `aluno--aluno-atividades-01a240f0-87f9-…--button-name-Contestar-nth-0--computador.png`) |
| RF3 (o aluno contesta marcando a alternativa, sem texto livre, uma vez por questão, no ano da turma) | ATENDIDO | Sem mudança desde a rodada 1 (`contestacao.service.ts:48`, `:64`; `contestacao.repository.ts:92`; `shared/atividade/contestacao.ts`; `Contestar.tsx`) | `contestacao.int.test.ts` (todos os casos da rodada 1, verdes); `Contestar.test.tsx`, `contestacao.test.ts`; e2e `aluno-contestacao.spec.ts` (verde nos dois perfis) | `aluno--aluno-atividades-01a240f0-87f9-…--button-name-Contestar-nth-0--computador.png` e `…--celular-1/-2.png`: folha "Contestar a questão 1", "Qual você acha que é a resposta certa?", só B, C e D, **nenhum campo de texto**, "Quem dá a aula vai ver e responder aqui". Vazia: `vazia--aluno--aluno-atividades--computador.png` e `…--celular.png` |
| RF4 (o professor vê as contestações na atividade e no lote; aceita levando ao RF2 ou recusa com justificativa que o aluno lê; corrigir aceita as abertas da alternativa nova) | ATENDIDO | Sem mudança desde a rodada 1 (`gabarito.repository.ts:171` `aceitarAbertas`; `contestacao.service.ts:82` `recusar`; `situacao-da-contestacao.ts:15`) | `gabarito.int`, `contestacao.int`, `recusa.int`, `situacao-da-contestacao.test.ts` (verdes); e2e `aluno-contestacao.spec.ts` | `professora--professor-aprovar-…--computador-2.png` e `r2/suspensa--…--computador-2.png` ("Contestações abertas", vazio com o próximo passo); `professora--professor-turmas-01a240f0-87d5-…--computador.png` e `…--celular.png` (a lista da turma); `vazia--professora--professor-aprovar-…--celular.png` ("Esta correção não está disponível", com o próximo passo). O diálogo de recusa com contestação aberta foi fotografado e lido na rodada 1 (`recusar--*`). Nenhum arquivo dele mudou desde então |
| RF5 (etapas 2 a 6 da AIA da correção de objetiva; o que depende de advogado, marcado) | ATENDIDO | `docs/aia/correcao-de-objetiva.md`. A 6.5 descreve agora o que o código faz: o lote pendente, recorrigido ou não, "não pode ser aprovado (`FUNCAO_SUSPENSA`)… pode ser rejeitado", e o lote do papel também. A contradição com 1.7 e 1.9 foi resolvida (a 1.9 ganhou a nota de 04/12), e a 6.8 perdeu o item **[Joaquim]** correspondente. A R6 diz o que a adaptação faz depois da M1 | Documento; `conformidade-reviewer` APROVADO na 13.0 e nas duas correções. Conferi cada linha da tabela 6.5 tocada pela M2 contra o código e o teste que ela cita | Sem tela |

**Telas que rolam a 1366 × 768 (saída da vitrine):**
- `/professor/aprovar/…?aba=resumo`: 1971 px, 2225 px depois da correção pela tela e 2329 px com o aviso da suspensão.
- `/aluno/atividades/…` com a folha aberta: 830 px.

Nenhum RF da F6d diz que só o miolo rola. Os dois casos vêm de antes desta spec e estão no `TODO.md` com dono (R10 de
`docs/interface.md`; frontend-reviewer da 12.0), como na rodada 1.

**Defeitos da lista do frontend-reviewer nas fotos:** nenhum bloqueante.
- Sem rolagem lateral a 360 px.
- O aviso da suspensão usa o componente de aviso já existente (`AvisoNaEntregaDeFuncaoSuspensa`) e diz o que parou,
  quem parou e o que ainda se pode fazer.
- O botão oficial desligado tem o motivo ao lado, lido junto pelo leitor de tela (`aria-describedby`).
- Rejeitar continua do mesmo tamanho (D59).
- Na foto da página inteira, a barra de decisão presa aparece por cima dos cartões de números. É artefato da foto de
  página inteira com elemento preso, e não sobreposição na janela. O frontend-reviewer da M2 leu a mesma foto.

**Provas de mutação desta rodada** (cada uma restaurada com `git checkout -- <arquivo>`; a árvore terminou limpa, em `78ba347b`):

| RF / ressalva | Cláusula removida | Teste que ficou vermelho |
|---|---|---|
| RF2 / regra 70 (M2) | `await exigirFuncaoAtiva(new SuspensaoRepository(tx), 'correcao_de_objetiva')` em `aprovarLote` (`correcao.service.ts:273`) | `correcao.int.test.ts` › "com a função suspensa na escola o lote pendente não se aprova…" (`expected { status: 200 } to deeply equal { status: 409, … }`) |
| Critério "a explicação da IA nunca ao lado de um gabarito que ela contradiz" (M1, o que vai ao modelo e o que se grava) | a troca por `EXPLICACAO_RETIRADA` em `semAExplicacaoDoGabaritoAnterior` (`conferencia.ts`): a questão em outro gabarito fica com a explicação | `explicacao.int.test.ts` › "pedida depois da correção, a versão adaptada nasce sem a explicação escrita para o gabarito anterior…" |
| O mesmo (M1, a explicação que o modelo devolve) | `semAExplicacaoDoGabaritoAnterior(doModelo, adaptada.data)` trocado por `adaptada.data` em `AdaptarAtividadeCommand.concluir` (`adaptacao.command.ts`) | `artefato.int.test.ts` › "a explicação da questão corrigida não vai ao modelo, e a que ele escrever no lugar não é gravada…" |

As três mutações da rodada 1 (`aceitarAbertas` por alternativa, o vínculo em `aplicacaoNoAlcance`, `gabaritoDoLote` no
`meu-diagnostico`) tocam código que não mudou, e os testes que as pegaram passaram de novo nesta rodada.

### 2. Regras de negócio, casos de borda e critério de pronto

| Item | Situação | Evidência |
|---|---|---|
| Regra: sem `Nota`, aprova-se diagnóstico formativo (D46) | cumprida | Nenhuma escrita em `nota` nas duas correções |
| Regra: o lote aprovado não muda sem nova validação registrada (D56) | cumprida | Como na rodada 1; e, com a função suspensa, o recorrigido pendente não se aprova e o aprovado segue (`correcao.int` › "o recorrigido pendente também não se aprova…") |
| Regra: o gabarito vale em toda turma da atividade; a aplicação seguinte já usa o corrigido | cumprida | `gabarito.int` › "7A, 7B, 7C" e "pelo `:id` da versão adaptada"; `recorrecao.int`. A versão adaptada pedida depois nasce no efetivo e sem a explicação antiga (`explicacao.int`, M1) |
| Regra: tudo por escola e ano, em turma e disciplina de vínculo confirmado | cumprida | Como na rodada 1. A M2 confere a suspensão **depois** do alcance: o lote de outra escola e o id inexistente continuam `NAO_ENCONTRADO` com a função suspensa (`correcao.int`, regra 10 item 6), e a suspensão de outra escola não segura a aprovação |
| Borda: gabarito corrigido com contestações abertas na questão | coberta | `gabarito.int` › "aceita as abertas… a de D… não mudam" |
| Borda: função de correção suspensa | coberta | Corrigir o gabarito não recorrige (`gabarito.int`, `recorrecao.int`); e agora, como a AIA 1.7 diz, o lote pendente não se aprova e se rejeita (`correcao.int`, quatro casos; `governanca.int`; `Aprovar.test.tsx`; e2e `professor-aprovar`) |
| Borda: atividade aplicada em turma de outro professor | coberta | `gabarito.int` › "7A, 7B, 7C" |
| Borda: o professor rejeita o recorrigido | coberta | `recorrecao.int`, `substituicao.int`; com a função suspensa, `correcao.int` › "…rejeitar o recorrigido continua" |
| Pronto: recorrige em toda turma (original, adaptadas, segunda chamada); "para revisar"; aluno só vê depois da reaprovação; dois registros | cumprido | RF2; correção feita pela tela nesta rodada, com o aluno ainda lendo o aprovado |
| Pronto: "errou o que a turma acertou" não existe; "Quase todos acertaram" é por questão | cumprido | RF1 |
| Pronto: contesta uma vez por questão; aceita ou recusa; o aluno lê pela `situacao` | cumprido | RF3, RF4 |
| Pronto: a explicação escrita pela IA nunca aparece ao lado de um gabarito que ela contradiz | **cumprido, sem exceção** (na rodada 1 era cumprido com exceção) | No diagnóstico e no PDF, como na rodada 1 (`explicacao.int` › 110, 138, 157, 286). Na versão adaptada pedida depois da correção, a explicação antiga não vai ao modelo, e o que ele devolver para aquela questão não é gravado: fica a frase fixa (`conferencia.ts` `semAExplicacaoDoGabaritoAnterior`; `adaptacao.command.ts`; `explicacao.int` › "pedida depois da correção…" e "a questão que a professora corrigiu e devolveu ao gabarito do modelo fica com a explicação"; `artefato.int` › "a explicação da questão corrigida não vai ao modelo…"; mutações 2 e 3). A exceção saiu da Tech Spec §5.7 e §7b |
| Pronto: todo leitor de lote vê um por aplicação; Semana, governança e arquivo do titular conhecem `substituida` | cumprido | `lote-da-tela.int`, `semana-itens.int`, `governanca.int`, `arquivo-do-titular.int`, `ciclo-de-vida.int` (verdes) |
| Pronto: a AIA tem as etapas 2 a 6 | cumprido | RF5 |
| Pronto: e2e `professor-gabarito` e `aluno-contestacao` passam em `chromebook` e `celular` | cumprido | 36 de 36 verdes, 18 por perfil, com `professor-aprovar` junto (seção 3) |
| Pronto: o roteiro da demonstração não percorre a correção do gabarito | cumprido | Sem mudança desde a rodada 1 |
| Pronto: esteira verde no último commit que alterou código | conferido no fechamento, pelo Orquestrador (D79) | — |
| Roadmap, "Pronto quando" | cumprido | RF2, RF3, RF4 |

### 3. Portão

| Portão | Resultado |
|---|---|
| `npm run typecheck`, `npm run lint`, suíte inteira | não rodados (funcionalidade completa, D79): esteira conferida no fechamento |
| Dependências | `node_modules` em dia com o `package-lock.json`; não precisou de `npm ci` |
| Unidade de evidência (`matriz.test.ts`, `shared/atividade/correcao-e-atencao.test.ts`, `situacao-da-contestacao.test.ts`, `gabarito.test.ts`, `correcao-de-objetiva.test.ts`, `conferencia.test.ts`, `lote.test.ts`, `Contestar.test.tsx`, `contestacao.test.ts`, `textos-da-governanca.test.ts`, `entregas.test.ts`, `Aprovar.test.tsx`) | ✅ 298 de 298 |
| Integração de evidência (as pastas `atividade/gabarito`, `atividade/contestacao` e `atividade/correcao`, com `explicacao.int`, `correcao.int`, `recorrecao.int`, `substituicao.int` e `lote-da-tela.int`; `core/db/schema/correcao-e-atencao.int`, `arquivo-do-titular.int`, `semana-itens.int`, `ciclo-de-vida.int`, `governanca.int`, `artefato.int`) | ✅ 414 de 414, 15 arquivos. A medida da §10 deu "30 aplicações de 45 alunos e 20 questões em 418 ms" |
| e2e `professor-gabarito.spec.ts`, `aluno-contestacao.spec.ts` e `professor-aprovar.spec.ts`, perfis `chromebook` e `celular` (`node tools/ci/e2e.ts --manter-ambiente`, com a web reconstruída neste commit) | ✅ 36 de 36 |
| Esteira do GitHub | conferida no fechamento, pelo Orquestrador (D78, D79): não entra no veredito |
| Revisões com veto registradas e aprovadas | ✅ As 13 tarefas, como na rodada 1. A correção da M1 tem rodada aprovada de todo revisor obrigatório (test-engineer e revisor-geral em 2 rodadas; conformidade, tenancy, pedagogia, privacy, infra e llm-integrator em 1). A da M2 também (os sete em 2 rodadas: test-engineer, conformidade, tenancy, frontend, privacy, infra e revisor-geral) |
| Revisão da spec (`revisao-spec.md`) | ✅ APROVADA na rodada 5 |
| Commits de código sem `(tarefa N.0)` nem `(correção …)` | nenhum |

Ambiente: o e2e reconstruiu a web do ambiente de teste deste andar. A imagem anterior era de antes da M2. Para rodar a
integração, parei os workers e o despachante do compose `educa-teste`, que o meu próprio e2e tinha deixado de pé, e
religuei-os no fim. Na vitrine, que é dado sintético no banco de teste e não é versionada:
- a professora corrigiu pela tela a questão 1, de A para B;
- inseri uma suspensão de `correcao_de_objetiva` na escola cheia, assinada pela coordenadora sintética, para fotografar
  o estado da M2.

Nenhum arquivo do repositório mudou além deste.

### 4. Achados

**Críticos**
- Nenhum.

**Maiores**
- Nenhum. As duas ressalvas da rodada 1 estão fechadas:
  - **M1**, com o código, dois casos novos em `explicacao.int` e um em `artefato.int`, e as mutações 2 e 3 acima. A
    Tech Spec §5.7 e §7b e o `cenarios.md` passaram a dizer o que o código faz.
  - **M2**, decidida pelo Joaquim ("vale a AIA"), com o servidor, a tela, o texto da governança e os documentos (AIA 1.9
    e 6.5, `mvp-rapido.md` decisão 14, `mvp-contratos.md`, `interface.md` 1.4, docblocks) dizendo o mesmo, e com a
    mutação 1 acima.

**Menores** (não mudam o veredito; o Orquestrador os leva ao `TODO.md` no fechamento)
- **Ainda abertos da rodada 1**, sem mudança. Os textos da rodada 1 valem; uma linha cada:
  - `apps/api/src/artefato/artefato.repository.ts` (`correcoesDoGabarito`): sem `limit` contra o teto de 1000 do
    contrato. Já no `TODO.md`, linha 5150. Dono: Implementador.
  - `e2e/professor-gabarito.spec.ts`: corre sobre a API simulada. O "nasce pendente" contra a API real só por integração
    e pela foto. Dono: quem tocar o spec.
  - `tools/vitrine/` e `e2e/support/governanca.ts` (`loteAprovado`): a semente da escola cheia continua incoerente.
    - O aluno "respondeu 0 de 4" e "acertou 3 de 4".
    - O recorrigido desta rodada levou o acerto médio a 0 de 4.
    - Não há gabarito corrigido nem contestação semeados.

    Dono: Arquiteto.
  - `apps/web/src/areas/aluno/contestacao/contestacao.ts:47`: "a alternativa que você marcou" continua ambíguo ao lado
    de "Você marcou". Dono: Arquiteto.
- `docs/aia/correcao-de-objetiva.md`, 6.5: a linha do papel ("a aprovação do lote do papel… espera a função voltar") se
  apoia na leitura do código. Conferi que é verdade: só `CorrecaoRepository.aprovar` aprova lote, só `aprovarLote` o chama, e
  `EntregaService.decidir` recusa aprovar lote. Falta a asserção em `encerrar-no-papel.int.test.ts`, já no `TODO.md`
  (correção da M2, test-engineer). Dono: Implementador.
- Com a função suspensa, a tela do lote ainda diz "O resultado anterior vale até você aprovar." no quadro do recorrigido
  (foto `r2/suspensa--…--computador-1.png`), sem citar a suspensão. O aviso no alto já diz o que vale. Já no `TODO.md`
  (correção da M2, frontend-reviewer). Dono: Arquiteto.

**Positivos**
- A M2 confere a suspensão **depois** do alcance e do estado, e prova as duas ordens em teste: quem está de fora não
  descobre que o lote existe, e o já decidido não vira "função suspensa".
- A M1 trata os dois pontos de entrada da explicação antiga, o que vai ao modelo e o que se grava da saída dele, e tem
  uma mutação para cada.

### 5. Conclusão

Os cinco RF estão atendidos, cada um com código e teste efetivo. Os quatro com tela foram vistos na escola cheia e na
vazia, a 1366 e a 360 px. A tela que mudou (Revisar a correção, com a função suspensa) foi vista sobre a web reconstruída
neste commit, com um recorrigido criado pela própria tela.

O critério de pronto da explicação da IA, o único cumprido com exceção na rodada 1, está cumprido sem exceção. A
contradição entre a AIA e o sistema sobre o lote pendente com a função suspensa foi resolvida a favor da AIA, como o
Joaquim decidiu, em código, teste, tela e documentos.

As três mutações desta rodada ficaram vermelhas. Os 748 testes de evidência rodados passaram (298 de unidade, 414 de
integração e 36 de e2e). Não há crítico nem maior: o veredito é APROVADA, com os menores acima para o `TODO.md`.

### 6. Pendências herdadas

**Commits `Fora do processo:`:** nenhum, conferido com
`git log origin/develop..HEAD -i --grep='^Fora do processo:'` nos caminhos de código.

**Fora do escopo desta funcionalidade, para o Joaquim saber:** a AIA da **adaptação** (`docs/aia/adaptacao.md`, 1.7 e
1.9) diz, sobre a versão adaptada pendente, o mesmo que a AIA da correção dizia do lote: não se aprova durante a
suspensão, só se rejeita. O código a aprova (`EntregaService.decidir` não consulta a suspensão, de propósito).
- É anterior à F6d e é de outra função.
- Não envolve nota nem correção. A versão adaptada continua nascendo pendente e sendo aprovada por pessoa (regra 70,
  item 3).
- A correção da M2 a achou e a registrou no `TODO.md`, com dono (Joaquim, antes do primeiro aluno real).

Não entra no veredito desta funcionalidade, mas é a mesma decisão que a M2 tomou, e convém tomá-la junto.

**Recomendações das duas correções, todas já no `TODO.md` com dono** (seções "Da correcao-e-atencao, correção
aprovar-com-correcao-suspensa" e "…correção `2026-12-04-explicacao-na-adaptada`, fora dela"):

Testes e consulta:
- Teste da corrida entre a suspensão confirmada e a aprovação que espera a trava do lote.
- Asserção do papel em `encerrar-no-papel.int.test.ts`.
- `staleTime` curto em `timeQueryOptions`.
- Caso com `/v1/time` respondendo erro.

Tela e texto:
- O botão de confirmar a suspensão abaixo da dobra a 360 × 800.
- O foco depois de fechar o diálogo.
- As frases que não citam a suspensão ("O resultado anterior vale até você aprovar.", "Abra todos antes de aprovar.",
  "a correção espera você", `falaDaEntrega`).
- "FERRAMEN…" na barra de baixo a 360 px.
- O aviso depois da recusa sem o motivo.
- O comentário longo em `correcao.service.ts`.

A frase fixa da versão adaptada:
- Reescrever para o 6º ano e unificar com `textoDoGabaritoCorrigido`.
- O rótulo "escrita para o gabarito anterior" no caso inverso.
- A questão corrigida sem explicação, sem caminho para a professora escrever a dela.
- A frase em dois lugares (`packages/shared`).
- O caso com a frase na entrada quando entrar o modelo real.

**Recomendações das tarefas 1.0 a 13.0:** como listadas na seção 6 da rodada 1, abaixo, todas no `TODO.md` com dono.

**Push:** as duas correções foram com push (`0181684b`, `396ae6a0`). A esteira de `396ae6a0`/`78ba347b` é conferida no
fechamento.

---

## Rodada 1 — 04/12/2026

**Escopo:** funcionalidade completa (tarefas 1.0 a 13.0)
**Commit validado:** `746c8dcf`
**Veredito: APROVADA COM RESSALVAS**

Fontes lidas: `docs/visao-produto.md`, `prd.md`, `techspec.md`, `cenarios.md`, `tasks.md` (critério de pronto),
`revisao-spec.md` (APROVADA na rodada 5), o bloco F6d do `ROADMAP.md`, as regras 00, 10, 20, 40, 60, 70 e 80, os 13
`N_task.md` com as seções "Revisões", e `achados/indice.md`. Código: os arquivos centrais de cada RF, lidos inteiros, e não
só o diff.

### 1. RF a RF

| RF | Situação | Código | Teste | Foto lida (`.processo/vitrine/`) |
|---|---|---|---|---|
| RF1 (destaques pela D88; "quase todos acertaram" por questão) | ATENDIDO | `packages/core/src/atividade/correcao-de-objetiva.ts:85` (`quaseTodosAcertaram`, 90% com pelo menos 5 corrigidos), `:129` (`destaquesDaTentativa`: em branco, fora do histórico, mesma alternativa; nada compara o aluno com a turma); `apps/api/src/atividade/correcao/lote.ts:95` (fato da questão, só no relatório) | `correcao-de-objetiva.test.ts`, `lote.test.ts`; `correcao.int.test.ts` › "o destaque não compara o aluno com a turma" (o aluno que erra só as questões que quase todos acertaram fica em `outras`) | `professora--professor-aprovar-…--computador-1/-2.png`, `…--celular-1..3.png`: aba Resumo, tabela "Por questão", aviso do gabarito errado. O lote da vitrine tem 1 aluno, então o rótulo "Quase todos acertaram" não aparece (é preciso ter 5 corrigidos): a regra está provada por teste, e a foto mostra a tabela que o recebe |
| RF2 (corrigir o gabarito → recorreção, volta a "para revisar", o anterior vale até reaprovar, dois registros, auditoria) | ATENDIDO | `apps/api/src/atividade/gabarito/gabarito.service.ts:55` (`corrigir`), `gabarito.repository.ts:70` (`aplicacaoNoAlcance`), `:102` (`lockArtefato`); `packages/core/src/atividade/encerramento.ts:108-117` (`corrigirLote`: `ja_no_gabarito`, `esperando_a_funcao`, pendente recalculado no lugar, aprovado ganha pendente com `substitui_id`); `apps/api/src/atividade/correcao/correcao.service.ts:258,282` (`#substituirOAprovado` antes de aprovar); `packages/core/src/atividade/lote-da-tela.ts:32`; `minha-atividade.service.ts:376-378` (o aluno lê `gabaritoDoLote`, nunca o efetivo) | `gabarito.int.test.ts` › "com 7A aprovada, 7B pendente e 7C aberta…", "pelo `:id` da versão adaptada…", "a auditoria `gabarito.corrigido` diz quem, o antes, o depois…"; `recorrecao.int.test.ts` › "o aprovado desatualizado ganha um pendente com `substitui_id`, e o aluno e o desempenho continuam lendo o aprovado…", "rejeitar o recorrigido deixa o aprovado valendo…"; `substituicao.int.test.ts` › "o anterior passa a `substituida` e o novo a `aprovada`, com duas validações e `substituiu` na auditoria…", "dois cliques ao mesmo tempo…"; `explicacao.int.test.ts` › "com o recorrigido ainda pendente nada muda para o aluno…"; `core/db/schema/correcao-e-atencao.int.test.ts` (o gatilho da D56 vale para `substituida`, e há um pendente e um aprovado por aplicação) | Antes: `professora--professor-aprovar-…--button-has-text-Corrigir-o-gabarito-nth-0--computador-1.png` e `…--celular-1.png` (diálogo com o gabarito de agora, o novo a escolher, as turmas atingidas e "o resultado anterior vale até a nova aprovação"). Depois, com a correção feita **pela tela** (questão 1, de A para B): `corrigido--computador-1.png`, `corrigido--celular-1.png` ("Esperando você", "Gabarito corrigido: questão 1, de A para B (Professora…, 04/12, 06h59)", "1 aluno mudou", "O resultado anterior vale até você aprovar", destaques "0 de 1, abra todos antes de aprovar"). No banco: o aprovado continua `aprovada`, e nasceu um `pendente` com `substitui_id` e `gabarito {1,1,2,3}`. O aluno continua vendo "A resposta é: A" (`contestou--computador.png`) |
| RF3 (o aluno contesta marcando a alternativa, sem texto livre, uma vez por questão, no ano da turma) | ATENDIDO | `apps/api/src/atividade/contestacao/contestacao.service.ts:48` (`contestar`), `:64` (`JA_CONTESTADA`); `contestacao.repository.ts:92` (`onConflictDoNothing` na chave escola, aplicação, aluno, questão); `packages/shared/src/atividade/contestacao.ts` (esquema estrito, só `questao` e `alternativa`); `apps/web/src/areas/aluno/contestacao/Contestar.tsx` (folha só com alternativas) | `contestacao.int.test.ts` › "contesta a questão 3 marcando a C… a segunda, marcando a D, é `JA_CONTESTADA`…", "a alternativa do gabarito, a alternativa fora de A a D… e a chave a mais: `ENTRADA_INVALIDA`", "com o lote pendente, rejeitado ou sem lote: `NAO_ENCONTRADO`", "a escola sem ano em curso: `NAO_ENCONTRADO`", "contestar duas vezes ao mesmo tempo: uma linha…", "quem está de fora…", "no repository, os ids da escola B no contexto da A…"; e2e `aluno-contestacao.spec.ts` (4 casos contra a API real) | `aluno--aluno-atividades-…--computador.png`, `…--celular-1/-2.png` ("Contestar esta questão" em cada questão); `aluno--…Contestar-esta-questão-nth-0--computador.png` e `…--celular-1.png` (folha "Qual você acha que é a resposta certa?", só B, C e D, **nenhum campo de texto**, "Quem dá a aula vai ver e responder aqui"). Enviada pela tela: `contestou--computador.png`, `contestou--celular-1.png` (a questão perde o botão e mostra a situação). Vazia: `vazia--aluno--aluno-atividades--computador.png` ("Nada para fazer agora", com o próximo passo) |
| RF4 (o professor vê as contestações na atividade e no lote; aceita levando ao RF2 ou recusa com justificativa que o aluno lê; corrigir aceita as abertas da alternativa nova) | ATENDIDO | `gabarito.repository.ts:171` (`aceitarAbertas`: questão **e** alternativa, nas aplicações da correção); `contestacao.service.ts:82` (`recusar`, com `where estado='aberta'`); `packages/core/src/atividade/situacao-da-contestacao.ts:15` (situação calculada na leitura); `apps/web/src/areas/aluno/contestacao/contestacao.ts` (frase por `situacao`) | `gabarito.int.test.ts` › "aceita as abertas da questão que marcaram a alternativa nova, nas duas turmas…; a de D, a de outra questão e a recusada não mudam"; `contestacao.int.test.ts` › "a que marca o gabarito que vale nasce `aceita`…", "contestar × corrigir…" (as duas ordens); `recusa.int.test.ts` › "lista as da aplicação… recusa com justificativa, e cada aluno lê só as dele…", "a justificativa vazia, de 7 ou de 501 caracteres é ENTRADA_INVALIDA…", "recusar a aceita ou a já recusada é CONTESTACAO_JA_DECIDIDA…", "duas recusas ao mesmo tempo…", "a aceita de C: pendente e rejeitado dão aceita_esperando…", "a recusada que marcou C… recusada_e_corrigida" | Contestação aberta criada pela tela do aluno (questão 2, marcando C): `recusar--computador-2.png`, `recusar--celular-2/-3.png` (diálogo "Recusar a contestação" com aluno, questão e alternativa à vista; "O aluno lê a sua justificativa…"; justificativa obrigatória, contador "0 de 500"; "Escreva sobre a questão, não sobre o aluno"; a seção "Contestações abertas" com "Aceitar" e "Recusar"). Sem contestação: `professora--professor-aprovar-…--computador-2.png` ("Nenhuma contestação nesta atividade. Quando um aluno contestar uma questão, ela aparece aqui."). Na atividade: `professora--professor-turmas-01a2407d-94a6-…--computador.png` e `…--celular.png` ("1 contestação aberta · Correção para revisar"); vazia: `vazia--professora--professor-turmas-01a2407d-95a7-…--celular.png`. A aceita pela correção: `contestou--computador.png` ("Aceita: o gabarito foi corrigido. O resultado muda quando quem dá a aula aprovar a nova correção."), e no banco `aceita`, ligada ao `gabarito_corrigido` |
| RF5 (etapas 2 a 6 da AIA da correção de objetiva; o que depende de advogado, marcado) | ATENDIDO | `docs/aia/correcao-de-objetiva.md`, etapas 2 a 6, com as marcas **[advogado]**, **[Joaquim]** e **[pendente]** reunidas em 6.8; a 6.5 descreve a suspensão como o código faz | Sem teste (é documento); `conformidade-reviewer` APROVADO na 13.0 | Sem tela |

**Telas que rolam a 1366 × 768 (saída da vitrine):** `/professor/aprovar/…?aba=resumo` mede 1971 px (2225 px com o quadro
do recorrigido, 2243 px com o diálogo da recusa), e `/aluno/atividades/…` mede 830 px. Nenhum RF da F6d diz que só o miolo
rola. A rolagem de `Aprovar` vem de antes da F6d e está no `TODO.md` com dono (triagem do Arquiteto na 10.0, R10 de
`docs/interface.md`). Os 830 px do resultado do aluno também estão no `TODO.md` (frontend-reviewer, 12.0). Não rebaixam RF.

**Defeitos da lista do frontend-reviewer nas fotos:** nenhum bloqueante.
- A 360 px não há rolagem horizontal nem texto sobreposto.
- Os alvos de toque têm o tamanho de botão do sistema.
- A ação oficial ("Corrigir o gabarito", "Recusar") mostra o que se decide: questão, alternativa de agora e nova, turmas,
  aluno.
- A saída de IA leva "Assistente · correção de objetiva" com o selo IA.
- Os estados vazios dizem o próximo passo.
- O título cortado com reticências em "Atividades da turma" a 360 px já está no `TODO.md` (10.0, rodada 2).

Provas de mutação (cada uma restaurada com `git checkout -- <arquivo>`; a árvore terminou limpa):

| RF | Cláusula removida | Teste que ficou vermelho |
|---|---|---|
| RF4 / regra 70 | `eq(contestacaoDeQuestao.alternativa, alternativa)` em `aceitarAbertas` (`gabarito.repository.ts:181`) | `gabarito.int.test.ts` › "aceita as abertas da questão que marcaram a alternativa nova…" (`expected 3 to be 2`) |
| Regra 10 (isolamento) | `comVinculoConfirmadoDoProfessor(...)` em `aplicacaoNoAlcance` (`gabarito.repository.ts`) | `gabarito.int.test.ts` › "com o vínculo encerrado naquela turma e aberto em outra…" (veio 409 no lugar de 404) |
| RF2 / regra 70 (nada novo ao aluno antes da reaprovação) | `gabaritoDoLote(...)` trocado pelo efetivo, `gabaritoEfetivo(... registrosDaAplicacao(id))`, em `minha-atividade.service.ts:378` | `explicacao.int.test.ts` › "com o recorrigido ainda pendente nada muda para o aluno…" e `recorrecao.int.test.ts` › "o aprovado desatualizado ganha um pendente…" |

### 2. Regras de negócio, casos de borda e critério de pronto

| Item | Situação | Evidência |
|---|---|---|
| Regra: sem `Nota`, aprova-se diagnóstico formativo (D46) | cumprida | Nenhuma escrita em `nota` no diff; o lote é `entrega` de `lote_de_correcao` |
| Regra: o lote aprovado não muda sem nova validação registrada (D56) | cumprida | gatilho adiado 0073 estendido a `substituida` (`correcao-e-atencao.int.test.ts`); `substituicao.int` › "duas validações"; mutação 3 |
| Regra: o gabarito vale em toda turma da atividade; a aplicação seguinte já usa o corrigido | cumprida | `gabarito.int` › "7A, 7B, 7C" e "pelo `:id` da versão adaptada"; `recorrecao.int` › "a versão adaptada aplicada lê o gabarito corrigido do original" |
| Regra: tudo por escola e ano, em turma e disciplina de vínculo confirmado | cumprida | `gabarito.int` › casos 373, 384, 404, 418, 433; `contestacao.int` › 289, 308, 319, 328; mutação 2. A exceção declarada à regra 10, item 4 (o `POST` recorrige turmas de outros professores) está na Tech Spec §5 e é provada em `gabarito.int` › "`GET …/gabarito` traz… das turmas sem vínculo as abertas só em contagem por turma" |
| Borda: gabarito corrigido com contestações abertas na questão | coberta | `gabarito.int` › "aceita as abertas… a de D… não mudam"; foto `contestou--*` |
| Borda: função de correção suspensa | coberta | `gabarito.int` › "com a função suspensa… `esperando_a_funcao`… nenhum lote muda"; `recorrecao.int` › "com a função suspensa… retomada a função, o `encerrar` recorrige" |
| Borda: atividade aplicada em turma de outro professor | coberta | `gabarito.int` › "7A, 7B, 7C" (lista e recorrige); diálogo mostra as turmas (foto `…Corrigir-o-gabarito-nth-0--computador-1.png`) |
| Borda: o professor rejeita o recorrigido | coberta | `recorrecao.int` › "rejeitar o recorrigido deixa o aprovado valendo… o `encerrar` cria outro recorrigido"; `substituicao.int` › 162 |
| Pronto: recorrige em toda turma (original, adaptadas, segunda chamada); "para revisar"; aluno só vê depois da reaprovação; dois registros | cumprido | RF2 acima |
| Pronto: o destaque "errou o que a turma acertou" não existe; "Quase todos acertaram" é por questão | cumprido | RF1 acima |
| Pronto: o aluno contesta uma vez por questão; aceita ou recusa; o aluno lê pela `situacao` | cumprido | RF3 e RF4 acima |
| Pronto: a explicação escrita pela IA nunca aparece ao lado de um gabarito que ela contradiz | cumprido **com exceção registrada** | No diagnóstico e no PDF, cumprido: `explicacao.int` › 110, 138, 157, 286. Fica de fora a versão adaptada **pedida depois** da correção. Ela herda a explicação do original, escrita para o gabarito anterior, e não leva marca. A exceção está declarada na Tech Spec §5.7 e no `TODO.md` (9.0, dono: Arquiteto, antes do piloto). Ver o maior M1 |
| Pronto: todo leitor de lote vê um por aplicação; Semana, governança e arquivo do titular conhecem `substituida` | cumprido | `lote-da-tela.int`, `semana-itens.int`, `governanca.int`, `arquivo-do-titular.int`, `ciclo-de-vida.int` (309 de 309 verdes); `approval.ts` com a variante `substituida` |
| Pronto: a AIA tem as etapas 2 a 6 | cumprido | RF5 |
| Pronto: os e2e `professor-gabarito` e `aluno-contestacao` passam em `chromebook` e `celular` | cumprido | 30 de 30 verdes nos dois perfis (rodados aqui, abaixo) |
| Pronto: o roteiro da demonstração não percorre a correção do gabarito | cumprido | `grep gabarito docs/roteiro-da-demonstracao.md` não acha nada; a 10.0 registrou no documento |
| Roadmap, "Pronto quando": o gabarito corrigido nunca muda o lote aprovado sem nova validação, e o aluno contesta e lê a resposta | cumprido | RF2, RF3 e RF4; mutações 1 e 3 |

### 3. Portão

| Portão | Resultado |
|---|---|
| `npm run typecheck`, `npm run lint`, suíte inteira | não rodados (escopo de funcionalidade completa, D79): esteira conferida no fechamento |
| Testes de unidade de evidência (`correcao-de-objetiva.test.ts`, `lote.test.ts`, `gabarito.test.ts`, `situacao-da-contestacao.test.ts`, `shared/atividade/correcao-e-atencao.test.ts`, `permissao/matriz.test.ts`) | ✅ 131 de 131 |
| Integração, lote 1 (`gabarito.int`, `substituicao.int`, `contestacao.int`, `recusa.int`, `core/db/schema/correcao-e-atencao.int`) | ✅ 99 de 99. A medida deu "30 aplicações de 45 alunos e 20 questões em 344 ms", o que confirma a premissa da Tech Spec §10 (abaixo de 2 s) |
| Integração, lote 2 (`recorrecao.int`, `gabarito-corridas.int`, `explicacao.int`, `lote-da-tela.int`, `correcao.int`, `arquivo-do-titular.int`, `semana-itens.int`, `governanca.int`, `ciclo-de-vida.int`, `artefato.int`) | ✅ 309 de 309 |
| e2e `professor-gabarito.spec.ts` e `aluno-contestacao.spec.ts`, perfis `chromebook` e `celular` (`node tools/ci/e2e.ts --manter-ambiente`) | ✅ 30 de 30 |
| Esteira do GitHub | conferida no fechamento, pelo Orquestrador (D78/D79): não entra no veredito |
| Revisões com veto registradas e aprovadas | ✅ As 13 tarefas têm rodada de todo revisor obrigatório, e a última de cada um é APROVADO. Houve reprovações intermediárias na 1.0, 3.0, 4.0, 5.0, 9.0, 11.0 e 12.0, todas fechadas |
| Revisão da spec (`revisao-spec.md`) | ✅ APROVADA na rodada 5 |
| Commits de código sem `(tarefa N.0)` nem `(correção …)` | nenhum |

Nota: para fotografar, a vitrine foi montada sobre a web deste checkout. Pela própria tela, a professora corrigiu a questão
1 de A para B, e o aluno contestou a questão 1 (B) e a questão 2 (C). Tudo isso aconteceu no banco de teste
(`educa-teste`), que não é versionado. Nenhum arquivo do repositório mudou além deste.

### 4. Achados

**Críticos**
- Nenhum.

**Maiores**
- **M1.** A explicação da IA contradiz o gabarito na versão adaptada pedida depois da correção.
  - Onde: `packages/core/src/atividade/adaptacao.command.ts` e `minha-atividade.service.ts:403`.
  - O defeito: a adaptação pedida depois de corrigir o gabarito herda a explicação do original, escrita para o gabarito
    anterior. No diagnóstico dessa aplicação, `corrigida = gabarito !== doArtefato[indice]` é falso, porque o artefato
    adaptado já nasce no efetivo. O aluno pode ler, ao lado de "A resposta é: B", uma explicação que defende A. Isso
    contradiz o critério de pronto "a explicação… nunca aparece ao lado de um gabarito que ela contradiz".
  - Atenuantes: a exceção está declarada na Tech Spec §5.7 e no `TODO.md` (9.0, dono: Arquiteto, antes do piloto). A versão
    adaptada nasce pendente e só chega ao aluno com a aprovação do professor (regra 70, item 3), e é dado sintético até o
    piloto.
  - Correção: a adaptação descarta (ou marca) a explicação das questões que têm `gabarito_corrigido` no original, com um
    caso em `explicacao.int.test.ts` que peça a adaptada **depois** da correção.
- **M2.** A AIA da correção contradiz o código sobre aprovar lote pendente com a função suspensa.
  - Onde: `docs/aia/correcao-de-objetiva.md`, 1.7 e 1.9.
  - O defeito: a AIA diz que o lote pendente não pode ser aprovado durante a suspensão. O código, o teste
    (`correcao.int.test.ts`), `EFEITO_DA_SUSPENSAO` na governança e a decisão 14 de `docs/mvp-rapido.md` dizem que pode. A
    etapa 6.5, escrita nesta spec, descreve o código sem resolver a contradição.
  - Atenuantes: o texto da etapa 1 é de 05/10, anterior à F6d. A 13.0 achou a contradição e a registrou no `TODO.md` (dono:
    Joaquim, antes do primeiro aluno real).
  - Correção: o Joaquim decide qual dos dois vale, e a AIA (1.7, 1.9 e 6.5) e o código passam a dizer o mesmo. Conferir a
    mesma frase nas AIAs da adaptação e das outras funções.

**Menores** (não mudam o veredito; o Orquestrador os leva ao `TODO.md` no fechamento, e os que já estão lá aparecem na
seção 6)
- `apps/api/src/artefato/artefato.repository.ts` (`correcoesDoGabarito`) não tem limite, mas o contrato do
  `GET /v1/artefatos/:id` corta em 1000 correções (20 × 50). Acima disso, a leitura dá 500. O `TODO.md` dizia "a 6.0
  limita", e a 6.0 não limita. É improvável na prática. Correção: `limit` igual ao teto do contrato, com um caso de teste.
  Dono: Implementador.
- `e2e/professor-gabarito.spec.ts` corre sobre a API simulada na página (`AssistenteApiMock`). O caminho
  corrigir → recorrigir → "nasce pendente" é provado na API só por integração (`gabarito.int`, `recorrecao.int`), e a foto
  desta rodada o mostrou na tela real. O conformidade-reviewer da 10.0 pediu que o e2e da 10.0 fosse citado junto dos
  testes da 6.0 para o "nasce pendente". Está citado aqui, mas um caso contra a API real fecharia o ponto. Dono: quem tocar
  o spec.
- `tools/vitrine/` e `e2e/support/governanca.ts` (`loteAprovado`): a semente da escola cheia continua incoerente, apesar do
  `TODO.md` mandar resolver "antes da validação da F6d". A foto `aluno--…--computador.png` diz "Você respondeu 0 de 4" e
  "Você acertou 3 de 4"; a do professor diz "Acerto médio 3 de 4" com "0 de 1" e "em branco 1" por questão. A semente
  também não tem gabarito corrigido nem contestação: esta rodada os produziu à mão. Dono: Arquiteto.
- `apps/web/src/areas/aluno/contestacao/contestacao.ts:47`: o fim de `recusada_e_corrigida`, "a alternativa que você
  marcou", ficou ambíguo ao lado de "Você marcou". O frontend-reviewer da 11.0 pediu a correção antes desta validação, e
  ela não foi feita. É texto. Dono: Arquiteto, com o `cenarios.md` §4.

**Positivos**
- O `cenarios.md` traz a prova de mutação esperada para cada cenário. Isso tornou as três mutações desta rodada diretas.
- O alcance é conferido antes de tudo, com teste da entrada que daria o código específico (a alternativa do gabarito, a
  questão inexistente): quem está de fora sempre recebe `NAO_ENCONTRADO`.
- A autoria da aceita automática é estrutural: o gatilho 0074 assina com o `corrigido_por`, e não depende de disciplina.
- A premissa de carga da §10 (abaixo de 2 s em request) foi medida e confirmada em teste.

### 5. Conclusão

Os cinco RF estão atendidos, cada um com código e teste efetivo, e os quatro com tela foram vistos na escola cheia e na
vazia, a 1366 e a 360 px. O RF2 e o RF4 foram exercitados pela própria tela: correção do gabarito, recorrigido pendente
com o aprovado valendo, contestação aceita pela correção e recusa com justificativa obrigatória. As três mutações nos
pontos de maior risco ficaram vermelhas. Os 569 testes de evidência rodados passaram. Não há crítico.

O veredito é APROVADA COM RESSALVAS por dois maiores, ambos registrados com dono e nenhum silencioso.
- M1, a explicação da versão adaptada pedida depois da correção: é a única parte do critério de pronto cumprida com
  exceção, e a aprovação humana da versão adaptada a atenua.
- M2, a AIA × o código na suspensão: é contradição de documento, anterior à spec, que a 13.0 achou.

Nenhum dos dois bloqueia a próxima funcionalidade. O caminho até APROVADA:
1. Corrigir o M1 por `corrigir`, com o caso de teste descrito.
2. O Joaquim decide o M2, e a AIA e o código passam a dizer o mesmo.

### 6. Pendências herdadas

**Commits `Fora do processo:`:** nenhum, conferido com
`git log origin/develop..HEAD -i --grep='^Fora do processo:'` nos caminhos de código.

**Recomendações dos revisores, todas já no `TODO.md` com dono** (seções "Da correcao-e-atencao", linhas 5103 a 5261).
As principais:

Volume, consulta e índice:
- Os números da governança não fecham com um recorrigido (`Governanca.tsx:91-92`, `Painel.tsx:138-139`; Arquiteto).
- `recalcularLote` faz um `UPDATE` por aluno e não confere a contagem (`encerramento.ts`/`correcao-de-objetiva.repository.ts`;
  Implementador).
- Os índices `(escola_id, substitui_id)` e `(escola_id, atividade_aplicada_id, id)` parcial em `entrega` (Implementador,
  quando o volume pedir).
- O teto de 700 da lista de contestações e o campo `truncada` (Arquiteto, antes do piloto).
- O `Promise.all` do `meuDiagnostico` e da contagem de abertas (quem mexer em `CorrecaoService.read`).

Runbook e processo:
- O bloco SQL da volta do código (`docs/runbook.md`, 5.0) não aguenta rodar duas vezes, e a ordem do "anote os ids" está
  trocada (Arquiteto).
- `tools/processo/mutacoes.ts` passa o nome do caso cru ao `-t` (Orquestrador, correção de processo).

Tela e texto:
- `Aprovar` rola a 1366 × 768 desde antes da F6d (`docs/interface.md` R10; desenho do Arquiteto). O quadro do recorrigido
  piora a rolagem e, no celular, fica sob a barra presa.
- O diálogo do gabarito não traz o enunciado das alternativas; as frases "Confira abaixo" e a do `CONFLITO` sem "e nada
  foi aprovado"; o termo novo no diálogo (11.0) (Arquiteto, `cenarios.md` §4).
- Os textos da contestação para o aluno: mostrar a alternativa contestada, dizer o gabarito na folha, avisar que só se
  contesta uma vez, e o "Conteste no resultado da atividade" sem link (Arquiteto e pedagogia).

Medição, retro e AIA:
- A medição do p95 de `correcao.gabarito.duracao` no primeiro uso real, o número de turmas por atividade numa escola de
  60 turmas, e a correção do gabarito no cenário k6 (Validador). Ficam abertas: não há uso real nem cenário de carga
  nesta spec, e a medida de 344 ms em 30 aplicações cobre a premissa de hoje.
- A contagem "1 contestação" em turma pequena (retro, privacy-guardian).
- O que a AIA deixou marcado **[advogado]**, **[Joaquim]** e **[pendente]** (6.8; Joaquim, antes do primeiro aluno real).
- A ligação da geração de objetiva à AIA da correção (Joaquim, antes de aprovar modelo real).

**Push:** o `estado.md` registra que a spec anda só local desde a 10.0, porque o token do `gh` é inválido. A esteira do
commit validado depende do push, que o Orquestrador confere no fechamento.
