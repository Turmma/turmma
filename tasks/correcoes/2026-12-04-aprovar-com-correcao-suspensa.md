# Correção — com a correção de objetiva suspensa na escola, o lote pendente se aprova, e a AIA diz que não

**Origem:** `tasks/prd-correcao-e-atencao/validacao.md`, rodada 1, maior M2. Decisão do Joaquim (04/12/2026): vale a AIA (`docs/aia/correcao-de-objetiva.md`, 1.7 e 1.9).
**Subagentes obrigatórios:** `test-engineer`, `conformidade-reviewer`, `tenancy-guardian`, `frontend-reviewer`, `privacy-guardian`, `infra-guardian`, `revisor-geral`
<!-- `conformidade-reviewer`, `tenancy-guardian` e `frontend-reviewer` vieram do PEDIDO do Orquestrador; `test-engineer` é obrigatório em toda correção; `privacy-guardian` e `infra-guardian` vieram do `portao-local.ts revisores`, que lista quem o caminho pede; `revisor-geral`, porque a correção altera mais de 5 arquivos fora de `tasks/`. -->

## Sintoma

Com `correcao_de_objetiva` suspensa na escola, `POST /v1/entregas/:id/aprovar-lote` aprova o lote pendente (200), grava a
validação, e o aluno passa a ver o diagnóstico. A AIA da correção, 1.7 e 1.9, registra que o lote pendente "não pode ser
aprovado enquanto durar a suspensão; pode ser rejeitado".

## Fora desta correção

Nada.

## Causa

