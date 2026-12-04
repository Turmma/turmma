# Achados das revisões — `tasks/prd-correcao-e-atencao/13_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-04 06:38:43 · `tasks/prd-correcao-e-atencao/13_task.md`

VEREDITO: APROVADO

A tarefa 13.0 só altera documentação. Conferi as afirmações das etapas 2 a 6 de `docs/aia/correcao-de-objetiva.md` contra o código, e as que conferi estão certas:
- **Nomes de auditoria:** `gabarito.corrigido`, `contestacao.recusada`, `funcao.suspensa` e `funcao.retomada` existem em `packages/core/src/auditoria/acoes.ts`.
- **Métricas:** `correcao.gabarito.duracao` e `correcao.gabarito.recorrigidas` existem em `metrics.ts`.
- **Relatório por modelo:** `TAREFAS_SEM_CHAMADOR = ['relatorio_da_correcao']`, ou seja, ninguém chama essa tarefa.
- **Suspensão:** `esperando_a_funcao` existe. Contestar e recusar não consultam a suspensão.
- **Textos de tela citados:** `AVISO_DA_SAIDA_DA_ABA`, o aviso de `AntesDeComecar.tsx`, o de `ContestacoesDaQuestao.tsx` e `textoDoGabaritoCorrigido` existem com o texto citado.
- **Lote pendente durante a suspensão:** pode ser aprovado, como diz o caso de `correcao.int.test.ts:396`.

Nenhum dos documentos alterados propõe nota, conceito ou sugestão de nota em discursiva, nem decisão automática sobre o aluno. Também não há indicador por professor.

Caminhos de escrita em Nota: nenhum. A tabela `Nota` não existe (D46). A AIA não abre caminho novo. A R15 aponta `mvp-tables.int.test.ts` e o caso "só uma pessoa aprova…" de `correcao.int.test.ts`. Todos com autor humano? sim, porque não há escrita.

Decisão autônoma sobre aluno: ausente. A rotina que encerra a prova só cria lote pendente. Na correção do gabarito, quem aceita as contestações e assina a decisão é o professor que corrigiu. O lote recorrigido de outra turma nasce pendente, e só o professor daquela turma o aprova.

Aprovação registrada: ok. O lote recorrigido nasce pendente e reabre os destaques. A decisão gera dois registros de validação, e `substituida` só existe com o registro (migration 0073). A exceção da D47 não aparece neste fluxo.

Supervisão do tutor: ok. A tarefa não toca o Tutor.

Autonomia declarada e visível: sim. O cabeçalho da AIA dá o nível 2 ("executa e avisa"), igual ao de `FUNCOES`.

Bloqueantes: nenhum.

O lote pendente pode ser aprovado com a função suspensa, e isso não é bloqueante. Quem aprova continua sendo uma pessoa, o que a regra 70 permite. O conflito é com a decisão do Joaquim registrada em 1.7 e 1.9, não com a regra. A etapa 6.5 descreve o que o código faz e deixa a escolha com ele, e há a linha no `TODO.md`.

Recomendações:
1. **Seção 6.2, o modelo que escreve o gabarito não fica preso à AIA.** Hoje `problemasDaCadeiaDeAprovacao` só exige que a AIA cite `provedorId:modelo` em tarefas de função de alto risco. `gerar_atividade_objetiva` pertence a `conversa_e_ferramentas`, então quem escreve o gabarito, que é o maior risco desta AIA (R1), pode ser aprovado sem aparecer nela. A AIA já diz isso. Falta uma linha no `TODO.md` ligando a geração de objetiva a esta AIA, ou um motivo para não ligar.
2. **Seção 6.1, a leitura "por artefato".** Cada artefato tem um autor só. Uma lista de gabaritos corrigidos por artefato, mostrada à coordenação, vira na prática uma lista nominal do professor (regra 70, item 8; D45). Quando a consulta marcada como **[pendente]** for escrita, ela deve somar por escola para a coordenação e deixar o recorte por artefato para a operação da Turmma ou para o próprio autor. Se a coordenação puder abrir o nominal, deve haver auditoria. Vale anotar isso na própria pendência.
3. **Seção 1.9, item 1, ainda diz "Foi o que o MVP implementou", o que é falso.** A tarefa preservou a etapa 1 de propósito e marcou a contradição em 6.5. Quando o Joaquim decidir, a frase precisa ser corrigida no mesmo passo, e a das outras AIAs também, como o `TODO.md` já prevê.
4. **`docs/aia/README.md`, parágrafo depois da tabela.** O parêntese inserido deixou a frase longa. Vale dividi-la em duas na próxima edição.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-04 06:38:46 · `tasks/prd-correcao-e-atencao/13_task.md`

