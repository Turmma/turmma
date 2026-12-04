import type { EnvioDaTentativa, EstadoDeAtividadeAplicada } from '@educa/shared'

/** O que da tentativa lida diz a entrega. `agora` é o `now()` do banco na mesma leitura. */
export interface TentativaDoEnvio {
  readonly enviadaEm: Date | null
  readonly envio: EnvioDaTentativa | null
  readonly agora: Date
}

/** Passou do limite: `agora` é o `now()` do banco na mesma leitura, e o limite em si ainda vale (um minuto antes grava; depois, não). */
export function venceu(limite: Date | null, agora: Date): boolean {
  return limite !== null && agora.getTime() > limite.getTime()
}

/**
 * O que a tentativa é para quem lê (avaliacao-e-correcao, Tech Spec §5.5): **vencida sem envio conta como enviada em toda leitura**, com o limite como hora, e `envio = 'limite'`; quem a
 * grava de verdade é o encerramento da aplicação (`registrarVencidas`). A enviada diz como (`aluno` quando a linha não tem outro); a atividade que o professor encerrou antes de ela enviar diz `encerramento`, sem
 * `enviadaEm`. A em andamento não diz nada. **A da prova no papel** (`envio = 'papel'`) diz `papel` e **não diz a hora**: ela nasce enviada, na hora em que o professor leu a folha, e essa hora não é do aluno (prova-no-papel, Tech Spec §7b: sem `enviadaEm`).
 *
 * `limite` é o efetivo da tentativa (`limiteDaTentativa`), calculado por quem chama; `null` quando ela não tem limite.
 */
export function envioDaTentativa(tentativa: TentativaDoEnvio, estado: EstadoDeAtividadeAplicada, limite: Date | null): { enviadaEm: Date | null; envio: EnvioDaTentativa | null } {
  if (tentativa.envio === 'papel') return { enviadaEm: null, envio: 'papel' }
  if (tentativa.enviadaEm !== null) return { enviadaEm: tentativa.enviadaEm, envio: tentativa.envio ?? 'aluno' }
  if (estado === 'encerrada') return { enviadaEm: null, envio: 'encerramento' }
  if (limite !== null && venceu(limite, tentativa.agora)) return { enviadaEm: limite, envio: 'limite' }
  return { enviadaEm: null, envio: null }
}
