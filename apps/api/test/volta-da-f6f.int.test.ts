import { citacaoSchema, conteudoDeAtividadeSchema, parametrosDeFerramentaSchema, type ConteudoDeAtividade, type Discursiva } from '@educa/shared'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { z } from 'zod'
import { MedidorDeTeste } from '../../../tools/testes/metricas.ts'
import { alunosComSessao, aplicarAtividade, aprovarOLote, conteudoDeTeste, criarAtividade, encerrarAtividade, responderProva, rotasDaAtividade, type RotasDaAtividade } from './atividade.fixture.js'
import { corrigirDiscursiva, DISCURSIVA_DE_TESTE, escreverRedacaoAMao, NIVEIS_DE_TESTE } from './discursiva.fixture.js'
import { execucaoTerminada, montarEscolaComAssistente, type EscolaComAssistente } from './escola-assistente.fixture.js'
import { FilaDeIa } from './fila-de-ia.fixture.js'
import { SessaoFixtures, type TestSessao } from './sessao.fixture.js'
import { chamar, type TestApi } from './test-api.js'

/**
 * Voltar o código depois da F6f (assistente-e-papel-na-discursiva, 8.0; Tech Spec §7c): roda os três blocos de SQL que a pessoa de plantão copia do `docs/runbook.md`. O cartão Rubrica roda de verdade, na fila de IA com o
 * adaptador falso. **Os blocos agem sobre o banco de teste inteiro**, como em produção agiriam sobre todas as escolas; as contagens daqui são as da escola montada. Tudo sintético.
 *
 * **Atenção: este arquivo apaga aplicações, artefatos e execuções do banco de teste inteiro**, não só da escola que monta. Só se roda sozinho no banco: a integração corre um arquivo por vez (`fileParallelism: false`), e não se roda com outro
 * processo, agente ou revisor, usando o mesmo banco de teste.
 */

const MIN = 60_000

/** O conteúdo de mensagem do Assistente como o código anterior o lê: o de hoje, sem a proposta `rubrica`. */
const conteudoDeAntesSchema = z.discriminatedUnion('tipo', [
  z.strictObject({ tipo: z.literal('texto'), texto: z.string().min(1).max(8000), citacoes: z.array(citacaoSchema) }),
  z.strictObject({
    tipo: z.literal('proposta_de_ferramenta'),
    texto: z.string().min(1).max(1000),
    proposta: z.strictObject({ ferramenta: z.enum(['atividade_objetiva', 'plano_de_aula']), parametros: parametrosDeFerramentaSchema }),
  }),
])

/** O texto em que o bloco do runbook transforma a proposta de rubrica. */
const TEXTO_NO_LUGAR_DA_PROPOSTA = 'Aqui o Assistente ofereceu a ferramenta Rubrica, que não está disponível agora.'

/** O bloco de SQL do runbook que abre com o marcador, que existe **uma vez só**: o que se copia é o que está provado. */
function blocoDoRunbook(marcador: string): string {
  const runbook = readFileSync(fileURLToPath(new URL('../../../docs/runbook.md', import.meta.url)), 'utf8')
  const achados = [...runbook.matchAll(new RegExp('```sql\\n-- ' + marcador + '[^\\n]*\\n([\\s\\S]*?)```', 'gu'))]
  if (achados.length !== 1) throw new Error(`o runbook deveria ter o bloco "${marcador}" uma vez, e tem ${String(achados.length)}`)
  return achados[0]?.[1] ?? ''
}

