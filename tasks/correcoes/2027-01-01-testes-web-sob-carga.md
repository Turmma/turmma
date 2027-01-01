# Correção — dois testes da web caem com a máquina carregada

**Origem:** teste intermitente (DIVERGÊNCIA de portão da tarefa 10.0 de `specs-em-paralelo`, carga ~20)
**Subagentes obrigatórios:** `revisor-geral`, `test-engineer`, `frontend-reviewer`, `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`, `infra-guardian`
<!-- Os três primeiros vieram no PEDIDO; os quatro guardiões, o caminho pede (`apps/`, `portao-local.ts revisores`). -->
<!-- Quem dita os guardiões é o Orquestrador, no pedido, e a Mesa confere a linha contra os arquivos alterados:
     quem corrige não escolhe quem o audita. test-engineer é obrigatório em toda correção, marcado ou não. `revisor-geral`, quando a correção passa
     do limite do passo 5: marque-o aqui. -->

## Sintoma
`AlunosDaTurma.test.tsx:112` e `leitor.test.ts:75`, `:168` e `:177` caem com a máquina carregada (~20) e passam isolados.

## Fora desta correção
Arquivos da tarefa em curso, que ficam na árvore e não entram na revisão nem no commit desta correção:

- `.claude/rules/40-testes.md`
- `tasks/prd-specs-em-paralelo/10_task.md`
- `tasks/prd-specs-em-paralelo/achados/indice.md`
- `tasks/prd-specs-em-paralelo/achados/10_task.md`
- `tasks/prd-specs-em-paralelo/cenarios.md`
- `tasks/prd-specs-em-paralelo/techspec.md`
- `tools/ci/duracao-do-e2e.test.ts`
- `tools/ci/duracao-do-e2e.ts`
- `tools/processo/portao-local.test.ts`
- `tools/processo/portao-local.ts`
- `tools/processo/revisoes.test.ts`
- `tools/processo/duracao-dos-casos.int.test.ts`
- `tools/testes/duracao-dos-casos.test.ts`
- `tools/testes/duracao-dos-casos.ts`
- `vitest.config.ts`

## Causa
São dois prazos padrão que contam o tempo de parede, e não um defeito do que os casos provam:

1. **Prazo de 5 s do caso** (`leitor.test.ts`, linhas 75, 168 e 177; `AlunosDaTurma.test.tsx:112`). Os três do leitor
   geram fotos e as leem, conta pura de CPU (1,2 s, 2,2 s e 1,7 s com a máquina livre). O primeiro caso do
   `AlunosDaTurma` paga sozinho o aquecimento do `jsdom` e da árvore de acessibilidade.
2. **Espera de 1 s do `findBy` e do `waitFor`**, o padrão da `testing-library`: com a CPU disputada, a tela passa de 1 s
   para mostrar o que o caso espera, e o caso desiste antes.

Os casos vêm da prova-no-papel (14.0 e 19.0) e das telas do professor (12.0). A espera de 1 s vale desde o primeiro
teste de componente da web.

## O mesmo padrão no repositório
A duração de todos os casos de `apps/web` foi medida (315 arquivos, 5315 casos). Os `conjunto-*` e o `folhas-reais` do
leitor, o `chunk-names`, o `EditorDeDiscursivas` e o `ImportarPlanilha` já declaram prazo próprio. Os demais com caso
acima de 0,7 s rodaram sozinhos a 15% de um núcleo, um trabalhador: `ProvaEmFoco`, `ResumoDoMaterial`, `Turmas`,
`Material`, `Conversa`, `Funcoes`, `MesesDeIa`, `ConvidarAlunos`, `Uso`, `Escolas`, `Semana`, `espelho-da-fila`,
`DialogoDoOrcamento`, `ContaDaEscola` e `Atividades`.

