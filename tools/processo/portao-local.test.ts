import { execFileSync, spawn, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterAll, describe, expect, it, vi } from 'vitest'
import { ARGUMENTOS_COMPOSE, servicosDeJob } from '../ci/compose.ts'
import { GUARDAS_DA_ESTEIRA } from '../ci/etapas-de-guarda.ts'
import { etapasDoE2e, tetoDoE2e } from '../ci/prazo-do-e2e.ts'
import { divergenciasSemCenarios, motivoDaDivergenciaSemCenarios } from './divergencias.ts'
import { oQueAMigrationMexe, testesDasMigrations, testesQueAMigrationPuxa, type MigrationLida, type TesteLido } from './migrations-puxam-testes.ts'
import { SUITES_DO_PORTAO_COMPLETO, SUITES_DO_PORTAO_DA_TAREFA, type AlvosDoPortao } from './revisoes.ts'
import { mutacaoDeIntegracao, mutacaoNoAmbiente, passosDaSuite, sequenciaDoPortao, SUITES_DE_GUARDA, suitesDoPortao, type EntradaDaSequencia } from './sequencia-do-portao.ts'

// A sequência de comandos do portão local (RF7, RF8, 8.0). O `portao-local.ts` executa ao ser importado e não se testa
// por aqui: tudo o que se decide sobre a ordem dos comandos mora em `sequencia-do-portao.ts`, que é pura.

const SEM_ALVOS: AlvosDoPortao = { integracao: [], e2e: [], infra: [], processo: [] }
const DOCKER = ['docker', ...ARGUMENTOS_COMPOSE]

function entrada(alvos: Partial<AlvosDoPortao>, servicos: readonly string[] = servicosDeJob(), mutacoesDeIntegracao = false): EntradaDaSequencia {
  return { alvos: { ...SEM_ALVOS, ...alvos }, docker: DOCKER, servicosDeJob: servicos, mutacoesDeIntegracao }
}

const comandosDoAlvo = (alvos: Partial<AlvosDoPortao>): string[] => passosDaSuite('alvo', entrada(alvos)).map((passo) => passo.comando)
const indiceDe = (comandos: string[], trecho: string): number => comandos.findIndex((comando) => comando.includes(trecho))

describe('os serviços que consomem job, lidos do compose', () => {
  it('são os despachantes e os workers do compose de teste, e nenhum outro', () => {
    // O `infra/compose.yml` real: réplica que o compose ganhar entra sozinha, e é o que a lista fixa deixaria de fazer.
    expect(servicosDeJob()).toEqual(['despachante-1', 'despachante-2', 'worker-interativo-1', 'worker-interativo-2', 'worker-lote-1', 'worker-lote-2', 'worker-pdf', 'worker-ia-1', 'worker-ia-2'])
  })

  it('o nome tem de começar por despachante ou worker, seguido de hífen ou do fim', () => {
    const compose = [
      'services:',
      '  despachante-1: { image: a }',
      '  despachante: { image: a }',
      '  worker-lote-3: { image: a }',
      '  worker: { image: a }',
      '  api-1: { image: a }',
      '  meu-worker: { image: a }',
      '  workers: { image: a }',
      '  despachante2: { image: a }',
    ].join('\n')
    expect(servicosDeJob(compose)).toEqual(['despachante-1', 'despachante', 'worker-lote-3', 'worker'])
  })
})

describe('RF7: o portão derruba os workers antes da integração', () => {
  it('com integração nos alvos, o `stop` dos despachantes e workers vem antes do vitest da integração', () => {
    const comandos = comandosDoAlvo({ integracao: ['apps/api/test/a.int.test.ts'] })
    const derrubar = indiceDe(comandos, ' stop ')
    expect(derrubar).toBeGreaterThanOrEqual(0)
    expect(indiceDe(comandos, '--project integracao')).toBeGreaterThan(derrubar)
    // O comando inteiro, do compose de teste deste checkout, e só os serviços de job: `stop` pelo projeto inteiro levaria o banco.
    expect(comandos[derrubar]).toBe(`${DOCKER.join(' ')} stop despachante-1 despachante-2 worker-interativo-1 worker-interativo-2 worker-lote-1 worker-lote-2 worker-pdf worker-ia-1 worker-ia-2`)
    expect(comandos).toHaveLength(2)
  })

  it('sem integração nos alvos, nada é derrubado, qualquer que seja o resto', () => {
    expect(comandosDoAlvo({})).toEqual([])
    const semIntegracao = comandosDoAlvo({ e2e: ['e2e/a.spec.ts'], infra: ['infra/test/a.int.test.ts'] })
    expect(semIntegracao).toHaveLength(2)
    expect(semIntegracao.filter((comando) => comando.includes('docker') || comando.includes(' stop '))).toEqual([])
  })

  it('depois da integração vêm o e2e e o infra, sem outro `stop` entre eles', () => {
    const comandos = comandosDoAlvo({ integracao: ['apps/api/test/a.int.test.ts'], e2e: ['e2e/a.spec.ts'], infra: ['infra/test/a.int.test.ts'] })
    expect(comandos).toHaveLength(4)
    expect(comandos[0]).toContain(' stop ')
    expect(comandos[1]).toContain('--project integracao')
    expect(comandos[2]).toBe('node tools/ci/e2e.ts --manter-ambiente e2e/a.spec.ts')
    expect(comandos[3]).toContain('--project infra')
    expect(comandos.filter((comando) => comando.includes(' stop '))).toHaveLength(1)
    expect(indiceDe(comandos, 'tools/ci/e2e.ts')).toBeGreaterThan(indiceDe(comandos, '--project integracao'))
  })

  it('o e2e sobe os workers de novo: o `up` dele é do ambiente inteiro, sem lista de serviços', () => {
    // O passo do e2e não repete o `up` dos workers: o `tools/ci/e2e.ts` sobe o ambiente completo, com `--build`. Se esse
    // `up` passasse a nomear serviços, os workers derrubados antes da integração ficariam parados no e2e.
    const subida = etapasDoE2e(['e2e/a.spec.ts'], tetoDoE2e(), false).find((etapa) => etapa.argumentos.includes('up'))
    expect(subida?.argumentos).toEqual([...ARGUMENTOS_COMPOSE, 'up', '--detach', '--build', '--wait'])
  })

  it('compose sem despachante nem worker é erro, e não um `stop` do projeto inteiro', () => {
    expect(() => passosDaSuite('alvo', entrada({ integracao: ['apps/api/test/a.int.test.ts'] }, []))).toThrow(/nenhum despachante nem worker/)
    // Sem integração nos alvos a lista não é lida, e vazia não reprova.
    expect(passosDaSuite('alvo', entrada({ e2e: ['e2e/a.spec.ts'] }, []))).toHaveLength(1)
  })
})

describe('RF7: o portão derruba os workers também antes das mutações de integração', () => {
  const ALVOS = { integracao: ['apps/api/test/a.int.test.ts'], e2e: ['e2e/a.spec.ts'], infra: ['infra/test/a.int.test.ts'] }
  const STOP = `${DOCKER.join(' ')} stop ${servicosDeJob().join(' ')}`
  const comandosDaTarefa = (mutacoesDeIntegracao: boolean, alvos: Partial<AlvosDoPortao> = ALVOS) =>
    sequenciaDoPortao(SUITES_DO_PORTAO_DA_TAREFA, entrada(alvos, servicosDeJob(), mutacoesDeIntegracao)).map((passo) => passo.comando)

  it('com mutação de integração, um `stop` vem depois do e2e e do infra, como último passo, antes de qualquer mutação', () => {
    const comandos = comandosDaTarefa(true)
    expect(comandos.filter((comando) => comando === STOP)).toHaveLength(2)
    expect(comandos.lastIndexOf(STOP)).toBe(comandos.length - 1)
    expect(comandos.lastIndexOf(STOP)).toBeGreaterThan(indiceDe(comandos, 'tools/ci/e2e.ts'))
    expect(comandos.lastIndexOf(STOP)).toBeGreaterThan(indiceDe(comandos, '--project infra'))
  })

  it('o e2e é o que deixa os workers de pé, e por isso o `stop` das mutações vale mesmo sem integração nos alvos', () => {
    // Sem integração nos alvos não há o `stop` do alvo; o das mutações é o único.
    const comandos = comandosDaTarefa(true, { e2e: ['e2e/a.spec.ts'] })
    expect(comandos.filter((comando) => comando === STOP)).toEqual([STOP])
    expect(comandos.indexOf(STOP)).toBeGreaterThan(indiceDe(comandos, 'tools/ci/e2e.ts'))
  })

  it('sem mutação de integração, só o `stop` do alvo', () => {
    expect(comandosDaTarefa(false).filter((comando) => comando === STOP)).toHaveLength(1)
    expect(comandosDaTarefa(false, {}).filter((comando) => comando.includes(' stop '))).toEqual([])
  })

  it('o `stop` das mutações tem a suíte `mutacoes` e não limpa o banco', () => {
    const passos = sequenciaDoPortao(SUITES_DO_PORTAO_DA_TAREFA, entrada({}, servicosDeJob(), true))
    expect(passos.at(-1)).toEqual({ suite: 'mutacoes', comando: STOP, bancoNovo: false })
  })

  it('compose sem despachante nem worker é erro também para as mutações', () => {
    expect(() => sequenciaDoPortao(SUITES_DO_PORTAO_DA_TAREFA, entrada({}, [], true))).toThrow(/nenhum despachante nem worker/)
    expect(sequenciaDoPortao(SUITES_DO_PORTAO_DA_TAREFA, entrada({}, [], false))).not.toHaveLength(0)
  })

  it('só o teste de integração conta: unidade, e2e e infra não pedem o `stop`', () => {
    expect(mutacaoDeIntegracao([{ teste: 'apps/api/test/a.int.test.ts' }])).toBe(true)
    expect(mutacaoDeIntegracao([{ teste: 'tools/x.test.ts' }, { teste: 'e2e/a.spec.ts' }, { teste: 'infra/test/a.int.test.ts' }])).toBe(false)
    expect(mutacaoDeIntegracao([{ teste: 'tools/x.test.ts' }, { teste: 'packages/core/test/a.int.test.ts' }])).toBe(true)
    expect(mutacaoDeIntegracao([])).toBe(false)
  })
})