O texto geral da suspensão (decisão 14 do `docs/mvp-rapido.md`: "a entrega pendente de uma função suspensa continua
podendo ser aprovada ou rejeitada") foi implementado para toda função, inclusive a correção, contra a 1.7 da AIA dela, que
o Joaquim aceitou no mesmo dia (05/10). `CorrecaoService.aprovarLote` não consultava a suspensão, e
`correcao.int.test.ts` fixava o comportamento. É anterior à F6d; a 13.0 achou a contradição.

## Teste que reproduz

`apps/api/src/atividade/correcao/correcao.int.test.ts` › "com a função suspensa na escola o lote pendente não se aprova, e nada é gravado; rejeitar continua valendo"

## Correção

- **Servidor.** `CorrecaoService.aprovarLote` confere a suspensão de `correcao_de_objetiva` depois do alcance e do estado:
  quem não alcança o lote continua com `NAO_ENCONTRADO`, o já decidido com `ENTREGA_JA_DECIDIDA`, e o pendente responde
  `FUNCAO_SUSPENSA` (409) sem gravar validação, aprovação nem auditoria. A leitura é feita na própria transação
  (`SuspensaoRepository(tx)`): não pede outra conexão com o lote travado. A rejeição, que é por `EntregaService.decidir`,
  não mudou.
- **Textos que dizem o mesmo.** `EFEITO_DA_SUSPENSAO.correcao_de_objetiva`, a AIA da correção (6.5 e 6.8), a decisão 14 de
  `docs/mvp-rapido.md`, e, porque repetiam a regra geral para toda entrega, `docs/mvp-contratos.md`,
  `packages/core/src/ia/README.md` e os docblocks de `suspensao.repository.ts`, `funcao-suspension-check.ts` e
  `entrega.service.ts`.
- **Tela.** "Revisar a correção" mostra o aviso no lote pendente, desliga o botão oficial com o motivo ao lado e mantém o
  de rejeitar; a recusa da API (suspensão com a tela aberta) vira aviso, com o time relido. Em "O que o Assistente fez", a
  entrega pendente da correção deixa de dizer que "continua esperando a sua decisão" sem ressalva. Registrado em
  `docs/interface.md`, 1.4.
- **Testes que fixavam o comportamento antigo**, trocados pelo novo: o caso de `correcao.int.test.ts`, o caso da correção
  suspensa em `governanca.int.test.ts` e o texto em `e2e/agentes.spec.ts`.
- **e2e.** O estado suspenso entrou no caso de aprovação que já existia em `e2e/professor-aprovar.spec.ts` (a API recusa com
  a tela aberta, o aviso, o botão desligado, a largura e o axe, nos dois projetos): um caso só para ele passava de 15 s no
  celular só com a entrada.
- **Fora, no `TODO.md`:** a AIA da adaptação (1.7 e 1.9) diz o mesmo da entrega dela, e o código aprova.

## Mutações

`--faltando`: 0 linhas (16 blocos, 0 motivos).

A recusa no servidor:

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.service.ts
teste: apps/api/src/atividade/correcao/correcao.int.test.ts › com a função suspensa na escola o lote pendente não se aprova, e nada é gravado; rejeitar continua valendo
-      await exigirFuncaoAtiva(new SuspensaoRepository(tx), 'correcao_de_objetiva')
```

A recusa depois do estado (o já decidido não vira "função suspensa"):

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.service.ts
teste: apps/api/src/atividade/correcao/correcao.int.test.ts › com a função suspensa na escola o lote pendente não se aprova, e nada é gravado; rejeitar continua valendo
falha: codigo: 'ENTREGA_JA_DECIDIDA'
-      if (lote.estado !== 'pendente') throw new DomainException(ErrorCode.ENTREGA_JA_DECIDIDA)
-      // Lida na própria transação, para não pedir outra conexão com o lote travado. Só vê a suspensão já confirmada quando a consulta roda: gravar a suspensão não disputa a trava do lote, e a que chega depois daqui não segura esta aprovação.
-      await exigirFuncaoAtiva(new SuspensaoRepository(tx), 'correcao_de_objetiva')
+      await exigirFuncaoAtiva(new SuspensaoRepository(tx), 'correcao_de_objetiva')
+      if (lote.estado !== 'pendente') throw new DomainException(ErrorCode.ENTREGA_JA_DECIDIDA)
```

A função conferida é a da correção, e não outra:

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.service.ts
teste: apps/api/src/atividade/correcao/correcao.int.test.ts › a suspensão de outra função, e a da correção em outra escola, não seguram a aprovação
-      await exigirFuncaoAtiva(new SuspensaoRepository(tx), 'correcao_de_objetiva')
+      await exigirFuncaoAtiva(new SuspensaoRepository(tx), 'adaptacao')
```

O texto que a coordenação lê:

```mutacao
arquivo: apps/web/src/areas/coordenacao/governanca/textos-da-governanca.ts
teste: apps/web/src/areas/coordenacao/governanca/textos-da-governanca.test.ts › toda suspensão diz que as outras funções continuam e que nada é apagado; o que espera o professor continua decidível, menos a correção, que só se rejeita
-encerrar de novo depois corrige. ${EFEITO_DA_SUSPENSAO_NO_LOTE}`,
+encerrar de novo depois corrige. ${EFEITO_COMUM_DA_SUSPENSAO}`,
```

O aviso da entrega em "O que o Assistente fez":

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/entregas.ts
teste: apps/web/src/areas/professor/artefatos/entregas.test.ts › D60: a entrega pendente de função suspensa diz que a função está suspensa e o que ainda se decide; a decidida e a de função ativa não dizem nada
-  const decisao = entrega.funcao === 'correcao_de_objetiva' ? 'Esta correção, por ora, só pode ser rejeitada.' : 'Esta entrega continua esperando a sua decisão.'
+  const decisao = 'Esta entrega continua esperando a sua decisão.'
```

A tela do lote: só o pendente, e só com a correção suspensa:

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › o lote já aprovado não ganha o aviso: ele continua valendo
falha: queryByText(AVISO)).toBeNull()
-  const suspensa = pendente && funcaoSuspensa(time.data, 'correcao_de_objetiva')
+  const suspensa = funcaoSuspensa(time.data, 'correcao_de_objetiva')
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › a suspensão de outra função não mexe na tela: sem aviso, e o botão liga
falha: queryByText(AVISO)).toBeNull()
-  const suspensa = pendente && funcaoSuspensa(time.data, 'correcao_de_objetiva')
+  const suspensa = pendente
```

O aviso no alto:

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › o lote pendente diz que só se rejeita: o botão oficial fica desligado mesmo com tudo aberto, e o de rejeitar continua
-      {suspensa && <AvisoNaEntregaDeFuncaoSuspensa texto={AVISO_DO_LOTE_SUSPENSO} />}
```

O motivo ao lado do botão:

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › o lote pendente diz que só se rejeita: o botão oficial fica desligado mesmo com tudo aberto, e o de rejeitar continua
-  const porQueNaoAprova = suspensa ? PORQUE_DA_SUSPENSAO : contador.porQue
+  const porQueNaoAprova = contador.porQue
```

O botão oficial, um bloco por termo:

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › o lote pendente diz que só se rejeita: o botão oficial fica desligado mesmo com tudo aberto, e o de rejeitar continua
-<Button variante="oficial" disabled={!dados.podeAprovar || suspensa}
+<Button variante="oficial" disabled={!dados.podeAprovar}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › quem liga o botão é a API: com todos abertos e `podeAprovar` falso ele segue desligado e manda atualizar; com `podeAprovar` verdadeiro, liga
-<Button variante="oficial" disabled={!dados.podeAprovar || suspensa}
+<Button variante="oficial" disabled={suspensa}
```

