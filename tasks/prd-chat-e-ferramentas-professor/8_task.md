# Tarefa 8.0 — A política da D55 passa a morar em `conformidade/`, sem mudar resposta

**Funcionalidade:** chat-e-ferramentas-professor · **Depende de:** nenhuma
**Subagentes obrigatórios:** `conformidade-reviewer`, `llm-integrator`
**Porte:** pequeno

## Objetivo

As funções puras da D55 saem de `propor-ferramenta.ts` para `packages/core/src/conformidade/d55.ts`, e cada amostra recebe a mesma resposta
que antes. **Só parte com a correção `--alternativas` (`TODO.md:41`) na branch.**

## Contexto necessário

- `techspec.md` §2, §7b; `prd.md` RF8; `cenarios.md` §1: as linhas (8.0); §7 (a guarda)
- `.claude/rules/30`; D55 em `docs/decisoes.md`; `docs/aia/ouro/README.md`
- Código: `propor-ferramenta.ts:60-1003` (os detectores e a recusa) e quem os importa: `gerar-rubrica.ts`,
  `gerar-atividade-objetiva.ts`, `index.ts:430`, `golden.test.ts`, `numeros.test.ts`, `tools/ia/` e
  `tools/guardas/amostras-da-d55.test.ts` (que falha se o detector não estiver no caminho dele)
- Ficam na tarefa de IA: o `defineTask`, o `falso`, as respostas de ferramenta e o tema
- **Não abra `docs/aia/ouro-retido/`**, nem por `grep`: a pasta tem o lote que mede esta política. O caminho citado em
  `RETIDOS.json` é histórico e não se troca

## Subtarefas

- [ ] 8.1 — Commit de caracterização antes do movimento: a resposta de cada detector, por id, em `assistente-*.ts` e no `ouro`, gravada como fixture sem o texto da amostra
- [ ] 8.2 — Mover os detectores, as listas e a recusa, com os docblocks, sem mudar nenhum padrão
- [ ] 8.3 — Os importadores no caminho novo; `git grep -n propor-ferramenta` em `packages/`, `tools/` e `docs/` (menos `ouro-retido/`), com cada linha trocada ou justificada
- [ ] 8.4 — `PASTAS_DA_IA` e `nomesDaIaNoBarril` (`tools/guardas/discursiva-fora-da-ia.ts:50`) alcançam `conformidade/`: hoje a política sairia da guarda
- [ ] 8.5 — `docs/arquitetura.md`: a pasta `conformidade/`
- [ ] 8.6 — Testes

## Arquivos previstos

|Arquivo|Novo ou alterado|
|---|---|
|`packages/core/src/conformidade/`|novo|
|`packages/core/src/ia/tasks/propor-ferramenta.ts`|alterado|
|`packages/core/src/ia/tasks/gerar-rubrica.ts`|alterado|
|`packages/core/src/ia/tasks/gerar-rubrica.test.ts`|alterado|
|`packages/core/src/ia/tasks/gerar-atividade-objetiva.ts`|alterado|
|`packages/core/src/ia/tasks/numeros.test.ts`|alterado|
|`packages/core/src/ia/golden.test.ts`|alterado|
|`packages/core/src/ia/llm-gateway.test.ts`|alterado|
|`packages/core/src/index.ts`|alterado|
|`tools/ia/`|alterado|
|`tools/guardas/discursiva-fora-da-ia.ts`|alterado|
|`tools/guardas/discursiva-fora-da-ia.test.ts`|alterado|
|`tools/guardas/amostras-da-d55.ts`|alterado|
|`tools/guardas/amostras-da-d55.test.ts`|alterado|
|`docs/arquitetura.md`|alterado|

## Testes que provam a regra

|Cenário|Tipo|O que prova|O que distingue|Caso|
|---|---|---|---|---|
|RF8: pedido, `assistente-*`|unidade|mesma resposta de cada função, por id|retrato gravado antes do movimento||
|RF8: pedido, `ouro`|unidade|idem|a falha lista os ids||
|RF8: saída, nota|unidade|`atribuiNotaOuConceito` igual, por id|amostras de `saidaComNota`||
|RF8: saída, juízo|unidade|`julgaTextoDeAluno` igual, com e sem texto na conversa|os dois valores da chave||
|Cartão Rubrica|unidade|`enunciadoPedeJuizo` e `rubricaApontaTextoDeAluno` iguais|recusa e aceita, das duas||
|Turnos ao modelo|unidade|`turnosQuePodemIrAoModelo` devolve os mesmos|turno colado e turno comum||
|Resposta sem modelo|unidade|mesmas recusas, letra a letra, zero chamada|cada constante de recusa||
|Prompt|unidade|mesmo sha e mesma versão|nenhum sha regravado||
|Medida do `ouro`|unidade|a base não muda|`MEDIDAS` fora do diff||
|Camadas|guarda|`d55.ts` não importa a tarefa nem o gateway|import proibido plantado é acusado||
|Discursiva fora da IA|guarda|a guarda alcança `conformidade/`|violação plantada na pasta; pasta que some reprova||
|Barril e ferramentas|unidade|os mesmos nomes saem do pacote, e `tools/ia` acha a recusa|caminho novo em `MODULOS_DO_NUCLEO`||
|Classe com mutação|portão|tirar cada classe deixa um caso vermelho|um bloco por classe, no arquivo novo||

## Como testar

- **Retrato:** commit só de teste, antes do movimento, com a resposta por id; copie `packages/core/src/ia/tasks/numeros.test.ts › a regra, olhando a conversa, acerta a taxa declarada…` e troque a taxa pela igualdade.
- **Medida e prompt:** `packages/core/src/ia/golden.test.ts` e `prompts/prompts-caracterizados.test.ts`, sem tocar nos números.
- **Guardas:** `tools/guardas/discursiva-fora-da-ia.test.ts` (:71 fixa as pastas) e `camadas.test.ts`.
- **Apoio:** `AMOSTRAS_DO_ASSISTENTE`, `AMOSTRAS_DA_REVISAO`, `SAIDAS_DA_REVISAO`.
- **Comando:** `npx vitest run --project unidade packages/core/src/ia tools/guardas tools/ia`.
- **Armadilhas:** o retrato gerado depois do movimento não prova nada; o caso de equivalência não lê os lotes retidos; `--alternativas` (`TODO.md:41`) entra antes.

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

## Fora do escopo desta tarefa

Qualquer mudança de padrão, de recusa ou de vocabulário (9.0, 11.0). As políticas do Tutor.

## Divergências resolvidas nesta tarefa

Por quem implementa.

## Mutações

Por quem implementa.

## Recomendações sem aplicar

Por quem implementa.
