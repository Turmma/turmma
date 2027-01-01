# Correção — testes com data fixa quebraram na virada para 2027

**Origem:** esteira run 53104576553 (branch `correcao/2026-12-27-trava-por-ambiente`).
**Subagentes obrigatórios:** `test-engineer`, `revisor-geral`, `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`, `infra-guardian`
<!-- Quem dita os guardiões é o Orquestrador, no pedido, e a Mesa confere a linha contra os arquivos alterados. -->

## Sintoma

Em 01/01/2027 a esteira ficou vermelha em três jobs, sem mudança de código:

- `integração 3/3`: 5 casos de `apps/api/test/material-edicao.int.test.ts` (`expected 422 to be 201`);
- `e2e 7/14` (chromebook) e `e2e 14/14` (celular): `e2e/professor-tutor.spec.ts:93` e `:138`.

## Fora desta correção

nada

## Causa

Data com o ano escrito, comparada com o relógio do dia em que o teste roda.

- `material-edicao.int.test.ts`: as licenças sintéticas vencem em `2026-12-31`, e o relógio injetado das licenças caía no do sistema quando o
  caso não o fixava. Em 2027 a licença já nasce vencida, e os cinco casos que a usam caem já na preparação, que espera o envio do material
  com 201 e recebe 422. Entre eles estão os de "licença vencida", que não chegavam à mudança de dia que provam.
- `professor-tutor.spec.ts`: os avisos sintéticos são de `05/10/2026`, e a tela escreve o ano quando ele não é o de agora
  (`formatDayAndTime`, `apps/web/src/format.ts`): o esperado `05/10, 10h40` virou `05/10/2026, 10h40`. A tela está certa.

## Teste que reproduz

Os próprios casos, vermelhos com o relógio de hoje, antes da mudança:

- `apps/api/test/material-edicao.int.test.ts`: 5 falhas e 39 casos verdes, os mesmos 5 da esteira;
- `e2e/professor-tutor.spec.ts:93` e `:138`, no `chromebook` e no `celular`.

## Correção

- `apps/api/test/material-edicao.int.test.ts`: o relógio das licenças é fixo em `2026-11-12` quando o caso não o adianta.
  `licenca.int.test.ts` e `leitura-por-serie.int.test.ts` também fixam o deles, o segundo em `2026-11-13`. Os casos de licença vencida
  voltam a provar a passagem do dia.
- `e2e/professor-tutor.spec.ts`: os dois casos que leem a hora do aviso fixam o relógio da página no dia dos sinais sintéticos.

Uma bomba do mesmo tipo, que ainda não tinha estourado:

- `apps/web/src/areas/coordenacao/material/Licencas.test.tsx`: a licença `vigente` terminava em `2027-12-31`, e a tela a compara com hoje.
  Com o relógio do Node em 15/03/2028, o caso "mostra quantos materiais saem da busca" fica vermelho. O fim agora é hoje mais 400 dias.

No mesmo spec do e2e, o caso do painel passou a entrar pela API, como o da atenção humana: pela tela de entrada ele levava 15,5 s no
`chromebook` e 16,3 s no `celular`, acima dos 15 s que o portão aceita num caso que o diff toca. Agora leva 12,1 s e 12,9 s, com as mesmas
asserções.

### Como procurei, e o que conferi sem mudar

- Unidade: a suíte inteira com o relógio do Node adiantado para 15/03/2028 e para 20/07/2035, por um preload temporário fora do
  repositório. Só o `Licencas.test.tsx` caiu por causa da data. As outras 11 falhas são da própria sonda (testes de `tools/` que comparam o
  `mtime` do arquivo com o `Date.now()`).
- Integração, e2e e infra: a sonda não alcança o `now()` do banco nem o navegador. A esteira de 01/01/2027 rodou as três inteiras e só
  derrubou os dois arquivos acima. As datas de 2027 em diante foram lidas uma a uma:
  - `painel-leitura`, `painel-uso-ia.plano`, `uso`, `licenca`, `leitura-por-serie` e `expurgo-da-escola`: relógio injetado, e o dado sai
    dele. A soma do `expurgo-da-escola` até `2030-01-01` parece uma bomba e não é: as linhas levam datas derivadas de `QUARTA_1H`
    (07/10/2026), e não o `now()` do banco;
  - `ano letivo` de 2027 e de 2028 nos testes de estrutura, calendário, grade, semana, aula e virada do ano: a situação do ano é escrita,
    e nenhum caso a compara com o dia de hoje;
  - as janelas de prova em `2030-03-12` (`professor-aplicacao`, `professor-turma-atividades`, `professor-prova-no-papel`): a API é
    simulada, a frase da janela nunca leva o ano e a área do professor não compara a janela com o relógio;
  - `Licencas.test.tsx`, os selos `vence_em_30_dias` e `futura` com data de 2026: a situação vem da resposta simulada, e a tela não a
    recalcula nesses casos.

## Mutações

--faltando: 0 linhas (0 blocos, 0 motivos)

**Sem mutação:** a correção só altera teste; não há cláusula nova de produção nem de `tools/`.

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| test-engineer (1ª) | Acompanhar a duração do caso da atenção humana (`e2e/professor-tutor.spec.ts:98`): 13,4 s no `celular`, perto do teto de 15 s do portão | Recusada como mudança agora: está abaixo do teto, e o portão já mede o caso que o diff toca |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2027-01-01 05:13:27 | 2027-01-01 05:13:41 | `tenancy-guardian` | 1 | APROVADO | a940be3c80177756c |
| 2027-01-01 05:13:28 | 2027-01-01 05:13:42 | `privacy-guardian` | 1 | APROVADO | abd3f97e53c5f7380 |
| 2027-01-01 05:13:30 | 2027-01-01 05:13:53 | `conformidade-reviewer` | 1 | APROVADO | ac90e41128acb0964 |
| 2027-01-01 05:13:25 | 2027-01-01 05:13:59 | `revisor-geral` | 1 | APROVADO | aea9ee4eb880e8e57 |
| 2027-01-01 05:13:31 | 2027-01-01 05:14:09 | `infra-guardian` | 1 | APROVADO | ab9e4bfe6f9b62090 |
| 2027-01-01 05:13:24 | 2027-01-01 05:14:23 | `test-engineer` | 1 | APROVADO | a78f774765ed24ddd |
| 2027-01-01 05:24:47 | 2027-01-01 05:25:05 | `test-engineer` | 2 | APROVADO | a951dd6b25d425e05 |
| 2027-01-01 05:24:58 | 2027-01-01 05:25:09 | `revisor-geral` | 2 | APROVADO | a3e323958b4bb1c0b |
