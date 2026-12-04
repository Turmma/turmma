import { createPool, GabaritoRepository, runInContext, type DatabasePool, type RequestContext } from '@educa/core'
import { CicloDeVidaService } from '@educa/core/ciclo-de-vida'
import { contestacaoDoAlunoSchema, meuDiagnosticoResponseSchema, type PapelDeUsuario } from '@educa/shared'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { urlDoBancoDeTeste } from '../../../../../tools/testes/integracao.setup.ts'
import { MedidorDeTeste } from '../../../../../tools/testes/metricas.ts'
import { alunosComSessao, aplicarAtividade, aprovarOLote, conteudoDeTeste, criarAtividade, encerrarAtividade, GABARITO_DE_TESTE, responderProva, rotasDaAtividade, type RotasDaAtividade } from '../../../test/atividade.fixture.js'
import { montarEscolaComAssistente, NOME_DA_PROFESSORA_DE_TESTE, vincularProfessor, type EscolaComAssistente } from '../../../test/escola-assistente.fixture.js'
import { atividadeNasTresTurmas, montarTresTurmas, type TresTurmas } from '../../../test/gabarito.fixture.js'
import { SessaoFixtures, type TestSessao } from '../../../test/sessao.fixture.js'
import { subirApi, type RespostaHttp, type TestApi } from '../../../test/test-api.js'
import { aguardar, esperarNaTrava, WriteBlockTrigger } from '../../../test/write-block-trigger.js'
import { MinhaAtividadeRepository } from '../minha-atividade/minha-atividade.repository.js'
import { ContestacaoRepository } from './contestacao.repository.js'

/**
 * O aluno contesta uma questão marcando a alternativa que acha certa (correcao-e-atencao, 7.0; PRD, RF3; Tech Spec, seções 3, 4, 5.5 e 7c; `cenarios.md` §1 a §3). Alunos sintéticos; o gabarito de teste é A, B, C, D, A.
 */
