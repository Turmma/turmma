# Correção — a folha "Enviando" não conta como pendente ao sair da leitura, a câmera ligada sem linha não diz o que fazer e a falha do leitor só oferece "Tentar de novo"

**Origem:** `tasks/prd-prova-no-papel/techspec.md` §9, triagem do Arquiteto de 30/11 (item b), pendências da 15.0 no `TODO.md` (frontend-reviewer 1ª, infra-guardian 2ª, revisor-geral 2ª); `tasks/prd-prova-no-papel/cenarios.md` §5, linha "Leitura".
**Subagentes obrigatórios:** `frontend-reviewer`, `infra-guardian`, `test-engineer`, `revisor-geral`, `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`
<!-- Os quatro primeiros vieram no PEDIDO do Orquestrador; os três últimos, a conferência `portao-local.ts revisores` os exigiu para esta correção. -->

## Sintoma

1. Com uma folha "Enviando: <nome>" na lista (esperando vaga na fila ou no ar), "Terminar a leitura" e o "Voltar" do alto saem **sem perguntar**: `contagensDasLinhas` só conta em conferência (`conferir`, `diferente`) e não enviadas (`nao_enviada`, `recusada`). `leitura.encerrar()` chama `fila.stop()`, que descarta a folha que espera vaga e o resultado da que está no ar: a leitura se perde sem aviso (regra 80, item 6). O aviso do navegador ao fechar a aba (`useAvisoAoFechar`) usa a mesma conta e também não avisa.
2. Com a câmera ligada e nenhuma linha, a tela não diz o que fazer.
3. Com o leitor que não abriu (o `import()` do chunk rejeitado, ou o Worker que não abriu), só há "Tentar de novo", que refaz o `import()`: o navegador pode guardar a falha por endereço e a rede ruim não se recupera sem recarregar. Não há caso de unidade com o `import()` rejeitando (o caso existente faz `openLeitorDeFolha()` lançar).

## Fora desta correção

Nada: a árvore estava limpa, sem tarefa em curso.

## Causa

1. A conta das "pendências" nasceu com as três contagens do RF14 (`lidas`, `em conferência`, `não enviadas`), que são o texto da tela; a decisão de confirmar a saída reaproveitou essa conta, e a folha "Enviando" ficou fora dela porque a tela a mostra como andamento, não como contagem. O texto da tela (RF14) não muda: a pendência de saída é outra pergunta.
2. O estado "câmera ligada, nenhuma linha" nunca teve texto próprio (`docs/interface.md` 1.9).
3. `useLeitor` oferece só `retry`, que repete o `import()` na mesma página.

## Teste que reproduz

Os quatro caem no código de antes da correção (a conta sem `enviando`, sem a dica e sem o botão); os blocos de "Mutações" repetem o vermelho de cada cláusula.

- `apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx` › "a folha \"Enviando\" que a API não responde faz \"Terminar a leitura\" e o \"Voltar\" confirmar, e fechar a aba avisar": a API que nunca responde segura a folha em "Enviando: Ana Souza"; fechar a aba é avisado, "Terminar a leitura" e o "Voltar" abrem "Terminar a leitura?" com a linha "Enviando" do resumo em 1, e nenhum dos dois sai.
- `apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx` › "com a câmera ligada e nenhuma linha, diz \"Aponte a câmera para uma folha inteira, com o código à vista.\", e a primeira linha da lista o tira": pedindo a câmera, a dica não vale; ligada e sem linha, aparece; com "Lida: Ana Souza", some.
- `apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx` › "o chunk que rejeita diz o que fazer, com \"Tentar de novo\" e \"Recarregar a página\", que recarrega de verdade": o `import('./leitor/abrir-leitor')` rejeita (a fábrica do módulo falso lança, por `vi.doMock`); o aviso, os dois botões, o leitor que nunca abre, e `location.reload` chamado uma vez pelo "Recarregar a página".
- `apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts` › "a contagem `enviando` conta a folha que espera vaga e a que está no ar, e sai com a resposta; o texto das contagens não a mostra".

## Correção

