# Tarefa 8.0 — O banco das migrations é o banco do código

**Funcionalidade:** specs-em-paralelo · **Depende de:** 1.0, 5.0
**Subagentes obrigatórios:** `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`, `infra-guardian`
**Porte:** grande

## Objetivo

Restrição, índice, gatilho ou função que uma junção de migrations perdeu fica vermelha na integração, e o ambiente que trocou de spec recria o banco.

## Contexto necessário

- `techspec.md` §5.2 (defesas 2 e 3), §6; `prd.md` RF9, §6
- `cenarios.md`, parte A: "As diferenças aceitas" e "Banco do ambiente"
- `.claude/rules/10-multitenancy.md` (item 1) e `80-infra-e-carga.md`
- `tools/testes/integracao.setup.ts`, com a trava da M2; `tools/ci/compose.ts` (`DERRUBAR_COM_VOLUMES`)
- A sonda de 01/01/2027: `generateMigration(generateDrizzleJson({}), generateDrizzleJson(esquema, undefined, undefined, 'snake_case'))`, de `drizzle-kit/api`, 415 comandos em 1,2 s, com `citext` e `btree_gin` criadas antes
- `.claude/rules/40-testes.md`. Cada id da tabela de testes está no `cenarios.md`, parte B ou C, com a mutação que o derruba

## Subtarefas

- [x] 8.1 — `esquema-e-banco.int.test.ts`: os dois bancos e a comparação dos catálogos
- [x] 8.2 — O arquivo das 67 diferenças, cada uma conferida e com motivo; a que não é de propósito vira achado
- [x] 8.3 — `banco-do-ambiente.ts`: prefixo do diário; senão, derruba com volumes, sobe e diz por quê
- [x] 8.4 — Chamado pelo `integracao.setup.ts` e pelas `etapasDoE2e`, antes de migrar e de subir a API. No mesmo `prazo-do-e2e.ts`, o aviso de prazo para de mandar acrescentar fatia e só aponta o runbook (a 9.0 as calcula)
- [x] 8.5 — `docs/guia-do-desenvolvedor.md`: as diferenças aceitas
- [x] 8.6 — Testes

## Arquivos previstos

|Arquivo|Novo ou alterado|
|---|---|
|`packages/core/src/db/esquema-e-banco.int.test.ts`|novo|
|`packages/core/src/db/esquema-e-banco.diferencas.json`|novo|
|`tools/ci/banco-do-ambiente.ts`|novo|
|`tools/ci/banco-do-ambiente.test.ts`|novo|
|`tools/ci/banco-do-ambiente.int.test.ts`|novo|
|`tools/ci/prazo-do-e2e.ts`|alterado|
|`tools/ci/prazo-do-e2e.test.ts`|alterado|
|`tools/ci/e2e.ts`|alterado|
|`tools/ci/e2e-trava.test.ts`|novo|
|`tools/ci/subida-do-compose.test.ts`|alterado|
|`tools/processo/sequencia-do-portao.ts`|alterado|
|`tools/processo/portao-local.test.ts`|alterado|
|`tools/testes/trava-do-ambiente.ts`|alterado|
|`tools/testes/trava-do-ambiente.test.ts`|alterado|
|`tools/testes/integracao.setup.ts`|alterado|
|`tools/testes/integracao.setup.test.ts`|alterado|
|`docs/guia-do-desenvolvedor.md`|alterado|

## Testes que provam a regra

