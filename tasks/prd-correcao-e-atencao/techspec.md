# Tech Spec — Correção e atenção (F6d: a correção)

**PRD:** `tasks/prd-correcao-e-atencao/prd.md` (RF1 a RF5; Turmas é a F6e, `tasks/prd-atencao-na-turma/prd.md`)
**Status:** implementada em 04/12/2026 (aprovada na revisão da spec, rodada 5, `revisao-spec.md`)

Decidido pelo Joaquim (01/12/2026): o corte, o PRD §8 e §10, e o RF4.

## 1. Resumo da abordagem

O gabarito corrigido é um **registro à parte** (`gabarito_corrigido`), por questão do artefato **original**: o do
modelo fica, e o gabarito **efetivo** é o último registro da questão, valendo para o original e as adaptadas. **Cada lote guarda o gabarito com que foi
corrigido.** `corrigirLote` passa a **corrigir ou recorrigir** o lote desatualizado: o pendente no lugar; o
aprovado com um lote novo que o **substitui** e, aprovado, o passa a `substituida`. Aceitar a contestação **é** corrigir o gabarito. Sem IA.

## 2. Módulos afetados

| Módulo | O quê |
|---|---|
| `packages/core/src/db/schema`, `packages/core/src/atividade` | §3; `corrigirLote`, `gabaritoEfetivo`, `gabaritoDoLote`, `loteDaTela`; destaques (RF1) |
| `packages/shared` | contratos, `substituida`, matriz, classificação, códigos |
| `apps/api/src/atividade` (`correcao`, `contestacao`, `minha-atividade`, `atividade-aplicada`) | §4 |
| `artefato`, `semana`, `titular`, `governanca`; `apps/web`; `docs/aia/correcao-de-objetiva.md` | §5.7, §5.8; §8; RF5 |

## 3. Modelo de dados

```
entrega              + estado 'substituida'; gabarito smallint[]? (só lote, gravado em todo lote novo; nulo = o do
                       artefato, lote de antes da F6d); substitui_id uuid? → entrega (mesma escola e aplicação)
                       sai o único "um lote não rejeitado por aplicação"; entram, parciais: um pendente e um aprovado por aplicação
gabarito_corrigido   id uuid uuidv7(), escola*, ano*, artefato* (o original), questao* (1–20), alternativa* (0–3),
                     anterior* (0–3), corrigido_por*, corrigido_em*      índice (escola_id, artefato_id, questao, id)
contestacao_de_questao  id uuid uuidv7(), escola*, ano*, atividade_aplicada*, aluno*, questao* (1–20),
                     alternativa* (0–3, a que o aluno acha certa), criada_em*, estado* (aberta | aceita | recusada),
                     decidida_por?, decidida_em?, justificativa? (8–500, só na recusada), gabarito_corrigido_id? (só na aceita)
                     unique (escola_id, atividade_aplicada_id, aluno_id, questao); índices (escola_id, atividade_aplicada_id, estado)
                     e (escola_id, aluno_id)
atividade_aplicada   + índice (escola_id, artefato_id)
```

- Checks: `substitui_id` e `gabarito` só em lote; `substituida` guarda `decidida_por` e `decidida_em` da aprovação; a
  contestação decidida tem autor e data; `aceita` ⇔ `gabarito_corrigido_id`; `recusada` ⇔ justificativa.
- FKs compostas com escola e ano (também `gabarito_corrigido_id`); a contestação para a tentativa, `on delete cascade`. Autor pelo gatilho
  `exigir_equipe_da_escola`, sem FK: a eliminação do professor não apaga o gabarito que vale.
