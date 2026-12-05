# Tech Spec — Discursiva e redação (F6c)

**PRD:** `tasks/prd-discursiva-e-redacao/prd.md` (RF1, RF2, RF3a, RF4, RF7 a RF17; o resto é da F6f)
**Status:** rascunho

Decidido pelo Joaquim (05/12/2026), nas perguntas desta Tech Spec: (1) o corte em F6c e F6f; (2) a volta do código depois da
F6c sem pouso separado, com runbook.

## 1. Resumo da abordagem

A discursiva entra num campo novo do conteúdo (`discursivas`), **ao lado** de `questoes`: os cerca de vinte leitores do
gabarito (correção, relatório, contestação, papel, Tutor, F6d) seguem lendo uma lista só objetiva. Resposta e correção da
discursiva moram em duas tabelas novas; `resposta_atividade` e `correcao` seguem sem coluna de texto (guarda da D55). Nenhum
código de IA importa as tabelas novas, provado por guarda estática e por teste de ponta a ponta. O sistema só organiza
(contagem, em branco, ordem cega); o lote é o da objetiva, e aprovar passa a exigir as discursivas corrigidas.

## 2. Módulos afetados

| Módulo | Novo ou alterado | O quê |
|---|---|---|
| `packages/shared/src/assistente/conteudo.ts`, `atividade/discursiva.ts` | alterado, novo | contratos da §3 e da §4, numeração, `emBranco` |
| `packages/core/src/db/schema/`, migration `0075` | novo e alterado | §3 |
| `packages/core/src/atividade/encerramento.ts`, `correcao-de-objetiva.ts` | alterado | `total = 0`; "em branco" com discursiva |
| `apps/api/src/artefato/` | alterado | escrever à mão, trava da edição; PDF, conferência e adaptação levam as discursivas |
| `apps/api/src/atividade/discursiva/` | novo | resposta do aluno, correção, reabertura |
| `apps/api/src/atividade/minha-atividade/`, `atividade-aplicada/`, `correcao/` | alterado | prova com discursivas, opções de aplicar, trava da aprovação, resultado |
| `apps/api/src/tutor/turno.command.ts` | alterado | número de discursiva não é questão para o Tutor |
| `leitura-do-titular.ts`, `classificacao.ts`, `tools/guardas/discursiva-fora-da-ia.test.ts` | alterado, novo | §7 e §7b |
| `apps/web/src/areas/professor/` (Criados, Artefato, Aplicar, Aprovar, Corrigir) e `areas/aluno/` (Atividade, ProvaEmFoco) | alterado e novo | §9 |

## 3. Modelo de dados

**Conteúdo (`artefato.conteudo`, `tipo` continua `atividade_objetiva`, §11).**

```
discursivas?  [1..20]  { formato 'discursiva' | 'redacao', enunciado ≤1200 (o tema, na redação ≤600),
                         genero? ≤80, textoMotivador? ≤3000 (só redação), habilidade nullable,
                         limiteDeCaracteres (100..1500; redação 500..5000), rubrica }
rubrica       { criterios [1..6] { nome ≤80, niveis [2..6] { nome ≤40, descricao ≤400 } } }
```

`questoes` aceita 0 itens; `questoes + discursivas` vai de 1 a 20; a `redacao` vem sozinha. O número visto é
`questoes.length + índice + 1`: as discursivas vêm depois das objetivas, e "embaralhar questões" embaralha só as objetivas.

**Tabelas novas** (escola e ano em todas; FK composta para `tentativa_atividade`, `on delete cascade`, como
`resposta_atividade`):

