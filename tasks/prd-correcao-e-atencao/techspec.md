# Tech Spec — Correção e atenção (F6d: a correção)

**PRD:** `tasks/prd-correcao-e-atencao/prd.md` (RF1 a RF5; Turmas é a F6e, `tasks/prd-atencao-na-turma/prd.md`)
**Status:** rascunho

Decidido pelo Joaquim aqui (01/12/2026): o corte da F6e e as respostas do PRD §8 e §10.

## 1. Resumo da abordagem

O gabarito corrigido é um **registro à parte** (`gabarito_corrigido`), por questão do artefato: o que o modelo escreveu
fica, e o gabarito **efetivo** é o último registro da questão. **Cada lote guarda o gabarito com que foi corrigido.** O
miolo que já corrige no encerramento (`corrigirLote`) passa a **corrigir ou recorrigir** o lote desatualizado: o
pendente no lugar; o aprovado com um lote novo que o **substitui** e, aprovado, o passa a `substituida`. Assim todo
leitor de `estado = 'aprovada'` segue vendo um lote por aplicação, o vigente. Aceitar a contestação **é** corrigir o
gabarito. Sem IA.

## 2. Módulos afetados

| Módulo | O quê |
|---|---|
| `packages/core/src/db/schema` | §3 |
| `packages/core/src/atividade` | `corrigirLote` (§5.2), `gabaritoEfetivo`, `gabaritoDoLote`; o destaque sem "errou onde a turma acertou" (RF1) |
| `packages/shared` (`atividade/correcao`, `atividade/prova`, `assistente/entrega`, `permissao`, `privacidade`) | contratos, `ESTADOS_DE_ENTREGA` com `substituida`, motivos, matriz, classificação |
| `apps/api/src/atividade/correcao` | o lote (§4), a aprovação que substitui, o gabarito |
| `apps/api/src/atividade/contestacao` (novo) | as rotas da contestação |
| `apps/api/src/atividade/minha-atividade` | `meu-diagnostico` com o gabarito do lote e a contestação |
| `apps/api/src/governanca`, `apps/api/src/artefato/pdf-do-artefato.ts` | o estado novo nas contagens; o PDF com o gabarito efetivo |
| `packages/core/src/titular`, `apps/web`, `docs/aia/correcao-de-objetiva.md` | §7, §9, RF5 |

## 3. Modelo de dados

```
entrega              + estado 'substituida'; gabarito smallint[]? (só lote; gravado em todo lote novo;
                       nulo = o do artefato, lote de antes da F6d); substitui_id uuid? → entrega (mesma escola e aplicação)
                       sai: o único 'um lote não rejeitado por aplicação'; entram: um pendente por aplicação,
                       um aprovado por aplicação (parciais)
gabarito_corrigido   id, escola*, ano*, artefato*, questao* (1–20), alternativa* (0–3), anterior* (0–3),
                     corrigido_por*, corrigido_em*      índice (escola_id, artefato_id, questao, id)
contestacao_de_questao  id, escola*, ano*, atividade_aplicada*, aluno*, questao* (1–20), motivo*, criada_em*,
                     estado* (aberta | aceita | recusada), decidida_por?, decidida_em?, justificativa? (8–500, só na
                     recusada), gabarito_corrigido_id? (só na aceita)
                     unique (escola_id, atividade_aplicada_id, aluno_id, questao); índice (escola_id, atividade_aplicada_id, estado)
atividade_aplicada   + índice (escola_id, artefato_id)
```

- Motivos: `outra_alternativa`, `mais_de_uma_certa`, `nenhuma_certa`.
- Checks: `substitui_id` e `gabarito` só em `lote_de_correcao`; `gabarito` com o tamanho das questões é conferido na
  escrita (o artefato é `jsonb`); `substituida` tem `decidida_por` e `decidida_em` (os da aprovação, que ficam); a
  contestação decidida tem autor e data, e a aberta não; `aceita` ⇔ `gabarito_corrigido_id`; `recusada` ⇔ justificativa.
