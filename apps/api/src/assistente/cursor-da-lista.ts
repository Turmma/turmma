import { DomainException } from '@educa/core'
import { ErrorCode } from '@educa/shared'
import { z } from 'zod'

/** Onde uma página da lista de conversas parou: a data da última conversa dela, em UTC e com microssegundos, e o id. */
export interface PosicaoNaLista {
  readonly atualizadaEm: string
  readonly id: string
}

// A data é conferida como data de calendário antes de ir ao banco: a que o Postgres recusasse viraria erro 500. O ano
// zero passa no formato e o banco não o aceita.
const posicaoSchema = z.tuple([z.iso.datetime({ precision: 6 }).refine((data) => !data.startsWith('0000')), z.uuid()])

export function writeCursor({ atualizadaEm, id }: PosicaoNaLista): string {
  return Buffer.from(JSON.stringify([atualizadaEm, id])).toString('base64url')
}

/** O cursor chega do cliente: o que não é o que `writeCursor` escreve é `ENTRADA_INVALIDA`. */
export function readCursor(cursor: string): PosicaoNaLista {
  let valor: unknown
  try {
    valor = JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8'))
  } catch {
    throw new DomainException(ErrorCode.ENTRADA_INVALIDA)
  }
  const lido = posicaoSchema.safeParse(valor)
  if (!lido.success) throw new DomainException(ErrorCode.ENTRADA_INVALIDA)
  const [atualizadaEm, id] = lido.data
  return { atualizadaEm, id }
}
