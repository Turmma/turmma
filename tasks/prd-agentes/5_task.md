# Tarefa 5.0 — A Governança mostra a suspensão da Turmma, sem botão para retomá-la

**Funcionalidade:** agentes · **Depende de:** 4.0
**Subagentes obrigatórios:** `conformidade-reviewer`, `tenancy-guardian`, `frontend-reviewer`
**Porte:** grande

## Objetivo

`GET /v1/governanca/funcoes` traz `suspensaoPelaTurmma` (até duas: em todas e na escola, sem o apelido), e a aba Agentes mostra o
selo da Turmma com a data, o motivo e "A Turmma retoma e avisa a escola", sem botão; "Funcionando" só sem nenhuma suspensão,
"Suspender" só sem a da coordenação. O efeito da suspensão da adaptação diz que a pendente só se rejeita e que a obrigação de
adaptar continua da escola.

## Contexto necessário

- `techspec.md` §4 (a linha da Governança), §5 "Suspensão" item 3, §6, §9 ("Governança")
- `prd.md` RF11, RF15, §7 (virada do ano; o lote na véspera do conselho)
- `cenarios.md` §2 (RF11 da API e da tela, RF15, "vira o ano", "sem ano letivo"), §3 (linha 1), §5 (Governança)
- `.claude/rules/10` (item 6), `50` (itens 5, 8, 11), `70` (itens 5 e 6)
- Código: `apps/api/src/governanca/governanca.service.ts:75`; `packages/shared/src/governanca/governanca.ts`;
  `apps/web/src/areas/coordenacao/governanca/Agentes.tsx`, `textos-da-governanca.ts` (`EFEITO_DA_SUSPENSAO`); `docs/interface.md`, a
  aba Agentes; `docs/roteiro-da-demonstracao.md`, passo 6, e `e2e/roteiro-da-demonstracao.spec.ts:681`
- Da 2.0: a Governança já lê pela porta (`vigentes()`), com o campo `suspensao` só da coordenação; falta o campo novo e a tela.
  Os Agentes moram em `e2e/agentes.spec.ts` (o `cenarios.md` §5 dizia `governanca.spec.ts`)

## Subtarefas

- [x] 5.1 — `suspensaoPelaTurmma` no contrato estrito e no `contracts.test.ts`; o serviço monta a partir de `vigentes()`; as
  respostas do `POST` suspender e retomar da coordenação também a trazem (sem ela, a tela troca a função e o selo some)
- [x] 5.2 — A aba Agentes: o selo da Turmma em texto, sem botão; com as duas, as duas; "Funcionando" e "Suspender" pelas regras da §9;
  retomar a da coordenação com a da Turmma vigente não anuncia "voltou a funcionar" (`Agentes.tsx:85`);
  o motivo pelo `NOME_DO_MOTIVO_DA_TURMMA`, nunca a chave
- [x] 5.3 — `EFEITO_DA_SUSPENSAO.adaptacao` (RF15); `falhaDoResumo` (`textos-da-governanca.ts:211`) deixa de mandar "retome a função em
  Agentes" quando a suspensão é da Turmma, que a coordenação não retoma
- [x] 5.4 — `docs/interface.md`, a aba Agentes; o roteiro, passo 6, conferido contra `e2e/roteiro-da-demonstracao.spec.ts` (a confirmação
  da adaptação mostra o texto novo)
