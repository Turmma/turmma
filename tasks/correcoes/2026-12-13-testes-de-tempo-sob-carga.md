# Correção — três testes de unidade caem com a máquina carregada

**Origem:** teste intermitente (DIVERGÊNCIA de portão da correção `2026-12-13-exposicao-do-lote-retido`, carga ~20)
**Subagentes obrigatórios:** `test-engineer`, `revisor-geral`, `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`, `infra-guardian`
<!-- Quem dita os guardiões é o Orquestrador, no pedido, e a Mesa confere a linha contra os arquivos alterados:
     quem corrige não escolhe quem o audita. test-engineer é obrigatório em toda correção, marcado ou não. `revisor-geral`, quando a correção passa
     do limite do passo 5: marque-o aqui. -->

## Sintoma
`pdf-do-artefato.test.ts`, `EditorDeDiscursivas.test.tsx` e `RespostaDiscursiva.test.tsx` caem com a máquina carregada e
passam com ela livre.

Reprodução: os arquivos rodados sozinhos sob cota de CPU, sem mexer nos outros processos:
`systemd-run --user --scope -q -p CPUQuota=15% npx vitest run --project unidade <arquivo> --maxWorkers=1`. Antes da correção:

| Arquivo | Caso | Falha |
|---|---|---|
| `pdf-do-artefato` | o pior caso aceito | `expected 3297.8 to be less than 2000` |
| `EditorDeDiscursivas` | a rubrica de 5 critérios com 6 níveis | `Test timed out in 5000ms` (2 s com a máquina livre, 3,5 s com carga 21) |
| `RespostaDiscursiva` | colar não mostra aviso nem chama nada além do `PUT` do texto | 2 `PUT` onde o caso espera 1 |

Com a carga real da máquina (21), a mesma corrida derrubou ainda `"Enviar a atividade" grava o texto na hora`, do
`RespostaDiscursiva`: um `PUT` onde o caso espera nenhum.

