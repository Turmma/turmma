// O repositório do ensaio das duas specs (X9, RF19; `cenarios.md`, parte B): o térreo na `develop`, a origem local, os andares
// das specs `a` e `b`, o `gh` de mentira e os drivers de merge ligados pelo `prepare` de verdade, com o `.gitattributes` do
// repositório. A migration de ensaio é o diário com `.sql` e snapshot mínimos. Só teste importa este arquivo; quem o usa chama
// `limparAndares` no fim.
import { execFileSync } from 'node:child_process'
import { cpSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ambiente, escrever, escreverTabela, git, migracaoAMao, pastaDeMigrations } from './__fixtures__/repo-de-migrations.ts'
import { lerDiario } from '../guardas/diario-de-migrations.ts'
import { CLI_DA_MAQUINA, CLI_DO_POUSO, documento, pastas, rodar, type Saida } from './andares-de-teste.ts'
import { ghDeTeste } from './gh-de-teste.ts'
import { branchDaLinha, marcarTarefaFeita } from './linhas.ts'
import { caminhoDoRegistro, type Registro } from './maquina.ts'

const RAIZ = join(import.meta.dirname, '..', '..')
const DRIVER = 'tools/processo/git-hooks/juncao-de-documento.ts'
const CLI_DAS_LINHAS = join(import.meta.dirname, 'linhas.ts')
const CLI_DAS_MIGRATIONS = join(import.meta.dirname, 'migrations.ts')

export type NomeDaSpec = 'a' | 'b'

export const ORQUESTRADORES: Record<NomeDaSpec, { nome: string; terminal: string }> = {
  a: { nome: 'Orquestrador', terminal: 'terminal-a' },
  b: { nome: 'Orquestrador 2', terminal: 'terminal-b' },
}

interface TarefaDeEnsaio {
  numero: number
  arquivo: string
  depende?: number
}

/** O arquivo que a 2.0 de `b` e a 4.0 de `a` preveem, e o que a 3.0 de `a` e a 3.0 de `b` preveem. */
export const ARQUIVO_DE_B = 'apps/api/b/dois.ts'
export const ARQUIVO_COMUM = 'apps/api/comum.ts'
const ARQUIVOS_DAS_DUAS: readonly string[] = [ARQUIVO_DE_B, ARQUIVO_COMUM]

/** Os dois arquivos que as duas specs mudam, cada uma na sua parte: com o trabalho das duas, o merge junta as duas partes. */
export const parteDeCada = (deA: number, deB: number) => `export const deA = ${String(deA)}\n\n// a parte de uma\n\n// a parte da outra\n\nexport const deB = ${String(deB)}\n`

const TAREFAS: Record<NomeDaSpec, { reserva: string; tarefas: TarefaDeEnsaio[] }> = {
  a: {
    reserva: '0001 a 0003',
    tarefas: [
      { numero: 2, arquivo: 'apps/web/a-dois.ts' },
      { numero: 3, arquivo: ARQUIVO_COMUM },
      { numero: 4, arquivo: ARQUIVO_DE_B, depende: 2 },
      { numero: 5, arquivo: 'apps/web/a-cinco.ts' },
      { numero: 6, arquivo: 'apps/web/a-seis.ts' },
    ],
  },
  b: {
    reserva: '0004 a 0006',
    tarefas: [
      { numero: 2, arquivo: ARQUIVO_DE_B },
      { numero: 3, arquivo: ARQUIVO_COMUM },
      { numero: 4, arquivo: 'apps/api/b/quatro.ts' },
    ],
  },
}

