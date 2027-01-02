// Os andares de ensaio dos testes das linhas e da máquina: repositórios temporários com `git worktree` de verdade, sem
// Maestri e sem rede. Só teste importa este arquivo; quem o usa chama `limparAndares` no `afterEach`.
import { type ChildProcess, execFileSync, spawn } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { expect } from 'vitest'
import { ghDeTeste } from './gh-de-teste.ts'
import { abrir, branchDaLinha, marcarTarefaFeita } from './linhas.ts'
import { caminhoDaTravaDaMaquina } from './maquina.ts'

const CLI_DAS_LINHAS = join(import.meta.dirname, 'linhas.ts')
export const CLI_DA_MAQUINA = join(import.meta.dirname, 'maquina.ts')
export const CLI_DO_POUSO = join(import.meta.dirname, 'pouso.ts')

/** O que o `limparAndares` recolhe: o teste que sobe pasta ou processo por conta própria os põe aqui. */
export const pastas: string[] = []
export const filhos: ChildProcess[] = []

/** O caso que falha antes de soltar um comando preso não deixa processo nem pasta para trás. */
export function limparAndares(): void {
  for (const filho of filhos.splice(0)) filho.kill('SIGKILL')
  for (const pasta of pastas.splice(0)) rmSync(pasta, { recursive: true, force: true })
}

export const TASKS = [
  '# Tarefas — exemplo',
  '',
  '## Lista',
  '',
  '- [x] **1.0 — a base**',
  '  - [x] 1.1 um',
  '- [ ] **2.0 — a tela A**',
  '  - [ ] 2.1 um',
  '- [ ] **3.0 — a tela B**',
  '  - [ ] 3.1 um',
  '- [ ] **4.0 — o que depende da A**',
  '  - [ ] 4.1 um',
  '',
  '## Dependências e paralelismo',
  '',
  '| Tarefa | Depende de | Pode correr em paralelo com |',
  '|---|---|---|',
  '| 1.0 | nenhuma | — |',
  '| 2.0 | 1.0 | 3.0 |',
  '| 3.0 | 1.0 | — |',
  '| 4.0 | 2.0 | — |',
  '',
].join('\n')

export const documento = (numero: number, arquivo: string) => `# Tarefa ${String(numero)}.0\n\n## Arquivos previstos\n\n| Arquivo | Novo ou alterado |\n|---|---|\n| \`${arquivo}\` | novo |\n\n## Testes\n`

/** A spec `exemplo` (a atual dos cenários) no andar dela, com as linhas pedidas abertas. */
export async function andares(linhas = [1, 2]) {
  const base = mkdtempSync(join(tmpdir(), 'linhas-'))
  pastas.push(base)
  const spec = join(base, 'spec')
  mkdirSync(spec)
  const git = (raiz: string, ...args: string[]) => execFileSync('git', args, { cwd: raiz, encoding: 'utf8', stdio: 'pipe' }).trim()
  const escrever = (raiz: string, arquivo: string, conteudo: string) => {
    mkdirSync(dirname(join(raiz, arquivo)), { recursive: true })
    writeFileSync(join(raiz, arquivo), conteudo)
  }
  git(spec, 'init', '-q', '-b', 'spec/exemplo')
  git(spec, 'config', 'user.name', 'teste')
  git(spec, 'config', 'user.email', 'teste@exemplo.invalid')
  escrever(spec, '.gitignore', '.processo/\n')
  escrever(spec, 'tasks/prd-exemplo/tasks.md', TASKS)
  escrever(spec, 'tasks/prd-exemplo/estado.md', '# Estado\n')
  escrever(spec, 'tasks/prd-exemplo/2_task.md', documento(2, 'apps/web/a.ts'))
  escrever(spec, 'tasks/prd-exemplo/3_task.md', documento(3, 'apps/web/b.ts'))
  escrever(spec, 'tasks/prd-exemplo/4_task.md', documento(4, 'apps/web/c.ts'))
  escrever(spec, 'apps/web/registro.ts', 'export const telas = [\n  // fim\n]\n')
  git(spec, 'add', '-A')
  git(spec, 'commit', '-q', '-m', 'Abre exemplo')
  const checkouts = new Map<number, string>()
  for (const numero of linhas) {
    const checkout = join(base, `l${String(numero)}`)
    git(spec, 'worktree', 'add', '-q', '-b', branchDaLinha('spec/exemplo', numero), checkout)
    // O que o Maestri copia do andar de origem e não vale na linha.
    escrever(checkout, '.processo/portao.json', '{}')
    escrever(checkout, '.processo/linhas.json', '{}')
    checkouts.set(numero, checkout)
    expect((await abrir(spec, numero, checkout, { instalar: false })).codigo).toBe(0)
  }
  /** O que o Implementador entrega: o código, a lista marcada e o commit com a marca e as revisões. */
  const entregar = (numero: number, tarefaFeita: number, arquivos: Record<string, string>, marca = `(tarefa ${String(tarefaFeita)}.0)`) => {
    const checkout = checkouts.get(numero) ?? ''
    for (const [arquivo, conteudo] of Object.entries(arquivos)) escrever(checkout, arquivo, conteudo)
    const lista = join(checkout, 'tasks/prd-exemplo/tasks.md')
    if (marca.startsWith('(tarefa')) writeFileSync(lista, marcarTarefaFeita(readFileSync(lista, 'utf8'), tarefaFeita))
    git(checkout, 'add', '-A')
    git(checkout, 'commit', '-q', '-m', `Entrega ${marca}\n\nRevisões: test-engineer APROVADO (1ª rodada), revisor-geral APROVADO (1ª rodada)`)
  }
  return { base, spec, checkouts, git, escrever, entregar, lista: (raiz: string) => readFileSync(join(raiz, 'tasks/prd-exemplo/tasks.md'), 'utf8') }
}

