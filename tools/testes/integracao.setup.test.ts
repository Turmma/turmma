import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// O `globalSetup` da integração contra um Docker falso: o que se prova é a fiação (quem recusa, quem não recusa, e o que
// roda depois), e o Docker de verdade está fora (regra 40). A regra de recusa em si está em `workers-de-pe.test.ts`.
const { spawnSync, migrate, tomarTrava, soltarTrava, prepararBanco } = vi.hoisted(() => ({ spawnSync: vi.fn(), migrate: vi.fn(), tomarTrava: vi.fn(), soltarTrava: vi.fn(), prepararBanco: vi.fn() }))
vi.mock('node:child_process', () => ({ spawnSync }))
// O módulo do banco tem teste próprio, com Postgres de verdade (`banco-do-ambiente.int.test.ts`): aqui se prova quando é chamado.
vi.mock('../ci/banco-do-ambiente.ts', () => ({ prepararBancoDoAmbiente: prepararBanco }))
vi.mock('../../packages/core/src/db/migrate.ts', () => ({ migrate }))
// A trava de verdade tem teste próprio (`trava-do-ambiente.test.ts`): aqui se prova quando o `globalSetup` a toma e a solta.
vi.mock('./trava-do-ambiente.ts', () => ({ arquivoDaTrava: (projeto: string) => `/tmp/${projeto}-integracao.lock`, tomarTravaDoAmbiente: tomarTrava }))

const { default: subirInfra } = await import('./integracao.setup.ts')
const { PROJETO_TESTE, urlDoBancoDeTeste } = await import('../ci/compose.ts')

/** O `ps` de um ambiente que o `e2e --manter-ambiente` deixou de pé. */
const E2E_DE_PE = 'api-1\npostgres\nworker-pdf\n'

function dockerComServicosDePe(saida: string): void {
  spawnSync.mockImplementation((_comando: string, argumentos: string[]) => ({ status: 0, stdout: argumentos.includes('ps') ? saida : '', stderr: '' }))
}

/** Os argumentos de cada chamada ao Docker, na ordem em que saíram. */
function comandosDoDocker(): string[][] {
  return spawnSync.mock.calls.map((chamada) => chamada[1] as string[])
}

describe('subirInfra: a recusa dos workers de pé', () => {
  beforeEach(() => {
    spawnSync.mockReset()
    migrate.mockReset()
    soltarTrava.mockReset()
    tomarTrava.mockReset()
    tomarTrava.mockResolvedValue(soltarTrava)
    // O portão roda o `npm run test` com `EDUCA_BANCO_NOVO=1`: o ambiente é fixado, e cada caso escolhe o seu.
    vi.stubEnv('EDUCA_BANCO_NOVO', '')
  })

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('na integração recusa com worker de pé, e não migra nem derruba nada depois do `ps`', async () => {
    dockerComServicosDePe(E2E_DE_PE)

    await expect(subirInfra({ name: 'integracao' })).rejects.toThrow('worker-pdf')

    expect(migrate).not.toHaveBeenCalled()
    const comandos = comandosDoDocker()
    const depoisDoPs = comandos.slice(comandos.findIndex((argumentos) => argumentos.includes('ps')) + 1)
    expect(depoisDoPs.some((argumentos) => argumentos.includes('stop') || argumentos.includes('down'))).toBe(false)
  })

  it('com `EDUCA_BANCO_NOVO=1` o `down` vem antes do `ps`: a conferência é depois da subida', async () => {
    vi.stubEnv('EDUCA_BANCO_NOVO', '1')
    dockerComServicosDePe('postgres\n')

    await subirInfra({ name: 'integracao' })

    const comandos = comandosDoDocker()
    const posicaoDoDown = comandos.findIndex((argumentos) => argumentos.includes('down'))
    const posicaoDoPs = comandos.findIndex((argumentos) => argumentos.includes('ps'))
    expect(posicaoDoDown).toBeGreaterThanOrEqual(0)
    expect(posicaoDoPs).toBeGreaterThan(posicaoDoDown)
  })

  it('sem o projeto no argumento recusa do mesmo jeito: o lado que não deixa passar', async () => {
    dockerComServicosDePe(E2E_DE_PE)

    await expect(subirInfra()).rejects.toThrow('worker-pdf')
  })

  it('no infra convive com os workers: sobe e migra', async () => {
    dockerComServicosDePe(E2E_DE_PE)

    await subirInfra({ name: 'infra' })

    expect(migrate).toHaveBeenCalledTimes(1)
  })

  it('o `ps` que o sinal matou (status nulo, saída vazia) é falha, e não "nada de pé"', async () => {
    spawnSync.mockImplementation((_comando: string, argumentos: string[]) =>
      argumentos.includes('ps') ? { status: null, signal: 'SIGKILL', stdout: '', stderr: '' } : { status: 0, stdout: '', stderr: '' },
    )

    await expect(subirInfra({ name: 'integracao' })).rejects.toThrow('Não foi possível listar')

    expect(migrate).not.toHaveBeenCalled()
  })

  it('o Docker ausente (status, saída e erro nulos) também diz que não conseguiu listar', async () => {
    spawnSync.mockImplementation((_comando: string, argumentos: string[]) =>
      argumentos.includes('ps') ? { status: null, stdout: null, stderr: null } : { status: 0, stdout: '', stderr: '' },
    )

    await expect(subirInfra({ name: 'integracao' })).rejects.toThrow('Não foi possível listar')
  })

  it('na integração sem worker de pé sobe e migra', async () => {
    dockerComServicosDePe('postgres\nredis-fila\n')

    await subirInfra({ name: 'integracao' })

    expect(migrate).toHaveBeenCalledTimes(1)
  })
})

