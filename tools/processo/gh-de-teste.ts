// Um `gh` de mentira no `PATH`, para o pouso (`pouso.ts`) e o ensaio das duas specs: responde o `gh run list` com as
// execuções que o teste declara, no formato da saída real recortada em `__fixtures__/esteira/run-list.json`, e filtra por
// `--branch` e `--event` como o de verdade. Só teste importa este arquivo.
import { chmodSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const MODELO = (JSON.parse(readFileSync(join(import.meta.dirname, '__fixtures__/esteira/run-list.json'), 'utf8')) as Record<string, unknown>[])[0]

export interface ExecucaoDeTeste {
  branch: string
  sha: string
  estado: 'verde' | 'vermelha' | 'rodando'
}

const NO_GH = {
  verde: { status: 'completed', conclusion: 'success' },
  vermelha: { status: 'completed', conclusion: 'failure' },
  rodando: { status: 'in_progress', conclusion: null },
} as const

export function ghDeTeste(pasta: string) {
  const bin = join(pasta, 'gh-bin')
  const arquivo = join(pasta, 'gh.json')
  const execucoes: Record<string, unknown>[] = []
  let fora = false
  const gravar = () => writeFileSync(arquivo, JSON.stringify({ fora, execucoes }))
  mkdirSync(bin, { recursive: true })
  gravar()
  // Com `GH_DE_TESTE_CHEGOU` e `GH_DE_TESTE_SINAL`, quem chama avisa que chegou e espera o sinal: é o que força a ordem de uma
  // corrida (`GH_DE_TESTE_PULAR` deixa passar as primeiras chamadas). Desiste sozinho em 30 s (`GH_DE_TESTE_VOLTAS` de 20 ms), para não sobrar processo de um caso que falhou.
  writeFileSync(
    join(bin, 'gh'),
    `#!${process.execPath}
const fs = require('node:fs')
const [grupo, comando, ...resto] = process.argv.slice(2)
const { GH_DE_TESTE_CHEGOU: chegou, GH_DE_TESTE_SINAL: sinal, GH_DE_TESTE_PULAR: pular = '0', GH_DE_TESTE_VOLTAS: voltas = '1500' } = process.env
let chamadas = 0
if (chegou) {
  fs.appendFileSync(chegou + '.vezes', 'x')
  chamadas = fs.readFileSync(chegou + '.vezes', 'utf8').length
}
if (chegou && sinal && chamadas > Number(pular)) {
  fs.writeFileSync(chegou, '')
  for (let n = 0; n < Number(voltas) && !fs.existsSync(sinal); n++) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 20)
}
const dado = JSON.parse(fs.readFileSync(${JSON.stringify(arquivo)}, 'utf8'))
if (dado.fora || grupo !== 'run' || comando !== 'list') {
  process.stderr.write('error connecting to the GitHub API\\n')
  process.exit(1)
}
const valor = (nome) => resto[resto.indexOf(nome) + 1]
process.stdout.write(JSON.stringify(dado.execucoes.filter((e) => e.headBranch === valor('--branch') && e.event === valor('--event'))))
`,
  )
  chmodSync(join(bin, 'gh'), 0o755)
  return {
    /** O ambiente em que o `gh` de mentira vem antes do de verdade. */
    ambiente: { ...process.env, PATH: `${bin}:${process.env['PATH'] ?? ''}` },
    /** A execução mais nova de um commit é a que vale: declarar de novo troca o veredito. */
    rodou({ branch, sha, estado }: ExecucaoDeTeste) {
      const numero = execucoes.length + 1
      const createdAt = new Date(Date.UTC(2027, 0, 1, 0, 0, numero)).toISOString()
      execucoes.push({ ...MODELO, ...NO_GH[estado], databaseId: numero, headBranch: branch, headSha: sha, event: 'push', createdAt })
      gravar()
    },
    /** O GitHub fora do ar: o `gh` sai com erro. */
    cair() {
      fora = true
      gravar()
    },
  }
}
