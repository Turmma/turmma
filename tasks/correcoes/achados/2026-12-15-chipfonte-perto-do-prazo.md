# Achados das revisões — `tasks/correcoes/2026-12-15-chipfonte-perto-do-prazo.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## frontend-reviewer · 1ª rodada · APROVADO · 2026-12-15 18:03:56 · `tasks/correcoes/2026-12-15-chipfonte-perto-do-prazo.md`

VEREDITO: APROVADO
Tela vista: não. A correção só mexe em `e2e/` e nenhuma tela mudou. A galeria `/galeria` não está na vitrine, então não há foto.
Estados: não se aplica. Nenhum componente ou tela foi alterado.
Acessibilidade: a cobertura se manteve. O axe continua rodando na página inteira, com o cartão do ChipFonte aberto pelo teclado. As quatro tags (`wcag2a`, `wcag2aa`, `wcag21aa`, `wcag22aa`) seguem auditadas, repartidas em três casos. Cada caso confere que a união das três listas é igual a `WCAG_TAGS`, em `e2e/components-ai.spec.ts:235`. Uma tag nova na esteira sem caso aqui reprova, em vez de ficar sem auditoria. As asserções de teclado, do trecho e da medida na janela ficaram no primeiro caso. Só o `seriousViolations` saiu dele.
Chromebook fraco: melhora. O caso que levava 22,0 s de 30 s no runner foi dividido. O mais lento dos quatro leva 6,3 s com seis trabalhadores, medido pela correção, que estima uns 13 s no runner. Não rodei os testes: os números são os que a tarefa informa.
Celular: sem mudança. O caso continua rodando nos dois projetos, `chromebook` e `celular`.
Ação oficial protegida: não se aplica.
Bloqueantes: nenhum.
Recomendações:
- `e2e/components-ai.spec.ts:235`: a conferência da união das tags roda dentro de cada um dos três casos. Seria igual de eficaz num único lugar. Não bloqueia.
- O parâmetro novo de `seriousViolations` em `e2e/support/checks.ts:56` é opcional e tem como padrão `WCAG_TAGS`. Os outros chamadores, como `e2e/operacao-convite-coordenacao.spec.ts:306`, não mudam de comportamento.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-15 18:03:56 · `tasks/correcoes/2026-12-15-chipfonte-perto-do-prazo.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum
Rate limit: ok (não se aplica: só muda e2e/)
Fila e prioridade: ok (não se aplica)
Concorrência: protegida (não se aplica: nada é gravado)
Índice e paginação: ok (não se aplica: nenhuma query nova)
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok (não se aplica: nenhum código de `apps/*/src` nem de `packages/*/src`)
Bloqueantes: nenhum
Recomendações:
- `e2e/components-ai.spec.ts:235`: os três casos conferem a mesma coisa, que as regras repartidas somam `WCAG_TAGS`. Essa conferência não depende do navegador e podia ficar num caso só, ou no nível do módulo. Com ela em cada caso, uma falha aparece três vezes.
- `e2e/support/checks.ts:56`: o parâmetro `tags` aceita qualquer string. Tipá-lo como `readonly (typeof WCAG_TAGS)[number][]` faria o compilador recusar uma tag que a esteira não usa, sem precisar da conferência em tempo de execução.
- O caso só de teclado e os três de axe repetem a abertura da galeria e do cartão, e isso cobra cerca de 2 s de cada caso de axe. Por enquanto é aceitável. Se a galeria crescer, vale um ajudante comum (por exemplo, `abrirChipFonte(page)`) para os quatro casos não divergirem.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-15 18:04:03 · `tasks/correcoes/2026-12-15-chipfonte-perto-do-prazo.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum. A correção só divide um caso de e2e e acrescenta um parâmetro opcional `tags` a `seriousViolations`. Não muda schema, migration, DTO, rota nem tela.

Fora da tabela de dados do docs/lgpd.md: nada, porque nenhum campo novo foi criado.

Autorização por objeto: não se aplica. Nenhuma rota nem endpoint foi criado ou alterado. Os casos abrem `/galeria`, a rota de desenvolvimento das peças, que só mostra conteúdo sintético.

Logs: limpos. O diff não acrescenta nenhum `console`, logger ou anexo de teste. O formato de `SeriousViolation` não mudou.

Auditoria: não se aplica. Não há leitura de dado de aluno, exportação, nota, permissão nem aprovação de saída de IA.

Envio externo: nenhum. O axe roda dentro do navegador do Playwright, sobre a página local.

Seed/fixture: sintético. O único conteúdo que os casos verificam é material didático inventado ("Química 2, cap. 7, p. 142", o trecho sobre coeficientes da equação balanceada), sem pessoa nenhuma. A injeção temporária usada para provar que cada terço das regras pega a violação do seu grupo (uma `<img>`, um parágrafo `#ccc`, botões de 10 px) também não tem dado de pessoa, e o registro da tarefa diz que ela foi removida.

Bloqueantes: nenhum.

