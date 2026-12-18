# Correção — o teto de tempo do PDF no pior caso depende da velocidade da máquina

**Origem:** esteira run 50308058967 (commit 1728802c)
**Subagentes obrigatórios:** `infra-guardian`, `test-engineer`, `revisor-geral`, `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`
<!-- Quem dita os guardiões é o Orquestrador, no pedido, e a Mesa confere a linha contra os arquivos alterados:
     quem corrige não escolhe quem o audita. test-engineer é obrigatório em toda correção, marcado ou não. `revisor-geral`, quando a correção passa
     do limite do passo 5: marque-o aqui. -->

## Sintoma
A esteira caiu só em `apps/api/src/artefato/pdf-do-artefato.test.ts`, no caso do pior caso aceito (20 discursivas, rubricas
6 × 6): `expected 115.997 to be less than 100` no maior trecho sem ceder, com o runner carregado.

## Fora desta correção
nada

## Causa
É da discursiva-e-redacao 3.0 (o caso) e da correção `2026-12-13-testes-de-tempo-sob-carga`, que passou a medir em tempo de
CPU. O tempo de CPU tira a espera por um núcleo, mas não a velocidade da máquina: núcleo mais lento, ou dividido com o
vizinho, gasta mais CPU no mesmo trabalho. Os tetos de 2 s e 100 ms foram fixados numa máquina em que o maior trecho dá de
33 a 45 ms, sempre o último (o que fecha o arquivo), e os outros, cerca de 13 ms. O código da geração não mudou.

A cota de CPU (`CPUQuota`) não reproduz: ela para o processo, e o relógio de CPU não anda enquanto ele está parado.

## O mesmo padrão no repositório
Conferido com o V8 sem o compilador otimizador (`--max-opt=0`, passado por `test.execArgv` numa configuração temporária do
Vitest), que deixa o PDF cerca de 5,5 vezes mais lento:

- **Caíram, e entram nesta correção:** o pior caso do `pdf-do-artefato.test.ts` (2.232 ms contra 2.000; 124,6 ms contra
  100) e a medida [C] do `cadernos.int.test.ts` (2.340 ms contra 2.000, em relógio de parede).
- **Passaram:** o caso de 20 questões do `pdf-do-artefato` (que ganhou o mesmo teto a pedido da revisão), `discursivas-em-pdf.test.ts` (que não afirma tempo),
  `cadernos-em-pdf.test.ts`, `job-publisher`, `synthetic`, `trusted-proxies`, `redis/clients`, `llm-gateway`,
  `openai-compat-adapter`, `classificar-secoes`, `graceful-shutdown` e o encerramento de 40 × 20 do `atividade.int.test.ts`.
- **Fora da varredura:** os demais tetos da integração são prazos de rede, fila, Redis e trava, e não trabalho de CPU; os de
  `tools/processo/` medem processos filhos, que a bandeira não alcança.

## Teste que reproduz
`apps/api/src/artefato/pdf-do-artefato.test.ts` › o pior caso aceito, e `cadernos.int.test.ts` › os dois saem, e a duração e
o atraso do event loop ficam abaixo da triagem, os dois sob `--max-opt=0`: vermelhos antes (números acima), verdes depois.

## Correção
Só testes. O código de produção não mudou.

- **`apps/api/test/teto-de-tempo.fixture.ts` (novo):** um trabalho fixo de PDF, 70 tabelas direto no `pdfkit`, sem nada do
  gerador. Ele custa cerca de 100 ms na máquina de referência (AMD Ryzen 5 7600; 94 a 119 ms) e cerca de 700 ms sob
  `--max-opt=0`. O teto é o de antes vezes `lentidaoDaMaquina`: a razão entre o custo medido e os 100 ms, nunca menos que 1,
  pela menor de duas medidas, uma antes e outra depois da geração.
- **`pdf-do-artefato.test.ts`:** o pior caso e o de 20 questões afirmam `2_000 * lentidao` e `100 * lentidao`, no relógio de
  CPU. O pior caso imprime o total, o maior trecho e o fator.
- **`cadernos.int.test.ts`:** a medida [C] afirma os mesmos tetos, com a referência em relógio de parede, o mesmo dela, e
  imprime o fator.

O que o teste prova segue igual na máquina de referência: os mesmos 2 s e 100 ms, ou até cerca de 20% acima (o fator
medido lá vai de 1,00 a 1,19). Em máquina mais lenta o teto sobe na
proporção dela. A geração que ficar mais pesada continua caindo, porque a referência não passa pelo gerador, e a que deixar
de ceder também: sem ceder, o maior trecho é o total, cerca de 3 vezes o teto na máquina de referência e mais de 2 vezes
sob `--max-opt=0`.