describe('as mutações que pedem a trava do ambiente de teste', () => {
  it('integração, infra e e2e rodam no compose de teste; unidade e processo não', () => {
    expect(mutacaoNoAmbiente([{ teste: 'apps/api/test/a.int.test.ts' }])).toBe(true)
    expect(mutacaoNoAmbiente([{ teste: 'tools/x.test.ts' }, { teste: 'infra/test/a.int.test.ts' }])).toBe(true)
    expect(mutacaoNoAmbiente([{ teste: 'tools/x.test.ts' }, { teste: 'e2e/a.spec.ts' }])).toBe(true)
    expect(mutacaoNoAmbiente([{ teste: 'tools/x.test.ts' }, { teste: 'tools/processo/a.int.test.ts' }])).toBe(false)
    expect(mutacaoNoAmbiente([])).toBe(false)
  })
})

// O `portao-local.ts` executa ao ser importado: a trava das mutações se prova rodando-o inteiro, num repositório de teste, com `npm`, `npx` e
// `docker` falsos no `PATH`. O `flock` é o de verdade, num arquivo do teste.
describe('o portão local segura a trava do ambiente nas mutações de integração', { timeout: 120_000 }, () => {
  const script = join(dirname(fileURLToPath(import.meta.url)), 'portao-local.ts')
  const raizes: string[] = []
  const encerrar: Array<() => void> = []
  afterAll(() => {
    for (const fim of encerrar.splice(0).reverse()) fim()
    for (const raiz of raizes) rmSync(raiz, { recursive: true, force: true })
  })

  /** O `npx` falso faz o papel do Vitest: anota se a trava está presa e por quem, e cai quando a cláusula foi tirada. */
  const NPX_FALSO = `#!/bin/sh
for argumento in "$@"; do case "$argumento" in --outputFile=*) relatorio=\${argumento#--outputFile=} ;; esac; done
trava=livre
flock -n "$EDUCA_TRAVA_DO_AMBIENTE" true || trava=presa
echo "$4 $trava \${EDUCA_DONO_DA_TRAVA_DO_AMBIENTE:-sem-dono}" >> "$DIARIO"
if grep -q 'vale = false' tools/alvo.ts; then echo '{"numFailedTests":1}' > "$relatorio"; exit 1; fi
echo '{"numFailedTests":0}' > "$relatorio"
`

  function repositorio(teste: string): { raiz: string; rodar: () => { saida: () => string; acabou: () => boolean; terminou: Promise<number | null> }; diario: () => string[]; trava: string } {
    const raiz = mkdtempSync(join(tmpdir(), 'portao-trava-'))
    raizes.push(raiz)
    const escrever = (arquivo: string, texto: string, modo = 0o644) => {
      mkdirSync(dirname(join(raiz, arquivo)), { recursive: true })
      writeFileSync(join(raiz, arquivo), texto, { mode: modo })
    }
    escrever('tools/alvo.ts', 'export const vale = true\n')
    escrever(teste, '')
    escrever(
      'tasks/prd-x/3_task.md',
      `# Tarefa\n\n**Subagentes obrigatórios:** \`test-engineer\`\n\n## Mutações\n\n\`\`\`mutacao\narquivo: tools/alvo.ts\nteste: ${teste}\n- export const vale = true\n+ export const vale = false\n\`\`\`\n`,
    )
    // A unidade dos alvos pede o relatório da duração dos casos, e sem ele o portão fica vermelho: aqui, nenhum caso.
    escrever('falsos/npm', '#!/bin/sh\nif [ -n "$EDUCA_RELATORIO_DOS_CASOS" ]; then echo \'{"casos":[]}\' > "$EDUCA_RELATORIO_DOS_CASOS"; fi\n', 0o755)
    escrever('falsos/docker', '#!/bin/sh\n', 0o755)
    escrever('falsos/npx', NPX_FALSO, 0o755)
    escrever('.gitignore', '.processo/\ndiario.txt\n*.lock\n')
    const git = (...argumentos: string[]) => execFileSync('git', argumentos, { cwd: raiz, stdio: 'pipe' })
    git('init', '-q')
    git('add', '-A')
    git('-c', 'user.email=t@exemplo.com', '-c', 'user.name=Teste', '-c', 'core.hooksPath=/dev/null', 'commit', '-q', '-m', 'base')

    const trava = join(raiz, 'ambiente.lock')
    const arquivoDoDiario = join(raiz, 'diario.txt')
    const rodar = () => {
      const { EDUCA_DONO_DA_TRAVA_DO_AMBIENTE: _herdado, ...herdado } = process.env
      const filho = spawn(process.execPath, [...process.execArgv, script, '--tarefa', 'tasks/prd-x/3_task.md'], {
        cwd: raiz,
        stdio: ['ignore', 'pipe', 'pipe'],
        detached: true,
        env: {
          ...herdado,
          PATH: `${join(raiz, 'falsos')}:${process.env['PATH'] ?? ''}`,
          CLAUDE_PROJECT_DIR: raiz,
          EDUCA_FILA_DE_CARGA: join(raiz, 'fila.lock'),
          EDUCA_TRAVA_DO_AMBIENTE: trava,
          DIARIO: arquivoDoDiario,
        },
      })
      let texto = ''
      filho.stdout.on('data', (pedaco: Buffer) => (texto += pedaco.toString()))
      filho.stderr.on('data', (pedaco: Buffer) => (texto += pedaco.toString()))
      encerrar.push(() => {
        try {
          process.kill(-(filho.pid ?? 0), 'SIGKILL')
        } catch {
          // já tinha terminado
        }
      })
      let fechou = false
      const terminou = new Promise<number | null>((resolver) =>
        filho.on('close', (codigo) => {
          fechou = true
          resolver(codigo)
        }),
      )
      return { saida: () => texto, acabou: () => fechou, terminou }
    }
    const diario = () => (existsSync(arquivoDoDiario) ? readFileSync(arquivoDoDiario, 'utf8').split('\n').filter(Boolean) : [])
    return { raiz, rodar, diario, trava }
  }

  const ESPERANDO = 'outra corrida, da integração ou do e2e, está usando este ambiente'
  /** Até o portão acabar ou dizer que espera, o que vier antes: sem a cláusula, o caso cai na asserção, e não no prazo. */
  async function ateEsperarOuAcabar(portao: { saida: () => string; acabou: () => boolean }): Promise<void> {
    await vi.waitFor(() => expect(portao.saida().includes(ESPERANDO) || portao.acabou()).toBe(true), { timeout: 40_000, interval: 100 })
  }

  /** Alguém segura a trava, como a corrida de um revisor no mesmo ambiente. */
  async function outraCorrida(trava: string): Promise<() => void> {
    const dono = spawn('flock', [trava, 'sleep', '90'], { detached: true, stdio: 'ignore' })
    const soltar = () => {
      try {
        process.kill(-(dono.pid ?? 0), 'SIGKILL')
      } catch {
        // já tinha saído
      }
    }
    encerrar.push(soltar)
    await vi.waitFor(() => expect(spawnSync('flock', ['-n', trava, 'true']).status).toBe(1))
    return soltar
  }

  it('espera a outra corrida antes da primeira mutação, e as duas corridas dele rodam com a trava que é dele', async () => {
    const { rodar, diario, trava } = repositorio('apps/api/test/alvo.int.test.ts')
    const soltar = await outraCorrida(trava)
    const portao = rodar()
    await ateEsperarOuAcabar(portao)
    expect(portao.saida()).toContain(ESPERANDO)
    expect(diario()).toEqual([])

    soltar()
    expect(await portao.terminou).toBe(0)
    // A limpa e a mutada, as duas presas pelo dono que o portão criou.
    const corridas = diario()
    expect(corridas).toHaveLength(2)
    for (const linha of corridas) expect(linha).toMatch(/^integracao presa \d+$/)
    expect(new Set(corridas).size).toBe(1)
  })

  it('a mutação de unidade não espera por ambiente nenhum', async () => {
    const { rodar, diario, trava } = repositorio('tools/alvo.test.ts')
    await outraCorrida(trava)
    const portao = rodar()
    await ateEsperarOuAcabar(portao)
    expect(portao.saida()).not.toContain(ESPERANDO)
    expect(await portao.terminou).toBe(0)
    expect(diario()).toEqual(['unidade presa sem-dono', 'unidade presa sem-dono'])
  })
})

