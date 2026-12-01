// Os testes de integração que o portão da tarefa soma aos alvos quando a árvore traz migration que cria ou muda índice, gatilho ou check
// (M2 da retro da F6 e M4 da retro da F6b). O portão só roda os testes que o diff alterou, e o teste que escreve na tabela por SQL direto,
// ou faz `EXPLAIN` sobre ela, não está entre eles: na F6, o índice da 1.0 quebrou o `EXPLAIN` de `semana-itens.int.test.ts` e só a esteira viu,
// duas vezes; na F6b, o check da 0068 (1.0) e o gatilho da 0071 (3.0) quebraram testes que escrevem na tabela, e foram outras duas esteiras vermelhas.
//
// Três famílias de teste, todas `*.int.test.ts` de `apps/`, `packages/` e `infra/`:
//   - o que escreve na tabela por SQL direto (`update <tabela>`, `insert into <tabela>`): o gatilho ou o check novo recusa a linha que ele grava;
//   - o que faz `EXPLAIN` sobre ela: o índice novo ou apagado muda o plano que ele confere;
//   - o que cita o número da migration que a nova substitui: o gatilho, a função, o índice ou a constraint que a nova refaz já estavam numa anterior.
//
// A leitura do SQL é por expressão regular, sobre o texto sem os comentários `--`, e acha o que o Drizzle gera e o que se escreve à mão nas
// migrations do repositório. Limites: a função que um gatilho chama só liga à tabela pelo `EXECUTE FUNCTION` escrito em alguma migration; o
// `CREATE TABLE` com `CHECK` embutido não puxa nada (a tabela é nova, e nenhum teste de antes a escreve); o `DROP INDEX` de um índice que
// nenhuma migration cria não acha tabela; o `ALTER TABLE … DROP CONSTRAINT` vale também para a chave estrangeira (o nome não diz o que a constraint era);
// o número de migration que o teste cita é lido entre não dígitos, e o trecho de um UUID escrito no teste (`…-0068-…`) o casa: só puxa teste a mais.
import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

export interface MigrationLida {
  /** O nome do arquivo, sem a pasta: `0071_modo_da_prova_no_papel_imutavel.sql`. */
  arquivo: string
  /** Os quatro dígitos do começo do nome. */
  numero: string
  sql: string
}

export interface TesteLido {
  /** O caminho relativo à raiz. */
  arquivo: string
  texto: string
}

export interface TestePuxado {
  arquivo: string
  /** Em uma frase, o que o liga à migration: sai na linha `▶ <arquivo> entra nos alvos: …` do portão. */
  motivo: string
}

const PASTA_DAS_MIGRATIONS = 'packages/core/drizzle'
const MIGRATION = /^packages\/core\/drizzle\/\d{4}_[^/]+\.sql$/

/** O nome de objeto do SQL, com ou sem aspas e com ou sem o esquema na frente: `"public"."tabela"`, `tabela`. Um grupo de captura. */
const NOME = '(?:"?\\w+"?\\.)?"?(\\w+)"?'

const GATILHO = new RegExp(`\\bCREATE\\s+(?:OR\\s+REPLACE\\s+)?(?:CONSTRAINT\\s+)?TRIGGER\\s+${NOME}[^;]*?\\sON\\s+${NOME}([^;]*)`, 'gi')
const EXECUTA = new RegExp(`\\bEXECUTE\\s+(?:FUNCTION|PROCEDURE)\\s+${NOME}`, 'gi')
const GATILHO_APAGADO = new RegExp(`\\bDROP\\s+TRIGGER\\s+(?:IF\\s+EXISTS\\s+)?${NOME}\\s+ON\\s+${NOME}`, 'gi')
const INDICE = new RegExp(`\\bCREATE\\s+(?:UNIQUE\\s+)?INDEX\\s+(?:CONCURRENTLY\\s+)?(?:IF\\s+NOT\\s+EXISTS\\s+)?${NOME}\\s+ON\\s+(?:ONLY\\s+)?${NOME}`, 'gi')
const INDICE_APAGADO = new RegExp(`\\bDROP\\s+INDEX\\s+(?:CONCURRENTLY\\s+)?(?:IF\\s+EXISTS\\s+)?${NOME}`, 'gi')
const FUNCAO = new RegExp(`\\bCREATE\\s+(?:OR\\s+REPLACE\\s+)?FUNCTION\\s+${NOME}`, 'gi')
/** O `ALTER TABLE` que traz um `CHECK (` ou um `DROP CONSTRAINT`: a tabela e o texto do comando, de onde saem os nomes das constraints. */
const ALTER_COM_CHECK = new RegExp(`\\bALTER\\s+TABLE\\s+(?:ONLY\\s+)?(?:IF\\s+EXISTS\\s+)?${NOME}\\s+([^;]*?\\b(?:CHECK\\s*\\(|DROP\\s+CONSTRAINT\\b)[^;]*)`, 'gi')
const CONSTRAINT = new RegExp(`\\b(?:ADD|DROP)\\s+CONSTRAINT\\s+(?:IF\\s+EXISTS\\s+)?${NOME}`, 'gi')

