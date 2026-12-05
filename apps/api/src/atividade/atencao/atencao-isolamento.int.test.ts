import { DomainException, runInContext, type RequestContext } from '@educa/core'
import { atencaoDaTurmaResponseSchema, ErrorCode, type PapelDeUsuario } from '@educa/shared'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { MedidorDeTeste } from '../../../../../tools/testes/metricas.ts'
import { aplicarAtividade, aprovarOLote, criarAtividade, encerrarAtividade, responderProva, rotasDaAtividade, type RotasDaAtividade } from '../../../test/atividade.fixture.js'
import { comoPessoa, montarEscolaComAssistente, vincularProfessor, type EscolaComAssistente } from '../../../test/escola-assistente.fixture.js'
import { SessaoFixtures, type TestSessao } from '../../../test/sessao.fixture.js'
import { subirApi, type TestApi } from '../../../test/test-api.js'
import { AtencaoRepository } from './atencao.repository.js'
import { AtencaoService } from './atencao.service.js'

/**
 * O isolamento de "Atenção na turma" (atencao-na-turma, 3.0; regra 10; cenários §2): outra escola, outro ano, professor sem vínculo `confirmado`, outro papel e id malformado respondem como a turma inexistente. Nas duas escolas há dado que a leitura
 * mostraria (um lote aprovado, uma tentativa e um aluno sem envio): o vazio de um caso não é falta de dado.
 */