// X9, RF14: a régua da duração dos casos só vale se o portão a chamar nas duas suítes e o vermelho dela não deixar carimbo.
describe('o portão da tarefa mede a duração dos casos na unidade e na integração', { timeout: 60_000 }, () => {
  const script = join(dirname(fileURLToPath(import.meta.url)), 'portao-local.ts')
  const modulos = join(dirname(fileURLToPath(import.meta.url)), '../../node_modules')
  const raizes: string[] = []
  afterAll(() => {
    for (const raiz of raizes) rmSync(raiz, { recursive: true, force: true })
  })

  const UNIDADE = 'tools/lento.test.ts'
  const INTEGRACAO = 'apps/api/test/lento.int.test.ts'
  const relatorio = (arquivo: string, projeto: string, duracaoMs: number, prazoMs: number) =>
    JSON.stringify({ casos: [{ arquivo, linha: 1, titulo: 'lento', projeto, duracaoMs, prazoMs }] })
  const unidade = (duracaoMs: number) => relatorio(UNIDADE, 'unidade', duracaoMs, 5_000)
  const integracao = (duracaoMs: number) => relatorio(INTEGRACAO, 'integracao', duracaoMs, 60_000)

  /** O `npm` faz o papel da suíte de unidade, e o `npx`, o da integração e o da corrida sozinho: cada um copia o relatório que o teste deixou, se deixou. */
  const copiar = (nome: string) => `if [ -n "$EDUCA_RELATORIO_DOS_CASOS" ] && [ -f "relatorios/${nome}" ]; then cp "relatorios/${nome}" "$EDUCA_RELATORIO_DOS_CASOS"; fi`
  const NPM = `#!/bin/sh
echo "npm $* banco=\${EDUCA_BANCO_NOVO:-0}" >> diario.txt
${copiar('unidade')}
[ "$2" != test:unidade ] || [ ! -f relatorios/suite-cai ]
`
  const NPX = `#!/bin/sh
echo "npx $* banco=\${EDUCA_BANCO_NOVO:-0}" >> diario.txt
case "$5" in
  *:*) ${copiar('$4-sozinho')}; [ ! -f relatorios/sozinho-cai ] ;;
  *) ${copiar('$4')} ;;
esac
`

  /** O portão da tarefa inteiro sobre um teste de unidade e um de integração novos na árvore. `antes` é o que já estava em `.processo/`. */
  function rodar(relatorios: Record<string, string>, antes: Record<string, string> = {}) {
    const raiz = mkdtempSync(join(tmpdir(), 'portao-duracao-'))
    raizes.push(raiz)
    const escrever = (arquivo: string, texto: string, modo = 0o644) => {
      mkdirSync(dirname(join(raiz, arquivo)), { recursive: true })
      writeFileSync(join(raiz, arquivo), texto, { mode: modo })
    }
    escrever('tasks/prd-x/3_task.md', '# Tarefa\n\n**Subagentes obrigatórios:** `test-engineer`\n')
    escrever('falsos/npm', NPM, 0o755)
    escrever('falsos/npx', NPX, 0o755)
    escrever('falsos/docker', '#!/bin/sh\necho "docker $*" >> diario.txt\n', 0o755)
    escrever('.gitignore', '.processo/\nrelatorios/\ndiario.txt\nfila.lock\nnode_modules\n')
    symlinkSync(modulos, join(raiz, 'node_modules'))
    const git = (...argumentos: string[]) => execFileSync('git', argumentos, { cwd: raiz, stdio: 'pipe' })
    git('init', '-q')
    git('add', '-A')
    git('-c', 'user.email=t@exemplo.com', '-c', 'user.name=Teste', '-c', 'core.hooksPath=/dev/null', 'commit', '-q', '-m', 'base')
    escrever(UNIDADE, "it('lento', () => {})\n")
    escrever(INTEGRACAO, "it('lento', () => {})\n")
    for (const [nome, texto] of Object.entries(relatorios)) escrever(`relatorios/${nome}`, texto)
    for (const [arquivo, texto] of Object.entries(antes)) escrever(arquivo, texto)
    const saida = spawnSync(process.execPath, [...process.execArgv, script, '--tarefa', 'tasks/prd-x/3_task.md'], {
      cwd: raiz,
      encoding: 'utf8',
      timeout: 45_000,
      env: { ...process.env, PATH: `${join(raiz, 'falsos')}:${process.env['PATH'] ?? ''}`, CLAUDE_PROJECT_DIR: raiz, EDUCA_FILA_DE_CARGA: join(raiz, 'fila.lock') },
    })
    const diario = readFileSync(join(raiz, 'diario.txt'), 'utf8').split('\n').filter(Boolean)
    return { saida: saida.stdout, status: saida.status, diario, carimbado: existsSync(join(raiz, '.processo/portao.json')) }
  }

  it('com os casos dentro do limite nas duas suítes, o portão passa e carimba, sem rodar nada de novo', () => {
    const { status, carimbado, diario } = rodar({ unidade: unidade(100), integracao: integracao(100) })
    expect(status).toBe(0)
    expect(carimbado).toBe(true)
    expect(diario.filter((linha) => linha.includes('.test.ts:'))).toEqual([])
  })

  it('o caso lento da unidade roda de novo sozinho, reprova com o nome e o tempo, e não grava carimbo', () => {
    const { saida, status, carimbado, diario } = rodar({ unidade: unidade(4_000), 'unidade-sozinho': unidade(3_000), integracao: integracao(100) })
    expect(saida).toContain('✗ portão local vermelho na duração dos casos: 1 caso(s) de unidade')
    expect(saida).toContain(`${UNIDADE}:1 (unidade) levou 4,0 s na suíte e 3,0 s sozinho (limite 2,5 s) — lento`)
    expect(diario).toContain(`npx vitest run --project unidade ${UNIDADE}:1 banco=0`)
    // Reprovou na unidade: a integração dos alvos nem começa.
    expect(diario.filter((linha) => linha.includes('--project integracao'))).toEqual([])
    expect(carimbado).toBe(false)
    expect(status).toBe(1)
  })

  it('o caso lento da integração roda de novo sozinho, sem limpar o banco e com os workers parados, reprova e não grava carimbo', () => {
    const { saida, status, carimbado, diario } = rodar({ unidade: unidade(100), integracao: integracao(40_000), 'integracao-sozinho': integracao(35_000) })
    expect(saida).toContain(`${INTEGRACAO}:1 (integracao) levou 40,0 s na suíte e 35,0 s sozinho (limite 30,0 s) — lento`)
    expect(saida).toContain('✗ portão local vermelho na duração dos casos')
    const daIntegracao = diario.filter((linha) => linha.includes('--project integracao') || linha.startsWith('docker '))
    expect(daIntegracao).toEqual([
      expect.stringMatching(/^docker .* stop /),
      `npx vitest run --project integracao ${INTEGRACAO} banco=1`,
      `npx vitest run --project integracao ${INTEGRACAO}:1 banco=0`,
    ])
    expect(carimbado).toBe(false)
    expect(status).toBe(1)
  })

  it('a suíte que cai continua vermelha pela suíte, mesmo com os casos medidos dentro do limite', () => {
    const { saida, carimbado } = rodar({ unidade: unidade(100), 'suite-cai': '', integracao: integracao(100) })
    expect(saida).toContain('✗ portão local vermelho em unidade.')
    expect(carimbado).toBe(false)
  })

  it('o relatório que sobrou de uma corrida anterior não mede nada: nem o da suíte, nem o do caso sozinho', () => {
    const daSuite = rodar({ integracao: integracao(100) }, { '.processo/casos-duracao.json': unidade(100) })
    expect(daSuite.saida).toContain('o relatório de duração dos casos de unidade não existe ou não se lê')
    expect(daSuite.carimbado).toBe(false)
    const doSozinho = rodar({ unidade: unidade(4_000), integracao: integracao(100) }, { '.processo/casos-duracao-sozinho.json': unidade(100) })
    expect(doSozinho.saida).toContain('não passou ou não se mediu sozinho')
    expect(doSozinho.carimbado).toBe(false)
  })

  it('a corrida do caso sozinho que cai reprova, mesmo tendo medido o caso como rápido', () => {
    const { saida, carimbado } = rodar({ unidade: unidade(4_000), 'unidade-sozinho': unidade(100), 'sozinho-cai': '', integracao: integracao(100) })
    expect(saida).toContain('não passou ou não se mediu sozinho')
    expect(carimbado).toBe(false)
  })
})

