import { createPool, type DatabasePool } from '@educa/core'
import { conteudoDeAtividadeSchema, discursivasDoAlunoNoPapelResponseSchema, ErrorCode, meuDiagnosticoResponseSchema, type Discursiva } from '@educa/shared'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { urlDoBancoDeTeste } from '../../../../../tools/testes/integracao.setup.ts'
import { MedidorDeTeste } from '../../../../../tools/testes/metricas.ts'
import { alunosComSessao, aplicarAtividade, aprovarOLote, conteudoDeTeste, criarAtividade, encerrarAtividade, responderProva, rotasDaAtividade, type RotasDaAtividade } from '../../../test/atividade.fixture.js'
import { montarEscolaComAssistente, vincularProfessor, type EscolaComAssistente } from '../../../test/escola-assistente.fixture.js'
import { SessaoFixtures, type TestSessao } from '../../../test/sessao.fixture.js'
import { subirApi, type RespostaHttp, type TestApi } from '../../../test/test-api.js'
import { TEST_APP_OPTIONS } from '../../../test/test-config.js'
import { esperarNaTrava, WriteBlockTrigger } from '../../../test/write-block-trigger.js'

/**
 * O lançamento das discursivas do papel (assistente-e-papel-na-discursiva, 7.0; RF5; Tech Spec §4, §5 "Lançar" e §7; `cenarios.md` §1, §3 e §5): o professor marca o nível de cada critério e escreve a devolutiva, por aluno, na aplicação no papel
 * encerrada, pelo mesmo núcleo da correção online (reabrir, suspensão, lote substituto). O isolamento está em `prova-no-papel-isolamento.int.test.ts`. As corridas vão em ordem forçada. Tudo sintético.
 */

const MIN = 60_000
const RUBRICA = { criterios: [{ nome: 'Argumentação', niveis: [{ nome: 'Ausente', descricao: 'Sem argumento sintético.' }, { nome: 'Presente', descricao: 'Com argumento sintético.' }] }] }
const DISCURSIVA: Discursiva = { formato: 'discursiva', enunciado: 'Enunciado sintético do reagente limitante.', habilidade: null, limiteDeCaracteres: 1500, rubrica: RUBRICA }
const SEGUNDA: Discursiva = { formato: 'discursiva', enunciado: 'Enunciado sintético do rendimento.', habilidade: null, limiteDeCaracteres: 800, rubrica: RUBRICA }
/** A redação vem sozinha: a prova dela não tem objetiva nem outra discursiva. */
const REDACAO: Discursiva = { formato: 'redacao', enunciado: 'Tema sintético da redação', genero: 'Artigo de opinião', textoMotivador: 'Texto motivador sintético.', habilidade: null, limiteDeCaracteres: 3000, rubrica: RUBRICA }
const NAO_ENCONTRADO = { status: 404, codigo: ErrorCode.NAO_ENCONTRADO }
const NIVEL_INVALIDO = { status: 422, codigo: ErrorCode.NIVEL_INVALIDO }
const ENTRADA_INVALIDA = { status: 400, codigo: ErrorCode.ENTRADA_INVALIDA }
const CONFLITO = { status: 409, codigo: ErrorCode.CONFLITO }
const SUSPENSA = { status: 409, codigo: ErrorCode.FUNCAO_SUSPENSA }

const erro = (resposta: RespostaHttp) => ({ status: resposta.status, codigo: resposta.corpo.erro?.codigo })

