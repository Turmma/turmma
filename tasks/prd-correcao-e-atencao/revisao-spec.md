# Revisão de spec — correcao-e-atencao

**Subagentes obrigatórios:** `test-engineer`, `revisor-geral`, `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`, `infra-guardian`, `frontend-reviewer`, `pedagogia-reviewer`

## Rodada 1 — 01/12/2026

**Veredito: REPROVADA**

| Revisor | Veredito | Bloqueantes |
|---|---|---|
| `test-engineer` | REPROVADO | 15 |
| `revisor-geral` | REPROVADO | 5 |
| `tenancy-guardian` | REPROVADO | 2 |
| `privacy-guardian` | REPROVADO | 2 |
| `conformidade-reviewer` | REPROVADO | 2 |
| `infra-guardian` | REPROVADO | 2 |
| `frontend-reviewer` | AJUSTES NECESSÁRIOS | 3 |
| `pedagogia-reviewer` | AJUSTES NECESSÁRIOS | 2 |

### Correções exigidas na Tech Spec

**Desenho (o Joaquim decide um):**
- PRD §10.2 e Tech Spec §3, §5.1: os motivos `mais_de_uma_certa` e `nenhuma_certa` não têm desfecho, porque o gabarito
  corrigido é sempre uma alternativa (`pedagogia-reviewer` 1)

**Travas e corridas:**
- §5.1, §7c: a aplicação aberta trava em `for share`, e não em `for update`: a resposta da prova de outra turma não espera
  a correção; a §7c diz que a prova é tocada; cenário de resposta concorrente (`infra-guardian` 1, `revisor-geral` 3)
- §5.5: contestar trava a aplicação em `for share`; a contestação da questão cujo gabarito efetivo já difere do lote
  aprovado nasce aceita, ligada ao último `gabarito_corrigido`; cenário em sequência e corrida (`infra-guardian` 2,
  `revisor-geral` 5, `test-engineer` 13)

**Leitores do estado e do gabarito:**
- §5.8: a Semana (`semana.repository.ts`, `semana.ts:53`), o arquivo do titular (`leitura-do-titular.ts:391`, o rótulo
  do substituído), `loteMaisNovo` e `loteDaAplicacao` (qual lote a tela mostra com aprovado e recorrigido) (`revisor-geral` 1)
- §5.7: a versão adaptada (`conferencia.ts:58`, `adaptacao.command.ts:37`), a explicação da questão corrigida e a
  visualização do artefato (`ConteudoDoArtefato.tsx`) (`revisor-geral` 2, `conformidade-reviewer` 1)
- §5.2: a exclusão da própria aplicação vale também no histórico da abertura do destaque (`revisor-geral` 4)
- §4: o sinal de lote desatualizado no contrato, para o "Corrigir de novo" (`test-engineer` 7)

**Isolamento e dado pessoal:**
- §5.1, §5.5, §5.6: alcance antes de qualquer conferência de valor ou estado; os testes de quem está de fora usam a entrada
  que daria o código específico (`tenancy-guardian` 1)
- §3: `id uuid default uuidv7()` nas duas tabelas (`tenancy-guardian` 2)
- §4: o `apresentado.recorrecao` guarda só questões, `substitui` e a contagem de quem mudou; o antes e agora por aluno só na
  leitura (`privacy-guardian` 1)
- §3, §7, `docs/lgpd.md`: `gabarito_corrigido` como `registro_de_decisao` (vigência + 5 anos, autor só pelo id)
  (`privacy-guardian` 2)

**Tela:**
- §9: carregando, erro e vazio de cada tela nova; o diálogo durante a recorreção; a tabela código → frase → ação; a recusa
  mostra aluno e questão; a lista de quem mudou recolhida, com teto; e2e com throttling (`frontend-reviewer` 1 a 3)
- §9: o texto ao aluno segue o estado do lote (aceita com o lote pendente, rejeitado, suspenso, reaprovado); o aviso ao aluno
  cujo resultado mudou sem contestar (`pedagogia-reviewer` 2)

**Cenários** (`test-engineer` 1 a 6, 8 a 12, 14, 15; `conformidade-reviewer` 2): escola sem ano em curso em cada rota;
vínculo encerrado ao lado de um aberto; `GET …/gabarito`; `sem_lote` e `:id` sem lote; as auditorias gravadas; destaques
reabertos; contagem de abertas; duas correções antes de reaprovar; a mesma questão duas vezes, em sequência e em paralelo;
recusar o decidido; as mutações das corridas de aprovar duas vezes e de rejeitar; o limite por aluno com o mesmo IP; a
linha de isolamento cuja mutação não derruba.

### Recomendações
- `quaseTodosErraram` como pista de gabarito suspeito (`pedagogia-reviewer`)
- Medida da duração da correção por escola; `GET …/contestacoes` com teto declarado; índices `CONCURRENTLY` ou o tamanho
  das tabelas (`infra-guardian`)
- Métricas do PRD §9 só por escola e artefato; a contestação fora do Tutor, do Analista e de indicador (`conformidade-reviewer`)
- O `geradoPorIa` da governança sem o recorrigido (`conformidade-reviewer`, `revisor-geral`)
- Prova no papel com versões na recorreção; eliminação leva a contestação; justificativa de 501 (`test-engineer`)

## Rodadas 2 a 5 — 01/12/2026

**Decisões do Joaquim na revisão:** a contestação tem um motivo só, com a alternativa que o aluno acha certa (PRD RF3,
§10.2; a anulação de questão foi para o `TODO.md`); corrigir o gabarito aceita só as contestações que marcaram a
alternativa nova, e as outras seguem abertas para o professor responder (PRD RF4, §7, §10.4).

