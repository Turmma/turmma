import { BnccRepository, gerarAtividadeObjetiva, type GenerationRequest, type LLMProvider } from '@educa/core'
import { artefatoResponseSchema, conteudoDeAtividadeSchema, descricaoParaOModelo, ErrorCode, listaDeArtefatosResponseSchema, type ConteudoDeAtividade, type DiscursivaEscrita } from '@educa/shared'
import { randomUUID } from 'node:crypto'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { extrairTextoPorPagina } from '../../../../tools/demonstracao/extrair-texto.ts'
import { MedidorDeTeste } from '../../../../tools/testes/metricas.ts'
import { aplicarAtividade, conteudoDeTeste, criarAtividade, criarPlanoDeAula, rotasDaAtividade } from '../../test/atividade.fixture.js'
import {
  comoPessoa,
  contarNaEscola,
  copiarArtefatoParaOAnoAnterior,
  dispararExecucao,
  execucaoTerminada,
  montarAnoAnterior,
  montarEscolaComAssistente,
  vincularProfessor,
  zerarLimiteDePedidosDeIa,
  type EscolaComAssistente,
} from '../../test/escola-assistente.fixture.js'
import { FilaDeIa } from '../../test/fila-de-ia.fixture.js'
import { SessaoFixtures, type TestSessao } from '../../test/sessao.fixture.js'
import { chamar, type RespostaHttp, type TestApi } from '../../test/test-api.js'
import { esperarNaTrava, WriteBlockTrigger } from '../../test/write-block-trigger.js'
import { IaRequestRateLimit } from '../assistente/ai-request-rate-limit.js'
import { ArtefatoService } from './artefato.service.js'
import { ExportacaoDoPdf } from './exportacao-do-pdf.js'
import { AVISO_DE_IA_NO_PDF, MARCA_DE_RASCUNHO } from './pdf-do-artefato.js'

/**
 * O professor escreve a redação ou as discursivas à mão e edita até aplicar ou adaptar (discursiva-e-redacao, 2.0; `techspec.md` §4 e §5.1; `cenarios.md` §1 a §3). A API é a de verdade, com o Postgres do compose de teste e o
 * adaptador falso de IA; nenhum teste chama modelo de verdade.
 */
