# Correção — as sete linhas de código de processo das retros da F6b, da F6 e da F5b

**Origem:** `TODO.md`, seções "Da retrospectiva da F6b" (M2 a M5), "Da retrospectiva da F6" (M1, M2) e "Da retrospectiva da F5b" (M1); `tasks/prd-prova-no-papel/retro.md`, A9 (entram por correção antes da primeira tarefa da F6d).
**Subagentes obrigatórios:** `revisor-geral`, `test-engineer`, `infra-guardian`, `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`
<!-- Os três primeiros vieram no PEDIDO do Orquestrador (a correção mexe em `tools/processo/`, então o `revisor-geral` é obrigatório pelo limite do passo 5 de `corrigir`). Os três últimos são os que `portao-local.ts revisores` pediu pelo que o diff cita (migration, dado pessoal, nota); a correção não toca banco, dado de pessoa nem nota: lê só texto de código de processo. -->

## Sintoma

Sete defeitos do processo que as retros aceitaram e que ficaram no `TODO.md`:

1. (F5b, M1) o `--faltando` não lê `infra/scripts/`: o `.some` → `.every` de `reprovadoPeloIndisponivel` (9.0 da F5b) escapou e virou escalada.
2. (F6, M1) o `--faltando` não vê o ternário dentro de `${…}` de um template nem o `.for('update', { of })`.
3. (F6b, M2) o `--faltando` não vê o `return` com comparação, o limite do zod em `packages/shared/src` nem o `CHECK (`, `TRIGGER` e `WHEN (` da migration `.sql`.
4. (F6b, M3) divergência que não cita o `cenarios.md` chega aos revisores: quatro reprovações do `revisor-geral` (5.0 da F6; 7.0, 16.0 e 19.0 da F6b).
5. (F6, M2 e F6b, M4) migration que cria ou muda índice, gatilho ou check não puxa os testes de integração que escrevem na tabela ou fazem `EXPLAIN` sobre ela: duas esteiras vermelhas na F6 e duas na F6b.
6. (F6b, M5) o laço de espera com `pgrep -f` segue passando pelo hook: 106 min parados na 9.0 da F6 e 30 min na 4.0 da F6b.
7. (achado ao rodar o portão desta correção) `tools/processo/harness/revisores.test.ts` já estava vermelho no HEAD `02c83319`: a A3 da retro da F6b pôs a 13ª pergunta de autoconferência no `task-template.md`, e o RF22 da X7 limita a 12. O portão da tarefa roda a unidade inteira, e nenhuma tarefa ou correção commitaria. A divergência foi triada pelo Arquiteto 2 (`.processo/ordens/triagem-limite-13.md`): sobe-se o limite para 13 aqui mesmo.

## Fora desta correção

Nada: a árvore estava limpa.

## Causa

Os sete defeitos têm a mesma raiz: o processo checava o que as retros anteriores tinham visto, e cada retro achou o buraco seguinte.

1. **`--faltando` sem `infra/scripts/`** (F5b M1): `ehArquivoDoFaltando` só aceitava `tools/`; o `.some` → `.every` da 9.0 da F5b morava em `infra/scripts/`.
2. **`--faltando` cego a três formas de condição** (F6 M1, F6b M2): `semTextoLiteral` apagava o modelo de texto inteiro, e com ele o ternário de `${…}`; a lista de operadores não tinha `.for(` (trava de linha do Drizzle), o `return` com comparação, o limite do zod em `packages/shared/src` nem o `CHECK (`, `TRIGGER` e `WHEN (` da migration `.sql` (que sequer entrava na lista de arquivos).
3. **Divergência sem `cenarios.md`** (F6b M3): `avisoDeDivergencia` olha só linhas novas contra o HEAD e só avisa; nada cobrava a coluna "Onde está na spec" antes de a Mesa chamar o `revisor-geral`.
4. **Migration sem os testes da tabela** (F6 M2, F6b M4): o portão da tarefa roda só os testes que o diff alterou, e o teste que escreve na tabela por SQL direto, ou faz `EXPLAIN` sobre ela, não é alterado por quem cria o índice, o gatilho ou o check.
5. **Laço com `pgrep -f`** (F6b M5): a proibição estava só em texto de skill; o hook de portão não olhava o comando.
6. **`revisores.test.ts` vermelho no HEAD** (achado): a retro da F6b subiu a autoconferência a 13 perguntas e o limite do teste do RF22 ficou em 12.

## Teste que reproduz

Cada linha nasceu com o teste vermelho antes da correção (o M4 e o limite 13 estão provados pelas mutações abaixo):

- `tools/processo/mutacoes.test.ts` (descrição "o --faltando e o que a F5b, a F6 e a F6b deixaram escapar"): `infra/scripts` (incluindo o `.some` → `.every` de `carga.ts`), o ternário e o `&&` em `${…}`, o `.for(`, o `return` com comparação, o limite do zod só em `packages/shared/src` (e `Math.max(` e `Math.min(` fora dele), o `CHECK`, o `TRIGGER` e o `WHEN (` da `.sql` (e o que não é condição: comentário, texto entre aspas, aspa dobrada, nome entre aspas duplas), e a árvore de verdade com `git`.
- `tools/processo/portao-local.test.ts`: a divergência sem `cenarios.md` (funções puras, `revisores` e `--tarefa` como processo, num repositório de teste), e a migration que puxa os testes (o que ela mexe, os testes que ela puxa, um repositório de teste em que duas migrations puxam o mesmo teste, a árvore de verdade com a 0068 e a 0071, e a linha `▶ … entra nos alvos` do portão como processo).
- `tools/processo/hook-portao.test.ts`: o laço com `pgrep -f` negado em dezessete formas (a condição, o corpo com `|| break`, o `if !` do corpo, o `$( )`, o `for` e o `select` aninhados), em qualquer papel, e os comandos que passam calados (o `for` sozinho, o `pgrep -f` depois do `done`, o laço dentro de `sh -c`, que é o limite escrito).
- `tools/processo/harness/revisores.test.ts`: o caso do RF22 "o arquivo de hoje" estava vermelho no HEAD com `MAXIMO_DE_PERGUNTAS = 12`.

