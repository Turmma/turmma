# Tarefa 7.0 — O professor lança, por aluno, o nível e a devolutiva das discursivas do papel

**Funcionalidade:** assistente-e-papel-na-discursiva · **Depende de:** 6.0
**Subagentes obrigatórios:** `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`
**Porte:** grande

## Objetivo

Na aplicação no papel encerrada, `GET …/papel/alunos/:alunoId/discursivas` mostra as discursivas do aluno do lote com a versão mais nova, e o `PUT …/:numero` grava níveis e devolutiva pelo mesmo núcleo do `corrigir` da F6c, com `reabrir`, suspensão e lote substituto.

## Contexto necessário

- `techspec.md` §4 (as duas rotas, `FUNCAO_SUSPENSA`, `no-store`), §5.4 ("Lançar"), §6, §7
- `prd.md` RF5, §7
- `cenarios.md` §1 RF5 (lançamento, `NIVEL_INVALIDO`, `reabrir`, suspensão, o contrato do `GET`, `recusarNoPapel`), §1 "Borda" (o lançamento não olha `conversa_e_ferramentas`), §2 (`GET` e `PUT`, o transferido), §3 ("Lançamento duplo", "Reabrir no papel × reabrir"), §4 (a guarda)
- `.claude/rules/10`, `20` (itens 4, 5, 6, 9), `70` (itens 1 e 2a)
- Código: `apps/api/src/atividade/discursiva/correcao-discursiva.service.ts` (`corrigir`, F6c §5.5 e §5.7), `resposta-discursiva.service.ts` (`recusarNoPapel`); `tools/guardas/discursiva-fora-da-ia.ts`

## Subtarefas

