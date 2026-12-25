# Achados das revisões — `tasks/correcoes/2026-12-25-escola-ativa-na-turma-indisponivel.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-25 12:39:52 · `tasks/correcoes/2026-12-25-escola-ativa-na-turma-indisponivel.md`

```
VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum
Recomendações:
- e2e/acesso-da-turma.spec.ts:38
  O comentário de `TELA_DA_TURMA_INDISPONIVEL` ainda diz "Tudo o que `main` diz na turma indisponível, sem o sino".
  No `chromebook` isso deixou de ser verdade, porque o `main` leva antes o nome da escola. Trocar por
  "sem o sino e sem o nome da escola no topo", para não contradizer o comentário novo das linhas 525-526.
```

**O que conferi**
- **Causa:** `CascaDaEscola.tsx:234` e `:358-361` só põem `Escola: <nome>` no `<main>` em Turmas com o trilho. É o comportamento pedido na 18.0 (`docs/interface.md` 11.1 e `techspec.md` §9). O defeito era do teste.
- **Sem espera nova:** `AreaDoPapel` (`routes.tsx:136-154`) só monta a área depois do `/v1/eu`, de onde também vem o nome da escola. A comparação sem espera se sustenta.
- **Mesmo padrão em outros e2e:** busquei `textContent`, `innerText` e `toHaveText` sobre o `main`. Não achei outro caso que compare por extenso o texto inteiro do `main` em Turmas.
- **Mutações:** `--faltando` não lista nenhuma linha. O bloco declarado cita a linha que existe hoje em `CascaDaEscola.tsx`.
- **Fotos:** no computador, o nome aparece à esquerda do sino, na escola cheia e na vazia. No celular, ele fica na barra do topo. As quatro fotos batem com o texto que o teste espera.

## test-engineer · 1ª rodada · APROVADO · 2026-12-25 12:39:56 · `tasks/correcoes/2026-12-25-escola-ativa-na-turma-indisponivel.md`

VEREDITO: APROVADO

**Cenários exigidos** (a correção mexe só no teste, sem linha de produção):
1. Os três endereços (vínculo pendente, vínculo encerrado, turma que não existe) dão o mesmo texto de tela, por extenso.
2. No `chromebook`, o `<main>` traz antes o nome da escola da sessão; no `celular`, não traz.
3. Permissão: sem vínculo confirmado, a tela não mostra nome de turma, seção de acesso nem botão da turma.
4. Isolamento: o nome no topo é o da escola da sessão, e o aviso não distingue "não existe" de "não é sua".
5. O texto é o mesmo com o sino carregando e com o sino já lido.

**Cobertos:** todos.
- **1, 2, 3 e 5:** `e2e/acesso-da-turma.spec.ts:532-571`, nos dois projetos. A igualdade é exata (`toBe`), com o nome vindo de `professora.escolaNome`, que é único por execução. Se o nome sumir do topo, trocar de escola ou aparecer no `<main>` do celular, o caso falha. O nome não é retirado do texto comparado, então a correção não enfraquece a asserção.
- **4, turma de outra escola:** já coberto em `e2e/acesso-da-turma.spec.ts:1251-1257`.
- **4, escola ativa:** já coberto em `apps/web/src/components/CascaDaEscola.test.tsx:490-624`, com professor de duas escolas, troca de pessoa na aba e as três larguras.

**O que conferi:**
- **Mutação:** o bloco troca `escolaNoTopo` por `undefined`, na linha que existe em `CascaDaEscola.tsx:234`. Isso tira o prefixo e chega à asserção alterada, então o vermelho é pelo motivo certo. Não há cláusula de produção nova sem bloco.
- **Sem espera a mais:** confere. `AreaDoPapel` (`routes.tsx:136-155`) só monta a área com o `/v1/eu` lido, a mesma consulta que dá o nome. Ler o texto uma vez só, depois do aviso visível, não abre corrida.
- **Mesmo padrão:** não achei outro e2e que compare por extenso o `<main>` inteiro em Turmas. `professor-artefato.spec.ts:309` e `professor-criados.spec.ts:295` comparam duas leituras da mesma tela, e não um texto fixo.
- **Proibidos:** o diff não traz `.skip`, teste comentado nem mock que esconda a regra. IA e concorrência não se aplicam.
- **Fotos:** batem com o texto esperado. O nome está à esquerda do sino no computador e na barra do topo no celular.

Não rodei o e2e. O "6 de 6" é o que o documento declara, e a auditoria foi por leitura do diff, do código e das fotos.

**Bloqueantes:** nenhum

**Recomendações:**
- `e2e/acesso-da-turma.spec.ts:564`: a condição é `hasTouch`, mas o que decide na tela é a largura (768 px), como diz o comentário das linhas 525-526. Hoje dá no mesmo, porque os projetos são 1366 px sem toque e 360 px com toque. Um projeto futuro de tablet com toque quebraria aqui; usar `page.viewportSize()` diria a regra real.

Arquivos relevantes:
- e2e/acesso-da-turma.spec.ts
- tasks/correcoes/2026-12-25-escola-ativa-na-turma-indisponivel.md
- apps/web/src/components/CascaDaEscola.tsx
- apps/web/src/components/CascaDaEscola.test.tsx

## frontend-reviewer · 1ª rodada · APROVADO · 2026-12-25 12:40:15 · `tasks/correcoes/2026-12-25-escola-ativa-na-turma-indisponivel.md`

VEREDITO: APROVADO

Tela vista: sim (4 fotos lidas, cheia e vazia, a 1366 px e a 360 px)

Estados: ok. A tela não mudou. As fotos mostram só o aviso de turma indisponível, porque o endereço fotografado não existe. Carregando, erro e com dado não aparecem nelas; há casos para os três em `e2e/acesso-da-turma.spec.ts` (linhas 358, 398, 442, 477 e 502), que li só pelo título.

Acessibilidade: sem mudança. O "Escola: " lido só pelo leitor de tela (`apps/web/src/components/CascaDaEscola.tsx:360`) confere com o texto que o teste passou a esperar. O caso segue exigindo o axe sem violação grave e que o aviso não puxe o foco.

Chromebook fraco: sem impacto, porque não há código de produção no diff. A página não rola a 1366 × 768. Não rodei o e2e; os 6 de 6 verdes são o que o documento da correção declara.

Celular: ok. A 360 px não há rolagem horizontal, o aviso quebra em linhas sem corte e a escola fica na barra do topo, fora do `main`, como o teste supõe.

Ação oficial protegida: sim (a tela não tem ação oficial).

A correção está certa. O comportamento da tela é o que `docs/interface.md:2561-2564` pede: a partir de 768 px, em Turmas com o trilho, o nome da escola fica no topo; abaixo disso, continua na barra de topo. O teste estava desatualizado. O novo texto esperado é escrito por extenso e os três endereços continuam obrigados à mesma tela.

Bloqueantes: nenhum

Recomendações (nenhuma é deste diff):
- Na barra de topo a 360 px o nome da escola sai como "Colég..." quando há avisos no sino (foto `.processo/vitrine/professora--professor-turmas-00000000-0000-7000-8000-000000000000--celular.png`, `apps/web/src/components/CascaDaEscola.tsx:434`). O corte é do `truncate` e não vem desta correção. Para quem dá aula em mais de uma escola, porém, cinco letras quase não dizem em qual está. Vale um item próprio.
- Na barra de baixo, "Ferramentas" sai como "FERRAMEN..." (`apps/web/src/components/BarraDeBaixo.tsx:93`). O corte está previsto no componente, mas um rótulo de navegação cortado merece revisão em item próprio.
