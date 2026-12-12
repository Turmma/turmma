# Correção — dois casos do texto da discursiva ficam vermelhos quando o banco de teste já tem uma queda registrada

**Origem:** validacao.md de discursiva-e-redacao (rodada 1, C1)
**Subagentes obrigatórios:** `infra-guardian`, `test-engineer`, `revisor-geral`, `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`

## Sintoma

`apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts`, casos "depois do limite, pelo relógio do banco, é
TEMPO_ESGOTADO…" e "as três recusas registram o erro sem o texto…": o `PUT` do texto depois do limite responde 200 no
lugar de 503 `TEMPO_ESGOTADO`. Na validação, o banco tinha a linha de `indisponibilidade` de 06/12 19:03 a 12/12 11:27
(o compose parado por dias, fechada na subida).

## Fora desta correção

nada

## Causa

A regra está certa; o erro é do teste. Os dois casos fabricam a tentativa com `iniciada_em` 41 minutos atrás e o limite 1
minuto atrás (`posicionar(id, ana, -41, -1)`), e `limiteDaTentativa` devolve o tempo de toda queda registrada que cai
dentro dela (regra 80, item 6). `indisponibilidade` é global e sem escola: a queda que o banco de teste já tinha valia
para a tentativa fabricada. O `beforeAll` guardava os ids das quedas que existiam e o `afterAll` apagava as novas, mas
nenhum caso as tirava do caminho. Na esteira o banco começa vazio e passa; no ambiente parado por dias, a lacuna fechada
na subida empurra o limite e o `PUT` responde 200. Veio da tarefa 5.0 da F6c, que criou o arquivo.

## Teste que reproduz

`apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts` › "depois do limite, pelo relógio do banco, é
TEMPO_ESGOTADO…" e "as três recusas registram o erro sem o texto…". Os dois agora semeiam uma queda antiga (`quedaAntiga`:
de 30 a 20 minutos atrás) antes de neutralizar, e o vermelho não depende do que o banco tem. Com a queda semeada e sem a
neutralização: 2 vermelhos e 20 verdes, com as mensagens da validação (`status: 200` no lugar de 503; `undefined` no lugar
de `'TEMPO_ESGOTADO'`).

## Correção

Só o arquivo de teste. `semQuedaNemLacuna` (no lugar de `pulsar`) apaga as quedas registradas e renova o pulso antes de
cada caso que depende do limite, como `tutor-trava-da-prova.int.test.ts` já faz. O `beforeAll` lê as linhas inteiras antes
de tudo (com `inicio` e `fim` em texto, para não perder os microssegundos) e o `afterAll` as devolve com o mesmo id. O
apagar sem filtro só vale porque os arquivos de integração rodam um por vez (está no topo do arquivo).

- Arquivo isolado, 22 de 22 verdes, com uma queda antiga no banco antes da corrida; depois dela, as duas linhas que o
  banco tinha continuavam lá, com o mesmo id.
- Estabilidade: o arquivo rodado sozinho dez vezes seguidas, 22 de 22 verdes nas dez.
- Depois da 1ª rodada (só recomendações, sem cláusula nova): o topo do arquivo aponta o `fileParallelism: false` de
  `vitest.config.ts`; os dois casos dizem por que semeiam uma queda que sai em seguida; o pulso do primeiro `describe` é
  lido e devolvido em texto. Este último não tem caso (é o `afterAll`), e foi conferido à mão: o pulso posto em
  `12:00:00.123456` voltou igual depois do `describe`. A estabilidade foi repetida com o arquivo já assim.

**Fora do que esta correção alcança, visto ao conferir:** com a mesma queda no banco, `prova-online-aluno.int.test.ts` tem
2 vermelhos de 26 (o caso "um minuto antes do limite grava…" e o "a lista conta como vencida…"). Está no `TODO.md`.

## Mutações

--faltando: 0 linhas (0 blocos, 0 motivos)

Sem a neutralização, a queda antiga devolve o tempo e cada caso cai.

