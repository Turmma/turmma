import type * as ProcessosFilhos from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ambienteDoCheckout, prepararBancoDoAmbiente, textoDoBancoRecriado, type AmbienteDoBanco } from './banco-do-ambiente.ts'
import { AMBIENTE_DE_TESTE, ARGUMENTOS_COMPOSE, urlDoBancoDeTeste } from './compose.ts'
import { raizRepositorio } from './executar.ts'

// Sem `docker` e sem Postgres: o que precisa de banco de verdade está em `banco-do-ambiente.int.test.ts`.
const { spawnSyncFalso } = vi.hoisted(() => ({ spawnSyncFalso: vi.fn() }))
vi.mock('node:child_process', async (original) => {
  const deVerdade = await original<typeof ProcessosFilhos>()
  return { ...deVerdade, spawnSync: (...argumentos: Parameters<typeof deVerdade.spawnSync>) => (argumentos[0] === 'docker' ? spawnSyncFalso(...argumentos) : deVerdade.spawnSync(...argumentos)) }
})

/** Porta em que ninguém escuta: quem tentasse ler o banco daria outro erro, o de conexão. */
const URL_SEM_BANCO = 'postgres://educa:segredo-do-teste@127.0.0.1:1/educa'

function ambienteFalso(codigo = 0): AmbienteDoBanco & { compose: ReturnType<typeof vi.fn<AmbienteDoBanco['compose']>> } {
  return { numero: 1, url: URL_SEM_BANCO, compose: vi.fn<AmbienteDoBanco['compose']>(() => codigo) }
}

describe('o banco do ambiente (tools/ci/banco-do-ambiente.ts)', () => {
  beforeEach(() => {
    spawnSyncFalso.mockReset()
  })

  it('o texto do banco recriado diz o ambiente e a migration que sobrava', () => {
    expect(textoDoBancoRecriado(2, 'a 0084')).toBe('Banco do ambiente 2 recriado: ele tinha a 0084, que não está no diário deste checkout.')
  })

  it('o ambiente do checkout é o dele: o número, o endereço do compose e o `docker compose` do projeto', () => {
    spawnSyncFalso.mockReturnValueOnce({ status: 0 })
    const ambiente = ambienteDoCheckout()

    expect([ambiente.numero, ambiente.url]).toEqual([AMBIENTE_DE_TESTE, urlDoBancoDeTeste()])
    expect(ambiente.compose(['down', '--volumes'])).toBe(0)
    expect(spawnSyncFalso).toHaveBeenCalledExactlyOnceWith('docker', [...ARGUMENTOS_COMPOSE, 'down', '--volumes'], { cwd: raizRepositorio, stdio: 'inherit' })
    // Sem `status` o Docker nem rodou, ou o processo morreu por sinal: é falha.
    spawnSyncFalso.mockReturnValueOnce({ status: null })
    expect(ambiente.compose(['up'])).toBe(1)
  })

  it('endereço que não é o do compose do ambiente é recusado antes de qualquer `docker`, sem a senha na mensagem', async () => {
    const ambiente = ambienteFalso()
    const deFora = 'postgres://educa:senha-de-producao@db.escola.invalid:5432/educa'

    const recusa = prepararBancoDoAmbiente(deFora, { ambiente })
    await expect(recusa).rejects.toThrow('Banco do ambiente 1 recusado: postgres://educa@db.escola.invalid:5432/educa não é o endereço do compose deste ambiente.')
    await expect(recusa).rejects.not.toThrow('senha-de-producao')
    expect(ambiente.compose).not.toHaveBeenCalled()
  })

  it('o Postgres que não sobe é falha na hora, e não uma tentativa de conexão', async () => {
    const ambiente = ambienteFalso(1)

    await expect(prepararBancoDoAmbiente(URL_SEM_BANCO, { ambiente })).rejects.toThrow('Não foi possível rodar `docker compose up --detach --wait postgres` no ambiente 1.')
    expect(ambiente.compose).toHaveBeenCalledExactlyOnceWith(['up', '--detach', '--wait', 'postgres'])
  })

  it('o guia diz onde moram as diferenças aceitas, e o arquivo citado existe', () => {
    const guia = readFileSync(join(raizRepositorio, 'docs/guia-do-desenvolvedor.md'), 'utf8')
    const citados = [...guia.matchAll(/`([\w/.-]+\.diferencas\.json)`/g)].map((achado) => String(achado[1]))

    expect(citados).toContain('packages/core/src/db/esquema-e-banco.diferencas.json')
    for (const citado of citados) expect(existsSync(join(raizRepositorio, citado)), citado).toBe(true)
  })
})
