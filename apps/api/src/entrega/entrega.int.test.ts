import { DomainException, runInContext } from '@educa/core'
import { entregaResponseSchema, listaDeEntregasResponseSchema, timeResponseSchema, type ChaveDeFuncao } from '@educa/shared'
import { randomUUID } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterAll, beforeAll, beforeEach, describe, expect, it, onTestFinished } from 'vitest'
import { MedidorDeTeste } from '../../../../tools/testes/metricas.ts'
import { chamar, type TestApi, type RespostaHttp } from '../../test/test-api.js'
import { esperarNaTrava, WriteBlockTrigger } from '../../test/write-block-trigger.js'
import { alunosComSessao, aplicarAtividade, encerrarAtividade, responderProva, rotasDaAtividade } from '../../test/atividade.fixture.js'
import { corrigirDiscursiva, criarMista, escreverRedacaoAMao } from '../../test/discursiva.fixture.js'
import { FilaDeIa } from '../../test/fila-de-ia.fixture.js'
import {
  comoPessoa,
  contarNaEscola,
  copiarArtefatoParaOAnoAnterior,
  dispararExecucao,
  execucaoTerminada,
  montarAnoAnterior,
  montarEscolaComAssistente,
  NOME_DA_PROFESSORA_DE_TESTE,
  vincularProfessor,
  zerarLimiteDePedidosDeIa,
  type EscolaComAssistente,
} from '../../test/escola-assistente.fixture.js'
import { SessaoFixtures, type TestSessao } from '../../test/sessao.fixture.js'
import { CorrecaoRepository } from '../atividade/correcao/correcao.repository.js'
import { EntregaRepository } from './entrega.repository.js'
import { EntregaService } from './entrega.service.js'

/**
 * As entregas e a decisão do professor (MVP, A2; regra 70, itens 3 e 6), com a API montada pelo `AppModule`, o Postgres
 * do compose de teste e o adaptador falso de IA. Cada entrega de versão adaptada nasce pelo caminho de verdade: a
 * professora gera a atividade e pede a adaptação.
 *
 * Em cada caso de isolamento, a outra escola (ou a colega) tem a entrega que a consulta alcançaria sem a cláusula de
 * escopo do repository (regra 10, item 5).
 */
