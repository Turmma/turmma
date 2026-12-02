import { runInContext, type RequestContext } from '@educa/core'
import { correcaoDoLoteResponseSchema, desempenhoDaTurmaResponseSchema, listaDeAtividadesAplicadasResponseSchema, meuDiagnosticoResponseSchema, type PapelDeUsuario } from '@educa/shared'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { MedidorDeTeste } from '../../../../../tools/testes/metricas.ts'
import {
  alunosComSessao,
  aplicarAtividade,
  aprovarOLote,
  conteudoDeTeste,
  corrigirGabaritoNoBanco,
  criarAtividade,
  encerrarAtividade,
  responderProva,
  rotasDaAtividade,
  semearLote,
  type RotasDaAtividade,
} from '../../../test/atividade.fixture.js'
import { montarEscolaComAssistente, NOME_DA_PROFESSORA_DE_TESTE, type EscolaComAssistente } from '../../../test/escola-assistente.fixture.js'
import { SessaoFixtures, type TestSessao } from '../../../test/sessao.fixture.js'
import { subirApi, type RespostaHttp, type TestApi } from '../../../test/test-api.js'
import { aguardar, WriteBlockTrigger } from '../../../test/write-block-trigger.js'
import { CorrecaoRepository } from './correcao.repository.js'

/**
 * Aprovar o lote recorrigido substitui o anterior, com validação nova (correcao-e-atencao, 5.0; Tech Spec, seções 4, 5.3 e 5.8; `cenarios.md`, RF2 e seção 3; D56; regra 70, itens 1, 3 e 6). O gabarito corrigido é gravado por SQL
 * (a rota é a 6.0). O efetivo da questão 2 de cada caso vai de B (1) para C (2): Ana, que marcou C, passa de 4 a 5 acertos, e Caio, que marcou B, de 4 a 3.
 */
