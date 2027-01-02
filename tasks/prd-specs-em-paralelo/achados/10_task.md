# Achados das revisões — `tasks/prd-specs-em-paralelo/10_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## infra-guardian · 1ª rodada · APROVADO · 2027-01-01 13:03:42 · `tasks/prd-specs-em-paralelo/10_task.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum (só a ferramenta do portão local; nada em `apps/`, `packages/`, `infra/` ou na esteira)
Rate limit: ok (não se aplica, sem endpoint)
Fila e prioridade: ok (não se aplica, sem job)
Concorrência: protegida. O relatório fica no `.processo/` do próprio checkout, é apagado antes de cada suíte, e o portão roda sob a fila de carga. A nova corrida da integração vem antes do e2e, com os workers parados e sem limpar o banco.
Índice e paginação: ok (não se aplica, sem query nova)
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok (não se aplica)
Bloqueantes: nenhum

Recomendações:
- **Projetos sem medição:** `tools/testes/duracao-dos-casos.ts`, em `projetoMedido`, não mede `infra` nem `processo`, que têm o mesmo prazo de 60 s e também podem estourar no runner. Está de acordo com o escopo da tarefa. Falta só dizer isso em `.claude/rules/40-testes.md`, para "as três camadas" não soar como cobertura total.

Conferência: rodei `tools/testes/duracao-dos-casos.test.ts`, `tools/ci/duracao-do-e2e.test.ts` e `tools/processo/duracao-dos-casos.int.test.ts`, com 149 casos verdes. Não rodei `tools/processo/portao-local.test.ts`, as mutações nem o portão inteiro; a ligação no portão foi conferida só por leitura. Nenhum dos testes lidos ou rodados chama provedor pago.

## test-engineer · 1ª rodada · REPROVADO · 2027-01-01 13:04:39 · `tasks/prd-specs-em-paralelo/10_task.md`

VEREDITO: REPROVADO

**Cenários exigidos:**
- RF14.1, RF14.2 e RF14.3.
- Repórter num Vitest de verdade.
- Mesmo título em arquivos diferentes.
- `it.each`.
- Ligação com o portão.
- A divergência registrada na tarefa: o prazo do HEAD se acha pelo arquivo, pelos `describe` e pelo título, e o caso movido de arquivo conta como novo.
- Permissão e isolamento entre escolas não se aplicam, porque a tarefa é ferramenta de processo, sem dado de escola nem provedor de IA.

**Cobertos:**
- **RF14.1:** 2,6 s, 2,4 s, limite exato, lento só na carga, caso não alterado, relatório ausente ou ilegível.
- **RF14.2:** integração em 30 s e as formas de declarar o prazo. Ficam de fora as duas partes dos bloqueantes abaixo.
- **RF14.3**, **`it.each`** e **repórter**, este contra um Vitest de verdade.
- **Ligação:** as duas suítes, sem carimbo no vermelho, sobra de relatório e corrida sozinha que cai.
- **Execução:** os quatro arquivos de teste que rodei passam: 146 casos na unidade e 95 em `duracao-dos-casos.int.test.ts` com `portao-local.test.ts`. Não rodei `revisoes.test.ts`.
- **Restante da auditoria:** não há `.skip` nem teste comentado. O `npm` e o `npx` falsos não escondem a régua. `--faltando` lista 4 linhas, todas com motivo escrito no documento.

**Bloqueantes:** testei os dois com mutantes numa cópia em scratchpad, sem tocar a árvore. Nos dois, os 43 casos da régua continuaram verdes. O único vermelho foi da própria cópia, que não tem `infra/compose.yml`.

1. **`tools/testes/duracao-dos-casos.test.ts:278`: nada prova que o prazo do HEAD se acha pelo arquivo.**
   - **O que está errado:** o teste se chama "o prazo de um não serve ao outro", mas o caso de `b.test.ts` é medido com `prazoMs` 5.000. O `Math.min(caso.prazoMs, …)` de `duracao-dos-casos.ts:242` já dá 2,5 s, qualquer que seja o prazo achado no HEAD. O mutante que procura o título em todos os arquivos do HEAD, como no e2e, sobrevive. É a divergência da tarefa e o RF14.2 do `cenarios.md`. O bloco de mutação desse teste só tira o filtro dos casos medidos por arquivo, não esta regra.
   - **Correção exigida:** um caso em que `a.test.ts` tem `it('um', …, 30_000)` no HEAD. O mesmo caso aparece em `b.test.ts`, movido ou novo, também com 30_000 e medido com `prazoMs` 30.000. Com 3 s, tem de reprovar com "(limite 2,5 s)".

2. **`tools/testes/duracao-dos-casos.ts:167`: nada prova que o prazo se acha pelos `describe`.**
   - **O que está errado:** trocar `[...emVolta.titulos, …]` por `[…]`, que ignora os `describe` em volta, não derruba nenhum caso. A linha também não tem bloco em "Mutações". O `--faltando` não a acusa porque ela não tem condição.
   - **Efeito:** um caso novo herdaria o prazo longo de um homônimo de outro `describe`, e um caso antigo tomaria o prazo menor do outro.
   - **Correção exigida:** um teste com o mesmo título em dois `describe` do mesmo arquivo, com prazos diferentes no HEAD (por exemplo, 30 s e 100 s). Ele afirma o limite de cada um (15 s e 50 s). Acrescente o bloco de mutação da linha 167.