A recusa da API com a tela já aberta: o aviso, e o time relido:

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › a suspensão que chegou depois de a tela abrir: a API recusa, a tela diz que nada foi aprovado, relê o time e desliga o botão
-  [ErrorCode.FUNCAO_SUSPENSA]: 'Nada foi aprovado. Fale com a coordenação.',
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › a suspensão que chegou depois de a tela abrir: a API recusa, a tela diz que nada foi aprovado, relê o time e desliga o botão
-      if (erro.codigo === ErrorCode.FUNCAO_SUSPENSA) void cliente.invalidateQueries({ queryKey: timeQueryOptions.queryKey })
```

O aviso no alto, um bloco por termo, e o contador sem motivo:

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › a suspensão de outra função não mexe na tela: sem aviso, e o botão liga
falha: queryByText(AVISO)).toBeNull()
-      {suspensa && <AvisoNaEntregaDeFuncaoSuspensa texto={AVISO_DO_LOTE_SUSPENSO} />}
+      {<AvisoNaEntregaDeFuncaoSuspensa texto={AVISO_DO_LOTE_SUSPENSO} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › o lote pendente diz que só se rejeita: o botão oficial fica desligado mesmo com tudo aberto, e o de rejeitar continua
-      {suspensa && <AvisoNaEntregaDeFuncaoSuspensa texto={AVISO_DO_LOTE_SUSPENSO} />}
+      {suspensa && <span />}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › com `podeAprovar` verdadeiro o botão liga, e o contador diz que está tudo aberto
-              <span className="font-medium text-tinta">{contador.texto}.</span> {porQueNaoAprova ?? 'Tudo aberto: a aprovação está liberada.'}
+              <span className="font-medium text-tinta">{contador.texto}.</span> {porQueNaoAprova}
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| conformidade-reviewer 1ª, privacy-guardian 1ª | Decidir a divergência da adaptação suspensa antes do primeiro aluno real | `TODO.md`: já está na linha "Adaptação suspensa: a AIA e o sistema dizem o contrário" |
| conformidade-reviewer 1ª | Na foto do computador, a barra presa cobre as abas Destaques, Outras e Resumo | Recusada: a foto é da página inteira (1082 px) numa janela de 768, com a barra presa; o frontend-reviewer leu a mesma foto e registrou "é página de leitura com barra presa" |
| infra-guardian 1ª | `staleTime` curto em `timeQueryOptions` | `TODO.md`: muda o comportamento de uma consulta usada por outras telas, em arquivo que a correção não toca |
| test-engineer 1ª | Teste da corrida: suspensão confirmada enquanto a aprovação espera a trava do lote (`WriteBlockTrigger`) | `TODO.md`: é um caso de concorrência novo, não cabe em poucas linhas; a regra de negócio está provada |
| test-engineer 1ª | Asserção de que o lote da prova no papel também só se rejeita, em `encerrar-no-papel.int.test.ts` | `TODO.md`: arquivo que a correção não toca |
| frontend-reviewer 1ª | A 360 × 800 o botão de confirmar a suspensão fica abaixo da dobra do diálogo; encurtar a frase | `TODO.md`: o diálogo rola por dentro, e o texto é o efeito que a coordenação lê antes de confirmar |
| frontend-reviewer 1ª | Esperar a releitura do time antes de fechar o diálogo, para o foco não cair no `body` | `TODO.md`: muda o comportamento da tela (ordem das releituras e destino do foco) |
| frontend-reviewer 1ª | Com a função suspensa, "O resultado anterior vale até você aprovar.", "Abra todos antes de aprovar." e "a correção espera você" não citam a suspensão | `TODO.md`: pede condição nova em mais de um ponto, um deles em `AtividadesDaTurma.tsx`, que a correção não toca |
| frontend-reviewer 1ª | A 360 px a barra de baixo do professor corta o rótulo em "FERRAMEN…" | `TODO.md`: é da casca, anterior a esta correção |
| tenancy-guardian 2ª | O teste da corrida, quando escrito, deve provar também que ela não troca o 404 de um lote de outra escola por um 409 | `TODO.md`: junto da linha do teste da corrida |
| infra-guardian 2ª, privacy-guardian 2ª | Fixar em teste a janela entre a suspensão e a aprovação que espera a trava do lote | `TODO.md`: já está na linha do teste da corrida |
| infra-guardian 2ª | `staleTime` curto em `timeQueryOptions` | `TODO.md`: já está registrado |
| test-engineer 2ª | Caso com `/v1/time` respondendo erro: o botão liga, e a recusa `FUNCAO_SUSPENSA` relê o time | `TODO.md`: recomendação da 2ª rodada, de revisor que aprovou |
| test-engineer 2ª, conformidade-reviewer 2ª | A linha do papel na AIA 6.5 se apoia só na leitura do código; asserção em `encerrar-no-papel.int.test.ts` | `TODO.md`: já está registrada; o conformidade-reviewer pede antes do primeiro aluno real |
| conformidade-reviewer 2ª | Com a função suspensa, a fala "O diagnóstico só chega aos alunos depois que você revisar os destaques e aprovar" (`falaDaEntrega`, `entregas.ts`) continua na tela | `TODO.md`: junto da linha de "a correção espera você" |
| conformidade-reviewer 2ª, privacy-guardian 2ª | Decidir a divergência da adaptação suspensa antes do primeiro aluno real | `TODO.md`: já está registrada |
| frontend-reviewer 2ª | O aviso depois da recusa deixou de dizer o motivo; sugestão: "Nada foi aprovado: a correção de objetiva está suspensa nesta escola. Fale com a coordenação." | `TODO.md`: recomendação da 2ª rodada, de revisor que aprovou |
| revisor-geral 2ª | O comentário em `correcao.service.ts:272` ficou numa linha longa, com três ideias; ficaria melhor em duas, com remissão à linha do `TODO.md` | `TODO.md`: recomendação da 2ª rodada, de revisor que aprovou |
| conformidade-reviewer 2ª | Falta a foto da escola vazia depois de confirmar a suspensão | Recusada: é da fotografia da Mesa, não do código desta correção; o veredito não dependeu dela |
| revisor-geral 2ª | No computador, a foto da aba "Esperando você" corta antes do aviso da entrega da correção | Recusada: é da fotografia da vitrine, não do código; o aviso aparece na foto do celular, que o revisor leu |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.
| 2026-12-04 08:34:33 | 2026-12-04 08:34:57 | `tenancy-guardian` | 1 | APROVADO | ab770d9dfa6b7a087 |
| 2026-12-04 08:34:25 | 2026-12-04 08:35:23 | `conformidade-reviewer` | 1 | APROVADO | a7fa0bbdd61f69820 |
| 2026-12-04 08:34:59 | 2026-12-04 08:35:27 | `infra-guardian` | 1 | APROVADO | aa9d17b312ff790a6 |
| 2026-12-04 08:34:50 | 2026-12-04 08:35:31 | `privacy-guardian` | 1 | APROVADO | a637412e5c90e8afe |
| 2026-12-04 08:34:16 | 2026-12-04 08:35:59 | `test-engineer` | 1 | APROVADO | a88ddf7e44f8bdfb8 |
| 2026-12-04 08:35:07 | 2026-12-04 08:36:01 | `revisor-geral` | 1 | APROVADO | a0605aab9f0a4802f |
| 2026-12-04 08:34:42 | 2026-12-04 08:36:46 | `frontend-reviewer` | 1 | APROVADO | a0421c2efe411ec2a |
| 2026-12-04 08:54:25 | 2026-12-04 08:54:43 | `tenancy-guardian` | 2 | APROVADO | a42f05bdcf59895d2 |
| 2026-12-04 08:54:08 | 2026-12-04 08:55:01 | `test-engineer` | 2 | APROVADO | a87e51e85e8d2572b |
| 2026-12-04 08:54:17 | 2026-12-04 08:55:11 | `conformidade-reviewer` | 2 | APROVADO | a3fa5e562c8558195 |
| 2026-12-04 08:54:52 | 2026-12-04 08:55:14 | `infra-guardian` | 2 | APROVADO | a3a97113c02576e18 |
| 2026-12-04 08:54:43 | 2026-12-04 08:55:16 | `privacy-guardian` | 2 | APROVADO | ae9386d72f1ab50e2 |
| 2026-12-04 08:54:34 | 2026-12-04 08:55:40 | `frontend-reviewer` | 2 | APROVADO | a714c1b42954ffb32 |
| 2026-12-04 08:55:00 | 2026-12-04 08:55:42 | `revisor-geral` | 2 | APROVADO | a639464b04e408d62 |