export type Andares = Awaited<ReturnType<typeof andares>>

/** O GitHub da spec: o encontro que roda como processo, sem a opção do teste, faz o push de verdade. */
export async function andaresComOrigem(linhas = [1, 2]) {
  const montado = await andares(linhas)
  execFileSync('git', ['init', '-q', '--bare', join(montado.base, 'origem.git')])
  montado.git(montado.spec, 'remote', 'add', 'origin', join(montado.base, 'origem.git'))
  return montado
}

/** A segunda spec (`b`, a seguinte dos cenários), com o andar dela e as linhas pedidas abertas em `b<n>`. */
export async function segundaSpec({ base, spec, git, escrever }: Andares, linhas: number[] = []) {
  const outra = join(base, 'outra')
  git(spec, 'worktree', 'add', '-q', '-b', 'spec/b', outra)
  escrever(outra, 'tasks/prd-b/tasks.md', TASKS)
  for (const numero of [2, 3, 4]) escrever(outra, `tasks/prd-b/${String(numero)}_task.md`, documento(numero, `apps/api/b${String(numero)}.ts`))
  git(outra, 'add', '-A')
  git(outra, 'commit', '-q', '-m', 'Abre b')
  const checkouts = new Map<number, string>()
  for (const numero of linhas) {
    const checkout = join(base, `b${String(numero)}`)
    git(outra, 'worktree', 'add', '-q', '-b', branchDaLinha('spec/b', numero), checkout)
    checkouts.set(numero, checkout)
    expect((await abrir(outra, numero, checkout, { instalar: false })).codigo).toBe(0)
  }
  return { raiz: outra, checkouts }
}

/** O mapa de `docs/lgpd.md` de onde as duas branches partem. */
const MAPA = '# LGPD\n\n| Dado | Retenção |\n|---|---|\n| nome | 1 ano |\n'

/**
 * O pouso: a `develop` local no checkout dela (o térreo), a do GitHub em `origem.git`, os drivers de merge e o `gh` de
 * mentira, com a esteira da `develop` verde. A spec `exemplo` parte daqui, ainda sem commit de código dela.
 */