- [x] 7.1 — O núcleo do `corrigir` extraído, com o aluno pelo id, `cega = false` e `niveis` nulo como em branco; o caminho online segue igual
- [x] 7.2 — As duas rotas, só na encerrada, aluno do lote e número de discursiva; o resto é o `404`
- [x] 7.3 — A guarda aceita `prova-no-papel/` importando `atividade/discursiva/`
- [x] 7.4 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/api/src/atividade/discursiva/correcao-discursiva.service.ts` | alterado |
| `apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts` | alterado |
| `apps/api/src/atividade/prova-no-papel/discursivas-do-papel.controller.ts` | novo |
| `apps/api/src/atividade/prova-no-papel/discursivas-do-papel.service.ts` | novo |
| `apps/api/src/atividade/prova-no-papel/prova-no-papel.module.ts` | alterado |
| `apps/api/src/atividade/prova-no-papel/discursiva-no-papel.int.test.ts` | novo |
| `apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts` | alterado |
| `apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts` | alterado |
| `tools/guardas/discursiva-fora-da-ia.ts` | alterado |
| `tools/guardas/discursiva-fora-da-ia.test.ts` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| §1 RF5 o `GET`, caminho feliz | integração | `toEqual` da §4; sem `ref` nem semente; `no-store` | sem lançamento, `correcao` ausente | `discursiva-no-papel.int.test.ts › o `GET` traz o aluno e as discursivas`; `…› na redação, o presente sem objetiva`; `contracts.test.ts › assistente-e-papel-na-discursiva 7.0` |
| §1 RF5 o `PUT` | integração | `no-store`; `niveis: null` é em branco |  | `discursiva-no-papel.int.test.ts › o `PUT` grava a versão 1 pendente` |
| §1 RF5 "Lançamento antes de encerrar…" | integração | o `404` do inexistente | `numero` de objetiva | `discursiva-no-papel.int.test.ts › antes de encerrar, na prova online` |
| §1 RF5 `NIVEL_INVALIDO` e a devolutiva acima do teto | integração | a validação no caminho do papel |  | `discursiva-no-papel.int.test.ts › o nível fora da rubrica`; `…› na redação, o presente sem objetiva` |
| §1 RF5 o `reabrir` | integração | `CONFLITO` sem ele; versão 2, lote substituto; o `GET` mostra a 2 com `aprovada: false` | o aluno lê a 1 | `discursiva-no-papel.int.test.ts › sem `reabrir` é `CONFLITO`` |
| §1 RF5 `correcao_de_objetiva` suspensa | integração | `FUNCAO_SUSPENSA` sem lote pendente; com o substituto, junta-se |  | `discursiva-no-papel.int.test.ts › com a correção de objetiva suspensa` |
| §1 RF5 "aluno com tentativa escreve a discursiva 4" | integração | `recusarNoPapel`: `404` antes e depois de encerrar |  | `resposta-discursiva.int.test.ts › o aluno com tentativa (folha lida) escreve a discursiva 4` |
| §2 o `GET` e o `PUT`; o transferido | integração | o mesmo `404`; o transferido vale pela correção | a escola tirada do repository fica vermelha | `prova-no-papel-isolamento.int.test.ts › a aplicação da escola B`; `…› sem vínculo na turma, com o vínculo encerrado`; `…› escola sem ano letivo em curso (a virada com a prova encerrada)`; `…› o aluno da B, o de outra turma`; `…› o corpo com `escolaId``; `…› o transferido depois da prova`; `…› o repository, sozinho: o lançamento` |
| duas disciplinas na turma | integração | o colega só de Matemática recebe `404` na aplicação de Português | vínculo na turma sem a disciplina | `prova-no-papel-isolamento.int.test.ts › sem vínculo na turma, com o vínculo encerrado` (a professora só com Física) |
| homônimos | integração | dois "Ana Souza" no lote: o `PUT` num id não toca o outro |  | `discursiva-no-papel.int.test.ts › dois alunos com o mesmo nome no lote` |
| §3 "Lançamento duplo"; "Reabrir no papel × reabrir" | integração, trava | uma pendente com a devolutiva da segunda; um lote substituto | as duas na trava | `discursiva-no-papel.int.test.ts › lançamento duplo`; `…› reabrir dois alunos` |
| §4 a guarda; §5 o log do lançamento | unidade e integração | `artefato/` segue recusado; só ids, sem devolutiva | quem contorna é acusado; a guarda reprova sem o alvo | `discursiva-fora-da-ia.test.ts › o artefato, as ferramentas dele`, `…› apps/api/src/atividade/prova-no-papel/discursivas-do-papel.service.ts`, `…› nenhum arquivo fora dos permitidos`, `…› o alvo some`; `discursiva-no-papel.int.test.ts › nada do que o professor escreve` |
| §1 "Borda", o lançamento | integração | segue com `conversa_e_ferramentas` suspensa |  | `discursiva-no-papel.int.test.ts › com `conversa_e_ferramentas` suspensa` |

## Como testar

- Núcleo e reabrir: `apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts` e `rever-correcao.int.test.ts › reabrir sem lote pendente é recusado sem gravar nada (FUNCAO_SUSPENSA)…` (336).
- Transferido: `apps/api/src/atividade/prova-no-papel/lancamento.int.test.ts › o transferido depois da prova…` (470).
- Isolamento: `prova-no-papel-isolamento.int.test.ts`; todo id da escola B lido no contexto da A.
- Comando: `npx vitest run --project integracao apps/api/src/atividade/prova-no-papel/discursiva-no-papel.int.test.ts apps/api/src/atividade/discursiva/` e `npx vitest run tools/guardas/discursiva-fora-da-ia.test.ts`.
- Armadilha (retro da F6c, causa 1): a extração não muda o caminho online; a guarda nova leva as duas linhas fixas (quem contorna, o alvo que some).

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

## Fora do escopo desta tarefa

A aprovação, as folhas com `discursivas { lancadas, total }` e o aluno (8.0). A tela (12.0). As linhas do `docs/lgpd.md` do papel são da 8.0.

## Divergências resolvidas nesta tarefa

Nenhuma.

## Mutações

A linha abaixo é o resumo que o `executar-task` pede no começo desta seção, com o que `mutacoes.ts --faltando` contou:

--faltando: 2 linhas (40 blocos, 2 motivos)

O caso "com `conversa_e_ferramentas` suspensa na escola, o lançamento segue" não tem bloco: nenhum código do lançamento olha essa função, e não há cláusula a tirar. Ele protege contra alguém passar a olhá-la.

Sem bloco, com o motivo:

- `if (nova === undefined) throw new InvariantException('lote da reabertura não criado')`: defesa de invariante; `substituirOAprovado` sempre escreve o pendente quando há tentativa, e o aluno do caminho tem uma.
- `if (nome === undefined) throw new InvariantException('aluno do lote sem usuário')`: defesa de invariante; a tentativa tem chave estrangeira para o usuário.

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts › o repository, sozinho: o lançamento de um aluno não volta
falha: toEqual([])
       .where(
         and(
-          eq(correcaoDiscursiva.escolaId, requireEscolaId()),
           eq(correcaoDiscursiva.anoLetivoId, requireAnoEmCurso()),
           eq(correcaoDiscursiva.atividadeAplicadaId, id),
           eq(correcaoDiscursiva.alunoId, alunoId),
         ),
       )
       .orderBy(asc(correcaoDiscursiva.numero), sql`${correcaoDiscursiva.versao} desc`)
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts › o repository, sozinho: o lançamento de um aluno não volta
falha: toEqual([])
       .where(
         and(
           eq(correcaoDiscursiva.escolaId, requireEscolaId()),
-          eq(correcaoDiscursiva.anoLetivoId, requireAnoEmCurso()),
           eq(correcaoDiscursiva.atividadeAplicadaId, id),
           eq(correcaoDiscursiva.alunoId, alunoId),
         ),
       )
       .orderBy(asc(correcaoDiscursiva.numero), sql`${correcaoDiscursiva.versao} desc`)
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
teste: apps/api/src/atividade/prova-no-papel/discursiva-no-papel.int.test.ts › o `PUT` grava a versão 1 pendente
falha: toEqual([{ numero: 4 }, { numero: 5 }])
       .where(
         and(
           eq(correcaoDiscursiva.escolaId, requireEscolaId()),
           eq(correcaoDiscursiva.anoLetivoId, requireAnoEmCurso()),
-          eq(correcaoDiscursiva.atividadeAplicadaId, id),
           eq(correcaoDiscursiva.alunoId, alunoId),
         ),
       )
       .orderBy(asc(correcaoDiscursiva.numero), sql`${correcaoDiscursiva.versao} desc`)
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
teste: apps/api/src/atividade/prova-no-papel/discursiva-no-papel.int.test.ts › o `PUT` grava a versão 1 pendente
       .where(
         and(
           eq(correcaoDiscursiva.escolaId, requireEscolaId()),
           eq(correcaoDiscursiva.anoLetivoId, requireAnoEmCurso()),
           eq(correcaoDiscursiva.atividadeAplicadaId, id),
-          eq(correcaoDiscursiva.alunoId, alunoId),
         ),
       )
       .orderBy(asc(correcaoDiscursiva.numero), sql`${correcaoDiscursiva.versao} desc`)
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
teste: apps/api/src/atividade/prova-no-papel/discursiva-no-papel.int.test.ts › sem `reabrir` é `CONFLITO`
-      .orderBy(asc(correcaoDiscursiva.numero), sql`${correcaoDiscursiva.versao} desc`)
+      .orderBy(asc(correcaoDiscursiva.numero), sql`${correcaoDiscursiva.versao} asc`)
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › a versão aprovada e a em branco sem correção, sem `reabrir`
-  if (ultima?.aprovadaEm === null || !(await repositorio.loteJaAprovado(id))) return false
+  if (!(await repositorio.loteJaAprovado(id))) return false
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/prova-no-papel/discursiva-no-papel.int.test.ts › o `PUT` grava a versão 1 pendente
-  if (ultima?.aprovadaEm === null || !(await repositorio.loteJaAprovado(id))) return false
+  if (ultima?.aprovadaEm === null) return false
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/prova-no-papel/discursiva-no-papel.int.test.ts › sem `reabrir` é `CONFLITO`
falha: toEqual(CONFLITO)
-  if (!reabrir) throw new DomainException(ErrorCode.CONFLITO)
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/prova-no-papel/discursiva-no-papel.int.test.ts › com a correção de objetiva suspensa: reabrir sem lote pendente
-  if (pendente !== undefined) return pendente.id
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/prova-no-papel/discursiva-no-papel.int.test.ts › com a correção de objetiva suspensa: reabrir sem lote pendente
falha: toEqual(SUSPENSA)
-  await exigirFuncaoAtiva(new SuspensaoRepository(tx), 'correcao_de_objetiva')
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts › sem vínculo na turma, com o vínculo encerrado nela e aberto noutra, noutra disciplina
   const aplicacao = await repositorio.aplicacaoTravada(id)
-  if (aplicacao === undefined || aplicacao.estado !== 'encerrada') throw new DomainException(ErrorCode.NAO_ENCONTRADO)
+  if (aplicacao.estado !== 'encerrada') throw new DomainException(ErrorCode.NAO_ENCONTRADO)
   const discursiva = discursivaDoNumero(aplicacao.conteudo, numero)
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/prova-no-papel/discursiva-no-papel.int.test.ts › antes de encerrar, na prova online
   const aplicacao = await repositorio.aplicacaoTravada(id)
-  if (aplicacao === undefined || aplicacao.estado !== 'encerrada') throw new DomainException(ErrorCode.NAO_ENCONTRADO)
+  if (aplicacao === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
   const discursiva = discursivaDoNumero(aplicacao.conteudo, numero)
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/prova-no-papel/discursiva-no-papel.int.test.ts › antes de encerrar, na prova online
-  if (discursiva === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
   const { alunoId, escrita, cega } = await acharOAluno(repositorio, aplicacao)
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/prova-no-papel/discursiva-no-papel.int.test.ts › o nível fora da rubrica
falha: toEqual([niveis, NIVEL_INVALIDO])
-  if (!niveisConferem(niveis, discursiva.rubrica.criterios, escrita)) throw new DomainException(ErrorCode.NIVEL_INVALIDO)
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/prova-no-papel/discursiva-no-papel.int.test.ts › sem `reabrir` é `CONFLITO`
-  const entregaId = reabre ? await loteDaReabertura(tx, aplicacao) : undefined
+  const entregaId = undefined
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/prova-no-papel/discursiva-no-papel.int.test.ts › sem `reabrir` é `CONFLITO`
falha: toEqual([{ depois
-  if (entregaId !== undefined) await registro.save(tx, 'correcao_discursiva.reaberta', { entidadeId: id, depois: { alunoId, numero, versao: salva.versao, entregaId } })
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › a `ref` de uma tentativa apagada entre o `GET` e o `PUT` é 404
-        if (alunoId === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › com a cega desligada, o aluno vem desde o começo
-        const cega = aplicacao.correcaoCega && (await this.#semCorrecao(tx, id)) > 0
+        const cega = (await this.#semCorrecao(tx, id)) > 0
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › `cega` grava verdadeiro antes de revelar
-        const cega = aplicacao.correcaoCega && (await this.#semCorrecao(tx, id)) > 0
+        const cega = aplicacao.correcaoCega
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › as respostas do `GET`, do `PUT` e dos erros dele não levam aluno
-      const nome = cega ? undefined : await new CorrecaoDiscursivaRepository(tx).nomeDoAluno(alunoId)
+      const nome = await new CorrecaoDiscursivaRepository(tx).nomeDoAluno(alunoId)
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/discursivas-do-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/discursiva-no-papel.int.test.ts › sem `reabrir` é `CONFLITO`
-  return { niveis, devolutiva, versao, aprovada: aprovadaEm !== null }
+  return { niveis, devolutiva, versao, aprovada: false }
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/discursivas-do-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/discursiva-no-papel.int.test.ts › antes de encerrar, na prova online
falha: 'a online'
-  if (aplicacao.modo !== 'papel_foto') throw new DomainException(ErrorCode.NAO_ENCONTRADO)
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/discursivas-do-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/discursiva-no-papel.int.test.ts › antes de encerrar, na prova online
falha: 'sem tentativa'
-  if (!(await new RespostasDoPapelRepository(banco).hasTentativa(aplicacao.id, alunoId))) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/discursivas-do-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts › sem vínculo na turma, com o vínculo encerrado nela e aberto noutra, noutra disciplina
-      if (aplicacao === undefined || aplicacao.estado !== 'encerrada') throw new DomainException(ErrorCode.NAO_ENCONTRADO)
+      if (aplicacao.estado !== 'encerrada') throw new DomainException(ErrorCode.NAO_ENCONTRADO)
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/discursivas-do-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/discursiva-no-papel.int.test.ts › antes de encerrar, na prova online
-      if (aplicacao === undefined || aplicacao.estado !== 'encerrada') throw new DomainException(ErrorCode.NAO_ENCONTRADO)
+      if (aplicacao === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/discursivas-do-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/discursiva-no-papel.int.test.ts › o `PUT` grava a versão 1 pendente
-          return { numero, questao: questaoParaCorrigir(discursiva), ...(correcao === undefined ? {} : { correcao: lancamentoDaTela(correcao) }) }
+          return { numero, questao: questaoParaCorrigir(discursiva) }
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/discursivas-do-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/discursiva-no-papel.int.test.ts › o `PUT` grava a versão 1 pendente
-        return { alunoId, escrita: pedido.niveis !== null, cega: false }
+        return { alunoId, escrita: true, cega: false }
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/discursivas-do-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/discursiva-no-papel.int.test.ts › o `PUT` grava a versão 1 pendente
-        return { alunoId, escrita: pedido.niveis !== null, cega: false }
+        return { alunoId, escrita: pedido.niveis !== null, cega: true }
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/discursivas-do-papel.controller.ts
teste: apps/api/src/atividade/prova-no-papel/discursiva-no-papel.int.test.ts › o `GET` traz o aluno e as discursivas
falha: cache: 'no-store'
   @RequirePermissao('atividade_aplicada', 'ver_folhas')
-  @Header('Cache-Control', 'no-store')
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/discursivas-do-papel.controller.ts
teste: apps/api/src/atividade/prova-no-papel/discursiva-no-papel.int.test.ts › o `PUT` grava a versão 1 pendente
falha: cache: 'no-store'
   @RequirePermissao('atividade_aplicada', 'lancar')
-  @Header('Cache-Control', 'no-store')
```

