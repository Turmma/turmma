# Correção — o selo da Turmma na Governança promete "A Turmma retoma e avisa a escola.", e nada avisa

**Origem:** uso (a 5.0 de agentes; conformidade-reviewer 1ª, "Sem aplicar" do `5_task.md`). Triagem do Arquiteto:
`.maestri/floors/educaia--specagentes/.processo/ordens/divergencia-5.0-retomada-da-turmma.md`.
**Subagentes obrigatórios:** `conformidade-reviewer`, `frontend-reviewer`, `test-engineer`, `revisor-geral`, `tenancy-guardian`, `privacy-guardian`, `infra-guardian`
<!-- Os guardiões vieram no PEDIDO do Orquestrador. O `revisor-geral` é obrigatório: a correção tira texto de `docs/runbook.md`
     e deixa o limite de 5 arquivos fora de `tasks/` para trás. -->

## Sintoma

O selo da Turmma, em Agentes, diz "A Turmma retoma e avisa a escola.", e o anúncio de quem retoma a suspensão da escola com a da
Turmma vigente repete a frase. Nenhum código avisa a escola na retomada, e o canal humano não existe: `docs/runbook.md`, "Como
avisar as escolas", está "a definir antes do piloto" (`TODO.md`), e o passo "Retomar" do incidente dizia que a Operação "não manda
aviso". A tela prometia o que ninguém cumpre.

## Fora desta correção

Nada na árvore estava em curso: o pedido do Orquestrador diz "nenhum". A 7.0 corre na linha 1 e mexe em `docs/interface.md` noutra
seção; o "Fora do escopo" do `7_task.md` (que cita a frase antiga) é da 7.0, no checkout dela. O `5_task.md` e o `achados/` não mudam:
são o registro do que houve.

## Causa

A frase nasceu na revisão da spec (B1), para o selo dizer quem retoma, e entrou na Tech Spec §5 (c), (d) e (e) como "retoma e avisa".
A 5.0 a implementou como a spec mandava; o PRD (RF11) pede só data, motivo e ausência do botão, e o runbook, que é da 14.0, diz o
contrário ("não manda aviso"). O conflito entre spec e runbook ficou como "Sem aplicar" da 5.0 e foi triado pelo Arquiteto:
troca-se a frase da tela, e o aviso humano entra no runbook sem promessa na tela. O sistema já mostra a retomada: o selo some.

## Teste que reproduz

Os mesmos casos que já provavam a frase antiga, com o texto novo (vermelhos antes da troca, quatro, verdes depois):

- `apps/web/src/areas/coordenacao/governanca/Agentes.test.tsx` › o selo da Turmma diz a data, o motivo pelo nome e que só a Turmma
  retoma, sem prometer aviso, sem botão e sem a chave do motivo (agora com `not.toContain('avisa a escola')`)
- `Agentes.test.tsx` › as duas da Turmma, em todas as escolas e só nesta: as duas aparecem, na ordem da resposta, cada uma com a data e o motivo dela
- `Agentes.test.tsx` › a coordenação retoma a dela com a da Turmma vigente: não anuncia "voltou a funcionar", diz que segue suspensa pela Turmma, e o foco vai ao "Suspender"
- `apps/web/src/areas/coordenacao/governanca/textos-da-governanca.test.ts` › a função suspensa aponta Agentes sem prometer o que a coordenação não faz (agora `toContain('ou da Turmma, que é quem a retoma')` e `not.toContain('avisa a escola')`)
- Da 1ª rodada (`test-engineer`): `Agentes.test.tsx` › o selo da Turmma só com a suspensão dela, e nunca com a da coordenação sozinha
  (`COMBINACOES` ganhou `selo`) e › a lista lida de novo sem a suspensão da Turmma tira o selo da página, e a suspensão da coordenação
  segue (o 404 do "Retomar" da coordenação só provoca a nova leitura): provam a metade "sai desta página" da frase
- `e2e/agentes.spec.ts`, o caso do selo (comentário e asserção): o texto novo; a linha `segue suspensa pela Turmma` continua valendo

## Correção