export async function andaresDoPouso(linhas: number[] = []) {
  const montado = await andaresComOrigem(linhas)
  const { base, spec, git, escrever } = montado
  const juncao = `node ${join(import.meta.dirname, 'git-hooks/juncao-de-documento.ts')} %O %A %B %L`
  git(spec, 'config', 'merge.documento.driver', juncao)
  git(spec, 'config', 'merge.diario.driver', `${juncao} diario`)
  escrever(spec, '.gitattributes', 'docs/lgpd.md merge=documento\n')
  escrever(spec, 'docs/lgpd.md', MAPA)
  escrever(spec, 'apps/web/comum.ts', 'export const comum = 1\n')
  git(spec, 'add', '-A')
  git(spec, 'commit', '-q', '-m', 'A base das duas (tarefa 1.0)')
  git(spec, 'branch', 'develop')
  const terreo = join(base, 'terreo')
  git(spec, 'worktree', 'add', '-q', terreo, 'develop')
  git(terreo, 'push', '-q', 'origin', 'develop')
  const gh = ghDeTeste(base)
  const ponta = (raiz: string) => git(raiz, 'rev-parse', 'HEAD')
  const branch = (raiz: string) => git(raiz, 'symbolic-ref', '--short', 'HEAD')
  /** Declara a execução da esteira no commit da ponta do checkout. */
  const esteira = (raiz: string, estado: 'verde' | 'vermelha' | 'rodando' = 'verde') => gh.rodou({ branch: branch(raiz), sha: ponta(raiz), estado })
  const commitar = (raiz: string, arquivos: Record<string, string>, assunto = 'Muda (tarefa 2.0)') => {
    for (const [arquivo, conteudo] of Object.entries(arquivos)) escrever(raiz, arquivo, conteudo)
    git(raiz, 'add', '-A')
    git(raiz, 'commit', '-q', '-m', assunto)
    return ponta(raiz)
  }
  /** Um commit na `develop`, enviado ao GitHub (`push: false` deixa só na local) e com a esteira pedida. */
  const naDevelop = (arquivos: Record<string, string>, { push = true, estado = 'verde' as 'verde' | 'vermelha' | 'rodando' | null } = {}) => {
    const sha = commitar(terreo, arquivos, 'Na develop (tarefa 9.0)')
    if (push) git(terreo, 'push', '-q', 'origin', 'develop')
    if (estado !== null) esteira(terreo, estado)
    return sha
  }
  /** O `validacao.md` com o veredito, citando o commit que o Validador viu. */
  const validada = (raiz: string, funcionalidade: string, veredito = 'APROVADA**') =>
    commitar(raiz, { [`tasks/prd-${funcionalidade}/validacao.md`]: `# Validação\n\n**Commit validado:** \`${ponta(raiz).slice(0, 8)}\`\n**Veredito: ${veredito}\n` }, `Valida ${funcionalidade}`)
  /** A spec pronta para pousar: código dela, validação aprovada e a esteira verde na ponta. */
  const pronta = (raiz: string, funcionalidade: string) => {
    commitar(raiz, { [`apps/web/${funcionalidade}.ts`]: `export const ${funcionalidade} = 1\n` })
    validada(raiz, funcionalidade)
    esteira(raiz)
  }
  /** O andar de uma correção avulsa, saído da `develop`, com o conserto e a esteira verde. */
  const avulsaPronta = (slug: string) => {
    const checkout = join(base, slug)
    git(spec, 'worktree', 'add', '-q', '-b', `correcao/${slug}`, checkout, 'develop')
    commitar(checkout, { [`apps/api/${slug}.ts`]: 'export const conserto = 1\n' }, `Conserta (correção ${slug})`)
    esteira(checkout)
    return checkout
  }
  /** O `maestri floor land` e o push da `develop`. */
  const pousar = (nome: string) => {
    git(terreo, 'merge', '-q', '--no-edit', nome)
    git(terreo, 'push', '-q', 'origin', 'develop')
    esteira(terreo)
  }
  esteira(terreo)
  return { ...montado, terreo, gh, ponta, esteira, commitar, naDevelop, validada, pronta, avulsaPronta, pousar }
}

/** O que o Implementador de `b` entrega na linha dela: o código, a lista marcada e o commit com a marca e as revisões. */
export function entregarDeB({ git, escrever }: Andares, checkout: string, numero: number) {
  const lista = join(checkout, 'tasks/prd-b/tasks.md')
  writeFileSync(lista, marcarTarefaFeita(readFileSync(lista, 'utf8'), numero))
  escrever(checkout, `apps/api/b${String(numero)}.ts`, 'b\n')
  git(checkout, 'add', '-A')
  git(checkout, 'commit', '-q', '-m', `Entrega (tarefa ${String(numero)}.0)\n\nRevisões: revisor-geral APROVADO (1ª rodada)`)
}

/** O andar de uma correção avulsa, na branch dela. Devolve o checkout. */
export function andarDeCorrecao({ base, spec, git }: Andares, slug: string) {
  const checkout = join(base, slug)
  git(spec, 'worktree', 'add', '-q', '-b', `correcao/${slug}`, checkout)
  return checkout
}

export interface Saida {
  codigo: number | null
  texto: string
}

/**
 * O comando como o Orquestrador o roda: `node tools/processo/linhas.ts …` no andar da spec, em outro processo. Com `CI=true`
 * o encontro não entra na fila de carga (a de verdade é a que o portão que roda este teste segura); o caso da fila liga
 * `CI=false` e põe uma trava própria em `EDUCA_FILA_DE_CARGA`.
 */