describe('o professor escreve a redação e as discursivas à mão', () => {
  const bancada = new SessaoFixtures()
  const medidor = new MedidorDeTeste()
  const linhasDeLog: string[] = []
  let api: TestApi
  let fila: FilaDeIa
  let a: EscolaComAssistente
  let b: EscolaComAssistente
  const rotas = (): ReturnType<typeof rotasDaAtividade> => rotasDaAtividade(api)

  /** Habilidade do recorte (Química no 2º ano do Médio) e uma de outro componente. */
  const DO_RECORTE = 'EM13CNT104'
  const OUTRA_DO_RECORTE = 'EM13CNT101'
  const FORA_DO_RECORTE = 'EM13MAT101'
  /** Do mesmo componente (no Fundamental, Química é Ciências), de uma série que a turma do Médio não é. */
  const DE_OUTRA_ETAPA = 'EF09CI02'
  const SENTINELA = 'Sentinela sintética do enunciado'
  const SENTINELA_DA_RUBRICA = 'Sentinela sintética do nível'

  const sql = <Row extends Record<string, unknown> = Record<string, unknown>>(texto: string, valores: unknown[] = []) => bancada.pool.query<Row>(texto, valores)
  const erroDe = (resposta: RespostaHttp) => ({ status: resposta.status, codigo: resposta.corpo.erro?.codigo })
  /** O corpo do erro sem o id da requisição, que muda a cada chamada: é como "responde igual" se compara. */
  const semRequisicao = (resposta: RespostaHttp) => ({ status: resposta.status, erro: { ...resposta.corpo.erro, requisicaoId: undefined } })
  const naoEncontrado = { status: 404, codigo: ErrorCode.NAO_ENCONTRADO }
  const entradaInvalida = { status: 400, codigo: ErrorCode.ENTRADA_INVALIDA }
  const conflito = { status: 409, codigo: ErrorCode.CONFLITO }
  const situacaoDe = (pedido: Promise<unknown>): Promise<'respondido' | 'esperando'> => Promise.race([pedido.then(() => 'respondido' as const), new Promise<'esperando'>((resolver) => setTimeout(() => resolver('esperando'), 500))])

  const rubrica = (descricao = SENTINELA_DA_RUBRICA) => ({ criterios: [{ nome: 'Argumentação', niveis: [{ nome: '0', descricao }, { nome: '1', descricao: 'Argumenta com um exemplo.' }] }] })
  const discursiva = (enunciado = SENTINELA, outros: Partial<DiscursivaEscrita> = {}): DiscursivaEscrita => ({ formato: 'discursiva', enunciado, habilidade: null, limiteDeCaracteres: 800, rubrica: rubrica(), ...outros })
  const redacao = (outros: Partial<DiscursivaEscrita> = {}): DiscursivaEscrita => ({ formato: 'redacao', enunciado: 'Tema sintético da redação', genero: 'Artigo de opinião', textoMotivador: 'Texto motivador sintético.', habilidade: null, limiteDeCaracteres: 3000, rubrica: rubrica(), ...outros })
  const corpoAMao = (escola: EscolaComAssistente, discursivas: readonly unknown[] = [discursiva()], outros: Record<string, unknown> = {}) => ({ chaveEnvio: randomUUID(), turmaId: escola.turma, disciplinaId: escola.quimica, titulo: 'Discursiva sintética', discursivas, ...outros })

  const escrever = async (sessao: TestSessao, corpo: unknown): Promise<RespostaHttp> => chamar(api.url, 'POST', '/v1/artefatos/a-mao', await sessao.tokenNovo(), corpo)
  const editar = async (sessao: TestSessao, artefatoId: string, discursivas: readonly unknown[]): Promise<RespostaHttp> => chamar(api.url, 'PUT', `/v1/artefatos/${artefatoId}/discursivas`, await sessao.tokenNovo(), { discursivas })
  const ler = async (sessao: TestSessao, artefatoId: string) => artefatoResponseSchema.parse((await chamar(api.url, 'GET', `/v1/artefatos/${artefatoId}`, await sessao.tokenNovo())).corpo)
  async function escrito(escola: EscolaComAssistente = a, discursivas: readonly unknown[] = [discursiva()]): Promise<string> {
    const resposta = await escrever(escola.professora, corpoAMao(escola, discursivas))
    if (resposta.status !== 201) throw new Error(`artefato não escrito: ${String(resposta.status)} ${resposta.corpo.erro?.codigo ?? ''}`)
    return resposta.corpo['id'] as string
  }
  const conteudoDe = async (artefatoId: string): Promise<ConteudoDeAtividade> => conteudoDeAtividadeSchema.parse((await sql('select conteudo from artefato where id = $1', [artefatoId])).rows[0]?.['conteudo'])
  const enunciadosDe = async (artefatoId: string): Promise<string[]> => (await conteudoDe(artefatoId)).discursivas?.map((item) => item.enunciado) ?? []
  /** Os artefatos das duas escolas como o banco os guarda: o que prova que a recusa não gravou nada. */
  const retrato = async (): Promise<unknown[]> => (await sql('select id, conteudo, titulo, criado_por from artefato where escola_id = any($1::uuid[]) order by id', [[a.escolaId, b.escolaId]])).rows

  /** O service atrás de um modelo de mentira no worker, que guarda a entrada de cada chamada e responde como o adaptador falso. */
  function adaptacao(antesDeResponder?: () => Promise<void>, escola: EscolaComAssistente = a) {
    const entradas: unknown[] = []
    fila.comModelo(async (pedido) => {
      entradas.push(pedido.entrada)
      await antesDeResponder?.()
      return { saida: (await fila.falso().generate(pedido as Parameters<LLMProvider['generate']>[0])).saida, medicao: {} }
    })
    const servicos = new ArtefatoService(bancada.banco, fila.agendador(), api.app.get(IaRequestRateLimit), api.app.get(ExportacaoDoPdf))
    const pedir = async (artefatoId: string): Promise<string> => (await comoPessoa(escola, escola.professora, 'professor', () => servicos.adaptar(artefatoId, { tipos: ['fonte_ampliada'], chaveEnvio: randomUUID() }))).execucaoId
    return { entradas: entradas as GenerationRequest<unknown, unknown>['entrada'][], pedir }
  }
  async function versaoDe(execucaoId: string, escola: EscolaComAssistente = a): Promise<{ artefatoId: string; entregaId: string }> {
    const execucao = await execucaoTerminada(api, escola.professora, execucaoId)
    if (execucao.estado !== 'concluida') throw new Error(`a adaptação não concluiu: ${execucao.erro ?? execucao.estado}`)
    return { artefatoId: execucao.resultado?.artefatoId ?? '', entregaId: execucao.resultado?.entregaId ?? '' }
  }
  async function gerada(quantidade = 3, discursivas?: number): Promise<string> {
    const execucao = await execucaoTerminada(api, a.professora, await dispararExecucao(api, a.professora, '/v1/ferramentas/atividade_objetiva/gerar', { turmaId: a.turma, disciplinaId: a.quimica, tema: 'reagente limitante e reagente em excesso', quantidade, ...(discursivas === undefined ? {} : { discursivas }) }))
    if (execucao.estado !== 'concluida' || execucao.resultado?.artefatoId === undefined) throw new Error(`a geração não concluiu: ${execucao.erro ?? execucao.estado}`)
    return execucao.resultado.artefatoId
  }
  const consumoDa = (escola: EscolaComAssistente) => contarNaEscola(bancada, 'consumo_ia', escola.escolaId)

  beforeAll(async () => {
    fila = await FilaDeIa.subir(medidor.medidor, {}, linhasDeLog)
    api = fila.api
    a = await montarEscolaComAssistente(api, bancada)
    b = await montarEscolaComAssistente(api, bancada)
  })

  afterEach(() => fila.restaurar())

  beforeEach(async () => {
    await zerarLimiteDePedidosDeIa(api)
  })

  afterAll(async () => {
    await fila.ociosa()
    await fila.fechar()
    await bancada.fechar()
  })

  describe('escrever à mão', () => {
    it('as discursivas viram uma atividade sem objetiva, sem execução e sem entrega, marcada como escrita à mão na resposta e na lista', async () => {
      const execucoes = await contarNaEscola(bancada, 'execucao_agente', a.escolaId)
      const resposta = await escrever(a.professora, corpoAMao(a, [discursiva(SENTINELA, { habilidade: DO_RECORTE }), discursiva('Segunda discursiva sintética')]))
      expect(resposta.status).toBe(201)
      const criado = artefatoResponseSchema.parse(resposta.corpo)
      expect(criado).toMatchObject({ tipo: 'atividade_objetiva', titulo: 'Discursiva sintética', turmaId: a.turma, disciplinaId: a.quimica, origemId: null, adaptacao: null, entrega: null, escritoAMao: true, fontes: [], secoesDasQuestoes: [], gabaritoEfetivo: [], aplicacoes: [] })

      const conteudo = await conteudoDe(criado.id)
      expect(conteudo.questoes).toEqual([])
      expect(conteudo.discursivas?.map((item) => item.enunciado)).toEqual([SENTINELA, 'Segunda discursiva sintética'])
      // A descrição da habilidade é a da tabela da BNCC, no tamanho do contrato: o cliente só manda o código.
      const oficial = (await sql<{ descricao: string }>('select descricao from habilidade_bncc where codigo = $1', [DO_RECORTE])).rows[0]?.descricao ?? ''
      expect(conteudo.discursivas?.map((item) => item.habilidade)).toEqual([{ codigo: DO_RECORTE, descricao: descricaoParaOModelo(oficial) }, null])

      expect((await sql('select execucao_id, criado_por from artefato where id = $1', [criado.id])).rows).toEqual([{ execucao_id: null, criado_por: a.professora.usuarioId }])
      expect(await contarNaEscola(bancada, 'execucao_agente', a.escolaId)).toBe(execucoes)
      expect(await contarNaEscola(bancada, 'entrega', a.escolaId, `artefato_id = '${criado.id}'`)).toBe(0)
      const lista = listaDeArtefatosResponseSchema.parse((await chamar(api.url, 'GET', '/v1/artefatos?limite=50', await a.professora.tokenNovo())).corpo)
      expect(lista.itens.find((item) => item.id === criado.id)?.escritoAMao).toBe(true)
    })

    it('as duas rotas respondem com no-store, porque o artefato leva o gabarito', async () => {
      const pedir = async (metodo: string, caminho: string, corpo: unknown) =>
        fetch(`${api.url}${caminho}`, { method: metodo, headers: { authorization: `Bearer ${await a.professora.tokenNovo()}`, 'content-type': 'application/json' }, body: JSON.stringify(corpo) })
      const criada = await pedir('POST', '/v1/artefatos/a-mao', corpoAMao(a))
      expect([criada.status, criada.headers.get('cache-control')]).toEqual([201, 'no-store'])
      const { id } = (await criada.json()) as { id: string }
      const editada = await pedir('PUT', `/v1/artefatos/${id}/discursivas`, { discursivas: [discursiva()] })
      expect([editada.status, editada.headers.get('cache-control')]).toEqual([200, 'no-store'])
    })

    it('a redação entra sozinha; junto de outro item é ENTRADA_INVALIDA, e nada nasce', async () => {
      expect((await escrever(a.professora, corpoAMao(a, [redacao()]))).status).toBe(201)
      const antes = await retrato()
      expect(erroDe(await escrever(a.professora, corpoAMao(a, [redacao(), discursiva()])))).toEqual(entradaInvalida)
      expect(erroDe(await escrever(a.professora, corpoAMao(a, [redacao(), redacao()])))).toEqual(entradaInvalida)
      expect(await retrato()).toEqual(antes)
    })

    it('o texto motivador numa discursiva comum, a habilidade fora do recorte e o campo a mais são ENTRADA_INVALIDA, e nada nasce', async () => {
      const antes = await retrato()
      expect(erroDe(await escrever(a.professora, corpoAMao(a, [discursiva(SENTINELA, { textoMotivador: 'Texto de apoio.' })])))).toEqual(entradaInvalida)
      expect(erroDe(await escrever(a.professora, corpoAMao(a, [discursiva(), discursiva('Outra', { habilidade: FORA_DO_RECORTE })])))).toEqual(entradaInvalida)
      expect(erroDe(await escrever(a.professora, corpoAMao(a, [discursiva(SENTINELA, { habilidade: DE_OUTRA_ETAPA })])))).toEqual(entradaInvalida)
      expect(erroDe(await escrever(a.professora, corpoAMao(a, [discursiva()], { criadoPor: a.colega.usuarioId })))).toEqual(entradaInvalida)
      expect(await retrato()).toEqual(antes)
    })

    it('a `citacao` no corpo é ENTRADA_INVALIDA nas duas rotas, porque nenhuma discursiva gravada a tem: nada nasce e nada muda', async () => {
      const citada = discursiva(SENTINELA, { citacao: { materialId: a.materialId, pagina: 1, trecho: 'Trecho sintético.' } })
      const id = await escrito(a, [discursiva('Discursiva sem página')])
      const antes = await retrato()
      expect(erroDe(await escrever(a.professora, corpoAMao(a, [citada])))).toEqual(entradaInvalida)
      expect(erroDe(await editar(a.professora, id, [citada]))).toEqual(entradaInvalida)
      expect(await retrato()).toEqual(antes)
      expect(await enunciadosDe(id)).toEqual(['Discursiva sem página'])
    })

    it('editar a discursiva gerada mantém a página que ela já cita; a citação diferente de todas as gravadas é ENTRADA_INVALIDA, e nada muda (assistente-e-papel-na-discursiva; RF1)', async () => {
      const id = await gerada(2, 2)
      const [primeira, segunda] = (await conteudoDe(id)).discursivas ?? []
      if (primeira?.citacao === undefined || segunda?.citacao === undefined) throw new Error('a geração não trouxe duas discursivas com página')
      const escrita = (discursiva: typeof primeira, enunciado = discursiva.enunciado): DiscursivaEscrita => ({ ...discursiva, enunciado, habilidade: null })

      // A página vai junto da discursiva que o professor mantém, mesmo trocando a ordem e o texto; a que ele escreve agora não tem.
      expect((await editar(a.professora, id, [escrita(segunda, 'Enunciado reescrito pela professora'), escrita(primeira), discursiva('Escrita agora')])).status).toBe(200)
      expect((await conteudoDe(id)).discursivas?.map((item) => [item.enunciado, item.citacao])).toEqual([
        ['Enunciado reescrito pela professora', segunda.citacao],
        [primeira.enunciado, primeira.citacao],
        ['Escrita agora', undefined],
      ])

      const antes = await retrato()
      const { citacao } = segunda
      for (const [caso, outra] of [
        ['outra página', { ...citacao, pagina: citacao.pagina + 1 }],
        ['outro trecho', { ...citacao, trecho: 'Trecho que a professora digitou.' }],
        ['outro material', { ...citacao, materialId: b.materialId }],
      ] as const) {
        expect(erroDe(await editar(a.professora, id, [escrita(primeira), { ...escrita(segunda), citacao: outra }])), caso).toEqual(entradaInvalida)
      }
      expect(await retrato()).toEqual(antes)

      // A página que uma objetiva do próprio artefato cita também é dele: vale numa discursiva.
      const daObjetiva = (await conteudoDe(id)).questoes[0]?.citacao
      expect(daObjetiva).toBeDefined()
      expect((await editar(a.professora, id, [{ ...escrita(primeira), citacao: daObjetiva }])).status).toBe(200)
      expect((await conteudoDe(id)).discursivas?.map((item) => item.citacao)).toEqual([daObjetiva])
    })

    it('a rubrica que o esquema do modelo recusa (5 critérios, descrição de 241), escrita pelo professor no PUT, é gravada (assistente-e-papel-na-discursiva; Tech Spec §3)', async () => {
      const id = await gerada(2, 1)
      const daGeracao = await conteudoDe(id)
      const [doModelo] = daGeracao.discursivas ?? []
      if (doModelo === undefined) throw new Error('a geração não trouxe discursiva')
      const larga = { criterios: Array.from({ length: 5 }, (_, indice) => ({ nome: `Critério ${String(indice + 1)}`, niveis: [{ nome: 'Um', descricao: 'a'.repeat(241) }, { nome: 'Dois', descricao: 'O texto explica.' }] })) }
      const doProfessor = { ...doModelo, habilidade: null, rubrica: larga }
      // O mesmo conteúdo que o esquema do modelo aceitou na geração é recusado só pela rubrica.
      expect(gerarAtividadeObjetiva.esquemaDeSaida.safeParse(daGeracao).success).toBe(true)
      expect(gerarAtividadeObjetiva.esquemaDeSaida.safeParse({ ...daGeracao, discursivas: [{ ...doModelo, rubrica: larga }] }).success).toBe(false)
      expect((await editar(a.professora, id, [doProfessor])).status).toBe(200)
      expect((await conteudoDe(id)).discursivas?.[0]?.rubrica).toEqual(larga)
    })

    it('a maior atividade que o contrato aceita (20 discursivas com a rubrica no teto, acima de 100 KB) é gravada pelas duas rotas', async () => {
      const cheio = (tamanho: number) => 'ção '.repeat(tamanho).slice(0, tamanho - 1) + '.'
      const maior = discursiva(cheio(1200), {
        genero: cheio(80),
        habilidade: DO_RECORTE,
        limiteDeCaracteres: 1500,
        rubrica: { criterios: Array.from({ length: 6 }, () => ({ nome: cheio(80), niveis: Array.from({ length: 6 }, () => ({ nome: cheio(40), descricao: cheio(400) })) })) },
      })
      const vinte = Array.from({ length: 20 }, () => maior)
      expect(Buffer.byteLength(JSON.stringify({ discursivas: vinte }))).toBeGreaterThan(300 * 1024)
      const id = await escrito(a, vinte)
      expect((await editar(a.professora, id, vinte)).status).toBe(200)
      expect(await enunciadosDe(id)).toHaveLength(20)
    })
  })

  describe('o clique duplo no a-mao', () => {
    const comAChave = async (chave: string): Promise<unknown[]> => (await sql('select id, escola_id from artefato where chave_envio = $1 order by id', [chave])).rows

    it('clique duplo: dois POST a-mao com a mesma chave em Promise.all gravam um artefato e respondem o mesmo id', async () => {
      const chave = randomUUID()
      const corpo = corpoAMao(a, [discursiva()], { chaveEnvio: chave })
      // O primeiro para depois do insert, antes do commit: o segundo chega com o outro ainda invisível, e quem o segura é o índice único.
      const parada = new WriteBlockTrigger(bancada.pool, { tabela: 'artefato', evento: 'insert', quando: `new.chave_envio = '${chave}'` })
      await parada.armar()
      let respostas: RespostaHttp[]
      try {
        const pedidos = Promise.all([escrever(a.professora, corpo), escrever(a.professora, corpo)])
        await parada.esperarParadas()
        await esperarNaTrava(bancada.pool, '%insert into "artefato"%', 2)
        await parada.soltar()
        respostas = await pedidos
      } finally {
        await parada.desarmar()
      }
      expect(respostas.map((resposta) => resposta.status)).toEqual([201, 201])
      const [um, outro] = respostas.map((resposta) => resposta.corpo['id'])
      expect(outro).toBe(um)
      expect(await comAChave(chave)).toEqual([{ id: um, escola_id: a.escolaId }])
    })

    it('a chave repetida pela mesma pessoa responde o já gravado, cada chave o seu; a do colega da mesma turma é o 404 do inexistente, e a mesma chave noutra escola grava o dela', async () => {
      const [primeira, segunda] = [randomUUID(), randomUUID()]
      const enviar = async (sessao: TestSessao, escola: EscolaComAssistente, chaveEnvio: string, titulo: string) => escrever(sessao, corpoAMao(escola, [discursiva()], { chaveEnvio, titulo }))
      const um = (await enviar(a.professora, a, primeira, 'Primeiro sintético')).corpo['id']
      const dois = (await enviar(a.professora, a, segunda, 'Segundo sintético')).corpo['id']
      expect(dois).not.toBe(um)
      const antes = await retrato()
      for (const [chave, id, titulo] of [[segunda, dois, 'Segundo sintético'], [primeira, um, 'Primeiro sintético']] as const) {
        const repetido = await enviar(a.professora, a, chave, 'Outro título sintético')
        expect([repetido.status, repetido.corpo['id'], repetido.corpo['titulo']]).toEqual([201, id, titulo])
      }
      const colega = await bancada.sessao(a.escolaId, 'professor')
      await vincularProfessor(bancada, a, colega.usuarioId, a.turma, a.quimica)
      const doColega = await enviar(colega, a, primeira, 'Do colega')
      expect(erroDe(doColega)).toEqual(naoEncontrado)
      expect(semRequisicao(doColega)).toEqual(semRequisicao(await escrever(colega, corpoAMao(a, [discursiva()], { turmaId: randomUUID() }))))
      expect(await retrato()).toEqual(antes)

      const naB = await enviar(b.professora, b, primeira, 'Na outra escola')
      expect([naB.status, naB.corpo['titulo']]).toEqual([201, 'Na outra escola'])
      expect(naB.corpo['id']).not.toBe(um)
      expect((await enviar(a.professora, a, primeira, 'De novo')).corpo['id']).toBe(um)
      expect(await comAChave(primeira)).toHaveLength(2)
    })
  })

  describe('a leitura da BNCC', () => {
    afterEach(() => {
      vi.restoreAllMocks()
    })

    it('as habilidades das discursivas são lidas numa consulta só, e sem habilidade não há leitura', async () => {
      const id = await escrito()
      const leituras = vi.spyOn(BnccRepository.prototype, 'habilidades')
      const salva = await editar(a.professora, id, [discursiva('Primeira', { habilidade: DO_RECORTE }), discursiva('Segunda'), discursiva('Terceira', { habilidade: OUTRA_DO_RECORTE })])
      expect(salva.status).toBe(200)
      expect(leituras.mock.calls).toEqual([[{ codigos: [DO_RECORTE, OUTRA_DO_RECORTE] }]])
      expect((await conteudoDe(id)).discursivas?.map((item) => item.habilidade?.codigo ?? null)).toEqual([DO_RECORTE, null, OUTRA_DO_RECORTE])
      leituras.mockClear()
      expect((await editar(a.professora, id, [discursiva()])).status).toBe(200)
      expect(leituras).not.toHaveBeenCalled()
    })

    it('o código do recorte que a tabela da BNCC não devolve é ENTRADA_INVALIDA, e nada muda', async () => {
      const id = await escrito()
      const antes = await retrato()
      vi.spyOn(BnccRepository.prototype, 'habilidades').mockResolvedValueOnce([])
      expect(erroDe(await editar(a.professora, id, [discursiva(SENTINELA, { habilidade: DO_RECORTE })]))).toEqual(entradaInvalida)
      expect(await retrato()).toEqual(antes)
    })
  })

  describe('editar as discursivas', () => {
    it('antes de aplicar a lista inteira substitui a gravada; depois de aplicar, mesmo encerrada, é CONFLITO e nada muda', async () => {
      const id = await escrito(a, [discursiva('Primeira'), discursiva('Segunda')])
      const salva = await editar(a.professora, id, [discursiva('Terceira', { rubrica: rubrica('Rubrica nova.') })])
      expect(salva.status).toBe(200)
      expect(artefatoResponseSchema.parse(salva.corpo).escritoAMao).toBe(true)
      expect(await enunciadosDe(id)).toEqual(['Terceira'])
      expect((await conteudoDe(id)).discursivas?.[0]?.rubrica.criterios[0]?.niveis[0]?.descricao).toBe('Rubrica nova.')

      const aplicada = await aplicarAtividade(rotas(), a.professora, id, a.turma)
      const antes = await retrato()
      expect(erroDe(await editar(a.professora, id, [discursiva('Depois de aplicar')]))).toEqual(conflito)
      await rotas().encerrar(a.professora, aplicada)
      expect(erroDe(await editar(a.professora, id, [discursiva('Depois de encerrar')]))).toEqual(conflito)
      expect(await retrato()).toEqual(antes)
    })

    it('numa atividade gerada, acrescenta e tira discursivas sem mexer nas objetivas; a atividade segue como não escrita à mão', async () => {
      const id = await gerada()
      const objetivas = (await conteudoDe(id)).questoes
      expect((await ler(a.professora, id)).escritoAMao).toBe(false)
      const salva = artefatoResponseSchema.parse((await editar(a.professora, id, [discursiva()])).corpo)
      expect(salva.escritoAMao).toBe(false)
      expect(await enunciadosDe(id)).toEqual([SENTINELA])
      expect((await conteudoDe(id)).questoes).toEqual(objetivas)
      expect((await editar(a.professora, id, [])).status).toBe(200)
      expect(await conteudoDe(id)).not.toHaveProperty('discursivas')
      expect((await conteudoDe(id)).questoes).toEqual(objetivas)
    })

    it('a soma é conferida na rota: com 15 objetivas, 6 discursivas são recusadas e 5 passam; sem objetiva, a lista vazia é recusada', async () => {
      const quinze = await criarAtividade(bancada, a, { conteudo: conteudoDeTeste(a.materialId, 'Quinze objetivas sintéticas', Array.from({ length: 15 }, () => 0)) })
      const seis = Array.from({ length: 6 }, (_, indice) => discursiva(`Discursiva ${String(indice + 1)}`))
      const antes = await retrato()
      expect(erroDe(await editar(a.professora, quinze, seis))).toEqual(entradaInvalida)
      expect(await retrato()).toEqual(antes)
      expect((await editar(a.professora, quinze, seis.slice(1))).status).toBe(200)
      expect(await enunciadosDe(quinze)).toHaveLength(5)

      const soDiscursiva = await escrito()
      expect(erroDe(await editar(a.professora, soDiscursiva, []))).toEqual(entradaInvalida)
      expect(await enunciadosDe(soDiscursiva)).toEqual([SENTINELA])
    })

    it('a redação numa atividade com objetivas, o texto motivador numa discursiva comum, a habilidade fora do recorte e o plano de aula são ENTRADA_INVALIDA, antes de qualquer CONFLITO, e nada muda', async () => {
      const comObjetivas = await criarAtividade(bancada, a)
      const plano = await criarPlanoDeAula(bancada, a)
      const antes = await retrato()
      expect(erroDe(await editar(a.professora, comObjetivas, [redacao()]))).toEqual(entradaInvalida)
      expect(erroDe(await editar(a.professora, comObjetivas, [discursiva(SENTINELA, { textoMotivador: 'Texto de apoio.' })]))).toEqual(entradaInvalida)
      expect(erroDe(await editar(a.professora, comObjetivas, [discursiva(SENTINELA, { habilidade: FORA_DO_RECORTE })]))).toEqual(entradaInvalida)
      expect(erroDe(await editar(a.professora, plano, [discursiva()]))).toEqual(entradaInvalida)
      expect(await retrato()).toEqual(antes)
      await aplicarAtividade(rotas(), a.professora, comObjetivas, a.turma)
      expect(erroDe(await editar(a.professora, comObjetivas, [redacao()]))).toEqual(entradaInvalida)
    })

    it('depois de adaptar é CONFLITO, no original e na versão, e nada muda', async () => {
      const id = await escrito()
      const versao = await versaoDe(await adaptacao().pedir(id))
      const antes = await retrato()
      expect(erroDe(await editar(a.professora, id, [discursiva('Depois de adaptar')]))).toEqual(conflito)
      expect(erroDe(await editar(a.professora, versao.artefatoId, [discursiva('Na versão')]))).toEqual(conflito)
      expect(await retrato()).toEqual(antes)
    })
  })

  describe('a adaptação e a aplicação', () => {
    it('a versão adaptada de uma atividade mista leva as discursivas iguais, e o modelo não recebe nada delas', async () => {
      const id = await gerada()
      const doProfessor = [discursiva(SENTINELA, { habilidade: DO_RECORTE }), discursiva('Segunda discursiva sintética')]
      expect((await editar(a.professora, id, doProfessor)).status).toBe(200)
      const { entradas, pedir } = adaptacao()
      const execucaoId = await pedir(id)
      const versao = await versaoDe(execucaoId)

      expect(entradas).toHaveLength(1)
      // O que a execução guarda do pedido também não leva a discursiva (o controle é o artefato de origem, que ela leva).
      const guardada = JSON.stringify((await sql('select entrada from execucao_agente where id = $1', [execucaoId])).rows[0]?.['entrada'])
      expect(guardada).toContain(id)
      for (const proibido of [SENTINELA, SENTINELA_DA_RUBRICA, 'Segunda discursiva sintética']) expect(guardada, proibido).not.toContain(proibido)
      const enviada = JSON.stringify(entradas[0])
      // O controle: a entrada é a da adaptação desta atividade, com as objetivas.
      expect(enviada).toContain((await conteudoDe(id)).questoes[0]?.enunciado)
      for (const proibido of [SENTINELA, SENTINELA_DA_RUBRICA, 'Segunda discursiva sintética', '"discursivas"']) expect(enviada, proibido).not.toContain(proibido)

      const adaptada = await conteudoDe(versao.artefatoId)
      expect(adaptada.discursivas).toEqual((await conteudoDe(id)).discursivas)
      expect(adaptada.questoes).toHaveLength(3)
      expect(await ler(a.professora, versao.artefatoId)).toMatchObject({ origemId: id, escritoAMao: false, entrega: { id: versao.entregaId, estado: 'pendente' } })
    })

    it('a atividade sem objetiva ganha a versão sem chamar o modelo, com a entrega pendente, e continua marcada como escrita à mão', async () => {
      const id = await escrito(a, [redacao()])
      const consumo = await consumoDa(a)
      const { entradas, pedir } = adaptacao()
      const versao = await versaoDe(await pedir(id))

      expect(entradas).toEqual([])
      expect(await consumoDa(a)).toBe(consumo)
      expect(await conteudoDe(versao.artefatoId)).toEqual({ ...(await conteudoDe(id)), titulo: 'Discursiva sintética (versão adaptada)', adaptacao: { tipos: ['fonte_ampliada'] } })
      expect(await ler(a.professora, versao.artefatoId)).toMatchObject({ origemId: id, turmaId: a.turma, escritoAMao: true, entrega: { id: versao.entregaId, estado: 'pendente' } })
      expect((await sql('select estado, funcao, tipo, decidida_por from entrega where id = $1', [versao.entregaId])).rows).toEqual([{ estado: 'pendente', funcao: 'adaptacao', tipo: 'versao_adaptada', decidida_por: null }])
      expect((await ler(a.professora, id)).versoesAdaptadas.map((item) => item.escritoAMao)).toEqual([true])
    })

    it('a escrita à mão aplica sem entrega; a versão adaptada, com discursiva acrescentada à gerada ou escrita à mão, só depois de aprovada', async () => {
      const aMao = await escrito()
      const aplicacao = await rotas().aplicar(a.professora, { artefatoId: aMao, turmaId: a.turma, avaliativa: false })
      expect(aplicacao).toMatchObject({ status: 201, corpo: { artefatoId: aMao, questoes: 0, entrega: null } })

      const deGerada = await gerada()
      expect((await editar(a.professora, deGerada, [discursiva()])).status).toBe(200)
      for (const origem of [deGerada, await escrito()]) {
        const versao = await versaoDe(await adaptacao().pedir(origem))
        const aplicarVersao = () => rotas().aplicar(a.professora, { artefatoId: versao.artefatoId, turmaId: a.turma, avaliativa: false })
        expect(erroDe(await aplicarVersao())).toEqual({ status: 409, codigo: ErrorCode.VERSAO_ADAPTADA_NAO_APROVADA })
        expect((await chamar(api.url, 'POST', `/v1/entregas/${versao.entregaId}/decidir`, await a.professora.tokenNovo(), { decisao: 'aprovar' })).status).toBe(200)
        expect((await aplicarVersao()).status).toBe(201)
      }
    })
  })

  describe('o PDF (discursiva-e-redacao, 3.0)', () => {
    async function paginasDoPdf(artefatoId: string, sessao: TestSessao = a.professora): Promise<string[]> {
      const resposta = await fetch(`${api.url}/v1/artefatos/${artefatoId}/pdf`, { headers: { Authorization: `Bearer ${await sessao.tokenNovo()}` } })
      if (resposta.status !== 200) throw new Error(`PDF não gerado: ${String(resposta.status)}`)
      return (await extrairTextoPorPagina(new Uint8Array(await resposta.arrayBuffer()))).map((pagina) => pagina.replace(/\s+/gu, ' '))
    }

    const pedirPdf = async (sessao: TestSessao, artefatoId: string): Promise<RespostaHttp> => chamar(api.url, 'GET', `/v1/artefatos/${artefatoId}/pdf`, await sessao.tokenNovo())

    it('o escrito à mão sai com o tema e a rubrica, e sem o aviso de IA', async () => {
      const original = (await paginasDoPdf(await escrito(a, [redacao()]))).join(' ')
      expect(original).toContain('1. Redação — tema: Tema sintético da redação')
      expect(original).toContain('Rubrica — Argumentação')
      expect(original).not.toMatch(/inteligência artificial/u)
    })

    it('a versão adaptada do escrito à mão, ainda pendente, sai com a marca de rascunho em toda página e sem o aviso de IA', async () => {
      const versao = await versaoDe(await adaptacao().pedir(await escrito(a, [redacao()])))
      const rascunho = await paginasDoPdf(versao.artefatoId)
      expect(rascunho.length).toBeGreaterThan(1)
      for (const pagina of rascunho) expect(pagina).toContain(MARCA_DE_RASCUNHO)
      expect(rascunho.join(' ')).not.toMatch(/inteligência artificial/u)
    })

    it('a versão adaptada de um artefato escrito à mão da outra escola responde ao PDF como o inexistente; a dona a exporta', async () => {
      const versao = await versaoDe(await adaptacao(undefined, b).pedir(await escrito(b, [redacao()])), b)
      const deFora = await pedirPdf(a.professora, versao.artefatoId)
      expect(erroDe(deFora)).toEqual(naoEncontrado)
      expect(semRequisicao(deFora)).toEqual(semRequisicao(await pedirPdf(a.professora, randomUUID())))
      expect((await paginasDoPdf(versao.artefatoId, b.professora)).join(' ')).toContain('Tema sintético da redação')
    })

    it('a atividade gerada que ganhou discursiva sai com o aviso de IA', async () => {
      const deGerada = await gerada()
      expect((await editar(a.professora, deGerada, [discursiva()])).status).toBe(200)
      const mista = (await paginasDoPdf(deGerada)).join(' ')
      expect(mista).toContain(`4. ${SENTINELA}`)
      expect(mista).toContain(AVISO_DE_IA_NO_PDF)
    })
  })

  describe('as corridas: a trava do artefato é a mesma na edição, na aplicação e na adaptação', () => {
    /** Pelo começo da consulta, sem a cláusula da trava: a leitura travada da edição, a da aplicação e a da conclusão da adaptação. */
    const NA_EDICAO = '%from "artefato" where%'
    const NA_APLICACAO = '%from "artefato" left join "entrega"%'
    const NA_ADAPTACAO = '%from "artefato" left join "entrega"%"artefato_de_origem"%'

    it('a edição que chegou primeiro segura o artefato: a aplicação espera e aplica o texto novo', async () => {
      const id = await escrito()
      const parada = new WriteBlockTrigger(bancada.pool, { tabela: 'artefato', evento: 'update', quando: `new.id = '${id}'::uuid` })
      await parada.armar()
      try {
        const edicao = editar(a.professora, id, [discursiva('Texto novo')])
        await parada.esperarParadas(1)
        const aplicacao = rotas().aplicar(a.professora, { artefatoId: id, turmaId: a.turma, avaliativa: false })
        expect(await situacaoDe(aplicacao), 'a aplicação tem de esperar a edição que chegou primeiro').toBe('esperando')
        await esperarNaTrava(bancada.pool, NA_APLICACAO)
        await parada.soltar()
        expect((await Promise.all([edicao, aplicacao])).map((resposta) => resposta.status)).toEqual([200, 201])
      } finally {
        await parada.desarmar()
      }
      expect(await enunciadosDe(id)).toEqual(['Texto novo'])
    })

    it('a aplicação que chegou primeiro segura o artefato: a edição espera e recebe CONFLITO', async () => {
      const id = await escrito()
      const parada = new WriteBlockTrigger(bancada.pool, { tabela: 'atividade_aplicada', evento: 'insert', quando: `new.artefato_id = '${id}'::uuid` })
      await parada.armar()
      try {
        const aplicacao = rotas().aplicar(a.professora, { artefatoId: id, turmaId: a.turma, avaliativa: false })
        await parada.esperarParadas(1)
        const edicao = editar(a.professora, id, [discursiva('Texto novo')])
        expect(await situacaoDe(edicao), 'a edição tem de esperar a aplicação que chegou primeiro').toBe('esperando')
        await esperarNaTrava(bancada.pool, NA_EDICAO)
        await parada.soltar()
        const [aplicada, editada] = await Promise.all([aplicacao, edicao])
        expect(aplicada.status).toBe(201)
        expect(erroDe(editada)).toEqual(conflito)
      } finally {
        await parada.desarmar()
      }
      expect(await enunciadosDe(id)).toEqual([SENTINELA])
    })

    it.each(['mista', 'só de discursivas'] as const)('a edição que chegou primeiro segura o artefato %s: a conclusão da adaptação espera e a versão copia as discursivas novas', async (tipo) => {
      const id = tipo === 'mista' ? await criarAtividade(bancada, a) : await escrito()
      if (tipo === 'mista') expect((await editar(a.professora, id, [discursiva()])).status).toBe(200)
      const { pedir } = adaptacao()
      const parada = new WriteBlockTrigger(bancada.pool, { tabela: 'artefato', evento: 'update', quando: `new.id = '${id}'::uuid` })
      await parada.armar()
      let execucaoId: string
      try {
        const edicao = editar(a.professora, id, [discursiva('Texto novo')])
        await parada.esperarParadas(1)
        // A edição ainda não gravou: o que a adaptação lê antes de travar é o texto de antes.
        execucaoId = await pedir(id)
        await esperarNaTrava(bancada.pool, NA_ADAPTACAO)
        await parada.soltar()
        expect((await edicao).status).toBe(200)
      } finally {
        await parada.desarmar()
      }
      const versao = await versaoDe(execucaoId)
      expect(await enunciadosDe(versao.artefatoId)).toEqual(['Texto novo'])
    })

    // A parada `before` segura a adaptação com o original já lido e a versão ainda não inserida (só a trava protege); a `after`, com a versão inserida.
    it.each(['before', 'after'] as const)('a adaptação que chegou primeiro segura o artefato (parada %s do insert): a edição espera e recebe CONFLITO', async (momento) => {
      const id = await escrito()
      const { pedir } = adaptacao()
      const parada = new WriteBlockTrigger(bancada.pool, { tabela: 'artefato', evento: 'insert', quando: `new.origem_id = '${id}'::uuid`, momento })
      await parada.armar()
      let execucaoId: string
      let editada: RespostaHttp
      try {
        execucaoId = await pedir(id)
        await parada.esperarParadas(1)
        const edicao = editar(a.professora, id, [discursiva('Texto novo')])
        expect(await situacaoDe(edicao), 'a edição tem de esperar a adaptação que chegou primeiro').toBe('esperando')
        await esperarNaTrava(bancada.pool, NA_EDICAO)
        await parada.soltar()
        editada = await edicao
      } finally {
        await parada.desarmar()
      }
      expect(erroDe(editada)).toEqual(conflito)
      const versao = await versaoDe(execucaoId)
      expect([await enunciadosDe(id), await enunciadosDe(versao.artefatoId)]).toEqual([[SENTINELA], [SENTINELA]])
    })
  })

  describe('isolamento', () => {
    /** As duas rotas pedidas pela mesma pessoa: escrever numa turma e disciplina, e editar um artefato. */
    const nasDuasRotas = async (sessao: TestSessao, alvo: { turmaId: string; disciplinaId: string; artefatoId: string }): Promise<[RespostaHttp, RespostaHttp]> => [
      await escrever(sessao, corpoAMao(a, [discursiva()], { turmaId: alvo.turmaId, disciplinaId: alvo.disciplinaId })),
      await editar(sessao, alvo.artefatoId, [discursiva('Texto de quem não alcança')]),
    ]
    const inexistente = () => ({ turmaId: randomUUID(), disciplinaId: randomUUID(), artefatoId: randomUUID() })

    /** Confere que as duas rotas respondem como o inexistente, ao pé da letra, e que nada foi gravado. */
    async function recusadas(nome: string, sessao: TestSessao, alvo: { turmaId: string; disciplinaId: string; artefatoId: string }): Promise<void> {
      const antes = await retrato()
      const respostas = await nasDuasRotas(sessao, alvo)
      expect([nome, ...respostas.map(erroDe)]).toEqual([nome, naoEncontrado, naoEncontrado])
      expect(respostas.map(semRequisicao)).toEqual((await nasDuasRotas(sessao, inexistente())).map(semRequisicao))
      expect(await retrato()).toEqual(antes)
    }

    it('a outra escola: a turma, a disciplina e o artefato dela respondem como o inexistente, e a dona alcança os mesmos', async () => {
      const daB = await escrito(b)
      await recusadas('a escola B', a.professora, { turmaId: b.turma, disciplinaId: b.quimica, artefatoId: daB })
      await recusadas('a turma daqui com a disciplina da B', a.professora, { turmaId: a.turma, disciplinaId: b.quimica, artefatoId: daB })
      expect((await editar(b.professora, daB, [discursiva('Da dona')])).status).toBe(200)
    })

    it('o ano letivo anterior, em que a professora tem o vínculo confirmado, não se alcança', async () => {
      const anterior = await montarAnoAnterior(bancada, a)
      const copia = await copiarArtefatoParaOAnoAnterior(bancada, a, anterior, await escrito())
      await recusadas('o ano anterior', a.professora, { turmaId: anterior.turmaId, disciplinaId: a.quimica, artefatoId: copia.artefatoId })
    })

    it('a escola sem ano letivo em curso: as duas rotas respondem como o inexistente, e nada é gravado', async () => {
      const id = await escrito()
      await sql("update ano_letivo set situacao = 'encerrado' where id = $1", [a.anoLetivoId])
      try {
        await recusadas('sem ano em curso', a.professora, { turmaId: a.turma, disciplinaId: a.quimica, artefatoId: id })
      } finally {
        await sql("update ano_letivo set situacao = 'em_curso' where id = $1", [a.anoLetivoId])
      }
      expect((await editar(a.professora, id, [discursiva('Com o ano de volta')])).status).toBe(200)
    })

    it('na própria escola: sem vínculo na turma, noutra disciplina, com o vínculo encerrado aqui e aberto noutra turma ou disciplina, pendente ou contestado: o 404 do inexistente', async () => {
      const id = await escrito()
      const alvo = { turmaId: a.turma, disciplinaId: a.quimica, artefatoId: id }
      const nova = async (estado: 'confirmado' | 'pendente', turmaId = a.turma, disciplinaId = a.quimica): Promise<TestSessao> => {
        const sessao = await bancada.sessao(a.escolaId, 'professor')
        await vincularProfessor(bancada, a, sessao.usuarioId, turmaId, disciplinaId, estado)
        return sessao
      }
      const encerrar = (sessao: TestSessao) => sql("update vinculo set estado = 'encerrado', motivo_encerramento = 'realocacao', encerrado_em = now() where escola_id = $1 and usuario_id = $2 and turma_id = $3 and disciplina_id = $4", [a.escolaId, sessao.usuarioId, a.turma, a.quimica])
      const saiuDaTurma = await nova('confirmado')
      await vincularProfessor(bancada, a, saiuDaTurma.usuarioId, a.outraTurma, a.quimica)
      await encerrar(saiuDaTurma)
      const saiuDaDisciplina = await nova('confirmado')
      await vincularProfessor(bancada, a, saiuDaDisciplina.usuarioId, a.turma, a.fisica)
      await encerrar(saiuDaDisciplina)
      const contestada = await nova('pendente')
      await sql("update vinculo set estado = 'contestado', contestacao = 'nao_leciono', decidido_em = now() where escola_id = $1 and usuario_id = $2", [a.escolaId, contestada.usuarioId])

      await recusadas('sem vínculo', await bancada.sessao(a.escolaId, 'professor'), alvo)
      await recusadas('professora de Química da outra turma', a.colega, alvo)
      await recusadas('professora de Física da mesma turma', a.deFisica, alvo)
      await recusadas('vínculo encerrado aqui e aberto noutra turma', saiuDaTurma, alvo)
      await recusadas('vínculo encerrado aqui e aberto noutra disciplina', saiuDaDisciplina, alvo)
      await recusadas('vínculo pendente', await nova('pendente'), alvo)
      await recusadas('vínculo contestado', contestada, alvo)
    })

    it('o artefato do colega da mesma turma e disciplina não se edita, mesmo aplicado; o colega escreve o dele', async () => {
      const id = await escrito()
      const colega = await bancada.sessao(a.escolaId, 'professor')
      await vincularProfessor(bancada, a, colega.usuarioId, a.turma, a.quimica)
      await aplicarAtividade(rotas(), a.professora, id, a.turma)
      const antes = await retrato()
      const doColega = await editar(colega, id, [discursiva('Do colega')])
      expect(semRequisicao(doColega)).toEqual(semRequisicao(await editar(colega, randomUUID(), [discursiva()])))
      expect(erroDe(doColega)).toEqual(naoEncontrado)
      expect(await retrato()).toEqual(antes)
      expect((await escrever(colega, corpoAMao(a))).status).toBe(201)
    })

    it('a coordenação e o aluno não alcançam as duas rotas, e o id fora do formato é o 404 do inexistente', async () => {
      const id = await escrito()
      const antes = await retrato()
      for (const sessao of [a.coordenacao, a.aluno]) expect((await nasDuasRotas(sessao, { turmaId: a.turma, disciplinaId: a.quimica, artefatoId: id })).map(erroDe)).toEqual([naoEncontrado, naoEncontrado])
      expect(erroDe(await editar(a.professora, 'nao-e-uuid', [discursiva()]))).toEqual(naoEncontrado)
      expect(await retrato()).toEqual(antes)
    })
  })

  it('a escrita não leva enunciado, rubrica nem título ao log nem à auditoria', async () => {
    const titulo = 'Título sentinela sintético'
    const antesDoLog = linhasDeLog.length
    const auditorias = await contarNaEscola(bancada, 'auditoria', a.escolaId)
    const criado = await escrever(a.professora, corpoAMao(a, [discursiva()], { titulo }))
    expect(criado.status).toBe(201)
    const id = criado.corpo['id'] as string
    expect((await editar(a.professora, id, [discursiva()])).status).toBe(200)
    expect(erroDe(await editar(a.professora, id, [discursiva(SENTINELA, { textoMotivador: 'Texto de apoio.' })]))).toEqual(entradaInvalida)

    const novas = linhasDeLog.slice(antesDoLog)
    // O controle de que o log é capturado: a recusa aparece nele, só com o código.
    expect(novas.map((linha) => (JSON.parse(linha) as Record<string, unknown>)['codigo'])).toContain(ErrorCode.ENTRADA_INVALIDA)
    for (const proibido of [SENTINELA, SENTINELA_DA_RUBRICA, titulo]) expect(novas.join(''), proibido).not.toContain(proibido)
    expect(await contarNaEscola(bancada, 'auditoria', a.escolaId)).toBe(auditorias)
  })
})
