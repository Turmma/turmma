# Tarefa 2.0 — Contratos e matriz; o professor escreve à mão e edita até aplicar ou adaptar

**Funcionalidade:** discursiva-e-redacao · **Depende de:** 1.0
**Subagentes obrigatórios:** `tenancy-guardian`, `conformidade-reviewer`, `llm-integrator`, `privacy-guardian`, `infra-guardian`
**Porte:** grande

## Objetivo

O professor escreve à mão uma redação ou discursivas, ou as acrescenta a uma atividade gerada, e edita até aplicar ou adaptar;
a adaptação as copia sem o modelo. Todos os contratos da F6c ficam em `packages/shared`.

## Contexto necessário

- `techspec.md` §3 (conteúdo), §4 (todas as linhas: os contratos são todos daqui), §5.1, §7b(d) (a última frase), §11 (60.1)
- `prd.md` RF1, RF2, RF3a, RF4, RF7 (a rubrica fixa), §6
- `cenarios.md` §1 (RF1 a RF4, RF7 "o `PUT` é `CONFLITO`"), §2 (as duas rotas de escrita), §3 ("Edição × aplicar",
  "Edição × adaptação")
- `.claude/rules/10`, `70` (2a, 3), `30` (a adaptação chama modelo)
- Código: `apps/api/src/artefato/artefato.service.ts` (`lockArtefatoParaTrocar`, o modelo da trava e da recusa);
  `artefato.repository.ts:108-120` (`lockParaTrocar`); `adaptacao.command.ts` e
  `conferencia.ts` (`exigirAdaptacaoFiel`); `atividade-aplicada.repository.ts:273` (o `aplicar` e o vínculo);
  `packages/shared/src/permissao/matriz.ts:144-170`

## Subtarefas

- [x] 2.1 — `packages/shared/src/assistente/conteudo.ts`: `discursivas`, `rubrica`, `questoes` com `min(0)`, total de 1 a 20,
  a `redacao` sozinha, `textoMotivador` só na redação, os limites da §3; a função
  que conta caracteres por pontos de código, que a API (5.0) e o web (12.0) usam
- [x] 2.2 — Os contratos de todas as rotas da §4 (entrada e saída, inclusive `apresentado.discursivas`, `discursivasPendentes`
  e as `discursivas` de `meu-diagnostico`); os erros `TEXTO_ACIMA_DO_LIMITE`, `NIVEL_INVALIDO`, `DISCURSIVAS_PENDENTES` e
  `MODO_INVALIDO`, com a frase; as ações novas da matriz, uma por rota nova, e o `matriz.test.ts`
- [x] 2.3 — `POST /v1/artefatos/a-mao` e `PUT /v1/artefatos/:id/discursivas`, com o artefato `for update`, o alcance da troca de
  habilidade, o total conferido também na rota, `CONFLITO` se aplicado ou adaptado; o artefato à mão sem `AgentSignature` na
  resposta (o que o web lê para não mostrar o selo)
- [x] 2.4 — O `aplicar` e o `concluir` da adaptação travam o artefato `for update`; a adaptação copia as discursivas do artefato
  relido sob a trava, sem mandá-las ao modelo; a atividade à mão aplica sem entrega, a adaptada segue exigindo a aprovada
  (as duas travas já existiam; o `atividade-aplicada.service.ts` não mudou, e as corridas provam as duas)
- [x] 2.5 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `packages/shared/src/assistente/conteudo.ts` | alterado |
| `packages/shared/src/assistente/discursiva.test.ts` | novo |
| `packages/shared/src/atividade/discursiva.ts` | novo |
| `packages/shared/src/atividade/correcao.ts` `packages/shared/src/atividade/prova.ts` `packages/shared/src/atividade/atividade-aplicada.ts` | alterado |
| `packages/shared/src/errors/error-code.ts` `packages/shared/src/errors/messages.ts` `packages/shared/src/index.ts` | alterado |
| `packages/shared/src/permissao/matriz.ts` `packages/shared/src/permissao/matriz.expectativa.ts` `packages/shared/src/permissao/matriz.test.ts` | alterado |
| `apps/api/src/artefato/artefato.controller.ts` `apps/api/src/artefato/artefato.service.ts` | alterado |
| `apps/api/src/artefato/artefato.repository.ts` `apps/api/src/artefato/adaptacao.command.ts` | alterado |
| `apps/api/src/atividade/atividade-aplicada/atividade-aplicada.service.ts` | alterado |
| `apps/api/src/artefato/discursiva-a-mao.int.test.ts` | novo |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| 3 objetivas e 2 discursivas; 21 no total; 0 e 0 | unidade | RF1 | `max(20)` só em `questoes` passa 21 | `discursiva.test.ts` › aceita 3 objetivas e 2 discursivas, e de 1 a 20 itens somados; › recusa 21 itens somados; › recusa a atividade sem item nenhum |
| limite 1.500, 1.501, 99; redação 5.000 e 5.001 | unidade | RF1, RF2 | os dois lados | `discursiva.test.ts` › o limite de caracteres da discursiva vai de 100 a 1.500, e o da redação, de 500 a 5.000 |
| a função de contagem | unidade | um emoji conta 1; 1.500 emojis passam, 1.501 recusados; acento composto ("e" + acento) conta como a §3 decide, escrito no teste | contar `length` deixa vermelho | `discursiva.test.ts` › conta pontos de código; › a devolutiva se mede pela mesma contagem (a recusa do texto do aluno pela rota é da 5.0) |
| redação com objetiva; redação com 2 itens | unidade | RF2 | | `discursiva.test.ts` › a redação vem sozinha |
| rubrica 0 e 7 critérios; nível com 1 e 7; 5 × 6 de "0" a "200" | unidade | RF4 | | `discursiva.test.ts` › tem de 1 a 6 critérios, cada um com 2 a 6 níveis |
| rota: 15 objetivas e `PUT` de 6 discursivas | integração | a soma conferida na rota | 15 e 5 passam | `discursiva-a-mao.int.test.ts` › a soma é conferida na rota |
| rota: redação num artefato com objetivas | integração | recusa | | `discursiva-a-mao.int.test.ts` › a redação numa atividade com objetivas; › a redação entra sozinha |
| rota: `textoMotivador` numa discursiva comum | integração | recusa | | `discursiva-a-mao.int.test.ts` › a redação numa atividade com objetivas (no `PUT`); › o texto motivador numa discursiva comum, a habilidade fora do recorte e o campo a mais (no `POST`) |
| `PUT` antes de aplicar; depois de aplicar; depois de adaptar | integração | RF3a, RF7 | nada muda nos dois `CONFLITO` | `discursiva-a-mao.int.test.ts` › antes de aplicar a lista inteira substitui a gravada; › depois de adaptar é CONFLITO |
| `PUT` num plano de aula | integração | recusa | | `discursiva-a-mao.int.test.ts` › a redação numa atividade com objetivas (o plano de aula) |
| adaptada de uma mista | integração | discursivas iguais | o adaptador falso não recebe nenhum enunciado de discursiva | `discursiva-a-mao.int.test.ts` › a versão adaptada de uma atividade mista leva as discursivas iguais |
| gerada com a adaptada pendente, com discursiva acrescentada | integração | aplicar segue recusado | a à mão aplica sem entrega | `discursiva-a-mao.int.test.ts` › a escrita à mão aplica sem entrega; a versão adaptada |
| edição × aplicar, nas duas ordens | integração | a trava | `esperarNaTrava` no `for update` do artefato | `discursiva-a-mao.int.test.ts` › a edição que chegou primeiro segura o artefato: a aplicação espera; › a aplicação que chegou primeiro segura o artefato |
| edição × adaptação, nas duas ordens | integração | copia as novas; ou `CONFLITO` | copiar do lido no `preparar` deixa vermelho | `discursiva-a-mao.int.test.ts` › a edição que chegou primeiro segura o artefato %s: a conclusão da adaptação espera (mista e só de discursivas); › a adaptação que chegou primeiro segura o artefato (antes e depois do insert) |
| isolamento das duas rotas, cada caso de `cenarios.md` §2 e o colega da mesma turma | integração | 404 igual, nada gravado | | `discursiva-a-mao.int.test.ts` › a outra escola; › o ano letivo anterior; › a escola sem ano letivo em curso; › na própria escola: sem vínculo na turma; › o artefato do colega; › a coordenação e o aluno |
| o sinal de escrito à mão na resposta | integração | o à mão marcado | o gerado com discursiva acrescentada, não | `discursiva-a-mao.int.test.ts` › as discursivas viram uma atividade sem objetiva (resposta e lista); › numa atividade gerada, acrescenta e tira discursivas; › a atividade sem objetiva ganha a versão (a versão do à mão) |
| log da escrita | integração | só ids, sem enunciado nem rubrica; ou nenhum log novo, dito no plano | | `discursiva-a-mao.int.test.ts` › a escrita não leva enunciado, rubrica nem título ao log nem à auditoria (nenhum log nem auditoria novos) |
| clique duplo no `a-mao`; a chave repetida, a do colega, a mesma noutra escola (ordem da rodada 1) | integração | um artefato por chave | `on conflict` tirado dá 500; a busca sem o autor entrega o id ao colega | `discursiva-a-mao.int.test.ts` › clique duplo: dois POST a-mao com a mesma chave em Promise.all; › a chave repetida pela mesma pessoa responde o já gravado |
| as habilidades numa consulta; o código que a tabela não devolve (ordem da rodada 1) | integração e unidade | uma leitura da BNCC por escrita | ler uma a uma deixa vermelho | `discursiva-a-mao.int.test.ts` › as habilidades das discursivas são lidas numa consulta só; › o código do recorte que a tabela da BNCC não devolve; `habilidades-do-recorte.test.ts` › é lido numa leitura só; › sem código, a BNCC nem é consultada |
| matriz | unidade | as ações novas, `nunca` nos outros papéis | | `matriz.test.ts` › discursiva-e-redacao 2.0: escrever à mão; › MVP: as sessenta e oito rotas |

## Como testar

- Modelo inteiro: `apps/api/test/troca-de-habilidade.int.test.ts` — `› o artefato já aplicado é CONFLITO…` (283), `› …versão
  adaptada… é CONFLITO` (293), `› P6a…` (444) e `› P6b…` (465) para as corridas, e os casos 225, 234, 246 para o isolamento.
- Adaptação: `apps/api/src/artefato/artefato.int.test.ts › a adaptação leva ao modelo só o que foi pedido…` (528).
- Montagem: `apps/api/test/atividade.fixture.ts` (`criarAtividade`, `criarVersaoAdaptada`, `aplicarAtividade`).
- Corrida: `apps/api/test/write-block-trigger.ts` (`esperarNaTrava`; o padrão não contém `for update`).
- Comando: `npx vitest run --project integracao apps/api/src/artefato/discursiva-a-mao.int.test.ts` e
  `npx vitest run packages/shared/src/assistente/discursiva.test.ts`.
- Sem tela.

## Autoconferência

As 13 perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas no plano antes de codar.

## Fora do escopo desta tarefa

