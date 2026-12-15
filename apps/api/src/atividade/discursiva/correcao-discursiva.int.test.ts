import { createDatabase, runInContext, type RequestContext } from '@educa/core'
import { conteudoDeAtividadeSchema, ErrorCode, respostaCorrigidaResponseSchema, respostasDiscursivasResponseSchema, type ConteudoDeAtividade, type Discursiva } from '@educa/shared'
import { createHash, randomUUID } from 'node:crypto'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { MedidorDeTeste } from '../../../../../tools/testes/metricas.ts'
import { alunosComSessao, aplicarAtividade, aprovarOLote, conteudoDeTeste, criarAtividade, encerrarAtividade, rotasDaAtividade, type RotasDaAtividade } from '../../../test/atividade.fixture.js'
import { montarEscolaComAssistente, vincularProfessor, type EscolaComAssistente } from '../../../test/escola-assistente.fixture.js'
import { SessaoFixtures, type TestSessao } from '../../../test/sessao.fixture.js'
import { chamar, subirApi, type RespostaHttp, type TestApi } from '../../../test/test-api.js'
import { TEST_APP_OPTIONS } from '../../../test/test-config.js'
import { esperarNaTrava, WriteBlockTrigger } from '../../../test/write-block-trigger.js'
import { CorrecaoDiscursivaRepository } from './correcao-discursiva.repository.js'

/**
 * O professor lê e corrige as respostas da discursiva e da redação, às cegas (discursiva-e-redacao, 7.0; RF11 a RF14; Tech Spec §4, §5.5, §7 e §7b; `cenarios.md` §1, §2 e §3). A API é a de verdade, com o Postgres do compose de teste.
 * Os textos são postos pela rota do aluno (5.0), ou por SQL quando o caso precisa de volume. Cada caso tem a sua aplicação. Nenhum teste dorme. Tudo sintético.
 */

const RUBRICA = {
  criterios: [
    { nome: 'Argumentação', niveis: [0, 1, 2, 3, 4, 5].map((indice) => ({ nome: String(indice * 40), descricao: `Nível ${String(indice)} sintético.` })) },
    { nome: 'Coesão', niveis: [{ nome: '0', descricao: 'Sem coesão.' }, { nome: '1', descricao: 'Com coesão.' }] },
  ],
}
const PRIMEIRA: Discursiva = { formato: 'discursiva', enunciado: 'Enunciado sintético da primeira discursiva', habilidade: null, limiteDeCaracteres: 1500, rubrica: RUBRICA }
const SEGUNDA: Discursiva = { formato: 'discursiva', enunciado: 'Enunciado sintético da segunda discursiva', habilidade: null, limiteDeCaracteres: 800, rubrica: RUBRICA }
const REDACAO = { formato: 'redacao', enunciado: 'Tema sintético da redação', genero: 'Artigo de opinião', textoMotivador: 'Texto motivador sintético.', habilidade: null, limiteDeCaracteres: 5000, rubrica: RUBRICA }
const NAO_ENCONTRADO = { status: 404, codigo: ErrorCode.NAO_ENCONTRADO }
const NIVEL_INVALIDO = { status: 422, codigo: ErrorCode.NIVEL_INVALIDO }
const CONFLITO = { status: 409, codigo: ErrorCode.CONFLITO }
const ENTRADA_INVALIDA = { status: 400, codigo: ErrorCode.ENTRADA_INVALIDA }
const NIVEIS = [5, 1]
const SO_ESPACO = '  \n\t \n '
/** O teto que o teste declara para o corpo do `GET` com 45 redações de 5.000 caracteres: o texto (225 mil) e o resto da resposta, com folga e longe de um megabyte. */
const TETO_DO_CORPO_DA_LISTA = 300_000

const erro = (resposta: RespostaHttp) => ({ status: resposta.status, codigo: resposta.corpo.erro?.codigo })
/** O corpo do erro sem o id da requisição, que muda a cada chamada: é como "responde igual" se compara. */
const semRequisicao = (resposta: RespostaHttp) => ({ status: resposta.status, erro: { ...resposta.corpo.erro, requisicaoId: undefined } })
const nomeDe = (indice: number): string => `Aluno Sintético ${String(indice).padStart(2, '0')}`

type Feita = { resposta: RespostaHttp; escrito: string }