- **A aceita assina com o autor da correção** (bloqueio da 7.0, alternativa A, decidida pelo Joaquim em 04/12). Na contestação
  `aceita`, `decidida_por` é o `corrigido_por` do `gabarito_corrigido` ligado, **também se ele foi eliminado depois**; o
  banco confere a igualdade, e não a equipe de hoje. Migration `0074` (da 7.0), à mão: o gatilho
  `contestacao_de_questao_decidida_por_da_equipe` passa a valer só sem `gabarito_corrigido_id` (`WHEN (NEW.decidida_por IS
  NOT NULL AND NEW.gabarito_corrigido_id IS NULL)`, a recusada, como hoje); entra o gatilho de restrição
  `contestacao_de_questao_aceita_pelo_autor_da_correcao`, `AFTER INSERT OR UPDATE OF escola_id, ano_letivo_id,
  decidida_por, gabarito_corrigido_id`, `WHEN (NEW.gabarito_corrigido_id IS NOT NULL)`, com uma função que exige o
  `gabarito_corrigido` da mesma escola e ano, com esse id e `corrigido_por = NEW.decidida_por`; senão, `check_violation`
  (23514) com essa restrição, sem valor na mensagem. O check `contestacao_de_questao_decisao_registrada` não muda. O
  `corrigido_por` já foi conferido como equipe quando o registro entrou (`gabarito_corrigido_corrigido_por_da_equipe`), e
  nenhum caminho o altera depois. A aceita da 6.0 (`gabarito.repository.ts`) já grava `decidida_por` = `corrigido_por` = o
  usuário da sessão. O id do eliminado fica em mais uma linha, como no `gabarito_corrigido` e na auditoria; o aluno não o
  vê (§7, D85), e o arquivo do titular já o deixa `fora`.
- Migration à mão: checks com `NOT VALID` e `VALIDATE`; os dois índices parciais criados
  antes de o antigo sair. Sem `CONCURRENTLY`: `entrega` e `atividade_aplicada` têm centenas de linhas por escola (a
  tarefa registra a contagem). `validacao_do_lote` não muda; o `apresentado` (`jsonb`) ganha campos opcionais (§4).

- O gatilho adiado `entrega_lote_aprovado_com_validacao` (D56) vale também para o lote `substituida`: a migration refaz o gatilho e a função
  `exigir_validacao_do_lote_aprovado` com `estado in ('aprovada', 'substituida')`. O lote que uma pessoa aprovou e que uma correção nova trocou
  não existe sem o registro da validação, nem por SQL direto (regra 70, itens 1, 3 e 6).

## 4. API

| Método | Rota | Papel | Entrada | Saída |
|---|---|---|---|---|
| GET | `/v1/atividades-aplicadas/:id/gabarito` | professor | — | por questão: o gabarito do artefato, o efetivo, as correções (quem, quando) e as contestações abertas; por aplicação do artefato (original e adaptadas): **só** turma e estado do lote; as abertas das turmas sem vínculo dele, só a contagem |
| POST | `…/:id/gabarito` | professor | `questao`, `alternativa` | por aplicação: `recorrigida`, `esperando_a_funcao` ou `sem_lote` |
| POST | `…/:id/encerrar` | professor | como hoje | também recorrige o lote desatualizado |
| GET | `…/:id/correcao` | professor | — | o lote da tela (§5.8) + `gabaritoDesatualizado`, `porQuestao[].quaseTodosAcertaram`, `recorrecao` (as questões; com `substitui`, os alunos que mudaram, antes e agora), as contestações abertas por questão |
| GET | `…/:id/contestacoes` | professor | — | id, aluno (id, nome), questão, alternativa, estado, justificativa, datas; até 35 × 20, sem página |
| POST | `/v1/contestacoes/:id/recusar` | professor | `justificativa` | a contestação |
| POST | `…/:id/contestacoes` | aluno | `questao`, `alternativa` | 201, a contestação |
| GET | `…/:id/meu-diagnostico` | aluno | — | o gabarito do lote vigente; por questão, `gabaritoCorrigidoEm` e a contestação dele (estado, justificativa, `criada_em`, `decidida_em`, `situacao`, §5.5); `explicacao` opcional (§5.7) |

A lista das atividades da turma ganha `gabaritoDesatualizado` e a contagem de abertas. O `apresentado` (D56) ganha
`porQuestao[].quaseTodosAcertaram` e, no recorrigido, `recorrecao` com as questões (antes e depois), `substitui` e
**quantos** mudaram: nem quem, nem acertos. Matriz: `gabarito.ler`, `gabarito.corrigir`, `contestacao.ler`,
`contestacao.recusar` (professor `turma_vinculada`), `minha_atividade.contestar` (aluno); coordenação e rede `nunca`.
Códigos novos: `JA_CONTESTADA`, `CONTESTACAO_JA_DECIDIDA`, `GABARITO_JA_E_ESTE`.