describe('o aluno contesta uma questão', () => {
  const bancada = new SessaoFixtures()
  const medidor = new MedidorDeTeste()
  const linhasDeLog: string[] = []
  let api: TestApi
  let rotas: RotasDaAtividade
  let a: TresTurmas
  let b: EscolaComAssistente
  /** O pool dos gatilhos e das conferências: cada gatilho armado segura uma conexão, e a bancada só tem duas. */
  let apoio: DatabasePool

  const NOME_DA_ALUNA = 'Aluna Sintética Iara Mota'
  const NOME_DO_ALUNO = 'Aluno Sintético Joel Reis'
  const NOME_DO_OUTRO = 'Aluno Sintético Kaio Lins'
  const NAO_ENCONTRADO = { status: 404, codigo: 'NAO_ENCONTRADO' }
  const ENTRADA_INVALIDA = { status: 400, codigo: 'ENTRADA_INVALIDA' }
  const JA_CONTESTADA = { status: 409, codigo: 'JA_CONTESTADA' }
  const LIMITE = { status: 429, codigo: 'LIMITE_EXCEDIDO' }
  const CRIADA = { status: 201, codigo: undefined }
  /** A lista de teste com a questão 3 em B. */
  const GABARITO_COM_A_TRES_EM_B = [0, 1, 1, 3, 0] as const

  const sql = async <Row extends Record<string, unknown>>(texto: string, valores: unknown[] = []): Promise<Row[]> => (await bancada.pool.query(texto, valores)).rows as Row[]
  const erro = (resposta: RespostaHttp) => ({ status: resposta.status, codigo: resposta.corpo.erro?.codigo })
  const contexto = (escolaId: string, anoLetivoId: string, sessao: TestSessao, papel: PapelDeUsuario = 'aluno'): RequestContext => ({ requisicaoId: randomUUID(), escolaId, usuarioId: sessao.usuarioId, papel, sessaoId: sessao.sessaoId, anoLetivoId })

  const contestar = (sessao: TestSessao, id: string, corpo: unknown) => rotas.pedir(sessao, 'POST', `/v1/atividades-aplicadas/${id}/contestacoes`, corpo)
  const contesta = (sessao: TestSessao, id: string, questao: number, alternativa: number) => contestar(sessao, id, { questao, alternativa })
  /** A mesma chamada com a resposta crua, para o caso que lê cabeçalho. */
  const contestaComCabecalhos = async (sessao: TestSessao, id: string, questao: number, alternativa: number) =>
    fetch(`${api.url}/v1/atividades-aplicadas/${id}/contestacoes`, { method: 'POST', headers: { Authorization: `Bearer ${await sessao.tokenNovo()}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ questao, alternativa }) })
  /** Contesta e confere o 201 com o contrato (estrito: nada além dele, em particular quem decidiu). */
  const contestada = async (sessao: TestSessao, id: string, questao: number, alternativa: number) => {
    const resposta = await contesta(sessao, id, questao, alternativa)
    expect(erro(resposta)).toEqual(CRIADA)
    return contestacaoDoAlunoSchema.parse(resposta.corpo)
  }
  const corrigir = async (sessao: TestSessao, id: string, questao: number, alternativa: number) => {
    const resposta = await rotas.pedir(sessao, 'POST', `/v1/atividades-aplicadas/${id}/gabarito`, { questao, alternativa })
    expect(erro(resposta)).toEqual({ status: 200, codigo: undefined })
  }

  interface Contestacao extends Record<string, unknown> {
    id: string
    escola_id: string
    ano_letivo_id: string
    aluno_id: string
    questao: number
    alternativa: number
    estado: string
    criada_em: Date
    decidida_por: string | null
    decidida_em: Date | null
    gabarito_corrigido_id: string | null
    justificativa: string | null
  }
  const contestacoesDe = (aplicacaoId: string) => sql<Contestacao>('select * from contestacao_de_questao where atividade_aplicada_id = $1 order by id', [aplicacaoId])
  const daqui = async (aplicacaoId: string, aluno: TestSessao, questao: number) => (await contestacoesDe(aplicacaoId)).find((linha) => linha.aluno_id === aluno.usuarioId && linha.questao === questao)
  const registrosDe = (artefatoId: string) => sql<{ id: string; questao: number; alternativa: number; corrigido_por: string }>('select id, questao, alternativa, corrigido_por from gabarito_corrigido where artefato_id = $1 order by id', [artefatoId])

  /** Uma atividade nova no 2ºB da escola, respondida pelos alunos dados (todos marcam o mesmo) e encerrada: o lote nasce pendente. */
  async function encerrada(escola: EscolaComAssistente, alunos: readonly TestSessao[], gabarito: readonly number[] = GABARITO_DE_TESTE) {
    const artefatoId = await criarAtividade(bancada, escola, { conteudo: conteudoDeTeste(escola.materialId, `Lista sintética ${randomUUID()}`, gabarito) })
    const id = await aplicarAtividade(rotas, escola.professora, artefatoId, escola.turma)
    for (const aluno of alunos) await responderProva(rotas, aluno, id, [0, 3, 2, 3, 0])
    const entregaId = await encerrarAtividade(rotas, escola.professora, id)
    if (entregaId === null) throw new Error('o lote não nasceu')
    return { id, artefatoId, entregaId }
  }

  /** A mesma, com o lote aprovado: o resultado que o aluno lê. */
  async function aprovada(escola: EscolaComAssistente, alunos: readonly TestSessao[], gabarito: readonly number[] = GABARITO_DE_TESTE) {
    const atividade = await encerrada(escola, alunos, gabarito)
    await aprovarOLote(rotas, escola.professora, atividade.id)
    return atividade
  }

  /** Alunos novos no 2ºB: o balde de 30 por minuto é por aluno, e o caso que mede ou muda o vínculo não mexe nos outros. */
  const alunosNovos = (escola: EscolaComAssistente, nomes: readonly string[] = [NOME_DA_ALUNA]) => alunosComSessao(bancada, escola, escola.turma, nomes)

  /** O pedido em andamento, com a marca de que já respondeu. */
  function acompanhado(pedido: Promise<RespostaHttp>) {
    const marca = { respondeu: false, resposta: pedido }
    void pedido.finally(() => (marca.respondeu = true))
    return marca
  }

  /** Espera o segundo pedido ou responder, ou parar numa trava (dois processos esperando, contando o que está parado no gatilho): sem prazo de relógio. */
  const respondeuOuEsperou = (pedido: { respondeu: boolean }) =>
    aguardar(async () => {
      if (pedido.respondeu) return true
      const { rows } = await apoio.query<{ total: number }>(`select count(*)::int as total from pg_stat_activity where datname = current_database() and pid <> pg_backend_pid() and wait_event_type = 'Lock'`)
      return (rows[0]?.total ?? 0) >= 2
    }, 'o segundo pedido responder ou esperar a trava')

  beforeAll(async () => {
    apoio = createPool({ url: urlDoBancoDeTeste(), maximoConexoes: 5, timeoutConexaoMs: 5_000, timeoutConsultaMs: 30_000 }, () => undefined)
    // Os limites por usuário e por escola do F0 vêm altos: o teste prova a contestação e o balde dela (`rl:contestacao`), não o rate limit geral.
    api = await subirApi(medidor.medidor, { ambiente: { LIMITE_REQ_USUARIO_MIN: '2000', LIMITE_REQ_ESCOLA_MIN: '2000' } }, linhasDeLog)
    rotas = rotasDaAtividade(api)
    a = await montarTresTurmas(api, bancada)
    b = await montarEscolaComAssistente(api, bancada)
  })

  afterAll(async () => {
    await api.app.close()
    await apoio.end()
    await bancada.fechar()
  })

  describe('no resultado aprovado', () => {
    it('contesta a questão 3 marcando a C, com o gabarito em B: 201, `aberta`, sem quem decidiu; a segunda, marcando a D, é `JA_CONTESTADA` e a linha segue em C; outra questão e outro aluno passam', async () => {
      const { escola } = a
      const [aluna, colega] = (await alunosNovos(escola, [NOME_DA_ALUNA, NOME_DO_ALUNO])) as [TestSessao, TestSessao]
      const { id } = await aprovada(escola, [aluna, colega], GABARITO_COM_A_TRES_EM_B)

      const resposta = await contestada(aluna, id, 3, 2)

      const gravada = await daqui(id, aluna, 3)
      expect(resposta).toEqual({ questao: 3, alternativa: 2, estado: 'aberta', situacao: 'aberta', justificativa: null, criadaEm: gravada?.criada_em.toISOString(), decididaEm: null })
      expect(gravada).toMatchObject({ escola_id: escola.escolaId, ano_letivo_id: escola.anoLetivoId, aluno_id: aluna.usuarioId, questao: 3, alternativa: 2, estado: 'aberta', decidida_por: null, decidida_em: null, gabarito_corrigido_id: null, justificativa: null })

      expect(erro(await contesta(aluna, id, 3, 3))).toEqual(JA_CONTESTADA)
      expect(await contestacoesDe(id)).toEqual([gravada])

      await contestada(aluna, id, 1, 1)
      await contestada(colega, id, 3, 3)
      expect((await contestacoesDe(id)).map((linha) => [linha.aluno_id, linha.questao, linha.alternativa])).toEqual([[aluna.usuarioId, 3, 2], [aluna.usuarioId, 1, 1], [colega.usuarioId, 3, 3]])
    })

    it('a resposta sai com `no-store`', async () => {
      const { escola } = a
      const [aluna] = (await alunosNovos(escola)) as [TestSessao]
      const { id } = await aprovada(escola, [aluna])

      const resposta = await contestaComCabecalhos(aluna, id, 1, 1)

      expect([resposta.status, resposta.headers.get('cache-control')]).toEqual([201, 'no-store'])
    })

    it('a alternativa do gabarito, a alternativa fora de A a D, a questão que a atividade não tem e a chave a mais: `ENTRADA_INVALIDA`, nada gravado', async () => {
      const { escola } = a
      const [aluna] = (await alunosNovos(escola)) as [TestSessao]
      const { id } = await aprovada(escola, [aluna])
      const recusados: unknown[] = [
        { questao: 2, alternativa: 1 },
        { questao: 5, alternativa: 0 },
        { questao: 2, alternativa: 4 },
        { questao: 2, alternativa: 5 },
        { questao: 2, alternativa: -1 },
        { questao: 6, alternativa: 2 },
        { questao: 0, alternativa: 2 },
        { questao: '2', alternativa: 2 },
        { questao: 2 },
        { questao: 2, alternativa: 2, texto: 'Texto livre sintético' },
      ]

      for (const corpo of recusados) expect(erro(await contestar(aluna, id, corpo)), JSON.stringify(corpo)).toEqual(ENTRADA_INVALIDA)

      expect(await contestacoesDe(id)).toEqual([])
      await contestada(aluna, id, 5, 1)
    })

    it('o gabarito do lote difere do artefato: a alternativa do lote é recusada, e a do artefato passa', async () => {
      const { escola } = a
      const [aluna] = (await alunosNovos(escola)) as [TestSessao]
      const { id } = await aprovada(escola, [aluna])
      // A questão 2 passa de B para C e o recorrigido é aprovado: o lote que o aluno lê está em C, e o artefato segue em B.
      await corrigir(escola.professora, id, 2, 2)
      await aprovarOLote(rotas, escola.professora, id)
      expect(meuDiagnosticoResponseSchema.parse((await rotas.diagnostico(aluna, id)).corpo).questoes[1]?.gabarito).toBe(2)

      expect(erro(await contesta(aluna, id, 2, 2))).toEqual(ENTRADA_INVALIDA)
      expect(await contestacoesDe(id)).toEqual([])
      // B é a do artefato e não é mais a do lote: passa, e nasce aberta, porque o gabarito que vale é C.
      expect(await contestada(aluna, id, 2, 1)).toMatchObject({ estado: 'aberta', situacao: 'aberta' })
    })

    it('com o lote pendente, rejeitado ou sem lote: `NAO_ENCONTRADO`, sem linha, mesmo com o aluno tendo outro resultado aprovado', async () => {
      const { escola } = a
      const [aluna] = (await alunosNovos(escola)) as [TestSessao]
      await aprovada(escola, [aluna])
      const pendente = await encerrada(escola, [aluna])
      const rejeitada = await encerrada(escola, [aluna])
      expect((await rotas.rejeitar(escola.professora, rejeitada.entregaId)).status).toBe(200)
      const aberta = await aplicarAtividade(rotas, escola.professora, await criarAtividade(bancada, escola), escola.turma)
      await responderProva(rotas, aluna, aberta, [0, 3, 2, 3, 0])
      // No pendente e no rejeitado o aluno tem correção; sem lote, só a resposta enviada.
      for (const { entregaId } of [pendente, rejeitada]) expect(await sql('select aluno_id from correcao where entrega_id = $1', [entregaId])).toEqual([{ aluno_id: aluna.usuarioId }])

      for (const id of [pendente.id, rejeitada.id, aberta]) {
        expect(erro(await contesta(aluna, id, 2, 3))).toEqual(NAO_ENCONTRADO)
        expect(await contestacoesDe(id)).toEqual([])
      }
    })
  })

  describe('a questão já corrigida, com o recorrigido pendente', () => {
    it('a que marca o gabarito que vale nasce `aceita`, ligada ao último registro da questão e assinada pelo autor dele; as outras nascem `abertas`', async () => {
      const { escola, regente } = a
      const alunos = (await alunosNovos(escola, [NOME_DA_ALUNA, NOME_DO_ALUNO, NOME_DO_OUTRO])) as [TestSessao, TestSessao, TestSessao]
      const [marcaC, marcaD, marcaA] = alunos
      const { id, artefatoId } = await aprovada(escola, alunos)
      // A questão 2: B → D pela professora, D → C pelo regente. Depois, a 4: D → A pela professora, que é o último registro do artefato.
      await corrigir(escola.professora, id, 2, 3)
      await corrigir(regente, id, 2, 2)
      await corrigir(escola.professora, id, 4, 0)
      const registros = await registrosDe(artefatoId)
      expect(registros.map((registro) => [registro.questao, registro.alternativa, registro.corrigido_por])).toEqual([[2, 3, escola.professora.usuarioId], [2, 2, regente.usuarioId], [4, 0, escola.professora.usuarioId]])

      const aceita = await contestada(marcaC, id, 2, 2)

      const gravada = await daqui(id, marcaC, 2)
      expect(gravada).toMatchObject({ estado: 'aceita', decidida_por: regente.usuarioId, gabarito_corrigido_id: registros[1]?.id, justificativa: null })
      expect(gravada?.decidida_em).toEqual(gravada?.criada_em)
      expect(aceita).toEqual({ questao: 2, alternativa: 2, estado: 'aceita', situacao: 'aceita_esperando', justificativa: null, criadaEm: gravada?.criada_em.toISOString(), decididaEm: gravada?.decidida_em?.toISOString() })
      // A intermediária (D, que já valeu) e uma que nunca valeu: abertas.
      expect(await contestada(marcaD, id, 2, 3)).toMatchObject({ estado: 'aberta', situacao: 'aberta', decididaEm: null })
      expect(await contestada(marcaA, id, 2, 0)).toMatchObject({ estado: 'aberta' })
      // A questão sem registro: aberta.
      expect(await contestada(marcaC, id, 1, 1)).toMatchObject({ estado: 'aberta' })
      // E a questão 4, no próprio último registro dela.
      expect(await contestada(marcaC, id, 4, 0)).toMatchObject({ estado: 'aceita' })
      expect(await daqui(id, marcaC, 4)).toMatchObject({ decidida_por: escola.professora.usuarioId, gabarito_corrigido_id: registros[2]?.id })
      for (const linha of await contestacoesDe(id)) if (linha.estado === 'aberta') expect(linha).toMatchObject({ decidida_por: null, decidida_em: null, gabarito_corrigido_id: null })
    })

    it('o autor do último registro foi eliminado: nasce `aceita` mesmo assim, assinada por ele', async () => {
      const escola = await montarEscolaComAssistente(api, bancada)
      const saiu = await bancada.sessao(escola.escolaId, 'professor')
      await vincularProfessor(bancada, escola, saiu.usuarioId, escola.turma, escola.quimica)
      const { id, artefatoId } = await aprovada(escola, [escola.aluno])
      await corrigir(saiu, id, 2, 2)
      const coordenacao = contexto(escola.escolaId, escola.anoLetivoId, escola.coordenacao, 'coordenador')
      await runInContext(coordenacao, () => new CicloDeVidaService(bancada.banco).eliminar(saiu.usuarioId))
      expect(await sql('select id from usuario where id = $1', [saiu.usuarioId])).toEqual([])
      const [registro] = await registrosDe(artefatoId)

      expect(await contestada(escola.aluno, id, 2, 2)).toMatchObject({ estado: 'aceita', situacao: 'aceita_esperando' })

      expect(await daqui(id, escola.aluno, 2)).toMatchObject({ estado: 'aceita', decidida_por: saiu.usuarioId, gabarito_corrigido_id: registro?.id })
    })
  })

  describe('o limite: 30 por minuto por aluno, nunca por IP', () => {
    it('30 de cada um de dois alunos no mesmo IP passam, contando as `JA_CONTESTADA`; a 31ª do mesmo aluno é 429; outra rota não conta', async () => {
      const escola = await montarEscolaComAssistente(api, bancada)
      const [primeiro, segundo] = (await alunosNovos(escola, [NOME_DA_ALUNA, NOME_DO_ALUNO])) as [TestSessao, TestSessao]
      const { id } = await aprovada(escola, [primeiro, segundo])
      for (let i = 0; i < 5; i += 1) expect((await rotas.diagnostico(primeiro, id)).status).toBe(200)

      const trintaDe = async (aluno: TestSessao) => {
        const respostas: ReturnType<typeof erro>[] = []
        for (let i = 0; i < 30; i += 1) respostas.push(erro(await contesta(aluno, id, 2, 2)))
        return respostas
      }
      const trinta = [CRIADA, ...Array.from({ length: 29 }, () => JA_CONTESTADA)]
      // Os dois ao mesmo tempo, do mesmo IP, como num laboratório.
      expect(await Promise.all([trintaDe(primeiro), trintaDe(segundo)])).toEqual([trinta, trinta])
      // A 31ª seria uma contestação nova, e não grava. Diz quando voltar.
      const alem = await contestaComCabecalhos(primeiro, id, 1, 1)
      expect([alem.status, ((await alem.json()) as RespostaHttp['corpo']).erro?.codigo]).toEqual([LIMITE.status, LIMITE.codigo])
      expect(Number(alem.headers.get('retry-after'))).toBeGreaterThan(0)
      expect((await contestacoesDe(id)).map((linha) => `${linha.aluno_id} ${String(linha.questao)}`).sort()).toEqual([`${primeiro.usuarioId} 2`, `${segundo.usuarioId} 2`].sort())
      expect((await rotas.diagnostico(primeiro, id)).status).toBe(200)
    })
  })

  describe('alcance antes de tudo', () => {
    it('quem está de fora recebe `NAO_ENCONTRADO` com a questão que não existe e com a alternativa do gabarito do lote, e nada se grava', async () => {
      const { escola, caio, davi, gil, ana } = a
      const { seteA, seteB, seteC } = await atividadeNasTresTurmas(rotas, bancada, a)
      await aprovarOLote(rotas, escola.professora, seteA)
      await aprovarOLote(rotas, a.regente, seteB)
      const [faltou] = (await alunosNovos(escola)) as [TestSessao]
      // O da 7B tem o próprio resultado aprovado; o da 7C, a mesma atividade aberta na turma dele; o aluno novo é da turma e não respondeu.
      expect(meuDiagnosticoResponseSchema.parse((await rotas.diagnostico(davi, seteB)).corpo).acertos).toBe(4)
      expect((await rotas.prova(gil, seteC)).status).toBe(200)

      for (const [quem, sessao] of Object.entries({ 'o da 7B': davi, 'o da 7C': gil, 'o da turma sem correção': faltou, 'o de outra escola': b.aluno, 'a professora da turma': escola.professora, 'a coordenação': escola.coordenacao })) {
        for (const corpo of [{ questao: 9, alternativa: 2 }, { questao: 2, alternativa: 1 }, { questao: 2, alternativa: 2 }]) expect(erro(await contestar(sessao, seteA, corpo)), `${quem} ${JSON.stringify(corpo)}`).toEqual(NAO_ENCONTRADO)
      }
      expect(erro(await contesta(ana, randomUUID(), 2, 2))).toEqual(NAO_ENCONTRADO)
      expect(await contestacoesDe(seteA)).toEqual([])
      // Os da turma passam.
      for (const aluno of [ana, caio]) await contestada(aluno, seteA, 2, 2)
    })

    it('o aluno transferido de turma, com a correção na antiga, recebe `NAO_ENCONTRADO` com a alternativa do gabarito do lote e com a outra', async () => {
      const { escola } = a
      const [aluna] = (await alunosNovos(escola)) as [TestSessao]
      const { id } = await aprovada(escola, [aluna])
      await sql(`update vinculo set estado = 'encerrado', motivo_encerramento = 'realocacao', encerrado_em = now() where escola_id = $1 and usuario_id = $2 and turma_id = $3`, [escola.escolaId, aluna.usuarioId, escola.turma])
      await sql(`insert into vinculo (escola_id, ano_letivo_id, usuario_id, turma_id, papel, estado, criado_por, decidido_em) values ($1, $2, $3, $4, 'aluno', 'confirmado', $5, now())`, [escola.escolaId, escola.anoLetivoId, aluna.usuarioId, escola.outraTurma, escola.coordenacao.usuarioId])

      for (const alternativa of [1, 2]) expect(erro(await contesta(aluna, id, 2, alternativa))).toEqual(NAO_ENCONTRADO)
      expect(await contestacoesDe(id)).toEqual([])
    })

    it('a escola sem ano em curso: `NAO_ENCONTRADO`, e nada se grava', async () => {
      const escola = await montarEscolaComAssistente(api, bancada)
      const { id } = await aprovada(escola, [escola.aluno])
      expect((await rotas.pedir(escola.coordenacao, 'POST', `/v1/anos-letivos/${escola.anoLetivoId}/encerrar`)).status).toBe(200)

      expect(erro(await contesta(escola.aluno, id, 2, 2))).toEqual(NAO_ENCONTRADO)
      expect(await contestacoesDe(id)).toEqual([])
    })

    it('no repository, os ids da escola B no contexto da A, ou com só a escola ou só o ano trocado, não acham nem gravam; no contexto da dona, acham e gravam', async () => {
      const { escola } = a
      const { id } = await aprovada(b, [b.aluno])
      const atividadeDeB = await sql<{ artefato_id: string }>('select artefato_id from atividade_aplicada where id = $1', [id])
      await corrigir(b.professora, id, 2, 2)
      expect(atividadeDeB).toHaveLength(1)
      const nova = { atividadeAplicadaId: id, questao: 1, alternativa: 1 }
      const como = <Lido>(escolaId: string, anoLetivoId: string, ler: () => Promise<Lido>): Promise<Lido> => runInContext(contexto(escolaId, anoLetivoId, b.aluno), ler)
      const leituras: Record<string, () => Promise<unknown>> = {
        'a aplicação travada': () => new MinhaAtividadeRepository(bancada.banco).lockParaGravar(id),
        'o resultado do aluno': () => new MinhaAtividadeRepository(bancada.banco).diagnostico(id),
        'os registros do gabarito': () => new GabaritoRepository(bancada.banco).registrosDaAplicacao(id),
      }
      const alheios = { 'o contexto da A': [escola.escolaId, escola.anoLetivoId], 'só a escola trocada': [escola.escolaId, b.anoLetivoId], 'só o ano trocado': [b.escolaId, escola.anoLetivoId] } as const

      for (const [onde, [escolaId, anoLetivoId]] of Object.entries(alheios)) {
        for (const [oQue, ler] of Object.entries(leituras)) {
          const lido = await como(escolaId, anoLetivoId, ler)
          expect(lido === undefined || (Array.isArray(lido) && lido.length === 0), `${oQue}, ${onde}`).toBe(true)
        }
        // O `save` só insere, sem `where`: a barreira é a FK composta da tentativa (escola, ano, aplicação e aluno), e por isso ele recusa em vez de voltar sem linha.
        await expect(como(escolaId, anoLetivoId, () => new ContestacaoRepository(bancada.banco).save(nova)), onde).rejects.toMatchObject({ cause: { code: '23503', constraint: 'contestacao_de_questao_tentativa_fk' } })
      }
      expect(await contestacoesDe(id)).toEqual([])

      for (const [oQue, ler] of Object.entries(leituras)) expect(await como(b.escolaId, b.anoLetivoId, ler), oQue).toBeDefined()
      expect(await como(b.escolaId, b.anoLetivoId, () => new GabaritoRepository(bancada.banco).registrosDaAplicacao(id))).toHaveLength(1)
      expect(await como(b.escolaId, b.anoLetivoId, () => new ContestacaoRepository(bancada.banco).save(nova))).toMatchObject({ estado: 'aberta', decididaEm: null })
      expect(await contestacoesDe(id)).toMatchObject([{ escola_id: b.escolaId, ano_letivo_id: b.anoLetivoId, aluno_id: b.aluno.usuarioId }])
    })
  })

  describe('as corridas', () => {
    it('contestar duas vezes ao mesmo tempo: uma linha, a primeira; a outra, `JA_CONTESTADA`', async () => {
      const { escola } = a
      const [aluna] = (await alunosNovos(escola)) as [TestSessao]
      const { id } = await aprovada(escola, [aluna])
      const parada = new WriteBlockTrigger(apoio, { tabela: 'contestacao_de_questao', evento: 'insert', quando: `new.aluno_id = '${aluna.usuarioId}'` })
      await parada.armar()
      let primeira: Promise<RespostaHttp> | undefined
      let segunda: Promise<RespostaHttp> | undefined
      try {
        primeira = contesta(aluna, id, 2, 2)
        await parada.esperarParadas()
        segunda = contesta(aluna, id, 2, 3)
        // Dois no `insert`: a primeira, parada no gatilho, e a segunda, esperando a chave que a primeira já pôs no índice.
        await esperarNaTrava(apoio, 'insert into "contestacao_de_questao"%', 2)
        await parada.soltar()
        expect(erro(await primeira)).toEqual(CRIADA)
        expect(erro(await segunda)).toEqual(JA_CONTESTADA)
      } finally {
        await parada.desarmar()
        await Promise.allSettled([primeira, segunda])
      }
      expect((await contestacoesDe(id)).map((linha) => linha.alternativa)).toEqual([2])
    })

    it('contestar × corrigir, a correção primeiro: a contestação espera a aplicação; a que marca a alternativa nova nasce `aceita`, ligada à correção, e a outra, `aberta`', async () => {
      const { escola, regente } = a
      const alunos = (await alunosNovos(escola, [NOME_DA_ALUNA, NOME_DO_ALUNO])) as [TestSessao, TestSessao]
      const [marcaC, marcaD] = alunos
      const { id, artefatoId } = await aprovada(escola, alunos)
      // A auditoria é a última escrita da correção: parada nela, a aplicação está travada, as abertas já foram aceitas e o recorrigido, gravado.
      const parada = new WriteBlockTrigger(apoio, { tabela: 'auditoria', evento: 'insert', quando: `new.acao = 'gabarito.corrigido' and new.entidade_id = '${artefatoId}'` })
      await parada.armar()
      let correcao: Promise<RespostaHttp> | undefined
      let nova: Promise<RespostaHttp> | undefined
      let outra: Promise<RespostaHttp> | undefined
      try {
        correcao = rotas.pedir(regente, 'POST', `/v1/atividades-aplicadas/${id}/gabarito`, { questao: 2, alternativa: 2 })
        await parada.esperarParadas()
        const emCurso = acompanhado(contesta(marcaC, id, 2, 2))
        nova = emCurso.resposta
        await respondeuOuEsperou(emCurso)
        expect(emCurso.respondeu).toBe(false)
        outra = contesta(marcaD, id, 2, 3)
        // As duas contestações paradas na aplicação, com a correção ainda presa: a outra também concorreu.
        await esperarNaTrava(apoio, 'select %"atividade_aplicada"%', 2)
        await parada.soltar()
        expect(erro(await correcao)).toEqual({ status: 200, codigo: undefined })
        expect(erro(await nova)).toEqual(CRIADA)
        expect(erro(await outra)).toEqual(CRIADA)
      } finally {
        await parada.desarmar()
        await Promise.allSettled([correcao, nova, outra])
      }
      const [registro] = await registrosDe(artefatoId)
      expect(await daqui(id, marcaC, 2)).toMatchObject({ estado: 'aceita', decidida_por: regente.usuarioId, gabarito_corrigido_id: registro?.id })
      expect(await daqui(id, marcaD, 2)).toMatchObject({ estado: 'aberta', decidida_por: null, gabarito_corrigido_id: null })
    })

    it('contestar × corrigir, a contestação primeiro: a correção espera a aplicação e aceita a que marcou a alternativa nova', async () => {
      const { escola, regente } = a
      const [aluna] = (await alunosNovos(escola)) as [TestSessao]
      const { id, artefatoId } = await aprovada(escola, [aluna])
      const parada = new WriteBlockTrigger(apoio, { tabela: 'contestacao_de_questao', evento: 'insert', quando: `new.aluno_id = '${aluna.usuarioId}'` })
      await parada.armar()
      let contestacao: Promise<RespostaHttp> | undefined
      let correcao: Promise<RespostaHttp> | undefined
      try {
        contestacao = contesta(aluna, id, 2, 2)
        await parada.esperarParadas()
        const emCurso = acompanhado(rotas.pedir(regente, 'POST', `/v1/atividades-aplicadas/${id}/gabarito`, { questao: 2, alternativa: 2 }))
        correcao = emCurso.resposta
        await respondeuOuEsperou(emCurso)
        expect(emCurso.respondeu).toBe(false)
        await parada.soltar()
        expect(erro(await contestacao)).toEqual(CRIADA)
        expect(contestacaoDoAlunoSchema.parse((await contestacao).corpo).estado).toBe('aberta')
        expect(erro(await correcao)).toEqual({ status: 200, codigo: undefined })
      } finally {
        await parada.desarmar()
        await Promise.allSettled([contestacao, correcao])
      }
      const [registro] = await registrosDe(artefatoId)
      expect(await daqui(id, aluna, 2)).toMatchObject({ estado: 'aceita', decidida_por: regente.usuarioId, gabarito_corrigido_id: registro?.id })
    })
  })

  describe('rastro', () => {
    it('contestar criada e aceita não escreve linha; a repetida e a recusada escrevem só o erro, com ids: nem nome, nem título, nem a alternativa', async () => {
      const { escola, regente } = a
      const [aluna] = (await alunosNovos(escola)) as [TestSessao]
      const { id } = await aprovada(escola, [aluna])
      await corrigir(regente, id, 2, 2)
      const antes = linhasDeLog.length

      expect((await contestada(aluna, id, 2, 2)).estado).toBe('aceita')
      expect((await contestada(aluna, id, 1, 1)).estado).toBe('aberta')
      expect(erro(await contesta(aluna, id, 1, 1))).toEqual(JA_CONTESTADA)
      expect(erro(await contesta(aluna, id, 3, 2))).toEqual(ENTRADA_INVALIDA)

      // As duas dos erros são o controle de que o log é capturado: sem elas, o `not.toContain` passaria com o log mudo.
      const novas = linhasDeLog.slice(antes).map((linha) => JSON.parse(linha) as Record<string, unknown>)
      expect(novas.map((linha) => [linha['evento'], linha['codigo'], linha['usuarioId']])).toEqual([['http.erro', 'JA_CONTESTADA', aluna.usuarioId], ['http.erro', 'ENTRADA_INVALIDA', aluna.usuarioId]])
      for (const linha of novas) expect(Object.keys(linha).sort()).toEqual(['codigo', 'erro', 'escolaId', 'evento', 'level', 'requisicaoId', 'servico', 'status', 'time', 'usuarioId'])
      const texto = linhasDeLog.slice(antes).join('')
      for (const proibido of [NOME_DA_ALUNA, NOME_DA_PROFESSORA_DE_TESTE, 'Lista sintética', 'Enunciado sintético', 'Alternativa A', 'alternativa', 'questao']) expect(texto, proibido).not.toContain(proibido)
    })
  })
})
