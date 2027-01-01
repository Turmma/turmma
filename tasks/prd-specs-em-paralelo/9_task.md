# Tarefa 9.0 — A esteira calcula as fatias do e2e e o prazo do exame de segredo

**Funcionalidade:** specs-em-paralelo · **Depende de:** nenhuma
**Subagentes obrigatórios:** `privacy-guardian`, `infra-guardian`
**Porte:** pequeno

## Objetivo

Acrescentar caso de e2e, ou commit, não pede mais mudar número à mão no `ci.yml`.

## Contexto necessário

- `techspec.md` §7c ("A esteira", `medir`), §12 (matriz); `prd.md` RF13, RF14
- `.claude/rules/80-infra-e-carga.md`
- `tools/ci/prazo-do-e2e.ts`; `esteira.ts` (`FATIAS_DO_E2E`, `prefixoDoJobDeE2e`, `ultimaComE2eVerde`); `tools/ci/esteira.test.ts`, que confere o YAML
- O job `verificar` precisa do `medir`; o histórico inteiro já vem no `checkout` dele
- Divide o `package.json` com a 5.0 e a 6.0: não corre ao lado delas
- `.claude/rules/40-testes.md`. Cada id da tabela de testes está no `cenarios.md`, parte B ou C, com a mutação que o derruba

## Subtarefas

- [ ] 9.1 — **Primeiro**, a premissa da §12: `fromJSON` da saída de outro job na matriz, na esteira da branch. Se falhar, a lista volta ao YAML, e o `medir` a confere
- [ ] 9.2 — `medir.ts` e o script `ci:medir`: casos, fatias e minutos; histórico raso reprova
- [ ] 9.3 — `ci.yml`: o job `medir`, a matriz, `strategy.job-total` e o `timeout-minutes`
- [ ] 9.4 — `esteira.ts`: o total lido do nome dos jobs, e não da lista fixa; execução sem e2e não é verde
- [ ] 9.5 — `docs/runbook.md`, "Esteira vermelha no e2e": o cálculo no lugar da lista de onde mudar
- [ ] 9.6 — Testes

## Arquivos previstos

|Arquivo|Novo ou alterado|
|---|---|
|`tools/ci/medir.ts`|novo|
|`tools/ci/medir.test.ts`|novo|
|`tools/ci/esteira.test.ts`|alterado|
|`tools/processo/esteira.ts`|alterado|
|`tools/processo/esteira.test.ts`|alterado|
|`.github/workflows/ci.yml`|alterado|
|`package.json`|alterado|
|`docs/runbook.md`|alterado|

## Testes que provam a regra

|Cenário|Tipo|O que prova|O que distingue|Caso|
|---|---|---|---|---|
|RF13.1|unidade|2.660 dão 14; 2.661 dão 15; zero reprova|nenhuma fatia passa de 197||
|RF13.2|unidade|a matriz vem do `medir`; nenhum número fixo|`/14` no nome e no `--shard`||
|RF13.3|unidade|censo com 15; a que falta; sem e2e não é verde|três casos||
|RF14.4|unidade|2.623 dão 16; 4.000 dão 17; raso reprova|commits de todas as refs||
|só leitura|unidade|o job novo só lê, sem segredo, e só chama `npm ci` e `ci:medir`|os casos de hoje do YAML, com o job na lista||
|Parte E|unidade|`medir.ts` no runbook, em `medir.test.ts`|o comando existe||

## Como testar

- **YAML:** `tools/ci/esteira.test.ts › o e2e roda em fatias que não se cancelam…` e `› o teto do e2e cobre a suíte que existe…` (`casosDoE2e`, que já conta os casos); mudam a origem do total e a lista de jobs
- **Censo:** `tools/processo/esteira.test.ts › fatia sem artefato sai 2 e diz qual…` e `› o job de e2e pulado ou cancelado não vale pela fatia…`
- **Contagem de commits:** repositório temporário com duas refs, como o `repositorio` de `conferir-entregas.test.ts`
- **Rodar:** `npx vitest run --project unidade tools/ci/medir.test.ts`
- **Armadilha:** `every` de lista vazia é verdadeiro
- **Prova na esteira:** o número da execução vai no documento, antes da Mesa

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

## Fora do escopo desta tarefa

As fatias de unidade, integração e infra (fora de escopo no PRD). O caso lento (10.0). O `tools/ci/prazo-do-e2e.ts`, com o texto do aviso (8.0).

## Divergências resolvidas nesta tarefa

Por quem implementa.

## Mutações

Por quem implementa.

## Recomendações sem aplicar

Por quem implementa.