- [x] 5.5 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `packages/shared/src/governanca/governanca.ts` | alterado |
| `packages/shared/src/governanca/governanca.test.ts` | alterado |
| `apps/api/src/governanca/governanca.service.ts` | alterado |
| `apps/api/src/governanca/governanca.int.test.ts` | alterado |
| `apps/api/test/contracts.test.ts` | alterado |
| `apps/api/test/virada-do-ano.int.test.ts` | alterado |
| `apps/web/src/areas/coordenacao/governanca/Agentes.tsx` | alterado |
| `apps/web/src/areas/coordenacao/governanca/Agentes.test.tsx` | alterado |
| `apps/web/src/areas/coordenacao/governanca/textos-da-governanca.ts` | alterado |
| `apps/web/src/areas/coordenacao/governanca/textos-da-governanca.test.ts` | alterado |
| `e2e/agentes.spec.ts` | alterado |
| `e2e/support/governanca.ts` | alterado |
| `e2e/roteiro-da-demonstracao.spec.ts` | alterado |
| `docs/interface.md` | alterado |
| `docs/roteiro-da-demonstracao.md` | alterado |
| `packages/shared/src/operacao/motivos-da-turmma.ts` | novo (os motivos saem de `funcoes.ts`, para a Governança os ler sem ciclo) |
| `packages/shared/src/operacao/funcoes.ts` | alterado (reexporta os motivos) |
| `packages/shared/src/index.ts` | alterado (exporta o esquema novo) |
| `apps/web/src/areas/coordenacao/painel/Painel.tsx` e `Painel.test.tsx` | alterados (o aviso conta por `suspensa`; pedido do Orquestrador, da 2.0) |
| `tasks/prd-agentes/techspec.md`, `cenarios.md` | alterados ("Ao implementar a 5.0") |
| `TODO.md` | alterado (a linha do `Painel.tsx` da 2.0 fecha) |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| API, só a da coordenação | integração | `suspensaoPelaTurmma: []` |  | `apps/api/src/governanca/governanca.int.test.ts` › só a da coordenação: `suspensaoPelaTurmma` é vazio |
| API, só a da Turmma na escola | integração | um item, `emTodas: false` | com data e motivo | `apps/api/src/governanca/governanca.int.test.ts` › só a da Turmma na escola: um item, `emTodas: false`, com a data e o motivo… |
| API, só a em todas | integração | um item, `emTodas: true` |  | `apps/api/src/governanca/governanca.int.test.ts` › só a em todas as escolas: um item, `emTodas: true`, e as duas escolas a leem |
| API, as duas da Turmma | integração | dois itens |  | `apps/api/src/governanca/governanca.int.test.ts` › as duas da Turmma (em todas e na escola): dois itens, na ordem em que foram feitas |
| o apelido na Governança | integração | não sai | busca no JSON inteiro | `apps/api/src/governanca/governanca.int.test.ts` › o apelido do operador não sai: a busca no JSON inteiro não o encontra, nem o nome do campo |
| suspender e retomar da coordenação | integração | respostas trazem o campo | Turmma vigente: sem campo, selo some | `apps/api/src/governanca/governanca.int.test.ts` › suspender e retomar pela coordenação, com a da Turmma vigente: as respostas trazem a da Turmma, e a retomada deixa a função suspensa |
| contrato da Governança | `contracts.test.ts` | estrito, sem `suspensaPor` |  | `apps/api/test/contracts.test.ts` › agentes 5.1: a Governança traz a suspensão da Turmma sem o apelido de quem a fez…; `packages/shared/src/governanca/governanca.test.ts` › a suspensão da Turmma que a escola lê (três casos) |
| "Funcionando", quatro combinações | unidade de tela | só sem nenhuma | só a da Turmma | `apps/web/src/areas/coordenacao/governanca/Agentes.test.tsx` › "Funcionando" só sem nenhuma suspensão: $caso (`it.each` das quatro) |
| "Suspender", quatro combinações | unidade de tela | só sem a da coordenação | só a da Turmma: aparece | `apps/web/src/areas/coordenacao/governanca/Agentes.test.tsx` › "Suspender" só sem a da coordenação, e "Retomar" só com ela: $caso (`it.each` das quatro) |
| o selo da Turmma | unidade de tela | data, motivo, "A Turmma retoma e avisa a escola" | sem botão; sem a chave | `apps/web/src/areas/coordenacao/governanca/Agentes.test.tsx` › o selo da Turmma diz a data, o motivo pelo nome e que a Turmma retoma e avisa a escola, sem botão e sem a chave do motivo |
| coordenação e Turmma juntas | unidade de tela | as duas aparecem |  | `apps/web/src/areas/coordenacao/governanca/Agentes.test.tsx` › a coordenação e a Turmma juntas…; e › as duas da Turmma, em todas as escolas e só nesta… |
| coordenação retoma, Turmma vigente | unidade de tela | sem "voltou a funcionar"; foco no Suspender |  | `apps/web/src/areas/coordenacao/governanca/Agentes.test.tsx` › a coordenação retoma a dela com a da Turmma vigente: não anuncia "voltou a funcionar"… |
| resumo do Analista, `FUNCAO_SUSPENSA` | unidade | não promete retomar em Agentes |  | `apps/web/src/areas/coordenacao/governanca/textos-da-governanca.test.ts` › a função suspensa aponta Agentes sem prometer o que a coordenação não faz… |
| `EFEITO_DA_SUSPENSAO.adaptacao` (RF15) | unidade | só se rejeita; adaptar é da escola | o texto de hoje reprova | `apps/web/src/areas/coordenacao/governanca/textos-da-governanca.test.ts` › a adaptação diz que a versão que espera o professor só se rejeita e que a obrigação de adaptar continua sendo da escola (RF15) |
| suspensa pela Turmma, o ano vira | integração | segue; a Governança mostra | escola e em todas | `apps/api/test/virada-do-ano.int.test.ts` › suspensa na escola e em todas, o ano vira: as duas seguem vigentes… |
| escola sem ano em curso | integração | a Governança mostra |  | `apps/api/test/virada-do-ano.int.test.ts` › a escola sem ano letivo em curso: a Governança lê a suspensão da Turmma… |
| Turmma suspende só em B | integração | a Governança de A não mostra | mesma função | `apps/api/src/governanca/governanca.int.test.ts` › a Turmma suspende só em B: a Governança de A não a mostra, na mesma função |
| a Turmma retoma | integração | o selo some e a função volta a funcionar | só a leitura da escola, sem a Operação | `apps/api/src/governanca/governanca.int.test.ts` › a Turmma retoma: o selo some e a função volta a funcionar na Governança da escola |
| o selo | e2e `chromebook` e `celular` | data, motivo, texto, sem botão | Suspender presente | `e2e/agentes.spec.ts` › a função que outra pessoa já suspendeu: a tela mostra o estado de agora… (a parte da Turmma) |
| 1366 × 768 e 360 px | e2e | `paginaNaoRola`; nada rola de lado | duas suspensões, várias funções | `e2e/agentes.spec.ts` › o seletor pelas setas, os alvos de 44 px no celular, nada rola de lado e a página não rola… |
| estados da tela | unidade de tela | selo só com a leitura |  | `apps/web/src/areas/coordenacao/governanca/Agentes.test.tsx` › o selo da Turmma só nasce da leitura: carregando e com erro não há selo… |
| coordenação de B na aba da de A | e2e | não vê o selo |  | `e2e/agentes.spec.ts` › recomeço: a coordenação de B entra na aba da de A… |
| roteiro, passo 6 | e2e e `grep` | verde; texto novo procurado |  | `e2e/roteiro-da-demonstracao.spec.ts` › do painel da operação à governança… (o passo da Adaptação); `grep` do texto novo em `docs/roteiro-da-demonstracao.md` |
| não se aplicam | — | mesma entrada, resposta atrasada, diálogo; concorrência; log |  | não se aplicam: sem entrada repetida, sem resposta atrasada nova (a da retomada com outra IA na tela já tem caso), sem diálogo novo, sem concorrência nova e sem log novo |