O que isso não prova: que o PDF caiba em 100 ms em toda máquina. Um teto absoluto numa máquina lenta é medida de carga, na
máquina de produção, e está no `TODO.md`.

## Estabilidade
Cada arquivo sozinho, dez vezes seguidas, com as duas séries rodando ao mesmo tempo:

- `pdf-do-artefato.test.ts` e `teto-de-tempo.test.ts`: 10 de 10, 42 casos em cada corrida;
- a medida [C] do `cadernos.int.test.ts`: 10 de 10, com duração de 489 a 750 ms e atraso do event loop de 16 a 32 ms.

## Mutações
--faltando: 0 linhas (9 blocos, 0 motivos)

O gerador mais pesado ou sem ceder continua caindo nos tetos novos, e o cálculo do fator tem o piso e a menor medida.

```mutacao
arquivo: apps/api/src/artefato/pdf-do-artefato.ts
teste: apps/api/src/artefato/pdf-do-artefato.test.ts › o pior caso aceito
falha: toBeLessThan(100 * lentidao)
     await ceder()
-    inicio = performance.now()
```

```mutacao
arquivo: apps/api/src/artefato/pdf-do-artefato.ts
teste: apps/api/src/artefato/pdf-do-artefato.test.ts › o pior caso aceito
falha: toBeLessThan(2_000 * lentidao)
-  documento.end()
+  for (const fim = performance.now() + 3_000; performance.now() < fim; );
+  documento.end()
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/cadernos-em-pdf.ts
teste: apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts › os dois saem, e a duração e o atraso do event loop
falha: toBeLessThan(100 * lentidao)
-      if (indice > 0) await ceder()
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/cadernos-em-pdf.ts
teste: apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts › os dois saem, e a duração e o atraso do event loop
falha: toBeLessThan(2_000 * lentidao)
-  return { pdf: await terminou, maiorTrechoMs }
+  for (const fim = performance.now() + 3_000; performance.now() < fim; );
+  return { pdf: await terminou, maiorTrechoMs }
```

```mutacao
arquivo: apps/api/test/teto-de-tempo.fixture.ts
teste: apps/api/test/teto-de-tempo.test.ts › nunca aperta o teto
falha: toBe(1)
-export const lentidaoDaMaquina = (antesMs: number, depoisMs: number): number => Math.max(1, Math.min(antesMs, depoisMs) / REFERENCIA_EM_MS)
+export const lentidaoDaMaquina = (antesMs: number, depoisMs: number): number => Math.min(antesMs, depoisMs) / REFERENCIA_EM_MS
```

```mutacao
arquivo: apps/api/test/teto-de-tempo.fixture.ts
teste: apps/api/test/teto-de-tempo.test.ts › um soluço numa das duas medidas
falha: toBe(2)
-export const lentidaoDaMaquina = (antesMs: number, depoisMs: number): number => Math.max(1, Math.min(antesMs, depoisMs) / REFERENCIA_EM_MS)
+export const lentidaoDaMaquina = (antesMs: number, depoisMs: number): number => Math.max(1, Math.max(antesMs, depoisMs) / REFERENCIA_EM_MS)
```

```mutacao
arquivo: apps/api/src/artefato/pdf-do-artefato.ts
teste: apps/api/src/artefato/pdf-do-artefato.test.ts › a atividade de 20 questões sai bem abaixo de dois segundos
falha: toBeLessThan(2_000 * lentidao)
-  documento.end()
+  for (const fim = performance.now() + 3_000; performance.now() < fim; );
+  documento.end()
```

```mutacao
arquivo: apps/api/src/artefato/pdf-do-artefato.ts
teste: apps/api/src/artefato/pdf-do-artefato.test.ts › a atividade de 20 questões sai bem abaixo de dois segundos
falha: toBeLessThan(100 * lentidao)
-  documento.end()
+  for (const fim = performance.now() + 600; performance.now() < fim; );
+  documento.end()
```

