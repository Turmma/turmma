// Uma corrida por vez em cada ambiente de teste, da integração ou do e2e.
//
// Duas no mesmo projeto compose escrevem no mesmo banco e no mesmo Redis: o despachante de uma pega o job da outra, e a que
// começa com `EDUCA_BANCO_NOVO=1` derruba o banco da outra. O `globalSetup` (`integracao.setup.ts`) toma a trava antes do
// primeiro `docker` e a solta no fim da corrida; o e2e faz o mesmo (`executarComATravaDoAmbiente`, em
// `tools/ci/prazo-do-e2e.ts`). Ambiente de outro número tem a sua trava e não espera.
//
// - Quem segura é um `flock` com um `cat` preso à entrada que este processo escreve. Os dois saem quando a entrada fecha:
//   no `soltar`, ou quando este processo acaba de qualquer jeito, `kill -9` incluído, porque quem fecha é o sistema. Não
//   sobra trava de corrida morta, nem arquivo para apagar à mão.
// - O `flock` e o `cat` ficam no grupo de processos da corrida: o sinal mandado ao grupo (o Ctrl-C do terminal) chega aos dois
//   junto, e a trava pode se soltar um pouco antes de a corrida interrompida acabar.
// - Quem já roda por dentro de quem tem a trava não a toma de novo (esperaria por si mesmo): a segunda `globalSetup` da
//   mesma corrida (`--project integracao --project infra`) e a corrida que o portão abre nas mutações. A variável leva o
//   pid do dono aos filhos, e só vale enquanto o `/proc/locks` confirma que ele segura esta trava.
// - Sem `flock` na máquina a corrida segue sem trava, e diz isso.
// - Trava presa: o dono está em `/proc/locks` (o inode do arquivo está em `stat -c %i`). `vitest` sem o `run` fica
//   observando e segura o ambiente até sair.
import { type ChildProcessByStdio, spawn, spawnSync } from 'node:child_process'
import { once } from 'node:events'
import { readFileSync } from 'node:fs'
import type { Readable, Writable } from 'node:stream'
import { donosDoTravamento, inodeDaTrava } from '../ci/fila-de-carga.ts'

/** O pid do dono da trava, que os processos abertos por quem a tem herdam. */
export const VARIAVEL_DO_DONO_DA_TRAVA = 'EDUCA_DONO_DA_TRAVA_DO_AMBIENTE'
/** Só o teste a muda: a trava de verdade é a que a corrida dos próprios testes pode estar segurando. */
export const VARIAVEL_DO_ARQUIVO_DA_TRAVA = 'EDUCA_TRAVA_DO_AMBIENTE'

/** Solta a trava. Sem trava tomada (quem já estava por dentro, máquina sem `flock`), não faz nada. */
export type Soltar = () => Promise<void>
const nadaASoltar: Soltar = async () => {}

/** Um arquivo por projeto compose, em `/tmp`: o ambiente é da máquina, e checkouts diferentes dividem o mesmo número. */
export function arquivoDaTrava(projeto: string): string {
  return process.env[VARIAVEL_DO_ARQUIVO_DA_TRAVA] ?? `/tmp/${projeto}-integracao.lock`
}

function jaEstaPorDentro(caminho: string): boolean {
  // Sem a variável o número é `NaN`, que não é dono de nada.
  const dono = Number(process.env[VARIAVEL_DO_DONO_DA_TRAVA])
  try {
    return donosDoTravamento(readFileSync('/proc/locks', 'utf8'), inodeDaTrava(caminho)).has(dono)
  } catch {
    return false
  }
}

/** Espera o `cat` devolver a linha: é o sinal de que o `flock` pegou a vez e o executou. */
async function esperarAVez(dono: ChildProcessByStdio<Writable, Readable, null>, caminho: string): Promise<void> {
  // O `flock` que sai antes de ler a linha fecha o cano: quem conta o erro é o `exit`.
  dono.stdin.on('error', () => {})
  await new Promise<void>((resolver, rejeitar) => {
    dono.stdout.once('data', () => resolver())
    dono.once('error', rejeitar)
    dono.once('exit', (codigo, sinal) => rejeitar(new Error(`Não foi possível tomar a trava do ambiente de teste em ${caminho}: o flock saiu com ${String(codigo ?? sinal)}.`)))
    dono.stdin.write('vez\n')
  })
}

export async function tomarTravaDoAmbiente(caminho: string): Promise<Soltar> {
  if (jaEstaPorDentro(caminho)) return nadaASoltar

  const sondagem = spawnSync('flock', ['-n', caminho, 'true'])
  if (sondagem.error) {
    process.stdout.write('\n⚠ sem o flock nesta máquina: a corrida segue sem a trava do ambiente de teste.\n')
    return nadaASoltar
  }
  // Só o 1 do `flock -n` é "ocupada": o arquivo que não abre falha abaixo, sem dizer antes que espera.
  const ocupada = sondagem.status === 1
  if (ocupada) {
    process.stdout.write(`\n⏳ trava do ambiente de teste: outra corrida, da integração ou do e2e, está usando este ambiente. Espero ela terminar (${caminho}).\n`)
  }
  const inicio = Date.now()
  const dono = spawn('flock', [caminho, 'cat'], { stdio: ['pipe', 'pipe', 'inherit'] })
  await esperarAVez(dono, caminho)
  // Guardada já: o dono que morrer antes do `soltar` não o deixa esperando por uma saída que já passou.
  const saiu = once(dono, 'exit')
  if (ocupada) process.stdout.write(`\n✓ a vez do ambiente de teste chegou depois de ${String(Math.round((Date.now() - inicio) / 1000))} s.\n`)

  // O dono não segura o processo aberto: a corrida que acaba sem o `soltar` sai, e a entrada fechada o leva junto.
  dono.stdout.destroy()
  dono.unref()
  process.env[VARIAVEL_DO_DONO_DA_TRAVA] = String(dono.pid)

  return async () => {
    dono.ref()
    dono.stdin.end()
    await saiu
  }
}
