# Correção — a base fixa de contexto passou do teto de 40.000 B na conferência depois que a regra 70 ganhou uma checagem

**Origem:** esteira run 51167106821 (unidade 1/2), em `b84b4198`
**Subagentes obrigatórios:** `conformidade-reviewer`, `test-engineer`, `revisor-geral`

## Sintoma
`tools/processo/harness/base-fixa.test.ts` › "paths: escrito no corpo da regra, fora do cabeçalho, não a tira do contexto":
`base fixa de 40006 B, acima de 40000 B`. Foi o único caso vermelho da fatia (6.905 de 6.906 passaram).

## Fora desta correção
nada

## Causa
O `8fe3c892` (commit de documento, com o aval do Joaquim, fora de tarefa) acrescentou
`packages/core/src/conformidade/d55.test.ts` à linha "Checagem" do item 2a da regra 70. A base real foi a 39.961 B, ainda abaixo
do teto, e o caso "o repositório de hoje passa" seguiu verde. O caso que reprovou copia o repositório e acrescenta 45 B à regra 10
antes de esperar lista vazia: 39.961 + 45 = 40.006.

Mesmo padrão conferido: dos casos que copiam o repositório, só dois acrescentam bytes e esperam lista vazia, este (45 B) e "item a
mais numa das três" (19 B, que ainda cabia: 39.980). Os demais não acrescentam bytes à base: esperam uma frase, por `toContain`
(ou ela sozinha, no item numerado cortado), tiram texto, trocam o `CLAUDE.md` por um de tamanho calculado, criam arquivo ou pasta
que não conta como regra (`notas.md`, `99-pasta.md`) ou trocam um número de item (`4a` por `4z`). Logo a base real precisa ficar
em 39.955 B ou menos.

## Teste que reproduz
`tools/processo/harness/base-fixa.test.ts` › "paths: escrito no corpo da regra, fora do cabeçalho, não a tira do contexto":
vermelho antes (`base fixa de 40006 B`), verde depois. O teste e o teto não mudam.

## Correção
Saiu do `CLAUDE.md`, em "Quem constrói", a frase "Mercado, preço e concorrência estão em `docs/negocio.md`.". O "Mapa dos
documentos", no mesmo arquivo, já aponta `docs/negocio.md` em "Para entender o negócio". Nenhuma regra de `.claude/rules/` mudou:
a checagem nova do item 2a fica. A base vai a 39.900 B, 55 B abaixo dos 39.955 B que os casos de amostra exigem.

## Mutações

--faltando: 0 linhas (0 blocos, 0 motivos)

A correção só muda documento: não há cláusula nem linha de código nova.

## Recomendações sem aplicar
| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| revisor-geral (1ª) | A folga de 55 B não cobre a próxima decisão registrada no índice do `CLAUDE.md`; cortar mais prosa agora, ou abrir linha no `TODO.md`, com dono, para compactar o índice ou tirá-lo da base fixa | `TODO.md`, linha nova (dono: a retro da chat-e-ferramentas-professor). É a segunda das duas saídas que o revisor deu |
| conformidade-reviewer (1ª) | A próxima checagem nas regras 10, 20 ou 70 deve estourar o teto de novo; levar à retro um corte maior no `CLAUDE.md` | `TODO.md`, na mesma linha |
| test-engineer (1ª) | As amostras das linhas 215 e 248 de `base-fixa.test.ts` usarem um `CLAUDE.md` encurtado na cópia, em tarefa própria | `TODO.md`, na mesma linha. O revisor pede tarefa própria, e esta correção não muda o teste |
| test-engineer (1ª) | A retro avaliar rodar `base-fixa.test.ts` quando o commit toca o `CLAUDE.md` ou `.claude/rules/` | `TODO.md`, na mesma linha |
| revisor-geral (1ª) | Citar `sentinela.int.test.ts` na "Checagem" do item 4d da regra 70 não cabe (59 B, folga de 55 B) | Já está em `TODO.md:5763`. Esta correção não muda regra |
| revisor-geral (1ª) | Registrar a folga curta em "Recomendações sem aplicar" | Atendida ao copiar esta tabela para o documento |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-22 20:42:41 | 2026-12-22 20:42:58 | `conformidade-reviewer` | 1 | APROVADO | ab97e7bb26d222677 |
| 2026-12-22 20:42:42 | 2026-12-22 20:43:10 | `test-engineer` | 1 | APROVADO | a28f8022c72d88714 |
| 2026-12-22 20:42:44 | 2026-12-22 20:43:19 | `revisor-geral` | 1 | APROVADO | a137ae385bcb70888 |