```
resposta_discursiva   escolaId*, anoLetivoId*, atividadeAplicadaId*, alunoId*, numero smallint (1..20),
                      texto text (check char_length ≤ 5000), sequencia bigint, respondidaEm
                      unique (escola, ano, aplicação, aluno, numero)
correcao_discursiva   escolaId*, anoLetivoId*, atividadeAplicadaId*, alunoId*, numero, versao smallint,
                      niveis smallint[] null (um índice de nível por critério; nulo = em branco),
                      devolutiva text null (≤ 3000), cega boolean, corrigidaPor uuid NOT NULL, corrigidaEm,
                      aprovadaEm null, validacaoId null (FK validacao_do_lote)
                      unique (escola, aplicação, aluno, numero, versao)
                      unique parcial (escola, aplicação, aluno, numero) where aprovada_em is null
atividade_aplicada    + mostrar_rubrica boolean default true, + correcao_cega boolean default true,
                      + semente_da_cega uuid default gen_random_uuid() (nunca sai da API)
correcao              check de contagem aceita total = 0 (atividade só discursiva)
```

Gatilhos: `correcao_discursiva_corrigida_por_da_equipe` (como `correcao_destaque_aberto_por_da_equipe`);
`correcao_discursiva_aprovada_imutavel` (aprovada não muda nem some, fora a cascata); `validacao_do_lote_discursivas_corrigidas`
(toda resposta não vazia das tentativas do lote tem correção). Migration `0075`, aditiva.

## 4. API

| Método | Rota | Papel | Entrada | Saída |
|---|---|---|---|---|
| POST | `/v1/artefatos/a-mao` | professor | turma, disciplina, título, `discursivas` | o artefato |
| PUT | `/v1/artefatos/:id/discursivas` | professor | a lista inteira de `discursivas` | o artefato; `CONFLITO` se aplicado ou adaptado |
| POST | `/v1/atividades-aplicadas` (existe) | professor | + `mostrarRubrica`, `correcaoCega` | como hoje |
| GET | `/v1/atividades-aplicadas/:id/prova` (existe) | aluno | — | + `discursivas` (sem rubrica se `mostrarRubrica` falso) e o texto salvo |
| PUT | `/v1/atividades-aplicadas/:id/discursivas/:numero` | aluno | `texto`, `sequencia` | `{ sequencia }`; `TEXTO_ACIMA_DO_LIMITE`, `TEMPO_ESGOTADO` |
| GET | `/v1/atividades-aplicadas/:id/discursivas/:numero/respostas` | professor | — | `{ cega, revelada, respostas[{ posicao, texto, emBranco, correcao?, aluno? }] }` |
| PUT | `/v1/atividades-aplicadas/:id/discursivas/:numero/respostas/:posicao` | professor | `niveis`, `devolutiva`, `reabrir?` | a correção; `NIVEL_INVALIDO`, `CONFLITO` |
| POST | `/v1/entregas/:id/aprovar-lote` (existe) | professor | como hoje | + `DISCURSIVAS_PENDENTES` |
| GET | `/v1/atividades-aplicadas/:id/meu-diagnostico` (existe) | aluno | — | + `discursivas` da última versão aprovada |

`posicao` é o lugar na ordem `md5(semente_da_cega || aluno_id)`; sem a semente, não leva ao aluno. `aluno` (id e nome) só
vem com `cega` falso ou `revelada` (toda resposta não vazia de todas as discursivas do lote corrigida). `GET :id/correcao`
ganha `discursivasPendentes` por número.

## 5. Fluxo

1. **Escrever.** À mão (redação ou discursivas), ou acrescentando discursivas a uma atividade gerada, até a primeira aplicação
   ou adaptação. O `PUT` trava o artefato `for update` e confere as duas na mesma transação.
2. **Aplicar.** Online. Papel com discursiva: `MODO_INVALIDO` até a F6f. A adaptação copia as discursivas sem o modelo.
3. **Responder.** O web grava 3 s depois da última tecla, ao sair do item e ao enviar (no máximo a cada 3 s), com a
   fila e o espelho da objetiva. O `PUT` segue a ordem de `MinhaAtividadeService.responder` e
   grava com `on conflict … where excluded.sequencia > sequencia`.
4. **Encerrar.** `corrigirLote` cria o lote como hoje; a atividade só discursiva tem `correcao` com `total = 0` e sem
   habilidade. `em_branco` (D33) é a prova inteira em branco, objetivas **e** discursivas. A fala da entrega e a fila do
   início dizem quantas discursivas esperam (`falaDaEntrega`, `fila-do-professor.ts`).
