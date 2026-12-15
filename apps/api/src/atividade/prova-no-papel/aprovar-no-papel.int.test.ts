import { createDatabase, createPool, runInContext, type DatabasePool, type RequestContext } from '@educa/core'
import {
  conteudoDeAtividadeSchema,
  correcaoDoLoteResponseSchema,
  ErrorCode,
  folhasResponseSchema,
  listaDeEntregasResponseSchema,
  loteApresentadoSchema,
  meuDiagnosticoResponseSchema,
  type Discursiva,
} from '@educa/shared'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { urlDoBancoDeTeste } from '../../../../../tools/testes/integracao.setup.ts'
import { MedidorDeTeste } from '../../../../../tools/testes/metricas.ts'
import { alunosComSessao, aplicarAtividade, aprovarOLote, conteudoDeTeste, criarAtividade, encerrarAtividade, responderProva, rotasDaAtividade, type RotasDaAtividade } from '../../../test/atividade.fixture.js'
import { montarEscolaComAssistente, type EscolaComAssistente } from '../../../test/escola-assistente.fixture.js'
import { SessaoFixtures, type TestSessao } from '../../../test/sessao.fixture.js'
import { subirApi, type RespostaHttp, type TestApi } from '../../../test/test-api.js'
import { TEST_APP_OPTIONS } from '../../../test/test-config.js'
import { esperarNaTrava, WriteBlockTrigger } from '../../../test/write-block-trigger.js'
import { CorrecaoRepository } from '../correcao/correcao.repository.js'
import { MinhaAtividadeRepository } from '../minha-atividade/minha-atividade.repository.js'

/**
 * Aprovar o lote da prova no papel com as discursivas lançadas, e o aluno ler o resultado (assistente-e-papel-na-discursiva, 8.0; RF5; Tech Spec §4, §5 "Aprovar" e §7; `cenarios.md` §1, §3 e §5): no papel não há texto, então
 * pendente é o aluno do lote sem lançamento no número. As corridas vão em ordem forçada. Tudo sintético.
 */

const MIN = 60_000
const RUBRICA = { criterios: [{ nome: 'Argumentação', niveis: [{ nome: 'Ausente', descricao: 'Sem argumento sintético.' }, { nome: 'Presente', descricao: 'Com argumento sintético.' }] }] }
const DISCURSIVA: Discursiva = { formato: 'discursiva', enunciado: 'Enunciado sintético do reagente limitante.', habilidade: null, limiteDeCaracteres: 1500, rubrica: RUBRICA }
const SEGUNDA: Discursiva = { formato: 'discursiva', enunciado: 'Enunciado sintético do rendimento.', habilidade: null, limiteDeCaracteres: 800, rubrica: RUBRICA }
const NAO_ENCONTRADO = { status: 404, codigo: ErrorCode.NAO_ENCONTRADO }
const PENDENTES = { status: 409, codigo: ErrorCode.DISCURSIVAS_PENDENTES }
const CONFLITO = { status: 409, codigo: ErrorCode.CONFLITO }
const JA_DECIDIDA = { status: 409, codigo: ErrorCode.ENTREGA_JA_DECIDIDA }
const OK = { status: 200, codigo: undefined }

const erro = (resposta: RespostaHttp) => ({ status: resposta.status, codigo: resposta.corpo.erro?.codigo })