describe('o professor lê e corrige a discursiva e a redação', () => {
  const bancada = new SessaoFixtures()
  const medidor = new MedidorDeTeste()
  const linhasDeLog: string[] = []
  let api: TestApi
  let rotas: RotasDaAtividade
  let a: EscolaComAssistente
  let ana: TestSessao
  let bia: TestSessao
  let caio: TestSessao
  let dani: TestSessao

  const sql = async <Registro extends Record<string, unknown>>(texto: string, valores: unknown[] = []): Promise<Registro[]> => (await bancada.pool.query(texto, valores)).rows as Registro[]
  /** Três objetivas (as questões 1 a 3) e as discursivas 4 e 5. */
  const mista = (): ConteudoDeAtividade => conteudoDeAtividadeSchema.parse({ ...conteudoDeTeste(a.materialId, `Mista sintética ${randomUUID()}`, [0, 1, 2]), discursivas: [PRIMEIRA, SEGUNDA] })
  const aplicarMista = async (prova: Record<string, unknown> = {}): Promise<string> => aplicarAtividade(rotas, a.professora, await criarAtividade(bancada, a, { conteudo: mista() }), a.turma, false, prova)
  /** A redação escrita à mão, pela rota, e aplicada: a única discursiva, a questão 1. */
  async function aplicarRedacao(prova: Record<string, unknown> = {}): Promise<string> {
    const escrita = await chamar(api.url, 'POST', '/v1/artefatos/a-mao', await a.professora.tokenNovo(), { chaveEnvio: randomUUID(), turmaId: a.turma, disciplinaId: a.quimica, titulo: 'Redação sintética', discursivas: [REDACAO] })
    expect(escrita.status).toBe(201)
    return aplicarAtividade(rotas, a.professora, escrita.corpo['id'] as string, a.turma, false, prova)
  }
  const comecar = async (aluno: TestSessao, id: string): Promise<void> => expect((await rotas.comecar(aluno, id)).status).toBe(200)
  const escrever = async (aluno: TestSessao, id: string, numero: number, texto: string): Promise<void> => expect((await rotas.escrever(aluno, id, numero, texto, 1)).status).toBe(200)
  const semente = async (id: string): Promise<string> => (await sql<{ semente: string }>('select semente_da_cega::text as semente from atividade_aplicada where id = $1', [id]))[0]?.semente ?? ''
  /** A `ref` como o servidor a define: `md5(semente || aluno)`. */
  const refDe = async (id: string, aluno: TestSessao): Promise<string> => createHash('md5').update(`${await semente(id)}${aluno.usuarioId}`).digest('hex')
  const ler = (sessao: TestSessao, id: string, numero: number | string) => rotas.pedir(sessao, 'GET', `/v1/atividades-aplicadas/${id}/discursivas/${String(numero)}/respostas`)
  const corrigirPor = (sessao: TestSessao, id: string, numero: number | string, ref: string, corpo: unknown) => rotas.pedir(sessao, 'PUT', `/v1/atividades-aplicadas/${id}/discursivas/${String(numero)}/respostas/${ref}`, corpo)
  /** A professora corrige a resposta do aluno: os níveis e a devolutiva. */
  const corrigir = async (id: string, numero: number, aluno: TestSessao, corpo: { niveis?: number[] | null; devolutiva?: string | null; reabrir?: boolean } = {}): Promise<RespostaHttp> =>
    corrigirPor(a.professora, id, numero, await refDe(id, aluno), { niveis: NIVEIS, devolutiva: null, ...corpo })
  const lista = async (id: string, numero: number, sessao: TestSessao = a.professora) => {
    const resposta = await ler(sessao, id, numero)
    expect(resposta.status).toBe(200)
    return respostasDiscursivasResponseSchema.parse(resposta.corpo)
  }
  const gravadas = (id: string) =>
    sql<{ aluno_id: string; numero: number; versao: number; niveis: number[] | null; devolutiva: string | null; cega: boolean; corrigida_por: string; aprovada_em: Date | null }>(
      'select aluno_id, numero, versao, niveis, devolutiva, cega, corrigida_por, aprovada_em from correcao_discursiva where atividade_aplicada_id = $1 order by numero, versao',
      [id],
    )
  /** Quem abriu a prova e o que escreveu, e a aplicação encerrada: o ponto de partida da maioria dos casos. */
  async function encerrada(escritos: readonly (readonly [TestSessao, number, string])[], abriram: readonly TestSessao[] = [], aplicar: () => Promise<string> = aplicarMista): Promise<string> {
    const id = await aplicar()
    for (const aluno of new Set([...abriram, ...escritos.map(([quem]) => quem)])) await comecar(aluno, id)
    for (const [aluno, numero, texto] of escritos) await escrever(aluno, id, numero, texto)
    await encerrarAtividade(rotas, a.professora, id)
    return id
  }
  /** Tudo o que a API escreve durante `acao`: as linhas do logger dela e o que for direto ao console. */
  async function escritoDurante<T>(acao: () => Promise<T>): Promise<{ resposta: T; escrito: string }> {
    const doConsole: unknown[] = []
    const espioes = (['log', 'info', 'warn', 'error', 'debug'] as const).map((nivel) => vi.spyOn(console, nivel).mockImplementation((...partes: unknown[]) => void doConsole.push(...partes)))
    const antes = linhasDeLog.length
    try {
      const resposta = await acao()
      return { resposta, escrito: [...linhasDeLog.slice(antes), JSON.stringify(doConsole)].join('\n') }
    } finally {
      for (const espiao of espioes) espiao.mockRestore()
    }
  }

  beforeAll(async () => {
    api = await subirApi(medidor.medidor, { ambiente: { LIMITE_REQ_USUARIO_MIN: '5000', LIMITE_REQ_ESCOLA_MIN: '5000' } }, linhasDeLog, TEST_APP_OPTIONS)
    rotas = rotasDaAtividade(api)
    a = await montarEscolaComAssistente(api, bancada)
    ;[ana, bia, caio, dani] = (await alunosComSessao(bancada, a, a.turma, ['Aluna Sintética Ana', 'Aluna Sintética Bia', 'Aluno Sintético Caio', 'Aluna Sintética Dani'])) as [TestSessao, TestSessao, TestSessao, TestSessao]
  })

  afterAll(async () => {
    await api.app.close()
    await bancada.fechar()
  })

  describe('só com a aplicação encerrada', () => {
    it('com a aplicação aberta, o `GET` e o `PUT` respondem o 404 do inexistente, e o corpo não leva o texto; encerrada, os dois respondem', async () => {
      const sentinela = `SENTINELA-${randomUUID()}`
      const id = await aplicarMista()
      await comecar(ana, id)
      await escrever(ana, id, 4, sentinela)
      const inexistente = semRequisicao(await ler(a.professora, randomUUID(), 4))
      expect(inexistente).toMatchObject({ status: 404, erro: { codigo: ErrorCode.NAO_ENCONTRADO } })
      const aberta = await ler(a.professora, id, 4)
      expect(semRequisicao(aberta)).toEqual(inexistente)
      expect(JSON.stringify(aberta.corpo)).not.toContain(sentinela)
      const refDaAna = await refDe(id, ana)
      const naAberta = await corrigirPor(a.professora, id, 4, refDaAna, { niveis: NIVEIS, devolutiva: sentinela })
      expect(semRequisicao(naAberta)).toEqual(semRequisicao(await corrigirPor(a.professora, randomUUID(), 4, refDaAna, { niveis: NIVEIS, devolutiva: sentinela })))
      expect(JSON.stringify(naAberta.corpo)).not.toContain(sentinela)
      expect(await gravadas(id)).toEqual([])
      await encerrarAtividade(rotas, a.professora, id)
      expect((await ler(a.professora, id, 4)).status).toBe(200)
      expect((await corrigir(id, 4, ana)).status).toBe(200)
      // O número de uma objetiva, ou de uma questão que não existe, responde o mesmo 404, sem dizer que a aplicação é dela.
      for (const numero of [1, 9]) expect(semRequisicao(await ler(a.professora, id, numero))).toEqual(inexistente)
    })
  })

  describe('só a prova online (assistente-e-papel-na-discursiva, correção 2026-12-15-papel-fora-da-correcao-online)', () => {
    it('a prova do papel não abre a correção online: o `GET` e o `PUT` respondem o 404 do inexistente, sem gravar, e o lançamento do papel segue valendo', async () => {
      const abre = new Date(Date.now() + 24 * 60 * 60_000)
      const conteudo = conteudoDeAtividadeSchema.parse({ tipo: 'atividade_objetiva', titulo: `Redação no papel ${randomUUID()}`, questoes: [], discursivas: [REDACAO] })
      const aplicada = await rotas.aplicar(a.professora, {
        artefatoId: await criarAtividade(bancada, a, { turmaId: a.turma, conteudo }),
        turmaId: a.turma,
        avaliativa: true,
        modo: 'papel_foto',
        versoes: 1,
        janela: { abreEm: abre.toISOString(), fechaEm: new Date(abre.getTime() + 90 * 60_000).toISOString() },
        embaralhar: { questoes: false, alternativas: false },
      })
      expect(aplicada.status).toBe(201)
      const id = aplicada.corpo['id'] as string
      // "Marcar presente" cria a tentativa do papel: sem ela a `ref` nem existiria, e o caso passaria por outro motivo.
      const lancamento = (corpo: unknown) => rotas.pedir(a.professora, 'PUT', `/v1/atividades-aplicadas/${id}/papel/alunos/${ana.usuarioId}/respostas`, corpo)
      expect((await lancamento({ marcas: [] })).status).toBe(204)
      expect((await rotas.encerrar(a.professora, id)).status).toBe(200)

      const inexistente = semRequisicao(await ler(a.professora, randomUUID(), 1))
      expect(inexistente).toMatchObject({ status: 404, erro: { codigo: ErrorCode.NAO_ENCONTRADO } })
      expect(semRequisicao(await ler(a.professora, id, 1))).toEqual(inexistente)
      // `niveis: null` é a correção em branco, o único pedido que a rota online gravaria numa prova do papel (com níveis, a resposta em branco já dá `NIVEL_INVALIDO`, com ou sem o filtro).
      const doPapel = await corrigir(id, 1, ana, { niveis: null })
      expect(semRequisicao(doPapel)).toEqual(semRequisicao(await corrigirPor(a.professora, randomUUID(), 1, await refDe(id, ana), { niveis: null, devolutiva: null })))
      expect(await gravadas(id)).toEqual([])

      // O lançamento do papel passa pelo mesmo núcleo e segue gravando: o filtro é só das duas rotas online.
      const lancada = await rotas.pedir(a.professora, 'PUT', `/v1/atividades-aplicadas/${id}/papel/alunos/${ana.usuarioId}/discursivas/1`, { niveis: [5, 1], devolutiva: null })
      expect(lancada.status).toBe(200)
      expect((await gravadas(id)).map(({ aluno_id, numero, niveis }) => ({ aluno_id, numero, niveis }))).toEqual([{ aluno_id: ana.usuarioId, numero: 1, niveis: [5, 1] }])

      // Com o lançamento já gravado, a rota online segue recusando, e não cria versão nova por cima do que a professora lançou.
      expect(semRequisicao(await ler(a.professora, id, 1))).toEqual(inexistente)
      for (const niveis of [null, NIVEIS]) expect(semRequisicao(await corrigir(id, 1, ana, { niveis }))).toEqual(inexistente)
      expect((await gravadas(id)).map(({ aluno_id, numero, versao, niveis }) => ({ aluno_id, numero, versao, niveis }))).toEqual([{ aluno_id: ana.usuarioId, numero: 1, versao: 1, niveis: [5, 1] }])
    })
  })

  describe('quem aparece na lista (RF11, RF14)', () => {
    it('quem abriu a prova entra, com ou sem linha de texto, na ordem da `ref` e numerado a partir de 1; quem não abriu fica fora', async () => {
      // O Caio escreveu a questão 4 de outra aplicação: o texto de lá não é o desta.
      await encerrada([[caio, 4, 'Texto sintético do Caio, de outra aplicação.']])
      const id = await encerrada(
        [
          [ana, 4, 'Texto sintético da Ana.'],
          [bia, 4, SO_ESPACO],
        ],
        [caio],
      )
      // A Dani não abriu a prova: nem entra na lista, nem conta.
      const { respostas, cega, revelada } = await lista(id, 4)
      expect({ cega, revelada }).toEqual({ cega: true, revelada: false })
      const refs = await Promise.all([ana, bia, caio].map((aluno) => refDe(id, aluno)))
      expect(respostas.map(({ ref }) => ref)).toEqual([...refs].sort())
      expect(respostas.map(({ ordem }) => ordem)).toEqual([1, 2, 3])
      expect(respostas.find(({ ref }) => ref === refs[0])).toMatchObject({ texto: 'Texto sintético da Ana.', emBranco: false })
      expect(respostas.find(({ ref }) => ref === refs[1])).toMatchObject({ texto: SO_ESPACO, emBranco: true })
      // O Caio abriu e não tocou na 4: sem linha, vem em branco, com `ref`.
      expect(respostas.find(({ ref }) => ref === refs[2])).toMatchObject({ texto: '', emBranco: true })
      expect((await ler(a.professora, id, 4)).corpo['respostas']).toHaveLength(3)
      expect(JSON.stringify((await ler(a.professora, id, 4)).corpo)).not.toContain(await refDe(id, dani))
    })

    it('o aluno que abriu e não tocou na questão 5 aceita a devolutiva, sem nível, e a escrita da questão 4 do mesmo aluno segue pendente', async () => {
      const id = await encerrada([[ana, 4, 'Texto sintético da Ana.']], [bia])
      const naoTocou = await corrigir(id, 5, bia, { niveis: null, devolutiva: 'Devolutiva sintética de quem não escreveu.' })
      expect(naoTocou.status).toBe(200)
      expect(respostaCorrigidaResponseSchema.parse(naoTocou.corpo).correcao).toMatchObject({ niveis: null, devolutiva: 'Devolutiva sintética de quem não escreveu.', aprovada: false })
      const doBia = (await lista(id, 5)).respostas.find(({ ref }) => ref === naoTocou.corpo['ref'])
      expect(doBia).toMatchObject({ emBranco: true, correcao: { niveis: null, devolutiva: 'Devolutiva sintética de quem não escreveu.' } })
      expect((await gravadas(id)).map(({ aluno_id, numero, niveis }) => ({ aluno_id, numero, niveis }))).toEqual([{ aluno_id: bia.usuarioId, numero: 5, niveis: null }])
    })

    it('em branco, vazia ou só de espaços: a devolutiva com `niveis` nulo passa; com níveis é NIVEL_INVALIDO; a escrita sem níveis também', async () => {
      const id = await encerrada([[ana, 4, ''], [bia, 4, SO_ESPACO], [caio, 4, 'Texto sintético do Caio.']])
      for (const aluno of [ana, bia]) {
        expect(erro(await corrigir(id, 4, aluno, { niveis: NIVEIS })), aluno.usuarioId).toEqual(NIVEL_INVALIDO)
        expect((await corrigir(id, 4, aluno, { niveis: null, devolutiva: 'Devolutiva sintética da em branco.' })).status, aluno.usuarioId).toBe(200)
      }
      expect(erro(await corrigir(id, 4, caio, { niveis: null }))).toEqual(NIVEL_INVALIDO)
      expect((await gravadas(id)).map(({ aluno_id }) => aluno_id).sort()).toEqual([ana.usuarioId, bia.usuarioId].sort())
    })
  })

  describe('salvar a correção (RF12)', () => {
    it('o `GET` traz a questão pedida (a 5, e não a 4) com enunciado, formato, limite e rubrica, também com a rubrica escondida do aluno; na redação, o gênero e o texto motivador; nunca a habilidade', async () => {
      const id = await encerrada([[ana, 5, 'Texto sintético da Ana.']], [], () => aplicarMista({ mostrarRubrica: false }))
      const { questao } = await lista(id, 5)
      expect(questao).toEqual({ formato: 'discursiva', enunciado: SEGUNDA.enunciado, limiteDeCaracteres: 800, rubrica: RUBRICA })
      expect((await lista(id, 4)).questao).toEqual({ formato: 'discursiva', enunciado: PRIMEIRA.enunciado, limiteDeCaracteres: 1500, rubrica: RUBRICA })
      const redacao = await encerrada([[ana, 1, 'Redação sintética da Ana.']], [], () => aplicarRedacao())
      expect((await lista(redacao, 1)).questao).toEqual({
        formato: 'redacao',
        enunciado: REDACAO.enunciado,
        genero: REDACAO.genero,
        textoMotivador: REDACAO.textoMotivador,
        limiteDeCaracteres: 5000,
        rubrica: RUBRICA,
      })
      expect(JSON.stringify((await ler(a.professora, id, 5)).corpo['questao'])).not.toContain('habilidade')
    })

    it('grava um nível por critério e a devolutiva com a professora e a hora do banco; salvar de novo muda a mesma linha, na versão 1', async () => {
      // A Ana já tem a versão 1 desta questão em outra aplicação: a versão desta nasce 1 do mesmo jeito.
      const outra = await encerrada([[ana, 4, 'Texto sintético da Ana, em outra aplicação.']])
      expect((await corrigir(outra, 4, ana, { niveis: [1, 1] })).status).toBe(200)
      const id = await encerrada([[ana, 4, 'Texto sintético da Ana.']])
      const primeira = await corrigir(id, 4, ana, { niveis: [2, 0], devolutiva: 'Primeira devolutiva sintética.' })
      expect(primeira.status).toBe(200)
      expect(await gravadas(id)).toEqual([{ aluno_id: ana.usuarioId, numero: 4, versao: 1, niveis: [2, 0], devolutiva: 'Primeira devolutiva sintética.', cega: true, corrigida_por: a.professora.usuarioId, aprovada_em: null }])
      const [antes] = await sql<{ corrigida_em: Date }>('select corrigida_em from correcao_discursiva where atividade_aplicada_id = $1', [id])
      const segunda = await corrigir(id, 4, ana, { niveis: [5, 1], devolutiva: 'Segunda devolutiva sintética.' })
      expect(respostaCorrigidaResponseSchema.parse(segunda.corpo).correcao).toMatchObject({ niveis: [5, 1], devolutiva: 'Segunda devolutiva sintética.', aprovada: false })
      // Com a única resposta escrita da aplicação já corrigida, o nome está revelado: a edição grava `cega = false`.
      expect(await gravadas(id)).toEqual([{ aluno_id: ana.usuarioId, numero: 4, versao: 1, niveis: [5, 1], devolutiva: 'Segunda devolutiva sintética.', cega: false, corrigida_por: a.professora.usuarioId, aprovada_em: null }])
      const [depois] = await sql<{ corrigida_em: Date }>('select corrigida_em from correcao_discursiva where atividade_aplicada_id = $1', [id])
      expect(depois?.corrigida_em.getTime()).toBeGreaterThan(antes?.corrigida_em.getTime() ?? Number.POSITIVE_INFINITY)
      // Outro professor da mesma turma e disciplina edita a pendente: a linha passa a ser dele.
      const [colega] = (await bancada.sessoes(a.escolaId, { papel: 'professor', quantidade: 1 })) as [TestSessao]
      await vincularProfessor(bancada, a, colega.usuarioId, a.turma, a.quimica)
      expect((await corrigirPor(colega, id, 4, await refDe(id, ana), { niveis: [3, 0], devolutiva: 'Devolutiva sintética do colega.' })).status).toBe(200)
      expect(await gravadas(id)).toMatchObject([{ versao: 1, niveis: [3, 0], devolutiva: 'Devolutiva sintética do colega.', corrigida_por: colega.usuarioId }])
      await corrigir(id, 4, ana, { niveis: [5, 1], devolutiva: 'Segunda devolutiva sintética.' })
      // A correção volta na lista, na resposta certa, e a outra questão do mesmo aluno segue sem ela.
      const dela = (await lista(id, 4)).respostas[0]
      expect(dela?.correcao).toMatchObject({ niveis: [5, 1], devolutiva: 'Segunda devolutiva sintética.', aprovada: false })
      expect((await lista(id, 5)).respostas[0]?.correcao).toBeUndefined()
    })

    it('o nível fora da rubrica, o número de níveis diferente do de critérios e o nível negativo são NIVEL_INVALIDO; o último nível passa', async () => {
      const id = await encerrada([[ana, 4, 'Texto sintético da Ana.']])
      for (const niveis of [[6, 1], [5, 2], [-1, 0], [5], [5, 1, 0], []]) expect(erro(await corrigir(id, 4, ana, { niveis })), JSON.stringify(niveis)).toEqual(NIVEL_INVALIDO)
      expect(await gravadas(id)).toEqual([])
      expect((await corrigir(id, 4, ana, { niveis: [5, 1] })).status).toBe(200)
      expect((await corrigir(id, 4, ana, { niveis: [0, 0] })).status).toBe(200)
    })

    it('a devolutiva de 1.501 caracteres na discursiva e a de 3.001 na redação são recusadas; 1.500 e 3.000 passam', async () => {
      const discursiva = await encerrada([[ana, 4, 'Texto sintético da Ana.']])
      expect(erro(await corrigir(discursiva, 4, ana, { devolutiva: 'a'.repeat(1501) }))).toEqual(ENTRADA_INVALIDA)
      expect((await corrigir(discursiva, 4, ana, { devolutiva: 'a'.repeat(1500) })).status).toBe(200)
      // Os pontos de código: o emoji conta 1, e 1.500 deles passam.
      expect((await corrigir(discursiva, 4, ana, { devolutiva: '😀'.repeat(1500) })).status).toBe(200)
      expect(erro(await corrigir(discursiva, 4, ana, { devolutiva: '😀'.repeat(1501) }))).toEqual(ENTRADA_INVALIDA)
      const redacao = await encerrada([[ana, 1, 'Redação sintética da Ana.']], [], aplicarRedacao)
      // O que a discursiva não aceita, a redação aceita: o teto é do formato.
      expect((await corrigir(redacao, 1, ana, { devolutiva: 'a'.repeat(1501) })).status).toBe(200)
      expect((await corrigir(redacao, 1, ana, { devolutiva: 'a'.repeat(3000) })).status).toBe(200)
      expect(erro(await corrigir(redacao, 1, ana, { devolutiva: 'a'.repeat(3001) }))).toEqual(ENTRADA_INVALIDA)
      expect((await gravadas(redacao))[0]?.devolutiva).toHaveLength(3000)
    })

    it('a devolutiva só de espaços grava nula', async () => {
      const id = await encerrada([[ana, 4, 'Texto sintético da Ana.']])
      const salva = await corrigir(id, 4, ana, { devolutiva: SO_ESPACO })
      expect(respostaCorrigidaResponseSchema.parse(salva.corpo).correcao.devolutiva).toBeNull()
      expect((await gravadas(id))[0]?.devolutiva).toBeNull()
    })
  })

  describe('o corpo e o cabeçalho', () => {
    it('o corpo que não é o do contrato é ENTRADA_INVALIDA e não grava; as duas rotas saem com `Cache-Control: no-store`', async () => {
      const id = await encerrada([[ana, 4, 'Texto sintético da Ana.']])
      const refDaAna = await refDe(id, ana)
      for (const corpo of [{}, { niveis: NIVEIS }, { niveis: 'x', devolutiva: null }, { niveis: NIVEIS, devolutiva: 7 }, { niveis: NIVEIS, devolutiva: null, extra: true }, { niveis: NIVEIS, devolutiva: null, reabrir: 'sim' }]) {
        expect(erro(await corrigirPor(a.professora, id, 4, refDaAna, corpo)), JSON.stringify(corpo)).toEqual(ENTRADA_INVALIDA)
      }
      expect(await gravadas(id)).toEqual([])
      const cru = async (metodo: string, caminho: string, corpo?: unknown) =>
        fetch(`${api.url}${caminho}`, { method: metodo, headers: { Authorization: `Bearer ${await a.professora.tokenNovo()}`, ...(corpo === undefined ? {} : { 'Content-Type': 'application/json' }) }, ...(corpo === undefined ? {} : { body: JSON.stringify(corpo) }) })
      const lida = await cru('GET', `/v1/atividades-aplicadas/${id}/discursivas/4/respostas`)
      const salva = await cru('PUT', `/v1/atividades-aplicadas/${id}/discursivas/4/respostas/${refDaAna}`, { niveis: NIVEIS, devolutiva: null })
      expect([lida.status, lida.headers.get('cache-control'), salva.status, salva.headers.get('cache-control')]).toEqual([200, 'no-store', 200, 'no-store'])
    })
  })

  describe('a correção cega (RF13)', () => {
    it('as respostas do `GET`, do `PUT` e dos erros dele não levam aluno, nome, id nem tentativa, nem a semente; com a cega desligada, a mesma busca acha o aluno', async () => {
      const id = await encerrada([[ana, 4, 'Texto sintético da Ana.'], [bia, 4, 'Texto sintético da Bia.']])
      const tentativas = (await sql<{ id: string }>('select id from tentativa_atividade where atividade_aplicada_id = $1', [id])).map((linha) => linha.id)
      const proibidos = [ana.usuarioId, bia.usuarioId, 'Aluna Sintética Ana', 'Aluna Sintética Bia', ...tentativas, await semente(id)]
      const corpos = [
        (await ler(a.professora, id, 4)).corpo,
        (await corrigir(id, 4, ana)).corpo,
        (await corrigir(id, 4, ana, { niveis: [9, 9] })).corpo,
        (await corrigir(id, 4, ana, { devolutiva: 'a'.repeat(1501) })).corpo,
        (await ler(a.professora, id, 4)).corpo,
      ]
      for (const corpo of corpos) for (const proibido of proibidos) expect(JSON.stringify(corpo), proibido).not.toContain(proibido)
      expect(respostasDiscursivasResponseSchema.parse(corpos[0]).respostas.every((resposta) => resposta.aluno === undefined)).toBe(true)
      expect(respostaCorrigidaResponseSchema.parse(corpos[1]).aluno).toBeUndefined()
      // O controle: sem a cega, a mesma aplicação traz o aluno, e a busca acha.
      const aberta = await encerrada([[ana, 4, 'Texto sintético da Ana.']], [], () => aplicarMista({ correcaoCega: false }))
      expect(JSON.stringify((await ler(a.professora, aberta, 4)).corpo)).toContain(ana.usuarioId)
    })

    it('depois do encerramento e da correção, a semente não aparece em rota nenhuma da aplicação, do professor ou do aluno', async () => {
      const id = await encerrada([[ana, 4, 'Texto sintético da Ana.']])
      await corrigir(id, 4, ana)
      const tokenDaSemente = await semente(id)
      const corpos = [
        (await rotas.correcao(a.professora, id)).corpo,
        (await rotas.listar(a.professora, '')).corpo,
        (await ler(a.professora, id, 4)).corpo,
        (await ler(a.professora, id, 5)).corpo,
        (await rotas.prova(ana, id)).corpo,
        (await rotas.diagnostico(ana, id)).corpo,
        (await rotas.minhas(ana)).corpo,
      ]
      for (const corpo of corpos) expect(JSON.stringify(corpo)).not.toContain(tokenDaSemente)
      expect(JSON.stringify(corpos[0])).toContain(id)
    })

    it('o aluno que escreveu o próprio nome no texto: o texto volta idêntico, e o resto do corpo segue sem o nome', async () => {
      const texto = 'Meu nome é Aluna Sintética Ana e eu escrevo isto.'
      const id = await encerrada([[ana, 4, texto]])
      const { respostas } = await lista(id, 4)
      expect(respostas[0]?.texto).toBe(texto)
      const semOTexto = JSON.stringify({ ...(await ler(a.professora, id, 4)).corpo, respostas: respostas.map((resposta) => ({ ...resposta, texto: '' })) })
      expect(semOTexto).not.toContain('Aluna Sintética Ana')
      expect(semOTexto).not.toContain(ana.usuarioId)
    })

    it('a ordem é a mesma em duas leituras, e diferente da de nome, de id, de criação da tentativa e de envio, em 30 alunos', async () => {
      const alunos = await alunosComSessao(bancada, a, a.turma, Array.from({ length: 30 }, (_, indice) => nomeDe(indice + 1)))
      const id = await aplicarMista()
      // A tentativa nasce na ordem dos nomes e é enviada na ordem inversa.
      for (const aluno of alunos) await comecar(aluno, id)
      for (const aluno of alunos) await escrever(aluno, id, 4, `Texto sintético de ${aluno.usuarioId}`)
      for (const [indice, aluno] of alunos.entries()) await sql('update tentativa_atividade set iniciada_em = iniciada_em - interval \'1 hour\', enviada_em = now() - $3 * interval \'1 second\' where atividade_aplicada_id = $1 and aluno_id = $2', [id, aluno.usuarioId, indice])
      await encerrarAtividade(rotas, a.professora, id)
      const primeira = await lista(id, 4)
      const segunda = await lista(id, 4)
      expect(segunda.respostas.map(({ ref }) => ref)).toEqual(primeira.respostas.map(({ ref }) => ref))
      const refs = new Map(await Promise.all(alunos.map(async (aluno) => [await refDe(id, aluno), aluno.usuarioId] as const)))
      const ordemDaTela = primeira.respostas.map(({ ref }) => refs.get(ref))
      expect(ordemDaTela).toHaveLength(30)
      expect(primeira.respostas.map(({ ref }) => ref)).toEqual([...refs.keys()].sort())
      const ordenadoPor = async (consulta: string) => (await sql<{ aluno_id: string }>(consulta, [id])).map(({ aluno_id }) => aluno_id)
      const outras = {
        nome: await ordenadoPor(`select t.aluno_id from tentativa_atividade t join usuario u on u.id = t.aluno_id where t.atividade_aplicada_id = $1 order by u.nome, t.aluno_id`),
        id: await ordenadoPor('select aluno_id from tentativa_atividade where atividade_aplicada_id = $1 order by aluno_id'),
        criacao: await ordenadoPor('select aluno_id from tentativa_atividade where atividade_aplicada_id = $1 order by iniciada_em, id'),
        envio: await ordenadoPor('select aluno_id from tentativa_atividade where atividade_aplicada_id = $1 order by enviada_em, id'),
      }
      for (const [nome, ordem] of Object.entries(outras)) expect(ordemDaTela, nome).not.toEqual(ordem)
    })

    it('`cega` grava verdadeiro antes de revelar, e falso na correção editada depois de revelada', async () => {
      const id = await encerrada([[ana, 4, 'Texto sintético da Ana.'], [bia, 4, 'Texto sintético da Bia.']])
      await corrigir(id, 4, ana)
      expect((await gravadas(id)).map(({ cega }) => cega)).toEqual([true])
      // A última pendente é salva com o nome ainda escondido: a `cega` é a da hora de salvar.
      const ultima = await corrigir(id, 4, bia)
      expect(respostaCorrigidaResponseSchema.parse(ultima.corpo).aluno).toBeUndefined()
      expect((await gravadas(id)).map(({ cega }) => cega)).toEqual([true, true])
      expect((await lista(id, 4)).revelada).toBe(true)
      // Revelada, a edição grava com o nome à vista, e a resposta já o traz.
      const editada = await corrigir(id, 4, ana, { devolutiva: 'Devolutiva sintética depois de revelar.' })
      expect(respostaCorrigidaResponseSchema.parse(editada.corpo).aluno).toEqual({ id: ana.usuarioId, nome: 'Aluna Sintética Ana' })
      expect((await gravadas(id)).find((linha) => linha.aluno_id === ana.usuarioId)?.cega).toBe(false)
      expect((await gravadas(id)).find((linha) => linha.aluno_id === bia.usuarioId)?.cega).toBe(true)
    })

    it('o nome só volta com todas as discursivas do lote corrigidas, por lote e não por questão', async () => {
      const id = await encerrada([[ana, 4, 'Texto sintético da Ana, 4.'], [ana, 5, 'Texto sintético da Ana, 5.'], [bia, 4, 'Texto sintético da Bia, 4.']])
      await corrigir(id, 4, ana)
      await corrigir(id, 4, bia)
      // A questão 4 está inteira corrigida, mas a 5 da Ana falta: o lote não está.
      for (const numero of [4, 5]) {
        const parcial = await lista(id, numero)
        expect(parcial.revelada, String(numero)).toBe(false)
        expect(parcial.respostas.every((resposta) => resposta.aluno === undefined), String(numero)).toBe(true)
      }
      await corrigir(id, 5, ana)
      // Cada resposta nasce na versão 1, sem contar as de outro aluno nem de outra questão.
      expect((await gravadas(id)).map(({ aluno_id, numero, versao }) => ({ aluno_id, numero, versao })).sort((x, y) => `${x.numero}${x.aluno_id}`.localeCompare(`${y.numero}${y.aluno_id}`))).toEqual(
        [
          { aluno_id: ana.usuarioId, numero: 4, versao: 1 },
          { aluno_id: bia.usuarioId, numero: 4, versao: 1 },
          { aluno_id: ana.usuarioId, numero: 5, versao: 1 },
        ].sort((x, y) => `${x.numero}${x.aluno_id}`.localeCompare(`${y.numero}${y.aluno_id}`)),
      )
      for (const numero of [4, 5]) {
        const completa = await lista(id, numero)
        expect(completa.revelada, String(numero)).toBe(true)
        expect(completa.respostas.map(({ aluno }) => aluno?.nome).sort(), String(numero)).toEqual(['Aluna Sintética Ana', 'Aluna Sintética Bia'])
      }
    })

    it('com todas as respostas em branco, a cega já nasce revelada: não há o que corrigir às cegas, e o nome vem ao lado das em branco (intencional, §4)', async () => {
      const id = await encerrada([], [caio, dani])
      const todas = await lista(id, 4)
      expect(todas).toMatchObject({ cega: true, revelada: true })
      expect(todas.respostas).toHaveLength(2)
      expect(todas.respostas.every(({ emBranco, aluno }) => emBranco && aluno !== undefined)).toBe(true)
    })

    it('com a cega desligada, o aluno vem desde o começo e a correção grava `cega = false`', async () => {
      const id = await encerrada([[ana, 4, 'Texto sintético da Ana.']], [], () => aplicarMista({ correcaoCega: false }))
      const { respostas, cega, revelada } = await lista(id, 4)
      expect({ cega, revelada }).toEqual({ cega: false, revelada: false })
      expect(respostas[0]?.aluno).toEqual({ id: ana.usuarioId, nome: 'Aluna Sintética Ana' })
      const salva = await corrigir(id, 4, ana)
      expect(respostaCorrigidaResponseSchema.parse(salva.corpo).aluno).toEqual({ id: ana.usuarioId, nome: 'Aluna Sintética Ana' })
      expect((await gravadas(id)).map(({ cega }) => cega)).toEqual([false])
    })
  })

  describe('a `ref` e a trava', () => {
    it('a `ref` de uma tentativa apagada entre o `GET` e o `PUT` é 404, e nenhuma correção nasce em outro aluno', async () => {
      // A Ana tem tentativa em outra aplicação: a `ref` só vale entre as tentativas desta.
      await encerrada([[ana, 4, 'Texto sintético da Ana, em outra aplicação.']])
      const id = await encerrada([[ana, 4, 'Texto sintético da Ana.'], [bia, 4, 'Texto sintético da Bia.']])
      const lidas = await lista(id, 4)
      const refDaAna = await refDe(id, ana)
      expect(lidas.respostas.map(({ ref }) => ref)).toContain(refDaAna)
      await sql('delete from tentativa_atividade where atividade_aplicada_id = $1 and aluno_id = $2', [id, ana.usuarioId])
      expect(erro(await corrigirPor(a.professora, id, 4, refDaAna, { niveis: NIVEIS, devolutiva: null }))).toEqual(NAO_ENCONTRADO)
      expect(await gravadas(id)).toEqual([])
      expect((await lista(id, 4)).respostas).toHaveLength(1)
    })

    it('duas correções da mesma resposta, a primeira na trava: fica uma linha pendente, com a devolutiva da segunda', async () => {
      const id = await encerrada([[ana, 4, 'Texto sintético da Ana.']])
      const refDaAna = await refDe(id, ana)
      const parada = new WriteBlockTrigger(bancada.pool, { tabela: 'correcao_discursiva', evento: 'insert', quando: `new.atividade_aplicada_id = '${id}'` })
      await parada.armar()
      try {
        const primeira = corrigirPor(a.professora, id, 4, refDaAna, { niveis: [1, 0], devolutiva: 'Devolutiva sintética da primeira.' })
        await parada.esperarParadas()
        const segunda = corrigirPor(a.professora, id, 4, refDaAna, { niveis: [2, 1], devolutiva: 'Devolutiva sintética da segunda.' })
        // A segunda espera na trava da aplicação, e não passou antes por outro caminho.
        await esperarNaTrava(bancada.pool, '%"atividade_aplicada"."correcao_cega"%')
        await parada.soltar()
        expect([(await primeira).status, (await segunda).status]).toEqual([200, 200])
      } finally {
        await parada.desarmar()
      }
      expect(await gravadas(id)).toMatchObject([{ aluno_id: ana.usuarioId, versao: 1, niveis: [2, 1], devolutiva: 'Devolutiva sintética da segunda.', aprovada_em: null }])
    })
  })

  describe('depois da aprovação do lote', () => {
    /** Aprova o lote pelas rotas (que marca as versões aprovadas, 8.0) e reabre a correção da Bia (9.0): a Ana fica aprovada, a Bia tem a versão 2 esperando, e o Caio, em branco, sem correção. */
    async function aprovada(): Promise<string> {
      const id = await encerrada([[ana, 4, 'Texto sintético da Ana.'], [bia, 4, 'Texto sintético da Bia.']], [caio])
      await corrigir(id, 4, ana)
      await corrigir(id, 4, bia)
      await aprovarOLote(rotas, a.professora, id)
      // A aprovação do lote (8.0) marca toda versão pendente. Para ter, na mesma aplicação, uma versão que **espera**, o professor reabre a correção da Bia (9.0): nasce a versão 2, pendente, num lote que substitui o aprovado.
      expect((await corrigir(id, 4, bia, { niveis: [1, 1], devolutiva: 'Devolutiva sintética da reabertura.', reabrir: true })).status).toBe(200)
      return id
    }

    it('a versão aprovada e a em branco sem correção, sem `reabrir`, respondem CONFLITO e nada muda; a pendente da mesma aplicação se edita', async () => {
      const id = await aprovada()
      const antes = await gravadas(id)
      const [refAna, refBia] = [await refDe(id, ana), await refDe(id, bia)]
      const sentinela = `SENTINELA-${randomUUID()}`
      // O que o erro não ecoa: o texto, o id e o nome de quem pediu a correção e dos outros, e o id de cada tentativa da aplicação.
      const tentativas = (await sql<{ id: string }>('select id from tentativa_atividade where atividade_aplicada_id = $1', [id])).map((linha) => linha.id)
      expect(tentativas).toHaveLength(3)
      for (const aluno of [ana, caio]) {
        const recusada = await corrigir(id, 4, aluno, { niveis: aluno === ana ? [0, 0] : null, devolutiva: sentinela })
        expect(erro(recusada), aluno.usuarioId).toEqual(CONFLITO)
        const corpo = JSON.stringify(recusada.corpo)
        for (const proibido of [sentinela, ana.usuarioId, bia.usuarioId, caio.usuarioId, 'Aluna Sintética Ana', 'Aluna Sintética Bia', 'Aluno Sintético Caio', ...tentativas]) expect(corpo, proibido).not.toContain(proibido)
      }
      expect(await gravadas(id)).toEqual(antes)
      // A lista diz qual versão já foi aprovada e qual espera.
      const respostas = (await lista(id, 4)).respostas
      expect(respostas.find(({ ref }) => ref === refAna)?.correcao?.aprovada).toBe(true)
      expect(respostas.find(({ ref }) => ref === refBia)?.correcao?.aprovada).toBe(false)
      // A pendente da Bia, na mesma aplicação, ainda se edita.
      expect((await corrigir(id, 4, bia, { niveis: [3, 1], devolutiva: 'Devolutiva sintética da pendente.' })).status).toBe(200)
      expect((await gravadas(id)).find((linha) => linha.aluno_id === bia.usuarioId && linha.aprovada_em === null)).toMatchObject({ versao: 2, niveis: [3, 1], devolutiva: 'Devolutiva sintética da pendente.' })
      expect((await gravadas(id)).find((linha) => linha.aluno_id === ana.usuarioId)?.aprovada_em).not.toBeNull()
    })

    it('antes de qualquer aprovação, a em branco sem correção aceita a devolutiva', async () => {
      const id = await encerrada([], [caio])
      expect((await corrigir(id, 4, caio, { niveis: null, devolutiva: 'Devolutiva sintética antes de aprovar.' })).status).toBe(200)
    })
  })

  describe('o que não deve sair', () => {
    it('o `GET` e o `PUT`, aceitos e recusados, não escrevem texto nem devolutiva em log nenhum, e o erro registrado não os ecoa', async () => {
      const texto = `SENTINELA-DO-TEXTO-${randomUUID()}`
      const devolutiva = `SENTINELA-DA-DEVOLUTIVA-${randomUUID()}`
      const id = await encerrada([[ana, 4, texto]])
      const refDaAna = await refDe(id, ana)
      // O controle: o mesmo corpo num `PUT` que o erro registra, com a linha `http.erro` na captura e sem os textos nela.
      const controle = await escritoDurante(() => corrigirPor(a.professora, randomUUID(), 4, refDaAna, { niveis: NIVEIS, devolutiva }))
      expect(controle.resposta.status).toBe(404)
      expect(controle.escrito).toContain('"evento":"http.erro"')
      const acoes = [
        () => ler(a.professora, id, 4),
        () => corrigirPor(a.professora, id, 4, refDaAna, { niveis: NIVEIS, devolutiva }),
        () => corrigirPor(a.professora, id, 4, refDaAna, { niveis: [9, 9], devolutiva }),
        () => corrigirPor(a.professora, id, 4, refDaAna, { niveis: NIVEIS, devolutiva: `${devolutiva}${'a'.repeat(1500)}` }),
        () => corrigirPor(a.professora, id, 6, refDaAna, { niveis: NIVEIS, devolutiva }),
      ]
      const feitas: Feita[] = []
      for (const acao of acoes) feitas.push(await escritoDurante(acao))
      const [lida, aceita, nivel, longa, fora] = feitas as [Feita, Feita, Feita, Feita, Feita]
      expect([lida.resposta.status, aceita.resposta.status, erro(nivel.resposta), erro(longa.resposta), erro(fora.resposta)]).toEqual([200, 200, NIVEL_INVALIDO, ENTRADA_INVALIDA, NAO_ENCONTRADO])
      const registradas = feitas.map((feita) => feita.escrito).join('\n')
      for (const proibido of [texto, devolutiva, 'Aluna Sintética Ana', ana.usuarioId]) expect(registradas, proibido).not.toContain(proibido)
      for (const recusada of [nivel, longa, fora]) expect(JSON.stringify(recusada.resposta.corpo)).not.toContain(devolutiva)
      expect([nivel, longa].every((feita) => feita.escrito.includes('"evento":"http.erro"'))).toBe(true)
    })
  })

  describe('o transferido e o volume', () => {
    it('o aluno transferido depois de escrever segue na aplicação da turma de origem: o professor dela o lê, e o da turma nova não alcança', async () => {
      const id = await encerrada([[ana, 4, 'Texto sintético da Ana, antes de sair.']])
      await sql(`update vinculo set estado = 'encerrado', motivo_encerramento = 'realocacao', encerrado_em = now() where escola_id = $1 and usuario_id = $2 and turma_id = $3`, [a.escolaId, ana.usuarioId, a.turma])
      await sql(
        `insert into vinculo (escola_id, ano_letivo_id, usuario_id, turma_id, papel, estado, criado_por, decidido_em) values ($1, $2, $3, $4, 'aluno', 'confirmado', $5, now())`,
        [a.escolaId, a.anoLetivoId, ana.usuarioId, a.outraTurma, a.coordenacao.usuarioId],
      )
      try {
        expect((await lista(id, 4)).respostas).toHaveLength(1)
        expect((await corrigir(id, 4, ana)).status).toBe(200)
        // O professor da turma nova (em Química) tem o mesmo cargo, mas não o da turma da aplicação.
        const inexistente = semRequisicao(await ler(a.colega, randomUUID(), 4))
        expect(semRequisicao(await ler(a.colega, id, 4))).toEqual(inexistente)
        expect(semRequisicao(await corrigirPor(a.colega, id, 4, await refDe(id, ana), { niveis: NIVEIS, devolutiva: null }))).toEqual(semRequisicao(await corrigirPor(a.colega, randomUUID(), 4, await refDe(id, ana), { niveis: NIVEIS, devolutiva: null })))
        expect((await gravadas(id)).map(({ corrigida_por }) => corrigida_por)).toEqual([a.professora.usuarioId])
      } finally {
        await sql(`delete from vinculo where escola_id = $1 and usuario_id = $2 and turma_id = $3`, [a.escolaId, ana.usuarioId, a.outraTurma])
        await sql(`update vinculo set estado = 'confirmado', motivo_encerramento = null, encerrado_em = null where escola_id = $1 and usuario_id = $2 and turma_id = $3`, [a.escolaId, ana.usuarioId, a.turma])
      }
    })

    it('o `EXPLAIN` das três leituras das respostas entra por índice com a escola, na escola nova fora da estatística, e com o ano e a aplicação, na escola que o banco já conhece (regra 80, item 8)', async () => {
      const id = await encerrada([[ana, 4, 'Texto sintético da Ana.']])
      const cliente = await bancada.pool.connect()
      try {
        await cliente.query('begin')
        // O volume das outras escolas, sem montar as FKs: só dentro desta transação, que termina em `rollback`.
        await cliente.query('set local session_replication_role = replica')
        const tentativas = await cliente.query(
          `insert into tentativa_atividade (escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id)
           select e.escola, e.ano, e.aplicacao, gen_random_uuid() from (select gen_random_uuid() as escola, gen_random_uuid() as ano, gen_random_uuid() as aplicacao from generate_series(1, 40)) e, generate_series(1, 500)`,
        )
        const textos = await cliente.query(
          `insert into resposta_discursiva (escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id, numero, texto)
           select e.escola, e.ano, e.aplicacao, gen_random_uuid(), 4 + n % 2, 'Texto sintético de volume' from (select gen_random_uuid() as escola, gen_random_uuid() as ano, gen_random_uuid() as aplicacao from generate_series(1, 40)) e, generate_series(1, 500) n`,
        )
        expect([tentativas.rowCount, textos.rowCount]).toEqual([20_000, 20_000])
        for (const tabela of ['tentativa_atividade', 'resposta_discursiva']) await cliente.query(`analyze ${tabela}`)
        // A escola da A entra depois do `analyze`: para o planejador, ela não tem linha.
        await cliente.query(
          `insert into tentativa_atividade (escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id) select $1, $2, $3, gen_random_uuid() from generate_series(1, 30)`,
          [a.escolaId, a.anoLetivoId, id],
        )
        // Sem leitura sequencial nem bitmap, o planejador escolhe entre índices. O caso prova que o índice que ele usa leva a escola
        // (e, na segunda fase, o ano e a aplicação) na condição. Não prova que ele preferiria o índice com as duas leituras ligadas.
        await cliente.query('set local enable_seqscan = off')
        await cliente.query('set local enable_bitmapscan = off')
        const contexto = { requisicaoId: randomUUID(), escolaId: a.escolaId, usuarioId: a.professora.usuarioId, papel: 'professor', sessaoId: a.professora.sessaoId, anoLetivoId: a.anoLetivoId } satisfies RequestContext
        const repositorio = new CorrecaoDiscursivaRepository(createDatabase(bancada.pool))
        const consultas = runInContext(contexto, () => ({
          tentativas: repositorio.consultaDasTentativas(id).toSQL(),
          textos: repositorio.consultaDosTextos(id, 4).toSQL(),
          nomes: repositorio.consultaDosNomes([ana.usuarioId, bia.usuarioId]).toSQL(),
        }))
        const planoDe = async ({ sql: texto, params }: { sql: string; params: unknown[] }) => {
          const { rows } = await cliente.query<{ 'QUERY PLAN': Array<{ Plan: Record<string, unknown> }> }>(`explain (format json) ${texto}`, params)
          const nos: Array<Record<string, unknown>> = []
          const andar = (no: Record<string, unknown> | undefined): void => {
            if (no === undefined) return
            nos.push(no)
            for (const filho of (no['Plans'] as Array<Record<string, unknown>> | undefined) ?? []) andar(filho)
          }
          andar(rows[0]?.['QUERY PLAN'][0]?.Plan)
          return nos
        }
        // Cada leitura é de uma tabela só (a semente da `ref` sai de uma subconsulta pela chave da aplicação), e todo nó das tabelas entra por índice cuja condição cita as colunas pedidas.
        const conferir = async (colunas: Record<string, string[]>) => {
          const esperado: Array<[keyof typeof consultas, string]> = [['tentativas', 'tentativa_atividade'], ['tentativas', 'atividade_aplicada'], ['textos', 'resposta_discursiva'], ['nomes', 'usuario']]
          for (const [consulta, tabela] of esperado) {
            const nos = await planoDe(consultas[consulta])
            const resumo = nos.map((no) => `${String(no['Node Type'])} ${String(no['Relation Name'] ?? '-')} ${String(no['Index Name'] ?? '-')} ${String(no['Index Cond'] ?? '')}`).join(' > ')
            const daTabela = nos.filter((no) => no['Relation Name'] === tabela)
            expect(daTabela.length, `${consulta}: ${resumo}`).toBeGreaterThan(0)
            for (const no of daTabela) {
              expect(no['Node Type'], resumo).toMatch(/Index/)
              // Palavra inteira: `id` não pode passar só porque a condição cita `escola_id`. `a|b` aceita uma das duas.
              for (const coluna of colunas[tabela] ?? []) expect(String(no['Index Cond']), `${tabela} ${coluna}: ${resumo}`).toMatch(new RegExp(`\\b(?:${coluna})\\b`))
            }
          }
        }
        // A escola nova, fora da estatística: o planejador a vê sem linha, e qual índice que começa na escola ele escolhe é empate; a regra é que todo nó entre por índice com a escola.
        // A aplicação (a semente, uma linha) e o usuário (os nomes, a lista da prova) são leituras de ponto: entram pela chave ou por um índice com a escola, e a escolha entre os dois
        // numa tabela pequena muda de banco para banco. O que fica vermelho é o índice sem condição.
        await conferir({ tentativa_atividade: ['escola_id'], atividade_aplicada: ['escola_id|id'], resposta_discursiva: ['escola_id'], usuario: ['escola_id|id'] })
        // A mesma escola já conhecida do banco (200 aplicações e os textos delas): o plano é o da chave única, com a escola, o ano e a aplicação na condição do índice.
        const aplicacoes = await cliente.query(
          `insert into atividade_aplicada (escola_id, ano_letivo_id, turma_id, artefato_id, avaliativa, estado, aplicada_por, encerrada_em)
           select escola_id, ano_letivo_id, turma_id, artefato_id, false, 'encerrada', aplicada_por, now() from atividade_aplicada cross join generate_series(1, 200) where escola_id = $1 and id = $2 returning id`,
          [a.escolaId, id],
        )
        const outras = aplicacoes.rows.map((linha) => (linha as { id: string }).id)
        await cliente.query('insert into tentativa_atividade (escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id) select $1, $2, aplicacao, gen_random_uuid() from unnest($3::uuid[]) as aplicacao, generate_series(1, 5)', [a.escolaId, a.anoLetivoId, outras])
        await cliente.query(
          `insert into resposta_discursiva (escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id, numero, texto) select $1, $2, aplicacao, gen_random_uuid(), 4, 'Texto sintético de volume' from unnest($3::uuid[]) as aplicacao, generate_series(1, 5)`,
          [a.escolaId, a.anoLetivoId, outras],
        )
        for (const tabela of ['tentativa_atividade', 'resposta_discursiva', 'atividade_aplicada']) await cliente.query(`analyze ${tabela}`)
        await conferir({ tentativa_atividade: ['escola_id', 'ano_letivo_id', 'atividade_aplicada_id'], atividade_aplicada: ['escola_id|id'], resposta_discursiva: ['escola_id', 'ano_letivo_id', 'atividade_aplicada_id'], usuario: ['escola_id|id'] })
      } finally {
        await cliente.query('rollback')
        cliente.release()
      }
    })

    it('45 redações de 5.000 caracteres cabem no corpo do `GET`, abaixo do teto declarado', async () => {
      const alunos = await alunosComSessao(bancada, a, a.turma, Array.from({ length: 45 }, (_, indice) => `Aluno Sintético Volume ${String(indice).padStart(2, '0')}`))
      const id = await aplicarRedacao()
      for (const aluno of alunos) await comecar(aluno, id)
      await sql(
        `insert into resposta_discursiva (escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id, numero, texto, sequencia)
         select $1, $2, $3, aluno_id, 1, repeat('r', 5000), 1 from tentativa_atividade where atividade_aplicada_id = $3`,
        [a.escolaId, a.anoLetivoId, id],
      )
      await encerrarAtividade(rotas, a.professora, id)
      const resposta = await ler(a.professora, id, 1)
      expect(resposta.status).toBe(200)
      const corpo = JSON.stringify(resposta.corpo)
      expect(respostasDiscursivasResponseSchema.parse(resposta.corpo).respostas).toHaveLength(45)
      expect(Buffer.byteLength(corpo)).toBeGreaterThan(45 * 5000)
      expect(Buffer.byteLength(corpo)).toBeLessThan(TETO_DO_CORPO_DA_LISTA)
    })
  })
})