## Correção

- `tools/processo/mutacoes.ts`: `ehArquivoDoFaltando` aceita `infra/scripts/` e as migrations `.sql`; `semTextoLiteral` mantém o código de cada `${…}`; operadores novos (`.for(`, `return-cmp`, `limite` só em `packages/shared/src`, sem o `Math.max(` e o `Math.min(`, `CHECK`, `TRIGGER` e `WHEN (` só na `.sql`), e a linha da migration é lida por `itensDaMigration`, sem virar TypeScript.
- `tools/processo/divergencias.ts` e `portao-local.ts`: `motivoDaDivergenciaSemCenarios` bloqueia `revisores` e a `--tarefa` quando a pasta da spec tem `cenarios.md` e uma linha de "Divergências resolvidas nesta tarefa" não o cita na coluna "Onde está na spec" (nem diz `cenarios.md: não descreve`).
- `tools/processo/migrations-puxam-testes.ts` (novo) e `portao-local.ts`: o portão da tarefa soma aos alvos os `*.int.test.ts` que escrevem na tabela por SQL direto, os que fazem `EXPLAIN` sobre ela e os que citam a migration que a nova substitui, e diz o porquê numa linha `▶ <arquivo> entra nos alvos: …`. `tools/ci/e2e-que-cita-literal.test.ts` acompanha: ele fixa a expressão de `alvosDoPortao(...)`, que ganhou o `daMigration`.
- `tools/processo/comando-git.ts`, `portao.ts`: `esperaComPgrepNoLaco` e o bloqueio dele no hook de portão, em toda sessão: o `pgrep -f` em qualquer ponto de um `until` ou `while`, da condição ao `done`, com a mensagem que manda esperar a notificação ou usar `kill -0`. O recorte "só a condição", que a 1ª rodada achou, não era intencional e saiu: o `pgrep -f x || break` do corpo trava do mesmo jeito.
- `tools/processo/harness/revisores.test.ts` e `.claude/skills/executar-task/SKILL.md`: o limite sobe para 13 perguntas, como a triagem do Arquiteto 2 mandou (o teto continua: a 14ª fica vermelha). A skill também passa a contar o que o hook e o portão fazem agora (o laço com `pgrep -f` recusado, os testes que a migration puxa, a divergência sem `cenarios.md`, o que o `--faltando` lê). Não mudam `docs/processo-licoes.md` nem a Tech Spec da X7 (registro datado).
- `TODO.md`: as sete linhas marcadas feitas, e as entradas das recomendações sem aplicar.

## Mutações

--faltando: 69 linhas (82 blocos, 4 motivos)

Cada bloco abaixo tira ou troca uma cláusula nova e nomeia o caso que fica vermelho. O que não tem bloco tem o motivo aqui:

