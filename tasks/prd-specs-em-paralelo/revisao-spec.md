# Revisão de spec — specs-em-paralelo

**Subagentes obrigatórios:** `test-engineer`, `infra-guardian`, `tenancy-guardian`, `privacy-guardian`, `revisor-geral`

## Rodada 1 — 01/01/2027

**Veredito: REPROVADA**

| Revisor | Veredito | Bloqueantes |
|---|---|---|
| `tenancy-guardian` | REPROVADO | 1 |
| `privacy-guardian` | REPROVADO | 1 |
| `infra-guardian` | REPROVADO | 6 |
| `test-engineer` | REPROVADO | 13 |
| `revisor-geral` | REPROVADO | 8 |

### Correções exigidas na Tech Spec

- §5.2: o snapshot refeito a partir do código não prova o banco. Entrou a comparação do banco das migrations com o do esquema, por
  catálogo do Postgres, com as diferenças de hoje num arquivo versionado; o `juntar` recusa objeto refeito pelas duas (`tenancy-guardian`)
- §5.2: `prevId` de todas as próprias; banco do ambiente que serviu à outra spec é recriado (`infra-guardian`, `revisor-geral`)
- §5.3: a chave é conferida no documento inteiro, por tabela, e a do mapa de dados é o nome do dado (`privacy-guardian`, `test-engineer`)
- §3 e §5.1: quadro copiado pelo Maestri não conta; a atual é gravada no `abrir`; a correção da atual entra em `espera`; a tarefa da
  atual que colide com a seguinte não prende a linha (`infra-guardian`, `test-engineer`, `revisor-geral`)
- §5.4: `pegar` confere de novo com a vez na mão; a esteira antes da validação só quando a spec recebeu código da `develop`; a vez do
  Validador (`infra-guardian`, `test-engineer`, `revisor-geral`)
- §5.5: o que se lê no andar da outra e o que se lê na branch; spec sem `tasks.md` não conta (`revisor-geral`)
- §7c: travas por comando (`cenarios.md`, parte A); saída de cada estado, paradas pelo nome do terminal (`infra-guardian`)
- §9: dono registrado ao abrir o andar; o primeiro Orquestrador fica com os nomes de hoje; a vigia olha o Arquiteto e o Validador (`revisor-geral`,
  `test-engineer`)
- `cenarios.md`: casos das cláusulas novas, corridas com ordem e mutação que caem pelo resultado, ensaio por etapa, e a parte E, com o que muda em
  cada skill, papel e documento (`test-engineer`, `revisor-geral`)

O número de D saiu do hook de commit e virou reserva (`maquina.ts decisao`), com recusa no merge e no `conferir`: assim o §3 do PRD fica
como foi aprovado. Nenhuma correção mudou critério de aceite.

### Recomendações

- Todas entraram, salvo duas. Prova dos dois Maestros: é do Orquestrador, antes da 1.0 (§12). Limite do RF15: fica em uma linha parada, e o motivo
  tem de dizer o arquivo e por que não se divide

## Rodada 2 — 01/01/2027

**Veredito: REPROVADA**

| Revisor | Veredito | Bloqueantes |
|---|---|---|
| `privacy-guardian` | APROVADO | 0 |
| `tenancy-guardian` | REPROVADO | 1 |
| `infra-guardian` | REPROVADO | 2 |
| `test-engineer` | REPROVADO | 2 |
| `revisor-geral` | REPROVADO | 5 |

### Correções exigidas na Tech Spec

- §5.2: o `juntar` diz quando aceita objeto refeito pelas duas: a linha `-- soma: <objeto> de <migration>`, citando a última que o refez
  (`tenancy-guardian`)
- §5.4: a avulsa usa a mesma vez do pouso (a frase tinha saído no corte de palavras da rodada 1); `soltar` recebe a dona e roda no térreo,
  com ou sem o andar (`infra-guardian`, `revisor-geral`)
- §5.5: a spec pousada se lê na `develop` (`revisor-geral`)
- §7c: `dono --tirar` leva a vez e a espera; a vez sai de qualquer checkout (`infra-guardian`)
- §9: decide o dono registrado, e não a contagem de andares; a spec pousada fica no registro até a retro; a limpeza do `Orquestrador 2` mora no
  passo 6 (`revisor-geral`)
- §2: a junção mora em `git-hooks/`, que já pede os guardiões: a tabela deles não muda, e o §3 do PRD fica como foi aprovado (`revisor-geral`)
- `cenarios.md`: quatro mutações trocadas, oito cláusulas com caso, corridas do `abrir` e da vez da avulsa, papéis e `retro` na parte E
  (`test-engineer`, `revisor-geral`, `infra-guardian`)

### Recomendações

- Todas entraram na Tech Spec ou no `cenarios.md`

## Rodada 3 — 01/01/2027

**Veredito: REPROVADA**

| Revisor | Veredito | Bloqueantes |
|---|---|---|
| `tenancy-guardian` | APROVADO | 0 |
| `infra-guardian` | REPROVADO | 2 |
| `test-engineer` | REPROVADO | 3 |
| `revisor-geral` | REPROVADO | 1 |

### Correções exigidas na Tech Spec