|Cenário|Tipo|O que prova|O que distingue|Caso|
|---|---|---|---|---|
|RF9.11|integração (banco)|FK composta com `escola_id` sem `.sql`: vermelha|depois do `juntar`|`esquema-e-banco.int.test.ts` › RF9.11: a chave composta com `escola_id` que o esquema declara e nenhum `.sql` cria fica vermelha, com o snapshot em dia|
|RF9.12|integração (banco)|check incompleto; `NOT NULL`; índice único|três casos|`esquema-e-banco.int.test.ts` › RF9.12: o check refeito sem um dos valores fica vermelho; `esquema-e-banco.int.test.ts` › RF9.12: a coluna que perdeu o `not null` fica vermelha; `esquema-e-banco.int.test.ts` › RF9.12: o índice único que sumiu fica vermelho|
|RF9.13|integração (banco)|função refeita sem linha; diferença que sumiu|dois casos|`esquema-e-banco.int.test.ts` › RF9.13: a função de gatilho refeita sem a linha nas diferenças aceitas fica vermelha; `esquema-e-banco.int.test.ts` › RF9.13: a diferença aceita que deixou de existir fica vermelha; `esquema-e-banco.int.test.ts` › RF9.13: o gatilho desligado fica vermelho|
|RF9.14|integração (banco)|recria; mantém com os dados; recusa endereço; recusa a vez do Validador|um caso por condição|`banco-do-ambiente.int.test.ts` › banco com a migration de outra spec é recriado com os volumes, e a saída diz qual; `banco-do-ambiente.int.test.ts` › aplicadas que são o começo do diário: mantido, com os dados; `banco-do-ambiente.int.test.ts` › o diário inteiro já aplicado: mantido, com os dados; `banco-do-ambiente.int.test.ts` › banco sem a tabela das migrations é mantido, com os dados; `banco-do-ambiente.test.ts` › endereço que não é o do compose do ambiente é recusado antes de qualquer `docker`, sem a senha na mensagem; `banco-do-ambiente.int.test.ts` › ambiente 0 com a vez do Validador de outra spec: recusa antes de qualquer `docker`, e o banco dela fica|
|RF9.15|unidade|os dois preparos chamam o módulo|a ordem das chamadas|`integracao.setup.test.ts` › confere o banco do ambiente antes do primeiro `docker`, o `down` do banco novo incluído, e antes de migrar; `prazo-do-e2e.test.ts` › o preparo do e2e confere o banco do ambiente antes do `up` que sobe o `migrar` e a API|
|regra 80, item 7|unidade|o e2e segura a trava do ambiente do preparo ao encerramento, e o portão a toma antes das mutações de e2e|trava ocupada, trava durante as etapas e depois da falha|`e2e-trava.test.ts` › a trava fica tomada durante as etapas e o encerramento, e é solta quando uma etapa falha; `e2e-trava.test.ts` › com a trava ocupada por outra corrida, o `e2e.ts` espera, e nenhum `docker` roda antes da vez; `portao-local.test.ts` › integração, infra e e2e rodam no compose de teste; unidade e processo não|
|guarda: alvo|integração (banco)|banco sem tabela nenhuma, ou arquivo de diferenças ausente, reprova|lista vazia dos dois lados|`esquema-e-banco.int.test.ts` › banco sem tabela nenhuma reprova, e não compara vazio com vazio; `esquema-e-banco.int.test.ts` › arquivo de diferenças ausente reprova|
|Parte D|unidade|o texto do banco recriado|por inteiro|`banco-do-ambiente.test.ts` › o texto do banco recriado diz o ambiente e a migration que sobrava|
|Parte E|unidade|as diferenças aceitas no guia, em `banco-do-ambiente.test.ts`|o arquivo citado existe|`banco-do-ambiente.test.ts` › o guia diz onde moram as diferenças aceitas, e o arquivo citado existe|

## Como testar

- **Dois bancos no mesmo Postgres:** `packages/core/src/db/migracao-conversas.int.test.ts` (o banco `scratch`, criado e apagado no arquivo)
- **Diferença plantada:** aplique o SQL que estraga no banco das migrations, dentro do caso, e afirme o nome do objeto na saída
- **Ordem do preparo:** `integracao.setup.test.ts`, o caso em que o `down` "vem antes do `ps`" (`comandosDoDocker`)
- **RF9.14:** num projeto do compose próprio do teste, e nunca no ambiente em que ele roda
- **Rodar:** `npx vitest run --project integracao packages/core/src/db/esquema-e-banco.int.test.ts`
- **Armadilhas:** o tipo `"char"` do catálogo pede `::text`; o gatilho de restrição aparece duas vezes; caso acima de 30 s reprova com a 10.0

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

## Fora do escopo desta tarefa

O `juntar` e a guarda do diário (5.0). Corrigir diferença que não é de propósito: vira achado, com dono no `TODO.md`.

## Divergências resolvidas nesta tarefa

|Divergência|Motivo|Onde está na spec|
|---|---|---|
|A saída do banco recriado tem uma segunda forma, `uma migration de <instante>`, quando nenhum andar tem no diário o `when` da que sobra|O banco registra só `hash` e `created_at`: o número vem do diário de quem a aplicou, e um andar apagado o leva junto|`cenarios.md`, parte A, "Banco do ambiente", e parte D|

## Mutações

--faltando: 14 linhas (14 blocos, 0 motivos)

O `globalSetup` da integração chama o `banco-do-ambiente.ts`: o bloco que o mutasse para o checkout de verdade quebraria o preparo da corrida, e não um caso; por isso o do prefixo só muda o comportamento no checkout temporário do teste.

O catálogo e a comparação dos dois bancos moram no próprio `esquema-e-banco.int.test.ts`: os blocos dele mutam o teste. O RF9.11 não tem bloco próprio ("comparar o snapshot no lugar do banco" não é uma linha que se tire): o caso monta o banco sem a instrução da chave, com o snapshot em dia, e o bloco das restrições o deixa vermelho.

