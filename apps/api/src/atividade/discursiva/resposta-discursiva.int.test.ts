import { createDatabase, METRICS, runInContext, type RequestContext } from '@educa/core'
import { conteudoDeAtividadeSchema, countCaracteres, ErrorCode, provaEmAndamentoResponseSchema, type ConteudoDeAtividade, type Discursiva } from '@educa/shared'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { MedidorDeTeste } from '../../../../../tools/testes/metricas.ts'
import { alunosComSessao, aplicarAtividade, conteudoDeTeste, criarAtividade, janelaAberta, rotasDaAtividade, type RotasDaAtividade } from '../../../test/atividade.fixture.js'
import { montarEscolaComAssistente, type EscolaComAssistente } from '../../../test/escola-assistente.fixture.js'
import { apiDePe, fecharEDevolverOPulso, guardarOPulso, tirarAsQuedas } from '../../../test/pulso-global.fixture.js'
import { SessaoFixtures, type TestSessao } from '../../../test/sessao.fixture.js'
import { subirApi, type RespostaHttp, type TestApi } from '../../../test/test-api.js'
import { TEST_APP_OPTIONS } from '../../../test/test-config.js'
import { esperarNaTrava, WriteBlockTrigger } from '../../../test/write-block-trigger.js'
import { PulsoService, type Tique } from '../pulso/pulso.service.js'
import { RespostaDiscursivaRepository } from './resposta-discursiva.repository.js'

/**
 * O aluno grava o texto da discursiva e da redação, e nada confirmado se perde (discursiva-e-redacao, 5.0; RF8, RF9; Tech Spec §5.3 e §7; regra 80, itens 6 e 7). A API é a de verdade, com o Postgres do compose de teste; o
 * relógio é o do banco, e a tentativa é posta por SQL em instantes que o teste calcula. O pulso da API (`pulso_da_api`) e as quedas dela
 * (`indisponibilidade`) são globais: antes de cada caso que depende do limite o pulso é renovado e as quedas já registradas saem do caminho, e no fim os dois voltam ao que eram. Apagar e devolver sem filtro só é seguro porque os arquivos de integração rodam um por vez
 * (`fileParallelism: false` em `vitest.config.ts`): quem paralelizar a suíte tem de mudar isto antes. Tudo sintético.
 */

const MIN = 60_000
const em = (minutos: number): Date => new Date(Date.now() + minutos * MIN)
const RUBRICA = { criterios: [{ nome: 'Argumentação', niveis: [{ nome: '0', descricao: 'Não argumenta.' }, { nome: '1', descricao: 'Argumenta com um exemplo.' }] }] }
const PRIMEIRA: Discursiva = { formato: 'discursiva', enunciado: 'Enunciado sintético da primeira discursiva', habilidade: null, limiteDeCaracteres: 1500, rubrica: RUBRICA }
const SEGUNDA: Discursiva = { formato: 'discursiva', enunciado: 'Enunciado sintético da segunda discursiva', habilidade: null, limiteDeCaracteres: 800, rubrica: RUBRICA }
const REDACAO: Discursiva = { formato: 'redacao', enunciado: 'Tema sintético da redação', genero: 'Artigo de opinião', habilidade: null, limiteDeCaracteres: 5000, rubrica: RUBRICA }
const TEMPO_ESGOTADO = { status: 503, codigo: ErrorCode.TEMPO_ESGOTADO }
const ENCERRADA = { status: 409, codigo: ErrorCode.ATIVIDADE_ENCERRADA }
const ACIMA_DO_LIMITE = { status: 422, codigo: ErrorCode.TEXTO_ACIMA_DO_LIMITE }
const NAO_ENCONTRADO = { status: 404, codigo: ErrorCode.NAO_ENCONTRADO }

const erro = (resposta: RespostaHttp) => ({ status: resposta.status, codigo: resposta.corpo.erro?.codigo })
const aceita = (resposta: RespostaHttp) => ({ status: resposta.status, corpo: resposta.corpo })
const gravada = (sequencia: number) => ({ status: 200, corpo: { sequencia } })

