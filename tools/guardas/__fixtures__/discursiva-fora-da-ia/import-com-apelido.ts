import { correcaoDiscursiva as juizo } from '@educa/core'

export const juizos = (banco: { select: () => { from: (tabela: unknown) => unknown } }): unknown => banco.select().from(juizo)
