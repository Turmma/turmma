# Correção — o e2e da turma indisponível não conta com o nome da escola no topo

**Origem:** esteira run 51801063259, em `b4abc09`, job "e2e 1/14" (os outros 22 jobs passaram). Da tarefa 18.0 (`ff86c714`)
**Subagentes obrigatórios:** `test-engineer`, `revisor-geral`, `frontend-reviewer`, `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`, `infra-guardian`

## Sintoma

`e2e/acesso-da-turma.spec.ts:535`, no `chromebook`, os três casos (vínculo pendente, vínculo encerrado e turma que não existe):

```
Expected: "Voltar para TurmasTurmaEsta turma não está disponível para você agora: …"
Received: "Escola: Colégio sintético 4c1f1e19Voltar para TurmasTurmaEsta turma não está disponível para você agora: …"
```

## Fora desta correção

nada

## Causa

A 18.0 pôs o nome da escola da sessão à esquerda do sino, dentro do `<main>`, quando o professor está em Turmas com o trilho
(`CascaDaEscola.tsx`, `escolaNoTopo`). Os três casos comparam o texto inteiro do `<main>` sem o sino, por extenso, e não
contam com essa linha. No `celular` o nome está na barra do topo, fora do `<main>`, e os casos seguem iguais. O defeito é do
teste, e não da tela. A 18.0 não rodou `e2e/acesso-da-turma.spec.ts`.

O nome e o papel vêm da mesma consulta, o `/v1/eu`: a área só é montada depois dela (`routes.tsx`, `AreaDoPapel`), e por isso
o nome já está na tela quando o aviso aparece. A comparação não ganha espera.

## Teste que reproduz

`e2e/acesso-da-turma.spec.ts › a turma <endereço> responde com o aviso da turma indisponível, igual às outras, …` (os três
casos que já existiam). Antes da correção, o arquivo inteiro na máquina: vermelhos só os três do `chromebook`, com a mesma
diferença da esteira; verdes os três do `celular` e os demais casos. Depois: os três verdes nos dois projetos (6 de 6).

## Correção

Só o teste. Com o trilho (`chromebook`), o texto esperado passa a ser `Escola: <nome da escola da professora>` seguido do
mesmo `TELA_DA_TURMA_INDISPONIVEL`; no `celular`, só ele. O nome é afirmado por extenso, e não tirado do texto como o sino:
ele é parte do que a tela diz, e os três endereços continuam obrigados ao mesmo texto. A tela não mudou.

**Mesmo padrão:** `textoDaTelaSemOSino` só é usado nesse caso. Os outros e2e não comparam por extenso o texto inteiro do
`<main>` em Turmas (`grep -rnE "textContent|innerText|toHaveText" e2e`), e na mesma esteira só o job "e2e 1/14" caiu, só com
estes três casos.

## Mutações

`--faltando`: 0 linhas (1 bloco, 0 motivos). A correção não tem linha de produção; o bloco prova a asserção nova, que cai se
o nome sair do topo.

```mutacao
arquivo: apps/web/src/components/CascaDaEscola.tsx
teste: e2e/acesso-da-turma.spec.ts › a turma que não existe responde com o aviso da turma indisponível, igual às outras, com o sino já lido
falha: toBe(`${escolaNoTopo}${TELA_DA_TURMA_INDISPONIVEL}`)
-   const escolaNoTopo = emTurmas && !lateralNaPagina ? dados?.escola.nome : undefined
+   const escolaNoTopo = undefined as string | undefined
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| `frontend-reviewer` (1ª) | Na barra de topo a 360 px o nome da escola sai como "Colég..." quando há avisos no sino (`apps/web/src/components/CascaDaEscola.tsx:434`); para quem dá aula em mais de uma escola, cinco letras quase não dizem em qual está. | Já está no `TODO.md` (itens nas linhas 6219 e 6316; o de 6219 pede a correção, dono Orquestrador). Anterior a esta correção, que não toca `apps/web`. |
| `frontend-reviewer` (1ª) | Na barra de baixo, "Ferramentas" sai como "FERRAMEN..." (`apps/web/src/components/BarraDeBaixo.tsx:93`). | Já está no `TODO.md` (itens nas linhas 1968, 6219 e 6458). Anterior a esta correção, que não toca `apps/web`. |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-25 12:39:29 | 2026-12-25 12:39:52 | `revisor-geral` | 1 | APROVADO | a36d095d8bda5b29d |
| 2026-12-25 12:39:26 | 2026-12-25 12:39:56 | `test-engineer` | 1 | APROVADO | afe4c4a889fbc1835 |
| 2026-12-25 12:39:36 | 2026-12-25 12:39:57 | `tenancy-guardian` | 1 | APROVADO | a216402fc223178c0 |
| 2026-12-25 12:39:47 | 2026-12-25 12:40:05 | `infra-guardian` | 1 | APROVADO | a1691ba54febbd686 |
| 2026-12-25 12:39:40 | 2026-12-25 12:40:05 | `privacy-guardian` | 1 | APROVADO | a854409b5e87e07a7 |
| 2026-12-25 12:39:43 | 2026-12-25 12:40:06 | `conformidade-reviewer` | 1 | APROVADO | ae157e64f92866215 |
| 2026-12-25 12:39:33 | 2026-12-25 12:40:15 | `frontend-reviewer` | 1 | APROVADO | a16bf48ca4c857471 |
| 2026-12-25 13:05:36 | 2026-12-25 13:06:00 | `test-engineer` | 2 | APROVADO | a688dbe267e1b8cad |
| 2026-12-25 13:05:45 | 2026-12-25 13:06:05 | `revisor-geral` | 2 | APROVADO | acd4760acf789bedf |