Recomendações: nenhuma da regra 20.

Pergunta de fechamento: esta correção não mexe no que o sistema guarda sobre um aluno nem no que é enviado para fora. A resposta à secretaria de educação continua igual à de antes dela.

Arquivos auditados:
- e2e/components-ai.spec.ts
- e2e/support/checks.ts
- tasks/correcoes/2026-12-15-chipfonte-perto-do-prazo.md

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-15 18:04:06 · `tasks/correcoes/2026-12-15-chipfonte-perto-do-prazo.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum. A correção não toca em escrita de `Nota`, nem em job, seed, importação ou webhook. Todos com autor humano: sim, porque não muda nada nisso.
Decisão autônoma sobre aluno: ausente.
Aprovação registrada: ok. Nenhum fluxo de saída de IA foi alterado.
Supervisão do tutor: ok. Nenhum código do tutor foi alterado.
Autonomia declarada e visível: sim. Nada do que mostra a autonomia dos agentes foi alterado.

**Bloqueantes:** nenhum.

A correção só mexe em dois arquivos de teste:

- `e2e/components-ai.spec.ts`: o caso do ChipFonte foi dividido em quatro, sem perder nenhuma conferência.
- `e2e/support/checks.ts`: `seriousViolations` ganhou um parâmetro opcional, `tags`, que por padrão vale `WCAG_TAGS`.

Nenhum dos dois está na lista de testes que provam a regra 70. O teste da seção `selo-de-ia`, que confere que a saída de IA aparece marcada como IA (item 4a, D58), não mudou. O caso dividido testa o cartão da fonte, que mostra o trecho do material de onde a resposta saiu (D6). Esse cartão não mostra nota, conceito nem sugestão de nota (D55). Também não mostra nada que sirva para vigiar aluno ou professor.

Sem as fotos da tela, que a tarefa não trouxe, não houve conferência visual. Isso não prejudica a auditoria: nenhuma tela de produto mudou, e a galeria só existe para desenvolvimento.

**Recomendações:**

- Os outros trinta e poucos specs continuam chamando `seriousViolations` sem passar regras e por isso rodam todas. Cada caso novo do laço confere que as três listas, juntas, dão exatamente `WCAG_TAGS` (`e2e/components-ai.spec.ts:235`). Vale manter esse cuidado se a divisão por regras aparecer em outro arquivo, para que nenhuma tela fique com auditoria de acessibilidade parcial sem ninguém perceber. Isso é assunto do `frontend-reviewer`, não da regra 70.

## test-engineer · 1ª rodada · APROVADO · 2026-12-15 18:04:26 · `tasks/correcoes/2026-12-15-chipfonte-perto-do-prazo.md`

VEREDITO: APROVADO

Esta correção só mexe em `e2e/`, então não há código de `apps/*/src` nem de `packages/*/src`, e o RF17 não exige bloco de mutação. Não rodei o Playwright. Para o tempo, conferi a medida do documento e confio no `duracao-do-e2e.ts` do portão, que deixa vermelho o caso que passa de metade do prazo.

Cenários exigidos:
1. Toda asserção do caso antigo continua em algum caso novo: abrir pelo teclado, `aria-expanded`, altura de pelo menos 24 px, trecho, página, cabe na janela, sem rolagem horizontal e axe sem violação grave.
2. O axe continua auditando a página inteira com o cartão aberto, no mesmo estado de antes.
3. Juntos, os três casos de axe auditam o mesmo conjunto de regras que o `WCAG_TAGS` auditava.
4. Uma tag nova no `WCAG_TAGS` que nenhum caso cobre deixa o teste vermelho, em vez de ficar sem auditoria.
5. Os outros chamadores de `seriousViolations` continuam com todas as regras.
6. Cada caso que o diff tocou fica abaixo de metade do prazo de 30 s na máquina.
7. Cada terço reprova quando há uma violação do seu grupo.

Cobertos:
- **Cenário 1:** `e2e/components-ai.spec.ts:215-230` mantém toda a sequência, na mesma ordem, menos o axe. Os casos das linhas 232-244 refazem a abertura pelo teclado e o `toBeVisible` antes do axe. O `conferirQueCabeNaJanela` (`e2e/support/gallery.ts:114`) só mede e não muda a página, então o axe vê a mesma página que via no caso único.
- **Cenário 3:** o `withTags` do axe roda toda regra que tem qualquer uma das tags pedidas. Por isso a soma de `['wcag2a']`, `['wcag2aa']` e `['wcag21aa','wcag22aa']` dá exatamente as regras de `WCAG_TAGS` (`e2e/support/checks.ts:5`).
- **Cenário 4:** `e2e/components-ai.spec.ts:235` compara as duas listas ordenadas. Fica vermelho com tag nova, tag que sumiu ou tag repetida.
- **Cenário 5:** `e2e/support/checks.ts:56` tem `WCAG_TAGS` como valor padrão. O único chamador com dois argumentos é o caso novo. O `violacoesDasSecoes` (`components-ai.spec.ts:535`) usa o `AxeBuilder` direto e não muda.
- **Cenário 6:** o mais lento dos quatro leva 6,3 s com 6 trabalhadores e de 4,6 a 4,9 s com 2. Na esteira, perto de 13 s, contra 22,0 s antes.
- **Cenário 7:** o documento registra que uma violação injetada de propósito em cada grupo (depois removida) deixou vermelho só o caso daquele grupo: `image-alt`, `color-contrast` e `target-size`.
- **Sem pendências:** não há `.skip`, teste comentado nem mock. O nome antigo do caso não aparece em nenhum outro lugar do repositório.

Bloqueantes: nenhum.

Recomendações:
1. **Nada automático guarda que o `tags` chega ao axe.** Se `checks.ts:60` voltasse a ignorar o parâmetro e usasse sempre `WCAG_TAGS`, os testes ficariam verdes e só mais lentos. Se recortasse as tags a mais, os outros terços deixariam de ser auditados em silêncio. Hoje isso só está provado pela injeção manual descrita no documento. Uma saída barata: o caso conferir as tags que o axe de fato rodou (`resultado.testEngine` ou `toolOptions.runOnly` no retorno do `analyze()`). Ou um teste de unidade do `seriousViolations` com um `AxeBuilder` espionado.
2. **A abertura do cartão se repete quatro vezes no mesmo arquivo:** em 215-225, no laço de 232-244, no caso do Esc e no caso do toque. Um helper `abrirOChipFontePeloTeclado(page)` em `e2e/support/gallery.ts` evita que um caso divirja dos outros.
3. **A divisão troca um carregamento da galeria por quatro.** A soma de CPU da suíte cresce em uns 3 a 5 s por projeto. Vale registrar na retro esse custo de repartir o axe da página inteira, para que não vire o padrão de todo caso lento.

Arquivos:
- `e2e/components-ai.spec.ts`
- `e2e/support/checks.ts`
- `tasks/correcoes/2026-12-15-chipfonte-perto-do-prazo.md`

## test-engineer · 2ª rodada · APROVADO · 2026-12-15 18:15:08 · `tasks/correcoes/2026-12-15-chipfonte-perto-do-prazo.md`

VEREDITO: APROVADO

Cenários exigidos (rodada 2, só o diff r1 para r2 e as duas correções que a Mesa mandou aplicar):
- A conferência de que as três listas somam `WCAG_TAGS` sai dos três casos do axe e passa a ficar num lugar só. Ela precisa continuar vermelha quando a esteira ganha uma tag que nenhum caso cobre.
- O parâmetro `tags` de `seriousViolations` passa a ter o tipo `readonly (typeof WCAG_TAGS)[number][]`, sem quebrar nenhum outro chamador.

Cobertos:
- **Item 1, a conferência da união.** O caso `as regras do axe repartidas entre os casos do ChipFonte aberto somam as da esteira` (`e2e/components-ai.spec.ts:234-236`) compara `[...REGRAS_DO_AXE_POR_CASO.flat()].sort()` com `[...WCAG_TAGS].sort()` usando `toEqual`. A asserção é sobre o conteúdo, e ela pega três situações:
  - tag nova em `WCAG_TAGS` sem caso: falta um elemento na lista dos casos e o teste fica vermelho;
  - tag repetida em dois casos: sobra um elemento duplicado e o teste fica vermelho;
  - tag tirada de um dos casos: o teste fica vermelho, como o documento registra ("Expected − 1", falta `"wcag22aa"`).

  O caso não usa a fixture `page`, então não abre a galeria. Os três casos do laço (`:238-246`) ficaram sem a conferência e continuam chamando `seriousViolations(page, regras)`. Não há `.skip` nem asserção que sempre passa.
- **Item 2, o tipo novo.** `WCAG_TAGS` é declarado `as const` (`e2e/support/checks.ts:5`), então `(typeof WCAG_TAGS)[number]` é a união das quatro tags literais, e não `string`. O padrão `= WCAG_TAGS` cabe no tipo. O único chamador que passa `tags` é `components-ai.spec.ts:246`, que recebe `regras` de uma lista também `as const`. Os outros chamadores, em cerca de 100 specs, passam só `page`. Rodei `npx tsc --noEmit -p e2e/tsconfig.json` e terminou sem erro.
- **Restante do diff.** A tabela "Recomendações sem aplicar" e os dois itens novos do `TODO.md` repetem as minhas recomendações da 1ª rodada, com destino. Não sobrou pendência da 1ª rodada.

Bloqueantes: nenhum.

Recomendações:
- Um comentário ficou desatualizado em `e2e/components-ai.spec.ts:25`, no comentário de `REGRAS_DO_AXE_POR_CASO`. Ele ainda diz "A união é `WCAG_TAGS`, e cada caso confere isso", mas desde esta rodada quem confere é o caso à parte da linha 234. O texto pode passar a dizer "e um caso à parte confere isso".
