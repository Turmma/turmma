# Tarefa 14.0 — "Suspensão numa escola" nas seis AIAs, com guarda, e o procedimento de incidente

**Funcionalidade:** agentes · **Depende de:** 4.0, 6.0, 13.0
**Subagentes obrigatórios:** `conformidade-reviewer`, `tenancy-guardian`, `privacy-guardian`, `infra-guardian`
**Porte:** grande

## Objetivo

A AIA de cada uma das seis funções de alto risco tem a seção "Suspensão numa escola" em tabela (situação, comportamento, prova),
com as linhas da coordenação, da Turmma e do incidente, e a guarda `tools/guardas/suspensao-nas-aias.test.ts` reprova a que falta;
`docs/aia/README.md` e `docs/agentes.md` dizem o estado novo, e o runbook tem o procedimento de incidente: suspender em todas e
retomar.

## Contexto necessário

- `prd.md` RF18, RF19, §6, §9 (a terceira métrica)
- `techspec.md` §10 (a guarda), §5 "Suspensão" itens 1 e 2
- `cenarios.md` §2 (RF16 a RF18)
- `.claude/rules/70` (itens 5, 6, 6a)
- Código: `packages/shared/src/time/funcoes.ts` (`FUNCOES`, `altoRisco`); `docs/aia/README.md` (o índice, que ganha o mapa chave →
  arquivo); a guarda que lê documento: `tools/guardas/alerta-tem-runbook.ts`
- As provas de cada linha são os testes da 1.0 a 6.0 (efeitos, endpoints, adaptação); da 13.0, as etapas novas

## Subtarefas

- [x] 14.1 — A seção "Suspensão numa escola" nas seis funções (cinco arquivos): quem decide, em quanto tempo, o que acontece com o que a
  função produziu e como a escola sabe; os sinais do Tutor com **[pendente]** F9
- [x] 14.2 — O mapa chave → arquivo no `docs/aia/README.md`, e o estado novo de cada AIA
- [x] 14.3 — A guarda: as chaves com `altoRisco`, a tabela com as três linhas, a prova que aponta arquivo que existe ou "leitura do
  código" com o motivo, e "sem Falta:" só na adaptação e no `resumo_e_alerta`
- [x] 14.4 — `docs/agentes.md`; `docs/runbook.md`, "Incidente: suspender uma função em todas as escolas", com o retomar
- [x] 14.5 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `docs/aia/adaptacao.md` | alterado |
| `docs/aia/sinais-e-alertas.md` | alterado |
| `docs/aia/tutor.md` | alterado |
| `docs/aia/correcao-de-objetiva.md` | alterado |
| `docs/aia/diagnostico-por-habilidade.md` | alterado |
| `docs/aia/README.md` | alterado |
| `docs/agentes.md` | alterado |
| `docs/runbook.md` | alterado |
| `tools/guardas/suspensao-nas-aias.ts` | novo |
| `tools/guardas/suspensao-nas-aias.test.ts` | novo |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| cada chave `altoRisco`, pelo mapa do `docs/aia/README.md` | guarda | tabela com coordenação, Turmma e incidente | chaves lidas de `FUNCOES` | `as chaves vêm de` e `no repositório, cada função de alto risco está no mapa` |
| prova de cada linha | guarda | arquivo que existe, ou "leitura do código" com motivo | toda linha da tabela, e não só as três | `passa: o repositório de teste` e `reprova: a prova de linha que não é das três` |
| prova `arquivo › caso` | guarda | o caso existe no arquivo | caso inventado não passa | `reprova: prova \`arquivo › caso\`` |
| "Falta:" nas seções | guarda | proibido na adaptação e no `resumo_e_alerta` | na do Tutor passa | `"Falta:" é proibido na adaptação` |
| os sinais do Tutor | guarda | marcados **[pendente]** F9 | a marca fora da seção não vale | `os sinais do Tutor ficam marcados` |
| contorno: chave `altoRisco` fora do mapa | guarda | acusado | e a chave do mapa que não é de alto risco | `reprova: função de alto risco fora do mapa` |
| contorno: mapa aponta arquivo inexistente | guarda | acusado | e o que não é arquivo da pasta (o lote retido) | `reprova: o mapa aponta arquivo que não existe` |
| contorno: tabela sem uma das três linhas | guarda | acusado | uma de cada vez | `reprova: tabela sem uma das três linhas` |
| contorno: prova com arquivo inexistente | guarda | acusado | e o lote retido, sem ler o que há nele | `reprova: prova com arquivo que não existe` |
| contorno: "leitura do código" sem motivo | guarda | acusado | a fronteira de três palavras | `reprova: "leitura do código" sem motivo` |
| contorno: outro título, tabela em bloco de código ou fora da seção | guarda | acusado | lê a seção pelo título | `reprova: outro título, tabela em bloco de código ou fora da seção` e `a seção vai até o próximo título` |
| sem mapa, sem chaves `altoRisco` ou sem `docs/aia/` | guarda | reprova: o alvo não existe | | `reprova: sem mapa, sem chaves de alto risco` |
| README, `agentes.md` e runbook do incidente (RF19) | leitura na revisão | o estado novo; nomes vindos da árvore | `grep` de cada nome citado | leitura do `conformidade-reviewer` |
| não se aplicam | — | concorrência, tela, log | | |

## Como testar

- Guarda que lê documento: `tools/guardas/alerta-tem-runbook.test.ts › no repositório, cada arquivo… tem entrada correspondente…`, e
  os `reprova:` com o documento escrito no teste; o alvo que some: `› reprova: arquivo na pasta de alertas sem regra nenhuma`.