PDF (3.0); aplicar e a prova (4.0); as rotas de 5.0 a 9.0, que usam os contratos daqui; a tela (11.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec (`techspec.md` §, id do `cenarios.md`, documento da seção 11) |
|---|---|---|
| A atividade sem objetiva (só discursivas, ou redação) ganha a versão adaptada sem chamar o modelo, com a entrega pendente e sem linha de consumo | a discursiva não vai ao modelo (D55), e sem objetiva não há o que mandar | `techspec.md` §5.1; `cenarios.md` §1, linha RF3a "A atividade sem objetiva ganha a versão adaptada sem chamar o modelo"; `docs/aia/adaptacao.md` |
| O `genero` é obrigatório na redação e opcional na discursiva comum | o RF2 dá à redação tema e gênero | `techspec.md` §3; `cenarios.md` §1, linha RF2 "Redação sem gênero" |
| `POST /v1/artefatos/a-mao` e `PUT /v1/artefatos/:id/discursivas` leem corpo de até 1 MB; as demais rotas fora da planilha seguem em 100 KB | 20 discursivas com a rubrica no teto do contrato passam de 100 KB | `techspec.md` §4; `cenarios.md` §1, linha RF1 "As duas rotas de escrita gravam 20 discursivas" |

## Mutações

--faltando: 4 linhas (150 blocos, 11 motivos)

As quatro linhas que a ferramenta ainda lista são as do primeiro, do terceiro, do sexto e do sétimo motivo abaixo.

Sem bloco próprio, com o motivo:

- `if (criado === undefined) throw new InvariantException('artefato não criado')` (`create`): o insert sem `on conflict` sempre devolve a linha ou lança; é a mesma invariante de antes, que mudou de linha.
- `this.#noAlcance()` (`porChaveDeEnvio`): `read(id)`, logo depois, aplica o mesmo alcance, e o autor já prende a escola; sem ele a resposta é a mesma.
- `uniqueIndex('artefato_chave_de_envio_unica')` (schema): quem cria o índice é a migration `0076`, de que o banco de teste nasce; mutar o schema não muda o banco, e o índice é provado pelo clique duplo e pela mesma chave noutra escola.
- `eq(artefato.criadoPor, requestSessao().usuarioId)` (`lockParaTrocar`): `recorteDoArtefato`, na mesma transação, também exige o dono; tirar uma das duas não deixa teste vermelho, e a proteção dupla fica.
- `eq(disciplina.escolaId, turma.escolaId)` (`turmaComDisciplina`): o vínculo confirmado, exigido na mesma consulta, já prende a disciplina à escola; está ali pelo escopo (regra 10, item 5).
- `if (recorte === undefined)` (`escreverDiscursivas`): `lockParaTrocar`, na linha acima e na mesma transação, já exige o mesmo alcance e mais o dono; a linha está ali para o tipo.
- `if (conteudo.tipo !== 'atividade_objetiva')` (`escreverDiscursivas`): sem ele o plano de aula cai em `atividadeValida`, com o mesmo `ENTRADA_INVALIDA`; a linha estreita o tipo antes de espalhar o conteúdo.
- `eq(artefatoDeOrigem.escolaId, artefato.escolaId)` e `eq(artefatoDeOrigem.anoLetivoId, artefato.anoLetivoId)` (junção com a origem): a FK composta `artefato_origem_da_turma_fk` já põe a origem na mesma escola, ano e turma, e o id é único; estão ali pelo escopo (regra 10) e pelo prefixo do índice.
- `execucaoId: novo.execucaoId ?? null`: o `??` sozinho não muda o que se grava (o Drizzle grava o padrão da coluna, que é nulo, no `undefined`); o bloco prova que o valor passado é o gravado.
- O `conteudoDeAtividadeDoModeloSchema.safeParse(saida)` do `concluir` da adaptação: a saída já passou pelo mesmo esquema no gateway (`esquemaDeSaida`, com bloco); é a segunda conferência.
- Os quatro status dos erros novos (`domain.exception.ts`): nenhuma rota desta tarefa os lança; a 5.0 a 9.0 provam cada um.

```mutacao
arquivo: apps/api/src/artefato/adaptacao.command.ts
teste: apps/api/src/artefato/discursiva-a-mao.int.test.ts › a atividade sem objetiva ganha a versão sem chamar o modelo
- return { entrada: { conteudo: objetivas, adaptacao }, lido: { original, adaptacao, artefatoId: origem.id }, ...(original.questoes.length === 0 ? { semModelo: true as const } : {}) }
+ return { entrada: { conteudo: objetivas, adaptacao }, lido: { original, adaptacao, artefatoId: origem.id } }
```

```mutacao
arquivo: apps/api/src/artefato/adaptacao.command.ts
teste: apps/api/src/artefato/discursiva-a-mao.int.test.ts › a versão adaptada de uma atividade mista leva as discursivas iguais
- return { entrada: { conteudo: objetivas, adaptacao }, lido: { original, adaptacao, artefatoId: origem.id }, ...(original.questoes.length === 0 ? { semModelo: true as const } : {}) }
+ return { entrada: { conteudo: objetivas, adaptacao }, lido: { original, adaptacao, artefatoId: origem.id }, ...(original.questoes.length >= 0 ? { semModelo: true as const } : {}) }
```

```mutacao
arquivo: apps/api/src/artefato/adaptacao.command.ts
teste: apps/api/src/artefato/discursiva-a-mao.int.test.ts › a versão adaptada de uma atividade mista leva as discursivas iguais
- const objetivas = { tipo: original.tipo, titulo: original.titulo, questoes: original.questoes }
+ const objetivas = original
```

```mutacao
arquivo: apps/api/src/artefato/adaptacao.command.ts
teste: apps/api/src/artefato/discursiva-a-mao.int.test.ts › a versão adaptada de uma atividade mista leva as discursivas iguais
- return this.#saveVersao(tx, origem, { ...objetivas, ...(doModelo.discursivas === undefined ? {} : { discursivas: doModelo.discursivas }) }, execucaoId)
+ return this.#saveVersao(tx, origem, objetivas, execucaoId)
```

```mutacao
arquivo: apps/api/src/artefato/adaptacao.command.ts
teste: apps/api/src/artefato/discursiva-a-mao.int.test.ts › a conclusão da adaptação espera e a versão copia as discursivas novas
- return this.#saveVersao(tx, origem, { ...objetivas, ...(doModelo.discursivas === undefined ? {} : { discursivas: doModelo.discursivas }) }, execucaoId)
+ return this.#saveVersao(tx, origem, { ...objetivas, ...(doModelo.discursivas === undefined ? {} : { discursivas: lido.original.discursivas }) }, execucaoId)
```

```mutacao
arquivo: apps/api/src/artefato/adaptacao.command.ts
teste: apps/api/src/artefato/discursiva-a-mao.int.test.ts › a conclusão da adaptação espera e a versão copia as discursivas novas
- const doProfessor = atividadeOriginal(origem)
+ const doProfessor = lido.original
```

```mutacao
arquivo: apps/api/src/artefato/adaptacao.command.ts
teste: apps/api/src/artefato/discursiva-a-mao.int.test.ts › a atividade sem objetiva ganha a versão sem chamar o modelo
- return this.#saveVersao(tx, origem, { ...doProfessor, titulo: tituloDaVersaoAdaptada(doProfessor.titulo), adaptacao: lido.adaptacao }, execucaoId)
+ return this.#saveVersao(tx, origem, { ...doProfessor, adaptacao: lido.adaptacao }, execucaoId)
```

```mutacao
arquivo: apps/api/src/artefato/adaptacao.command.ts
teste: apps/api/src/artefato/discursiva-a-mao.int.test.ts › a atividade sem objetiva ganha a versão sem chamar o modelo
- return this.#saveVersao(tx, origem, { ...doProfessor, titulo: tituloDaVersaoAdaptada(doProfessor.titulo), adaptacao: lido.adaptacao }, execucaoId)
+ return this.#saveVersao(tx, origem, { ...doProfessor, titulo: tituloDaVersaoAdaptada(doProfessor.titulo) }, execucaoId)
```

```mutacao
arquivo: apps/api/src/artefato/adaptacao.command.ts
teste: apps/api/src/artefato/discursiva-a-mao.int.test.ts › parada before do insert
- const origem = await new ArtefatoRepository(tx).porIdTravado(lido.artefatoId)
+ const origem = await new ArtefatoRepository(tx).porId(lido.artefatoId)
```

```mutacao
arquivo: apps/api/src/artefato/adaptacao.command.ts
teste: apps/api/src/artefato/artefato.int.test.ts › o artefato de origem que some entre o modelo e a gravação é NAO_ENCONTRADO
  const origem = await new ArtefatoRepository(tx).porIdTravado(lido.artefatoId)
- if (origem === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
+ if (origem === undefined) throw new DomainException(ErrorCode.CONFLITO)
```

```mutacao
arquivo: packages/core/src/ia/tasks/adaptar-atividade.ts
teste: packages/core/src/ia/tasks/tarefas.test.ts › a entrada da adaptação recusa a atividade com discursiva
falha: .toBe(false)
- conteudo: conteudoDeAtividadeDoModeloSchema,
+ conteudo: z.any(),
```

```mutacao
arquivo: packages/core/src/ia/tasks/adaptar-atividade.ts
teste: packages/core/src/ia/tasks/tarefas.test.ts › a saída da adaptação com discursiva é recusada
falha: .toBe(false)
- esquemaDeSaida: conteudoDeAtividadeDoModeloSchema,
+ esquemaDeSaida: z.any(),
```

```mutacao
arquivo: packages/core/src/ia/tasks/gerar-atividade-objetiva.ts
teste: packages/core/src/ia/tasks/tarefas.test.ts › a saída da geração com discursiva é recusada
falha: .toBe(false)
- esquemaDeSaida: conteudoDeAtividadeDoModeloSchema,
+ esquemaDeSaida: z.any(),
```

```mutacao
arquivo: packages/core/src/ia/tasks/adaptar-atividade.ts
teste: packages/core/src/ia/tasks/tarefas.test.ts › o título da versão adaptada leva a marca
falha: toBeLessThanOrEqual(160)
- return cortar(`${titulo} (versão adaptada)`, 160)
+ return `${titulo} (versão adaptada)`
```

```mutacao
arquivo: apps/api/src/artefato/artefato.repository.ts
teste: apps/api/src/artefato/discursiva-a-mao.int.test.ts › a atividade sem objetiva ganha a versão sem chamar o modelo
- .leftJoin(artefatoDeOrigem, and(eq(artefatoDeOrigem.escolaId, artefato.escolaId), eq(artefatoDeOrigem.anoLetivoId, artefato.anoLetivoId), eq(artefatoDeOrigem.id, artefato.origemId)))
+ .leftJoin(artefatoDeOrigem, and(eq(artefatoDeOrigem.escolaId, artefato.escolaId), eq(artefatoDeOrigem.anoLetivoId, artefato.anoLetivoId)))
```

```mutacao
arquivo: apps/api/src/artefato/artefato.repository.ts
teste: apps/api/src/artefato/discursiva-a-mao.int.test.ts › as discursivas viram uma atividade sem objetiva
- escritoAMao: sql<boolean>`case when ${artefato.origemId} is null then ${artefato.execucaoId} is null else ${artefatoDeOrigem.execucaoId} is null end`,
+ escritoAMao: sql<boolean>`case when ${artefato.origemId} is null then false else ${artefatoDeOrigem.execucaoId} is null end`,
```

```mutacao
arquivo: apps/api/src/artefato/artefato.repository.ts
teste: apps/api/src/artefato/discursiva-a-mao.int.test.ts › a atividade sem objetiva ganha a versão sem chamar o modelo
- escritoAMao: sql<boolean>`case when ${artefato.origemId} is null then ${artefato.execucaoId} is null else ${artefatoDeOrigem.execucaoId} is null end`,
+ escritoAMao: sql<boolean>`case when ${artefato.origemId} is null then ${artefato.execucaoId} is null else ${artefato.execucaoId} is null end`,
```

```mutacao
arquivo: apps/api/src/artefato/artefato.repository.ts
teste: apps/api/src/artefato/discursiva-a-mao.int.test.ts › a versão adaptada de uma atividade mista leva as discursivas iguais
- escritoAMao: sql<boolean>`case when ${artefato.origemId} is null then ${artefato.execucaoId} is null else ${artefatoDeOrigem.execucaoId} is null end`,
+ escritoAMao: sql<boolean>`case when ${artefato.origemId} is null then ${artefato.execucaoId} is null else true end`,
```

```mutacao
arquivo: apps/api/src/artefato/artefato.repository.ts
teste: apps/api/src/artefato/discursiva-a-mao.int.test.ts › numa atividade gerada, acrescenta e tira discursivas sem mexer nas objetivas
- execucaoId: novo.execucaoId ?? null,
+ execucaoId: null,
```

```mutacao
arquivo: apps/api/src/artefato/artefato.repository.ts
teste: apps/api/src/artefato/discursiva-a-mao.int.test.ts › a aplicação que chegou primeiro segura o artefato
  .where(and(this.#noAlcance(), eq(artefato.id, id), eq(artefato.criadoPor, requestSessao().usuarioId)))
- .for('update', { of: artefato })
```

```mutacao
arquivo: apps/api/src/artefato/artefato.service.ts
teste: apps/api/src/artefato/discursiva-a-mao.int.test.ts › as discursivas viram uma atividade sem objetiva
- escritoAMao: lido.escritoAMao,
+ escritoAMao: false,
```

```mutacao
arquivo: apps/api/src/artefato/artefato.service.ts
teste: apps/api/src/artefato/discursiva-a-mao.int.test.ts › as discursivas viram uma atividade sem objetiva
- return { ...escrita, habilidade: { codigo, descricao } }
+ return { ...escrita, habilidade: null }
```

```mutacao
arquivo: apps/api/src/artefato/artefato.service.ts
teste: apps/api/src/artefato/discursiva-a-mao.int.test.ts › o texto motivador numa discursiva comum, a habilidade fora do recorte e o campo a mais
- for (const codigo of codigos) exigirCodigoDoRecorte(recorte, codigo)
+ void codigos
```

```mutacao
arquivo: apps/api/src/artefato/artefato.service.ts
teste: apps/api/src/artefato/discursiva-a-mao.int.test.ts › a soma é conferida na rota
- if (!conferida.success) throw new DomainException(ErrorCode.ENTRADA_INVALIDA)
- return conferida.data
+ return montada
```

```mutacao
arquivo: apps/api/src/artefato/artefato.service.ts
teste: apps/api/src/artefato/discursiva-a-mao.int.test.ts › na própria escola: sem vínculo na turma
- if (daTurma === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
+ if (daTurma === undefined) throw new DomainException(ErrorCode.CONFLITO)
```

```mutacao
arquivo: apps/api/src/artefato/artefato.service.ts
teste: apps/api/src/artefato/discursiva-a-mao.int.test.ts › as discursivas viram uma atividade sem objetiva
- const discursivas = await discursivasDoRecorte(new BnccRepository(tx), { componente: daTurma.componente, series: [daTurma.serie] }, pedido.discursivas)
+ const discursivas = await discursivasDoRecorte(new BnccRepository(tx), { componente: null, series: [daTurma.serie] }, pedido.discursivas)
```

```mutacao
arquivo: apps/api/src/artefato/artefato.service.ts
teste: apps/api/src/artefato/discursiva-a-mao.int.test.ts › as discursivas viram uma atividade sem objetiva
- const discursivas = await discursivasDoRecorte(new BnccRepository(tx), { componente: daTurma.componente, series: [daTurma.serie] }, pedido.discursivas)
+ const discursivas = await discursivasDoRecorte(new BnccRepository(tx), { componente: daTurma.componente, series: [] }, pedido.discursivas)
```

```mutacao
arquivo: apps/api/src/assistente/turma-do-professor.repository.ts
teste: apps/api/src/artefato/discursiva-a-mao.int.test.ts › as discursivas viram uma atividade sem objetiva
- return linha === undefined ? undefined : { serieId: linha.serieId, serie: { etapa: linha.etapa, ano: linha.ano }, disciplina: linha.disciplina, componente: linha.componente }
+ return linha === undefined ? undefined : { serieId: linha.serieId, serie: { etapa: linha.etapa, ano: linha.ano }, disciplina: linha.disciplina, componente: null }
```

```mutacao
arquivo: apps/api/src/artefato/artefato.service.ts
teste: apps/api/src/artefato/discursiva-a-mao.int.test.ts › o artefato do colega da mesma turma e disciplina não se edita
- if (alvo === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
+ if (alvo === undefined) throw new DomainException(ErrorCode.CONFLITO)
  const recorte = await new SecoesRepository(tx).recorteDoArtefato(id)
```

```mutacao
arquivo: apps/api/src/artefato/artefato.service.ts
teste: apps/api/src/artefato/discursiva-a-mao.int.test.ts › numa atividade gerada, acrescenta e tira discursivas sem mexer nas objetivas
- const novo = atividadeValida({ ...conteudo, discursivas: discursivas.length === 0 ? undefined : discursivas })
+ const novo = atividadeValida({ ...conteudo, discursivas })
```

```mutacao
arquivo: apps/api/src/artefato/artefato.service.ts
teste: apps/api/src/artefato/discursiva-a-mao.int.test.ts › depois de adaptar é CONFLITO, no original e na versão
  const novo = atividadeValida({ ...conteudo, discursivas: discursivas.length === 0 ? undefined : discursivas })
- if (alvo.origemId !== null || (await artefatos.hasAplicacaoOuVersao(id))) throw new DomainException(ErrorCode.CONFLITO)
+ if ((await artefatos.hasAplicacaoOuVersao(id))) throw new DomainException(ErrorCode.CONFLITO)
```

```mutacao
arquivo: apps/api/src/artefato/artefato.service.ts
teste: apps/api/src/artefato/discursiva-a-mao.int.test.ts › antes de aplicar a lista inteira substitui a gravada
  const novo = atividadeValida({ ...conteudo, discursivas: discursivas.length === 0 ? undefined : discursivas })
- if (alvo.origemId !== null || (await artefatos.hasAplicacaoOuVersao(id))) throw new DomainException(ErrorCode.CONFLITO)
+ if (alvo.origemId !== null) throw new DomainException(ErrorCode.CONFLITO)
```

```mutacao
arquivo: apps/api/src/artefato/artefato.service.ts
teste: apps/api/src/artefato/discursiva-a-mao.int.test.ts › antes de aplicar a lista inteira substitui a gravada
- await artefatos.saveConteudo(id, novo)
+ void novo
```

```mutacao
arquivo: apps/api/src/artefato/artefato.controller.ts
teste: apps/api/src/artefato/discursiva-a-mao.int.test.ts › as discursivas viram uma atividade sem objetiva
- @RequirePermissao('artefato', 'escrever_a_mao')
+ @RequirePermissao('minha_atividade', 'escrever_discursiva')
```

```mutacao
arquivo: apps/api/src/artefato/artefato.controller.ts
teste: apps/api/src/artefato/discursiva-a-mao.int.test.ts › antes de aplicar a lista inteira substitui a gravada
- @RequirePermissao('artefato', 'editar_discursivas')
+ @RequirePermissao('minha_atividade', 'escrever_discursiva')
```

```mutacao
arquivo: apps/api/src/artefato/artefato.controller.ts
teste: apps/api/src/artefato/discursiva-a-mao.int.test.ts › o texto motivador numa discursiva comum, a habilidade fora do recorte e o campo a mais
- escrever(@Body(new ZodValidationPipe(escreverArtefatoRequestSchema)) pedido: EscreverArtefatoRequest): Promise<ArtefatoResponse> {
+ escrever(@Body() pedido: EscreverArtefatoRequest): Promise<ArtefatoResponse> {
```

```mutacao
arquivo: apps/api/src/artefato/artefato.controller.ts
teste: apps/api/src/artefato/discursiva-a-mao.int.test.ts › a coordenação e o aluno não alcançam as duas rotas, e o id fora do formato
- escreverDiscursivas(@Param('id', IdPipe) artefatoId: string, @Body(new ZodValidationPipe(escreverDiscursivasRequestSchema)) pedido: EscreverDiscursivasRequest): Promise<ArtefatoResponse> {
+ escreverDiscursivas(@Param('id') artefatoId: string, @Body(new ZodValidationPipe(escreverDiscursivasRequestSchema)) pedido: EscreverDiscursivasRequest): Promise<ArtefatoResponse> {
```

```mutacao
arquivo: apps/api/src/artefato/artefato.controller.ts
teste: apps/api/test/input-boundary-late-modules.int.test.ts › a borda de PUT /v1/artefatos/:id/discursivas
- escreverDiscursivas(@Param('id', IdPipe) artefatoId: string, @Body(new ZodValidationPipe(escreverDiscursivasRequestSchema)) pedido: EscreverDiscursivasRequest): Promise<ArtefatoResponse> {
+ escreverDiscursivas(@Param('id', IdPipe) artefatoId: string, @Body() pedido: EscreverDiscursivasRequest): Promise<ArtefatoResponse> {
```

```mutacao
arquivo: apps/api/src/artefato/artefato.controller.ts
teste: apps/api/src/artefato/discursiva-a-mao.int.test.ts › as duas rotas respondem com no-store
  @RequirePermissao('artefato', 'escrever_a_mao')
- @Header('Cache-Control', 'no-store')
```

```mutacao
arquivo: apps/api/src/artefato/artefato.controller.ts
teste: apps/api/src/artefato/discursiva-a-mao.int.test.ts › as duas rotas respondem com no-store
  @RequirePermissao('artefato', 'editar_discursivas')
- @Header('Cache-Control', 'no-store')
```

```mutacao
arquivo: apps/api/src/configure-app.ts
teste: apps/api/src/configure-app.test.ts › as duas rotas da escrita de discursivas seguem com o corpo grande
- const ROTA_DA_ESCRITA_DE_DISCURSIVAS = /^\/v1\/artefatos\/(a-mao|[0-9a-f-]{36}\/discursivas)(\?.*)?$/
+ const ROTA_DA_ESCRITA_DE_DISCURSIVAS = /^\/v1\/artefatos\/(a-mao)(\?.*)?$/
```

```mutacao
arquivo: apps/api/src/configure-app.ts
teste: apps/api/src/configure-app.test.ts › as duas rotas da escrita de discursivas seguem com o corpo grande
falha: toBe(false)
- const ROTA_DA_ESCRITA_DE_DISCURSIVAS = /^\/v1\/artefatos\/(a-mao|[0-9a-f-]{36}\/discursivas)(\?.*)?$/
+ const ROTA_DA_ESCRITA_DE_DISCURSIVAS = /\/v1\/artefatos\/(a-mao|[0-9a-f-]{36}\/discursivas)/
```

```mutacao
arquivo: apps/api/src/configure-app.ts
teste: apps/api/src/configure-app.test.ts › o corpo que não é JSON segue com o tamanho que for
- if (ehJson && !daPlanilha && !daEscritaDeDiscursivas && declarado > LIMITE_DO_CORPO_FORA_DA_PLANILHA_BYTES) throw new DomainException(ErrorCode.ENTRADA_INVALIDA)
+ if (!daPlanilha && !daEscritaDeDiscursivas && declarado > LIMITE_DO_CORPO_FORA_DA_PLANILHA_BYTES) throw new DomainException(ErrorCode.ENTRADA_INVALIDA)
```

```mutacao
arquivo: apps/api/src/configure-app.ts
teste: apps/api/src/configure-app.test.ts › as rotas da planilha seguem com o corpo grande
- if (ehJson && !daPlanilha && !daEscritaDeDiscursivas && declarado > LIMITE_DO_CORPO_FORA_DA_PLANILHA_BYTES) throw new DomainException(ErrorCode.ENTRADA_INVALIDA)
+ if (ehJson && !daEscritaDeDiscursivas && declarado > LIMITE_DO_CORPO_FORA_DA_PLANILHA_BYTES) throw new DomainException(ErrorCode.ENTRADA_INVALIDA)
```

```mutacao
arquivo: apps/api/src/configure-app.ts
teste: apps/api/src/configure-app.test.ts › as duas rotas da escrita de discursivas seguem com o corpo grande
- if (ehJson && !daPlanilha && !daEscritaDeDiscursivas && declarado > LIMITE_DO_CORPO_FORA_DA_PLANILHA_BYTES) throw new DomainException(ErrorCode.ENTRADA_INVALIDA)
+ if (ehJson && !daPlanilha && declarado > LIMITE_DO_CORPO_FORA_DA_PLANILHA_BYTES) throw new DomainException(ErrorCode.ENTRADA_INVALIDA)
```

```mutacao
arquivo: apps/api/src/configure-app.ts
teste: apps/api/src/configure-app.test.ts › 100 KB exatos seguem
- if (ehJson && !daPlanilha && !daEscritaDeDiscursivas && declarado > LIMITE_DO_CORPO_FORA_DA_PLANILHA_BYTES) throw new DomainException(ErrorCode.ENTRADA_INVALIDA)
+ if (ehJson && !daPlanilha && !daEscritaDeDiscursivas) throw new DomainException(ErrorCode.ENTRADA_INVALIDA)
```

```mutacao
arquivo: packages/shared/src/assistente/conteudo.ts
teste: packages/shared/src/assistente/discursiva.test.ts › conta pontos de código
- return Array.from(texto).length
+ return texto.length
```

```mutacao
arquivo: packages/shared/src/assistente/conteudo.ts
teste: packages/shared/src/assistente/discursiva.test.ts › critério e nível têm nome e descrição
- export const nivelDaRubricaSchema = z.strictObject({ nome: z.string().trim().min(1).max(40), descricao: z.string().trim().min(1).max(400) })
+ export const nivelDaRubricaSchema = z.strictObject({ nome: z.string().trim().min(1).max(41), descricao: z.string().trim().min(1).max(400) })
```

```mutacao
arquivo: packages/shared/src/assistente/conteudo.ts
teste: packages/shared/src/assistente/discursiva.test.ts › critério e nível têm nome e descrição
- export const nivelDaRubricaSchema = z.strictObject({ nome: z.string().trim().min(1).max(40), descricao: z.string().trim().min(1).max(400) })
+ export const nivelDaRubricaSchema = z.strictObject({ nome: z.string().trim().min(1).max(40), descricao: z.string().trim().min(1).max(401) })
```

```mutacao
arquivo: packages/shared/src/assistente/conteudo.ts
teste: packages/shared/src/assistente/discursiva.test.ts › critério e nível têm nome e descrição
- nome: z.string().trim().min(1).max(80),
+ nome: z.string().trim().min(1).max(81),
```

```mutacao
arquivo: packages/shared/src/assistente/conteudo.ts
teste: packages/shared/src/assistente/discursiva.test.ts › tem de 1 a 6 critérios
- niveis: z.array(nivelDaRubricaSchema).min(MINIMO_DE_NIVEIS_DO_CRITERIO).max(MAXIMO_DE_NIVEIS_DO_CRITERIO),
+ niveis: z.array(nivelDaRubricaSchema).min(1).max(MAXIMO_DE_NIVEIS_DO_CRITERIO),
```

```mutacao
arquivo: packages/shared/src/assistente/conteudo.ts
teste: packages/shared/src/assistente/discursiva.test.ts › tem de 1 a 6 critérios
- niveis: z.array(nivelDaRubricaSchema).min(MINIMO_DE_NIVEIS_DO_CRITERIO).max(MAXIMO_DE_NIVEIS_DO_CRITERIO),
+ niveis: z.array(nivelDaRubricaSchema).min(MINIMO_DE_NIVEIS_DO_CRITERIO).max(7),
```

```mutacao
arquivo: packages/shared/src/assistente/conteudo.ts
teste: packages/shared/src/assistente/discursiva.test.ts › tem de 1 a 6 critérios
- export const rubricaSchema = z.strictObject({ criterios: z.array(criterioDaRubricaSchema).min(1).max(MAXIMO_DE_CRITERIOS_DA_RUBRICA) })
+ export const rubricaSchema = z.strictObject({ criterios: z.array(criterioDaRubricaSchema).min(0).max(MAXIMO_DE_CRITERIOS_DA_RUBRICA) })
```

```mutacao
arquivo: packages/shared/src/assistente/conteudo.ts
teste: packages/shared/src/assistente/discursiva.test.ts › tem de 1 a 6 critérios
- export const rubricaSchema = z.strictObject({ criterios: z.array(criterioDaRubricaSchema).min(1).max(MAXIMO_DE_CRITERIOS_DA_RUBRICA) })
+ export const rubricaSchema = z.strictObject({ criterios: z.array(criterioDaRubricaSchema).min(1).max(7) })
```

```mutacao
arquivo: packages/shared/src/assistente/conteudo.ts
teste: packages/shared/src/assistente/discursiva.test.ts › os tetos do enunciado
- enunciado: z.string().trim().min(1).max(MAXIMO_DO_ENUNCIADO_DA_DISCURSIVA.discursiva),
+ enunciado: z.string().min(1).max(MAXIMO_DO_ENUNCIADO_DA_DISCURSIVA.discursiva),
```

```mutacao
arquivo: packages/shared/src/assistente/conteudo.ts
teste: packages/shared/src/assistente/discursiva.test.ts › os tetos do enunciado
- genero: z.string().trim().min(1).max(80).optional(),
+ genero: z.string().trim().min(1).max(81).optional(),
```

```mutacao
arquivo: packages/shared/src/assistente/conteudo.ts
teste: packages/shared/src/assistente/discursiva.test.ts › os tetos do enunciado
- textoMotivador: z.string().trim().min(1).max(3000).optional(),
+ textoMotivador: z.string().trim().min(1).max(3001).optional(),
```

```mutacao
arquivo: packages/shared/src/assistente/conteudo.ts
teste: packages/shared/src/assistente/discursiva.test.ts › o limite de caracteres da discursiva vai de 100 a 1.500
- limiteDeCaracteres: z.number().int(),
+ limiteDeCaracteres: z.number(),
```

```mutacao
arquivo: packages/shared/src/assistente/conteudo.ts
teste: packages/shared/src/assistente/discursiva.test.ts › o limite de caracteres da discursiva vai de 100 a 1.500
- if (limiteDeCaracteres < MINIMO_DO_LIMITE_DE_CARACTERES[formato] || limiteDeCaracteres > MAXIMO_DO_LIMITE_DE_CARACTERES[formato]) recusar('limiteDeCaracteres', 'limite fora do formato')
+ if (limiteDeCaracteres > MAXIMO_DO_LIMITE_DE_CARACTERES[formato]) recusar('limiteDeCaracteres', 'limite fora do formato')
```

```mutacao
arquivo: packages/shared/src/assistente/conteudo.ts
teste: packages/shared/src/assistente/discursiva.test.ts › o limite de caracteres da discursiva vai de 100 a 1.500
- if (limiteDeCaracteres < MINIMO_DO_LIMITE_DE_CARACTERES[formato] || limiteDeCaracteres > MAXIMO_DO_LIMITE_DE_CARACTERES[formato]) recusar('limiteDeCaracteres', 'limite fora do formato')
+ if (limiteDeCaracteres < MINIMO_DO_LIMITE_DE_CARACTERES[formato]) recusar('limiteDeCaracteres', 'limite fora do formato')
```

```mutacao
arquivo: packages/shared/src/assistente/conteudo.ts
teste: packages/shared/src/assistente/discursiva.test.ts › os tetos do enunciado
- if (discursiva.enunciado.length > MAXIMO_DO_ENUNCIADO_DA_DISCURSIVA[formato]) recusar('enunciado', 'enunciado acima do teto do formato')
```

```mutacao
arquivo: packages/shared/src/assistente/conteudo.ts
teste: packages/shared/src/assistente/discursiva.test.ts › os tetos do enunciado
- if (formato === 'redacao' && discursiva.genero === undefined) recusar('genero', 'a redação tem gênero')
+ if (discursiva.genero === undefined) recusar('genero', 'a redação tem gênero')
```

```mutacao
arquivo: packages/shared/src/assistente/conteudo.ts
teste: packages/shared/src/assistente/discursiva.test.ts › os tetos do enunciado
- if (formato === 'redacao' && discursiva.genero === undefined) recusar('genero', 'a redação tem gênero')
+ if (formato === 'redacao') recusar('genero', 'a redação tem gênero')
```

```mutacao
arquivo: packages/shared/src/assistente/conteudo.ts
teste: packages/shared/src/assistente/discursiva.test.ts › a redação vem sozinha
- if (formato !== 'redacao' && discursiva.textoMotivador !== undefined) recusar('textoMotivador', 'texto motivador só na redação')
+ if (discursiva.textoMotivador !== undefined) recusar('textoMotivador', 'texto motivador só na redação')
```

```mutacao
arquivo: packages/shared/src/assistente/conteudo.ts
teste: packages/shared/src/assistente/discursiva.test.ts › aceita 3 objetivas e 2 discursivas
- if (formato !== 'redacao' && discursiva.textoMotivador !== undefined) recusar('textoMotivador', 'texto motivador só na redação')
+ if (formato !== 'redacao') recusar('textoMotivador', 'texto motivador só na redação')
```

```mutacao
arquivo: packages/shared/src/assistente/conteudo.ts
teste: packages/shared/src/assistente/discursiva.test.ts › o texto motivador é só da redação
falha: toBe(false)
- export const discursivaSchema = z.strictObject({ ...camposDaDiscursiva, habilidade: habilidadeSchema.nullable() }).superRefine(conferirDiscursiva)
+ export const discursivaSchema = z.strictObject({ ...camposDaDiscursiva, habilidade: habilidadeSchema.nullable() })
```

```mutacao
arquivo: packages/shared/src/assistente/conteudo.ts
teste: packages/shared/src/assistente/discursiva.test.ts › aceita 3 objetivas e 2 discursivas
- questoes: z.array(questaoObjetivaSchema).max(MAXIMO_DE_ITENS_NA_ATIVIDADE),
+ questoes: z.array(questaoObjetivaSchema).max(19),
```

```mutacao
arquivo: packages/shared/src/assistente/conteudo.ts
teste: packages/shared/src/assistente/discursiva.test.ts › recusa a atividade sem item nenhum
falha: toBe(false)
- discursivas: z.array(discursivaSchema).min(1).max(MAXIMO_DE_ITENS_NA_ATIVIDADE).optional(),
+ discursivas: z.array(discursivaSchema).min(0).max(MAXIMO_DE_ITENS_NA_ATIVIDADE).optional(),
```

```mutacao
arquivo: packages/shared/src/assistente/conteudo.ts
teste: packages/shared/src/assistente/discursiva.test.ts › aceita 3 objetivas e 2 discursivas
- discursivas: z.array(discursivaSchema).min(1).max(MAXIMO_DE_ITENS_NA_ATIVIDADE).optional(),
+ discursivas: z.array(discursivaSchema).min(1).max(19).optional(),
```

```mutacao
arquivo: packages/shared/src/assistente/conteudo.ts
teste: packages/shared/src/assistente/discursiva.test.ts › aceita 3 objetivas e 2 discursivas
- const discursivas = conteudo.discursivas ?? []
+ const discursivas = conteudo.discursivas ?? [{ formato: 'redacao' }]
```

```mutacao
arquivo: packages/shared/src/assistente/conteudo.ts
teste: packages/shared/src/assistente/discursiva.test.ts › recusa a atividade sem item nenhum
falha: toBe(false)
- if (total < 1 || total > MAXIMO_DE_ITENS_NA_ATIVIDADE) contexto.addIssue({ code: 'custom', path: ['discursivas'], message: 'a atividade tem de 1 a 20 itens' })
+ if (total > MAXIMO_DE_ITENS_NA_ATIVIDADE) contexto.addIssue({ code: 'custom', path: ['discursivas'], message: 'a atividade tem de 1 a 20 itens' })
```

```mutacao
arquivo: packages/shared/src/assistente/conteudo.ts
teste: packages/shared/src/assistente/discursiva.test.ts › recusa 21 itens somados
falha: toBe(false)
- if (total < 1 || total > MAXIMO_DE_ITENS_NA_ATIVIDADE) contexto.addIssue({ code: 'custom', path: ['discursivas'], message: 'a atividade tem de 1 a 20 itens' })
+ if (total < 1) contexto.addIssue({ code: 'custom', path: ['discursivas'], message: 'a atividade tem de 1 a 20 itens' })
```

```mutacao
arquivo: packages/shared/src/assistente/conteudo.ts
teste: packages/shared/src/assistente/discursiva.test.ts › a redação vem sozinha
- if (total > 1 && discursivas.some((discursiva) => discursiva.formato === 'redacao')) contexto.addIssue({ code: 'custom', path: ['discursivas'], message: 'a redação vem sozinha' })
+ if (discursivas.some((discursiva) => discursiva.formato === 'redacao')) contexto.addIssue({ code: 'custom', path: ['discursivas'], message: 'a redação vem sozinha' })
```

```mutacao
arquivo: packages/shared/src/assistente/conteudo.ts
teste: packages/shared/src/assistente/discursiva.test.ts › aceita 3 objetivas e 2 discursivas
- if (total > 1 && discursivas.some((discursiva) => discursiva.formato === 'redacao')) contexto.addIssue({ code: 'custom', path: ['discursivas'], message: 'a redação vem sozinha' })
+ if (total > 1) contexto.addIssue({ code: 'custom', path: ['discursivas'], message: 'a redação vem sozinha' })
```

```mutacao
arquivo: packages/shared/src/assistente/conteudo.ts
teste: packages/shared/src/assistente/discursiva.test.ts › o que o modelo escreve e recebe não tem onde pôr discursiva
falha: toBe(false)
- export const conteudoDeAtividadeDoModeloSchema = z.strictObject({ ...camposDaAtividade, questoes: z.array(questaoObjetivaSchema).min(1).max(MAXIMO_DE_ITENS_NA_ATIVIDADE) })
+ export const conteudoDeAtividadeDoModeloSchema = z.strictObject({ ...camposDaAtividade, questoes: z.array(questaoObjetivaSchema).min(0).max(MAXIMO_DE_ITENS_NA_ATIVIDADE) })
```

```mutacao
arquivo: packages/shared/src/assistente/conteudo.ts
teste: packages/shared/src/assistente/discursiva.test.ts › o que o modelo escreve e recebe não tem onde pôr discursiva
- export const conteudoDeAtividadeDoModeloSchema = z.strictObject({ ...camposDaAtividade, questoes: z.array(questaoObjetivaSchema).min(1).max(MAXIMO_DE_ITENS_NA_ATIVIDADE) })
+ export const conteudoDeAtividadeDoModeloSchema = z.strictObject({ ...camposDaAtividade, questoes: z.array(questaoObjetivaSchema).min(1).max(19) })
```

```mutacao
arquivo: packages/shared/src/assistente/artefato.ts
teste: packages/shared/src/assistente/discursiva.test.ts › o artefato diz se foi escrito à mão
falha: toBe(false)
- escritoAMao: z.boolean().optional(),
+ escritoAMao: z.any(),
```

```mutacao
arquivo: packages/shared/src/atividade/discursiva.ts
teste: packages/shared/src/assistente/discursiva.test.ts › quem escreve manda só o código da habilidade
- export const discursivaEscritaSchema = z.strictObject({ ...camposDaDiscursiva, habilidade: z.enum(CODIGOS_DA_BNCC).nullable() }).superRefine(conferirDiscursiva)
+ export const discursivaEscritaSchema = z.strictObject({ ...camposDaDiscursiva, habilidade: z.string().nullable() }).superRefine(conferirDiscursiva)
```

```mutacao
arquivo: packages/shared/src/atividade/discursiva.ts
teste: packages/shared/src/assistente/discursiva.test.ts › quem escreve manda só o código da habilidade
- export const discursivaEscritaSchema = z.strictObject({ ...camposDaDiscursiva, habilidade: z.enum(CODIGOS_DA_BNCC).nullable() }).superRefine(conferirDiscursiva)
+ export const discursivaEscritaSchema = z.strictObject({ ...camposDaDiscursiva, habilidade: z.enum(CODIGOS_DA_BNCC).nullable() })
```

```mutacao
arquivo: packages/shared/src/atividade/discursiva.ts
teste: packages/shared/src/assistente/discursiva.test.ts › quem escreve à mão manda turma e disciplina como id
- turmaId: z.uuid(),
+ turmaId: z.string(),
```

```mutacao
arquivo: packages/shared/src/atividade/discursiva.ts
teste: packages/shared/src/assistente/discursiva.test.ts › quem escreve à mão manda turma e disciplina como id
- disciplinaId: z.uuid(),
+ disciplinaId: z.string(),
```

```mutacao
arquivo: packages/shared/src/atividade/discursiva.ts
teste: packages/shared/src/assistente/discursiva.test.ts › escrever à mão pede de 1 a 20 discursivas e título
- titulo: z.string().trim().min(1).max(160),
+ titulo: z.string().trim().min(1).max(161),
```

```mutacao
arquivo: packages/shared/src/atividade/discursiva.ts
teste: packages/shared/src/assistente/discursiva.test.ts › escrever à mão pede de 1 a 20 discursivas e título
- discursivas: z.array(discursivaEscritaSchema).min(1).max(MAXIMO_DE_ITENS_NA_ATIVIDADE),
+ discursivas: z.array(discursivaEscritaSchema).min(0).max(MAXIMO_DE_ITENS_NA_ATIVIDADE),
```

```mutacao
arquivo: packages/shared/src/atividade/discursiva.ts
teste: packages/shared/src/assistente/discursiva.test.ts › escrever à mão pede de 1 a 20 discursivas e título
- export const escreverDiscursivasRequestSchema = z.strictObject({ discursivas: z.array(discursivaEscritaSchema).max(MAXIMO_DE_ITENS_NA_ATIVIDADE) })
+ export const escreverDiscursivasRequestSchema = z.strictObject({ discursivas: z.array(discursivaEscritaSchema).max(21) })
```

```mutacao
arquivo: packages/shared/src/atividade/discursiva.ts
teste: packages/shared/src/assistente/discursiva.test.ts › a discursiva da prova: o número vai de 1 a 20
- const numeroDaDiscursivaSchema = z.number().int().min(1).max(MAXIMO_DE_ITENS_NA_ATIVIDADE)
+ const numeroDaDiscursivaSchema = z.number().int().min(0).max(MAXIMO_DE_ITENS_NA_ATIVIDADE)
```

```mutacao
arquivo: packages/shared/src/atividade/discursiva.ts
teste: packages/shared/src/assistente/discursiva.test.ts › o texto do aluno leva a sequencia
- const sequenciaDoTextoSchema = z.number().int().nonnegative()
+ const sequenciaDoTextoSchema = z.number().int()
```

```mutacao
arquivo: packages/shared/src/atividade/discursiva.ts
teste: packages/shared/src/assistente/discursiva.test.ts › a discursiva da prova: o número vai de 1 a 20
  export const discursivaDaProvaSchema = z.strictObject({
  numero: numeroDaDiscursivaSchema,
  formato: z.enum(FORMATOS_DA_DISCURSIVA),
- enunciado: z.string().min(1),
+ enunciado: z.string(),
```

```mutacao
arquivo: packages/shared/src/atividade/discursiva.ts
teste: packages/shared/src/assistente/discursiva.test.ts › a discursiva da prova: o número vai de 1 a 20
  export const discursivaDaProvaSchema = z.strictObject({
  numero: numeroDaDiscursivaSchema,
  formato: z.enum(FORMATOS_DA_DISCURSIVA),
  enunciado: z.string().min(1),
- genero: z.string().min(1).optional(),
+ genero: z.string().optional(),
```

```mutacao
arquivo: packages/shared/src/atividade/discursiva.ts
teste: packages/shared/src/assistente/discursiva.test.ts › a discursiva da prova: o número vai de 1 a 20
  export const discursivaDaProvaSchema = z.strictObject({
  numero: numeroDaDiscursivaSchema,
  formato: z.enum(FORMATOS_DA_DISCURSIVA),
  enunciado: z.string().min(1),
  genero: z.string().min(1).optional(),
- textoMotivador: z.string().min(1).optional(),
+ textoMotivador: z.string().optional(),
```

```mutacao
arquivo: packages/shared/src/atividade/discursiva.ts
teste: packages/shared/src/assistente/discursiva.test.ts › a discursiva da prova: o número vai de 1 a 20
- limiteDeCaracteres: z.number().int().positive(),
+ limiteDeCaracteres: z.number().int(),
```

```mutacao
arquivo: packages/shared/src/atividade/discursiva.ts
teste: packages/shared/src/assistente/discursiva.test.ts › a resposta para corrigir tem a ref opaca
falha: toBe(false)
- export const refDaRespostaSchema = z.string().regex(/^[0-9a-f]{32}$/)
+ export const refDaRespostaSchema = z.string()
```

```mutacao
arquivo: packages/shared/src/atividade/discursiva.ts
teste: packages/shared/src/assistente/discursiva.test.ts › a resposta para corrigir: a ordem começa em 1
- const niveisDaCorrecaoSchema = z.array(z.number().int().nonnegative()).min(1).max(MAXIMO_DE_CRITERIOS_DA_RUBRICA)
+ const niveisDaCorrecaoSchema = z.array(z.number().int()).min(1).max(MAXIMO_DE_CRITERIOS_DA_RUBRICA)
```

```mutacao
arquivo: packages/shared/src/atividade/discursiva.ts
teste: packages/shared/src/assistente/discursiva.test.ts › a resposta para corrigir: a ordem começa em 1
- const niveisDaCorrecaoSchema = z.array(z.number().int().nonnegative()).min(1).max(MAXIMO_DE_CRITERIOS_DA_RUBRICA)
+ const niveisDaCorrecaoSchema = z.array(z.number().int().nonnegative()).min(0).max(MAXIMO_DE_CRITERIOS_DA_RUBRICA)
```

```mutacao
arquivo: packages/shared/src/atividade/discursiva.ts
teste: packages/shared/src/assistente/discursiva.test.ts › a resposta para corrigir: a ordem começa em 1
- const niveisDaCorrecaoSchema = z.array(z.number().int().nonnegative()).min(1).max(MAXIMO_DE_CRITERIOS_DA_RUBRICA)
+ const niveisDaCorrecaoSchema = z.array(z.number().int().nonnegative()).min(1).max(7)
```

```mutacao
arquivo: packages/shared/src/atividade/discursiva.ts
teste: packages/shared/src/assistente/discursiva.test.ts › a resposta para corrigir: a ordem começa em 1
  niveis: niveisDaCorrecaoSchema.nullable(),
- devolutiva: z.string().min(1).nullable(),
+ devolutiva: z.string().nullable(),
```

```mutacao
arquivo: packages/shared/src/atividade/discursiva.ts
teste: packages/shared/src/assistente/discursiva.test.ts › a resposta para corrigir: a ordem começa em 1
- const alunoDaRespostaSchema = z.strictObject({ id: z.uuid(), nome: z.string().min(1) })
+ const alunoDaRespostaSchema = z.strictObject({ id: z.string(), nome: z.string().min(1) })
```

```mutacao
arquivo: packages/shared/src/atividade/discursiva.ts
teste: packages/shared/src/assistente/discursiva.test.ts › a resposta para corrigir: a ordem começa em 1
- const alunoDaRespostaSchema = z.strictObject({ id: z.uuid(), nome: z.string().min(1) })
+ const alunoDaRespostaSchema = z.strictObject({ id: z.uuid(), nome: z.string() })
```

```mutacao
arquivo: packages/shared/src/atividade/discursiva.ts
teste: packages/shared/src/assistente/discursiva.test.ts › a resposta para corrigir: a ordem começa em 1
- ordem: z.number().int().min(1),
+ ordem: z.number().int().min(0),
```

```mutacao
arquivo: packages/shared/src/atividade/discursiva.ts
teste: packages/shared/src/assistente/discursiva.test.ts › a resposta para corrigir: a ordem começa em 1
- respostas: z.array(respostaParaCorrigirSchema).max(MAXIMO_DE_ALUNOS_NA_LISTA_DA_PROVA),
+ respostas: z.array(respostaParaCorrigirSchema),
```

```mutacao
arquivo: packages/shared/src/atividade/discursiva.ts
teste: packages/shared/src/assistente/discursiva.test.ts › a correção aceita qualquer inteiro como nível
falha: toBe(false)
- niveis: z.array(z.number().int()).nullable(),
+ niveis: z.array(z.number()).nullable(),
```

```mutacao
arquivo: packages/shared/src/atividade/discursiva.ts
teste: packages/shared/src/assistente/discursiva.test.ts › a devolutiva se mede pela mesma contagem
- .refine((texto) => countCaracteres(texto) <= MAXIMO_DA_DEVOLUTIVA.redacao, 'devolutiva acima do teto')
+ .refine((texto) => texto.length <= MAXIMO_DA_DEVOLUTIVA.redacao, 'devolutiva acima do teto')
```

```mutacao
arquivo: packages/shared/src/atividade/discursiva.ts
teste: packages/shared/src/assistente/discursiva.test.ts › o diagnóstico: os textos não são vazios
  export const discursivaDoDiagnosticoSchema = z.strictObject({
  numero: numeroDaDiscursivaSchema,
  formato: z.enum(FORMATOS_DA_DISCURSIVA),
- enunciado: z.string().min(1),
+ enunciado: z.string(),
```

```mutacao
arquivo: packages/shared/src/atividade/discursiva.ts
teste: packages/shared/src/assistente/discursiva.test.ts › o diagnóstico: os textos não são vazios
  export const discursivaDoDiagnosticoSchema = z.strictObject({
  numero: numeroDaDiscursivaSchema,
  formato: z.enum(FORMATOS_DA_DISCURSIVA),
  enunciado: z.string().min(1),
- genero: z.string().min(1).optional(),
+ genero: z.string().optional(),
```

```mutacao
arquivo: packages/shared/src/atividade/discursiva.ts
teste: packages/shared/src/assistente/discursiva.test.ts › o diagnóstico: os textos não são vazios
  export const discursivaDoDiagnosticoSchema = z.strictObject({
  numero: numeroDaDiscursivaSchema,
  formato: z.enum(FORMATOS_DA_DISCURSIVA),
  enunciado: z.string().min(1),
  genero: z.string().min(1).optional(),
- textoMotivador: z.string().min(1).optional(),
+ textoMotivador: z.string().optional(),
```

```mutacao
arquivo: packages/shared/src/atividade/discursiva.ts
teste: packages/shared/src/assistente/discursiva.test.ts › o diagnóstico: os textos não são vazios
- correcao: z.strictObject({ niveis: niveisDaCorrecaoSchema.nullable(), devolutiva: z.string().min(1).nullable(), corrigidaPor: z.strictObject({ nome: z.string().min(1) }).nullable() }).nullable(),
+ correcao: z.strictObject({ niveis: niveisDaCorrecaoSchema.nullable(), devolutiva: z.string().nullable(), corrigidaPor: z.strictObject({ nome: z.string().min(1) }).nullable() }).nullable(),
```

```mutacao
arquivo: packages/shared/src/atividade/discursiva.ts
teste: packages/shared/src/assistente/discursiva.test.ts › o diagnóstico: os textos não são vazios
- correcao: z.strictObject({ niveis: niveisDaCorrecaoSchema.nullable(), devolutiva: z.string().min(1).nullable(), corrigidaPor: z.strictObject({ nome: z.string().min(1) }).nullable() }).nullable(),
+ correcao: z.strictObject({ niveis: niveisDaCorrecaoSchema.nullable(), devolutiva: z.string().min(1).nullable(), corrigidaPor: z.strictObject({ nome: z.string() }).nullable() }).nullable(),
```

```mutacao
arquivo: packages/shared/src/atividade/atividade-aplicada.ts
teste: packages/shared/src/assistente/discursiva.test.ts › aplicar traz a rubrica à mostra e a correção cega por padrão
- mostrarRubrica: z.boolean().default(true),
+ mostrarRubrica: z.boolean().default(false),
```

```mutacao
arquivo: packages/shared/src/atividade/atividade-aplicada.ts
teste: packages/shared/src/assistente/discursiva.test.ts › aplicar traz a rubrica à mostra e a correção cega por padrão
- correcaoCega: z.boolean().default(true),
+ correcaoCega: z.boolean().default(false),
```

```mutacao
arquivo: packages/shared/src/atividade/atividade-aplicada.ts
teste: packages/shared/src/assistente/discursiva.test.ts › a atividade sem objetiva cabe nos contratos que contam questões
  /** As questões **objetivas**: zero na atividade só de discursivas ou de redação. */
- questoes: z.number().int().nonnegative(),
+ questoes: z.number().int().positive(),
```

```mutacao
arquivo: packages/shared/src/atividade/correcao.ts
teste: packages/shared/src/assistente/discursiva.test.ts › a atividade sem objetiva cabe nos contratos que contam questões
- questoes: z.number().int().nonnegative().max(MAXIMO_DE_QUESTOES_POR_ATIVIDADE),
+ questoes: z.number().int().positive().max(MAXIMO_DE_QUESTOES_POR_ATIVIDADE),
```

```mutacao
arquivo: packages/shared/src/atividade/correcao.ts
teste: packages/shared/src/assistente/discursiva.test.ts › a atividade sem objetiva cabe nos contratos que contam questões
- porQuestao: z.array(questaoDoLoteSchema).max(MAXIMO_DE_QUESTOES_POR_ATIVIDADE),
+ porQuestao: z.array(questaoDoLoteSchema).min(1).max(MAXIMO_DE_QUESTOES_POR_ATIVIDADE),
```

```mutacao
arquivo: packages/shared/src/atividade/correcao.ts
teste: packages/shared/src/assistente/discursiva.test.ts › o registro da validação: contagens de zero em diante
- corrigidas: z.number().int().nonnegative(),
- emBranco: z.number().int().nonnegative(),
+ corrigidas: z.number().int(),
+ emBranco: z.number().int().nonnegative(),
```

```mutacao
arquivo: packages/shared/src/atividade/correcao.ts
teste: packages/shared/src/assistente/discursiva.test.ts › o registro da validação: contagens de zero em diante
  corrigidas: z.number().int().nonnegative(),
- emBranco: z.number().int().nonnegative(),
+ emBranco: z.number().int(),
```

```mutacao
arquivo: packages/shared/src/atividade/correcao.ts
teste: packages/shared/src/assistente/discursiva.test.ts › o registro da validação: contagens de zero em diante
- export const discursivasApresentadasSchema = z.strictObject({ ...contagemDasDiscursivas, corrigidasPor: z.array(z.uuid()).max(MAXIMO_DE_ALUNOS_NO_LOTE) })
+ export const discursivasApresentadasSchema = z.strictObject({ ...contagemDasDiscursivas, corrigidasPor: z.array(z.uuid()) })
```

```mutacao
arquivo: packages/shared/src/atividade/correcao.ts
teste: packages/shared/src/assistente/discursiva.test.ts › o registro da validação: contagens de zero em diante
- export const discursivasDaTelaSchema = z.strictObject({ ...contagemDasDiscursivas, corrigidasPor: z.array(z.strictObject({ id: z.uuid(), nome: z.string().min(1).nullable() })).max(MAXIMO_DE_ALUNOS_NO_LOTE) })
+ export const discursivasDaTelaSchema = z.strictObject({ ...contagemDasDiscursivas, corrigidasPor: z.array(z.strictObject({ id: z.uuid(), nome: z.string().nullable() })).max(MAXIMO_DE_ALUNOS_NO_LOTE) })
```

```mutacao
arquivo: packages/shared/src/atividade/correcao.ts
teste: packages/shared/src/assistente/discursiva.test.ts › o registro da validação: contagens de zero em diante
- export const discursivasDaTelaSchema = z.strictObject({ ...contagemDasDiscursivas, corrigidasPor: z.array(z.strictObject({ id: z.uuid(), nome: z.string().min(1).nullable() })).max(MAXIMO_DE_ALUNOS_NO_LOTE) })
+ export const discursivasDaTelaSchema = z.strictObject({ ...contagemDasDiscursivas, corrigidasPor: z.array(z.strictObject({ id: z.uuid(), nome: z.string().min(1).nullable() })) })
```

```mutacao
arquivo: packages/shared/src/atividade/correcao.ts
teste: packages/shared/src/assistente/discursiva.test.ts › o registro da validação guarda quem corrigiu só pelo id
falha: toBe(false)
- export const discursivasPendentesSchema = z.record(z.string().regex(/^([1-9]|1\d|20)$/), z.number().int().nonnegative())
+ export const discursivasPendentesSchema = z.record(z.string(), z.number().int().nonnegative())
```

```mutacao
arquivo: packages/shared/src/atividade/correcao.ts
teste: packages/shared/src/assistente/discursiva.test.ts › o registro da validação guarda quem corrigiu só pelo id
falha: toBe(false)
- export const discursivasPendentesSchema = z.record(z.string().regex(/^([1-9]|1\d|20)$/), z.number().int().nonnegative())
+ export const discursivasPendentesSchema = z.record(z.string().regex(/^([1-9]|1\d|20)$/), z.number().int())
```

```mutacao
arquivo: packages/shared/src/atividade/correcao.ts
teste: packages/shared/src/assistente/discursiva.test.ts › a atividade sem objetiva cabe nos contratos que contam questões
  /** As objetivas: zero no lote da atividade só de discursivas ou de redação. */
- total: z.number().int().nonnegative(),
+ total: z.number().int().positive(),
```

```mutacao
arquivo: packages/shared/src/atividade/correcao.ts
teste: packages/shared/src/assistente/discursiva.test.ts › a atividade sem objetiva cabe nos contratos que contam questões
- respostas: z.array(corrigidaResponseSchema).max(MAXIMO_DE_QUESTOES_POR_ATIVIDADE),
+ respostas: z.array(corrigidaResponseSchema).min(1).max(MAXIMO_DE_QUESTOES_POR_ATIVIDADE),
```

```mutacao
arquivo: packages/shared/src/atividade/prova.ts
teste: packages/shared/src/assistente/discursiva.test.ts › a atividade sem objetiva cabe nos contratos que contam questões
  /** As questões **objetivas**: zero na atividade só de discursivas ou de redação. */
- questoes: z.number().int().nonnegative(),
+ questoes: z.number().int().positive(),
```

```mutacao
arquivo: packages/shared/src/atividade/prova.ts
teste: packages/shared/src/assistente/discursiva.test.ts › a atividade sem objetiva cabe nos contratos que contam questões
- questoes: z.array(questaoDaProvaSchema).max(MAXIMO_DE_QUESTOES_POR_ATIVIDADE),
+ questoes: z.array(questaoDaProvaSchema).min(1).max(MAXIMO_DE_QUESTOES_POR_ATIVIDADE),
```

```mutacao
arquivo: packages/shared/src/atividade/prova.ts
teste: packages/shared/src/assistente/discursiva.test.ts › as listas de discursivas da prova e do diagnóstico têm o teto das questões
- discursivas: z.array(discursivaDaProvaSchema).max(MAXIMO_DE_ITENS_NA_ATIVIDADE).optional(),
+ discursivas: z.array(discursivaDaProvaSchema).max(19).optional(),
```

```mutacao
arquivo: packages/shared/src/atividade/prova.ts
teste: packages/shared/src/assistente/discursiva.test.ts › a atividade sem objetiva cabe nos contratos que contam questões
  /** As questões objetivas. */
- questoes: z.number().int().nonnegative(),
+ questoes: z.number().int().positive(),
```

```mutacao
arquivo: packages/shared/src/atividade/prova.ts
teste: packages/shared/src/assistente/discursiva.test.ts › a atividade sem objetiva cabe nos contratos que contam questões
- total: z.number().int().nonnegative(),
+ total: z.number().int().positive(),
```

```mutacao
arquivo: packages/shared/src/atividade/prova.ts
teste: packages/shared/src/assistente/discursiva.test.ts › a atividade sem objetiva cabe nos contratos que contam questões
- questoes: z.array(questaoDoDiagnosticoSchema).max(MAXIMO_DE_QUESTOES_POR_ATIVIDADE),
+ questoes: z.array(questaoDoDiagnosticoSchema).min(1).max(MAXIMO_DE_QUESTOES_POR_ATIVIDADE),
```

```mutacao
arquivo: packages/shared/src/atividade/prova.ts
teste: packages/shared/src/assistente/discursiva.test.ts › as listas de discursivas da prova e do diagnóstico têm o teto das questões
- discursivas: z.array(discursivaDoDiagnosticoSchema).max(MAXIMO_DE_ITENS_NA_ATIVIDADE).optional(),
+ discursivas: z.array(discursivaDoDiagnosticoSchema).max(19).optional(),
```

```mutacao
arquivo: packages/shared/src/permissao/matriz.ts
teste: packages/shared/src/permissao/matriz.test.ts › discursiva-e-redacao 2.0
- artefato: { listar: 'turma_vinculada', ler: 'turma_vinculada', renomear: 'turma_vinculada', exportar: 'turma_vinculada', adaptar: 'turma_vinculada', trocar_habilidade: 'turma_vinculada', escrever_a_mao: 'turma_vinculada', editar_discursivas: 'turma_vinculada' },
+ artefato: { listar: 'turma_vinculada', ler: 'turma_vinculada', renomear: 'turma_vinculada', exportar: 'turma_vinculada', adaptar: 'turma_vinculada', trocar_habilidade: 'turma_vinculada', escrever_a_mao: 'nunca', editar_discursivas: 'turma_vinculada' },
```

```mutacao
arquivo: packages/shared/src/permissao/matriz.ts
teste: packages/shared/src/permissao/matriz.test.ts › discursiva-e-redacao 2.0
- correcao: { ler: 'turma_vinculada', abrir_destaque: 'turma_vinculada', ler_discursivas: 'turma_vinculada', corrigir_discursiva: 'turma_vinculada' },
+ correcao: { ler: 'turma_vinculada', abrir_destaque: 'turma_vinculada', ler_discursivas: 'turma_vinculada', corrigir_discursiva: 'nunca' },
```

```mutacao
arquivo: packages/shared/src/permissao/matriz.ts
teste: packages/shared/src/permissao/matriz.test.ts › discursiva-e-redacao 2.0
- minha_atividade: { listar: 'proprio', ler_prova: 'proprio', responder: 'proprio', enviar: 'proprio', ler_diagnostico: 'proprio', comecar: 'proprio', ler_tempo: 'proprio', registrar_saida: 'proprio', contestar: 'proprio', escrever_discursiva: 'proprio' },
+ minha_atividade: { listar: 'proprio', ler_prova: 'proprio', responder: 'proprio', enviar: 'proprio', ler_diagnostico: 'proprio', comecar: 'proprio', ler_tempo: 'proprio', registrar_saida: 'proprio', contestar: 'proprio', escrever_discursiva: 'nunca' },
```

```mutacao
arquivo: apps/api/src/artefato/artefato.repository.ts
teste: apps/api/src/artefato/discursiva-a-mao.int.test.ts › clique duplo: dois POST a-mao com a mesma chave em Promise.all
- .onConflictDoNothing({ target: [artefato.escolaId, artefato.chaveEnvio], where: sql`${artefato.chaveEnvio} is not null` })
```

```mutacao
arquivo: apps/api/src/artefato/artefato.repository.ts
teste: apps/api/src/artefato/discursiva-a-mao.int.test.ts › clique duplo: dois POST a-mao com a mesma chave em Promise.all
- .values({ ...this.#linha(novo), chaveEnvio })
+ .values(this.#linha(novo))
```

```mutacao
arquivo: apps/api/src/artefato/artefato.repository.ts
teste: apps/api/src/artefato/discursiva-a-mao.int.test.ts › a chave repetida pela mesma pessoa responde o já gravado
- .where(and(this.#noAlcance(), eq(artefato.chaveEnvio, chaveEnvio), eq(artefato.criadoPor, requestSessao().usuarioId)))
+ .where(and(this.#noAlcance(), eq(artefato.chaveEnvio, chaveEnvio)))
```

```mutacao
arquivo: apps/api/src/artefato/artefato.repository.ts
teste: apps/api/src/artefato/discursiva-a-mao.int.test.ts › a chave repetida pela mesma pessoa responde o já gravado
- .where(and(this.#noAlcance(), eq(artefato.chaveEnvio, chaveEnvio), eq(artefato.criadoPor, requestSessao().usuarioId)))
+ .where(and(this.#noAlcance(), eq(artefato.criadoPor, requestSessao().usuarioId)))
```

```mutacao
arquivo: apps/api/src/artefato/artefato.repository.ts
teste: apps/api/src/artefato/discursiva-a-mao.int.test.ts › a atividade sem objetiva ganha a versão
- origemId: novo.origemId ?? null,
+ origemId: null,
```

```mutacao
arquivo: apps/api/src/artefato/artefato.service.ts
teste: apps/api/src/artefato/discursiva-a-mao.int.test.ts › clique duplo: dois POST a-mao com a mesma chave em Promise.all
- const criado = await artefatos.createComChave({ turmaId, disciplinaId, conteudo }, pedido.chaveEnvio)
+ const criado = await artefatos.createComChave({ turmaId, disciplinaId, conteudo }, crypto.randomUUID())
```

```mutacao
arquivo: apps/api/src/artefato/artefato.service.ts
teste: apps/api/src/artefato/discursiva-a-mao.int.test.ts › a chave repetida pela mesma pessoa responde o já gravado
- if (criado !== undefined) return criado
+ return criado as string
```

```mutacao
arquivo: apps/api/src/artefato/artefato.service.ts
teste: apps/api/src/artefato/discursiva-a-mao.int.test.ts › a chave repetida pela mesma pessoa responde o já gravado
- if (gravado === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
+ if (gravado === undefined) throw new DomainException(ErrorCode.CONFLITO)
```

```mutacao
arquivo: apps/api/src/artefato/artefato.service.ts
teste: apps/api/src/artefato/discursiva-a-mao.int.test.ts › o texto motivador numa discursiva comum, a habilidade fora do recorte e o campo a mais
- const discursivas = await discursivasDoRecorte(new BnccRepository(tx), { componente: daTurma.componente, series: [daTurma.serie] }, pedido.discursivas)
+ const discursivas = await discursivasDoRecorte(new BnccRepository(tx), { componente: daTurma.componente, series: [daTurma.serie, { etapa: 'ef_anos_finais' as const, ano: 9 }] }, pedido.discursivas)
```

```mutacao
arquivo: apps/api/src/artefato/artefato.service.ts
teste: apps/api/src/artefato/discursiva-a-mao.int.test.ts › as habilidades das discursivas são lidas numa consulta só
- const codigos = escritas.flatMap(({ habilidade }) => (habilidade === null ? [] : [habilidade]))
+ const codigos = escritas.flatMap(({ habilidade }) => [habilidade as string])
```

```mutacao
arquivo: apps/api/src/artefato/artefato.service.ts
teste: apps/api/src/artefato/discursiva-a-mao.int.test.ts › as habilidades das discursivas são lidas numa consulta só
- const oficiais = await descricoesOficiaisDasHabilidades(bncc, codigos)
+ const oficiais = new Map<string, string>()
+ for (const um of codigos) for (const [lido, texto] of await descricoesOficiaisDasHabilidades(bncc, [um])) oficiais.set(lido, texto)
```

```mutacao
arquivo: apps/api/src/artefato/artefato.service.ts
teste: apps/api/src/artefato/discursiva-a-mao.int.test.ts › as habilidades das discursivas são lidas numa consulta só
- if (codigo === null) return { ...escrita, habilidade: null }
```

```mutacao
arquivo: apps/api/src/artefato/artefato.service.ts
teste: apps/api/src/artefato/discursiva-a-mao.int.test.ts › o código do recorte que a tabela da BNCC não devolve
- if (descricao === undefined) throw new DomainException(ErrorCode.ENTRADA_INVALIDA)
+ if (descricao === undefined) return { ...escrita, habilidade: null }
```

```mutacao
arquivo: apps/api/src/artefato/artefato.service.ts
teste: apps/api/test/troca-de-habilidade.int.test.ts › o código de outra disciplina da mesma professora na mesma turma, o de outra etapa
- if (codigo !== null) exigirCodigoDoRecorte(recorte, codigo)
+ void recorte
```

```mutacao
arquivo: apps/api/src/artefato/artefato.service.ts
teste: apps/api/test/troca-de-habilidade.int.test.ts › só `null` vale na disciplina sem componente da BNCC
- if (recorte.componente === null || !habilidadeEhCandidata(codigo, recorte.componente, recorte.series)) throw new DomainException(ErrorCode.ENTRADA_INVALIDA)
+ if (recorte.componente !== null && !habilidadeEhCandidata(codigo, recorte.componente, recorte.series)) throw new DomainException(ErrorCode.ENTRADA_INVALIDA)
```

```mutacao
arquivo: apps/api/src/artefato/artefato.service.ts
teste: apps/api/src/artefato/discursiva-a-mao.int.test.ts › o texto motivador numa discursiva comum, a habilidade fora do recorte e o campo a mais
- if (recorte.componente === null || !habilidadeEhCandidata(codigo, recorte.componente, recorte.series)) throw new DomainException(ErrorCode.ENTRADA_INVALIDA)
+ if (recorte.componente === null) throw new DomainException(ErrorCode.ENTRADA_INVALIDA)
```

```mutacao
arquivo: apps/api/src/material/habilidades-do-recorte.ts
teste: apps/api/src/material/habilidades-do-recorte.test.ts › sem código, a BNCC nem é consultada
- if (codigos.length === 0) return new Map()
```

```mutacao
arquivo: apps/api/src/material/habilidades-do-recorte.ts
teste: apps/api/src/material/habilidades-do-recorte.test.ts › é lido numa leitura só, cortado no tamanho do contrato
- return new Map(lidas.map((lida) => [lida.codigo, descricaoParaOModelo(lida.descricao)]))
+ return new Map(lidas.map((lida) => [lida.codigo, lida.descricao]))
```

```mutacao
arquivo: packages/shared/src/atividade/discursiva.ts
teste: packages/shared/src/assistente/discursiva.test.ts › escrever à mão pede de 1 a 20 discursivas e título
- chaveEnvio: idempotencyKeySchema,
+ chaveEnvio: z.string().optional(),
```

```mutacao
arquivo: packages/shared/src/privacidade/classificacao.ts
teste: apps/api/test/architecture.test.ts › a CLASSIFICACAO_DAS_TABELAS confere com as migrations
- 'artefato.chave_envio',
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| `privacy-guardian` (1ª) | Quando `apresentado.discursivas.corrigidasPor` passar a ser gravado, acrescentar os ids de professor em `validacao_do_lote` à linha "Registro da validação humana de correção" de `docs/lgpd.md` | `TODO.md` (dono: tarefa 8.0, que grava o campo) |
| `privacy-guardian` (1ª) | Deixar claro em `docs/lgpd.md` que, em `meu-diagnostico`, o aluno vê o nome de quem corrigiu a discursiva (contrário do gabarito corrigido e do arquivo do titular, D85) | `TODO.md` (dono: tarefa 9.0, a que o revisor apontou) |
| `privacy-guardian` (1ª) | `respostaParaCorrigirSchema.aluno` é opcional só no contrato; mandá-lo só fora da cega ou depois de revelado precisa de teste próprio com a mutação "sempre mandar o aluno" | `TODO.md` (dono: tarefa 7.0, a da rota das respostas) |
| `conformidade-reviewer` (1ª) | Check no banco: `execucao_id is null` só com `origem_id is null` e zero objetivas, para o rótulo de IA ser estrutural | `TODO.md`: é restrição nova no banco, muda o que a tabela aceita |
| `conformidade-reviewer` (1ª) e `llm-integrator` (1ª e 2ª) | A versão adaptada feita sem modelo ainda é apresentada como obra da IA (`entregas.ts`, `falaDaEntrega` e "Feita por: Assistente de ensino, com IA"), contra o §7b(d); a auditoria e a fila de entregas deveriam mostrar "sem chamada ao modelo"; avaliar se `entregaSchema` precisa de `escritoAMao`; linha no `cenarios.md`. Na 2ª rodada o revisor não achou registro disso | `TODO.md` (dono: tarefa 14.0, que toca `entregas.ts`, com a linha no `cenarios.md`; a conta em governança e dossiê, tarefa 10.0). Muda tela e contrato |
| `conformidade-reviewer` (1ª) | Na atividade gerada com discursiva à mão, `escritoAMao: false` põe o selo de IA na atividade inteira; a tela deve marcar item a item | `TODO.md` (dono: tarefa 11.0) |
| `revisor-geral` (1ª) | `escritoAMao` é opcional no contrato, e a §4 diz que o artefato sempre o responde; torná-lo obrigatório evita ler `undefined` como "gerado por IA" | `TODO.md` (dono: tarefa 11.0, que consome o campo, e a 3.0 no PDF): muda o contrato, e o comentário em `artefato.ts` registra o opcional como escolha |
| `revisor-geral` (1ª) | `POST /v1/atividades-aplicadas` já aceita `mostrarRubrica` e `correcaoCega` e os descarta | `TODO.md` (dono: tarefa 4.0) |
| `revisor-geral` (1ª) | A atividade escrita à mão pode ser aplicada no papel (falta o `MODO_INVALIDO`) e exportada em PDF sem o tratamento de discursiva; testar os dois com artefato sem objetiva | `TODO.md` (dono: tarefas 4.0 e 3.0) |
| `infra-guardian` (1ª) | As duas rotas de escrita leem até 1 MB antes da autenticação; registrar em `docs/infra.md` §3.5 quantas rotas têm esse teto | `TODO.md`: arquivo fora desta tarefa |
| `llm-integrator` (1ª) | `ferramentas.command.ts`: a segunda conferência da geração usa `conteudoDoArtefatoSchema`, que agora aceita discursivas e zero objetivas; usar `conteudoDeAtividadeDoModeloSchema` (D55) | `TODO.md`: arquivo fora desta tarefa; o gateway continua recusando |
| `llm-integrator` (1ª) | Adaptação sem modelo interrompida em `rodando` grava consumo estimado na reentrega ou na varredura | `TODO.md`: o revisor pede anotar ou tratar quando o caminho for tocado |
| `llm-integrator` (1ª) | Comentários desatualizados em `apps/api/src/ia/execucao-command.ts` (bloco de `semModelo` e "conclusão sem efeito") | `TODO.md`: arquivo fora desta tarefa |
| `llm-integrator` (1ª) | `linguagem_direta`, `enunciado_simplificado` e `leitura_de_apoio` não alcançam o texto da discursiva; a tela deve dizer antes de aprovar, e confirmar com o produto | `TODO.md` (dono: tarefa 11.0; a confirmação com o produto é do Joaquim) |
| `conformidade-reviewer`, `tenancy-guardian`, `privacy-guardian`, `infra-guardian`, `llm-integrator`, `revisor-geral` (2ª) | A chave repetida pela mesma pessoa com outro título, turma, disciplina ou discursivas devolve o artefato antigo sem avisar. A tela deve sortear chave nova quando o conteúdo ou a turma mudar (ou o reenvio divergente responder `CONFLITO`, ou a tela abrir o devolvido para conferir); falta a frase na §4 da Tech Spec de que o corpo do reenvio não é conferido | `TODO.md` (dono: tarefa 11.0, a tela de escrever à mão; `infra-guardian` e `conformidade-reviewer` citaram a 12.0, que é a tela do aluno). Recomendação de rodada sem reprovação |
| `test-engineer` (2ª) | Falta o caso em que a mesma pessoa reenvia a chave mudando a turma ou a disciplina | `TODO.md`: recomendação de rodada sem reprovação |
| `tenancy-guardian` e `revisor-geral` (2ª) | Se `#noAlcance()` sair de `porChaveDeEnvio`, nenhum teste quebra; um caso em que o autor perde o vínculo e reenvia a chave prende a cláusula | `TODO.md`: recomendação de rodada sem reprovação; a falta está declarada em "Mutações", e `read(id)` repõe o alcance |
| `privacy-guardian` (2ª) | Depois que o expurgo de `autoria_de_artefato` anula `criado_por`, o reenvio da chave pelo mesmo professor recebe 404; citar no comentário do schema (`packages/core/src/db/schema/artefato.ts`) | `TODO.md`: recomendação de rodada sem reprovação |
| `infra-guardian` (2ª) | Comentar no teste de clique duplo por que o `esperarNaTrava(..., 2)` conta também a primeira requisição | `TODO.md`: recomendação de rodada sem reprovação |
| `llm-integrator` e `revisor-geral` (2ª) | `packages/shared/src/atividade/prova.ts` importa duas vezes de `../assistente/conteudo.js` | `TODO.md`: recomendação de rodada sem reprovação |
| `revisor-geral` (2ª) | `prova.ts` segue usando `MAXIMO_DE_QUESTOES_POR_ATIVIDADE` (`@deprecated`) junto do nome novo; migrar o arquivo inteiro | `TODO.md`: o revisor indica tarefa futura |
| `revisor-geral` (2ª) | Em `escrever`, o reenvio com corpo hoje inválido responde `ENTRADA_INVALIDA` antes da idempotência; citar a ordem no docblock | `TODO.md`: recomendação de rodada sem reprovação |
| `test-engineer` (2ª) | O caso "o código do recorte que a tabela da BNCC não devolve" substitui a resposta de um repositório nosso; se houver código em `CODIGOS_DA_BNCC` fora da semente, ele prova o mesmo sem espião | `TODO.md`: o revisor diz que aqui é aceitável |
| `test-engineer` (2ª) | A chave usada no ano anterior responde 404 pelo `#noAlcance()`; não está escrito em teste nem na Tech Spec | `TODO.md`: recomendação de rodada sem reprovação |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-05 21:27:39 | 2026-12-05 21:28:42 | `tenancy-guardian` | 1 | APROVADO | ac9463e63d457ab01 |
| 2026-12-05 21:27:54 | 2026-12-05 21:29:14 | `privacy-guardian` | 1 | APROVADO | a0904e3e5ce7f0e9b |
| 2026-12-05 21:27:44 | 2026-12-05 21:29:15 | `conformidade-reviewer` | 1 | APROVADO | a8165cdc030548bb8 |
| 2026-12-05 21:28:08 | 2026-12-05 21:29:44 | `revisor-geral` | 1 | APROVADO | aaeb4a8331e74941e |
| 2026-12-05 21:27:58 | 2026-12-05 21:30:08 | `infra-guardian` | 1 | REPROVADO | a496ecbef6522b647 |
| 2026-12-05 21:27:49 | 2026-12-05 21:30:54 | `llm-integrator` | 1 | APROVADO | ad8decd3b795e1ac4 |
| 2026-12-05 21:28:03 | 2026-12-05 21:31:44 | `test-engineer` | 1 | APROVADO | a0bd62f4627e68edd |
| 2026-12-05 22:11:56 | 2026-12-05 22:12:19 | `conformidade-reviewer` | 2 | APROVADO | ab9b6d60ceabd1e3a |
| 2026-12-05 22:11:41 | 2026-12-05 22:12:21 | `tenancy-guardian` | 2 | APROVADO | af3b2ee8fcdecdc21 |
| 2026-12-05 22:11:49 | 2026-12-05 22:12:21 | `privacy-guardian` | 2 | APROVADO | ac9e8738ceb31c8ee |
| 2026-12-05 22:11:34 | 2026-12-05 22:12:26 | `infra-guardian` | 2 | APROVADO | ad7a2f80ecb3a963d |
| 2026-12-05 22:12:03 | 2026-12-05 22:13:10 | `llm-integrator` | 2 | APROVADO | a97ebb7011f89616f |
| 2026-12-05 22:12:18 | 2026-12-05 22:13:11 | `revisor-geral` | 2 | APROVADO | adb7400c26fa87dfd |
| 2026-12-05 22:12:10 | 2026-12-05 22:14:05 | `test-engineer` | 2 | APROVADO | a23df090c6682faea |
