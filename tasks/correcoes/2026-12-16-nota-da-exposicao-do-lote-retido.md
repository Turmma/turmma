# Correção — a nota da exposição do lote retido repetia a regra do lote consumido e não dizia a que arquivo a linha 256 se refere

**Origem:** `TODO.md`, seção "Da correção 2026-12-13-exposicao-do-lote-retido" (os dois itens "Para o Arquiteto" que o patch cobre; o texto é do Arquiteto, de 15/12, aprovado pelo `conformidade-reviewer`)
**Subagentes obrigatórios:** `conformidade-reviewer`, `test-engineer`, `revisor-geral`
<!-- Quem dita os guardiões é o Orquestrador, no pedido, e a Mesa confere a linha contra os arquivos alterados:
     quem corrige não escolhe quem o audita. test-engineer é obrigatório em toda correção, marcado ou não. `revisor-geral`, quando a correção passa
     do limite do passo 5: marque-o aqui. -->

## Sintoma
A nota da exposição do `julgamentoDeTextoDeAluno-retido-1.json`, em `docs/aia/ouro-retido/README.md`, dizia que a medida
futura "com padrão escrito a partir de `a99530ef`" ia em `medidasDepois`, o que o parágrafo de cima já diz de toda medida
depois da primeira (o lote está consumido); a exposição não acrescentava nada de regra, e o leitor podia concluir que só
essa medida era "não independente". Além disso, a "linha 256" não dizia a que versão do arquivo se refere, e a nota não
dizia quando o id entra no lugar da linha.

## Fora desta correção
nada

Fora também, por serem de outro dono: o item "trocar a linha 256 pelo id" segue aberto (depende de alguém autorizado abrir
o lote), e os dois "Para a retro" (campo estruturado de exposição; tirar a pasta das buscas) ficam no `TODO.md`.

## Causa
A nota de 13/12 (`36df800f`) foi escrita só como registro do fato, pelo Implementador, e o `revisor-geral` e o
`conformidade-reviewer` apontaram, na 1ª rodada dela, as duas lacunas acima. Como o `README.md` da pasta só é alterado pelo
Arquiteto, a correção ficou como texto pronto no `TODO.md`, e o Arquiteto o escreveu em
`.processo/ordens/ouro-retido-nota-da-exposicao.patch` (15/12). O hook trata `docs/aia/ouro-retido/` como código, e por
isso o patch entra por correção.

Mesmo padrão no repositório: `grep` por `a99530ef` e por "linha 256" em `docs/`, `tasks/`, `tools/` e no `TODO.md` acha a
nota só no `README.md` e no `RETIDOS.json` desta pasta, que o patch cobre. O resto são o documento da correção anterior e
o `achados/` dele, o `estado.md` da `assistente-e-papel-na-discursiva` (só cita `a99530ef` como o commit da 5.0), o `TODO.md` (os itens
deste documento) e três arquivos de `achados/` que casam "linha 256" por outro assunto. Nenhum `.json` de amostras foi aberto nesta correção.

## Teste que reproduz
**Não há teste a reproduzir:** a correção é só documento (um parágrafo do `README.md` e uma entrada de `notas` no
`RETIDOS.json`), sem comportamento de código. A evidência que substitui o vermelho: antes do patch, o `README.md` diz que a
medida com padrão escrito a partir de `a99530ef` "vai em `medidasDepois`, como não independente", sem a ressalva de que toda
medida nova já vai, e não diz a que versão do arquivo a linha 256 se refere; depois, diz as duas coisas (`git diff` dos dois
arquivos). Os testes que leem o registro real são o `tools/ia/amostras.test.ts`, o `lotes-retidos.test.ts` e o
`ids-retidos-sem-texto.test.ts`; seguem verdes no portão (unidade inteira): o formato do `RETIDOS.json` não muda, só o texto
de uma entrada de `notas`, e o `ids-retidos-sem-texto.test.ts` é o que garante que a nota reescrita não carrega texto de amostra.

## Correção
`git apply` de `.processo/ordens/ouro-retido-nota-da-exposicao.patch`, sem edição à mão:

- `docs/aia/ouro-retido/README.md`: a frase sobre medida depois da primeira passa a dizer "toda medida nova, depois da
  primeira (em geral, depois de uma correção)"; a nota da exposição diz que a linha 256 é a do arquivo como está em
  `a99530ef`, que o arquivo não mudou desde a escrita do lote (`3b44efe4`), que toda medida nova já vai em `medidasDepois`
  por ser lote consumido, que a exposição só acrescenta a citação da nota na medida com padrão escrito a partir de
  `a99530ef`, e que o id entra no lugar da linha quando alguém autorizado abrir o lote;
- `docs/aia/ouro-retido/RETIDOS.json`: a entrada de `notas` do lote acompanha o `README.md`.

Nenhum lote, número de medida, política ou código mudou. Os dois itens `exposicao-do-lote-retido` "Para o Arquiteto" do
`TODO.md` que o patch cobre estão marcados.

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| test-engineer (1ª) | A marca de "não independente" da medida futura continua só texto, sem checagem | Já está no `TODO.md`, "Para a retro" (campo `exposicoes` ou `independente: false`): muda formato do `RETIDOS.json` e código, fora de uma correção só de documento |
| revisor-geral (1ª) | O parágrafo da exposição no `README.md` (linhas 26 a 35) ficou longo e cita `a99530ef` quatro vezes | Recusada: o texto é do Arquiteto, aprovado pelo `conformidade-reviewer`, e a correção é `git apply` do patch sem edição à mão; o revisor deixou "só como registro" |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-16 18:54:40 | 2026-12-16 18:55:03 | `test-engineer` | 1 | APROVADO | a03fd9e35c4eb2eaf |
| 2026-12-16 18:54:38 | 2026-12-16 18:55:07 | `conformidade-reviewer` | 1 | APROVADO | aca6b915d89bf3c6b |
| 2026-12-16 18:54:41 | 2026-12-16 18:55:08 | `revisor-geral` | 1 | APROVADO | aa1a3a5e13fe7c153 |
