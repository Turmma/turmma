import type { Database } from '@educa/core'
import { atencaoDaTurmaResponseSchema, descricaoParaOModelo, type ConteudoDeAtividade, type MotivoDeAtencao } from '@educa/shared'
import { drizzle } from 'drizzle-orm/node-postgres'
import type { PoolClient } from 'pg'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { MedidorDeTeste } from '../../../../../tools/testes/metricas.ts'
import { alunosComSessao, aplicarAtividade, aprovarOLote, conteudoDeTeste, criarAtividade, criarVersaoAdaptada, encerrarAtividade, GABARITO_DE_TESTE, HABILIDADE_DAS_DUAS_ULTIMAS, HABILIDADE_DAS_TRES_PRIMEIRAS, responderProva, rotasDaAtividade, type RotasDaAtividade } from '../../../test/atividade.fixture.js'
import { comoPessoa, montarEscolaComAssistente, vincularProfessor, type EscolaComAssistente } from '../../../test/escola-assistente.fixture.js'
import { SessaoFixtures, type TestSessao } from '../../../test/sessao.fixture.js'
import { subirApi, type TestApi } from '../../../test/test-api.js'
import { semearVolumeDoPlano, tirarAsOutrasEscolas } from '../../../test/volume-do-plano.fixture.js'
import { esperarNaTrava } from '../../../test/write-block-trigger.js'
import { DesempenhoService } from '../desempenho/desempenho.service.js'
import { AtencaoRepository } from './atencao.repository.js'
import { AtencaoService } from './atencao.service.js'
import { EvolucaoService } from './evolucao.service.js'
import { FichaService } from './ficha.service.js'

/**
 * `GET /v1/turmas/:id/atencao` (atencao-na-turma, 3.0; RF1, RF5; D88): quem precisa de atenção na turma, com os motivos. Cada caso monta a **própria turma**, com a professora do arquivo em Química: o que um caso aplica não entra na lista do outro. As
 * asserções comparam o corpo inteiro (quem, em que ordem e com que motivos). O isolamento está em `atencao-isolamento.int.test.ts`.
 */
