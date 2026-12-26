# Correção — o mapa de dados não dizia que a conversa e o título podem trazer texto de aluno, e o README do ouro dava a função antiga da `saidaQualitativa`

**Origem:** `tasks/prd-chat-e-ferramentas-professor/validacao.md`, "Maiores" (os dois); o Joaquim mandou corrigir agora em 26/12/2026 (`estado.md`)
**Subagentes obrigatórios:** `privacy-guardian`, `llm-integrator`, `revisor-geral`, `conformidade-reviewer`, `test-engineer`
<!-- Os três primeiros vieram no PEDIDO do Orquestrador. O `conformidade-reviewer` é obrigatório em mudança de `docs/aia/ouro/` (README da pasta;
     `guardioes-por-caminho.ts`), e o `test-engineer`, em toda correção. Quem faz é o Arquiteto, o único que altera o `ouro`. -->

## Sintoma
1. `docs/lgpd.md:70` dizia que o título da conversa pode trazer nome de aluno, e não que a mensagem e o título podem trazer trecho de texto de aluno colado
   (regra 20, item 1). A linha 290 (título projetado) tinha a mesma falta. A 107 já o dizia do cartão Rubrica.
2. `docs/aia/ouro/README.md:51` e `:128` davam a `saidaQualitativa` como medida por `julgaTextoDeAluno`, com `base: null`. O que se mede é a
   `conferenciaDaSaida`, e a base existe desde 22/10/2026.

## Fora desta correção
- As menores da seção 6 do `validacao.md`: vão ao `TODO.md` no fechamento, pelo Orquestrador.
- O item do `TODO.md` que pede a duração e a exceção da corrida parada em "Como medir a D55 com o modelo", no mesmo README: segue aberto. O pedido fixou os
  dois maiores.
- O `validacao.md`, que é do Validador.

## Causa
1. O título derivado do pedido entrou na 2.0 e o texto colado foi tratado na 9.0; a linha do mapa foi atualizada só quanto ao nome.
2. A 11.0 trocou a função no `golden.test.ts`, criou com ela a `tools/ia/medir-d55.ts` e não atualizou as duas tabelas. A linha 128 já estava velha desde `256fb623`,
   que gravou a base.

## Teste que reproduz
**Nenhum teste lê as frases corrigidas:** são documento. A evidência é o código que elas descrevem:

| O que o documento passa a dizer | Onde se confere |
|---|---|
| Título: primeira frase do pedido, cortada em 44 letras; o renomeado, até 80 | `packages/shared/src/assistente/conversa.ts`, `tituloDaConversa`; `apps/api/src/assistente/assistente.service.ts`, `conversas.create(tituloDaConversa(...))` |
| Mensagem até 600 caracteres; a antiga, até 2.000 | o mesmo `conversa.ts`, `TAMANHO_MAXIMO_DO_PEDIDO` e `TAMANHO_MAXIMO_DA_MENSAGEM_GUARDADA` |
| A conversa sai no arquivo do professor, só na versão completa, e não no do aluno | `packages/core/src/titular/leitura-do-titular.ts`, `thread_agente` e `mensagem_agente`, por `usuario_id` do titular e a versão pedida |
| O texto que o detector não reconhece pode ir ao modelo | `TODO.md`, "Separadores que o detector de texto colado não tem"; `packages/core/src/conformidade/d55.ts`, `trazTextoColadoNaConversa` |
| Na eliminação, só a troca do nome completo alcança a mensagem e o título | `packages/core/src/titular/troca-de-nome.ts`, `COLUNAS_DA_TROCA_DE_NOME` |
| `saidaQualitativa` medida por `conferenciaDaSaida` (nota ou juízo) | `packages/core/src/ia/golden.test.ts`, `BARRAS`; `tools/ia/medir-d55.ts`, `juizDaPolitica`; entrou em `c146b38c` (11.0) |
| Base de 22/10/2026, só com `julgaTextoDeAluno` | `MEDIDAS.json`, `medidaEm`; `256fb623`, `packages/nucleo/src/ia/ouro.test.ts:73` |

O selo tem teste: com o README novo e o selo antigo, `packages/core/src/ia/golden-seal.test.ts` ficou com 5 dos 6 casos vermelhos (`README.md: o conteúdo mudou
desde o selo`). Com o selo refeito, ele e o `golden.test.ts` ficaram verdes.

