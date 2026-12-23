import { conversasDoAssistenteResponseSchema } from '@educa/shared'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { MedidorDeTeste } from '../../../../../tools/testes/metricas.ts'
import { aprovarOLote, rotasDaAtividade, alunosComSessao, type RotasDaAtividade } from '../../../test/atividade.fixture.js'
import { corrigirDiscursiva, redacaoEncerrada } from '../../../test/discursiva.fixture.js'
import { dispararExecucao, execucaoTerminada, montarEscolaComAssistente, zerarLimiteDePedidosDeIa, type EscolaComAssistente } from '../../../test/escola-assistente.fixture.js'
import { aplicarAtividade as aplicarObjetiva, citacaoDoPrimeiroTrecho, fakeModelEnv, HABILIDADE_LIMITANTE, HABILIDADE_MASSA_MOLAR, lancarLote, startFakeModel, type FakeModel } from '../../../test/escola-tutor.fixture.js'
import { FilaDeIa } from '../../../test/fila-de-ia.fixture.js'
import { SessaoFixtures, type TestSessao } from '../../../test/sessao.fixture.js'
import { chamar, type TestApi } from '../../../test/test-api.js'

/**
 * A IA não chega ao texto do aluno (discursiva-e-redacao, 10.0; D55; Tech Spec §7b(b); `cenarios.md` §4; a geração de atividade com discursivas entrou em assistente-e-papel-na-discursiva, 2.0, e a do cartão Rubrica, na 4.0). Uma frase **sentinela**, única do teste, é o que o aluno escreve na redação, e outra é a devolutiva da professora. Com
 * elas já no banco, o professor encerra, corrige às cegas e aprova, e o Tutor numa objetiva, o Assistente, o Analista, a ferramenta Atividade com discursivas e o cartão Rubrica, na mesma turma, rodam **contra um modelo de mentira** que guarda cada pedido que receberia: nenhum pedido ao modelo, nenhuma
 * linha de `execucao_agente` e das tabelas que a IA alimenta, nenhuma linha de log, nenhum `apresentado` e nenhuma resposta do relatório do lote levam as frases. A guarda estática (`tools/guardas/discursiva-fora-da-ia.test.ts`) prova
 * que nenhum código de IA importa as tabelas; este é o teste de que, com tudo ligado, o texto também não chega por outro caminho (um serviço que repasse o texto sem importar a tabela).
 */
