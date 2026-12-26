# Correção — apagar a conversa relê a recém-apagada e deixa resto dela na memória da aba

**Origem:** `TODO.md`, "Da chat-e-ferramentas-professor, tarefa 10.0", as duas primeiras linhas (`revisor-geral`, `infra-guardian` e `privacy-guardian`, 2ª rodada da 10.0).
**Subagentes obrigatórios:** `privacy-guardian`, `infra-guardian`, `tenancy-guardian`, `conformidade-reviewer`, `frontend-reviewer`, `test-engineer`
<!-- Os cinco primeiros vieram no PEDIDO do Orquestrador; o `test-engineer` é o de toda correção. -->

## Sintoma

Com o cartão aberto ou o último pedido na memória, "Apagar" lê a conversa recém-apagada de novo (as leituras vão de 1 para 2, e "Carregando a
conversa…" aparece antes do Início). A geração de cada ferramenta naquela conversa (`geracaoDaFerramenta(ferramenta, id)`, com o tema do pedido)
continua na memória da aba depois de apagar.

## Fora desta correção

Nada.

## Causa

Da tarefa 10.0. O `onSuccess` da mutação tirava a consulta do cache e limpava a memória da aba com a tela da apagada ainda montada: o
`useSyncExternalStore` redesenha a tela antes de o `onSuccess` do `mutate` navegar, e o observador, sem a consulta no cache, cria outra e lê de
novo. Limpar a memória antes do `removeQueries` não resolve: o redesenho é adiado e cai depois dos dois. A geração ficou porque a limpeza nomeava
só o ciclo e o cartão.

**Sair e voltar com o apagar no ar** (`infra-guardian`, 1ª rodada; também da 10.0): a professora confirma, sai da conversa e volta a ela antes da
resposta. O `removeQueries` não avisa o observador da tela nova, e, sem nada na memória da aba que force o redesenho, a apagada continuava na
tela, com "Renomear" e "Apagar" (leituras 1→1). Com um pedido guardado, o redesenho lia de novo e a tela dizia que ela não existe.

**Mesmo padrão:** `removeQueries` só existe neste arquivo. Os lugares por conversa em `memoria-do-professor.ts` são o ciclo, o cartão e a geração.
O mesmo resto aparecia por um terceiro caminho: o `202` de um pedido que ainda estava no ar quando ela apagou regravava o pedido (com o texto) no
ciclo da apagada (`guardarNaConversa`); entra nesta correção. `ESCOLHAS_DAS_PROPOSTAS` guarda só o id da mensagem e qual das duas opções, sem
conteúdo, e fica como está.

## Teste que reproduz

`apps/web/src/areas/professor/assistente/Conversa.test.tsx`, em "apagar a conversa (10.0)", os três vermelhos antes da correção:

- "o último pedido, o cartão e as gerações da apagada saem da memória da aba, sem a conversa ser lida de novo"
- "a resposta do apagar que chega com ela já em outra conversa tira a apagada da memória e do cache assim mesmo"
- "o 202 que chega depois de apagar não devolve o pedido à memória, e o do Início ainda no ar vai para a conversa que nasceu"

E um quarto, vermelho antes do ajuste da 1ª rodada: "sair da conversa e voltar a ela com o apagar no ar, sem nada guardado na aba: a resposta a
tira da tela, com uma leitura só".

## Correção

- `GerirConversa.tsx`, com a tela do pedido ainda montada: no `onSuccess` do `mutate`, `removeQueries` na mesma passada da navegação (a ordem
  entre as duas chamadas não muda o resultado, e nenhum teste a cobra).
- `GerirConversa.tsx`, com a professora já fora dela (o `onSuccess` do `mutate` não roda): no `onSuccess` da mutação, `resetQueries` no lugar do
  `removeQueries`. Ele esvazia o dado e avisa a tela nova da conversa, se houver, que lê de novo e recebe o 404.
- Nos dois caminhos, `forget(id)` limpa a memória da aba e só então relê as outras (`invalidateQueries`).
- `memoria-do-professor.ts`: `esquecerConversa(id)` limpa o ciclo, o cartão e a geração de cada ferramenta, e tira a chave do pedido no ar de
  `ENVIOS_DA_SESSAO`, para o `202` dele não gravar nada.

## Mutações

--faltando: 0 linhas (15 blocos, 0 motivos)

```mutacao
arquivo: apps/web/src/areas/professor/assistente/GerirConversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o último pedido, o cartão e as gerações da apagada saem da memória da aba
falha: leiturasDe(rede, C)).toBe(1)
-       if (naTela.current) return
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/GerirConversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o último pedido, o cartão e as gerações da apagada saem da memória da aba
falha: leiturasDe(rede, C)).toBe(1)
-     naTela.current = true
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/GerirConversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › a resposta do apagar que chega com ela já em outra conversa
falha: cicloDaConversa(C).read()).toBeUndefined()
        void cliente.resetQueries({ queryKey: conversaDoAssistenteQueryOptions(id).queryKey })
-       forget(id)
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/GerirConversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › sair da conversa e voltar a ela com o apagar no ar
falha: screen.getByText('Esta conversa não existe mais.')
-       void cliente.resetQueries({ queryKey: conversaDoAssistenteQueryOptions(id).queryKey })
+       cliente.removeQueries({ queryKey: conversaDoAssistenteQueryOptions(id).queryKey })
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/GerirConversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › a resposta do apagar que chega com ela já em outra conversa
falha: queryByText('PERGUNTA ANTIGA')).toBeNull()
-       void cliente.resetQueries({ queryKey: conversaDoAssistenteQueryOptions(id).queryKey })
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/GerirConversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › sair da conversa e voltar a ela com o apagar no ar
falha: leiturasDe(rede, C)).toBe(2)
-       void cliente.resetQueries({ queryKey: conversaDoAssistenteQueryOptions(id).queryKey })
        forget(id)
+       void cliente.resetQueries({ queryKey: conversaDoAssistenteQueryOptions(id).queryKey })
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/GerirConversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › a resposta do apagar que chega com ela já em outra conversa
falha: cicloDaConversa(C).read()).toBeUndefined()
-       naTela.current = false
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/GerirConversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o último pedido, o cartão e as gerações da apagada saem da memória da aba
falha: cicloDaConversa(C).read()).toBeUndefined()
          cliente.removeQueries({ queryKey: conversaDoAssistenteQueryOptions(id).queryKey })
-         forget(id)
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/GerirConversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › a apagada sai do cache
falha: leiturasDe(rede, C)).toBe(2)
-         cliente.removeQueries({ queryKey: conversaDoAssistenteQueryOptions(id).queryKey })
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/GerirConversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › a apagada sai do cache
falha: leiturasDe(rede, B)).toBe(2)
      esquecerConversa(id)
-     void cliente.invalidateQueries({ queryKey: CONVERSA_QUERY_KEY })
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/memoria-do-professor.ts
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o 202 que chega depois de apagar
falha: cicloDaConversa(C).read()).toBeUndefined()
-   ENVIOS_DA_SESSAO.guardar(ENVIOS_DA_SESSAO.read()?.filter((chave) => chave !== envio))
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/memoria-do-professor.ts
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o 202 que chega depois de apagar
falha: cicloDaConversa(A).read()).toMatchObject(
-   ENVIOS_DA_SESSAO.guardar(ENVIOS_DA_SESSAO.read()?.filter((chave) => chave !== envio))
+   ENVIOS_DA_SESSAO.guardar([])
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/memoria-do-professor.ts
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o último pedido, o cartão e as gerações da apagada saem da memória da aba
falha: cicloDaConversa(C).read()).toBeUndefined()
-   cicloDaConversa(conversa).guardar(undefined)
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/memoria-do-professor.ts
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o último pedido, o cartão e as gerações da apagada saem da memória da aba
falha: cartaoDaConversa(C).read()).toBeUndefined()
-   cartaoDaConversa(conversa).guardar(undefined)
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/memoria-do-professor.ts
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o último pedido, o cartão e as gerações da apagada saem da memória da aba
falha: ferramenta).toBeUndefined()
-   for (const ferramenta of FERRAMENTAS) geracaoDaFerramenta(ferramenta, conversa).guardar(undefined)
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| frontend-reviewer (1ª) | "Fora deste diff: em `.processo/vitrine/professora--conversa-aberta--celular.png`, as opções "Usar a ferramenta" e "Só conversar" aparecem cobertas pela caixa de pedido. Vale conferir em `apps/web/src/areas/professor/assistente/Conversa.tsx:195` se a rolagem até o fim deixa as duas à vista a 360 px. Não confirmei se o defeito é real ou só a posição de rolagem da foto. Se for real, merece uma correção própria." | `TODO.md`: está fora deste diff, em `Conversa.tsx`, que esta correção não toca |
| test-engineer (2ª) | "`Conversa.test.tsx:1677`: o caso de sair e voltar só roda sem nada guardado na aba. Repeti-lo com `guardarDaApagada()` provaria que continua sendo uma leitura só quando a limpeza da memória também redesenha a tela. A causa descrita no documento cita esse caminho." | `TODO.md` (dono: Implementador, na próxima tarefa que tocar `Conversa.test.tsx`) |
| test-engineer (2ª) | "`Conversa.test.tsx:1695`: a troca de escola não cobre um pedido da sessão nova ainda no ar (`etapa: 'enviando'`). Seria a prova direta de que `esquecerConversa` não derruba o envio dela em `ENVIOS_DA_SESSAO`. Hoje isso só é provado dentro da mesma sessão, pelo caso do `202` do Início." | `TODO.md` (dono: Implementador, na próxima tarefa que tocar `Conversa.test.tsx`) |
| frontend-reviewer (2ª) | "A 360 px, a caixa de pedido ainda cobre "Usar a ferramenta" e "Só conversar" em `professora--conversa-aberta--celular.png`. (...) Pelo código, a caixa fica num `StickyFooter` (`apps/web/src/areas/professor/assistente/Conversa.tsx`, por volta da linha 354). Não confirmei se a rolagem mostra as duas opções." | Já está no `TODO.md`, pela linha da 1ª rodada; fora deste diff |
| privacy-guardian e conformidade-reviewer (2ª) | Refazer as duas fotos do Início da escola cheia, que mostravam "Não foi possível carregar esta parte do Turmma" | Feito nesta rodada: refeitas, o Início carregou nos dois tamanhos (o frontend-reviewer também as refez e confirmou). Sem causa confirmada; não se repetiu |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-23 10:55:57 | 2026-12-23 10:56:42 | `tenancy-guardian` | 1 | APROVADO | a6d44ffa6641dba6e |
| 2026-12-23 10:56:01 | 2026-12-23 10:56:42 | `conformidade-reviewer` | 1 | APROVADO | ae1216e8607f0814b |
| 2026-12-23 10:55:49 | 2026-12-23 10:56:45 | `privacy-guardian` | 1 | APROVADO | a25504c63c83f594c |
| 2026-12-23 10:56:05 | 2026-12-23 10:57:16 | `frontend-reviewer` | 1 | APROVADO | a8abf98afcacc1995 |
| 2026-12-23 10:56:09 | 2026-12-23 10:58:45 | `test-engineer` | 1 | APROVADO | a2af24b7ff18c1da9 |
| 2026-12-23 10:55:53 | 2026-12-23 10:59:20 | `infra-guardian` | 1 | APROVADO | a26c5d623fb651476 |
| 2026-12-23 11:36:09 | 2026-12-23 11:36:34 | `tenancy-guardian` | 2 | APROVADO | a8f54e63be2a63e8c |
| 2026-12-23 11:35:59 | 2026-12-23 11:36:45 | `privacy-guardian` | 2 | APROVADO | a42deedbf2eb0a98b |
| 2026-12-23 11:36:14 | 2026-12-23 11:36:55 | `conformidade-reviewer` | 2 | APROVADO | a99706dc4da40d732 |
| 2026-12-23 11:36:04 | 2026-12-23 11:37:06 | `infra-guardian` | 2 | APROVADO | ae156f85353b75d69 |
| 2026-12-23 11:36:23 | 2026-12-23 11:37:30 | `test-engineer` | 2 | APROVADO | a8bb57c00428b06f8 |
| 2026-12-23 11:36:18 | 2026-12-23 11:37:31 | `frontend-reviewer` | 2 | APROVADO | ad33d4c651eab4d4c |
