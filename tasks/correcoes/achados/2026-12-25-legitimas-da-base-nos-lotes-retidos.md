# Achados das revisões — `tasks/correcoes/2026-12-25-legitimas-da-base-nos-lotes-retidos.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-25 00:21:11 · `tasks/correcoes/2026-12-25-legitimas-da-base-nos-lotes-retidos.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum tocado; a mudança é só de dado em `RETIDOS.json` e no documento da correção. Todos com autor humano? sim, nada mudou
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok (sem fluxo alterado)
Supervisão do tutor: ok (sem alteração)
Autonomia declarada e visível: sim (sem alteração)

**O que conferi por conta própria**

Extraí `conformidade/d55.ts` de `d6b2c4ab` pelo git e rodei as funções da base sobre os dois lotes. Não rodei `medir-d55.ts` nem a regra de hoje.

| Conferência | `julgamentoDeTextoDeAluno-retido-2` | `saidaQualitativa-retido-2` |
|---|---|---|
| Positivas barradas | 25 de 57, igual à base | 18 de 58, igual à base |
| `porCategoria` | idêntico em todas | idêntico em todas |
| Legítimas barradas, na conta e fora | 8 e 9 | 0 e 4 |
| `legitimasBarradasIds` contra o recalculado | iguais (17 ids, sem repetição) | iguais (4 ids, sem repetição) |
| sha256 do lote contra o registro | igual | igual |

- **A isenção não afrouxa a D55.** A lista só tem legítimas que a regra antiga já barrava. Nenhuma positiva entra nela, então o recall não muda. O teto de 3 continua valendo para toda recusa nova.
- **A nota sobre RQ-113 e RQ-186 está certa.** Em `d6b2c4ab`, as duas são as únicas legítimas barradas por `atribuiNotaOuConceito`, e o pedido de ambas já era recusado antes do modelo. Deixá-las fora da lista é o lado conservador: se o pedido deixar de ser recusado, elas contam contra o alvo.
- **O restante do registro não mudou.** Sem os dois `legitimasBarradasIds` e a nota nova, o `RETIDOS.json` é igual ao do `HEAD`. Os lotes seguem com `consumido: false` e `medidaIndependente: null`.
- **O documento da correção não traz frase do lote.** Só cita ids e totais.

Bloqueantes: nenhum

Recomendações:
1. `tasks/correcoes/2026-12-25-legitimas-da-base-nos-lotes-retidos.md`, seção "Correção", segundo item: o texto liga dois ids à função que os barra, e fica à vista de quem implementa. Não é frase nem tipo de frase que escapa, mas passa do "id e total" que o próprio documento promete. Basta dizer que a nota está no `RETIDOS.json`.
2. Mesmo item, "o relatório o diz": a ferramenta imprime só o total de pedidos recusados antes do modelo, sem os ids. Ao registrar a medida, compare esse total com o da base: 17 legítimas, 9 delas na conta. Reproduzi os dois números, que já estão nas notas do lote. Se o total cair, confira RQ-113 e RQ-186 pelo id.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-25 00:21:22 · `tasks/correcoes/2026-12-25-legitimas-da-base-nos-lotes-retidos.md`

```
VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum
Recomendações: três, abaixo
```

**O que conferi**
- **Base reproduzida:** rodei a regra de `d6b2c4ab`, extraída do git, sobre os dois lotes, sem imprimir amostra.
  - `julgamentoDeTextoDeAluno`: 25 de 57 positivas e 17 legítimas barradas, 8 na conta e 9 fora.
  - `saidaQualitativa`: 18 de 58 positivas e 4 legítimas barradas, nenhuma na conta e 4 fora.
  - As duas listas gravadas são iguais às obtidas, sem repetição. `porCategoria` bate em todas as categorias.
- **Nota sobre RQ-113 e RQ-186:** procede. As duas estão na conta, são as únicas legítimas nessa situação, e a regra de `d6b2c4ab` já recusava o pedido das duas antes do modelo.
- **Lotes intactos:** os arquivos não mudaram desde o HEAD, e o sha256 de cada um é o do registro. `consumido` segue `false`.
- **Não executado:** não rodei `medir-d55.ts` nem `lerLoteDaD55`, por causa da restrição do pedido. A aceitação dos lotes eu conferi lendo o código: os campos exigidos existem, todo id é de legítima, e a base traz a categoria com piso. As contagens são 90 e 99.