```mutacao
arquivo: apps/api/test/teto-de-tempo.fixture.ts
teste: apps/api/test/teto-de-tempo.test.ts › a medida é a da segunda corrida
falha: toEqual([1, 2])
-  await desenharTabelas() // a primeira corrida compila o desenho de tabela, e não vale como medida
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| infra-guardian (1ª) | Alerta de p95 de `artefato.pdf.atraso_event_loop` e de `prova_papel.pdf.atraso_event_loop` acima de 100 ms em `infra/grafana/alertas/`, com parágrafo no `docs/runbook.md`; prender o item novo do TODO (hoje "quem fizer o ensaio de carga na VPS") ao alerta ou à tarefa de ensaio de carga | `TODO.md`: registre no item "Medir o maior trecho sem ceder…" (linha 5614). O alerta é arquivo que a correção não toca e muda o monitoramento |
| infra-guardian (1ª) | A medida na VPS pode concluir que é preciso ceder antes do `documento.end()`, e o desvio declarado em `docs/arquitetura.md` precisa ser revisto | `TODO.md`, mesmo item (já diz "se passar, ceder antes de fechar o arquivo"). Depende da medida, e é código de produção |
| conformidade-reviewer (1ª) | Se a medida na VPS passar de 100 ms, o PDF vira job, e aí entra a regra 80 | `TODO.md`, mesmo item. Depende da medida |
| privacy-guardian (1ª) | A medida registrada deve continuar só com `escola_id` e números, sem o título da atividade nem o enunciado | `TODO.md`: registre no mesmo item. Vale no ensaio de carga; nada no diff |
| revisor-geral (1ª) | Uma linha na techspec da discursiva-e-redacao (linha 226) e na §7c da prova-no-papel (linha 249) sobre o teto proporcional | `TODO.md`: registre item novo, dono Arquiteto. São Tech Specs que a correção não toca |
| revisor-geral (1ª) | Na medida [C], a referência pega a carga de antes e de depois dos dois PDFs, mas não a do meio; se voltar a cair, registrar a medida, não subir o fator | Recusada: o próprio revisor diz que não é defeito desta correção. O item 3 imprime o fator |
| test-engineer (1ª) | Os blocos de mutação 2 e 4 usam espera fixa de 3.000 ms e, em máquina com fator alto, ficariam verdes; multiplicar o trabalho escalaria | Recusada: desenhar duas vezes, o exemplo dado, não passa de 2 s × fator (os 2.232 ms do documento são sob `--max-opt=0`, cerca de 5,5 vezes a referência); e mutação que fica verde derruba o portão à vista |
| revisor-geral (2ª) e test-engineer (2ª) | Em `apps/api/test/teto-de-tempo.test.ts:27`, o `fechados.mockRestore()` não está num `finally`: se `medirReferencia` lançar, o espião em `PDFDocument.prototype.end` fica ligado nos casos seguintes | `TODO.md`: registre item (dono: Implementador, na próxima tarefa que tocar `teto-de-tempo.test.ts`) |
| revisor-geral (2ª) | No item novo do `TODO.md` para o Arquiteto, o parêntese depois de "§7c da Tech Spec da prova-no-papel" cita `apps/api/test/teto-de-tempo.fixture.ts` onde devia estar o caminho da Tech Spec | `TODO.md`, no próprio item: o caminho é `tasks/prd-prova-no-papel/techspec.md` |
| revisor-geral (2ª) | O nome do caso "a atividade de 20 questões sai bem abaixo de dois segundos" promete 2 s fixos; mencionar "na máquina de referência" | `TODO.md`, no mesmo item do `finally` (dono: Implementador). Os blocos de mutação 7 e 8 citam o caso pelo nome |
| test-engineer (2ª) | O bloco de mutação 7 tem espera fixa de 3 s contra `2_000 * lentidao`: a cobertura depende do fator da máquina do portão | Recusada, pelo mesmo motivo dos blocos 2 e 4 (1ª): mutação que fica verde derruba o portão à vista. O revisor anota para a retro, e está em `achados/` |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-18 12:00:26 | 2026-12-18 12:00:35 | `tenancy-guardian` | 1 | APROVADO | a962341b79d0b2985 |
| 2026-12-18 12:00:27 | 2026-12-18 12:00:44 | `privacy-guardian` | 1 | APROVADO | a6fd5e2875c2a0a68 |
| 2026-12-18 12:00:29 | 2026-12-18 12:00:45 | `conformidade-reviewer` | 1 | APROVADO | a30952b73c9e861e9 |
| 2026-12-18 12:00:20 | 2026-12-18 12:00:58 | `infra-guardian` | 1 | APROVADO | a46c5a74a7e4e10f6 |
| 2026-12-18 12:00:24 | 2026-12-18 12:01:18 | `revisor-geral` | 1 | APROVADO | ae349d740f731ef42 |
| 2026-12-18 12:00:22 | 2026-12-18 12:01:51 | `test-engineer` | 1 | APROVADO | aeacaa296ae5921a7 |
| 2026-12-18 12:13:15 | 2026-12-18 12:13:45 | `revisor-geral` | 2 | APROVADO | a20d3bd999d909d98 |
| 2026-12-18 12:13:11 | 2026-12-18 12:13:56 | `test-engineer` | 2 | APROVADO | ab6b6a7bcf55e7975 |