/** O SQL sem os comentários de linha (`-- …`). O `--` dentro de texto entre aspas não existe nas migrations do repositório. */
export function semComentariosDeSql(sql: string): string {
  return sql.replace(/--[^\n]*/g, '')
}

/** Os grupos de cada achado da expressão, sem o texto inteiro. Todo grupo das expressões acima casa sempre: o aninhado é de não captura. */
function achados(sql: string, expressao: RegExp): string[][] {
  return [...sql.matchAll(expressao)].map((achado) => achado.slice(1))
}

/** Os gatilhos de um SQL: o nome, a tabela e a função que ele executa (vazia se o texto não a diz). */
function gatilhosDe(sql: string): { nome: string; tabela: string; funcao: string }[] {
  return achados(sql, GATILHO).map(([nome = '', tabela = '', resto = '']) => {
    const [[funcao = ''] = []] = achados(resto, EXECUTA)
    return { nome, tabela, funcao }
  })
}

/** Os índices de um SQL: o nome e a tabela. */
function indicesDe(sql: string): { nome: string; tabela: string }[] {
  return achados(sql, INDICE).map(([nome = '', tabela = '']) => ({ nome, tabela }))
}

interface Mexido {
  /** As tabelas cujo índice, gatilho ou check a migration cria, apaga ou refaz. */
  tabelas: Set<string>
  /** Os nomes que ela cria, apaga ou refaz: índice, gatilho, função e constraint. */
  objetos: Set<string>
}

type Anotar = (tabela?: string, objeto?: string) => void

/** O índice que a migration cria, ou apaga (a tabela do que ela só apaga está na migration que o criou). */
function mexeEmIndices(sql: string, doBanco: readonly string[], anotar: Anotar): void {
  for (const indice of indicesDe(sql)) anotar(indice.tabela, indice.nome)
  for (const [nome = ''] of achados(sql, INDICE_APAGADO)) {
    anotar(undefined, nome)
    for (const indice of doBanco.flatMap(indicesDe).filter((outro) => outro.nome === nome)) anotar(indice.tabela)
  }
}

/** O gatilho que a migration cria ou apaga, e a função que ele executa. */
function mexeEmGatilhos(sql: string, anotar: Anotar): void {
  for (const gatilho of gatilhosDe(sql)) {
    anotar(gatilho.tabela, gatilho.nome)
    anotar(undefined, gatilho.funcao)
  }
  for (const [nome = '', tabela = ''] of achados(sql, GATILHO_APAGADO)) anotar(tabela, nome)
}

/** A função que a migration refaz, com as tabelas dos gatilhos que a executam, em qualquer migration. */
function mexeEmFuncoes(sql: string, doBanco: readonly string[], anotar: Anotar): void {
  for (const [nome = ''] of achados(sql, FUNCAO)) {
    anotar(undefined, nome)
    for (const gatilho of doBanco.flatMap(gatilhosDe).filter((outro) => outro.funcao === nome)) anotar(gatilho.tabela)
  }
}

/** O check que entra, ou a constraint que sai (que pode ser o check que a nova refaz): o `ALTER TABLE` que traz um dos dois. */
function mexeEmChecks(sql: string, anotar: Anotar): void {
  for (const [tabela = '', comando = ''] of achados(sql, ALTER_COM_CHECK)) {
    anotar(tabela)
    for (const [constraint = ''] of achados(comando, CONSTRAINT)) anotar(undefined, constraint)
  }
}

/** O que a migration cria, apaga ou refaz de índice, gatilho e check, com as tabelas dele; `todas` serve para achar a tabela do que ela só apaga ou refaz. */
export function oQueAMigrationMexe(migration: MigrationLida, todas: readonly MigrationLida[]): Mexido {
  const sql = semComentariosDeSql(migration.sql)
  const doBanco = todas.map((outra) => semComentariosDeSql(outra.sql))
  const tabelas = new Set<string>()
  const objetos = new Set<string>()
  const anotar: Anotar = (tabela = '', objeto = '') => {
    tabelas.add(tabela)
    objetos.add(objeto)
  }
  mexeEmIndices(sql, doBanco, anotar)
  mexeEmGatilhos(sql, anotar)
  mexeEmFuncoes(sql, doBanco, anotar)
  mexeEmChecks(sql, anotar)
  // O texto vazio é o que `anotar` põe no lugar do que o achado não tem.
  tabelas.delete('')
  objetos.delete('')
  return { tabelas, objetos }
}

