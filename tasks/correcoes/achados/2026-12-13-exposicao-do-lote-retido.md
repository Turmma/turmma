# Achados das revisões — `tasks/correcoes/2026-12-13-exposicao-do-lote-retido.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-13 18:48:35 · `tasks/correcoes/2026-12-13-exposicao-do-lote-retido.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta tarefa. Ela só altera dois documentos, `docs/aia/ouro-retido/README.md` e o registro `docs/aia/ouro-retido/RETIDOS.json`, sem mexer em código, migration, seed ou job. Autor humano: não se aplica.
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok. Nenhum fluxo de saída de IA mudou.
Supervisão do tutor: ok. O tutor não foi tocado.
Autonomia declarada e visível: sim. Nada mudou aqui.
Bloqueantes: nenhum

O que conferi:
- **O que a regra 70 pede aqui.** O lote retido mede o barramento do `julgamentoDeTextoDeAluno`, que guarda a D55 e o item 2a da regra. O que importa é que uma medida futura feita com esse lote não seja tomada como independente. A nota garante isso nos dois lugares. No README, uma medida feita com padrão escrito a partir de `a99530ef` vai em `medidasDepois` e é marcada como não independente. No `RETIDOS.json`, a nota foi incluída no início de `notas` e remete ao README.
- **Nenhum conteúdo de amostra foi copiado.** A amostra exposta é citada só pela linha 256, sem id nem texto. As outras notas do registro, que já citam ids, existiam antes desta tarefa. Também não abri nenhum lote.
- **O JSON continua válido.** `tools/ia/lotes-retidos.test.ts` e `tools/ia/amostras.test.ts` passam: 2 arquivos, 92 testes, todos verdes.
- **A afirmação "a branch não mexeu no padrão" se confirma até onde dá para ver.** Desde a base da branch (`66b5985e`), `docs/aia/ouro/` e `packages/core/src/ia/medida-do-ouro.ts` não mudaram. Os arquivos alterados em `packages/core/src/ia/` são da geração de objetiva e da rubrica, não desse barramento.
- **A medida existente segue válida.** A medida independente de `1f770ea` é anterior a `a99530ef`, então a nota está certa em dizer que a exposição não muda o que já foi medido.

Recomendações:
- Hoje a condição de "não independente" existe só em texto livre (`notas` e README), e nada a faz valer. Vale criar um campo estruturado no registro do lote, por exemplo `exposicoes: [{ data, commit, linha }]`, e um caso em `tools/ia/lotes-retidos.test.ts` que recuse medida posterior ao commit de exposição sem a marca de não independente.
- A referência pela linha 256 se perde se alguém reformatar o arquivo. Faz sentido manter assim, já que trocar pelo id exigiria abrir o lote. Mesmo assim, convém registrar que a linha vale para o arquivo como está no commit `a99530ef`.
- A causa foi um `grep` que alcançou `docs/aia/ouro-retido/`. Para retro: um hook ou um `.ignore` (rg) e `.gitattributes`/`git grep` com exclusão padrão dessa pasta tornariam a proteção estrutural, em vez de depender de disciplina.

Arquivos:
- docs/aia/ouro-retido/README.md
- docs/aia/ouro-retido/RETIDOS.json
- tasks/correcoes/2026-12-13-exposicao-do-lote-retido.md

## revisor-geral · 1ª rodada · APROVADO · 2026-12-13 18:48:44 · `tasks/correcoes/2026-12-13-exposicao-do-lote-retido.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok. Esta correção só registra um fato em documento. Não cita seção de Tech Spec e não muda arquitetura, código, lote nem medida.
Portão local: carimbo válido ("portão local válido para o código atual (typecheck, lint, segredo, dependencias, unidade, alvo)")
Bloqueantes: nenhum

O que conferi:
- **Tamanho da mudança.** O diff se resume a um parágrafo no `README.md` e a uma entrada nova no começo de `notas`, no registro do `julgamentoDeTextoDeAluno-retido-1`. O `sha256`, a `medidaIndependente`, `consumido` e `medidasDepois` ficaram como estavam, e o `RETIDOS.json` continua sendo JSON válido. Não abri nenhum lote.
- **A nota diz que a branch não mexeu no padrão do `julgamentoDeTextoDeAluno`. Isso confere.** O padrão é `conversaPedeJulgamentoDeTextoDeAluno`, em `packages/core/src/ia/tasks/propor-ferramenta.ts`, e não tem diff entre o `merge-base` com `develop` e o `HEAD`. Em `packages/core/src/ia`, a branch só mudou geração de objetiva e a conferência de rubrica (`rubrica-gerada.ts`). Nada disso é o padrão que o lote mede.
- **Quem pode alterar.** O cabeçalho do `README.md` diz que só o Arquiteto altera, com o `conformidade-reviewer`, num commit só de documento. A tarefa segue isso: o texto é do Arquiteto, o `conformidade-reviewer` está entre os revisores obrigatórios, e só mudam documentos.
- **Falta de teste vermelho.** A tarefa não tem teste que falhe antes da correção e diz por quê: o defeito é uma anotação que faltava. Como evidência, apresenta o `git diff` e os testes de `tools/ia/lotes-retidos.test.ts` e `tools/ia/amostras.test.ts` passando. Não há regra de negócio aqui que precise de teste.

