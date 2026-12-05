/**
 * `pulso_da_api` e `indisponibilidade` são globais, sem escola, e a API de verdade (o `main.ts`, nos contêineres do compose) pulsa nelas: o primeiro pulso grava como queda o
 * tempo desde o pulso que o banco tinha, e a linha fica depois de o contêiner parar. Quem sobe a API de verdade num teste guarda as duas **antes** de subir, e chama a devolução
 * **depois** de parar os contêineres (de pé, eles pulsariam de novo): saem as quedas que não existiam, e o pulso volta ao instante que tinha, com os microssegundos.
 *
 * Conta com a linha única do pulso, que a migration semeia: com a tabela vazia na hora de guardar, a linha que o contêiner criar fica. E **só roda contra o banco de teste**:
 * a devolução apaga toda queda que não existia na hora de guardar, inclusive a que outro processo grave em paralelo, então nunca num banco de desenvolvimento compartilhado nem
 * num que tenha dado de verdade.
 */
export async function guardarOPulso(banco: { query: (texto: string, valores?: unknown[]) => Promise<{ rows: unknown[] }> }): Promise<() => Promise<void>> {
  const quedas = (await banco.query('select id from indisponibilidade')).rows as Array<{ id: string }>
  const pulsos = (await banco.query('select ultimo_em::text as ultimo_em from pulso_da_api')).rows as Array<{ ultimo_em: string }>
  return async () => {
    await banco.query('delete from indisponibilidade where id <> all($1::uuid[])', [quedas.map(({ id }) => id)])
    for (const { ultimo_em } of pulsos) await banco.query('update pulso_da_api set ultimo_em = $1::timestamptz', [ultimo_em])
  }
}
