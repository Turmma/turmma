# Correção — no papel, o cartão, o painel e a tela do aluno ainda dizem "enviaram", "o Assistente corrigiu" e "na sala"

**Origem:** triagem do Arquiteto de 30/11, item (d) (`tasks/prd-prova-no-papel/techspec.md` §9, "Triagem do Arquiteto das pendências da 15.0, da 17.0 e da 18.0"), e as linhas de `TODO.md` "prova-no-papel, 15.0, conformidade-reviewer, 1ª", "17.0, frontend-reviewer, 1ª" e "17.0, revisor-geral, test-engineer e conformidade-reviewer, 2ª". Os textos finais estão em `tasks/prd-prova-no-papel/cenarios.md` §5 (linhas "Painel" e "Aluno").
**Subagentes obrigatórios:** `frontend-reviewer`, `conformidade-reviewer`, `test-engineer`, `revisor-geral`, `tenancy-guardian`, `privacy-guardian`, `infra-guardian`
<!-- Os guardiões vieram no PEDIDO do Orquestrador. -->

## Sintoma

Na prova no papel (D83: a leitura é sem IA, e a correção sai pelo gabarito):

1. `situacaoDaAplicacao` (o cartão da lista e o painel da atividade) diz "Aberta para a turma · avaliativa · 12 de 30 alunos enviaram". No papel ninguém "envia": a tentativa nasce enviada quando há respostas lidas ou lançadas.
2. `oQueFazer`, com a correção esperando, diz "O Assistente corrigiu, e a correção espera você…". O PRD §6 diz que não há IA na correção do papel.
3. O texto da prova aberta (`TEXTO_DA_PROVA_NO_PAPEL_ABERTA`) tem quatro frases.
4. A tela do aluno diz "Esta prova é feita no papel, na sala." (a prova pode ser aplicada fora da sala) e "O resultado aparece aqui depois que quem dá a aula aprovar a correção.", que lido sozinho não diz que vale só para quem fez a prova (a folha lida, o ausente e a encerrada com o lote pendente veem a mesma tela).
5. O comentário de `e2e/professor-painel-no-papel.spec.ts:415` diz que a API "ainda manda em todo lote avaliativo" o aviso da saída da aba, e no papel ela já não manda.

## Fora desta correção

Nada: a árvore estava limpa, sem tarefa em curso.

## Causa

Os textos são anteriores à decisão do papel sem IA e à 17.0: `situacaoDaAplicacao` não recebe o `modo` (só `estado`, `avaliativa` e `participacao`), e as frases do painel (12.0, 15.0) e da tela do aluno (18.0) foram escritas antes de o Arquiteto fechar a redação em 30/11.

## Teste que reproduz

- `apps/web/src/areas/professor/atividades/aprovar.test.ts › a atividade aplicada no papel diz "no papel" e quantos alunos têm respostas`
- `apps/web/src/areas/professor/atividades/AtividadesDaTurma.test.tsx › a prova no papel aberta não diz "Os alunos estão respondendo" nem "encerra sozinha"…` (o texto da prova aberta e o da correção esperando, e o cartão e o painel com a situação do papel)
- `apps/web/src/areas/aluno/atividade.test.ts › os dois textos do aluno não dizem "na sala"…`

## Correção

- `aprovar.ts`: `situacaoDaAplicacao` recebe o `modo`; no papel diz "Aberta · no papel · <n> de <m> alunos com respostas" (ou "Encerrada · …"), sem "avaliativa" nem "enviaram"; o ramo online fica como era.
- `AtividadesDaTurma.tsx`: o texto da prova aberta encurta para a frase de `cenarios.md` §5; `oQueFazer` com a correção esperando e `modo` `papel_foto` diz "A correção pelo gabarito espera você. …", sem "o Assistente corrigiu" (a online mantém).
- `areas/aluno/atividade.ts`: os dois textos do aluno, sem "na sala" e com "Se você fez a prova, …" (a tela é a mesma para a folha lida, o ausente e a encerrada com o lote pendente).
- `e2e/professor-painel-no-papel.spec.ts`: o comentário da linha 415 diz que a API não manda o aviso no lote do papel; e o caso do painel confere a situação nova e a ausência de "enviaram".

## Mutações

--faltando: 0 linhas (7 blocos, 0 motivos)

