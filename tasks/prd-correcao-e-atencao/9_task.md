# Tarefa 9.0 — A explicação escrita pela IA não fica ao lado de um gabarito corrigido

**Funcionalidade:** correcao-e-atencao · **Depende de:** 4.0
**Subagentes obrigatórios:** `tenancy-guardian`, `conformidade-reviewer`, `pedagogia-reviewer`, `frontend-reviewer`, `llm-integrator`
**Porte:** grande

## Objetivo

Onde o gabarito lido difere do artefato, o aluno, o PDF e a visualização do artefato não mostram a explicação escrita para
o gabarito anterior; a visualização mostra o efetivo; a adaptação pedida depois nasce com o efetivo e é conferida contra ele.

## Contexto necessário

- `techspec.md` §4 (`explicacao` opcional, `gabaritoCorrigidoEm`), §5.7, §7b
- `prd.md` RF2; regra 70, itens 3 e 6
- `apps/api/src/atividade/minha-atividade/minha-atividade.service.ts:397` (a explicação ao aluno)
- `apps/api/src/artefato/pdf-do-artefato.ts`, `apps/api/src/artefato/artefato.service.ts` (`ArtefatoResponse`)
- `apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.tsx` (marca a alternativa certa)
- `apps/api/src/artefato/conferencia.ts:58` (`exigirAdaptacaoFiel`) e `apps/api/src/artefato/adaptacao.command.ts:37`
- `apps/web/src/areas/aluno/Atividade.tsx:369-371` (a explicação e a citação; a citação fica, D6)
- 4.0: `gabaritoEfetivo`, `gabaritoDoLote`

## Subtarefas

- [ ] 9.1 — `meu-diagnostico`: na questão em que o gabarito do lote difere do artefato, sem `explicacao` e com
  `gabaritoCorrigidoEm`; com o recorrigido pendente, nada muda
- [ ] 9.2 — `ArtefatoResponse` com o efetivo e as correções; o PDF omite a explicação da questão corrigida
- [ ] 9.3 — `ConteudoDoArtefato`: o efetivo marcado, o anterior riscado, a explicação marcada "escrita para o gabarito anterior"
- [ ] 9.4 — A adaptação manda ao modelo o conteúdo com o efetivo; `exigirAdaptacaoFiel` compara com o efetivo
- [ ] 9.5 — A tela do aluno sem `explicacao` não quebra; `grep -rn '\.gabarito\b\|explicacao' apps packages`, cada
  ocorrência conferida no documento
- [ ] 9.6 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/api/src/atividade/minha-atividade/minha-atividade.service.ts` | alterado |
| `apps/api/src/artefato/artefato.service.ts`, `apps/api/src/artefato/artefato.repository.ts`, `apps/api/src/artefato/pdf-do-artefato.ts` | alterado |
| `apps/api/src/artefato/conferencia.ts`, `apps/api/src/artefato/adaptacao.command.ts` | alterado |
| `apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.tsx`, `apps/web/src/areas/aluno/Atividade.tsx` | alterado |
| `apps/api/src/artefato/pdf-do-artefato.test.ts`, `apps/api/src/artefato/conferencia.test.ts`, `apps/api/src/artefato/artefato.int.test.ts` | alterado |
| `apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.test.tsx`, `apps/web/src/areas/aluno/Atividade.test.tsx` | alterado |
| `apps/api/src/atividade/correcao/explicacao.int.test.ts` | novo |

## Testes que provam a regra

`cenarios.md` §1 RF2 ("A explicação…", "A adaptação pedida…", "O contrato do `meu-diagnostico`…").

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| reaprovado | integração | sem `explicacao`, com `gabaritoCorrigidoEm`, na questão corrigida; nas outras, com | também na versão adaptada | |
| recorrigido pendente | integração | a explicação e nenhum `gabaritoCorrigidoEm` | o efetivo já difere | |
| `GET /v1/artefatos/:id` | integração | o efetivo e as correções | o artefato ainda em B | |
| o PDF | unidade | sem a explicação da corrigida | outra questão com explicação | |
| `ConteudoDoArtefato` | unidade (componente) | o efetivo marcado, o anterior riscado, a marca na explicação | outra questão sem correção, sem marca | |
| a adaptação | unidade | o modelo recebe o efetivo; a conferência recusa o gabarito antigo | o adaptador falso devolve o antigo | |
| a tela do aluno | unidade (componente) | sem `explicacao`, a frase do gabarito corrigido e a citação | a citação presente | |
| isolamento do artefato | integração | `GET /v1/artefatos/:id` da B, `NAO_ENCONTRADO`; as correções da B fora do de A | o artefato da B com correção | |

## Como testar

- `correcao.int.test.ts › nada chega ao aluno sem aprovação › depois de aprovado, o diagnóstico existe…` (`EXPLICACAO_DE_TESTE`)
- `apps/api/src/artefato/pdf-do-artefato.test.ts`, `conferencia.test.ts`, `artefato.int.test.ts`
- Por SQL, sem a 5.0: `corrigirGabaritoNoBanco` (4.0), o anterior `substituida` e o novo `aprovada` com `gabarito` C
- `npx vitest run apps/api/src/artefato/conferencia.test.ts`
- Telas: `professora`, o artefato (`ConteudoDoArtefato`); `aluno`, o resultado da atividade (`Atividade.tsx`)

## Autoconferência

As treze perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas por escrito no plano antes de codar.

## Fora do escopo desta tarefa

A `situacao` (8.0); "Contestar" (12.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec (`techspec.md` §, id do `cenarios.md`, documento da seção 11) |
|---|---|---|

## Mutações

Preenchida por quem implementa.

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