## Como testar

- API: `apps/api/src/governanca/governanca.int.test.ts › os três agentes e as sete funções, com a autonomia do catálogo e sem
  suspensão` (o `toEqual` do corpo) e `› a suspensão é da escola de quem suspende: a coordenação de B não vê nem retoma…`.
- Tela: `Agentes.test.tsx › a função suspensa diz desde quando e o motivo, e só oferece retomar; a que funciona só oferece suspender`;
  as quatro combinações num `it.each`.
- Virada: `apps/api/test/virada-do-ano.int.test.ts`.
- e2e: `e2e/agentes.spec.ts › a função que outra pessoa já suspendeu: a tela mostra o estado de agora…` e `› o seletor pelas setas,
  os alvos de 44 px no celular, nada rola de lado e a página não rola…`; a suspensão da Turmma entra por um ajudante novo em
  `e2e/support/governanca.ts`, ao lado de `suspenderFuncaoPorOutraPessoa`.
- Comando: `node tools/ci/e2e.ts --manter-ambiente e2e/agentes.spec.ts`.
- Telas: `coordenacao`, `/coordenacao/agentes` (`apps/web/src/paths.ts:265`), clique na IA dona da função (`?ia=`), com a adaptação suspensa pela Turmma e pelas
  duas; mockup só de referência.

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

