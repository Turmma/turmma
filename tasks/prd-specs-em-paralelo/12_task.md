# Tarefa 12.0 — O ensaio: duas specs de mentira, da abertura ao pouso

**Funcionalidade:** specs-em-paralelo · **Depende de:** 3.0, 5.0, 7.0
**Subagentes obrigatórios:** `privacy-guardian`, `infra-guardian`
**Porte:** grande

## Objetivo

Um teste leva duas specs e uma correção avulsa da abertura aos dois pousos, num repositório temporário, na ordem em que as coisas acontecem.

## Contexto necessário

- `cenarios.md`, parte B, "O ensaio do RF19" (as oito etapas); parte C, o modo de forçar a ordem
- `prd.md` RF19; `techspec.md` §5.1 a §5.4
- `andares-de-teste.ts` (1.0): os andares e a origem local
- `.claude/rules/40-testes.md`. Cada id da tabela de testes está no `cenarios.md`, parte B ou C, com a mutação que o derruba

## Subtarefas

- [x] 12.1 — O repositório do ensaio: duas specs, a avulsa, a origem local, os drivers ligados e a migration de ensaio (diário, `.sql` e snapshot mínimos)
- [x] 12.2 — As oito etapas, um caso cada, em sequência, só pelos comandos de verdade
- [x] 12.3 — Defeito que o ensaio achar: pare e relate, com a tarefa dona. Não o conserte aqui
- [x] 12.4 — Testes: a mutação de cada etapa que a tem no `cenarios.md`

## Arquivos previstos

|Arquivo|Novo ou alterado|
|---|---|
|`tools/processo/ensaio-de-duas-specs.int.test.ts`|novo|
|`tools/processo/ensaio-de-teste.ts`|novo|

## Testes que provam a regra

|Cenário|Tipo|O que prova|O que distingue|Caso|
|---|---|---|---|---|
|RF19.1|processo|o ensaio inteiro|as etapas abaixo|`o ensaio de duas specs e uma correção avulsa (RF19.1)`, as oito|
|etapa 1|processo|`a` ocupa duas, `b` a terceira|os dois quadros iguais|`etapa 1: …`, asserção "os dois quadros"|
|etapa 2|processo|a que colide é recusada, dos dois lados|o motivo|`etapa 2: …`, "a colisão da seguinte" e "a colisão da atual"|
|etapa 3|processo|a linha volta para `a`; a avulsa passa na frente|a `espera` gravada, vazia|`etapa 3: …`, "a linha que b soltou não volta para b" e "a espera gravada"|
|etapa 4|processo|as duas criam migration, D e linha em `docs/lgpd.md`|D pedido antes de escrito|`etapa 4: …`, "dois números, sem nenhum escrito"; as linhas do mapa, na etapa 6|
|etapa 5|processo|`a` pousa; `b` sem a vez é recusada|o `soltar` no térreo, sem andar|`etapa 5: …`, "o motivo da recusa de b" e "a vez depois do pouso de a"|
|etapa 6|processo|`b` traz, junta e conserta|o mapa com as duas linhas|`etapa 6: …`, "o mapa com as duas linhas" e "a guarda depois do juntar"|
|etapa 7|processo|a avulsa pousa; `trazer` de `b` dá conflito|código 4, depois traz|`etapa 7: …`, "o conflito de b" e o `trazer` seguinte|
|etapa 8|processo|`b` pousa, e nada sobra|linha, vez e espera vazias|`etapa 8: …`, "nenhuma linha sobra", "nenhuma vez nem espera" e "as duas pousadas"|

## Como testar

- **Etapas em sequência:** `describe` com estado comum e um `it` por etapa; a que falha deixa as seguintes vermelhas, e a saída diz qual caiu primeiro
- **Comandos:** `rodar`, de `andares-de-teste.ts`, em outro processo, como o Orquestrador os chama
- **Migration:** `migrations.int.test.ts` (5.0), sem banco
- **`gh` falso:** `gh-de-teste.ts` (7.0)
- **Rodar:** `npx vitest run --project processo tools/processo/ensaio-de-duas-specs.int.test.ts`
- **Armadilhas:** cada etapa abaixo de 30 s; a linha de `docs/lgpd.md` é inventada, sem nome de pessoa; compare o conteúdo final, e não só o código de saída

## Autoconferência

As 13 perguntas do `task-template.md`:

1. **Mutações:** um bloco para cada uma das etapas 1 e 3 a 8. As etapas dependem umas das outras, e um caso rodado sozinho cairia na guarda "a etapa anterior não terminou": cada bloco roda o arquivo inteiro e fixa a asserção com `falha:`.
2. **Texto na tela:** não há tela.
3. **O que distingue:** na coluna "Caso". A etapa 2 deixa a linha livre, para a recusa ser a do toque entre specs, e a `b` tem tarefa segurada e outra que se toca, sem as quais a `a` seria recusada pela prioridade antes do que se quer provar.
4. **Checagem que responde antes:** cada recusa afirma o motivo, e não só o código.
5. **Resultado:** o conteúdo final dos arquivos, o registro da máquina e os quadros, lidos antes de os andares serem apagados.
6. **Guarda nova:** nenhuma.
7. **Comentários:** só o que o código faz.
8. **Divergência que cria regra:** nenhuma.
9. **Peça que já existe:** `rodar` e `documento` (`andares-de-teste.ts`), `gh-de-teste.ts`, `migracaoAMao` e `escreverTabela` (`__fixtures__/repo-de-migrations.ts`), `marcarTarefaFeita`, o `prepare` do `package.json` e o `.gitattributes` do repositório.
10. **Corrida:** nenhuma nova; são os casos C das tarefas donas.
11. **Isolamento:** não há repository. Cada linha da tabela tem o caso.
12. **Guardiões:** dado do mapa inventado, e-mail `exemplo.invalid`, nenhum caminho de máquina no arquivo; nada de produção, fila ou migration de banco.
13. **Número medido:** cada etapa levou de 1,3 a 2,3 s, com a carga média da máquina em 8, em três corridas (`npx vitest run --project processo tools/processo/ensaio-de-duas-specs.int.test.ts --reporter=verbose`).

## Fora do escopo desta tarefa

O banco (5.0 e 8.0). O primeiro par real, que a retro dele mede.

## Divergências resolvidas nesta tarefa

nenhuma. O ensaio não achou defeito (12.3).

## Mutações

--faltando: 12 linhas (0 blocos, 12 motivos)

Cada bloco roda o arquivo inteiro (autoconferência, 1). As linhas que o `--faltando` lista são do ajudante `ensaio-de-teste.ts`, que monta o cenário e lê o quadro, sem produção. Os motivos, linha a linha:

- `paralelo` e dependências do `tasks.md` de ensaio (o ternário de `depende`): errado, a partida da etapa 1 ou da 3 é recusada
- `prepare` ausente (`??`): só se o `package.json` perder o script, e então o montador falha ao rodar `false`
- o terminal de cada Orquestrador (`raiz === raizDeB`): é quem o registro reconhece como dono
- o andar já criado (`criada !== undefined`): sem o retorno, o `git worktree add` repetido falha na etapa 2
- o arquivo previsto da tarefa (`??`), o arquivo das duas (`if`) e a parte de cada spec (`spec === 'a'`): o conteúdo final da etapa 8 cai
- as duas expressões do quadro e o `ocupante === null`: os quadros das etapas 1 a 4, 7 e 8 afirmam a lista exata
- `dono === undefined`: sem o termo, a linha da outra spec sai com o nome errado, e a etapa 1 cai
- `oQue.startsWith('tarefa')`: sem o termo, a avulsa ganha o nome de uma spec, e a etapa 3 cai
- das alternativas do quadro (`--alternativas`), sem `tarefa \d+\.0` a linha de tarefa se lê como `livre` e a etapa 1 cai; sem `correção avulsa [\w-]+`, a da avulsa, e a etapa 3 cai

A mutação que a etapa 1 declara no `cenarios.md` (a `a` sem `construcaoDesde`), e que derruba a etapa 3:

```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/ensaio-de-duas-specs.int.test.ts
falha: quem o encontro de b avisa
-     registrarConstrucao(registro, funcionalidade, desde)
+     if (funcionalidade !== 'a') registrarConstrucao(registro, funcionalidade, desde)
```

Etapa 3: a avulsa que recebe a linha não sai da `espera`.

```mutacao
arquivo: tools/processo/espera.ts
teste: tools/processo/ensaio-de-duas-specs.int.test.ts
falha: a espera gravada
    gravarPorRenomeacao(join(checkout, CAMINHO_DA_AVULSA), { slug, linha: numero, desde: (opcoes.agora ?? new Date()).toISOString() })
-     sairDaEspera(registro, DONA_AVULSA, slug)
```

Etapa 3: o quadro sem a marca do RF8 (a tarefa da seguinte em arquivo que a atual já mudou).

```mutacao
arquivo: tools/processo/prioridade.ts
teste: tools/processo/ensaio-de-duas-specs.int.test.ts
falha: a marca da 3.0 de b
-   const mudados = diff.saida.split('\n')
+   const mudados: string[] = []
```

