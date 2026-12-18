import { METRICS, PREFIXO_VAGAS_DO_PDF_POR_USUARIO, ROTULO_ESCOLA } from '@educa/core'
import { conteudoDeAtividadeSchema } from '@educa/shared'
import type { Redis } from 'ioredis'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { MedidorDeTeste } from '../../../../../tools/testes/metricas.ts'
import { alunosComSessao, conteudoDeTeste, criarAtividade, criarVersaoAdaptada, rotasDaAtividade, type RotasDaAtividade } from '../../../test/atividade.fixture.js'
import { montarEscolaComAssistente, NOME_DA_PROFESSORA_DE_TESTE, NOME_DO_ALUNO_DE_TESTE, vincularProfessor, type EscolaComAssistente } from '../../../test/escola-assistente.fixture.js'
import { metadadosDoPdf, qrDaPagina, textoPorPagina } from '../../../test/pdf-lido.fixture.js'
import { SessaoFixtures, type TestSessao } from '../../../test/sessao.fixture.js'
import { subirApi, type TestApi } from '../../../test/test-api.js'
import { lentidaoDaMaquina, medirReferencia } from '../../../test/teto-de-tempo.fixture.js'
import { TEST_APP_OPTIONS } from '../../../test/test-config.js'
import { AVISO_DE_IA_NO_PDF } from '../../artefato/pdf-do-artefato.js'
import { REDIS_CACHE_CLIENT } from '../../rate-limit.module.js'
import { cederOEventLoop, generateCadernosEmPdf } from './cadernos-em-pdf.js'
import type { GeradorDeCadernos } from './prova-no-papel.service.js'

/**
 * O PDF dos cadernos e das folhas (prova-no-papel, 4.0; RF2 e RF3; Tech Spec §4, §5 passo 3 e §7c): o que vai para o papel, a ordem, o QR, e os três limites (instância, usuário e escola) com a vaga devolvida em toda saída. O gerador é o de verdade, com o
 * qual os testes de conteúdo leem o PDF; nos de limite ele é um que espera uma promessa ou que lança. O alcance e o isolamento estão em `prova-no-papel-isolamento.int.test.ts`.
 */

const EXPLICACAO_UNICA = 'ZZEXPLICACAOUNICA'
const MIN = 60_000

interface Baixado {
  readonly status: number
  readonly tipo: string | null
  readonly disposicao: string | null
  readonly cache: string | null
  readonly retryAfter: string | null
  readonly bytes: Buffer
  readonly erro: { readonly codigo?: string; readonly motivo?: string } | undefined
}

/** Um gerador que segura cada PDF até o teste abrir a porta, e conta quantos já entraram: é o que mantém uma vaga ocupada enquanto o teste pede o seguinte. */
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

  readonly gerador: GeradorDeCadernos = async (prova, alunos, ceder) => {
    this.entradas += 1
    for (const espera of this.#esperas.filter((candidata) => candidata.n <= this.entradas)) espera.acordar()
    await this.#aberta
    return generateCadernosEmPdf(prova, alunos, ceder)
  }

  /** Resolve quando `n` PDFs já entraram no gerador, isto é, já seguram as três vagas. */
  esperarEntradas(n: number): Promise<void> {
    if (this.entradas >= n) return Promise.resolve()
    // O PDF que a recusa barrou nunca entra: o teste cai em segundos com a causa, em vez de esperar o prazo do caso.
    return new Promise((acordar, rejeitar) => {
      this.#esperas.push({ n, acordar })
      setTimeout(() => rejeitar(new Error(`só ${String(this.entradas)} dos ${String(n)} PDFs esperados entraram no gerador`)), 5_000).unref()
    })
  }

  abrir(): void {
    this.#abrir()
  }
}

