# Tarefa 2.0 — A atividade gera até três discursivas com rubrica e a página do material

**Funcionalidade:** assistente-e-papel-na-discursiva · **Depende de:** 1.0
**Subagentes obrigatórios:** `conformidade-reviewer`, `privacy-guardian`, `llm-integrator`, `pedagogia-reviewer`
**Porte:** grande

## Objetivo

A ferramenta Atividade recebe `discursivas` (0 a 3) e grava, além das objetivas, discursivas com rubrica de até 4 × 4 e a página de um trecho entregue, conferidas como a Tech Spec §8 manda; a edição, a adaptação e o PDF mantêm a `citacao`.

## Contexto necessário

- `techspec.md` §3 (o esquema do modelo), §5.1, §7b (a conferência de nota passa a rodar na rubrica da atividade), §8 (o peso, a conferência da saída)
- `prd.md` RF1, §7
- `cenarios.md` §1 RF1 (todas), §4 (a sentinela, só a atividade)
- `.claude/rules/30` (prompt versionado, saída conferida), `40`, `70` (item 2a)
- Código: `packages/core/src/ia/tasks/gerar-atividade-objetiva.ts` (teto 6.000, `levaTextoDeAluno: false`); `packages/core/src/ia/prompts/gerar-atividade-objetiva.ts`; `apps/api/src/artefato/ferramentas.command.ts` e `conferencia.ts` (`anularHabilidadesForaDaSecao`); `apps/api/src/artefato/adaptacao.command.ts`, `pdf-do-artefato.ts`; `packages/core/src/ia/tasks/propor-ferramenta.ts` (`atribuiNotaOuConceito`)
- Da 1.0: o contrato de escrita já aceita `citacao`, e `discursivasDoRecorte` (`apps/api/src/artefato/artefato.service.ts`) recusa **qualquer** uma com `ENTRADA_INVALIDA`. No `PUT`, troque a recusa pela conferência "igual a uma já gravada no artefato"; no `POST a-mao`, a recusa fica. O caso está em `discursiva-a-mao.int.test.ts` ("a `citacao` no corpo…")

## Subtarefas

- [ ] 2.1 — A tarefa recebe `discursivas`, e o prompt (versão nova) pede as discursivas com rubrica e página
- [ ] 2.2 — A conferência da saída: a contagem (a mais é inválida), o esquema estreito da rubrica, nomes, a lista fechada de juízo (constante nomeada), `atribuiNotaOuConceito` nos níveis, página dos trechos, limite, cópia de trecho longo
- [ ] 2.3 — O comando confere citação e habilidade das discursivas como das objetivas
- [ ] 2.4 — `PUT /v1/artefatos/:id/discursivas` só mantém a `citacao` igual a uma do artefato; a adaptação e o PDF a copiam
- [ ] 2.5 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `packages/core/src/ia/tasks/gerar-atividade-objetiva.ts` | alterado |
| `packages/core/src/ia/prompts/gerar-atividade-objetiva.ts` | alterado |
| `packages/core/src/ia/prompts/prompts-caracterizados.test.ts` | alterado |
| `packages/core/src/ia/tasks/conteudo.test.ts` | alterado |
| `packages/core/src/ia/tasks/tarefas.test.ts` | alterado |
| `apps/api/src/artefato/ferramentas.command.ts` | alterado |
| `apps/api/src/artefato/conferencia.ts` | alterado |
| `apps/api/src/artefato/conferencia.test.ts` | alterado |
| `apps/api/src/artefato/artefato.service.ts` | alterado |
| `apps/api/src/artefato/adaptacao.command.ts` | alterado |
| `apps/api/src/artefato/pdf-do-artefato.ts` | alterado |
| `apps/api/src/artefato/pdf-do-artefato.test.ts` | alterado |
| `apps/api/src/artefato/artefato.int.test.ts` | alterado |
| `apps/api/src/artefato/discursiva-a-mao.int.test.ts` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| §1 RF1 "`quantidade: 3, discursivas: 2`" | integração | as cinco gravadas, com página, habilidade ou null e rubrica | contagens diferentes nas duas listas | |
| §1 RF1 "página fora dos trechos" | integração | `IA_SAIDA_INVALIDA`, nada gravado | a objetiva certa e a discursiva errada no mesmo lote | |
| §1 RF1 "habilidade fora da seção" | integração | `habilidade: null` e `ia.habilidade_anulada` só com ids | o enunciado não aparece no log | |
| §1 RF1 "rubrica 5 × 4 ou descrição de 241" | unidade e integração | o esquema do modelo é mais estreito; o `PUT` grava a mesma | a mesma rubrica nos dois caminhos | |
| §1 RF1 limite, cópia, nível vazio ou repetido, "esforço", "120 pontos" | unidade, uma linha cada | a conferência roda na atividade | o resto da saída é válido | |
| §1 RF1 "Mais discursivas que as pedidas" | unidade | a contagem das discursivas | sem `discursivas` e 1 devolvida; 1 pedida e 2 devolvidas | |
| §1 RF1 teto 6.000 e saída truncada | unidade | o teto não sobe; JSON parcial não vale | o JSON cortado no meio de uma discursiva | |
| saída fora do esquema | unidade | o texto que não é JSON e a discursiva sem rubrica são `IA_SAIDA_INVALIDA`, contados | não somem da conta | |
| §1 RF1 "Editar a discursiva gerada" | integração, `discursiva-a-mao.int.test.ts` | o `PUT` mantém a `citacao` igual | a diferente de todas é `ENTRADA_INVALIDA` | |
| §1 RF1 "A versão adaptada e o PDF" | integração | as duas cópias levam a `citacao` | a página afirmada, não só o campo | |
| §1 "Borda", a geração | integração | `conversa_e_ferramentas` suspensa: `FUNCAO_SUSPENSA`, sem execução | o pedido com `discursivas: 2` | |

Sem concorrência nova: o clique duplo da geração já está em `artefato.int.test.ts:823`.

## Como testar

- Geração com o falso: `apps/api/src/artefato/artefato.int.test.ts` (a geração da atividade com a citação entregue); troque o falso para devolver as discursivas.
- Edição da `citacao`: `apps/api/src/artefato/discursiva-a-mao.int.test.ts`.
- Saída truncada e tetos: `packages/core/src/ia/tasks/tarefas.test.ts`.
- Comando: `npx vitest run packages/core/src/ia/tasks/` e `npx vitest run --project integracao apps/api/src/artefato/`.
- Armadilha: a busca do texto no log usa valor que não cabe num UUID.

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

## Fora do escopo desta tarefa

A rubrica do cartão (3.0 e 4.0). A tela (9.0). As amostras no Ollama (14.0).

## Divergências resolvidas nesta tarefa

Por quem implementa.

## Mutações

Por quem implementa.

## Recomendações sem aplicar

Por quem implementa.