describe('o banco limpo é só da primeira suíte que sobe o compose', () => {
  const bancoNovoDe = (suite: string, alvos: Partial<AlvosDoPortao> = {}): boolean[] => passosDaSuite(suite, entrada(alvos)).map((passo) => passo.bancoNovo)

  it('o `npm run test` e a integração dos alvos começam do banco limpo; o stop, o e2e e o infra não', () => {
    expect(bancoNovoDe('test')).toEqual([true])
    // Na ordem dos comandos: stop, integração, e2e, infra.
    expect(bancoNovoDe('alvo', { integracao: ['a.int.test.ts'], e2e: ['e2e/a.spec.ts'], infra: ['infra/a.int.test.ts'] })).toEqual([false, true, false, false])
  })

  it.each(['typecheck', 'lint', 'unidade', 'e2e', 'infra', 'segredo', 'dependencias'])('a suíte %s não limpa o banco', (suite) => {
    expect(bancoNovoDe(suite)).toEqual([false])
  })
})

describe('RF14: o teste do git hook roda sem o compose', () => {
  const comandos = (alvos: Partial<AlvosDoPortao>): string[] => passosDaSuite('alvo', entrada(alvos)).map((passo) => passo.comando)

  it('vai no projeto `processo`, sem `stop` nem banco limpo, mesmo com os outros alvos no portão', () => {
    const sozinho = passosDaSuite('alvo', entrada({ processo: ['tools/processo/hook-git.int.test.ts'] }))
    expect(sozinho.map((passo) => passo.comando)).toEqual(['npx vitest run --project processo tools/processo/hook-git.int.test.ts'])
    expect(sozinho.map((passo) => passo.bancoNovo)).toEqual([false])
    const junto = comandos({ integracao: ['apps/api/test/a.int.test.ts'], e2e: ['e2e/a.spec.ts'], infra: ['infra/a.int.test.ts'], processo: ['tools/processo/hook-git.int.test.ts'] })
    expect(junto.filter((comando) => comando.includes(' stop '))).toHaveLength(1)
    expect(junto.at(-1)).toBe('npx vitest run --project processo tools/processo/hook-git.int.test.ts')
  })

  it('sem alvo do processo, o projeto não é chamado', () => {
    expect(comandos({ integracao: ['apps/api/test/a.int.test.ts'] }).some((comando) => comando.includes('--project processo'))).toBe(false)
  })
})

describe('RF8: o portão chama as guardas da lista que o ci:verificar lê', () => {
  it('cada guarda roda o seu script, e a suíte de guarda tem o nome que o carimbo guarda', () => {
    expect(SUITES_DE_GUARDA).toEqual(GUARDAS_DA_ESTEIRA.map((guarda) => guarda.suite))
    for (const guarda of GUARDAS_DA_ESTEIRA) {
      expect(passosDaSuite(guarda.suite, entrada({})).map((passo) => passo.comando)).toEqual([`npm run ${guarda.script}`])
    }
  })

  it('as suítes de guarda estão, na mesma ordem, no portão da tarefa e no completo, entre o lint e os testes', () => {
    for (const suites of [SUITES_DO_PORTAO_DA_TAREFA, SUITES_DO_PORTAO_COMPLETO]) {
      const inicio = suites.indexOf('lint') + 1
      expect(suites.slice(inicio, inicio + SUITES_DE_GUARDA.length)).toEqual(SUITES_DE_GUARDA)
    }
  })

  it('a sequência do portão completo e a da tarefa levam os comandos das guardas, na ordem das suítes', () => {
    const guardas = GUARDAS_DA_ESTEIRA.map((guarda) => `npm run ${guarda.script}`)
    for (const suites of [SUITES_DO_PORTAO_COMPLETO, SUITES_DO_PORTAO_DA_TAREFA]) {
      const comandos = sequenciaDoPortao(suites, entrada({})).map((passo) => passo.comando)
      expect(comandos.filter((comando) => guardas.includes(comando))).toEqual(guardas)
      expect(comandos.indexOf('npm run lint')).toBeLessThan(comandos.indexOf(guardas[0] ?? ''))
    }
  })
})

describe('as suítes do portão', () => {
  it('o portão da tarefa roda as suítes que o carimbo e o hook leem', () => {
    expect(suitesDoPortao({ daTarefa: true, e2e: true, infra: true })).toEqual([...SUITES_DO_PORTAO_DA_TAREFA])
  })

  it('o portão completo é o da esteira, e só leva o e2e e o infra se pedidos', () => {
    expect(suitesDoPortao({ daTarefa: false, e2e: false, infra: false })).toEqual(['typecheck', 'lint', ...SUITES_DE_GUARDA, 'test'])
    expect(suitesDoPortao({ daTarefa: false, e2e: true, infra: false })).toEqual(['typecheck', 'lint', ...SUITES_DE_GUARDA, 'test', 'e2e'])
    expect(suitesDoPortao({ daTarefa: false, e2e: false, infra: true })).toEqual(['typecheck', 'lint', ...SUITES_DE_GUARDA, 'test', 'infra'])
    expect(suitesDoPortao({ daTarefa: false, e2e: true, infra: true })).toEqual([...SUITES_DO_PORTAO_COMPLETO])
  })

  it.each([
    ['typecheck', 'npm run typecheck'],
    ['lint', 'npm run lint'],
    ['test', 'npm run test'],
    ['unidade', 'npm run test:unidade'],
    ['e2e', 'npm run test:e2e'],
    ['infra', 'npm run test:infra'],
  ])('a suíte %s roda `%s`', (suite, comando) => {
    expect(passosDaSuite(suite, entrada({})).map((passo) => passo.comando)).toEqual([comando])
  })
})