describe('subirInfra: a trava do ambiente de teste', () => {
  beforeEach(() => {
    spawnSync.mockReset()
    migrate.mockReset()
    soltarTrava.mockReset()
    tomarTrava.mockReset()
    tomarTrava.mockResolvedValue(soltarTrava)
    dockerComServicosDePe('postgres\n')
    vi.stubEnv('EDUCA_BANCO_NOVO', '1')
  })

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it.each(['integracao', 'infra'])('em %s toma a trava deste ambiente antes de qualquer `docker`, o `down` do banco novo incluído', async (projeto) => {
    let chegouAVez: () => void = () => {}
    tomarTrava.mockReturnValue(new Promise((resolver) => (chegouAVez = () => resolver(soltarTrava))))

    const subida = subirInfra({ name: projeto })
    await new Promise((resolver) => setImmediate(resolver))
    expect(tomarTrava).toHaveBeenCalledWith(`/tmp/${PROJETO_TESTE}-integracao.lock`)
    expect(spawnSync).not.toHaveBeenCalled()
    expect(migrate).not.toHaveBeenCalled()

    chegouAVez()
    await subida
    expect(comandosDoDocker()[0]).toContain('down')
  })

  it('a trava segue presa depois da subida, e o que solta é o encerramento da corrida', async () => {
    const encerrar = await subirInfra({ name: 'integracao' })

    expect(soltarTrava).not.toHaveBeenCalled()
    await encerrar()
    expect(soltarTrava).toHaveBeenCalledTimes(1)
  })

  it.each([
    { nome: 'o compose não sobe', preparar: () => spawnSync.mockReturnValue({ status: 1, stdout: '', stderr: '' }), erro: 'Não foi possível rodar' },
    { nome: 'há worker de pé', preparar: () => dockerComServicosDePe(E2E_DE_PE), erro: 'worker-pdf' },
    { nome: 'a migration falha', preparar: () => migrate.mockRejectedValue(new Error('migration quebrada')), erro: 'migration quebrada' },
  ])('solta a trava quando a subida falha: $nome', async ({ preparar, erro }) => {
    preparar()

    await expect(subirInfra({ name: 'integracao' })).rejects.toThrow(erro)

    expect(soltarTrava).toHaveBeenCalledTimes(1)
  })
})

describe('subirInfra: o banco do ambiente', () => {
  beforeEach(() => {
    spawnSync.mockReset()
    migrate.mockReset()
    prepararBanco.mockReset()
    soltarTrava.mockReset()
    tomarTrava.mockReset()
    tomarTrava.mockResolvedValue(soltarTrava)
    dockerComServicosDePe('postgres\n')
    vi.stubEnv('EDUCA_BANCO_NOVO', '1')
  })

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('confere o banco do ambiente antes do primeiro `docker`, o `down` do banco novo incluído, e antes de migrar', async () => {
    await subirInfra({ name: 'integracao' })

    expect(prepararBanco).toHaveBeenCalledExactlyOnceWith(urlDoBancoDeTeste())
    const preparo = prepararBanco.mock.invocationCallOrder[0] ?? Number.NaN
    expect(preparo).toBeGreaterThan(tomarTrava.mock.invocationCallOrder[0] ?? Number.NaN)
    expect(preparo).toBeLessThan(spawnSync.mock.invocationCallOrder[0] ?? Number.NaN)
    expect(preparo).toBeLessThan(migrate.mock.invocationCallOrder[0] ?? Number.NaN)
  })

  it('o banco recusado não derruba nem migra nada, e solta a trava', async () => {
    prepararBanco.mockRejectedValue(new Error('o Validador está com outra'))

    await expect(subirInfra({ name: 'integracao' })).rejects.toThrow('o Validador está com outra')

    expect(spawnSync).not.toHaveBeenCalled()
    expect(migrate).not.toHaveBeenCalled()
    expect(soltarTrava).toHaveBeenCalledTimes(1)
  })
})