```mutacao
arquivo: apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts
teste: apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts › depois do limite, pelo relógio do banco, é TEMPO_ESGOTADO
  const semQuedaNemLacuna = async () => {
-    await sql('delete from indisponibilidade')
    await sql('update pulso_da_api set ultimo_em = now()')
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts
teste: apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts › as três recusas registram o erro sem o texto
  const semQuedaNemLacuna = async () => {
-    await sql('delete from indisponibilidade')
    await sql('update pulso_da_api set ultimo_em = now()')
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| infra-guardian (1ª), conformidade-reviewer (1ª) | "precisa entrar numa correção própria antes da próxima validação. Sem isso, a validação num ambiente que ficou parado por dias reprova de novo pelo mesmo motivo" (`prova-online-aluno.int.test.ts`) | `TODO.md`: acrescente esse prazo ao item que já existe (seção "Da correção 2026-12-12-tempo-esgotado-com-queda-registrada"), e cite no seu relatório ao Orquestrador |
| infra-guardian (1ª), test-engineer (1ª), revisor-geral (1ª) | Um ajudante compartilhado (`apps/api/test/pulso-global.fixture.ts`) para salvar e devolver `indisponibilidade` e `pulso_da_api`, no lugar de três cópias; o bloco "com o pulso parado" deste arquivo ainda usa o jeito antigo, que só apaga as quedas novas | `TODO.md`, no mesmo item: mexe em arquivos fora desta correção, e o caso do bloco "com o pulso parado" hoje não depende do limite |
| revisor-geral (1ª) | A correção de `prova-online-aluno.int.test.ts` tratar junto o caso que apaga as quedas das últimas 3 h sem devolvê-las | `TODO.md`: o item que já existe o cita |
| privacy-guardian (1ª) | Na correção de `prova-online-aluno.int.test.ts`, "a sentinela de texto de prova continua fora do log e do corpo do erro" | `TODO.md`, no mesmo item |
| conformidade-reviewer (1ª) | Uma guarda ou uma nota na configuração do Vitest para a paralelização futura | `TODO.md`, no mesmo item: `vitest.config.ts` está fora dos arquivos desta correção, e o item 1 desta ordem amarra o comentário do teste à configuração |
| revisor-geral (1ª), test-engineer (1ª) | A seção "Fora desta correção" citar o item de `prova-online-aluno.int.test.ts` | Recusada: a seção é a dos arquivos da tarefa em curso, que ficam fora da revisão (`revisar-tarefa`, passo 1.2); o defeito já está na seção "Correção" e no `TODO.md` |
| privacy-guardian (1ª), infra-guardian (1ª) | Se o processo do teste morrer entre o `beforeAll` e o `afterAll`, as quedas do banco de teste se perdem | Recusada: só o banco de teste, sem dado pessoal; os dois dizem que não bloqueia e que fica registrado |
| revisor-geral (2ª), test-engineer (2ª) | O bloco "o texto da discursiva com o pulso parado" ainda guarda o pulso como `Date` e as quedas do jeito antigo; o ajudante compartilhado, quando entrar, precisa cobri-lo | `TODO.md`: já está no item da seção "Da correção 2026-12-12-tempo-esgotado-com-queda-registrada" |
| test-engineer (2ª) | O Orquestrador precisa abrir a correção de `prova-online-aluno.int.test.ts` antes de pedir a validação de novo | `TODO.md`: já está no mesmo item, com o prazo; cite no seu relatório ao Orquestrador |
| revisor-geral (2ª) | A primeira linha da tabela "Recomendações sem aplicar" do documento está escrita como ordem ao Implementador, e não como o destino dado | Recusada: é cópia da tabela da ordem da 1ª rodada, só redação; o prazo está no `TODO.md`, como a linha diz |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-12 12:01:42 | 2026-12-12 12:01:54 | `tenancy-guardian` | 1 | APROVADO | a0e2da19c0ae637db |
| 2026-12-12 12:01:44 | 2026-12-12 12:01:58 | `conformidade-reviewer` | 1 | APROVADO | a7f70df1d77c8e79d |
| 2026-12-12 12:01:43 | 2026-12-12 12:02:01 | `privacy-guardian` | 1 | APROVADO | ad14bca2a2220da86 |
| 2026-12-12 12:01:38 | 2026-12-12 12:02:16 | `infra-guardian` | 1 | APROVADO | a49d7db6171daa991 |
| 2026-12-12 12:01:40 | 2026-12-12 12:02:29 | `revisor-geral` | 1 | APROVADO | a20d0a6c27b109d74 |
| 2026-12-12 12:01:39 | 2026-12-12 12:02:57 | `test-engineer` | 1 | APROVADO | aa15e8acbe16f07c0 |
| 2026-12-12 12:13:15 | 2026-12-12 12:13:38 | `revisor-geral` | 2 | APROVADO | aeb20a329ffa4a8fe |
| 2026-12-12 12:13:13 | 2026-12-12 12:13:42 | `test-engineer` | 2 | APROVADO | a4791e7ad3d6f2ff5 |
