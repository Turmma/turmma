import { METRICS, PREFIXO_VAGAS_DO_PDF_DO_ARTEFATO_POR_ESCOLA, PREFIXO_VAGAS_DO_PDF_DO_ARTEFATO_POR_USUARIO, PREFIXO_VAGAS_DO_PDF_POR_ESCOLA, PREFIXO_VAGAS_DO_PDF_POR_USUARIO, ROTULO_ESCOLA } from '@educa/core'
import type { Redis } from 'ioredis'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { MedidorDeTeste } from '../../../../tools/testes/metricas.ts'
import { montarEscolaComAssistente, vincularProfessor, type EscolaComAssistente } from '../../test/escola-assistente.fixture.js'
import { SessaoFixtures, type TestSessao } from '../../test/sessao.fixture.js'
import { chamar, subirApi, type TestApi } from '../../test/test-api.js'
import { TEST_APP_OPTIONS } from '../../test/test-config.js'
import { REDIS_CACHE_CLIENT } from '../rate-limit.module.js'
import type { GeradorDoPdfDoArtefato } from './exportacao-do-pdf.js'
import { generatePdfDoArtefato } from './pdf-do-artefato.js'

/**
 * O PDF do artefato atrás dos três limites e medido por escola (discursiva-e-redacao, 3.0; Tech Spec §7c, "PDF"; regra 80, itens 1, 3 e 10): a instância, o usuário e a escola, com a vaga devolvida em toda saída. O gerador é o de verdade; nos casos
 * de limite ele é um que espera uma promessa ou que lança. O conteúdo do arquivo está em `pdf-do-artefato.test.ts`, e o alcance, em `discursiva-a-mao.int.test.ts` e `artefato.int.test.ts`.
 */

interface Baixado {
  readonly status: number
  readonly retryAfter: string | null
  readonly codigo: string | undefined
  readonly motivo: string | undefined
}

/** Um gerador que segura cada PDF até o teste abrir a porta, e conta quantos já entraram: é o que mantém a vaga ocupada enquanto o teste pede o seguinte. */
class Porta {
  entradas = 0
  readonly #esperas: Array<{ readonly n: number; readonly acordar: () => void }> = []
  readonly #aberta: Promise<void>
  #abrir: () => void = () => undefined

  constructor() {
    this.#aberta = new Promise<void>((resolver) => {
      this.#abrir = resolver
    })
  }

  readonly gerador: GeradorDoPdfDoArtefato = async (...argumentos) => {
    this.entradas += 1
    for (const espera of this.#esperas.filter((candidata) => candidata.n <= this.entradas)) espera.acordar()
    await this.#aberta
    return generatePdfDoArtefato(...argumentos)
  }

  /** Resolve quando `n` PDFs já entraram no gerador, isto é, já seguram as três vagas. */
  esperarEntradas(n: number): Promise<void> {
    if (this.entradas >= n) return Promise.resolve()
    return new Promise((acordar, rejeitar) => {
      this.#esperas.push({ n, acordar })
      setTimeout(() => rejeitar(new Error(`só ${String(this.entradas)} dos ${String(n)} PDFs esperados entraram no gerador`)), 5_000).unref()
    })
  }

  abrir(): void {
    this.#abrir()
  }
}