5. **Corrigir.** Questão por questão. Salvar faz upsert na versão pendente; a versão aprovada só muda com `reabrir`.
6. **Aprovar.** `aprovarLote` trava a aplicação, confere pendentes (`DISCURSIVAS_PENDENTES`), grava a validação com
   `apresentado.discursivas = { corrigidas, emBranco, cega, corrigidasPor[] }` e marca `aprovada_em` e `validacao_id` nas
   versões pendentes, na mesma transação.
7. **Reabrir (RF16).** `PUT … reabrir: true` numa versão aprovada cria a versão seguinte, pendente, e um lote pendente que
   substitui o aprovado (`createLote` com `substituiId`, o caminho do gabarito corrigido da F6d), recorrigindo as objetivas
   (mesmo resultado). O aluno lê a última versão aprovada até a reaprovação. Auditoria `correcao_discursiva.reaberta`.

## 6. Isolamento

Escopo pelo contexto, no repository, como `MinhaAtividadeRepository`: escola e ano do token; turma e disciplina de vínculo
confirmado (professor); a própria tentativa (aluno). Testes (precedente `atividade-isolamento.int.test.ts`): ids da escola B,
de turma alheia, de vínculo encerrado e de outro aluno dão 404 igual a id inexistente; repository com escola ou ano trocados
não acha nada.

## 7. Dado pessoal

| Item | Resposta |
|---|---|
| Campos novos (`docs/lgpd.md`, na 1.0) | o texto da resposta; nível e devolutiva com autor e hora; a linha "Resposta de avaliação" deixa de dizer "sem texto" |
| Log | só ids; nunca texto, devolutiva nem nível (`guardas/log-sem-dado-pessoal`) |
| Auditoria | reabertura (por alvo, sem texto); aprovação já audita |
| Provedor externo | nenhum (§7b) |
| Retenção | `trabalho_do_aluno` (`classificacao.ts`), saem em cascata com a tentativa no expurgo e na eliminação |
| Arquivo do titular | as duas tabelas, nas versões do aluno e da coordenação (sem conta ativa); a correção só aprovada, como `correcao` hoje; sem `corrigida_por` (D85) |
| Autorização por objeto | aluno: a própria tentativa; professor: vínculo confirmado na turma e disciplina da aplicação |
| DTO de saída | os da §4; nunca `semente_da_cega`, nem aluno na correção cega |

O espelho em `sessionStorage` guarda o texto não confirmado, como a alternativa: some ao fechar a aba e ao confirmar.

## 7b. Conformidade CNE

Proibido à IA (D55). Garantias: (a) a guarda falha se as duas tabelas forem importadas fora de
`apps/api/src/atividade/discursiva/`, do titular, da retenção e do schema (o que pega `ia/`, `tutor/`, `assistente/` e o worker); (b)
teste de ponta a ponta com o adaptador falso: o aluno escreve uma frase sentinela, a prova encerra, o professor corrige, o
Tutor e o Assistente rodam na turma, e nenhuma entrada de `execucao_agente`, nenhum log e nenhum `apresentado` contém a
sentinela; (c) `correcao_discursiva.corrigida_por NOT NULL` com o gatilho da equipe: não existe linha sem pessoa;
(d) `mvp-tables.int.test.ts` segue valendo como está. A aprovação humana é a do lote (D56).

## 7c. Carga e falha