Na busca do mesmo padrão (abaixo) caíram mais dois, a 15%, por `Test timed out in 5000ms`: `ImportarPlanilha` ("marcar
todos" marca só o teto) e `synthetic.test.ts` do worker (nunca passa de `threadsMaximo`).

## Fora desta correção
- `docs/aia/ouro-retido/README.md`
- `docs/aia/ouro-retido/RETIDOS.json`
- `tasks/correcoes/2026-12-13-exposicao-do-lote-retido.md`

## Causa
São três, e só uma é o prazo do teste:

1. **Relógio de parede** (`pdf-do-artefato`): os limites de 2 s no total e de 100 ms sem ceder eram medidos com
   `performance.now`, que soma à geração a espera por um núcleo.
2. **Prazo de 5 s** (`EditorDeDiscursivas`): o caso da rubrica faz mais de cem interações num formulário grande.
3. **Gravador que sobra de um caso** (`RespostaDiscursiva`): a fila e o gravador vivem no módulo, um por atividade, e a
   desmontagem não os para. O caso que deixa texto por salvar (a falha passageira, o tempo esgotado) fica com o recuo
   armado, que reenvia dentro de um caso seguinte, pela rede falsa dele, quando a máquina lenta dá tempo de o relógio
   vencer. No produto isso é o certo (a resposta não se perde); no teste, é um caso escrevendo no outro.

## O mesmo padrão no repositório
Conferido, nas mesmas cotas, com um trabalhador:

- **A 40%** (cota que já derrubava o `EditorDeDiscursivas`): todos os outros `*.test.tsx` de `apps/`, mais
  `synthetic.test.ts`, `job-publisher.test.ts` e `openai-compat-adapter.test.ts` (os de teto por relógio). 148 arquivos,
  2685 casos, nenhuma falha.
- **A 15%**, os de caso mais lento e os que abrem fila ou gravador: `sino-por-area`, `espelho-da-fila` (os dois), `Gallery`,
  `synthetic`, `cadernos-em-pdf`, `Atividade`, `Atividades`, `ProvaEmFoco`, `ImportarPlanilha` (os dois),
  `ResumoDoMaterial`, `Contestar` e `ResultadoDaDiscursiva`; e, à parte, `discursivas-em-pdf` (que já não afirma tempo de
  parede). Caíram dois, que entram nesta correção; depois dela, passam a 15%.

Os tetos por relógio do `synthetic.test.ts` (< 2 s e < 3 s, contra tarefas de 60 s de CPU) passaram a 15% e não mudam.

## Teste que reproduz
Os três da tabela acima, sob a cota. O do gravador tem ainda o vermelho determinístico: numa cópia temporária do arquivo,
com 12 s de espera no caso "colar", sem a parada dos gravadores o caso recebe **15 chamadas** onde espera 1; com ela, os
16 casos passam.

## Correção
Só arquivos de teste. Nenhuma asserção saiu nem afrouxou, e nenhum limite mudou (2 s, 100 ms, 1 `PUT`, nenhum `PUT`).

- **`pdf-do-artefato.test.ts`:** os dois casos com limite de tempo medem o **tempo de CPU da thread**
  (`process.threadCpuUsage`, Node 22.19 ou mais novo); no pior caso, o `performance.now` que a geração usa para o maior
  trecho anda no mesmo relógio. O que essa medida não vê é a espera síncrona sem CPU, que trava o request do mesmo jeito
  (I/O síncrono lento, `execSync` ou `Atomics.wait`): o código da geração não chama nenhuma, e se ganhar uma o teste não a
  pega.
- **`RespostaDiscursiva.test.tsx`:** depois de cada caso, a fila e o gravador das atividades que ele abriu são parados.
- **Prazo do caso em 60 s** (`vi.setConfig`), o mesmo da integração, nos três arquivos do pedido, no `ImportarPlanilha` e
  no `synthetic.test.ts`.

O `findBy` e o `waitFor` seguem com o teto de 1 s da `testing-library`: já esperam por estado, e não caíram em nenhuma
corrida, nem a 10% de CPU.

## Estabilidade
Os três arquivos do pedido passam a **10%** de um núcleo (93 casos), e `ImportarPlanilha` e `synthetic` a 15%. Os cinco,
rodados sozinhos **dez vezes seguidas**: 135 de 135 em todas.

## Mutações
A medida nova do PDF ainda pega a geração lenta. O vazamento entre casos não tem bloco: sem a espera de 12 s o vermelho
depende do relógio, e a prova dele é a de "Teste que reproduz".

--faltando: 0 linhas (2 blocos, 0 motivos)

```mutacao
arquivo: apps/api/src/artefato/pdf-do-artefato.ts
teste: apps/api/src/artefato/pdf-do-artefato.test.ts › a atividade de 20 questões sai bem abaixo de dois segundos
falha: toBeLessThan(2_000)
-  documento.end()
+  for (const fim = process.cpuUsage().user + 2_500_000; process.cpuUsage().user < fim; );
+  documento.end()
```

```mutacao
arquivo: apps/api/src/artefato/pdf-do-artefato.ts
teste: apps/api/src/artefato/pdf-do-artefato.test.ts › o pior caso aceito
falha: toBeLessThan(100)
     await ceder()
-    inicio = performance.now()
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| test-engineer, revisor-geral, infra-guardian (1ª) | Subir o `engines` do `package.json` para `>=22.19.0`, por causa do `process.threadCpuUsage` | `TODO.md`, tarefa própria: o `package.json` está fora desta correção, que é só de teste, e o `synthetic.sandbox.ts` já dependia da função antes dela |
| test-engineer (1ª) | Aumentar os tetos de parede do `synthetic.test.ts` (linhas 108, 128 e 148) para 20 a 30 s | `TODO.md`, para a retro (destino que o revisor indicou): muda limite, a correção não muda nenhum, e os casos passam a 15% de CPU |
| revisor-geral, privacy-guardian, conformidade-reviewer (1ª) | Ponto único de parada (e remoção) de fila e gravador para teste, em `fila-de-respostas.ts` ou no `setupScreen` | `TODO.md`, próxima tarefa que tocar `apps/web/src/areas/aluno/fila-de-respostas.ts`: mexe em código fora desta correção, e a parada de hoje alcança o gravador certo |
| test-engineer (1ª) | Provar o vazamento entre casos de forma determinística, com relógio falso no recuo do gravador | Recusada: é condicional ("se aparecer um jeito"), o revisor aceita sem bloco porque nada mudou em produção, e o vermelho com 12 s de espera está em "Teste que reproduz" |
| revisor-geral (2ª) | O item do `TODO.md` que sobe o `engines` para `>=22.19.0` deveria ganhar prazo antes da próxima subida de Node no CI ou na VPS | `TODO.md`, o item já registrado nesta correção: o `package.json` segue fora dela, e a aprovação é final |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-13 12:33:08 | 2026-12-13 12:33:17 | `tenancy-guardian` | 1 | APROVADO | ad616109c5b874289 |
| 2026-12-13 12:33:10 | 2026-12-13 12:33:33 | `privacy-guardian` | 1 | APROVADO | a99b843e019ee1574 |
| 2026-12-13 12:33:12 | 2026-12-13 12:33:39 | `conformidade-reviewer` | 1 | APROVADO | a02f81d4218fcf2f6 |
| 2026-12-13 12:33:14 | 2026-12-13 12:33:43 | `infra-guardian` | 1 | APROVADO | a60c606dfa8be4ce5 |
| 2026-12-13 12:33:06 | 2026-12-13 12:33:49 | `revisor-geral` | 1 | APROVADO | a72d2338662ad4311 |
| 2026-12-13 12:33:04 | 2026-12-13 12:34:47 | `test-engineer` | 1 | APROVADO | af276f8bb57536fb4 |
| 2026-12-13 12:45:09 | 2026-12-13 12:45:24 | `revisor-geral` | 2 | APROVADO | afe159221668d94e8 |
