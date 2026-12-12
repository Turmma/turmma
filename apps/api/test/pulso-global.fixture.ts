import { urlDoBancoDeTeste } from '../../../tools/testes/integracao.setup.ts'
import type { TestApi } from './test-api.js'

export interface BancoDoPulso {
  query: (texto: string, valores?: unknown[]) => Promise<{ rows: unknown[] }>
}

/**
 * Recusa o banco que não se chama como o de teste, antes de ler ou apagar qualquer linha. **Não separa o compose de teste do de desenvolvimento**: os dois bancos têm o mesmo nome
 * (`POSTGRES_BANCO`, do `.env.example`), e por dentro do Postgres a porta é a mesma. O que separa os dois é a URL do pool, que quem chama monta com `urlDoBancoDeTeste`.
 */
async function exigirOBancoDeTeste(banco: BancoDoPulso): Promise<void> {
  const esperado = new URL(urlDoBancoDeTeste()).pathname.slice(1)
  const [linha] = (await banco.query('select current_database() as nome')).rows as Array<{ nome: string }>
  if (linha?.nome !== esperado) throw new Error(`o pulso e as quedas só se apagam no banco de teste (${esperado}), e o banco é ${String(linha?.nome)}`)
}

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
export async function guardarOPulso(banco: BancoDoPulso): Promise<() => Promise<void>> {
  await exigirOBancoDeTeste(banco)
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

/**
 * Tira do caminho toda queda registrada, a que o banco de teste já tinha inclusive: ela devolveria tempo à tentativa que o caso fabrica (regra 80, item 6). Só depois de {@link guardarOPulso}, que
 * é quem as devolve. Não mexe no pulso: o arquivo que depende da lacuna aberta o renova antes de cada caso ou pedido.
 */
export async function tirarAsQuedas(banco: BancoDoPulso): Promise<void> {
  await exigirOBancoDeTeste(banco)
  await banco.query('delete from indisponibilidade')
}

/**
 * O `afterAll` de quem subiu a API e guardou o pulso: fecha a API e **então** devolve (de pé, ela pulsaria de novo). A devolução roda mesmo que o `close` lance, e com a API que não chegou a
 * subir (`beforeAll` falhado antes dela) ou sem nada guardado.
 */
export async function fecharEDevolverOPulso(api: { app: { close: () => Promise<unknown> } } | undefined, devolver: (() => Promise<void>) | undefined): Promise<void> {
  try {
    await api?.app.close()
  } finally {
    await devolver?.()
  }
}

/** A API que o `beforeAll` subiu, para o caso usar. O arquivo a declara `TestApi | undefined`: ela fica sem valor se o `beforeAll` falhar antes, e é o {@link fecharEDevolverOPulso} que conta com isso. */
export function apiDePe(api: TestApi | undefined): TestApi {
  if (api === undefined) throw new Error('a API de teste não subiu')
  return api
}
