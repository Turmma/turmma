import { DomainException, runInContext, type Database, type RequestContext } from '@educa/core'
import { atencaoDaTurmaResponseSchema, ErrorCode, evolucaoDaTurmaResponseSchema, fichaDoAlunoResponseSchema, type PapelDeUsuario } from '@educa/shared'
import { drizzle } from 'drizzle-orm/node-postgres'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { MedidorDeTeste } from '../../../../../tools/testes/metricas.ts'
import { alunosComSessao, aplicarAtividade, aprovarOLote, criarAtividade, encerrarAtividade, responderProva, rotasDaAtividade, type RotasDaAtividade } from '../../../test/atividade.fixture.js'
import { comoPessoa, montarEscolaComAssistente, PAPEL_DE_REDE, vincularProfessor, type EscolaComAssistente } from '../../../test/escola-assistente.fixture.js'
import { semearContestacao } from '../../../test/gabarito.fixture.js'
import { SessaoFixtures, type TestSessao } from '../../../test/sessao.fixture.js'
import { subirApi, type TestApi } from '../../../test/test-api.js'
import { AtencaoRepository } from './atencao.repository.js'
import { AtencaoService } from './atencao.service.js'
import { EvolucaoService } from './evolucao.service.js'
import { FichaService } from './ficha.service.js'

