# Achados das revisões — `tasks/correcoes/2026-12-16-nota-da-exposicao-do-lote-retido.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## test-engineer · 1ª rodada · APROVADO · 2026-12-16 18:55:03 · `tasks/correcoes/2026-12-16-nota-da-exposicao-do-lote-retido.md`

VEREDITO: APROVADO

Cenários exigidos: a correção só muda texto: um parágrafo de `docs/aia/ouro-retido/README.md`, uma entrada de `notas` em `docs/aia/ouro-retido/RETIDOS.json` e dois itens marcados em `TODO.md`. Não muda comportamento nem acrescenta cláusula de código, então não há regra nova para um teste provar nem mutação a conferir. O que precisava ser provado era isto:
- o que foi aplicado é o patch do Arquiteto, sem edição à mão;
- o `RETIDOS.json` continua válido para quem o lê no código;
- a entrada de `notas` não traz texto de amostra retida;
- a afirmação "o arquivo não mudou desde `3b44efe4`" é verdadeira.

Cobertos:
- **Patch:** `git apply --reverse --check .processo/ordens/ouro-retido-nota-da-exposicao.patch` passa limpo. O diff da árvore é exatamente o patch, sem nada à mão.
- **Registro:** rodei `tools/ia/amostras.test.ts`, `tools/ia/lotes-retidos.test.ts` e `tools/guardas/ids-retidos-sem-texto.test.ts`. Os três leem o `RETIDOS.json` real e passaram: 3 arquivos, 126 testes. O formato do registro segue válido, e a nota nova continua sem texto de amostra.
- **`3b44efe4`:** `git log` do `julgamentoDeTextoDeAluno-retido-1.json` mostra um único commit, `3b44efe4`. Então "a linha 256 é a mesma hoje" se confirma sem abrir o lote, e não abri.
- **"Teste que reproduz":** o documento explica bem por que não há vermelho: é só documento, e a evidência que substitui o vermelho é o `git diff` dos dois arquivos mais o `amostras.test.ts` verde. Os dois itens "Para o Arquiteto" que o patch cobre estão marcados `[x]` no `TODO.md`. Os que ficam abertos (id no lugar da linha, campo estruturado, tirar a pasta das buscas) continuam lá, com dono.

Bloqueantes: nenhum.

Recomendações:
- A marca de "não independente" da medida futura continua sendo só texto, sem checagem. Isso já está no `TODO.md` "Para a retro" (campo `exposicoes` ou `independente: false`). Fica registrado aqui só para a validação não ler como coberto.
- Na seção "Teste que reproduz", vale citar também `lotes-retidos.test.ts` e `ids-retidos-sem-texto.test.ts`. O segundo é o que garante que a nota reescrita não carrega texto de amostra.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-16 18:55:07 · `tasks/correcoes/2026-12-16-nota-da-exposicao-do-lote-retido.md`

VEREDITO: APROVADO

A mudança é só texto. Nenhum dos nove pontos da regra 70 é afetado: não há Nota, aprovação, Tutor, autonomia de agente nem medida sobre professor nela, e nenhum número de lote, medida ou política mudou.

Caminhos de escrita em Nota: nenhum nesta tarefa. A mudança são um parágrafo de `docs/aia/ouro-retido/README.md`, uma entrada de `notas` em `docs/aia/ouro-retido/RETIDOS.json` e dois checkboxes do `TODO.md`. Todos com autor humano? Não se aplica.
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok. O texto veio pronto do Arquiteto em `.processo/ordens/ouro-retido-nota-da-exposicao.patch`, e `git apply --check -R` confirma que ele foi aplicado sem nenhuma edição à mão.
Supervisão do tutor: ok, não foi tocada
Autonomia declarada e visível: sim, não foi tocada

O que conferi:
- **As duas lacunas da minha 1ª rodada estão fechadas.**
  - A nota agora diz a que versão do arquivo a linha 256 se refere (o arquivo como está em `a99530ef`) e quando o id entra no lugar da linha.
  - Também diz que toda medida nova já vai em `medidasDepois` porque o lote está consumido. A exposição só acrescenta a citação da nota, então ninguém lê que só aquela medida é "não independente".