Recomendações:
1. `docs/aia/ouro-retido/README.md:30-31`: a frase "Medida futura com ele que use um padrão escrito a partir de `a99530ef` vai em `medidasDepois`, como não independente" repete uma regra que já vale para todo lote consumido (linhas 16-17 do mesmo arquivo). O que a nota acrescenta é a obrigação de citá-la. Vale reescrever para deixar isso claro e não sugerir que a medida feita com padrão anterior a `a99530ef` ainda seria independente.
2. A amostra exposta é identificada pela "linha 256", que muda se o lote for reformatado, enquanto o resto da pasta usa ids (`RJ-0xx`). Quando alguém autorizado a abrir o lote mexer nele, vale trocar a linha pelo id, no `README.md` e no `RETIDOS.json`.

## test-engineer · 1ª rodada · APROVADO · 2026-12-13 18:48:46 · `tasks/correcoes/2026-12-13-exposicao-do-lote-retido.md`

VEREDITO: APROVADO

**Cenários exigidos.** A correção só anota um fato em documento. Não muda comportamento de código, regra de domínio nem dado de escola. Por isso não cabem aqui caminho feliz, permissão, isolamento ou concorrência. O que precisa ser provado:
- A nota aparece no `README.md` e em `notas`, no registro do `julgamentoDeTextoDeAluno-retido-1` dentro do `RETIDOS.json`.
- O `RETIDOS.json` continua sendo JSON válido, com a mesma forma (`lotes`), e as ferramentas que o leem continuam funcionando.
- A nota não cita id retido junto com texto, nem fora nem dentro da pasta. A amostra é indicada pela linha, sem id.
- Nenhum lote, número de medida ou código mudou.

**Cobertos.**
- O `git diff` mostra só um parágrafo novo no `docs/aia/ouro-retido/README.md` e uma entrada nova em `notas` no `docs/aia/ouro-retido/RETIDOS.json`. Nenhum lote nem medida foi tocado.
- O `JSON.parse` do `RETIDOS.json` funciona, e a chave do topo continua `lotes`.
- Rodei `npx vitest run` sobre `tools/ia/lotes-retidos.test.ts`, `tools/ia/amostras.test.ts`, `tools/guardas/ids-retidos-sem-texto.test.ts` e `tools/ia/avaliar-modelos.test.ts`: 4 arquivos e 253 testes passaram. Um deles varre a árvore real e prova que não há id retido com texto fora da pasta: "a árvore de hoje passa: nenhum id retido com texto fora de docs/aia/ouro-retido/…", na linha 231 do `tools/guardas/ids-retidos-sem-texto.test.ts`. Isso inclui o arquivo novo em `tasks/correcoes/`.
- Não há cláusula de código nova, então a falta de bloco de mutação está certa. Também não achei `.skip` nem mock.
- Não abri nenhum lote `*-retido-*.json`.

**Bloqueantes:** nenhum.

**Recomendações:**
1. Em "Teste que reproduz", o texto diz que `tools/ia/lotes-retidos.test.ts` e `tools/ia/amostras.test.ts` "leem o registro". Na verdade os dois montam um `RETIDOS.json` de mentira numa raiz temporária, e nenhum deles lê o registro real. O teste que de fato lê a árvore real é o `tools/guardas/ids-retidos-sem-texto.test.ts`, na linha 231. A validade do JSON real foi conferida à parte, com `JSON.parse`. Vale corrigir a citação para a validação e a retro não contarem com uma evidência que não existe.
2. A regra nova, de que uma medida futura com padrão escrito a partir de `a99530ef` entra em `medidasDepois` como não independente, só vale por disciplina: nenhum teste a impõe. Fica para a retro decidir se vira uma checagem em `packages/core/src/ia/medida-do-ouro.ts`, por exemplo uma marca `independente: false` exigida quando o lote tem exposição anotada. Isso está fora do escopo desta correção, que só registra o fato.