- §5.5: pousada é a pasta da `develop` com `estado.md`; a F0, sem `estado.md` nem `retro.md`, não trava o `criar-tasks` (`revisor-geral`)
- §5.4: o `trazer` vale no andar da avulsa, e ali a esteira vermelha da `develop` só avisa: é a avulsa que a conserta (`infra-guardian`)
- §5.1: a spec com correção na espera conta só quem está à frente dela, e por isso consegue abrir a linha que ainda não abriu
  (`infra-guardian`)
- §3: a espera guarda o Orquestrador que pediu, para o encontro dizer quem avisar (`test-engineer`)
- `cenarios.md`: os casos do encontro que lê a espera, do registro de tempo perdido e do prazo da `parada` (`test-engineer`)

### Recomendações

- Todas entraram, inclusive as do `tenancy-guardian`: como o `juntar` acha as que chegaram, e o que conta como refazer

## Rodada 4 — 01/01/2027

**Veredito: REPROVADA**

| Revisor | Veredito | Bloqueantes |
|---|---|---|
| `infra-guardian` | APROVADO | 0 |
| `revisor-geral` | APROVADO | 0 |
| `test-engineer` | REPROVADO | 1 |

### Correções exigidas na Tech Spec

- §5.1, item 2: a tarefa conta a espera inteira; só a correção, e o `abrir` para ela, conta quem está à frente. Caso próprio no `cenarios.md`
  (`test-engineer`; o `infra-guardian` e o `revisor-geral` recomendaram o mesmo)

### Recomendações

- Todas as dos três entraram: a limpeza do `Orquestrador 2` também no passo 9, o `linhas.ts conferir` da avulsa que trouxe código, a correção que
  chega atrás de outra, dois defeitos na mesma avulsa, e as corridas com o estado inicial dito

## Rodada 5 — 01/01/2027

**Veredito: APROVADA**

| Revisor | Veredito | Bloqueantes |
|---|---|---|
| `test-engineer` | APROVADO | 0 |
| `tenancy-guardian` (rodada 3) | APROVADO | 0 |
| `privacy-guardian` (rodada 2) | APROVADO | 0 |
| `infra-guardian` (rodada 4) | APROVADO | 0 |
| `revisor-geral` (rodada 4) | APROVADO | 0 |

### Recomendações

- As quatro do `test-engineer` entraram no `cenarios.md`: para que linha é o `abrir`, a avulsa que chega atrás da correção, a resolução à mão na
  avulsa e os passos 6 e 9 afirmados em separado

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2027-01-01 02:46:02 | 2027-01-01 02:47:36 | `tenancy-guardian` | 1 | REPROVADO | ad5e9ccd044ea32dc |
| 2027-01-01 02:46:05 | 2027-01-01 02:47:49 | `privacy-guardian` | 1 | REPROVADO | ab3237ceaf3162151 |
| 2027-01-01 02:45:59 | 2027-01-01 02:49:01 | `infra-guardian` | 1 | REPROVADO | a949e7facd7240255 |
| 2027-01-01 02:45:55 | 2027-01-01 02:49:01 | `test-engineer` | 1 | REPROVADO | a121f00ec744539c8 |
| 2027-01-01 02:46:09 | 2027-01-01 02:49:52 | `revisor-geral` | 1 | REPROVADO | a5bb929c9d476c8fe |
| 2027-01-01 02:56:17 | 2027-01-01 02:57:15 | `privacy-guardian` | 2 | APROVADO | ac83d841b24948fdc |
| 2027-01-01 02:56:14 | 2027-01-01 02:57:53 | `tenancy-guardian` | 2 | REPROVADO | a7aedca2624898e28 |
| 2027-01-01 02:56:23 | 2027-01-01 02:59:09 | `test-engineer` | 2 | REPROVADO | aff979791a8bd11ad |
| 2027-01-01 02:56:20 | 2027-01-01 02:59:12 | `infra-guardian` | 2 | REPROVADO | a60bf64eabdb14daa |
| 2027-01-01 02:56:27 | 2027-01-01 02:59:33 | `revisor-geral` | 2 | REPROVADO | aaa293f76105b911f |
| 2027-01-01 03:01:59 | 2027-01-01 03:02:44 | `tenancy-guardian` | 3 | APROVADO | ab1a4e95d222e34d9 |
| 2027-01-01 03:02:02 | 2027-01-01 03:03:48 | `infra-guardian` | 3 | REPROVADO | a4e86f755972b9241 |
| 2027-01-01 03:02:05 | 2027-01-01 03:03:52 | `test-engineer` | 3 | REPROVADO | a61f928b4f8dd5fe9 |
| 2027-01-01 03:02:08 | 2027-01-01 03:03:57 | `revisor-geral` | 3 | REPROVADO | a3fdbe37ba2775675 |
| 2027-01-01 03:05:06 | 2027-01-01 03:06:22 | `revisor-geral` | 4 | APROVADO | aa2158293e02ca302 |
| 2027-01-01 03:05:01 | 2027-01-01 03:06:27 | `infra-guardian` | 4 | APROVADO | af69fc5aa877d3ad9 |
| 2027-01-01 03:05:03 | 2027-01-01 03:06:55 | `test-engineer` | 4 | REPROVADO | ad6d58dcdcdbe2dc8 |
| 2027-01-01 03:07:23 | 2027-01-01 03:08:10 | `test-engineer` | 5 | APROVADO | ace86dc8cfcd16ebc |