**A lista de contestações no teto (8.0).** Nada limita a turma a 35 alunos (a medida da §7c usa 45), e o contrato aceita no máximo 700 itens. O `GET …/contestacoes` responde no máximo 700, **as abertas primeiro** e, em cada grupo, por questão, nome e id: o que fica de fora é o já decidido, nenhuma aberta some enquanto houver decidida no lugar dela, e recusar uma traz a próxima. O aluno continua lendo a dele no `meu-diagnostico`.

**O gabarito pela rota (6.0).** No `GET …/gabarito`, a turma de cada aplicação vem em `turmaId` e `turmaNome`, para a tela listar as turmas pelo nome antes de confirmar. No `POST`, a aplicação cujo lote vigente **já está** no gabarito que passou a valer (o aprovado de antes de um recorrigido rejeitado, ou o pendente que a suspensão deixou para trás e a correção alcançou de volta) responde `recorrigida`: nada é escrito nela, e ela fica fora de `aplicacoesRecorrigidas` na auditoria e da contagem da métrica. **Na tela (10.0):** o contrato não muda. O `sem_lote` junta a aplicação aberta e a encerrada sem resposta, e a tela diz uma frase só para as duas (não se expõe, da turma sem vínculo, se a prova dela está aberta: §5, exceção à regra 10, item 4); o `recorrigida` se distingue pelo `estadoDoLote` do `GET` relido depois do `POST` (`pendente`, para revisar; `aprovada`, o lote já estava no gabarito). Textos em `cenarios.md` §4, "Estados".

**`quaseTodosAcertaram` e o destaque (3.0; D88).** `porQuestao[].quaseTodosAcertaram` é booleano e vem em toda questão do lote novo (o gravado antes da F6d não o tem: o campo é opcional no contrato). É `true` com
`FRACAO_QUE_E_QUASE_TODOS` (0,9) dos corrigidos acertando e ao menos `MINIMO_DE_CORRIGIDOS_PARA_QUASE_TODOS` (5) corrigidos; o corrigido é o denominador, não a turma. A função `quaseTodosAcertaram` (`packages/core`) é a única que o calcula, e
o `GET …/correcao` e o `apresentado` o recebem de `resumoDoLote`. `destaquesDaTentativa` não recebe mais o lote nem compara o aluno com os colegas: `acertosDoLote`, `errouOndeATurmaAcertou` e as constantes
`MINIMO_DE_QUESTOES_QUE_A_TURMA_ACERTOU` e `FRACAO_DE_ERROS_ONDE_A_TURMA_ACERTOU` saem. Como a questão anulada só causava o `padrao_de_erro` por esse caminho, saem também a frase "Questão anulada conta como erro: se este
destaque vem dela…" e a pista "Há questão anulada: pode ser a sua decisão" (`EXPLICACAO_DO_PADRAO_COM_ANULADA`, `PISTA_DO_PADRAO_COM_ANULADA`); a coluna "Anuladas" fica. O padrão de erro diz "A mesma alternativa em todas as questões respondidas."

**A `recorrecao` (5.0).** É a diferença entre o gabarito do lote e o de **base**: o do lote aprovado que ele substitui (`substitui_id`) ou, sem aprovado a substituir (o pendente recalculado antes da primeira aprovação, ou o lote que nasceu no gabarito já corrigido), o do artefato. As questões são as que diferem, em ordem de número, cada uma com o autor e a hora da última correção que a deixou na alternativa de agora (`registrosDaAplicacao`, que passou a trazer o nome e a hora); a questão corrigida e devolvida à alternativa da base não aparece, e **sem diferença não há `recorrecao`** (nem no `GET` nem no `apresentado`). Quem mudou de acerto só existe com `substitui`, é contado **contra o aprovado** (acertos diferentes nos dois lotes) e vai só no `GET`; o `apresentado` leva as questões, `substitui` e `mudaram`. A `recorrecao` do lote já aprovado continua no `GET`, lendo o lote `substituida`.