| Item | Resposta |
|---|---|
| Caminho quente | prova (`docs/infra.md` §3.3) |
| Manhã de segunda | 35 alunos em redação: até 20 `PUT`/min cada, corpo ≤ 20 KB; abaixo de `LIMITE_REQ_USUARIO_MIN` (120) e do corpo global (1 MB, sem mudar) |
| Fila e rate limit | nenhuma fila (gravações curtas); o limite global por usuário e por escola, sem teto próprio |
| Corridas | Texto em duas abas: vale a maior `sequencia`. Correção × aprovação: as duas travam a aplicação `for update`; a correção depois da aprovação, sem `reabrir`, recebe `CONFLITO`. Duas correções da mesma resposta: índice parcial único e upsert. Edição × aplicar: as duas travam o artefato. Ordem forçada e mutação: `cenarios.md` §3 |
| Índices | os únicos começam pela escola; `correcao_discursiva (escola, aplicação, numero)` para a tela de correção |
| Migration e volta | o código de antes da F6c não lê `discursivas` (`strictObject`) nem `total = 0`. Sem pouso separado (Joaquim, 05/12/2026): o runbook ganha "Voltar o código depois da F6c" (apagar antes as atividades com discursiva, que até o piloto são sintéticas) |
| Erro que não diz se gravou | prazo do navegador, conexão ou API caída nos dois `PUT`: "pode ter gravado", o texto fica no espelho e a tela repete com recuo (a `sequencia` e o upsert tornam a repetição inofensiva). `TEXTO_ACIMA_DO_LIMITE` e `CONFLITO` vêm antes de gravar |
| Métrica e carga | latência e erro dos dois `PUT` no painel da prova; o cenário da prova ganha a redação (35 alunos a cada 3 s, a API cai 30 s): zero texto perdido, fila vazia em 60 s |

## 8. Uso de IA

Nenhum caso novo: a F6c não chama modelo. O Assistente na discursiva é da F6f.

## 9. Frontend

Telas (`docs/interface.md` ganha "Discursiva e redação" na 3.0, que é dono de medida e texto):

- **Escrever à mão** (em Criados) e o **editor da discursiva** no artefato: enunciado, habilidade (`HabilidadeDaQuestao`),
  limite e rubrica. Depois de aplicar, só leitura.
- **Aplicar** (`AplicacaoDoArtefato.tsx`): os dois interruptores só com discursiva; o papel desligado com a frase do porquê.
- **Aluno** (`Atividade.tsx`, `ProvaEmFoco.tsx`): área de texto com contador ("faltam N caracteres"), "Salvando…" e "Resposta
  salva" só com a confirmação; a rubrica num bloco recolhível; a redação com tema, gênero e texto motivador; sem "Pedir ajuda
  ao Tutor" (RF10).
- **Corrigir** (rota nova, a partir de Aprovar): o texto, e ao lado a rubrica (um grupo de rádio por critério) e a devolutiva,
  "Salvar e ir para a próxima", "7 de 32"; a 360 px, empilhado. **Aprovar** diz "Faltam N discursivas" junto do botão
  travado e, aprovado, oferece "Corrigir de novo".
- **Resultado do aluno**: o texto, a rubrica com o nível marcado e a devolutiva, assinada; sem total.

Tudo vem das rotas da §4. Textos que a mudança desmente, trocados pela tarefa que toca o arquivo: `AtividadesDaTurma.tsx:146`,
`aprovar.ts:269`, `falaDaEntrega`; e o Tutor pausado em `aprovar.ts:141,151` (`TODO.md`).

## 10. Testes

Unidade: schemas, numeração, `emBranco`, posição cega. Integração: rotas, gatilhos, aprovação, reabertura, titular,
expurgo. E2E: o aluno escreve a redação e a rede cai; o professor corrige às cegas e aprova; o aluno lê. Isolamento: §6. Detalhe no `cenarios.md`.

## 11. Conformidade com as regras

| Regra | Como é atendida | Desvio e justificativa | Onde |
|---|---|---|---|
| 60.1 | vocabulário do glossário | o `tipo` segue `atividade_objetiva` com discursivas dentro: renomear muda dois checks e cerca de vinte leitores (trabalho de rename); recusado o `tipo` novo `atividade` | aqui |
| 60.4 | a discursiva termina no sistema, aprovada; o diagnóstico por habilidade segue só objetivo | — | PRD §6 |

## 12. Premissas não verificadas

Nenhuma.

## 13. Riscos técnicos

A aba esquecida num Chromebook compartilhado guarda o texto não confirmado (como a alternativa).
