# Tarefa 5.0 — Aplicar no papel com discursiva e imprimir a folha das discursivas, à parte

**Funcionalidade:** assistente-e-papel-na-discursiva · **Depende de:** 1.0
**Subagentes obrigatórios:** `tenancy-guardian`, `infra-guardian`, `privacy-guardian`
**Porte:** grande

## Objetivo

A atividade com discursiva aplica no papel, sem correção cega; as versões embaralham só as objetivas; o caderno por aluno leva só as objetivas e aponta a folha das discursivas; e `GET …/papel/discursivas.pdf` devolve uma cópia sem nome, nos limites do PDF.

## Contexto necessário

- `techspec.md` §4 (aplicar, `cadernos.pdf`, `discursivas.pdf`), §5.4 ("Imprimir"), §6, §7c (caminho quente)
- `prd.md` RF4, §7
- `cenarios.md` §1 RF4 (todas), §2 (`discursivas.pdf`)
- `revisao-spec.md`, rodada 3: a query desconhecida é `404` sem tomar vaga; as métricas com atributo próprio
- `.claude/rules/10`, `20` (item 7: o PDF sem pessoa), `80` (o PDF das 7h20)
- Código: `apps/api/src/atividade/prova-no-papel/prova-no-papel.controller.ts`, `.service.ts` (`cadernos`), `cadernos-em-pdf.ts`, `limite-do-pdf.ts`, `distribuicao.ts`; `apps/api/src/atividade/atividade-aplicada/` (o `MODO_INVALIDO` do papel com discursiva)
- Da 1.0: `correcaoCega` do `aplicarAtividadeRequestSchema` não tem mais padrão (chega `undefined` quando ausente; o banco grava `true`). No papel com discursiva, o serviço passa `false` e recusa o `true`

## Subtarefas

- [ ] 5.1 — Aplicar: o papel com discursiva vale; `correcaoCega: true` no papel é `ENTRADA_INVALIDA`, ausente grava `false`; sem objetiva, `versoes = 1`
- [ ] 5.2 — Versões e caderno só com objetivas, com a linha que aponta a folha; sem objetiva, `cadernos.pdf` é `404`
- [ ] 5.3 — `discursivas.pdf`: o gerador (pautas, rubrica só com `mostrarRubrica`, `setImmediate`), `LimiteDoPdf`, `no-store`, a métrica com atributo próprio, o `404` sem discursiva ou com query
- [ ] 5.4 — O conjunto da leitura ganha a folha da mista
- [ ] 5.5 — A medida da §1 RF4 num caso de `discursivas-em-pdf.test.ts` que imprime os números sem afirmar tempo de parede (o modelo é o de 20 discursivas da F6c, em `pdf-do-artefato.test.ts`); os números neste documento
- [ ] 5.6 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/api/src/atividade/atividade-aplicada/atividade-aplicada.service.ts` | alterado |
| `apps/api/src/atividade/discursiva/aplicar-com-discursiva.int.test.ts` | alterado |
| `apps/api/src/atividade/prova-no-papel/prova-no-papel.controller.ts` | alterado |
| `apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts` | alterado |
| `apps/api/src/atividade/prova-no-papel/distribuicao.ts` | alterado |
| `apps/api/src/atividade/prova-no-papel/cadernos-em-pdf.ts` | alterado |
| `apps/api/src/atividade/prova-no-papel/cadernos-em-pdf.test.ts` | alterado |
| `apps/api/src/atividade/prova-no-papel/discursivas-em-pdf.ts` | novo |
| `apps/api/src/atividade/prova-no-papel/discursivas-em-pdf.test.ts` | novo |
| `apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts` | alterado |
| `apps/api/src/atividade/prova-no-papel/aplicar-no-papel.int.test.ts` | alterado |
| `apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| §1 RF4 "Papel com discursiva aplica" | integração | `MODO_INVALIDO` cai; `correcaoCega: true` é `ENTRADA_INVALIDA`; ausente grava `false` | o default do banco é `true` | |
| §1 RF4 "3 objetivas, 2 discursivas e 2 versões" | integração | só as objetivas embaralham; sem objetiva, `versoes: 2` recusa | as discursivas são 4 e 5 nas duas | |
| §1 RF4 caderno e folha de resposta | unidade e integração | só objetivas, com "As questões 4 e 5…"; sem objetiva, `404` |  | |
| §1 RF4 o conteúdo de `discursivas.pdf` | unidade e integração | sem nome no texto nem em `Title`/`Author`; `no-store`; pautas | 30 alunos e uma cópia; `mostrarRubrica` dos dois lados; limite fora do múltiplo da pauta | |
| borda: redação com motivador de 5.000 | unidade | tema, gênero e motivador impressos |  | |
| §1 RF4 `?versao=1` | integração | `404`, sem tomar vaga |  | |
| §1 RF4 `429 PDF_OCUPADO` | integração | os três limites | a vaga presa pela primeira | |
| §1 RF4 a leitura da mista | unidade | a mesma taxa de leitura | a posição das bolhas com 2 versões | |
| §1 RF4 a métrica | integração | duração, atraso e recusa com o atributo próprio; só ids |  | |
| §1 RF4 a medida | medida | os números neste documento | nenhum tempo de parede na CI | |
| §2 `discursivas.pdf` | integração | `404` sem tomar vaga | vínculo encerrado nela e aberto noutra | |

## Como testar

- PDF: `apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts › o download não fica em cache…` (224) e `› o texto do PDF… não tem a explicação…` (175); a vaga, `› dois do mesmo usuário, com a instância em 2…` (309).
- Aplicar: `apps/api/src/atividade/discursiva/aplicar-com-discursiva.int.test.ts` (o caso da linha 107 se inverte).
- Peças: `apps/api/test/atividade.fixture.ts`; o sorteio das versões injetado, nunca o `sorteadorDeProducao`.
- Comando: `npx vitest run --project integracao apps/api/src/atividade/prova-no-papel/`.
- Armadilha: nenhum teste da CI afirma tempo de parede; a medida fica no repositório (pergunta 13), com o pior caso (20 discursivas no teto, a redação de 5.000, 45 cadernos).

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

## Fora do escopo desta tarefa

A presença (6.0). As telas (11.0). A linha 62 do `docs/lgpd.md` é da 8.0, para esta correr ao lado da 3.0 e da 4.0.

## Divergências resolvidas nesta tarefa

Por quem implementa.

## Mutações

Por quem implementa.

## Recomendações sem aplicar

Por quem implementa.
