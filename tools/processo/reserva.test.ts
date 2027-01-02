// A faixa de migrations que cada spec reserva (X9, tarefa 1.0): duas specs com a mesma faixa gerariam a mesma migration.
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { andares, limparAndares, segundaSpec } from './andares-de-teste.ts'
import { andaresDoGit } from './maquina.ts'
import { faixasCruzadas, lerReserva, reservasDosAndares, seCruzam } from './reserva.ts'

const linha = (valor: string) => `# Tarefas\n\n**PRD:** \`prd.md\`\n**Migrations reservadas:** ${valor}\n\n## Lista\n`

describe('a reserva de migrations no `tasks.md`', () => {
  it('lê a faixa e o número só', () => {
    expect(lerReserva(linha('0083 a 0085'))).toEqual({ de: 83, ate: 85 })
    expect(lerReserva(linha('0090'))).toEqual({ de: 90, ate: 90 })
    expect(lerReserva(linha('0083 a 0083'))).toEqual({ de: 83, ate: 83 })
  })

  it('`nenhuma` e a linha ausente não reservam', () => {
    expect(lerReserva(linha('nenhuma'))).toBeNull()
    expect(lerReserva(linha('nenhuma (só documento)'))).toBeNull()
    expect(lerReserva('# Tarefas\n')).toBeNull()
    expect(lerReserva('texto **Migrations reservadas:** 0083\n')).toBeNull()
  })

  it.each(['0083-0085', '0085 a 0083', '83 a 85', '0083 a 0085 e 0090', ''])('linha que não se lê (%j) é erro, e não "sem reserva"', (valor) => {
    expect(() => lerReserva(linha(valor))).toThrow(`reserva de migrations ilegível em tasks.md: "${valor}"`)
  })
})

describe('faixa cruzada', () => {
  const faixa = (de: number, ate: number) => ({ de, ate })

  it('se cruzam quando dividem um número, nas duas ordens; encostadas passam', () => {
    for (const [uma, outra] of [
      [faixa(83, 85), faixa(85, 87)],
      [faixa(83, 90), faixa(85, 86)],
      [faixa(83, 85), faixa(83, 85)],
    ] as const) {
      expect(seCruzam(uma, outra)).toBe(true)
      expect(seCruzam(outra, uma)).toBe(true)
    }
    expect(seCruzam(faixa(83, 85), faixa(86, 88))).toBe(false)
    expect(seCruzam(faixa(86, 88), faixa(83, 85))).toBe(false)
  })

  it('acha só os pares que se cruzam, uma vez cada', () => {
    const reservas = [
      { funcionalidade: 'a', de: 83, ate: 85 },
      { funcionalidade: 'b', de: 85, ate: 87 },
      { funcionalidade: 'c', de: 88, ate: 89 },
    ]
    expect(faixasCruzadas(reservas).map(([uma, outra]) => [uma.funcionalidade, outra.funcionalidade])).toEqual([['a', 'b']])
    expect(faixasCruzadas(reservas.filter(({ funcionalidade }) => funcionalidade !== 'b'))).toEqual([])
  })
})

describe('as reservas dos andares', { timeout: 60_000 }, () => {
  afterEach(limparAndares)

  it('lê o `tasks.md` de cada spec no andar dela, sem as linhas nem quem não reserva', async () => {
    const a = await andares([1])
    const b = await segundaSpec(a)
    a.escrever(a.spec, 'tasks/prd-exemplo/tasks.md', linha('0083 a 0085'))
    a.escrever(b.raiz, 'tasks/prd-b/tasks.md', linha('0085 a 0086'))
    a.escrever(a.checkouts.get(1) ?? '', 'tasks/prd-exemplo/tasks.md', linha('0083 a 0085'))
    a.escrever(a.checkouts.get(1) ?? '', 'tasks/prd-exemplo--l1/tasks.md', linha('0083 a 0085'))
    const reservas = reservasDosAndares(andaresDoGit(a.spec))
    expect([...reservas].sort((uma, outra) => uma.funcionalidade.localeCompare(outra.funcionalidade))).toEqual([
      { funcionalidade: 'b', de: 85, ate: 86 },
      { funcionalidade: 'exemplo', de: 83, ate: 85 },
    ])
    expect(faixasCruzadas(reservas)).toHaveLength(1)
  })

  it('a reserva ilegível diz de qual `tasks.md` é', async () => {
    const a = await andares([])
    a.escrever(a.spec, 'tasks/prd-exemplo/tasks.md', linha('83 a 85'))
    const andaresDeHoje = andaresDoGit(a.spec)
    const pasta = andaresDeHoje.find((andar) => andar.branch === 'spec/exemplo')?.pasta ?? ''
    expect(() => reservasDosAndares(andaresDeHoje)).toThrow(`reserva de migrations ilegível em ${join(pasta, 'tasks/prd-exemplo/tasks.md')}: "83 a 85"`)
  })

  it('a spec sem `tasks.md` e a que diz `nenhuma` ficam de fora; checkout que não é de spec não conta', async () => {
    const a = await andares([])
    const b = await segundaSpec(a)
    a.escrever(a.spec, 'tasks/prd-exemplo/tasks.md', linha('nenhuma'))
    // Branch que não é de spec, com prefixo do mesmo tamanho: lida como se fosse, daria a pasta `prd-exemplo`.
    const demo = join(a.base, 'demo')
    a.git(a.spec, 'worktree', 'add', '-q', '-b', 'demo/exemplo', demo)
    a.escrever(demo, 'tasks/prd-exemplo/tasks.md', linha('0099'))
    a.git(b.raiz, 'rm', '-q', 'tasks/prd-b/tasks.md')
    expect(reservasDosAndares(andaresDoGit(a.spec))).toEqual([])
  })
})
