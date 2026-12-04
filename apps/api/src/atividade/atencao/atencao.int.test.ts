import type { Database } from '@educa/core'
import { atencaoDaTurmaResponseSchema, descricaoParaOModelo, type ConteudoDeAtividade, type MotivoDeAtencao } from '@educa/shared'
import { drizzle } from 'drizzle-orm/node-postgres'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { MedidorDeTeste } from '../../../../../tools/testes/metricas.ts'
import { alunosComSessao, aplicarAtividade, aprovarOLote, conteudoDeTeste, criarAtividade, criarVersaoAdaptada, encerrarAtividade, GABARITO_DE_TESTE, HABILIDADE_DAS_DUAS_ULTIMAS, HABILIDADE_DAS_TRES_PRIMEIRAS, responderProva, rotasDaAtividade, type RotasDaAtividade } from '../../../test/atividade.fixture.js'
import { comoPessoa, montarEscolaComAssistente, vincularProfessor, type EscolaComAssistente } from '../../../test/escola-assistente.fixture.js'
import { SessaoFixtures, type TestSessao } from '../../../test/sessao.fixture.js'
import { subirApi, type TestApi } from '../../../test/test-api.js'
import { esperarNaTrava } from '../../../test/write-block-trigger.js'
import { AtencaoService } from './atencao.service.js'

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

    it('o repository e o service da atenção não leem o sinal do Tutor, a mensagem do Tutor nem a saída da aba, nem o repository do desempenho que o service usa', () => {
      for (const arquivo of ['atencao.repository.ts', 'atencao.service.ts', '../desempenho/desempenho.repository.ts']) {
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

    /** As consultas que o service manda ao banco ao ler a turma, como a professora. */
    async function consultasDaLeitura(turma: Turma): Promise<string[]> {
      const consultas: string[] = []
      const banco = drizzle({ client: bancada.pool, casing: 'snake_case', logger: { logQuery: (consulta) => consultas.push(consulta) } }) as unknown as Database
      await comoPessoa(a, a.professora, 'professor', () => new AtencaoService(banco).read(turma.id))
      return consultas
    }

    it('os fatos são lidos numa transação repeatable read, read only', async () => {
      const consultas = await consultasDaLeitura(await novaTurma([]))
      expect([consultas[0], consultas.at(-1)]).toEqual(['begin isolation level repeatable read read only', 'commit'])
    })

    it('a turma sem aplicação não consulta as tentativas', async () => {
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
})