- `leitura-de-folhas.ts`: `ContagensLocais` ganha `enviando` (as linhas no estado `enviando`, que cobrem a folha que espera vaga e a que está no ar). O texto das contagens (RF14) continua com as três de antes. Nova constante `TEXTO_CAMERA_SEM_FOLHA`.
- `LeituraDeFolhas.tsx`: a pendência de saída (o aviso do navegador, "Terminar a leitura" e o "Voltar") conta também `enviando`; o resumo de "Terminar a leitura?" ganha a linha "Enviando", com o mesmo texto do efeito; a câmera ligada sem linha diz a dica (`CameraDaLeitura`, `semLinhas`); a falha do leitor ganha "Recarregar a página" (`window.location.reload()`) ao lado de "Tentar de novo", os dois de 44 px.
- Testes: os cinco `toEqual` de `contagens()` ganham `enviando: 0`, e os quatro casos acima.
- Os textos já estavam na `techspec.md` §9 (triagem de 30/11, item b) e no `cenarios.md` §5; nenhum documento muda.

## Mutações

--faltando: 0 linhas (9 blocos, 0 motivos)

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts › a contagem `enviando` conta a folha que espera vaga
-  enviando: linhas.filter((linha) => linha.estado === 'enviando').length,
+  enviando: 0,
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › a folha "Enviando" que a API não responde
-  const pendencias = contagens.emConferencia > 0 || contagens.naoEnviadas > 0 || contagens.enviando > 0
+  const pendencias = contagens.emConferencia > 0 || contagens.naoEnviadas > 0
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › "Voltar" pergunta antes
-  const pendencias = contagens.emConferencia > 0 || contagens.naoEnviadas > 0 || contagens.enviando > 0
+  const pendencias = contagens.naoEnviadas > 0 || contagens.enviando > 0
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › também faz "Terminar a leitura" confirmar
-  const pendencias = contagens.emConferencia > 0 || contagens.naoEnviadas > 0 || contagens.enviando > 0
+  const pendencias = contagens.emConferencia > 0 || contagens.enviando > 0
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › a folha "Enviando" que a API não responde
        { rotulo: 'Não enviadas', valor: String(contagens.naoEnviadas) },
-        { rotulo: 'Enviando', valor: String(contagens.enviando) },
      ]}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › com a câmera ligada e nenhuma linha
