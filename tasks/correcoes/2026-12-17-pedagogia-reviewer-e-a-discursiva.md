# Correção — o item 5 do `pedagogia-reviewer` manda avaliar a justificativa da nota de discursiva, contra a D55 e a regra 70 (item 2a)

**Origem:** recomendação do `conformidade-reviewer` na 1ª rodada da correção `2026-12-16-severidade-do-pedagogia-reviewer` (`0fcc1508`), e a linha "Devo ainda" de `tasks/prd-agentes/estado.md`
**Subagentes obrigatórios:** `conformidade-reviewer`, `test-engineer`, `revisor-geral`, `tenancy-guardian`, `privacy-guardian`, `infra-guardian`
<!-- Os três primeiros vieram no PEDIDO do Orquestrador. Os três últimos são os que `node tools/processo/portao-local.ts revisores` pediu para este diff (arquivos de `.claude/agents/` e de `tools/processo/`). A correção não toca dado de pessoa, banco nem IA: muda uma pergunta de um revisor e um caso de teste. -->

## Sintoma

`.claude/agents/pedagogia-reviewer.md:19-20`, item 5 de "O que verificar": "**Correção de discursiva.** A justificativa
explica a nota de forma que o professor possa defender diante de um pai? Feedback genérico não serve." Pede ao revisor que
avalie a justificativa de uma nota de discursiva produzida pela IA. Em discursiva e redação a IA não corrige, não dá nota,
não sugere nota e não pré-corrige (D55; regra 70, item 2a): não existe justificativa de nota da IA para avaliar. O texto só
pode induzir o revisor a exigir uma devolutiva com nota, que o `conformidade-reviewer` depois reprova.

## Fora desta correção

Os arquivos da tarefa em curso: nenhum.

## Causa

O item 5 vem do texto original do agente, escrito antes da D55 (a regra de "correção de discursiva" era a do projeto
inicial, quando a IA ia propor nota ao professor). A D55 e a regra 70 item 2a mudaram o produto e ninguém voltou ao
revisor: o `conformidade-reviewer` já tem a regra (item 8), e o `pedagogia-reviewer` ficou com a pergunta velha. Nada
em `tools/processo/` conferia o texto dele contra a D55.

Mesmo padrão: `grep -i "discursiva\|redação\|justificativa\|nota"` em `.claude/agents/` acha só este item e o item 8 do
`conformidade-reviewer`. O do `conformidade-reviewer` ("A IA entrega devolutiva formativa") também cita a D46 em vez da
D55 e fala de "devolutiva" em discursiva, que a D55 também veda; ele é lista de guardião com veto, presa por medida exata em
`__fixtures__/revisores-antes/` (`revisores.test.ts`, cabeçalho), e mudá-lo é tarefa própria: fica fora e vai ao
Orquestrador na linha "Para o Joaquim" do relatório.

## Teste que reproduz

`tools/processo/harness/revisores.test.ts › o pedagogia-reviewer não manda avaliar nota nem justificativa de discursiva (D55, regra 70 item 2a)`,
caso novo: vermelho antes (o item 5 pede a justificativa da nota), verde depois.

## Correção

- `.claude/agents/pedagogia-reviewer.md`, item 5 de "O que verificar": de "Correção de discursiva. A justificativa explica a
  nota…" para "Rubrica e critérios de discursiva": a rubrica e os critérios claros e defensáveis antes da aplicação, e
  nada gerado pela IA sobre o texto do aluno (nota, conceito, devolutiva, rascunho) entra na revisão; se aparecer, o
  revisor aponta o achado com `arquivo:linha` e cita a D55 (a decisão é do `conformidade-reviewer`, mas o achado não some se
  ele não for chamado). O revisor deixa de ter uma nota de discursiva para avaliar e passa a avaliar o que a D55 deixa à IA
  e ao professor: a rubrica.
