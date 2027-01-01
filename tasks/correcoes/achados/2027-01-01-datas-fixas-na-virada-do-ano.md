# Achados das revisões — `tasks/correcoes/2027-01-01-datas-fixas-na-virada-do-ano.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## revisor-geral · 1ª rodada · APROVADO · 2027-01-01 05:13:59 · `tasks/correcoes/2027-01-01-datas-fixas-na-virada-do-ano.md`

VEREDITO: APROVADO

Escopo: respeitado. Os três arquivos são de teste. Os dois acréscimos, a licença de `Licencas.test.tsx` e a entrada pela API no caso do painel, têm motivo escrito no documento.

Aderência à Tech Spec: ok. Correção sem techspec própria e sem mudança em código de produção. O relógio fixo segue o padrão de `licenca.int.test.ts` e `leitura-por-serie.int.test.ts`.

Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo).

Bloqueantes: nenhum.

Recomendações:
- `apps/web/src/areas/coordenacao/material/Licencas.test.tsx:582`: o `2028-01-31` digitado em "Termina em" é a data literal futura que sobrou. Hoje não derruba o caso, porque só se confere o valor do campo. Usar `daquiADias(...)` deixaria o arquivo com um critério só.
- `tasks/correcoes/2027-01-01-datas-fixas-na-virada-do-ano.md`, seção "Correção": o texto diz que o relógio é fixo em `2026-11-12` "como em" `leitura-por-serie.int.test.ts`, mas lá o dia é `2026-11-13`. O padrão é o mesmo, a data não.

Não reexecutei os testes. As medições de tempo do e2e e o resultado da sonda com o relógio adiantado são os que o documento declara.

## test-engineer · 1ª rodada · APROVADO · 2027-01-01 05:14:23 · `tasks/correcoes/2027-01-01-datas-fixas-na-virada-do-ano.md`

VEREDITO: APROVADO

Auditei o `git diff` inteiro. O teste de integração eu não consegui executar; ele foi conferido só por leitura.

**Cenários exigidos:**
1. A edição de material com licença vigente funciona em qualquer ano em que a suíte rode.
2. A licença vencida é recusada pela passagem do dia, e não porque já nasceu vencida.
3. Permissão e isolamento de `material-edicao` ficam intactos.
4. A hora do aviso sai sem o ano, no `chromebook` e no `celular`, em qualquer ano.
5. O "saem da busca" de `Licencas.test.tsx` não depende do ano.

**Cobertos:**
- **1 e 2, por leitura.** `relogioDasLicencas` chega ao `MaterialService`, ao `LicencaService` e ao `TrechoSearch`. Com o padrão em 12/11/2026, a licença até 31/12/2026 está vigente na preparação. Os casos `:332`, `:405` e `:459` (`licenca_vencida`) só vencem quando `relogio.fixo` vai a 02/01/2027, e o `afterEach` o desfaz. Em `:332` e `:405`, sem a regra de vigência a resposta deixaria de ser `LICENCA_VENCIDA`, e o teste cairia. O caso `:540` vence por SQL e continua válido.
- **3, por leitura.** Nenhuma asserção mudou. Coordenação, professor, aluno e escola A contra escola B seguem cobertos.
- **4, executado.** Os dois casos alterados passaram nos dois projetos (4 de 4, de 11,8 s a 13,4 s). As asserções continuam as mesmas; só mudaram a entrada, que agora é pela API, e o prazo de espera da primeira tela.
- **5, executado.** `Licencas.test.tsx` passou com 35 de 35. O fim a 400 dias fica fora da janela de 30 dias, e as asserções comparam o valor derivado.
- **Mutações.** O diff só toca teste, sem cláusula nova de produção nem de `tools/`, então "Sem mutação" está correto.
- **Proibições.** Não há `.skip`, teste comentado, provedor pago nem mock novo que esconda a regra.
- **Concorrência.** A correção não cria operação concorrente, e os casos `[P]` ficaram como estavam.

**Não executado:** `npx vitest run apps/api/test/material-edicao.int.test.ts` parou na preparação, porque há despachante e workers de pé no compose `educa-teste`. Não os parei, porque podem ser de outra pessoa. O portão da tarefa precisa rodar esse arquivo, com os 44 casos verdes, antes do commit.

**Bloqueantes:** nenhum.