describe('aprovar o lote da prova no papel com as discursivas', () => {
  const bancada = new SessaoFixtures()
  const medidor = new MedidorDeTeste()
  let apoio: DatabasePool
  let api: TestApi
  let rotas: RotasDaAtividade
  let a: EscolaComAssistente
  let ana: TestSessao
  let bia: TestSessao
  let caio: TestSessao

  const sql = async <Registro extends Record<string, unknown>>(texto: string, valores: unknown[] = []): Promise<Registro[]> => (await bancada.pool.query(texto, valores)).rows as Registro[]

  /** A aplicação no papel: três objetivas (as questões 1 a 3) e as discursivas 4 e 5, ou as que se pedem. */
  async function aplicar(discursivas: readonly Discursiva[] = [DISCURSIVA, SEGUNDA]): Promise<string> {
    const titulo = `Prova sintética ${randomUUID()}`
    const conteudo = conteudoDeAtividadeSchema.parse({ ...conteudoDeTeste(a.materialId, titulo, [0, 1, 2]), ...(discursivas.length === 0 ? {} : { discursivas }) })
    const abre = new Date(Date.now() + 24 * 60 * MIN)
    return aplicarAtividade(rotas, a.professora, await criarAtividade(bancada, a, { conteudo }), a.turma, true, {
      modo: 'papel_foto',
      versoes: 1,
      janela: { abreEm: abre.toISOString(), fechaEm: new Date(abre.getTime() + 90 * MIN).toISOString() },
      embaralhar: { questoes: false, alternativas: false },
    })
  }

  /** O aluno presente: a folha lançada à mão com as três objetivas em branco. */
  async function marcarPresentes(id: string, alunos: readonly TestSessao[]): Promise<void> {
    const marcas = [1, 2, 3].map((posicao) => ({ posicao, marca: 'branco' }))
    for (const aluno of alunos) expect((await rotas.pedir(a.professora, 'PUT', `/v1/atividades-aplicadas/${id}/papel/alunos/${aluno.usuarioId}/respostas`, { marcas })).status).toBe(204)
  }

  /** O aluno presente pela folha lida (a foto), pelo código da folha dele, com as três objetivas em branco. */
  async function lerFolha(id: string, aluno: TestSessao): Promise<void> {
    const [folha] = await sql<{ codigo: string }>('select codigo from folha_resposta where atividade_aplicada_id = $1 and aluno_id = $2', [id, aluno.usuarioId])
    const marcas = [1, 2, 3].map((posicao) => ({ posicao, marca: 'branco', conferida: false }))
    expect(erro(await rotas.pedir(a.professora, 'PUT', `/v1/atividades-aplicadas/${id}/papel/leituras/${folha?.codigo ?? ''}`, { marcas }))).toEqual(OK)
  }

  async function encerrar(id: string): Promise<string> {
    const entregaId = await encerrarAtividade(rotas, a.professora, id)
    if (entregaId === null) throw new Error('a prova não criou o lote')
    return entregaId
  }

  async function encerradaCom(alunos: readonly TestSessao[], discursivas?: readonly Discursiva[]): Promise<{ id: string; entregaId: string }> {
    const id = await aplicar(discursivas)
    await marcarPresentes(id, alunos)
    return { id, entregaId: await encerrar(id) }
  }

  const lancar = (id: string, aluno: TestSessao, numero: number, corpo: Record<string, unknown> = {}) =>
    rotas.pedir(a.professora, 'PUT', `/v1/atividades-aplicadas/${id}/papel/alunos/${aluno.usuarioId}/discursivas/${String(numero)}`, { niveis: [1], devolutiva: null, ...corpo })
  const lancarCom = async (id: string, aluno: TestSessao, numero: number, corpo: Record<string, unknown> = {}): Promise<void> => expect(erro(await lancar(id, aluno, numero, corpo))).toEqual(OK)

  const lerCorrecao = async (id: string) => {
    const resposta = await rotas.correcao(a.professora, id)
    expect(resposta.status).toBe(200)
    return correcaoDoLoteResponseSchema.parse(resposta.corpo)
  }
  const tentarAprovar = async (id: string, entregaId: string): Promise<RespostaHttp> => {
    await lerCorrecao(id)
    return rotas.aprovarLote(a.professora, entregaId)
  }
  const diagnosticoDe = async (aluno: TestSessao, id: string) => {
    const resposta = await rotas.diagnostico(aluno, id)
    expect(resposta.status).toBe(200)
    return meuDiagnosticoResponseSchema.parse(resposta.corpo).discursivas
  }
  const pendentesNaLista = async (entregaId: string) => {
    const resposta = await rotas.pedir(a.professora, 'GET', '/v1/entregas?estado=pendente&limite=100')
    expect(resposta.status).toBe(200)
    return listaDeEntregasResponseSchema.parse(resposta.corpo).itens.find((item) => item.id === entregaId)?.discursivas
  }
  const lancadasNasFolhas = async (id: string, aluno: TestSessao) => {
    const resposta = await rotas.pedir(a.professora, 'GET', `/v1/atividades-aplicadas/${id}/papel/folhas`)
    expect(resposta.status).toBe(200)
    return folhasResponseSchema.parse(resposta.corpo).alunos.find((linha) => linha.alunoId === aluno.usuarioId)?.discursivas
  }
  const validacoesDe = (id: string) => sql<{ id: string; entrega_id: string; apresentado: unknown }>('select id, entrega_id, apresentado from validacao_do_lote where atividade_aplicada_id = $1 order by confirmada_em, id', [id])
  const discursivasDaValidacao = async (id: string) => (await validacoesDe(id)).map(({ apresentado }) => loteApresentadoSchema.parse(apresentado).discursivas)
  const versoesDe = (id: string) =>
    sql<{ aluno_id: string; numero: number; versao: number; devolutiva: string | null; aprovada_em: Date | null; validacao_id: string | null }>(
      'select aluno_id, numero, versao, devolutiva, aprovada_em, validacao_id from correcao_discursiva where atividade_aplicada_id = $1 order by aluno_id, numero, versao',
      [id],
    )

  const contexto = (escolaId: string, anoLetivoId: string): RequestContext => ({ requisicaoId: randomUUID(), escolaId, anoLetivoId, usuarioId: a.professora.usuarioId, papel: 'professor', sessaoId: a.professora.sessaoId })

  beforeAll(async () => {
    apoio = createPool({ url: urlDoBancoDeTeste(), maximoConexoes: 5, timeoutConexaoMs: 5_000, timeoutConsultaMs: 30_000 }, () => undefined)
    api = await subirApi(medidor.medidor, { ambiente: { LIMITE_REQ_USUARIO_MIN: '5000', LIMITE_REQ_ESCOLA_MIN: '5000' } }, undefined, TEST_APP_OPTIONS)
    rotas = rotasDaAtividade(api)
    a = await montarEscolaComAssistente(api, bancada)
    ;[ana, bia, caio] = (await alunosComSessao(bancada, a, a.turma, ['Aluna Sintética Ana', 'Aluna Sintética Bia', 'Aluno Sintético Caio'])) as [TestSessao, TestSessao, TestSessao]
  })

  afterAll(async () => {
    await api.app.close()
    await apoio.end()
    await bancada.fechar()
  })

  describe('a aprovação', () => {
    it('mista no papel, folha lançada, encerrada e todas as discursivas lançadas, uma em branco: o lote aprova, e a validação traz `corrigidas`, `emBranco` e `cega: false`', async () => {
      const id = await aplicar()
      await lerFolha(id, ana)
      await marcarPresentes(id, [bia])
      const entregaId = await encerrar(id)
      await lancarCom(id, ana, 4)
      await lancarCom(id, ana, 5)
      await lancarCom(id, bia, 4)
      await lancarCom(id, bia, 5, { niveis: null })

      const lida = await lerCorrecao(id)
      expect(lida).toMatchObject({ modo: 'papel_foto', podeAprovar: true, discursivasPendentes: { '4': 0, '5': 0 } })
      expect(lida.discursivas).toMatchObject({ corrigidas: 3, emBranco: 1, cega: false, corrigidasPor: [{ id: a.professora.usuarioId }] })
      expect(erro(await rotas.aprovarLote(a.professora, entregaId))).toEqual(OK)

      expect(await discursivasDaValidacao(id)).toEqual([{ corrigidas: 3, emBranco: 1, cega: false, corrigidasPor: [a.professora.usuarioId] }])
      const [validacao] = await validacoesDe(id)
      const versoes = await versoesDe(id)
      expect(versoes).toHaveLength(4)
      for (const versao of versoes) expect(versao).toMatchObject({ validacao_id: validacao?.id, aprovada_em: expect.any(Date) as Date })
    })

    it('uma discursiva sem lançamento: `podeAprovar` falso e `DISCURSIVAS_PENDENTES` sem gravar; a lista de entregas e as folhas contam o mesmo, cada lote o seu; lançada a última, aprova', async () => {
      const { id, entregaId } = await encerradaCom([ana, bia])
      // Outro lote no papel na mesma página, sem nada lançado, e um online com uma pendente: nenhum empresta lançamento nem aluno ao outro.
      const semNada = await encerradaCom([ana, bia])
      const conteudo = conteudoDeAtividadeSchema.parse({ ...conteudoDeTeste(a.materialId, `Online sintética ${randomUUID()}`, [0, 1, 2]), discursivas: [DISCURSIVA, SEGUNDA] })
      const online = await aplicarAtividade(rotas, a.professora, await criarAtividade(bancada, a, { conteudo }), a.turma)
      await responderProva(rotas, ana, online, [0, 1, 2], false)
      expect((await rotas.escrever(ana, online, 4, 'Texto sintético da Ana na quatro.', 1)).status).toBe(200)
      const entregaDaOnline = await encerrarAtividade(rotas, a.professora, online)
      await lancarCom(id, ana, 4)
      await lancarCom(id, ana, 5)
      await lancarCom(id, bia, 4)

      expect(await lerCorrecao(id)).toMatchObject({ podeAprovar: false, discursivasPendentes: { '4': 0, '5': 1 } })
      expect(erro(await rotas.aprovarLote(a.professora, entregaId))).toEqual(PENDENTES)
      // A online não é confundida com o papel: é por este campo que a tela escolhe entre lançar e corrigir.
      expect((await lerCorrecao(online)).modo).toBe('online_objetiva')
      expect(await validacoesDe(id)).toEqual([])
      expect((await versoesDe(id)).map((versao) => versao.aprovada_em)).toEqual([null, null, null])
      expect(await pendentesNaLista(entregaId)).toEqual({ objetivas: 3, pendentes: 1 })
      expect(await pendentesNaLista(semNada.entregaId)).toEqual({ objetivas: 3, pendentes: 4 })
      expect(await pendentesNaLista(entregaDaOnline ?? '')).toEqual({ objetivas: 3, pendentes: 1 })
      expect([await lancadasNasFolhas(id, ana), await lancadasNasFolhas(id, bia), await lancadasNasFolhas(id, caio)]).toEqual([{ lancadas: 2, total: 2 }, { lancadas: 1, total: 2 }, undefined])

      await lancarCom(id, bia, 5)
      expect(await pendentesNaLista(entregaId)).toEqual({ objetivas: 3, pendentes: 0 })
      expect(erro(await tentarAprovar(id, entregaId))).toEqual(OK)
    })

    it('em branco e depois lançada: conta a versão mais nova, 1 corrigida e 0 em branco, no lote que substitui o aprovado', async () => {
      const { id, entregaId } = await encerradaCom([ana], [DISCURSIVA])
      await lancarCom(id, ana, 4, { niveis: null })
      expect(erro(await tentarAprovar(id, entregaId))).toEqual(OK)
      expect(await discursivasDaValidacao(id)).toMatchObject([{ corrigidas: 0, emBranco: 1 }])

      await lancarCom(id, ana, 4, { niveis: [1], reabrir: true })
      expect((await lerCorrecao(id)).discursivas).toMatchObject({ corrigidas: 1, emBranco: 0 })
      await aprovarOLote(rotas, a.professora, id)
      expect(await discursivasDaValidacao(id)).toMatchObject([{ corrigidas: 0, emBranco: 1 }, { corrigidas: 1, emBranco: 0 }])
    })

    it('o transferido depois da prova fica pendente no lote até o lançamento, e depois o lote aprova', async () => {
      const [transferido] = (await alunosComSessao(bancada, a, a.turma, ['Aluno Sintético Transferido'])) as [TestSessao]
      const { id, entregaId } = await encerradaCom([transferido])
      await sql(`update vinculo set estado = 'encerrado', motivo_encerramento = 'desligamento', encerrado_em = now() where escola_id = $1 and usuario_id = $2 and turma_id = $3`, [a.escolaId, transferido.usuarioId, a.turma])
      await sql(`insert into vinculo (escola_id, ano_letivo_id, usuario_id, turma_id, papel, estado, criado_por, decidido_em) values ($1, $2, $3, $4, 'aluno', 'confirmado', $5, now())`, [a.escolaId, a.anoLetivoId, transferido.usuarioId, a.outraTurma, a.coordenacao.usuarioId])

      expect(await lerCorrecao(id)).toMatchObject({ podeAprovar: false, discursivasPendentes: { '4': 1, '5': 1 } })
      expect(erro(await rotas.aprovarLote(a.professora, entregaId))).toEqual(PENDENTES)
      await lancarCom(id, transferido, 4)
      await lancarCom(id, transferido, 5)
      expect(erro(await tentarAprovar(id, entregaId))).toEqual(OK)
    })
  })

  describe('as corridas da aprovação', () => {
    const lancarAsDuas = async (id: string): Promise<void> => {
      await lancarCom(id, ana, 4, { devolutiva: 'Devolutiva antes.' })
      await lancarCom(id, ana, 5)
    }
    const devolutivaDaQuatro = async (id: string) => (await versoesDe(id)).find((versao) => versao.numero === 4)?.devolutiva

    it('lançamento × aprovação, aprovação primeiro: o lançamento que chega depois espera e responde `CONFLITO`, e a versão aprovada fica como estava', async () => {
      const { id, entregaId } = await encerradaCom([ana])
      await lancarAsDuas(id)
      await lerCorrecao(id)
      const parada = new WriteBlockTrigger(apoio, { tabela: 'validacao_do_lote', evento: 'insert', quando: `new.atividade_aplicada_id = '${id}'` })
      await parada.armar()
      try {
        const aprovando = rotas.aprovarLote(a.professora, entregaId)
        await parada.esperarParadas()
        const lancando = lancar(id, ana, 4, { devolutiva: 'Devolutiva depois.' })
        await esperarNaTrava(apoio, '%"atividade_aplicada"."correcao_cega"%')
        await parada.soltar()
        expect(erro(await aprovando)).toEqual(OK)
        expect(erro(await lancando)).toEqual(CONFLITO)
      } finally {
        await parada.desarmar()
      }
      expect(await devolutivaDaQuatro(id)).toBe('Devolutiva antes.')
    })

    it('lançamento × aprovação, lançamento primeiro: a aprovação espera e leva a versão lançada', async () => {
      const { id, entregaId } = await encerradaCom([ana])
      await lancarAsDuas(id)
      await lerCorrecao(id)
      const parada = new WriteBlockTrigger(apoio, { tabela: 'correcao_discursiva', evento: 'update', quando: `new.atividade_aplicada_id = '${id}'` })
      await parada.armar()
      try {
        const lancando = lancar(id, ana, 4, { devolutiva: 'Devolutiva na corrida.' })
        await parada.esperarParadas()
        const aprovando = rotas.aprovarLote(a.professora, entregaId)
        await esperarNaTrava(apoio, '%from "atividade_aplicada"%for key share%')
        await parada.soltar()
        expect(erro(await lancando)).toEqual(OK)
        expect(erro(await aprovando)).toEqual(OK)
      } finally {
        await parada.desarmar()
      }
      expect((await versoesDe(id)).map((versao) => versao.aprovada_em)).toEqual([expect.any(Date), expect.any(Date)])
      expect(await devolutivaDaQuatro(id)).toBe('Devolutiva na corrida.')
    })

    it('aprovação × lançamento que falta: a aprovação espera e vê zero pendentes (não é `DISCURSIVAS_PENDENTES`); o que o professor leu mudou, ela responde `CONFLITO` sem gravar, e lida de novo aprova', async () => {
      const { id, entregaId } = await encerradaCom([ana])
      await lancarCom(id, ana, 4)
      expect(await lerCorrecao(id)).toMatchObject({ discursivasPendentes: { '4': 0, '5': 1 } })
      const parada = new WriteBlockTrigger(apoio, { tabela: 'correcao_discursiva', evento: 'insert', quando: `new.atividade_aplicada_id = '${id}' and new.numero = 5` })
      await parada.armar()
      try {
        const lancando = lancar(id, ana, 5)
        await parada.esperarParadas()
        const aprovando = rotas.aprovarLote(a.professora, entregaId)
        await esperarNaTrava(apoio, '%from "atividade_aplicada"%for key share%')
        await parada.soltar()
        expect(erro(await lancando)).toEqual(OK)
        expect(erro(await aprovando)).toEqual(CONFLITO)
      } finally {
        await parada.desarmar()
      }
      expect(await validacoesDe(id)).toEqual([])
      expect(erro(await tentarAprovar(id, entregaId))).toEqual(OK)
    })

    it('clique duplo em aprovar: uma validação no lote do papel, um 200 e um `ENTREGA_JA_DECIDIDA`', async () => {
      const { id, entregaId } = await encerradaCom([ana])
      await lancarAsDuas(id)
      await lerCorrecao(id)

      const respostas = await Promise.all([rotas.aprovarLote(a.professora, entregaId), rotas.aprovarLote(a.professora, entregaId)])

      expect(respostas.map(erro).sort((x, y) => x.status - y.status)).toEqual([OK, JA_DECIDIDA])
      expect(await validacoesDe(id)).toHaveLength(1)
    })
  })

  describe('o que o aluno lê', () => {
    it('`meu-diagnostico` no papel: nada antes da aprovação; aprovado, `texto` nulo sem ler texto nenhum, o nível e a devolutiva, a em branco marcada; a versão pendente da reabertura não aparece', async () => {
      const { id, entregaId } = await encerradaCom([ana])
      await lancarCom(id, ana, 4, { devolutiva: 'Devolutiva sintética aprovada.' })
      await lancarCom(id, ana, 5, { niveis: null })
      expect(erro(await rotas.diagnostico(ana, id))).toEqual(NAO_ENCONTRADO)
      expect(erro(await tentarAprovar(id, entregaId))).toEqual(OK)

      const [{ nome } = { nome: '' }] = await sql<{ nome: string }>('select nome from usuario where id = $1', [a.professora.usuarioId])
      const esperado = [
        { numero: 4, texto: null, emBranco: false, correcao: { niveis: [1], devolutiva: 'Devolutiva sintética aprovada.', corrigidaPor: { nome } } },
        { numero: 5, texto: null, emBranco: true, correcao: { niveis: null, devolutiva: null, corrigidaPor: { nome } } },
      ]
      const textos = vi.spyOn(MinhaAtividadeRepository.prototype, 'textosDoDiagnostico')
      expect(await diagnosticoDe(ana, id)).toMatchObject(esperado)
      expect(textos).not.toHaveBeenCalled()
      textos.mockRestore()
      // A resposta crua, sem passar pelo esquema: nenhuma chave além das do enunciado, do `texto` nulo e da correção.
      const cru = (await rotas.diagnostico(ana, id)).corpo['discursivas'] as Array<Record<string, object>>
      expect(cru.map((item) => [Object.keys(item).sort(), Object.keys(item['correcao'] ?? {}).sort()])).toEqual(
        Array.from({ length: 2 }, () => [['correcao', 'emBranco', 'enunciado', 'formato', 'numero', 'rubrica', 'texto'], ['corrigidaPor', 'devolutiva', 'niveis']]),
      )

      await lancarCom(id, ana, 4, { niveis: [0], devolutiva: 'Devolutiva ainda pendente.', reabrir: true })
      expect(await diagnosticoDe(ana, id)).toMatchObject(esperado)
    })
  })

  describe('as folhas com as lançadas', () => {
    const linhas = async (id: string) => {
      const resposta = await rotas.pedir(a.professora, 'GET', `/v1/atividades-aplicadas/${id}/papel/folhas`)
      expect(resposta.status).toBe(200)
      return new Map(folhasResponseSchema.parse(resposta.corpo).alunos.map((linha) => [linha.alunoId, [linha.situacao, linha.discursivas] as const]))
    }

    it('só a encerrada com discursiva traz `discursivas`, e só de quem é do lote (a folha lida e o lançamento à mão): a aberta, a só objetiva e quem faltou vêm sem o campo', async () => {
      const id = await aplicar()
      await lerFolha(id, ana)
      await marcarPresentes(id, [bia])
      // Aberta: a presença já existe, e o campo ainda não.
      expect([(await linhas(id)).get(ana.usuarioId), (await linhas(id)).get(bia.usuarioId)]).toEqual([['lida', undefined], ['manual', undefined]])

      expect(await encerrarAtividade(rotas, a.professora, id)).not.toBeNull()
      await lancarCom(id, ana, 4)
      const depois = await linhas(id)
      expect([depois.get(ana.usuarioId), depois.get(bia.usuarioId), depois.get(caio.usuarioId)]).toEqual([['lida', { lancadas: 1, total: 2 }], ['manual', { lancadas: 0, total: 2 }], ['falta', undefined]])

      const soObjetiva = await aplicar([])
      await marcarPresentes(soObjetiva, [ana])
      expect(await encerrarAtividade(rotas, a.professora, soObjetiva)).not.toBeNull()
      expect((await linhas(soObjetiva)).get(ana.usuarioId)).toEqual(['manual', undefined])
    })
  })

  describe('o escopo das leituras do lote no papel', () => {
    it('os alunos do lote e o que falta lançar só são lidos na escola e no ano do contexto, e sem aluno nada é lido', async () => {
      const { id, entregaId } = await encerradaCom([ana])
      await lancarCom(id, ana, 4)
      // Outro lote na mesma escola e no mesmo ano: sem a cláusula da entrega, a aluna dele viria junto.
      await encerradaCom([bia])
      const outra = await montarEscolaComAssistente(api, bancada)
      const lido = (escolaId: string, anoLetivoId: string) =>
        runInContext(contexto(escolaId, anoLetivoId), async () => {
          const repository = new CorrecaoRepository(createDatabase(apoio))
          return { alunos: await repository.alunosDosLotes([entregaId]), pendentes: await repository.pendentesNoPapel(id, [ana.usuarioId], [4, 5]) }
        })

      expect(await lido(a.escolaId, a.anoLetivoId)).toEqual({ alunos: [{ entregaId, alunoId: ana.usuarioId }], pendentes: [{ alunoId: ana.usuarioId, numero: 5 }] })
      // Com a escola trocada e o ano da A (e o contrário), só uma cláusula separa: nenhum aluno, e o lançamento da A não cobre nada.
      const nada = { alunos: [], pendentes: [{ alunoId: ana.usuarioId, numero: 4 }, { alunoId: ana.usuarioId, numero: 5 }] }
      expect(await lido(outra.escolaId, a.anoLetivoId)).toEqual(nada)
      expect(await lido(a.escolaId, outra.anoLetivoId)).toEqual(nada)

      let leituras = 0
      const repository = new CorrecaoRepository(createDatabase(apoio))
      const dosLotes = repository.consultaDosAlunosDosLotes.bind(repository)
      const dasVersoes = repository.corrigidasDasAplicacoes.bind(repository)
      repository.consultaDosAlunosDosLotes = (ids) => {
        leituras += 1
        return dosLotes(ids)
      }
      repository.corrigidasDasAplicacoes = (ids) => {
        leituras += 1
        return dasVersoes(ids)
      }
      await runInContext(contexto(a.escolaId, a.anoLetivoId), async () => {
        expect(await repository.alunosDosLotes([])).toEqual([])
        expect(await repository.pendentesNoPapel(id, [], [4, 5])).toEqual([])
      })
      expect(leituras).toBe(0)
    })
  })
})