/**
 * O isolamento de "Atenção na turma" (atencao-na-turma, 3.0, 5.0, 6.0 e 7.0; regra 10; cenários §2), na lista, na ficha e na evolução: outra escola, outro ano, professor sem vínculo `confirmado`, outro papel e id malformado respondem como a turma inexistente; na ficha, também a pessoa
 * que não é aluno da turma. Nas duas escolas há dado que a leitura mostraria (um lote aprovado, uma tentativa e um aluno sem envio): o vazio de um caso não é falta de dado.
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

  const daLista = (turmaId: string) => `/v1/turmas/${turmaId}/atencao`
  const daFicha = (turmaId: string, alunoId: string) => `/v1/turmas/${turmaId}/alunos/${alunoId}/ficha`
  const daEvolucao = (turmaId: string) => `/v1/turmas/${turmaId}/evolucao`

  async function pedir(sessao: TestSessao, caminho: string): Promise<{ status: number; codigo: string | undefined; corpo: Record<string, unknown> }> {
    const resposta = await rotas.pedir(sessao, 'GET', caminho)
    return { status: resposta.status, codigo: resposta.corpo.erro?.codigo, corpo: resposta.corpo }
  }

  const ler = (sessao: TestSessao, turmaId: string) => pedir(sessao, daLista(turmaId))

  /** A recusa é a do que não existe: mesmo status, mesmo código e mesma mensagem, para a mesma pessoa. */
  async function respondeComoOInexistente(sessao: TestSessao, caminho: string, doInexistente: string): Promise<void> {
    const semRequisicao = (corpo: Record<string, unknown>) => ({ ...(corpo['erro'] as Record<string, unknown>), requisicaoId: undefined })
    const alvo = await pedir(sessao, caminho)
    const inexistente = await pedir(sessao, doInexistente)
    expect({ status: alvo.status, codigo: alvo.codigo }).toEqual(NAO_ENCONTRADO)
    expect(alvo.status).toBe(inexistente.status)
    expect(semRequisicao(alvo.corpo)).toEqual(semRequisicao(inexistente.corpo))
  }

  const recusadaComoInexistente = (sessao: TestSessao, turmaId: string) => respondeComoOInexistente(sessao, daLista(turmaId), daLista(randomUUID()))
  const fichaRecusada = (sessao: TestSessao, turmaId: string, alunoId: string) => respondeComoOInexistente(sessao, daFicha(turmaId, alunoId), daFicha(randomUUID(), randomUUID()))
  const evolucaoRecusada = (sessao: TestSessao, turmaId: string) => respondeComoOInexistente(sessao, daEvolucao(turmaId), daEvolucao(randomUUID()))
  /** Os lotes aprovados que a evolução contou, com status 200. */
  async function lotesNaEvolucao(sessao: TestSessao, turmaId: string): Promise<number> {
    const resposta = await pedir(sessao, daEvolucao(turmaId))
    expect({ status: resposta.status, codigo: resposta.codigo }).toEqual({ status: 200, codigo: undefined })
    return evolucaoDaTurmaResponseSchema.parse(resposta.corpo).lotesAprovados
  }
  /** O aluno que a ficha devolveu, com status 200. */
  async function fichaLida(sessao: TestSessao, turmaId: string, alunoId: string): Promise<string> {
    const resposta = await pedir(sessao, daFicha(turmaId, alunoId))
    expect({ status: resposta.status, codigo: resposta.codigo }).toEqual({ status: 200, codigo: undefined })
    return fichaDoAlunoResponseSchema.parse(resposta.corpo).aluno.id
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
    for (const papel of ['coordenador', 'aluno', PAPEL_DE_REDE] as const) {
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
      vinculosDoAluno: (repositorio) => repositorio.vinculosDoAluno(b.turma, b.aluno.usuarioId),
      'acertos de um aluno': (repositorio) => repositorio.acertos(b.turma, [b.quimica], b.aluno.usuarioId),
      'acertos por aluno e habilidade, de todas as disciplinas': (repositorio) => repositorio.acertosPorAlunoEHabilidade(b.turma, 'todas'),
      'acertos por aluno e habilidade, nas disciplinas dadas': (repositorio) => repositorio.acertosPorAlunoEHabilidade(b.turma, [b.quimica]),
      lotesDoAluno: (repositorio) => repositorio.lotesDoAluno([daB], b.aluno.usuarioId),
      'tentativas de um aluno': (repositorio) => repositorio.tentativas([daB], b.aluno.usuarioId),
      contestacoes: (repositorio) => repositorio.contestacoes([daB], b.aluno.usuarioId),
    }
    await semearContestacao(bancada, b, daB, b.aluno, 1, 1)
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

  /** Um aluno novo da turma, com sessão: sem ele o caso cai aqui, dizendo por quê, e não numa recusa de id vazio. */
  async function alunoNovo(escola: EscolaComAssistente, turmaId: string, nome: string): Promise<TestSessao> {
    const [aluno] = await alunosComSessao(bancada, escola, turmaId, [nome])
    if (aluno === undefined) throw new Error(`a fixture não devolveu o aluno: ${nome}`)
    return aluno
  }

  it('no repository, os lotes de um aluno são os dele e só os das aplicações pedidas; no contexto da escola dele, acha o vínculo; os acertos pedidos de um aluno são só os dele', async () => {
    const c = await montarEscolaComAssistente(api, bancada)
    const lida = await comDado(c)
    const colega = await alunoNovo(c, c.turma, 'Aluno Sintético Colega')
    const outra = await aplicarAtividade(rotas, c.professora, await criarAtividade(bancada, c), c.turma)
    const comColega = await aplicarAtividade(rotas, c.professora, await criarAtividade(bancada, c), c.turma)
    await responderProva(rotas, c.aluno, outra, [0])
    for (const aplicacao of [comColega, outra]) await responderProva(rotas, colega, aplicacao, [0])
    await encerrarAtividade(rotas, c.professora, outra)
    await encerrarAtividade(rotas, c.professora, comColega)
    await aprovarOLote(rotas, c.professora, comColega)

    await comoPessoa(c, c.professora, 'professor', async () => {
      const repositorio = new AtencaoRepository(bancada.banco)
      expect(await repositorio.lotesDoAluno([lida, comColega], c.aluno.usuarioId)).toEqual([{ atividadeAplicadaId: lida, estado: 'aprovada' }])
      expect(await repositorio.lotesDoAluno([outra], c.aluno.usuarioId)).toEqual([{ atividadeAplicadaId: outra, estado: 'pendente' }])
      expect((await repositorio.vinculosDoAluno(c.turma, c.aluno.usuarioId)).map((vinculo) => [vinculo.alunoId, vinculo.estado])).toEqual([[c.aluno.usuarioId, 'confirmado']])
      const alunosDosAcertos = async (alunoId?: string) => new Set((await repositorio.acertos(c.turma, [c.quimica], alunoId)).map((acerto) => acerto.alunoId))
      // Sem o aluno pedido, os dois têm acerto em lote aprovado: o recorte de um só não é falta de dado do outro.
      expect(await alunosDosAcertos()).toEqual(new Set([c.aluno.usuarioId, colega.usuarioId]))
      expect(await alunosDosAcertos(c.aluno.usuarioId)).toEqual(new Set([c.aluno.usuarioId]))

      const consultas: string[] = []
      const comRegistro = new AtencaoRepository(drizzle({ client: bancada.pool, casing: 'snake_case', logger: { logQuery: (consulta) => consultas.push(consulta) } }) as unknown as Database)
      expect(await comRegistro.lotesDoAluno([lida], c.aluno.usuarioId)).toHaveLength(1)
      expect(consultas).toHaveLength(1)
      expect(await comRegistro.lotesDoAluno([], c.aluno.usuarioId)).toEqual([])
      expect(consultas).toHaveLength(1)
    })
  })

  it('no repository, as contestações e as tentativas de um aluno são as dele, só das aplicações pedidas; sem aplicação, as contestações e as extensões não consultam', async () => {
    const c = await montarEscolaComAssistente(api, bancada)
    const lida = await comDado(c)
    const colega = await alunoNovo(c, c.turma, 'Aluno Sintético Colega')
    const outra = await aplicarAtividade(rotas, c.professora, await criarAtividade(bancada, c), c.turma)
    for (const aluno of [c.aluno, colega]) await responderProva(rotas, aluno, outra, [1])
    await encerrarAtividade(rotas, c.professora, outra)
    await aprovarOLote(rotas, c.professora, outra)
    await semearContestacao(bancada, c, lida, c.aluno, 1, 1)
    await semearContestacao(bancada, c, outra, c.aluno, 2, 2)
    await semearContestacao(bancada, c, outra, colega, 3, 3)

    await comoPessoa(c, c.professora, 'professor', async () => {
      const consultas: string[] = []
      const repositorio = new AtencaoRepository(drizzle({ client: bancada.pool, casing: 'snake_case', logger: { logQuery: (consulta) => consultas.push(consulta) } }) as unknown as Database)
      const contestadas = async (aplicacoes: string[], alunoId: string) => (await repositorio.contestacoes(aplicacoes, alunoId)).map((contestacao) => [contestacao.atividadeAplicadaId, contestacao.questao])
      expect(await contestadas([lida], c.aluno.usuarioId)).toEqual([[lida, 1]])
      expect(await contestadas([outra], c.aluno.usuarioId)).toEqual([[outra, 2]])
      expect(await contestadas([outra], colega.usuarioId)).toEqual([[outra, 3]])
      const comTentativa = async (alunoId?: string) => new Set((await repositorio.tentativas([outra], alunoId)).map((tentativa) => tentativa.alunoId))
      expect(await comTentativa()).toEqual(new Set([c.aluno.usuarioId, colega.usuarioId]))
      expect(await comTentativa(colega.usuarioId)).toEqual(new Set([colega.usuarioId]))
      // O aluno tem tentativa em três aplicações da turma: só a pedida volta.
      expect((await repositorio.tentativas([outra], c.aluno.usuarioId)).map((tentativa) => tentativa.atividadeAplicadaId)).toEqual([outra])

      const antes = consultas.length
      expect(await repositorio.contestacoes([], c.aluno.usuarioId)).toEqual([])
      expect(await repositorio.extensoes([])).toEqual([])
      expect(consultas).toHaveLength(antes)
    })
  })

  it('no repository, os vínculos do aluno na turma saem do mais antigo para o mais novo, pela criação e não pela ordem em que foram gravados', async () => {
    const c = await montarEscolaComAssistente(api, bancada)
    const voltou = await alunoNovo(c, c.turma, 'Aluno Sintético Voltou')
    await sql(`update vinculo set estado = 'encerrado', motivo_encerramento = 'realocacao', encerrado_em = now(), criado_em = now() - interval '1 day' where usuario_id = $1 and turma_id = $2`, [voltou.usuarioId, c.turma])
    // Gravado depois e com a criação mais antiga.
    await sql(`insert into vinculo (escola_id, ano_letivo_id, usuario_id, turma_id, papel, estado, criado_por, decidido_em, criado_em) values ($1, $2, $3, $4, 'aluno', 'confirmado', $5, now(), now() - interval '2 days')`, [c.escolaId, c.anoLetivoId, voltou.usuarioId, c.turma, c.coordenacao.usuarioId])

    const lidos = await comoPessoa(c, c.professora, 'professor', () => new AtencaoRepository(bancada.banco).vinculosDoAluno(c.turma, voltou.usuarioId))
    expect(lidos.map((vinculo) => vinculo.estado)).toEqual(['confirmado', 'encerrado'])
  })

  describe('a ficha', () => {
    it('ficha: a turma da escola B pelo token da A, e a turma onde a professora não leciona, respondem como a inexistente', async () => {
      expect(await fichaLida(a.professora, a.turma, a.aluno.usuarioId)).toBe(a.aluno.usuarioId)
      expect(await fichaLida(b.professora, b.turma, b.aluno.usuarioId)).toBe(b.aluno.usuarioId)
      await fichaRecusada(a.professora, b.turma, b.aluno.usuarioId)
      await fichaRecusada(b.professora, a.turma, a.aluno.usuarioId)
      await fichaRecusada(a.colega, a.turma, a.aluno.usuarioId)
    })

    it('ficha: o vínculo da professora encerrado nesta turma, e confirmado em outra, o pendente e o contestado não dão a leitura', async () => {
      const professora = await bancada.sessao(a.escolaId, 'professor')
      await vincularProfessor(bancada, a, professora.usuarioId, a.turma, a.quimica)
      await vincularProfessor(bancada, a, professora.usuarioId, a.outraTurma, a.quimica)
      expect(await fichaLida(professora, a.turma, a.aluno.usuarioId)).toBe(a.aluno.usuarioId)
      await sql(`update vinculo set estado = 'encerrado', motivo_encerramento = 'realocacao', encerrado_em = now() where usuario_id = $1 and turma_id = $2`, [professora.usuarioId, a.turma])
      await fichaRecusada(professora, a.turma, a.aluno.usuarioId)
      await vincularProfessor(bancada, a, professora.usuarioId, a.turma, a.quimica, 'pendente')
      await fichaRecusada(professora, a.turma, a.aluno.usuarioId)
      await sql(`update vinculo set estado = 'contestado', contestacao = 'nao_leciono', decidido_em = now() where usuario_id = $1 and turma_id = $2 and estado = 'pendente'`, [professora.usuarioId, a.turma])
      await fichaRecusada(professora, a.turma, a.aluno.usuarioId)
    })

    it('ficha: a escola sem ano em curso: a ficha responde como a inexistente', async () => {
      const c = await montarEscolaComAssistente(api, bancada)
      expect(await fichaLida(c.professora, c.turma, c.aluno.usuarioId)).toBe(c.aluno.usuarioId)
      expect((await rotas.pedir(c.coordenacao, 'POST', `/v1/anos-letivos/${c.anoLetivoId}/encerrar`)).status).toBe(200)

      await fichaRecusada(c.professora, c.turma, c.aluno.usuarioId)
    })

    it('ficha: a coordenação e o aluno não têm a rota, nem na turma deles', async () => {
      for (const sessao of [a.coordenacao, a.aluno]) await fichaRecusada(sessao, a.turma, a.aluno.usuarioId)
    })

    it('ficha: chamado direto, o service recusa coordenação, aluno e rede mesmo para quem tem o vínculo de professor na turma', async () => {
      const lerComo = (papel: PapelDeUsuario) => comoPessoa(a, a.professora, papel, () => new FichaService(bancada.banco).read(a.turma, a.aluno.usuarioId))
      expect((await lerComo('professor')).aluno.id).toBe(a.aluno.usuarioId)
      for (const papel of ['coordenador', 'aluno', PAPEL_DE_REDE] as const) {
        await expect(lerComo(papel)).rejects.toEqual(new DomainException(ErrorCode.NAO_ENCONTRADO))
      }
    })

    it('ficha: o alunoId de outra turma da mesma professora, de outra escola, de professor da própria turma e o inexistente respondem o mesmo NAO_ENCONTRADO', async () => {
      const professora = await bancada.sessao(a.escolaId, 'professor')
      await vincularProfessor(bancada, a, professora.usuarioId, a.turma, a.quimica)
      await vincularProfessor(bancada, a, professora.usuarioId, a.outraTurma, a.quimica)
      const daOutra = await alunoNovo(a, a.outraTurma, 'Aluna Sintética Da Outra Turma')
      expect(await fichaLida(professora, a.outraTurma, daOutra.usuarioId)).toBe(daOutra.usuarioId)

      for (const alunoId of [daOutra.usuarioId, b.aluno.usuarioId, professora.usuarioId, a.deFisica.usuarioId, randomUUID()]) await respondeComoOInexistente(professora, daFicha(a.turma, alunoId), daFicha(a.turma, randomUUID()))
    })

    it('ficha: a pessoa com o vínculo de aluno pendente ou contestado na turma responde como a inexistente, e não como quem saiu', async () => {
      const { usuarioId: alunoId } = await alunoNovo(a, a.turma, 'Aluno Sintético Sem Confirmação')
      expect(await fichaLida(a.professora, a.turma, alunoId)).toBe(alunoId)
      const recusado = () => respondeComoOInexistente(a.professora, daFicha(a.turma, alunoId), daFicha(a.turma, randomUUID()))

      await sql(`update vinculo set estado = 'pendente', decidido_em = null where usuario_id = $1 and turma_id = $2`, [alunoId, a.turma])
      await recusado()
      await sql(`update vinculo set estado = 'contestado', contestacao = 'turma_errada', decidido_em = now() where usuario_id = $1 and turma_id = $2`, [alunoId, a.turma])
      await recusado()
      await sql(`delete from vinculo where usuario_id = $1 and turma_id = $2`, [alunoId, a.turma])
      await recusado()
    })

    it('ficha: o :id e o :alunoId malformados respondem como o inexistente', async () => {
      for (const malformado of ['abc', '1', `${a.turma}x`]) {
        await fichaRecusada(a.professora, malformado, a.aluno.usuarioId)
        await respondeComoOInexistente(a.professora, daFicha(a.turma, malformado), daFicha(a.turma, randomUUID()))
      }
    })
  })

  describe('a evolução', () => {
    it('evolução: a turma da escola B pelo token da A, e a turma onde a professora não leciona, respondem como a inexistente', async () => {
      expect(await lotesNaEvolucao(a.professora, a.turma)).toBe(1)
      expect(await lotesNaEvolucao(b.professora, b.turma)).toBe(1)
      await evolucaoRecusada(a.professora, b.turma)
      await evolucaoRecusada(b.professora, a.turma)
      await evolucaoRecusada(a.colega, a.turma)
    })

    it('evolução: o vínculo da professora encerrado nesta turma, e confirmado em outra, o pendente e o contestado não dão a leitura', async () => {
      const professora = await bancada.sessao(a.escolaId, 'professor')
      await vincularProfessor(bancada, a, professora.usuarioId, a.turma, a.quimica)
      await vincularProfessor(bancada, a, professora.usuarioId, a.outraTurma, a.quimica)
      expect(await lotesNaEvolucao(professora, a.turma)).toBe(1)
      await sql(`update vinculo set estado = 'encerrado', motivo_encerramento = 'realocacao', encerrado_em = now() where usuario_id = $1 and turma_id = $2`, [professora.usuarioId, a.turma])
      await evolucaoRecusada(professora, a.turma)
      expect(await lotesNaEvolucao(professora, a.outraTurma)).toBe(0)
      await vincularProfessor(bancada, a, professora.usuarioId, a.turma, a.quimica, 'pendente')
      await evolucaoRecusada(professora, a.turma)
      await sql(`update vinculo set estado = 'contestado', contestacao = 'nao_leciono', decidido_em = now() where usuario_id = $1 and turma_id = $2 and estado = 'pendente'`, [professora.usuarioId, a.turma])
      await evolucaoRecusada(professora, a.turma)
    })

    it('evolução: a escola sem ano em curso: a turma responde como a inexistente', async () => {
      const c = await montarEscolaComAssistente(api, bancada)
      await comDado(c)
      expect(await lotesNaEvolucao(c.professora, c.turma)).toBe(1)
      expect((await rotas.pedir(c.coordenacao, 'POST', `/v1/anos-letivos/${c.anoLetivoId}/encerrar`)).status).toBe(200)

      await evolucaoRecusada(c.professora, c.turma)
    })

    it('evolução: o :id malformado responde como a inexistente', async () => {
      for (const malformado of ['abc', '1', `${a.turma}x`]) await evolucaoRecusada(a.professora, malformado)
    })

    it('evolução: a coordenação e o aluno não têm a rota, nem na turma deles', async () => {
      for (const sessao of [a.coordenacao, a.aluno]) await evolucaoRecusada(sessao, a.turma)
    })

    it('evolução: chamado direto, o service recusa coordenação, aluno e rede mesmo para quem tem o vínculo de professor na turma', async () => {
      const lerComo = (papel: PapelDeUsuario) => comoPessoa(a, a.professora, papel, () => new EvolucaoService(bancada.banco).read(a.turma))
      expect((await lerComo('professor')).lotesAprovados).toBe(1)
      for (const papel of ['coordenador', 'aluno', PAPEL_DE_REDE] as const) {
        await expect(lerComo(papel)).rejects.toEqual(new DomainException(ErrorCode.NAO_ENCONTRADO))
      }
    })
  })
})