Etapa 4: `decisao` sem gravar a reserva.

```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/ensaio-de-duas-specs.int.test.ts
falha: dois números, sem nenhum escrito
-     registro.decisoes.push({ numero, titulo: limpo, funcionalidade })
```

Etapa 5: `a` sem soltar a vez.

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/ensaio-de-duas-specs.int.test.ts
falha: a vez depois do pouso de a
-     registro.pouso = null
    gravar()
    return { codigo: 0, texto: pousou ? `${dona} pousou, e a vez está livre.` : `${dona} soltou a vez do pouso sem pousar.` }
```

Etapa 6: `juntar` sem acertar o `when`.

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/ensaio-de-duas-specs.int.test.ts
falha: a guarda depois do juntar
-       nova: { ...antiga, idx: numero, tag, when: when + 1 + indice },
+       nova: { ...antiga, idx: numero, tag },
```

Etapa 7: o driver que resolve alteração.

```mutacao
arquivo: tools/processo/git-hooks/juncao-de-documento.ts
teste: tools/processo/ensaio-de-duas-specs.int.test.ts
falha: o conflito de b
- const resolverInsercoes = (trechos: Trecho[]): Trecho[] =>
-   trechos.flatMap((trecho) => (typeof trecho !== 'string' && trecho.base.length === 0 && !tiraDaTabela(trecho) ? [...trecho.deLa, ...trecho.daqui] : [trecho]))
+ const resolverInsercoes = (trechos: Trecho[]): Trecho[] =>
+   trechos.flatMap((trecho) => (typeof trecho !== 'string' && !tiraDaTabela(trecho) ? [...trecho.deLa, ...trecho.daqui] : [trecho]))
```

Etapa 8: `--pousou` sem marcar a spec.

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/ensaio-de-duas-specs.int.test.ts
falha: as duas pousadas
-       registro.specs = registro.specs.map((spec) => (spec.funcionalidade === dona ? { ...spec, pousada: true } : spec))
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| revisor-geral (1ª e 2ª) | Etapa 8, a virada da atual: afirmar o que o quadro de `b` diz sobre quem é a atual | Recusada: o quadro não escreve quem é a atual; só as marcas a citam, e com o andar de `a` desfeito não há marca (`marcasDaSeguinte`, `prioridade.ts`). A virada tem teste próprio em `prioridade.test.ts` (RF6.19 e RF6.24) |
| revisor-geral (1ª e 2ª) | Nada sobra: ler as linhas também depois do pouso | Recusada: depois de `desfazerAndares` as linhas se leem livres de qualquer jeito (`ocupacoes`, `maquina.ts`, só conta os andares), e a asserção não distinguiria nada |
| test-engineer (2ª) | Autoconferência 13: "até 2,3 s" descreve melhor que "de 1,3 a 2,3 s" | Recusada: o documento registra o que foi medido, com a carga dita; com menos carga os tempos caem, todos muito abaixo dos 30 s |
| revisor-geral (2ª) | Acrescentar a marca do RF8 e a mutação nova na etapa 3 do `cenarios.md`, parte B | Recusada: não há id novo; a marca já é o cenário RF8.1 do `cenarios.md`, e a mutação nova está em "Mutações" do documento |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2027-01-02 06:57:19 | 2027-01-02 06:57:58 | `privacy-guardian` | 1 | APROVADO | a18ae502fbf08b7be |
| 2027-01-02 06:57:20 | 2027-01-02 06:58:11 | `infra-guardian` | 1 | APROVADO | ae14b9a3b6c6b5513 |
| 2027-01-02 06:57:21 | 2027-01-02 06:58:30 | `test-engineer` | 1 | APROVADO | a82afca6f0b614241 |
| 2027-01-02 06:57:23 | 2027-01-02 06:58:37 | `revisor-geral` | 1 | APROVADO | ad5b0036d64aef0f0 |
| 2027-01-02 07:21:25 | 2027-01-02 07:21:41 | `privacy-guardian` | 2 | APROVADO | a85ed0444abfd77ac |
| 2027-01-02 07:21:34 | 2027-01-02 07:21:57 | `infra-guardian` | 2 | APROVADO | a78f5fb21aade07b6 |
| 2027-01-02 07:21:43 | 2027-01-02 07:22:09 | `test-engineer` | 2 | APROVADO | ab0e6b053aba470db |
| 2027-01-02 07:21:52 | 2027-01-02 07:22:12 | `revisor-geral` | 2 | APROVADO | ace2f37e4645abb27 |