- `textos-da-governanca.ts`: `A_TURMMA_RETOMA_E_AVISA` vira `SO_A_TURMMA_RETOMA` ("Só a Turmma retoma esta suspensão, e este selo sai
  desta página quando ela retomar."), com o docblock dizendo que nada avisa a escola; `falhaDoResumo` (`FUNCAO_SUSPENSA`) termina em
  "…ou da Turmma, que é quem a retoma." (a 5.0 o tinha deixado para a 7.1; fica com esta correção, a 7.0 não o toca).
- Da 1ª rodada (quatro revisores): a frase diz "este **selo** sai desta página", e não "este aviso", que se leria como aviso enviado
  à escola; a troca vale para o código, os testes, o e2e, `interface.md` e `techspec.md`.
- `Agentes.tsx`: o selo usa `SO_A_TURMMA_RETOMA`; o anúncio diz "…segue suspensa pela Turmma, e só ela retoma essa suspensão."
- `docs/runbook.md`: o parágrafo "Retomar" do incidente passa a dizer que o sistema não manda aviso e que avisar a coordenação é da
  pessoa de plantão, pelo canal de "Como avisar as escolas" (a definir); a "Saída 1" de "Voltar o código depois da agentes 4.0" deixa
  de apontar uma tela da escola que mostra a auditoria (nenhuma mostra) e diz que a retomada tira o selo e não manda aviso.
- `techspec.md` §5 (c), (d), (e) e §9, `cenarios.md`, `docs/interface.md` e `docs/roteiro-da-demonstracao.md`: os textos novos.

Mesmo padrão: `grep -rn "avisa a escola\|RETOMA_E_AVISA" apps e2e docs --exclude-dir=node_modules` só acha as asserções negativas, o
`techspec.md` §5 (que registra a saída da frase) e o `5_task.md`/`7_task.md` (registro e linha da 7.0). No roteiro a frase estava
quebrada em duas linhas, e foi trocada à mão. Conferi, sem achar a frase antiga: `apps/api`, `packages` e `e2e/support`.

## Mutações

`--faltando`: 0 linhas (7 blocos, 0 motivos).

O selo diz que só a Turmma retoma (a frase de volta à antiga):

```mutacao
arquivo: apps/web/src/areas/coordenacao/governanca/textos-da-governanca.ts
teste: apps/web/src/areas/coordenacao/governanca/Agentes.test.tsx › o selo da Turmma diz a data, o motivo pelo nome
-export const SO_A_TURMMA_RETOMA = 'Só a Turmma retoma esta suspensão, e este selo sai desta página quando ela retomar.'
+export const SO_A_TURMMA_RETOMA = 'A Turmma retoma e avisa a escola.'
```

O selo não promete aviso (a promessa acrescentada depois da frase certa):

```mutacao
arquivo: apps/web/src/areas/coordenacao/governanca/Agentes.tsx
teste: apps/web/src/areas/coordenacao/governanca/Agentes.test.tsx › o selo da Turmma diz a data, o motivo pelo nome
falha: not.toContain('avisa a escola')
-<p className="text-sm break-words text-apoio">{`Motivo: ${NOME_DO_MOTIVO_DA_TURMMA[suspensaoDaTurmma.motivo]}. ${SO_A_TURMMA_RETOMA}`}</p>
+<p className="text-sm break-words text-apoio">{`Motivo: ${NOME_DO_MOTIVO_DA_TURMMA[suspensaoDaTurmma.motivo]}. ${SO_A_TURMMA_RETOMA} A Turmma avisa a escola.`}</p>
```

O anúncio da retomada da escola com a da Turmma vigente (a frase de volta à antiga):

```mutacao
arquivo: apps/web/src/areas/coordenacao/governanca/Agentes.tsx
teste: apps/web/src/areas/coordenacao/governanca/Agentes.test.tsx › a coordenação retoma a dela com a da Turmma vigente
-          : `A suspensão da escola na função "${nova.nome}" foi retomada, mas a função segue suspensa pela Turmma, e só ela retoma essa suspensão.`,
+          : `A suspensão da escola na função "${nova.nome}" foi retomada, mas a função segue suspensa pela Turmma. A Turmma retoma e avisa a escola.`,
```

A falha de "Gerar resumo" com a função suspensa, sem a frase nova (a antiga, sem o "que é quem a retoma"):

```mutacao
arquivo: apps/web/src/areas/coordenacao/governanca/textos-da-governanca.ts
teste: apps/web/src/areas/coordenacao/governanca/textos-da-governanca.test.ts › a função suspensa aponta Agentes sem prometer o que a coordenação não faz
-  if (aparencia === 'suspensa') return { repetivel: false, texto: `A função "Resumo e alerta" está suspensa nesta escola, e por isso não dá para gerar um resumo novo agora. Em Agentes, a escola vê se a suspensão é dela, que pode retomá-la, ou da Turmma, que é quem a retoma.` }
+  if (aparencia === 'suspensa') return { repetivel: false, texto: `A função "Resumo e alerta" está suspensa nesta escola, e por isso não dá para gerar um resumo novo agora. Em Agentes, a escola vê se a suspensão é dela, que pode retomá-la, ou da Turmma.` }
```

A mesma falha sem prometer aviso:

```mutacao
arquivo: apps/web/src/areas/coordenacao/governanca/textos-da-governanca.ts
teste: apps/web/src/areas/coordenacao/governanca/textos-da-governanca.test.ts › a função suspensa aponta Agentes sem prometer o que a coordenação não faz
falha: not.toContain('avisa a escola')
-  if (aparencia === 'suspensa') return { repetivel: false, texto: `A função "Resumo e alerta" está suspensa nesta escola, e por isso não dá para gerar um resumo novo agora. Em Agentes, a escola vê se a suspensão é dela, que pode retomá-la, ou da Turmma, que é quem a retoma.` }
+  if (aparencia === 'suspensa') return { repetivel: false, texto: `A função "Resumo e alerta" está suspensa nesta escola, e por isso não dá para gerar um resumo novo agora. Em Agentes, a escola vê se a suspensão é dela, que pode retomá-la, ou da Turmma, que é quem a retoma. A Turmma avisa a escola.` }
```

O selo da Turmma nasce só da suspensão da Turmma (com a da coordenação sozinha, o selo apareceria; recomendação do `test-engineer`, 1ª rodada):

```mutacao
arquivo: apps/web/src/areas/coordenacao/governanca/Agentes.tsx
teste: apps/web/src/areas/coordenacao/governanca/Agentes.test.tsx › o selo da Turmma só com a suspensão dela, e nunca com a da coordenação sozinha
falha: toBe(selo)
-            {funcao.suspensaoPelaTurmma.map((suspensaoDaTurmma) => (
+            {(funcao.suspensao !== null ? [{ emTodas: false, suspensaEm: funcao.suspensao.suspensaEm, motivo: 'revisao_da_aia' as const }] : funcao.suspensaoPelaTurmma).map((suspensaoDaTurmma) => (
```

Depois de a lista ser lida de novo sem a suspensão da Turmma, a que segue (a da coordenação) não pode virar selo da Turmma: o selo vigente some e o que sobra é só a suspensão da escola. O vermelho vem do selo que a mutação cria a partir da suspensão da coordenação, e não de um selo velho parado na tela:

```mutacao
arquivo: apps/web/src/areas/coordenacao/governanca/Agentes.tsx
teste: apps/web/src/areas/coordenacao/governanca/Agentes.test.tsx › a lista lida de novo sem a suspensão da Turmma tira o selo da página, e a suspensão da coordenação segue
falha: toBeNull()
-            {funcao.suspensaoPelaTurmma.map((suspensaoDaTurmma) => (
+            {(funcao.suspensao !== null ? [{ emTodas: false, suspensaEm: funcao.suspensao.suspensaEm, motivo: 'revisao_da_aia' as const }] : funcao.suspensaoPelaTurmma).map((suspensaoDaTurmma) => (
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| conformidade-reviewer (1ª), infra-guardian (1ª) | O canal de "Como avisar as escolas" (`docs/runbook.md`) segue "a definir antes do piloto", e agora suspensão e retomada dependem dele para a escola saber fora da tela | `TODO.md:726` ("Antes do piloto: canal e texto para avisar as escolas de incidente"), que já existe e continua aberto; a validação acompanha. Fora do escopo desta correção, que só tira a promessa da tela |
| privacy-guardian (1ª) | Quando o canal existir, a mensagem à coordenação leva só função, data e motivo, sem dado de aluno | Entra no mesmo item de `TODO.md:726`, junto do texto do canal; só se escreve quando o canal existir (o Orquestrador junta ao item) |
| conformidade-reviewer (1ª), revisor-geral (1ª) | `tasks/prd-agentes/7_task.md:109` ainda cita a frase antiga "de propósito" | 7.0 (linha 1, outro checkout; o documento desta correção já diz que o "Fora do escopo" da 7.0 é dela). O Orquestrador cobra quando a 7.0 entrar, e ela usa a redação final do item 1 |
| frontend-reviewer (1ª) | Em 360 px, a foto da página inteira mostra a barra de navegação de baixo sobreposta ao conteúdo (~y=735) | Recusada nesta correção: é efeito da captura de página inteira com barra fixa, e a correção não mexe em layout (só em texto). A validação confere com a janela rolada de verdade |
| test-engineer (2ª) | O 7º bloco de mutação é igual ao 6º e não prova o que a descrição dele diz ("o selo de antes ficaria preso na tela"): o teste fica vermelho porque a suspensão da coordenação passa a gerar um selo, e não porque um selo velho fica parado; um bloco que segurasse a primeira lista provaria a frase | Não aplicar agora: o item 1 já move e relê esses blocos. O test-engineer confere na próxima rodada, pelo prompt, se a frase de descrição do 7º bloco corresponde ao que o teste de fato prova (a descrição agora diz o que a mutação prova) |
| frontend-reviewer (2ª) | Uma escola da vitrine com suspensão da Turmma, para a validação ver o selo, a data e o motivo a 360 px | Fora desta correção, que só troca texto: a vitrine é de `tools/vitrine`. O Validador, no fim da spec, fotografa cada requisito com tela e precisa do selo; o Orquestrador leva isso a ele |
| revisor-geral (2ª) | Para `tools/processo`: hoje só um comentário avisa que "Revisões" tem de ser a última seção; um teste ou uma recusa no `registrar` pegaria seção ou tabela depois dela | Fora desta correção (processo, não produto): entra na retro da funcionalidade agentes (`retro`), para virar teste ou recusa no `registrar` |
| conformidade-reviewer (2ª), infra-guardian (2ª) | Repetem o canal "Como avisar as escolas" (`TODO.md:726`) e a frase antiga do `7_task.md:109` | Já estão na tabela, com destino; nada novo |
| test-engineer (3ª) | O 6º e o 7º blocos de mutação têm a mesma mutação, e muda só o teste citado; a releitura da lista depois do 404 vem da 5.0 e não é cláusula nova desta correção | Recusada: não é cláusula nova (o `expect(leituras).toBe(2)` do teste já cobra a releitura), e o `test-engineer` a deu como não bloqueante |
| test-engineer (3ª) | O documento da correção está não rastreado na árvore: o commit tem de levar o documento junto | O commit da correção: o Implementador faz `git add` do documento e do que a correção alterou (`(correção retomada-da-turmma-sem-aviso)`), não `git add -A` |
| revisor-geral (3ª) | Repete a da 2ª: teste ou recusa no `registrar` para seção ou tabela depois de "Revisões" | Já está na tabela, com destino na retro da funcionalidade agentes |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-17 07:36:36 | 2026-12-17 07:36:53 | `frontend-reviewer` | 1 | APROVADO | a903d0454c9591afb |
| 2026-12-17 07:36:49 | 2026-12-17 07:37:02 | `tenancy-guardian` | 1 | APROVADO | a7e2e9c5bddcca372 |
| 2026-12-17 07:36:31 | 2026-12-17 07:37:07 | `conformidade-reviewer` | 1 | APROVADO | a798eb5d31092072c |
| 2026-12-17 07:36:57 | 2026-12-17 07:37:11 | `infra-guardian` | 1 | APROVADO | a187db0d0cd2f476a |
| 2026-12-17 07:36:44 | 2026-12-17 07:37:12 | `revisor-geral` | 1 | APROVADO | a7b53d43051d1669e |
| 2026-12-17 07:36:53 | 2026-12-17 07:37:14 | `privacy-guardian` | 1 | APROVADO | aa6ba79e511ae7ac5 |
| 2026-12-17 07:36:40 | 2026-12-17 07:37:26 | `test-engineer` | 1 | APROVADO | a8361d2ec8f16e568 |
| 2026-12-17 07:50:31 | 2026-12-17 07:50:46 | `frontend-reviewer` | 2 | APROVADO | ac2e69a7c02463e7d |
| 2026-12-17 07:50:24 | 2026-12-17 07:50:47 | `conformidade-reviewer` | 2 | APROVADO | ae1bf0b7756dae20f |
| 2026-12-17 07:50:54 | 2026-12-17 07:51:01 | `tenancy-guardian` | 2 | APROVADO | ab0bdc6bfafd4342b |
| 2026-12-17 07:51:06 | 2026-12-17 07:51:18 | `infra-guardian` | 2 | APROVADO | a60c65ec4270669fc |
| 2026-12-17 07:51:00 | 2026-12-17 07:51:27 | `privacy-guardian` | 2 | APROVADO | aff84e5aab451fa8a |
| 2026-12-17 07:50:38 | 2026-12-17 07:51:30 | `test-engineer` | 2 | APROVADO | a1773a780d4d25f5d |
| 2026-12-17 07:50:47 | 2026-12-17 07:51:58 | `revisor-geral` | 2 | REPROVADO | a576af12d5f05c9cc |
| 2026-12-17 08:06:09 | 2026-12-17 08:06:37 | `test-engineer` | 3 | APROVADO | a69c816a0a802f2f3 |
| 2026-12-17 08:06:18 | 2026-12-17 08:06:48 | `revisor-geral` | 3 | APROVADO | aded1e805b46deb17 |
