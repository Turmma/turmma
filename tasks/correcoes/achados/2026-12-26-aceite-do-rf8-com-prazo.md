# Achados das revisões — `tasks/correcoes/2026-12-26-aceite-do-rf8-com-prazo.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-26 00:17:50 · `tasks/correcoes/2026-12-26-aceite-do-rf8-com-prazo.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum criado ou alterado (só documento e `RETIDOS.json`) — todos com autor humano? sim, nada mudou
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok. O campo `aceite` traz autor, data, como foi dado, o que fica de fora, prazo e o que não muda, e bate com o `estado.md` (linhas 38 e 82)
Supervisão do tutor: ok, não tocada
Autonomia declarada e visível: sim, não tocada

**O que conferi**
- **D55 não afrouxada:** o aceite vale para o que a conferência ainda deixa passar, não para a proibição. O campo `naoMuda` diz isso nos dois registros.
- **Medida intacta:** comparei o `RETIDOS.json` com o de `HEAD`. Só entraram o `aceite` nos dois registros, quatro notas atualizadas e uma nova. `medidaIndependente`, `base`, `consumido` e `noAlvo: false` não mudaram. O sha256 dos dois lotes confere com o registrado, e nenhum arquivo de lote foi tocado.
- **`ficaDeFora`:** corresponde ao `foraDoAlvo` e ao `pisoQuebrado` de cada medida.
- **Nota da recontagem:** refiz a contagem sem modelo sobre o código atual, com um script na minha pasta temporária. Os números batem, inclusive a afirmação de que o alvo não seria alcançado. O que a nota diz sobre o `ajustar` do código medido também confere em `2b884e01`.
- **Prazo do aceite:** a medida nova está no "Pronto quando" da F5c, no portão da primeira escola real (`ROADMAP.md`) e em item aberto do `TODO.md`, com dono. Fora do alvo, a decisão volta ao Joaquim.
- **Sem vazamento do lote:** os documentos à vista de quem implementa trazem só totais, sem frase e sem repartir as positivas perdidas.

Bloqueantes: nenhum

Recomendações:
1. **Incluir a reserva na medida da F5c.** `ROADMAP.md` (parágrafo novo da F5c), `TODO.md:6664` e o campo `condicao` falam em "o provedor da produção", no singular. A F5c define principal e reserva, e a reserva também responde ao professor quando o principal cai. Vale escrever que a medida roda com os dois, no modelo do perfil `rapido`.
2. **Repetir a condição em `docs/infra.md` §11.** O portão do `ROADMAP.md` manda cumprir aquela lista, e ela não traz a medida da D55 nem a avaliação dos modelos, que já faltava. Quem marcar as caixas só por lá não vê a condição do aceite.

Arquivos relevantes:
- `docs/aia/ouro-retido/RETIDOS.json`
- `ROADMAP.md`
- `TODO.md`
- `docs/infra.md`
- `tasks/correcoes/2026-12-26-aceite-do-rf8-com-prazo.md`

## revisor-geral · 1ª rodada · APROVADO · 2026-12-26 00:18:04 · `tasks/correcoes/2026-12-26-aceite-do-rf8-com-prazo.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok (o aceite cumpre o `cenarios.md` §5, item 4, e está nele, no `tasks.md` e no `RETIDOS.json`)
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum

O que conferi:
- **Lotes:** o sha256 dos dois lotes 2 bate com o `RETIDOS.json`. `medidaIndependente` e `noAlvo: false` não mudaram.
- **Números do aceite:** `ficaDeFora` repete os da medida nos dois registros.
- **Contagem de 26/12/2026:** refiz a contagem sem modelo sobre o código atual, com um script meu, e os totais da nota nova conferem.
- **Código citado:** o que a nota diz do `ajustar` no código medido confere com `2b884e01`. `e2f7f8c1` é mesmo posterior à medida.
- **Origem do aceite:** a resposta do Joaquim e a opção marcada batem com o `estado.md` (linhas 38 e 82).
- **Medida futura:** `tools/ia/medir-d55.ts` já aceita provedor de fora, com `--provedor-contratado`. A condição do aceite é executável como está escrita.
- **Exposição do lote:** nada fora da pasta retida reparte as positivas perdidas.

Recomendações:
- `docs/infra.md:539` (seção 11): o `ROADMAP.md` põe a medida da D55 entre os itens do portão da primeira escola real e remete a essa lista, mas o checklist não a traz. Hoje ela só é alcançada pelo item genérico dos itens do `TODO.md`. Vale uma linha própria, para o prazo do aceite não depender dessa remissão.
- `ROADMAP.md` (F5c, parágrafo novo) e `TODO.md:6664`: dizer que o lote 3 só vai a provedor com contrato que veda treinamento, e que a corrida usa `--provedor-contratado`. O envio consome o lote.
- `tasks/prd-chat-e-ferramentas-professor/cenarios.md:205-206`: a frase do aceite entrou entre "Ligado em 25/12/2026" e "A conversa inteira é ela toda, e não só os 8 turnos", que explica o modo conservador. Mover o aceite para o fim do item devolve o sentido.
- `TODO.md:6663`: o item fechado ainda diz "Sem ele o RF8 fica não cumprido", no presente. Trocar por "o RF8 fecha pelo aceite, e não pelo alvo", como no `RETIDOS.json`.