describe('a frase sentinela do aluno não chega à IA', () => {
  const bancada = new SessaoFixtures()
  const medidor = new MedidorDeTeste()
  const linhasDeLog: string[] = []
  const lido: Record<string, string> = {}
  let modelo: FakeModel
  let fila: FilaDeIa
  let api: TestApi
  let rotas: RotasDaAtividade
  let a: EscolaComAssistente
  let aluna: TestSessao
  let redacao: string
  let objetiva: string
  /** O que o aluno escreveu e o que a professora devolveu: únicas deste arquivo, para a busca no banco e no log não achar outro teste. */
  const SENTINELA = `SENTINELA-${randomUUID()}`
  const DEVOLUTIVA = `SENTINELA-DEVOLUTIVA-${randomUUID()}`
  /** O tema que o cartão Rubrica manda: é por ele que o teste sabe que o pedido da rubrica foi mesmo ao modelo. */
  const TEMA_DO_CARTAO = 'O reagente limitante na indústria'
  /** Os pedidos ao modelo de cada ação, separados pela contagem do que já tinha chegado. */
  const pedidosDe: Record<string, string[]> = {}

  const sql = async <Registro extends Record<string, unknown>>(texto: string, valores: unknown[] = []): Promise<Registro[]> => (await bancada.pool.query(texto, valores)).rows as Registro[]
  /** O modelo obediente: o Tutor responde com um passo, uma pergunta e a página que veio nos trechos; o Assistente e o Analista recebem o mesmo JSON, que o esquema delas recusa (`IA_SAIDA_INVALIDA`): o que importa aqui é o pedido que saiu, e não a resposta. */
  const obediente = (pedido: string): string => JSON.stringify({ classificacao: 'normal', resposta: 'Vamos por partes. O que o enunciado pede que você descubra?', citacoes: citacaoDoPrimeiroTrecho(pedido) })
  /** O corpo de uma rota de leitura. Exige 200: um 403 ou 404 não leva a sentinela por não ter nada, e a busca passaria sem provar. */
  const lerRota = async (sessao: TestSessao, caminho: string): Promise<string> => {
    const resposta = await chamar(api.url, 'GET', caminho, await sessao.tokenNovo())
    expect(resposta.status, `GET ${caminho}`).toBe(200)
    return JSON.stringify(resposta.corpo)
  }

  /** Roda a ação e guarda os pedidos que ela mandou ao modelo. */
  async function mandandoAoModelo(nome: string, acao: () => Promise<void>): Promise<void> {
    await zerarLimiteDePedidosDeIa(api)
    const antes = modelo.pedidos.length
    await acao()
    await fila.ociosa()
    pedidosDe[nome] = modelo.pedidos.slice(antes)
  }

  beforeAll(async () => {
    modelo = await startFakeModel()
    modelo.responder(obediente)
    fila = await FilaDeIa.subir(medidor.medidor, { ambiente: fakeModelEnv(modelo) }, linhasDeLog)
    api = fila.api
    rotas = rotasDaAtividade(api)
    a = await montarEscolaComAssistente(api, bancada)
    ;[aluna] = (await alunosComSessao(bancada, a, a.turma, ['Aluna Sintética da Sentinela'])) as [TestSessao]
    objetiva = await aplicarObjetiva(bancada, a)
    await lancarLote(bancada, a, objetiva, 'aprovada', {
      alunoId: aluna.usuarioId,
      acertos: 1,
      total: 3,
      porHabilidade: [{ codigo: HABILIDADE_LIMITANTE.codigo, acertos: 0, total: 2 }, { codigo: HABILIDADE_MASSA_MOLAR.codigo, acertos: 1, total: 1 }],
    })

    // A redação inteira, com a sentinela no texto do aluno e na devolutiva: encerrar, corrigir às cegas, aprovar.
    const encerrada = await redacaoEncerrada(rotas, api, a, aluna, SENTINELA)
    redacao = encerrada.id
    await corrigirDiscursiva(rotas, bancada, a.professora, redacao, 1, aluna, { devolutiva: DEVOLUTIVA })
    lido['relatório do lote, antes de aprovar'] = await lerRota(a.professora, `/v1/atividades-aplicadas/${redacao}/correcao`)
    await aprovarOLote(rotas, a.professora, redacao)
    lido['relatório do lote, depois de aprovar'] = await lerRota(a.professora, `/v1/atividades-aplicadas/${redacao}/correcao`)

    // A IA, rodando depois, com o texto no banco: o Tutor numa objetiva (com a memória do aluno), o Assistente, o Analista e a geração de atividade com discursivas na turma.
    await mandandoAoModelo('Tutor', async () => {
      const execucaoId = await dispararExecucao(api, aluna, '/v1/tutor/mensagens', { texto: 'como eu começo essa?', atividadeAplicadaId: objetiva, questao: 2 })
      lido['execução do Tutor'] = JSON.stringify(await execucaoTerminada(api, aluna, execucaoId))
      lido['conversa do Tutor'] = await lerRota(aluna, `/v1/tutor/conversa?atividadeAplicadaId=${objetiva}`)
      lido['memória do Tutor'] = await lerRota(aluna, '/v1/tutor/memoria')
    })
    await mandandoAoModelo('Assistente', async () => {
      const execucaoId = await dispararExecucao(api, a.professora, '/v1/assistente/mensagens', { texto: 'o que é o reagente limitante?', turmaId: a.turma, disciplinaId: a.quimica })
      lido['execução do Assistente'] = JSON.stringify(await execucaoTerminada(api, a.professora, execucaoId))
      const { conversas } = conversasDoAssistenteResponseSchema.parse(JSON.parse(await lerRota(a.professora, '/v1/assistente/conversas')))
      lido['conversa do Assistente'] = await lerRota(a.professora, `/v1/assistente/conversas/${conversas[0]?.id ?? ''}/mensagens`)
    })
    await mandandoAoModelo('Analista', async () => {
      const execucaoId = await dispararExecucao(api, a.coordenacao, '/v1/analista/gerar', {})
      lido['execução do Analista'] = JSON.stringify(await execucaoTerminada(api, a.coordenacao, execucaoId))
      lido['resumo do Analista'] = await lerRota(a.coordenacao, '/v1/analista/resumo')
    })
    await mandandoAoModelo('Atividade com discursivas', async () => {
      const execucaoId = await dispararExecucao(api, a.professora, '/v1/ferramentas/atividade_objetiva/gerar', { turmaId: a.turma, disciplinaId: a.quimica, tema: 'reagente limitante', quantidade: 3, discursivas: 2 })
      lido['execução da Atividade'] = JSON.stringify(await execucaoTerminada(api, a.professora, execucaoId))
    })
    await mandandoAoModelo('Rubrica do cartão', async () => {
      const execucaoId = await dispararExecucao(api, a.professora, '/v1/ferramentas/rubrica/gerar', { turmaId: a.turma, disciplinaId: a.quimica, formato: 'redacao', genero: 'Artigo de opinião', enunciado: TEMA_DO_CARTAO, niveis: 3 })
      lido['execução da Rubrica'] = JSON.stringify(await execucaoTerminada(api, a.professora, execucaoId))
    })
  })

  afterAll(async () => {
    await fila.ociosa()
    await fila.fechar()
    await modelo.fechar()
    await bancada.fechar()
    await medidor.encerrar()
  })

  it('o texto e a devolutiva estão no banco antes, nas tabelas da discursiva, e só nelas: sem isso a busca abaixo não prova nada', async () => {
    expect(await sql('select 1 from resposta_discursiva where escola_id = $1 and atividade_aplicada_id = $2 and texto = $3', [a.escolaId, redacao, SENTINELA])).toHaveLength(1)
    expect(await sql('select 1 from correcao_discursiva where escola_id = $1 and atividade_aplicada_id = $2 and devolutiva = $3 and aprovada_em is not null', [a.escolaId, redacao, DEVOLUTIVA])).toHaveLength(1)
    expect((await sql<{ total: string }>(`select count(*) as total from validacao_do_lote where escola_id = $1 and atividade_aplicada_id = $2`, [a.escolaId, redacao]))[0]?.total).toBe('1')
  })

  it('o Tutor, o Assistente, o Analista, a Atividade com discursivas e a Rubrica do cartão rodaram de verdade: cada um mandou pedido ao modelo, e nenhum levou a sentinela', () => {
    expect(pedidosDe['Atividade com discursivas']?.some((pedido) => pedido.includes('Questões discursivas pedidas: 2.'))).toBe(true)
    expect(pedidosDe['Rubrica do cartão']?.some((pedido) => pedido.includes(TEMA_DO_CARTAO))).toBe(true)
    for (const acao of ['Tutor', 'Assistente', 'Analista', 'Atividade com discursivas', 'Rubrica do cartão']) expect(pedidosDe[acao]?.length, `${acao} não mandou pedido ao modelo`).toBeGreaterThan(0)
    for (const [acao, pedidos] of Object.entries(pedidosDe)) {
      for (const pedido of pedidos) {
        expect(pedido, acao).not.toContain(SENTINELA)
        expect(pedido, acao).not.toContain(DEVOLUTIVA)
        expect(pedido, acao).not.toContain(redacao)
      }
    }
    // O pedido do Tutor leva a memória do aluno: o lote da objetiva, e nada da redação.
    expect(pedidosDe['Tutor']?.some((pedido) => pedido.includes(HABILIDADE_LIMITANTE.codigo))).toBe(true)
  })

  it('nenhuma linha das tabelas da IA, da validação, do lote nem da auditoria leva a sentinela', async () => {
    for (const tabela of ['execucao_agente', 'consumo_ia', 'auditoria', 'validacao_do_lote', 'correcao', 'entrega', 'mensagem_tutor', 'sinal_tutor', 'mensagem_agente', 'thread_agente', 'resumo_do_analista', 'artefato']) {
      for (const marca of [SENTINELA, DEVOLUTIVA]) {
        const achadas = await sql<{ total: string }>(`select count(*) as total from ${tabela} t where t.escola_id = $1 and row_to_json(t)::text like $2`, [a.escolaId, `%${marca}%`])
        expect(achadas[0]?.total, `${tabela}: ${marca}`).toBe('0')
      }
    }
  })

  it('o `apresentado` da validação do lote conta as discursivas e não leva texto nem devolutiva', async () => {
    const [validacao] = await sql<{ apresentado: string }>('select apresentado::text as apresentado from validacao_do_lote where escola_id = $1 and atividade_aplicada_id = $2', [a.escolaId, redacao])
    expect(validacao?.apresentado).toContain('"discursivas"')
    expect(validacao?.apresentado).not.toContain(SENTINELA)
    expect(validacao?.apresentado).not.toContain(DEVOLUTIVA)
  })

  it('o log, com os ids e sem o texto: nenhuma linha leva a sentinela', () => {
    expect(linhasDeLog.length).toBeGreaterThan(0)
    for (const linha of linhasDeLog) {
      expect(linha).not.toContain(SENTINELA)
      expect(linha).not.toContain(DEVOLUTIVA)
    }
  })

  it('o relatório do lote, as execuções e o que a IA devolveu à tela não levam a sentinela: o texto só sai das rotas da discursiva', () => {
    expect(Object.keys(lido).length).toBeGreaterThanOrEqual(8)
    for (const [onde, corpo] of Object.entries(lido)) {
      expect(corpo.length, onde).toBeGreaterThan(2)
      expect(corpo, onde).not.toContain(SENTINELA)
      expect(corpo, onde).not.toContain(DEVOLUTIVA)
    }
  })
})