```mutacao
arquivo: tools/ci/banco-do-ambiente.ts
teste: tools/ci/banco-do-ambiente.test.ts › o ambiente do checkout é o dele: o número, o endereço do compose e o `docker compose` do projeto
-     compose: (argumentos) => spawnSync('docker', [...ARGUMENTOS_COMPOSE, ...argumentos], { cwd: raizRepositorio, stdio: 'inherit' }).status ?? 1,
+     compose: (argumentos) => spawnSync('docker', [...ARGUMENTOS_COMPOSE, ...argumentos], { cwd: raizRepositorio, stdio: 'inherit' }).status ?? 0,
```

```mutacao
arquivo: tools/ci/banco-do-ambiente.ts
teste: tools/ci/banco-do-ambiente.test.ts › o ambiente do checkout é o dele: o número, o endereço do compose e o `docker compose` do projeto
-     compose: (argumentos) => spawnSync('docker', [...ARGUMENTOS_COMPOSE, ...argumentos], { cwd: raizRepositorio, stdio: 'inherit' }).status ?? 1,
+     compose: (argumentos) => spawnSync('docker', [...argumentos], { cwd: raizRepositorio, stdio: 'inherit' }).status ?? 1,
```

```mutacao
arquivo: tools/ci/banco-do-ambiente.ts
teste: tools/ci/banco-do-ambiente.test.ts › endereço que não é o do compose do ambiente é recusado antes de qualquer `docker`, sem a senha na mensagem
-   if (url !== ambiente.url) {
+   if (url === '') {
```

```mutacao
arquivo: tools/ci/banco-do-ambiente.ts
teste: tools/ci/banco-do-ambiente.test.ts › endereço que não é o do compose do ambiente é recusado antes de qualquer `docker`, sem a senha na mensagem
falha: not.toThrow('senha-de-producao')
-     throw new Error(`Banco do ambiente ${String(ambiente.numero)} recusado: ${semSenha(url)} não é o endereço do compose deste ambiente.`)
+     throw new Error(`Banco do ambiente ${String(ambiente.numero)} recusado: ${semSenha(url)} não é o endereço do compose deste ambiente. ${url}`)
```

```mutacao
arquivo: tools/ci/banco-do-ambiente.ts
teste: tools/ci/banco-do-ambiente.test.ts › o Postgres que não sobe é falha na hora, e não uma tentativa de conexão
-   if (ambiente.compose(argumentos) !== 0) throw new Error(`Não foi possível rodar \`docker compose ${argumentos.join(' ')}\` no ambiente ${String(ambiente.numero)}.`)
+   ambiente.compose(argumentos)
```

```mutacao
arquivo: tools/ci/banco-do-ambiente.ts
teste: tools/ci/banco-do-ambiente.int.test.ts › o `down` que falha é erro, e a saída não diz que recriou
-   if (ambiente.compose(argumentos) !== 0) throw new Error(`Não foi possível rodar \`docker compose ${argumentos.join(' ')}\` no ambiente ${String(ambiente.numero)}.`)
+   ambiente.compose(argumentos)
```

```mutacao
arquivo: tools/ci/banco-do-ambiente.ts
teste: tools/ci/banco-do-ambiente.int.test.ts › a vez do Validador não recusa outra spec, num ambiente que não é o 0
-   if (ambiente.numero === 0) await recusarSeOValidadorEDeOutra(raiz)
+   await recusarSeOValidadorEDeOutra(raiz)
```

```mutacao
arquivo: tools/ci/banco-do-ambiente.ts
teste: tools/ci/banco-do-ambiente.int.test.ts › ambiente 0 com a vez do Validador de outra spec: recusa antes de qualquer `docker`, e o banco dela fica
-   if (ambiente.numero === 0) await recusarSeOValidadorEDeOutra(raiz)
```

```mutacao
arquivo: tools/ci/banco-do-ambiente.ts
teste: tools/ci/banco-do-ambiente.int.test.ts › ambiente 0 com a vez do Validador de outra spec: recusa antes de qualquer `docker`, e o banco dela fica
falha: expect(chamadas).toEqual([])
-   if (ambiente.numero === 0) await recusarSeOValidadorEDeOutra(raiz)
    composeOuFalha(ambiente, SUBIR_O_BANCO)