/** O `tasks.md` com a 1.0 feita, as pendentes autorizadas a correr juntas e a faixa de migration reservada. */
function lista(spec: NomeDaSpec): string {
  const { reserva, tarefas } = TAREFAS[spec]
  const numeros = tarefas.map((tarefa) => tarefa.numero)
  return [
    `# Tarefas — ${spec}`,
    '',
    `**Migrations reservadas:** ${reserva}`,
    '',
    '## Lista',
    '',
    '- [x] **1.0 — a base**',
    '  - [x] 1.1 um',
    ...tarefas.flatMap(({ numero }) => [`- [ ] **${String(numero)}.0 — a tarefa ${String(numero)}**`, `  - [ ] ${String(numero)}.1 um`]),
    '',
    '## Dependências e paralelismo',
    '',
    '| Tarefa | Depende de | Pode correr em paralelo com |',
    '|---|---|---|',
    '| 1.0 | nenhuma | — |',
    ...tarefas.map(
      ({ numero, depende }) => `| ${String(numero)}.0 | ${depende === undefined ? '1.0' : `${String(depende)}.0`} | ${numeros.filter((outro) => outro !== numero).map((outro) => `${String(outro)}.0`).join(', ')} |`,
    ),
    '',
  ].join('\n')
}

/** Os documentos que as duas specs tocam, como a `develop` os tem no começo. Todo dado é inventado. */
export const LGPD_DA_BASE = '# LGPD\n\n| Dado | Retenção |\n|---|---|\n| nome da turma | 1 ano |\n'
export const DECISOES_DA_BASE = '# Decisões\n\n**D90 — a base.**\n'
const FRASE_DA_BASE = 'A barra lateral fica à esquerda.'
export const interfaceCom = (frase: string) => `# Interface\n\n${frase}\n\nO resto não muda.\n`

const REVISOES = 'Revisões: test-engineer APROVADO (1ª rodada), revisor-geral APROVADO (1ª rodada)'

const ler = (raiz: string, arquivo: string) => readFileSync(join(raiz, arquivo), 'utf8')
const acrescentar = (raiz: string, arquivo: string, texto: string) => writeFileSync(join(raiz, arquivo), `${ler(raiz, arquivo)}${texto}`)
/** O `drizzle-kit` do `juntar` lê o esquema com as bibliotecas desta árvore. */
const ligarBibliotecas = (raiz: string) => symlinkSync(join(RAIZ, 'node_modules'), join(raiz, 'node_modules'))

function commitar(raiz: string, mensagem: string): string {
  git(raiz, 'add', '-A')
  git(raiz, 'commit', '-q', '-m', mensagem)
  return git(raiz, 'rev-parse', 'HEAD')
}

/** O térreo, na `develop`, com o que as duas specs vão tocar, os drivers ligados e a origem local cadastrada. */
function criarTerreo(base: string): string {
  const terreo = join(base, 'terreo')
  const origem = join(base, 'origem.git')
  execFileSync('git', ['init', '-q', '--bare', origem], { env: ambiente() })
  execFileSync('git', ['init', '-q', '-b', 'develop', terreo], { env: ambiente() })
  git(terreo, 'config', 'user.name', 'Teste')
  git(terreo, 'config', 'user.email', 'teste@exemplo.invalid')
  git(terreo, 'config', 'commit.gpgsign', 'false')
  escrever(terreo, '.gitignore', 'node_modules\n.processo/\n')
  escrever(terreo, 'package.json', '{ "type": "module" }\n')
  cpSync(join(RAIZ, '.gitattributes'), join(terreo, '.gitattributes'))
  cpSync(join(RAIZ, DRIVER), join(terreo, DRIVER), { recursive: true })
  escrever(terreo, 'packages/core/drizzle.config.ts', "export default { dialect: 'postgresql', casing: 'snake_case', schema: './packages/core/src/db/schema/*.ts', out: './packages/core/drizzle' }\n")
  escreverTabela(terreo, 'base')
  escrever(terreo, 'packages/core/drizzle/meta/_journal.json', JSON.stringify({ version: '7', dialect: 'postgresql', entries: [] }, null, 2))
  migracaoAMao(terreo, '0000_base', 'CREATE TABLE "base" ("texto" text);\n', 1000)
  escrever(terreo, 'docs/lgpd.md', LGPD_DA_BASE)
  escrever(terreo, 'docs/decisoes.md', DECISOES_DA_BASE)
  escrever(terreo, 'docs/interface.md', interfaceCom(FRASE_DA_BASE))
  for (const arquivo of ARQUIVOS_DAS_DUAS) escrever(terreo, arquivo, parteDeCada(0, 0))
  const { scripts } = JSON.parse(ler(RAIZ, 'package.json')) as { scripts: Record<string, string> }
  execFileSync('sh', ['-c', scripts['prepare'] ?? 'false'], { cwd: terreo, env: ambiente() })
  commitar(terreo, 'A base das duas (tarefa 1.0)')
  git(terreo, 'remote', 'add', 'origin', origem)
  return terreo
}