```mutacao
arquivo: tools/guardas/discursiva-fora-da-ia.ts
teste: tools/guardas/discursiva-fora-da-ia.test.ts › nenhum arquivo fora dos permitidos alcança
-  PASTA_DO_PAPEL,
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/resposta-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts › escreve a discursiva 4, antes e depois de encerrar
falha: toEqual(NAO_ENCONTRADO)
-      recusarNoPapel(atividade.modo)
```

```mutacao
arquivo: tools/guardas/discursiva-fora-da-ia.ts
teste: tools/guardas/discursiva-fora-da-ia.test.ts › importar um nome da IA não faz do arquivo um processador
-  if (!arquivo.caminho.startsWith(PASTA_DOS_PROCESSADORES) || ehTeste(arquivo.caminho)) return false
+  if (ehTeste(arquivo.caminho)) return false
```

```mutacao
arquivo: tools/guardas/discursiva-fora-da-ia.ts
teste: tools/guardas/discursiva-fora-da-ia.test.ts › que só importa a IA, sem tabela, passa
-  if (!arquivo.caminho.startsWith(PASTA_DOS_PROCESSADORES) || ehTeste(arquivo.caminho)) return false
+  if (!arquivo.caminho.startsWith(PASTA_DOS_PROCESSADORES)) return false
```