As cláusulas novas são o ramo do papel de `situacaoDaAplicacao` (a condição e o `Aberta`/`Encerrada`) e o do papel de `oQueFazer` com a correção esperando (a condição, agora em `textoDaCorrecaoEsperando`, extraída de `oQueFazer` para ele ficar no teto de complexidade; a abertura é um ternário por `modo`, e a segunda frase é a constante `TEXTO_DA_APROVACAO_ANTES_DO_ALUNO`, a mesma nos dois). A linha do ramo online de `situacaoDaAplicacao` mudou só de forma (`enviaram` e `alunos` saíram do `participacao`), e leva os seus três ternários. Os textos fixos (o da prova aberta, o do aluno) não são condição: o `toBe` literal os prova.

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/aprovar.test.ts › a atividade aplicada no papel diz "no papel"
-  if (aplicada.modo === 'papel_foto') return [aplicada.estado === 'aberta' ? 'Aberta' : 'Encerrada', 'no papel', `${String(enviaram)} de ${textoDeAlunos(alunos)} com respostas`].join(' · ')
+  if (false) return [aplicada.estado === 'aberta' ? 'Aberta' : 'Encerrada', 'no papel', `${String(enviaram)} de ${textoDeAlunos(alunos)} com respostas`].join(' · ')
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/aprovar.test.ts › a atividade aplicada no papel diz "no papel"
-  if (aplicada.modo === 'papel_foto') return [aplicada.estado === 'aberta' ? 'Aberta' : 'Encerrada', 'no papel', `${String(enviaram)} de ${textoDeAlunos(alunos)} com respostas`].join(' · ')
+  if (aplicada.modo === 'papel_foto') return [aplicada.estado === 'aberta' ? 'Aberta' : 'Aberta', 'no papel', `${String(enviaram)} de ${textoDeAlunos(alunos)} com respostas`].join(' · ')
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/aprovar.test.ts › a atividade aplicada diz se está aberta
-  const partes = [aplicada.estado === 'aberta' ? 'Aberta para a turma' : 'Encerrada', aplicada.avaliativa ? 'avaliativa' : 'prática', `${String(enviaram)} de ${textoDeAlunos(alunos)} ${enviaram === 1 ? 'enviou' : 'enviaram'}`]
+  const partes = [aplicada.estado === 'aberta' ? 'Aberta para a turma' : 'Aberta para a turma', aplicada.avaliativa ? 'avaliativa' : 'prática', `${String(enviaram)} de ${textoDeAlunos(alunos)} ${enviaram === 1 ? 'enviou' : 'enviaram'}`]
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/aprovar.test.ts › a atividade aplicada diz se está aberta
-  const partes = [aplicada.estado === 'aberta' ? 'Aberta para a turma' : 'Encerrada', aplicada.avaliativa ? 'avaliativa' : 'prática', `${String(enviaram)} de ${textoDeAlunos(alunos)} ${enviaram === 1 ? 'enviou' : 'enviaram'}`]
+  const partes = [aplicada.estado === 'aberta' ? 'Aberta para a turma' : 'Encerrada', aplicada.avaliativa ? 'avaliativa' : 'avaliativa', `${String(enviaram)} de ${textoDeAlunos(alunos)} ${enviaram === 1 ? 'enviou' : 'enviaram'}`]
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/aprovar.test.ts › a atividade aplicada diz se está aberta
-  const partes = [aplicada.estado === 'aberta' ? 'Aberta para a turma' : 'Encerrada', aplicada.avaliativa ? 'avaliativa' : 'prática', `${String(enviaram)} de ${textoDeAlunos(alunos)} ${enviaram === 1 ? 'enviou' : 'enviaram'}`]
+  const partes = [aplicada.estado === 'aberta' ? 'Aberta para a turma' : 'Encerrada', aplicada.avaliativa ? 'avaliativa' : 'prática', `${String(enviaram)} de ${textoDeAlunos(alunos)} ${enviaram === 1 ? 'enviaram' : 'enviaram'}`]
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/AtividadesDaTurma.tsx
teste: apps/web/src/areas/professor/atividades/AtividadesDaTurma.test.tsx › a prova no papel aberta não diz "Os alunos estão respondendo"
-  const abertura = modo === 'papel_foto' ? 'A correção pelo gabarito espera você.' : 'O Assistente corrigiu, e a correção espera você.'
+  const abertura = modo === 'papel_foto' ? 'O Assistente corrigiu, e a correção espera você.' : 'O Assistente corrigiu, e a correção espera você.'
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/AtividadesDaTurma.tsx
teste: apps/web/src/areas/professor/atividades/AtividadesDaTurma.test.tsx › a prova no papel aberta não diz "Os alunos estão respondendo"
-  if (estado === 'para_revisar') return textoDaCorrecaoEsperando(aplicada.modo)
+  if (false) return textoDaCorrecaoEsperando(aplicada.modo)
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| revisor-geral (1ª) e test-engineer (1ª) | A terceira tela que chama `situacaoDaAplicacao` (`AplicacaoDoArtefato.tsx:341`) não tem asserção própria | `TODO.md`. A função é pura e tem `toBe` literal para o papel e para a online, e a tela passa o objeto inteiro; o teste da tela fica fora dos arquivos desta correção |
| privacy-guardian (1ª) | Teste que prove que a tela da folha lida e a do ausente são idênticas | Já coberto pela 18.0, segundo o `test-engineer` desta rodada; sem tarefa nova |
| privacy-guardian (1ª), frontend-reviewer (1ª), conformidade-reviewer (1ª) | Fotos do cartão e do painel do papel (a 360 px e a 1366 px) e da tela do aluno | O Validador fotografa no fim da spec; a vitrine ainda não tem atividade aplicada no papel |
| frontend-reviewer (1ª) | `Aprovar.tsx:341` diz "O que o Assistente fez" na decisão já tomada de uma correção do papel | Decisão do Validador: é o nome da tela de auditoria (o sino), e o revisor mesmo diz que talvez seja aceitável |
| frontend-reviewer (1ª) | `EFEITO_DE_ENCERRAR` ainda diz "O Assistente corrige as objetivas" | Recusada: já conferido. `EncerramentoDaAtividade.tsx` usa `TEXTOS_DO_PAPEL` com `EFEITO_DE_ENCERRAR_NO_PAPEL` no papel, e `EFEITO_DE_ENCERRAR` só na online |
| revisor-geral, privacy-guardian, infra-guardian e test-engineer (2ª) | Declarar `TEXTO_DA_APROVACAO_ANTES_DO_ALUNO` antes de `textoDaCorrecaoEsperando`, só pela leitura de cima para baixo | Sem aplicar: a recomendação é de revisor que aprovou, e depois da primeira ordem só entra a de quem reprova. Não há defeito: a função só roda na renderização, depois de o módulo carregar |
| frontend-reviewer (2ª) | Ver uma vez, na validação, a linha "Aberta · no papel · N de M alunos com respostas" e a frase da correção esperando numa atividade de papel real; pôr uma atividade no papel na vitrine | O Validador fotografa no fim da spec; a vitrine ainda não tem atividade aplicada no papel (a linha de fotos já está na tabela da 1ª rodada) |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-11-30 11:33:19 | 2026-11-30 11:33:29 | `tenancy-guardian` | 1 | APROVADO | a3655b69653dd30dc |
| 2026-11-30 11:33:22 | 2026-11-30 11:33:32 | `infra-guardian` | 1 | APROVADO | acd433d08a243f1f1 |
| 2026-11-30 11:33:21 | 2026-11-30 11:33:36 | `privacy-guardian` | 1 | APROVADO | a879f145396e0e345 |
| 2026-11-30 11:33:11 | 2026-11-30 11:33:37 | `frontend-reviewer` | 1 | APROVADO | a3294efc879c8cbb2 |
| 2026-11-30 11:33:17 | 2026-11-30 11:33:45 | `revisor-geral` | 1 | APROVADO | a766a36852271508c |
| 2026-11-30 11:33:15 | 2026-11-30 11:34:05 | `test-engineer` | 1 | APROVADO | a1863055ba572126a |
| 2026-11-30 11:33:13 | 2026-11-30 11:34:13 | `conformidade-reviewer` | 1 | APROVADO | a46c490431c890e8b |
| 2026-11-30 11:54:44 | 2026-11-30 11:54:53 | `frontend-reviewer` | 2 | APROVADO | a116ec76a1247a310 |
| 2026-11-30 11:54:51 | 2026-11-30 11:55:16 | `conformidade-reviewer` | 2 | APROVADO | aaf4153b6decfe014 |
| 2026-11-30 11:55:07 | 2026-11-30 11:55:18 | `revisor-geral` | 2 | APROVADO | a593f33ae9b63e93a |
| 2026-11-30 11:55:11 | 2026-11-30 11:55:19 | `tenancy-guardian` | 2 | APROVADO | a8f0511266d4d7b53 |
| 2026-11-30 11:55:16 | 2026-11-30 11:55:22 | `infra-guardian` | 2 | APROVADO | a6c7ad2890fbaa9bd |
| 2026-11-30 11:55:14 | 2026-11-30 11:55:26 | `privacy-guardian` | 2 | APROVADO | a8633355dd3e10c4f |
| 2026-11-30 11:54:59 | 2026-11-30 11:55:28 | `test-engineer` | 2 | APROVADO | a41eb15f13a7c5b25 |