1. **Mutação de cada cláusula:** a seção "Mutações". O que o `--faltando` lista (os termos `origem === 'turmma'` e `funcao === funcao.chave`, a linha do `return` com o ternário, o `Funcionando` e o seu termo, o anúncio da retomada, o ternário do selo, o `if` do resumo, o `.max(2)` do esquema) tem bloco; sem condição e que decide o que a tela diz também (o nome do motivo, a frase "A Turmma retoma e avisa a escola.", o `emTodas` e o motivo do serviço, o campo no `return`, o texto do efeito da adaptação, o filtro do Painel, o `strictObject`, o enum do motivo, o `suspensaEm` e o `emTodas` do esquema).
2. **O texto novo já aparece na tela?** `grep -rln` em `e2e/` por "Suspensa pela Turmma", "A Turmma retoma e avisa" e "obrigação de adaptar": só `e2e/agentes.spec.ts` e `e2e/roteiro-da-demonstracao.spec.ts`, que esta tarefa altera e roda isolados. Os specs de jornada (`casca.spec.ts`, `escola-montada.spec.ts`, `aluno-fluxo.spec.ts`, `roteiro-da-demonstracao.spec.ts`) não passam pela estrutura que mudou (um selo a mais no cartão), e o roteiro roda no portão.
3. **O que distingue:** a função vizinha sem a suspensão (a do mesmo agente e a de outro), a escola B sem a de A, as duas origens na mesma função, as duas da Turmma (em todas e na escola, com datas diferentes), e a ordem da resposta.
4. **Checagem anterior que responde antes?** A coordenação de A lê pela própria sessão, sem rota com `requireAnoEmCurso`: a Governança funciona sem ano em curso, e o caso da virada confere que não há ano em curso antes de ler. As linhas da Turmma entram por SQL com o apelido fora do formato da escola, e a resposta é lida pelo esquema estrito do servidor.
5. **A asserção olha o resultado?** O apelido: busca no JSON inteiro da resposta e no corpo da página do e2e. Negativas na tela (`queryByText('Funcionando')`, `voltou a funcionar`) vêm depois de a leitura ter terminado (`findByRole` do cartão) e com o controle positivo na mesma cena; a retomada espera o foco no "Suspender" antes de negar.
6. **Guarda nova:** nenhuma (a 7.0 tem a guarda dos textos).
7. **Comentário que afirma o que o código não faz:** o docblock do serviço e o do esquema dizem "até duas, na ordem em que foram feitas": é a ordem da porta (`porFuncaoEData`), provada no caso das duas da Turmma. `grep` pelo texto antigo ("continua podendo ser aprovada", "retome a função em Agentes", "A da Turmma ganha campo próprio na 5.0") em `apps/web/src`, `docs/` e `packages/`: só o `mvp-rapido.md` item 14 fala da pendente, e a 6.0 já o corrigiu.
8. **Divergência:** nenhuma; as decisões novas entraram na `techspec.md` e no `cenarios.md`, e `grep` do campo pelo código da Tech Spec acha cada uma.
9. **Peça que já existe:** a porta `vigentes()` (que já devolve `emTodas` e o motivo), `NOME_DO_MOTIVO_DA_TURMMA`, `StatusBadge`, `formatDateTime` e o anúncio e o foco da retomada da própria `Agentes.tsx`. Nada copiado; a lista dos motivos mudou de arquivo para a Governança a ler sem ciclo.
10. **Operação concorrente:** não se aplica (só leitura e o `POST` da coordenação, que já tinha a corrida provada na 2.0); a resposta que chega com outra IA na tela e o clique duplo já têm casos em `Agentes.test.tsx` e `e2e/agentes.spec.ts`. O e2e não depende de relógio nem de "hoje".
11. **Isolamento e a coluna "Caso":** a Turmma suspende só em B, e a Governança de A não a mostra (`governanca.int.test.ts`); no e2e, a coordenação de B na aba da de A não vê o selo. Tirar `escola_id = <contexto> or escola_id is null` da porta já é bloco da 2.0. Cada linha da tabela de testes tem o caso na coluna "Caso" (preenchida abaixo).
12. **Guardiões marcados:** o `achados/indice.md` pede, da 2.0, o `contracts.test.ts` que rejeita `suspensa_por` e o apelido (feito) e o aviso do Painel por `suspensa` (feito). `conformidade-reviewer` (regra 70, itens 5 e 6): a escola lê "Turmma", sem apelido, e a coordenação não retoma a da Turmma; `tenancy-guardian`: a leitura é a da porta, sem tabela nova no `GovernancaService`; `frontend-reviewer`: quatro estados, 44 px, 1366 × 768 e 360 px.
13. **Medida:** nenhum número da spec depende de medida; a altura da página é medida pelo `paginaNaoRola` com a página mais cheia (três selos da Turmma e a da coordenação).

## Fora do escopo desta tarefa

Os textos que dizem quem suspendeu fora da Governança e a guarda (7.0). A aba Funções da Operação (12.0).

## Divergências resolvidas nesta tarefa

Nenhuma. O que a Tech Spec não dizia está em `techspec.md` §5, "Ao implementar a 5.0" (o campo, o arquivo dos motivos, o selo, o anúncio da retomada, o resumo do Analista, o Painel e os e2e só na escola), e uma linha em `cenarios.md` §2.

## Mutações

--faltando: 10 linhas (10 blocos, 10 motivos) antes dos blocos; os blocos abaixo cobrem cada uma e as cláusulas que o `--faltando` não vê.

```mutacao
arquivo: packages/shared/src/governanca/governanca.ts
teste: packages/shared/src/governanca/governanca.test.ts › traz desde quando, o motivo da lista da Turmma e se vale em todas
falha: lida([daTurmma, daTurmma, daTurmma])
-export const funcaoDaGovernancaSchema = funcaoDoTimeSchema.extend({ suspensao: suspensaoVigenteSchema.nullable(), suspensaoPelaTurmma: z.array(suspensaoPelaTurmmaNaGovernancaSchema).max(2) }).strict()
+export const funcaoDaGovernancaSchema = funcaoDoTimeSchema.extend({ suspensao: suspensaoVigenteSchema.nullable(), suspensaoPelaTurmma: z.array(suspensaoPelaTurmmaNaGovernancaSchema) }).strict()
```