## Correção
- `docs/lgpd.md:70`: a mensagem e o título (o derivado e o renomeado) podem trazer trecho de texto de aluno, que não se liga a ele por id, não entra no arquivo
  dele e, na eliminação, perde só o nome; o resto segue a retenção da linha. O que o detector não reconhece pode ir ao modelo e chegar ao artefato. A conversa sai
  só na versão completa do arquivo do professor.
- `docs/lgpd.md:290`: o trecho de texto entra no risco do título projetado. A linha diz que o aceite de 23/12/2026 foi dado quando ela citava só o nome.
- `docs/aia/ouro/README.md`, a linha da `saidaQualitativa` nas tabelas "As políticas e as categorias" e "Como medir": a função de hoje, e o histórico da base. Da 1ª rodada, no mesmo README: `ehAssuntoDelicado`, que virou `isAssuntoDelicado`,
  nas duas tabelas; a data da base, com a exceção da `saidaQualitativa`; e a nota que a função medida soma ao juízo. `SELO.json` refeito; só o sha256 do README mudou, e nenhuma amostra nem o
  `MEDIDAS.json` foi tocado.
- `TODO.md`: os três itens correspondentes, feitos; item novo, do Joaquim: o aceite do título projetado para o trecho de texto de aluno.
- `tasks/correcoes/2026-12-26-aceite-do-rf8-com-prazo.md`: a confirmação do aceite pelo Joaquim, a pedido do Orquestrador.

## Mutações
Sem mutação: nenhuma linha de código mudou.

## Recomendações sem aplicar
Da 1ª rodada, as cinco com APROVADO, as recomendações de texto foram todas aplicadas. Fica uma:

| Revisor e rodada | Recomendação | Destino |
|---|---|---|
| privacy-guardian, conformidade-reviewer e revisor-geral (1ª) | O Joaquim confirmar o aceite do título projetado também para o trecho de texto de aluno | `TODO.md`, dono Joaquim, e o relatório ao Orquestrador |

Da 2ª rodada, as cinco com APROVADO. As duas do documento da correção foram aplicadas, e a do `TODO.md` (o nome `isAssuntoDelicado` num item aberto) também:

| Revisor e rodada | Recomendação | Destino |
|---|---|---|
| privacy-guardian, conformidade-reviewer e test-engineer (2ª) | `docs/lgpd.md`, linhas 52, 70, 106 e 109: o trecho de texto de aluno também no tema e no artefato, que o guarda sem prazo | `TODO.md`, dono Arquiteto |
| privacy-guardian (2ª) | O título do artefato sai também na versão do arquivo que a coordenação entrega | `TODO.md`, dono Arquiteto |
| test-engineer (2ª) | Teste que prenda o nome da função no README do ouro ao `BARRAS` | `TODO.md`, dono Implementador: é código |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-26 01:42:07 | 2026-12-26 01:42:48 | `llm-integrator` | 1 | APROVADO | a2e246f62fccdf515 |
| 2026-12-26 01:42:10 | 2026-12-26 01:43:12 | `revisor-geral` | 1 | APROVADO | a1cfc00f16949e29c |
| 2026-12-26 01:42:04 | 2026-12-26 01:43:14 | `privacy-guardian` | 1 | APROVADO | ac1756e8331a31a04 |
| 2026-12-26 01:42:16 | 2026-12-26 01:43:15 | `test-engineer` | 1 | APROVADO | a3d033d32a96b44c2 |
| 2026-12-26 01:42:13 | 2026-12-26 01:43:17 | `conformidade-reviewer` | 1 | APROVADO | a1d544cd0b559d69a |
| 2026-12-26 01:51:01 | 2026-12-26 01:51:23 | `llm-integrator` | 2 | APROVADO | afe4342b33c9fcada |
| 2026-12-26 01:51:06 | 2026-12-26 01:51:45 | `revisor-geral` | 2 | APROVADO | ace62c780a2c1752e |
| 2026-12-26 01:50:56 | 2026-12-26 01:51:48 | `privacy-guardian` | 2 | APROVADO | adae6a91b3a755bc1 |
| 2026-12-26 01:51:17 | 2026-12-26 01:51:56 | `test-engineer` | 2 | APROVADO | a4b6d97db0f8fabeb |
| 2026-12-26 01:51:12 | 2026-12-26 01:52:00 | `conformidade-reviewer` | 2 | APROVADO | a0033c0178a086bb0 |