Caiu um: `Turmas.test.tsx:597`, pela espera de 1 s. Como a espera é de todo teste de tela, a correção dela vai nos dois
ajudantes (`setupScreen` e `setupOperacaoScreen`), e não arquivo por arquivo. Os três arquivos com `findBy` ou o
`waitFor` da `testing-library` fora dos dois ajudantes são `CascaPublica`, `CascaPublica.sem-cenario` e `Superficies`:
nenhum tem caso acima de 0,7 s, e não mudam.

O `vi.waitFor` do Vitest é outra espera, que o `configure` não alcança: **segue em 1 s**. Usam-na, em `apps/web/src/`:
`api/alunos-da-turma`, `api/meus-dados`, `api/pedidos`, `areas/aluno/discursiva/resposta-discursiva`,
`areas/coordenacao/governanca/api/governanca`, `areas/coordenacao/privacidade/api/privacidade`,
`areas/professor/prova-no-papel/leitor/leitor-folha.worker` e `components/ui/Superficies`, fora dos ajudantes, e
`components/CascaEmFoco` e `areas/professor/atividades/ContestacoesDaQuestao`, que chamam `setupScreen`.
Os dez e o `AlunosDaTurma`, sozinhos a 15% de um núcleo, passam todos: ficam como estão.

## Teste que reproduz
Os arquivos sozinhos, sob cota de CPU:
`systemd-run --user --scope -q -p CPUQuota=<cota> npx vitest run --project unidade <arquivo> --maxWorkers=1`.

| Arquivo | Cota | Antes | Depois |
|---|---|---|---|
| `leitor.test.ts` | 15% | linhas 75, 168 e 177: `Test timed out in 5000ms` | 18 de 18 |
| `AlunosDaTurma.test.tsx` | 8% | primeiro caso: `Unable to find role="region"` | 51 de 51 |
| `AlunosDaTurma.test.tsx` | 5% | o mesmo, e o segundo caso em `Test timed out in 5000ms` | 51 de 51 |
| `Turmas.test.tsx` | 15% | linha 597: `Unable to find an element` | 27 de 27 |

A espera de 1 s tem ainda o vermelho determinístico: `render-screen.test.tsx` e `render-operacao-screen.test.tsx`
(novos), em que o texto aparece depois de 1,5 s por um relógio. Sem a correção, os dois falham aos 1000 ms.

**Estabilidade:** `AlunosDaTurma`, `leitor`, `Turmas` e os dois novos, juntos, dez vezes seguidas: 98 de 98 em todas.

## Correção
Só arquivos de teste e os ajudantes de teste. Nenhuma asserção saiu nem afrouxou, e uma entrou.

- **`render-screen.tsx` e `render-operacao-screen.tsx`:** a espera do `findBy` e do `waitFor` sobe de 1 s para 4 s
  (`SCREEN_WAIT_TIMEOUT_MS`). Fica abaixo dos 5 s do caso, para a falha de verdade ainda dizer o que faltou na tela. Os
  dois casos que esperam a espera **estourar** (`sino-por-area` e `Ferramentas`) já passam o próprio `timeout: 300`.
- **`leitor.test.ts`:** prazo do caso em 60 s (`vi.setConfig`), o das correções de carga anteriores.
- **`AlunosDaTurma.test.tsx`:** prazo do caso em 60 s e, com ele, a espera pela tela em 30 s. Saíram os cinco `10_000` de
  caso e as cinco esperas próprias de 4 s e 5 s, que venciam essa folga. O caso do 404 da turma ganhou a contagem de
  chamadas: com a espera de 30 s ele passaria com o 404 repetido.

O prazo padrão de 5 s da unidade não muda: caso lento de verdade continua aparecendo nos outros arquivos.

## Mutações
A espera dos dois ajudantes tem bloco. O prazo de 60 s dos dois arquivos não tem: sem ele o vermelho depende da carga, e
a prova é a tabela de "Teste que reproduz".

--faltando: 72 linhas (3 blocos, 0 motivos)

As 72 linhas que o `--faltando` lista são de `tools/`, da tarefa 10.0 em curso ("Fora desta correção"). Nenhuma é desta.