- Da ordem da 1ª rodada (`.processo/ordens/2026-12-17-pedagogia-reviewer-e-a-discursiva-r1.md`), no mesmo arquivo: a
  `description` (linha 3) passa a dizer "correção de objetiva" e "ou corrige objetiva"; o item 6 (Tom) passa a valer para
  "objetiva, Tutor e material, nunca o texto do aluno em discursiva ou redação"; e o bloco das fotos pede a "devolutiva de
  objetiva ou do Tutor". As três frases dizem a modalidade onde antes só diziam "correção" e "devolutiva".
- `tools/processo/harness/revisores.test.ts`: o caso novo acima. Confere o título e as três frases do item 5, e que a lista
  "O que verificar" não traz mais "A justificativa explica a nota" nem "Correção de discursiva". Da ordem da 1ª rodada: confere
  que os marcadores " 5. " e " 6. " existem antes de recortar o item 5 (o `indexOf` de -1 cortaria o trecho errado); prende o
  repasse ao `conformidade-reviewer`, a lista "(nota, conceito, devolutiva, rascunho)", e as três frases novas da `description`,
  do item 6 e das fotos. Da ordem da 2ª rodada: prende também a cláusula "Acionar em tarefa que gera conteúdo educacional ou
  corrige objetiva" da `description` (revertida para "gera ou corrige conteúdo educacional", o revisor voltaria a ser chamado
  para tarefa que corrige discursiva) e o parêntese inteiro do item 6, "(objetiva, Tutor e material, nunca o texto do aluno em
  discursiva ou redação)".

## Mutações

--faltando: 0 linhas (17 blocos, 0 motivos)

```mutacao
arquivo: .claude/agents/pedagogia-reviewer.md
teste: tools/processo/harness/revisores.test.ts › o pedagogia-reviewer não manda avaliar nota nem justificativa de discursiva
falha: toContain('5. **Rubrica e critérios de discursiva.**')
-5. **Rubrica e critérios de discursiva.** Estão claros e defensáveis antes da aplicação,
+5. **Correção de discursiva.** Estão claros e defensáveis antes da aplicação,
```

```mutacao
arquivo: .claude/agents/pedagogia-reviewer.md
teste: tools/processo/harness/revisores.test.ts › o pedagogia-reviewer não manda avaliar nota nem justificativa de discursiva
falha: toContain('claros e defensáveis antes da aplicação')
-5. **Rubrica e critérios de discursiva.** Estão claros e defensáveis antes da aplicação,
+5. **Rubrica e critérios de discursiva.** Estão claros antes da aplicação,
```

```mutacao
arquivo: .claude/agents/pedagogia-reviewer.md
teste: tools/processo/harness/revisores.test.ts › o pedagogia-reviewer não manda avaliar nota nem justificativa de discursiva
falha: toContain('Nada gerado pela IA sobre o texto do aluno')
-   de forma que o professor possa explicá-los a um pai? Nada gerado pela IA sobre o texto do
+   de forma que o professor possa explicá-los a um pai? Nada gerado sobre o texto do
```

```mutacao
arquivo: .claude/agents/pedagogia-reviewer.md
teste: tools/processo/harness/revisores.test.ts › o pedagogia-reviewer não manda avaliar nota nem justificativa de discursiva
falha: not.toContain('A justificativa explica a nota')
-   desanimador, nunca elogio vazio.
+   desanimador, nunca elogio vazio. A justificativa explica a nota.
```

```mutacao
arquivo: .claude/agents/pedagogia-reviewer.md
teste: tools/processo/harness/revisores.test.ts › o pedagogia-reviewer não manda avaliar nota nem justificativa de discursiva
falha: not.toContain('Correção de discursiva')
-   desanimador, nunca elogio vazio.
+   desanimador, nunca elogio vazio. Correção de discursiva.
```
```mutacao
arquivo: .claude/agents/pedagogia-reviewer.md
teste: tools/processo/harness/revisores.test.ts › o pedagogia-reviewer não manda avaliar nota nem justificativa de discursiva
falha: toContain('D55')
-   com `arquivo:linha` e cite a D55; a decisão é do `conformidade-reviewer`, mas o achado não
+   com `arquivo:linha` e cite a regra; a decisão é do `conformidade-reviewer`, mas o achado não
```