// M3 da retro da F6b: a divergência que não chega ao `cenarios.md` reprovou o `revisor-geral` quatro vezes (5.0 da F6; 7.0, 16.0 e 19.0 da F6b).
// Com `cenarios.md` na pasta da spec, o portão fica vermelho, com a linha, se a coluna "Onde está na spec" não o cita nem diz que ele não descreve.
describe('a divergência cita o cenarios.md da spec (M3 da retro da F6b)', () => {
  const CABECALHO = '| Divergência | Motivo | Onde está na spec |\n|---|---|---|\n'
  const documento = (...linhas: string[]) => `# Tarefa\n\n## Divergências resolvidas nesta tarefa\n\n${CABECALHO}${linhas.join('\n')}\n\n## Mutações\n\n| a | b | c |\n`

  it('a linha que cita o cenarios.md, com ou sem linha, caminho ou a frase "não descreve", está quite', () => {
    expect(
      divergenciasSemCenarios(
        documento(
          '| A | porque | `techspec.md` §4 e `cenarios.md` C3 |',
          '| B | porque | cenarios.md:12-14 |',
          '| C | porque | `tasks/prd-x/cenarios.md` |',
          '| D | porque | `techspec.md` §5; cenarios.md: não descreve |',
        ),
      ),
    ).toEqual([])
  })

  it('a linha que só cita a techspec.md volta, com o texto dela', () => {
    expect(divergenciasSemCenarios(documento('| Sem cenário | porque | `techspec.md` §4 |', '| Com cenário | porque | `cenarios.md` C1 |'))).toEqual([
      '| Sem cenário | porque | `techspec.md` §4 |',
    ])
  })

  it('o cenarios.md citado fora da coluna "Onde está na spec" não vale', () => {
    expect(divergenciasSemCenarios(documento('| Muda o cenarios.md | o cenarios.md C3 diz outra coisa | `techspec.md` §4 |'))).toHaveLength(1)
  })

  it('nome parecido não vale: cenarios.mdx, outro-cenarios.md e meus-cenarios.md', () => {
    const linhas = ['| A | m | cenarios.mdx |', '| B | m | outro-cenarios.md |', '| C | m | docs/meus-cenarios.md |']
    expect(divergenciasSemCenarios(documento(...linhas))).toEqual(linhas)
  })

  it('a tabela de duas colunas vale pela linha inteira: a última coluna só é "Onde está na spec" com três', () => {
    expect(divergenciasSemCenarios(documento('| Muda o contrato | cita o cenarios.md C1 |'))).toEqual([])
    expect(divergenciasSemCenarios(documento('| Muda o contrato | só a techspec.md §4 |'))).toEqual(['| Muda o contrato | só a techspec.md §4 |'])
    // O `cenarios.md` na primeira coluna de uma tabela de duas: a linha inteira vale, e a última coluna sozinha não o cita.
    expect(divergenciasSemCenarios(documento('| cenarios.md C1 | só a techspec.md §4 |'))).toEqual([])
  })

  it('divergência em texto corrido, fora de tabela, vale pela linha inteira', () => {
    const texto = '## Divergências resolvidas nesta tarefa\n\n- **A**: muda o prazo; está na `techspec.md` §4.\n- **B**: muda o corte; está no `cenarios.md` C2.\n\n## Outra\n'
    expect(divergenciasSemCenarios(texto)).toEqual(['- **A**: muda o prazo; está na `techspec.md` §4.'])
  })

  it('"nenhuma", o cabeçalho, o separador, o comentário e a linha em branco não são divergência', () => {
    expect(divergenciasSemCenarios('## Divergências resolvidas nesta tarefa\n\n<!-- nota -->\nnenhuma\n')).toEqual([])
    expect(divergenciasSemCenarios(documento())).toEqual([])
    expect(divergenciasSemCenarios('# sem a seção\n')).toEqual([])
  })

  describe('o motivo do portão, lido da pasta da spec', () => {
    const raizes: string[] = []
    afterAll(() => {
      for (const raiz of raizes) rmSync(raiz, { recursive: true, force: true })
    })
    function spec(comCenarios: boolean): string {
      const raiz = mkdtempSync(join(tmpdir(), 'divergencia-cenarios-'))
      raizes.push(raiz)
      mkdirSync(join(raiz, 'tasks/prd-x'), { recursive: true })
      if (comCenarios) writeFileSync(join(raiz, 'tasks/prd-x/cenarios.md'), '# Cenários\n')
      return raiz
    }
    const doc = documento('| Sem cenário | porque | `techspec.md` §4 |', '| Outra sem cenário | porque | `docs/runbook.md` |')

    it('com cenarios.md na pasta, o motivo diz o documento, as linhas, a conta no plural e o que escrever', () => {
      const motivo = motivoDaDivergenciaSemCenarios(spec(true), 'tasks/prd-x/3_task.md', doc)
      expect(motivo).toContain('tasks/prd-x/3_task.md')
      expect(motivo).toContain('"Sem cenário"')
      expect(motivo).toContain('"Outra sem cenário"')
      expect(motivo).toContain('cenarios.md: não descreve')
      expect(motivo).toContain('e 2 linhas de "Divergências resolvidas nesta tarefa" de tasks/prd-x/3_task.md não o citam na coluna')
    })

    it('com uma linha só, o motivo fala no singular', () => {
      const motivo = motivoDaDivergenciaSemCenarios(spec(true), 'tasks/prd-x/3_task.md', documento('| Sem cenário | porque | `techspec.md` §4 |'))
      expect(motivo).toContain('e 1 linha de "Divergências resolvidas nesta tarefa" de tasks/prd-x/3_task.md não o cita na coluna')
    })

    it('sem cenarios.md na pasta (a correção, a spec antiga), não cobra nada', () => {
      expect(motivoDaDivergenciaSemCenarios(spec(false), 'tasks/prd-x/3_task.md', doc)).toBeNull()
      expect(motivoDaDivergenciaSemCenarios(spec(false), 'tasks/correcoes/x.md', doc)).toBeNull()
    })

    it('com cenarios.md e todas as linhas quites, não há motivo', () => {
      expect(motivoDaDivergenciaSemCenarios(spec(true), 'tasks/prd-x/3_task.md', documento('| A | m | `cenarios.md` C1 |'))).toBeNull()
    })
  })

  // O `portao-local.ts` executa ao ser importado: a ligação com o motivo se prova rodando-o, num repositório de teste, nos dois caminhos.
  // O prazo do caso é maior que o do processo filho (`rodar`, abaixo): filho travado aparece como o status dele, e não como prazo do caso.
  describe('o portão local como processo, num repositório de teste', { timeout: 120_000 }, () => {
    const script = join(dirname(fileURLToPath(import.meta.url)), 'portao-local.ts')
    const raizes: string[] = []
    afterAll(() => {
      for (const raiz of raizes) rmSync(raiz, { recursive: true, force: true })
    })

    const CABECALHO_REAL = '| Divergência | Motivo | Onde está na spec |\n|---|---|---|\n'

    function repositorio(linha: string, comCenarios = true): string {
      const raiz = mkdtempSync(join(tmpdir(), 'portao-cenarios-'))
      raizes.push(raiz)
      mkdirSync(join(raiz, 'tasks/prd-x'), { recursive: true })
      writeFileSync(
        join(raiz, 'tasks/prd-x/3_task.md'),
        `# Tarefa\n\n**Subagentes obrigatórios:** \`test-engineer\`\n\n## Divergências resolvidas nesta tarefa\n\n${CABECALHO_REAL}${linha}\n`,
      )
      if (comCenarios) writeFileSync(join(raiz, 'tasks/prd-x/cenarios.md'), '# Cenários\n')
      const git = (...argumentos: string[]) => execFileSync('git', argumentos, { cwd: raiz, stdio: 'pipe' })
      git('init', '-q')
      git('add', '-A')
      git('-c', 'user.email=t@exemplo.com', '-c', 'user.name=Teste', '-c', 'core.hooksPath=/dev/null', 'commit', '-q', '-m', 'base')
      return raiz
    }

    const rodar = (raiz: string, ...argumentos: string[]) =>
      spawnSync(process.execPath, [...process.execArgv, script, ...argumentos], {
        cwd: raiz,
        encoding: 'utf8',
        timeout: 60_000,
        // A fila de carga de teste: a de verdade é a que o portão que roda os testes segura.
        env: { ...process.env, CLAUDE_PROJECT_DIR: raiz, EDUCA_FILA_DE_CARGA: join(raiz, 'fila.lock') },
      })

    // M4 da retro da F7: o `--help` rodava o portão inteiro.
    it.each([
      { nome: '--help', argumentos: ['--help'], desconhecido: '--help' },
      { nome: 'bandeira que não existe junto de --tarefa', argumentos: ['--tarefa', '--rapido', 'tasks/prd-x/3_task.md'], desconhecido: '--rapido' },
      { nome: 'comando escrito errado', argumentos: ['conferi'], desconhecido: 'conferi' },
      { nome: 'documento sem --tarefa', argumentos: ['tasks/prd-x/3_task.md'], desconhecido: 'tasks/prd-x/3_task.md' },
      { nome: 'documento que não existe', argumentos: ['--tarefa', 'tasks/prd-x/9_task.md'], desconhecido: 'tasks/prd-x/9_task.md' },
      { nome: 'teste que não existe', argumentos: ['--tarefa', 'apps/api/test/sumiu.int.test.ts'], desconhecido: 'apps/api/test/sumiu.int.test.ts' },
    ])('argumento desconhecido ($nome): imprime o uso, sai 2 e não roda o portão', ({ argumentos, desconhecido }) => {
      const saida = rodar(repositorio('nenhuma', false), ...argumentos)
      expect(saida.stderr).toContain(`argumento desconhecido: ${desconhecido}\n`)
      expect(saida.stderr).toContain('uso: node tools/processo/portao-local.ts --tarefa [documento.md] [testes...]')
      expect(saida.stdout).toBe('')
      expect(saida.status).toBe(2)
    })

    it('o teste por caminho absoluto, que os alvos ignorariam, também é desconhecido', () => {
      const raiz = repositorio('nenhuma', false)
      const absoluto = join(raiz, 'apps/api/test/existe.int.test.ts')
      mkdirSync(dirname(absoluto), { recursive: true })
      writeFileSync(absoluto, '')
      const saida = rodar(raiz, '--tarefa', absoluto)
      expect(saida.stderr).toContain(`argumento desconhecido: ${absoluto}\n`)
      expect(saida.status).toBe(2)
    })

    it('o teste que existe, pelo caminho relativo à raiz, passa junto do documento', () => {
      const raiz = repositorio('nenhuma', false)
      mkdirSync(join(raiz, 'apps/api/test'), { recursive: true })
      writeFileSync(join(raiz, 'apps/api/test/existe.int.test.ts'), '')
      const saida = rodar(raiz, '--tarefa', 'tasks/prd-x/3_task.md', 'apps/api/test/existe.int.test.ts')
      expect(saida.stderr).not.toContain('argumento desconhecido')
      expect(saida.stdout).toContain('▶ ')
    })

    it('a recusa vem antes da fila de carga: com a vez ocupada, o --help responde sem esperar', async () => {
      const raiz = repositorio('nenhuma', false)
      const fila = join(raiz, 'fila.lock')
      // Grupo próprio: o `sleep` herda a trava do `flock`, e os dois saem juntos no fim.
      const dono = spawn('flock', [fila, 'sleep', '120'], { detached: true, stdio: 'ignore' })
      try {
        await vi.waitFor(() => expect(spawnSync('flock', ['-n', fila, 'true']).status).toBe(1))
        const saida = spawnSync(process.execPath, [...process.execArgv, script, '--help'], {
          cwd: raiz,
          encoding: 'utf8',
          timeout: 15_000,
          // Sem o `CI` da esteira, em que não há fila.
          env: { ...process.env, CI: '', CLAUDE_PROJECT_DIR: raiz, EDUCA_FILA_DE_CARGA: fila },
        })
        expect(saida.status).toBe(2)
      } finally {
        process.kill(-(dono.pid ?? 0), 'SIGKILL')
      }
    })

    it.each([
      { nome: '--tarefa com documento absoluto', argumentos: (raiz: string) => ['--tarefa', join(raiz, 'tasks/prd-x/3_task.md')] },
      { nome: '--e2e e --infra', argumentos: () => ['--e2e', '--infra'] },
    ])('o argumento conhecido passa: $nome', ({ argumentos }) => {
      const raiz = repositorio('nenhuma')
      const saida = rodar(raiz, ...argumentos(raiz))
      expect(saida.stderr).not.toContain('argumento desconhecido')
      // Chegou ao portão: o primeiro passo dele é impresso.
      expect(saida.stdout).toContain('▶ ')
    })

    it('`revisores` lista a divergência sem cenarios.md entre os bloqueios e sai 1', () => {
      const saida = rodar(repositorio('| Sem cenário | porque | `techspec.md` §4 |'), 'revisores', 'tasks/prd-x/3_task.md')
      expect(saida.stdout).toContain('- a pasta da spec tem cenarios.md e 1 linha')
      expect(saida.stdout).toContain('"Sem cenário"')
      expect(saida.status).toBe(1)
    })

    it('`revisores` com a linha quite não fala de cenarios.md', () => {
      const saida = rodar(repositorio('| Com cenário | porque | `techspec.md` §4 e `cenarios.md` C1 |'), 'revisores', 'tasks/prd-x/3_task.md')
      expect(saida.stdout).not.toContain('cenarios.md')
    })

    it('`revisores` numa pasta sem cenarios.md não cobra a divergência', () => {
      const saida = rodar(repositorio('| Sem cenário | porque | `techspec.md` §4 |', false), 'revisores', 'tasks/prd-x/3_task.md')
      expect(saida.stdout).not.toContain('cenarios.md')
    })

    it('`--tarefa` com migration nova diz quais testes entram nos alvos por causa dela, e só os de integração', () => {
      const raiz = repositorio('nenhuma', false)
      const escrever = (arquivo: string, texto: string) => {
        mkdirSync(dirname(join(raiz, arquivo)), { recursive: true })
        writeFileSync(join(raiz, arquivo), texto)
      }
      escrever('apps/api/test/escreve.int.test.ts', "await pool.query('update entrega set nota = 1')\n")
      escrever('apps/api/test/outro.int.test.ts', "await pool.query('select 1 from aula')\n")
      escrever('apps/api/test/escreve.test.ts', "await pool.query('update entrega set nota = 1')\n")
      escrever('packages/core/drizzle/0001_base.sql', 'CREATE TABLE "entrega" ("id" uuid);\n')
      const git = (...argumentos: string[]) => execFileSync('git', argumentos, { cwd: raiz, stdio: 'pipe' })
      git('add', '-A')
      git('-c', 'user.email=t@exemplo.com', '-c', 'user.name=Teste', '-c', 'core.hooksPath=/dev/null', 'commit', '-q', '-m', 'mais')
      escrever('packages/core/drizzle/0002_nota.sql', 'ALTER TABLE "entrega" ADD CONSTRAINT "entrega_nota_valida" CHECK ("nota" >= 0);\n')
      const saida = rodar(raiz, '--tarefa', 'tasks/prd-x/3_task.md')
      expect(saida.stdout).toContain('▶ apps/api/test/escreve.int.test.ts entra nos alvos: a migration 0002 mexe em índice, gatilho ou check de "entrega", e ele escreve nela por SQL direto\n')
      expect(saida.stdout).not.toContain('outro.int.test.ts')
      expect(saida.stdout).not.toContain('escreve.test.ts')
    })

    it('sem `--tarefa`, o portão completo não diz o que a migration puxou: ele roda todos os testes de qualquer jeito', () => {
      const raiz = repositorio('nenhuma', false)
      mkdirSync(join(raiz, 'apps/api/test'), { recursive: true })
      mkdirSync(join(raiz, 'packages/core/drizzle'), { recursive: true })
      writeFileSync(join(raiz, 'apps/api/test/escreve.int.test.ts'), "await pool.query('update entrega set nota = 1')\n")
      writeFileSync(join(raiz, 'packages/core/drizzle/0002_nota.sql'), 'ALTER TABLE "entrega" ADD CONSTRAINT "entrega_nota_valida" CHECK ("nota" >= 0);\n')
      expect(rodar(raiz).stdout).not.toContain('entra nos alvos')
    })

    it('`--tarefa` sem migration alterada não diz nada de migration, mesmo com a pasta do Drizzle e os testes no repositório', () => {
      const raiz = repositorio('nenhuma', false)
      mkdirSync(join(raiz, 'packages/core/drizzle'), { recursive: true })
      writeFileSync(join(raiz, 'packages/core/drizzle/0001_base.sql'), 'CREATE INDEX "i" ON "entrega" ("a");\n')
      expect(rodar(raiz, '--tarefa', 'tasks/prd-x/3_task.md').stdout).not.toContain('mexe em índice')
    })

    it('`--tarefa` fica vermelho antes de qualquer suíte, com a linha, e não grava carimbo', () => {
      const raiz = repositorio('| Sem cenário | porque | `techspec.md` §4 |')
      const saida = rodar(raiz, '--tarefa', 'tasks/prd-x/3_task.md')
      expect(saida.stdout).toContain('✗ portão local vermelho: a pasta da spec tem cenarios.md e 1 linha')
      expect(saida.stdout).toContain('"Sem cenário"')
      expect(saida.stdout).toContain('Nenhum carimbo gravado.')
      // Antes das suítes: nem o `npm ci` nem o typecheck chegaram a rodar.
      expect(saida.stdout).not.toContain('▶ npm')
      expect(saida.status).toBe(1)
    })
  })
})

