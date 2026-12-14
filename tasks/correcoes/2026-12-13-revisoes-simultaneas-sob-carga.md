# Correção — com a máquina carregada, um revisor pode perder a rodada porque a espera pela trava do documento desiste cedo

**Origem:** teste intermitente (`tools/processo/revisoes-nao-se-perdem.test.ts`, na unidade da linha L1, 13/12)
**Subagentes obrigatórios:** `test-engineer`, `revisor-geral`, `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`, `infra-guardian`
<!-- Quem dita os guardiões é o Orquestrador, no pedido, e a Mesa confere a linha contra os arquivos alterados:
     quem corrige não escolhe quem o audita. test-engineer é obrigatório em toda correção, marcado ou não. `revisor-geral`, quando a correção passa
     do limite do passo 5: marque-o aqui. -->

## Sintoma
O caso "cinco revisores e um commit ao mesmo tempo, sobre o documento sem a seção" falhou com a máquina carregada e passou
3 vezes sozinho.

Reprodução: o caso rodado sozinho sob cota de CPU, sem mexer nos outros processos
(`systemd-run --user --scope -q -p CPUQuota=2.5% npx vitest run --project unidade <arquivo> -t "cinco revisores" --maxWorkers=1`),
numa cópia temporária com o prazo do `describe` alongado e o `stderr` dos hooks impresso. Um dos cinco revisores saiu com
status 0 e `revisoes: não foi possível registrar (trava presa em …/9_task.md.trava)`, e a tabela ficou sem a linha dele.

## Fora desta correção
nada

## Causa
O defeito é do hook, não do teste: `comTrava` (`tools/processo/caducidade.ts`) perdia a rodada de verdade.

1. **Espera curta:** quem esperava desistia aos 10 s. Seis hooks em fila, cada um rodando `git` de dentro da trava, passam
   disso com a máquina lenta. O `registrar` engole o erro de propósito (não derruba o revisor), e a rodada some. Os 10 s
   eram ainda menores que os 30 s a partir dos quais a trava conta como abandonada: a trava de um hook morto há pouco
   derrubava quem chegava, em vez de ser retomada.
2. **`existsSync` e depois `statSync`:** o dono que solta a trava entre as duas chamadas fazia o `statSync` lançar `ENOENT`,
   com o mesmo efeito.
3. **`rmdirSync` da abandonada:** duas esperas que a veem vencida removem as duas, e a segunda lançava `ENOENT`.

A abandonada era julgada só pela idade, e nenhum dono renova a data da trava enquanto trabalha. Com a espera de 10 s quase
ninguém chegava aos 30 s; alongar só a espera (a 1ª versão desta correção) faria quem espera tomar a trava de um dono vivo
e lento, e perder a linha do mesmo jeito (`revisor-geral`, 1ª rodada). Por isso o dono passou a ser o pid, e não a idade.

A falha da linha L1 não deixou a mensagem, então não se sabe qual das três a derrubou. A primeira é a que se reproduz sob
cota; as outras duas dependem do mesmo atraso entre duas chamadas.

## O mesmo padrão no repositório
`comTrava` é a única trava com prazo de desistência em `tools/processo/` e vale para o documento, o índice dos achados e o
instantâneo de conteúdo. O `flock` de `linhas.ts` e de `tools/ci/fila-de-carga.ts` é outro mecanismo. O caso "o índice
compartilhado não perde linha com rodadas terminando ao mesmo tempo" (`revisoes.test.ts`) disputa a mesma trava: passa a
20% e a 5% de um núcleo depois da correção.

## Teste que reproduz
`tools/processo/trava.test.ts`, com o relógio do teste, sem depender da carga. Contra o código de antes da correção, 4
vermelhos de 5 (`trava presa` em dois casos e `ENOENT` em dois). Na 2ª rodada entraram os casos do dono como ele é em
produção (o pid gravado, a data parada): contra a correção da 1ª rodada, 5 vermelhos de 12.

## Correção
- A trava guarda o **pid de quem a tem** (`<documento>.trava/dono`). Quem espera só a remove quando esse processo não existe
  mais, ou seja, na hora, sem esperar prazo nenhum. A idade ficou como reserva: 30 s para a trava sem pid (o hook que caiu
  entre criá-la e gravá-lo) e 10 min para a de pid vivo, que só se alcança quando o número foi reaproveitado.
- Espera de 60 s (era 10 s).
- `statSync(trava, { throwIfNoEntry: false })` no lugar de `existsSync` seguido de `statSync`.
- `rmSync(…, { force: true })` para remover a abandonada.
- `*.trava/` no `.gitignore`: a trava agora tem um arquivo dentro, e a de um hook morto apareceria para o `git add tasks`.

`revisoes-nao-se-perdem.test.ts` não mudou: as mesmas asserções e o mesmo prazo de 60 s.