- FKs compostas com escola e ano: o gabarito para o artefato; a contestação para a tentativa, `on delete cascade`, e para
  o `gabarito_corrigido`. Autor pelo gatilho `exigir_equipe_da_escola` (`corrigido_por`, `decidida_por`).
- Uma migration à mão, `00NN_gabarito_corrigido`: os checks em tabela existente com `NOT VALID` e `VALIDATE`; os dois
  índices parciais **criados antes** de o antigo sair. `validacao_do_lote` não muda: o lote novo tem a sua, e o
  `apresentado` (`jsonb`) ganha campos opcionais (§4).

## 4. API

| Método | Rota | Papel | Entrada | Saída |
|---|---|---|---|---|
| GET | `/v1/atividades-aplicadas/:id/gabarito` | professor | — | por questão: o gabarito do artefato, o efetivo e as correções (quem, quando); as turmas em que a atividade foi aplicada, com o estado do lote |
| POST | `…/:id/gabarito` | professor | `questao`, `alternativa` | por aplicação: `recorrigida`, `esperando_a_funcao` ou `sem_lote`; `ENTRADA_INVALIDA` se é o efetivo |
| POST | `…/:id/encerrar` | professor | como hoje | também recorrige o lote desatualizado (o "Corrigir de novo") |
| GET | `…/:id/correcao` | professor | — | + `porQuestao[].quaseTodosAcertaram`, + `recorrecao` (as questões corrigidas, de que para que; com `substitui`, cada aluno cujos acertos mudaram, antes e agora), + contestações abertas por questão |
| GET | `…/:id/contestacoes` | professor | — | id, aluno (id, nome), questão, motivo, estado, justificativa, datas |
| POST | `/v1/contestacoes/:id/recusar` | professor | `justificativa` | a contestação; `CONTESTACAO_JA_DECIDIDA` |
| POST | `…/:id/contestacoes` | aluno | `questao`, `motivo` | 201; `JA_CONTESTADA`; `NAO_ENCONTRADO` sem resultado aprovado |
| GET | `…/:id/meu-diagnostico` | aluno | — | o gabarito **do lote vigente**; + por questão, a contestação dele (motivo, estado, justificativa, data) |

O `apresentado` (D56) ganha `porQuestao[].quaseTodosAcertaram` e, no lote recorrigido, `recorrecao` (questões com antes e
depois; `substitui`; `mudaram`, id do aluno e os acertos antes e agora), só ids e números. Ações novas na matriz:
`gabarito.ler`, `gabarito.corrigir`, `contestacao.ler`, `contestacao.recusar` (professor `turma_vinculada`) e
`minha_atividade.contestar` (aluno); coordenação e rede em `nunca`. Códigos novos: `JA_CONTESTADA`,
`CONTESTACAO_JA_DECIDIDA`.

## 5. Fluxo

1. **Corrigir o gabarito** (síncrono, uma transação). Alcance: professor com vínculo confirmado na turma e na disciplina
   da aplicação `:id` (o do `loteDaAplicacao`), que precisa ter lote. Trava, nesta ordem: o artefato (`for update`) e
   **todas** as aplicações dele, abertas também, por id. Grava `gabarito_corrigido`; as contestações abertas da questão,
   em todas as aplicações do artefato, viram `aceita`; auditoria `gabarito.corrigido`; e `corrigirLote` em cada aplicação
   encerrada. A aberta encerra depois com o gabarito efetivo.
2. **`corrigirLote`**, com a aplicação travada. Lê o pendente, o aprovado e o efetivo. Se o vigente tem o gabarito
   efetivo, não faz nada (o encerrar repetido continua idempotente). Se precisa escrever e a função está suspensa, não
   escreve, como hoje. O pendente desatualizado é travado e recalculado no lugar: as correções trocadas, o `gabarito`
   novo, as aberturas de destaque perdidas. O aprovado desatualizado, sem pendente, ganha um lote pendente com
   `substitui_id`. Sem lote, o de hoje, com `gabarito`. O histórico do `fora_do_historico` **exclui a própria aplicação**,
   cujo lote aprovado ainda vale.