describe('voltar o código depois da F6f', () => {
  const bancada = new SessaoFixtures()
  const medidor = new MedidorDeTeste()
  let fila: FilaDeIa
  let api: TestApi
  let rotas: RotasDaAtividade
  let c: EscolaComAssistente
  let ela: TestSessao

  const sql = async <Registro extends Record<string, unknown>>(texto: string, valores: unknown[] = []): Promise<Registro[]> => (await bancada.pool.query(texto, valores)).rows as Registro[]
  const daEscola = async (consulta: string): Promise<number> => Number((await sql<{ count: string }>(consulta, [c.escolaId]))[0]?.count)
  const noPapel = () => {
    const abre = new Date(Date.now() + 24 * 60 * MIN)
    return { modo: 'papel_foto', versoes: 1, janela: { abreEm: abre.toISOString(), fechaEm: new Date(abre.getTime() + 90 * MIN).toISOString() }, embaralhar: { questoes: false, alternativas: false } }
  }
  const mista = (discursiva: Discursiva): ConteudoDeAtividade => conteudoDeAtividadeSchema.parse({ ...conteudoDeTeste(c.materialId, `Mista sintética ${randomUUID()}`, [0, 1, 2]), discursivas: [discursiva] })

  /** A aplicação no papel com a aluna presente (as objetivas em branco), encerrada: o lote nasce pendente. */
  async function encerradaNoPapel(artefatoId: string, objetivas: number): Promise<string> {
    const id = await aplicarAtividade(rotas, c.professora, artefatoId, c.turma, true, noPapel())
    const marcas = Array.from({ length: objetivas }, (_, indice) => ({ posicao: indice + 1, marca: 'branco' }))
    expect((await rotas.pedir(c.professora, 'PUT', `/v1/atividades-aplicadas/${id}/papel/alunos/${ela.usuarioId}/respostas`, { marcas })).status).toBe(204)
    expect(await encerrarAtividade(rotas, c.professora, id)).not.toBeNull()
    return id
  }
  const lancar = async (id: string, numero: number): Promise<void> => {
    expect((await rotas.pedir(c.professora, 'PUT', `/v1/atividades-aplicadas/${id}/papel/alunos/${ela.usuarioId}/discursivas/${String(numero)}`, { niveis: NIVEIS_DE_TESTE, devolutiva: null })).status).toBe(200)
  }

  /** Um artefato que aponta para outro pela origem, sem discursiva nenhuma: só a origem o leva. */
  async function filhoDe(origemId: string): Promise<string> {
    const conteudo = { ...conteudoDeTeste(c.materialId, `Filho sintético ${randomUUID()}`), adaptacao: { tipos: ['fonte_ampliada'] } }
    const [filho] = await sql<{ id: string }>(
      `insert into artefato (escola_id, ano_letivo_id, turma_id, disciplina_id, tipo, titulo, conteudo, origem_id, criado_por) values ($1, $2, $3, $4, 'atividade_objetiva', $5, $6, $7, $8) returning id`,
      [c.escolaId, c.anoLetivoId, c.turma, c.quimica, conteudo.titulo, JSON.stringify(conteudo), origemId, c.professora.usuarioId],
    )
    return filho?.id ?? ''
  }

  beforeAll(async () => {
    fila = await FilaDeIa.subir(medidor.medidor, {})
    api = fila.api
    rotas = rotasDaAtividade(api)
    c = await montarEscolaComAssistente(api, bancada)
    ;[ela] = (await alunosComSessao(bancada, c, c.turma, ['Aluna Sintética da Volta'])) as [TestSessao]
  })

  afterAll(async () => {
    await fila.ociosa()
    await fila.fechar()
    await bancada.fechar()
    await medidor.encerrar()
  })

  it('o runbook não repete título de seção', () => {
    const titulos = readFileSync(fileURLToPath(new URL('../../../docs/runbook.md', import.meta.url)), 'utf8').split('\n').filter((linha) => linha.startsWith('## '))
    expect(titulos.filter((titulo, indice) => titulos.indexOf(titulo) !== indice)).toEqual([])
  })

  it('a lista traz primeiro a aprovada; o bloco apaga as aplicações no papel com discursiva, os artefatos com página citada ou de rubrica (e os que vêm deles), as execuções, o consumo e o job; a só objetiva e o resto da escrita à mão ficam', async () => {
    // A mista sem página citada: no papel, ainda pendente (sai), e online, respondida e aprovada (fica). **Criada antes da redação**: o id dela é o menor, então só o `order by` da lista põe a aprovada na frente.
    const semCitacao = await criarAtividade(bancada, c, { conteudo: mista(DISCURSIVA_DE_TESTE) })
    const mistaNoPapel = await encerradaNoPapel(semCitacao, 3)
    await lancar(mistaNoPapel, 4)
    const mistaOnline = await aplicarAtividade(rotas, c.professora, semCitacao, c.turma)
    await responderProva(rotas, ela, mistaOnline, [0, 1, 2], false)
    expect((await rotas.escrever(ela, mistaOnline, 4, 'Texto sintético da mista.', 1)).status).toBe(200)
    await encerrarAtividade(rotas, c.professora, mistaOnline)
    await corrigirDiscursiva(rotas, bancada, c.professora, mistaOnline, 4, ela)
    await aprovarOLote(rotas, c.professora, mistaOnline)

    // A redação escrita à mão: no papel, aprovada pelo lote (sai a aplicação, fica o artefato), e online (fica).
    const aMao = await escreverRedacaoAMao(api, c)
    const redacaoNoPapel = await encerradaNoPapel(aMao, 0)
    await lancar(redacaoNoPapel, 1)
    await aprovarOLote(rotas, c.professora, redacaoNoPapel)
    const redacaoOnline = await aplicarAtividade(rotas, c.professora, aMao, c.turma)

    // A discursiva com a página citada, online e respondida, e o filho e o neto dela pela origem: sai tudo.
    const comCitacao = await criarAtividade(bancada, c, { conteudo: mista({ ...DISCURSIVA_DE_TESTE, citacao: { materialId: c.materialId, pagina: 1, trecho: 'Trecho sintético do material' } }) })
    const citadaOnline = await aplicarAtividade(rotas, c.professora, comCitacao, c.turma)
    await responderProva(rotas, ela, citadaOnline, [0, 1, 2], false)
    expect((await rotas.escrever(ela, citadaOnline, 4, 'Texto sintético da citada.', 1)).status).toBe(200)
    expect(await encerrarAtividade(rotas, c.professora, citadaOnline)).not.toBeNull()
    await filhoDe(await filhoDe(comCitacao))

    // A conversa (antes do job que fica sem processar, para a fila poder ficar ociosa): a proposta de rubrica, que o código anterior não lê, e a de atividade, que ele lê.
    const conversar = async (texto: string): Promise<Record<string, unknown>> => {
      const enviado = await chamar(api.url, 'POST', '/v1/assistente/mensagens', await c.professora.tokenNovo(), { texto, turmaId: c.turma, disciplinaId: c.quimica, chaveEnvio: randomUUID() })
      expect(enviado.status).toBe(202)
      return (await execucaoTerminada(api, c.professora, String(enviado.corpo['execucaoId']))).resultado?.mensagem ?? {}
    }
    const propostaDeRubrica = await conversar('me dá uma rubrica pra uma questão discursiva')
    expect(propostaDeRubrica).toMatchObject({ tipo: 'proposta_de_ferramenta', proposta: { ferramenta: 'rubrica' } })
    const propostaDeAtividade = await conversar('monta uma atividade de estequiometria')
    expect(propostaDeAtividade).toMatchObject({ proposta: { ferramenta: 'atividade_objetiva' } })
    const conteudoDa = async (mensagem: Record<string, unknown>): Promise<unknown> => (await sql<{ conteudo: unknown }>('select conteudo from mensagem_agente where escola_id = $1 and id = $2', [c.escolaId, mensagem['id']]))[0]?.conteudo
    const atividadeAntes = await conteudoDa(propostaDeAtividade)
    const rubricaAntes = await conteudoDa(propostaDeRubrica)

    // O cartão Rubrica, pela rota. A citação sai do artefato, como ele nasce na escola sem material: o que o leva é ser de rubrica.
    const pedido = await chamar(api.url, 'POST', '/v1/ferramentas/rubrica/gerar', await c.professora.tokenNovo(), { turmaId: c.turma, disciplinaId: c.quimica, formato: 'discursiva', enunciado: 'Explique o que é o reagente limitante de uma reação química.', niveis: 3, chaveEnvio: randomUUID() })
    expect(pedido.status).toBe(202)
    const execucao = await execucaoTerminada(api, c.professora, String(pedido.corpo['execucaoId']))
    expect(execucao).toMatchObject({ estado: 'concluida' })
    const daRubrica = execucao.resultado?.artefatoId ?? ''
    await sql(`update artefato set conteudo = conteudo #- '{discursivas,0,citacao}' where id = $1`, [daRubrica])
    const rubricaOnline = await aplicarAtividade(rotas, c.professora, daRubrica, c.turma)
    // Um pedido de rubrica que o worker não terminou: a execução pendente e o job já publicado.
    const [pendente] = await sql<{ id: string }>(
      `insert into execucao_agente (escola_id, ano_letivo_id, funcao, tarefa, solicitada_por, chave_envio, estado, entrada) select escola_id, ano_letivo_id, funcao, tarefa, solicitada_por, gen_random_uuid(), 'pendente', entrada from execucao_agente where id = $1 returning id`,
      [pedido.corpo['execucaoId']],
    )
    await sql(`insert into job_registro (escola_id, fila, prioridade, tipo, dados, estado) values ($1, 'ferramenta', 1, 'ia.executar', $2, 'publicado')`, [c.escolaId, JSON.stringify({ execucaoId: pendente?.id })])

    // A só objetiva no papel, aprovada: não é tocada.
    const soObjetiva = await criarAtividade(bancada, c)
    const objetivaNoPapel = await encerradaNoPapel(soObjetiva, 5)
    await aprovarOLote(rotas, c.professora, objetivaNoPapel)

    const consumoDaRubrica = `select count(*) from consumo_ia where escola_id = $1 and tarefa = 'gerar_rubrica'`
    expect(await daEscola(consumoDaRubrica)).toBeGreaterThan(0)

    const listadas = (await sql<{ escola_id: string; atividade_aplicada_id: string; com_correcao_aprovada: boolean }>(blocoDoRunbook('volta-da-f6f: lista'))).filter((linha) => linha.escola_id === c.escolaId)
    expect(listadas[0]).toEqual({ escola_id: c.escolaId, atividade_aplicada_id: redacaoNoPapel, com_correcao_aprovada: true })
    expect(listadas.slice(1).map((linha) => linha.com_correcao_aprovada)).toEqual([false, false, false])
    expect(listadas.map((linha) => linha.atividade_aplicada_id).sort()).toEqual([redacaoNoPapel, mistaNoPapel, citadaOnline, rubricaOnline].sort())
    const restantes = async (): Promise<number> => Number((await sql<{ count: string }>(blocoDoRunbook('confere-a-volta-da-f6f')))[0]?.count)
    expect(await restantes()).toBeGreaterThan(0)

    await sql(blocoDoRunbook('volta-da-f6f: bloco'))

    expect(await restantes()).toBe(0)
    // A proposta de rubrica que sobrasse aparece na consulta de conferência, e o bloco rodado de novo a converte.
    await sql('update mensagem_agente set conteudo = $3 where escola_id = $1 and id = $2', [c.escolaId, propostaDeRubrica['id'], JSON.stringify(rubricaAntes)])
    expect(await restantes()).toBe(1)
    await sql(blocoDoRunbook('volta-da-f6f: bloco'))
    expect(await restantes()).toBe(0)
    // A proposta de rubrica ficou como texto, sem a pergunta; a de atividade, como estava; e a página da conversa abre.
    expect(await conteudoDa(propostaDeRubrica)).toStrictEqual({ tipo: 'texto', texto: TEXTO_NO_LUGAR_DA_PROPOSTA, citacoes: [] })
    // O texto conferido é o que o bloco grava.
    expect(blocoDoRunbook('volta-da-f6f: bloco')).toContain(`'${TEXTO_NO_LUGAR_DA_PROPOSTA}'`)
    // Cada mensagem do Assistente da escola é lida pelo esquema de antes, que não conhece a proposta `rubrica`.
    expect(conteudoDeAntesSchema.safeParse(rubricaAntes).success).toBe(false)
    const doAssistente = await sql<{ conteudo: unknown }>(`select conteudo from mensagem_agente where escola_id = $1 and autor = 'agente'`, [c.escolaId])
    expect(doAssistente).toHaveLength(2)
    for (const { conteudo } of doAssistente) expect(conteudoDeAntesSchema.safeParse(conteudo).success).toBe(true)
    expect(await conteudoDa(propostaDeAtividade)).toStrictEqual(atividadeAntes)
    const conversaDepois = await chamar(api.url, 'GET', '/v1/assistente/conversa', await c.professora.tokenNovo())
    expect(conversaDepois.status).toBe(200)
    const idsDe = async (tabela: 'artefato' | 'atividade_aplicada'): Promise<string[]> => (await sql<{ id: string }>(`select id from ${tabela} where escola_id = $1`, [c.escolaId])).map((linha) => linha.id).sort()
    expect(await idsDe('artefato')).toEqual([aMao, semCitacao, soObjetiva].sort())
    expect(await idsDe('atividade_aplicada')).toEqual([redacaoOnline, mistaOnline, objetivaNoPapel].sort())
    expect(await daEscola(`select count(*) from execucao_agente where escola_id = $1 and tarefa = 'gerar_rubrica'`)).toBe(0)
    expect(await daEscola(consumoDaRubrica)).toBe(0)
    expect(await sql('select estado from job_registro where escola_id = $1 and dados ->> $2 = $3', [c.escolaId, 'execucaoId', pendente?.id])).toEqual([{ estado: 'concluido' }])
    // O que ficou está inteiro: os lotes aprovados da mista online e da só objetiva, e a correção do professor na online.
    expect((await sql<{ atividade_aplicada_id: string; estado: string }>(`select atividade_aplicada_id, estado from entrega where escola_id = $1 and tipo = 'lote_de_correcao'`, [c.escolaId])).sort((x, y) => x.atividade_aplicada_id.localeCompare(y.atividade_aplicada_id))).toEqual(
      [mistaOnline, objetivaNoPapel].sort((x, y) => x.localeCompare(y)).map((atividade_aplicada_id) => ({ atividade_aplicada_id, estado: 'aprovada' })),
    )
    expect(await daEscola('select count(*) from correcao_discursiva where escola_id = $1')).toBe(1)
  })
})