/** Os números das migrations anteriores à nova que citam um dos nomes que ela cria, apaga ou refaz: as que ela substitui. */
export function numerosQueAMigrationSubstitui(migration: MigrationLida, objetos: ReadonlySet<string>, todas: readonly MigrationLida[]): string[] {
  const nomes = [...objetos].map((nome) => new RegExp(`(?<![\\w])${nome}(?![\\w])`))
  return todas
    .filter((outra) => outra.numero < migration.numero)
    .filter((outra) => nomes.some((nome) => nome.test(semComentariosDeSql(outra.sql))))
    .map((outra) => outra.numero)
}

/** Os testes que a migration puxa para os alvos: quem escreve na tabela por SQL direto, quem faz `EXPLAIN` sobre ela e quem cita a migration que a nova substitui. */
export function testesQueAMigrationPuxa(migration: MigrationLida, todas: readonly MigrationLida[], testes: readonly TesteLido[]): TestePuxado[] {
  const { tabelas, objetos } = oQueAMigrationMexe(migration, todas)
  const substituidas = numerosQueAMigrationSubstitui(migration, objetos, todas)
  const puxados: TestePuxado[] = []
  for (const teste of testes) {
    const motivo = motivoDoTeste(teste, migration, tabelas, substituidas)
    if (motivo !== null) puxados.push({ arquivo: teste.arquivo, motivo })
  }
  return puxados
}

function motivoDoTeste(teste: TesteLido, migration: MigrationLida, tabelas: ReadonlySet<string>, substituidas: readonly string[]): string | null {
  const ondeMexe = `a migration ${migration.numero} mexe em índice, gatilho ou check`
  for (const tabela of tabelas) {
    const escreve = new RegExp(`\\b(?:update|insert\\s+into)\\s+(?:only\\s+)?(?:"?\\w+"?\\.)?"?${tabela}"?(?![\\w])`, 'i')
    if (escreve.test(teste.texto)) return `${ondeMexe} de "${tabela}", e ele escreve nela por SQL direto`
    if (/\bexplain\b/i.test(teste.texto) && new RegExp(`(?<![\\w])${tabela}(?![\\w])`).test(teste.texto)) return `${ondeMexe} de "${tabela}", e ele faz EXPLAIN sobre ela`
  }
  const cita = substituidas.find((numero) => new RegExp(`(?<!\\d)${numero}(?!\\d)`).test(teste.texto))
  return cita === undefined ? null : `a migration ${migration.numero} substitui a ${cita}, e ele a cita`
}

/** O texto do arquivo, ou vazio se ele não existe mais (o apagado que o índice do git ainda lista). */
function lerOuVazio(caminho: string): string {
  try {
    return readFileSync(caminho, 'utf8')
  } catch {
    return ''
  }
}

/** As migrations da pasta do Drizzle, lidas do disco, na ordem do nome: o que não termina em `.sql` (a pasta `meta/`) fica de fora. */
function migrationsDoDisco(raiz: string): MigrationLida[] {
  return readdirSync(join(raiz, PASTA_DAS_MIGRATIONS))
    .filter((arquivo) => arquivo.endsWith('.sql'))
    .sort()
    .map((arquivo) => ({ arquivo, numero: arquivo.slice(0, 4), sql: lerOuVazio(join(raiz, PASTA_DAS_MIGRATIONS, arquivo)) }))
}

/** Os `*.int.test.ts` de `apps/`, `packages/` e `infra/`, os versionados e os novos: o que a migration pode quebrar. */
function testesDeIntegracaoDoDisco(raiz: string): TesteLido[] {
  const lista = execFileSync(
    'git',
    ['ls-files', '--cached', '--others', '--exclude-standard', '-z', '--', 'apps/*.int.test.ts', 'packages/*.int.test.ts', 'infra/*.int.test.ts'],
    { cwd: raiz, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 },
  )
  return lista
    .split('\0')
    .filter((arquivo) => arquivo !== '')
    .map((arquivo) => ({ arquivo, texto: lerOuVazio(join(raiz, arquivo)) }))
}

/**
 * Os testes que o portão soma aos alvos, para as migrations que a árvore alterou (`alterados`, relativos à raiz). Sem migration alterada, `[]`
 * e nada é lido do disco.
 */
export function testesDasMigrations(raiz: string, alterados: readonly string[]): TestePuxado[] {
  const caminhos = alterados.filter((arquivo) => MIGRATION.test(arquivo))
  if (caminhos.length === 0) return []
  const doBanco = migrationsDoDisco(raiz)
  const novas = doBanco.filter((migration) => caminhos.includes(`${PASTA_DAS_MIGRATIONS}/${migration.arquivo}`))
  const testes = testesDeIntegracaoDoDisco(raiz)
  // O teste que mais de uma migration puxa entra uma vez só, com o motivo da última.
  const puxados = novas.flatMap((migration) => testesQueAMigrationPuxa(migration, doBanco, testes))
  return [...new Map(puxados.map((puxado) => [puxado.arquivo, puxado])).values()].sort((a, b) => a.arquivo.localeCompare(b.arquivo))
}