## 5. Fluxo

**Alcance antes de tudo** (regra 10, item 6): em toda rota, o alcance (escola, ano em curso, vínculo confirmado aberto na
turma e na disciplina; para o aluno, o da F6, §5.2) vem antes de qualquer conferência de valor ou de estado, e o de fora
recebe `NAO_ENCONTRADO`.

**Exceção declarada à regra 10, item 4, na correção do gabarito (6.0).** O alcance é conferido na aplicação do `:id`. Dela, o `POST` segue para **todas as aplicações do mesmo artefato na escola**, também nas turmas em
que quem corrige não tem vínculo: recorrige o lote delas e aceita as contestações abertas da alternativa nova. É o que o PRD, seção 6, pede (o gabarito é da atividade, e não da turma). Dessas turmas, o `GET` devolve só o id
da aplicação, a turma, o estado do lote e a contagem de contestações, sem aluno; o lote que nasce ali fica pendente até a aprovação de quem dá a aula. Escola e ano continuam os do contexto em toda consulta.

1. **Corrigir o gabarito** (síncrono, uma transação). O `:id` precisa ter lote, senão `NAO_ENCONTRADO`; questão fora da atividade, `ENTRADA_INVALIDA`. Trava o artefato
   original (`for update`); relê o efetivo (igual, `GABARITO_JA_E_ESTE`); trava as aplicações do original e das adaptadas,
   por id: **as encerradas em `for update`, as abertas em `for share`**, que convive com a resposta e o começar da prova e
   ordena com o encerrar. Grava `gabarito_corrigido`; as abertas da questão **com a alternativa nova**, em todas essas aplicações, viram
   `aceita` (as de outra alternativa seguem abertas, para a recusa); `corrigirLote` em cada encerrada, pelo estado relido depois da trava; e, na mesma transação, a auditoria `gabarito.corrigido`, depois da recorreção porque
   leva a lista das aplicações em que um lote foi escrito. A suspensão da função é consultada antes de a transação abrir, para não pedir outra conexão com as travas na mão; a aplicação sem lote a escrever responde
   `sem_lote` também com a função suspensa.
2. **`corrigirLote`**, com a aplicação travada. Lê o pendente, o aprovado e o efetivo. Vigente no efetivo: nada. Função suspensa: nada, como hoje. O pendente
   desatualizado é travado, o estado relido, e recalculado no lugar (correções e `gabarito` trocados; aberturas perdidas;
   `substitui_id` mantido). O aprovado desatualizado, sem pendente, ganha um pendente com `substitui_id`. Sem lote,
   o de hoje. `historicoAprovado` ganha `excetoAplicacao` e, aqui e na abertura do destaque, `antes = criadaEm` do lote: um corte só,
   que lê o lote aprovado **naquele instante** (`aprovada` ou `substituida` decidida antes do corte, menos a substituída
   cujo substituto foi aprovado antes dele).
3. **Aprovar** (`aprovarLote`): se substitui, na mesma transação e **antes** de aprovar o novo, o anterior passa a
   `substituida` (`where estado = 'aprovada'`); auditoria `lote.aprovado` com `substituiu`. Os destaques se abrem de novo.