```mutacao
arquivo: tools/guardas/discursiva-fora-da-ia.ts
teste: tools/guardas/discursiva-fora-da-ia.test.ts › o que importa um nome da IA é processador de IA, e é acusado
-  return importacaoDaIa(arvoreDe(arquivo), nomesDaIa) !== undefined
+  return false
```

```mutacao
arquivo: tools/guardas/discursiva-fora-da-ia.ts
teste: tools/guardas/discursiva-fora-da-ia.test.ts › que só importa a IA, sem tabela, passa
-  if (!arquivo.caminho.startsWith(PASTA_DO_PAPEL) || ehTeste(arquivo.caminho)) return []
+  if (ehTeste(arquivo.caminho)) return []
```

```mutacao
arquivo: tools/guardas/discursiva-fora-da-ia.ts
teste: tools/guardas/discursiva-fora-da-ia.test.ts › na pasta do papel, o que não é da IA passa
-  if (!arquivo.caminho.startsWith(PASTA_DO_PAPEL) || ehTeste(arquivo.caminho)) return []
+  if (!arquivo.caminho.startsWith(PASTA_DO_PAPEL)) return []
```

```mutacao
arquivo: tools/guardas/discursiva-fora-da-ia.ts
teste: tools/guardas/discursiva-fora-da-ia.test.ts › na pasta do papel, o que não é da IA passa
-  if (importacao === undefined) return []
```