describe('o PDF dos cadernos e das folhas da prova no papel', () => {
  const bancada = new SessaoFixtures()
  const medidor = new MedidorDeTeste()
  const linhasDeLog: string[] = []
  /** O que o gerador faz agora: o de verdade, ou o que o caso põe no lugar. As APIs de todos os casos delegam a ele. */
  let comportamento: GeradorDeCadernos = generateCadernosEmPdf
  const gerador: GeradorDeCadernos = (prova, alunos, ceder) => comportamento(prova, alunos, ceder)
  const apis: TestApi[] = []
  let padrao: TestApi
  let rotas: RotasDaAtividade
  let a: EscolaComAssistente
  let b: EscolaComAssistente
  let c: EscolaComAssistente
  let idA: string
  let idB: string
  let idC: string
  /** A prova da outra turma da A, aplicada pela colega, com título e artefato próprios: a escola A tem duas aplicações no papel, de duas turmas e de dois artefatos. */
  let idDaOutraTurma: string
  const TITULO_DA_OUTRA_TURMA = 'Prova da outra turma sintética'
  let alunosDeA: Array<{ nome: string; sessao: TestSessao }>
  /** Os três professores que se somam à `professora` da escola A, todos com vínculo confirmado na turma e na disciplina da prova. */
  let colegasDeA: TestSessao[]

  const sql = async <Registro extends Record<string, unknown>>(texto: string, valores: unknown[] = []): Promise<Registro[]> => (await bancada.pool.query(texto, valores)).rows as Registro[]
  const emParalelo = <Resultado>(...promessas: Array<Promise<Resultado>>): Promise<Resultado[]> => Promise.all(promessas)
  const normalizar = (texto: string): string => texto.replace(/\s+/g, ' ').trim()

  async function subir(pdfDoPapel: { porInstancia?: number } = {}, log?: string[]): Promise<TestApi> {
    const api = await subirApi(medidor.medidor, { ambiente: { LIMITE_REQ_USUARIO_MIN: '2000', LIMITE_REQ_ESCOLA_MIN: '2000' } }, log, { ...TEST_APP_OPTIONS, pdfDoPapel: { ...pdfDoPapel, gerador } })
    apis.push(api)
    return api
  }

  async function baixar(api: TestApi, sessao: TestSessao, aplicacaoId: string, consulta = ''): Promise<Baixado> {
    const resposta = await fetch(`${api.url}/v1/atividades-aplicadas/${aplicacaoId}/papel/cadernos.pdf${consulta}`, { headers: { Authorization: `Bearer ${await sessao.tokenNovo()}` }, signal: AbortSignal.timeout(20_000) })
    const bytes = Buffer.from(await resposta.arrayBuffer())
    const json = (resposta.headers.get('content-type') ?? '').includes('json') ? (JSON.parse(bytes.toString('utf8')) as { erro?: Baixado['erro'] }) : undefined
    return { status: resposta.status, tipo: resposta.headers.get('content-type'), disposicao: resposta.headers.get('content-disposition'), cache: resposta.headers.get('cache-control'), retryAfter: resposta.headers.get('retry-after'), bytes, erro: json?.erro }
  }

  async function aplicarNoPapel(escola: EscolaComAssistente, opcoes: { versoes?: number; artefatoId?: string; turmaId?: string; professor?: TestSessao } = {}): Promise<string> {
    const abre = new Date(Date.now() + 24 * 60 * MIN)
    const resposta = await rotas.aplicar(opcoes.professor ?? escola.professora, {
      artefatoId: opcoes.artefatoId ?? (await criarAtividade(bancada, escola)),
      turmaId: opcoes.turmaId ?? escola.turma,
      avaliativa: true,
      modo: 'papel_foto',
      versoes: opcoes.versoes ?? 2,
      janela: { abreEm: abre.toISOString(), fechaEm: new Date(abre.getTime() + 90 * MIN).toISOString() },
      embaralhar: { questoes: true, alternativas: true },
    })
    if (resposta.status !== 201) throw new Error(`prova no papel não aplicada: ${String(resposta.status)} ${resposta.corpo.erro?.codigo ?? ''}`)
    return resposta.corpo['id'] as string
  }

  /** As páginas do PDF por aluno: o texto do caderno e o número (de 1) da página da folha, achados pelo nome que cada um traz. */
  async function paginasPorAluno(pdf: Buffer): Promise<Map<string, { caderno: string; folha: number }>> {
    const paginas = (await textoPorPagina(pdf)).map(normalizar)
    const porAluno = new Map<string, { caderno: string; folha: number }>()
    paginas.forEach((texto, indice) => {
      const doCaderno = /^.*?Aluno: (.+?) Turma:/.exec(texto)
      if (doCaderno?.[1] !== undefined) porAluno.set(doCaderno[1], { caderno: texto, folha: indice + 2 })
    })
    return porAluno
  }
  const nomesNaOrdem = async (pdf: Buffer): Promise<string[]> => [...(await paginasPorAluno(pdf)).keys()]
  const enunciadosEmOrdem = (texto: string): number[] => [...texto.matchAll(/Enunciado sintético da questão (\d)/g)].map((achado) => Number(achado[1]))

  beforeAll(async () => {
    padrao = await subir({}, linhasDeLog)
    rotas = rotasDaAtividade(padrao)
    a = await montarEscolaComAssistente(padrao, bancada)
    b = await montarEscolaComAssistente(padrao, bancada)
    c = await montarEscolaComAssistente(padrao, bancada)
    // Nomes fora da ordem alfabética e do id: `Zélia` nasce antes de `Abel`.
    const nomes = ['Zélia Sintética', 'Abel Sintético', 'Marta Sintética', 'Bruno Sintético']
    const sessoes = await alunosComSessao(bancada, a, a.turma, nomes)
    alunosDeA = nomes.map((nome, posicao) => ({ nome, sessao: sessoes[posicao] as TestSessao }))
    await alunosComSessao(bancada, b, b.turma, ['Aluno Sintético da B Um', 'Aluno Sintético da B Dois'])
    await alunosComSessao(bancada, c, c.turma, ['Aluno Sintético da C Um', 'Aluno Sintético da C Dois'])
    const base = conteudoDeTeste(a.materialId)
    const comExplicacaoUnica = conteudoDeAtividadeSchema.parse({ ...base, questoes: base.questoes.map((questao, indice) => ({ ...questao, explicacao: `${EXPLICACAO_UNICA} ${String(indice + 1)}` })) })
    idA = await aplicarNoPapel(a, { artefatoId: await criarAtividade(bancada, a, { conteudo: comExplicacaoUnica }) })
    await alunosComSessao(bancada, a, a.outraTurma, ['Aluno Sintético da Outra Turma Um', 'Aluno Sintético da Outra Turma Dois'])
    idDaOutraTurma = await aplicarNoPapel(a, {
      artefatoId: await criarAtividade(bancada, a, { turmaId: a.outraTurma, conteudo: conteudoDeTeste(a.materialId, TITULO_DA_OUTRA_TURMA) }),
      turmaId: a.outraTurma,
      professor: a.colega,
    })
    idB = await aplicarNoPapel(b)
    idC = await aplicarNoPapel(c)
    colegasDeA = []
    for (let indice = 0; indice < 3; indice += 1) {
      const professor = await bancada.sessao(a.escolaId, 'professor')
      await vincularProfessor(bancada, a, professor.usuarioId, a.turma, a.quimica)
      colegasDeA.push(professor)
    }
  }, 120_000)

  afterAll(async () => {
    for (const api of apis) await api.app.close()
    await bancada.fechar()
  })

  describe('o que vai para o papel', () => {
    it('o texto do PDF, com a explicação de texto único e duas versões, não tem a explicação, "gabarito" nem "versão"', async () => {
      const resposta = await baixar(padrao, a.professora, idA)
      expect(resposta.status).toBe(200)
      const texto = (await textoPorPagina(resposta.bytes)).map(normalizar).join('\n')
      expect(texto).toContain('Enunciado sintético da questão 1')
      expect(texto).not.toContain(EXPLICACAO_UNICA)
      expect(texto).not.toMatch(/gabarito|explica[çc][ãa]o|vers[ãa]o/i)
      // O controle: as versões existem (duas), e nenhuma palavra delas chegou ao papel.
      expect(await sql('select numero from versao_da_prova where atividade_aplicada_id = $1', [idA])).toHaveLength(2)
    })

    it('o gerador recebe as questões sem `gabarito` nem `explicacao`, e os alunos só com nome, código e a ordem do caderno', async () => {
      const recebido: Array<{ questoes: unknown[]; alunos: unknown[]; ceder: unknown }> = []
      comportamento = (prova, alunos, ceder) => {
        recebido.push({ questoes: [...prova.questoes], alunos: [...alunos], ceder })
        return generateCadernosEmPdf(prova, alunos, ceder)
      }
      try {
        expect((await baixar(padrao, a.professora, idA)).status).toBe(200)
      } finally {
        comportamento = generateCadernosEmPdf
      }
      expect(recebido).toHaveLength(1)
      const { questoes, alunos, ceder } = recebido[0] as (typeof recebido)[number]
      // O que cede o event loop é o `setImmediate` de produção, e não uma função que não espera nada.
      expect(ceder).toBe(cederOEventLoop)
      expect(questoes).toHaveLength(5)
      for (const questao of questoes) expect(Object.keys(questao as object).sort()).toEqual(['alternativas', 'enunciado', 'numero', 'ordemDasAlternativas'])
      expect(JSON.stringify(questoes)).not.toMatch(new RegExp(`${EXPLICACAO_UNICA}|gabarito|explicacao`, 'i'))
      for (const aluno of alunos) expect(Object.keys(aluno as object).sort()).toEqual(['codigo', 'nome', 'ordem'])
    })

    it('em ordem alfabética: os alunos semeados fora da ordem e do id saem Abel, o aluno da escola de teste, Bruno, Marta, Zélia (cinco, com o da fixture)', async () => {
      const ids = (await sql<{ id: string; nome: string }>('select id, nome from usuario where id = any($1)', [alunosDeA.map((aluno) => aluno.sessao.usuarioId)])).sort((x, y) => x.id.localeCompare(y.id)).map((linha) => linha.nome)
      expect(ids).toEqual(['Zélia Sintética', 'Abel Sintético', 'Marta Sintética', 'Bruno Sintético'])
      const resposta = await baixar(padrao, a.professora, idA)
      expect(await nomesNaOrdem(resposta.bytes)).toEqual(['Abel Sintético', NOME_DO_ALUNO_DE_TESTE, 'Bruno Sintético', 'Marta Sintética', 'Zélia Sintética'])
    })

    it('`?alunoId=` traz só aquele aluno: o caderno e a folha dele, e nenhum dos outros quatro', async () => {
      const marta = alunosDeA.find((aluno) => aluno.nome === 'Marta Sintética') as (typeof alunosDeA)[number]
      const resposta = await baixar(padrao, a.professora, idA, `?alunoId=${marta.sessao.usuarioId}`)
      expect(resposta.status).toBe(200)
      const paginas = (await textoPorPagina(resposta.bytes)).map(normalizar)
      expect(paginas).toHaveLength(2)
      expect(paginas.join(' ')).toContain('Marta Sintética')
      for (const outro of alunosDeA.filter((aluno) => aluno !== marta)) expect(paginas.join(' ')).not.toContain(outro.nome)
    })

    it('o download não fica em cache: `attachment`, `application/pdf` e `no-store`, com o nome do arquivo sem nada de aluno', async () => {
      const resposta = await baixar(padrao, a.professora, idA)
      expect(resposta.tipo).toBe('application/pdf')
      expect(resposta.cache).toBe('no-store')
      expect(resposta.disposicao).toMatch(/^attachment; filename="cadernos-[a-z0-9-]+\.pdf"$/u)
      expect(resposta.disposicao).not.toMatch(/abel|bruno|marta|zelia/i)
    })

    it('o caderno leva o aviso de IA do artefato', async () => {
      const paginas = await paginasPorAluno((await baixar(padrao, a.professora, idA)).bytes)
      for (const { caderno } of paginas.values()) expect(caderno).toContain(normalizar(AVISO_DE_IA_NO_PDF))
    })

    it('a mesma versão, a mesma sequência de enunciados (a da ordem gravada); versões diferentes, sequências diferentes', async () => {
      const doBanco = await sql<{ nome: string; versao: number }>(
        'select u.nome, f.versao from folha_resposta f join usuario u on u.escola_id = f.escola_id and u.id = f.aluno_id where f.atividade_aplicada_id = $1 and f.substituida_em is null',
        [idA],
      )
      const ordens = new Map((await sql<{ numero: number; ordem: { questoes: number[] } }>('select numero, ordem from versao_da_prova where atividade_aplicada_id = $1', [idA])).map((linha) => [linha.numero, linha.ordem.questoes]))
      const paginas = await paginasPorAluno((await baixar(padrao, a.professora, idA)).bytes)
      const sequenciaDe = (nome: string): number[] => enunciadosEmOrdem(paginas.get(nome)?.caderno ?? '')
      for (const { nome, versao } of doBanco) expect([nome, sequenciaDe(nome)]).toEqual([nome, ordens.get(versao)])
      const versoes = new Set(doBanco.map((linha) => linha.versao))
      expect(versoes.size).toBe(2)
      const [daUm, daDois] = [...versoes].map((versao) => doBanco.find((linha) => linha.versao === versao)?.nome as string)
      expect(sequenciaDe(daUm as string)).not.toEqual(sequenciaDe(daDois as string))
      // Dois alunos da mesma versão: a mesma sequência.
      const gemeos = doBanco.filter((linha) => linha.versao === doBanco[0]?.versao)
      expect(gemeos.length).toBeGreaterThanOrEqual(2)
      expect(sequenciaDe(gemeos[0]?.nome as string)).toEqual(sequenciaDe(gemeos[1]?.nome as string))
    })

    it('a prova da outra turma da A imprime o título e a turma dela, e só os alunos dela (a aplicação, o artefato e a turma se juntam pelo id)', async () => {
      const nomeDaTurma = (await sql<{ nome: string }>('select nome from turma where id = $1', [a.outraTurma]))[0]?.nome as string
      const nomeDaOutra = (await sql<{ nome: string }>('select nome from turma where id = $1', [a.turma]))[0]?.nome as string
      expect(nomeDaTurma).not.toBe(nomeDaOutra)
      const resposta = await baixar(padrao, a.colega, idDaOutraTurma)
      expect(resposta.status).toBe(200)
      const paginas = (await textoPorPagina(resposta.bytes)).map(normalizar)
      expect(paginas).toHaveLength(4)
      for (const pagina of paginas) expect(pagina).toContain(`Turma: ${nomeDaTurma}`)
      expect(paginas.join(' ')).toContain(`Prova: ${TITULO_DA_OUTRA_TURMA}`)
      expect(paginas.join(' ')).toContain(`Aluno: Aluno Sintético da Outra Turma Dois`)
      for (const outro of alunosDeA) expect(paginas.join(' ')).not.toContain(outro.nome)
      expect(paginas.join(' ')).not.toContain(`Turma: ${nomeDaOutra}`)
    })

    it('depois da reimpressão só a folha ativa sai: o aluno não se repete, e o QR dele é o código novo', async () => {
      const marta = alunosDeA.find((aluno) => aluno.nome === 'Marta Sintética') as (typeof alunosDeA)[number]
      const antigo = (await sql<{ codigo: string }>('select codigo from folha_resposta where atividade_aplicada_id = $1 and aluno_id = $2 and substituida_em is null', [idA, marta.sessao.usuarioId]))[0]?.codigo
      const reimpressao = await rotas.pedir(a.professora, 'POST', `/v1/atividades-aplicadas/${idA}/papel/folhas/${marta.sessao.usuarioId}/reimpressao`, {})
      expect(reimpressao.status).toBe(201)
      const novo = reimpressao.corpo['codigo'] as string
      expect(novo).not.toBe(antigo)
      const { bytes } = await baixar(padrao, a.professora, idA)
      // Cinco alunos, um caderno de uma página e uma folha cada: a folha substituída não sai.
      const brutas = (await textoPorPagina(bytes)).map(normalizar)
      expect(brutas).toHaveLength(10)
      expect(brutas.filter((pagina) => pagina.includes(`Aluno: ${marta.nome}`))).toHaveLength(1)
      const paginas = await paginasPorAluno(bytes)
      expect(await qrDaPagina(bytes, paginas.get(marta.nome)?.folha as number)).toBe(novo)
    }, 60_000)

    it('a aplicação sem folha ativa responde `404 NAO_ENCONTRADO`, e com o `alunoId` dela, o `404` de "não é desta prova"', async () => {
      const semFolha = await aplicarNoPapel(a)
      await sql('update folha_resposta set substituida_em = now() where atividade_aplicada_id = $1', [semFolha])
      const todos = await baixar(padrao, a.professora, semFolha)
      expect([todos.status, todos.erro?.codigo]).toEqual([404, 'NAO_ENCONTRADO'])
      const doAluno = await baixar(padrao, a.professora, semFolha, `?alunoId=${alunosDeA[0]?.sessao.usuarioId as string}`)
      expect([doAluno.status, doAluno.erro?.codigo]).toEqual([404, 'FOLHA_NAO_E_DESTA_PROVA'])
    })

    it('o QR de cada folha, decodificado pelo `jsqr` na página renderizada, é o código da folha ativa daquele aluno, e só ele', async () => {
      const codigos = new Map((await sql<{ nome: string; codigo: string }>('select u.nome, f.codigo from folha_resposta f join usuario u on u.escola_id = f.escola_id and u.id = f.aluno_id where f.atividade_aplicada_id = $1 and f.substituida_em is null', [idA])).map((linha) => [linha.nome, linha.codigo]))
      const { bytes } = await baixar(padrao, a.professora, idA)
      const paginas = await paginasPorAluno(bytes)
      expect(paginas.size).toBe(5)
      for (const [nome, { folha }] of paginas) expect([nome, await qrDaPagina(bytes, folha)]).toEqual([nome, codigos.get(nome)])
    }, 120_000)
  })

  describe('os três limites (Tech Spec §7c; regra 80, itens 1, 3 e 7)', () => {
    const esperadoDaRecusa = (motivo: string, espera: string) => ({ status: 429, codigo: 'PDF_OCUPADO', motivo, espera })
    const lida = (resposta: Baixado) => ({ status: resposta.status, codigo: resposta.erro?.codigo, motivo: resposta.erro?.motivo, espera: resposta.retryAfter })

    it('dois do mesmo usuário, com a instância em 2: o segundo `429` com o motivo `usuario`; a professora de outra escola, com o primeiro ainda segurando, `200` (a recusa devolveu a vaga da instância)', async () => {
      const porta = new Porta()
      comportamento = porta.gerador
      try {
        const api = await subir({ porInstancia: 2 })
        const primeiro = baixar(api, a.professora, idA)
        await porta.esperarEntradas(1)
        const segundo = await baixar(api, a.professora, idA)
        expect(lida(segundo)).toEqual(esperadoDaRecusa('usuario', '5'))
        const deFora = baixar(api, b.professora, idB)
        await porta.esperarEntradas(2)
        porta.abrir()
        expect((await emParalelo(primeiro, deFora)).map((resposta) => resposta.status)).toEqual([200, 200])
      } finally {
        porta.abrir()
        comportamento = generateCadernosEmPdf
      }
    })

    it('quatro professores da escola, com a instância em 10: três `200` e o quarto `429` com o motivo `escola`', async () => {
      const porta = new Porta()
      comportamento = porta.gerador
      try {
        const api = await subir({ porInstancia: 10 })
        const quatro = [a.professora, ...colegasDeA]
        const primeiros = quatro.slice(0, 3).map((professor) => baixar(api, professor, idA))
        await porta.esperarEntradas(3)
        const quarto = await baixar(api, quatro[3] as TestSessao, idA)
        expect(lida(quarto)).toEqual(esperadoDaRecusa('escola', '15'))
        expect(porta.entradas).toBe(3)
        porta.abrir()
        expect((await Promise.all(primeiros)).map((resposta) => resposta.status)).toEqual([200, 200, 200])
      } finally {
        porta.abrir()
        comportamento = generateCadernosEmPdf
      }
    })

    it('três de escolas diferentes, com a instância em 2: o terceiro `429` com o motivo `instancia`', async () => {
      const porta = new Porta()
      comportamento = porta.gerador
      try {
        const api = await subir({ porInstancia: 2 })
        const dois = [baixar(api, a.professora, idA), baixar(api, b.professora, idB)]
        await porta.esperarEntradas(2)
        const terceiro = await baixar(api, c.professora, idC)
        expect(lida(terceiro)).toEqual(esperadoDaRecusa('instancia', '10'))
        porta.abrir()
        expect((await Promise.all(dois)).map((resposta) => resposta.status)).toEqual([200, 200])
      } finally {
        porta.abrir()
        comportamento = generateCadernosEmPdf
      }
    })

    it('depois de um que terminou e de um que falhou, com a instância em 1: `200` nos dois casos, e as três escolas seguintes cabem (nenhuma vaga ficou)', async () => {
      const api = await subir({ porInstancia: 1 })
      expect((await baixar(api, a.professora, idA)).status).toBe(200)
      comportamento = () => Promise.reject(new Error('gerador quebrou'))
      try {
        const quebrado = await baixar(api, a.professora, idA)
        expect(quebrado.status).toBe(500)
        expect(quebrado.erro?.codigo).not.toBe('PDF_OCUPADO')
      } finally {
        comportamento = generateCadernosEmPdf
      }
      // O usuário e a instância voltaram: o mesmo usuário, de novo, na instância de teto 1.
      expect((await baixar(api, a.professora, idA)).status).toBe(200)
      // E a vaga da escola também voltou: três professores da A de uma vez, na instância de teto 10, todos passam.
      const porta = new Porta()
      comportamento = porta.gerador
      try {
        const larga = await subir({ porInstancia: 10 })
        const tres = [a.professora, ...colegasDeA.slice(0, 2)].map((professor) => baixar(larga, professor, idA))
        await porta.esperarEntradas(3)
        porta.abrir()
        expect((await Promise.all(tres)).map((resposta) => resposta.status)).toEqual([200, 200, 200])
      } finally {
        porta.abrir()
        comportamento = generateCadernosEmPdf
      }
    })

    it('a instância recusa, com duas seguras: `429`; assim que a instância abre, o mesmo usuário recusado recebe `200` (a recusa não deixou vaga de usuário nem de escola)', async () => {
      const porta = new Porta()
      comportamento = porta.gerador
      try {
        const api = await subir({ porInstancia: 2 })
        const duas = [baixar(api, a.professora, idA), baixar(api, b.professora, idB)]
        await porta.esperarEntradas(2)
        expect(lida(await baixar(api, c.professora, idC))).toEqual(esperadoDaRecusa('instancia', '10'))
        porta.abrir()
        expect((await Promise.all(duas)).map((resposta) => resposta.status)).toEqual([200, 200])
        expect((await baixar(api, c.professora, idC)).status).toBe(200)
      } finally {
        porta.abrir()
        comportamento = generateCadernosEmPdf
      }
    })

    it('a escola recusa, com a instância em 4: a professora de outra escola `200` (a recusa devolveu a vaga da instância); terminado um, o quarto `200`', async () => {
      const porta = new Porta()
      comportamento = porta.gerador
      try {
        const api = await subir({ porInstancia: 4 })
        const quatro = [a.professora, ...colegasDeA]
        const tres = quatro.slice(0, 3).map((professor) => baixar(api, professor, idA))
        await porta.esperarEntradas(3)
        expect(lida(await baixar(api, quatro[3] as TestSessao, idA))).toEqual(esperadoDaRecusa('escola', '15'))
        const deOutra = baixar(api, b.professora, idB)
        await porta.esperarEntradas(4)
        porta.abrir()
        expect((await Promise.all([...tres, deOutra])).map((resposta) => resposta.status)).toEqual([200, 200, 200, 200])
        expect((await baixar(api, quatro[3] as TestSessao, idA)).status).toBe(200)
      } finally {
        porta.abrir()
        comportamento = generateCadernosEmPdf
      }
    })

    it('quem não alcança a aplicação recebe `404`, e não `429`, mesmo com o usuário no limite: a recusa do limite não confirma que o id existe', async () => {
      const porta = new Porta()
      comportamento = porta.gerador
      try {
        const api = await subir({ porInstancia: 10 })
        const primeiro = baixar(api, a.professora, idA)
        await porta.esperarEntradas(1)
        // O usuário está no limite (um PDF em curso): a aplicação da escola B responde o `404` do inexistente, sem tomar vaga.
        expect(lida(await baixar(api, a.professora, idB))).toEqual({ status: 404, codigo: 'NAO_ENCONTRADO', motivo: undefined, espera: null })
        expect(porta.entradas).toBe(1)
        porta.abrir()
        expect((await primeiro).status).toBe(200)
      } finally {
        porta.abrir()
        comportamento = generateCadernosEmPdf
      }
    })

    it('a vaga vence e outra a ocupa: o `finally` do primeiro não solta a do segundo, e um terceiro do mesmo usuário ainda é `429`', async () => {
      const primeira = new Porta()
      const segunda = new Porta()
      let chamadas = 0
      comportamento = (prova, alunos, ceder) => (chamadas++ === 0 ? primeira : segunda).gerador(prova, alunos, ceder)
      try {
        const api = await subir({ porInstancia: 10 })
        const doPrimeiro = baixar(api, a.professora, idA)
        await primeira.esperarEntradas(1)
        // A vaga do primeiro vence sem esperar relógio nenhum: o teste reescreve a validade dela (a pontuação do membro) para 0, que é uma vaga vencida para o `ZREMRANGEBYSCORE` do `OCUPAR`. O membro continua lá, com o token do primeiro.
        const redis = api.app.get<Redis>(REDIS_CACHE_CLIENT)
        const chave = `${PREFIXO_VAGAS_DO_PDF_POR_USUARIO}:${a.professora.usuarioId}`
        const membros = await redis.zrange(chave, '0', '-1')
        expect(membros).toHaveLength(1)
        await redis.zadd(chave, 'XX', '0', membros[0] as string)
        // O mesmo usuário ocupa a sua, e o segundo PDF entra.
        const doSegundo = baixar(api, a.professora, idA)
        await segunda.esperarEntradas(1)
        // O primeiro termina; o `finally` dele solta a vaga que ele tinha, vencida, e não a do segundo.
        primeira.abrir()
        expect((await doPrimeiro).status).toBe(200)
        expect(lida(await baixar(api, a.professora, idA))).toEqual(esperadoDaRecusa('usuario', '5'))
        segunda.abrir()
        expect((await doSegundo).status).toBe(200)
      } finally {
        primeira.abrir()
        segunda.abrir()
        comportamento = generateCadernosEmPdf
      }
    })
  })

  describe('as métricas e o log (regra 80, item 10; regra 20, item 9)', () => {
    it('a duração e o atraso saem só com `escola_id` e `documento`; a recusa, também com `motivo`; nenhum ponto leva usuário, aluno nem prova', async () => {
      const porta = new Porta()
      comportamento = porta.gerador
      try {
        const api = await subir({ porInstancia: 10 })
        const primeiro = baixar(api, a.professora, idA)
        await porta.esperarEntradas(1)
        expect((await baixar(api, a.professora, idA)).status).toBe(429)
        porta.abrir()
        expect((await primeiro).status).toBe(200)
      } finally {
        porta.abrir()
        comportamento = generateCadernosEmPdf
      }
      for (const nome of [METRICS.duracaoDoPdfDoPapel, METRICS.atrasoDoPdfDoPapel]) {
        const pontos = (await medidor.pontos(nome)).filter((ponto) => ponto.atributos[ROTULO_ESCOLA] === a.escolaId)
        expect(pontos.length).toBeGreaterThan(0)
        for (const ponto of pontos) expect(Object.keys(ponto.atributos).sort()).toEqual(['documento', ROTULO_ESCOLA])
        // A escola A só imprimiu cadernos até aqui.
        for (const ponto of pontos) expect(ponto.atributos['documento']).toBe('cadernos')
      }
      const recusas = (await medidor.pontos(METRICS.recusaDoPdfDoPapel)).filter((ponto) => ponto.atributos[ROTULO_ESCOLA] === a.escolaId)
      expect(recusas.length).toBeGreaterThan(0)
      for (const ponto of recusas) expect(Object.keys(ponto.atributos).sort()).toEqual(['documento', ROTULO_ESCOLA, 'motivo'].sort())
      expect(recusas.map((ponto) => ponto.atributos['motivo'])).toContain('usuario')
      expect(new Set(recusas.map((ponto) => ponto.atributos['documento']))).toEqual(new Set(['cadernos']))
      const todos = JSON.stringify(await medidor.atributosDeTodas())
      for (const proibido of [a.professora.usuarioId, idA, ...alunosDeA.map((aluno) => aluno.sessao.usuarioId)]) expect(todos).not.toContain(proibido)
    })

    it('a duração também sai quando o gerador falha: um ponto a mais para a escola, com só `escola_id` e `documento`', async () => {
      const contar = async (): Promise<number> =>
        (await medidor.pontos(METRICS.duracaoDoPdfDoPapel))
          .filter((ponto) => ponto.atributos[ROTULO_ESCOLA] === a.escolaId)
          .reduce((soma, ponto) => soma + (typeof ponto.valor === 'number' ? 0 : ponto.valor.contagem), 0)
      const antes = await contar()
      comportamento = () => Promise.reject(new Error('gerador quebrou'))
      try {
        expect((await baixar(padrao, a.professora, idA)).status).toBe(500)
      } finally {
        comportamento = generateCadernosEmPdf
      }
      expect(await contar()).toBe(antes + 1)
    })

    it('o log da recusa e o da falha levam só os ids: nem nome, matrícula, código da folha nem o professor', async () => {
      const codigos = (await sql<{ codigo: string }>('select codigo from folha_resposta where atividade_aplicada_id = $1', [idA])).map((linha) => linha.codigo)
      // A matrícula de um aluno da turma é gravada **antes** das duas requisições (a fixture não cria credencial; a limpeza da bancada apaga por escola): assim ela existe enquanto o log da recusa e o da falha são escritos, e o `not.toContain` do fim procura algo que o log teria como levar.
      await sql('insert into credencial_matricula (escola_id, usuario_id, matricula) values ($1, $2, $3)', [a.escolaId, alunosDeA[0]?.sessao.usuarioId, 'MAT-SINT-4471'])
      const matriculas = (await sql<{ matricula: string | null }>('select c.matricula from credencial_matricula c where c.escola_id = $1', [a.escolaId])).map((linha) => linha.matricula)
      expect(matriculas).toContain('MAT-SINT-4471')
      const antes = linhasDeLog.length
      const porta = new Porta()
      comportamento = porta.gerador
      try {
        const primeiro = baixar(padrao, a.professora, idA)
        await porta.esperarEntradas(1)
        expect((await baixar(padrao, a.professora, idA)).status).toBe(429)
        porta.abrir()
        await primeiro
      } finally {
        porta.abrir()
        comportamento = generateCadernosEmPdf
      }
      comportamento = () => Promise.reject(new Error(`falha com ${alunosDeA[0]?.nome ?? ''}`))
      try {
        expect((await baixar(padrao, a.professora, idA)).status).toBe(500)
      } finally {
        comportamento = generateCadernosEmPdf
      }
      const novas = linhasDeLog.slice(antes).join('\n')
      expect(novas).toContain('prova_papel.pdf_recusado')
      expect(novas).toContain('prova_papel.pdf_falhou')
      expect(novas).toContain(a.escolaId)
      expect(novas).toContain(idA)
      // O log é por id e nunca leva o professor com o nome do campo da prova (`professorId`), nem o nome de ninguém.
      expect(novas).not.toContain('professorId')
      for (const proibido of [...alunosDeA.map((aluno) => aluno.nome), NOME_DO_ALUNO_DE_TESTE, NOME_DA_PROFESSORA_DE_TESTE, ...codigos, ...matriculas.filter((matricula): matricula is string => matricula !== null)]) expect(novas).not.toContain(proibido)
    })
  })

  describe('a prova com discursiva no papel (assistente-e-papel-na-discursiva, 5.0; RF4)', () => {
    const ALUNOS_DA_TURMA = 30
    const SENTINELA_DA_RUBRICA = 'Sentinela sintética do nível da rubrica'
    const RUBRICA = { criterios: [{ nome: 'Argumentação', niveis: [{ nome: 'Ausente', descricao: 'Sem argumento.' }, { nome: 'Presente', descricao: SENTINELA_DA_RUBRICA }] }] }
    const PRIMEIRA = { formato: 'discursiva', enunciado: 'Explique o reagente limitante sintético.', habilidade: { codigo: 'EM13CNT101', descricao: 'Habilidade sintética da discursiva.' }, limiteDeCaracteres: 800, rubrica: RUBRICA }
    const SEGUNDA = { formato: 'discursiva', enunciado: 'Compare os dois rendimentos sintéticos.', habilidade: null, limiteDeCaracteres: 1200, rubrica: RUBRICA }
    const REDACAO = { formato: 'redacao', enunciado: 'Tema sintético da redação', genero: 'Artigo de opinião', textoMotivador: 'Texto motivador sintético.', habilidade: null, limiteDeCaracteres: 5000, rubrica: RUBRICA }
    let d: EscolaComAssistente
    let mista: string
    let semRubrica: string
    let redacao: string
    let soObjetiva: string
    let geradaPorModelo: string
    let nomesDosAlunos: string[]

    const conteudoMisto = (titulo: string) => conteudoDeAtividadeSchema.parse({ ...conteudoDeTeste(d.materialId, titulo, [0, 1, 2]), discursivas: [PRIMEIRA, SEGUNDA] })

    async function aplicarEm(artefatoId: string, extra: Record<string, unknown> = {}): Promise<string> {
      const abre = new Date(Date.now() + 24 * 60 * MIN)
      const resposta = await rotas.aplicar(d.professora, { artefatoId, turmaId: d.turma, avaliativa: true, modo: 'papel_foto', versoes: 1, janela: { abreEm: abre.toISOString(), fechaEm: new Date(abre.getTime() + 90 * MIN).toISOString() }, embaralhar: { questoes: true, alternativas: true }, ...extra })
      if (resposta.status !== 201) throw new Error(`prova no papel não aplicada: ${String(resposta.status)} ${resposta.corpo.erro?.codigo ?? ''}`)
      return resposta.corpo['id'] as string
    }

    async function baixarDiscursivas(api: TestApi, sessao: TestSessao, aplicacaoId: string, consulta = ''): Promise<Baixado> {
      const resposta = await fetch(`${api.url}/v1/atividades-aplicadas/${aplicacaoId}/papel/discursivas.pdf${consulta}`, { headers: { Authorization: `Bearer ${await sessao.tokenNovo()}` }, signal: AbortSignal.timeout(20_000) })
      const bytes = Buffer.from(await resposta.arrayBuffer())
      const json = (resposta.headers.get('content-type') ?? '').includes('json') ? (JSON.parse(bytes.toString('utf8')) as { erro?: Baixado['erro'] }) : undefined
      return { status: resposta.status, tipo: resposta.headers.get('content-type'), disposicao: resposta.headers.get('content-disposition'), cache: resposta.headers.get('cache-control'), retryAfter: resposta.headers.get('retry-after'), bytes, erro: json?.erro }
    }
    const lidaDe = (resposta: Baixado) => ({ status: resposta.status, codigo: resposta.erro?.codigo, motivo: resposta.erro?.motivo, espera: resposta.retryAfter })
    const INEXISTENTE = { status: 404, codigo: 'NAO_ENCONTRADO', motivo: undefined, espera: null }
    const textoDe = async (pdf: Buffer): Promise<string> => (await textoPorPagina(pdf)).map(normalizar).join(' ')

    beforeAll(async () => {
      d = await montarEscolaComAssistente(padrao, bancada)
      nomesDosAlunos = Array.from({ length: ALUNOS_DA_TURMA }, (_, indice) => `Aluno Sintético da Folha ${String(indice + 1).padStart(2, '0')}`)
      await alunosComSessao(bancada, d, d.turma, nomesDosAlunos)
      mista = await aplicarEm(await criarAtividade(bancada, d, { conteudo: conteudoMisto('Mista sintética do papel') }), { versoes: 2 })
      semRubrica = await aplicarEm(await criarAtividade(bancada, d, { conteudo: conteudoMisto('Mista sintética sem rubrica') }), { mostrarRubrica: false })
      redacao = await aplicarEm(await criarAtividade(bancada, d, { conteudo: conteudoDeAtividadeSchema.parse({ tipo: 'atividade_objetiva', titulo: 'Redação sintética do papel', questoes: [], discursivas: [REDACAO] }) }))
      soObjetiva = await aplicarEm(await criarAtividade(bancada, d))
      // A mesma mista, escrita por um modelo: o artefato aponta uma execução (os criados direto no banco contam como escritos à mão).
      const artefatoDoModelo = await criarAtividade(bancada, d, { conteudo: conteudoMisto('Mista sintética gerada') })
      const [execucao] = await sql<{ id: string }>(
        `insert into execucao_agente (escola_id, ano_letivo_id, funcao, tarefa, solicitada_por, chave_envio, entrada) values ($1, $2, 'conversa_e_ferramentas', 'gerar_atividade_objetiva', $3, gen_random_uuid(), '{"tarefa":"gerar_atividade_objetiva"}'::jsonb) returning id`,
        [d.escolaId, d.anoLetivoId, d.professora.usuarioId],
      )
      await sql('update artefato set execucao_id = $2 where id = $1', [artefatoDoModelo, execucao?.id])
      geradaPorModelo = await aplicarEm(artefatoDoModelo)
    }, 120_000)

    it('o caderno de cada aluno só tem as objetivas e aponta as questões 4 e 5, nas duas versões; a folha de respostas tem três linhas, e a lista diz 3', async () => {
      const resposta = await baixar(padrao, d.professora, mista)
      expect(resposta.status).toBe(200)
      const paginas = (await textoPorPagina(resposta.bytes)).map(normalizar)
      // Um caderno de uma página e uma folha por aluno.
      expect(paginas).toHaveLength(2 * (await sql('select 1 from folha_resposta where atividade_aplicada_id = $1', [mista])).length)
      const cadernos = paginas.filter((pagina) => pagina.includes('Aluno: '))
      for (const caderno of cadernos) expect(caderno).toContain('As questões 4 e 5 estão na folha das discursivas.')
      for (const folha of paginas.filter((pagina) => pagina.includes('Preencha completamente'))) expect(folha).toContain('A A B B C C D D 1 2 3 Preencha')
      for (const proibido of [PRIMEIRA.enunciado, SEGUNDA.enunciado, SENTINELA_DA_RUBRICA]) expect(paginas.join(' ')).not.toContain(proibido)
      // O controle: há duas versões em uso, e a linha vale nas duas.
      expect(await sql('select distinct versao from folha_resposta where atividade_aplicada_id = $1', [mista])).toHaveLength(2)
      expect((await rotas.pedir(d.professora, 'GET', `/v1/atividades-aplicadas/${mista}/papel/folhas`)).corpo['questoes']).toBe(3)
    }, 60_000)

    it('`discursivas.pdf` é uma cópia só, para 30 alunos, sem nome de aluno nem de professor no texto e nos metadados, `attachment` e `no-store`', async () => {
      const resposta = await baixarDiscursivas(padrao, d.professora, mista)
      expect([resposta.status, resposta.tipo, resposta.cache]).toEqual([200, 'application/pdf', 'no-store'])
      expect(resposta.disposicao).toMatch(/^attachment; filename="discursivas-mista-sintetica-do-papel\.pdf"$/u)
      const texto = await textoDe(resposta.bytes)
      expect(texto.match(/Nome: _{10,}/g)).toHaveLength(1)
      expect(texto).toMatch(/Turma: _{5,}/)
      expect(texto).toContain(`4. ${PRIMEIRA.enunciado}`)
      expect(texto).toContain(`5. ${SEGUNDA.enunciado}`)
      expect(texto.split(PRIMEIRA.enunciado)).toHaveLength(2)
      const nomeDaTurma = (await sql<{ nome: string }>('select nome from turma where id = $1', [d.turma]))[0]?.nome as string
      const metadados = await metadadosDoPdf(resposta.bytes)
      expect(metadados['Title']).toBe('Discursivas — Mista sintética do papel')
      expect(metadados['Author']).toBeUndefined()
      expect(await sql('select 1 from folha_resposta where atividade_aplicada_id = $1', [mista])).toHaveLength(ALUNOS_DA_TURMA + 1)
      for (const proibido of [...nomesDosAlunos, NOME_DO_ALUNO_DE_TESTE, NOME_DA_PROFESSORA_DE_TESTE, `Turma: ${nomeDaTurma}`]) {
        expect(texto).not.toContain(proibido)
        expect(JSON.stringify(metadados)).not.toContain(proibido)
      }
      // O que o aluno não lê na tela não vai ao papel.
      expect(texto).not.toContain('Habilidade sintética da discursiva.')
      expect(texto).not.toContain('EM13CNT101')
      expect(texto).not.toContain('Enunciado sintético da questão')
    }, 60_000)

    it('a rubrica sai quando o professor deixou o aluno lê-la, e não sai quando escondeu', async () => {
      expect(await textoDe((await baixarDiscursivas(padrao, d.professora, mista)).bytes)).toContain(SENTINELA_DA_RUBRICA)
      const escondida = await baixarDiscursivas(padrao, d.professora, semRubrica)
      expect(escondida.status).toBe(200)
      const texto = await textoDe(escondida.bytes)
      expect(texto).toContain(`4. ${PRIMEIRA.enunciado}`)
      expect(texto).not.toContain(SENTINELA_DA_RUBRICA)
      expect(texto).not.toContain('Rubrica')
    })

    it('o que um modelo escreveu sai com o aviso de IA; o escrito à mão, sem ele', async () => {
      expect(await textoDe((await baixarDiscursivas(padrao, d.professora, geradaPorModelo)).bytes)).toContain(normalizar(AVISO_DE_IA_NO_PDF))
      expect(await textoDe((await baixarDiscursivas(padrao, d.professora, mista)).bytes)).not.toContain('inteligência artificial')
    })

    it('a versão adaptada de uma atividade escrita por modelo, sem execução própria, sai com o aviso de IA: quem responde é a origem', async () => {
      const [geradaDaOrigem] = await sql<{ origem: string }>('select artefato_id as origem from atividade_aplicada where id = $1', [geradaPorModelo])
      const versao = await criarVersaoAdaptada(bancada, d, geradaDaOrigem?.origem as string, 'aprovada', conteudoMisto('Mista sintética adaptada'))
      expect(await sql('select 1 from artefato where id = $1 and execucao_id is null and origem_id is not null', [versao])).toHaveLength(1)
      const aplicada = await aplicarEm(versao)
      expect(await textoDe((await baixarDiscursivas(padrao, d.professora, aplicada)).bytes)).toContain(normalizar(AVISO_DE_IA_NO_PDF))
    })

    it('a prova só de redação tem a folha, com a questão 1, e não tem caderno: o `404` do inexistente', async () => {
      const resposta = await baixarDiscursivas(padrao, d.professora, redacao)
      expect(resposta.status).toBe(200)
      const texto = await textoDe(resposta.bytes)
      expect(texto).toContain(`1. Redação — tema: ${REDACAO.enunciado}`)
      expect(texto).toContain('Gênero: Artigo de opinião')
      expect(texto).toContain('Texto motivador: Texto motivador sintético.')
      expect(lidaDe(await baixar(padrao, d.professora, redacao))).toEqual(INEXISTENTE)
    })

    it('com a vaga do usuário ocupada: a sem discursiva, a query que a rota não conhece e o caderno sem objetiva respondem o `404`, sem tomar vaga; a que tem folha, `429` com o motivo `usuario`, e abre depois', async () => {
      const porta = new Porta()
      comportamento = porta.gerador
      try {
        const api = await subir({ porInstancia: 10 })
        const primeiro = baixar(api, d.professora, mista)
        await porta.esperarEntradas(1)
        expect(lidaDe(await baixarDiscursivas(api, d.professora, soObjetiva))).toEqual(INEXISTENTE)
        expect(lidaDe(await baixarDiscursivas(api, d.professora, mista, '?versao=1'))).toEqual(INEXISTENTE)
        expect(lidaDe(await baixarDiscursivas(api, d.professora, mista, `?alunoId=${d.aluno.usuarioId}`))).toEqual(INEXISTENTE)
        expect(lidaDe(await baixar(api, d.professora, redacao))).toEqual(INEXISTENTE)
        // A aplicação que ela não alcança (a da escola A) não toma vaga: responde o `404`, e não o limite.
        expect(lidaDe(await baixarDiscursivas(api, d.professora, idA))).toEqual(INEXISTENTE)
        expect(lidaDe(await baixarDiscursivas(api, d.professora, mista))).toEqual({ status: 429, codigo: 'PDF_OCUPADO', motivo: 'usuario', espera: '5' })
        porta.abrir()
        expect((await primeiro).status).toBe(200)
        expect((await baixarDiscursivas(api, d.professora, mista)).status).toBe(200)
      } finally {
        porta.abrir()
        comportamento = generateCadernosEmPdf
      }
    })

    it('a escola com três PDFs em curso: `429` com o motivo `escola`; a instância cheia: `429` com o motivo `instancia`', async () => {
      const porta = new Porta()
      comportamento = porta.gerador
      try {
        const api = await subir({ porInstancia: 10 })
        const tres = [a.professora, ...colegasDeA.slice(0, 2)].map((professor) => baixar(api, professor, idA))
        await porta.esperarEntradas(3)
        // Professores são da escola A: a quarta professora dela esbarra no teto da escola também na folha das discursivas.
        const colega = colegasDeA[2] as TestSessao
        const misturaDeA = await aplicarNoPapel(a, { artefatoId: await criarAtividade(bancada, a, { conteudo: conteudoDeAtividadeSchema.parse({ ...conteudoDeTeste(a.materialId), discursivas: [PRIMEIRA] }) }) })
        expect(lidaDe(await baixarDiscursivas(api, colega, misturaDeA))).toEqual({ status: 429, codigo: 'PDF_OCUPADO', motivo: 'escola', espera: '15' })
        porta.abrir()
        await Promise.all(tres)
      } finally {
        porta.abrir()
        comportamento = generateCadernosEmPdf
      }
      const cheia = new Porta()
      comportamento = cheia.gerador
      try {
        const api = await subir({ porInstancia: 1 })
        const primeiro = baixar(api, a.professora, idA)
        await cheia.esperarEntradas(1)
        expect(lidaDe(await baixarDiscursivas(api, d.professora, mista))).toEqual({ status: 429, codigo: 'PDF_OCUPADO', motivo: 'instancia', espera: '10' })
        cheia.abrir()
        await primeiro
        // A folha das discursivas devolve a vaga: na instância de teto 1, a seguinte e o caderno cabem.
        expect((await baixarDiscursivas(api, d.professora, mista)).status).toBe(200)
        expect((await baixarDiscursivas(api, d.professora, mista)).status).toBe(200)
        expect((await baixar(api, d.professora, mista)).status).toBe(200)
      } finally {
        cheia.abrir()
        comportamento = generateCadernosEmPdf
      }
    }, 60_000)

    it('a duração, o atraso e a recusa da folha das discursivas levam `documento: discursivas`, com a escola e sem id de pessoa nem de prova', async () => {
      const porta = new Porta()
      comportamento = porta.gerador
      try {
        const api = await subir({ porInstancia: 1 })
        expect((await baixarDiscursivas(api, d.professora, mista)).status).toBe(200)
        const primeiro = baixar(api, a.professora, idA)
        await porta.esperarEntradas(1)
        expect((await baixarDiscursivas(api, d.professora, mista)).status).toBe(429)
        porta.abrir()
        await primeiro
      } finally {
        porta.abrir()
        comportamento = generateCadernosEmPdf
      }
      const daFolha = async (nome: string) => (await medidor.pontos(nome)).filter((ponto) => ponto.atributos[ROTULO_ESCOLA] === d.escolaId && ponto.atributos['documento'] === 'discursivas')
      for (const nome of [METRICS.duracaoDoPdfDoPapel, METRICS.atrasoDoPdfDoPapel]) {
        const pontos = await daFolha(nome)
        expect(pontos.length, nome).toBeGreaterThan(0)
        for (const ponto of pontos) expect(Object.keys(ponto.atributos).sort()).toEqual(['documento', ROTULO_ESCOLA])
      }
      const recusas = await daFolha(METRICS.recusaDoPdfDoPapel)
      expect(recusas.map((ponto) => ponto.atributos['motivo'])).toContain('instancia')
      const todos = JSON.stringify(await medidor.atributosDeTodas())
      for (const proibido of [d.professora.usuarioId, mista]) expect(todos).not.toContain(proibido)
    })
  })

  describe('a medida [C]: dois PDFs de 45 alunos (Tech Spec §7c, triagem: 2 s e 100 ms)', () => {
    it('os dois saem, e a duração e o atraso do event loop ficam abaixo da triagem', async () => {
      const nomes = Array.from({ length: 42 }, (_, indice) => `Aluno Sintético da Medida ${String(indice + 1).padStart(2, '0')}`)
      await alunosComSessao(bancada, c, c.turma, nomes)
      const segundoProfessor = await bancada.sessao(c.escolaId, 'professor')
      await vincularProfessor(bancada, c, segundoProfessor.usuarioId, c.turma, c.quimica)
      // A turma da C tem agora 45 alunos (a fixture traz um, o `beforeAll` dois, e aqui entram 42), e a aplicação nova cria a folha de cada um.
      // O pior caso aceito: 20 questões (`MAXIMO_DE_QUESTOES_POR_ATIVIDADE`), com o enunciado e as alternativas no tamanho do `atividade(20)` de `pdf-do-artefato.test.ts`, duas versões e embaralhamento (o `aplicarNoPapel` embaralha questões e alternativas).
      const curta = conteudoDeTeste(c.materialId, 'Atividade — estequiometria', Array.from({ length: 20 }, (_, indice) => indice % 4))
      const de20 = conteudoDeAtividadeSchema.parse({
        ...curta,
        questoes: curta.questoes.map((questao, indice) => ({
          ...questao,
          enunciado: `Segundo o material, o que acontece na reação ${String(indice + 1)}: 2 H₂ + O₂ → 2 H₂O, com 6,02 × 10²³ partículas?`,
          alternativas: [`A água da questão ${String(indice + 1)} é formada.`, 'O CO₂ é consumido.', 'Nada reage; a massa “some”.', 'O rendimento é de 80%.'],
        })),
      })
      const idDaMedida = await aplicarNoPapel(c, { artefatoId: await criarAtividade(bancada, c, { conteudo: de20 }) })
      expect(await sql('select 1 from folha_resposta where atividade_aplicada_id = $1 and substituida_em is null', [idDaMedida])).toHaveLength(45)
      const api = await subir({})
      // Aquece o gerador (o primeiro PDF carrega a fonte), e cria as folhas, antes de medir.
      expect((await baixar(api, c.professora, idDaMedida)).status).toBe(200)
      // Em relógio de parede, como as duas medidas que ela corrige.
      const referenciaAntes = await medirReferencia(() => performance.now())
      let pior = 0
      let ultimo = performance.now()
      const vigia = setInterval(() => {
        const agora = performance.now()
        pior = Math.max(pior, agora - ultimo - 10)
        ultimo = agora
      }, 10)
      const inicio = performance.now()
      const duracoes: number[] = []
      const medir = async (professor: TestSessao): Promise<Baixado> => {
        const resposta = await baixar(api, professor, idDaMedida)
        duracoes.push(performance.now() - inicio)
        return resposta
      }
      const respostas = await emParalelo(medir(c.professora), medir(segundoProfessor))
      clearInterval(vigia)
      expect(respostas.map((resposta) => resposta.status)).toEqual([200, 200])
      for (const resposta of respostas) {
        // Um caderno de 20 questões passa de uma página: o PDF tem mais que as duas páginas por aluno da prova curta, e os 45 alunos estão nele.
        expect((await textoPorPagina(resposta.bytes)).length).toBeGreaterThan(3 * 45)
        expect(await nomesNaOrdem(resposta.bytes)).toHaveLength(45)
      }
      // Os 2 s e os 100 ms da triagem são da máquina de referência: nesta, crescem com ela (`teto-de-tempo.fixture.ts`).
      const lentidao = lentidaoDaMaquina(referenciaAntes, await medirReferencia(() => performance.now()))
      process.stdout.write(`[medida 4.0] dois PDFs de 45 alunos: duração ${duracoes.map((ms) => ms.toFixed(0)).join(' e ')} ms; maior atraso do event loop ${pior.toFixed(0)} ms; fator da máquina ${lentidao.toFixed(2)}\n`)
      expect(Math.max(...duracoes)).toBeLessThan(2_000 * lentidao)
      expect(pior).toBeLessThan(100 * lentidao)
    }, 120_000)
  })
})