**Recomendações:**
- **`vi.setConfig` na fixture:** incluir um arquivo com `vi.setConfig({ testTimeout })` em `tools/processo/duracao-dos-casos.int.test.ts`. Hoje o prazo que o Vitest entrega nesse caso só é suposto pelo relatório escrito à mão, e cinco arquivos do repositório usam essa forma.
- **Portão completo:** afirmar que `projetoMedido` dá `null` nos passos de `--e2e --infra`. Hoje só as suítes do portão da tarefa são conferidas.

Arquivos relevantes:
- `tools/testes/duracao-dos-casos.ts`
- `tools/testes/duracao-dos-casos.test.ts`
- `tools/processo/duracao-dos-casos.int.test.ts`
- `tasks/prd-specs-em-paralelo/10_task.md`

## revisor-geral · 1ª rodada · APROVADO · 2027-01-01 13:04:47 · `tasks/prd-specs-em-paralelo/10_task.md`

VEREDITO: APROVADO
Escopo: respeitado. As cinco subtarefas estão feitas e nada da 9.0 entrou.
Aderência à Tech Spec: ok. A divergência declarada (prazo do HEAD achado por arquivo, `describe` e título) está na `techspec.md` §7c e no RF14.2 do `cenarios.md`.
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo; 83 mutações)
Bloqueantes: nenhum

Recomendações:
- **Brecha no `.tsx`:** `tools/ci/duracao-do-e2e.ts`, `stripCommentsAndTrim`, lê o trecho sempre como `.ts`.
  - Num teste `.tsx`, o que vem depois de `//` em texto de JSX na mesma linha é tratado como comentário. Numa sonda, troquei `<a>http://x {f(1)}</a>` por `{f(9000)}`, com 4,0 s nas duas medidas, e o caso saiu isento.
  - É raro, mas contradiz o "cobrado a mais, nunca a menos" do cabeçalho de `tools/testes/duracao-dos-casos.ts:15`. Passe o tipo do arquivo ao leitor ou registre o limite.
- **Limites que faltam no cabeçalho de `tools/testes/duracao-dos-casos.ts:15-17`:**
  - `beforeEach` ou ajudante acima do primeiro caso que fique lento não é cobrado de caso nenhum (confirmei em sonda). O "O que escapa" cita só a tabela do `it.each`.
  - A isenção do e2e para o caso que a onda de nomes só renomeou não existe aqui. É mais rígido, mas o cabeçalho diz que é "a régua do e2e", e a diferença não está escrita.
- **Skill desatualizada:** `.claude/skills/executar-task/SKILL.md:152` ainda diz que o portão mede só os casos de e2e. Quem implementa lê isso antes de codar; alinhe com `.claude/rules/40-testes.md`.
- **Regra 40:** `.claude/rules/40-testes.md`, no trecho "Nas três camadas", não diz que os projetos `infra` e `processo` ficam sem medição. Além disso, "roda antes de novo, sozinho" se lê mal; melhor "roda de novo, sozinho, antes de reprovar".
- **Arquivos previstos:** `tools/processo/revisoes.test.ts` foi alterado e não está na tabela do `10_task.md`. O ajuste é necessário, porque o `npm` falso precisa deixar o relatório; falta a linha.
- **Nomes:** `docs/guia-do-desenvolvedor.md` §9 pede verbo de mercado em função nova de `tools/`. `rodarSozinho` e `rodarEMedir` (`tools/processo/portao-local.ts`) nasceram em português, ao lado de `stripCommentsAndTrim`.
- **Duplicação:** `segundos` em `tools/testes/duracao-dos-casos.ts:254` repete a função de `tools/ci/duracao-do-e2e.ts`; exporte a que já existe.

## revisor-geral · 2ª rodada · APROVADO · 2027-01-02 02:38:37 · `tasks/prd-specs-em-paralelo/10_task.md`

```
VEREDITO: APROVADO
Escopo: respeitado. O diff só traz as correções da 1ª rodada e nada da 9.0.
Aderência à Tech Spec: ok. A divergência do prazo do HEAD está na techspec.md §7c e no RF14.2 do cenarios.md.
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum
```

Não havia correção exigida a este revisor. Das minhas recomendações da 1ª rodada, só a da skill ficou sem aplicar. Rodei `duracao-dos-casos.test.ts` (46 casos) e `duracao-dos-casos.int.test.ts` (4 casos), e os dois passam.

**Recomendações:**

- **Skill ainda desatualizada:** `.claude/skills/executar-task/SKILL.md:152` diz que o portão mede só os casos de e2e.
  - Isso contradiz o trecho novo de `.claude/rules/40-testes.md`. Quem implementa só descobre a régua da unidade e da integração quando o portão fica vermelho.
  - Atualize o parágrafo, incluindo que o caso movido de arquivo conta como novo nessas duas camadas.
- **Registro incorreto:** `tasks/prd-specs-em-paralelo/10_task.md` diz "nenhuma" em "Recomendações sem aplicar", mas a da skill não foi aplicada. Aplique-a ou registre a linha com destino.
- **Contagem das mutações:** o mesmo documento diz "72 linhas (61 blocos, 11 motivos)", mas tem 85 blocos `mutacao`. Se "61 blocos" quer dizer linhas cobertas por bloco, escreva assim; do jeito que está, parece número velho.
