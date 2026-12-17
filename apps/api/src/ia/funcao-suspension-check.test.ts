import { InMemorySuspensoes, runInContext, type SuspensaoDeFuncao } from '@educa/core'
import { ErrorCode } from '@educa/shared'
import { randomUUID } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { FuncaoSuspensionCheck } from './funcao-suspension-check.js'

/** `estaSuspensa` é para quem segue sem a função (o encerrar e a correção do gabarito, correcao-e-atencao, 6.0): só a suspensão responde `true`; a consulta que falha sobe como erro. */
describe('a conferência de suspensão que responde em vez de recusar', () => {
  const escolaId = randomUUID()
  const naEscola = <Lido>(ler: () => Promise<Lido>): Promise<Lido> => runInContext({ requisicaoId: randomUUID(), escolaId }, ler)

  it('a função suspensa naquela escola responde `true`; a ativa, `false`', async () => {
    const suspensoes = new InMemorySuspensoes()
    const conferencia = new FuncaoSuspensionCheck(suspensoes)
    expect(await naEscola(() => conferencia.estaSuspensa('correcao_de_objetiva'))).toBe(false)
    suspensoes.suspender(escolaId, 'correcao_de_objetiva')
    expect(await naEscola(() => conferencia.estaSuspensa('correcao_de_objetiva'))).toBe(true)
  })

  it('a consulta da suspensão que falha não vira "suspensa" nem "ativa": sobe como `IA_INDISPONIVEL`', async () => {
    const forDoAr: SuspensaoDeFuncao = { estaSuspensa: () => Promise.reject(new Error('banco fora do ar (sintético)')), vigentes: () => Promise.resolve([]) }
    const conferencia = new FuncaoSuspensionCheck(forDoAr)
    await expect(naEscola(() => conferencia.estaSuspensa('correcao_de_objetiva'))).rejects.toMatchObject({ codigo: ErrorCode.IA_INDISPONIVEL })
  })
})