- `fim < modelo.length` é a guarda de término da leitura de um ${ sem a chave que o fecha (caso "o ${ que não fecha", que prova que a leitura termina); sem a guarda o laço não termina, e a mutação travaria o teste em vez de derrubá-lo, o que o portão recusa como corrida estourada.
- O filtro `nosAlvos.has(outro.arquivo)` do `portao-local.ts` é equivalente: pelo `alvosDoPortao`, todo `*.int.test.ts` de `apps/`, `packages/` e `infra/` vai para a integração ou para o infra, e a lista de `testesDasMigrations` só tem esses; ele existe para a linha `▶` dizer o que entrou nos alvos de verdade, e não o que a migration pediu, se um dia o `alvosDoPortao` deixar um de fora.
- O filtro `!ehMigrationSql(arquivo)` de `linhasNovasDaArvore` é equivalente: o `itensDaMigration` não lê `modelo` nem `argumentos`, então ler o `.sql` como TypeScript só custa tempo; o teste da árvore de verdade com a migration nova prova que a linha dela sai sem ele.
- O filtro `arquivo.endsWith('.sql')` de `migrationsDoDisco` é equivalente: a pasta `meta/` do Drizzle virava uma migration vazia, sem efeito em `testesDasMigrations`; o número vem dos quatro primeiros caracteres do nome, e só o filtro evita ler a pasta como arquivo.

```mutacao
arquivo: tools/processo/comando-git.ts
teste: tools/processo/hook-portao.test.ts › a forma longa
-const PGREP_COM_O_PADRAO_NA_LINHA_DE_COMANDO = /^(?:-[A-Za-z]*f[A-Za-z]*|--full)$/
+const PGREP_COM_O_PADRAO_NA_LINHA_DE_COMANDO = /^(?:-[A-Za-z]*f[A-Za-z]*)$/
```

```mutacao
arquivo: tools/processo/comando-git.ts
teste: tools/processo/hook-portao.test.ts › o pgrep dentro de crases
-return [...palavra.matchAll(/\$\(([^)]*)\)|`([^`]*)`/g)].flatMap((achado) => comandosDoShell(achado[1] ?? achado[2] ?? ''))
+return [...palavra.matchAll(/\$\(([^)]*)\)/g)].flatMap((achado) => comandosDoShell(achado[1] ?? ''))
```

```mutacao
arquivo: tools/processo/comando-git.ts
teste: tools/processo/hook-portao.test.ts › until com o pgrep negado
-while (ANTES_DO_PROGRAMA_NO_LACO.has(palavras[i] ?? '')) i++
```

```mutacao
arquivo: tools/processo/comando-git.ts
teste: tools/processo/hook-portao.test.ts › o laço cuja condição usa outro programa
-return programaDe(palavras[i] ?? '') === 'pgrep' && palavras.slice(i + 1).some((palavra) => PGREP_COM_O_PADRAO_NA_LINHA_DE_COMANDO.test(palavra))
+return palavras.slice(i + 1).some((palavra) => PGREP_COM_O_PADRAO_NA_LINHA_DE_COMANDO.test(palavra))
```

```mutacao
arquivo: tools/processo/comando-git.ts
teste: tools/processo/hook-portao.test.ts › o laço com pgrep sem -f
-return programaDe(palavras[i] ?? '') === 'pgrep' && palavras.slice(i + 1).some((palavra) => PGREP_COM_O_PADRAO_NA_LINHA_DE_COMANDO.test(palavra))
+return programaDe(palavras[i] ?? '') === 'pgrep'
```

```mutacao
arquivo: tools/processo/comando-git.ts
teste: tools/processo/hook-portao.test.ts › o pgrep dentro de
-if ([palavras, ...palavras.flatMap(comandosDeSubstituicao)].some(ehPgrepComOPadraoNaLinhaDeComando)) return true
+if ([palavras].some(ehPgrepComOPadraoNaLinhaDeComando)) return true
```

```mutacao
arquivo: tools/processo/comando-git.ts
teste: tools/processo/hook-portao.test.ts › depois de um for aninhado
-const palavra = palavras.find((candidata) => !PALAVRAS_DE_BLOCO.has(candidata))
+const palavra = palavras[0]
```

```mutacao
arquivo: tools/processo/comando-git.ts
teste: tools/processo/hook-portao.test.ts › until com o pgrep negado
-if (palavra === 'until' || palavra === 'while') return true
+if (palavra === 'while') return true
```

```mutacao
arquivo: tools/processo/comando-git.ts
teste: tools/processo/hook-portao.test.ts › while com o pgrep
-if (palavra === 'until' || palavra === 'while') return true
+if (palavra === 'until') return true
```

```mutacao
arquivo: tools/processo/comando-git.ts
teste: tools/processo/hook-portao.test.ts › depois de um for aninhado
-return palavra === 'for' || palavra === 'select' ? false : null
+return palavra === 'select' ? false : null
```

```mutacao
arquivo: tools/processo/comando-git.ts
teste: tools/processo/hook-portao.test.ts › depois de um select aninhado
-return palavra === 'for' || palavra === 'select' ? false : null
+return palavra === 'for' ? false : null
```

```mutacao
arquivo: tools/processo/comando-git.ts
teste: tools/processo/hook-portao.test.ts › depois de um for aninhado
-if (aberto !== null) abertos.push(aberto)
+if (aberto === true) abertos.push(aberto)
```

```mutacao
arquivo: tools/processo/comando-git.ts
teste: tools/processo/hook-portao.test.ts › o pgrep -f depois do laço
-else if (palavras[0] === 'done') abertos.pop()
```

```mutacao
arquivo: tools/processo/comando-git.ts
teste: tools/processo/hook-portao.test.ts › o pgrep -f fora de laço
-if (!abertos.includes(true)) continue
```

```mutacao
arquivo: tools/processo/portao.ts
teste: tools/processo/hook-portao.test.ts › while com o pgrep
-if (laco !== null) return laco
+
```

```mutacao
arquivo: tools/processo/portao.ts
teste: tools/processo/hook-portao.test.ts › o pgrep -f fora de laço
-if (!esperaComPgrepNoLaco(comando)) return null
```

```mutacao
arquivo: tools/processo/divergencias.ts
teste: tools/processo/portao-local.test.ts › nome parecido não vale
-const CITA_O_CENARIOS = /(?<![\w.-])(?:[\w.-]+\/)*cenarios\.md(?!\w)/
+const CITA_O_CENARIOS = /cenarios\.md(?!\w)/
```

```mutacao
arquivo: tools/processo/divergencias.ts
teste: tools/processo/portao-local.test.ts › divergência em texto corrido
-const coluna = partes !== null && partes.length >= 3 ? (partes[partes.length - 1] ?? '') : linha
+const coluna = partes.length >= 3 ? (partes[partes.length - 1] ?? '') : linha
```

```mutacao
arquivo: tools/processo/divergencias.ts
teste: tools/processo/portao-local.test.ts › a tabela de duas colunas vale pela linha inteira
-const coluna = partes !== null && partes.length >= 3 ? (partes[partes.length - 1] ?? '') : linha
+const coluna = partes !== null ? (partes[partes.length - 1] ?? '') : linha
```

```mutacao
arquivo: tools/processo/divergencias.ts
teste: tools/processo/portao-local.test.ts › sem cenarios.md na pasta
-if (!existsSync(join(raiz, posix.dirname(documento), 'cenarios.md'))) return null
```

```mutacao
arquivo: tools/processo/divergencias.ts
teste: tools/processo/portao-local.test.ts › com cenarios.md e todas as linhas quites
-if (sem.length === 0) return null
```

```mutacao
arquivo: tools/processo/divergencias.ts
teste: tools/processo/portao-local.test.ts › com uma linha só
-`a pasta da spec tem cenarios.md e ${String(sem.length)} ${sem.length === 1 ? 'linha' : 'linhas'} de "Divergências resolvidas nesta tarefa" de ${documento} não o cita${sem.length === 1 ? '' : 'm'} ` +
+`a pasta da spec tem cenarios.md e ${String(sem.length)} linhas de "Divergências resolvidas nesta tarefa" de ${documento} não o cita${sem.length === 1 ? '' : 'm'} ` +
```

```mutacao
arquivo: tools/processo/migrations-puxam-testes.ts
teste: tools/processo/portao-local.test.ts › a 0071 da F6b puxa o teste do worker
-const MIGRATION = /^packages\/core\/drizzle\/\d{4}_[^/]+\.sql$/
+const MIGRATION = /^$/
```

```mutacao
arquivo: tools/processo/migrations-puxam-testes.ts
teste: tools/processo/portao-local.test.ts › o gatilho de restrição
-const GATILHO = new RegExp(`\\bCREATE\\s+(?:OR\\s+REPLACE\\s+)?(?:CONSTRAINT\\s+)?TRIGGER\\s+${NOME}[^;]*?\\sON\\s+${NOME}([^;]*)`, 'gi')
+const GATILHO = new RegExp(`\\bCREATE\\s+(?:OR\\s+REPLACE\\s+)?TRIGGER\\s+${NOME}[^;]*?\\sON\\s+${NOME}([^;]*)`, 'gi')
```

```mutacao
arquivo: tools/processo/migrations-puxam-testes.ts
teste: tools/processo/portao-local.test.ts › o gatilho de restrição
-const EXECUTA = new RegExp(`\\bEXECUTE\\s+(?:FUNCTION|PROCEDURE)\\s+${NOME}`, 'gi')
+const EXECUTA = new RegExp(`\\bEXECUTE\\s+FUNCTION\\s+${NOME}`, 'gi')
```

```mutacao
arquivo: tools/processo/migrations-puxam-testes.ts
teste: tools/processo/portao-local.test.ts › o gatilho que a migration só apaga
-const GATILHO_APAGADO = new RegExp(`\\bDROP\\s+TRIGGER\\s+(?:IF\\s+EXISTS\\s+)?${NOME}\\s+ON\\s+${NOME}`, 'gi')
+const GATILHO_APAGADO = new RegExp(`\\bDROP\\s+TRIGGER\\s+${NOME}\\s+ON\\s+${NOME}`, 'gi')
```

```mutacao
arquivo: tools/processo/migrations-puxam-testes.ts
teste: tools/processo/portao-local.test.ts › índice criado: a tabela dele
-const INDICE = new RegExp(`\\bCREATE\\s+(?:UNIQUE\\s+)?INDEX\\s+(?:CONCURRENTLY\\s+)?(?:IF\\s+NOT\\s+EXISTS\\s+)?${NOME}\\s+ON\\s+(?:ONLY\\s+)?${NOME}`, 'gi')
+const INDICE = new RegExp(`\\bCREATE\\s+INDEX\\s+(?:CONCURRENTLY\\s+)?(?:IF\\s+NOT\\s+EXISTS\\s+)?${NOME}\\s+ON\\s+(?:ONLY\\s+)?${NOME}`, 'gi')
```

```mutacao
arquivo: tools/processo/migrations-puxam-testes.ts
teste: tools/processo/portao-local.test.ts › índice criado: a tabela dele
-const INDICE_APAGADO = new RegExp(`\\bDROP\\s+INDEX\\s+(?:CONCURRENTLY\\s+)?(?:IF\\s+EXISTS\\s+)?${NOME}`, 'gi')
+const INDICE_APAGADO = new RegExp(`\\bDROP\\s+INDEX\\s+(?:CONCURRENTLY\\s+)?${NOME}`, 'gi')
```

```mutacao
arquivo: tools/processo/migrations-puxam-testes.ts
teste: tools/processo/portao-local.test.ts › a função refeita sozinha
-const FUNCAO = new RegExp(`\\bCREATE\\s+(?:OR\\s+REPLACE\\s+)?FUNCTION\\s+${NOME}`, 'gi')
+const FUNCAO = new RegExp(`\\bCREATE\\s+FUNCTION\\s+${NOME}`, 'gi')
```

```mutacao
arquivo: tools/processo/migrations-puxam-testes.ts
teste: tools/processo/portao-local.test.ts › check que entra ou constraint que sai
-const ALTER_COM_CHECK = new RegExp(`\\bALTER\\s+TABLE\\s+(?:ONLY\\s+)?(?:IF\\s+EXISTS\\s+)?${NOME}\\s+([^;]*?\\b(?:CHECK\\s*\\(|DROP\\s+CONSTRAINT\\b)[^;]*)`, 'gi')
+const ALTER_COM_CHECK = new RegExp(`\\bALTER\\s+TABLE\\s+(?:ONLY\\s+)?(?:IF\\s+EXISTS\\s+)?${NOME}\\s+([^;]*?\\b(?:CHECK\\s*\\()[^;]*)`, 'gi')
```

```mutacao
arquivo: tools/processo/migrations-puxam-testes.ts
teste: tools/processo/portao-local.test.ts › o nome da constraint que o ALTER TABLE adiciona
-const CONSTRAINT = new RegExp(`\\b(?:ADD|DROP)\\s+CONSTRAINT\\s+(?:IF\\s+EXISTS\\s+)?${NOME}`, 'gi')
+const CONSTRAINT = new RegExp(`\\bADD\\s+CONSTRAINT\\s+(?:IF\\s+EXISTS\\s+)?${NOME}`, 'gi')
```

```mutacao
arquivo: tools/processo/migrations-puxam-testes.ts
teste: tools/processo/portao-local.test.ts › sem contar o que está só em comentário
-return sql.replace(/--[^\n]*/g, '')
+return sql.replace(/$^/g, '')
```

```mutacao
arquivo: tools/processo/migrations-puxam-testes.ts
teste: tools/processo/portao-local.test.ts › o que cita o número da migration que a nova substitui
-const nomes = [...objetos].map((nome) => new RegExp(`(?<![\\w])${nome}(?![\\w])`))
+const nomes = [...objetos].map((nome) => new RegExp(nome))
```

```mutacao
arquivo: tools/processo/migrations-puxam-testes.ts
teste: tools/processo/portao-local.test.ts › migration sem índice, gatilho nem check
-if (motivo !== null) puxados.push({ arquivo: teste.arquivo, motivo })
+puxados.push({ arquivo: teste.arquivo, motivo })
```

```mutacao
arquivo: tools/processo/migrations-puxam-testes.ts
teste: tools/processo/portao-local.test.ts › o que escreve na tabela por SQL direto
-const escreve = new RegExp(`\\b(?:update|insert\\s+into)\\s+(?:only\\s+)?(?:"?\\w+"?\\.)?"?${tabela}"?(?![\\w])`, 'i')
+const escreve = new RegExp(`\\b(?:update|insert\\s+into)\\s+(?:"?\\w+"?\\.)?"?${tabela}"?(?![\\w])`, 'i')
```

```mutacao
arquivo: tools/processo/migrations-puxam-testes.ts
teste: tools/processo/portao-local.test.ts › o que escreve na tabela por SQL direto
-if (escreve.test(teste.texto)) return `${ondeMexe} de "${tabela}", e ele escreve nela por SQL direto`
```

```mutacao
arquivo: tools/processo/migrations-puxam-testes.ts
teste: tools/processo/portao-local.test.ts › o que faz EXPLAIN sobre a tabela
-if (/\bexplain\b/i.test(teste.texto) && new RegExp(`(?<![\\w])${tabela}(?![\\w])`).test(teste.texto)) return `${ondeMexe} de "${tabela}", e ele faz EXPLAIN sobre ela`
+if (new RegExp(`(?<![\\w])${tabela}(?![\\w])`).test(teste.texto)) return `${ondeMexe} de "${tabela}", e ele faz EXPLAIN sobre ela`
```

```mutacao
arquivo: tools/processo/migrations-puxam-testes.ts
teste: tools/processo/portao-local.test.ts › o que faz EXPLAIN sobre a tabela
-if (/\bexplain\b/i.test(teste.texto) && new RegExp(`(?<![\\w])${tabela}(?![\\w])`).test(teste.texto)) return `${ondeMexe} de "${tabela}", e ele faz EXPLAIN sobre ela`
+if (/\bexplain\b/i.test(teste.texto)) return `${ondeMexe} de "${tabela}", e ele faz EXPLAIN sobre ela`
```

```mutacao
arquivo: tools/processo/migrations-puxam-testes.ts
teste: tools/processo/portao-local.test.ts › o que cita o número da migration que a nova substitui
-const cita = substituidas.find((numero) => new RegExp(`(?<!\\d)${numero}(?!\\d)`).test(teste.texto))
+const cita = substituidas.find((numero) => new RegExp(`${numero}`).test(teste.texto))
```

```mutacao
arquivo: tools/processo/migrations-puxam-testes.ts
teste: tools/processo/portao-local.test.ts › migration sem índice, gatilho nem check
-return cita === undefined ? null : `a migration ${migration.numero} substitui a ${cita}, e ele a cita`
+return `a migration ${migration.numero} substitui a ${cita}, e ele a cita`
```

```mutacao
arquivo: tools/processo/migrations-puxam-testes.ts
teste: tools/processo/portao-local.test.ts › sem migration alterada, nada é puxado nem lido
-if (caminhos.length === 0) return []
```

```mutacao
arquivo: tools/processo/migrations-puxam-testes.ts
teste: tools/processo/portao-local.test.ts › índice criado: a tabela dele
-for (const indice of doBanco.flatMap(indicesDe).filter((outro) => outro.nome === nome)) anotar(indice.tabela)
+for (const indice of doBanco.flatMap(indicesDe)) anotar(indice.tabela)
```

```mutacao
arquivo: tools/processo/migrations-puxam-testes.ts
teste: tools/processo/portao-local.test.ts › o que cita o número da migration que a nova substitui
-.filter((outra) => outra.numero < migration.numero)
```

```mutacao
arquivo: tools/processo/migrations-puxam-testes.ts
teste: tools/processo/portao-local.test.ts › índice criado: a tabela dele
-tabelas.delete('')
```

```mutacao
arquivo: tools/processo/migrations-puxam-testes.ts
teste: tools/processo/portao-local.test.ts › o gatilho sem EXECUTE no texto
-objetos.delete('')
```

```mutacao
arquivo: tools/processo/migrations-puxam-testes.ts
teste: tools/processo/portao-local.test.ts › o teste puxado por mais de uma migration entra uma vez
-return [...new Map(puxados.map((puxado) => [puxado.arquivo, puxado])).values()].sort((a, b) => a.arquivo.localeCompare(b.arquivo))
+return puxados.sort((a, b) => a.arquivo.localeCompare(b.arquivo))
```

```mutacao
arquivo: tools/processo/migrations-puxam-testes.ts
teste: tools/processo/portao-local.test.ts › o teste puxado por mais de uma migration entra uma vez
-return [...new Map(puxados.map((puxado) => [puxado.arquivo, puxado])).values()].sort((a, b) => a.arquivo.localeCompare(b.arquivo))
+return [...new Map(puxados.map((puxado) => [puxado.arquivo, puxado])).values()]
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › a migration nova com gatilho e check é listada
-if (/^packages\/core\/drizzle\/[^/]+\.sql$/.test(arquivo)) return true
+if (/^$/.test(arquivo)) return true
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › a condição nova em infra/scripts/carga.ts é listada
-if (!/^(?:tools|infra\/scripts)\/.+\.[cm]?[jt]sx?$/.test(arquivo)) return false
+if (!/^(?:tools)\/.+\.[cm]?[jt]sx?$/.test(arquivo)) return false
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › texto fixo do modelo com
-.replace(/'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|`(?:[^`\\]|\\.)*`/g, (texto) => (texto.startsWith('`') ? codigoDoModelo(texto) : "''"))
+.replace(/'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"/g, (texto) => (texto.startsWith('`') ? codigoDoModelo(texto) : "''"))
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › escapado, que é texto
-if (modelo[i] === '\\') i += 1
+if (modelo[i] === '\\') i += 0
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › a chave de texto fixo sem cifrão
-else if (modelo[i] === '$' && modelo[i + 1] === '{') {
+else if (modelo[i + 1] === '{') {
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › o cifrão que não abre
-else if (modelo[i] === '$' && modelo[i + 1] === '{') {
+else if (modelo[i] === '$') {
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › com chaves dentro
-while (fim < modelo.length && aberta > 0) {
+while (fim < modelo.length && aberta > 1) {
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › com chaves dentro
-if (modelo[fim] === '{') aberta += 1
+if (modelo[fim] === '{') aberta += 0
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › o ternário que só aparece no texto fixo
-else if (modelo[fim] === '}') aberta -= 1
+else if (modelo[fim] === '}') aberta -= 0
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › é achado em packages/shared/src
-const LIMITE_DO_ZOD = /(?<!Math)\.(?:min|max|length|nonnegative|positive|int|regex)\(|\bz\.uuid\(/
+const LIMITE_DO_ZOD = /(?<!Math)\.(?:min|max|length|nonnegative|positive|int)\(|\bz\.uuid\(/
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › Math.max e Math.min não são limite
-const LIMITE_DO_ZOD = /(?<!Math)\.(?:min|max|length|nonnegative|positive|int|regex)\(|\bz\.uuid\(/
+const LIMITE_DO_ZOD = /\.(?:min|max|length|nonnegative|positive|int|regex)\(|\bz\.uuid\(/
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › da 1.0 da F6
-{ nome: '.for(', acha: (codigo) => /(?<!Symbol)\.for\(/.test(codigo) },
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › o Symbol.for
-{ nome: '.for(', acha: (codigo) => /(?<!Symbol)\.for\(/.test(codigo) },
+{ nome: '.for(', acha: (codigo) => /\.for\(/.test(codigo) },
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › a anisotropia da 14.0
-{ nome: 'return-cmp', acha: (codigo) => /\breturn\b[^;]*\s(?:<=?|>=?|===|!==)\s/.test(codigo) },
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › comparação sem espaço
-{ nome: 'return-cmp', acha: (codigo) => /\breturn\b[^;]*\s(?:<=?|>=?|===|!==)\s/.test(codigo) },
+{ nome: 'return-cmp', acha: (codigo) => /\breturn\b[^;]*(?:<=?|>=?|===|!==)/.test(codigo) },
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › lê as linhas novas de infra/scripts, versionado e novo
-const novas = linhasAcrescentadas(git('diff', '-U0', '--no-color', '--no-ext-diff', '--no-renames', 'HEAD', '--', 'apps', 'packages', 'tools', 'infra/scripts'))
+const novas = linhasAcrescentadas(git('diff', '-U0', '--no-color', '--no-ext-diff', '--no-renames', 'HEAD', '--', 'apps', 'packages', 'tools'))
-for (const arquivo of git('ls-files', '--others', '--exclude-standard', '-z', '--', 'apps', 'packages', 'tools', 'infra/scripts').split('\0')) {
+for (const arquivo of git('ls-files', '--others', '--exclude-standard', '-z', '--', 'apps', 'packages', 'tools').split('\0')) {
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › o check do ALTER TABLE
-{ nome: 'CHECK', acha: /\bCHECK\s*\(/i },
+{ nome: 'NEVER', acha: /\bCHECK\s*\(/i },
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › a palavra dentro de outra
-{ nome: 'TRIGGER', acha: /\bTRIGGER\b/i },
+{ nome: 'TRIGGER', acha: /TRIGGER/i },
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › o WHEN sem parêntese
-{ nome: 'WHEN', acha: /\bWHEN\s*\(/i },
+{ nome: 'WHEN', acha: /\bWHEN\b/i },
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › o texto entre aspas simples
-.replace(/'[^']*'/g, "''")
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › o identificador entre aspas duplas
-.replace(/"[^"]*"/g, '""')
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › o comentário no fim
-.replace(/--.*$/, '')
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › o ternário da 8.0 da F6
-return operador.doArquivo === undefined || operador.doArquivo(arquivo)
+return operador.doArquivo(arquivo)
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › é achado em packages/shared/src
-return operador.doArquivo === undefined || operador.doArquivo(arquivo)
+return operador.doArquivo === undefined
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › o gatilho UPDATE OF da 1.0
-if (ehMigrationSql(arquivo)) {
+if (false) {
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › só em packages/shared/src
falha: not.toContain('limite')
-return OPERADORES_DE_CONDICAO.filter((operador) => valeNoArquivo(operador, arquivo) && operador.acha(codigo, aparada)).map((operador) => operador.nome)
+return OPERADORES_DE_CONDICAO.filter((operador) => operador.acha(codigo, aparada)).map((operador) => operador.nome)
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › o forEach
-return OPERADORES_DE_CONDICAO.filter((operador) => valeNoArquivo(operador, arquivo) && operador.acha(codigo, aparada)).map((operador) => operador.nome)
+return OPERADORES_DE_CONDICAO.filter((operador) => valeNoArquivo(operador, arquivo)).map((operador) => operador.nome)
```

```mutacao
arquivo: tools/processo/portao-local.ts
teste: tools/processo/portao-local.test.ts › `revisores` lista a divergência sem cenarios.md
-if (semCenarios !== null) bloqueios.push(semCenarios)
+if (semCenarios === null) bloqueios.push(semCenarios)
```

```mutacao
arquivo: tools/processo/portao-local.ts
teste: tools/processo/portao-local.test.ts › sem `--tarefa`, o portão completo não diz
falha: not.toContain('entra nos alvos')
-const daMigration = daTarefa ? testesDasMigrations(raiz, alteradosDaArvore) : []
+const daMigration = testesDasMigrations(raiz, alteradosDaArvore)
```

```mutacao
arquivo: tools/processo/portao-local.ts
teste: tools/processo/portao-local.test.ts › `--tarefa` com migration nova diz quais testes entram
-const alvos = alvosDoPortao([...alteradosDaArvore, ...extras, ...citados.map((citado) => citado.arquivo), ...daMigration.map((puxado) => puxado.arquivo)])
+const alvos = alvosDoPortao([...alteradosDaArvore, ...extras, ...citados.map((citado) => citado.arquivo)])
```

```mutacao
arquivo: tools/processo/portao-local.ts
teste: tools/processo/portao-local.test.ts › `--tarefa` fica vermelho antes de qualquer suíte
-if (semCenarios !== null) {
+if (semCenarios === null) {
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › a linha mista é lida como TypeScript e como template
-return [...condicoesDaLinha(nova.texto, nova.arquivo), ...(nova.modelo === undefined ? [] : [nova.modelo])]
+return [...condicoesDaLinha(nova.texto, nova.arquivo)]
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › a linha da migration sem operador de SQL não é listada
 const condicoes = condicoesDaLinha(nova.texto, nova.arquivo)
-return condicoes.length > 0 && !alcancada ? [{ ...nova, condicoes }] : []
+return !alcancada ? [{ ...nova, condicoes }] : []
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › o bloco que cita a linha da migration a tira da lista
 const condicoes = condicoesDaLinha(nova.texto, nova.arquivo)
-return condicoes.length > 0 && !alcancada ? [{ ...nova, condicoes }] : []
+return condicoes.length > 0 ? [{ ...nova, condicoes }] : []
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › a linha da migration sem bloco é listada, com o operador dela
-.flatMap((nova) => (ehMigrationSql(nova.arquivo) ? itensDaMigration(nova, contexto) : itensDaLinha(nova, contexto)))
+.flatMap((nova) => (itensDaLinha(nova, contexto)))
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| tenancy-guardian (1ª) | Ensinar o `portao-local.ts revisores` a não pedir o `tenancy-guardian` quando o diff fica em `tools/processo/` e só lê `.sql` como texto | `TODO.md`: muda quem o portão convoca, não cabe em poucas linhas |
| infra-guardian (1ª) | `migrations-puxam-testes.ts` puxa todo `*.int.test.ts` com `explain` e o nome da tabela em qualquer ponto; numa tabela de nome comum enche o portão | `TODO.md`, para a retro, se o tempo do portão subir (o próprio revisor o deixa registrado para isso) |
| privacy-guardian (1ª) | Conferir que a linha `▶ … entra nos alvos` nunca cite trecho de teste com dado de fixture | Recusada: condicional ("se um dia passar a citar"); hoje a linha leva só o caminho e o motivo |
| privacy-guardian (1ª) | A pergunta de fechamento não muda com esta correção | Recusada: é constatação, não pede mudança |
| conformidade-reviewer (1ª) | Confirmar na validação que `mvp-tables.int.test.ts` é puxado por migration que mude a constraint ou o gatilho de autor da nota | `TODO.md`: a conferência só se faz com uma migration real em tabela de nota, e esta correção não tem uma |
| conformidade-reviewer (1ª) | Trocar `entrega`/`nota` por nome neutro nos textos de exemplo | Recusada: o revisor mesmo diz que não fere nenhuma regra, e o nome está em blocos de mutação e nomes de teste de vários arquivos |
| revisor-geral (1ª) | Descrever o portão novo também em `.claude/rules/40-testes.md`, seção "O portão" | `TODO.md`: o arquivo está fora do que esta correção toca (a parte da skill entrou nesta rodada) |
| test-engineer (1ª) | O `EXPRESSAO_REGULAR` de `mutacoes.ts` não aceita `=>` antes de `/…/`, e é por isso que os itens 2 e 3 passaram calados no `--faltando` | `TODO.md`, como correção do `--faltando` (o revisor mesmo pede essa entrada): mexe na leitura de toda linha, não cabe em poucas linhas |
| test-engineer (1ª) | Os testes de `testesDasMigrations` sobre a árvore real (a 0068, o `EXPLAIN` da Semana, `encerrar-provas.int.test.ts`) quebram se alguém editar esses arquivos; trocar por fixture em repositório temporário | `TODO.md`: reescreve vários testes e não cabe em poucas linhas |
| revisor-geral (2ª) | A crase sem aspas e com espaço dentro (`until [ -z \`pgrep -f vitest\` ]; do sleep 5; done`) ainda passa pelo hook: `comandosDoShell` parte a crase nas palavras, e `comandosDeSubstituicao` só a acha quando cabe numa palavra. Ou reconhecer a crase antes de partir, ou escrever o limite no docstring e pôr a forma entre os casos calados | `TODO.md`, entrada nova: o conserto mexe na leitura do comando inteiro. A falha já existia na 1ª rodada e a skill manda esperar por `kill -0` |
| revisor-geral (2ª) | `done>log`, sem espaço, não fecha o laço, e o `pgrep -f` de depois é recusado como se estivesse dentro dele. Recusa demais, não deixa passar nada | `TODO.md`, na mesma entrada da linha acima |
| revisor-geral (2ª) | O documento diz "dezessete formas" e a lista de negados tem 17; se um caso for acrescentado, o número muda junto | Sem ação: condicional, e nenhum caso foi acrescentado |
| test-engineer (2ª) | O motivo do `.endsWith('.sql')` termina com "só o filtro evita ler a pasta como arquivo", que soa como mutação não equivalente; a frase certa é "sem o filtro, o `lerOuVazio` engole o erro de ler a pasta e a devolve vazia" | Recusada: é texto do documento desta correção, o motivo (mutação equivalente) está certo e o próprio revisor aprovou com ele |
| test-engineer (2ª) | Uma segunda mutação do `includes(true)` (`includes(true)` → `length > 0`), pega por "o pgrep -f num for, que não espera nada", fixaria a diferença entre o `for` e o laço de espera | `TODO.md`: entra na próxima tarefa que tocar `esperaComPgrepNoLaco` |
| test-engineer (2ª) | O `--faltando` continua sem ver a expressão regular depois de `=>` | Já registrada no `TODO.md` pela ordem da rodada 1 |
| infra-guardian (2ª) | O limite do UUID (`…-0068-…`) somado ao `explain` com o nome da tabela em qualquer ponto só deixa o portão mais pesado; na retro, ver se o tempo do portão subiu e, se subiu, exigir o número da migration no nome de um `.sql` ou depois da palavra "migration" | Já registrada no `TODO.md` pela ordem da rodada 1 (o `explain` amplo); a retro confere o tempo do portão |
| conformidade-reviewer (2ª) | Quando a pendência do `TODO.md` for conferida com uma migration real, a linha `▶ … entra nos alvos` precisa citar `packages/core/src/db/schema/mvp/mvp-tables.int.test.ts`; se não citar, a conferência falhou | Já registrada no `TODO.md` pela ordem da rodada 1; fica como critério da conferência |
| tenancy-guardian (2ª), privacy-guardian (2ª) | Nenhuma nova (o `privacy-guardian` confirma as duas recusas da rodada 1) | Nada |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-01 13:35:49 | 2026-12-01 13:36:02 | `tenancy-guardian` | 1 | APROVADO | acecd58290d8490cf |
| 2026-12-01 13:35:47 | 2026-12-01 13:36:05 | `infra-guardian` | 1 | APROVADO | a68721532300c1ee6 |
| 2026-12-01 13:35:51 | 2026-12-01 13:36:16 | `privacy-guardian` | 1 | APROVADO | a0ca4b062afdc5d55 |
| 2026-12-01 13:35:53 | 2026-12-01 13:36:19 | `conformidade-reviewer` | 1 | APROVADO | ac770a298b4f43388 |
| 2026-12-01 13:35:44 | 2026-12-01 13:37:32 | `revisor-geral` | 1 | REPROVADO | ad4b0e8a0e9782a60 |
| 2026-12-01 13:35:46 | 2026-12-01 13:38:23 | `test-engineer` | 1 | REPROVADO | abc74a064a6f452ef |
| 2026-12-01 14:10:02 | 2026-12-01 14:10:19 | `infra-guardian` | 2 | APROVADO | ab4d4b59897779ca2 |
| 2026-12-01 14:10:07 | 2026-12-01 14:10:19 | `tenancy-guardian` | 2 | APROVADO | a7ba36f701408704f |
| 2026-12-01 14:10:12 | 2026-12-01 14:10:26 | `privacy-guardian` | 2 | APROVADO | a60228377ac477f5b |
| 2026-12-01 14:10:17 | 2026-12-01 14:10:33 | `conformidade-reviewer` | 2 | APROVADO | ac5efb3a16c3568b2 |
| 2026-12-01 14:09:44 | 2026-12-01 14:11:15 | `revisor-geral` | 2 | APROVADO | ae13ece126836b48b |
| 2026-12-01 14:09:57 | 2026-12-01 14:12:19 | `test-engineer` | 2 | APROVADO | a65c38fe467ea42c5 |