4. **Rejeitar** o recorrigido: o aprovado continua; `gabaritoDesatualizado` fica verdadeiro e oferece "Corrigir de novo".
5. **Contestar.** Trava a aplicação em `for share`; exige correção do aluno em lote `aprovada`, a questão na atividade e
   a alternativa diferente do gabarito do lote. Se o efetivo já difere do lote e é a alternativa marcada, nasce `aceita`, com o
   último `gabarito_corrigido`, assinada pelo autor dele (`decidida_por` = `corrigido_por`, `decidida_em` = o `now()` do
   insert), também se ele foi eliminado ou desativado: quem decidiu foi quem corrigiu (§3). Nunca o professor da turma nem o
   usuário da sessão. Sem `gabarito_corrigido` na questão nasce `aberta`, mesmo que o gabarito do lote difira do artefato e
   ela marque o efetivo: a `aceita` exige o registro que a assina (`contestacao_de_questao_aceita_com_gabarito`). É ramo defensivo: o modelo de dados
   de hoje não produz lote com gabarito diferente do artefato sem registro na questão.
   `insert … on conflict do nothing`; sem linha, `JA_CONTESTADA`. A `situacao`, na leitura, pela alternativa
   marcada: aceita e no lote vigente, `aceita_valendo`; aceita e só no efetivo, `aceita_esperando`; aceita e em nenhum,
   `aceita_corrigida_de_novo`; recusada e no lote vigente, `recusada_e_corrigida`; senão, o estado.
6. **Recusar.** `update … where estado = 'aberta'`; sem linha, `CONTESTACAO_JA_DECIDIDA`; auditoria
   `contestacao.recusada`, só ids.
7. **Leitores do gabarito.** `gabaritoDoLote` no lote, na abertura do destaque, em `meu-diagnostico` e no miolo;
   `gabaritoEfetivo` no miolo, no PDF e na visualização do artefato (`ConteudoDoArtefato.tsx`, o gabarito anterior riscado),
   em `conferencia.ts` (`exigirAdaptacaoFiel`) e na adaptação (`adaptacao.command.ts`, que manda o efetivo). **A explicação
   da IA não acompanha o gabarito corrigido:** onde o gabarito lido difere do artefato, `meu-diagnostico` não a traz (o
   aluno lê "O gabarito desta questão foi corrigido por um professor da escola"), o PDF a omite e a visualização a marca
   "escrita para o gabarito anterior"; a citação (D6) fica. `ArtefatoResponse` ganha o efetivo e as correções. Conferir com
   `grep -rn '\.gabarito\b\|explicacao'`.

   **O que o PDF e a adaptação fazem (9.0).** O PDF não imprime a explicação de nenhuma questão (só o enunciado, as alternativas, a página citada e, à parte, o gabarito): o que muda nele é a página do gabarito, que passa a dizer o
   efetivo (`PdfOptions.gabaritoEfetivo`, que o service preenche), e o teste prova que nenhuma explicação sai no arquivo. A versão adaptada **pedida depois** da correção não herda a explicação escrita para o gabarito
   anterior (o gabarito do artefato dela já é o efetivo, e a regra acima não a alcançaria): na questão que não está mais no gabarito do modelo, a adaptação não manda a explicação ao modelo e grava no lugar a frase fixa "O gabarito
   desta questão foi corrigido por um professor da escola, e a explicação escrita pela IA para o gabarito anterior foi retirada.", também por cima do que o modelo devolver (`semAExplicacaoDoGabaritoAnterior`, correção
   `2026-12-04-explicacao-na-adaptada`). O modelo **vê a frase fixa como entrada**, no campo `explicacao` daquela questão, e não um campo vazio. Ela fica gravada no dado: mudar o texto da frase depois não alcança as versões já gravadas. A questão devolvida à alternativa do modelo fica com a explicação. A correção que chega **enquanto o modelo gera** a versão deixa o gabarito dela no de antes, e `exigirAdaptacaoFiel`, relido
   com o artefato travado, a recusa com `IA_SAIDA_INVALIDA`.