/** O andar da spec, na `spec/<nome>`, com a lista e os documentos das tarefas commitados. */
function abrirSpec(base: string, terreo: string, spec: NomeDaSpec): string {
  const raiz = join(base, spec)
  git(terreo, 'worktree', 'add', '-q', '-b', `spec/${spec}`, raiz, 'develop')
  escrever(raiz, `tasks/prd-${spec}/tasks.md`, lista(spec))
  for (const { numero, arquivo } of TAREFAS[spec].tarefas) escrever(raiz, `tasks/prd-${spec}/${String(numero)}_task.md`, documento(numero, arquivo))
  commitar(raiz, `Abre ${spec}`)
  return raiz
}

/** O GitHub: o `gh` de mentira e o push da `develop`, cada um com a esteira verde declarada. */
function githubDoEnsaio(base: string, terreo: string) {
  const gh = ghDeTeste(base)
  /** Declara verde a execução da esteira na ponta do checkout. */
  const esteiraVerde = (raiz: string) => gh.rodou({ branch: git(raiz, 'symbolic-ref', '--short', 'HEAD'), sha: git(raiz, 'rev-parse', 'HEAD'), estado: 'verde' })
  const enviarDevelop = () => {
    git(terreo, 'push', '-q', 'origin', 'develop')
    esteiraVerde(terreo)
  }
  enviarDevelop()
  return { gh, esteiraVerde, enviarDevelop }
}

/** O comando como o Orquestrador o roda, em outro processo, com o `gh` de mentira e o terminal de quem pede. */
function comandoDoEnsaio(programa: string, raizDeB: string, caminho: string | undefined) {
  return (raiz: string, ...argumentos: string[]): Promise<Saida> =>
    rodar(
      raiz,
      argumentos,
      {
        PATH: caminho,
        MAESTRI_TERMINAL_ID: ORQUESTRADORES[raiz === raizDeB ? 'b' : 'a'].terminal,
        EDUCA_COMANDO_DE_INSTALACAO: 'true',
        GIT_CONFIG_GLOBAL: '/dev/null',
        GIT_CONFIG_NOSYSTEM: '1',
      },
      programa,
    ).terminou
}