**Limite que fica:**
- com uma trava abandonada, duas esperas que a julgam no mesmo instante ainda podem remover uma a trava nova da outra, e as
  duas escrevem juntas. Já era assim; pede um hook morto e duas chamadas coladas, e a carga sozinha não o produz;
- o pid só vale para hooks na mesma máquina e no mesmo espaço de pids, que é como eles rodam;
- o pid de um hook morto reaproveitado por outro processo segura a trava por até 10 min, e quem chega nesse intervalo sai com
  `trava presa`.

## Estabilidade
`revisoes-nao-se-perdem.test.ts` e `trava.test.ts`, sozinhos, **dez vezes seguidas**.
Sob cota, numa cópia temporária com o prazo alongado, o caso "cinco revisores…" não perde linha em nenhuma:

| Cota de um núcleo | Os seis hooks | Quanto cada dono do documento ficou na trava |
|---|---|---|
| 10% | 12 s | 0,05 a 3,4 s |
| 4% | 38 s | até 7,3 s |
| 2,5% | 65 s | 0,4 a 11,3 s |
| 2% | 72 s | 0,4 a 11,2 s |

Abaixo de uns 2,5% quem vence é o prazo de 60 s do próprio caso. O dono mais lento medido ficou 11 s: acima dos 10 s de
antes, abaixo dos 30 s. Com o pid, a duração dele deixou de decidir se a trava é tomada.

As dez corridas seguidas, depois da 2ª rodada: 41 de 41 em todas.

## Mutações
--faltando: 0 linhas (14 blocos, 0 motivos)

```mutacao
arquivo: tools/processo/caducidade.ts
teste: tools/processo/trava.test.ts › a sem dono gravado é retomada quando passa dos 30 s, sem quem espera desistir antes
- const ESPERA_DA_TRAVA_MS = 60_000
+ const ESPERA_DA_TRAVA_MS = 10_000
```

```mutacao
arquivo: tools/processo/caducidade.ts
teste: tools/processo/trava.test.ts › a sem dono gravado é retomada quando passa dos 30 s, sem quem espera desistir antes
falha: toBeGreaterThan(30_000)
- const TRAVA_SEM_DONO_MS = 30_000
+ const TRAVA_SEM_DONO_MS = 1_000
```

```mutacao
arquivo: tools/processo/caducidade.ts
teste: tools/processo/trava.test.ts › o dono ainda por escrever, com o arquivo vazio, vale como sem dono
falha: toBe('feito')
-     return pid > 0 ? pid : null
+     return pid
```

```mutacao
arquivo: tools/processo/caducidade.ts
teste: tools/processo/trava.test.ts › o processo de outro usuário, que o sinal não alcança, conta como vivo
falha: toThrow('trava presa em')
-     return (erro as NodeJS.ErrnoException).code === 'EPERM'
+     return false
```

```mutacao
arquivo: tools/processo/caducidade.ts
teste: tools/processo/trava.test.ts › a trava solta no instante de conferir a idade é tomada, sem erro
-   const pasta = statSync(trava, { throwIfNoEntry: false })
+   const pasta = statSync(trava)
```

```mutacao
arquivo: tools/processo/caducidade.ts
teste: tools/processo/trava.test.ts › a trava solta no instante de conferir a idade é tomada, sem erro
-   if (!pasta) return false
```

```mutacao
arquivo: tools/processo/caducidade.ts
teste: tools/processo/trava.test.ts › a sem dono gravado é retomada quando passa dos 30 s, sem quem espera desistir antes
-   if (dono === null) return idade > TRAVA_SEM_DONO_MS
+   if (dono === null) return false
```

```mutacao
arquivo: tools/processo/caducidade.ts
teste: tools/processo/trava.test.ts › a do dono que morreu é retomada na hora
-  return !estaVivo(dono) || idade > TRAVA_VELHA_MS
+   return idade > TRAVA_VELHA_MS
```

```mutacao
arquivo: tools/processo/caducidade.ts
teste: tools/processo/trava.test.ts › a de um pid vivo com mais de dez minutos é retomada: o número foi reaproveitado, e o hook não vive tanto
-  return !estaVivo(dono) || idade > TRAVA_VELHA_MS
+   return !estaVivo(dono)
```

```mutacao
arquivo: tools/processo/caducidade.ts
teste: tools/processo/trava.test.ts › não a toma quando ele passa dos 30 s sem tocar nela: desiste, com "trava presa"
falha: toThrow('trava presa em')
-      if (estaAbandonada(trava)) rmSync(trava, { recursive: true, force: true })
+      rmSync(trava, { recursive: true, force: true })
```

