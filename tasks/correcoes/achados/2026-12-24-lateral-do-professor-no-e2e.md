# Achados das revisões — `tasks/correcoes/2026-12-24-lateral-do-professor-no-e2e.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-24 22:17:41 · `tasks/correcoes/2026-12-24-lateral-do-professor-no-e2e.md`

```
VEREDITO: APROVADO
Caminho quente tocado: nenhum
Rate limit: ok (não tocado)
Fila e prioridade: ok (não tocada)
Concorrência: protegida (nenhuma operação nova)
Índice e paginação: ok (nenhuma query nova)
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok (nenhum código de produção novo)
Bloqueantes: nenhum
Recomendações:
- tasks/correcoes/2026-12-24-lateral-do-professor-no-e2e.md, "Mesmo padrão": a lista de conferidos não cita e2e/areas.spec.ts:177, 319, 423 e 618, e2e/escola-e-vinculos.spec.ts:207 nem e2e/meus-dados.spec.ts:305, que também usam `toHaveText` sobre os itens de `Seções`. A linha 177, do professor, roda em "Início", com a lateral aberta, e não cai no mesmo erro. As outras são do aluno e da coordenação. Falta só registrá-las.
```

Alcance da auditoria: li o diff, o documento e a marcação do item em `apps/web/src/components/itens-da-lateral.tsx`, que confirma a causa descrita. Não rodei o e2e nem as mutações.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-24 22:17:48 · `tasks/correcoes/2026-12-24-lateral-do-professor-no-e2e.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok. Nenhum código de produção mudou. As fotos mostram o trilho em Turmas e numa turma no computador, e a barra de baixo no celular, com "Turmas" aceso, como a 16.0 definiu.
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)

Bloqueantes: nenhum

Recomendações:
- **Lista do "Mesmo padrão" incompleta.** O passo 2 de `corrigir` pede que o documento liste os casos conferidos. Em `tasks/correcoes/2026-12-24-lateral-do-professor-no-e2e.md` faltam quatro asserções `toHaveText` sobre os links da lateral do professor:
  - `e2e/areas.spec.ts:177` e `e2e/areas.spec.ts:184`
  - `e2e/meus-dados.spec.ts:358`
  - `e2e/professor-conversas.spec.ts:231`

  Pela leitura do código, nenhuma roda no trilho de Turmas. As de `areas` rodam no Início, a de `meus-dados` fora de Turmas e a de `professor-conversas` a 360 px. Por isso não há teste exposto, só registro incompleto.
- **Linha errada no mesmo parágrafo.** `professor-lugares.spec.ts:28` deveria ser `:32`. A asserção já estava na 32 antes desta correção.
- **Citação fora do padrão procurado.** `professor-introducao.spec.ts:105` lê a região "Onde fica cada coisa", no `main`, e não `Seções` nem o trilho. A justificativa de que "o texto em dobro não quebra" não se aplica a ela.

## test-engineer · 1ª rodada · APROVADO · 2026-12-24 22:18:14 · `tasks/correcoes/2026-12-24-lateral-do-professor-no-e2e.md`

VEREDITO: APROVADO

**Cenários exigidos**
- No `chromebook`, numa turma com a lateral em trilho, o único item aceso é "Turmas".
- No `celular`, com a barra de baixo, vale o mesmo.
- Item aceso com outro nome deixa o teste vermelho.
- Dois itens acesos, ou nenhum, deixam o teste vermelho.
- Permissão, isolamento e concorrência não se aplicam: a correção muda uma linha de asserção de navegação, sem dado de escola nem código de produção.

**Cobertos**
- **Os dois projetos:** rodei `npx playwright test e2e/professor-lugares.spec.ts` e deu 2 de 2 verdes (`chromebook` 31,1 s e `celular` 33,8 s, com `test.slow()`).
- **A asserção continua provando a regra:** `toHaveAccessibleName('Turmas')` compara o nome inteiro. O localizador segue em todos os `[aria-current="page"]` de `Seções`, e o modo estrito recusa dois itens ou nenhum. A troca não afrouxou o teste.
- **A causa confere com o código:** em `apps/web/src/components/itens-da-lateral.tsx:92-96`, o trilho desenha o rótulo no `sr-only` e na dica `aria-hidden`. O `textContent` sai em dobro e o nome acessível, não.
- **Mutações:** os dois blocos cobrem a única asserção alterada, um pelo nome errado e outro pelo item aceso a mais. Os dois alcançam a linha 62. Conferi por leitura, sem aplicá-las. Não há cláusula nova de produção sem bloco.
- **Teste desligado ou mock:** o diff não traz `.skip`, teste comentado nem mock novo, e não toca IA.

**Bloqueantes:** nenhum

**Recomendações**
- O inventário de "Mesmo padrão" no documento está incompleto. Também leem os links de `Seções` por `toHaveText`:
  - `e2e/areas.spec.ts:177`, `319`, `423` e `618`
  - `e2e/meus-dados.spec.ts:305` e `358`
  - `e2e/escola-e-vinculos.spec.ts:207`
  - `e2e/casca-no-celular.spec.ts:85` e `183`, estas já citadas no documento

  Conferi `areas.spec.ts:177`, que lê no Início, fora do trilho. As outras não abri uma a uma nem rodei; o documento diz que só este caso caiu na esteira. Vale completar a lista.

Arquivos relevantes:
- `e2e/professor-lugares.spec.ts`
- `tasks/correcoes/2026-12-24-lateral-do-professor-no-e2e.md`
- `apps/web/src/components/itens-da-lateral.tsx`
