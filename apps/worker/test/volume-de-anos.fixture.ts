import { expect } from 'vitest'

/** Quantos anos letivos o volume põe: 400 escolas inventadas, cinco anos cada. */
export const ANOS_DO_VOLUME = 2000

/**
 * Os anos letivos de uma plataforma com escolas, para o `EXPLAIN` que junta o `ano_letivo`: com a tabela só com o que as outras suítes deixaram, o plano dependeria do banco acumulado
 * (`tasks/correcoes/2026-12-04-explain-com-volume-na-juncao.md`). Roda o `analyze` e **exige que o volume tenha entrado**. Só na transação que o chamador desfaz, com as FKs e os gatilhos desligados dali em diante.
 */
export async function semearAnosDoVolume(cliente: { query: (texto: string) => Promise<{ rowCount: number | null }> }): Promise<void> {
  await cliente.query('set local session_replication_role = replica')
  const anos = await cliente.query(
    `insert into ano_letivo (escola_id, ano, inicio, fim, situacao)
     select escola.id, 2015 + n, make_date(2015 + n, 2, 1), make_date(2015 + n, 12, 15), 'encerrado' from (select gen_random_uuid() as id from generate_series(1, 400)) as escola cross join generate_series(0, 4) as n`,
  )
  expect(anos.rowCount).toBe(ANOS_DO_VOLUME)
  await cliente.query('analyze ano_letivo')
}