8. **Leitores do estado.** O **lote da tela** (`loteDaTela`) é o pendente, senão o aprovado, senão o rejeitado mais novo;
   nunca o substituído: `loteMaisNovo` e `loteDaAplicacao` passam a ele, e a Semana (`semana.repository.ts`) também. Os
   que filtram `aprovada` (desempenho, Tutor, `minha-atividade`, Analista) não mudam; o histórico com corte muda (§5.2). A governança conta
   `aprovada` e `substituida` como aprovadas por pessoa; o `geradoPorIa` não conta o recorrigido. O arquivo do titular
   mostra o substituído como "substituída por nova correção", com os números (foi aprovada). O rótulo "Substituída" entra
   em toda tela que mostra o estado: onde o estado sai na `ApprovalLine` (a Governança e "O que o Assistente fez"), pela
   variante `substituida` do tipo `Aprovacao` (`approval.ts`), com quem aprovou, a data e "substituída por nova correção",
   em família `info`, nunca `erro` nem o texto da aprovada.

   **O contrato do lote da tela** (`ESTADOS_DO_LOTE_DA_TELA`: `pendente`, `aprovada`, `rejeitada`) vale para o `entrega` do `GET …/correcao` e o da lista da turma, e a web não tem ramo para `substituida` nessas telas (o `Aprovar.tsx` e o `AtividadesDaTurma.tsx` não a leem). A Semana mostra **um item de correção por aplicação**, o do `loteDaTela`, no dia em que esse lote nasceu. O filtro "Estado" da governança oferece as quatro opções de sempre (o `SegmentedControl` vai até quatro): `?estado=substituida` é ignorado, e a linha substituída aparece em "Todos", com o texto da variante `substituida`.


## 6. Isolamento

Tabela nova com `escola_id` e `ano_letivo_id`, FK composta, só repository com `requireEscolaId()`; nenhuma `@Unscoped`.
Casos, com a entrada que daria o código específico: `cenarios.md` §2.

## 7. Dado pessoal

| Item | Resposta |
|---|---|
| Campos novos | em `docs/lgpd.md`: a contestação, `trabalho_do_aluno`; o gabarito corrigido, `registro_de_decisao` (vigência + 5 anos), como a `entrega` |
| Log e métrica | só ids e códigos; a justificativa nunca. As métricas do PRD §9 só por escola e artefato, nunca por professor (D45, D64) |
| Auditoria | `gabarito.corrigido` (artefato, questão, antes, depois, aplicações recorrigidas, contestações aceitas), `contestacao.recusada` (ids), `lote.aprovado` + `substituiu`: a "alteração de nota" da regra 20, item 10 |
| Provedor externo e outros usos | nenhum; a contestação não vai ao Tutor, ao Analista, a prompt nem a indicador por aluno (regra 70, itens 4d e 7) |
| Arquivo do titular | `contestacao_de_questao` nas duas versões (PRD §8): questão, alternativa, estado, datas, justificativa; `decidida_por` e `gabarito_corrigido_id` `fora`. `gabarito_corrigido` no arquivo do professor, como ato dele, e nunca no do aluno |
| Autorização e DTO | a da `correcao` (o professor, com o nome do aluno) e a da F6 (o aluno, só a dele, sem quem decidiu) |

## 7b. Conformidade CNE

Alto risco; sem IA. Corrigir o gabarito é ato humano; o recorrigido **nasce pendente**, com validação própria (regra 70,
itens 1, 3 e 6; D56). A explicação da IA não fica ao lado de um
gabarito que ela contradiz (§5.7), também na versão adaptada pedida **depois** da correção, que nasce com a frase fixa
no lugar dela (§5.7, "O que o PDF e a adaptação fazem"). A contestação é o caminho do art. 20. A AIA (RF5) escreve as etapas
2 a 6, com o escopo de um professor corrigir a atividade aplicada na turma de outro, e resolve na etapa 5 a premissa do
`blur` no ChromeOS (F6, `validacao.md` §6).

## 7c. Carga e falha

| Item | Resposta |
|---|---|
| Caminho quente | **a prova**: a correção trava a aplicação aberta de outra turma, em `for share`, que não para a resposta nem o começar (§5.1); o encerramento lê o efetivo, pelo índice |
| Carga | rara; o encerramento automático da mesma atividade espera a correção. Mede a duração (`correcao.gabarito.duracao`) e as aplicações recorrigidas (`correcao.gabarito.recorrigidas`, contador à parte porque não cabe no mesmo instrumento), por escola; acima de 2 s na tarefa, vai para fila (§10). Medido na 6.0, no caso `a medida` de `gabarito.int.test.ts` (30 aplicações aprovadas de 45 alunos e 20 questões): entre 370 e 550 ms na máquina de desenvolvimento |
| Rate limit | `POST …/contestacoes`, 30/min **por aluno** (`rl:contestacao`, 429); o resto, o por usuário |
| Corridas e índices | `cenarios.md` §3; `EXPLAIN` na tarefa |
| Migration e volta | o `substituida` é dado que o código de antes não lê. A expansão (esquema, enum, rótulo, `loteDaTela`) vem antes; só a tarefa da aprovação o grava. "Voltar o código depois da N.0" no runbook: devolver o anterior a `aprovada` e rejeitar o novo, à mão; o recorrigido ainda `pendente` fica fora do bloco (o banco exige autor para a rejeição, e o bloco não é uma pessoa) |
| Dependência cai | banco: nada grava; Redis: a aprovação responde `CONFLITO`, como hoje. Prazo ou conexão: a tela relê. Sem alerta novo |