describe('entregas', () => {
  const bancada = new SessaoFixtures()
  const medidor = new MedidorDeTeste()
  const linhasDeLog: string[] = []
  let api: TestApi
  let fila: FilaDeIa
  let a: EscolaComAssistente
  let b: EscolaComAssistente
  let atividadeDeA: string
  let atividadeDeB: string

  const sql = (texto: string, valores: unknown[] = []) => bancada.pool.query(texto, valores)
  const pedir = async (sessao: TestSessao, metodo: string, caminho: string, corpo?: unknown): Promise<RespostaHttp> => chamar(api.url, metodo, caminho, await sessao.tokenNovo(), corpo)
  const decidir = (sessao: TestSessao, id: string, corpo: unknown) => pedir(sessao, 'POST', `/v1/entregas/${id}/decidir`, corpo)
  const listar = async (sessao: TestSessao, consulta = '') => listaDeEntregasResponseSchema.parse((await pedir(sessao, 'GET', `/v1/entregas${consulta}`)).corpo)
  const semId = (resposta: RespostaHttp) => ({ status: resposta.status, codigo: resposta.corpo.erro?.codigo })

  interface EntregaNoBanco {
    readonly estado: string
    readonly decidida_por: string | null
    readonly decidida_em: Date | null
    readonly justificativa: string | null
  }
  async function noBanco(id: string): Promise<EntregaNoBanco> {
    const { rows } = await sql('select estado, decidida_por, decidida_em, justificativa from entrega where id = $1', [id])
    const [linha] = rows as EntregaNoBanco[]
    if (linha === undefined) throw new Error('entrega não encontrada')
    return linha
  }
  const auditoriasDa = async (id: string) => (await sql(`select acao, entidade, autor_usuario_id, antes, depois, finalidade, em from auditoria where entidade_id = $1 and acao = 'entrega.decidida' order by em`, [id])).rows as Record<string, unknown>[]

  /** As três origens da suspensão da adaptação que valem para a escola (RF10): a coordenação, a Turmma só nela e a Turmma em todas. */
  type Origem = 'coordenacao' | 'turmma na escola' | 'turmma em todas'
  const ORIGENS: readonly Origem[] = ['coordenacao', 'turmma na escola', 'turmma em todas']
  /** Suspende pela origem e deixa a limpeza no fim do caso, mesmo falhando: a linha "em todas" fica no banco compartilhado e alcançaria as outras suítes. */
  async function suspenderDe(origem: Origem, escola: EscolaComAssistente, funcao: ChaveDeFuncao = 'adaptacao'): Promise<void> {
    onTestFinished(async () => {
      for (const daEscola of [a, b]) await sql('update suspensao_de_funcao set retomada_em = greatest(now(), suspensa_em), retomada_por = $2 where escola_id = $1 and retomada_em is null', [daEscola.escolaId, daEscola.coordenacao.usuarioId])
      await sql("delete from suspensao_pela_turmma where funcao in ('adaptacao', 'conversa_e_ferramentas') and (escola_id = any($1::uuid[]) or escola_id is null)", [[a.escolaId, b.escolaId]])
    })
    if (origem === 'coordenacao') await sql('insert into suspensao_de_funcao (escola_id, funcao, suspensa_por) values ($1, $2, $3)', [escola.escolaId, funcao, escola.coordenacao.usuarioId])
    else await sql("insert into suspensao_pela_turmma (escola_id, funcao, motivo, suspensa_por) values ($1, $2, 'incidente', 'operador-teste')", [origem === 'turmma em todas' ? null : escola.escolaId, funcao])
  }
  async function retomarDe(origem: Origem, escola: EscolaComAssistente, funcao: ChaveDeFuncao = 'adaptacao'): Promise<void> {
    if (origem === 'coordenacao') await sql('update suspensao_de_funcao set retomada_em = greatest(now(), suspensa_em), retomada_por = $3 where escola_id = $1 and funcao = $2 and retomada_em is null', [escola.escolaId, funcao, escola.coordenacao.usuarioId])
    else await sql("update suspensao_pela_turmma set retomada_em = greatest(now(), suspensa_em), retomada_por = 'operador-teste' where funcao = $1 and escola_id is not distinct from $2 and retomada_em is null", [funcao, origem === 'turmma em todas' ? null : escola.escolaId])
  }
  const SUSPENSA = { status: 409, codigo: 'FUNCAO_SUSPENSA' }
  const PENDENTE = { estado: 'pendente', decidida_por: null, decidida_em: null, justificativa: null }

  async function atividade(escola: EscolaComAssistente): Promise<string> {
    const execucao = await execucaoTerminada(api, escola.professora, await dispararExecucao(api, escola.professora, '/v1/ferramentas/atividade_objetiva/gerar', { turmaId: escola.turma, disciplinaId: escola.quimica, tema: 'reagente limitante', quantidade: 3 }))
    if (execucao.resultado?.artefatoId === undefined) throw new Error(`atividade não gerada: ${execucao.erro ?? execucao.estado}`)
    return execucao.resultado.artefatoId
  }

  /** Uma versão adaptada, com a entrega pendente dela, pelo caminho de verdade. */
  async function entregaPendente(escola: EscolaComAssistente, artefatoId: string): Promise<{ entregaId: string; adaptadaId: string; execucaoId: string }> {
    await zerarLimiteDePedidosDeIa(api)
    const execucaoId = await dispararExecucao(api, escola.professora, `/v1/artefatos/${artefatoId}/adaptar`, { tipos: ['fonte_ampliada'] })
    const execucao = await execucaoTerminada(api, escola.professora, execucaoId)
    const entregaId = execucao.resultado?.entregaId
    if (typeof entregaId !== 'string' || execucao.resultado?.artefatoId === undefined) throw new Error(`adaptação não concluída: ${execucao.erro ?? execucao.estado}`)
    return { entregaId, adaptadaId: execucao.resultado.artefatoId, execucaoId }
  }

  /** O lote de correção pendente de uma atividade aplicada, gravado direto: quem o cria é o módulo da atividade. */
  async function lotePendente(escola: EscolaComAssistente, artefatoId: string): Promise<string> {
    const { rows: aplicadas } = await sql(
      `insert into atividade_aplicada (escola_id, ano_letivo_id, turma_id, artefato_id, avaliativa, estado, aplicada_por, encerrada_em) values ($1, $2, $3, $4, false, 'encerrada', $5, now()) returning id`,
      [escola.escolaId, escola.anoLetivoId, escola.turma, artefatoId, escola.professora.usuarioId],
    )
    const { rows } = await sql(`insert into entrega (escola_id, ano_letivo_id, turma_id, funcao, tipo, atividade_aplicada_id) values ($1, $2, $3, 'correcao_de_objetiva', 'lote_de_correcao', $4) returning id`, [
      escola.escolaId,
      escola.anoLetivoId,
      escola.turma,
      (aplicadas[0] as { id: string }).id,
    ])
    return (rows[0] as { id: string }).id
  }

  beforeAll(async () => {
    fila = await FilaDeIa.subir(medidor.medidor, {}, linhasDeLog)
    api = fila.api
    a = await montarEscolaComAssistente(api, bancada)
    b = await montarEscolaComAssistente(api, bancada)
    atividadeDeA = await atividade(a)
    atividadeDeB = await atividade(b)
  })

  beforeEach(async () => {
    await zerarLimiteDePedidosDeIa(api)
  })

  afterAll(async () => {
    await fila.ociosa()
    await fila.fechar()
    await bancada.fechar()
  })

  describe('isolamento', () => {
    it('a entrega de A não é listada nem decidida pela professora de B, pela colega de outra turma, pela professora de outra disciplina da mesma turma, pela coordenação nem pelo aluno: igual ao inexistente, e continua pendente', async () => {
      const { entregaId } = await entregaPendente(a, atividadeDeA)
      const deB = await entregaPendente(b, atividadeDeB)
      for (const sessao of [b.professora, a.colega, a.deFisica, a.coordenacao, a.aluno]) {
        for (const corpo of [{ decisao: 'aprovar' }, { decisao: 'rejeitar', justificativa: 'Não era para esta turma.' }]) {
          const resposta = await decidir(sessao, entregaId, corpo)
          const doInexistente = await decidir(sessao, randomUUID(), corpo)
          expect(semId(resposta)).toEqual({ status: 404, codigo: 'NAO_ENCONTRADO' })
          expect(semId(doInexistente)).toEqual(semId(resposta))
        }
      }
      expect(await noBanco(entregaId)).toEqual({ estado: 'pendente', decidida_por: null, decidida_em: null, justificativa: null })
      expect(await auditoriasDa(entregaId)).toEqual([])

      // A listagem: cada professora vê só as das turmas dela; coordenação e aluno não têm a rota.
      expect((await listar(a.professora)).itens.map((item) => item.id)).toContain(entregaId)
      expect((await listar(a.professora)).itens.map((item) => item.id)).not.toContain(deB.entregaId)
      expect((await listar(b.professora)).itens.map((item) => item.id)).toEqual([deB.entregaId])
      expect((await listar(a.colega)).itens).toEqual([])
      expect((await listar(a.colega, `?turmaId=${a.turma}`)).itens).toEqual([])
      // A professora de Física do 2ºB tem vínculo confirmado na turma, e nem assim: a entrega é de Química.
      expect((await listar(a.deFisica)).itens).toEqual([])
      expect((await listar(a.deFisica, `?turmaId=${a.turma}&estado=pendente`)).itens).toEqual([])
      expect((await listar(b.professora, `?turmaId=${a.turma}`)).itens).toEqual([])
      for (const sessao of [a.coordenacao, a.aluno]) expect(semId(await pedir(sessao, 'GET', '/v1/entregas'))).toEqual({ status: 404, codigo: 'NAO_ENCONTRADO' })

      // No repository: com o id certo e o contexto errado, nada é lido nem decidido.
      for (const [escola, sessao] of [[b, b.professora], [a, a.colega], [a, a.deFisica]] as const) {
        expect(await comoPessoa(escola, sessao, 'professor', () => new EntregaRepository(bancada.banco).porId(entregaId))).toBeUndefined()
        expect(await comoPessoa(escola, sessao, 'professor', () => new EntregaRepository(bancada.banco).decidir(entregaId, 'aprovada', null))).toBe(false)
        // A trava da aprovação (agentes, 6.0) tem o mesmo alcance: com o contexto errado, nada é travado nem lido.
        expect(await comoPessoa(escola, sessao, 'professor', () => new EntregaRepository(bancada.banco).lock(entregaId))).toBeUndefined()
      }
      expect((await comoPessoa(a, a.professora, 'professor', () => new EntregaRepository(bancada.banco).porId(entregaId)))?.id).toBe(entregaId)
      expect(await comoPessoa(a, a.professora, 'professor', () => new EntregaRepository(bancada.banco).lock(entregaId))).toBe('pendente')
      expect((await noBanco(entregaId)).estado).toBe('pendente')
    })

    it('a entrega do ano letivo anterior não é listada nem decidida no ano em curso, nem com vínculo confirmado naquele ano: igual ao inexistente', async () => {
      const anterior = await montarAnoAnterior(bancada, b)
      const de2025 = await copiarArtefatoParaOAnoAnterior(bancada, b, anterior, atividadeDeB)
      for (const corpo of [{ decisao: 'aprovar' }, { decisao: 'rejeitar', justificativa: 'Entrega de outro ano letivo.' }]) {
        expect(semId(await decidir(b.professora, de2025.entregaId, corpo))).toEqual({ status: 404, codigo: 'NAO_ENCONTRADO' })
      }
      expect(await noBanco(de2025.entregaId)).toEqual({ estado: 'pendente', decidida_por: null, decidida_em: null, justificativa: null })
      expect(await auditoriasDa(de2025.entregaId)).toEqual([])
      for (const consulta of ['', '?estado=pendente', `?turmaId=${anterior.turmaId}`]) {
        expect((await listar(b.professora, consulta)).itens.map((item) => item.id)).not.toContain(de2025.entregaId)
      }
      expect(await comoPessoa(b, b.professora, 'professor', () => new EntregaRepository(bancada.banco).porId(de2025.entregaId))).toBeUndefined()
      expect(await comoPessoa(b, b.professora, 'professor', () => new EntregaRepository(bancada.banco).decidir(de2025.entregaId, 'aprovada', null))).toBe(false)
      expect(await comoPessoa(b, b.professora, 'professor', () => new EntregaRepository(bancada.banco).lock(de2025.entregaId))).toBeUndefined()
      // No contexto do próprio ano de 2025, a mesma consulta acha: o que separou foi o ano letivo, e não o vínculo.
      const em2025 = { requisicaoId: randomUUID(), escolaId: b.escolaId, usuarioId: b.professora.usuarioId, papel: 'professor' as const, sessaoId: b.professora.sessaoId, anoLetivoId: anterior.anoLetivoId }
      expect((await runInContext(em2025, () => new EntregaRepository(bancada.banco).porId(de2025.entregaId)))?.id).toBe(de2025.entregaId)
      expect(await runInContext(em2025, () => new EntregaRepository(bancada.banco).lock(de2025.entregaId))).toBe('pendente')
    })

    it('a turma e a disciplina que autorizam são as da entrega: a colega passa a decidir quando ganha vínculo confirmado em Química na turma, e deixa de decidir quando ele acaba', async () => {
      const primeira = await entregaPendente(a, atividadeDeA)
      const segunda = await entregaPendente(a, atividadeDeA)
      // Vínculo confirmado na turma em outra disciplina não basta; pendente na disciplina certa, também não.
      await vincularProfessor(bancada, a, a.colega.usuarioId, a.turma, a.fisica)
      expect((await decidir(a.colega, primeira.entregaId, { decisao: 'aprovar' })).status).toBe(404)
      await vincularProfessor(bancada, a, a.colega.usuarioId, a.turma, a.quimica, 'pendente')
      expect((await decidir(a.colega, primeira.entregaId, { decisao: 'aprovar' })).status).toBe(404)
      expect((await noBanco(primeira.entregaId)).estado).toBe('pendente')
      await sql(`update vinculo set estado = 'confirmado', decidido_em = now() where escola_id = $1 and usuario_id = $2 and turma_id = $3 and disciplina_id = $4`, [a.escolaId, a.colega.usuarioId, a.turma, a.quimica])
      expect(await decidir(a.colega, primeira.entregaId, { decisao: 'aprovar' })).toMatchObject({ status: 200, corpo: { estado: 'aprovada', decididaPor: { id: a.colega.usuarioId } } })
      await sql(`update vinculo set estado = 'encerrado', motivo_encerramento = 'realocacao', encerrado_em = now() where escola_id = $1 and usuario_id = $2 and turma_id = $3 and disciplina_id = $4`, [a.escolaId, a.colega.usuarioId, a.turma, a.quimica])
      expect((await decidir(a.colega, segunda.entregaId, { decisao: 'aprovar' })).status).toBe(404)
      expect((await noBanco(segunda.entregaId)).estado).toBe('pendente')
      await sql('delete from vinculo where escola_id = $1 and usuario_id = $2 and turma_id = $3', [a.escolaId, a.colega.usuarioId, a.turma])
    })
  })

  describe('decidir', () => {
    it('aprovar grava quem decidiu e quando, e a auditoria responde o que a IA gerou, quem aprovou e quando', async () => {
      const { entregaId, adaptadaId, execucaoId } = await entregaPendente(a, atividadeDeA)
      const antes = Date.now()
      const resposta = await decidir(a.professora, entregaId, { decisao: 'aprovar' })
      expect(resposta.status).toBe(200)
      const entrega = entregaResponseSchema.parse(resposta.corpo)
      expect(entrega).toMatchObject({ id: entregaId, tipo: 'versao_adaptada', funcao: 'adaptacao', estado: 'aprovada', turmaId: a.turma, artefatoId: adaptadaId, atividadeAplicadaId: null, justificativa: null, decididaPor: { id: a.professora.usuarioId, nome: NOME_DA_PROFESSORA_DE_TESTE } })
      expect(entrega.titulo).toContain('versão adaptada')

      const gravada = await noBanco(entregaId)
      expect(gravada).toMatchObject({ estado: 'aprovada', decidida_por: a.professora.usuarioId, justificativa: null })
      expect(gravada.decidida_em?.getTime()).toBeGreaterThanOrEqual(antes - 5_000)

      // O que a IA gerou (a entrega aponta o artefato e a execução), quem aprovou e quando.
      const auditorias = await auditoriasDa(entregaId)
      expect(auditorias).toHaveLength(1)
      expect(auditorias[0]).toMatchObject({
        acao: 'entrega.decidida',
        entidade: 'entrega',
        autor_usuario_id: a.professora.usuarioId,
        antes: { estado: 'pendente' },
        depois: { tipo: 'versao_adaptada', funcao: 'adaptacao', turmaId: a.turma, estado: 'aprovada', artefatoId: adaptadaId, atividadeAplicadaId: null },
        finalidade: null,
      })
      expect(auditorias[0]?.['em']).toBeInstanceOf(Date)
      const { rows } = await sql('select e.execucao_id, x.funcao, x.tarefa, x.solicitada_por, a.execucao_id as do_artefato from entrega e join execucao_agente x on x.id = e.execucao_id join artefato a on a.id = e.artefato_id where e.id = $1', [entregaId])
      expect(rows).toEqual([{ execucao_id: execucaoId, funcao: 'adaptacao', tarefa: 'adaptar_atividade', solicitada_por: a.professora.usuarioId, do_artefato: execucaoId }])
      // Aprovada, a versão adaptada pode ir à turma: o banco aceita a aplicação.
      await expect(sql('insert into atividade_aplicada (escola_id, ano_letivo_id, turma_id, artefato_id, avaliativa, aplicada_por) values ($1, $2, $3, $4, false, $5)', [a.escolaId, a.anoLetivoId, a.turma, adaptadaId, a.professora.usuarioId])).resolves.toBeDefined()
    })

    it('rejeitar exige justificativa, que fica só na entrega: não vai para a auditoria nem para o log', async () => {
      const { entregaId, execucaoId } = await entregaPendente(a, atividadeDeA)
      for (const corpo of [{ decisao: 'rejeitar' }, { decisao: 'rejeitar', justificativa: 'curta' }, { decisao: 'rejeitar', justificativa: '        ' }, { decisao: 'aprovar', justificativa: 'Aprovo com ressalva.' }, { decisao: 'talvez' }, { decisao: 'aprovar', decididaPor: a.colega.usuarioId }, {}]) {
        expect(semId(await decidir(a.professora, entregaId, corpo)), JSON.stringify(corpo)).toEqual({ status: 400, codigo: 'ENTRADA_INVALIDA' })
      }
      expect(await noBanco(entregaId)).toMatchObject({ estado: 'pendente', decidida_por: null })

      const justificativa = 'O enunciado da questão 2 ficou confuso para o Otávio Sintético.'
      const resposta = await decidir(a.professora, entregaId, { decisao: 'rejeitar', justificativa })
      expect(resposta).toMatchObject({ status: 200, corpo: { estado: 'rejeitada', justificativa, decididaPor: { id: a.professora.usuarioId } } })
      expect(await noBanco(entregaId)).toMatchObject({ estado: 'rejeitada', decidida_por: a.professora.usuarioId, justificativa })
      const auditorias = await auditoriasDa(entregaId)
      expect(auditorias).toHaveLength(1)
      expect(auditorias[0]?.['depois']).toMatchObject({ estado: 'rejeitada' })
      expect(JSON.stringify(auditorias)).not.toMatch(/Otávio|confuso/u)
      // O log capturado não está vazio: tem a linha da execução que criou esta entrega. E não tem a justificativa.
      expect(linhasDeLog.some((linha) => linha.includes('ia.execucao.concluida') && linha.includes(execucaoId))).toBe(true)
      expect(linhasDeLog.join('\n')).not.toMatch(/Otávio|enunciado da questão 2/u)
      // Rejeitada, a versão não vai à turma.
      const { rows } = await sql('select artefato_id from entrega where id = $1', [entregaId])
      await expect(sql('insert into atividade_aplicada (escola_id, ano_letivo_id, turma_id, artefato_id, avaliativa, aplicada_por) values ($1, $2, $3, $4, false, $5)', [a.escolaId, a.anoLetivoId, a.turma, (rows[0] as { artefato_id: string }).artefato_id, a.professora.usuarioId])).rejects.toThrow()
    })

    it('dois cliques em aprovar gravam uma decisão e uma auditoria; os outros recebem ENTREGA_JA_DECIDIDA', async () => {
      const { entregaId } = await entregaPendente(a, atividadeDeA)
      const respostas = await Promise.all(Array.from({ length: 5 }, () => decidir(a.professora, entregaId, { decisao: 'aprovar' })))
      expect(respostas.map((resposta) => resposta.status).sort()).toEqual([200, 409, 409, 409, 409])
      expect(respostas.filter((resposta) => resposta.status === 409).every((resposta) => resposta.corpo.erro?.codigo === 'ENTREGA_JA_DECIDIDA')).toBe(true)
      expect(await auditoriasDa(entregaId)).toHaveLength(1)
      const primeira = await noBanco(entregaId)
      // A segunda decisão, depois, não troca a primeira: nem o estado, nem a data, nem o autor.
      expect(semId(await decidir(a.professora, entregaId, { decisao: 'rejeitar', justificativa: 'Mudei de ideia sobre esta versão.' }))).toEqual({ status: 409, codigo: 'ENTREGA_JA_DECIDIDA' })
      expect(await noBanco(entregaId)).toEqual(primeira)
      expect(await auditoriasDa(entregaId)).toHaveLength(1)
    })

    it('aprovar e rejeitar ao mesmo tempo: vale a primeira, e o que fica gravado é coerente com ela', async () => {
      for (let rodada = 0; rodada < 4; rodada++) {
        const { entregaId } = await entregaPendente(a, atividadeDeA)
        const [aprovar, rejeitar] = await Promise.all([decidir(a.professora, entregaId, { decisao: 'aprovar' }), decidir(a.professora, entregaId, { decisao: 'rejeitar', justificativa: 'Prefiro refazer esta versão.' })])
        expect([aprovar.status, rejeitar.status].sort()).toEqual([200, 409])
        const gravada = await noBanco(entregaId)
        const venceu = aprovar.status === 200 ? { estado: 'aprovada', justificativa: null } : { estado: 'rejeitada', justificativa: 'Prefiro refazer esta versão.' }
        expect(gravada).toMatchObject(venceu)
        const auditorias = await auditoriasDa(entregaId)
        expect(auditorias).toHaveLength(1)
        expect(auditorias[0]?.['depois']).toMatchObject({ estado: venceu.estado })
      }
    })

    it('o lote de correção não se aprova por esta rota (ENTRADA_INVALIDA), e continua pendente; rejeitar o lote é por aqui', async () => {
      const loteId = await lotePendente(a, atividadeDeA)
      expect((await listar(a.professora, '?estado=pendente')).itens.find((item) => item.id === loteId)).toMatchObject({ tipo: 'lote_de_correcao', funcao: 'correcao_de_objetiva', artefatoId: null })
      expect(semId(await decidir(a.professora, loteId, { decisao: 'aprovar' }))).toEqual({ status: 400, codigo: 'ENTRADA_INVALIDA' })
      expect(await noBanco(loteId)).toMatchObject({ estado: 'pendente', decidida_por: null })
      expect(await auditoriasDa(loteId)).toEqual([])
      // Quem não alcança o lote não descobre, pela resposta, que ele existe nem que é um lote: a outra escola, e a
      // professora de Física da mesma turma, porque o lote é da disciplina do artefato da atividade aplicada.
      for (const sessao of [b.professora, a.deFisica]) {
        expect(semId(await decidir(sessao, loteId, { decisao: 'aprovar' }))).toEqual({ status: 404, codigo: 'NAO_ENCONTRADO' })
        expect(semId(await decidir(sessao, loteId, { decisao: 'rejeitar', justificativa: 'Não é da minha disciplina.' }))).toEqual({ status: 404, codigo: 'NAO_ENCONTRADO' })
      }
      expect((await listar(a.deFisica)).itens.map((item) => item.id)).not.toContain(loteId)
      expect((await noBanco(loteId)).estado).toBe('pendente')
      expect(await decidir(a.professora, loteId, { decisao: 'rejeitar', justificativa: 'A correção contou errado a questão 1.' })).toMatchObject({ status: 200, corpo: { estado: 'rejeitada', tipo: 'lote_de_correcao' } })
    })

    it('o id do caminho: fora do formato e o de outra escola, também em maiúsculas, respondem como o inexistente; o da própria, em maiúsculas, decide', async () => {
      const { entregaId } = await entregaPendente(a, atividadeDeA)
      const deB = await entregaPendente(b, atividadeDeB)
      const antesDeB = await noBanco(deB.entregaId)
      const recusas = await Promise.all(['nao-e-uuid', randomUUID(), deB.entregaId, deB.entregaId.toUpperCase()].map((id) => decidir(a.professora, id, { decisao: 'aprovar' })))
      for (const recusa of recusas) expect(semId(recusa)).toEqual({ status: 404, codigo: 'NAO_ENCONTRADO' })
      expect(new Set(recusas.map((recusa) => JSON.stringify({ ...recusa.corpo.erro, requisicaoId: undefined }))).size).toBe(1)
      // Com o id e o corpo inválidos ao mesmo tempo, o Nest dá o erro do corpo, que é o último parâmetro (antes era o do id,
      // 404). Não revela existência: com o corpo inválido, qualquer id, de B ou inexistente, dá o mesmo 400.
      for (const id of ['nao-e-uuid', randomUUID(), deB.entregaId]) expect(semId(await decidir(a.professora, id, {})), id).toEqual({ status: 400, codigo: 'ENTRADA_INVALIDA' })
      expect(await noBanco(deB.entregaId)).toEqual(antesDeB)
      expect(await auditoriasDa(deB.entregaId)).toEqual([])

      expect(await decidir(a.professora, entregaId.toUpperCase(), { decisao: 'aprovar' })).toMatchObject({ status: 200, corpo: { id: entregaId, estado: 'aprovada' } })
      expect(await noBanco(entregaId)).toMatchObject({ estado: 'aprovada', decidida_por: a.professora.usuarioId })
    })

    it('a guarda responde antes do pipe: sem sessão, 401; a coordenação, que não decide, 404; nenhum corpo inválido é lido nem auditado', async () => {
      const { entregaId } = await entregaPendente(a, atividadeDeA)
      const semSessao = await chamar(api.url, 'POST', `/v1/entregas/${entregaId}/decidir`, undefined, { decisao: 'talvez', escolaId: b.escolaId })
      expect(semId(semSessao)).toEqual({ status: 401, codigo: 'NAO_AUTENTICADO' })
      expect(semId(await decidir(a.coordenacao, entregaId, { decisao: 'talvez', escolaId: b.escolaId }))).toEqual({ status: 404, codigo: 'NAO_ENCONTRADO' })
      expect(semId(await pedir(a.coordenacao, 'GET', `/v1/entregas?limite=101`))).toEqual({ status: 404, codigo: 'NAO_ENCONTRADO' })
      expect(await noBanco(entregaId)).toMatchObject({ estado: 'pendente', decidida_por: null })
      expect(await auditoriasDa(entregaId)).toEqual([])
    })
  })

  describe('só uma pessoa decide', () => {
    it('a versão adaptada nasce pendente, sem autor de decisão: a execução que a criou não aprova', async () => {
      const { entregaId } = await entregaPendente(a, atividadeDeA)
      expect(await noBanco(entregaId)).toEqual({ estado: 'pendente', decidida_por: null, decidida_em: null, justificativa: null })
      expect(await auditoriasDa(entregaId)).toEqual([])
    })

    it('caracterização do comando: a conversa do Assistente e a geração da atividade concluem sem entrega nem decisão (só a adaptação cria entrega, e pendente)', async () => {
      await zerarLimiteDePedidosDeIa(api)
      const entregasAntes = await contarNaEscola(bancada, 'entrega', a.escolaId)
      const conversa = await execucaoTerminada(api, a.professora, await dispararExecucao(api, a.professora, '/v1/assistente/mensagens', { texto: 'monta uma atividade de estequiometria', turmaId: a.turma, disciplinaId: a.quimica }))
      expect(conversa).toMatchObject({ estado: 'concluida', resultado: { tipo: 'mensagem' } })
      expect(conversa.resultado?.entregaId).toBeUndefined()
      const geracao = await execucaoTerminada(api, a.professora, await dispararExecucao(api, a.professora, '/v1/ferramentas/atividade_objetiva/gerar', { turmaId: a.turma, disciplinaId: a.quimica, tema: 'reagente limitante', quantidade: 3 }))
      expect(geracao).toMatchObject({ estado: 'concluida', resultado: { tipo: 'artefato', entregaId: null } })
      expect(await contarNaEscola(bancada, 'entrega', a.escolaId)).toBe(entregasAntes)
      // A adaptação, ao contrário, cria a entrega, pendente e sem autor de decisão.
      const adaptada = await entregaPendente(a, atividadeDeA)
      expect(await contarNaEscola(bancada, 'entrega', a.escolaId)).toBe(entregasAntes + 1)
      expect(await noBanco(adaptada.entregaId)).toEqual({ estado: 'pendente', decidida_por: null, decidida_em: null, justificativa: null })
    })

    it('sem a sessão de uma pessoa no contexto (job, rotina, execução em segundo plano), decidir é recusado e nada muda', async () => {
      const { entregaId } = await entregaPendente(a, atividadeDeA)
      const servico = new EntregaService(bancada.banco)
      for (const contexto of [
        { requisicaoId: randomUUID(), escolaId: a.escolaId }, // o contexto de uma execução do executor
        { requisicaoId: randomUUID(), escolaId: a.escolaId, anoLetivoId: a.anoLetivoId, rotinaDoSistema: true as const },
        { requisicaoId: randomUUID(), escolaId: a.escolaId, usuarioId: a.professora.usuarioId, anoLetivoId: a.anoLetivoId }, // pessoa sem sessão nem papel
      ]) {
        const erro: unknown = await runInContext(contexto, () => servico.decidir(entregaId, { decisao: 'aprovar' })).then(
          () => undefined,
          (motivo: unknown) => motivo,
        )
        expect(erro).toBeInstanceOf(DomainException)
        expect((erro as DomainException).codigo).toMatch(/^(NAO_AUTENTICADO|NAO_ENCONTRADO)$/u)
      }
      expect(await noBanco(entregaId)).toEqual({ estado: 'pendente', decidida_por: null, decidida_em: null, justificativa: null })
    })

    it('fora de teste, só a rota de decidir chega ao repository que decide: nenhum job, agendador ou execução o chama', () => {
      const raiz = fileURLToPath(new URL('../../../../', import.meta.url))
      const arquivos = ['apps/api/src', 'apps/worker/src', 'apps/despachante/src', 'packages/core/src'].flatMap((pasta) =>
        (readdirSync(join(raiz, pasta), { recursive: true }) as string[])
          .filter((arquivo) => arquivo.endsWith('.ts') && !arquivo.endsWith('.test.ts'))
          .map((arquivo) => ({ caminho: relative(raiz, join(raiz, pasta, arquivo)).split(sep).join('/'), texto: readFileSync(join(raiz, pasta, arquivo), 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '') })),
      )
      const quemUsa = (padrao: RegExp) => arquivos.filter((arquivo) => padrao.test(arquivo.texto)).map((arquivo) => arquivo.caminho).sort()
      // Quem chama `decidir` do repository de entregas, e quem chama o service.
      expect(quemUsa(/\bEntregaRepository\b[\s\S]*\.decidir\(/u)).toEqual(['apps/api/src/entrega/entrega.service.ts'])
      expect(quemUsa(/\bEntregaService\b/u)).toEqual(['apps/api/src/entrega/entrega.controller.ts', 'apps/api/src/entrega/entrega.module.ts', 'apps/api/src/entrega/entrega.service.ts'])
      // Quem faz `.update(entrega)` fora do repository dela e do lote, que tem rota própria. A guarda só procura esse texto: SQL cru, a tabela com outro nome e `insert` ela não vê.
      // Fora das pastas deles, só o repository do `core` que `packages/core/src/atividade/encerramento.ts` chama (no encerrar da API e na rotina do worker): ele recalcula o lote pendente que saiu do gabarito efetivo.
      const doNucleo = 'packages/core/src/atividade/correcao-de-objetiva.repository.ts'
      const escrevem = quemUsa(/\.update\(entrega\)/u)
      expect(escrevem).toContain('apps/api/src/entrega/entrega.repository.ts')
      expect(escrevem.filter((caminho) => !caminho.startsWith('apps/api/src/entrega/') && !caminho.startsWith('apps/api/src/atividade/'))).toEqual([doNucleo])
      // E o do `core` escreve na entrega uma vez só, e só o gabarito: nunca o estado nem a decisão.
      const escritasDoNucleo = arquivos.filter((arquivo) => arquivo.caminho === doNucleo).flatMap((arquivo) => arquivo.texto.split('.update(entrega)').slice(1))
      expect(escritasDoNucleo.map((trecho) => /^\s*\.set\(\{([^{}]*)\}\)/u.exec(trecho)?.[1]?.trim()), 'o repository do core só pode gravar o gabarito na entrega, uma vez: aprovar ou decidir é só pela rota').toEqual(['gabarito: [...gabarito]'])
    })
  })

  describe('listagem e suspensão', () => {
    it('lista da mais nova para a mais antiga, filtra por estado e por turma, e pagina', async () => {
      const todas = await listar(a.professora)
      expect(todas.itens.length).toBeGreaterThanOrEqual(6)
      expect(todas.itens.map((item) => item.id)).toEqual([...todas.itens.map((item) => item.id)].sort().reverse())
      expect(Object.keys(todas.itens[0] ?? {}).sort()).toEqual(['artefatoId', 'atividadeAplicadaId', 'criadaEm', 'decididaEm', 'decididaPor', 'estado', 'funcao', 'id', 'justificativa', 'tipo', 'titulo', 'turmaId'])
      for (const estado of ['pendente', 'aprovada', 'rejeitada'] as const) {
        const doEstado = await listar(a.professora, `?estado=${estado}`)
        expect(doEstado.itens.length).toBeGreaterThan(0)
        expect(doEstado.itens.every((item) => item.estado === estado)).toBe(true)
      }
      expect((await listar(a.professora, `?turmaId=${a.turma}`)).itens).toHaveLength(todas.itens.length)
      expect((await listar(a.professora, `?turmaId=${a.outraTurma}`)).itens).toEqual([])
      const primeira = await listar(a.professora, '?limite=2')
      expect(primeira.itens.map((item) => item.id)).toEqual(todas.itens.slice(0, 2).map((item) => item.id))
      expect((await listar(a.professora, `?limite=2&pagina=${primeira.proxima ?? ''}`)).itens.map((item) => item.id)).toEqual(todas.itens.slice(2, 4).map((item) => item.id))
      for (const consulta of ['?estado=aberta', '?limite=101', `?escolaId=${b.escolaId}`, `?professorId=${a.colega.usuarioId}`]) {
        expect(semId(await pedir(a.professora, 'GET', `/v1/entregas${consulta}`))).toEqual({ status: 400, codigo: 'ENTRADA_INVALIDA' })
      }
    })

    it('a consulta fora do esquema responde ENTRADA_INVALIDA, e o limite 100 passa e o 101 não', async () => {
      for (const consulta of ['?estado=aberta', '?limite=101', '?limite=0', `?escolaId=${b.escolaId}`, `?professorId=${a.colega.usuarioId}`, '?turmaId=nao-e-uuid']) {
        expect(semId(await pedir(a.professora, 'GET', `/v1/entregas${consulta}`)), consulta).toEqual({ status: 400, codigo: 'ENTRADA_INVALIDA' })
      }
      expect((await pedir(a.professora, 'GET', '/v1/entregas?limite=100')).status).toBe(200)
    })

    it('a entrega pendente de uma função suspensa continua na lista, diz de que função é, e só se rejeita: aprovar é FUNCAO_SUSPENSA e nada é gravado; o time diz que a função está suspensa', async () => {
      const paraAprovar = await entregaPendente(a, atividadeDeA)
      const paraRejeitar = await entregaPendente(a, atividadeDeA)
      await suspenderDe('coordenacao', a)
      const pendentes = (await listar(a.professora, '?estado=pendente')).itens
      expect(pendentes.filter((item) => [paraAprovar.entregaId, paraRejeitar.entregaId].includes(item.id)).map((item) => item.funcao)).toEqual(['adaptacao', 'adaptacao'])
      const funcoes = timeResponseSchema.parse((await pedir(a.professora, 'GET', '/v1/time')).corpo).agentes.flatMap((agente) => agente.funcoes)
      expect(funcoes.find((funcao) => funcao.chave === 'adaptacao')?.suspensa).toBe(true)
      expect(semId(await decidir(a.professora, paraAprovar.entregaId, { decisao: 'aprovar' }))).toEqual(SUSPENSA)
      expect(await noBanco(paraAprovar.entregaId)).toEqual(PENDENTE)
      expect(await auditoriasDa(paraAprovar.entregaId)).toEqual([])
      expect(await decidir(a.professora, paraRejeitar.entregaId, { decisao: 'rejeitar', justificativa: 'A função foi suspensa pela coordenação.' })).toMatchObject({ status: 200, corpo: { estado: 'rejeitada' } })
    })
  })
  describe('a suspensão da Turmma na lista e no time (agentes, 2.0)', () => {
    it.each([
      { origem: 'a Turmma só na escola A', emTodas: false },
      { origem: 'a Turmma em todas as escolas', emTodas: true },
    ])('com $origem suspendendo a adaptação, sem linha da coordenação: o time diz `suspensa` na A (e na B só em todas), a outra função segue `false`, a pendente continua na lista com a função, e rejeitar grava', async ({ emTodas }) => {
      const pendente = await entregaPendente(a, atividadeDeA)
      // A linha "em todas" fica no banco compartilhado e alcançaria as outras suítes: sai quando o caso termina, mesmo falhando. As por escola são das escolas deste arquivo.
      onTestFinished(async () => { await sql("delete from suspensao_pela_turmma where funcao = 'adaptacao' and (escola_id = any($1::uuid[]) or escola_id is null)", [[a.escolaId, b.escolaId]]) })
      await sql("insert into suspensao_pela_turmma (escola_id, funcao, motivo, suspensa_por) values ($1, 'adaptacao', 'incidente', 'operador-teste')", [emTodas ? null : a.escolaId])
      expect((await sql('select 1 from suspensao_de_funcao where escola_id = any($1::uuid[]) and funcao = $2 and retomada_em is null', [[a.escolaId, b.escolaId], 'adaptacao'])).rowCount).toBe(0)

      const doTime = async (sessao: TestSessao) => timeResponseSchema.parse((await pedir(sessao, 'GET', '/v1/time')).corpo).agentes.flatMap((agente) => agente.funcoes)
      const deA = await doTime(a.professora)
      expect(deA.find((funcao) => funcao.chave === 'adaptacao')?.suspensa).toBe(true)
      expect(deA.filter((funcao) => funcao.suspensa).map((funcao) => funcao.chave)).toEqual(['adaptacao'])
      expect((await doTime(b.professora)).find((funcao) => funcao.chave === 'adaptacao')?.suspensa).toBe(emTodas)
      expect((await listar(a.professora, '?estado=pendente')).itens.find((item) => item.id === pendente.entregaId)).toMatchObject({ funcao: 'adaptacao', estado: 'pendente' })
      expect(await decidir(a.professora, pendente.entregaId, { decisao: 'rejeitar', justificativa: 'A função foi suspensa nesta escola.' })).toMatchObject({ status: 200, corpo: { estado: 'rejeitada' } })
    })
  })
  describe('a adaptação pendente com a função suspensa só se rejeita (agentes, 6.0; RF14)', () => {
    it.each(ORIGENS)('suspensa por %s, aprovar é FUNCAO_SUSPENSA: a entrega segue pendente, sem autor, sem data e sem auditoria', async (origem) => {
      const { entregaId } = await entregaPendente(a, atividadeDeA)
      await suspenderDe(origem, a)
      // A coordenação só tem a linha dela, e a Turmma só a dela: a origem é a única que decide.
      expect((await sql('select 1 from suspensao_de_funcao where escola_id = $1 and funcao = $2 and retomada_em is null', [a.escolaId, 'adaptacao'])).rowCount).toBe(origem === 'coordenacao' ? 1 : 0)

      expect(semId(await decidir(a.professora, entregaId, { decisao: 'aprovar' }))).toEqual(SUSPENSA)
      expect(await noBanco(entregaId)).toEqual(PENDENTE)
      expect(await auditoriasDa(entregaId)).toEqual([])
    })

    it.each(ORIGENS)('suspensa por %s, rejeitar grava a decisão, o autor e a justificativa, e audita', async (origem) => {
      const { entregaId } = await entregaPendente(a, atividadeDeA)
      await suspenderDe(origem, a)
      expect(await decidir(a.professora, entregaId, { decisao: 'rejeitar', justificativa: 'A função está suspensa, e esta versão não vai à turma.' })).toMatchObject({ status: 200, corpo: { estado: 'rejeitada' } })
      expect(await noBanco(entregaId)).toMatchObject({ estado: 'rejeitada', decidida_por: a.professora.usuarioId, justificativa: 'A função está suspensa, e esta versão não vai à turma.' })
      const auditorias = await auditoriasDa(entregaId)
      expect(auditorias).toHaveLength(1)
      expect(auditorias[0]).toMatchObject({ autor_usuario_id: a.professora.usuarioId, antes: { estado: 'pendente' }, depois: { funcao: 'adaptacao', estado: 'rejeitada' } })
      // A justificativa é da linha da entrega, e não vai para a auditoria (regra 20, item 10).
      expect(JSON.stringify(auditorias[0])).not.toContain('A função está suspensa')
    })

    it.each(ORIGENS)('retomada a função (%s), a mesma entrega que foi recusada volta a se aprovar', async (origem) => {
      const { entregaId } = await entregaPendente(a, atividadeDeA)
      await suspenderDe(origem, a)
      expect(semId(await decidir(a.professora, entregaId, { decisao: 'aprovar' }))).toEqual(SUSPENSA)
      await retomarDe(origem, a)
      expect(await decidir(a.professora, entregaId, { decisao: 'aprovar' })).toMatchObject({ status: 200, corpo: { estado: 'aprovada' } })
      expect(await noBanco(entregaId)).toMatchObject({ estado: 'aprovada', decidida_por: a.professora.usuarioId })
      expect(await auditoriasDa(entregaId)).toHaveLength(1)
    })

    it('com as duas origens vigentes, retomar uma não libera a aprovação: só a retomada das duas', async () => {
      const { entregaId } = await entregaPendente(a, atividadeDeA)
      await suspenderDe('coordenacao', a)
      await suspenderDe('turmma na escola', a)
      await retomarDe('coordenacao', a)
      expect(semId(await decidir(a.professora, entregaId, { decisao: 'aprovar' }))).toEqual(SUSPENSA)
      await retomarDe('turmma na escola', a)
      expect(await decidir(a.professora, entregaId, { decisao: 'aprovar' })).toMatchObject({ status: 200, corpo: { estado: 'aprovada' } })
    })

    it.each(ORIGENS)('a versão aprovada antes da suspensão (%s) continua valendo: a aprovação de novo é a decisão que já foi tomada, e ela ainda é aplicada à turma', async (origem) => {
      const { entregaId, adaptadaId } = await entregaPendente(a, atividadeDeA)
      expect(await decidir(a.professora, entregaId, { decisao: 'aprovar' })).toMatchObject({ status: 200, corpo: { estado: 'aprovada' } })
      await suspenderDe(origem, a)
      expect(await noBanco(entregaId)).toMatchObject({ estado: 'aprovada', decidida_por: a.professora.usuarioId })
      // A aprovada é decidida: a aprovação de novo é a decisão que já foi tomada, e não a função suspensa.
      expect(semId(await decidir(a.professora, entregaId, { decisao: 'aprovar' }))).toEqual({ status: 409, codigo: 'ENTREGA_JA_DECIDIDA' })
      expect(await aplicarAtividade(rotasDaAtividade(api), a.professora, adaptadaId, a.turma)).toMatch(/^[0-9a-f-]{36}$/u)
    })

    it('a já decidida, com a função suspensa, responde ENTREGA_JA_DECIDIDA, e não FUNCAO_SUSPENSA', async () => {
      const { entregaId } = await entregaPendente(a, atividadeDeA)
      expect(await decidir(a.professora, entregaId, { decisao: 'rejeitar', justificativa: 'Rejeitada antes da suspensão.' })).toMatchObject({ status: 200 })
      await suspenderDe('coordenacao', a)
      expect(semId(await decidir(a.professora, entregaId, { decisao: 'aprovar' }))).toEqual({ status: 409, codigo: 'ENTREGA_JA_DECIDIDA' })
      expect(await noBanco(entregaId)).toMatchObject({ estado: 'rejeitada' })
    })

    it.each(ORIGENS)('com a adaptação de B suspensa (%s), a professora de A não alcança a entrega de B: NAO_ENCONTRADO, igual ao inexistente, e nunca FUNCAO_SUSPENSA', async (origem) => {
      const deB = await entregaPendente(b, atividadeDeB)
      await suspenderDe(origem, b)
      for (const sessao of [a.professora, a.colega]) {
        const resposta = semId(await decidir(sessao, deB.entregaId, { decisao: 'aprovar' }))
        expect(resposta).toEqual({ status: 404, codigo: 'NAO_ENCONTRADO' })
        expect(semId(await decidir(sessao, randomUUID(), { decisao: 'aprovar' }))).toEqual(resposta)
      }
      expect(await noBanco(deB.entregaId)).toEqual(PENDENTE)
      expect(await auditoriasDa(deB.entregaId)).toEqual([])
    })

    it('a conversa e as ferramentas suspensas, que é outra função, não seguram a aprovação da adaptação', async () => {
      const { entregaId } = await entregaPendente(a, atividadeDeA)
      await suspenderDe('coordenacao', a, 'conversa_e_ferramentas')
      await suspenderDe('turmma na escola', a, 'conversa_e_ferramentas')
      expect(await decidir(a.professora, entregaId, { decisao: 'aprovar' })).toMatchObject({ status: 200, corpo: { estado: 'aprovada' } })
    })

    it.each(ORIGENS)('a adaptação suspensa só na escola B (%s) não segura a aprovação em A, e a de B é recusada', async (origem) => {
      const deA = await entregaPendente(a, atividadeDeA)
      const deB = await entregaPendente(b, atividadeDeB)
      await suspenderDe(origem, b)
      expect(semId(await decidir(b.professora, deB.entregaId, { decisao: 'aprovar' }))).toEqual(SUSPENSA)
      // "Em todas" vale também para A; as outras duas são só de B.
      if (origem === 'turmma em todas') expect(semId(await decidir(a.professora, deA.entregaId, { decisao: 'aprovar' }))).toEqual(SUSPENSA)
      else expect(await decidir(a.professora, deA.entregaId, { decisao: 'aprovar' })).toMatchObject({ status: 200, corpo: { estado: 'aprovada' } })
    })

    it('a suspensão que se confirma enquanto a aprovação espera a trava da entrega a recusa: a leitura da suspensão vem depois da trava', async () => {
      const { entregaId } = await entregaPendente(a, atividadeDeA)
      const terceira = await bancada.pool.connect()
      let aprovando: Promise<RespostaHttp> | undefined
      let confirmada = false
      try {
        await terceira.query('begin')
        await terceira.query('select id from entrega where id = $1 for update', [entregaId])
        aprovando = decidir(a.professora, entregaId, { decisao: 'aprovar' })
        // A aprovação chegou à trava da entrega, e ainda não leu a suspensão.
        // O texto da consulta, no `pg_stat_activity`, é cortado em 1024 caracteres, e o `for update` fica depois do corte: casa o começo dela.
        await esperarNaTrava(bancada.pool, '%select "estado" from "entrega"%')
        await suspenderDe('coordenacao', a)
        await terceira.query('commit')
        confirmada = true
      } finally {
        // Se a espera falhou antes do commit, a trava da entrega não pode voltar ao pool com a conexão: desfaz, e a falha que sobe é a da espera.
        if (!confirmada) await terceira.query('rollback')
        terceira.release()
      }
      expect(semId(await (aprovando ?? Promise.reject(new Error('a aprovação não começou'))))).toEqual(SUSPENSA)
      expect(await noBanco(entregaId)).toEqual(PENDENTE)
      expect(await auditoriasDa(entregaId)).toEqual([])
    })

    it('a suspensão que se confirma depois de a aprovação ler que a função estava ativa não a desfaz: a entrega fica aprovada (a janela residual da Tech Spec §13)', async () => {
      const { entregaId } = await entregaPendente(a, atividadeDeA)
      const parada = new WriteBlockTrigger(bancada.pool, { tabela: 'entrega', evento: 'update', momento: 'before', quando: `new.id = '${entregaId}' and new.estado = 'aprovada'` })
      await parada.armar()
      onTestFinished(async () => { await parada.desarmar() })
      const aprovando = decidir(a.professora, entregaId, { decisao: 'aprovar' })
      await parada.esperarParadas()
      // A aprovação já leu a suspensão e está para gravar: a função só é suspensa agora.
      await suspenderDe('coordenacao', a)
      await parada.soltar()
      expect(await aprovando).toMatchObject({ status: 200, corpo: { estado: 'aprovada' } })
      expect(await noBanco(entregaId)).toMatchObject({ estado: 'aprovada' })
    })

    it('as duas aprovações em paralelo, com a função ativa: uma grava e a outra responde ENTREGA_JA_DECIDIDA, e a auditoria é uma só', async () => {
      const { entregaId } = await entregaPendente(a, atividadeDeA)
      const [primeira, segunda] = await Promise.all([decidir(a.professora, entregaId, { decisao: 'aprovar' }), decidir(a.professora, entregaId, { decisao: 'aprovar' })])
      expect([primeira.status, segunda.status].sort()).toEqual([200, 409])
      expect([primeira, segunda].map((resposta) => resposta.corpo.erro?.codigo).filter((codigo) => codigo !== undefined)).toEqual(['ENTREGA_JA_DECIDIDA'])
      expect(await auditoriasDa(entregaId)).toHaveLength(1)
    })
  })
  describe('as discursivas na lista (discursiva-e-redacao, 14.0; RF11)', () => {
    const rotas = () => rotasDaAtividade(api)
    const daAplicacao = async (sessao: TestSessao, atividadeAplicadaId: string) => (await listar(sessao, '?limite=100')).itens.find((item) => item.atividadeAplicadaId === atividadeAplicadaId)

    it('o lote pendente da mista traz quantas objetivas ela tem e quantas discursivas esperam; a em branco não conta, e cada correção salva baixa a conta', async () => {
      const [ana, bia, caio] = await alunosComSessao(bancada, a, a.turma, ['Aluna Sintética Ana', 'Aluna Sintética Bia', 'Aluno Sintético Caio'])
      if (ana === undefined || bia === undefined || caio === undefined) throw new Error('alunos não montados')
      const id = await aplicarAtividade(rotas(), a.professora, await criarMista(bancada, a), a.turma)
      await responderProva(rotas(), ana, id, [0, 1, 2, 3, 0], false)
      await responderProva(rotas(), bia, id, [0, 1, 2, 3, 0], false)
      await responderProva(rotas(), caio, id, [0, 1, 2, 3, 0], false)
      expect((await rotas().escrever(ana, id, 6, 'Texto sintético da Ana.', 1)).status).toBe(200)
      expect((await rotas().escrever(bia, id, 6, 'Texto sintético da Bia.', 1)).status).toBe(200)
      // O Caio abriu a prova e só deixou espaço: é resposta em branco, e não espera correção.
      expect((await rotas().escrever(caio, id, 6, '   \n ', 1)).status).toBe(200)
      expect(await encerrarAtividade(rotas(), a.professora, id)).not.toBeNull()

      expect((await daAplicacao(a.professora, id))?.discursivas).toEqual({ objetivas: 5, pendentes: 2 })
      await corrigirDiscursiva(rotas(), bancada, a.professora, id, 6, ana)
      expect((await daAplicacao(a.professora, id))?.discursivas).toEqual({ objetivas: 5, pendentes: 1 })
    })

    it('a redação traz `objetivas: 0`; a versão adaptada e o lote só de objetivas não trazem o campo', async () => {
      const [ana] = await alunosComSessao(bancada, a, a.turma, ['Aluna Sintética Ana da Redação'])
      if (ana === undefined) throw new Error('aluno não montado')
      const id = await aplicarAtividade(rotas(), a.professora, await escreverRedacaoAMao(api, a), a.turma)
      expect((await rotas().comecar(ana, id)).status).toBe(200)
      expect((await rotas().escrever(ana, id, 1, 'Redação sintética da Ana.', 1)).status).toBe(200)
      expect(await encerrarAtividade(rotas(), a.professora, id)).not.toBeNull()
      expect((await daAplicacao(a.professora, id))?.discursivas).toEqual({ objetivas: 0, pendentes: 1 })

      const soDeObjetivas = await lotePendente(a, atividadeDeA)
      const lista = (await listar(a.professora, '?limite=100')).itens
      expect(lista.find((item) => item.id === soDeObjetivas)).not.toHaveProperty('discursivas')
      const adaptada = await entregaPendente(a, atividadeDeA)
      expect(lista.concat((await listar(a.professora, '?limite=100')).itens).find((item) => item.id === adaptada.entregaId)).not.toHaveProperty('discursivas')
    })

    it('o lote decidido diz `pendentes: 0`, e a contagem não alcança a escola vizinha', async () => {
      const [ana] = await alunosComSessao(bancada, a, a.turma, ['Aluna Sintética Ana Rejeitada'])
      if (ana === undefined) throw new Error('aluno não montado')
      const id = await aplicarAtividade(rotas(), a.professora, await criarMista(bancada, a), a.turma)
      await responderProva(rotas(), ana, id, [0, 1, 2, 3, 0], false)
      expect((await rotas().escrever(ana, id, 6, 'Texto sintético da Ana.', 1)).status).toBe(200)
      const entregaId = await encerrarAtividade(rotas(), a.professora, id)
      if (entregaId === null) throw new Error('lote não criado')
      expect((await daAplicacao(a.professora, id))?.discursivas?.pendentes).toBe(1)
      expect((await rotas().rejeitar(a.professora, entregaId)).status).toBe(200)
      expect((await daAplicacao(a.professora, id))?.discursivas).toEqual({ objetivas: 5, pendentes: 0 })
      expect((await listar(b.professora, '?limite=100')).itens.find((item) => item.id === entregaId)).toBeUndefined()
    })

    it('a contagem por aplicação só alcança a escola e o ano do contexto: cada cláusula de escopo separa sozinha (regra 10)', async () => {
      const [ana] = await alunosComSessao(bancada, a, a.turma, ['Aluna Sintética Ana do Escopo'])
      if (ana === undefined) throw new Error('aluno não montado')
      const id = await aplicarAtividade(rotas(), a.professora, await criarMista(bancada, a), a.turma)
      await responderProva(rotas(), ana, id, [0, 1, 2, 3, 0], false)
      expect((await rotas().escrever(ana, id, 6, 'Texto sintético da Ana.', 1)).status).toBe(200)
      expect(await encerrarAtividade(rotas(), a.professora, id)).not.toBeNull()
      const contar = (escolaId: string, anoLetivoId: string, dono: typeof a) =>
        runInContext({ requisicaoId: randomUUID(), escolaId, usuarioId: dono.professora.usuarioId, papel: 'professor' as const, sessaoId: dono.professora.sessaoId, anoLetivoId }, () => new CorrecaoRepository(bancada.banco).pendentesPorAplicacao([id]))
      expect((await contar(a.escolaId, a.anoLetivoId, a)).get(id)).toBe(1)
      // A conta da lista e a da tela do lote são duas leituras da mesma regra (a em branco não conta; qualquer versão da correção cobre a resposta): dão o mesmo número.
      const doLote = await comoPessoa(a, a.professora, 'professor', () => new CorrecaoRepository(bancada.banco).discursivasPendentes(id, [6]))
      expect(Object.values(doLote).reduce((soma, quantas) => soma + quantas, 0)).toBe(1)
      // Cada cláusula de escopo se prova sozinha: com a escola de fora e o ano de dentro, só o `escolaId` separa; com a escola de dentro e o ano de fora, só o `anoLetivoId`.
      expect((await contar(b.escolaId, a.anoLetivoId, b)).size).toBe(0)
      expect((await contar(a.escolaId, b.anoLetivoId, a)).size).toBe(0)
      // Página sem lote pendente com discursiva (o caso comum do Início): nada é lido.
      const repository = new CorrecaoRepository(bancada.banco)
      let leituras = 0
      const escritas = repository.escritasDasAplicacoes.bind(repository)
      repository.escritasDasAplicacoes = (ids) => {
        leituras += 1
        return escritas(ids)
      }
      expect((await comoPessoa(a, a.professora, 'professor', () => repository.pendentesPorAplicacao([]))).size).toBe(0)
      expect(leituras).toBe(0)
    })

    it('o `EXPLAIN (ANALYZE)` da contagem da página, com a escola fora da estatística e com correções de outras aplicações dela, lê as duas tabelas pela aplicação e custa pouco por aplicação (regra 80, item 8)', async () => {
      const aplicacoes = [randomUUID(), randomUUID()]
      const cliente = await bancada.pool.connect()
      try {
        await cliente.query('begin')
        // O volume das outras escolas, sem montar as FKs: só dentro desta transação, que termina em `rollback`.
        await cliente.query('set local session_replication_role = replica')
        const grupos = 'select gen_random_uuid() as escola, gen_random_uuid() as ano, gen_random_uuid() as aplicacao from generate_series(1, 40)'
        await cliente.query(`insert into resposta_discursiva (escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id, numero, texto) select e.escola, e.ano, e.aplicacao, gen_random_uuid(), 4 + n % 2, 'Texto sintético de volume' from (${grupos}) e, generate_series(1, 500) n`)
        await cliente.query(`insert into correcao_discursiva (escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id, numero, versao, cega, corrigida_por) select e.escola, e.ano, e.aplicacao, gen_random_uuid(), 4 + n % 2, 1, false, gen_random_uuid() from (${grupos}) e, generate_series(1, 500) n`)
        for (const tabela of ['resposta_discursiva', 'correcao_discursiva']) await cliente.query(`analyze ${tabela}`)
        // A escola da A entra depois do `analyze`: para o planejador, ela não tem linha. Ela tem as duas aplicações da página (com pendente) e outras 40 aplicações já corrigidas, que a consulta amarrada à linha de fora varria uma a uma.
        for (const aplicacao of aplicacoes) {
          await cliente.query(`insert into resposta_discursiva (escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id, numero, texto) select $1, $2, $3, gen_random_uuid(), 4, 'Texto sintético da A' from generate_series(1, 30)`, [a.escolaId, a.anoLetivoId, aplicacao])
        }
        await cliente.query(
          `insert into resposta_discursiva (escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id, numero, texto) select $1, $2, g.aplicacao, gen_random_uuid(), 4 + n % 2, 'Texto sintético de aplicação corrigida' from (select gen_random_uuid() as aplicacao from generate_series(1, 40)) g, generate_series(1, 100) n`,
          [a.escolaId, a.anoLetivoId],
        )
        await cliente.query(
          `insert into correcao_discursiva (escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id, numero, versao, cega, corrigida_por) select $1, $2, g.aplicacao, gen_random_uuid(), 4 + n % 2, 1, false, gen_random_uuid() from (select gen_random_uuid() as aplicacao from generate_series(1, 40)) g, generate_series(1, 100) n`,
          [a.escolaId, a.anoLetivoId],
        )
        await cliente.query('set local enable_seqscan = off')
        await cliente.query('set local enable_bitmapscan = off')
        // As leituras que `pendentesPorAplicacao` monta de verdade: o repository é o mesmo, e o que ele manda ao banco é o que se mede (duas aplicações na página, e duas leituras, uma por tabela).
        const repository = new CorrecaoRepository(bancada.banco)
        const montadas: Array<{ sql: string; params: unknown[] }> = []
        const escritas = repository.escritasDasAplicacoes.bind(repository)
        const corrigidas = repository.corrigidasDasAplicacoes.bind(repository)
        repository.escritasDasAplicacoes = (ids) => {
          const consulta = escritas(ids)
          montadas.push(consulta.toSQL())
          return consulta
        }
        repository.corrigidasDasAplicacoes = (ids) => {
          const consulta = corrigidas(ids)
          montadas.push(consulta.toSQL())
          return consulta
        }
        await comoPessoa(a, a.professora, 'professor', () => repository.pendentesPorAplicacao(aplicacoes))
        expect(montadas).toHaveLength(2)
        interface No {
          'Node Type': string
          'Relation Name'?: string
          'Index Cond'?: string
          'Index Name'?: string
          Filter?: string
          'Shared Hit Blocks'?: number
          'Shared Read Blocks'?: number
          Plans?: No[]
        }
        let buffers = 0
        const resumos: string[] = []
        for (const { sql: texto, params } of montadas) {
          const { rows } = await cliente.query<{ 'QUERY PLAN': Array<{ Plan: No }> }>(`explain (analyze, buffers, format json) ${texto}`, params)
          const raiz = rows[0]?.['QUERY PLAN'][0]?.Plan
          if (raiz === undefined) throw new Error('plano não lido')
          const nos: No[] = []
          const andar = (no: No): void => {
            nos.push(no)
            for (const filho of no.Plans ?? []) andar(filho)
          }
          andar(raiz)
          const resumo = nos.map((no) => `${no['Node Type']} ${no['Relation Name'] ?? '-'} ${no['Index Name'] ?? ''} ${no['Index Cond'] ?? ''} filtro=${no.Filter ?? ''} hit=${String(no['Shared Hit Blocks'])}`).join(' > ')
          resumos.push(resumo)
          // Com a escola fora da estatística, o planejador conta uma linha para ela e escolhe, entre os índices que começam na escola, o menor: a condição do índice cita a escola, e a aplicação pode ficar no filtro. A regra que importa é a
          // passada única: cada leitura toca a escola uma vez (linear), e nenhuma toca a escola uma vez por resposta (a junção amarrada à linha de fora lia 119 mil buffers por consulta nesta mesma massa).
          const tabelas = nos.filter((no) => no['Relation Name'] === 'resposta_discursiva' || no['Relation Name'] === 'correcao_discursiva')
          expect(tabelas.length, resumo).toBeGreaterThan(0)
          for (const no of tabelas) {
            expect(no['Node Type'], resumo).toMatch(/Index/)
            expect(no['Index Cond'], resumo).toContain('escola_id')
          }
          buffers += (raiz['Shared Hit Blocks'] ?? 0) + (raiz['Shared Read Blocks'] ?? 0)
        }
        // A escola desta massa tem 8 mil linhas nas duas tabelas (4 mil correções e 4 mil respostas): as duas passadas custam da ordem disso, e a consulta amarrada à linha de fora custava 119 mil buffers só na correção.
        expect(buffers, resumos.join('\n')).toBeLessThan(20_000)
      } finally {
        await cliente.query('rollback')
        cliente.release()
      }
    })
  })
})