- Comando: `npx vitest run --project unidade tools/guardas/suspensao-nas-aias.test.ts`.
- Armadilha: a pasta `docs/aia/ouro-retido/` é do `conformidade-reviewer` e fica fora da varredura, pelo caminho a partir da raiz.

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas antes de escrever.

1. **Mutações:** 68 blocos em `tools/guardas/suspensao-nas-aias.ts`, um por cláusula e por termo (`--faltando: 0 linhas`). Simplifiquei o código onde a mutação seria equivalente: o `~~~` da cerca, o `Set` que não deduplicava nada (cada problema leva a chave), o `caso !== ''` redundante (`includes('')` é verdadeiro), a lista de extensões, que virou "tem pasta e extensão" (cada alternativa pediria um caso). Os que ficaram têm caso: `\*{0,2}` do "Falta" (o `**Falta**:`), o `i` de "leitura do código" (a maiúscula), as duas alternativas do `…` e do `...`, a fronteira de três palavras, o `?? 0` do `match`, o `trim` da tabela no fim da seção e entre duas tabelas.
2. **Texto na tela:** não se aplica; nenhuma tela muda.
3. **O que distingue:** a fixture é o `README.md` e a tabela como o repositório as escreve (negrito na primeira coluna, `%s` no nome do caso, número na frente do título), com o vizinho legítimo que a guarda não pode calar: o `Falta:` do Tutor, o `Falta:` de outra seção e dentro de bloco de código, a marca `**[pendente]** F9` fora da seção, a tabela com outro cabeçalho ao lado da certa. A exclusão da pasta `docs/aia/ouro-retido/` é pelo caminho a partir da raiz, e o teste prova que o `ler` nunca é chamado nele (`not.toContain`, com `falha:` no bloco).
4. **Checagem anterior que responde antes:** na prova, o arquivo vem antes do caso, e o caso vazio antes do caso que falta; cada cenário de `reprova:` chega na linha que interessa porque a base passa limpa (`passa: o repositório de teste`) e só uma coisa muda por vez. O repositório real passa no caso `no repositório, cada função…`, e ele só passou depois de a seção estar escrita nas cinco AIAs.
5. **Asserção olha o resultado:** cada caso compara a lista de problemas inteira (`toEqual` com o texto), e não a contagem, salvo onde a contagem é o que importa (três linhas faltando).
6. **Guarda nova:** tem a fixture de quem a contorna (outro título, tabela em bloco de código, tabela fora da seção, título dentro de bloco de código, caminho do mapa para fora da pasta) e falha quando o alvo some (sem mapa, sem chaves, sem `docs/aia/`).
7. **Comentário ou nota que afirma o que o código não faz:** cada frase das seis seções que diz o que o sistema faz cita o caso ou diz "leitura do código", e a guarda confere que o arquivo e o caso existem. Os nomes de rota, permissão, ação de auditoria, chave e motivo (`incidente`, `erro_recorrente`, `troca_de_modelo_ou_prompt`, `revisao_da_aia`, `a_pedido_da_escola`) vieram da árvore (`grep`). O que a árvore ainda não tem (o selo "suspensa pela Turmma" e o texto da obrigação de adaptar, da 5.0; o aviso do Tutor ao aluno, da 7.0; a aba Funções, da 12.0) está dito como "a partir da tarefa N.0" e, onde o código de hoje diz outra coisa (o aviso do Tutor ainda atribui à coordenação), a AIA diz isso. O ensaio de 1 minuto não foi feito, e as AIAs e o runbook dizem que não foi.
8. **Divergência que cria regra:** nenhuma (abaixo). O formato da prova (`arquivo › caso` em crase, com `…` para o começo do nome) é o da tabela de testes da tarefa e do `cenarios.md`; a guarda confere todas as linhas das tabelas `Situação | Comportamento | Prova` da seção, e não só as três, porque o RF18 diz "cada linha".
9. **Peça que já existe:** o molde é `alerta-tem-runbook.ts` (guarda pura sobre texto, com o repositório lido à parte e `reprova:` com o documento escrito no teste); `raizRepositorio` vem de `tools/ci/executar.ts`; as chaves vêm de `FUNCOES`.
10. **Corrida:** não se aplica; a guarda é leitura de arquivo.
11. **Isolamento e coluna "Caso":** isolamento não se aplica (sem dado de escola); a coluna "Caso" está preenchida.
12. **O que verificar dos guardiões:** o `conformidade-reviewer` lê a regra 70 (itens 3, 4, 5, 6, 6a e 8), D36, D47, D55, D56, D60 e D64: cada AIA diz que o encaminhamento de assunto delicado e o aviso de atenção humana não param, que o pendente só se rejeita, que nada se apaga, e que a Turmma suspende sem o apelido do operador. `achados/indice.md` lido: nada da 14.0.
13. **Medida que sustenta número:** o único número é a meta de 1 minuto da decisão à primeira recusa (PRD §9), e a seção diz que nenhum ensaio a mediu (`[Joaquim]`, `TODO.md`).

## Fora do escopo desta tarefa

As etapas 2 a 6 (13.0). As etapas 2 a 5 do Tutor e dos sinais (F9).

## Divergências resolvidas nesta tarefa

Nenhuma.

## Mutações

--faltando: 0 linhas (68 blocos, 0 motivos)

Cada bloco foi aplicado com o teste isolado e deu vermelho (`tools/processo/mutacoes.ts`, o mesmo que o portão roda).

```mutacao
arquivo: tools/guardas/suspensao-nas-aias.ts
teste: tools/guardas/suspensao-nas-aias.test.ts › no repositório, cada função
-ler: (caminho) => (existsSync(join(raizRepositorio, caminho)) ? readFileSync(join(raizRepositorio, caminho), 'utf8') : undefined),
+ler: (caminho) => (existsSync(join(raizRepositorio, caminho)) ? undefined : undefined),
```