export function rodar(raiz: string, argumentos: string[], ambiente: Record<string, string | undefined> = {}, programa = CLI_DAS_LINHAS) {
  const filho = spawn(process.execPath, [programa, ...argumentos], { cwd: raiz, env: { ...process.env, CI: 'true', EDUCA_ENCONTRO_SOB_A_TRAVA: 'true', ...ambiente }, stdio: ['ignore', 'pipe', 'pipe'] })
  filhos.push(filho)
  let texto = ''
  const estado: { saida: Saida | null } = { saida: null }
  for (const fluxo of [filho.stdout, filho.stderr]) fluxo.on('data', (pedaco: Buffer) => (texto += pedaco.toString()))
  const terminou = new Promise<Saida>((resolver) =>
    filho.once('close', (codigo) => {
      estado.saida = { codigo, texto }
      resolver(estado.saida)
    }),
  )
  return { terminou, jaSaiu: () => estado.saida !== null, sinal: (sinal: NodeJS.Signals) => filho.kill(sinal) }
}

export const dormir = (ms: number) => new Promise<void>((resolver) => setTimeout(resolver, ms))

export async function aguardar(condicao: () => boolean, oQue: string): Promise<void> {
  const limite = Date.now() + 20_000
  while (!condicao()) {
    if (Date.now() > limite) throw new Error(`não veio a tempo: ${oQue}`)
    await dormir(20)
  }
}

export const aguardarArquivo = (caminho: string) => aguardar(() => existsSync(caminho), `o arquivo-sinal ${caminho}`)

/**
 * Um comando que avisa que chegou, conta a vez num arquivo fora do checkout e espera o arquivo-sinal, sem dormir um
 * tempo fixo, e desiste sozinho em 30 s: o `sh` que sobra de um caso que falhou não fica girando para sempre.
 * `depois` é o que ele faz ao ser solto: `exit 1` é o `npm ci` que falha.
 */
export function preso(pasta: string, nome: string, depois = 'true') {
  const [chegou, sinal, contador] = ['chegou', 'sinal', 'vezes'].map((sufixo) => join(pasta, `${nome}.${sufixo}`)) as [string, string, string]
  return {
    chegou,
    contador,
    soltar: () => writeFileSync(sinal, ''),
    comando: `echo x >> '${contador}'; : > '${chegou}'; n=0; while [ ! -e '${sinal}' ] && [ $n -lt 1500 ]; do sleep 0.02; n=$((n+1)); done; ${depois}`,
    vezes: () => (existsSync(contador) ? readFileSync(contador, 'utf8').split('\n').filter((linha) => linha !== '').length : 0),
  }
}

/** O encontro da linha `numero`, parado sob a trava pelo comando injetado, até `soltar()`. */
export async function encontroPreso(base: string, spec: string, numero: number) {
  const parada = preso(base, `encontro${String(numero)}`)
  const execucao = rodar(spec, ['encontro', String(numero)], { EDUCA_ENCONTRO_SOB_A_TRAVA: parada.comando })
  await aguardarArquivo(parada.chegou)
  return { ...execucao, soltar: parada.soltar }
}

/** Quantos processos esperam o `flock` deste arquivo, pelo `/proc/locks` (o `->` é quem está na fila). */
export function naFila(caminho: string): number {
  const inode = String(statSync(caminho).ino)
  return readFileSync('/proc/locks', 'utf8')
    .split('\n')
    .filter((linha) => linha.includes('->') && linha.includes(`:${inode} `)).length
}

/**
 * A trava da máquina na mão do teste, para forçar a ordem de uma corrida (`cenarios.md`, parte C): quem chega fica na
 * fila, `entrou` espera vê-lo lá (ou já terminado), e só então se lança o seguinte.
 */
export async function travaDaMaquinaNaMao(raiz: string) {
  const caminho = caminhoDaTravaDaMaquina(raiz)
  mkdirSync(dirname(caminho), { recursive: true })
  const filho = spawn('flock', [caminho, 'sh', '-c', 'echo travado; cat >/dev/null'], { stdio: ['pipe', 'pipe', 'ignore'] })
  filhos.push(filho)
  const acabou = new Promise<void>((resolver) => filho.once('close', () => resolver()))
  await new Promise<void>((resolver) => filho.stdout.once('data', () => resolver()))
  let esperando = 0
  return {
    async entrou(comando: ReturnType<typeof rodar>) {
      const depois = esperando + 1
      await aguardar(() => comando.jaSaiu() || naFila(caminho) >= depois, `o comando na fila da máquina (${String(depois)}º)`)
      esperando = depois
    },
    async soltar() {
      filho.stdin.end()
      await acabou
    },
  }
}