3. **Aprovar** (`aprovarLote`, como hoje). Se o lote substitui, na mesma transação e **antes** de aprovar o novo:
   `update … set estado = 'substituida' where id = substitui_id and estado = 'aprovada'` (o índice de um aprovado por
   aplicação recusaria a ordem inversa). A auditoria `lote.aprovado` leva `substituiu`. Todos os destaques do lote novo
   se abrem de novo: a abertura vale para o que foi mostrado.
4. **Rejeitar** o recorrigido (`entrega.decidir`, como hoje): o aprovado continua. Com o gabarito efetivo diferente do
   dele, a atividade oferece "Corrigir de novo".
5. **Contestar.** O alcance do aluno da F6 (§5.2 dela) e a correção dele em lote `aprovada`; `insert … on conflict do
   nothing`; sem linha, `JA_CONTESTADA`. A questão existe na atividade.
6. **Recusar.** O alcance da `correcao` sobre a aplicação da contestação; `update … where estado = 'aberta'`; sem linha,
   `CONTESTACAO_JA_DECIDIDA`; auditoria `contestacao.recusada`, só ids.
7. **Leitores do gabarito.** `gabaritoDoLote(conteudo, entrega.gabarito)` em `lote.ts`, `correcao.service.ts`,
   `minha-atividade.service.ts` e no miolo; `gabaritoEfetivo` no miolo e no PDF do artefato. `conferencia.ts` e
   `relatorio-da-correcao.ts` (sem chamador) não mudam. A tarefa confere com `grep -rn '\.gabarito\b'`.
8. **Leitores do estado.** Os que filtram `aprovada` (desempenho, histórico, Tutor, `minha-atividade`, Analista) não
   mudam: a substituída deixa de valer. As contagens de aprovação da governança (`governanca.repository.ts`,
   `analista.repository.ts:128`) contam `aprovada` e `substituida`: os dois foram aprovados por uma pessoa. Toda tela que
   mostra o estado da entrega ganha "Substituída".

## 6. Isolamento

Tabela nova com `escola_id` e `ano_letivo_id`, FK composta, só repository com `requireEscolaId()`; nenhuma `@Unscoped`.
Professor de outra escola, turma ou disciplina, e aluno de outra turma, de outra escola, sem lote aprovado ou
transferido: `NAO_ENCONTRADO`. A recorreção só alcança aplicações do artefato, da escola e do ano do contexto.
Repository novo, contexto de A com id de B: vazio. Casos: `cenarios.md` §2.

## 7. Dado pessoal

| Item | Resposta |
|---|---|
| Campos novos | as duas tabelas, em `docs/lgpd.md`: a contestação como `trabalho_do_aluno` (classificação e expurgo, os da tentativa); o gabarito corrigido com a retenção do artefato |
| Log, métrica | só ids e códigos; a justificativa nunca (como a da entrega) |
| Auditoria | `gabarito.corrigido` (artefato, questão, antes, depois, aplicações recorrigidas, contestações aceitas), `contestacao.recusada` (ids), `lote.aprovado` + `substituiu`. É a "alteração de nota" da regra 20, item 10 |
| Provedor externo | nenhum |
| Arquivo do titular | `contestacao_de_questao` **nas duas versões** (exceção declarada no PRD §8): questão, motivo, estado, datas, justificativa; `decidida_por` e `gabarito_corrigido_id` `fora`. `gabarito_corrigido` no arquivo do professor, como ato dele: artefato, questão, antes, depois, quando; não vai na versão `coordenacao` de aluno (não é dele). Um caso por versão em `apps/api/test/arquivo-do-titular.int.test.ts` |
| Autorização e DTO | a da `correcao` para o professor, que lê as contestações da aplicação com o nome do aluno; a da F6 para o aluno, que lê só a dele, sem quem decidiu |

## 7b. Conformidade CNE

Alto risco, sem IA nova. Correção de gabarito é ato humano; o lote recorrigido **nasce pendente**, e o aluno não vê nada
novo antes da aprovação, com registro de validação próprio (regra 70, itens 1, 3 e 6; D56). A contestação é o caminho de
contestação do art. 20 e da AIA; a recusa explica. A tarefa da AIA (RF5) escreve as etapas 2 a 6 e resolve na etapa 5 a
premissa do `blur` no ChromeOS (pendência da F6, `validacao.md` §6).