describe('aprovar o recorrigido substitui o anterior', () => {
  const bancada = new SessaoFixtures()
  const medidor = new MedidorDeTeste()
  const linhasDeLog: string[] = []
  let api: TestApi
  let rotas: RotasDaAtividade

  const NOME_DA_ANA = 'Aluna Sintética Ana Lima'
  const NOME_DA_BIA = 'Aluna Sintética Bia Souza'
  const NOME_DO_DAVI = 'Aluno Sintético Davi Rocha'
  const CONFLITO = { status: 409, codigo: 'CONFLITO' }
  const JA_DECIDIDA = { status: 409, codigo: 'ENTREGA_JA_DECIDIDA' }
  const NAO_ENCONTRADO = { status: 404, codigo: 'NAO_ENCONTRADO' }

  const sql = async <Registro extends Record<string, unknown>>(texto: string, valores: unknown[] = []): Promise<Registro[]> => (await bancada.pool.query(texto, valores)).rows as Registro[]
  const erro = (resposta: RespostaHttp) => ({ status: resposta.status, codigo: resposta.corpo.erro?.codigo })
  const contexto = (escolaId: string, anoLetivoId: string, sessao: TestSessao, papel: PapelDeUsuario): RequestContext => ({ requisicaoId: randomUUID(), escolaId, usuarioId: sessao.usuarioId, papel, sessaoId: sessao.sessaoId, anoLetivoId })

  type Lote = { readonly id: string; readonly estado: string; readonly gabarito: number[] | null; readonly substitui_id: string | null }
  const lotesDe = (aplicacaoId: string) => sql<Lote>(`select id, estado, gabarito, substitui_id from entrega where atividade_aplicada_id = $1 and tipo = 'lote_de_correcao' order by id`, [aplicacaoId])
  const estadosDe = async (aplicacaoId: string) => new Map((await lotesDe(aplicacaoId)).map((lote) => [lote.id, lote.estado]))
  const correcoesDe = (entregaId: string) => sql<{ aluno_id: string; destaque_aberto_em: Date | null }>('select aluno_id, destaque_aberto_em from correcao where entrega_id = $1 order by aluno_id', [entregaId])
  const validacoesDe = (entregaId: string) => sql<{ apresentado: Record<string, unknown>; aberto: { alunoId: string; abertoEm: string }[]; confirmada_por: string }>('select apresentado, aberto, confirmada_por from validacao_do_lote where entrega_id = $1', [entregaId])
  const auditoriasDe = (entregaId: string) => sql<{ antes: unknown; depois: Record<string, unknown> }>(`select antes, depois from auditoria where acao = 'lote.aprovado' and entidade_id = $1 order by em`, [entregaId])
  const lerCorrecao = async (sessao: TestSessao, id: string) => correcaoDoLoteResponseSchema.parse((await rotas.correcao(sessao, id)).corpo)
  const lerDiagnostico = async (aluno: TestSessao, id: string) => meuDiagnosticoResponseSchema.parse((await rotas.diagnostico(aluno, id)).corpo)
  const lerDesempenho = async (escola: EscolaComAssistente) => desempenhoDaTurmaResponseSchema.parse((await rotas.desempenho(escola.professora, escola.turma)).corpo)
  const itemDaLista = async (escola: EscolaComAssistente, id: string) => listaDeAtividadesAplicadasResponseSchema.parse((await rotas.listar(escola.professora, `?turmaId=${escola.turma}&limite=100`)).corpo).itens.find((item) => item.id === id)

  interface Turma {
    readonly escola: EscolaComAssistente
    readonly caio: TestSessao
    readonly ana: TestSessao
    readonly bia: TestSessao
    readonly davi: TestSessao
  }
  async function turmaNova(): Promise<Turma> {
    const escola = await montarEscolaComAssistente(api, bancada)
    const [ana, bia, davi] = (await alunosComSessao(bancada, escola, escola.turma, [NOME_DA_ANA, NOME_DA_BIA, NOME_DO_DAVI])) as [TestSessao, TestSessao, TestSessao]
    return { escola, caio: escola.aluno, ana, bia, davi }
  }

  /**
   * Quem acerta o quê, contra `[0, 1, 2, 3, 0]` (e a questão 2 em C, depois): Caio [0,1,2,3,1] faz 4 e passa a 3; Ana [0,2,2,3,0] faz 4 e passa a 5; Davi [0,3,2,3,0] erra a 2 nos dois gabaritos (4 e 4); Bia [0,1,2,3,0] faz 5 e passa a 4.
   * A turma de cada caso responde só com quem ele pede.
   */
  const RESPOSTAS = (turma: Turma) => ({ caio: [turma.caio, [0, 1, 2, 3, 1]], ana: [turma.ana, [0, 2, 2, 3, 0]], davi: [turma.davi, [0, 3, 2, 3, 0]], bia: [turma.bia, [0, 1, 2, 3, 0]] }) as const

  /** Uma atividade nova aplicada ao 2ºB, respondida e encerrada: o lote nasce pendente. */
  async function atividadeRespondida(turma: Turma, respostas: readonly (readonly [TestSessao, readonly (number | null)[]])[]): Promise<{ id: string; artefatoId: string; entregaId: string }> {
    const { escola } = turma
    const artefatoId = await criarAtividade(bancada, escola, { conteudo: conteudoDeTeste(escola.materialId, `Lista sintética ${randomUUID()}`) })
    const id = await aplicarAtividade(rotas, escola.professora, artefatoId, escola.turma)
    for (const [aluno, marcadas] of respostas) await responderProva(rotas, aluno, id, marcadas)
    const entregaId = await encerrarAtividade(rotas, escola.professora, id)
    if (entregaId === null) throw new Error('o lote não nasceu')
    return { id, artefatoId, entregaId }
  }

  /** O lote aprovado e, depois da correção do gabarito, o pendente que o substitui: `antigoId` e `novoId`. */
  async function recorrigido(turma: Turma, respostas: readonly (readonly [TestSessao, readonly (number | null)[]])[], questao = 2, alternativa = 2) {
    const { escola } = turma
    const atividade = await atividadeRespondida(turma, respostas)
    await aprovarOLote(rotas, escola.professora, atividade.id)
    await corrigirGabaritoNoBanco(bancada, escola, atividade.artefatoId, questao, alternativa)
    expect((await rotas.encerrar(escola.professora, atividade.id)).status).toBe(200)
    const novo = (await lotesDe(atividade.id)).find((lote) => lote.estado === 'pendente')
    if (novo === undefined) throw new Error('o recorrigido não nasceu')
    return { ...atividade, antigoId: atividade.entregaId, novoId: novo.id }
  }

  beforeAll(async () => {
    api = await subirApi(medidor.medidor, { ambiente: { LIMITE_REQ_USUARIO_MIN: '2000', LIMITE_REQ_ESCOLA_MIN: '2000' } }, linhasDeLog)
    rotas = rotasDaAtividade(api)
  })

  afterAll(async () => {
    await api.app.close()
    await bancada.fechar()
  })

  describe('aprovar', () => {
    it('o anterior passa a `substituida` e o novo a `aprovada`, com duas validações e `substituiu` na auditoria do novo; o aluno lê o novo e o desempenho conta a aplicação uma vez', async () => {
      const turma = await turmaNova()
      const { escola } = turma
      const { caio, ana } = RESPOSTAS(turma)
      const { id, antigoId, novoId } = await recorrigido(turma, [caio, ana])
      // Antes da aprovação do recorrigido, o aluno e a turma leem o aprovado: Ana 4 de 5.
      expect((await lerDiagnostico(turma.ana, id)).acertos).toBe(4)
      expect((await lerDesempenho(escola)).lotesAprovados).toBe(1)

      await aprovarOLote(rotas, escola.professora, id)

      expect(await estadosDe(id)).toEqual(new Map([[antigoId, 'substituida'], [novoId, 'aprovada']]))
      // O substituído guarda quem o aprovou e quando (a aprovação que valeu até aqui), e a validação dele.
      expect((await sql<{ decidida_por: string | null }>('select decidida_por from entrega where id = $1', [antigoId]))[0]?.decidida_por).toBe(escola.professora.usuarioId)
      expect(await validacoesDe(antigoId)).toHaveLength(1)
      expect(await validacoesDe(novoId)).toMatchObject([{ confirmada_por: escola.professora.usuarioId }])
      // A auditoria do novo diz qual aprovado ele substituiu; a do antigo, não.
      expect(await auditoriasDe(novoId)).toMatchObject([{ antes: { estado: 'pendente' }, depois: { estado: 'aprovada', atividadeAplicadaId: id, substituiu: antigoId } }])
      expect(await auditoriasDe(antigoId)).toHaveLength(1)
      expect((await auditoriasDe(antigoId))[0]?.depois).not.toHaveProperty('substituiu')
      // O aluno lê o novo: Ana passa a 5 e acerta a questão 2 com o gabarito C.
      const diagnostico = await lerDiagnostico(turma.ana, id)
      expect(diagnostico.acertos).toBe(5)
      expect(diagnostico.questoes[1]).toMatchObject({ gabarito: 2, correta: true })
      // O desempenho conta a aplicação uma vez: um lote aprovado, e cada aluno com o resultado do novo (5 e 3 de 5), não somado ao antigo.
      const desempenho = await lerDesempenho(escola)
      expect(desempenho.lotesAprovados).toBe(1)
      expect(new Map(desempenho.alunos.map((aluno) => [aluno.alunoId, [aluno.acertos, aluno.total]])).get(turma.ana.usuarioId)).toEqual([5, 5])
      expect(new Map(desempenho.alunos.map((aluno) => [aluno.alunoId, [aluno.acertos, aluno.total]])).get(turma.caio.usuarioId)).toEqual([3, 5])
      // A tela é a do novo, aprovado, e já não pede "Corrigir de novo".
      expect(await lerCorrecao(escola.professora, id)).toMatchObject({ entrega: { id: novoId, estado: 'aprovada' }, podeAprovar: false, gabaritoDesatualizado: false })
    })

    it('o lote que o recorrigido substitui só é trocado se está `aprovada`: de outro jeito a aprovação responde `CONFLITO` e nada é gravado', async () => {
      const turma = await turmaNova()
      const { escola } = turma
      const { caio, ana } = RESPOSTAS(turma)
      const { id, entregaId } = await atividadeRespondida(turma, [caio, ana])
      // O pendente aponta, por SQL, para um lote rejeitado da mesma aplicação: o que ele diz substituir não está aprovado.
      const rejeitado = await semearLote(bancada, escola, id, 'rejeitada', { posicao: 1 })
      await sql('update entrega set substitui_id = $2 where id = $1', [entregaId, rejeitado])
      await lerCorrecao(escola.professora, id)

      expect(erro(await rotas.aprovarLote(escola.professora, entregaId))).toEqual(CONFLITO)
      expect(await estadosDe(id)).toEqual(new Map([[entregaId, 'pendente'], [rejeitado, 'rejeitada']]))
      expect(await validacoesDe(entregaId)).toEqual([])
      expect(await auditoriasDe(entregaId)).toEqual([])
    })

    it('depois de reaprovar, `gabaritoDesatualizado` é falso na correção e na lista; rejeitado o recorrigido, era verdadeiro, e o `encerrar` fez outro, que substitui o aprovado e leva `substituiu`', async () => {
      const turma = await turmaNova()
      const { escola } = turma
      const { caio, ana } = RESPOSTAS(turma)
      const { id, antigoId, novoId } = await recorrigido(turma, [caio, ana])
      expect((await rotas.rejeitar(escola.professora, novoId)).status).toBe(200)
      expect((await lerCorrecao(escola.professora, id)).gabaritoDesatualizado).toBe(true)
      expect((await itemDaLista(escola, id))?.gabaritoDesatualizado).toBe(true)

      expect((await rotas.encerrar(escola.professora, id)).status).toBe(200)
      const segundo = (await lotesDe(id)).find((lote) => lote.estado === 'pendente')
      expect(segundo).toMatchObject({ substitui_id: antigoId })
      await aprovarOLote(rotas, escola.professora, id)

      expect(await estadosDe(id)).toEqual(new Map([[antigoId, 'substituida'], [novoId, 'rejeitada'], [segundo?.id ?? '', 'aprovada']]))
      expect(await lerCorrecao(escola.professora, id)).toMatchObject({ entrega: { id: segundo?.id, estado: 'aprovada' }, gabaritoDesatualizado: false })
      expect(await itemDaLista(escola, id)).toMatchObject({ entrega: { id: segundo?.id, estado: 'aprovada' }, gabaritoDesatualizado: false })
      expect(await auditoriasDe(segundo?.id ?? '')).toMatchObject([{ depois: { substituiu: antigoId } }])
    })

    it('a ordem dos `update`: o anterior sai de `aprovada` antes de o novo entrar, e o banco recusa os dois aprovados juntos (23505)', async () => {
      const turma = await turmaNova()
      const { escola } = turma
      const { caio, ana } = RESPOSTAS(turma)
      const { novoId } = await recorrigido(turma, [caio, ana])
      // Invertido, com o anterior ainda aprovado: o índice único por aplicação recusa na hora, antes de qualquer gatilho adiado.
      const cliente = await bancada.pool.connect()
      try {
        await cliente.query('begin')
        await expect(cliente.query(`update entrega set estado = 'aprovada', decidida_por = $2, decidida_em = now() where id = $1`, [novoId, escola.professora.usuarioId])).rejects.toMatchObject({ code: '23505', constraint: 'entrega_um_aprovado_por_aplicacao' })
      } finally {
        await cliente.query('rollback')
        cliente.release()
      }
      // Na ordem do código o mesmo par passa: é o que a rota faz.
      expect((await sql<{ estado: string }>('select estado from entrega where id = $1', [novoId]))[0]?.estado).toBe('pendente')
    })

    it('dois cliques ao mesmo tempo gravam uma validação e uma substituição: o outro, que esperou o lote, responde `ENTREGA_JA_DECIDIDA`', async () => {
      const turma = await turmaNova()
      const { escola } = turma
      const { caio, ana } = RESPOSTAS(turma)
      const { id, antigoId, novoId } = await recorrigido(turma, [caio, ana])
      await lerCorrecao(escola.professora, id)
      // O primeiro clique para depois de passar o anterior a `substituida`, com o lote novo ainda travado por ele.
      const parada = new WriteBlockTrigger(bancada.pool, { tabela: 'entrega', evento: 'update', quando: `new.id = '${antigoId}' and new.estado = 'substituida'` })
      await parada.armar()
      let primeiro: Promise<RespostaHttp> | undefined
      let segundo: Promise<RespostaHttp> | undefined
      try {
        primeiro = rotas.aprovarLote(escola.professora, novoId)
        await parada.esperarParadas()
        segundo = rotas.aprovarLote(escola.professora, novoId)
        let terminou = false
        void segundo.then(
          () => (terminou = true),
          () => (terminou = true),
        )
        // O segundo espera a trava do lote (`for update`, a releitura de `lockLote`); sem a trava ele terminaria, e o caso cai na asserção do estado final.
        await aguardar(async () => {
          const { rows } = await bancada.pool.query<{ total: number }>(
            `select count(*)::int as total from pg_stat_activity where datname = current_database() and pid <> pg_backend_pid() and wait_event_type = 'Lock' and query ilike 'select "entrega"."id", "entrega"."estado", "entrega"."criada_em"%'`,
          )
          return terminou || (rows[0]?.total ?? 0) > 0
        }, 'o segundo clique ficar na fila da trava do lote')
        await parada.soltar()
        expect(erro(await primeiro)).toEqual({ status: 200, codigo: undefined })
        expect(erro(await segundo)).toEqual(JA_DECIDIDA)
      } finally {
        await parada.desarmar()
        await Promise.allSettled([primeiro, segundo])
      }
      expect(await validacoesDe(novoId)).toHaveLength(1)
      expect(await auditoriasDe(novoId)).toHaveLength(1)
      expect(await estadosDe(id)).toEqual(new Map([[antigoId, 'substituida'], [novoId, 'aprovada']]))
    })

    it('a professora de outra escola não aprova o recorrigido nem o troca: `NAO_ENCONTRADO`, e o aprovado segue valendo', async () => {
      const a = await turmaNova()
      const b = await turmaNova()
      const { caio, ana } = RESPOSTAS(a)
      const { id, antigoId, novoId } = await recorrigido(a, [caio, ana])
      await lerCorrecao(a.escola.professora, id)
      expect(erro(await rotas.aprovarLote(b.escola.professora, novoId))).toEqual(NAO_ENCONTRADO)
      expect(await estadosDe(id)).toEqual(new Map([[antigoId, 'aprovada'], [novoId, 'pendente']]))
    })
  })

  describe('os destaques não se herdam', () => {
    it('o recorrigido que substitui o aprovado nasce com os destaques fechados: aprovar sem abri-los é `DESTAQUES_NAO_ABERTOS`, e a abertura que vale é a nova', async () => {
      const turma = await turmaNova()
      const { escola } = turma
      const { caio, ana } = RESPOSTAS(turma)
      // A Bia entrega em branco: o destaque `em_branco` não depende do gabarito, e a professora o abre no lote aprovado.
      const { id, antigoId, novoId } = await recorrigido(turma, [caio, ana, [turma.bia, []]])
      const [validacaoAntiga] = await validacoesDe(antigoId)
      const antiga = validacaoAntiga?.aberto ?? []
      expect(antiga).toHaveLength(1)
      expect((await correcoesDe(novoId)).find((correcao) => correcao.aluno_id === turma.bia.usuarioId)?.destaque_aberto_em).toBeNull()

      await lerCorrecao(escola.professora, id)
      expect(erro(await rotas.aprovarLote(escola.professora, novoId))).toEqual({ status: 409, codigo: 'DESTAQUES_NAO_ABERTOS' })
      expect(await validacoesDe(novoId)).toEqual([])
      expect(await estadosDe(id)).toEqual(new Map([[antigoId, 'aprovada'], [novoId, 'pendente']]))

      await aprovarOLote(rotas, escola.professora, id)
      const [nova] = await validacoesDe(novoId)
      expect(nova?.aberto).toHaveLength(1)
      expect(nova?.aberto.map(({ alunoId, abertoEm }) => ({ alunoId, igualAAntiga: abertoEm === antiga[0]?.abertoEm }))).toEqual([{ alunoId: turma.bia.usuarioId, igualAAntiga: false }])
      expect(JSON.stringify(nova?.apresentado)).not.toContain('abertoEm')
    })

    it('o pendente recalculado no lugar perde a abertura: lido de novo, aprovar sem abrir o destaque é `DESTAQUES_NAO_ABERTOS`', async () => {
      const turma = await turmaNova()
      const { escola } = turma
      const { caio, ana } = RESPOSTAS(turma)
      const { id, artefatoId, entregaId } = await atividadeRespondida(turma, [caio, ana, [turma.bia, []]])
      await lerCorrecao(escola.professora, id)
      expect((await rotas.abrirDestaque(escola.professora, id, turma.bia.usuarioId)).status).toBe(200)
      expect((await correcoesDe(entregaId)).find((correcao) => correcao.aluno_id === turma.bia.usuarioId)?.destaque_aberto_em).toBeInstanceOf(Date)

      await corrigirGabaritoNoBanco(bancada, escola, artefatoId, 2, 2)
      expect((await rotas.encerrar(escola.professora, id)).status).toBe(200)
      // A leitura nova casa com a marca (o `CONFLITO` da leitura velha é o caso de `recorrecao.int.test.ts`); o que sobra é a abertura que se perdeu.
      await lerCorrecao(escola.professora, id)
      expect(erro(await rotas.aprovarLote(escola.professora, entregaId))).toEqual({ status: 409, codigo: 'DESTAQUES_NAO_ABERTOS' })
      expect(await validacoesDe(entregaId)).toEqual([])
    })
  })

  describe('`recorrecao`', () => {
    it('no `GET …/correcao` traz as questões, quem corrigiu e quando, e cada aluno que mudou, antes e agora, contra o aprovado; quem não mudou não aparece; o lote que ninguém corrigiu não traz `recorrecao`', async () => {
      const turma = await turmaNova()
      const { escola } = turma
      const { caio, ana, davi } = RESPOSTAS(turma)
      const atividade = await atividadeRespondida(turma, [caio, ana, davi])
      await aprovarOLote(rotas, escola.professora, atividade.id)
      expect(await lerCorrecao(escola.professora, atividade.id)).not.toHaveProperty('recorrecao')

      await corrigirGabaritoNoBanco(bancada, escola, atividade.artefatoId, 2, 2)
      await rotas.encerrar(escola.professora, atividade.id)
      const gravada = (await sql<{ corrigido_em: Date }>('select corrigido_em from gabarito_corrigido where artefato_id = $1', [atividade.artefatoId]))[0]
      const lote = await lerCorrecao(escola.professora, atividade.id)
      expect(lote.recorrecao).toMatchObject({
        questoes: [{ numero: 2, de: 1, para: 2, corrigidoPor: { nome: NOME_DA_PROFESSORA_DE_TESTE }, corrigidoEm: gravada?.corrigido_em.toISOString() }],
        substitui: atividade.entregaId,
      })
      expect(new Map((lote.recorrecao?.alunosQueMudaram ?? []).map((aluno) => [aluno.alunoId, aluno]))).toEqual(
        new Map([
          [turma.ana.usuarioId, { alunoId: turma.ana.usuarioId, nome: NOME_DA_ANA, antes: { acertos: 4, total: 5 }, agora: { acertos: 5, total: 5 } }],
          [turma.caio.usuarioId, { alunoId: turma.caio.usuarioId, nome: expect.any(String), antes: { acertos: 4, total: 5 }, agora: { acertos: 3, total: 5 } }],
        ]),
      )
    })

    it('no `apresentado` gravado leva só as questões, o lote que substitui e quantos mudaram: nem quem, nem acertos; o `GET` depois da aprovação traz o mesmo registro', async () => {
      const turma = await turmaNova()
      const { escola } = turma
      const { caio, ana, davi } = RESPOSTAS(turma)
      const { id, antigoId, novoId } = await recorrigido(turma, [caio, ana, davi])
      await aprovarOLote(rotas, escola.professora, id)

      const [validacao] = await validacoesDe(novoId)
      expect(validacao?.apresentado['recorrecao']).toEqual({ questoes: [{ numero: 2, de: 1, para: 2 }], substitui: antigoId, mudaram: 2 })
      const texto = JSON.stringify(validacao?.apresentado)
      for (const proibido of [turma.ana.usuarioId, turma.caio.usuarioId, turma.davi.usuarioId, NOME_DA_ANA, 'alunosQueMudaram', NOME_DA_PROFESSORA_DE_TESTE]) expect(texto).not.toContain(proibido)
      const depois = await lerCorrecao(escola.professora, id)
      expect(depois.validacao?.apresentado.recorrecao).toEqual({ questoes: [{ numero: 2, de: 1, para: 2 }], substitui: antigoId, mudaram: 2 })
      // O substituído guarda o registro de quando ele valeu, sem recorreção: nasceu no gabarito do artefato.
      expect((await validacoesDe(antigoId))[0]?.apresentado).not.toHaveProperty('recorrecao')
    })

    it('o `GET` do lote já aprovado continua trazendo a `recorrecao`, lida do lote que ele substitui, que agora está `substituida`', async () => {
      const turma = await turmaNova()
      const { escola } = turma
      const { caio, ana, davi } = RESPOSTAS(turma)
      const { id, antigoId, novoId } = await recorrigido(turma, [caio, ana, davi])
      await aprovarOLote(rotas, escola.professora, id)
      expect((await estadosDe(id)).get(antigoId)).toBe('substituida')

      const lote = await lerCorrecao(escola.professora, id)
      expect(lote.entrega).toMatchObject({ id: novoId, estado: 'aprovada' })
      expect(lote.recorrecao).toMatchObject({ questoes: [{ numero: 2, de: 1, para: 2, corrigidoPor: { nome: NOME_DA_PROFESSORA_DE_TESTE } }], substitui: antigoId })
      expect(new Set((lote.recorrecao?.alunosQueMudaram ?? []).map((aluno) => aluno.alunoId))).toEqual(new Set([turma.ana.usuarioId, turma.caio.usuarioId]))
    })

    it('duas correções antes de reaprovar: um pendente só, que ainda substitui o mesmo aprovado, lista as duas questões e conta quem mudou contra o aprovado, não contra a primeira versão', async () => {
      const turma = await turmaNova()
      const { escola } = turma
      const { caio, ana, bia } = RESPOSTAS(turma)
      const { id, artefatoId, antigoId, novoId } = await recorrigido(turma, [caio, ana, bia])
      // O aprovado: Caio 4, Ana 4, Bia 5. A primeira correção (Q2 em C): Caio 3, Ana 5, Bia 4. A segunda (Q5 em B): Caio 4, Ana 4, Bia 3.
      await corrigirGabaritoNoBanco(bancada, escola, artefatoId, 5, 1)
      expect((await rotas.encerrar(escola.professora, id)).status).toBe(200)

      const lotes = await lotesDe(id)
      expect(lotes.map((lote) => lote.estado).sort()).toEqual(['aprovada', 'pendente'])
      expect(lotes.find((lote) => lote.estado === 'pendente')).toMatchObject({ id: novoId, substitui_id: antigoId, gabarito: [0, 2, 2, 3, 1] })
      const lote = await lerCorrecao(escola.professora, id)
      expect(lote.recorrecao?.questoes.map(({ numero, de, para }) => ({ numero, de, para }))).toEqual([{ numero: 2, de: 1, para: 2 }, { numero: 5, de: 0, para: 1 }])
      expect(lote.recorrecao?.substitui).toBe(antigoId)
      // Só a Bia mudou contra o aprovado (5 → 3). Caio e Ana mudaram na primeira correção e voltaram ao 4 na segunda.
      expect(lote.recorrecao?.alunosQueMudaram).toEqual([{ alunoId: turma.bia.usuarioId, nome: NOME_DA_BIA, antes: { acertos: 5, total: 5 }, agora: { acertos: 3, total: 5 } }])

      await aprovarOLote(rotas, escola.professora, id)
      expect((await validacoesDe(novoId))[0]?.apresentado['recorrecao']).toEqual({ questoes: [{ numero: 2, de: 1, para: 2 }, { numero: 5, de: 0, para: 1 }], substitui: antigoId, mudaram: 1 })
    })

    it('o lote que nasceu no gabarito já corrigido não tem aprovado a substituir: traz as questões contra o artefato, sem `substitui` nem lista de quem mudou, e o `apresentado` sem `mudaram`', async () => {
      const turma = await turmaNova()
      const { escola } = turma
      const { caio, ana } = RESPOSTAS(turma)
      const artefatoId = await criarAtividade(bancada, escola, { conteudo: conteudoDeTeste(escola.materialId, `Lista sintética ${randomUUID()}`) })
      const id = await aplicarAtividade(rotas, escola.professora, artefatoId, escola.turma)
      for (const [aluno, marcadas] of [caio, ana]) await responderProva(rotas, aluno, id, marcadas)
      await corrigirGabaritoNoBanco(bancada, escola, artefatoId, 2, 2)
      const entregaId = await encerrarAtividade(rotas, escola.professora, id)

      const lote = await lerCorrecao(escola.professora, id)
      expect(lote.recorrecao?.questoes).toMatchObject([{ numero: 2, de: 1, para: 2 }])
      expect(lote.recorrecao).not.toHaveProperty('substitui')
      expect(lote.recorrecao).not.toHaveProperty('alunosQueMudaram')
      await aprovarOLote(rotas, escola.professora, id)
      expect((await validacoesDe(entregaId ?? ''))[0]?.apresentado['recorrecao']).toEqual({ questoes: [{ numero: 2, de: 1, para: 2 }] })
      expect(await auditoriasDe(entregaId ?? '')).toMatchObject([{ depois: { estado: 'aprovada' } }])
      expect((await auditoriasDe(entregaId ?? ''))[0]?.depois).not.toHaveProperty('substituiu')
    })

    it('o segundo recorrigido, sobre um aprovado que já foi corrigido, lista só a questão nova e conta quem mudou contra esse aprovado, não contra o gabarito do artefato', async () => {
      const turma = await turmaNova()
      const { escola } = turma
      const { caio, ana, bia } = RESPOSTAS(turma)
      // O primeiro recorrigido (Q2 em C) é aprovado: Caio 3, Ana 5, Bia 4. A seguir a Q5 passa a B: Caio 4, Ana 4, Bia 3.
      const primeiro = await recorrigido(turma, [caio, ana, bia])
      await aprovarOLote(rotas, escola.professora, primeiro.id)
      await corrigirGabaritoNoBanco(bancada, escola, primeiro.artefatoId, 5, 1)
      expect((await rotas.encerrar(escola.professora, primeiro.id)).status).toBe(200)

      const segundo = (await lotesDe(primeiro.id)).find((lote) => lote.estado === 'pendente')
      expect(segundo).toMatchObject({ substitui_id: primeiro.novoId, gabarito: [0, 2, 2, 3, 1] })
      const lote = await lerCorrecao(escola.professora, primeiro.id)
      expect(lote.recorrecao?.questoes.map(({ numero, de, para }) => ({ numero, de, para }))).toEqual([{ numero: 5, de: 0, para: 1 }])
      expect(lote.recorrecao?.substitui).toBe(primeiro.novoId)
      expect(new Map((lote.recorrecao?.alunosQueMudaram ?? []).map((aluno) => [aluno.alunoId, [aluno.antes.acertos, aluno.agora.acertos]]))).toEqual(
        new Map([[turma.caio.usuarioId, [3, 4]], [turma.ana.usuarioId, [5, 4]], [turma.bia.usuarioId, [4, 3]]]),
      )
      await aprovarOLote(rotas, escola.professora, primeiro.id)
      expect(await estadosDe(primeiro.id)).toEqual(new Map([[primeiro.antigoId, 'substituida'], [primeiro.novoId, 'substituida'], [segundo?.id ?? '', 'aprovada']]))
      expect((await auditoriasDe(segundo?.id ?? ''))[0]?.depois).toMatchObject({ substituiu: primeiro.novoId })
    })

    it('a questão corrigida e devolvida à alternativa do aprovado não deixa `recorrecao`: o pendente recalculado fica igual ao aprovado, e ainda assim o substitui', async () => {
      const turma = await turmaNova()
      const { escola } = turma
      const { caio, ana } = RESPOSTAS(turma)
      const { id, artefatoId, antigoId, novoId } = await recorrigido(turma, [caio, ana])
      expect(await lerCorrecao(escola.professora, id)).toHaveProperty('recorrecao')
      // A questão 2 volta a B: o efetivo é o do aprovado, e o `encerrar` recalcula o pendente no lugar.
      await corrigirGabaritoNoBanco(bancada, escola, artefatoId, 2, 1)
      expect((await rotas.encerrar(escola.professora, id)).status).toBe(200)

      expect(await lotesDe(id)).toMatchObject([{ id: antigoId, estado: 'aprovada' }, { id: novoId, estado: 'pendente', substitui_id: antigoId, gabarito: [0, 1, 2, 3, 0] }])
      const lote = await lerCorrecao(escola.professora, id)
      expect(lote).not.toHaveProperty('recorrecao')
      expect(lote.gabaritoDesatualizado).toBe(false)
    })

    it('o autor da correção do gabarito que a escola já eliminou sai sem nome: o registro fica', async () => {
      const turma = await turmaNova()
      const { escola } = turma
      const { caio, ana } = RESPOSTAS(turma)
      const { id, artefatoId } = await recorrigido(turma, [caio, ana])
      // O autor some do cadastro (a eliminação do titular): o gabarito corrigido não tem FK para ele e continua valendo. O gatilho que confere a equipe só dispara na gravação, e fica fora desta troca.
      const cliente = await bancada.pool.connect()
      try {
        await cliente.query('begin')
        await cliente.query('set local session_replication_role = replica')
        await cliente.query('update gabarito_corrigido set corrigido_por = $2 where artefato_id = $1', [artefatoId, randomUUID()])
        await cliente.query('commit')
      } finally {
        cliente.release()
      }
      const lote = await lerCorrecao(escola.professora, id)
      expect(lote.recorrecao?.questoes).toMatchObject([{ numero: 2, corrigidoPor: null }])
    })
  })

  describe('o código usa só o que o escopo deixa', () => {
    it('`substituir` e `loteSubstituido` só alcançam o lote da aplicação pedida, no contexto da dona: escola, ano, aplicação e estado errados não trocam nem acham nada', async () => {
      const a = await turmaNova()
      const b = await turmaNova()
      const { caio, ana } = RESPOSTAS(a)
      const x = await recorrigido(a, [caio, ana])
      const y = await atividadeRespondida(a, [caio, ana])
      const daDona = contexto(a.escola.escolaId, a.escola.anoLetivoId, a.escola.professora, 'professor')
      const escolaTrocada = contexto(b.escola.escolaId, a.escola.anoLetivoId, b.escola.professora, 'professor')
      const anoTrocado = contexto(a.escola.escolaId, randomUUID(), a.escola.professora, 'professor')
      const repositorio = () => new CorrecaoRepository(bancada.banco)
      const substituir = (ctx: RequestContext, entregaId: string, aplicacaoId: string) => runInContext(ctx, () => repositorio().substituir(entregaId, aplicacaoId))
      const achar = (ctx: RequestContext, entregaId: string, aplicacaoId: string) => runInContext(ctx, () => repositorio().loteSubstituido(entregaId, aplicacaoId))
      const antes = await estadosDe(x.id)

      expect(await achar(escolaTrocada, x.antigoId, x.id)).toBeUndefined()
      expect(await achar(anoTrocado, x.antigoId, x.id)).toBeUndefined()
      expect(await achar(daDona, x.antigoId, y.id)).toBeUndefined()
      expect(await achar(daDona, randomUUID(), x.id)).toBeUndefined()
      expect(await achar(daDona, x.antigoId, x.id)).toMatchObject({ entregaId: x.antigoId, estado: 'aprovada', gabarito: [0, 1, 2, 3, 0] })

      expect(await substituir(escolaTrocada, x.antigoId, x.id)).toBe(false)
      expect(await substituir(anoTrocado, x.antigoId, x.id)).toBe(false)
      expect(await substituir(daDona, x.antigoId, y.id)).toBe(false)
      expect(await substituir(daDona, randomUUID(), x.id)).toBe(false)
      // O pendente da mesma aplicação não é `aprovada`: não se troca.
      expect(await substituir(daDona, x.novoId, x.id)).toBe(false)
      expect(await estadosDe(x.id)).toEqual(antes)
      // No contexto da dona, com os ids certos, troca; a segunda vez já não encontra o aprovado.
      expect(await substituir(daDona, x.antigoId, x.id)).toBe(true)
      expect((await estadosDe(x.id)).get(x.antigoId)).toBe('substituida')
      expect(await substituir(daDona, x.antigoId, x.id)).toBe(false)
    })
  })

  describe('rastro', () => {
    it('nenhuma linha de log, nem a auditoria da aprovação, tem nome de aluno ou de professora', async () => {
      const turma = await turmaNova()
      const { caio, ana } = RESPOSTAS(turma)
      const { id, novoId } = await recorrigido(turma, [caio, ana])
      await aprovarOLote(rotas, turma.escola.professora, id)
      // Sem linha capturada o `not.toContain` passaria com qualquer log: a API escreveu o que a aprovação e a leitura mandaram.
      expect(linhasDeLog.length).toBeGreaterThan(0)
      const log = linhasDeLog.join('\n')
      for (const proibido of [NOME_DA_ANA, NOME_DA_BIA, NOME_DO_DAVI, NOME_DA_PROFESSORA_DE_TESTE]) expect(log).not.toContain(proibido)
      expect(JSON.stringify(await auditoriasDe(novoId))).not.toContain('Sintética')
    })
  })

  describe('voltar o código depois da 5.0', () => {
    const runbook = (): string => readFileSync(fileURLToPath(new URL('../../../../../docs/runbook.md', import.meta.url)), 'utf8')
    /** O bloco de SQL do runbook que abre com o marcador: o que a pessoa de plantão copia é o que está provado, e o marcador existe **uma vez só** (uma cópia que diverge não passa despercebida). */
    const blocoDoRunbook = (marcador: string): string => {
      const achados = [...runbook().matchAll(new RegExp('```sql\\n-- ' + marcador.replaceAll('.', '\\.') + '[^\\n]*\\n([\\s\\S]*?)```', 'gu'))]
      if (achados.length !== 1) throw new Error(`o runbook deveria ter o bloco "${marcador}" uma vez, e tem ${String(achados.length)}`)
      return achados[0]?.[1] ?? ''
    }

    it('o runbook não repete título de seção nem o bloco da volta', () => {
      const titulos = runbook().split('\n').filter((linha) => linha.startsWith('## '))
      expect(titulos.filter((titulo, indice) => titulos.indexOf(titulo) !== indice)).toEqual([])
      expect(runbook().split('-- volta-da-correcao-e-atencao-5.0')).toHaveLength(2)
      expect(runbook().split('-- confere-a-volta-da-correcao-e-atencao-5.0')).toHaveLength(2)
    })

    it('o bloco devolve o anterior a `aprovada` e rejeita o recorrigido aprovado; o aluno volta a ler o anterior, e o pendente e o que não é recorreção ficam como estavam', async () => {
      const turma = await turmaNova()
      const { escola } = turma
      const { caio, ana } = RESPOSTAS(turma)
      // A aplicação X teve o recorrigido aprovado; a Y, o recorrigido ainda pendente; a Z, um lote aprovado comum.
      const x = await recorrigido(turma, [caio, ana])
      await aprovarOLote(rotas, escola.professora, x.id)
      const y = await recorrigido(turma, [caio, ana])
      const z = await atividadeRespondida(turma, [caio, ana])
      await aprovarOLote(rotas, escola.professora, z.id)
      expect((await lerDiagnostico(turma.ana, x.id)).acertos).toBe(5)

      await sql(blocoDoRunbook('volta-da-correcao-e-atencao-5.0'))

      expect(await estadosDe(x.id)).toEqual(new Map([[x.antigoId, 'aprovada'], [x.novoId, 'rejeitada']]))
      // O recorrigido pendente fica pendente: rejeitar sem pessoa o banco não aceita, e o aprovado dele já vale.
      expect(await estadosDe(y.id)).toEqual(new Map([[y.antigoId, 'aprovada'], [y.novoId, 'pendente']]))
      expect(await estadosDe(z.id)).toEqual(new Map([[z.entregaId, 'aprovada']]))
      // O rejeitado pelo bloco guarda a decisão que o aprovou e a validação dele; o aluno lê o anterior de novo (Ana 4 de 5, questão 2 no gabarito B).
      expect(await validacoesDe(x.novoId)).toHaveLength(1)
      const diagnostico = await lerDiagnostico(turma.ana, x.id)
      expect(diagnostico.acertos).toBe(4)
      expect(diagnostico.questoes[1]).toMatchObject({ gabarito: 1, correta: false })
      expect(await lerCorrecao(escola.professora, x.id)).toMatchObject({ entrega: { id: x.antigoId, estado: 'aprovada' } })
    })

    it('na cadeia A, B, C (duas recorreções aprovadas) o bloco rejeita só a última, devolve a do meio, e a conferência do runbook dá 0 depois do bloco e mais de 0 antes dele', async () => {
      const turma = await turmaNova()
      const { escola } = turma
      const { caio, ana, bia } = RESPOSTAS(turma)
      const a = await recorrigido(turma, [caio, ana, bia])
      await aprovarOLote(rotas, escola.professora, a.id)
      await corrigirGabaritoNoBanco(bancada, escola, a.artefatoId, 5, 1)
      expect((await rotas.encerrar(escola.professora, a.id)).status).toBe(200)
      const c = (await lotesDe(a.id)).find((lote) => lote.estado === 'pendente')
      await aprovarOLote(rotas, escola.professora, a.id)
      expect(await estadosDe(a.id)).toEqual(new Map([[a.antigoId, 'substituida'], [a.novoId, 'substituida'], [c?.id ?? '', 'aprovada']]))
      const conferencia = async () => Number((await sql<{ count: string }>(blocoDoRunbook('confere-a-volta-da-correcao-e-atencao-5.0')))[0]?.count)
      expect(await conferencia()).toBeGreaterThan(0)

      await sql(blocoDoRunbook('volta-da-correcao-e-atencao-5.0'))

      // A cadeia volta uma casa: B vale de novo, C é a rejeitada, e A continua `substituida` (B ainda diz que a substitui).
      expect(await estadosDe(a.id)).toEqual(new Map([[a.antigoId, 'substituida'], [a.novoId, 'aprovada'], [c?.id ?? '', 'rejeitada']]))
      expect(await conferencia()).toBe(0)
    })
  })
})