+   if (ambiente.numero === 0) await recusarSeOValidadorEDeOutra(raiz)
```

```mutacao
arquivo: tools/ci/banco-do-ambiente.ts
teste: tools/ci/banco-do-ambiente.int.test.ts › registro da máquina que não se lê é recusa no ambiente 0, antes de qualquer `docker`
-   if (!('vez' in lido)) throw new Error(lido.texto)
+   if (!('vez' in lido)) return
```

```mutacao
arquivo: tools/ci/banco-do-ambiente.ts
teste: tools/ci/banco-do-ambiente.int.test.ts › a vez do Validador não recusa ninguém, sem vez tomada
-   if (lido.vez === null || lido.vez.dona === donaDoCheckout(raiz)) return
+   if (lido.vez.dona === donaDoCheckout(raiz)) return
```

```mutacao
arquivo: tools/ci/banco-do-ambiente.ts
teste: tools/ci/banco-do-ambiente.int.test.ts › a vez do Validador não recusa a própria spec
-   if (lido.vez === null || lido.vez.dona === donaDoCheckout(raiz)) return
+   if (lido.vez === null) return
```

```mutacao
arquivo: tools/ci/banco-do-ambiente.ts
teste: tools/ci/banco-do-ambiente.int.test.ts › a vez do Validador não recusa a própria spec
-   return String(branch.replace(PREFIXO_DA_BRANCH_DE_SPEC, '').replace(PREFIXO_DA_BRANCH_DE_CORRECAO, '').split(SUFIXO_DA_LINHA)[0])
+   return String(branch.replace(PREFIXO_DA_BRANCH_DE_CORRECAO, '').split(SUFIXO_DA_LINHA)[0])
```

```mutacao
arquivo: tools/ci/banco-do-ambiente.ts
teste: tools/ci/banco-do-ambiente.int.test.ts › a vez do Validador não recusa a própria correção avulsa
-   return String(branch.replace(PREFIXO_DA_BRANCH_DE_SPEC, '').replace(PREFIXO_DA_BRANCH_DE_CORRECAO, '').split(SUFIXO_DA_LINHA)[0])
+   return String(branch.replace(PREFIXO_DA_BRANCH_DE_SPEC, '').split(SUFIXO_DA_LINHA)[0])
```

```mutacao
arquivo: tools/ci/banco-do-ambiente.ts
teste: tools/ci/banco-do-ambiente.int.test.ts › a vez do Validador não recusa uma linha da própria spec
-   return String(branch.replace(PREFIXO_DA_BRANCH_DE_SPEC, '').replace(PREFIXO_DA_BRANCH_DE_CORRECAO, '').split(SUFIXO_DA_LINHA)[0])
+   return String(branch.replace(PREFIXO_DA_BRANCH_DE_SPEC, '').replace(PREFIXO_DA_BRANCH_DE_CORRECAO, ''))
```

```mutacao
arquivo: tools/ci/banco-do-ambiente.ts
teste: tools/ci/banco-do-ambiente.int.test.ts › banco sem a tabela das migrations é mantido, com os dados
-     if (rows[0]?.existe !== true) return []
```

```mutacao
arquivo: tools/ci/banco-do-ambiente.ts
teste: tools/ci/banco-do-ambiente.int.test.ts › a mesma migration com outro SQL é outra: recriado
-   return aplicadas.find((aplicada, indice) => aplicada.hash !== locais[indice]?.hash || aplicada.criadaEm !== locais[indice]?.folderMillis)
+   return aplicadas.find((aplicada, indice) => aplicada.criadaEm !== locais[indice]?.folderMillis)
```

```mutacao
arquivo: tools/ci/banco-do-ambiente.ts
teste: tools/ci/banco-do-ambiente.int.test.ts › o mesmo SQL com outro `when`, como depois do `juntar`: recriado, e sem andar que a tenha a saída diz o instante
-   return aplicadas.find((aplicada, indice) => aplicada.hash !== locais[indice]?.hash || aplicada.criadaEm !== locais[indice]?.folderMillis)
+   return aplicadas.find((aplicada, indice) => aplicada.hash !== locais[indice]?.hash)
```

```mutacao
arquivo: tools/ci/banco-do-ambiente.ts
teste: tools/ci/banco-do-ambiente.int.test.ts › o mesmo SQL com outro `when`, como depois do `juntar`: recriado, e sem andar que a tenha a saída diz o instante
-     const entrada = existsSync(caminhoDoDiario(migrations)) ? lerDiario(migrations).entries.find((candidata) => candidata.when === criadaEm) : undefined
+     const entrada = lerDiario(migrations).entries.find((candidata) => candidata.when === criadaEm)
```

```mutacao
arquivo: tools/ci/banco-do-ambiente.ts
teste: tools/ci/banco-do-ambiente.int.test.ts › banco com a migration de outra spec é recriado com os volumes, e a saída diz qual
-     const entrada = existsSync(caminhoDoDiario(migrations)) ? lerDiario(migrations).entries.find((candidata) => candidata.when === criadaEm) : undefined
+     const entrada = existsSync(caminhoDoDiario(migrations)) ? lerDiario(migrations).entries.find((candidata) => candidata.when !== 0) : undefined
```

```mutacao
arquivo: tools/ci/banco-do-ambiente.ts
teste: tools/ci/banco-do-ambiente.int.test.ts › banco com a migration de outra spec é recriado com os volumes, e a saída diz qual
-     if (entrada !== undefined) return `a ${String(numeroDe(entrada.tag)).padStart(4, '0')}`
```

```mutacao
arquivo: tools/ci/banco-do-ambiente.ts
teste: tools/ci/banco-do-ambiente.int.test.ts › aplicadas que são o começo do diário: mantido, com os dados
-   if (fora === undefined) return
+   if (fora === undefined && raiz === raizRepositorio) return
```

```mutacao
arquivo: tools/ci/banco-do-ambiente.ts
teste: tools/ci/banco-do-ambiente.int.test.ts › banco com a migration de outra spec é recriado com os volumes, e a saída diz qual
-   composeOuFalha(ambiente, DERRUBAR_COM_VOLUMES)
+   composeOuFalha(ambiente, ['down', '--remove-orphans'])
```

```mutacao
arquivo: tools/ci/banco-do-ambiente.ts
teste: tools/ci/banco-do-ambiente.int.test.ts › banco com a migration de outra spec é recriado com os volumes, e a saída diz qual
    composeOuFalha(ambiente, DERRUBAR_COM_VOLUMES)