```mutacao
arquivo: tools/guardas/discursiva-fora-da-ia.ts
teste: tools/guardas/discursiva-fora-da-ia.test.ts › é acusado, mesmo sem tabela
-  return arquivos.flatMap((arquivo) => [...violacoesDaIaNoPapel(arquivo, nomesDaIa), ...(ehPermitido(arquivo, nomesDaIa) ? [] : violacoesDoArquivo(arquivo))])
+  return arquivos.flatMap((arquivo) => (ehPermitido(arquivo, nomesDaIa) ? [] : violacoesDoArquivo(arquivo)))
```

```mutacao
arquivo: tools/guardas/discursiva-fora-da-ia.ts
teste: tools/guardas/discursiva-fora-da-ia.test.ts › os permitidos passam com as três formas
-  return arquivos.flatMap((arquivo) => [...violacoesDaIaNoPapel(arquivo, nomesDaIa), ...(ehPermitido(arquivo, nomesDaIa) ? [] : violacoesDoArquivo(arquivo))])
+  return arquivos.flatMap((arquivo) => [...violacoesDaIaNoPapel(arquivo, nomesDaIa), ...violacoesDoArquivo(arquivo)])
```

## Recomendações sem aplicar

Das tarefas anteriores, o que vinha para a 7.0 foi aplicado: `contracts.test.ts` registra os dois esquemas do lançamento (`privacy-guardian`, 1.0); as rotas novas têm o teste de troca de id (`tenancy-guardian` e `test-engineer`, 1.0); e a reabertura e o recálculo do pendente no papel não destacam "em branco" (`test-engineer`, 6.0).