```mutacao
arquivo: packages/shared/src/governanca/governanca.ts
teste: packages/shared/src/governanca/governanca.test.ts › traz desde quando, o motivo da lista da Turmma e se vale em todas
falha: lida([])
-export const funcaoDaGovernancaSchema = funcaoDoTimeSchema.extend({ suspensao: suspensaoVigenteSchema.nullable(), suspensaoPelaTurmma: z.array(suspensaoPelaTurmmaNaGovernancaSchema).max(2) }).strict()
+export const funcaoDaGovernancaSchema = funcaoDoTimeSchema.extend({ suspensao: suspensaoVigenteSchema.nullable(), }).strict()
```

```mutacao
arquivo: packages/shared/src/governanca/governanca.ts
teste: packages/shared/src/governanca/governanca.test.ts › não leva o apelido do operador nem outro campo
falha: lida([{ ...daTurmma, ...campo }])
-export const suspensaoPelaTurmmaNaGovernancaSchema = z.strictObject({ suspensaEm: z.iso.datetime(), motivo: z.enum(MOTIVOS_DA_TURMMA), emTodas: z.boolean() })
+export const suspensaoPelaTurmmaNaGovernancaSchema = z.object({ suspensaEm: z.iso.datetime(), motivo: z.enum(MOTIVOS_DA_TURMMA), emTodas: z.boolean() })
```

```mutacao
arquivo: packages/shared/src/governanca/governanca.ts
teste: packages/shared/src/governanca/governanca.test.ts › não leva o apelido do operador nem outro campo
falha: lida([{ suspensaEm: AGORA, motivo: 'incidente' }])
-export const suspensaoPelaTurmmaNaGovernancaSchema = z.strictObject({ suspensaEm: z.iso.datetime(), motivo: z.enum(MOTIVOS_DA_TURMMA), emTodas: z.boolean() })
+export const suspensaoPelaTurmmaNaGovernancaSchema = z.strictObject({ suspensaEm: z.iso.datetime(), motivo: z.enum(MOTIVOS_DA_TURMMA), emTodas: z.boolean().optional() })
```

```mutacao
arquivo: packages/shared/src/governanca/governanca.ts
teste: packages/shared/src/governanca/governanca.test.ts › não leva o apelido do operador nem outro campo
falha: lida([{ motivo: 'incidente', emTodas: false }])
-export const suspensaoPelaTurmmaNaGovernancaSchema = z.strictObject({ suspensaEm: z.iso.datetime(), motivo: z.enum(MOTIVOS_DA_TURMMA), emTodas: z.boolean() })
+export const suspensaoPelaTurmmaNaGovernancaSchema = z.strictObject({ suspensaEm: z.iso.datetime().optional(), motivo: z.enum(MOTIVOS_DA_TURMMA), emTodas: z.boolean() })
```

```mutacao
arquivo: packages/shared/src/governanca/governanca.ts
teste: packages/shared/src/governanca/governanca.test.ts › o motivo é a chave da lista da Turmma
falha: lida([{ ...daTurmma, motivo }])
-export const suspensaoPelaTurmmaNaGovernancaSchema = z.strictObject({ suspensaEm: z.iso.datetime(), motivo: z.enum(MOTIVOS_DA_TURMMA), emTodas: z.boolean() })
+export const suspensaoPelaTurmmaNaGovernancaSchema = z.strictObject({ suspensaEm: z.iso.datetime(), motivo: z.string(), emTodas: z.boolean() })
```

```mutacao
arquivo: apps/api/src/governanca/governanca.service.ts
teste: apps/api/src/governanca/governanca.int.test.ts › só a da coordenação
-vigente.origem === 'turmma' && vigente.funcao === funcao.chave ? [{ suspensaEm: vigente.suspensaEm.toISOString(), motivo: vigente.motivo, emTodas: vigente.emTodas }] : [],
+vigente.funcao === funcao.chave ? [{ suspensaEm: vigente.suspensaEm.toISOString(), motivo: vigente.motivo, emTodas: vigente.emTodas }] : [],
```

```mutacao
arquivo: apps/api/src/governanca/governanca.service.ts
teste: apps/api/src/governanca/governanca.int.test.ts › só a da Turmma na escola: um item
falha: funcaoDe(a, 'sinais_para_o_professor')
-vigente.origem === 'turmma' && vigente.funcao === funcao.chave ? [{ suspensaEm: vigente.suspensaEm.toISOString(), motivo: vigente.motivo, emTodas: vigente.emTodas }] : [],
+vigente.origem === 'turmma' ? [{ suspensaEm: vigente.suspensaEm.toISOString(), motivo: vigente.motivo, emTodas: vigente.emTodas }] : [],
```