describe('o isolamento da atenção na turma', () => {
  const bancada = new SessaoFixtures()
  const medidor = new MedidorDeTeste()
  let api: TestApi
  let rotas: RotasDaAtividade
  let a: EscolaComAssistente
  let b: EscolaComAssistente
  /** A atividade de cada escola, encerrada, com o lote aprovado do aluno dela. */
  let daB: string

  const sql = async <Registro extends Record<string, unknown>>(texto: string, valores: unknown[] = []): Promise<Registro[]> => (await bancada.pool.query(texto, valores)).rows as Registro[]
  const NAO_ENCONTRADO = { status: 404, codigo: 'NAO_ENCONTRADO' }

  async function ler(sessao: TestSessao, turmaId: string): Promise<{ status: number; codigo: string | undefined; corpo: Record<string, unknown> }> {
    const resposta = await rotas.pedir(sessao, 'GET', `/v1/turmas/${turmaId}/atencao`)
    return { status: resposta.status, codigo: resposta.corpo.erro?.codigo, corpo: resposta.corpo }
  }

  /** A recusa é a da turma que não existe: mesmo status, mesmo código e mesma mensagem, para a mesma pessoa. */
  async function recusadaComoInexistente(sessao: TestSessao, turmaId: string): Promise<void> {
    const semRequisicao = (corpo: Record<string, unknown>) => ({ ...(corpo['erro'] as Record<string, unknown>), requisicaoId: undefined })
    const alvo = await ler(sessao, turmaId)
    const inexistente = await ler(sessao, randomUUID())
    expect({ status: alvo.status, codigo: alvo.codigo }).toEqual(NAO_ENCONTRADO)
    expect(alvo.status).toBe(inexistente.status)
    expect(semRequisicao(alvo.corpo)).toEqual(semRequisicao(inexistente.corpo))
  }

  /** Uma atividade da turma da escola, respondida toda errada pelo aluno, encerrada e aprovada, e outra encerrada sem envio. */
  async function comDado(escola: EscolaComAssistente): Promise<string> {
    const respondida = await aplicarAtividade(rotas, escola.professora, await criarAtividade(bancada, escola), escola.turma)
    await responderProva(rotas, escola.aluno, respondida, [1, 2, 3, 0, 1])
    await encerrarAtividade(rotas, escola.professora, respondida)
    await aprovarOLote(rotas, escola.professora, respondida)
    await encerrarAtividade(rotas, escola.professora, await aplicarAtividade(rotas, escola.professora, await criarAtividade(bancada, escola), escola.turma))
    return respondida
  }

  const alunosLidos = async (sessao: TestSessao, turmaId: string): Promise<string[]> => atencaoDaTurmaResponseSchema.parse((await ler(sessao, turmaId)).corpo).alunos.map((aluno) => aluno.alunoId)

  beforeAll(async () => {
    api = await subirApi(medidor.medidor, { ambiente: { LIMITE_REQ_USUARIO_MIN: '2000', LIMITE_REQ_ESCOLA_MIN: '2000' } })
    rotas = rotasDaAtividade(api)
    a = await montarEscolaComAssistente(api, bancada)
    b = await montarEscolaComAssistente(api, bancada)
    await comDado(a)
    daB = await comDado(b)
  })

  afterAll(async () => {
    await api.app.close()
    await bancada.fechar()
  })

  it('a turma da escola B pelo token da A, e a turma onde a professora não leciona, respondem como a inexistente', async () => {
    expect(await alunosLidos(a.professora, a.turma)).toEqual([a.aluno.usuarioId])
    expect(await alunosLidos(b.professora, b.turma)).toEqual([b.aluno.usuarioId])
    await recusadaComoInexistente(a.professora, b.turma)
    await recusadaComoInexistente(b.professora, a.turma)
    await recusadaComoInexistente(a.colega, a.turma)
  })

  it('o vínculo da professora encerrado nesta turma, e confirmado em outra, não dá a leitura', async () => {
    const professora = await bancada.sessao(a.escolaId, 'professor')
    await vincularProfessor(bancada, a, professora.usuarioId, a.turma, a.quimica)
    await vincularProfessor(bancada, a, professora.usuarioId, a.outraTurma, a.quimica)
    expect(await alunosLidos(professora, a.turma)).toEqual([a.aluno.usuarioId])
    await sql(`update vinculo set estado = 'encerrado', motivo_encerramento = 'realocacao', encerrado_em = now() where usuario_id = $1 and turma_id = $2`, [professora.usuarioId, a.turma])

    await recusadaComoInexistente(professora, a.turma)
    expect((await ler(professora, a.outraTurma)).status).toBe(200)
  })

  it('o vínculo pendente e o contestado não dão a leitura', async () => {
    const professora = await bancada.sessao(a.escolaId, 'professor')
    await vincularProfessor(bancada, a, professora.usuarioId, a.turma, a.quimica, 'pendente')
    await recusadaComoInexistente(professora, a.turma)
    await sql(`update vinculo set estado = 'contestado', contestacao = 'nao_leciono', decidido_em = now() where usuario_id = $1 and turma_id = $2`, [professora.usuarioId, a.turma])
    await recusadaComoInexistente(professora, a.turma)
  })

  it('a escola sem ano em curso: a turma responde como a inexistente', async () => {
    const c = await montarEscolaComAssistente(api, bancada)
    await comDado(c)
    expect(await alunosLidos(c.professora, c.turma)).toEqual([c.aluno.usuarioId])
    expect((await rotas.pedir(c.coordenacao, 'POST', `/v1/anos-letivos/${c.anoLetivoId}/encerrar`)).status).toBe(200)

    await recusadaComoInexistente(c.professora, c.turma)
  })

  it('o :id malformado responde como a inexistente', async () => {
    for (const malformado of ['abc', '1', `${a.turma}x`]) await recusadaComoInexistente(a.professora, malformado)
  })

  it('a coordenação e o aluno não têm a rota, nem na turma deles', async () => {
    for (const sessao of [a.coordenacao, a.aluno]) await recusadaComoInexistente(sessao, a.turma)
  })

  it('chamado direto, o service recusa coordenação, aluno e rede mesmo para quem tem o vínculo de professor na turma', async () => {
    const lerComo = (papel: PapelDeUsuario) => comoPessoa(a, a.professora, papel, () => new AtencaoService(bancada.banco).read(a.turma))
    expect((await lerComo('professor')).alunos.map((aluno) => aluno.alunoId)).toEqual([a.aluno.usuarioId])
    // `rede` está na matriz e não é papel de usuário: não há rota nem sessão dela, e a recusa é a do alcance.
    for (const papel of ['coordenador', 'aluno', 'rede' as unknown as PapelDeUsuario] as const) {
      await expect(lerComo(papel)).rejects.toEqual(new DomainException(ErrorCode.NAO_ENCONTRADO))
    }
  })

  it('no repository, cada leitura com os ids da B não acha nada no contexto da A, nem com a escola ou o ano trocados; no contexto da B, acha', async () => {
    const contexto = (escolaId: string, anoLetivoId: string): RequestContext => ({ requisicaoId: randomUUID(), escolaId, usuarioId: b.professora.usuarioId, papel: 'professor', sessaoId: b.professora.sessaoId, anoLetivoId })
    const leituras: Record<string, (repositorio: AtencaoRepository) => Promise<unknown[]>> = {
      alunos: (repositorio) => repositorio.alunos(b.turma),
      aplicacoes: (repositorio) => repositorio.aplicacoes(b.turma, [b.quimica]),
      acertos: (repositorio) => repositorio.acertos(b.turma, [b.quimica]),
      tentativas: (repositorio) => repositorio.tentativas([daB]),
      extensoes: (repositorio) => repositorio.extensoes([daB]),
    }
    // Uma extensão na atividade lida e outra noutra aplicação da B: sem a primeira o vazio dos outros contextos seria falta de dado, e a segunda não volta.
    const [outra] = await sql<{ id: string }>('select id from atividade_aplicada where escola_id = $1 and id <> $2', [b.escolaId, daB])
    expect(outra, 'a semente da B precisa de uma segunda aplicação, além da lida').toBeDefined()
    for (const [aplicacao, minutos] of [[daB, 10], [outra?.id, 20]] as const) {
      await sql('insert into extensao_de_tempo (escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id, minutos, concedida_por, chave) values ($1, $2, $3, null, $4, $5, $6)', [b.escolaId, b.anoLetivoId, aplicacao, minutos, b.professora.usuarioId, randomUUID()])
    }
    expect(await runInContext(contexto(b.escolaId, b.anoLetivoId), () => new AtencaoRepository(bancada.banco).extensoes([daB]))).toEqual([{ atividadeAplicadaId: daB, alunoId: null, minutos: 10 }])
    for (const [nome, leitura] of Object.entries(leituras)) {
      const em = (escolaId: string, anoLetivoId: string) => runInContext(contexto(escolaId, anoLetivoId), () => leitura(new AtencaoRepository(bancada.banco)))
      expect((await em(b.escolaId, b.anoLetivoId)).length, `${nome}, no contexto da B`).toBeGreaterThan(0)
      for (const [onde, escolaId, anoLetivoId] of [
        ['no contexto da A', a.escolaId, a.anoLetivoId],
        ['com a escola da A e o ano da B', a.escolaId, b.anoLetivoId],
        ['com a escola da B e o ano de ninguém', b.escolaId, randomUUID()],
      ] as const) {
        expect(await em(escolaId, anoLetivoId), `${nome} ${onde}`).toEqual([])
      }
    }
  })
})
