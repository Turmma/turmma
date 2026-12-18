import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { SessaoFixtures } from './sessao.fixture.js'

/**
 * Voltar o código depois da 9.0 de agentes (Tech Spec §7c, "Migration e volta"): roda o bloco de SQL que a pessoa de plantão copia do `docs/runbook.md`, "Voltar o código depois da agentes 9.0". O código de antes da 8.0
 * conta como "sem resposta" só os `PASSAGEIROS`, e a lista diz **em que escola** a volta além da 9.0 esconderia a pergunta do Tutor cortada no limite. Só ids e contagens. Tudo sintético.
 */

/** O bloco de SQL do runbook que abre com o marcador, que existe **uma vez só**: o que se copia é o que está provado. */
function blocoDoRunbook(marcador: string): string {
  const runbook = readFileSync(fileURLToPath(new URL('../../../docs/runbook.md', import.meta.url)), 'utf8')
  const achados = [...runbook.matchAll(new RegExp('```sql\\n-- ' + marcador + '[^\\n]*\\n([\\s\\S]*?)```', 'gu'))]
  if (achados.length !== 1) throw new Error(`o runbook deveria ter o bloco "${marcador}" uma vez, e tem ${String(achados.length)}`)
  return achados[0]?.[1] ?? ''
}

interface ItemDaLista extends Record<string, unknown> {
  escola_id: string
  cortadas: string
}

describe('voltar o código depois da 9.0 de agentes', () => {
  const bancada = new SessaoFixtures()
  const sql = async <Registro extends Record<string, unknown>>(texto: string, valores: unknown[] = []): Promise<Registro[]> => (await bancada.pool.query(texto, valores)).rows as Registro[]
  let escolas: [string, string, string]

  beforeAll(async () => {
    escolas = [await bancada.escola('Escola sintética 1 da volta 9.0'), await bancada.escola('Escola sintética 2 da volta 9.0'), await bancada.escola('Escola sintética 3 da volta 9.0')]
  })

  afterAll(async () => {
    await bancada.fechar()
  })

  /** Uma execução que falhou, gravada à mão: o aluno só entra como `solicitada_por` quando a tarefa é a do Tutor (a rotina não tem pessoa). */
  async function falhou(escolaId: string, tarefa: 'turno_do_tutor' | 'propor_ferramenta', funcao: string, erro: string, quantas: number): Promise<void> {
    const pessoa = (await bancada.sessao(escolaId, tarefa === 'turno_do_tutor' ? 'aluno' : 'professor')).usuarioId
    const [ano] = await sql<{ id: string }>("insert into ano_letivo (escola_id, ano, inicio, fim, situacao) values ($1, 2025, '2025-02-01', '2025-12-15', 'encerrado') on conflict do nothing returning id", [escolaId])
    const anoLetivoId = ano?.id ?? (await sql<{ id: string }>('select id from ano_letivo where escola_id = $1 and ano = 2025', [escolaId]))[0]?.id
    await sql(
      `insert into execucao_agente (escola_id, ano_letivo_id, funcao, tarefa, solicitada_por, chave_envio, entrada, estado, erro, iniciada_em, criada_em, concluida_em)
       select $1, $7::uuid, $2, $3, $4, gen_random_uuid(), jsonb_build_object('tarefa', $3::text), 'falhou', $5, now(), now(), now() from generate_series(1, $6::int)`,
      [escolaId, funcao, tarefa, pessoa, erro, quantas, anoLetivoId],
    )
  }

  const lista = async (): Promise<[string, number][]> =>
    (await sql<ItemDaLista>(blocoDoRunbook('volta-da-9.0')))
      .filter((linha) => escolas.includes(linha.escola_id))
      .map((linha): [string, number] => [linha.escola_id, Number(linha.cortadas)])

  it('lista, por escola, só as perguntas do Tutor cortadas no limite: outro código, outra tarefa e escola sem corte ficam fora, e a lista só tem ids e contagens', async () => {
    const [um, dois, tres] = escolas
    await falhou(um, 'turno_do_tutor', 'tutor_com_o_aluno', 'LIMITE_DA_EXECUCAO', 2)
    await falhou(dois, 'turno_do_tutor', 'tutor_com_o_aluno', 'LIMITE_DA_EXECUCAO', 1)
    // Outro erro do mesmo Tutor e outra tarefa cortada: o professor delas segue vendo (o código antigo conta o passageiro) ou não é pergunta do aluno.
    await falhou(dois, 'turno_do_tutor', 'tutor_com_o_aluno', 'IA_INDISPONIVEL', 3)
    await falhou(tres, 'propor_ferramenta', 'conversa_e_ferramentas', 'LIMITE_DA_EXECUCAO', 4)

    expect((await lista()).toSorted(([x], [y]) => x.localeCompare(y))).toEqual(
      [
        [um, 2],
        [dois, 1],
      ].toSorted(([x], [y]) => String(x).localeCompare(String(y))),
    )
    // Nenhuma coluna a mais: nem o texto da pergunta, nem o aluno.
    const colunas = Object.keys((await sql<ItemDaLista>(blocoDoRunbook('volta-da-9.0')))[0] ?? {}).toSorted()
    expect(colunas).toEqual(['cortadas', 'escola_id'])
  })

  it('sem pergunta cortada nas escolas do caso, a lista delas é vazia', async () => {
    const [um] = escolas
    await falhou(um, 'turno_do_tutor', 'tutor_com_o_aluno', 'LIMITE_DA_EXECUCAO', 1)
    expect(await lista()).not.toEqual([])
    await sql("update execucao_agente set erro = 'IA_INDISPONIVEL' where escola_id = any($1::uuid[]) and erro = 'LIMITE_DA_EXECUCAO'", [escolas])
    expect(await lista()).toEqual([])
  })
})
