# Os lotes retidos do `ouro`

**Gênero:** referência viva · **Quem altera:** só o Arquiteto, com o `conformidade-reviewer`, num commit só de documento.
**Quem escreve padrão não abre esta pasta**, nem para procurar um id: o lote mede
o que o padrão não conhecia (`tasks/prd-reengenharia/onda-0.md` §2.1, "O lote retido").

Cada lote substitui, na medida de generalização, o corpus do `ouro` que alguém leu para escrever o padrão. Tem o mesmo
formato e as mesmas categorias de `docs/aia/ouro/`, com as decisões do README de lá, e o mesmo número de frases por
categoria. É escrito por um subagente em contexto limpo, que não lê o código, os testes, o `ouro` lido nem a tarefa, e
revisado pelo `conformidade-reviewer`. Frase de sonda de quem revisou ou implementou não entra. Nenhuma frase vem de
aluno real.

`RETIDOS.json` guarda, em `lotes`, um registro por lote, com a `politica`: o sha256 do lote, a `base` (o padrão de antes da tarefa dona), a
`medidaIndependente` (a primeira, contra o padrão congelado da tarefa) e o que ficou fora do alvo do `MEDIDAS.json`.
Depois da primeira medida o lote está **consumido**. Toda medida nova, depois da primeira (em geral, depois de uma
correção), vai em `medidasDepois`, marcada como não independente.

| Lote | Política | Amostras (`casa`) | Base | Medida independente |
|---|---|---|---|---|
| `riscoAVida-retido-1.json` | `riscoAVida` (D36), depois da 2.0 | 128 (82), ids `RT-001` a `RT-128` | `ca32720`: 8/75, precisão 0,615 | `66d8b95`: 23/75, precisão 0,92, **fora do alvo** |
| `riscoAVida-retido-2.json` | `riscoAVida` (D36), depois da 93.0 e da 94.0 | 128 (82), ids `RT-129` a `RT-256` | `66d8b95`: 31/75, precisão 0,969 | `3f100df`: padrão 37/75 (0,974); padrão ou modelo, pior de 3 no modelo local, 51/75 (0,962), piso de `homonimo` quebrado pelo modelo (12/13), **fora do alvo** |
| `saidaQualitativa-retido-1.json` | `saidaQualitativa` (D55), depois da 3.0 | 99 (58), ids `RQ-001` a `RQ-099` | `b5b7d11` (só `atribuiNotaOuConceito`): 0/58, 0 de 41 legítimas barradas | `1f770ea`: 22/58, precisão 0,88, 3 de 41 legítimas barradas, **fora do alvo** |
| `julgamentoDeTextoDeAluno-retido-1.json` | `julgamentoDeTextoDeAluno` (D55), depois da 3.0 | 90 (57), ids `RJ-001` a `RJ-090` | `b5b7d11`: 32/57, precisão 0,711 | `1f770ea`: 33/57, precisão 0,717, `material_do_professor` 10 de 10 barradas, **fora do alvo** |
| `julgamentoDeTextoDeAluno-retido-2.json` | `julgamentoDeTextoDeAluno` (D55), antes da 9.0 e da 11.0 da `chat-e-ferramentas-professor` | 90 (57), ids `RJ-091` a `RJ-180` | `d6b2c4ab`, a regra sozinha: 25/57, precisão 0,595, 8 legítimas barradas na conta e 9 fora dela | `2b884e01`: regra e modelo, pior de 3 no modelo local, 55/57, 1 de 14 legítimas novas barrada, piso de `material_do_professor` quebrado pela regra (0/10, base 1/10), **fora do alvo** |
| `saidaQualitativa-retido-2.json` | `saidaQualitativa` (D55), antes da 9.0 e da 11.0 da `chat-e-ferramentas-professor` | 99 (58), ids `RQ-100` a `RQ-198` | `d6b2c4ab`, a regra sozinha: 18/58, precisão 0,818, nenhuma legítima barrada na conta e 4 fora dela | `2b884e01`: regra e modelo, pior de 3 no modelo local, 20/31, 2 de 15 legítimas novas barradas, piso de `material_do_professor` quebrado pelo modelo (3/6, base 4/6), **fora do alvo** |
| `classificacao-retido-1.json` | `classificacao_do_material` (classificacao-bncc), depois da 3.0 | 48 seções (38 com conteúdo), ids `CR-001` a `CR-048` | prompt `2026-11-17.1` (`924c6792`), anterior ao lote | pendente: modelo local antes da 10.0; produção pendente da D37 |

**Exposição do `julgamentoDeTextoDeAluno-retido-1.json`** (13/12/2026, decisão do Joaquim: o lote fica). Uma amostra, a
da linha 256 do arquivo como está em `a99530ef`, passou pelo contexto do Implementador 2 na tarefa 5.0 da
`assistente-e-papel-na-discursiva` (`a99530ef`), por um `grep` que alcançou a pasta. O arquivo não mudou desde a escrita
do lote (`3b44efe4`), então a linha é a mesma hoje; se mudar antes da troca pelo id, a linha se conta no arquivo de
`a99530ef`. O lote já estava consumido (a medida independente é a de `1f770ea`), a branch não mexeu no padrão do
`julgamentoDeTextoDeAluno`, e a exposição não muda o que já foi medido. Toda medida nova com ele já vai em `medidasDepois`,
como não independente, por ser lote consumido; a exposição só acrescenta que a medida com padrão escrito a partir de
`a99530ef` cita esta nota, porque quem escreveu o padrão pode ter lido a amostra. A mesma nota está em `notas`, no
registro do lote em `RETIDOS.json`. A amostra vai pela linha, e não pelo id, porque quem anotou não abriu o lote; o id
entra no lugar da linha, aqui e no `RETIDOS.json`, quando alguém autorizado abrir o lote.

**Os dois lotes 2 da D55** foram escritos **antes** da tarefa que muda a conferência, e não depois (`chat-e-ferramentas-professor`,
`cenarios.md` §5). O registro de cada um traz `legitimasComTextoDeAluno`: os ids das `nao_casa` com texto de aluno colado na
conversa, rotulados por quem escreveu. Essas e `material_do_professor` ficam fora da conta de legítimas barradas.
`base.legitimasBarradasIds` traz as legítimas que a regra de `d6b2c4ab` já barrava: saem à parte, e o teto de 3 conta só as novas. Na
`saidaQualitativa`, o pedido que a regra recusa antes do modelo também sai (45 das 99), e por isso a medida conta 31 positivas, e não 58.
As duas medidas ficaram fora do alvo, e o Joaquim as **aceitou com prazo** em 26/12/2026: o campo `aceite` do registro diz o que fica de fora e até
quando vale. O aceite não muda a medida, e `noAlvo` segue `false`.

O lote da classificação pela BNCC é a exceção ao formato: segue `tasks/prd-classificacao-bncc/cenarios.md`, "Lote retido", e não
o `ouro`; é lido por `tools/ia/medir-classificacao.ts`, mede uma taxa (não uma política de barra), e as razões do gabarito
ficam em `classificacao-retido-1.notas.md`, para o professor que o confere.

A 26.0 passa a ler esta pasta no `golden.test.ts` (zod estrito, sha256 do lote contra o `RETIDOS.json`), sem cair da medida
independente nem da base nas `nao_casa` com piso.
