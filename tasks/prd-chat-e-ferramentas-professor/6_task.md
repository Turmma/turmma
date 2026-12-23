# Tarefa 6.0 — A lateral lista as conversas do professor

**Funcionalidade:** chat-e-ferramentas-professor · **Depende de:** 10.0
**Subagentes obrigatórios:** `privacy-guardian`, `conformidade-reviewer`, `frontend-reviewer`
**Porte:** grande

## Objetivo

O professor vê as próprias conversas da escola ativa, agrupadas por dia, e abre qualquer uma: na lateral, em `/professor/conversas` pelo
trilho, ou pela gaveta do celular.

## Contexto necessário

- `techspec.md` §9 ("A lista"); `cenarios.md` §7; `prd.md` RF2, RF4
- `cenarios.md` §3: as linhas "Lista" e "Todas"; §1, o agrupamento (6.0)
- `.claude/rules/50`; `docs/interface.md` 1, 9.4 e 11.1
- A conversa reaberta pela lista, inclusive a de ano encerrado, mantém o selo de IA nas mensagens do agente (regra 70, item 4a; recomendação
  do `conformidade-reviewer` na 12.0)
- `apps/web/src/areas/navigation.ts`, o guia do topo: a casca é da entrada e **não importa a área nem usa `import()`**
  (`casca-sem-import.test.ts`). Copie o sino: a casca desenha uma âncora vazia (`sino-anchor-context.ts`) e a área a preenche por
  `createPortal`
- "Conversas" não entra em `NAVIGATION`: seriam cinco lugares, e a barra de baixo sumiria (`MAXIMO_NA_BARRA`). O trilho não rola: a
  pilha inteira cabe em 600 px de altura

## Subtarefas

- [ ] 6.1 — `ListaDeConversas`, com os quatro estados e os grupos pelo dia de `America/Sao_Paulo`
- [ ] 6.2 — Na lateral a ≥ 1024 px, rolando por dentro, com "Nova conversa" no alto e o pé com "Sair" à vista; na gaveta abaixo de 768 px
- [ ] 6.3 — O item "Conversas" no trilho, e a página `/conversas`
- [ ] 6.4 — "Mostrar mais conversas", só por botão; a falha mantém as carregadas
- [ ] 6.5 — A lista relida depois de conversa nova, mensagem, renomear e apagar: a chave dela começa por `CONVERSA_QUERY_KEY`
- [ ] 6.6 — `docs/interface.md` 1 e 11.1
- [ ] 6.7 — Testes

## Arquivos previstos

|Arquivo|Novo ou alterado|
|---|---|
|`apps/web/src/areas/professor/conversas/`|novo|
|`apps/web/src/areas/professor/routes.tsx`|alterado|
|`apps/web/src/areas/navigation.ts`|alterado|
|`apps/web/src/areas/navigation.test.ts`|alterado|
|`apps/web/src/api/chaves-do-professor.ts`|alterado|
|`apps/web/src/paths.ts`|alterado|
|`apps/web/src/components/conversas-anchor-context.ts`|novo|
|`apps/web/src/components/CascaDaEscola.tsx`|alterado|
|`apps/web/src/components/CascaDaEscola.test.tsx`|alterado|
|`apps/web/src/components/casca-sem-import.test.ts`|alterado|
|`apps/web/src/components/itens-da-lateral.tsx`|alterado|
|`e2e/professor-conversas.spec.ts`|novo|
|`e2e/support/assistente.ts`|alterado|
|`e2e/casca.spec.ts`|alterado|
|`e2e/casca-no-celular.spec.ts`|alterado|
|`docs/interface.md`|alterado|

## Testes que provam a regra

|Cenário|Tipo|O que prova|O que distingue|Caso|
|---|---|---|---|---|
|23h30 em São Paulo|unidade|RF2: é "Hoje"|dia seguinte em UTC||
|Fronteira de 1 dia|unidade|"Hoje" e "Ontem"|23h59 e 00h00 locais||
|Fronteira de 7 dias|unidade|"Últimos 7 dias" e "Mais antigas"|os dois lados||
|Os grupos|unidade|os quatro nomes; grupo sem conversa não aparece|um grupo vazio||
|"Nova conversa"|e2e|leva a Início|de dentro de uma conversa||
|Ano encerrado|unidade|"2026" por escrito|outra, do ano em curso||
|Conversa aberta|e2e|só ela com `aria-current`|duas de mesmo título||
|Carregando|unidade|o texto do §3|leitura presa||
|Vazia|unidade|o texto do §3|sem erro junto||
|Erro|unidade|"Tentar de novo" traz a lista|segunda leitura boa||
|"Mostrar mais conversas"|e2e|vêm as 30 seguintes, um pedido só|60; dois toques||
|O botão|e2e|44 px|altura medida||
|Foco|e2e|vai à primeira nova|a 31ª||
|Rolar até o fim|e2e|não carrega (D59)|pedidos contados||
|Falha na segunda página|unidade|as 30 ficam; "Tentar de novo" no lugar|nova tentativa, mesmo cursor||
|60 conversas a 1366×768|e2e|rola por dentro; página não|"Sair" à vista||
|Janela baixa|e2e|mínimo de duas linhas|600 px de altura||
|Trilho|e2e|"Conversas" leva a `/conversas`|nome acessível; "Sair" à vista a 600 px||
|Abaixo de 768 px|e2e|chega pela gaveta|barra ainda com 4 lugares||
|`/conversas` a ≥ 1024 px|e2e|a mesma lista|sem segunda leitura||
|Coordenação e aluno|unidade|sem lista nem leitura|rede contada||
|Enviar, renomear, apagar|e2e|a lista muda sem recarregar|menos de 30 s||
|360 px|e2e|nada rola de lado|título de 80 letras||
|Uma ação cheia; `VOCABULARIO_DE_NOTA`; axe|e2e|regras 50 e 70|lateral, trilho, página||
|Recomeço|e2e|segunda pessoa e outra escola não veem a lista|leitura de A chega depois||

## Como testar

- Fuso: `semana.test.ts › hoje é o do fuso da escola, …`, relógio fixo.
- Páginas e foco: `Criados.test.tsx › com mais páginas por ler, …`; `e2e/professor-criados.spec.ts › com dado: a lista em páginas, …`.
- "Sair" a 600 px: `conferirOSair`, `e2e/casca.spec.ts:738`. Página: `paginaNaoRola`.
- Recomeço: `e2e/troca-de-escola.spec.ts › resposta atrasada: …`; `Criados.test.tsx › a sessão que troca esvazia a lista: …`. Mesma entrada: reabrir `/conversas`. Diálogo: não se aplica.
- Apoio: `mockAssistenteApi` com `GET /assistente/conversas`.
- Armadilha: frontend 1ª (só por botão).
- `node tools/ci/e2e.ts --manter-ambiente e2e/casca.spec.ts`.
- **Telas:** professora, qualquer página a 1366; `/professor/conversas` a 900 e 360.
- `CascaDaEscola.test.tsx:211`: a casca só lê a sessão; quem lê a lista é a área. Rode também `casca.spec.ts` (:458, :514, :564, :738), `troca-de-escola.spec.ts:91`, `professor-criados.spec.ts:211`.

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

## Fora do escopo desta tarefa

Buscar, fixar e mover conversa (P05, P06).

## Divergências resolvidas nesta tarefa

Por quem implementa.

## Mutações

Por quem implementa.

## Recomendações sem aplicar

Por quem implementa.