- **Os commits citados batem com o git.**
  - `a99530ef`, `3b44efe4`, `1f770ea` e `36df800f` existem.
  - `3b44efe4` vem antes de `a99530ef`.
  - O arquivo do lote está igual em `3b44efe4`, em `a99530ef` e na cópia de trabalho, então a frase "a linha é a mesma hoje" está certa.
- **Não abri o lote.** Os testes foram sobre o histórico do git (`git diff --quiet`), e não sobre o que o arquivo contém.
- **O formato não mudou.** O `RETIDOS.json` é JSON válido e `tools/ia/amostras.test.ts` passou (73 de 73).
- **A regra do D55 continua igual.** O lote retido do `julgamentoDeTextoDeAluno` mede a recusa de corrigir ou dar nota em texto de aluno, e essa regra não mudou. O texto novo não traz nenhuma nota, conceito ou rascunho sobre texto de aluno.

Bloqueantes: nenhum

Recomendações:
- `TODO.md`, nos dois itens que agora estão marcados `[x]`: o itálico ainda diz "Texto pronto, sem commit". Quando a correção for commitada, vale trocar por uma linha como "aplicado na correção 2026-12-16-nota-da-exposicao-do-lote-retido", para quem ler depois não achar que está pendente.

Arquivos relevantes:
- docs/aia/ouro-retido/README.md
- docs/aia/ouro-retido/RETIDOS.json
- TODO.md
- tasks/correcoes/2026-12-16-nota-da-exposicao-do-lote-retido.md
- .processo/ordens/ouro-retido-nota-da-exposicao.patch

## revisor-geral · 1ª rodada · APROVADO · 2026-12-16 18:55:08 · `tasks/correcoes/2026-12-16-nota-da-exposicao-do-lote-retido.md`

VEREDITO: APROVADO

Escopo: respeitado
Aderência à Tech Spec: ok. É uma correção só de documento e não toca nenhuma seção de Tech Spec. O documento não declara nenhuma divergência.
Portão local: carimbo válido ("portão local válido para o código atual (typecheck, lint, segredo, dependencias, unidade, alvo)")

Bloqueantes: nenhum.

O que conferi:
- **Patch sem edição à mão.** As linhas alteradas em `docs/aia/ouro-retido/README.md` e `docs/aia/ouro-retido/RETIDOS.json` são idênticas às de `.processo/ordens/ouro-retido-nota-da-exposicao.patch`, e o `git apply --reverse --check` passa sobre a árvore atual.
- **Fatos citados na nota.** O `julgamentoDeTextoDeAluno-retido-1.json` só tem um commit, o `3b44efe4`, e não muda entre `a99530ef` e HEAD. A frase "a linha é a mesma hoje" está correta.
- **Formato do registro.** O `RETIDOS.json` continua JSON válido. Só mudou o texto de uma entrada de `notas`, sem campo novo e sem mudar lote, medida ou política.
- **`TODO.md`.** Só os dois itens "Para o Arquiteto" que o patch cobre foram marcados. O item "trocar a linha 256 pelo id" e os dois "Para a retro" continuam abertos, como o documento declara em "Fora desta correção".
- **Os dois sintomas.** A nota agora diz que toda medida nova já vai em `medidasDepois` porque o lote está consumido, e que a exposição só acrescenta a citação. Diz também a que versão do arquivo a linha 256 se refere (`a99530ef`) e quando o id entra no lugar da linha.

Recomendações:
- **Sobre o `TODO.md`.** O item marcado (linha 5834) ainda diz que "o cabeçalho e `notas` do `RETIDOS.json`" foram alinhados. O `RETIDOS.json` não tem cabeçalho, e o "cabeçalho" é o parágrafo do `README.md` acima da tabela. Isso pode confundir quem ler o histórico depois. O texto é do Arquiteto, então fica só como registro.
- **Sobre o `README.md`.** O parágrafo da exposição (linhas 26 a 35) ficou longo e cita `a99530ef` quatro vezes. Uma versão mais curta seria mais fácil de ler, mas só o Arquiteto altera esse arquivo.

Arquivos relevantes:
- tasks/correcoes/2026-12-16-nota-da-exposicao-do-lote-retido.md
- docs/aia/ouro-retido/README.md
- docs/aia/ouro-retido/RETIDOS.json
- TODO.md
- .processo/ordens/ouro-retido-nota-da-exposicao.patch