VEREDITO: APROVADO

Escopo: respeitado. As subtarefas 13.1 a 13.6 estão feitas. As alterações em `docs/lgpd.md`, `cenarios.md`, `docs/aia/README.md` e `TODO.md` fecham itens do `TODO.md` que já tinham como dono "quem implementar a 13.0". Nada avança sobre a AIA do diagnóstico (F6e).

Aderência à Tech Spec: ok. A §7b pede duas coisas e as duas estão feitas:
- O alcance de um professor corrigir o gabarito na turma de outro está em R3, seção 4.1.
- A premissa do `blur` no ChromeOS foi resolvida pelo pior caso na seção 5.3, coerente com a D88 e com `AVISO_DA_SAIDA_DA_ABA`.

A etapa 6.5 mostra que 1.7 e 1.9 contradizem o código: o lote pendente pode ser aprovado com a função suspensa (`correcao.int.test.ts:396`, `EFEITO_DA_SUSPENSAO`). A tarefa não decidiu nada em silêncio. Registrou a contradição para o Joaquim decidir, deixou a etapa 1 intacta e pôs a linha no `TODO.md`.

Portão local: carimbo válido (typecheck, lint, segredo, dependências, unidade, alvo).

Bloqueantes: nenhum.

Conferi por amostragem as citações das etapas 2 a 6 e todas estão na árvore. Entre elas:
- `TAREFAS_SEM_CHAMADOR`, `MAXIMO_DE_LOTES_NO_HISTORICO = 10`, `FRACAO_QUE_E_QUASE_TODOS = 0.9` com mínimo de 5, e `BOLINHA_VAZIA_ATE = 0.15`.
- Os nomes dos casos citados entre aspas, por exemplo "linha toda vazia: branco, sem conferência", "só uma pessoa aprova…" e "D46 e D55: não existe tabela…".
- Os textos de tela (`AntesDeComecar.tsx:79`, `ContestacoesDaQuestao.tsx:23`), as ações `gabarito.corrigido` e `contestacao.recusada` em `acoes.ts`, e as métricas em `metrics.ts:312,316`.

Recomendações:
1. `docs/aia/correcao-de-objetiva.md:642-643`: "A correção é síncrona; acima de 2 s vai para fila" se lê como algo que o sistema já faz. Não faz: `gabarito.service.ts` não tem desvio para fila, e a §10 da Tech Spec marca isso como premissa NÃO VERIFICADA, um plano caso a medida passe de 2 s. A subtarefa 13.6 pede que cada frase sobre o sistema bata com o código. Sugestão de texto: "medida entre 370 e 550 ms (6.0); se passar de 2 s, a recorreção passa a ir para fila (§10)".
2. `tasks/prd-correcao-e-atencao/13_task.md`, "Arquivos previstos": a tabela traz só a AIA. Faltam `docs/lgpd.md`, `cenarios.md`, `docs/aia/README.md` e `TODO.md`, que também mudaram. Vale listá-los, com o item do `TODO.md` que motivou cada um, para a validação achar a origem.
3. `docs/aia/correcao-de-objetiva.md:18-20`: o cabeçalho "Alcance deste rascunho" ainda diz que o papel com foto "reabre esta AIA antes do PRD do F6". O texto vem de antes e a frase seguinte o corrige. Agora que as etapas 2 a 6 cobrem a F6b, vale enxugar o cabeçalho para não ter duas versões.
4. `docs/aia/correcao-de-objetiva.md:683-686`: a contradição da suspensão vale também para a frase de 1.9 nas outras AIAs. O `TODO.md` já registra isso. Convém deixar claro que, até o Joaquim decidir, a fonte que vale para quem implementa é o código e o `EFEITO_DA_SUSPENSAO`, e não 1.7.

## test-engineer · 1ª rodada · APROVADO · 2026-12-04 06:39:06 · `tasks/prd-correcao-e-atencao/13_task.md`

VEREDITO: APROVADO

**Cenários exigidos.** A tarefa só mexe em documentos, então os testes são de revisão, mais a conferência de que cada afirmação aponta para algo que existe no código:
- As etapas 2 a 6 estão preenchidas, e o que depende de advogado está marcado.
- Cada frase que descreve o sistema cita o arquivo ou o caso de teste que a prova, e esse arquivo ou caso existe e diz o que a frase afirma.
- A premissa do `blur` foi resolvida (5.3).
- Os nomes de métrica e de ação de auditoria vêm do código, e não da memória de quem escreveu.
- Nada em `apps/*/src` nem em `packages/*/src` mudou, então não há mutação a provar.

