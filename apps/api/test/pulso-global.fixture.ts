/**
 * `pulso_da_api` e `indisponibilidade` são globais, sem escola, e dois tipos de teste mexem nelas: o que sobe a API de verdade (o `main.ts`, nos contêineres do compose), que
 * pulsa e grava como queda o tempo desde o pulso que o banco tinha, e o que apaga as quedas para a tentativa que fabrica não receber tempo de volta. Os dois guardam as duas
 * **antes**, e chamam a devolução **no fim** (quem sobe a API, depois de parar os contêineres: de pé, eles pulsariam de novo): saem as quedas que não existiam, voltam com o mesmo
 * id as que foram apagadas, e o pulso volta ao instante que tinha. Os instantes vão e voltam em texto, para não perder os microssegundos. A queda volta com `id`, `inicio` e `fim`,
 * as três colunas que a tabela tem: coluna nova em `indisponibilidade` precisa entrar aqui, senão a queda apagada volta com o valor padrão dela, sem aviso.
 *
 * Conta com a linha única do pulso, que a migration semeia: com a tabela vazia na hora de guardar, a linha que o teste criar fica. E **só roda contra o banco de teste**, um
 * arquivo por vez (`fileParallelism: false`, em `vitest.config.ts`): a devolução apaga toda queda que não existia na hora de guardar, inclusive a que outro processo grave em
 * paralelo, então nunca num banco de desenvolvimento compartilhado nem num que tenha dado de verdade.
 */
export async function guardarOPulso(banco: { query: (texto: string, valores?: unknown[]) => Promise<{ rows: unknown[] }> }): Promise<() => Promise<void>> {
  const quedas = (await banco.query('select id, inicio::text as inicio, fim::text as fim from indisponibilidade')).rows as Array<{ id: string; inicio: string; fim: string }>
  const ids = quedas.map(({ id }) => id)
  const pulsos = (await banco.query('select ultimo_em::text as ultimo_em from pulso_da_api')).rows as Array<{ ultimo_em: string }>
  return async () => {
    await banco.query('delete from indisponibilidade where id <> all($1::uuid[])', [ids])
    await banco.query('insert into indisponibilidade (id, inicio, fim) select * from unnest($1::uuid[], $2::timestamptz[], $3::timestamptz[]) on conflict (id) do nothing', [
      ids,
      quedas.map(({ inicio }) => inicio),
      quedas.map(({ fim }) => fim),
    ])
    for (const { ultimo_em } of pulsos) await banco.query('update pulso_da_api set ultimo_em = $1::timestamptz', [ultimo_em])
  }
}