// M2 da retro da F6 e M4 da retro da F6b: a migration que cria ou muda índice, gatilho ou check puxa os `*.int.test.ts` que escrevem na tabela por SQL
// direto, os que fazem `EXPLAIN` sobre ela e os que citam o número da migration que a nova substitui. Na F6, o índice da 1.0 quebrou o `EXPLAIN` de
// `semana-itens.int.test.ts`; na F6b, o check da 0068 (1.0) e o gatilho da 0071 (3.0) quebraram testes que escrevem na tabela. Só a esteira viu.
describe('a migration puxa os testes da tabela para os alvos (M2 da retro da F6, M4 da retro da F6b)', () => {
  const m0070: MigrationLida = {
    arquivo: '0070_prova_no_papel.sql',
    numero: '0070',
    sql: [
      '-- `UPDATE OF envio` e `INSERT INTO tentativa_atividade` num comentário não são migration.',
      'CREATE TRIGGER "tentativa_atividade_envio_do_modo" BEFORE INSERT OR UPDATE OF "envio" ON "tentativa_atividade"',
      '  FOR EACH ROW WHEN (NEW."envio" IS NOT NULL) EXECUTE FUNCTION "exigir_envio_papel"();',
    ].join('\n'),
  }
  const m0071: MigrationLida = {
    arquivo: '0071_modo_imutavel.sql',
    numero: '0071',
    sql: [
      'SET LOCAL lock_timeout = \'5s\';--> statement-breakpoint',
      'CREATE OR REPLACE FUNCTION "exigir_envio_papel"() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RETURN NEW; END $$;--> statement-breakpoint',
      'DROP TRIGGER "tentativa_atividade_envio_do_modo" ON "tentativa_atividade";--> statement-breakpoint',
      'CREATE TRIGGER "tentativa_atividade_envio_do_modo" BEFORE INSERT OR UPDATE OF "envio" ON "tentativa_atividade"',
      '  FOR EACH ROW EXECUTE FUNCTION "exigir_envio_papel"();--> statement-breakpoint',
      'CREATE TRIGGER "atividade_aplicada_modo_imutavel" BEFORE UPDATE OF "modo", "versoes" ON "atividade_aplicada"',
      '  FOR EACH ROW WHEN (OLD."modo" IS DISTINCT FROM NEW."modo") EXECUTE FUNCTION "exigir_modo_imutavel"();',
    ].join('\n'),
  }
  const m0068: MigrationLida = {
    arquivo: '0068_prova_online.sql',
    numero: '0068',
    sql: 'CREATE TABLE "tempo_adicional" ("id" uuid, CONSTRAINT "tempo_adicional_percentual_valido" CHECK ("percentual" in (25, 50, 100)));',
  }
  // Uma migration mais antiga com nome de objeto que só PARECE o da 0071: o número dela não é o de uma migration que a 0071 substitui.
  const m0069: MigrationLida = {
    arquivo: '0069_parecida.sql',
    numero: '0069',
    sql: 'CREATE TRIGGER "atividade_aplicada_modo_imutavel_v0" BEFORE UPDATE ON "outra_tabela" FOR EACH ROW EXECUTE FUNCTION "exigir_modo_imutavel_v0"();',
  }
  const todas = [m0068, m0069, m0070, m0071]

  const teste = (arquivo: string, texto: string): TesteLido => ({ arquivo, texto })
  const arquivosPuxados = (migration: MigrationLida, testes: TesteLido[]) => testesQueAMigrationPuxa(migration, todas, testes).map((puxado) => puxado.arquivo)

  describe('o que a migration mexe', () => {
    it('gatilho, função e a tabela do gatilho, sem contar o que está só em comentário', () => {
      const mexido = oQueAMigrationMexe(m0071, todas)
      expect([...mexido.tabelas].sort()).toEqual(['atividade_aplicada', 'tentativa_atividade'])
      expect([...mexido.objetos].sort()).toEqual(['atividade_aplicada_modo_imutavel', 'exigir_envio_papel', 'exigir_modo_imutavel', 'tentativa_atividade_envio_do_modo'])
      expect([...oQueAMigrationMexe({ ...m0070, sql: '-- CREATE TRIGGER "x" BEFORE INSERT ON "t" FOR EACH ROW EXECUTE FUNCTION "f"();' }, todas).tabelas]).toEqual([])
    })

    it('o gatilho de restrição, com esquema e sem aspas, é gatilho', () => {
      const restricao: MigrationLida = {
        arquivo: '0078_r.sql',
        numero: '0078',
        sql: 'CREATE CONSTRAINT TRIGGER registrada_por_da_equipe AFTER INSERT OR UPDATE OF escola_id ON public.resposta_atividade DEFERRABLE FOR EACH ROW EXECUTE PROCEDURE public.exigir_equipe();',
      }
      const mexido = oQueAMigrationMexe(restricao, [restricao])
      expect([...mexido.tabelas]).toEqual(['resposta_atividade'])
      expect([...mexido.objetos].sort()).toEqual(['exigir_equipe', 'registrada_por_da_equipe'])
    })

    it('o gatilho sem EXECUTE no texto e a função que nenhum gatilho executa não ligam tabela nenhuma à função', () => {
      const semFuncao: MigrationLida = { arquivo: '0079_s.sql', numero: '0079', sql: 'CREATE TRIGGER "t1" BEFORE INSERT ON "tabela_a" FOR EACH ROW;\nCREATE FUNCTION "solta"() RETURNS trigger AS $$ BEGIN RETURN NEW; END $$;' }
      const mexido = oQueAMigrationMexe(semFuncao, [semFuncao])
      expect([...mexido.tabelas]).toEqual(['tabela_a'])
      expect([...mexido.objetos].sort()).toEqual(['solta', 't1'])
    })

    it('índice criado: a tabela dele; índice apagado: a tabela que a migration que o criou diz', () => {
      const cria: MigrationLida = { arquivo: '0072_x.sql', numero: '0072', sql: 'CREATE UNIQUE INDEX CONCURRENTLY IF NOT EXISTS "aula_semana_idx" ON "public"."aula" USING btree ("escola_id");' }
      expect([...oQueAMigrationMexe(cria, [cria]).tabelas]).toEqual(['aula'])
      const apaga: MigrationLida = { arquivo: '0073_y.sql', numero: '0073', sql: 'DROP INDEX IF EXISTS "aula_semana_idx";' }
      // Um segundo índice, de outra tabela, que o DROP INDEX não apaga: só a tabela do índice apagado sai.
      const outro: MigrationLida = { arquivo: '0074_o.sql', numero: '0074', sql: 'CREATE INDEX "entrega_turma_idx" ON "entrega" USING btree ("escola_id");' }
      expect([...oQueAMigrationMexe(apaga, [cria, outro, apaga]).tabelas]).toEqual(['aula'])
      expect([...oQueAMigrationMexe(apaga, [apaga]).tabelas]).toEqual([])
    })

    it('check que entra ou constraint que sai num ALTER TABLE; coluna comum e chave estrangeira que entra, não', () => {
      const confere = (sql: string) => [...oQueAMigrationMexe({ arquivo: '0074_z.sql', numero: '0074', sql }, []).tabelas]
      expect(confere('ALTER TABLE "entrega" ADD CONSTRAINT "entrega_nota_valida" CHECK ("nota" >= 0);')).toEqual(['entrega'])
      expect(confere('ALTER TABLE "entrega" DROP CONSTRAINT "entrega_nota_valida";')).toEqual(['entrega'])
      expect(confere('ALTER TABLE "entrega" ADD COLUMN "x" integer;')).toEqual([])
      expect(confere('ALTER TABLE "entrega" ADD CONSTRAINT "entrega_fk" FOREIGN KEY ("a") REFERENCES "b" ("id");')).toEqual([])
    })

    it('o nome da constraint que o ALTER TABLE adiciona ou apaga é objeto da migration, e o da coluna não', () => {
      const objetos = (sql: string) => [...oQueAMigrationMexe({ arquivo: '0074_z.sql', numero: '0074', sql }, []).objetos].sort()
      expect(objetos('ALTER TABLE "entrega" DROP CONSTRAINT IF EXISTS "entrega_nota_antiga", ADD CONSTRAINT "entrega_nota_valida" CHECK ("nota" >= 0);')).toEqual(['entrega_nota_antiga', 'entrega_nota_valida'])
      expect(objetos('ALTER TABLE "entrega" DROP CONSTRAINT "so_apaga";')).toEqual(['so_apaga'])
    })

    it('o gatilho que a migration só apaga leva a tabela dele, sem criar outro', () => {
      const apaga: MigrationLida = { arquivo: '0081_a.sql', numero: '0081', sql: 'DROP TRIGGER IF EXISTS "gatilho_velho" ON "public"."tabela_do_gatilho";' }
      const mexido = oQueAMigrationMexe(apaga, [apaga])
      expect([...mexido.tabelas]).toEqual(['tabela_do_gatilho'])
      expect([...mexido.objetos]).toEqual(['gatilho_velho'])
    })

    it('o CREATE TABLE com CHECK embutido não puxa nada: a tabela é nova', () => {
      expect([...oQueAMigrationMexe(m0068, todas).tabelas]).toEqual([])
    })

    it('a função refeita sozinha leva a tabela do gatilho que a executa, onde ele estiver', () => {
      const soAFuncao: MigrationLida = { arquivo: '0075_w.sql', numero: '0075', sql: 'CREATE OR REPLACE FUNCTION "exigir_envio_papel"() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RETURN NEW; END $$;' }
      expect([...oQueAMigrationMexe(soAFuncao, [m0070, soAFuncao]).tabelas]).toEqual(['tentativa_atividade'])
    })
  })

  describe('os testes que ela puxa', () => {
    it('o que escreve na tabela por SQL direto, com update ou insert into, com ou sem aspas e esquema', () => {
      const testes = [
        teste('a.int.test.ts', "await pool.query('update tentativa_atividade set envio = $1')"),
        teste('b.int.test.ts', 'await pool.query(`INSERT INTO "public"."tentativa_atividade" (id) values ($1)`)'),
        teste('c.int.test.ts', 'await pool.query(`update only atividade_aplicada set estado = $1`)'),
        teste('d.int.test.ts', "await db.update(tentativaAtividade).set({ envio: 'papel' })"),
        teste('e.int.test.ts', "await pool.query('select * from tentativa_atividade')"),
        teste('f.int.test.ts', "await pool.query('update tentativa_atividade_arquivada set x = 1')"),
        teste('g.int.test.ts', "await pool.query('update outra_tentativa_atividade set x = 1')"),
      ]
      expect(arquivosPuxados(m0071, testes)).toEqual(['a.int.test.ts', 'b.int.test.ts', 'c.int.test.ts'])
    })

    it('o que faz EXPLAIN sobre a tabela, e só quando cita a tabela', () => {
      const testes = [
        teste('plano.int.test.ts', "const r = await cliente.query(`explain (format json) select 1 from atividade_aplicada`)"),
        teste('sem-tabela.int.test.ts', "const r = await cliente.query('explain select 1 from entrega')"),
        teste('sem-explain.int.test.ts', "const r = await cliente.query('select 1 from atividade_aplicada')"),
      ]
      expect(arquivosPuxados(m0071, testes)).toEqual(['plano.int.test.ts'])
    })

    it('o índice sozinho puxa o EXPLAIN da tabela dele (M2 da F6)', () => {
      const indice: MigrationLida = { arquivo: '0076_i.sql', numero: '0076', sql: 'CREATE INDEX "entrega_turma_idx" ON "entrega" USING btree ("escola_id","turma_id");' }
      const testes = [teste('semana.int.test.ts', "await c.query('explain (format json) select 1 from entrega')"), teste('outra.int.test.ts', "await c.query('explain select 1 from aula')")]
      expect(testesQueAMigrationPuxa(indice, [indice], testes).map((puxado) => puxado.arquivo)).toEqual(['semana.int.test.ts'])
    })

    it('o que cita o número da migration que a nova substitui, e só ele', () => {
      const testes = [
        teste('cita.int.test.ts', "expect(sql).toContain('0070_prova_no_papel')"),
        teste('cita-a-nova.int.test.ts', "expect(sql).toContain('0071_modo_imutavel')"),
        teste('numero-maior.int.test.ts', 'const n = 100700'),
        teste('cita-a-0068.int.test.ts', 'const antiga = "0068"'),
        teste('cita-a-0069.int.test.ts', 'const parecida = "0069"'),
      ]
      // A 0071 refaz o gatilho e a função da 0070; a 0068 não tem nenhum dos dois nomes, e a 0069 só tem nomes que os contêm (`…_v0`).
      expect(arquivosPuxados(m0071, testes)).toEqual(['cita.int.test.ts'])
    })

    it('o motivo diz a migration, a tabela e o que o teste faz', () => {
      const [puxado] = testesQueAMigrationPuxa(m0071, todas, [teste('a.int.test.ts', "q('update atividade_aplicada set x = 1')")])
      expect(puxado?.motivo).toBe('a migration 0071 mexe em índice, gatilho ou check de "atividade_aplicada", e ele escreve nela por SQL direto')
      const [cita] = testesQueAMigrationPuxa(m0071, todas, [teste('b.int.test.ts', "q('0070')")])
      expect(cita?.motivo).toBe('a migration 0071 substitui a 0070, e ele a cita')
    })

    it('migration sem índice, gatilho nem check não puxa nada', () => {
      const coluna: MigrationLida = { arquivo: '0077_c.sql', numero: '0077', sql: 'ALTER TABLE "entrega" ADD COLUMN "x" integer;' }
      expect(testesQueAMigrationPuxa(coluna, [coluna], [teste('a.int.test.ts', "q('update entrega set x = 1')")])).toEqual([])
    })
  })

  describe('sobre um repositório de teste, com duas migrations que puxam o mesmo teste', () => {
    it('o teste puxado por mais de uma migration entra uma vez, e o resultado vem em ordem de nome', () => {
      const raiz = mkdtempSync(join(tmpdir(), 'migrations-puxam-'))
      try {
        const escrever = (arquivo: string, texto: string) => {
          mkdirSync(dirname(join(raiz, arquivo)), { recursive: true })
          writeFileSync(join(raiz, arquivo), texto)
        }
        execFileSync('git', ['init', '-q'], { cwd: raiz })
        // O `b` escreve em `tabela_x` e o `a` em `tabela_y`: a 0002 puxa o `b`, a 0003 o `a`, e a 0004 o `b` de novo.
        escrever('apps/api/test/b.int.test.ts', "await pool.query('update tabela_x set n = 1')\n")
        escrever('apps/api/test/a.int.test.ts', "await pool.query('update tabela_y set n = 1')\n")
        escrever('packages/core/drizzle/0002_x.sql', 'ALTER TABLE "tabela_x" ADD CONSTRAINT "x_valido" CHECK ("n" >= 0);\n')
        escrever('packages/core/drizzle/0003_y.sql', 'ALTER TABLE "tabela_y" ADD CONSTRAINT "y_valido" CHECK ("n" >= 0);\n')
        escrever('packages/core/drizzle/0004_x.sql', 'ALTER TABLE "tabela_x" ADD CONSTRAINT "x_maior" CHECK ("n" < 100);\n')
        const alterados = ['0002_x', '0003_y', '0004_x'].map((nome) => `packages/core/drizzle/${nome}.sql`)
        expect(testesDasMigrations(raiz, alterados).map((puxado) => puxado.arquivo)).toEqual(['apps/api/test/a.int.test.ts', 'apps/api/test/b.int.test.ts'])
      } finally {
        rmSync(raiz, { recursive: true, force: true })
      }
    })
  })

  describe('sobre a árvore de verdade', () => {
    const REPOSITORIO = join(dirname(fileURLToPath(import.meta.url)), '../..')

    it('sem migration alterada, nada é puxado nem lido', () => {
      expect(testesDasMigrations(REPOSITORIO, ['apps/api/src/main.ts', 'packages/core/drizzle/meta/_journal.json'])).toEqual([])
      // Nada é lido: uma raiz que não existe não falha, porque nem a pasta das migrations é aberta.
      expect(testesDasMigrations('/nao/existe/em/lugar/nenhum', ['apps/api/src/main.ts'])).toEqual([])
    })

    it('a 0071 da F6b puxa o teste do worker que escreve em atividade_aplicada, e a 0068, o EXPLAIN da Semana', () => {
      const da0071 = testesDasMigrations(REPOSITORIO, ['packages/core/drizzle/0071_modo_da_prova_no_papel_imutavel.sql']).map((puxado) => puxado.arquivo)
      expect(da0071).toContain('apps/worker/test/encerrar-provas.int.test.ts')
      const da0068 = testesDasMigrations(REPOSITORIO, ['packages/core/drizzle/0068_prova_online.sql']).map((puxado) => puxado.arquivo)
      expect(da0068).toContain('apps/api/test/semana-itens.int.test.ts')
    })

    it('só testes de integração de apps, packages e infra, e nunca um teste de unidade', () => {
      const todos = testesDasMigrations(REPOSITORIO, ['packages/core/drizzle/0068_prova_online.sql', 'packages/core/drizzle/0070_prova_no_papel.sql', 'packages/core/drizzle/0071_modo_da_prova_no_papel_imutavel.sql'])
      expect(todos.length).toBeGreaterThan(0)
      expect(todos.filter((puxado) => !/^(?:apps|packages|infra)\/.+\.int\.test\.ts$/.test(puxado.arquivo))).toEqual([])
    })

    it('migration que não existe no disco não puxa nada', () => {
      expect(testesDasMigrations(REPOSITORIO, ['packages/core/drizzle/9999_nao_existe.sql'])).toEqual([])
    })
  })
})