**Cobertos:**
- As três linhas da tabela de testes da `13_task.md` agora têm o caso preenchido: "etapas 2 a 6" com 6.8, "cada afirmação" com o parágrafo ou a coluna "Prova" de 6.5, e "a etapa 5" com 5.3. As três batem com o texto de `docs/aia/correcao-de-objetiva.md`.
- Conferi com `git grep` que os 15 casos de teste citados pelo nome existem com o texto citado. Entre eles: `gabarito.int.test.ts:93` e `:326`, `recorrecao.int.test.ts:97`, `:200`, `:301` e `:388`, `correcao.int.test.ts:396` e `:405`, `bolinhas.test.ts:32`, `correcao-de-objetiva.test.ts:165` e `mvp-tables.int.test.ts:1211`.
- Os 18 identificadores citados existem na árvore. Exemplos: `TAREFAS_SEM_CHAMADOR`, `EFEITO_DA_SUSPENSAO`, `AVISO_DA_SAIDA_DA_ABA` e `decidirQuestao`.
- Os nomes de métrica e de auditoria estão no código: `gabarito.corrigido` e `contestacao.recusada` em `acoes.ts:917` e `:932`; `correcao.gabarito.duracao` e `correcao.gabarito.recorrigidas` em `metrics.ts:312` e `:316`. O rótulo `escola_id` sozinho aparece em `gabarito.int.test.ts:262`.
- A migration `0073_gabarito_corrigido.sql` existe.
- A permissão `governanca` / `suspender_funcao` e a rota `funcoes/:chave/suspender` estão em `governanca.controller.ts:48-49`.
- Os números da etapa 2.5 batem com os testes: 200 e 120 folhas em `conjunto-gerado.test.ts`; 18 e 14 fotos reais em `folhas-reais.test.ts`.
- Os textos citados estão no código: a frase de antes da prova em `AntesDeComecar.tsx:79` e `e2e/aluno-prova.spec.ts:107`; o aviso da saída da aba em `aprovar.ts:387`; o aviso da justificativa em `ContestacoesDaQuestao.tsx:23`.
- Em 6.3, "contestada ou não" é o caso de `Contestar.test.tsx:378`.
- Em R12, o arquivo do titular traz a contestação, o lote substituído e o gabarito corrigido no arquivo do professor (`arquivo-do-titular.int.test.ts:1666`, `:1693` e `:1710`).
- Em R13, a governança conta o lote substituído como aprovado por pessoa (`governanca.int.test.ts:162`).
- Em 6.5, o encerramento com a função suspensa está em `atividade.int.test.ts:531` e `encerrar-provas.int.test.ts:359`.
- A seção "Mutações" diz "Sem mutação", com o motivo, e o `--faltando` deu zero. O `git diff` confirma que nenhum arquivo de código mudou.
- A pendência do `TODO.md` sobre o transferido no `cenarios.md`, que eu tinha aberto na 8.0, rodada 2, foi resolvida: a linha diz que a afirmação vem de regra anterior e que o caso do transferido não tem teste próprio no arquivo do titular. O texto é honesto e bate com 4.3 da AIA.

**Bloqueantes:** nenhum.

**Recomendações:**
1. Em `docs/aia/correcao-de-objetiva.md`, 6.5, a linha "Contestar e recusar" afirma que os dois continuam com a função suspensa, mas a prova é só a leitura de `contestacao.service.ts`. O caso citado, `recusa.int.test.ts:383`, insere a suspensão depois de a contestação existir e só prova a `aceita_esperando`. Nenhum caso contesta nem recusa com a função já suspensa. Fica para a retro: ou escrever esse caso, ou dizer na coluna "Prova" que a afirmação vem da leitura do código. Isso pesa porque a mesma seção pede ao Joaquim que decida a contradição com 1.7 e 1.9.
2. Na mesma tabela, duas linhas também se apoiam na ausência de uma checagem, e não em um teste: "Lote já aprovado continua valendo" e "Papel: ler, conferir, lançar" (que cita `prova-no-papel.service.ts`). Vale a mesma marca de "leitura do código" da recomendação 1.
3. Em 4.2, a frase "quem aprovou" atribuída a `correcao.int.test.ts` não cita o caso pelo nome. Citar, como as outras mitigações fazem, facilita a conferência da validação.