```mutacao
arquivo: apps/api/src/governanca/governanca.service.ts
teste: apps/api/src/governanca/governanca.int.test.ts › só a da Turmma na escola: um item
-vigente.origem === 'turmma' && vigente.funcao === funcao.chave ? [{ suspensaEm: vigente.suspensaEm.toISOString(), motivo: vigente.motivo, emTodas: vigente.emTodas }] : [],
+vigente.origem === 'turmma' && vigente.funcao === funcao.chave ? [{ suspensaEm: vigente.suspensaEm.toISOString(), motivo: 'incidente', emTodas: vigente.emTodas }] : [],
```

```mutacao
arquivo: apps/api/src/governanca/governanca.service.ts
teste: apps/api/src/governanca/governanca.int.test.ts › só a em todas as escolas: um item
-vigente.origem === 'turmma' && vigente.funcao === funcao.chave ? [{ suspensaEm: vigente.suspensaEm.toISOString(), motivo: vigente.motivo, emTodas: vigente.emTodas }] : [],
+vigente.origem === 'turmma' && vigente.funcao === funcao.chave ? [{ suspensaEm: vigente.suspensaEm.toISOString(), motivo: vigente.motivo, emTodas: false }] : [],
```

```mutacao
arquivo: apps/api/src/governanca/governanca.service.ts
teste: apps/api/src/governanca/governanca.int.test.ts › só a da Turmma na escola: um item
-return { ...funcao, suspensao: suspensao === undefined ? null : { suspensaEm: suspensao.suspensaEm.toISOString(), motivo: suspensao.motivo }, suspensaoPelaTurmma: daTurmma }
+return { ...funcao, suspensao: suspensao === undefined ? null : { suspensaEm: suspensao.suspensaEm.toISOString(), motivo: suspensao.motivo }, suspensaoPelaTurmma: [] }
```

```mutacao
arquivo: apps/api/src/governanca/governanca.service.ts
teste: apps/api/src/governanca/governanca.int.test.ts › suspender e retomar pela coordenação, com a da Turmma vigente
-return { ...funcao, suspensao: suspensao === undefined ? null : { suspensaEm: suspensao.suspensaEm.toISOString(), motivo: suspensao.motivo }, suspensaoPelaTurmma: daTurmma }
+return { ...funcao, suspensao: null, suspensaoPelaTurmma: daTurmma }
```

```mutacao
arquivo: apps/web/src/areas/coordenacao/governanca/Agentes.tsx
teste: apps/web/src/areas/coordenacao/governanca/Agentes.test.tsx › "Funcionando" só sem nenhuma suspensão
falha: queryByText('Funcionando') !== null
-funcao.suspensaoPelaTurmma.length === 0 && <StatusBadge familia="ok">Funcionando</StatusBadge>
+<StatusBadge familia="ok">Funcionando</StatusBadge>
```

```mutacao
arquivo: apps/web/src/areas/coordenacao/governanca/Agentes.tsx
teste: apps/web/src/areas/coordenacao/governanca/Agentes.test.tsx › "Funcionando" só sem nenhuma suspensão
-funcao.suspensaoPelaTurmma.length === 0 && <StatusBadge familia="ok">Funcionando</StatusBadge>
+funcao.suspensaoPelaTurmma.length === 0 && null
```

```mutacao
arquivo: apps/web/src/areas/coordenacao/governanca/Agentes.tsx
teste: apps/web/src/areas/coordenacao/governanca/Agentes.test.tsx › a coordenação retoma a dela com a da Turmma vigente
falha: queryByText(/voltou a funcionar/)
-nova.suspensaoPelaTurmma.length === 0
+true
```

```mutacao
arquivo: apps/web/src/areas/coordenacao/governanca/Agentes.tsx
teste: apps/web/src/areas/coordenacao/governanca/Agentes.test.tsx › retomar anuncia, e o foco vai ao botão
-? `A função "${nova.nome}" voltou a funcionar nesta escola.`
+? `A função "${nova.nome}" voltou.`
```

```mutacao
arquivo: apps/web/src/areas/coordenacao/governanca/Agentes.tsx
teste: apps/web/src/areas/coordenacao/governanca/Agentes.test.tsx › as duas da Turmma, em todas as escolas e só nesta
-<StatusBadge familia="pendente">{`Suspensa pela Turmma ${suspensaoDaTurmma.emTodas ? 'em todas as escolas' : 'nesta escola'} desde ${formatDateTime(suspensaoDaTurmma.suspensaEm)}`}</StatusBadge>
+<StatusBadge familia="pendente">{`Suspensa pela Turmma ${'nesta escola'} desde ${formatDateTime(suspensaoDaTurmma.suspensaEm)}`}</StatusBadge>
```