**Recomendações:**
- **Corrigir a seção "Causa"**, em `tasks/correcoes/2027-01-01-datas-fixas-na-virada-do-ano.md:23-24`. Ela diz que os casos de licença vencida "passavam sem provar a mudança de dia". Pela leitura, eles falhavam já na preparação: `materialPronto` espera 201 e a licença vencida dá 422. Só cinco casos usam licença até 31/12/2026 (`:217`, `:332`, `:405`, `:459` com `licenca_vencida` e `:540`), o mesmo número de falhas da esteira. A frase de `:38`, "volta a provar", pode continuar.
- **Ajustar o comentário** de `apps/api/test/material-edicao.int.test.ts:74`. Ele fala em "O caso da licença vencida", no singular, e são três os que adiantam o relógio.
- **Acompanhar a duração** do caso da atenção humana (`e2e/professor-tutor.spec.ts:98`). Ele levou 13,4 s no `celular`, perto do teto de 15 s do portão.

## test-engineer · 2ª rodada · APROVADO · 2027-01-01 05:25:05 · `tasks/correcoes/2027-01-01-datas-fixas-na-virada-do-ano.md`

VEREDITO: APROVADO

Auditei só o diff desde a 1ª rodada, que não tinha correção exigida, e o que ele afeta.

**Cenários exigidos:**
- O fim de vigência escrito no diálogo "Mudar a vigência" fica quando o registro anterior termina, em qualquer ano em que o teste rode.
- Os casos de licença vencida partem de uma licença vigente e provam a passagem do dia.
- Os dois casos do e2e leem a hora do aviso sem depender do ano corrente.
- Permissão, isolamento e concorrência não se aplicam: a correção só altera teste, sem cláusula nova de produção.

**Cobertos:**
- **`Licencas.test.tsx:582-588`:** o valor escrito é hoje mais 500 dias, e o diálogo abre com hoje mais 400. Se a tela descartasse o que foi escrito e voltasse ao valor inicial, a asserção falharia. Rodei o arquivo hoje, 01/01/2027: 35 de 35 verdes.
- **`material-edicao.int.test.ts:73-76`:** nesta rodada só mudou o comentário, que agora fala dos "casos" no plural. O relógio fixo é o mesmo da rodada aprovada. Não rodei a integração de novo.
- **`e2e/professor-tutor.spec.ts`:** não mudou desde a 1ª rodada. Também não rodei de novo.
- **Documento:** a causa reescrita (os cinco casos caem já na preparação, com 422 no lugar de 201) bate com o sintoma da esteira.
- **Mutações:** "Sem mutação" está correto, porque não há cláusula nova de produção nem de `tools/`.
- **Testes escondidos:** o diff não traz `.skip`, teste comentado, mock novo nem chamada a provedor de IA.

**Bloqueantes:** nenhum

**Recomendações:** nenhuma nova. A da 1ª rodada, sobre a duração do caso da atenção humana, está registrada no documento com motivo aceitável.

Arquivos relevantes:
- apps/web/src/areas/coordenacao/material/Licencas.test.tsx
- apps/api/test/material-edicao.int.test.ts
- e2e/professor-tutor.spec.ts
- tasks/correcoes/2027-01-01-datas-fixas-na-virada-do-ano.md

## revisor-geral · 2ª rodada · APROVADO · 2027-01-01 05:25:09 · `tasks/correcoes/2027-01-01-datas-fixas-na-virada-do-ano.md`

VEREDITO: APROVADO

Escopo: respeitado. Desde a 1ª rodada, só mudaram o comentário do relógio, o fim digitado em `Licencas.test.tsx` e o texto do documento. Nada de produção foi tocado.

Aderência à Tech Spec: ok. É correção sem techspec própria e sem divergência a registrar.

Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo).

Bloqueantes: nenhum.

Recomendações: nenhuma nova. As duas da minha 1ª rodada foram atendidas:
- **Data literal:** em `apps/web/src/areas/coordenacao/material/Licencas.test.tsx:583`, o fim digitado agora é `daquiADias(500)`. Ele difere do valor com que o diálogo abre (400 dias), então o caso continua provando que o texto escrito ficou.
- **Texto da "Correção":** o documento agora diz que `leitura-por-serie.int.test.ts` fixa o relógio em `2026-11-13`, o que confere com a linha 33 daquele arquivo.

A nova "Causa" e o comentário no plural (`apps/api/test/material-edicao.int.test.ts:73-74`) também conferem com o código: três casos adiantam o relógio, nas linhas 339, 418 e 461.

Não reexecutei os testes. Os tempos do e2e e o resultado da sonda com o relógio adiantado são os declarados no documento.