```mutacao
arquivo: .claude/agents/pedagogia-reviewer.md
teste: tools/processo/harness/revisores.test.ts › o pedagogia-reviewer não manda avaliar nota nem justificativa de discursiva
falha: toContain('aponte o achado com `arquivo:linha` e cite a D55')
-   com `arquivo:linha` e cite a D55; a decisão é do `conformidade-reviewer`, mas o achado não
+   com `arquivo:linha` e mencione a D55; a decisão é do `conformidade-reviewer`, mas o achado não
```

```mutacao
arquivo: .claude/agents/pedagogia-reviewer.md
teste: tools/processo/harness/revisores.test.ts › o pedagogia-reviewer não manda avaliar nota nem justificativa de discursiva
falha: toContain('a decisão é do `conformidade-reviewer`')
-   com `arquivo:linha` e cite a D55; a decisão é do `conformidade-reviewer`, mas o achado não
+   com `arquivo:linha` e cite a D55; a decisão é de outro revisor, mas o achado não
```

```mutacao
arquivo: .claude/agents/pedagogia-reviewer.md
teste: tools/processo/harness/revisores.test.ts › o pedagogia-reviewer não manda avaliar nota nem justificativa de discursiva
falha: toContain('o achado não some se ele não for chamado')
-   some se ele não for chamado.
+   some.
```

```mutacao
arquivo: .claude/agents/pedagogia-reviewer.md
teste: tools/processo/harness/revisores.test.ts › o pedagogia-reviewer não manda avaliar nota nem justificativa de discursiva
falha: toContain('(nota, conceito, devolutiva, rascunho)')
-   aluno entra na revisão (nota, conceito, devolutiva, rascunho): se aparecer, aponte o achado
+   aluno entra na revisão: se aparecer, aponte o achado
```

```mutacao
arquivo: .claude/agents/pedagogia-reviewer.md
teste: tools/processo/harness/revisores.test.ts › o pedagogia-reviewer não manda avaliar nota nem justificativa de discursiva
falha: toBeGreaterThan(comeco)
-6. **Tom.** O feedback ao aluno (objetiva, Tutor e material, nunca o texto do aluno em
+**Tom.** O feedback ao aluno (objetiva, Tutor e material, nunca o texto do aluno em
```

```mutacao
arquivo: .claude/agents/pedagogia-reviewer.md
teste: tools/processo/harness/revisores.test.ts › o pedagogia-reviewer não manda avaliar nota nem justificativa de discursiva
falha: toBeGreaterThan(-1)
-5. **Rubrica e critérios de discursiva.** Estão claros e defensáveis antes da aplicação,
+**Rubrica e critérios de discursiva.** Estão claros e defensáveis antes da aplicação,
```

```mutacao
arquivo: .claude/agents/pedagogia-reviewer.md
teste: tools/processo/harness/revisores.test.ts › o pedagogia-reviewer não manda avaliar nota nem justificativa de discursiva
falha: toContain('correção de objetiva, feedback, tutor')
-description: Revisa qualidade pedagógica de saída de IA — prova, plano de aula, correção de objetiva, feedback, tutor. Acionar em tarefa que gera conteúdo educacional ou corrige objetiva.
+description: Revisa qualidade pedagógica de saída de IA — prova, plano de aula, correção, feedback, tutor. Acionar em tarefa que gera conteúdo educacional ou corrige objetiva.
```

```mutacao
arquivo: .claude/agents/pedagogia-reviewer.md
teste: tools/processo/harness/revisores.test.ts › o pedagogia-reviewer não manda avaliar nota nem justificativa de discursiva
falha: toContain('(objetiva, Tutor e material, nunca o texto do aluno em discursiva ou redação)')
-6. **Tom.** O feedback ao aluno (objetiva, Tutor e material, nunca o texto do aluno em
+6. **Tom.** O feedback ao aluno (objetiva, Tutor e material, o texto do aluno em
```