describe('o aluno grava o texto da discursiva', () => {
  const bancada = new SessaoFixtures()
  const medidor = new MedidorDeTeste()
  const linhasDeLog: string[] = []
  /** `undefined` quando o `beforeAll` falha antes de a API subir: é o `afterAll` que vê isso. */
  let api: TestApi | undefined
  let rotas: RotasDaAtividade
  let a: EscolaComAssistente
  let ana: TestSessao
  let bia: TestSessao
  let devolverOPulso: (() => Promise<void>) | undefined

  const sql = async <Registro extends Record<string, unknown>>(texto: string, valores: unknown[] = []): Promise<Registro[]> => (await bancada.pool.query(texto, valores)).rows as Registro[]
  /** Nenhuma queda registrada nem lacuna aberta: o limite da tentativa fabricada é só o que o teste escreveu. Uma queda que já estava no banco (o compose parado por dias, fechada na subida) devolveria o tempo dentro dela. */
  const semQuedaNemLacuna = async () => {
    await tirarAsQuedas(bancada.pool)
    await sql('update pulso_da_api set ultimo_em = now()')
  }
  /** Uma queda de 10 min registrada antes do caso, como a que o banco de quem parou o compose por dias já traz: dentro de uma tentativa começada há 41 min, ela devolve o tempo (regra 80, item 6). */
  const quedaAntiga = () => sql('insert into indisponibilidade (inicio, fim) values ($1, $2)', [em(-30), em(-20)])
  /** Três objetivas (as questões 1 a 3) e as discursivas 4, de 1.500 caracteres, e 5, de 800. */
  const mista = (): ConteudoDeAtividade => conteudoDeAtividadeSchema.parse({ ...conteudoDeTeste(a.materialId, `Mista sintética ${randomUUID()}`, [0, 1, 2]), discursivas: [PRIMEIRA, SEGUNDA] })
  const aplicar = async (prova: Record<string, unknown> = {}, avaliativa = false, conteudo: ConteudoDeAtividade = mista()): Promise<string> => aplicarAtividade(rotas, a.professora, await criarAtividade(bancada, a, { conteudo }), a.turma, avaliativa, prova)
  const aplicarProva = (): Promise<string> => aplicar({ janela: { abreEm: em(-5).toISOString(), fechaEm: em(120).toISOString() }, duracaoMin: 40 }, true)
  const comecar = async (aluno: TestSessao, id: string): Promise<string> => {
    expect((await rotas.comecar(aluno, id)).status).toBe(200)
    return id
  }
  const textosDe = (id: string, aluno: TestSessao) =>
    sql<{ numero: number; texto: string; sequencia: number; respondida_em: Date }>('select numero, texto, sequencia::int as sequencia, respondida_em from resposta_discursiva where atividade_aplicada_id = $1 and aluno_id = $2 order by numero', [id, aluno.usuarioId])
  const salvosDe = async (id: string, aluno: TestSessao) => (await textosDe(id, aluno)).map(({ numero, texto, sequencia }) => ({ numero, texto, sequencia }))
  const tentativaDe = async (id: string, aluno: TestSessao) => (await sql<{ enviada_em: Date | null }>('select enviada_em from tentativa_atividade where atividade_aplicada_id = $1 and aluno_id = $2', [id, aluno.usuarioId]))[0]
  /** Posiciona a tentativa do aluno: começou `iniciadaMin` minutos atrás e o limite base é `limiteMin` minutos à frente (negativo: já passou). */
  const posicionar = (id: string, aluno: TestSessao, iniciadaMin: number, limiteMin: number) =>
    sql('update tentativa_atividade set iniciada_em = $3, limite_base_em = $4 where atividade_aplicada_id = $1 and aluno_id = $2', [id, aluno.usuarioId, em(iniciadaMin), em(limiteMin)])
  const contexto = (aluno: TestSessao): RequestContext => ({ requisicaoId: randomUUID(), escolaId: a.escolaId, usuarioId: aluno.usuarioId, papel: 'aluno', sessaoId: aluno.sessaoId, anoLetivoId: a.anoLetivoId })

  /**
   * O que acontece primeiro com a segunda operação, com a primeira segurada: ela fica na fila da trava, ou responde sem esperar. Quem tira a trava cai na asserção, e não no prazo da espera.
   */
  const aSegunda = (resposta: Promise<RespostaHttp>, consultaQueEspera: string): Promise<'esperou' | 'respondeu sem esperar'> =>
    Promise.race([
      resposta.then(() => 'respondeu sem esperar' as const),
      esperarNaTrava(bancada.pool, consultaQueEspera).then(
        () => 'esperou' as const,
        () => 'respondeu sem esperar' as const,
      ),
    ])

  beforeAll(async () => {
    // Antes de tudo, para a devolução não apagar o que não leu.
    devolverOPulso = await guardarOPulso(bancada.pool)
    api = await subirApi(medidor.medidor, { ambiente: { LIMITE_REQ_USUARIO_MIN: '2000', LIMITE_REQ_ESCOLA_MIN: '2000' } }, linhasDeLog, TEST_APP_OPTIONS)
    rotas = rotasDaAtividade(api)
    a = await montarEscolaComAssistente(api, bancada)
    ;[ana, bia] = (await alunosComSessao(bancada, a, a.turma, ['Aluna Sintética Ana', 'Aluna Sintética Bia'])) as [TestSessao, TestSessao]
  })

  afterAll(async () => {
    await fecharEDevolverOPulso(api, devolverOPulso)
    await bancada.fechar()
  })

  describe('gravar e reler', () => {
    it('o texto gravado volta em `prova` com a `sequencia`; o mais novo troca o anterior, e é uma linha por questão', async () => {
      const id = await comecar(ana, await aplicar())
      expect(aceita(await rotas.escrever(ana, id, 4, 'Primeiro rascunho sintético', 1))).toEqual(gravada(1))
      // A `sequencia` 0 é um texto salvo como outro qualquer.
      expect(aceita(await rotas.escrever(ana, id, 5, 'Texto sintético da segunda,\ncom duas linhas', 0))).toEqual(gravada(0))
      expect(aceita(await rotas.escrever(ana, id, 4, 'Texto sintético reescrito', 2))).toEqual(gravada(2))
      const salvos = [
        { numero: 4, texto: 'Texto sintético reescrito', sequencia: 2 },
        { numero: 5, texto: 'Texto sintético da segunda,\ncom duas linhas', sequencia: 0 },
      ]
      const prova = provaEmAndamentoResponseSchema.parse((await rotas.prova(ana, id)).corpo)
      expect(prova.discursivas?.map(({ numero, texto, sequencia }) => ({ numero, texto, sequencia }))).toEqual(salvos)
      expect(await salvosDe(id, ana)).toEqual(salvos)
      // Apagar o texto inteiro também é gravar.
      expect(aceita(await rotas.escrever(ana, id, 4, '', 3))).toEqual(gravada(3))
      expect((await salvosDe(id, ana))[0]).toEqual({ numero: 4, texto: '', sequencia: 3 })
    })

    it('a `sequencia` menor ou igual não troca o gravado e devolve a que ficou; o horário só anda quando o texto troca', async () => {
      const id = await comecar(ana, await aplicar())
      await rotas.escrever(ana, id, 4, 'Texto sintético da cinco', 5)
      const [cinco] = await textosDe(id, ana)
      expect(aceita(await rotas.escrever(ana, id, 4, 'Texto sintético atrasado, da três', 3))).toEqual(gravada(5))
      // A mesma `sequencia` com outro texto (duas abas que leram a mesma) também não troca.
      expect(aceita(await rotas.escrever(ana, id, 4, 'Outro texto sintético com a cinco', 5))).toEqual(gravada(5))
      expect(await textosDe(id, ana)).toEqual([cinco])
      await new Promise((pronto) => setTimeout(pronto, 20))
      expect(aceita(await rotas.escrever(ana, id, 4, 'Texto sintético da sete', 7))).toEqual(gravada(7))
      const [sete] = await textosDe(id, ana)
      expect(sete).toMatchObject({ texto: 'Texto sintético da sete', sequencia: 7 })
      expect(sete?.respondida_em.getTime()).toBeGreaterThan(cinco?.respondida_em.getTime() ?? Number.POSITIVE_INFINITY)
      // Cada aluno tem a sua linha: a `sequencia` alta da Ana não segura a escrita da Bia na mesma questão.
      await comecar(bia, id)
      expect(aceita(await rotas.escrever(bia, id, 4, 'Texto sintético da Bia', 1))).toEqual(gravada(1))
      expect(await salvosDe(id, ana)).toEqual([{ numero: 4, texto: 'Texto sintético da sete', sequencia: 7 }])
      expect(await salvosDe(id, bia)).toEqual([{ numero: 4, texto: 'Texto sintético da Bia', sequencia: 1 }])
    })
  })

  describe('o que se recusa, sem gravar', () => {
    it('depois do limite, pelo relógio do banco, é TEMPO_ESGOTADO e vale o texto anterior; a indisponibilidade devolve o tempo', async () => {
      // Semeada para sair em seguida: sem o `tirarAsQuedas` de `semQuedaNemLacuna`, o caso fica vermelho mesmo num banco sem queda nenhuma.
      await quedaAntiga()
      await semQuedaNemLacuna()
      const id = await comecar(ana, await aplicarProva())
      await posicionar(id, ana, -39, 1)
      expect(aceita(await rotas.escrever(ana, id, 4, 'Texto sintético dentro do tempo', 1))).toEqual(gravada(1))
      await posicionar(id, ana, -41, -1)
      const salvos = [{ numero: 4, texto: 'Texto sintético dentro do tempo', sequencia: 1 }]
      expect(erro(await rotas.escrever(ana, id, 4, 'Texto sintético fora do tempo', 2))).toEqual(TEMPO_ESGOTADO)
      expect(erro(await rotas.escrever(ana, id, 5, 'Texto sintético que nunca entrou', 1))).toEqual(TEMPO_ESGOTADO)
      expect(await salvosDe(id, ana)).toEqual(salvos)
      // O relógio da máquina da API uma hora atrasado não muda nada: quem diz a hora é o banco.
      vi.useFakeTimers({ toFake: ['Date'], now: Date.now() - 60 * MIN })
      try {
        expect(erro(await rotas.escrever(ana, id, 4, 'Texto sintético com a máquina atrasada', 3))).toEqual(TEMPO_ESGOTADO)
      } finally {
        vi.useRealTimers()
      }
      expect(await salvosDe(id, ana)).toEqual(salvos)
      try {
        await sql('insert into indisponibilidade (inicio, fim) values ($1, $2)', [em(-6), em(-1)])
        expect(aceita(await rotas.escrever(ana, id, 4, 'Texto sintético no tempo devolvido', 4))).toEqual(gravada(4))
      } finally {
        await tirarAsQuedas(bancada.pool)
      }
    })

    it('depois do envio do aluno é ATIVIDADE_ENCERRADA, e depois do encerramento de uma atividade sem relógio também', async () => {
      const enviada = await comecar(ana, await aplicar())
      await rotas.escrever(ana, enviada, 4, 'Texto sintético antes do envio', 1)
      expect((await rotas.enviar(ana, enviada)).status).toBe(200)
      expect(erro(await rotas.escrever(ana, enviada, 4, 'Texto sintético depois do envio', 2))).toEqual(ENCERRADA)
      expect(erro(await rotas.escrever(ana, enviada, 5, 'Texto sintético depois do envio', 1))).toEqual(ENCERRADA)
      expect(await salvosDe(enviada, ana)).toEqual([{ numero: 4, texto: 'Texto sintético antes do envio', sequencia: 1 }])

      const encerrada = await comecar(ana, await aplicar())
      await rotas.escrever(ana, encerrada, 4, 'Texto sintético antes do encerramento', 1)
      expect((await rotas.encerrar(a.professora, encerrada)).status).toBe(200)
      // Sem relógio, o encerramento não envia a tentativa de ninguém: quem recusa é o estado da aplicação.
      expect((await tentativaDe(encerrada, ana))?.enviada_em).toBeNull()
      expect(erro(await rotas.escrever(ana, encerrada, 4, 'Texto sintético depois do encerramento', 2))).toEqual(ENCERRADA)
      expect(await salvosDe(encerrada, ana)).toEqual([{ numero: 4, texto: 'Texto sintético antes do encerramento', sequencia: 1 }])
    })

    it('antes da janela e sem tentativa começada responde como a objetiva, sem gravar e sem começar a tentativa', async () => {
      await semQuedaNemLacuna()
      const cedo = await aplicar({ janela: { abreEm: em(30).toISOString(), fechaEm: em(90).toISOString() }, duracaoMin: 40 }, true)
      const semComecar = await aplicarProva()
      for (const id of [cedo, semComecar]) {
        const daObjetiva = await rotas.responder(ana, id, 1, 0)
        const doTexto = await rotas.escrever(ana, id, 4, 'Texto sintético cedo demais', 1)
        expect(erro(doTexto)).toEqual(NAO_ENCONTRADO)
        expect(erro(doTexto)).toEqual(erro(daObjetiva))
        expect(await tentativaDe(id, ana)).toBeUndefined()
        expect(await textosDe(id, ana)).toEqual([])
      }
    })

    it('1.501 caracteres na discursiva de 1.500 é TEXTO_ACIMA_DO_LIMITE sem gravar, e 1.500 passa; o limite é o da questão pedida', async () => {
      const id = await comecar(ana, await aplicar())
      expect(aceita(await rotas.escrever(ana, id, 4, 'a'.repeat(1500), 1))).toEqual(gravada(1))
      expect(erro(await rotas.escrever(ana, id, 4, 'b'.repeat(1501), 2))).toEqual(ACIMA_DO_LIMITE)
      expect(await salvosDe(id, ana)).toEqual([{ numero: 4, texto: 'a'.repeat(1500), sequencia: 1 }])
      expect(erro(await rotas.escrever(ana, id, 5, 'c'.repeat(801), 1))).toEqual(ACIMA_DO_LIMITE)
      expect(aceita(await rotas.escrever(ana, id, 5, 'c'.repeat(800), 1))).toEqual(gravada(1))
      expect(aceita(await rotas.escrever(ana, id, 4, 'd'.repeat(801), 3))).toEqual(gravada(3))
    })

    it('a contagem é a de `countCaracteres`, por pontos de código: 1.500 emojis passam e 1.501 não; o acento composto conta dois; a redação leva 5.000 emojis', async () => {
      const id = await comecar(ana, await aplicar())
      const emojis = '😀'.repeat(1500)
      expect([countCaracteres(emojis), emojis.length]).toEqual([1500, 3000])
      expect(aceita(await rotas.escrever(ana, id, 4, emojis, 1))).toEqual(gravada(1))
      expect(erro(await rotas.escrever(ana, id, 4, `${emojis}😀`, 2))).toEqual(ACIMA_DO_LIMITE)
      // O "é" digitado como letra e acento são dois pontos de código, e o texto fica como veio, sem normalizar.
      const decomposto = 'é'.normalize('NFD').repeat(750)
      expect(countCaracteres(decomposto)).toBe(1500)
      expect(aceita(await rotas.escrever(ana, id, 4, decomposto, 3))).toEqual(gravada(3))
      expect(erro(await rotas.escrever(ana, id, 4, `${decomposto}a`, 4))).toEqual(ACIMA_DO_LIMITE)
      expect(await salvosDe(id, ana)).toEqual([{ numero: 4, texto: decomposto, sequencia: 3 }])
      // O maior corpo que a rota aceita: a redação de 5.000 emojis, cerca de 20 KB.
      const redacao = await comecar(ana, await aplicar({}, false, conteudoDeAtividadeSchema.parse({ tipo: 'atividade_objetiva', titulo: `Redação sintética ${randomUUID()}`, questoes: [], discursivas: [REDACAO] })))
      expect(aceita(await rotas.escrever(ana, redacao, 1, '😀'.repeat(5000), 1))).toEqual(gravada(1))
      expect(erro(await rotas.escrever(ana, redacao, 1, '😀'.repeat(5001), 2))).toEqual(ACIMA_DO_LIMITE)
    })

    it('o aluno transferido para outra turma não grava mais, e o colega que segue na turma grava', async () => {
      const [transferido] = (await alunosComSessao(bancada, a, a.turma, ['Aluno Sintético Transferido'])) as [TestSessao]
      const id = await comecar(bia, await comecar(transferido, await aplicar()))
      expect(aceita(await rotas.escrever(transferido, id, 4, 'Texto sintético antes de sair', 1))).toEqual(gravada(1))
      await sql(`update vinculo set estado = 'encerrado', motivo_encerramento = 'desligamento', encerrado_em = now() where escola_id = $1 and usuario_id = $2 and turma_id = $3`, [a.escolaId, transferido.usuarioId, a.turma])
      await sql(`insert into vinculo (escola_id, ano_letivo_id, usuario_id, turma_id, papel, estado, criado_por, decidido_em) values ($1, $2, $3, $4, 'aluno', 'confirmado', $5, now())`, [a.escolaId, a.anoLetivoId, transferido.usuarioId, a.outraTurma, a.coordenacao.usuarioId])
      expect(erro(await rotas.escrever(transferido, id, 4, 'Texto sintético depois de sair', 2))).toEqual(NAO_ENCONTRADO)
      // O confirmado fica na turma de origem.
      expect(await salvosDe(id, transferido)).toEqual([{ numero: 4, texto: 'Texto sintético antes de sair', sequencia: 1 }])
      expect(aceita(await rotas.escrever(bia, id, 4, 'Texto sintético de quem ficou', 1))).toEqual(gravada(1))
    })

    it('a prova no papel responde como a que o aluno não alcança, também depois de encerrada', async () => {
      const noPapel = await aplicar({ modo: 'papel_foto', versoes: 1, janela: janelaAberta() }, true, conteudoDeTeste(a.materialId, `Papel sintético ${randomUUID()}`))
      expect(erro(await rotas.escrever(ana, noPapel, 1, 'Texto sintético no papel', 1))).toEqual(NAO_ENCONTRADO)
      expect((await rotas.encerrar(a.professora, noPapel)).status).toBe(200)
      expect(erro(await rotas.escrever(ana, noPapel, 1, 'Texto sintético no papel', 1))).toEqual(NAO_ENCONTRADO)
    })
  })

  describe('a mista no papel', () => {
    it('o aluno com tentativa (folha lida) escreve a discursiva 4, antes e depois de encerrar: o mesmo `404`, e nada é gravado', async () => {
      const noPapel = await aplicar({ modo: 'papel_foto', versoes: 1, janela: janelaAberta() }, true)
      const marcas = [1, 2, 3].map((posicao) => ({ posicao, marca: 'branco' }))
      expect((await rotas.pedir(a.professora, 'PUT', `/v1/atividades-aplicadas/${noPapel}/papel/alunos/${ana.usuarioId}/respostas`, { marcas })).status).toBe(204)
      expect(await tentativaDe(noPapel, ana)).toBeDefined()

      expect(erro(await rotas.escrever(ana, noPapel, 4, 'Texto sintético no papel', 1))).toEqual(NAO_ENCONTRADO)
      expect((await rotas.encerrar(a.professora, noPapel)).status).toBe(200)
      expect(erro(await rotas.escrever(ana, noPapel, 4, 'Texto sintético no papel', 1))).toEqual(NAO_ENCONTRADO)
      expect(await textosDe(noPapel, ana)).toEqual([])
    })
  })

  describe('as corridas, com a ordem forçada', () => {
    it.each([
      [7, 5],
      [5, 7],
    ])('duas abas: a de `sequencia` %i segura a tentativa, a de %i espera na trava dela, e fica a 7', async (primeira, segunda) => {
      const id = await comecar(ana, await aplicar())
      const parada = new WriteBlockTrigger(bancada.pool, { tabela: 'resposta_discursiva', evento: 'insert', quando: `new.atividade_aplicada_id = '${id}' and new.sequencia = ${String(primeira)}` })
      await parada.armar()
      let daPrimeira: Promise<RespostaHttp> | undefined
      let daSegunda: Promise<RespostaHttp> | undefined
      try {
        daPrimeira = rotas.escrever(ana, id, 4, `Texto sintético da aba ${String(primeira)}`, primeira)
        await parada.esperarParadas(1)
        daSegunda = rotas.escrever(ana, id, 4, `Texto sintético da aba ${String(segunda)}`, segunda)
        await esperarNaTrava(bancada.pool, '%from "tentativa_atividade"%')
        expect(await textosDe(id, ana)).toEqual([])
      } finally {
        await parada.desarmar()
      }
      expect(aceita(await (daPrimeira as Promise<RespostaHttp>))).toEqual(gravada(primeira))
      expect(aceita(await (daSegunda as Promise<RespostaHttp>))).toEqual(gravada(7))
      expect(await salvosDe(id, ana)).toEqual([{ numero: 4, texto: 'Texto sintético da aba 7', sequencia: 7 }])
    })

    it('texto × envio: com o envio segurado, a gravação espera a trava da tentativa e é ATIVIDADE_ENCERRADA, sem gravar', async () => {
      const id = await comecar(ana, await aplicar())
      const parada = new WriteBlockTrigger(bancada.pool, { tabela: 'tentativa_atividade', evento: 'update', quando: `new.atividade_aplicada_id = '${id}'` })
      await parada.armar()
      let envio: Promise<RespostaHttp> | undefined
      let texto: Promise<RespostaHttp> | undefined
      try {
        envio = rotas.enviar(ana, id)
        await parada.esperarParadas(1)
        texto = rotas.escrever(ana, id, 4, 'Texto sintético com o envio em curso', 1)
        expect(await aSegunda(texto, '%from "tentativa_atividade"%')).toBe('esperou')
      } finally {
        await parada.desarmar()
      }
      expect((await (envio as Promise<RespostaHttp>)).status).toBe(200)
      expect(erro(await (texto as Promise<RespostaHttp>))).toEqual(ENCERRADA)
      expect(await textosDe(id, ana)).toEqual([])
    })

    it('texto × encerramento: com o encerramento segurado, a gravação espera a trava da aplicação e é ATIVIDADE_ENCERRADA, sem gravar', async () => {
      const id = await comecar(ana, await aplicar())
      const parada = new WriteBlockTrigger(bancada.pool, { tabela: 'atividade_aplicada', evento: 'update', quando: `new.id = '${id}'` })
      await parada.armar()
      let encerramento: Promise<RespostaHttp> | undefined
      let texto: Promise<RespostaHttp> | undefined
      try {
        encerramento = rotas.encerrar(a.professora, id)
        await parada.esperarParadas(1)
        texto = rotas.escrever(ana, id, 4, 'Texto sintético com o encerramento em curso', 1)
        // O `pg_stat_activity` guarda só o começo do texto: a espera se acha pelas primeiras colunas da consulta desta rota.
        expect(await aSegunda(texto, '%"atividade_aplicada"."modo", case when%')).toBe('esperou')
      } finally {
        await parada.desarmar()
      }
      expect((await (encerramento as Promise<RespostaHttp>)).status).toBe(200)
      expect(erro(await (texto as Promise<RespostaHttp>))).toEqual(ENCERRADA)
      expect(await textosDe(id, ana)).toEqual([])
    })

    it('encerramento × texto: com a gravação segurada, o encerramento espera, e o texto entra antes de a atividade encerrar', async () => {
      const id = await comecar(ana, await aplicar())
      const parada = new WriteBlockTrigger(bancada.pool, { tabela: 'resposta_discursiva', evento: 'insert', quando: `new.atividade_aplicada_id = '${id}'` })
      await parada.armar()
      let texto: Promise<RespostaHttp> | undefined
      let encerramento: Promise<RespostaHttp> | undefined
      try {
        texto = rotas.escrever(ana, id, 4, 'Texto sintético que chegou antes', 1)
        await parada.esperarParadas(1)
        encerramento = rotas.encerrar(a.professora, id)
        expect(await aSegunda(encerramento, '%"atividade_aplicada"."turma_id", "atividade_aplicada"."estado", "artefato"."disciplina_id"%')).toBe('esperou')
      } finally {
        await parada.desarmar()
      }
      expect(aceita(await (texto as Promise<RespostaHttp>))).toEqual(gravada(1))
      expect((await (encerramento as Promise<RespostaHttp>)).status).toBe(200)
      expect(await salvosDe(id, ana)).toEqual([{ numero: 4, texto: 'Texto sintético que chegou antes', sequencia: 1 }])
    })
  })

  describe('o texto não vai a log nem volta no erro', () => {
    /** Tudo o que a API escreve durante `acao`: as linhas do logger dela e o que for direto ao console. */
    async function escritoDurante(acao: () => Promise<RespostaHttp>): Promise<{ resposta: RespostaHttp; escrito: string }> {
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

    it('a gravação aceita, a repetida e a atrasada não escrevem o texto em log nenhum', async () => {
      const sentinela = `Sentinela sintética do texto ${randomUUID()}`
      const id = await comecar(ana, await aplicar())
      // A gravação aceita não escreve linha de log nenhuma, e a ausência do texto só prova alguma coisa com o logger vivo na captura: o controle é o mesmo texto num `PUT` que o erro registra (a atividade que não existe), com a linha `http.erro` na captura e sem o texto nela.
      const controle = await escritoDurante(() => rotas.escrever(ana, randomUUID(), 4, sentinela, 1))
      expect(controle.resposta.status).toBe(404)
      expect(controle.escrito).toContain('"evento":"http.erro"')
      expect(controle.escrito).not.toContain(sentinela)
      for (const sequencia of [2, 2, 1]) {
        const { resposta, escrito } = await escritoDurante(() => rotas.escrever(ana, id, 4, sentinela, sequencia))
        expect(aceita(resposta)).toEqual(gravada(2))
        expect(escrito).not.toContain(sentinela)
      }
    })

    it('nenhuma auditoria da escola leva o texto do aluno, nem depois do envio e do encerramento', async () => {
      const sentinela = `Sentinela sintética da auditoria ${randomUUID()}`
      const id = await comecar(ana, await aplicar())
      expect(aceita(await rotas.escrever(ana, id, 4, sentinela, 1))).toEqual(gravada(1))
      expect((await rotas.enviar(ana, id)).status).toBe(200)
      expect((await rotas.encerrar(a.professora, id)).status).toBe(200)
      const auditorias = await sql<{ entidade_id: string; acao: string; linha: string }>('select entidade_id, acao, row_to_json(auditoria)::text as linha from auditoria where escola_id = $1', [a.escolaId])
      // A ausência só prova alguma coisa com a auditoria desta aplicação gravada.
      expect(auditorias.filter((registro) => registro.entidade_id === id).map((registro) => registro.acao)).toContain('atividade.aplicada')
      expect(auditorias.filter((registro) => registro.linha.includes(sentinela))).toEqual([])
    })

    it('as três recusas registram o erro sem o texto, e o corpo do erro não o ecoa', async () => {
      // Semeada para sair em seguida: sem o `tirarAsQuedas` de `semQuedaNemLacuna`, o caso fica vermelho mesmo num banco sem queda nenhuma.
      await quedaAntiga()
      await semQuedaNemLacuna()
      const sentinela = `Sentinela sintética recusada ${randomUUID()}`
      const vencida = await comecar(ana, await aplicarProva())
      await posicionar(vencida, ana, -41, -1)
      const enviada = await comecar(ana, await aplicar())
      expect((await rotas.enviar(ana, enviada)).status).toBe(200)
      const aberta = await comecar(ana, await aplicar())
      for (const [id, texto, codigo] of [
        [vencida, sentinela, ErrorCode.TEMPO_ESGOTADO],
        [enviada, sentinela, ErrorCode.ATIVIDADE_ENCERRADA],
        [aberta, `${sentinela} ${'a'.repeat(1500)}`, ErrorCode.TEXTO_ACIMA_DO_LIMITE],
      ] as const) {
        const { resposta, escrito } = await escritoDurante(() => rotas.escrever(ana, id, 4, texto, 1))
        expect(resposta.corpo.erro?.codigo).toBe(codigo)
        expect(JSON.stringify(resposta.corpo)).not.toContain(sentinela)
        // A ausência do texto só prova alguma coisa com o erro registrado.
        expect(escrito).toContain('"evento":"http.erro"')
        expect(escrito).toContain(codigo)
        expect(escrito).not.toContain(sentinela)
      }
    })
  })

  describe('o começo da prova', () => {
    it('quem cria a tentativa não vai buscar texto salvo, e quem volta a ela vai', async () => {
      const id = await aplicar()
      const apoio = await bancada.pool.connect()
      let volta: Promise<RespostaHttp> | undefined
      try {
        await apoio.query('begin')
        // Com a tabela dos textos travada, só responde quem não a lê.
        await apoio.query('lock table resposta_discursiva in access exclusive mode')
        const primeira = rotas.comecar(bia, id)
        primeira.catch(() => undefined)
        expect(await aSegunda(primeira, '%from "resposta_discursiva"%')).toBe('respondeu sem esperar')
        expect((await primeira).status).toBe(200)
        volta = rotas.comecar(bia, id)
        volta.catch(() => undefined)
        expect(await aSegunda(volta, '%from "resposta_discursiva"%')).toBe('esperou')
      } finally {
        await apoio.query('rollback')
        apoio.release()
      }
      expect((await (volta as Promise<RespostaHttp>)).status).toBe(200)
    })

    it('na corrida de dois começos, o que perde a criação da tentativa lê os textos', async () => {
      const id = await aplicar()
      const parada = new WriteBlockTrigger(bancada.pool, { tabela: 'tentativa_atividade', evento: 'insert', quando: `new.atividade_aplicada_id = '${id}'` })
      await parada.armar()
      let segundo: Promise<RespostaHttp> | undefined
      try {
        const primeiro = rotas.comecar(bia, id)
        primeiro.catch(() => undefined)
        await parada.esperarParadas(1)
        segundo = rotas.comecar(bia, id)
        segundo.catch(() => undefined)
        // Os dois no `insert`: o primeiro parado no gatilho, o segundo esperando a linha dele na chave única.
        await esperarNaTrava(bancada.pool, '%insert into "tentativa_atividade"%', 2)
        const apoio = await bancada.pool.connect()
        try {
          await apoio.query('begin')
          await apoio.query('lock table resposta_discursiva in access exclusive mode')
          await parada.soltar()
          expect((await primeiro).status).toBe(200)
          expect(await aSegunda(segundo, '%from "resposta_discursiva"%')).toBe('esperou')
        } finally {
          await apoio.query('rollback')
          apoio.release()
        }
      } finally {
        await parada.desarmar()
      }
      expect((await (segundo as Promise<RespostaHttp>)).status).toBe(200)
    })
  })

  describe('a métrica que o alerta lê', () => {
    it('a duração do `PUT` sai em `http.server.request.duration` com a rota do texto e o método, que são o que o alerta `prova-put-p95` seleciona', async () => {
      const id = await comecar(ana, await aplicar())
      const medidasDoTexto = async (): Promise<number> => {
        const doTexto = (await medidor.pontos(METRICS.duracaoHttp)).filter(({ atributos }) => atributos['http.route'] === '/v1/atividades-aplicadas/:id/discursivas/:numero' && atributos['http.request.method'] === 'PUT' && atributos['http.response.status_code'] === 200)
        return doTexto.reduce((soma, { valor }) => soma + (typeof valor === 'number' ? valor : valor.contagem), 0)
      }
      const antes = await medidasDoTexto()
      expect(aceita(await rotas.escrever(ana, id, 4, 'Texto sintético medido', 1))).toEqual(gravada(1))
      expect(aceita(await rotas.escrever(ana, id, 5, 'Outro texto sintético medido', 1))).toEqual(gravada(1))
      // A medida é gravada no `close` da resposta, que pode vir logo depois de o cliente a ler.
      await vi.waitFor(async () => expect(await medidasDoTexto()).toBe(antes + 2))
    })
  })

  describe('o volume', () => {
    it('o `EXPLAIN` da leitura da `sequencia` gravada entra pela chave única da resposta, com a escola, o ano, a aplicação, o aluno e o número', async () => {
      const id = await comecar(ana, await aplicar())
      const cliente = await bancada.pool.connect()
      try {
        await cliente.query('begin')
        await cliente.query('set local enable_seqscan = off')
        await cliente.query('set local enable_bitmapscan = off')
        // 200 aplicações encerradas da mesma turma, com o texto da Ana nas duas discursivas de cada uma: só com o volume o índice por aluno perde para a chave única.
        const aplicacoes = await cliente.query(
          `insert into atividade_aplicada (escola_id, ano_letivo_id, turma_id, artefato_id, avaliativa, estado, aplicada_por, encerrada_em)
           select escola_id, ano_letivo_id, turma_id, artefato_id, false, 'encerrada', aplicada_por, now() from atividade_aplicada cross join generate_series(1, 200) where escola_id = $1 and id = $2 returning id`,
          [a.escolaId, id],
        )
        const outras = aplicacoes.rows.map((linha) => (linha as { id: string }).id)
        await cliente.query('insert into tentativa_atividade (escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id) select $1, $2, unnest($3::uuid[]), $4', [a.escolaId, a.anoLetivoId, outras, ana.usuarioId])
        const textos = await cliente.query(
          `insert into resposta_discursiva (escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id, numero, texto) select $1, $2, aplicacao, $4, numero, 'Texto sintético de volume' from unnest($3::uuid[]) as aplicacao, generate_series(4, 5) as numero`,
          [a.escolaId, a.anoLetivoId, outras, ana.usuarioId],
        )
        expect([aplicacoes.rowCount, textos.rowCount]).toEqual([200, 400])
        await cliente.query('analyze resposta_discursiva')
        const { sql: texto, params } = runInContext(contexto(ana), () => new RespostaDiscursivaRepository(createDatabase(bancada.pool)).consultaDaSequenciaGravada(outras[0] ?? '', 4)).toSQL()
        const { rows } = await cliente.query<{ 'QUERY PLAN': Array<{ Plan: Record<string, unknown> }> }>(`explain (format json) ${texto}`, params as unknown[])
        const plano = rows[0]?.['QUERY PLAN'][0]?.Plan
        const resumo = JSON.stringify(plano)
        expect(plano?.['Index Name'], resumo).toBe('resposta_discursiva_uma_por_numero')
        for (const coluna of ['escola_id', 'ano_letivo_id', 'atividade_aplicada_id', 'aluno_id', 'numero']) expect(String(plano?.['Index Cond']), resumo).toContain(coluna)
      } finally {
        await cliente.query('rollback')
        cliente.release()
      }
    })
  })
})

/**
 * O pulso parado (avaliacao-e-correcao, Tech Spec §5.7): a gravação do texto é rota de prova, e a instância que não pulsa há mais de 30 s a recusa com 503 antes de ler e de gravar. O relógio da recusa e o tique são
 * injetados, e a API é uma só deste bloco.
 */
describe('o texto da discursiva com o pulso parado', () => {
  const bancada = new SessaoFixtures()
  const medidor = new MedidorDeTeste()
  /** `undefined` quando o `beforeAll` falha antes de a API subir: é o `afterAll` que vê isso. */
  let api: TestApi | undefined
  let rotas: RotasDaAtividade
  let escola: EscolaComAssistente
  let aluno: TestSessao
  let deslocamentoMs = 0
  const instanteBase = Date.now()
  const relogio = { agora: () => new Date(instanteBase + deslocamentoMs) }
  let acaoDoTique: (() => Promise<void>) | undefined
  const tique: Tique = (acao) => {
    acaoDoTique = acao
    return () => {
      acaoDoTique = undefined
    }
  }
  let devolverOPulso: (() => Promise<void>) | undefined
  const sql = async <Registro extends Record<string, unknown>>(texto: string, valores: unknown[] = []): Promise<Registro[]> => (await bancada.pool.query(texto, valores)).rows as Registro[]

  beforeAll(async () => {
    devolverOPulso = await guardarOPulso(bancada.pool)
    api = await subirApi(medidor.medidor, {}, undefined, { ...TEST_APP_OPTIONS, relogioDoPulso: relogio, tiqueDoPulso: tique })
    rotas = rotasDaAtividade(api)
    escola = await montarEscolaComAssistente(api, bancada)
    ;[aluno] = (await alunosComSessao(bancada, escola, escola.turma, ['Aluno Sintético Parado'])) as [TestSessao]
  })

  afterAll(async () => {
    // O pulso que o teste dispara grava a lacuna desde o pulso velho do banco: nada disso fica para o próximo arquivo.
    await fecharEDevolverOPulso(api, devolverOPulso)
    await bancada.fechar()
  })

  it('a 29 s o texto é aceito; a 31 s é 503, antes de gravar e igual para um id que não existe; o tique volta e ele é aceito de novo', async () => {
    const conteudo = conteudoDeAtividadeSchema.parse({ tipo: 'atividade_objetiva', titulo: `Redação sintética ${randomUUID()}`, questoes: [], discursivas: [REDACAO] })
    const id = await aplicarAtividade(rotas, escola.professora, await criarAtividade(bancada, escola, { conteudo }), escola.turma, true, { janela: { abreEm: em(-5).toISOString(), fechaEm: em(60).toISOString() }, duracaoMin: 40 })
    expect((await rotas.comecar(aluno, id)).status).toBe(200)
    // O pulso do banco está fresco: o primeiro pulso da instância não grava lacuna.
    await sql('update pulso_da_api set ultimo_em = now()')
    await apiDePe(api).app.get(PulsoService).start()
    expect(acaoDoTique, 'o tique foi registrado').toBeDefined()
    const sequencias = async () => (await sql<{ sequencia: number }>('select sequencia::int as sequencia from resposta_discursiva where atividade_aplicada_id = $1', [id])).map(({ sequencia }) => sequencia)

    deslocamentoMs = 29_000
    expect(aceita(await rotas.escrever(aluno, id, 1, 'Texto sintético com o pulso fresco', 1))).toEqual(gravada(1))

    deslocamentoMs = 31_000
    for (const alvo of [id, randomUUID()]) {
      expect(erro(await rotas.escrever(aluno, alvo, 1, 'Texto sintético com o pulso parado', 2))).toEqual({ status: 503, codigo: ErrorCode.INDISPONIVEL_TENTE_DE_NOVO })
    }
    expect(await sequencias()).toEqual([1])

    await acaoDoTique?.()
    expect(aceita(await rotas.escrever(aluno, id, 1, 'Texto sintético com o pulso de volta', 3))).toEqual(gravada(3))
  })
})
