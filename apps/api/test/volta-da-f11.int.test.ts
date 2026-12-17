import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { SessaoFixtures } from './sessao.fixture.js'

/**
 * Voltar o código depois da 4.0 de agentes (Tech Spec §7c, "Migration e volta"): roda o bloco de SQL que a pessoa de plantão copia do `docs/runbook.md`, "Voltar o código depois da agentes 4.0". O código anterior só lê a suspensão da
 * coordenação (`suspensao_de_funcao`), e a lista diz **que função, em que escola**, a volta reabriria: a que a Turmma mantém suspensa e nenhuma outra suspensão segura. Tudo sintético.
 *
 * O bloco lê o banco de teste inteiro, como em produção leria todas as escolas, e a suspensão "em todas" vira uma linha por escola existente: as contagens daqui filtram as três escolas do caso, e a do total é contra `count(*) from escola`.
 */

/** O bloco de SQL do runbook que abre com o marcador, que existe **uma vez só**: o que se copia é o que está provado. */
function blocoDoRunbook(marcador: string): string {
  const runbook = readFileSync(fileURLToPath(new URL('../../../docs/runbook.md', import.meta.url)), 'utf8')
  const achados = [...runbook.matchAll(new RegExp('```sql\\n-- ' + marcador + '[^\\n]*\\n([\\s\\S]*?)```', 'gu'))]
  if (achados.length !== 1) throw new Error(`o runbook deveria ter o bloco "${marcador}" uma vez, e tem ${String(achados.length)}`)
  return achados[0]?.[1] ?? ''
}

interface ItemDaLista extends Record<string, unknown> {
  funcao: string
  escola_id: string
  em_todas: boolean
}