describe('o lançamento das discursivas da prova no papel', () => {
  const bancada = new SessaoFixtures()
  const medidor = new MedidorDeTeste()
  const linhasDeLog: string[] = []
  /** O pool dos gatilhos e das esperas: cada gatilho armado segura uma conexão, e a bancada só tem duas. */
  let apoio: DatabasePool
  let api: TestApi
  let rotas: RotasDaAtividade
  let a: EscolaComAssistente
  let ana: TestSessao
  let bia: TestSessao
  let segundoProfessor: TestSessao

  const sql = async <Registro extends Record<string, unknown>>(texto: string, valores: unknown[] = []): Promise<Registro[]> => (await bancada.pool.query(texto, valores)).rows as Registro[]

  /** A aplicação no papel, por padrão mista: três objetivas (as questões 1 a 3) e as discursivas 4 e 5. */
  async function aplicar({ discursivas = [DISCURSIVA, SEGUNDA], gabaritos = [0, 1, 2], escola = a }: { discursivas?: readonly Discursiva[]; gabaritos?: readonly number[]; escola?: EscolaComAssistente } = {}): Promise<string> {
    const titulo = `Prova sintética ${randomUUID()}`
    const questoes = gabaritos.length === 0 ? [] : conteudoDeTeste(escola.materialId, titulo, gabaritos).questoes
    const conteudo = conteudoDeAtividadeSchema.parse({ tipo: 'atividade_objetiva', titulo, questoes, discursivas })
    const abre = new Date(Date.now() + 24 * 60 * MIN)
    return aplicarAtividade(rotas, escola.professora, await criarAtividade(bancada, escola, { turmaId: escola.turma, conteudo }), escola.turma, true, {
      modo: 'papel_foto',
      versoes: 1,
      janela: { abreEm: abre.toISOString(), fechaEm: new Date(abre.getTime() + 90 * MIN).toISOString() },
      embaralhar: { questoes: false, alternativas: false },
    })
  }

  /** O aluno presente: a folha com as três objetivas em branco, ou, na prova sem objetiva, o "Marcar presente". */
  async function marcarPresentes(id: string, alunos: readonly TestSessao[], objetivas = 3, escola: EscolaComAssistente = a): Promise<void> {
    const marcas = Array.from({ length: objetivas }, (_, indice) => ({ posicao: indice + 1, marca: 'branco' }))
    for (const aluno of alunos) expect((await rotas.pedir(escola.professora, 'PUT', `/v1/atividades-aplicadas/${id}/papel/alunos/${aluno.usuarioId}/respostas`, { marcas })).status).toBe(204)
  }

  async function encerradaCom(alunos: readonly TestSessao[]): Promise<string> {
    const id = await aplicar()
    await marcarPresentes(id, alunos)
    await encerrarAtividade(rotas, a.professora, id)
    return id
  }

  const caminho = (id: string, aluno: TestSessao, numero?: number | string): string => `/v1/atividades-aplicadas/${id}/papel/alunos/${aluno.usuarioId}/discursivas${numero === undefined ? '' : `/${String(numero)}`}`
  const ler = (id: string, aluno: TestSessao, sessao: TestSessao = a.professora) => rotas.pedir(sessao, 'GET', caminho(id, aluno))
  const lancar = (id: string, aluno: TestSessao, numero: number | string, corpo: Record<string, unknown> = {}, sessao: TestSessao = a.professora) =>
    rotas.pedir(sessao, 'PUT', caminho(id, aluno, numero), { niveis: [1], devolutiva: null, ...corpo })
  const lancarAsDuas = async (id: string, aluno: TestSessao, sessao: TestSessao = a.professora): Promise<void> => {
    for (const numero of [4, 5]) expect((await lancar(id, aluno, numero, {}, sessao)).status).toBe(200)
  }
  const lidas = async (id: string, aluno: TestSessao) => {
    const resposta = await ler(id, aluno)
    expect(resposta.status).toBe(200)
    return discursivasDoAlunoNoPapelResponseSchema.parse(resposta.corpo).discursivas.map(({ numero, correcao }) => ({ numero, correcao }))
  }
  const cabecalhoDeCache = async (metodo: 'GET' | 'PUT', endereco: string, corpo?: unknown) => {
    const resposta = await fetch(`${api.url}${endereco}`, {
      method: metodo,
      headers: { Authorization: `Bearer ${await a.professora.tokenNovo()}`, ...(corpo === undefined ? {} : { 'content-type': 'application/json' }) },
      ...(corpo === undefined ? {} : { body: JSON.stringify(corpo) }),
    })
    await resposta.arrayBuffer()
    return { status: resposta.status, cache: resposta.headers.get('cache-control') }
  }

  const versoesDe = (id: string) =>
    sql<{ aluno_id: string; numero: number; versao: number; niveis: number[] | null; devolutiva: string | null; cega: boolean; corrigida_por: string }>(
      'select aluno_id, numero, versao, niveis, devolutiva, cega, corrigida_por from correcao_discursiva where atividade_aplicada_id = $1 order by aluno_id, numero, versao',
      [id],
    )
  const versoesDoAluno = async (id: string, aluno: TestSessao) => (await versoesDe(id)).filter((versao) => versao.aluno_id === aluno.usuarioId)
  const lotesDe = (id: string) => sql<{ id: string; estado: string; substitui_id: string | null }>(`select id, estado, substitui_id from entrega where atividade_aplicada_id = $1 and tipo = 'lote_de_correcao' order by id`, [id])
  const correcoesDoLote = (entregaId: string) => sql<{ aluno_id: string; destaques: string[] }>('select aluno_id, destaques from correcao where entrega_id = $1 order by aluno_id', [entregaId])
  const auditoriasDeReabertura = (id: string) => sql<{ depois: Record<string, unknown> }>(`select depois from auditoria where escola_id = $1 and acao = 'correcao_discursiva.reaberta' and entidade_id = $2`, [a.escolaId, id])
  const suspender = (escola: EscolaComAssistente, funcao: string) => sql('insert into suspensao_de_funcao (escola_id, funcao, suspensa_por) values ($1, $2, $3)', [escola.escolaId, funcao, escola.coordenacao.usuarioId])
  const retomar = (escola: EscolaComAssistente) => sql('update suspensao_de_funcao set retomada_em = greatest(now(), suspensa_em), retomada_por = $2 where escola_id = $1 and retomada_em is null', [escola.escolaId, escola.coordenacao.usuarioId])

  beforeAll(async () => {
    apoio = createPool({ url: urlDoBancoDeTeste(), maximoConexoes: 5, timeoutConexaoMs: 5_000, timeoutConsultaMs: 30_000 }, () => undefined)
    api = await subirApi(medidor.medidor, { ambiente: { LIMITE_REQ_USUARIO_MIN: '5000', LIMITE_REQ_ESCOLA_MIN: '5000' } }, linhasDeLog, TEST_APP_OPTIONS)
    rotas = rotasDaAtividade(api)
    a = await montarEscolaComAssistente(api, bancada)
    ;[ana, bia] = (await alunosComSessao(bancada, a, a.turma, ['Aluna Sintética Ana', 'Aluna Sintética Bia'])) as [TestSessao, TestSessao]
    segundoProfessor = await bancada.sessao(a.escolaId, 'professor')
    await vincularProfessor(bancada, a, segundoProfessor.usuarioId, a.turma, a.quimica)
  })

  afterAll(async () => {
    await api.app.close()
    await apoio.end()
    await bancada.fechar()
  })

  describe('ler e lançar', () => {
    it('o `GET` traz o aluno e as discursivas, com o número da prova e a questão do professor, sem `correcao` enquanto nada foi lançado, sem `ref` nem semente e com `no-store`', async () => {
      const id = await encerradaCom([ana])
      const resposta = await ler(id, ana)

      expect(resposta.status).toBe(200)
      expect(resposta.corpo).toEqual({
        aluno: { id: ana.usuarioId, nome: 'Aluna Sintética Ana' },
        discursivas: [
          { numero: 4, questao: { formato: 'discursiva', enunciado: DISCURSIVA.enunciado, limiteDeCaracteres: 1500, rubrica: RUBRICA } },
          { numero: 5, questao: { formato: 'discursiva', enunciado: SEGUNDA.enunciado, limiteDeCaracteres: 800, rubrica: RUBRICA } },
        ],
      })
      expect(await cabecalhoDeCache('GET', caminho(id, ana))).toEqual({ status: 200, cache: 'no-store' })
    })

    it('o `PUT` grava a versão 1 pendente, sem cegueira e com o autor da sessão, com `niveis` nulo como em branco; o `GET` mostra o lançado e o colega não muda', async () => {
      const id = await encerradaCom([ana, bia])

      const primeira = await lancar(id, ana, 4, { devolutiva: 'Devolutiva sintética.' })
      const emBranco = await lancar(id, ana, 5, { niveis: null })

      expect([primeira.status, primeira.corpo]).toEqual([200, { niveis: [1], devolutiva: 'Devolutiva sintética.', versao: 1, aprovada: false }])
      expect([emBranco.status, emBranco.corpo]).toEqual([200, { niveis: null, devolutiva: null, versao: 1, aprovada: false }])
      expect(await versoesDoAluno(id, ana)).toMatchObject([
        { numero: 4, versao: 1, niveis: [1], devolutiva: 'Devolutiva sintética.', cega: false, corrigida_por: a.professora.usuarioId },
        { numero: 5, versao: 1, niveis: null, devolutiva: null, cega: false },
      ])
      expect(await lidas(id, ana)).toEqual([
        { numero: 4, correcao: { niveis: [1], devolutiva: 'Devolutiva sintética.', versao: 1, aprovada: false } },
        { numero: 5, correcao: { niveis: null, devolutiva: null, versao: 1, aprovada: false } },
      ])
      expect(await lidas(id, bia)).toEqual([{ numero: 4 }, { numero: 5 }])
      // Noutra aplicação em que a mesma aluna está no lote, nada deste lançamento aparece.
      expect(await lidas(await encerradaCom([ana]), ana)).toEqual([{ numero: 4 }, { numero: 5 }])
      expect(await cabecalhoDeCache('PUT', caminho(id, ana, 4), { niveis: [0], devolutiva: null })).toEqual({ status: 200, cache: 'no-store' })
    })

    it('antes de encerrar, na prova online, no aluno sem tentativa, no de outra aplicação e no `numero` que não é de discursiva: o `404` do inexistente, e nada é gravado', async () => {
      const [outra] = (await alunosComSessao(bancada, a, a.turma, ['Aluna Sintética de Outra Aplicação'])) as [TestSessao]
      const aberta = await aplicar()
      await marcarPresentes(aberta, [ana])
      expect([erro(await ler(aberta, ana)), erro(await lancar(aberta, ana, 4))]).toEqual([NAO_ENCONTRADO, NAO_ENCONTRADO])
      expect(await versoesDe(aberta)).toEqual([])
      await encerrarAtividade(rotas, a.professora, aberta)

      const daOutra = await encerradaCom([outra])
      expect([erro(await ler(aberta, bia)), erro(await lancar(aberta, bia, 4))], 'sem tentativa').toEqual([NAO_ENCONTRADO, NAO_ENCONTRADO])
      expect([erro(await ler(aberta, outra)), erro(await lancar(aberta, outra, 4))], 'de outra aplicação').toEqual([NAO_ENCONTRADO, NAO_ENCONTRADO])
      for (const numero of [1, 3, 6, 'x']) expect([numero, erro(await lancar(aberta, ana, numero))]).toEqual([numero, NAO_ENCONTRADO])

      const conteudo = conteudoDeAtividadeSchema.parse({ ...conteudoDeTeste(a.materialId, `Online sintética ${randomUUID()}`, [0, 1, 2]), discursivas: [DISCURSIVA] })
      const online = await aplicarAtividade(rotas, a.professora, await criarAtividade(bancada, a, { conteudo }), a.turma)
      await responderProva(rotas, ana, online, [0, 1, 2], false)
      await encerrarAtividade(rotas, a.professora, online)
      expect([erro(await ler(online, ana)), erro(await lancar(online, ana, 4))], 'a online').toEqual([NAO_ENCONTRADO, NAO_ENCONTRADO])

      for (const id of [aberta, daOutra, online]) expect(await versoesDe(id)).toEqual([])
      // O controle: encerrada, a presente é lida e lançada.
      expect((await lancar(aberta, ana, 4)).status).toBe(200)
    })

    it('o nível fora da rubrica ou em número diferente do de critérios é `NIVEL_INVALIDO`, e a devolutiva acima do teto do formato é `ENTRADA_INVALIDA`; nada é gravado', async () => {
      const id = await encerradaCom([ana])

      for (const niveis of [[2], [-1], [0, 1], []]) expect([niveis, erro(await lancar(id, ana, 4, { niveis }))]).toEqual([niveis, NIVEL_INVALIDO])
      expect(erro(await lancar(id, ana, 4, { devolutiva: 'a'.repeat(1501) }))).toEqual(ENTRADA_INVALIDA)
      expect(await versoesDe(id)).toEqual([])
      expect((await lancar(id, ana, 4, { devolutiva: 'a'.repeat(1500) })).status).toBe(200)
    })

    it('na redação, o presente sem objetiva é lido com o gênero e o texto motivador, e o teto da devolutiva é o da redação', async () => {
      const id = await aplicar({ discursivas: [REDACAO], gabaritos: [] })
      await marcarPresentes(id, [ana], 0)
      await encerrarAtividade(rotas, a.professora, id)

      expect((await ler(id, ana)).corpo['discursivas']).toEqual([{ numero: 1, questao: { formato: 'redacao', enunciado: REDACAO.enunciado, genero: REDACAO.genero, textoMotivador: REDACAO.textoMotivador, limiteDeCaracteres: 3000, rubrica: RUBRICA } }])
      // Os 1.501 que a discursiva recusa passam na redação.
      expect((await lancar(id, ana, 1, { devolutiva: 'a'.repeat(1501) })).status).toBe(200)
      expect(erro(await lancar(id, ana, 1, { devolutiva: 'a'.repeat(3001) }))).toEqual(ENTRADA_INVALIDA)
    })

    it('dois alunos com o mesmo nome no lote: o `PUT` num `id` não toca o outro', async () => {
      const homonimos = (await alunosComSessao(bancada, a, a.turma, ['Ana Souza Sintética', 'Ana Souza Sintética'])) as [TestSessao, TestSessao]
      const [primeira, segunda] = homonimos
      const id = await encerradaCom(homonimos)

      expect((await lancar(id, segunda, 4, { devolutiva: 'Só a segunda.' })).status).toBe(200)

      expect(await versoesDoAluno(id, primeira)).toEqual([])
      expect((await versoesDoAluno(id, segunda)).map((versao) => versao.devolutiva)).toEqual(['Só a segunda.'])
    })

    it('com `conversa_e_ferramentas` suspensa na escola, o lançamento segue', async () => {
      const id = await encerradaCom([ana])
      await suspender(a, 'conversa_e_ferramentas')
      try {
        expect((await lancar(id, ana, 4)).status).toBe(200)
      } finally {
        await retomar(a)
      }
    })

    it('nada do que o professor escreve, nem o enunciado nem o nome, vai ao log: nem na gravação, nem na recusa', async () => {
      const id = await encerradaCom([ana])
      const sentinela = `SENTINELA-${randomUUID()}`
      const antes = linhasDeLog.length

      expect((await lancar(id, ana, 4, { devolutiva: sentinela })).status).toBe(200)
      expect(erro(await lancar(id, ana, 4, { niveis: [9], devolutiva: sentinela }))).toEqual(NIVEL_INVALIDO)

      const linhas = linhasDeLog.slice(antes).join('\n')
      expect(linhas).toContain('"evento":"http.erro"')
      expect(linhas).not.toContain(sentinela)
      expect(linhas).not.toContain(DISCURSIVA.enunciado)
      expect(linhas).not.toContain('Aluna Sintética Ana')
    })
  })

  describe('depois de aprovar', () => {
    it('sem `reabrir` é `CONFLITO`; com ele, a versão 2 pendente num lote substituto, o `GET` mostra a 2, o aluno segue lendo a 1, e o destaque "em branco" não aparece, nem no substituto recalculado', async () => {
      // Alunos sem histórico e com as objetivas todas em branco: só a regra do papel com discursiva os livra do destaque "em branco".
      const alunos = (await alunosComSessao(bancada, a, a.turma, ['Aluna Sintética Dani', 'Aluno Sintético Edu'])) as [TestSessao, TestSessao]
      const [dani, edu] = alunos
      const id = await encerradaCom(alunos)
      await lancarAsDuas(id, dani)
      await lancarAsDuas(id, edu)
      await aprovarOLote(rotas, a.professora, id)
      const [aprovado] = await lotesDe(id)
      const antes = await versoesDe(id)

      expect(erro(await lancar(id, dani, 4, { niveis: [0] }))).toEqual(CONFLITO)
      expect(await versoesDe(id)).toEqual(antes)
      expect(await lotesDe(id)).toMatchObject([{ estado: 'aprovada' }])

      const reaberta = await lancar(id, dani, 4, { niveis: [0], devolutiva: 'Reaberta.', reabrir: true })
      expect([reaberta.status, reaberta.corpo]).toEqual([200, { niveis: [0], devolutiva: 'Reaberta.', versao: 2, aprovada: false }])
      const lotes = await lotesDe(id)
      expect(lotes).toMatchObject([{ estado: 'aprovada' }, { estado: 'pendente', substitui_id: aprovado?.id }])
      const pendente = lotes[1]?.id ?? ''
      expect(await auditoriasDeReabertura(id)).toEqual([{ depois: { alunoId: dani.usuarioId, numero: 4, versao: 2, entregaId: pendente } }])
      // A pendente se grava de novo sem `reabrir`, na mesma versão.
      expect((await lancar(id, dani, 4, { niveis: [0], devolutiva: 'Reaberta.' })).corpo['versao']).toBe(2)
      expect(await lidas(id, dani)).toEqual([
        { numero: 4, correcao: { niveis: [0], devolutiva: 'Reaberta.', versao: 2, aprovada: false } },
        { numero: 5, correcao: { niveis: [1], devolutiva: null, versao: 1, aprovada: true } },
      ])
      const doAluno = meuDiagnosticoResponseSchema.parse((await rotas.diagnostico(dani, id)).corpo)
      expect(doAluno.discursivas?.[0]?.correcao).toMatchObject({ niveis: [1], devolutiva: null })
      expect((await correcoesDoLote(pendente)).map((correcao) => correcao.destaques)).toEqual([[], []])

      // O recálculo do pendente (o gabarito corrigido) passa pela mesma regra.
      expect((await rotas.pedir(a.professora, 'POST', `/v1/atividades-aplicadas/${id}/gabarito`, { questao: 2, alternativa: 2 })).status).toBe(200)
      expect(await sql('select gabarito from entrega where id = $1', [pendente])).toEqual([{ gabarito: [0, 2, 2] }])
      expect((await correcoesDoLote(pendente)).map((correcao) => correcao.destaques)).toEqual([[], []])
    })

    it('com a correção de objetiva suspensa: reabrir sem lote pendente é `FUNCAO_SUSPENSA` sem gravar; o lançamento comum segue; com o substituto pendente, junta-se a ele', async () => {
      const c = await montarEscolaComAssistente(api, bancada)
      const alunos = (await alunosComSessao(bancada, c, c.turma, ['Aluna Sintética Suspensa', 'Aluna Sintética Colega'])) as [TestSessao, TestSessao]
      const [aluna, colega] = alunos
      const id = await aplicar({ escola: c })
      const comum = await aplicar({ escola: c })
      await marcarPresentes(id, alunos, 3, c)
      await marcarPresentes(comum, [aluna], 3, c)
      await encerrarAtividade(rotas, c.professora, id)
      await lancarAsDuas(id, aluna, c.professora)
      await lancarAsDuas(id, colega, c.professora)
      await aprovarOLote(rotas, c.professora, id)
      await encerrarAtividade(rotas, c.professora, comum)
      const reabrir = (quem: TestSessao) => lancar(id, quem, 4, { niveis: [0], reabrir: true }, c.professora)

      try {
        await suspender(c, 'correcao_de_objetiva')
        expect(erro(await reabrir(aluna))).toEqual(SUSPENSA)
        expect((await versoesDoAluno(id, aluna)).map((versao) => versao.versao)).toEqual([1, 1])
        expect(await lotesDe(id)).toMatchObject([{ estado: 'aprovada' }])
        expect((await lancar(comum, aluna, 4, {}, c.professora)).status).toBe(200)

        await retomar(c)
        expect((await reabrir(aluna)).status).toBe(200)
        await suspender(c, 'correcao_de_objetiva')
        expect((await reabrir(colega)).status).toBe(200)
        expect(await lotesDe(id)).toMatchObject([{ estado: 'aprovada' }, { estado: 'pendente' }])
      } finally {
        await retomar(c)
      }
    })
  })

  describe('as corridas (`cenarios.md` §3)', () => {
    /** A primeira para no gatilho com a aplicação travada; a segunda chega, espera na trava dela, e só então a primeira segue. */
    async function emOrdem(quando: string, primeira: () => Promise<RespostaHttp>, segunda: () => Promise<RespostaHttp>): Promise<void> {
      const parada = new WriteBlockTrigger(apoio, { tabela: 'correcao_discursiva', evento: 'insert', quando })
      await parada.armar()
      let daPrimeira: Promise<RespostaHttp> | undefined
      let daSegunda: Promise<RespostaHttp> | undefined
      try {
        daPrimeira = primeira()
        await parada.esperarParadas()
        daSegunda = segunda()
        await esperarNaTrava(apoio, '%"atividade_aplicada"."correcao_cega"%')
        await parada.soltar()
        expect((await daPrimeira).status).toBe(200)
        expect((await daSegunda).status).toBe(200)
      } finally {
        await parada.desarmar()
        await Promise.allSettled([daPrimeira, daSegunda])
      }
    }

    it('lançamento duplo, o primeiro segurando a aplicação: uma versão pendente só, com a devolutiva do segundo', async () => {
      const id = await encerradaCom([ana])
      await emOrdem(
        `new.atividade_aplicada_id = '${id}'`,
        () => lancar(id, ana, 4, { devolutiva: 'Do primeiro.' }),
        () => lancar(id, ana, 4, { devolutiva: 'Do segundo.' }, segundoProfessor),
      )
      expect(await versoesDe(id)).toMatchObject([{ versao: 1, devolutiva: 'Do segundo.', corrigida_por: segundoProfessor.usuarioId }])
    })

    it('reabrir dois alunos, o primeiro segurando a aplicação: um lote substituto só', async () => {
      const id = await encerradaCom([ana, bia])
      await lancarAsDuas(id, ana)
      await lancarAsDuas(id, bia)
      await aprovarOLote(rotas, a.professora, id)

      await emOrdem(
        `new.atividade_aplicada_id = '${id}' and new.aluno_id = '${ana.usuarioId}' and new.versao = 2`,
        () => lancar(id, ana, 4, { reabrir: true }),
        () => lancar(id, bia, 4, { reabrir: true }, segundoProfessor),
      )

      expect(await lotesDe(id)).toMatchObject([{ estado: 'aprovada' }, { estado: 'pendente' }])
      expect((await versoesDe(id)).filter((versao) => versao.versao === 2)).toHaveLength(2)
    })
  })
})