```mutacao
arquivo: .claude/agents/pedagogia-reviewer.md
teste: tools/processo/harness/revisores.test.ts › o pedagogia-reviewer não manda avaliar nota nem justificativa de discursiva
falha: toContain('devolutiva de objetiva ou do Tutor')
-Confira ali o conteúdo como o professor e o aluno o leem: enunciado, alternativas, devolutiva de objetiva ou do Tutor e explicação inteiros, na ordem certa e legíveis no celular.
+Confira ali o conteúdo como o professor e o aluno o leem: enunciado, alternativas, devolutiva e explicação inteiros, na ordem certa e legíveis no celular.
```
```mutacao
arquivo: .claude/agents/pedagogia-reviewer.md
teste: tools/processo/harness/revisores.test.ts › o pedagogia-reviewer não manda avaliar nota nem justificativa de discursiva
falha: toContain('Acionar em tarefa que gera conteúdo educacional ou corrige objetiva')
-description: Revisa qualidade pedagógica de saída de IA — prova, plano de aula, correção de objetiva, feedback, tutor. Acionar em tarefa que gera conteúdo educacional ou corrige objetiva.
+description: Revisa qualidade pedagógica de saída de IA — prova, plano de aula, correção de objetiva, feedback, tutor. Acionar em tarefa que gera ou corrige conteúdo educacional.
```

```mutacao
arquivo: .claude/agents/pedagogia-reviewer.md
teste: tools/processo/harness/revisores.test.ts › o pedagogia-reviewer não manda avaliar nota nem justificativa de discursiva
falha: toContain('(objetiva, Tutor e material, nunca o texto do aluno em discursiva ou redação)')
-6. **Tom.** O feedback ao aluno (objetiva, Tutor e material, nunca o texto do aluno em
+6. **Tom.** O feedback ao aluno (nunca o texto do aluno em
```

## Recomendações sem aplicar

Da ordem da 1ª rodada:

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| conformidade-reviewer, revisor-geral e test-engineer (1ª) | `.claude/agents/conformidade-reviewer.md:29` (item 8) cita a D46 e diz que "A IA entrega devolutiva formativa" em discursiva, o que a D55 veda | Tarefa própria: é lista de guardião com veto, presa por medida exata em `__fixtures__/revisores-antes/`. Vai ao Orquestrador na linha "Para o Joaquim" do relatório |
| privacy-guardian (1ª) | Observação lateral: o novo item 5 reduz o dado de menor que passa pelo `pedagogia-reviewer` | Sem ação: não é recomendação, só registro |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-17 01:20:54 | 2026-12-17 01:21:01 | `tenancy-guardian` | 1 | APROVADO | a5c514467aed55ea4 |
| 2026-12-17 01:20:57 | 2026-12-17 01:21:07 | `infra-guardian` | 1 | APROVADO | acfff90afb2f69ef3 |
| 2026-12-17 01:20:56 | 2026-12-17 01:21:08 | `privacy-guardian` | 1 | APROVADO | abc8e00fdf43f5ea5 |
| 2026-12-17 01:20:53 | 2026-12-17 01:21:17 | `revisor-geral` | 1 | APROVADO | a1985b62fa483a1d9 |
| 2026-12-17 01:20:50 | 2026-12-17 01:21:22 | `conformidade-reviewer` | 1 | APROVADO | acade82161eeafdc4 |
| 2026-12-17 01:20:51 | 2026-12-17 01:21:45 | `test-engineer` | 1 | APROVADO | ab1a676334749ccac |
| 2026-12-17 01:48:29 | 2026-12-17 01:48:44 | `revisor-geral` | 2 | APROVADO | ac93dc79608f8bf02 |
| 2026-12-17 01:48:20 | 2026-12-17 01:49:02 | `test-engineer` | 2 | REPROVADO | a9565e3c50c4d3245 |
| 2026-12-17 01:57:32 | 2026-12-17 01:57:52 | `test-engineer` | 3 | APROVADO | a804ffee4e1960a70 |
| 2026-12-17 01:57:35 | 2026-12-17 01:57:53 | `revisor-geral` | 3 | APROVADO | acad9eb5a9b80e2fa |