| Rodada | Reprovou | Bloqueante | Correção |
|---|---|---|---|
| 2 | `tenancy-guardian` | o aluno de fora descobriria o gabarito pela conferência da alternativa | `cenarios.md` §2, com a alternativa do gabarito como entrada |
| 2 | `test-engineer`, `conformidade-reviewer`, `revisor-geral` | a contestação aceita sem olhar a alternativa; a cláusula `where estado = 'aberta'` do aceitar sem mutação; o corte do histórico diferente no recálculo e na abertura | a decisão do RF4; mutações em `cenarios.md` §1 e §3; `antes = criadaEm` nos dois (§5.2) |
| 3 | `revisor-geral` | o histórico com corte perdia o lote substituído no meio (D56) | o corte lê o lote aprovado naquele instante (§5.2, §5.8) |
| 4 | `revisor-geral` | o `vigente` não separava as frases ao aluno | a `situacao` calculada no servidor (§4, §5.5), uma frase por valor (`cenarios.md` §4) |

**Veredito: APROVADA** (rodada 5). Aprovaram: `frontend-reviewer` (2), `privacy-guardian` (2), `infra-guardian` (2),
`tenancy-guardian` (3), `conformidade-reviewer` (3), `test-engineer` (3), `pedagogia-reviewer` (3), `revisor-geral` (5).

### Recomendações que vão às tarefas
- A lista de quem mudou é a do lote; virtualizada se passar de ~60 linhas; e2e `chromebook` com ela aberta (`frontend-reviewer`)
- A contagem de abertas das turmas sem vínculo nunca desce a questão e alternativa (`tenancy-guardian`)
- Na corrida contestar × corrigir, a correção presa depois do `update` que aceita (`test-engineer`, já em `cenarios.md` §3)
- A AIA, etapa 6, registra que a mudança não é empurrada ao aluno (`pedagogia-reviewer`)
- Gravar se a lista de quem mudou foi aberta, como reforço de D56 (`conformidade-reviewer`, não exigido)

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-01 12:16:56 | 2026-12-01 12:17:29 | `frontend-reviewer` | 1 | AJUSTES NECESSÁRIOS | a2c29134b5960d595 |
| 2026-12-01 12:16:58 | 2026-12-01 12:17:46 | `pedagogia-reviewer` | 1 | AJUSTES NECESSÁRIOS | a12406b12ca4baa1f |
| 2026-12-01 12:16:45 | 2026-12-01 12:18:36 | `tenancy-guardian` | 1 | REPROVADO | a28202b54d696e970 |
| 2026-12-01 12:16:48 | 2026-12-01 12:19:06 | `privacy-guardian` | 1 | REPROVADO | a148c86ac281241ff |
| 2026-12-01 12:16:51 | 2026-12-01 12:19:27 | `conformidade-reviewer` | 1 | REPROVADO | a5451781691868dc7 |
| 2026-12-01 12:16:53 | 2026-12-01 12:19:39 | `infra-guardian` | 1 | REPROVADO | ab27e28511ce7629d |
| 2026-12-01 12:16:40 | 2026-12-01 12:20:52 | `test-engineer` | 1 | REPROVADO | ac80b7b6bb6cfd01b |
| 2026-12-01 12:16:43 | 2026-12-01 12:21:49 | `revisor-geral` | 1 | REPROVADO | a6216c054750362c3 |
| 2026-12-01 12:27:59 | 2026-12-01 12:28:19 | `frontend-reviewer` | 2 | APROVADO | a0f5fa8ae408df61a |
| 2026-12-01 12:28:03 | 2026-12-01 12:28:30 | `pedagogia-reviewer` | 2 | APROVADO | aa7ba8907797daad3 |
| 2026-12-01 12:27:49 | 2026-12-01 12:28:47 | `privacy-guardian` | 2 | APROVADO | a609cd2b5cabe698d |
| 2026-12-01 12:27:55 | 2026-12-01 12:28:54 | `infra-guardian` | 2 | APROVADO | a9b6ef1bdd7dcc8f4 |
| 2026-12-01 12:27:45 | 2026-12-01 12:28:58 | `tenancy-guardian` | 2 | REPROVADO | a0431c2e497782abb |
| 2026-12-01 12:27:38 | 2026-12-01 12:29:37 | `test-engineer` | 2 | REPROVADO | abc738745f56fc91f |
| 2026-12-01 12:27:52 | 2026-12-01 12:29:40 | `conformidade-reviewer` | 2 | REPROVADO | a20406a1b1e85b7b0 |
| 2026-12-01 12:27:42 | 2026-12-01 12:30:29 | `revisor-geral` | 2 | REPROVADO | ae671de013cfe786e |
| 2026-12-01 12:39:27 | 2026-12-01 12:39:48 | `pedagogia-reviewer` | 3 | APROVADO | aaaf9939c227716b8 |
| 2026-12-01 12:39:12 | 2026-12-01 12:39:50 | `tenancy-guardian` | 3 | APROVADO | af529ba7e8df43f68 |
| 2026-12-01 12:39:20 | 2026-12-01 12:40:18 | `conformidade-reviewer` | 3 | APROVADO | a853f929ab6d2723d |
| 2026-12-01 12:39:16 | 2026-12-01 12:40:30 | `test-engineer` | 3 | APROVADO | ac242ebb271307325 |
| 2026-12-01 12:39:23 | 2026-12-01 12:41:17 | `revisor-geral` | 3 | REPROVADO | a7d43397724d3210f |
| 2026-12-01 12:42:17 | 2026-12-01 12:44:01 | `revisor-geral` | 4 | REPROVADO | a638383500208189a |
| 2026-12-01 12:45:08 | 2026-12-01 12:46:04 | `revisor-geral` | 5 | APROVADO | ad20c2ff0cc9d8775 |
