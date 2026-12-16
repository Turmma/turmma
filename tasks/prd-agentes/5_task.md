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

- [ ] 5.1 — `suspensaoPelaTurmma` no contrato estrito e no `contracts.test.ts`; o serviço monta a partir de `vigentes()`; as
  respostas do `POST` suspender e retomar da coordenação também a trazem (sem ela, a tela troca a função e o selo some)
- [ ] 5.2 — A aba Agentes: o selo da Turmma em texto, sem botão; com as duas, as duas; "Funcionando" e "Suspender" pelas regras da §9;
  retomar a da coordenação com a da Turmma vigente não anuncia "voltou a funcionar" (`Agentes.tsx:85`);
  o motivo pelo `NOME_DO_MOTIVO_DA_TURMMA`, nunca a chave
- [ ] 5.3 — `EFEITO_DA_SUSPENSAO.adaptacao` (RF15); `falhaDoResumo` (`textos-da-governanca.ts:211`) deixa de mandar "retome a função em
  Agentes" quando a suspensão é da Turmma, que a coordenação não retoma
- [ ] 5.4 — `docs/interface.md`, a aba Agentes; o roteiro, passo 6, conferido contra `e2e/roteiro-da-demonstracao.spec.ts` (a confirmação
  da adaptação mostra o texto novo)
- [ ] 5.5 — Testes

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

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| API, só a da coordenação | integração | `suspensaoPelaTurmma: []` | | |
| API, só a da Turmma na escola | integração | um item, `emTodas: false` | com data e motivo | |
| API, só a em todas | integração | um item, `emTodas: true` | | |
| API, as duas da Turmma | integração | dois itens | | |
| o apelido na Governança | integração | não sai | busca no JSON inteiro | |
| suspender e retomar da coordenação | integração | respostas trazem o campo | Turmma vigente: sem campo, selo some | |
| contrato da Governança | `contracts.test.ts` | estrito, sem `suspensaPor` | | |
| "Funcionando", quatro combinações | unidade de tela | só sem nenhuma | só a da Turmma | |
| "Suspender", quatro combinações | unidade de tela | só sem a da coordenação | só a da Turmma: aparece | |
| o selo da Turmma | unidade de tela | data, motivo, "A Turmma retoma e avisa a escola" | sem botão; sem a chave | |
| coordenação e Turmma juntas | unidade de tela | as duas aparecem | | |
| coordenação retoma, Turmma vigente | unidade de tela | sem "voltou a funcionar"; foco no Suspender | | |
| resumo do Analista, `FUNCAO_SUSPENSA` | unidade | não promete retomar em Agentes | | |
| `EFEITO_DA_SUSPENSAO.adaptacao` (RF15) | unidade | só se rejeita; adaptar é da escola | o texto de hoje reprova | |
| suspensa pela Turmma, o ano vira | integração | segue; a Governança mostra | escola e em todas | |
| escola sem ano em curso | integração | a Governança mostra | | |
| Turmma suspende só em B | integração | a Governança de A não mostra | mesma função | |
| o selo | e2e `chromebook` e `celular` | data, motivo, texto, sem botão | Suspender presente | |
| 1366 × 768 e 360 px | e2e | `paginaNaoRola`; nada rola de lado | duas suspensões, várias funções | |
| estados da tela | unidade de tela | selo só com a leitura | | |
| coordenação de B na aba da de A | e2e | não vê o selo | | |
| roteiro, passo 6 | e2e e `grep` | verde; texto novo procurado | | |
| não se aplicam | — | mesma entrada, resposta atrasada, diálogo; concorrência; log | | |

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

## Fora do escopo desta tarefa

Os textos que dizem quem suspendeu fora da Governança e a guarda (7.0). A aba Funções da Operação (12.0).

## Divergências resolvidas nesta tarefa

Por quem implementa.

## Mutações

Por quem implementa.

## Recomendações sem aplicar

Por quem implementa.