```mutacao
arquivo: apps/web/src/__fixtures__/render-screen.tsx
teste: apps/web/src/__fixtures__/render-screen.test.tsx › aguenta o que demora mais que o padrão de 1 s da testing-library
 export function setupScreen(): void {
-  configure({ asyncUtilTimeout: SCREEN_WAIT_TIMEOUT_MS })
```

```mutacao
arquivo: apps/web/src/operacao/__fixtures__/render-operacao-screen.tsx
teste: apps/web/src/operacao/__fixtures__/render-operacao-screen.test.tsx › aguenta o que demora mais que o padrão de 1 s da testing-library
 export function setupOperacaoScreen(): void {
-  configure({ asyncUtilTimeout: SCREEN_WAIT_TIMEOUT_MS })
```

A contagem de chamadas do caso do 404 (`AlunosDaTurma`), que a espera maior deixou de provar sozinha:

```mutacao
arquivo: apps/web/src/api/query-client.ts
teste: apps/web/src/areas/professor/turmas/AlunosDaTurma.test.tsx › a turma que a API deixou de achar tira a página
falha: toHaveLength(1)
-  return erro.codigo === ErrorCode.INDISPONIVEL_TENTE_DE_NOVO || erro.codigo === ErrorCode.TEMPO_ESGOTADO || erro.codigo === ErrorCode.ERRO_INTERNO
+  return erro.codigo === ErrorCode.INDISPONIVEL_TENTE_DE_NOVO || erro.codigo === ErrorCode.TEMPO_ESGOTADO || erro.codigo === ErrorCode.ERRO_INTERNO || erro.codigo === ErrorCode.NAO_ENCONTRADO
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| test-engineer (1ª) | `client.test.ts:232-239`: incluir `shouldRetry(0, new ApiError(ErrorCode.NAO_ENCONTRADO))` igual a `false`; hoje o 404 só é provado de forma indireta, pelas telas | `TODO.md` (uma linha): `apps/web/src/api/client.test.ts` não é arquivo desta correção |
| revisor-geral (2ª), test-engineer (2ª) | Documento, seção "Correção", primeiro item: a frase de que os 4 s deixam a falha dizer o que faltou na tela vai sem a ressalva; alinhar ao comentário de `render-screen.tsx` | Recusada: a ressalva está no comentário do código, que é o que lê quem escreve teste; nenhum dos dois reprovou, e a ordem de recomendações deste documento já foi usada |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2027-01-01 14:26:51 | 2027-01-01 14:26:59 | `privacy-guardian` | 1 | APROVADO | a066127af2dacc18a |
| 2027-01-01 14:26:49 | 2027-01-01 14:27:16 | `tenancy-guardian` | 1 | APROVADO | a523947b24c17b6e1 |
| 2027-01-01 14:26:54 | 2027-01-01 14:27:24 | `conformidade-reviewer` | 1 | APROVADO | a4a61178452f3656e |
| 2027-01-01 14:26:56 | 2027-01-01 14:27:27 | `infra-guardian` | 1 | APROVADO | aa3d1ac8b257f7929 |
| 2027-01-01 14:26:46 | 2027-01-01 14:27:47 | `frontend-reviewer` | 1 | APROVADO | a0b14c913417934e4 |
| 2027-01-01 14:26:41 | 2027-01-01 14:29:35 | `revisor-geral` | 1 | APROVADO | a49daa3716c8334c1 |
| 2027-01-01 14:26:44 | 2027-01-01 14:40:00 | `test-engineer` | 1 | APROVADO | a78914dd2641be1d2 |
| 2027-01-01 15:02:04 | 2027-01-01 15:02:23 | `revisor-geral` | 2 | APROVADO | a19aaa8ef6fe0d416 |
| 2027-01-01 15:02:07 | 2027-01-01 15:02:39 | `test-engineer` | 2 | APROVADO | a1878ebcc47bb0ad6 |