describe('o PDF do artefato: os limites e as medidas (discursiva-e-redacao, 3.0)', () => {
  const bancada = new SessaoFixtures()
  const medidor = new MedidorDeTeste()
  const linhasDeLog: string[] = []
  const TITULO = 'Sentinela sintética do título do PDF'
  /** O que o gerador faz agora: o de verdade, ou o que o caso põe no lugar. As APIs de todos os casos delegam a ele. */
  let comportamento: GeradorDoPdfDoArtefato = generatePdfDoArtefato
  const gerador: GeradorDoPdfDoArtefato = (...argumentos) => comportamento(...argumentos)
  const apis: TestApi[] = []
  let padrao: TestApi
  let a: EscolaComAssistente
  let b: EscolaComAssistente
  let c: EscolaComAssistente
  /** Quatro professores da escola A, cada um com o seu artefato escrito à mão. */
  let daA: Array<{ professor: TestSessao; id: string }>
  let idB: string
  let idC: string

  async function subir(porInstancia?: number): Promise<TestApi> {
    const api = await subirApi(medidor.medidor, { ambiente: { LIMITE_REQ_USUARIO_MIN: '2000', LIMITE_REQ_ESCOLA_MIN: '2000' } }, linhasDeLog, { ...TEST_APP_OPTIONS, pdfDoArtefato: { ...(porInstancia === undefined ? {} : { porInstancia }), gerador } })
    apis.push(api)
    return api
  }

  async function escrito(escola: EscolaComAssistente, professor: TestSessao = escola.professora): Promise<string> {
    const rubrica = { criterios: [{ nome: 'Argumentação', niveis: [{ nome: '0', descricao: 'Não argumenta.' }, { nome: '1', descricao: 'Argumenta.' }] }] }
    const resposta = await chamar(padrao.url, 'POST', '/v1/artefatos/a-mao', await professor.tokenNovo(), { chaveEnvio: randomUUID(), turmaId: escola.turma, disciplinaId: escola.quimica, titulo: TITULO, discursivas: [{ formato: 'discursiva', enunciado: 'Enunciado sintético.', habilidade: null, limiteDeCaracteres: 800, rubrica }] })
    if (resposta.status !== 201) throw new Error(`artefato não escrito: ${String(resposta.status)} ${resposta.corpo.erro?.codigo ?? ''}`)
    return resposta.corpo['id'] as string
  }

  async function baixar(api: TestApi, sessao: TestSessao, artefatoId: string): Promise<Baixado> {
    const resposta = await fetch(`${api.url}/v1/artefatos/${artefatoId}/pdf`, { headers: { Authorization: `Bearer ${await sessao.tokenNovo()}` }, signal: AbortSignal.timeout(20_000) })
    const bytes = Buffer.from(await resposta.arrayBuffer())
    const erro = (resposta.headers.get('content-type') ?? '').includes('json') ? (JSON.parse(bytes.toString('utf8')) as { erro?: { codigo?: string; motivo?: string } }).erro : undefined
    return { status: resposta.status, retryAfter: resposta.headers.get('retry-after'), codigo: erro?.codigo, motivo: erro?.motivo }
  }
  const recusa = (motivo: string, espera: string): Baixado => ({ status: 429, codigo: 'PDF_OCUPADO', motivo, retryAfter: espera })
  const pronto: Baixado = { status: 200, codigo: undefined, motivo: undefined, retryAfter: null }
  const doA = (posicao: number) => daA[posicao] as (typeof daA)[number]

  /** Roda o caso com o gerador que segura, e sempre abre a porta e devolve o de verdade. */
  async function segurando(caso: (porta: Porta) => Promise<void>): Promise<void> {
    const porta = new Porta()
    comportamento = porta.gerador
    try {
      await caso(porta)
    } finally {
      porta.abrir()
      comportamento = generatePdfDoArtefato
    }
  }

  beforeAll(async () => {
    padrao = await subir()
    a = await montarEscolaComAssistente(padrao, bancada)
    b = await montarEscolaComAssistente(padrao, bancada)
    c = await montarEscolaComAssistente(padrao, bancada)
    daA = [{ professor: a.professora, id: await escrito(a) }]
    for (let indice = 0; indice < 3; indice += 1) {
      const professor = await bancada.sessao(a.escolaId, 'professor')
      await vincularProfessor(bancada, a, professor.usuarioId, a.turma, a.quimica)
      daA.push({ professor, id: await escrito(a, professor) })
    }
    idB = await escrito(b)
    idC = await escrito(c)
  }, 120_000)

  afterAll(async () => {
    for (const api of apis) await api.app.close()
    await bancada.fechar()
  })

  it('um por usuário: o segundo do mesmo professor é `429` com o motivo `usuario` e `Retry-After`, as vagas são as do artefato e não as dos cadernos, e terminado o primeiro ele recebe `200`', async () => {
    const api = await subir(10)
    await segurando(async (porta) => {
      const primeiro = baixar(api, a.professora, doA(0).id)
      await porta.esperarEntradas(1)
      const redis = api.app.get<Redis>(REDIS_CACHE_CLIENT)
      expect(await redis.zcard(`${PREFIXO_VAGAS_DO_PDF_DO_ARTEFATO_POR_USUARIO}:${a.professora.usuarioId}`)).toBe(1)
      expect(await redis.zcard(`${PREFIXO_VAGAS_DO_PDF_DO_ARTEFATO_POR_ESCOLA}:${a.escolaId}`)).toBe(1)
      expect(await redis.zcard(`${PREFIXO_VAGAS_DO_PDF_POR_USUARIO}:${a.professora.usuarioId}`)).toBe(0)
      expect(await redis.zcard(`${PREFIXO_VAGAS_DO_PDF_POR_ESCOLA}:${a.escolaId}`)).toBe(0)
      expect(await baixar(api, a.professora, doA(0).id)).toEqual(recusa('usuario', '5'))
      expect(porta.entradas).toBe(1)
      porta.abrir()
      expect(await primeiro).toEqual(pronto)
    })
    expect(await baixar(api, a.professora, doA(0).id)).toEqual(pronto)
  })

  it('três por escola: com a instância em 10, o quarto professor da escola é `429` com o motivo `escola`, a outra escola passa, e terminados os três ele recebe `200`', async () => {
    const api = await subir(10)
    await segurando(async (porta) => {
      const tres = [0, 1, 2].map((posicao) => baixar(api, doA(posicao).professor, doA(posicao).id))
      await porta.esperarEntradas(3)
      expect(await baixar(api, doA(3).professor, doA(3).id)).toEqual(recusa('escola', '15'))
      const deOutra = baixar(api, b.professora, idB)
      await porta.esperarEntradas(4)
      porta.abrir()
      expect(await Promise.all([...tres, deOutra])).toEqual([pronto, pronto, pronto, pronto])
    })
    expect(await baixar(api, doA(3).professor, doA(3).id)).toEqual(pronto)
  })

  it('dois por instância, sem nada injetado no teto: com duas escolas em curso, a terceira é `429` com o motivo `instancia`; quem não alcança o artefato recebe `404`, e não `429`', async () => {
    const api = await subir()
    await segurando(async (porta) => {
      const duas = [baixar(api, a.professora, doA(0).id), baixar(api, b.professora, idB)]
      await porta.esperarEntradas(2)
      expect(await baixar(api, c.professora, idC)).toEqual(recusa('instancia', '10'))
      // A recusa do limite não confirma que o id existe: o artefato de outra escola responde como o inexistente, com a instância cheia.
      expect(await baixar(api, c.professora, doA(0).id)).toEqual({ status: 404, codigo: 'NAO_ENCONTRADO', motivo: undefined, retryAfter: null })
      expect(porta.entradas).toBe(2)
      porta.abrir()
      expect(await Promise.all(duas)).toEqual([pronto, pronto])
    })
    expect(await baixar(api, c.professora, idC)).toEqual(pronto)
  })

  it('o gerador que falha devolve as vagas: `500`, e o mesmo professor recebe `200` na instância de uma; a duração da que falhou também é medida', async () => {
    const api = await subir(1)
    const duracoes = async (): Promise<number> => contagemDa(METRICS.duracaoDoPdfDoArtefato, a.escolaId)
    const antes = await duracoes()
    comportamento = () => Promise.reject(new Error('gerador quebrou'))
    try {
      expect((await baixar(api, a.professora, doA(0).id)).status).toBe(500)
    } finally {
      comportamento = generatePdfDoArtefato
    }
    expect(await duracoes()).toBe(antes + 1)
    expect(await baixar(api, a.professora, doA(0).id)).toEqual(pronto)
  })

  it('a duração e o maior trecho sem ceder saem só com `escola_id`, o maior trecho é o que o gerador devolveu, em segundos, e a recusa vai ao log só com ids', async () => {
    const api = await subir(1)
    const antes = await somaDa(METRICS.atrasoDoPdfDoArtefato, c.escolaId)
    comportamento = async (...argumentos) => ({ ...(await generatePdfDoArtefato(...argumentos)), maiorTrechoMs: 1_234 })
    try {
      expect(await baixar(api, c.professora, idC)).toEqual(pronto)
    } finally {
      comportamento = generatePdfDoArtefato
    }
    expect((await somaDa(METRICS.atrasoDoPdfDoArtefato, c.escolaId)) - antes).toBeCloseTo(1.234, 5)
    for (const nome of [METRICS.duracaoDoPdfDoArtefato, METRICS.atrasoDoPdfDoArtefato]) {
      const pontos = (await medidor.pontos(nome)).filter((ponto) => ponto.atributos[ROTULO_ESCOLA] === c.escolaId)
      expect(pontos.length).toBeGreaterThan(0)
      for (const ponto of pontos) expect(Object.keys(ponto.atributos)).toEqual([ROTULO_ESCOLA])
    }

    await segurando(async (porta) => {
      const primeiro = baixar(api, a.professora, doA(0).id)
      await porta.esperarEntradas(1)
      expect((await baixar(api, b.professora, idB)).status).toBe(429)
      porta.abrir()
      expect(await primeiro).toEqual(pronto)
    })
    const doLog = linhasDeLog.filter((linha) => linha.includes('artefato.pdf_recusado') && linha.includes(idB))
    expect(doLog).toHaveLength(1)
    expect(JSON.parse(doLog[0] as string)).toMatchObject({ evento: 'artefato.pdf_recusado', escolaId: b.escolaId, artefatoId: idB, tipo: 'instancia' })
    expect(linhasDeLog.join('\n')).not.toContain(TITULO)
  })

  async function pontoDa(nome: string, escolaId: string): Promise<{ contagem: number; soma: number }> {
    const doNome = (await medidor.pontos(nome)).filter((ponto) => ponto.atributos[ROTULO_ESCOLA] === escolaId)
    return doNome.reduce((total, ponto) => (typeof ponto.valor === 'number' ? total : { contagem: total.contagem + ponto.valor.contagem, soma: total.soma + ponto.valor.soma }), { contagem: 0, soma: 0 })
  }
  async function contagemDa(nome: string, escolaId: string): Promise<number> {
    return (await pontoDa(nome, escolaId)).contagem
  }
  async function somaDa(nome: string, escolaId: string): Promise<number> {
    return (await pontoDa(nome, escolaId)).soma
  }
})