```mutacao
arquivo: tools/processo/caducidade.ts
teste: tools/processo/trava.test.ts › a trava abandonada que outra espera removeu primeiro não derruba quem chega depois
-      if (estaAbandonada(trava)) rmSync(trava, { recursive: true, force: true })
+      if (estaAbandonada(trava)) rmSync(trava, { recursive: true })
```

```mutacao
arquivo: tools/processo/caducidade.ts
teste: tools/processo/trava.test.ts › grava o próprio pid nela enquanto trabalha, e a solta no fim
-     writeFileSync(join(trava, ARQUIVO_DO_DONO), String(process.pid))
```

```mutacao
arquivo: tools/processo/caducidade.ts
teste: tools/processo/trava.test.ts › a solta também quando a ação lança
    } finally {
-     rmSync(trava, { recursive: true, force: true })
```

```mutacao
arquivo: .gitignore
teste: tools/processo/trava.test.ts › a trava que um hook morto deixar num documento não entra no commit
- *.trava/
```

## Recomendações sem aplicar

A linha do `conformidade-reviewer` é também a "Sem aplicar" da ordem da 1ª rodada.

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| conformidade-reviewer (1ª) | "O limite que a própria tarefa declara continua: duas esperas que veem a mesma trava abandonada no mesmo instante ainda podem remover uma a trava nova da outra. Vale registrar no `TODO.md`, ou como item da retro, que uma revisão perdida desse jeito some do portão sem erro." | Retro da F6f (uma das duas saídas que o revisor deu). O limite já está em "Limite que fica". |
| infra-guardian (2ª) | Fechar a janela entre `estaAbandonada` e `rmSync`: quem espera renomeia a trava abandonada para um nome único e só depois a remove | `TODO.md`, item da trava do processo |
| infra-guardian (2ª) | O `finally` remove a trava sem conferir de quem ela é: conferir antes se o arquivo `dono` ainda guarda o próprio `process.pid` | `TODO.md`, item da trava do processo |
| revisor-geral (2ª) | Processo zumbi conta como vivo em `process.kill(pid, 0)`: uma linha em "Limite que fica", junto com o pid reaproveitado | `TODO.md`, item da trava do processo |
| revisor-geral (2ª) | O texto "já era assim" deixa de fora que a janela das duas esperas agora chega assim que o dono morre, sem os 30 s | `TODO.md`, item da trava do processo |
| revisor-geral (2ª), test-engineer (2ª), infra-guardian (2ª) | `morto()` usa o pid de um processo que acabou de sair; se o número for reaproveitado, o caso falha sem motivo (comentário, conferir com `process.kill`, ou um pid fora da faixa) | `TODO.md`, item da trava do processo |
| test-engineer (2ª) | No comentário "a primeira leitura é a do começo da espera", dizer "leitura do relógio" | `TODO.md`, item da trava do processo |
| test-engineer (2ª) | Se a fila de hooks crescer, um caso com dois processos de verdade e um dono morto | `TODO.md`, item da trava do processo |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-13 21:38:47 | 2026-12-13 21:38:53 | `tenancy-guardian` | 1 | APROVADO | a20406d16425a60cf |
| 2026-12-13 21:38:48 | 2026-12-13 21:38:58 | `privacy-guardian` | 1 | APROVADO | a383fbae63ce70b8b |
| 2026-12-13 21:38:49 | 2026-12-13 21:39:08 | `conformidade-reviewer` | 1 | APROVADO | a30a1fa7036a5c0ab |
| 2026-12-13 21:38:50 | 2026-12-13 21:39:32 | `infra-guardian` | 1 | APROVADO | a73689f575138765f |
| 2026-12-13 21:38:46 | 2026-12-13 21:39:35 | `revisor-geral` | 1 | REPROVADO | a7174fcb5b93ec141 |
| 2026-12-13 21:38:44 | 2026-12-13 21:39:56 | `test-engineer` | 1 | APROVADO | afe98fcd301371d50 |
| 2026-12-13 22:33:07 | 2026-12-13 22:33:15 | `tenancy-guardian` | 2 | APROVADO | a99b01023d525a28f |
| 2026-12-13 22:33:12 | 2026-12-13 22:33:22 | `conformidade-reviewer` | 2 | APROVADO | a86ea41da01e03b46 |
| 2026-12-13 22:33:10 | 2026-12-13 22:33:28 | `privacy-guardian` | 2 | APROVADO | a7170f04c91dc6236 |
| 2026-12-13 22:33:02 | 2026-12-13 22:33:35 | `revisor-geral` | 2 | APROVADO | ab3b9e65c13350584 |
| 2026-12-13 22:33:14 | 2026-12-13 22:33:36 | `infra-guardian` | 2 | APROVADO | a49f1e550ce3ba45a |
| 2026-12-13 22:33:05 | 2026-12-13 22:33:58 | `test-engineer` | 2 | APROVADO | a86533eac7c281bf1 |