## 8. Frontend

- **Aprovar** (`Aprovar.tsx`): no relatório por questão, "Quase todos acertaram" e "Corrigir o gabarito"; o diálogo
  (ação oficial) mostra a questão (pelo número e pela habilidade: o enunciado não vem, porque o contrato do `GET …/gabarito` não o traz), o gabarito de agora e o novo, as turmas, as contestações que serão aceitas e as que ficam abertas, e fica
  ocupado durante a recorreção. O recorrigido traz no alto o que mudou, com a lista de quem mudou recolhida. Por questão,
  as abertas, com "Aceitar" (o mesmo diálogo) e "Recusar" (aluno, questão e justificativa, com o aviso e a prévia do que o
  aluno lê). Os destaques abertos na tela valem para o lote em que foram abertos: o recorrigido é outra entrega, e cada um
  se abre de novo (D56). A lista de quem mudou não usa biblioteca de virtualização: acima de 60 linhas, `content-visibility`
  do CSS. **A página de `Aprovar` já rolava a 1366 × 768 antes desta spec** (R10 de `docs/interface.md`; o
  `e2e/professor-aprovar.spec.ts` nunca chamou `paginaNaoRola`): o que esta spec acrescenta é medido por si, e o desenho da
  tela que cabe na janela fica fora dela, no `TODO.md` (triagem da 10.0, 02/12). O diálogo de corrigir o gabarito e o de
  recusar cabem na janela a 1366 × 768 e rolam por dentro, sem rolagem de lado nem no diálogo nem na página, a 1366 e a 360 px.
- **Atividades da turma**: "Correção para revisar"; "Corrigir de novo" pelo `gabaritoDesatualizado`; a contagem de abertas.
- **Aluno** (`Atividade.tsx`): "Contestar" por questão, marcando a alternativa; o texto pela `situacao`.
- Os estados, a tabela código → frase → ação, os textos e os textos que a regra nova desmente (`como-estou-indo.ts:15`,
  `aprovar.ts:54-90`, `shared/atividade/correcao.ts:19`, `docs/interface.md` 1.4 e 1.9, a galeria): `cenarios.md` §4.
  E2e nos perfis `chromebook` e `celular`.

**Onde mora a contestação do aluno (12.0).** A peça, as frases e os testes ficam em `apps/web/src/areas/aluno/contestacao/` (`Contestar.tsx`, `contestacao.ts`), porque `areas/aluno` já tinha os 25 arquivos de produção da trava
de pasta (`tools/guardas/tamanho-das-pastas.test.ts`). A pergunta "o pedido ficou em dúvida?" e o aviso dela (`isSalvamentoIncerto`, `AVISO_DE_SALVAMENTO_INCERTO`) saíram da área do professor para `apps/web/src/api/client.ts`, e as duas áreas
a usam.

## 9. Testes e conformidade

`cenarios.md`. Regras 10, 20, 70, 40 e 80: §5 a §7b. Sem desvio.

## 10. Premissas não verificadas

⚠️ NÃO VERIFICADO: a correção síncrona abaixo de 2 s com ~30 aplicações (regra 00, item 4). A tarefa mede; acima, a
correção grava e responde, e a recorreção vai a um job da fila `normal`, por aplicação, com o mesmo miolo.

## 11. Riscos técnicos

Leitor do gabarito esquecido: o `grep` da §5.7.