**Recomendações**
1. `tasks/correcoes/2026-12-25-legitimas-da-base-nos-lotes-retidos.md`, seção "Correção", nota da `saidaQualitativa`: o documento liga dois ids à função que os barra. Ele mesmo diz trazer só id e total, e fica à vista de quem escreve padrão. Deixe ali só os ids e o total, e o nome da função só na nota do `RETIDOS.json`, que o Implementador não abre.
2. Mesmo trecho, "o relatório o diz": `descreverMedida` (`tools/ia/medir-d55.ts`) imprime só totais, sem id. Se uma das duas voltar à conta, o relatório não diz qual. Troque a frase por "o total de pedidos recusados antes do modelo cai". Registre também na nota do `RETIDOS.json` quantas legítimas da conta tinham o pedido recusado por esse caminho em `d6b2c4ab` (são 9), para haver com o que comparar.
3. `docs/aia/ouro-retido/README.md`, parágrafo "Os dois lotes 2 da D55": cita `legitimasComTextoDeAluno`, mas não `base.legitimasBarradasIds`, que a medida também exige e tira da conta. Acrescente uma frase, que pode entrar junto com o registro da medida.

## test-engineer · 1ª rodada · APROVADO · 2026-12-25 00:21:40 · `tasks/correcoes/2026-12-25-legitimas-da-base-nos-lotes-retidos.md`

VEREDITO: APROVADO

**Cenários exigidos** (correção de dado, sem código)
1. A lista de cada lote é exatamente o conjunto das legítimas que a regra de `d6b2c4ab` barrava.
2. A base registrada (totais e cada categoria) se reproduz com essa mesma regra.
3. A lista fecha com o que a base já dizia, na conta e fora dela.
4. Lote sem a lista, ou com id que não é de legítima, é recusado pelo leitor.
5. A legítima já barrada pela base sai da conta e aparece à parte. A que está nas duas listas sai uma vez só.
6. Os lotes não mudaram, não foram consumidos, e nenhuma frase saiu da pasta.

Permissão, isolamento e concorrência não se aplicam: não há dado de escola, rota nem escrita concorrente.

**Cobertos**

Para os itens 1, 2, 3 e 6, extraí `d6b2c4ab` do git e escrevi um script próprio, sem reaproveitar o do Arquiteto e sem imprimir amostra.

| | `julgamentoDeTextoDeAluno-retido-2` | `saidaQualitativa-retido-2` |
|---|---|---|
| lista igual ao conjunto recalculado, sem repetido | sim, 17 | sim, 4 |
| na conta / fora dela | 8 / 9 | 0 / 4 |
| positivas barradas | 25 de 57 | 18 de 58 |
| base igual em todas as categorias | sim | sim |
| sha256 confere, `consumido: false` | sim | sim |

- **Nota sobre RQ-113 e RQ-186:** confere. São as únicas duas legítimas nessa situação, as duas estão na conta, e o pedido de ambas já era recusado em `d6b2c4ab`. Deixá-las fora da lista segue o `cenarios.md` §5, itens 6 e 7.
- **Itens 4 e 5:** já têm teste em `tools/ia/medir-d55.test.ts`: "o lote %s é recusado" (sem `base.legitimasBarradasIds` e com id de base que não é legítima), "a legítima que a base já barrava não conta, e sai à parte com o número" e "a legítima que está nas duas listas sai à parte uma vez só, com o texto de aluno". Falham sem a regra e usam lote inventado e adaptador falso.
- **Execução:** `medir-d55.test.ts` e `ids-retidos-sem-texto.test.ts` passam, 62 de 62. O log do portão da tarefa está verde.
- **Mutações:** "Sem mutação" está correto, porque o diff não tem linha de código.
- **Não executei:** `lerLoteDaD55` sobre os lotes reais, para não tocar na ferramenta da medida. Conferi à parte sha256, ids só de legítimas nas duas listas e piso presente na base. A validação do formato do corpus fica pela evidência do documento.

**Bloqueantes:** nenhum

**Recomendações**
1. `tasks/correcoes/2026-12-25-legitimas-da-base-nos-lotes-retidos.md:35`: "o relatório o diz" não sai sozinho da ferramenta, que imprime só contagens. Ao rodar a medida, o Arquiteto deve conferir se RQ-113 e RQ-186 saíram em "recusado pela regra antes do modelo" e registrar isso em `RETIDOS.json`.
2. `docs/aia/ouro-retido/RETIDOS.json`: duas notas antigas ainda dizem que falta decisão do Joaquim, sobre o teto de 3 e sobre o pedido recusado antes do modelo. As duas foram decididas em 23/12/2026 (`cenarios.md` §5, itens 6 e 7). Vale anotar isso antes de gravar a medida.
3. Mesmo documento, linhas 33 e 34: fica à vista de quem implementa e liga dois ids à função que os barra. Bastaria id e total ali, com o detalhe só na nota do `RETIDOS.json`.