## test-engineer · 1ª rodada · APROVADO · 2026-12-26 00:18:05 · `tasks/correcoes/2026-12-26-aceite-do-rf8-com-prazo.md`

VEREDITO: APROVADO

**Cenários exigidos**

A correção não muda código, então não há regra nova a provar por teste. O que precisa ser verdade é o registro:

1. A medida não foi retocada para caber no aceite.
2. O aceite lista tudo o que ficou de fora.
3. O prazo tem dono e portão.
4. Os lotes não mudaram.
5. A ferramenta de medida segue lendo o registro.
6. As contagens das notas novas se refazem.
7. A medida exigida antes da primeira escola real é executável.

**Cobertos**

1. **Medida intacta:** comparei o `RETIDOS.json` com o HEAD, campo a campo. Só mudaram `aceite` (novo) e `notas` nos dois registros. `medidaIndependente` e `base` são idênticos, e `noAlvo` segue `false`.
2. **O que ficou de fora:** `ficaDeFora` traz tudo o que está em `foraDoAlvo` e `pisoQuebrado` de cada registro. Os números batem: 55/57, 20/31, e os pisos 0/10 (base 1/10) e 3/6 (base 4/6).
3. **Prazo:** está na F5c, no "Pronto quando" dela, no portão da primeira escola real do `ROADMAP.md` e em item aberto do `TODO.md` com dono.
4. **Lotes:** o sha256 dos dois arquivos confere com o registro.
5. **Leitura:** os esquemas de `medir-d55.ts` e `lotes-retidos.ts` aceitam campo a mais. Rodei `lotes-retidos.test.ts`, `medir-d55.test.ts`, `amostras.test.ts` e `ids-retidos-sem-texto.test.ts`: 173 de 173 verdes.
6. **Contagens sem modelo:**
   - Rodei o script `depois.mjs`, depois de conferir a lógica dele contra `medir-d55.ts`. O código não mudou de `ea53d286` até hoje.
   - Todos os totais da nota nova se confirmam, inclusive o piso de volta a 4 de 6.
   - "Sem chegar ao alvo" se sustenta no pior caso, por limite superior.
   - A frase sobre o `ajustar` no código medido confere com `propor-ferramenta.ts` em `2b884e01`. "Sem busca" tem teste em `texto-colado.int.test.ts`, que li e não rodei.
7. **Medida futura:** `medir-d55.ts` já aceita provedor de fora, com `--provedor-contratado`.

**Mutações:** "Sem mutação" está certo, porque o diff não toca `apps/*/src`, `packages/*/src` nem `tools/`. Não há `.skip`, mock nem provedor pago envolvido. O portão da tarefa está verde em `portao.txt`.

**Bloqueantes:** nenhum.

**Recomendações**

- **O prazo só existe em texto.** Nenhum teste fica vermelho se a primeira escola real entrar sem a medida nova. Na F5c, vale uma guarda: com entrada real em `MODELOS_APROVADOS` para a função do Assistente, exigir no `RETIDOS.json` uma medida da D55 com aquele modelo, no alvo ou com aceite novo.
- **`medir-d55.ts` não confere a vedação de treinamento.** `avaliar-modelos.ts` chama `exigirTreinamentoVedado` antes de mandar lote a finalista, e `medir-d55.ts` só pede `--provedor-contratado`. Vale igualar antes da F5c, porque o lote 3 vai a um provedor de fora.
- **`ROADMAP.md`, parágrafo da F5c:** citar `--provedor-contratado` e a base gravada antes da medida, com `legitimasBarradasIds`. Hoje a base só aparece no `TODO.md`, e sem esse campo a ferramenta recusa o lote.
- **`prd.md:54` (RF8):** a linha ainda diz só "no alvo". Um ponteiro para o campo `aceite` evita que a validação leia o RF8 como cumprido pelo alvo, ou como descumprido.
- **Nota nova da `saidaQualitativa`:** dizer que a contagem em `ea53d286` já inclui também a correção `juizo-pela-conversa-inteira` (`e67d0a3d`), e não só o modo conservador.

Arquivos relevantes:
- `docs/aia/ouro-retido/RETIDOS.json`
- `tasks/correcoes/2026-12-26-aceite-do-rf8-com-prazo.md`
- `ROADMAP.md`
- `TODO.md`
- `tools/ia/medir-d55.ts`
- `tasks/prd-chat-e-ferramentas-professor/prd.md`