falha: toBeNull()
-      {situacao === 'ligada' && semLinhas && <p role="status" className="p-3 text-sm text-sutil">{TEXTO_CAMERA_SEM_FOLHA}</p>}
+      {semLinhas && <p role="status" className="p-3 text-sm text-sutil">{TEXTO_CAMERA_SEM_FOLHA}</p>}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › com a câmera ligada e nenhuma linha
falha: toBeNull()
-      {situacao === 'ligada' && semLinhas && <p role="status" className="p-3 text-sm text-sutil">{TEXTO_CAMERA_SEM_FOLHA}</p>}
+      {situacao === 'ligada' && <p role="status" className="p-3 text-sm text-sutil">{TEXTO_CAMERA_SEM_FOLHA}</p>}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › com a câmera ligada e nenhuma linha
-      {situacao === 'ligada' && semLinhas && <p role="status" className="p-3 text-sm text-sutil">{TEXTO_CAMERA_SEM_FOLHA}</p>}
+      {situacao === 'ligada' && semLinhas && null}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › o chunk que rejeita diz o que fazer
-          <Button variante="secundario" className="min-h-11" onClick={() => window.location.reload()}>
+          <Button variante="secundario" className="min-h-11" onClick={() => undefined}>
```

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-11-30 12:05:02 | 2026-11-30 12:05:12 | `tenancy-guardian` | 1 | APROVADO | a01a1b145d35853b1 |
| 2026-11-30 12:05:04 | 2026-11-30 12:05:21 | `privacy-guardian` | 1 | APROVADO | acc7aba20af0a13f7 |
| 2026-11-30 12:05:01 | 2026-11-30 12:05:22 | `revisor-geral` | 1 | APROVADO | aaf978438ae8d0818 |
| 2026-11-30 12:04:55 | 2026-11-30 12:05:27 | `frontend-reviewer` | 1 | APROVADO | a41fdb4bb0e27ab9e |
| 2026-11-30 12:05:05 | 2026-11-30 12:05:32 | `conformidade-reviewer` | 1 | APROVADO | a3fa364ca14fe16e5 |
| 2026-11-30 12:04:57 | 2026-11-30 12:05:49 | `infra-guardian` | 1 | APROVADO | ad1083c3e6a1e7d90 |
| 2026-11-30 12:04:59 | 2026-11-30 12:06:16 | `test-engineer` | 1 | APROVADO | a2c680a598c19e295 |

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| frontend-reviewer (1ª) | "A linha "Enviando" do resumo aparece também com valor 0. … poderia sumir quando for 0" | Recusada: muda comportamento, e as outras duas linhas do resumo ("Em conferência", "Não enviadas") também aparecem com 0. A `techspec.md` §9 (triagem, item b) manda a confirmação contar `enviando` junto das outras, e a §10 dá o resumo como está. Fica para a retro se o professor estranhar |
| revisor-geral (1ª) | `afterEach` com `vi.unstubAllGlobals()` e `vi.doUnmock` no `describe` do caso do chunk | Recusada: o `finally` do caso devolve o leitor falso e o `location`, e os 128 testes dos três arquivos passam (test-engineer); um `afterEach` no `describe` mexeria no estado global dos outros casos do arquivo |
| test-engineer (1ª) | O caso do chunk que rejeita não clica em "Tentar de novo" nem prova a segunda tentativa passando | `TODO.md`: o clique e a nova tentativa já estão provados no caso do Worker (linha 583); o que a correção muda no `import()` é o aviso e o "Recarregar a página", provados no caso do chunk |
| test-engineer (1ª) | O alvo de 44 px dos dois botões (`min-h-11`) não tem asserção | O jsdom não calcula tamanho: fica para o Validador e para o e2e no projeto `celular` |
| infra-guardian (1ª) | Registrar em teste que "Recarregar a página" aparece com folha pendente e o navegador pergunta antes | Recusada: quem pergunta é o `useAvisoAoFechar`, já provado no caso 1; o jsdom não dispara `beforeunload` num `reload` |
| conformidade-reviewer (1ª) | O texto do efeito só cobre a folha "Enviando" de forma indireta | Recusada: a `techspec.md` §9 (triagem, item b) manda "o mesmo texto" ("…ainda não foram enviadas ou conferidas…"), e a §10 o traz igual. Registrado para a retro |
| frontend-reviewer, infra-guardian (1ª) | Dois arquivos de teste não carregaram no checkout deles (`@educa/shared` sem build) | Não é recomendação sobre o código: é do ambiente do revisor. O test-engineer rodou os três arquivos pela config da raiz, 128 de 128 verdes |
| 2026-11-30 14:01:41 | 2026-11-30 14:01:51 | `frontend-reviewer` | 2 | APROVADO | afbdba924c727b3cc |
| 2026-11-30 14:01:51 | 2026-11-30 14:02:20 | `infra-guardian` | 2 | APROVADO | a10521754f71b0e61 |
| 2026-11-30 14:02:01 | 2026-11-30 14:02:27 | `test-engineer` | 2 | APROVADO | a11cc8b323c558506 |
| 2026-11-30 14:02:11 | 2026-11-30 14:02:28 | `revisor-geral` | 2 | APROVADO | a9f5ed9987ec86eb7 |
| 2026-11-30 14:02:20 | 2026-11-30 14:02:30 | `tenancy-guardian` | 2 | APROVADO | a961253e4c6b759dd |
| 2026-11-30 14:02:30 | 2026-11-30 14:02:45 | `privacy-guardian` | 2 | APROVADO | a5b6d4a7a28e904b2 |
| 2026-11-30 14:02:40 | 2026-11-30 14:02:55 | `conformidade-reviewer` | 2 | APROVADO | a60c534a4cb6502dd |
| test-engineer (2ª) | Citar o novo caso de tela, pelo nome, na lista de testes do documento da correção | O caso é `as folhas "Enviando", a que espera vaga e as que estão no ar, contam todas ao sair` (`LeituraDeFolhas.test.tsx`). O Validador o acha por esse nome. O documento já descreve o comportamento coberto em "Teste que reproduz", item 1 |
| test-engineer (2ª) | Nenhum teste procura a dica da câmera por `getByRole('status')` | A próxima tarefa que tocar `LeituraDeFolhas.test.tsx` troca a busca por texto do caso da câmera sem folha por `getByRole('status')`. Fica registrada aqui, sem rodada nova para isso |
| frontend-reviewer (2ª) | Se a dica `role="status"` ficar verbosa em leitor de tela, passar para `aria-live="polite"` num contêiner fixo | Fica para o Validador observar na tela real; é só observação, sem defeito apontado |
| frontend-reviewer (2ª) | Conferir nas fotos a 360 px o diálogo de saída com "Enviando" e o botão "Recarregar a página" | Validador, quando a vitrine ganhar a prova no papel e a câmera (já no `TODO.md`, entrada da 18.0 do frontend-reviewer sobre a vitrine) |
| infra-guardian (2ª) | Compilar `@educa/shared` e rodar `leitura-de-folhas.test.ts` e `conferencia-de-folhas.test.ts`, que não carregaram no checkout dele | Não é recomendação sobre o código: é do ambiente do revisor. O test-engineer rodou os três arquivos pela config da raiz, e o portão do Implementador passou os 11754 testes |