describe('a atenção na turma', () => {
  const bancada = new SessaoFixtures()
  const medidor = new MedidorDeTeste()
  let api: TestApi
  let rotas: RotasDaAtividade
  let a: EscolaComAssistente

  /** Todas as erradas de `GABARITO_DE_TESTE`: 0 de 3 numa habilidade e 0 de 2 na outra. */
  const TUDO_ERRADO = [1, 2, 3, 0, 1] as const
  const MIN = 60_000

  const sql = async <Registro extends Record<string, unknown>>(texto: string, valores: unknown[] = []): Promise<Registro[]> => (await bancada.pool.query(texto, valores)).rows as Registro[]
  const em = (minutos: number): Date => new Date(Date.now() + minutos * MIN)
  const janelaEm = (abreMin: number, fechaMin: number) => ({ abreEm: em(abreMin).toISOString(), fechaEm: em(fechaMin).toISOString() })
  /** O pulso de agora: o banco de teste não tem a API pulsando. */
  const pulsar = () => sql('update pulso_da_api set ultimo_em = now()')

  beforeAll(async () => {
    api = await subirApi(medidor.medidor, { ambiente: { LIMITE_REQ_USUARIO_MIN: '2000', LIMITE_REQ_ESCOLA_MIN: '4000' } })
    rotas = rotasDaAtividade(api)
    a = await montarEscolaComAssistente(api, bancada)
  })

  afterAll(async () => {
    await api.app.close()
    await bancada.fechar()
  })

  interface Turma {
    readonly id: string
    readonly alunos: TestSessao[]
  }

  /** Uma turma nova da escola, com a professora em Química e os alunos dos nomes dados, já na turma. */
  async function novaTurma(nomes: readonly string[]): Promise<Turma> {
    const [criada] = await sql<{ id: string }>('insert into turma (escola_id, ano_letivo_id, serie_id, nome) values ($1, $2, $3, $4) returning id', [a.escolaId, a.anoLetivoId, a.serieId, `Turma sintética ${randomUUID().slice(0, 8)}`])
    if (criada === undefined) throw new Error('turma de teste não criada')
    await vincularProfessor(bancada, a, a.professora.usuarioId, criada.id, a.quimica)
    return { id: criada.id, alunos: nomes.length === 0 ? [] : await alunosComSessao(bancada, a, criada.id, nomes) }
  }

  interface Aplicacao {
    readonly id: string
    readonly artefatoId: string
    readonly titulo: string
  }

  interface AplicacaoOptions {
    readonly conteudo?: ConteudoDeAtividade
    readonly disciplinaId?: string
    readonly professor?: TestSessao
    readonly avaliativa?: boolean
    readonly prova?: Record<string, unknown>
  }

  /** Uma atividade nova, de título próprio, aplicada à turma pela rota (por padrão pela professora, em Química e não avaliativa). */
  async function aplicar(turma: Turma, opcoes: AplicacaoOptions = {}): Promise<Aplicacao> {
    const conteudo = opcoes.conteudo ?? conteudoDeTeste(a.materialId, `Lista sintética ${randomUUID().slice(0, 8)}`)
    const artefatoId = await criarAtividade(bancada, a, { turmaId: turma.id, conteudo, ...(opcoes.disciplinaId === undefined ? {} : { disciplinaId: opcoes.disciplinaId }) })
    const id = await aplicarAtividade(rotas, opcoes.professor ?? a.professora, artefatoId, turma.id, opcoes.avaliativa ?? false, opcoes.prova ?? {})
    return { id, artefatoId, titulo: conteudo.titulo }
  }

  const encerrar = (aplicacao: Aplicacao, professor: TestSessao = a.professora) => encerrarAtividade(rotas, professor, aplicacao.id)

  /** Aplica, cada aluno da lista responde e envia, e a atividade é encerrada. */
  async function aplicadaEEncerrada(turma: Turma, respostas: readonly (readonly [TestSessao, readonly number[]])[] = [], opcoes: AplicacaoOptions = {}): Promise<Aplicacao> {
    const aplicacao = await aplicar(turma, opcoes)
    for (const [aluno, marcadas] of respostas) await responderProva(rotas, aluno, aplicacao.id, marcadas)
    await encerrar(aplicacao, opcoes.professor)
    return aplicacao
  }

  /** O corpo de `/atencao` como a rota o devolve, conferido com o contrato. */
  async function atencao(turma: Turma, sessao: TestSessao = a.professora): Promise<unknown> {
    const resposta = await rotas.pedir(sessao, 'GET', `/v1/turmas/${turma.id}/atencao`)
    expect({ status: resposta.status, codigo: resposta.corpo.erro?.codigo }).toEqual({ status: 200, codigo: undefined })
    atencaoDaTurmaResponseSchema.parse(resposta.corpo)
    return resposta.corpo
  }

  const nomeDe = async (aluno: TestSessao): Promise<string> => (await sql<{ nome: string }>('select nome from usuario where id = $1', [aluno.usuarioId]))[0]?.nome ?? ''
  const emAtencao = async (aluno: TestSessao, motivos: readonly MotivoDeAtencao[]) => ({ alunoId: aluno.usuarioId, nome: await nomeDe(aluno), motivos })
  const lista = (...alunos: readonly unknown[]) => ({ alunos, truncada: false })
  const encerramentoDe = async (id: string): Promise<string> => (await sql<{ encerrada_em: Date }>('select encerrada_em from atividade_aplicada where id = $1', [id]))[0]?.encerrada_em.toISOString() ?? ''
  const naoEnviou = async (aplicacao: Aplicacao): Promise<MotivoDeAtencao> => ({ tipo: 'nao_enviou', atividadeId: aplicacao.artefatoId, titulo: aplicacao.titulo, encerradaEm: await encerramentoDe(aplicacao.id) })
  const abaixo = (habilidade: { codigo: string; descricao: string }, acertos: number, total: number, atividades: number): MotivoDeAtencao => ({ tipo: 'abaixo_da_metade', habilidade, acertos, total, atividades })
  const enviadaEmDe = async (aplicacao: Aplicacao, aluno: TestSessao) => (await sql<{ enviada_em: Date | null }>('select enviada_em from tentativa_atividade where atividade_aplicada_id = $1 and aluno_id = $2', [aplicacao.id, aluno.usuarioId]))[0]

  /** As consultas que o service manda ao banco ao ler a turma, como a professora. */
  async function consultasDaLeitura(turma: Turma): Promise<string[]> {
    const consultas: string[] = []
    const banco = drizzle({ client: bancada.pool, casing: 'snake_case', logger: { logQuery: (consulta) => consultas.push(consulta) } }) as unknown as Database
    await comoPessoa(a, a.professora, 'professor', () => new AtencaoService(banco).read(turma.id))
    return consultas
  }

  describe('o acerto abaixo da metade', () => {
    it('dois lotes aprovados em EF07MA01 com 1 de 4: o motivo traz 1, 4 e 2 atividades, com a descrição oficial, e o colega com 3 de 4 fica fora', async () => {
      const turma = await novaTurma(['Aluna Sintética Abaixo', 'Aluno Sintético Acima'])
      const [abaixoDela, acima] = turma.alunos as [TestSessao, TestSessao]
      const conteudo = (titulo: string): ConteudoDeAtividade => {
        const base = conteudoDeTeste(a.materialId, titulo, [0, 1])
        return { ...base, questoes: base.questoes.map((questao) => ({ ...questao, habilidade: { codigo: 'EF07MA01', descricao: 'Paráfrase gravada no artefato' } })) }
      }
      const primeira = await aplicadaEEncerrada(turma, [[abaixoDela, [0, 0]], [acima, [0, 1]]], { conteudo: conteudo('Divisores: primeira lista sintética') })
      const segunda = await aplicadaEEncerrada(turma, [[abaixoDela, [1, 0]], [acima, [0, 0]]], { conteudo: conteudo('Divisores: segunda lista sintética') })
      await aprovarOLote(rotas, a.professora, primeira.id)
      await aprovarOLote(rotas, a.professora, segunda.id)
      const [oficial] = await sql<{ descricao: string }>(`select descricao from habilidade_bncc where codigo = 'EF07MA01'`)

      expect(await atencao(turma)).toEqual(lista(await emAtencao(abaixoDela, [abaixo({ codigo: 'EF07MA01', descricao: descricaoParaOModelo(oficial?.descricao ?? '') }, 1, 4, 2)])))
    })

    it('um lote aprovado e outro pendente: só o aprovado conta, e quem teria 0 de 4 com o pendente não tem o motivo', async () => {
      const turma = await novaTurma(['Aluna Sintética Pendente', 'Aluno Sintético Ausente'])
      const [pendente, ausente] = turma.alunos as [TestSessao, TestSessao]
      const aprovada = await aplicadaEEncerrada(turma, [[pendente, TUDO_ERRADO]])
      const esperando = await aplicadaEEncerrada(turma, [[pendente, TUDO_ERRADO]])
      await aprovarOLote(rotas, a.professora, aprovada.id)

      expect(await atencao(turma)).toEqual(lista(await emAtencao(ausente, [await naoEnviou(aprovada), await naoEnviou(esperando)])))
    })

    it('o gabarito corrigido: com o recorrigido pendente vale o lote aprovado anterior, e aprovado o novo vale o novo, uma vez', async () => {
      const turma = await novaTurma(['Aluna Sintética Recorrigida'])
      const [aluna] = turma.alunos as [TestSessao]
      const conteudo = () => conteudoDeTeste(a.materialId, `Lista de duas questões ${randomUUID().slice(0, 8)}`, [0, 1])
      const primeira = await aplicadaEEncerrada(turma, [[aluna, [0, 0]]], { conteudo: conteudo() })
      const segunda = await aplicadaEEncerrada(turma, [[aluna, [1, 0]]], { conteudo: conteudo() })
      await aprovarOLote(rotas, a.professora, primeira.id)
      await aprovarOLote(rotas, a.professora, segunda.id)
      const antes = lista(await emAtencao(aluna, [abaixo(HABILIDADE_DAS_TRES_PRIMEIRAS, 1, 4, 2)]))
      expect(await atencao(turma)).toEqual(antes)

      const corrigido = await rotas.pedir(a.professora, 'POST', `/v1/atividades-aplicadas/${primeira.id}/gabarito`, { questao: 1, alternativa: 1 })
      expect(corrigido.status).toBe(200)
      expect(await sql(`select estado from entrega where atividade_aplicada_id = $1 order by id`, [primeira.id])).toEqual([{ estado: 'aprovada' }, { estado: 'pendente' }])
      expect(await atencao(turma)).toEqual(antes)

      await aprovarOLote(rotas, a.professora, primeira.id)
      expect(await atencao(turma)).toEqual(lista(await emAtencao(aluna, [abaixo(HABILIDADE_DAS_TRES_PRIMEIRAS, 0, 4, 2)])))
    })

    it('os motivos saem na ordem: as habilidades pelo código, depois as atividades não enviadas na ordem em que foram aplicadas', async () => {
      const turma = await novaTurma(['Aluno Sintético Ordem'])
      const [aluno] = turma.alunos as [TestSessao]
      const respondidas = [await aplicadaEEncerrada(turma, [[aluno, TUDO_ERRADO]]), await aplicadaEEncerrada(turma, [[aluno, TUDO_ERRADO]])]
      for (const aplicacao of respondidas) await aprovarOLote(rotas, a.professora, aplicacao.id)
      const aplicadaAntes = await aplicar(turma)
      const aplicadaDepois = await aplicar(turma)
      // Encerradas na ordem contrária à da aplicação: quem ordena é a aplicação.
      await encerrar(aplicadaDepois)
      await encerrar(aplicadaAntes)

      expect(await atencao(turma)).toEqual(lista(await emAtencao(aluno, [abaixo(HABILIDADE_DAS_TRES_PRIMEIRAS, 0, 6, 2), abaixo(HABILIDADE_DAS_DUAS_ULTIMAS, 0, 4, 2), await naoEnviou(aplicadaAntes), await naoEnviou(aplicadaDepois)])))
    })
  })

  describe('a atividade não enviada', () => {
    it('encerrada sem tentativa: nao_enviou com o título e o encerramento; quem enviou fica fora, e a aberta e a de outra turma não contam', async () => {
      const turma = await novaTurma(['Aluna Sintética Enviou', 'Aluno Sintético Faltou'])
      const [enviou, faltou] = turma.alunos as [TestSessao, TestSessao]
      const encerrada = await aplicadaEEncerrada(turma, [[enviou, GABARITO_DE_TESTE]])
      await aplicar(turma)
      await aplicadaEEncerrada(await novaTurma([]))

      expect(await atencao(turma)).toEqual(lista(await emAtencao(faltou, [await naoEnviou(encerrada)])))
    })

    it('encerrada pela professora com o aluno no tempo, sem envio: é entrega, com o lote pendente e com ele aprovado', async () => {
      const turma = await novaTurma(['Aluna Sintética No Tempo', 'Aluno Sintético Faltou'])
      const [noTempo, faltou] = turma.alunos as [TestSessao, TestSessao]
      const aplicacao = await aplicar(turma)
      await responderProva(rotas, noTempo, aplicacao.id, GABARITO_DE_TESTE, false)
      expect(await encerrar(aplicacao)).not.toBeNull()
      expect(await enviadaEmDe(aplicacao, noTempo)).toEqual({ enviada_em: null })
      const esperado = lista(await emAtencao(faltou, [await naoEnviou(aplicacao)]))
      expect(await atencao(turma)).toEqual(esperado)

      await aprovarOLote(rotas, a.professora, aplicacao.id)
      expect(await atencao(turma)).toEqual(esperado)
    })

    it('encerrada com o aluno no tempo e a correção de objetiva suspensa, sem lote: é entrega do mesmo jeito', async () => {
      const turma = await novaTurma(['Aluna Sintética No Tempo', 'Aluno Sintético Faltou'])
      const [noTempo, faltou] = turma.alunos as [TestSessao, TestSessao]
      const aplicacao = await aplicar(turma)
      await responderProva(rotas, noTempo, aplicacao.id, GABARITO_DE_TESTE, false)
      await sql('insert into suspensao_de_funcao (escola_id, funcao, suspensa_por) values ($1, $2, $3)', [a.escolaId, 'correcao_de_objetiva', a.coordenacao.usuarioId])
      try {
        expect(await encerrar(aplicacao)).toBeNull()
        expect(await atencao(turma)).toEqual(lista(await emAtencao(faltou, [await naoEnviou(aplicacao)])))
      } finally {
        await sql('update suspensao_de_funcao set retomada_em = greatest(now(), suspensa_em), retomada_por = $2 where escola_id = $1 and retomada_em is null', [a.escolaId, a.coordenacao.usuarioId])
      }
    })

    /** Uma prova avaliativa aplicada à turma e encerrada, e a segunda chamada dela aberta para os convocados. */
    async function comSegundaChamada(turma: Turma, convocados: readonly TestSessao[]): Promise<{ original: Aplicacao; segunda: Aplicacao }> {
      await pulsar()
      const original = await aplicar(turma, { avaliativa: true, prova: { janela: janelaEm(-5, 60), duracaoMin: 40 } })
      await encerrar(original)
      await pulsar()
      const resposta = await rotas.segundaChamada(a.professora, original.id, { alunoIds: convocados.map((aluno) => aluno.usuarioId), janela: janelaEm(-5, 120), duracaoMin: 40 })
      expect({ status: resposta.status, codigo: resposta.corpo.erro?.codigo }).toEqual({ status: 201, codigo: undefined })
      return { original, segunda: { ...original, id: resposta.corpo['id'] as string } }
    }

    it('segunda chamada aberta com a tentativa começada e no tempo: segue nao_enviou; enviada pelo aluno, sai', async () => {
      const turma = await novaTurma(['Aluna Sintética Convocada'])
      const [convocada] = turma.alunos as [TestSessao]
      const { original, segunda } = await comSegundaChamada(turma, [convocada])
      await pulsar()
      await responderProva(rotas, convocada, segunda.id, [0], false)
      expect(await enviadaEmDe(segunda, convocada)).toEqual({ enviada_em: null })
      expect(await atencao(turma)).toEqual(lista(await emAtencao(convocada, [await naoEnviou(original)])))

      await pulsar()
      expect((await rotas.enviar(convocada, segunda.id)).status).toBe(200)
      expect(await atencao(turma)).toEqual(lista())
    })

    it('borda 1: com a segunda chamada aberta, o convocado e o não convocado seguem com nao_enviou, e o encerramento dela não muda o encerramento da atividade', async () => {
      const turma = await novaTurma(['Aluna Sintética Convocada', 'Aluno Sintético Fora'])
      const [convocada, fora] = turma.alunos as [TestSessao, TestSessao]
      const { original, segunda } = await comSegundaChamada(turma, [convocada])
      const daOriginal = await naoEnviou(original)
      const osDois = lista(await emAtencao(convocada, [daOriginal]), await emAtencao(fora, [daOriginal]))
      expect(await atencao(turma)).toEqual(osDois)

      await encerrar(segunda)
      expect(await encerramentoDe(segunda.id)).not.toBe(await encerramentoDe(original.id))
      expect(await atencao(turma)).toEqual(osDois)
    })

    it('prova no papel: a folha lançada é entrega, e a não lançada, nao_enviou', async () => {
      const turma = await novaTurma(['Aluna Sintética Lançada', 'Aluno Sintético Sem Folha'])
      const [lancada, semFolha] = turma.alunos as [TestSessao, TestSessao]
      const abre = em(24 * 60)
      const aplicacao = await aplicar(turma, { avaliativa: true, prova: { modo: 'papel_foto', versoes: 1, janela: { abreEm: abre.toISOString(), fechaEm: new Date(abre.getTime() + 90 * MIN).toISOString() }, embaralhar: { questoes: false, alternativas: false } } })
      const marcas = [1, 2, 3, 4, 5].map((posicao) => ({ posicao, marca: 'A' }))
      expect((await rotas.pedir(a.professora, 'PUT', `/v1/atividades-aplicadas/${aplicacao.id}/papel/alunos/${lancada.usuarioId}/respostas`, { marcas })).status).toBe(204)
      await encerrar(aplicacao)
      expect(await sql('select envio from tentativa_atividade where atividade_aplicada_id = $1', [aplicacao.id])).toEqual([{ envio: 'papel' }])

      expect(await atencao(turma)).toEqual(lista(await emAtencao(semFolha, [await naoEnviou(aplicacao)])))
    })

    describe('a segunda chamada aberta e o limite efetivo', () => {
      /**
       * Nenhuma queda recente sobra de outro arquivo: a indisponibilidade é global, e a de uma hora atrás andaria o limite dos casos daqui. Apagar linhas globais, antes e depois de cada caso, só é seguro
       * porque os arquivos de integração rodam um de cada vez (`fileParallelism: false`).
       */
      const apagarQuedasRecentes = () => sql(`delete from indisponibilidade where fim > now() - interval '3 hours'`)
      beforeEach(apagarQuedasRecentes)
      afterEach(async () => {
        await apagarQuedasRecentes()
        await pulsar()
      })

      /** Uma queda fechada da API, de `deMin` a `ateMin` minutos atrás, pelo relógio do banco. */
      const cairEntre = (deMin: number, ateMin: number) => sql('insert into indisponibilidade (inicio, fim) values (now() - make_interval(mins => $1::int), now() - make_interval(mins => $2::int))', [deMin, ateMin])
      const pulsouHa = (minutos: number) => sql('update pulso_da_api set ultimo_em = now() - make_interval(mins => $1::int)', [minutos])

      /** O aluno começa a prova sem enviar, e a tentativa é levada para trás pelo banco: começou há `iniciadaHaMin` e o limite base passou há `venceuHaMin`. */
      async function comecouEVenceu(aplicacao: Aplicacao, aluno: TestSessao, iniciadaHaMin: number, venceuHaMin: number): Promise<void> {
        await pulsar()
        await responderProva(rotas, aluno, aplicacao.id, [0], false)
        await sql('update tentativa_atividade set iniciada_em = now() - make_interval(mins => $3::int), limite_base_em = now() - make_interval(mins => $4::int) where atividade_aplicada_id = $1 and aluno_id = $2', [aplicacao.id, aluno.usuarioId, iniciadaHaMin, venceuHaMin])
        expect(await enviadaEmDe(aplicacao, aluno)).toEqual({ enviada_em: null })
      }

      /** A extensão de tempo pela rota da professora: de um aluno, ou da turma inteira. */
      async function estender(aplicacao: Aplicacao, minutos: number, aluno?: TestSessao): Promise<void> {
        await pulsar()
        const resposta = await rotas.pedir(a.professora, 'POST', `/v1/atividades-aplicadas/${aplicacao.id}/extensoes`, { minutos, chave: randomUUID(), ...(aluno === undefined ? {} : { alunoId: aluno.usuarioId }) })
        expect({ status: resposta.status, codigo: resposta.corpo.erro?.codigo }).toEqual({ status: 200, codigo: undefined })
      }

      /** A lista lida com o pulso de agora, como a API de pé o deixaria. */
      const comPulsoFresco = async (turma: Turma) => {
        await pulsar()
        return atencao(turma)
      }

      it('sem extensão, o limite base vencido e o pulso fresco: a tentativa sem envio é entrega, e quem não começou segue com nao_enviou', async () => {
        const turma = await novaTurma(['Aluna Sintética Venceu', 'Aluno Sintético Não Começou'])
        const [venceu, naoComecou] = turma.alunos as [TestSessao, TestSessao]
        const { original, segunda } = await comSegundaChamada(turma, [venceu, naoComecou])
        await comecouEVenceu(segunda, venceu, 20, 5)

        expect(await comPulsoFresco(turma)).toEqual(lista(await emAtencao(naoComecou, [await naoEnviou(original)])))
      })

      it('o limite base vencido há 20 min e a extensão do aluno de 10: o limite efetivo também venceu, e a tentativa é entrega', async () => {
        const turma = await novaTurma(['Aluna Sintética Venceu', 'Aluno Sintético Não Começou'])
        const [venceu, naoComecou] = turma.alunos as [TestSessao, TestSessao]
        const { original, segunda } = await comSegundaChamada(turma, [venceu, naoComecou])
        await comecouEVenceu(segunda, venceu, 40, 20)
        await estender(segunda, 10, venceu)

        expect(await comPulsoFresco(turma)).toEqual(lista(await emAtencao(naoComecou, [await naoEnviou(original)])))
      })

      it('o limite base vencido há 5 min e a extensão de 10 de um aluno: ele segue com nao_enviou, e a extensão dele não segura o colega', async () => {
        const turma = await novaTurma(['Aluna Sintética Com Extensão', 'Aluno Sintético Sem Extensão'])
        const [comExtensao, semExtensao] = turma.alunos as [TestSessao, TestSessao]
        const { original, segunda } = await comSegundaChamada(turma, [comExtensao, semExtensao])
        await comecouEVenceu(segunda, comExtensao, 20, 5)
        await comecouEVenceu(segunda, semExtensao, 20, 5)
        await estender(segunda, 10, comExtensao)

        expect(await comPulsoFresco(turma)).toEqual(lista(await emAtencao(comExtensao, [await naoEnviou(original)])))
      })

      it('o limite base vencido há 5 min e a extensão de 10 da turma, sem a do aluno: segue com nao_enviou', async () => {
        const turma = await novaTurma(['Aluna Sintética Da Turma'])
        const [aluna] = turma.alunos as [TestSessao]
        const { original, segunda } = await comSegundaChamada(turma, [aluna])
        await comecouEVenceu(segunda, aluna, 20, 5)
        await estender(segunda, 10)

        expect(await comPulsoFresco(turma)).toEqual(lista(await emAtencao(aluna, [await naoEnviou(original)])))
      })

      it('a extensão de 10 do aluno e a de 10 da turma somam na mesma tentativa, com o base vencido há 15 min: só com a da turma é entrega, e com as duas segue com nao_enviou', async () => {
        const turma = await novaTurma(['Aluna Sintética Duas Extensões'])
        const [aluna] = turma.alunos as [TestSessao]
        const { original, segunda } = await comSegundaChamada(turma, [aluna])
        await comecouEVenceu(segunda, aluna, 30, 15)
        await estender(segunda, 10)
        expect(await comPulsoFresco(turma)).toEqual(lista())

        await estender(segunda, 10, aluna)
        expect(await comPulsoFresco(turma)).toEqual(lista(await emAtencao(aluna, [await naoEnviou(original)])))
      })

      it('a extensão da turma numa aplicação não segura a tentativa vencida noutra', async () => {
        const turma = await novaTurma(['Aluno Sintético Duas Provas'])
        const [aluno] = turma.alunos as [TestSessao]
        const estendida = await comSegundaChamada(turma, [aluno])
        const semExtensao = await comSegundaChamada(turma, [aluno])
        await comecouEVenceu(estendida.segunda, aluno, 20, 5)
        await comecouEVenceu(semExtensao.segunda, aluno, 20, 5)
        await estender(estendida.segunda, 10)

        expect(await comPulsoFresco(turma)).toEqual(lista(await emAtencao(aluno, [await naoEnviou(estendida.original)])))
      })

      it('uma queda fechada de 10 min que começa dentro da tentativa e antes do limite devolve o tempo: segue com nao_enviou; sem ela, é entrega', async () => {
        const turma = await novaTurma(['Aluna Sintética Queda'])
        const [aluna] = turma.alunos as [TestSessao]
        const { original, segunda } = await comSegundaChamada(turma, [aluna])
        await comecouEVenceu(segunda, aluna, 20, 5)
        await cairEntre(12, 2)
        expect(await comPulsoFresco(turma)).toEqual(lista(await emAtencao(aluna, [await naoEnviou(original)])))

        await apagarQuedasRecentes()
        expect(await comPulsoFresco(turma)).toEqual(lista())
      })

      it('as quedas são lidas desde a tentativa mais antiga ainda aberta, e cada uma conta só as da tentativa dela', async () => {
        const turma = await novaTurma(['Aluna Sintética Antiga', 'Aluno Sintético Recente'])
        const [antiga, recente] = turma.alunos as [TestSessao, TestSessao]
        const { original, segunda } = await comSegundaChamada(turma, [antiga, recente])
        await comecouEVenceu(segunda, antiga, 60, 5)
        await comecouEVenceu(segunda, recente, 10, 5)
        // A queda acaba antes de o aluno recente começar: só o limite da aluna antiga anda 12 min.
        await cairEntre(30, 18)

        expect(await comPulsoFresco(turma)).toEqual(lista(await emAtencao(antiga, [await naoEnviou(original)])))
      })

      it('o pulso parado há 10 min, uma lacuna que começa dentro da tentativa e antes do limite: segue com nao_enviou', async () => {
        const turma = await novaTurma(['Aluno Sintético Pulso Parado'])
        const [aluno] = turma.alunos as [TestSessao]
        const { original, segunda } = await comSegundaChamada(turma, [aluno])
        await comecouEVenceu(segunda, aluno, 20, 5)
        await pulsouHa(10)

        expect(await atencao(turma)).toEqual(lista(await emAtencao(aluno, [await naoEnviou(original)])))
      })

      it('o pulso parado há 2 min, uma lacuna que começa depois do limite: não soma, e a tentativa é entrega', async () => {
        const turma = await novaTurma(['Aluna Sintética Pulso Velho'])
        const [aluna] = turma.alunos as [TestSessao]
        const { segunda } = await comSegundaChamada(turma, [aluna])
        await comecouEVenceu(segunda, aluna, 20, 5)
        await pulsouHa(2)

        expect(await atencao(turma)).toEqual(lista())
      })

      it('as extensões, o pulso e as quedas são do mesmo instante da lista: o que é gravado com a leitura no meio só vale na seguinte', async () => {
        const turma = await novaTurma(['Aluno Sintético No Meio'])
        const [aluno] = turma.alunos as [TestSessao]
        const { original, segunda } = await comSegundaChamada(turma, [aluno])
        await comecouEVenceu(segunda, aluno, 20, 5)
        await pulsar()

        const apoio = await bancada.pool.connect()
        let pedido: Promise<unknown>
        try {
          await apoio.query('begin')
          await apoio.query('lock table extensao_de_tempo in access exclusive mode')
          pedido = atencao(turma)
          pedido.catch(() => undefined)
          await esperarNaTrava(bancada.pool, '%extensao_de_tempo%')
          await apoio.query('insert into extensao_de_tempo (escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id, minutos, concedida_por, chave) values ($1, $2, $3, null, 10, $4, $5)', [a.escolaId, a.anoLetivoId, segunda.id, a.professora.usuarioId, randomUUID()])
          await apoio.query(`insert into indisponibilidade (inicio, fim) values (now() - interval '12 minutes', now() - interval '2 minutes')`)
          await apoio.query('commit')
        } catch (erro) {
          await apoio.query('rollback')
          throw erro
        } finally {
          apoio.release()
        }

        expect(await pedido).toEqual(lista())
        expect(await comPulsoFresco(turma)).toEqual(lista(await emAtencao(aluno, [await naoEnviou(original)])))
      })

      it('sem tentativa que o limite decida, só com a enviada, a sem limite base e a de aplicação encerrada, não lê as extensões nem o pulso; com uma, lê cada um uma vez', async () => {
        const turma = await novaTurma(['Aluna Sintética Enviou', 'Aluno Sintético Sem Limite', 'Aluna Sintética Encerrada'])
        const [enviou, semLimite, naEncerrada] = turma.alunos as [TestSessao, TestSessao, TestSessao]
        const comJanela: AplicacaoOptions = { avaliativa: true, prova: { janela: janelaEm(-5, 60), duracaoMin: 40 } }
        await pulsar()
        const enviada = await aplicar(turma, comJanela)
        await responderProva(rotas, enviou, enviada.id, GABARITO_DE_TESTE)
        const livre = await aplicar(turma)
        await responderProva(rotas, semLimite, livre.id, [0], false)
        const encerrada = await aplicar(turma, comJanela)
        await responderProva(rotas, naEncerrada, encerrada.id, [0], false)
        await encerrar(encerrada)
        const comoEsta = async (aplicacao: Aplicacao) => (await sql('select enviada_em is not null as enviada, limite_base_em is not null as com_limite from tentativa_atividade where atividade_aplicada_id = $1', [aplicacao.id]))[0]
        expect([await comoEsta(enviada), await comoEsta(livre), await comoEsta(encerrada)]).toEqual([
          { enviada: true, com_limite: true },
          { enviada: false, com_limite: false },
          { enviada: false, com_limite: true },
        ])
        const doLimite = (consultas: readonly string[]) => ['"extensao_de_tempo"', '"pulso_da_api"'].map((tabela) => consultas.filter((consulta) => consulta.includes(tabela)).length)
        expect(doLimite(await consultasDaLeitura(turma))).toEqual([0, 0])

        const decidida = await aplicar(turma, comJanela)
        await responderProva(rotas, semLimite, decidida.id, [0], false)
        expect(doLimite(await consultasDaLeitura(turma))).toEqual([1, 1])
      })
    })

    /** A atividade original e a versão adaptada dela aplicadas à turma, nesta ordem. */
    async function originalEAdaptada(turma: Turma): Promise<{ original: Aplicacao; adaptada: Aplicacao }> {
      const original = await aplicar(turma)
      const artefatoId = await criarVersaoAdaptada(bancada, { ...a, turma: turma.id }, original.artefatoId, 'aprovada')
      const id = await aplicarAtividade(rotas, a.professora, artefatoId, turma.id)
      return { original, adaptada: { id, artefatoId, titulo: 'Estequiometria: versão adaptada sintética' } }
    }

    it('só a versão adaptada enviada: sem nao_enviou; quem não enviou nenhuma tem um motivo só, com o título e o id do original e o encerramento mais tarde', async () => {
      const turma = await novaTurma(['Aluna Sintética Adaptada', 'Aluno Sintético Faltou'])
      const [adaptou, faltou] = turma.alunos as [TestSessao, TestSessao]
      const { original, adaptada } = await originalEAdaptada(turma)
      await responderProva(rotas, adaptou, adaptada.id, GABARITO_DE_TESTE)
      await encerrar(original)
      await encerrar(adaptada)
      const motivo = (encerradaEm: string): MotivoDeAtencao => ({ tipo: 'nao_enviou', atividadeId: original.artefatoId, titulo: original.titulo, encerradaEm })
      expect(await atencao(turma)).toEqual(lista(await emAtencao(faltou, [motivo(await encerramentoDe(adaptada.id))])))

      // O encerramento mais tarde vale seja de qual das duas aplicações for.
      await sql(`update atividade_aplicada set encerrada_em = encerrada_em + interval '1 minute' where id = $1`, [original.id])
      expect(await atencao(turma)).toEqual(lista(await emAtencao(faltou, [motivo(await encerramentoDe(original.id))])))
    })

    it('original encerrada e adaptada aberta: ninguém tem nao_enviou dela', async () => {
      const turma = await novaTurma(['Aluno Sintético Faltou'])
      const [faltou] = turma.alunos as [TestSessao]
      const outra = await aplicadaEEncerrada(turma)
      const { original } = await originalEAdaptada(turma)
      await encerrar(original)

      expect(await atencao(turma)).toEqual(lista(await emAtencao(faltou, [await naoEnviou(outra)])))
    })

    it('o acerto na original e na adaptada é de uma atividade só: abaixo da metade nas duas não vira motivo', async () => {
      const turma = await novaTurma(['Aluno Sintético Duas Versões', 'Aluna Sintética Faltou'])
      const [duasVersoes, faltou] = turma.alunos as [TestSessao, TestSessao]
      const { original, adaptada } = await originalEAdaptada(turma)
      await responderProva(rotas, duasVersoes, original.id, TUDO_ERRADO)
      await responderProva(rotas, duasVersoes, adaptada.id, TUDO_ERRADO)
      await encerrar(original)
      await encerrar(adaptada)
      await aprovarOLote(rotas, a.professora, original.id)
      await aprovarOLote(rotas, a.professora, adaptada.id)

      expect(await atencao(turma)).toEqual(lista(await emAtencao(faltou, [{ tipo: 'nao_enviou', atividadeId: original.artefatoId, titulo: original.titulo, encerradaEm: await encerramentoDe(adaptada.id) }])))
    })
  })

  describe('quem está na turma', () => {
    const vinculoDoAluno = (turma: Turma, aluno: TestSessao, atribuicao: string, valores: unknown[] = []) => sql(`update vinculo set ${atribuicao} where turma_id = $1 and usuario_id = $2 and estado = 'confirmado'`, [turma.id, aluno.usuarioId, ...valores])

    it('borda 4: quem chegou depois não deve o que foi aplicado antes; deve o aplicado no mesmo instante e depois', async () => {
      const turma = await novaTurma(['Aluna Sintética Antiga', 'Aluno Sintético Novo'])
      const [antiga, novo] = turma.alunos as [TestSessao, TestSessao]
      const antes = await aplicadaEEncerrada(turma)
      const noInstante = await aplicadaEEncerrada(turma)
      const depois = await aplicadaEEncerrada(turma)
      await vinculoDoAluno(turma, novo, 'decidido_em = (select aplicada_em from atividade_aplicada where id = $3)', [noInstante.id])

      expect(await atencao(turma)).toEqual(lista(await emAtencao(antiga, [await naoEnviou(antes), await naoEnviou(noInstante), await naoEnviou(depois)]), await emAtencao(novo, [await naoEnviou(noInstante), await naoEnviou(depois)])))
    })

    it('quem saiu e voltou à turma: vale o decidido_em do vínculo atual, e o aplicado entre o primeiro vínculo e a volta não é devido', async () => {
      const turma = await novaTurma(['Aluno Sintético Voltou'])
      const [voltou] = turma.alunos as [TestSessao]
      await vinculoDoAluno(turma, voltou, `decidido_em = now() - interval '30 days'`)
      await aplicadaEEncerrada(turma)
      await vinculoDoAluno(turma, voltou, `estado = 'encerrado', motivo_encerramento = 'realocacao', encerrado_em = now()`)
      await sql(`insert into vinculo (escola_id, ano_letivo_id, usuario_id, turma_id, papel, estado, criado_por, decidido_em) values ($1, $2, $3, $4, 'aluno', 'confirmado', $5, now())`, [a.escolaId, a.anoLetivoId, voltou.usuarioId, turma.id, a.coordenacao.usuarioId])
      const depoisDaVolta = await aplicadaEEncerrada(turma)

      expect(await atencao(turma)).toEqual(lista(await emAtencao(voltou, [await naoEnviou(depoisDaVolta)])))
    })

    it('o vínculo sem decidido_em vale desde a criação dele', async () => {
      const turma = await novaTurma(['Aluna Sintética Sem Decisão'])
      const [aluna] = turma.alunos as [TestSessao]
      await aplicadaEEncerrada(turma)
      const depois = await aplicadaEEncerrada(turma)
      await vinculoDoAluno(turma, aluna, 'decidido_em = null, criado_em = (select aplicada_em from atividade_aplicada where id = $3)', [depois.id])

      expect(await atencao(turma)).toEqual(lista(await emAtencao(aluna, [await naoEnviou(depois)])))
    })

    it('a ordem é a do nome e, no nome repetido, a dos ids', async () => {
      const repetido = 'Aluno Sintético Homônimo'
      const turma = await novaTurma(['Zilda Sintética', repetido, repetido, repetido, repetido, 'Abel Sintético'])
      await aplicadaEEncerrada(turma)
      const [zilda, ...resto] = turma.alunos.map((aluno) => aluno.usuarioId) as [string, ...string[]]
      const abel = resto.pop() as string

      const corpo = atencaoDaTurmaResponseSchema.parse(await atencao(turma))
      expect(corpo.alunos.map((aluno) => aluno.alunoId)).toEqual([abel, ...[...resto].sort(), zilda])
    })

    it('o transferido e o desativado ficam fora, mesmo o transferido tendo motivo na turma antiga; o aluno de outra turma e o professor não entram', async () => {
      const turma = await novaTurma(['Aluna Sintética Fica', 'Aluno Sintético Transferido', 'Aluno Sintético Desativado'])
      const [fica, transferido, desativado] = turma.alunos as [TestSessao, TestSessao, TestSessao]
      const destino = await novaTurma([])
      const aplicacao = await aplicadaEEncerrada(turma)
      const motivo = await naoEnviou(aplicacao)
      expect(atencaoDaTurmaResponseSchema.parse(await atencao(turma)).alunos.map((aluno) => aluno.alunoId)).toEqual([fica, desativado, transferido].map((aluno) => aluno.usuarioId))

      await vinculoDoAluno(turma, transferido, `estado = 'encerrado', motivo_encerramento = 'realocacao', encerrado_em = now()`)
      await sql(`insert into vinculo (escola_id, ano_letivo_id, usuario_id, turma_id, papel, estado, criado_por, decidido_em) values ($1, $2, $3, $4, 'aluno', 'confirmado', $5, now() - interval '1 day')`, [a.escolaId, a.anoLetivoId, transferido.usuarioId, destino.id, a.coordenacao.usuarioId])
      await sql('update usuario set desativado_em = now() where id = $1', [desativado.usuarioId])

      expect(await atencao(turma)).toEqual(lista(await emAtencao(fica, [motivo])))
    })

    it('o acerto que o aluno teve em outra turma não entra na lista desta', async () => {
      const antiga = await novaTurma(['Aluno Sintético Mudou'])
      const [mudou] = antiga.alunos as [TestSessao]
      const respondidas = [await aplicadaEEncerrada(antiga, [[mudou, TUDO_ERRADO]]), await aplicadaEEncerrada(antiga, [[mudou, TUDO_ERRADO]])]
      for (const aplicacao of respondidas) await aprovarOLote(rotas, a.professora, aplicacao.id)
      const nova = await novaTurma([])
      await vinculoDoAluno(antiga, mudou, `estado = 'encerrado', motivo_encerramento = 'realocacao', encerrado_em = now()`)
      await sql(`insert into vinculo (escola_id, ano_letivo_id, usuario_id, turma_id, papel, estado, criado_por, decidido_em) values ($1, $2, $3, $4, 'aluno', 'confirmado', $5, now())`, [a.escolaId, a.anoLetivoId, mudou.usuarioId, nova.id, a.coordenacao.usuarioId])
      const daNova = await aplicadaEEncerrada(nova)

      expect(await atencao(nova)).toEqual(lista(await emAtencao(mudou, [await naoEnviou(daNova)])))
    })

    it('o sinal travou do Tutor e as saídas da aba não são motivo: quem está acima da metade fica fora', async () => {
      const turma = await novaTurma(['Aluna Sintética Travou', 'Aluno Sintético Faltou'])
      const [travou, faltou] = turma.alunos as [TestSessao, TestSessao]
      const respondidas = [
        await aplicadaEEncerrada(turma, [[travou, GABARITO_DE_TESTE]], { avaliativa: true }),
        await aplicadaEEncerrada(turma, [[travou, GABARITO_DE_TESTE]]),
      ]
      for (const aplicacao of respondidas) await aprovarOLote(rotas, a.professora, aplicacao.id)
      await sql(`insert into sinal_tutor (escola_id, ano_letivo_id, turma_id, aluno_id, tipo) values ($1, $2, $3, $4, 'travou')`, [a.escolaId, a.anoLetivoId, turma.id, travou.usuarioId])
      for (let saida = 0; saida < 3; saida += 1) await sql('insert into saida_da_aba (escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id, chave) values ($1, $2, $3, $4, $5)', [a.escolaId, a.anoLetivoId, respondidas[0]?.id, travou.usuarioId, randomUUID()])

      expect(await atencao(turma)).toEqual(lista(await emAtencao(faltou, [await naoEnviou(respondidas[0] as Aplicacao), await naoEnviou(respondidas[1] as Aplicacao)])))
    })

    it('o repository e o service da atenção não leem o sinal do Tutor, a mensagem do Tutor nem a saída da aba, nem os repositories do desempenho, das quedas e do gabarito que os services usam', () => {
      // A lista é à mão: repository novo que o service passe a importar entra aqui.
      for (const arquivo of ['atencao.repository.ts', 'atencao.service.ts', 'ficha.service.ts', '../desempenho/desempenho.repository.ts', '../../../../../packages/core/src/atividade/quedas-da-api.repository.ts', '../../../../../packages/core/src/atividade/gabarito.repository.ts']) {
        expect(readFileSync(join(import.meta.dirname, arquivo), 'utf8')).not.toMatch(/sinalTutor|mensagemTutor|saidaDaAba|sinal_tutor|mensagem_tutor|saida_da_aba/)
      }
    })

    it('o teto: 201 alunos com motivo saem 200, os primeiros por nome, com truncada; quem não tem motivo não ocupa vaga; com 200, sem truncada', async () => {
      const turma = await novaTurma(['Aluna Sintética 000 Sem Motivo'])
      const [semMotivo] = turma.alunos as [TestSessao]
      await sql(
        `with novos as (insert into usuario (escola_id, papel, nome) select $1, 'aluno', 'Aluno Sintético Lote ' || lpad(n::text, 3, '0') from generate_series(1, 201) as n returning id)
         insert into vinculo (escola_id, ano_letivo_id, usuario_id, turma_id, papel, estado, criado_por, decidido_em) select $1, $2, id, $3, 'aluno', 'confirmado', $4, now() from novos`,
        [a.escolaId, a.anoLetivoId, turma.id, a.coordenacao.usuarioId],
      )
      await aplicadaEEncerrada(turma, [[semMotivo, GABARITO_DE_TESTE]])
      const doLote = (await sql<{ id: string }>(`select u.id from usuario u join vinculo v on v.usuario_id = u.id where v.turma_id = $1 and u.nome like 'Aluno Sintético Lote %' order by u.nome`, [turma.id])).map((linha) => linha.id)
      expect(doLote).toHaveLength(201)

      const cheia = atencaoDaTurmaResponseSchema.parse(await atencao(turma))
      expect(cheia.truncada).toBe(true)
      expect(cheia.alunos.map((aluno) => aluno.alunoId)).toEqual(doLote.slice(0, 200))

      await sql('update usuario set desativado_em = now() where id = $1', [doLote[0]])
      const noTeto = atencaoDaTurmaResponseSchema.parse(await atencao(turma))
      expect(noTeto.truncada).toBe(false)
      expect(noTeto.alunos.map((aluno) => aluno.alunoId)).toEqual(doLote.slice(1))
    })
  })

  describe('RF5: cada professor vê só a disciplina dele', () => {
    /** Uma turma com a professora em Química, a de Física em Física e uma terceira nas duas, e dois alunos. */
    async function turmaDeDuasDisciplinas(): Promise<{ turma: Turma; dasDuas: TestSessao; primeira: TestSessao; segunda: TestSessao }> {
      const turma = await novaTurma(['Aluna Sintética Primeira', 'Aluno Sintético Segundo'])
      const [primeira, segunda] = turma.alunos as [TestSessao, TestSessao]
      const dasDuas = await bancada.sessao(a.escolaId, 'professor')
      await vincularProfessor(bancada, a, a.deFisica.usuarioId, turma.id, a.fisica)
      await vincularProfessor(bancada, a, dasDuas.usuarioId, turma.id, a.quimica)
      await vincularProfessor(bancada, a, dasDuas.usuarioId, turma.id, a.fisica)
      return { turma, dasDuas, primeira, segunda }
    }
    const emFisica = (): AplicacaoOptions => ({ disciplinaId: a.fisica, professor: a.deFisica })

    it('o lote de Química aprovado abaixo da metade não aparece para a professora só de Física; a das duas vê', async () => {
      const { turma, dasDuas, primeira, segunda } = await turmaDeDuasDisciplinas()
      const quimica = [
        await aplicadaEEncerrada(turma, [[primeira, TUDO_ERRADO], [segunda, GABARITO_DE_TESTE]]),
        await aplicadaEEncerrada(turma, [[primeira, TUDO_ERRADO], [segunda, GABARITO_DE_TESTE]]),
      ]
      for (const aplicacao of quimica) await aprovarOLote(rotas, a.professora, aplicacao.id)
      const fisica = await aplicadaEEncerrada(turma, [[segunda, GABARITO_DE_TESTE]], emFisica())
      const deQuimica = [abaixo(HABILIDADE_DAS_TRES_PRIMEIRAS, 0, 6, 2), abaixo(HABILIDADE_DAS_DUAS_ULTIMAS, 0, 4, 2)]

      expect(await atencao(turma, a.deFisica)).toEqual(lista(await emAtencao(primeira, [await naoEnviou(fisica)])))
      expect(await atencao(turma, dasDuas)).toEqual(lista(await emAtencao(primeira, [...deQuimica, await naoEnviou(fisica)])))
      expect(await atencao(turma)).toEqual(lista(await emAtencao(primeira, deQuimica)))
    })

    it('a atividade de Química encerrada sem envio não aparece para a professora só de Física; a das duas vê', async () => {
      const { turma, dasDuas, primeira, segunda } = await turmaDeDuasDisciplinas()
      const quimica = await aplicadaEEncerrada(turma, [[segunda, GABARITO_DE_TESTE]])
      const fisica = await aplicadaEEncerrada(turma, [[primeira, GABARITO_DE_TESTE]], emFisica())

      expect(await atencao(turma, a.deFisica)).toEqual(lista(await emAtencao(segunda, [await naoEnviou(fisica)])))
      expect(await atencao(turma, dasDuas)).toEqual(lista(await emAtencao(primeira, [await naoEnviou(quimica)]), await emAtencao(segunda, [await naoEnviou(fisica)])))
      expect(await atencao(turma)).toEqual(lista(await emAtencao(primeira, [await naoEnviou(quimica)])))
    })

    it('a tentativa enviada em Química não é entrega de Física nem aparece para a professora só de Física; a das duas vê a entrega', async () => {
      const { turma, dasDuas, primeira, segunda } = await turmaDeDuasDisciplinas()
      const quimica = await aplicadaEEncerrada(turma, [[primeira, GABARITO_DE_TESTE]])
      const fisica = await aplicadaEEncerrada(turma, [[segunda, GABARITO_DE_TESTE]], emFisica())

      expect(await atencao(turma, a.deFisica)).toEqual(lista(await emAtencao(primeira, [await naoEnviou(fisica)])))
      expect(await atencao(turma, dasDuas)).toEqual(lista(await emAtencao(primeira, [await naoEnviou(fisica)]), await emAtencao(segunda, [await naoEnviou(quimica)])))
    })
  })

  describe('a resposta e a leitura', () => {
    it('a resposta sai com Cache-Control: no-store', async () => {
      const turma = await novaTurma([])
      const resposta = await fetch(`${api.url}/v1/turmas/${turma.id}/atencao`, { headers: { authorization: `Bearer ${await a.professora.tokenNovo()}` } })
      expect([resposta.status, resposta.headers.get('cache-control')]).toEqual([200, 'no-store'])
    })

    it('a lista fecha num instante só: a entrega gravada com a leitura no meio não entra nela, e entra na seguinte', async () => {
      const turma = await novaTurma(['Aluna Sintética No Meio'])
      const [aluna] = turma.alunos as [TestSessao]
      const aplicacao = await aplicadaEEncerrada(turma)
      const antes = lista(await emAtencao(aluna, [await naoEnviou(aplicacao)]))

      const apoio = await bancada.pool.connect()
      let pedido: Promise<unknown>
      try {
        await apoio.query('begin')
        await apoio.query('lock table tentativa_atividade in access exclusive mode')
        pedido = atencao(turma)
        // Se a conexão de apoio falhar daqui em diante, a rejeição do pedido não fica sem tratamento; quem a lê é o `await` abaixo.
        pedido.catch(() => undefined)
        await esperarNaTrava(bancada.pool, '%tentativa_atividade%')
        await apoio.query(`insert into tentativa_atividade (escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id, iniciada_em, enviada_em, envio) values ($1, $2, $3, $4, now(), now(), 'aluno')`, [a.escolaId, a.anoLetivoId, aplicacao.id, aluna.usuarioId])
        await apoio.query('commit')
      } catch (erro) {
        await apoio.query('rollback')
        throw erro
      } finally {
        apoio.release()
      }

      expect(await pedido).toEqual(antes)
      expect(await atencao(turma)).toEqual(lista())
    })

    it('os fatos são lidos numa transação repeatable read, read only', async () => {
      const consultas = await consultasDaLeitura(await novaTurma([]))
      expect([consultas[0], consultas.at(-1)]).toEqual(['begin isolation level repeatable read read only', 'commit'])
    })

    it('a turma sem aplicação não consulta as tentativas', async () => {
      // Só `tentativas()` lê `tentativa_atividade` na leitura da atenção.
      const deTentativas = (consultas: readonly string[]) => consultas.filter((consulta) => consulta.includes('"tentativa_atividade"'))
      const comAplicacao = await novaTurma([])
      await aplicar(comAplicacao)
      expect(deTentativas(await consultasDaLeitura(comAplicacao))).toHaveLength(1)

      expect(deTentativas(await consultasDaLeitura(await novaTurma([])))).toEqual([])
    })

    it('a leitura não grava nada: nenhuma linha de auditoria nasce dela', async () => {
      const turma = await novaTurma(['Aluno Sintético Faltou'])
      await aplicadaEEncerrada(turma)
      const auditorias = async () => (await sql<{ total: number }>('select count(*)::int as total from auditoria where escola_id = $1', [a.escolaId]))[0]?.total
      const antes = await auditorias()
      expect(antes).toBeGreaterThan(0)

      expect(atencaoDaTurmaResponseSchema.parse(await atencao(turma)).alunos).toHaveLength(1)
      expect(await auditorias()).toBe(antes)
    })
  })

  describe('a medida', () => {
    const ALUNOS = 45
    const ATIVIDADES = 40
    const QUESTOES = 20
    const HABILIDADES = 10

    type Conexao = { query: (texto: string, valores?: unknown[]) => Promise<{ rowCount: number | null; rows: unknown[] }> }

    /** Uma consulta como o repository a manda ao banco: o texto e os parâmetros, o mesmo par do `.toSQL()` dela. */
    interface Consulta {
      readonly texto: string
      readonly valores: unknown[]
    }

    /** O banco do service preso à conexão de apoio: a "transação" dele é a já aberta nela, que o caso desfaz. */
    function bancoNaConexao(conexao: PoolClient, consultas: Consulta[]): Database {
      const preso = drizzle({ client: conexao, casing: 'snake_case', logger: { logQuery: (texto, valores) => consultas.push({ texto, valores }) } })
      return { transaction: <Lido>(executar: (tx: unknown) => Promise<Lido>) => executar(preso) } as unknown as Database
    }

    const lerNaConexao = (conexao: PoolClient, turmaId: string, escola: EscolaComAssistente, consultas: Consulta[]) =>
      comoPessoa(escola, escola.professora, 'professor', () => new AtencaoService(bancoNaConexao(conexao, consultas)).read(turmaId))

    /**
     * O pior caso da leitura (Tech Spec §7c e §12): 45 alunos e 40 atividades de 20 questões, em 10 habilidades. Cada atividade tem a original encerrada, com 40 envios e o lote aprovado deles, e a segunda chamada
     * **aberta** com os 45 começados, sem envio e com o limite base vencido, cada um com uma extensão, mais a da turma: são as 1.800 tentativas que o limite efetivo decide, com 20 quedas dentro delas. Tudo na
     * transação que o caso desfaz.
     */
    async function semearPiorCaso(cliente: Conexao, escola: EscolaComAssistente, turmaId: string): Promise<Record<string, number | null>> {
      const { escolaId, anoLetivoId, professora } = escola
      await cliente.query('set local session_replication_role = replica')
      const codigos = ((await cliente.query('select codigo from habilidade_bncc order by codigo limit $1', [HABILIDADES])).rows as { codigo: string }[]).map((linha) => linha.codigo)
      const base = conteudoDeTeste(escola.materialId, 'Atividade sintética da medida', Array.from({ length: QUESTOES }, (_, indice) => indice % 4))
      const conteudo = { ...base, questoes: base.questoes.map((questao, indice) => ({ ...questao, habilidade: { codigo: codigos[indice % HABILIDADES], descricao: 'Descrição sintética gravada' } })) }
      const alunos = ((await cliente.query(`insert into usuario (escola_id, papel, nome) select $1, 'aluno', 'Aluno sintético da medida ' || lpad(n::text, 2, '0') from generate_series(1, $2::int) as n returning id`, [escolaId, ALUNOS])).rows as { id: string }[]).map((linha) => linha.id)
      const contagens: Record<string, number | null> = {}
      const gravar = async (nome: string, texto: string, valores: unknown[]) => {
        contagens[nome] = (await cliente.query(texto, valores)).rowCount
      }
      await gravar('vinculos', `insert into vinculo (escola_id, ano_letivo_id, usuario_id, turma_id, papel, estado, criado_por, decidido_em) select $1, $2, aluno, $3, 'aluno', 'confirmado', $4, now() - interval '200 days' from unnest($5::uuid[]) as aluno`, [escolaId, anoLetivoId, turmaId, professora.usuarioId, alunos])
      await gravar(
        'originais',
        `with artefatos as (insert into artefato (escola_id, ano_letivo_id, turma_id, disciplina_id, tipo, titulo, conteudo, criado_por) select $1, $2, $3, $4, 'atividade_objetiva', 'Atividade sintética da medida ' || n, $6::jsonb, $5 from generate_series(1, $7::int) as n returning id)
         insert into atividade_aplicada (escola_id, ano_letivo_id, turma_id, artefato_id, avaliativa, estado, aplicada_por, aplicada_em, encerrada_em, abre_em, fecha_em, duracao_min)
         select $1, $2, $3, id, true, 'encerrada', $5, now() - interval '30 days', now() - interval '29 days', now() - interval '30 days', now() - interval '29 days', 40 from artefatos`,
        [escolaId, anoLetivoId, turmaId, escola.quimica, professora.usuarioId, JSON.stringify(conteudo), ATIVIDADES],
      )
      await gravar(
        'segundasChamadas',
        `insert into atividade_aplicada (escola_id, ano_letivo_id, turma_id, artefato_id, avaliativa, estado, aplicada_por, aplicada_em, abre_em, fecha_em, duracao_min, segunda_chamada_de)
         select escola_id, ano_letivo_id, turma_id, artefato_id, true, 'aberta', aplicada_por, now() - interval '1 hour', now() - interval '1 hour', now() + interval '1 hour', 40, id from atividade_aplicada where escola_id = $1 and turma_id = $2`,
        [escolaId, turmaId],
      )
      await gravar(
        'enviadas',
        `insert into tentativa_atividade (escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id, iniciada_em, enviada_em, envio)
         select a.escola_id, a.ano_letivo_id, a.id, aluno, now() - interval '30 days', now() - interval '30 days', 'aluno' from atividade_aplicada a, unnest($3::uuid[]) as aluno where a.escola_id = $1 and a.turma_id = $2 and a.segunda_chamada_de is null`,
        [escolaId, turmaId, alunos.slice(5)],
      )
      await gravar(
        'semEnvio',
        `insert into tentativa_atividade (escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id, iniciada_em, limite_base_em)
         select a.escola_id, a.ano_letivo_id, a.id, aluno, now() - interval '20 minutes', now() - interval '5 minutes' from atividade_aplicada a, unnest($3::uuid[]) as aluno where a.escola_id = $1 and a.turma_id = $2 and a.segunda_chamada_de is not null`,
        [escolaId, turmaId, alunos],
      )
      await gravar(
        'extensoes',
        `insert into extensao_de_tempo (escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id, minutos, concedida_por, chave)
         select a.escola_id, a.ano_letivo_id, a.id, aluno, 1, $4, gen_random_uuid() from atividade_aplicada a, unnest($3::uuid[] || array[null]::uuid[]) as aluno where a.escola_id = $1 and a.turma_id = $2 and a.segunda_chamada_de is not null`,
        [escolaId, turmaId, alunos, professora.usuarioId],
      )
      await gravar(
        'lotes',
        `insert into entrega (escola_id, ano_letivo_id, turma_id, funcao, tipo, atividade_aplicada_id, estado, decidida_por, decidida_em)
         select escola_id, ano_letivo_id, turma_id, 'correcao_de_objetiva', 'lote_de_correcao', id, 'aprovada', aplicada_por, now() from atividade_aplicada where escola_id = $1 and turma_id = $2 and segunda_chamada_de is null`,
        [escolaId, turmaId],
      )
      // Metade dos alunos acerta 0 de 2 em cada habilidade (abaixo da metade nas dez), e a outra metade, tudo.
      await gravar(
        'correcoes',
        `insert into correcao (escola_id, ano_letivo_id, entrega_id, atividade_aplicada_id, aluno_id, acertos, total, em_branco, por_habilidade)
         select e.escola_id, e.ano_letivo_id, e.id, e.atividade_aplicada_id, aluno.id, 0, $4::int, 0,
           (select jsonb_agg(jsonb_build_object('codigo', codigo, 'acertos', case when aluno.posicao % 2 = 0 then 0 else 2 end, 'total', 2)) from unnest($5::text[]) as codigo)
         from entrega e, unnest($3::uuid[]) with ordinality as aluno(id, posicao) where e.escola_id = $1 and e.turma_id = $2`,
        [escolaId, turmaId, alunos.slice(5), QUESTOES, codigos],
      )
      await gravar('quedas', `insert into indisponibilidade (inicio, fim) select now() - make_interval(secs => n * 40), now() - make_interval(secs => n * 40 - 1) from generate_series(1, 20) as n`, [])
      await cliente.query('update pulso_da_api set ultimo_em = now()')
      return contagens
    }

    /** Quantas linhas de outras aplicações entram nas três tabelas em que a turma medida tem milhares: é o que faz dela uma fração da escola. */
    const LINHAS_DE_FORA = 40_000

    /**
     * O volume que o plano pede além do da bancada comum, com ids que não são de ninguém: sem ele, a turma medida é metade da escola nas tentativas, nas extensões e nas correções, e o planejador lê a escola inteira em
     * vez de entrar pela aplicação ou pelo lote. Os lotes aprovados de outras turmas dão ao índice parcial dos aprovados o que não é da medida, e as quedas antigas, ao das quedas.
     */
    async function semearVolumeDaLeitura(cliente: Conexao, escola: EscolaComAssistente): Promise<void> {
      const { escolaId, anoLetivoId, professora } = escola
      // O id de ninguém começa por `00` e ordena **antes** dos medidos, que são v7: com ids sorteados, quase todos ordenavam depois, e o `merge join` lia a escola inteira só até passar dos da medida (como na bancada do volume).
      const deNinguem = `('00' || substr(md5(gen_random_uuid()::text), 3))::uuid`
      const deFora = `from generate_series(1, ${String(LINHAS_DE_FORA)})`
      const inseridas = [
        await cliente.query(`insert into tentativa_atividade (escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id) select $1, $2, ${deNinguem}, ${deNinguem} ${deFora}`, [escolaId, anoLetivoId]),
        await cliente.query(`insert into extensao_de_tempo (escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id, minutos, concedida_por, chave) select $1, $2, ${deNinguem}, null, 5, $3, gen_random_uuid() ${deFora}`, [escolaId, anoLetivoId, professora.usuarioId]),
        await cliente.query(`insert into correcao (escola_id, ano_letivo_id, entrega_id, atividade_aplicada_id, aluno_id, acertos, total, em_branco, por_habilidade) select $1, $2, ${deNinguem}, ${deNinguem}, ${deNinguem}, 1, 2, 0, '[]' ${deFora}`, [escolaId, anoLetivoId]),
        await cliente.query(`insert into entrega (escola_id, ano_letivo_id, turma_id, funcao, tipo, atividade_aplicada_id, estado, decidida_por, decidida_em) select $1, $2, ${deNinguem}, 'correcao_de_objetiva', 'lote_de_correcao', ${deNinguem}, 'aprovada', $3, now() from generate_series(1, 4000)`, [escolaId, anoLetivoId, professora.usuarioId]),
        await cliente.query(`insert into indisponibilidade (inicio, fim) select timestamptz '2020-01-01' + make_interval(mins => n * 2), timestamptz '2020-01-01' + make_interval(mins => n * 2 + 1) from generate_series(1, 4000) as n`),
      ]
      expect(inseridas.map((insercao) => insercao.rowCount)).toEqual([LINHAS_DE_FORA, LINHAS_DE_FORA, LINHAS_DE_FORA, 4000, 4000])
    }

    interface No {
      readonly [chave: string]: unknown
    }

    async function nosDoPlano(cliente: Conexao, texto: string, valores: unknown[]): Promise<No[]> {
      const { rows } = await cliente.query(`explain (format json) ${texto}`, valores)
      const nos: No[] = []
      const andar = (no: No | undefined): void => {
        if (no === undefined) return
        nos.push(no)
        for (const filho of (no['Plans'] as No[] | undefined) ?? []) andar(filho)
      }
      andar((rows[0] as { 'QUERY PLAN': { Plan: No }[] })['QUERY PLAN'][0]?.Plan)
      return nos
    }

    const TODAS_AS_TABELAS = ['usuario', 'vinculo', 'artefato', 'atividade_aplicada', 'tentativa_atividade', 'extensao_de_tempo', 'entrega', 'correcao', 'indisponibilidade', 'pulso_da_api', 'habilidade_bncc']
    /** Sem escola: o pulso é uma linha só, e as quedas e a BNCC são globais (regra 10, item 1). */
    const SEM_ESCOLA = new Set(['indisponibilidade', 'pulso_da_api', 'habilidade_bncc'])
    /** A junção que desce de uma linha já recortada acha a outra pelo id, e a escola vai no filtro dela. */
    const PELA_CHAVE_PRIMARIA = new Set(['artefato_pkey', 'usuario_pkey', 'atividade_aplicada_pkey'])

    /** Cada consulta da leitura, na ordem em que sai: as tabelas que ela lê e, nas que a sustentam, o que a condição do índice tem de citar. */
    const CONSULTAS_DA_LEITURA: readonly { readonly tabelas: readonly string[]; readonly pelo: Readonly<Record<string, RegExp>> }[] = [
      { tabelas: ['vinculo'], pelo: { vinculo: /escola_id = .*ano_letivo_id = / } },
      { tabelas: ['usuario', 'vinculo'], pelo: { vinculo: /escola_id = .*turma_id = / } },
      { tabelas: ['artefato', 'atividade_aplicada'], pelo: { atividade_aplicada: /escola_id = .*turma_id = / } },
      // O acerto, em quatro leituras de uma tabela cada.
      { tabelas: ['entrega'], pelo: { entrega: /escola_id = .*turma_id = / } },
      { tabelas: ['atividade_aplicada'], pelo: { atividade_aplicada: /\bid = ANY/ } },
      { tabelas: ['artefato'], pelo: { artefato: /\bid = ANY/ } },
      { tabelas: ['correcao'], pelo: { correcao: /escola_id = .*entrega_id = / } },
      { tabelas: ['tentativa_atividade'], pelo: { tentativa_atividade: /escola_id = .*atividade_aplicada_id = / } },
      { tabelas: ['extensao_de_tempo'], pelo: { extensao_de_tempo: /escola_id = .*atividade_aplicada_id = / } },
      { tabelas: ['indisponibilidade', 'pulso_da_api'], pelo: { indisponibilidade: /fim > / } },
      { tabelas: ['artefato', 'atividade_aplicada', 'entrega'], pelo: { entrega: /escola_id = .*turma_id = / } },
      { tabelas: ['habilidade_bncc'], pelo: { habilidade_bncc: /codigo = / } },
    ]

    /** Toda tabela da escola entra por um índice cuja condição cita a escola (ou pelo id, com a escola no filtro), e as que sustentam a consulta, pelo que a recorta. */
    function conferirOPlano(nos: readonly No[], esperado: (typeof CONSULTAS_DA_LEITURA)[number], escolaId: string): void {
      const resumo = nos.map((no) => `${String(no['Node Type'])} ${String(no['Relation Name'] ?? '-')} ${String(no['Index Name'] ?? '-')} ${String(no['Index Cond'] ?? '')}`).join(' > ')
      const dasTabelas = nos.filter((no) => no['Relation Name'] !== undefined)
      expect([...new Set(dasTabelas.map((no) => String(no['Relation Name'])))].sort(), resumo).toEqual(esperado.tabelas)
      for (const no of dasTabelas) {
        const tabela = String(no['Relation Name'])
        const condicao = String(no['Index Cond'])
        const pelo = esperado.pelo[tabela]
        if (pelo !== undefined) expect(condicao, resumo).toMatch(pelo)
        if (SEM_ESCOLA.has(tabela)) continue
        expect(no['Index Name'], resumo).toBeDefined()
        const comAEscola = PELA_CHAVE_PRIMARIA.has(String(no['Index Name'])) ? String(no['Filter']) : condicao
        expect(comAEscola, resumo).toContain(`escola_id = '${escolaId}'`)
      }
    }

    it('45 alunos e 40 atividades de 20 questões: a duração é impressa, e cada consulta da leitura entra nas tabelas por índice que começa pela escola', async () => {
      const escola = await montarEscolaComAssistente(api, bancada)
      const [turma] = await sql<{ id: string }>('insert into turma (escola_id, ano_letivo_id, serie_id, nome) values ($1, $2, $3, $4) returning id', [escola.escolaId, escola.anoLetivoId, escola.serieId, `Turma sintética da medida ${randomUUID().slice(0, 8)}`])
      const turmaId = turma?.id ?? ''
      await vincularProfessor(bancada, escola, escola.professora.usuarioId, turmaId, escola.quimica)
      const cliente = await bancada.pool.connect()
      try {
        await cliente.query('begin')
        expect(await semearPiorCaso(cliente, escola, turmaId)).toEqual({ vinculos: ALUNOS, originais: ATIVIDADES, segundasChamadas: ATIVIDADES, enviadas: ATIVIDADES * 40, semEnvio: ATIVIDADES * ALUNOS, extensoes: ATIVIDADES * (ALUNOS + 1), lotes: ATIVIDADES, correcoes: ATIVIDADES * 40, quedas: 20 })
        for (const tabela of TODAS_AS_TABELAS) await cliente.query(`analyze ${tabela}`)

        const duracoes: number[] = []
        let consultas: Consulta[] = []
        for (let leitura = 0; leitura < 5; leitura += 1) {
          consultas = []
          const inicio = performance.now()
          const lida = await lerNaConexao(cliente, turmaId, escola, consultas)
          duracoes.push(Math.round(performance.now() - inicio))
          // Os 40 que têm correção: metade abaixo da metade nas dez habilidades. As 1.800 sem envio venceram o limite efetivo e são entrega.
          expect([lida.alunos.length, lida.alunos.flatMap((aluno) => aluno.motivos).filter((motivo) => motivo.tipo === 'abaixo_da_metade').length]).toEqual([20, 20 * HABILIDADES])
        }
        // **O tempo é impresso, sem asserção**: acima de 500 ms, a leitura pede índice (§7c).
        process.stdout.write(`[medida atencao 4.0] /atencao com ${String(ALUNOS)} alunos e ${String(ATIVIDADES)} atividades de ${String(QUESTOES)} questões: ${duracoes.join(', ')} ms\n`)

        // O plano: as tentativas, as entregas e os vínculos das outras escolas saem da transação, e o volume entra em toda tabela da junção.
        await tirarAsOutrasEscolas(cliente, escola.escolaId, ['entrega', 'tentativa_atividade', 'vinculo'])
        await semearVolumeDoPlano(cliente, { escolaId: escola.escolaId, anoLetivoId: escola.anoLetivoId, turmaId, disciplinaId: escola.quimica, autorId: escola.professora.usuarioId }, ['usuario', 'vinculo', 'artefato', 'atividade_aplicada', 'tentativa_atividade', 'entrega'])
        await semearVolumeDaLeitura(cliente, escola)
        for (const tabela of TODAS_AS_TABELAS) await cliente.query(`analyze ${tabela}`)
        await cliente.query('set local enable_seqscan = off')
        await cliente.query('set local enable_bitmapscan = off')
        // Uma consulta nova na leitura entra aqui com o plano dela.
        expect(consultas).toHaveLength(CONSULTAS_DA_LEITURA.length)
        for (const [indice, consulta] of consultas.entries()) {
          conferirOPlano(await nosDoPlano(cliente, consulta.texto, consulta.valores), CONSULTAS_DA_LEITURA[indice] as (typeof CONSULTAS_DA_LEITURA)[number], escola.escolaId)
        }
      } finally {
        await cliente.query('rollback')
        cliente.release()
      }
    }, 120_000)

    it('a ficha de um aluno no mesmo pior caso, com 800 contestações dele: a duração é impressa, e os tetos cortam só as contestações', async () => {
      const escola = await montarEscolaComAssistente(api, bancada)
      const [turma] = await sql<{ id: string }>('insert into turma (escola_id, ano_letivo_id, serie_id, nome) values ($1, $2, $3, $4) returning id', [escola.escolaId, escola.anoLetivoId, escola.serieId, `Turma sintética da medida ${randomUUID().slice(0, 8)}`])
      const turmaId = turma?.id ?? ''
      await vincularProfessor(bancada, escola, escola.professora.usuarioId, turmaId, escola.quimica)
      const cliente = await bancada.pool.connect()
      try {
        await cliente.query('begin')
        await semearPiorCaso(cliente, escola, turmaId)
        const { rows } = await cliente.query<{ aluno_id: string }>(`select aluno_id from correcao where escola_id = $1 and por_habilidade -> 0 ->> 'acertos' = '0' limit 1`, [escola.escolaId])
        const alunoId = rows[0]?.aluno_id ?? ''
        // O gabarito das cinco primeiras questões de cada atividade corrigido, e o aluno com uma contestação em cada questão das 40: um quarto aceito, um quarto recusado e a metade aberta.
        const corrigidas = await cliente.query(
          `insert into gabarito_corrigido (escola_id, ano_letivo_id, artefato_id, questao, alternativa, anterior, corrigido_por) select escola_id, ano_letivo_id, id, questao, 3, 0, criado_por from artefato, generate_series(1, 5) as questao where escola_id = $1 and turma_id = $2`,
          [escola.escolaId, turmaId],
        )
        const contestadas = await cliente.query(
          `insert into contestacao_de_questao (escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id, questao, alternativa, estado, decidida_por, decidida_em, justificativa, gabarito_corrigido_id)
           select a.escola_id, a.ano_letivo_id, a.id, $3, questao, 3,
             case questao % 4 when 1 then 'aceita' when 3 then 'recusada' else 'aberta' end, case when questao % 2 = 1 then a.aplicada_por end, case when questao % 2 = 1 then now() end,
             case when questao % 4 = 3 then 'Justificativa sintética da recusa' end, case when questao % 4 = 1 then gen_random_uuid() end
           from atividade_aplicada a, generate_series(1, $4::int) as questao where a.escola_id = $1 and a.turma_id = $2 and a.segunda_chamada_de is null`,
          [escola.escolaId, turmaId, alunoId, QUESTOES],
        )
        expect([corrigidas.rowCount, contestadas.rowCount]).toEqual([ATIVIDADES * 5, ATIVIDADES * QUESTOES])
        for (const tabela of [...TODAS_AS_TABELAS, 'contestacao_de_questao', 'gabarito_corrigido']) await cliente.query(`analyze ${tabela}`)

        const duracoes: number[] = []
        for (let leitura = 0; leitura < 5; leitura += 1) {
          const inicio = performance.now()
          const lida = await comoPessoa(escola, escola.professora, 'professor', () => new FichaService(bancoNaConexao(cliente, [])).read(turmaId, alunoId))
          duracoes.push(Math.round(performance.now() - inicio))
          expect([lida.porHabilidade.length, lida.porHabilidade[0]?.atividades.length, lida.entregas.length, lida.motivos.length, lida.contestacoes.length, lida.truncada]).toEqual([HABILIDADES, ATIVIDADES, ATIVIDADES, HABILIDADES, 700, true])
        }
        // **O tempo é impresso, sem asserção**, como o da lista.
        process.stdout.write(`[medida ficha 6.0] ficha com ${String(ALUNOS)} alunos, ${String(ATIVIDADES)} atividades de ${String(QUESTOES)} questões e ${String(ATIVIDADES * QUESTOES)} contestações: ${duracoes.join(', ')} ms\n`)
      } finally {
        await cliente.query('rollback')
        cliente.release()
      }
    }, 120_000)

    it('a evolução da turma no mesmo pior caso: a duração é impressa, e nenhum teto corta', async () => {
      const escola = await montarEscolaComAssistente(api, bancada)
      const [turma] = await sql<{ id: string }>('insert into turma (escola_id, ano_letivo_id, serie_id, nome) values ($1, $2, $3, $4) returning id', [escola.escolaId, escola.anoLetivoId, escola.serieId, `Turma sintética da medida ${randomUUID().slice(0, 8)}`])
      const turmaId = turma?.id ?? ''
      await vincularProfessor(bancada, escola, escola.professora.usuarioId, turmaId, escola.quimica)
      const cliente = await bancada.pool.connect()
      try {
        await cliente.query('begin')
        await semearPiorCaso(cliente, escola, turmaId)
        for (const tabela of TODAS_AS_TABELAS) await cliente.query(`analyze ${tabela}`)

        const duracoes: number[] = []
        for (let leitura = 0; leitura < 5; leitura += 1) {
          const inicio = performance.now()
          const lida = await comoPessoa(escola, escola.professora, 'professor', () => new EvolucaoService(bancoNaConexao(cliente, [])).read(turmaId))
          duracoes.push(Math.round(performance.now() - inicio))
          // Os 40 que têm correção em cada uma das 40 atividades, metade abaixo da metade nas dez habilidades.
          expect([lida.lotesAprovados, lida.porHabilidade.length, lida.porHabilidade[0]?.atividades.length, lida.porHabilidade[0]?.alunosCorrigidos, lida.porHabilidade[0]?.alunosAbaixoDaMetade, lida.truncada]).toEqual([ATIVIDADES, HABILIDADES, ATIVIDADES, 40, 20, false])
        }
        // **O tempo é impresso, sem asserção**, como o da lista.
        process.stdout.write(`[medida evolucao 7.0] /evolucao com ${String(ALUNOS)} alunos e ${String(ATIVIDADES)} atividades de ${String(QUESTOES)} questões: ${duracoes.join(', ')} ms\n`)
      } finally {
        await cliente.query('rollback')
        cliente.release()
      }
    }, 120_000)

    /** Quantas linhas um plano executado (`explain analyze`) tocou: as devolvidas e as descartadas por filtro ou por junção, em cada passada de cada nó. */
    function linhasTocadas(no: No): number {
      const numero = (chave: string): number => Number(no[chave] ?? 0)
      const doNo = (numero('Actual Rows') + numero('Rows Removed by Filter') + numero('Rows Removed by Join Filter')) * numero('Actual Loops')
      return ((no['Plans'] as No[] | undefined) ?? []).reduce((soma, filho) => soma + linhasTocadas(filho), doNo)
    }

    /** Linhas de uma escola que não existe nas tabelas do acerto. Com o `analyze` depois delas e antes da escola medida, o banco conhece as tabelas cheias e não conhece a escola. */
    async function semearOutraEscola(cliente: Conexao, escola: EscolaComAssistente, turmaId: string): Promise<void> {
      const onde = { escolaId: randomUUID(), anoLetivoId: randomUUID(), turmaId, disciplinaId: escola.quimica, autorId: escola.professora.usuarioId }
      await semearVolumeDoPlano(cliente, onde, ['artefato', 'atividade_aplicada', 'entrega'])
      const correcoes = await cliente.query(
        `insert into correcao (escola_id, ano_letivo_id, entrega_id, atividade_aplicada_id, aluno_id, acertos, total, em_branco, por_habilidade) select $1, $2, gen_random_uuid(), gen_random_uuid(), gen_random_uuid(), 1, 2, 0, '[]' from generate_series(1, $3::int)`,
        [onde.escolaId, onde.anoLetivoId, LINHAS_DE_FORA],
      )
      expect(correcoes.rowCount).toBe(LINHAS_DE_FORA)
    }

    /** As linhas que as consultas lidas tocam (`explain analyze` de cada uma), cobrando no texto de cada uma a escola e o ano. */
    async function tocadasNasConsultas(cliente: PoolClient, escola: EscolaComAssistente, consultas: readonly Consulta[]): Promise<number> {
      let tocadas = 0
      for (const { texto, valores } of consultas) {
        expect(texto).toMatch(/"escola_id" = \$\d+/)
        expect(texto).toMatch(/"ano_letivo_id" = \$\d+/)
        expect(valores).toEqual(expect.arrayContaining([escola.escolaId, escola.anoLetivoId]))
        const { rows } = await cliente.query<{ 'QUERY PLAN': { Plan: No }[] }>(`explain (analyze, format json) ${texto}`, valores)
        const plano = rows[0]?.['QUERY PLAN'][0]?.Plan
        if (plano === undefined) throw new Error('o explain não devolveu plano')
        tocadas += linhasTocadas(plano)
      }
      return tocadas
    }

    /** A turma do pior caso numa escola que o banco ainda não conhece: as outras escolas entram, o `analyze` roda e só então a turma medida é semeada, na transação que o `ler` recebe e que se desfaz depois dele. */
    async function naEscolaForaDaEstatistica(ler: (conexao: { readonly cliente: PoolClient; readonly escola: EscolaComAssistente; readonly turmaId: string; readonly preso: Database; readonly consultas: Consulta[] }) => Promise<void>): Promise<void> {
      const escola = await montarEscolaComAssistente(api, bancada)
      const [turma] = await sql<{ id: string }>('insert into turma (escola_id, ano_letivo_id, serie_id, nome) values ($1, $2, $3, $4) returning id', [escola.escolaId, escola.anoLetivoId, escola.serieId, `Turma sintética da medida ${randomUUID().slice(0, 8)}`])
      const turmaId = turma?.id ?? ''
      const cliente = await bancada.pool.connect()
      try {
        await cliente.query('begin')
        // A varredura fica ligada (`enable_seqscan`) de propósito: se o planejador passar a varrer a `correcao` inteira, o vermelho é o certo. Não o conserte desligando a varredura.
        await semearOutraEscola(cliente, escola, turmaId)
        // A estatística é tirada antes de os lotes entrarem, e o que a transação grava o autovacuum não vê: é a escola que acabou de aprovar os primeiros lotes.
        for (const tabela of TODAS_AS_TABELAS) await cliente.query(`analyze ${tabela}`)
        await semearPiorCaso(cliente, escola, turmaId)
        const consultas: Consulta[] = []
        const preso = drizzle({ client: cliente, casing: 'snake_case', logger: { logQuery: (texto, valores) => consultas.push({ texto, valores }) } }) as unknown as Database
        await ler({ cliente, escola, turmaId, preso, consultas })
      } finally {
        await cliente.query('rollback')
        cliente.release()
      }
    }

    it('o desempenho da turma se lê em proporção ao número de correções, com a escola ainda fora da estatística do banco, e cada consulta presa à escola e ao ano', async () => {
      await naEscolaForaDaEstatistica(async ({ cliente, escola, turmaId, preso, consultas }) => {
        const ler = (disciplinas: 'todas' | readonly string[]) => comoPessoa(escola, escola.professora, 'professor', () => new AtencaoRepository(preso).acertosPorAlunoEHabilidade(turmaId, disciplinas))

        const daProfessora = await ler([escola.quimica])
        const daCoordenacao = await ler('todas')

        // Os 40 que têm correção, nas 10 habilidades, nas duas leituras.
        expect([daProfessora.length, daCoordenacao.length]).toEqual([40 * HABILIDADES, 40 * HABILIDADES])
        // Em proporção: poucas linhas por correção, somadas as duas leituras. A junção em laços aninhados tocava mais de mil por correção.
        expect(await tocadasNasConsultas(cliente, escola, consultas)).toBeLessThan(40 * ATIVIDADES * 3)
      })
    }, 120_000)

    it('com muitas correções de outras turmas da mesma escola, ainda fora da estatística, o acerto da turma cresce em linha com as correções da escola, e nada das outras entra', async () => {
      const [outrosLotes, porLote] = [1000, 40]
      await naEscolaForaDaEstatistica(async ({ cliente, escola, turmaId, preso, consultas }) => {
        const outras = await cliente.query(
          `with lotes as (insert into entrega (escola_id, ano_letivo_id, turma_id, funcao, tipo, atividade_aplicada_id, estado, decidida_por, decidida_em)
             select $1, $2, gen_random_uuid(), 'correcao_de_objetiva', 'lote_de_correcao', gen_random_uuid(), 'aprovada', $3, now() from generate_series(1, $4::int) returning id, atividade_aplicada_id)
           insert into correcao (escola_id, ano_letivo_id, entrega_id, atividade_aplicada_id, aluno_id, acertos, total, em_branco, por_habilidade)
           select $1, $2, id, atividade_aplicada_id, gen_random_uuid(), 1, 2, 0, '[{"codigo":"EF07MA01","acertos":1,"total":2}]' from lotes, generate_series(1, $5::int)`,
          [escola.escolaId, escola.anoLetivoId, escola.professora.usuarioId, outrosLotes, porLote],
        )
        expect(outras.rowCount).toBe(outrosLotes * porLote)
        const ler = (alunoId?: string) => comoPessoa(escola, escola.professora, 'professor', () => new AtencaoRepository(preso).acertos(turmaId, [escola.quimica], alunoId))

        const daTurma = await ler()
        const doAluno = await ler(daTurma[0]?.alunoId)

        expect([daTurma.length, doAluno.length]).toEqual([40 * HABILIDADES * ATIVIDADES, HABILIDADES * ATIVIDADES])
        // A leitura da `correcao` pode entrar por um índice que só tem a escola na condição e filtrar os lotes: o custo é o das correções da escola, uma vez, e não o produto delas pelos lotes.
        expect(await tocadasNasConsultas(cliente, escola, consultas)).toBeLessThan((40 * ATIVIDADES + outrosLotes * porLote) * 2)
      })
    }, 120_000)

    it('o acerto se lê em proporção ao número de correções, com a escola ainda fora da estatística do banco, e cada consulta presa à escola e ao ano', async () => {
      await naEscolaForaDaEstatistica(async ({ cliente, escola, turmaId, preso, consultas }) => {
        const ler = (alunoId?: string) => comoPessoa(escola, escola.professora, 'professor', () => new AtencaoRepository(preso).acertos(turmaId, [escola.quimica], alunoId))

        const daTurma = await ler()
        const doAluno = await ler(daTurma[0]?.alunoId)

        // Os 40 que têm correção, nas 10 habilidades de cada uma das 40 atividades; e a leitura da ficha, de um deles.
        expect([daTurma.length, doAluno.length]).toEqual([40 * HABILIDADES * ATIVIDADES, HABILIDADES * ATIVIDADES])
        // Em proporção: poucas linhas por correção, somadas a leitura da turma e a do aluno. A junção em laços aninhados tocava mais de mil por correção.
        expect(await tocadasNasConsultas(cliente, escola, consultas)).toBeLessThan(40 * ATIVIDADES * 3)
      })
    }, 120_000)
  })

  describe('o acerto como o repository o lê', () => {
    interface AcertoSemeado {
      readonly cliente: PoolClient
      readonly escola: EscolaComAssistente
      readonly turmaId: string
      readonly outraTurma: string
      readonly semLote: string
      readonly primeira: string
      readonly segundo: string
      readonly original: string
      readonly adaptada: string
      readonly outra: string
      readonly deFisica: string
      readonly loteDeFisica: string
      readonly autor: string
    }

    /** Uma turma com lotes aprovados em Química (original, adaptada e outra) e em Física, um pendente, um rejeitado e um substituído, o de outra turma e o de outra escola: tudo numa transação que se desfaz depois do `ler`. */
    async function comOAcertoSemeado(ler: (semeado: AcertoSemeado) => Promise<void>): Promise<void> {
      const escola = await montarEscolaComAssistente(api, bancada)
      const novaTurmaId = async () => {
        const [turma] = await sql<{ id: string }>('insert into turma (escola_id, ano_letivo_id, serie_id, nome) values ($1, $2, $3, $4) returning id', [escola.escolaId, escola.anoLetivoId, escola.serieId, `Turma sintética do acerto ${randomUUID().slice(0, 8)}`])
        return turma?.id ?? ''
      }
      const [turmaId, outraTurma, semLote] = [await novaTurmaId(), await novaTurmaId(), await novaTurmaId()]
      const [primeira, segundo] = [randomUUID(), randomUUID()]
      const cliente = await bancada.pool.connect()
      try {
        await cliente.query('begin')
        // Sem chaves estrangeiras e sem gatilhos, só nesta transação desfeita: basta para fixar o que o repository soma. O caminho com eles é o dos casos que passam pelos services, e o escopo em cada consulta é cobrado no texto dela, no caso da
        // leitura em proporção. Não copie para um caso que precise provar uma regra do banco.
        await cliente.query('set local session_replication_role = replica')
        const autor = escola.professora.usuarioId
        const atividade = async (turma: string, disciplinaId: string, origemId: string | null = null, escolaId: string = escola.escolaId): Promise<string> => {
          const id = randomUUID()
          await cliente.query(`insert into artefato (id, escola_id, ano_letivo_id, turma_id, disciplina_id, tipo, titulo, conteudo, origem_id, criado_por) values ($1, $2, $3, $4, $5, 'atividade_objetiva', 'Atividade sintética do acerto', $6, $7, $8)`, [id, escolaId, escola.anoLetivoId, turma, disciplinaId, JSON.stringify({ tipo: 'atividade_objetiva', ...(origemId === null ? {} : { adaptacao: { tipos: ['fonte_ampliada'] } }) }), origemId, autor])
          return id
        }
        const lote = async (turma: string, artefatoId: string, estado: 'aprovada' | 'pendente' | 'rejeitada' | 'substituida', correcoes: readonly (readonly [string, readonly (readonly [string | null, number, number])[]])[], escolaId: string = escola.escolaId): Promise<string> => {
          const [aplicacao, entregaId] = [randomUUID(), randomUUID()]
          await cliente.query(`insert into atividade_aplicada (id, escola_id, ano_letivo_id, turma_id, artefato_id, avaliativa, estado, aplicada_por, encerrada_em) values ($1, $2, $3, $4, $5, false, 'encerrada', $6, now())`, [aplicacao, escolaId, escola.anoLetivoId, turma, artefatoId, autor])
          const decidido = estado !== 'pendente'
          await cliente.query(`insert into entrega (id, escola_id, ano_letivo_id, turma_id, funcao, tipo, atividade_aplicada_id, estado, decidida_por, decidida_em, justificativa) values ($1, $2, $3, $4, 'correcao_de_objetiva', 'lote_de_correcao', $5, $6, $7, $8, $9)`, [entregaId, escolaId, escola.anoLetivoId, turma, aplicacao, estado, decidido ? autor : null, decidido ? new Date() : null, estado === 'rejeitada' ? 'Justificativa sintética da rejeição' : null])
          for (const [alunoId, partes] of correcoes) {
            await cliente.query(`insert into correcao (escola_id, ano_letivo_id, entrega_id, atividade_aplicada_id, aluno_id, acertos, total, em_branco, por_habilidade) values ($1, $2, $3, $4, $5, 0, 20, 0, $6)`, [escolaId, escola.anoLetivoId, entregaId, aplicacao, alunoId, JSON.stringify(partes.map(([codigo, acertos, total]) => ({ codigo, acertos, total })))])
          }
          return entregaId
        }
        const original = await atividade(turmaId, escola.quimica)
        const adaptada = await atividade(turmaId, escola.quimica, original)
        const outra = await atividade(turmaId, escola.quimica)
        const deFisica = await atividade(turmaId, escola.fisica)
        // Os códigos entram fora da ordem, e o sem habilidade no meio.
        await lote(turmaId, original, 'aprovada', [[primeira, [['EF07MA02', 1, 2], [null, 0, 1], ['EF07MA01', 1, 2]]], [segundo, [['EF07MA01', 2, 2]]]])
        await lote(turmaId, adaptada, 'aprovada', [[primeira, [['EF07MA01', 0, 3]]]])
        await lote(turmaId, outra, 'aprovada', [[primeira, [['EM13CNT101', 1, 1], ['EF07MA01', 4, 4]]]])
        await lote(turmaId, outra, 'pendente', [[primeira, [['EF07MA01', 0, 9]]]])
        await lote(turmaId, outra, 'rejeitada', [[primeira, [['EF07MA01', 0, 11]]]])
        await lote(turmaId, outra, 'substituida', [[primeira, [['EF07MA01', 0, 13]]]])
        const loteDeFisica = await lote(turmaId, deFisica, 'aprovada', [[primeira, [['EF07MA01', 0, 7]]]])
        await lote(outraTurma, await atividade(outraTurma, escola.quimica), 'aprovada', [[primeira, [['EF07MA01', 0, 5]]]])
        // O lote de outra escola com a mesma turma, disciplina, ano e aluno: nada dele entra. Ele prova as quatro leituras juntas, porque a linha dele só apareceria sem o `escola_id` nas quatro; cada uma é cobrada no texto da consulta, nos casos da leitura em proporção.
        const outraEscola = randomUUID()
        await lote(turmaId, await atividade(turmaId, escola.quimica, null, outraEscola), 'aprovada', [[primeira, [['EF07MA01', 0, 8]]]], outraEscola)
        await ler({ cliente, escola, turmaId, outraTurma, semLote, primeira, segundo, original, adaptada, outra, deFisica, loteDeFisica, autor })
      } finally {
        await cliente.query('rollback')
        cliente.release()
      }
    }

    it('soma por aluno, habilidade e atividade só o lote aprovado da turma nas disciplinas dadas, na ordem do código, com a questão sem habilidade no fim', async () => {
      await comOAcertoSemeado(async ({ cliente, escola, turmaId, outraTurma, semLote, primeira, segundo, original, adaptada, outra, deFisica, loteDeFisica, autor }) => {
        const consultas: { readonly texto: string; readonly valores: unknown[] }[] = []
        const preso = drizzle({ client: cliente, casing: 'snake_case', logger: { logQuery: (texto, valores) => consultas.push({ texto, valores }) } }) as unknown as Database
        const ler = (turma: string, disciplinas: readonly string[], alunoId?: string) => comoPessoa(escola, escola.professora, 'professor', () => new AtencaoRepository(preso).acertos(turma, disciplinas, alunoId))
        const linha = (alunoId: string, codigo: string | null, atividadeId: string, acertos: number, total: number) => ({ alunoId, codigo, atividadeId, acertos, total })

        const deQuimica = await ler(turmaId, [escola.quimica])

        // A correção da disciplina que não foi pedida não é nem lida: o lote dela não vai à leitura das correções.
        const daCorrecao = consultas.find((consulta) => consulta.texto.includes('from "correcao"'))
        expect(daCorrecao?.valores).toEqual(expect.arrayContaining([escola.escolaId]))
        expect(daCorrecao?.valores).not.toContain(loteDeFisica)
        expect(deQuimica.map((acerto) => acerto.codigo)).toEqual(['EF07MA01', 'EF07MA01', 'EF07MA01', 'EF07MA02', 'EM13CNT101', null])
        const esperadas = [linha(primeira, 'EF07MA01', original, 1, 5), linha(segundo, 'EF07MA01', original, 2, 2), linha(primeira, 'EF07MA01', outra, 4, 4), linha(primeira, 'EF07MA02', original, 1, 2), linha(primeira, 'EM13CNT101', outra, 1, 1), linha(primeira, null, original, 0, 1)]
        expect(deQuimica).toHaveLength(esperadas.length)
        expect(deQuimica).toEqual(expect.arrayContaining(esperadas))
        expect(await ler(turmaId, [escola.quimica], segundo)).toEqual([linha(segundo, 'EF07MA01', original, 2, 2)])
        expect(await ler(turmaId, [escola.fisica])).toEqual([linha(primeira, 'EF07MA01', deFisica, 0, 7)])
        consultas.length = 0
        // Com lote aprovado só noutra disciplina, as correções nem são lidas.
        expect(await ler(outraTurma, [escola.fisica])).toEqual([])
        expect(consultas).toHaveLength(3)
        // A versão adaptada aprovada é entrega da turma, e não é lote.
        await cliente.query(`insert into entrega (escola_id, ano_letivo_id, turma_id, funcao, tipo, artefato_id, estado, decidida_por, decidida_em) values ($1, $2, $3, 'adaptacao', 'versao_adaptada', $4, 'aprovada', $5, now())`, [escola.escolaId, escola.anoLetivoId, semLote, adaptada, autor])
        consultas.length = 0
        // Sem lote aprovado na turma, nada mais é lido.
        expect(await ler(semLote, [escola.quimica])).toEqual([])
        expect(consultas).toHaveLength(1)
      })
    })

    it('o desempenho soma por aluno e habilidade, entre as atividades, só o lote aprovado: o pendente, o rejeitado e o substituído não entram, nem na leitura de uma disciplina, nem na de duas, nem na de todas', async () => {
      await comOAcertoSemeado(async ({ cliente, escola, turmaId, primeira, segundo }) => {
        const preso = drizzle({ client: cliente, casing: 'snake_case' }) as unknown as Database
        const ler = (disciplinas: 'todas' | readonly string[]) => comoPessoa(escola, escola.professora, 'professor', () => new AtencaoRepository(preso).acertosPorAlunoEHabilidade(turmaId, disciplinas))
        const linha = (alunoId: string, codigo: string | null, acertos: number, total: number) => ({ alunoId, codigo, acertos, total })
        const semFisica = [linha(segundo, 'EF07MA01', 2, 2), linha(primeira, 'EF07MA02', 1, 2), linha(primeira, 'EM13CNT101', 1, 1), linha(primeira, null, 0, 1)]

        const daProfessora = await ler([escola.quimica])
        const comAsDuas = await ler([escola.quimica, escola.fisica])
        const daCoordenacao = await ler('todas')

        // Em Química, a original, a adaptada e a outra aprovada: 5 de 9. O pendente (0 de 9), o rejeitado (0 de 11) e o substituído (0 de 13) não entram, nem o de Física.
        expect(daProfessora).toHaveLength(semFisica.length + 1)
        expect(daProfessora).toEqual(expect.arrayContaining([linha(primeira, 'EF07MA01', 5, 9), ...semFisica]))
        // Com as duas disciplinas na lista (a professora que leciona as duas) e com todas, entra o aprovado de Física (0 de 7), e os outros continuam fora.
        for (const lidas of [comAsDuas, daCoordenacao]) {
          expect(lidas).toHaveLength(semFisica.length + 1)
          expect(lidas).toEqual(expect.arrayContaining([linha(primeira, 'EF07MA01', 5, 16), ...semFisica]))
        }
      })
    })

    it('o desempenho da turma é lido numa transação repeatable read', async () => {
      const escola = await montarEscolaComAssistente(api, bancada)
      const consultas: string[] = []
      const comRegistro = drizzle({ client: bancada.pool, casing: 'snake_case', logger: { logQuery: (consulta) => consultas.push(consulta) } }) as unknown as Database

      await comoPessoa(escola, escola.professora, 'professor', () => new DesempenhoService(comRegistro).read(escola.turma, {}))

      expect([consultas[0], consultas.at(-1)]).toEqual(['begin isolation level repeatable read', 'commit'])
    })
  })
})
