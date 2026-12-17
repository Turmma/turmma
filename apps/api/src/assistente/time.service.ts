import { SuspensaoRepository, type Database } from '@educa/core'
import { timeResponseSchema, buildTime, type TimeResponse } from '@educa/shared'

/**
 * `GET /v1/time` (MVP, A2 e A5; D9, D32, D60; regra 70, item 5): os três agentes, as funções de cada um, a autonomia em
 * português comum e se a função está suspensa **nesta escola**. O que é fixo vem do catálogo `FUNCOES`, em código
 * (`buildTime`); do banco vem só a suspensão vigente, **pela porta** (`SuspensaoRepository`): `suspensa` é verdadeiro com qualquer
 * suspensão vigente da função, a da coordenação, a da Turmma na escola ou a da Turmma em todas (agentes, 2.0). Professor e
 * coordenação leem o mesmo, e nada aqui é dado de pessoa: a porta nunca devolve quem suspendeu.
 *
 * É por esta rota que a tela diz, na entrega pendente de uma função suspensa, que a função está suspensa: a entrega
 * traz a `funcao`, e o time, o `suspensa` dela.
 */
export class TimeService {
  constructor(private readonly banco: Database) {}

  async read(): Promise<TimeResponse> {
    const vigentes = await new SuspensaoRepository(this.banco).vigentes()
    return timeResponseSchema.parse(buildTime(new Set(vigentes.map((suspensao) => suspensao.funcao))))
  }
}
