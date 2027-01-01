// Uma "corrida da integração" falsa para `tools/testes/trava-do-ambiente.test.ts`: toma a trava, escreve no diário e a solta.
//
// Uso: node toma-a-trava.ts <trava> <diário> <nome> <ms> [--sem-soltar] [--falha] [--de-novo] [--abre-outra] [--deixa-sleep] [--mata-o-dono] [--dono-lento] [--ate-o-sinal]
import { spawn, spawnSync } from 'node:child_process'
import { appendFileSync, existsSync } from 'node:fs'
import { tomarTravaDoAmbiente, VARIAVEL_DO_DONO_DA_TRAVA } from '../../testes/trava-do-ambiente.ts'

const [trava = '', diario = '', nome = '', ms = '0', ...opcoes] = process.argv.slice(2)
const anotar = (evento: string): void => appendFileSync(diario, `${nome} ${evento}\n`)

const soltar = await tomarTravaDoAmbiente(trava)
anotar('entrou')
// A segunda `globalSetup` da mesma corrida: não espera por si mesma, e o `soltar` dela não solta a da primeira.
if (opcoes.includes('--de-novo')) {
  const outra = await tomarTravaDoAmbiente(trava)
  anotar('entrou-de-novo')
  await outra()
  anotar(spawnSync('flock', ['-n', trava, 'true']).status === 1 ? 'ainda-presa' : 'solta-cedo')
}
// A corrida que esta abre por dentro, como a mutação do portão.
if (opcoes.includes('--abre-outra')) spawnSync(process.execPath, [...process.execArgv, process.argv[1] ?? '', trava, diario, `${nome}-filho`, '0'], { stdio: 'inherit' })
// Um processo que sobrevive a este, como um serviço que o teste deixou para trás: não pode levar a trava com ele.
if (opcoes.includes('--deixa-sleep')) {
  const sono = spawn('sleep', ['30'], { stdio: 'ignore' })
  sono.unref()
  anotar(`sleep=${String(sono.pid)}`)
}
// O dono que morre no meio da corrida (o Ctrl-C que chega nele antes): a trava fica livre, e o `soltar` ainda volta. A espera deixa o Node ver a saída.
if (opcoes.includes('--mata-o-dono')) {
  process.kill(Number(process.env[VARIAVEL_DO_DONO_DA_TRAVA]), 'SIGKILL')
  await new Promise((resolver) => setTimeout(resolver, 500))
  anotar(spawnSync('flock', ['-n', trava, 'true']).status === 0 ? 'livre-sem-o-dono' : 'presa-sem-o-dono')
}
await new Promise((resolver) => setTimeout(resolver, Number(ms)))
// Quem solta é o caso, depois de conferir quem espera: por tempo, o segundo processo que demora a subir na máquina carregada acharia a
// trava já livre. O teto fica abaixo do prazo do caso.
if (opcoes.includes('--ate-o-sinal')) {
  const teto = Date.now() + 20_000
  while (!existsSync(`${diario}.sinal`)) {
    if (Date.now() > teto) throw new Error('o sinal para soltar a trava não veio')
    await new Promise((resolver) => setTimeout(resolver, 50))
  }
}
anotar('saiu')
// O dono que demora a sair, como na máquina carregada: parado agora, e outro processo o retoma depois de o `soltar` começar a esperar.
if (opcoes.includes('--dono-lento')) {
  const dono = String(Number(process.env[VARIAVEL_DO_DONO_DA_TRAVA]))
  process.kill(Number(dono), 'SIGSTOP')
  spawn('sh', ['-c', `sleep 1; kill -CONT ${dono}`], { stdio: 'ignore', detached: true }).unref()
}
if (opcoes.includes('--falha')) throw new Error('a corrida falhou')
if (!opcoes.includes('--sem-soltar')) {
  await soltar()
  anotar(spawnSync('flock', ['-n', trava, 'true']).status === 0 ? 'soltou' : 'nao-soltou')
}