```mutacao
arquivo: tools/guardas/suspensao-nas-aias.ts
teste: tools/guardas/suspensao-nas-aias.test.ts › reprova: outro título, tabela em bloco
-if (/^\s*```/.test(texto)) {
+if (false) {
```

```mutacao
arquivo: tools/guardas/suspensao-nas-aias.ts
teste: tools/guardas/suspensao-nas-aias.test.ts › reprova: outro título, tabela em bloco
-if (linha.cercada) return undefined
+if (false) return undefined
```

```mutacao
arquivo: tools/guardas/suspensao-nas-aias.ts
teste: tools/guardas/suspensao-nas-aias.test.ts › passa: o repositório de teste
-const marcas = /^#+/.exec(linha.texto)?.[0] ?? ''
+const marcas = /^#+/.exec(linha.texto)?.[0] ?? 'x'
```

```mutacao
arquivo: tools/guardas/suspensao-nas-aias.ts
teste: tools/guardas/suspensao-nas-aias.test.ts › a seção vai até o próximo título
-if (marcas === '' || !/^\s/.test(resto)) return undefined
+if (false || !/^\s/.test(resto)) return undefined
```

```mutacao
arquivo: tools/guardas/suspensao-nas-aias.ts
teste: tools/guardas/suspensao-nas-aias.test.ts › a seção vai até o próximo título
-if (marcas === '' || !/^\s/.test(resto)) return undefined
+if (marcas === '' || false) return undefined
```

```mutacao
arquivo: tools/guardas/suspensao-nas-aias.ts
teste: tools/guardas/suspensao-nas-aias.test.ts › passa: o repositório de teste
-return { nivel: marcas.length, texto: resto.trim().replace(/^\d+(\.\d+)*\s+/, '') }
+return { nivel: marcas.length, texto: resto.trim().replace(/^\d+\s+/, '') }
```

```mutacao
arquivo: tools/guardas/suspensao-nas-aias.ts
teste: tools/guardas/suspensao-nas-aias.test.ts › passa: o repositório de teste
-if (nivel === 0) {
+if (nivel !== 0) {
```

```mutacao
arquivo: tools/guardas/suspensao-nas-aias.ts
teste: tools/guardas/suspensao-nas-aias.test.ts › passa: o repositório de teste
-if (titulo !== undefined && ehOTitulo(titulo.texto)) nivel = titulo.nivel
+if (true && ehOTitulo(titulo.texto)) nivel = titulo.nivel
```

```mutacao
arquivo: tools/guardas/suspensao-nas-aias.ts
teste: tools/guardas/suspensao-nas-aias.test.ts › reprova: outro título, tabela em bloco
-if (titulo !== undefined && ehOTitulo(titulo.texto)) nivel = titulo.nivel
+if (titulo !== undefined && true) nivel = titulo.nivel
```

```mutacao
arquivo: tools/guardas/suspensao-nas-aias.ts
teste: tools/guardas/suspensao-nas-aias.test.ts › passa: o repositório de teste
-if (titulo !== undefined && titulo.nivel <= nivel) break
+if (true && titulo.nivel <= nivel) break
```

```mutacao
arquivo: tools/guardas/suspensao-nas-aias.ts
teste: tools/guardas/suspensao-nas-aias.test.ts › a seção vai até o próximo título
-if (titulo !== undefined && titulo.nivel <= nivel) break
+if (titulo !== undefined && true) break
```

```mutacao
arquivo: tools/guardas/suspensao-nas-aias.ts
teste: tools/guardas/suspensao-nas-aias.test.ts › reprova: outro título, tabela em bloco
-if (titulo !== undefined && titulo.nivel <= nivel) break
+if (titulo !== undefined && titulo.nivel < nivel) break
```

```mutacao
arquivo: tools/guardas/suspensao-nas-aias.ts
teste: tools/guardas/suspensao-nas-aias.test.ts › reprova: outro título, tabela em bloco
-return nivel === 0 ? undefined : corpo
+return corpo
```

```mutacao
arquivo: tools/guardas/suspensao-nas-aias.ts
teste: tools/guardas/suspensao-nas-aias.test.ts › passa: o repositório de teste
-const celulas = (texto: string): string[] => texto.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((celula) => celula.trim())
+const celulas = (texto: string): string[] => texto.trim().replace(/\|$/, '').split('|').map((celula) => celula.trim())
```

```mutacao
arquivo: tools/guardas/suspensao-nas-aias.ts
teste: tools/guardas/suspensao-nas-aias.test.ts › passa: o repositório de teste
-const celulas = (texto: string): string[] => texto.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((celula) => celula.trim())
+const celulas = (texto: string): string[] => texto.trim().replace(/^\|/, '').split('|').map((celula) => celula.trim())
```

```mutacao
arquivo: tools/guardas/suspensao-nas-aias.ts
teste: tools/guardas/suspensao-nas-aias.test.ts › reprova: outro título, tabela em bloco
-if (!linha.cercada && linha.texto.trimStart().startsWith('|')) {
+if (true && linha.texto.trimStart().startsWith('|')) {
```

```mutacao
arquivo: tools/guardas/suspensao-nas-aias.ts
teste: tools/guardas/suspensao-nas-aias.test.ts › passa: o repositório de teste
-if (!linha.cercada && linha.texto.trimStart().startsWith('|')) {
+if (!linha.cercada && true) {
```

```mutacao
arquivo: tools/guardas/suspensao-nas-aias.ts
teste: tools/guardas/suspensao-nas-aias.test.ts › as linhas da tabela podem vir em mais de uma
-if (atual.length > 0) tabelas.push(atual)
+if (false) tabelas.push(atual)
 atual = []
```

```mutacao
arquivo: tools/guardas/suspensao-nas-aias.ts
teste: tools/guardas/suspensao-nas-aias.test.ts › as linhas da tabela podem vir em mais de uma
-if (atual.length > 0) tabelas.push(atual)
+if (false) tabelas.push(atual)
 return tabelas.map((tabela) => tabela.filter((linha) => !linha.every((celula) => /^:?-{3,}:?$/.test(celula))))
```

```mutacao
arquivo: tools/guardas/suspensao-nas-aias.ts
teste: tools/guardas/suspensao-nas-aias.test.ts › reprova: sem mapa, sem chaves
-if (secao === undefined) return undefined
 const mapa = new Map<string, string>()
```

```mutacao
arquivo: tools/guardas/suspensao-nas-aias.ts
teste: tools/guardas/suspensao-nas-aias.test.ts › reprova: "leitura do código" sem motivo
-const PARECE_CAMINHO = /^[\w@./-]*\/[\w@./-]+\.\w+$/
+const PARECE_CAMINHO = /^[\w@./-]*\/[\w@./-]+$/
```

```mutacao
arquivo: tools/guardas/suspensao-nas-aias.ts
teste: tools/guardas/suspensao-nas-aias.test.ts › reprova: "leitura do código" sem motivo
-const PARECE_CAMINHO = /^[\w@./-]*\/[\w@./-]+\.\w+$/
+const PARECE_CAMINHO = /^[\w@./-]+\.\w+$/
```

```mutacao
arquivo: tools/guardas/suspensao-nas-aias.ts
teste: tools/guardas/suspensao-nas-aias.test.ts › passa: o repositório de teste
-for (const [, trecho = ''] of prova.matchAll(/`([^`]+)`/g)) {
+for (const [, trecho = ''] of prova.matchAll(/`([^`]+)`/)) {
```

```mutacao
arquivo: tools/guardas/suspensao-nas-aias.ts
teste: tools/guardas/suspensao-nas-aias.test.ts › reprova: prova `arquivo
-const caso = resto.join(MARCA_DO_CASO).replace(/(…|\.\.\.)$/, '').trim()
+const caso = resto.join(MARCA_DO_CASO).replace(/(\.\.\.)$/, '').trim()
```

```mutacao
arquivo: tools/guardas/suspensao-nas-aias.ts
teste: tools/guardas/suspensao-nas-aias.test.ts › reprova: prova `arquivo
-const caso = resto.join(MARCA_DO_CASO).replace(/(…|\.\.\.)$/, '').trim()
+const caso = resto.join(MARCA_DO_CASO).replace(/(…)$/, '').trim()
```

```mutacao
arquivo: tools/guardas/suspensao-nas-aias.ts
teste: tools/guardas/suspensao-nas-aias.test.ts › reprova: "leitura do código" sem motivo
-if (!PARECE_CAMINHO.test(arquivo)) continue
+if (false) continue
```

```mutacao
arquivo: tools/guardas/suspensao-nas-aias.ts
teste: tools/guardas/suspensao-nas-aias.test.ts › reprova: o caminho da prova com
-if (forma !== arquivo || forma.split('/').includes('..') || forma.startsWith('/')) {
+if (false || forma.split('/').includes('..') || forma.startsWith('/')) {
```

```mutacao
arquivo: tools/guardas/suspensao-nas-aias.ts
teste: tools/guardas/suspensao-nas-aias.test.ts › reprova: o caminho da prova com
-if (forma !== arquivo || forma.split('/').includes('..') || forma.startsWith('/')) {
+if (forma !== arquivo || false || forma.startsWith('/')) {
```

```mutacao
arquivo: tools/guardas/suspensao-nas-aias.ts
teste: tools/guardas/suspensao-nas-aias.test.ts › reprova: o caminho da prova com
-if (forma !== arquivo || forma.split('/').includes('..') || forma.startsWith('/')) {
+if (forma !== arquivo || forma.split('/').includes('..') || false) {
```

```mutacao
arquivo: tools/guardas/suspensao-nas-aias.ts
teste: tools/guardas/suspensao-nas-aias.test.ts › reprova: o caminho da prova com
-const forma = posix.normalize(arquivo)
+const forma = arquivo
```

```mutacao
arquivo: tools/guardas/suspensao-nas-aias.ts
teste: tools/guardas/suspensao-nas-aias.test.ts › reprova: prova com arquivo que não existe
-if (arquivo.startsWith(PASTA_DO_LOTE_RETIDO)) {
+if (false) {
```

```mutacao
arquivo: tools/guardas/suspensao-nas-aias.ts
teste: tools/guardas/suspensao-nas-aias.test.ts › reprova: prova com arquivo que não existe
falha: not.toContain('docs/aia/ouro-retido/RETIDOS.json')
-if (arquivo.startsWith(PASTA_DO_LOTE_RETIDO)) {
+leitor.ler(arquivo)
+if (arquivo.startsWith(PASTA_DO_LOTE_RETIDO)) {
```

```mutacao
arquivo: tools/guardas/suspensao-nas-aias.ts
teste: tools/guardas/suspensao-nas-aias.test.ts › reprova: prova com arquivo que não existe
 const conteudo = leitor.ler(arquivo)
-if (conteudo === undefined) {
+if (false) {
```

```mutacao
arquivo: tools/guardas/suspensao-nas-aias.ts
teste: tools/guardas/suspensao-nas-aias.test.ts › reprova: prova `arquivo
-if (resto.length > 0 && caso === '') return [`a prova cita ${arquivo} com o caso vazio`]
+if (true && caso === '') return [`a prova cita ${arquivo} com o caso vazio`]
```

```mutacao
arquivo: tools/guardas/suspensao-nas-aias.ts
teste: tools/guardas/suspensao-nas-aias.test.ts › reprova: prova `arquivo
-if (resto.length > 0 && caso === '') return [`a prova cita ${arquivo} com o caso vazio`]
+if (resto.length > 0 && true) return [`a prova cita ${arquivo} com o caso vazio`]
```

```mutacao
arquivo: tools/guardas/suspensao-nas-aias.ts
teste: tools/guardas/suspensao-nas-aias.test.ts › reprova: prova `arquivo
-if (!conteudo.includes(caso)) return [`a prova cita o caso "${caso}", que não está em ${arquivo}`]
+if (false) return [`a prova cita o caso "${caso}", que não está em ${arquivo}`]
```

```mutacao
arquivo: tools/guardas/suspensao-nas-aias.ts
teste: tools/guardas/suspensao-nas-aias.test.ts › reprova: "leitura do código" sem motivo
-const leitura = /leitura do código/i.exec(prova)
+const leitura = /leitura do código/.exec(prova)
```

```mutacao
arquivo: tools/guardas/suspensao-nas-aias.ts
teste: tools/guardas/suspensao-nas-aias.test.ts › reprova: "leitura do código" sem motivo
-if (leitura !== null) {
+if (true) {
```

```mutacao
arquivo: tools/guardas/suspensao-nas-aias.ts
teste: tools/guardas/suspensao-nas-aias.test.ts › reprova: "leitura do código" sem motivo
-.replace(/`[^`]*`/g, '')
```

```mutacao
arquivo: tools/guardas/suspensao-nas-aias.ts
teste: tools/guardas/suspensao-nas-aias.test.ts › reprova: "leitura do código" sem motivo
-.replace(/[*:;,.()]/g, ' ')
```

```mutacao
arquivo: tools/guardas/suspensao-nas-aias.ts
teste: tools/guardas/suspensao-nas-aias.test.ts › reprova: "leitura do código" sem motivo
-.match(/\S+/g)
+.match(/\S/g)
```

```mutacao
arquivo: tools/guardas/suspensao-nas-aias.ts
teste: tools/guardas/suspensao-nas-aias.test.ts › reprova: "leitura do código" sem motivo
-if ((motivo?.length ?? 0) < PALAVRAS_DO_MOTIVO) return ['"leitura do código" sem o motivo: diga o que o código faz ou não faz']
+if ((motivo?.length ?? 0) <= PALAVRAS_DO_MOTIVO) return ['"leitura do código" sem o motivo: diga o que o código faz ou não faz']
```

```mutacao
arquivo: tools/guardas/suspensao-nas-aias.ts
teste: tools/guardas/suspensao-nas-aias.test.ts › reprova: "leitura do código" sem motivo
-if ((motivo?.length ?? 0) < PALAVRAS_DO_MOTIVO) return ['"leitura do código" sem o motivo: diga o que o código faz ou não faz']
+if ((motivo?.length ?? 9) < PALAVRAS_DO_MOTIVO) return ['"leitura do código" sem o motivo: diga o que o código faz ou não faz']
```

```mutacao
arquivo: tools/guardas/suspensao-nas-aias.ts
teste: tools/guardas/suspensao-nas-aias.test.ts › reprova: "leitura do código" sem motivo
-if (referencias === 0) problemas.push('a prova não aponta arquivo nem diz "leitura do código"')
+if (false) problemas.push('a prova não aponta arquivo nem diz "leitura do código"')
```

```mutacao
arquivo: tools/guardas/suspensao-nas-aias.ts
teste: tools/guardas/suspensao-nas-aias.test.ts › reprova: outro título, tabela em bloco
-const secao = secaoDe(linhasDe(conteudo), (titulo) => titulo === TITULO_DA_SECAO)
+const secao = secaoDe(linhasDe(conteudo), (titulo) => titulo !== TITULO_DA_SECAO)
```

```mutacao
arquivo: tools/guardas/suspensao-nas-aias.ts
teste: tools/guardas/suspensao-nas-aias.test.ts › reprova: outro título, tabela em bloco
-if (secao === undefined) return [`${chave}: ${aia} não tem a seção "${TITULO_DA_SECAO}"`]
+if (false) return [`${chave}: ${aia} não tem a seção "${TITULO_DA_SECAO}"`]
```

```mutacao
arquivo: tools/guardas/suspensao-nas-aias.ts
teste: tools/guardas/suspensao-nas-aias.test.ts › reprova: a tabela com outro cabeçalho
-.filter(([cabecalho = []]) => COLUNAS_DA_TABELA.every((coluna, indice) => semMarcacao(cabecalho[indice] ?? '').toLowerCase() === coluna.toLowerCase()))
+.filter(([cabecalho = []]) => COLUNAS_DA_TABELA.every((coluna, indice) => semMarcacao(cabecalho[indice] ?? '') === coluna.toLowerCase()))
```

```mutacao
arquivo: tools/guardas/suspensao-nas-aias.ts
teste: tools/guardas/suspensao-nas-aias.test.ts › passa: o repositório de teste
-.filter(([cabecalho = []]) => COLUNAS_DA_TABELA.every((coluna, indice) => semMarcacao(cabecalho[indice] ?? '').toLowerCase() === coluna.toLowerCase()))
+.filter(([cabecalho = []]) => COLUNAS_DA_TABELA.every((coluna, indice) => semMarcacao(cabecalho[indice] ?? '').toLowerCase() === coluna))
```

```mutacao
arquivo: tools/guardas/suspensao-nas-aias.ts
teste: tools/guardas/suspensao-nas-aias.test.ts › reprova: a tabela com outro cabeçalho
-.filter(([cabecalho = []]) => COLUNAS_DA_TABELA.every((coluna, indice) => semMarcacao(cabecalho[indice] ?? '').toLowerCase() === coluna.toLowerCase()))
+.filter(([cabecalho = []]) => COLUNAS_DA_TABELA.every((coluna, indice) => semMarcacao(cabecalho[indice] ?? 'Prova').toLowerCase() === coluna.toLowerCase()))
```

```mutacao
arquivo: tools/guardas/suspensao-nas-aias.ts
teste: tools/guardas/suspensao-nas-aias.test.ts › reprova: a tabela com outro cabeçalho
-.filter(([cabecalho = []]) => COLUNAS_DA_TABELA.every((coluna, indice) => semMarcacao(cabecalho[indice] ?? '').toLowerCase() === coluna.toLowerCase()))
+.filter(([cabecalho = []]) => COLUNAS_DA_TABELA.some((coluna, indice) => semMarcacao(cabecalho[indice] ?? '').toLowerCase() === coluna.toLowerCase()))
```

```mutacao
arquivo: tools/guardas/suspensao-nas-aias.ts
teste: tools/guardas/suspensao-nas-aias.test.ts › passa: o repositório de teste
-if (!linhasDaTabela.some(([situacao = '']) => semMarcacao(situacao).startsWith(nome))) problemas.push(`${chave}: a tabela de ${aia} não tem a linha "${nome}"`)
+if (linhasDaTabela.some(([situacao = '']) => semMarcacao(situacao).startsWith(nome))) problemas.push(`${chave}: a tabela de ${aia} não tem a linha "${nome}"`)
```

```mutacao
arquivo: tools/guardas/suspensao-nas-aias.ts
teste: tools/guardas/suspensao-nas-aias.test.ts › passa: o repositório de teste
-if (!linhasDaTabela.some(([situacao = '']) => semMarcacao(situacao).startsWith(nome))) problemas.push(`${chave}: a tabela de ${aia} não tem a linha "${nome}"`)
+if (!linhasDaTabela.some(([situacao = '']) => situacao.startsWith(nome))) problemas.push(`${chave}: a tabela de ${aia} não tem a linha "${nome}"`)
```

```mutacao
arquivo: tools/guardas/suspensao-nas-aias.ts
teste: tools/guardas/suspensao-nas-aias.test.ts › "Falta:" é proibido
-if ((SEM_FALTA as readonly string[]).includes(chave) && /Falta\*{0,2}:/.test(texto)) problemas.push(`${chave}: a seção de ${aia} deixa algo por fazer ("Falta:"), e esta função fecha a suspensão`)
+if (true && /Falta\*{0,2}:/.test(texto)) problemas.push(`${chave}: a seção de ${aia} deixa algo por fazer ("Falta:"), e esta função fecha a suspensão`)
```

```mutacao
arquivo: tools/guardas/suspensao-nas-aias.ts
teste: tools/guardas/suspensao-nas-aias.test.ts › "Falta:" é proibido
-if ((SEM_FALTA as readonly string[]).includes(chave) && /Falta\*{0,2}:/.test(texto)) problemas.push(`${chave}: a seção de ${aia} deixa algo por fazer ("Falta:"), e esta função fecha a suspensão`)
+if ((SEM_FALTA as readonly string[]).includes(chave) && /Falta:/.test(texto)) problemas.push(`${chave}: a seção de ${aia} deixa algo por fazer ("Falta:"), e esta função fecha a suspensão`)
```

```mutacao
arquivo: tools/guardas/suspensao-nas-aias.ts
teste: tools/guardas/suspensao-nas-aias.test.ts › os sinais do Tutor ficam
-if (chave === CHAVE_DA_F9 && !texto.includes(MARCA_DA_F9)) problemas.push(`${chave}: a seção de ${aia} não marca os sinais do Tutor com ${MARCA_DA_F9}`)
+if (true && !texto.includes(MARCA_DA_F9)) problemas.push(`${chave}: a seção de ${aia} não marca os sinais do Tutor com ${MARCA_DA_F9}`)
```

```mutacao
arquivo: tools/guardas/suspensao-nas-aias.ts
teste: tools/guardas/suspensao-nas-aias.test.ts › os sinais do Tutor ficam
-if (chave === CHAVE_DA_F9 && !texto.includes(MARCA_DA_F9)) problemas.push(`${chave}: a seção de ${aia} não marca os sinais do Tutor com ${MARCA_DA_F9}`)
+if (chave === CHAVE_DA_F9 && false) problemas.push(`${chave}: a seção de ${aia} não marca os sinais do Tutor com ${MARCA_DA_F9}`)
```

```mutacao
arquivo: tools/guardas/suspensao-nas-aias.ts
teste: tools/guardas/suspensao-nas-aias.test.ts › reprova: sem mapa, sem chaves
-if (chaves.length === 0) return ['nenhuma função de alto risco em FUNCOES: o alvo da guarda não existe']
+if (false) return ['nenhuma função de alto risco em FUNCOES: o alvo da guarda não existe']
```

```mutacao
arquivo: tools/guardas/suspensao-nas-aias.ts
teste: tools/guardas/suspensao-nas-aias.test.ts › reprova: sem mapa, sem chaves
-if (!leitor.existe(PASTA_DAS_AIAS)) return [`${PASTA_DAS_AIAS}/ não existe: o alvo da guarda não existe`]
+if (false) return [`${PASTA_DAS_AIAS}/ não existe: o alvo da guarda não existe`]
```

```mutacao
arquivo: tools/guardas/suspensao-nas-aias.ts
teste: tools/guardas/suspensao-nas-aias.test.ts › reprova: sem mapa, sem chaves
-const mapa = readme === undefined ? undefined : mapaDoReadme(readme)
+const mapa = mapaDoReadme(readme as string)
```

```mutacao
arquivo: tools/guardas/suspensao-nas-aias.ts
teste: tools/guardas/suspensao-nas-aias.test.ts › reprova: sem mapa, sem chaves
-if (mapa === undefined || mapa.size === 0) return [`${CAMINHO_DO_MAPA} não tem o mapa "${TITULO_DO_MAPA}": o alvo da guarda não existe`]
+if (false || mapa.size === 0) return [`${CAMINHO_DO_MAPA} não tem o mapa "${TITULO_DO_MAPA}": o alvo da guarda não existe`]
```

```mutacao
arquivo: tools/guardas/suspensao-nas-aias.ts
teste: tools/guardas/suspensao-nas-aias.test.ts › reprova: sem mapa, sem chaves
-if (mapa === undefined || mapa.size === 0) return [`${CAMINHO_DO_MAPA} não tem o mapa "${TITULO_DO_MAPA}": o alvo da guarda não existe`]
+if (mapa === undefined || false) return [`${CAMINHO_DO_MAPA} não tem o mapa "${TITULO_DO_MAPA}": o alvo da guarda não existe`]
```

```mutacao
arquivo: tools/guardas/suspensao-nas-aias.ts
teste: tools/guardas/suspensao-nas-aias.test.ts › reprova: função de alto risco fora do mapa
-if (!chaves.includes(chave as ChaveDeFuncao)) problemas.push(`${chave}: o mapa cita uma chave que não é função de alto risco em FUNCOES`)
+if (false) problemas.push(`${chave}: o mapa cita uma chave que não é função de alto risco em FUNCOES`)
```

```mutacao
arquivo: tools/guardas/suspensao-nas-aias.ts
teste: tools/guardas/suspensao-nas-aias.test.ts › reprova: função de alto risco fora do mapa
-if (arquivo === undefined) {
+if (false) {
```

```mutacao
arquivo: tools/guardas/suspensao-nas-aias.ts
teste: tools/guardas/suspensao-nas-aias.test.ts › reprova: o mapa aponta arquivo
-if (!/^[\w-]+\.md$/.test(arquivo)) {
+if (!/[\w-]+\.md$/.test(arquivo)) {
```

```mutacao
arquivo: tools/guardas/suspensao-nas-aias.ts
teste: tools/guardas/suspensao-nas-aias.test.ts › reprova: o mapa aponta arquivo
-if (!/^[\w-]+\.md$/.test(arquivo)) {
+if (!/^[\w-]+\.md/.test(arquivo)) {
```

```mutacao
arquivo: tools/guardas/suspensao-nas-aias.ts
teste: tools/guardas/suspensao-nas-aias.test.ts › reprova: o mapa aponta arquivo
-if (!/^[\w-]+\.md$/.test(arquivo)) {
+if (!/^[\w-]*\.md$/.test(arquivo)) {
```

```mutacao
arquivo: tools/guardas/suspensao-nas-aias.ts
teste: tools/guardas/suspensao-nas-aias.test.ts › reprova: o mapa aponta arquivo
 const conteudo = leitor.ler(caminho)
-if (conteudo === undefined) {
+if (false) {
```

## Recomendações sem aplicar

Rodada 1 (ordem `.processo/ordens/14_task-r1.md`): os itens 1 a 8 foram aplicados. O resto:

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| `tenancy-guardian` 1ª | Citar, nas linhas "Suspensão da Turmma, numa escola ou em todas" da classificação do material e do Tutor, um caso que prove que a suspensão em B não segura A | `TODO.md`: não há hoje um caso A-contra-B óbvio para essas duas funções (a busca por `outra escola` em `tutor.int.test.ts` acha casos de leitura, não de suspensão); é teste novo, não edição de linha. Entra junto das provas que faltam na linha 4 desta tabela |
| `infra-guardian` 1ª | O ensaio da meta de 1 minuto da decisão à primeira recusa, antes do primeiro aluno real, em hora com carga | Já está no `TODO.md`, com o Joaquim como dono |
| `infra-guardian` 1ª, `privacy-guardian` 1ª | `DOCUMENTO_QUE_UMA_SUITE_LE` (`tools/processo/caducidade.ts`) nomeia só o runbook: editar uma AIA depois do portão não caduca o carimbo | Já está no `TODO.md`, do Arquiteto (`tools/processo/` não é desta tarefa) |
| `infra-guardian` 1ª | A consulta `estaSuspensa` vai ao banco a cada chamada de IA, sem cache; é uma leitura por turno do Tutor às 10h | `TODO.md`: entra no cenário de carga da F9 quando o Tutor ligar. Código anterior à tarefa, sem mudança aqui |
| `conformidade-reviewer` 1ª | `apps/web/src/areas/aluno/tutor.ts:77` diz "A coordenação pausou o Tutor", falso quando a Turmma suspendeu | Já está no `TODO.md` como tarefa 7.0; a AIA do Tutor admite o texto |
| `conformidade-reviewer` 1ª | O último resumo do Analista segue na tela da coordenação quando o Analista erra no incidente (`sinais-e-alertas.md`, 6.7) | `TODO.md`: decidir como retirar o resumo antes do piloto. Muda comportamento, não é edição de documento |
| `conformidade-reviewer` 1ª, `test-engineer` 1ª | As linhas "Suspensão da Turmma" do Analista, dos sinais e do encerramento da correção, e "a auditoria das leituras nominais nunca é apagada pela suspensão", dependem de "leitura do código"; faltam os casos por ponto de entrada | Já está no `TODO.md`; os dos sinais ficam **[pendente]** F9 |
| `conformidade-reviewer` 1ª | A medida de 1 minuto ainda não foi medida | Mesma linha do `TODO.md` do ensaio (acima) |
| `revisor-geral` 1ª, `test-engineer` 1ª | `conteudo.includes(caso)` aceita o texto em qualquer lugar do arquivo; exigir que o caso comece um literal de `it(`, `test(` ou `describe(` | `TODO.md`: muda o contrato da guarda e quebra citações que já são trechos do meio do nome (`governanca.int.test.ts › quem suspendeu, o motivo e a auditoria`, `atencao.int.test.ts › o aluno no tempo e a correção…`, `sem-resposta.int.test.ts › a função suspensa depois do 202`, `cobertura.int.test.ts › o componente apagado no meio…`); fecha numa tarefa que reescreva essas citações |
| `test-engineer` 1ª | Citação sem extensão (`apps/api/src/tutor/supervisao.service`) é ignorada sem aviso quando a célula tem outra referência válida | `TODO.md`: muda o contrato da guarda; mesma tarefa da linha anterior |
| `test-engineer` 1ª | Prefixar o `it` do caminho feliz com `passa:` | Recusada: o caso `passa: o repositório de teste tem a tabela, a prova com arquivo e caso, e os sinais do Tutor marcados` existe (`tools/guardas/suspensao-nas-aias.test.ts:75`), e o `no repositório, cada função…` (linha 68) é o outro caso, citado assim pela tabela da tarefa. Nada a renomear |
| `privacy-guardian` 1ª | O item do `TODO.md` sobre `DOCUMENTO_QUE_UMA_SUITE_LE` é do Arquiteto | Concordância, sem ação (é a mesma da terceira linha desta tabela) |
| `privacy-guardian` 2ª | A "leitura do código" da linha "Assunto delicado e atenção humana" (`docs/aia/tutor.md`) cita `turno.command.ts` › `saveSinal`, mas quem garante a gravação sem referência é `apps/api/src/tutor/tutor.repository.ts:387`; citar o repository | `TODO.md`: entra na revisão da AIA do Tutor (etapas 2 a 6, F9). Editar `docs/aia/tutor.md` agora anula as seis aprovações por uma citação cujo conteúdo já está certo |
| `test-engineer` 2ª | A linha da tabela de testes da tarefa ("e o lote retido, sem ler o que há nele") cita só `reprova: prova com arquivo que não existe`; citar também `reprova: o caminho da prova com`, e mencioná-lo na autoconferência 3 | `TODO.md`: a ordem não aplica recomendação nova depois da primeira ordem do documento; o caso novo existe e está nas Mutações, e a tabela da tarefa só deixa de citá-lo |
| `revisor-geral` 2ª | `suspensao-nas-aias.ts:135`: depois de `posix.normalize`, `forma.split('/').includes('..')` faz o mesmo que `forma.startsWith('..')` | Recusada: o código está certo como está e a mutação do bloco cobre a forma atual; trocar a expressão caduca todos os revisores por ganho só de leitura |
| `revisor-geral` 2ª | `suspensao-nas-aias.ts:136`: a mensagem diz "sem `.` nem `..`", mas a barra dupla e a barra no começo também caem nela; dizer "na forma normal, a partir da raiz" | `TODO.md`: muda o texto de uma mensagem que o teste compara com `toEqual` (`suspensao-nas-aias.test.ts:151`); fecha junto com os dois limites da guarda já registrados no `TODO.md` |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-17 06:25:32 | 2026-12-17 06:25:57 | `tenancy-guardian` | 1 | APROVADO | ae2678e8e8f6d29b1 |
| 2026-12-17 06:25:36 | 2026-12-17 06:26:11 | `infra-guardian` | 1 | APROVADO | a3302957ab4cf5e5f |
| 2026-12-17 06:25:34 | 2026-12-17 06:26:32 | `privacy-guardian` | 1 | APROVADO | a1998f33d260f0bdb |
| 2026-12-17 06:25:31 | 2026-12-17 06:26:42 | `conformidade-reviewer` | 1 | APROVADO | ad1cfc3901300e552 |
| 2026-12-17 06:25:40 | 2026-12-17 06:27:08 | `revisor-geral` | 1 | APROVADO | a1dbb8f48bd481dc2 |
| 2026-12-17 06:25:38 | 2026-12-17 06:27:39 | `test-engineer` | 1 | REPROVADO | a3ddc329927540bae |
| 2026-12-17 06:46:09 | 2026-12-17 06:46:27 | `tenancy-guardian` | 2 | APROVADO | a154ba9e15c6506e3 |
| 2026-12-17 06:46:04 | 2026-12-17 06:46:31 | `conformidade-reviewer` | 2 | APROVADO | ab183d9e1c339e529 |
| 2026-12-17 06:46:15 | 2026-12-17 06:46:43 | `privacy-guardian` | 2 | APROVADO | a37d3e3baf1d747f6 |
| 2026-12-17 06:46:20 | 2026-12-17 06:46:48 | `infra-guardian` | 2 | APROVADO | ada3509bb37218e03 |
| 2026-12-17 06:46:28 | 2026-12-17 06:47:08 | `test-engineer` | 2 | APROVADO | a2a8a8cf6ef2e362e |
| 2026-12-17 06:46:33 | 2026-12-17 06:47:16 | `revisor-geral` | 2 | APROVADO | a2f92444622b93c1f |
