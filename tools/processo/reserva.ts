// A faixa de números de migration que cada spec reserva no `tasks.md` (`**Migrations reservadas:** 0083 a 0085`, ou
// `nenhuma`), e o cruzamento entre as dos andares. Aqui só se lê e se acha: recusar é de quem usa a reserva.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Andar } from './maquina.ts'
import { PREFIXO_DA_BRANCH_DE_SPEC, SUFIXO_DA_LINHA } from './quadro.ts'

export interface FaixaDeMigrations {
  de: number
  ate: number
}

export interface Reserva extends FaixaDeMigrations {
  funcionalidade: string
}

/** `0083 a 0085`, ou um número só. `null` no que não é nem um nem outro. */
function faixaDe(valor: string): FaixaDeMigrations | null {
  const achado = /^(\d{4})(?: a (\d{4}))?$/.exec(valor)
  return achado === null ? null : { de: Number(achado[1]), ate: Number(achado[2] ?? achado[1]) }
}

/**
 * `null`: a linha não existe, ou diz `nenhuma`. Linha que não se lê é erro, e não "sem reserva": ler calado deixaria a
 * faixa cruzada passar.
 */
export function lerReserva(conteudoTasks: string, origem = 'tasks.md'): FaixaDeMigrations | null {
  const valor = /^\*\*Migrations reservadas:\*\*(.*)$/m.exec(conteudoTasks)?.[1]?.trim()
  if (valor === undefined || /^nenhuma\b/.test(valor)) return null
  const faixa = faixaDe(valor)
  if (faixa === null || faixa.de > faixa.ate) throw new Error(`reserva de migrations ilegível em ${origem}: "${valor}"`)
  return faixa
}

/** A reserva de cada spec aberta, lida do `tasks.md` no andar dela (a linha tem a mesma lista, e não conta). */
export function reservasDosAndares(andares: readonly Andar[]): Reserva[] {
  return andares
    .filter((andar) => andar.branch.startsWith(PREFIXO_DA_BRANCH_DE_SPEC) && !andar.branch.includes(SUFIXO_DA_LINHA))
    .flatMap((andar) => {
      const funcionalidade = andar.branch.slice(PREFIXO_DA_BRANCH_DE_SPEC.length)
      const caminho = join(andar.pasta, 'tasks', `prd-${funcionalidade}`, 'tasks.md')
      const faixa = existsSync(caminho) ? lerReserva(readFileSync(caminho, 'utf8'), caminho) : null
      return faixa === null ? [] : [{ funcionalidade, ...faixa }]
    })
}

export const seCruzam = (uma: FaixaDeMigrations, outra: FaixaDeMigrations) => uma.de <= outra.ate && outra.de <= uma.ate

export function faixasCruzadas(reservas: readonly Reserva[]): [Reserva, Reserva][] {
  return reservas.flatMap((uma, indice) => reservas.slice(indice + 1).filter((outra) => seCruzam(uma, outra)).map((outra): [Reserva, Reserva] => [uma, outra]))
}