Das duas rodadas desta tarefa (`.processo/ordens/7_task-r2.md`):

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| revisor-geral (1ª) | Tirar a linha `--faltando` da seção "Mutações" | Não aplicada: o `executar-task` exige a linha no começo da seção. O item 5 da ordem r1 estava errado nesse ponto |
| privacy-guardian (1ª) | A linha 50 do `docs/lgpd.md` citar o `GET …/papel/alunos/:alunoId/discursivas`, com o nome do aluno visto pelo professor | Tarefa 8.0, que já altera o `docs/lgpd.md` (subtarefa 8.5) |
| conformidade-reviewer (1ª) | Confirmar que "quem lançou e quem aprovou" responde, no papel, por `corrigida_por` e a aprovação do lote | Tarefa 8.0, onde entra a aprovação do lote do papel |
| infra-guardian (1ª) | Adiar a contagem de `#semCorrecao` para depois da validação dos níveis | Recusada: o próprio revisor diz que o custo é desprezível, e adiar muda a forma do que `acharOAluno` devolve (`AlunoDaCorrecao`) |
| tenancy-guardian (1ª) | Caso com aplicação da escola A e `alunoId` da B com tentativa, para exercitar `hasTentativa` pela rota | Recusada: `prova-no-papel-isolamento.int.test.ts › o aluno da B, o de outra turma, o de outra aplicação…` já chama as duas rotas em `encerradaA` com `presenteDaB.usuarioId`, que tem a tentativa em `encerradaB` |
| test-engineer (1ª) | `cenarios.md` §2 citar o teste que de fato fica vermelho sem a cláusula de escola | Recusada: a tabela "Testes que provam a regra" e o bloco de mutação de `escolaId` já citam "o repository, sozinho"; o `cenarios.md` não é arquivo desta tarefa |
| revisor-geral (1ª) | Linha `falha:` nos blocos de mutação que não a têm | Recusada: a linha é opcional no formato e o revisor diz que "é só forma" |
| infra-guardian (2ª), revisor-geral (2ª) | A transação do `GET` roda em READ COMMITTED e não dá um retrato só: usar `repeatable read` (com `read only`), ou voltar às leituras soltas | `TODO.md`: não bloqueia (efeito só na tela, some na leitura seguinte), e a transação segue o `read` do online |
| conformidade-reviewer (2ª) | `importacaoDaIa` só olha `import`: na pasta do papel passam `export … from`, `import()` e `require` de IA. Estender a busca ou declarar no "limite declarado" da guarda | `TODO.md`, citando a guarda `tools/guardas/discursiva-fora-da-ia.ts` e a D83 |
| privacy-guardian (2ª) | Um teste que prove o que o comentário da `cega` afirma | `TODO.md` |
| privacy-guardian (2ª) | O mesmo `try/finally` nos outros testes que suspendem uma função | Já atendida no arquivo da tarefa: os dois casos de `discursiva-no-papel.int.test.ts` que suspendem retomam no `finally`. Outros arquivos não são desta tarefa |
| conformidade-reviewer (2ª) | A linha do `guia-do-desenvolvedor.md` citar o caso de teste do papel | Recusada: a linha já aponta `tools/guardas/discursiva-fora-da-ia.test.ts`, onde o caso está |
| revisor-geral (2ª) | Uma linha no `cenarios.md` §4 sobre a IA na pasta do papel | Recusada: a regra está no cabeçalho da guarda e no guia, e o teste a prova; o `cenarios.md` não é arquivo desta tarefa |
| revisor-geral (2ª) | A regex casa com qualquer segmento `ia/` | Recusada por ora: não há o caso hoje, e o revisor diz "fica para quando aparecer" |
| test-engineer (2ª) | A linha "§4 a guarda" da tabela de testes citar os dois casos novos | Recusada: os blocos de mutação do mesmo documento já os citam |
| test-engineer (2ª) | Citar o título completo do `it.each` em dois blocos de mutação | Recusada: o revisor conferiu nesta rodada cada bloco contra o teste que ele cita |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-13 06:24:45 | 2026-12-13 06:25:26 | `tenancy-guardian` | 1 | APROVADO | a7e05659b2d1e440b |
| 2026-12-13 06:24:59 | 2026-12-13 06:25:38 | `infra-guardian` | 1 | APROVADO | a40d86dd77a404a6d |
| 2026-12-13 06:24:48 | 2026-12-13 06:25:44 | `privacy-guardian` | 1 | APROVADO | a708e3d49ad9fc750 |
| 2026-12-13 06:24:51 | 2026-12-13 06:25:45 | `conformidade-reviewer` | 1 | APROVADO | aeac5cadf37e4563e |
| 2026-12-13 06:24:56 | 2026-12-13 06:26:28 | `revisor-geral` | 1 | APROVADO | a4cfaa3c3a38b8b46 |
| 2026-12-13 06:24:53 | 2026-12-13 06:26:47 | `test-engineer` | 1 | APROVADO | a2410055f93c28999 |
| 2026-12-13 06:43:40 | 2026-12-13 06:43:55 | `tenancy-guardian` | 2 | APROVADO | a23357f806fe147a2 |
| 2026-12-13 06:43:44 | 2026-12-13 06:44:07 | `privacy-guardian` | 2 | APROVADO | a295510c8398a3f25 |
| 2026-12-13 06:43:48 | 2026-12-13 06:44:18 | `conformidade-reviewer` | 2 | APROVADO | ad79e84e16c0f8aef |
| 2026-12-13 06:44:00 | 2026-12-13 06:44:20 | `infra-guardian` | 2 | APROVADO | af7329894e6e35256 |
| 2026-12-13 06:43:56 | 2026-12-13 06:44:28 | `revisor-geral` | 2 | APROVADO | a8df0bc6d062a84fd |
| 2026-12-13 06:43:52 | 2026-12-13 06:44:37 | `test-engineer` | 2 | APROVADO | ae550d5903f00a969 |