/** Os andares de linha e o que se faz dentro deles. */
function linhasDoEnsaio(base: string, specs: Record<NomeDaSpec, string>) {
  const criadas = new Map<string, string>()
  /** O andar da linha `numero` da spec, criado na primeira vez que se pede. */
  const andarDaLinha = (spec: NomeDaSpec, numero: number) => {
    const chave = `${spec}${String(numero)}`
    const criada = criadas.get(chave)
    if (criada !== undefined) return criada
    const checkout = join(base, chave)
    git(specs[spec], 'worktree', 'add', '-q', '-b', branchDaLinha(`spec/${spec}`, numero), checkout)
    criadas.set(chave, checkout)
    return checkout
  }

  /** O que o Implementador entrega na linha: o código, a lista marcada e o commit com a marca e as revisões. */
  const entregar = (spec: NomeDaSpec, linha: number, tarefa: number, mais: (checkout: string) => void = () => undefined) => {
    const checkout = andarDaLinha(spec, linha)
    const arquivo = TAREFAS[spec].tarefas.find((candidata) => candidata.numero === tarefa)?.arquivo ?? ''
    if (ARQUIVOS_DAS_DUAS.includes(arquivo)) {
      const parte = spec === 'a' ? 'deA' : 'deB'
      writeFileSync(join(checkout, arquivo), ler(checkout, arquivo).replace(`${parte} = 0`, `${parte} = ${String(tarefa)}`))
    } else escrever(checkout, arquivo, `export const ${spec}${String(tarefa)} = 1\n`)
    const caminho = `tasks/prd-${spec}/tasks.md`
    writeFileSync(join(checkout, caminho), marcarTarefaFeita(ler(checkout, caminho), tarefa))
    mais(checkout)
    commitar(checkout, `Entrega (tarefa ${String(tarefa)}.0)\n\n${REVISOES}`)
  }

  return { andarDaLinha, entregar }
}

/** A migration de ensaio: a tabela no esquema, o `.sql`, o snapshot mínimo e a entrada do diário, com o `when` dado. */
function criarMigration(checkout: string, tag: string, tabela: string, when: number): void {
  escreverTabela(checkout, tabela)
  migracaoAMao(checkout, tag, `CREATE TABLE "${tabela}" ("texto" text);\n`, when)
}

export function montarEnsaio() {
  const base = mkdtempSync(join(tmpdir(), 'ensaio-'))
  pastas.push(base)
  const terreo = criarTerreo(base)
  const { gh, esteiraVerde, enviarDevelop } = githubDoEnsaio(base, terreo)
  const specs: Record<NomeDaSpec, string> = { a: abrirSpec(base, terreo, 'a'), b: abrirSpec(base, terreo, 'b') }
  ligarBibliotecas(specs.b)
  const comando = (programa: string) => comandoDoEnsaio(programa, specs.b, gh.ambiente.PATH)

  return {
    base,
    terreo,
    specs,
    ler,
    acrescentar,
    commitar,
    esteiraVerde,
    ...linhasDoEnsaio(base, specs),
    criarMigration,
    linhas: comando(CLI_DAS_LINHAS),
    maquina: comando(CLI_DA_MAQUINA),
    pouso: comando(CLI_DO_POUSO),
    migrations: comando(CLI_DAS_MIGRATIONS),
    /** O `maestri floor land` e o push da `develop`, com a esteira dela verde. */
    pousar(branch: string) {
      git(terreo, 'merge', '-q', '--no-edit', branch)
      enviarDevelop()
    },
    /** O `maestri floor delete` dos andares. */
    desfazerAndares(...checkouts: string[]) {
      for (const checkout of checkouts) git(terreo, 'worktree', 'remove', '--force', checkout)
    },
    registro: () => JSON.parse(readFileSync(caminhoDoRegistro(terreo), 'utf8')) as Registro,
    diario: (raiz: string) => lerDiario(pastaDeMigrations(raiz)).entries,
    git,
    escrever,
  }
}

export type Ensaio = ReturnType<typeof montarEnsaio>

/** Quem ocupa cada uma das três linhas, como o quadro da spec o diz: `tarefa 2.0 de a`, `correção avulsa x` ou `livre`. */
export function ocupantesNoQuadro(quadro: string, spec: NomeDaSpec): string[] {
  return [...quadro.matchAll(/^ {2}linha \d: (.*)$/gm)].map(([, resto = '']) => {
    const ocupante = /^(?:com a )?(tarefa \d+\.0|correção avulsa [\w-]+)( de \w+)?/.exec(resto)
    if (ocupante === null) return 'livre'
    const [, oQue = '', dono] = ocupante
    return dono === undefined && oQue.startsWith('tarefa') ? `${oQue} de ${spec}` : `${oQue}${dono ?? ''}`
  })
}