-   composeOuFalha(ambiente, SUBIR_O_BANCO)
```

```mutacao
arquivo: tools/ci/banco-do-ambiente.ts
teste: tools/ci/banco-do-ambiente.test.ts › o texto do banco recriado diz o ambiente e a migration que sobrava
-   `Banco do ambiente ${String(numero)} recriado: ele tinha ${qual}, que não está no diário deste checkout.`
+   `Banco do ambiente ${String(numero)} recriado: ele tinha ${qual}.`
```

```mutacao
arquivo: tools/testes/integracao.setup.ts
teste: tools/testes/integracao.setup.test.ts › confere o banco do ambiente antes do primeiro `docker`, o `down` do banco novo incluído, e antes de migrar
-     await prepararBancoDoAmbiente(urlDoBancoDeTeste())
```

```mutacao
arquivo: tools/testes/integracao.setup.ts
teste: tools/testes/integracao.setup.test.ts › confere o banco do ambiente antes do primeiro `docker`, o `down` do banco novo incluído, e antes de migrar
falha: toBeLessThan(spawnSync.mock.invocationCallOrder[0]
-     await prepararBancoDoAmbiente(urlDoBancoDeTeste())
    for (const argumentos of comandosDaSubidaDeTeste(process.env)) {
      const resultado = spawnSync('docker', [...ARGUMENTOS_COMPOSE, ...argumentos], { cwd: raizRepositorio, stdio: 'inherit' })
      if (resultado.status !== 0) {
        throw new Error(`Não foi possível rodar \`docker compose ${argumentos[0] ?? ''}\` na infraestrutura de teste.`)
      }
    }
+     await prepararBancoDoAmbiente(urlDoBancoDeTeste())
```

```mutacao
arquivo: tools/ci/prazo-do-e2e.ts
teste: tools/ci/prazo-do-e2e.test.ts › o preparo do e2e confere o banco do ambiente antes do `up` que sobe o `migrar` e a API
-     etapaDoBancoDoAmbiente(escrever),
```

```mutacao
arquivo: tools/ci/prazo-do-e2e.ts
teste: tools/ci/prazo-do-e2e.test.ts › o preparo do e2e confere o banco do ambiente antes do `up` que sobe o `migrar` e a API
falha: toBeLessThan(subida)
-     etapaDoBancoDoAmbiente(escrever),
    etapaCompose('subir o ambiente completo', 'up', '--detach', '--build', '--wait'),
+     etapaDoBancoDoAmbiente(escrever),
```

```mutacao
arquivo: tools/ci/prazo-do-e2e.ts
teste: tools/ci/prazo-do-e2e.test.ts › o preparo do e2e confere o banco do ambiente antes do `up` que sobe o `migrar` e a API
-         await prepararBancoDoAmbiente(urlDoBancoDeTeste(), { escrever })
```

```mutacao
arquivo: tools/ci/prazo-do-e2e.ts
teste: tools/ci/prazo-do-e2e.test.ts › o preparo do e2e confere o banco do ambiente antes do `up` que sobe o `migrar` e a API
-         escrever(`✖ ${(erro as Error).message}\n`)
-         return 1
+         escrever(`✖ ${(erro as Error).message}\n`)
+         return 0
```

```mutacao
arquivo: tools/ci/prazo-do-e2e.ts
teste: tools/ci/prazo-do-e2e.test.ts › o preparo do e2e confere o banco do ambiente antes do `up` que sobe o `migrar` e a API
falha: toEqual(['✖ o Validador está com outra
-         escrever(`✖ ${(erro as Error).message}\n`)
```

```mutacao
arquivo: tools/ci/prazo-do-e2e.ts
teste: tools/ci/prazo-do-e2e.test.ts › avisa só quando os testes passam do limiar, com a duração e o caminho no runbook
falha: not.toContain('acrescente fatias')
-     'O teto está chegando: veja docs/runbook.md, "Esteira vermelha no e2e".'
+     'O teto está chegando: acrescente fatias ao e2e (docs/runbook.md, "Esteira vermelha no e2e").'
```

```mutacao
arquivo: packages/core/src/db/esquema-e-banco.int.test.ts
teste: packages/core/src/db/esquema-e-banco.int.test.ts › RF9.12: o check refeito sem um dos valores fica vermelho
-     where n.nspname = 'public' and k.contype not in ('n', 't')`,
+     where n.nspname = 'public' and k.contype not in ('n', 't') and false`,
```

```mutacao
arquivo: packages/core/src/db/esquema-e-banco.int.test.ts
teste: packages/core/src/db/esquema-e-banco.int.test.ts › os dois bancos só diferem no que o arquivo aceita, cada diferença com o motivo
-     where n.nspname = 'public' and k.contype not in ('n', 't')`,
+     where n.nspname = 'public' and k.contype <> 'n'`,
```

```mutacao
arquivo: packages/core/src/db/esquema-e-banco.int.test.ts
teste: packages/core/src/db/esquema-e-banco.int.test.ts › RF9.12: a coluna que perdeu o `not null` fica vermelha
-            concat_ws(' ', format_type(a.atttypid, a.atttypmod), case when a.attnotnull then 'not null' end,
+            concat_ws(' ', format_type(a.atttypid, a.atttypmod),
```

```mutacao
arquivo: packages/core/src/db/esquema-e-banco.int.test.ts
teste: packages/core/src/db/esquema-e-banco.int.test.ts › RF9.12: o índice único que sumiu fica vermelho
-     where n.nspname = 'public' and not exists (select 1 from pg_constraint k where k.conindid = i.oid and k.contype in ('p', 'u', 'x'))`,
+     where n.nspname = 'public' and false`,
```

```mutacao
arquivo: packages/core/src/db/esquema-e-banco.int.test.ts
teste: packages/core/src/db/esquema-e-banco.int.test.ts › RF9.13: a diferença aceita que deixou de existir fica vermelha
-     where n.nspname = 'public' and not g.tgisinternal`,
+     where n.nspname = 'public' and false`,
```

```mutacao
arquivo: packages/core/src/db/esquema-e-banco.int.test.ts
teste: packages/core/src/db/esquema-e-banco.int.test.ts › RF9.13: a função de gatilho refeita sem a linha nas diferenças aceitas fica vermelha
-     where n.nspname = 'public' and not exists (select 1 from pg_depend d where d.classid = 'pg_proc'::regclass and d.objid = p.oid and d.deptype = 'e')`,
+     where n.nspname = 'public' and false`,
```

```mutacao
arquivo: packages/core/src/db/esquema-e-banco.int.test.ts
teste: packages/core/src/db/esquema-e-banco.int.test.ts › RF9.13: a diferença aceita que deixou de existir fica vermelha
-     ...[...aceitas.keys()].filter((chave) => !diferentes.has(chave)).map((chave) => `${chave}: diferença aceita que deixou de existir`),
```

```mutacao
arquivo: packages/core/src/db/esquema-e-banco.int.test.ts
teste: packages/core/src/db/esquema-e-banco.int.test.ts › a diferença aceita só vale com os dois textos: o das migrations mudou e ela fica vermelha
-     return aceita === undefined || aceita.migracoes !== (migracoes.get(chave) ?? null) || aceita.esquema !== (esquema.get(chave) ?? null)
+     return aceita === undefined || aceita.esquema !== (esquema.get(chave) ?? null)
```

```mutacao
arquivo: packages/core/src/db/esquema-e-banco.int.test.ts
teste: packages/core/src/db/esquema-e-banco.int.test.ts › a diferença aceita só vale com os dois textos: o do esquema mudou e ela fica vermelha
-     return aceita === undefined || aceita.migracoes !== (migracoes.get(chave) ?? null) || aceita.esquema !== (esquema.get(chave) ?? null)
+     return aceita === undefined || aceita.migracoes !== (migracoes.get(chave) ?? null)
```

```mutacao
arquivo: packages/core/src/db/esquema-e-banco.int.test.ts
teste: packages/core/src/db/esquema-e-banco.int.test.ts › a diferença aceita sem motivo escrito fica vermelha
-     ...[...aceitas].filter(([, aceita]) => aceita.motivo.trim() === '').map(([chave]) => `${chave}: diferença aceita sem motivo`),
```

```mutacao
arquivo: packages/core/src/db/esquema-e-banco.int.test.ts
teste: packages/core/src/db/esquema-e-banco.int.test.ts › banco sem tabela nenhuma reprova, e não compara vazio com vazio
-   if (![...catalogo.keys()].some((chave) => chave.startsWith('coluna '))) throw new Error('banco sem tabela nenhuma: não há o que comparar')
```

```mutacao
arquivo: packages/core/src/db/esquema-e-banco.int.test.ts
teste: packages/core/src/db/esquema-e-banco.int.test.ts › arquivo de diferenças ausente reprova
-   if (!existsSync(caminho)) throw new Error(`arquivo de diferenças aceitas ausente: ${caminho}`)
```

```mutacao
arquivo: docs/guia-do-desenvolvedor.md
teste: tools/ci/banco-do-ambiente.test.ts › o guia diz onde moram as diferenças aceitas, e o arquivo citado existe
-   `packages/core/src/db/esquema-e-banco.diferencas.json`: uma linha por objeto, com o texto do banco das migrations
+   `packages/core/src/db/outro.diferencas.json`: uma linha por objeto, com o texto do banco das migrations
```

```mutacao
arquivo: tools/ci/prazo-do-e2e.ts
teste: tools/ci/e2e-trava.test.ts › com a trava ocupada por outra corrida, o `e2e.ts` espera, e nenhum `docker` roda antes da vez
falha: expect(chamadas()).toEqual([])
-   const soltar = await tomarTravaDoAmbiente(arquivoDaTrava(PROJETO_TESTE))
+   const soltar = async () => {}
```

```mutacao
arquivo: tools/ci/prazo-do-e2e.ts
teste: tools/ci/e2e-trava.test.ts › a trava fica tomada durante as etapas e o encerramento, e é solta quando uma etapa falha
falha: expect(vistas).toEqual
-     return await executarEtapas(etapas, finalizacao)
+     return executarEtapas(etapas, finalizacao)
```

```mutacao
arquivo: tools/ci/prazo-do-e2e.ts
teste: tools/ci/e2e-trava.test.ts › a trava fica tomada durante as etapas e o encerramento, e é solta quando uma etapa falha
falha: expect(tomada()).toBe(false)
-     await soltar()
+     void soltar
```

```mutacao
arquivo: tools/ci/e2e.ts
teste: tools/ci/e2e-trava.test.ts › com a trava ocupada por outra corrida, o `e2e.ts` espera, e nenhum `docker` roda antes da vez
falha: expect(chamadas()).toEqual([])
-   executarComATravaDoAmbiente(etapasDoE2e(process.argv.slice(2), tetoDoE2e(), naEsteira, undefined, noRunnerDoGithub), (codigo) =>
+   (await import('./executar.ts')).executarEtapas(etapasDoE2e(process.argv.slice(2), tetoDoE2e(), naEsteira, undefined, noRunnerDoGithub), (codigo) =>
```

```mutacao
arquivo: tools/processo/sequencia-do-portao.ts
teste: tools/processo/portao-local.test.ts › integração, infra e e2e rodam no compose de teste; unidade e processo não
-   return mutacoes.some((mutacao) => ['integracao', 'infra', 'e2e'].includes(tipoDoTeste(mutacao.teste) ?? ''))
+   return mutacoes.some((mutacao) => ['integracao', 'infra'].includes(tipoDoTeste(mutacao.teste) ?? ''))
```

```mutacao
arquivo: packages/core/src/db/esquema-e-banco.int.test.ts
teste: packages/core/src/db/esquema-e-banco.int.test.ts › RF9.13: o gatilho desligado fica vermelho
-            concat_ws(' ', pg_get_triggerdef(g.oid), case when g.tgenabled <> 'O' then 'desligado ' || g.tgenabled::text end) as texto
+            pg_get_triggerdef(g.oid) as texto
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| `privacy-guardian`, `conformidade-reviewer`, `tenancy-guardian`, `test-engineer`, `infra-guardian` (1ª) | Comparar a função por `pg_get_functiondef`, e não só pelo corpo (`prosrc`) | `TODO.md`, dono Arquiteto: muda o contrato escrito no `cenarios.md`, parte A, "As diferenças aceitas" ("função, pelo corpo"); nenhuma migration atual usa `SECURITY DEFINER` nem outro `search_path` |
| `tenancy-guardian` (1ª) | Comparar a definição das views e as políticas de RLS se alguma entrar no banco | `TODO.md`: hoje não há view nem política; vale quando a primeira entrar |
| `infra-guardian` (1ª) | `EDUCA_BANCO_NOVO=1` recuperar volume quebrado (só as recusas antes do `down`) | `TODO.md`: muda o comportamento do preparo e a ordem que o RF9.15 prova |
| `infra-guardian`, `revisor-geral` (1ª) | O `up` do `banco-do-ambiente.ts` repetir quando o daemon do Docker cai | `TODO.md`: muda o comportamento e a interface do módulo (`compose` é síncrono, e a repetição do `etapaCompose` não é), mais que poucas linhas |
| `revisor-geral` (1ª) | Texto próprio para a mesma migration com outro conteúdo ("a 0001 com outro conteúdo") | `TODO.md`: muda o texto fixado no `cenarios.md`, parte D |
| `revisor-geral` (2ª) | O item do `TODO.md` "O e2e e a vitrine não tomam a trava do ambiente" ficou desatualizado | `TODO.md`, no próprio item: a parte do e2e marcada como feita, fica a da vitrine |
| `revisor-geral` (2ª) | O item "`ci:integracao` e `ci:infra` derrubam o ambiente fora da trava" agora também alcança o e2e | `TODO.md`, no próprio item: o problema é anterior e está fora desta tarefa |
| `revisor-geral` (2ª) | O título do `describe` em `tools/processo/portao-local.test.ts` fala só em "mutações de integração" | `TODO.md`, dono Implementador, na próxima mudança do arquivo: é arquivo de teste, e só o título |
| `test-engineer` (2ª) | `portaLivre`, em `tools/ci/banco-do-ambiente.int.test.ts`: repetir com a porta seguinte quando o `up` recusar | `TODO.md`: muda o preparo do teste; a colisão é rara e falha com erro visível |
| `test-engineer` (2ª) | Uma frase dizendo o que a linha `--faltando` das "Mutações" conta | Recusada: a linha é o formato fixo da skill `executar-task`, o mesmo em todo documento |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2027-01-02 05:24:14 | 2027-01-02 05:24:45 | `privacy-guardian` | 1 | APROVADO | a2ba15ae1fb4fca26 |
| 2027-01-02 05:24:16 | 2027-01-02 05:24:45 | `conformidade-reviewer` | 1 | APROVADO | a611e414ea05ff763 |
| 2027-01-02 05:24:11 | 2027-01-02 05:25:27 | `tenancy-guardian` | 1 | APROVADO | afded00b74d3fe510 |
| 2027-01-02 05:24:23 | 2027-01-02 05:25:28 | `revisor-geral` | 1 | APROVADO | a7a7a5a0b4f4ffccf |
| 2027-01-02 05:24:19 | 2027-01-02 05:25:43 | `infra-guardian` | 1 | REPROVADO | a99f6355a5420dc47 |
| 2027-01-02 05:24:21 | 2027-01-02 05:26:16 | `test-engineer` | 1 | APROVADO | ad9550a99fb77bae9 |
| 2027-01-02 05:52:47 | 2027-01-02 05:53:04 | `tenancy-guardian` | 2 | APROVADO | adb8c2f12ee8ec4c9 |
| 2027-01-02 05:52:51 | 2027-01-02 05:53:08 | `privacy-guardian` | 2 | APROVADO | a9f985a4c7134a3ba |
| 2027-01-02 05:52:55 | 2027-01-02 05:53:15 | `conformidade-reviewer` | 2 | APROVADO | a2fcdf64204ff9ac5 |
| 2027-01-02 05:53:04 | 2027-01-02 05:53:50 | `infra-guardian` | 2 | APROVADO | ab2720eff4ccc0e62 |
| 2027-01-02 05:53:12 | 2027-01-02 05:53:57 | `revisor-geral` | 2 | APROVADO | a4f12ec35cdb2b2de |
| 2027-01-02 05:53:08 | 2027-01-02 05:54:29 | `test-engineer` | 2 | APROVADO | ad64bd5a5ccc813b7 |