```mutacao
arquivo: apps/web/src/areas/coordenacao/governanca/Agentes.tsx
teste: apps/web/src/areas/coordenacao/governanca/Agentes.test.tsx › o selo da Turmma diz a data, o motivo pelo nome
falha: toContain('Motivo: A Turmma está revendo a avaliação de impacto da função.
-<p className="text-sm break-words text-apoio">{`Motivo: ${NOME_DO_MOTIVO_DA_TURMMA[suspensaoDaTurmma.motivo]}. ${A_TURMMA_RETOMA_E_AVISA}`}</p>
+<p className="text-sm break-words text-apoio">{`Motivo: ${suspensaoDaTurmma.motivo}. ${A_TURMMA_RETOMA_E_AVISA}`}</p>
```

```mutacao
arquivo: apps/web/src/areas/coordenacao/governanca/textos-da-governanca.ts
teste: apps/web/src/areas/coordenacao/governanca/textos-da-governanca.test.ts › a função suspensa aponta Agentes sem prometer o que a coordenação não faz
falha: not.toMatch(/retome|retomar a função/i)
-if (aparencia === 'suspensa') return { repetivel: false, texto: `A função "Resumo e alerta" está suspensa nesta escola, e por isso não dá para gerar um resumo novo agora. Em Agentes, a escola vê se a suspensão é dela, que pode retomá-la, ou da Turmma. ${A_TURMMA_RETOMA_E_AVISA}` }
+if (aparencia === 'suspensa') return { repetivel: false, texto: 'A função "Resumo e alerta" está suspensa nesta escola. Para gerar um resumo novo, retome a função em Agentes.' }
```

```mutacao
arquivo: apps/web/src/areas/coordenacao/governanca/textos-da-governanca.ts
teste: apps/web/src/areas/coordenacao/governanca/textos-da-governanca.test.ts › a adaptação diz que a versão que espera o professor só se rejeita
-adaptacao: `O professor deixa de conseguir pedir versão adaptada nova. ${EFEITO_DA_SUSPENSAO_NA_ADAPTACAO}`,
+adaptacao: `O professor deixa de conseguir pedir versão adaptada nova. ${EFEITO_COMUM_DA_SUSPENSAO}`,
```

```mutacao
arquivo: apps/web/src/areas/coordenacao/governanca/textos-da-governanca.ts
teste: apps/web/src/areas/coordenacao/governanca/Agentes.test.tsx › o selo da Turmma diz a data, o motivo pelo nome
-export const A_TURMMA_RETOMA_E_AVISA = 'A Turmma retoma e avisa a escola.'
+export const A_TURMMA_RETOMA_E_AVISA = 'A Turmma retoma.'
```

```mutacao
arquivo: apps/web/src/areas/coordenacao/painel/Painel.tsx
teste: apps/web/src/areas/coordenacao/painel/Painel.test.tsx › a função suspensa só pela Turmma também vira o aviso
-const suspensas = funcoes.data.agentes.flatMap((agente) => agente.funcoes).filter((funcao) => funcao.suspensa)
+const suspensas = funcoes.data.agentes.flatMap((agente) => agente.funcoes).filter((funcao) => funcao.suspensao !== null)
```


## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| conformidade-reviewer (1ª) | A frase "A Turmma retoma e avisa a escola." promete um aviso que nenhum código nem procedimento manda: `docs/runbook.md:1704` diz que a retomada pela Operação "não manda aviso". Saídas: passo humano no runbook, ou trocar a frase | Não é desta tarefa: a frase vem do Objetivo da 5.0 e da `techspec.md` §5 (c) e (d), e o runbook é da 14.0. Destino: tarefa 14.0, subtarefa 14.4 (`docs/agentes.md` e runbook de incidente), com o passo "avisar a coordenação de cada escola na retomada" ou a troca da frase, a decidir lá. O Orquestrador leva o conflito (spec diz "avisa", runbook diz "não manda aviso") ao Arquiteto |
| conformidade-reviewer (1ª) | Gerar `packages/shared/dist` antes de os revisores rodarem os testes do `apps/web` | Do ambiente do revisor, não do código; o portão da tarefa constrói o shared. Sem destino de código |
| frontend-reviewer (1ª) | A função suspensa só pela Turmma continua mostrando "Suspender esta função"; considerar linha de apoio no diálogo | Recusada: é o Objetivo da 5.0 ("'Suspender' só sem a da coordenação") e a `techspec.md` §9; mudar o diálogo muda texto e comportamento. Destino: a validação com a coordenação real |
| frontend-reviewer (1ª), revisor-geral (1ª) | `falhaDoResumo` (`textos-da-governanca.ts`, `FUNCAO_SUSPENSA`) longo e com "Turmma" repetida | Destino: 7.0, subtarefa 7.1 (os textos de tela das suspensões). Aplicar aqui caducaria os sete revisores por um texto que a 7.0 reescreve e guarda |
| revisor-geral (1ª) | O aviso do Painel conta a da Turmma, mas a frase "Ela recusa pedido novo até ser retomada." não diz quem retoma | Destino: 7.0, 7.1 |
| frontend-reviewer (1ª) | Selo da Turmma e da coordenação na mesma família `pendente`; só o texto as distingue | Para a retro; funciona e é texto |
| frontend-reviewer (1ª) | "Em todas as escolas" e as duas juntas não têm foto | Destino: o Validador, que fotografa cada requisito com tela no fim da spec |
| privacy-guardian (1ª) | Manter visível o aviso de que `suspenderFuncaoPelaTurmma` não serve à auditoria | Já está: o docblock do ajudante diz "sem auditoria, e por isso não serve a teste da auditoria" |
| privacy-guardian (1ª) | `docs/lgpd.md:113` citar `suspensaoPelaTurmma` e `emTodas` pelo nome | Recusada: a linha já diz que a Governança mostra só a data e o motivo; o nome do campo é só para busca, e a tarefa não toca `docs/lgpd.md` |
| test-engineer (1ª) | Nenhum teste confere o `grep` do texto novo em `docs/roteiro-da-demonstracao.md` | Recusada: o `e2e/roteiro-da-demonstracao.spec.ts` já prova o texto na tela (linha 90 da tabela de testes); o `grep` é conferência do documento |
| test-engineer (1ª) | Os dois casos de `virada-do-ano.int.test.ts` quase se repetem; juntá-los | Recusada: as linhas 83 e 84 da tabela de testes citam um caso cada, e o segundo prova a escola sem ano em curso |
| revisor-geral (2ª) | O comentário novo de `apps/api/src/governanca/governanca.int.test.ts:408` diz "três respostas diferentes", mas com a "em todas" inserida primeiro, a ordem de inserção e "em todas primeiro" dão a mesma resposta: são duas. O caso continua separando a ordem por data | `TODO.md`: uma linha, "corrigir o comentário de `governanca.int.test.ts` (as duas da Turmma): são duas respostas diferentes, não três"; o próximo que alterar o arquivo a fecha. Aplicar agora caducaria o `revisor-geral` de novo por um comentário |
| revisor-geral (2ª) | O comentário do `.max(2)` cita o índice da migration 0079 pelo nome, e nenhum teste o confere | Recusada: o nome é a pista para quem for afrouxar o índice, e o índice está em `packages/core/src/db/schema/suspensao-pela-turmma.ts`; guarda para um nome em comentário não paga o custo |
| test-engineer (2ª) | O caso "a Turmma retoma" retoma por `update` no banco, não pelo serviço da Operação; um teste pela retomada real fecharia o ciclo | Destino: 12.0 (aba Funções da Operação, que suspende e retoma pela tela) e o Validador, que confere o RF11 de ponta a ponta. A retomada da Operação já é provada na 4.0 |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-17 06:40:00 | 2026-12-17 06:40:32 | `tenancy-guardian` | 1 | APROVADO | a212771505ba24589 |
| 2026-12-17 06:40:06 | 2026-12-17 06:40:37 | `frontend-reviewer` | 1 | APROVADO | a592687869e8477ab |
| 2026-12-17 06:40:16 | 2026-12-17 06:40:44 | `privacy-guardian` | 1 | APROVADO | a4795ad881941a118 |
| 2026-12-17 06:40:12 | 2026-12-17 06:40:51 | `revisor-geral` | 1 | APROVADO | afe5ef964dbfc0403 |
| 2026-12-17 06:40:19 | 2026-12-17 06:41:10 | `infra-guardian` | 1 | APROVADO | a5ee3fd14dba181c9 |
| 2026-12-17 06:39:54 | 2026-12-17 06:42:13 | `conformidade-reviewer` | 1 | APROVADO | a4e446c6341828f69 |
| 2026-12-17 06:40:09 | 2026-12-17 06:42:26 | `test-engineer` | 1 | APROVADO | a5429056a179f567d |
| 2026-12-17 06:59:36 | 2026-12-17 07:00:12 | `revisor-geral` | 2 | APROVADO | aab6140bd2f2f1fdf |
| 2026-12-17 06:59:22 | 2026-12-17 07:00:27 | `test-engineer` | 2 | APROVADO | a776476890e1451da |