## 7c. Carga e falha

| Item | Resposta |
|---|---|
| Caminho quente | não; o `corrigirLote` está no encerramento da prova, e o que soma lá é uma leitura do gabarito efetivo, pelo índice |
| Carga | rara: corrigir gabarito e contestar são atos de pessoa. Corrigir trava até ~30 aplicações e recorrige ~35 alunos em cada; abaixo de 2 s, síncrono (regra 00, item 4), medido na tarefa |
| Rate limit | `POST …/contestacoes`, 30/min por aluno (`rl:contestacao`, 429); o resto, o por usuário |
| Corridas | `cenarios.md` §3, com ordem forçada e mutação |
| Índices | §3; `EXPLAIN` na tarefa |
| Migration e volta | o `substituida` é dado novo que o código de antes não lê (`z.enum` sem ele). A 1.0 é a expansão: o esquema, o `ESTADOS_DE_ENTREGA` e o rótulo; só a tarefa da aprovação o grava. "Voltar o código depois da N.0" no runbook: voltar para antes da 1.0 com lote substituído exige devolver o anterior a `aprovada` e rejeitar o novo, à mão |
| Dependência cai | banco: nada grava; Redis: a aprovação responde `CONFLITO`, como hoje |
| Erro ambíguo | os códigos novos recusam antes de gravar; prazo ou conexão: "pode ter gravado", a tela relê. Alerta: nenhum novo |

## 8. Uso de IA

Nenhum.

## 9. Frontend

- **Aprovar** (`Aprovar.tsx`): no relatório por questão, a marca "Quase todos acertaram" e "Corrigir o gabarito"; o
  diálogo diz as turmas em que a atividade foi aplicada e o efeito antes de confirmar (ação oficial). O lote recorrigido
  traz no alto o que mudou e quem mudou, antes e agora, e "o resultado anterior vale até você aprovar". Por questão, as
  contestações abertas, com "Aceitar" (o mesmo diálogo, já com a questão) e "Recusar" (justificativa, com o aviso de não
  escrever sobre a pessoa).
- **Atividades da turma**: a recorrigida diz "Correção para revisar", e "Corrigir de novo" vale também para o lote
  desatualizado; a contagem de contestações abertas.
- **Aluno** (`Atividade.tsx`, o resultado): "Contestar" por questão, os três motivos, efeito antes de enviar; depois, o
  estado e a justificativa.
- **Textos que a regra nova desmente**, na tarefa da tela: `como-estou-indo.ts:15`
  (`TEXTO_DA_CONTESTACAO`); `aprovar.ts:54` (o padrão de erro) e as frases da anulada (`aprovar.ts:63-90`, que falam
  da turma acertando); `packages/shared/src/atividade/correcao.ts:19`; `docs/interface.md` 1.4 e 1.9; a galeria
  (`gallery/sections/surfaces.tsx:32`).
- Escola ativa (D87); altura pela casca; textos, estados e 360 px: `cenarios.md` §4.

## 10. Testes

Unidade (destaques, `quaseTodosAcertaram`, `gabaritoEfetivo`, `gabaritoDoLote`), integração (rotas, recorreção,
substituição, isolamento, arquivo do titular, corridas) e e2e (o professor corrige e reaprova; o aluno contesta e lê a
recusa; `chromebook` e `celular`, com axe): `cenarios.md`.

## 11. Conformidade com as regras

Regras 10, 20, 70 e 40: §6, §7, §7b e §10. Regra 80, item 7: §5 e `cenarios.md` §3. Regra 00, item 4: a recorreção é
síncrona, medida na tarefa; acima de 2 s, fila. Sem desvio.

## 12. Premissas não verificadas

Nenhuma.

## 13. Riscos técnicos

- **Leitor do gabarito esquecido**: o aluno veria o gabarito novo com a correção antiga. Cobrem o `grep` da §5.7 e o
  cenário do aluno durante a recorreção.