describe('voltar o código depois da 4.0 de agentes', () => {
  const bancada = new SessaoFixtures()
  const sql = async <Registro extends Record<string, unknown>>(texto: string, valores: unknown[] = []): Promise<Registro[]> => (await bancada.pool.query(texto, valores)).rows as Registro[]
  /** As funções que os casos suspendem em todas: o `afterEach` desfaz só a linha global dessas. */
  const FUNCOES_DO_ARQUIVO = ['adaptacao', 'resumo_e_alerta', 'classificacao_do_material', 'sinais_para_o_professor', 'correcao_de_objetiva', 'tutor_com_o_aluno']
  let escolas: string[] = []
  const coordenadores: Record<string, string> = {}

  beforeAll(async () => {
    escolas = [await bancada.escola('Escola sintética 1 da volta'), await bancada.escola('Escola sintética 2 da volta'), await bancada.escola('Escola sintética 3 da volta')]
    for (const escolaId of escolas) coordenadores[escolaId] = (await bancada.sessao(escolaId, 'coordenador')).usuarioId
  })

  /** A linha global alcança as outras suítes: nunca fica depois do caso. */
  afterEach(async () => {
    await sql('delete from suspensao_pela_turmma where (escola_id is null and funcao = any($2::text[])) or escola_id = any($1::uuid[])', [escolas, FUNCOES_DO_ARQUIVO])
    await sql('delete from suspensao_de_funcao where escola_id = any($1::uuid[])', [escolas])
  })

  afterAll(async () => {
    await bancada.fechar()
  })

  const daTurmma = (escolaId: string | null, funcao: string, retomada = false) =>
    sql(`insert into suspensao_pela_turmma (escola_id, funcao, motivo, suspensa_por, retomada_por, retomada_em) values ($1, $2, 'incidente', 'operador-teste', $3, ${retomada ? 'now()' : 'null'})`, [escolaId, funcao, retomada ? 'operador-teste' : null])
  const daCoordenacao = (escolaId: string, funcao: string) => sql('insert into suspensao_de_funcao (escola_id, funcao, suspensa_por) values ($1, $2, $3)', [escolaId, funcao, coordenadores[escolaId]])
  /** O que o bloco lista das três escolas do caso, em ordem. */
  const lista = async (): Promise<ItemDaLista[]> => (await sql<ItemDaLista>(blocoDoRunbook('volta-da-f11: lista'))).filter((linha) => escolas.includes(linha.escola_id))

  it('lista a da escola e a global, uma linha por função e escola; a retomada e a que a coordenação já segura ficam fora; retomadas ou suspensas pela coordenação, a lista fica vazia', async () => {
    const [um, dois, tres] = escolas as [string, string, string]
    // Só na escola 1: lista a escola 1, e não é em todas.
    await daTurmma(um, 'adaptacao')
    // Em todas: uma linha por escola existente, em todas as escolas do banco.
    await daTurmma(null, 'resumo_e_alerta')
    // Retomada: não reabre nada, e não aparece.
    await daTurmma(dois, 'tutor_com_o_aluno', true)
    // A da escola e a global da mesma função: uma linha só, marcada em todas.
    await daTurmma(um, 'classificacao_do_material')
    await daTurmma(null, 'classificacao_do_material')
    // A coordenação já suspendeu a mesma função na escola: o código anterior a respeita, e a escola sai da lista.
    await daTurmma(tres, 'correcao_de_objetiva')
    await daCoordenacao(tres, 'correcao_de_objetiva')
    await daTurmma(null, 'sinais_para_o_professor')
    await daCoordenacao(dois, 'sinais_para_o_professor')

    const antes = await lista()
    expect(antes.map((linha) => [linha.funcao, linha.escola_id, linha.em_todas])).toEqual(
      [
        ['adaptacao', um, false],
        ['classificacao_do_material', um, true],
        ['classificacao_do_material', dois, true],
        ['classificacao_do_material', tres, true],
        ['resumo_e_alerta', um, true],
        ['resumo_e_alerta', dois, true],
        ['resumo_e_alerta', tres, true],
        ['sinais_para_o_professor', um, true],
        ['sinais_para_o_professor', tres, true],
      ].toSorted((x, y) => String(x[0]).localeCompare(String(y[0])) || String(x[1]).localeCompare(String(y[1]))),
    )
    // A global de uma função que nenhum outro caso usa chega a todas as escolas do banco, uma linha por escola.
    const total = Number(
      (await sql<{ total: string }>("select count(*)::text as total from escola e where not exists (select 1 from suspensao_de_funcao c where c.escola_id = e.id and c.funcao = 'resumo_e_alerta' and c.retomada_em is null)"))[0]?.total,
    )
    expect((await sql(blocoDoRunbook('volta-da-f11: lista'))).filter((linha) => linha['funcao'] === 'resumo_e_alerta')).toHaveLength(total)

    // Depois: a Operação retoma a da escola 1 e as em todas, e a coordenação suspende a que a Turmma segurava sem ela.
    await sql("update suspensao_pela_turmma set retomada_por = 'operador-teste', retomada_em = now() where retomada_em is null and (escola_id is null or escola_id = $1) and funcao <> 'correcao_de_objetiva'", [um])
    expect(await lista()).toEqual([])
  })

  it('a suspensão da coordenação tira a escola da lista, e a da coordenação em outra função não tira', async () => {
    const [um, dois] = escolas as [string, string, string]
    await daTurmma(um, 'adaptacao')
    await daTurmma(dois, 'adaptacao')
    await daCoordenacao(um, 'resumo_e_alerta')
    expect((await lista()).map((linha) => [linha.funcao, linha.escola_id])).toEqual([['adaptacao', um], ['adaptacao', dois]].toSorted((x, y) => String(x[1]).localeCompare(String(y[1]))))
    await daCoordenacao(um, 'adaptacao')
    expect((await lista()).map((linha) => [linha.funcao, linha.escola_id])).toEqual([['adaptacao', dois]])
    await sql("update suspensao_de_funcao set retomada_por = suspensa_por, retomada_em = now() where escola_id = $1 and funcao = 'adaptacao'", [um])
    expect((await lista()).map((linha) => linha.escola_id).toSorted()).toEqual([um, dois].toSorted())
  })

  it('o runbook nomeia a seção, o bloco e o caso, e a lista é a primeira coisa antes de voltar', () => {
    const runbook = readFileSync(fileURLToPath(new URL('../../../docs/runbook.md', import.meta.url)), 'utf8')
    const secao = runbook.slice(runbook.indexOf('## Voltar o código depois da agentes 4.0 (rollback)'))
    expect(secao.split('\n## ')[0]).toContain('apps/api/test/volta-da-f11.int.test.ts')
    expect(secao.split('\n## ')[0]).toMatch(/retomar as da Turmma/i)
    expect(secao.split('\n## ')[0]).toMatch(/suspenda a função na Governança/)
  })
})
