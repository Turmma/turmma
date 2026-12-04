// O vizinho que a guarda não pode calar nem acusar: importa o tipo e a função do core, chama, repassa e cita o nome. `function envioDaTentativa` só neste comentário.
import type { TentativaDoEnvio } from '@educa/core'
import { envioDaTentativa } from '@educa/core'

export { envioDaTentativa as entrega } from '@educa/core'

export const texto = 'function envioDaTentativa()'

export function ler(tentativa: TentativaDoEnvio): unknown {
  const { envio } = envioDaTentativa(tentativa, 'aberta', null)
  return { envio, envioDaTentativa: envio, outraRegra: () => envio }
}

export async function carregar(): Promise<unknown> {
  const { envioDaTentativa } = await import('@educa/core')
  return envioDaTentativa
}
