import { createDatabase, runInContext, type RequestContext } from '@educa/core'
import { atividadeAplicadaResponseSchema, conteudoDeAtividadeSchema, ErrorCode, provaEmAndamentoResponseSchema, type ConteudoDeAtividade, type Discursiva, type ProvaEmAndamentoResponse } from '@educa/shared'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { MedidorDeTeste } from '../../../../../tools/testes/metricas.ts'
import { alunosComSessao, aplicarAtividade, conteudoDeTeste, criarAtividade, encerrarAtividade, janelaAberta, responderProva, rotasDaAtividade, type RotasDaAtividade } from '../../../test/atividade.fixture.js'
import { montarAnoAnterior, montarEscolaComAssistente, type EscolaComAssistente } from '../../../test/escola-assistente.fixture.js'
import { SessaoFixtures, type TestSessao } from '../../../test/sessao.fixture.js'
import { subirApi, type TestApi, type RespostaHttp } from '../../../test/test-api.js'
import { TEST_APP_OPTIONS } from '../../../test/test-config.js'
import { MinhaAtividadeRepository } from '../minha-atividade/minha-atividade.repository.js'

/**
 * Aplicar a atividade com discursiva e a prova que o aluno lê (discursiva-e-redacao, 4.0; RF7, RF13; Tech Spec §4 e §5.2; `cenarios.md` §1 e §2). A API é a de verdade, com o Postgres do compose de teste. O texto salvo é inserido no
 * banco: a rota que o grava é a 5.0. O artefato é gravado direto, com o conteúdo que o caso precisa. Tudo sintético.
 */
describe('aplicar a atividade com discursiva, e a prova do aluno', () => {
  const bancada = new SessaoFixtures()
  const medidor = new MedidorDeTeste()
  let api: TestApi
  let rotas: RotasDaAtividade
  let a: EscolaComAssistente
  let b: EscolaComAssistente
  let ana: TestSessao
  let bia: TestSessao
  let alunoDoC: TestSessao
  let alunoDaB: TestSessao

  const SENTINELA_DA_RUBRICA = 'Sentinela sintética do nível da rubrica'
  const HABILIDADE_DA_DISCURSIVA = { codigo: 'EM13CNT104', descricao: 'Sentinela sintética da habilidade da discursiva' }
  const RUBRICA = { criterios: [{ nome: 'Argumentação', niveis: [{ nome: '0', descricao: SENTINELA_DA_RUBRICA }, { nome: '1', descricao: 'Argumenta com um exemplo.' }] }] }
  const PRIMEIRA: Discursiva = { formato: 'discursiva', enunciado: 'Enunciado sintético da primeira discursiva', genero: 'Resposta curta', habilidade: HABILIDADE_DA_DISCURSIVA, limiteDeCaracteres: 800, rubrica: RUBRICA }
  const SEGUNDA: Discursiva = { formato: 'discursiva', enunciado: 'Enunciado sintético da segunda discursiva', habilidade: null, limiteDeCaracteres: 1200, rubrica: RUBRICA }
  const REDACAO: Discursiva = { formato: 'redacao', enunciado: 'Tema sintético da redação', genero: 'Artigo de opinião', textoMotivador: 'Texto motivador sintético.', habilidade: null, limiteDeCaracteres: 5000, rubrica: RUBRICA }

  const sql = async <Registro extends Record<string, unknown>>(texto: string, valores: unknown[] = []): Promise<Registro[]> => (await bancada.pool.query(texto, valores)).rows as Registro[]
  const contar = async (tabela: string, filtro: string, valores: unknown[]): Promise<number> => Number((await sql<{ total: string }>(`select count(*) as total from ${tabela} where ${filtro}`, valores))[0]?.total)
  const erro = (resposta: RespostaHttp) => ({ status: resposta.status, codigo: resposta.corpo.erro?.codigo })
  /** O corpo do erro sem o id da requisição, que muda a cada chamada: é como "responde igual" se compara. */
  const semRequisicao = (resposta: RespostaHttp) => ({ status: resposta.status, erro: { ...resposta.corpo.erro, requisicaoId: undefined } })
  const NAO_ENCONTRADO = { status: 404, codigo: ErrorCode.NAO_ENCONTRADO }

  /** Três objetivas (as questões 1 a 3) e as discursivas dadas, com título próprio. */
  const mista = (discursivas: readonly Discursiva[] = [PRIMEIRA, SEGUNDA], escola: EscolaComAssistente = a): ConteudoDeAtividade =>
    conteudoDeAtividadeSchema.parse({ ...conteudoDeTeste(escola.materialId, `Mista sintética ${randomUUID()}`, [0, 1, 2]), discursivas })
  const soRedacao = (): ConteudoDeAtividade => conteudoDeAtividadeSchema.parse({ tipo: 'atividade_objetiva', titulo: `Redação sintética ${randomUUID()}`, questoes: [], discursivas: [REDACAO] })
  const artefatoCom = (conteudo: ConteudoDeAtividade, escola: EscolaComAssistente = a): Promise<string> => criarAtividade(bancada, escola, { conteudo })
  const aplicarMista = async (prova: Record<string, unknown> = {}, avaliativa = false): Promise<string> => aplicarAtividade(rotas, a.professora, await artefatoCom(mista()), a.turma, avaliativa, prova)
  const escolhasDa = async (id: string) => (await sql<{ mostrar_rubrica: boolean; correcao_cega: boolean }>('select mostrar_rubrica, correcao_cega from atividade_aplicada where id = $1', [id]))[0]
  const sementeDa = async (id: string): Promise<string> => (await sql<{ semente_da_cega: string }>('select semente_da_cega from atividade_aplicada where id = $1', [id]))[0]?.semente_da_cega ?? ''
  const emAndamento = (resposta: RespostaHttp): ProvaEmAndamentoResponse => {
    expect(resposta.status).toBe(200)
    return provaEmAndamentoResponseSchema.parse(resposta.corpo)
  }
  /** O texto que a rota da 5.0 gravará, aqui por SQL, na tentativa que o aluno já começou. */
  const salvarTexto = (escola: EscolaComAssistente, anoLetivoId: string, atividadeId: string, aluno: TestSessao, numero: number, texto: string, sequencia: number) =>
    sql('insert into resposta_discursiva (escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id, numero, texto, sequencia) values ($1, $2, $3, $4, $5, $6, $7)', [escola.escolaId, anoLetivoId, atividadeId, aluno.usuarioId, numero, texto, sequencia])
  const contexto = (escolaId: string, anoLetivoId: string, aluno: TestSessao): RequestContext => ({ requisicaoId: randomUUID(), escolaId, usuarioId: aluno.usuarioId, papel: 'aluno', sessaoId: aluno.sessaoId, anoLetivoId })

  beforeAll(async () => {
    // O sorteador parado em 0 gira cada lista uma casa: com 3 objetivas, a ordem do aluno é 2, 3, 1.
    api = await subirApi(medidor.medidor, { ambiente: { LIMITE_REQ_USUARIO_MIN: '2000', LIMITE_REQ_ESCOLA_MIN: '2000' } }, undefined, { ...TEST_APP_OPTIONS, sorteadorDaProva: () => 0 })
    rotas = rotasDaAtividade(api)
    a = await montarEscolaComAssistente(api, bancada)
    b = await montarEscolaComAssistente(api, bancada)
    ;[ana, bia] = (await alunosComSessao(bancada, a, a.turma, ['Aluna Sintética Ana', 'Aluna Sintética Bia'])) as [TestSessao, TestSessao]
    ;[alunoDoC] = (await alunosComSessao(bancada, a, a.outraTurma, ['Aluno Sintético do 2ºC'])) as [TestSessao]
    ;[alunoDaB] = (await alunosComSessao(bancada, b, b.turma, ['Aluno Sintético da B'])) as [TestSessao]
  })

  afterAll(async () => {
    await api.app.close()
    await bancada.fechar()
  })

  describe('aplicar', () => {
    it('sem as duas chaves no corpo, a rubrica fica à vista e a correção é cega: as duas colunas são verdadeiras e a prova traz a rubrica', async () => {
      const id = await aplicarMista()
      expect(await escolhasDa(id)).toEqual({ mostrar_rubrica: true, correcao_cega: true })
      expect(emAndamento(await rotas.comecar(ana, id)).discursivas?.map((item) => item.rubrica)).toEqual([RUBRICA, RUBRICA])
    })

    it('com a rubrica escondida a prova traz as discursivas sem a rubrica; à vista, com ela', async () => {
      const escondida = await aplicarMista({ mostrarRubrica: false })
      const comecada = await rotas.comecar(ana, escondida)
      for (const resposta of [comecada, await rotas.prova(ana, escondida)]) {
        expect(emAndamento(resposta).discursivas?.map((item) => item.enunciado)).toEqual([PRIMEIRA.enunciado, SEGUNDA.enunciado])
        expect(JSON.stringify(resposta.corpo)).not.toContain(SENTINELA_DA_RUBRICA)
      }
      // Cada escolha é a sua: esconder a rubrica não desliga a correção cega.
      expect(await escolhasDa(escondida)).toEqual({ mostrar_rubrica: false, correcao_cega: true })

      const aVista = await aplicarMista({ mostrarRubrica: true, correcaoCega: false })
      expect(emAndamento(await rotas.comecar(ana, aVista)).discursivas?.map((item) => item.rubrica)).toEqual([RUBRICA, RUBRICA])
      expect(await escolhasDa(aVista)).toEqual({ mostrar_rubrica: true, correcao_cega: false })
    })

    it('na atividade sem discursiva o pedido não muda as duas escolhas, e a prova não leva a lista das discursivas', async () => {
      const id = await aplicarAtividade(rotas, a.professora, await criarAtividade(bancada, a, { conteudo: conteudoDeTeste(a.materialId, `Objetiva sintética ${randomUUID()}`) }), a.turma, false, { mostrarRubrica: false, correcaoCega: false })
      expect(await escolhasDa(id)).toEqual({ mostrar_rubrica: true, correcao_cega: true })
      const resposta = await rotas.comecar(ana, id)
      expect(emAndamento(resposta).questoes).toHaveLength(5)
      expect(resposta.corpo).not.toHaveProperty('discursivas')
    })

    const noPapel = (artefatoId: string, extra: Record<string, unknown> = {}) => ({ artefatoId, turmaId: a.turma, avaliativa: true, modo: 'papel_foto', versoes: 1, janela: janelaAberta(), ...extra })
    const aplicadaNoPapel = async (artefatoId: string, extra: Record<string, unknown> = {}): Promise<string> => {
      const resposta = await rotas.aplicar(a.professora, noPapel(artefatoId, extra))
      expect([resposta.status, resposta.corpo.erro?.codigo]).toEqual([201, undefined])
      return resposta.corpo['id'] as string
    }
    const nadaGravado = async (artefatoId: string): Promise<void> => {
      expect(await contar('atividade_aplicada', 'artefato_id = $1', [artefatoId])).toBe(0)
      for (const tabela of ['versao_da_prova', 'folha_resposta']) expect(await contar(tabela, 'atividade_aplicada_id in (select id from atividade_aplicada where artefato_id = $1)', [artefatoId])).toBe(0)
      expect(await contar('auditoria', `acao = 'atividade.aplicada' and depois ->> 'artefatoId' = $1`, [artefatoId])).toBe(0)
    }

    it('no papel, a atividade com discursiva se aplica, com a folha de cada aluno e sem correção cega: sem a chave no corpo, o banco grava `false`, e não o padrão dele', async () => {
      const mistaNoPapel = await aplicadaNoPapel(await artefatoCom(mista()))
      expect(await escolhasDa(mistaNoPapel)).toEqual({ mostrar_rubrica: true, correcao_cega: false })
      expect(await contar('folha_resposta', 'atividade_aplicada_id = $1', [mistaNoPapel])).toBeGreaterThanOrEqual(2)
      expect(await contar('versao_da_prova', 'atividade_aplicada_id = $1', [mistaNoPapel])).toBe(1)

      // O `false` explícito vale, e a rubrica escondida segue a escolha.
      const escondida = await aplicadaNoPapel(await artefatoCom(soRedacao()), { correcaoCega: false, mostrarRubrica: false })
      expect(await escolhasDa(escondida)).toEqual({ mostrar_rubrica: false, correcao_cega: false })

      const soObjetiva = await aplicadaNoPapel(await criarAtividade(bancada, a, { conteudo: conteudoDeTeste(a.materialId, `Objetiva no papel ${randomUUID()}`) }))
      expect(await escolhasDa(soObjetiva)).toEqual({ mostrar_rubrica: true, correcao_cega: false })
    })

    it('no papel, `correcaoCega: true` é ENTRADA_INVALIDA, com ou sem discursiva, sem aplicação, versão, folha nem auditoria; no computador ela vale', async () => {
      for (const artefatoId of [await artefatoCom(mista()), await artefatoCom(soRedacao()), await criarAtividade(bancada, a, { conteudo: conteudoDeTeste(a.materialId, `Objetiva cega ${randomUUID()}`) })]) {
        expect(erro(await rotas.aplicar(a.professora, noPapel(artefatoId, { correcaoCega: true })))).toEqual({ status: 400, codigo: ErrorCode.ENTRADA_INVALIDA })
        await nadaGravado(artefatoId)
      }
      const online = await rotas.aplicar(a.professora, { artefatoId: await artefatoCom(mista()), turmaId: a.turma, avaliativa: false, correcaoCega: true })
      expect(online.status).toBe(201)
      expect(await escolhasDa(online.corpo['id'] as string)).toEqual({ mostrar_rubrica: true, correcao_cega: true })
    })

    it('quem não alcança a atividade não aprende que o pedido dela estava errado: o mesmo 404', async () => {
      const comDiscursiva = await artefatoCom(mista())
      expect(erro(await rotas.aplicar(a.colega, noPapel(comDiscursiva, { correcaoCega: true })))).toEqual(NAO_ENCONTRADO)
      // Nem a professora de outra escola, aplicando na turma dela: no pedido, só o artefato é alheio.
      expect(erro(await rotas.aplicar(b.professora, noPapel(comDiscursiva, { turmaId: b.turma })))).toEqual(NAO_ENCONTRADO)
      await nadaGravado(comDiscursiva)
    })

    it('a segunda chamada herda a rubrica escondida e a correção sem cega, e nasce com outra semente', async () => {
      const original = await aplicarMista({ mostrarRubrica: false, correcaoCega: false, janela: janelaAberta() }, true)
      await responderProva(rotas, ana, original, [0, 1, 2])
      await encerrarAtividade(rotas, a.professora, original)
      const resposta = await rotas.segundaChamada(a.professora, original, { alunoIds: [bia.usuarioId], janela: janelaAberta() })
      expect(resposta.status).toBe(201)
      const segunda = atividadeAplicadaResponseSchema.parse(resposta.corpo).id

      expect(await escolhasDa(segunda)).toEqual({ mostrar_rubrica: false, correcao_cega: false })
      expect(await sementeDa(segunda)).toMatch(/^[0-9a-f-]{36}$/)
      expect(await sementeDa(segunda)).not.toBe(await sementeDa(original))
      const prova = await rotas.comecar(bia, segunda)
      expect(emAndamento(prova).discursivas?.map((item) => item.numero)).toEqual([4, 5])
      expect(JSON.stringify(prova.corpo)).not.toContain(SENTINELA_DA_RUBRICA)
    })
  })

  describe('a prova do aluno', () => {
    it('a redação vem com o tema, o gênero, o texto motivador e o limite de 5.000, sem texto salvo, e é a questão 1', async () => {
      const id = await aplicarAtividade(rotas, a.professora, await artefatoCom(soRedacao()), a.turma, true, { janela: janelaAberta(), embaralhar: { questoes: true, alternativas: true } })
      const prova = emAndamento(await rotas.comecar(ana, id))
      expect(prova.questoes).toEqual([])
      expect(prova.discursivas).toEqual([{ numero: 1, formato: 'redacao', enunciado: REDACAO.enunciado, genero: 'Artigo de opinião', textoMotivador: 'Texto motivador sintético.', limiteDeCaracteres: 5000, rubrica: RUBRICA, texto: '', sequencia: null }])
    })

    it('com 3 objetivas e 2 discursivas e as questões embaralhadas, as objetivas trocam de ordem e as discursivas seguem 4 e 5, na ordem escrita', async () => {
      const id = await aplicarMista({ janela: janelaAberta(), embaralhar: { questoes: true, alternativas: false } }, true)
      const prova = emAndamento(await rotas.comecar(ana, id))
      // `questoes` segue só com as objetivas: a discursiva não é questão que o Tutor receba (RF10).
      expect(prova.questoes.map((questao) => questao.numero)).toEqual([2, 3, 1])
      expect(prova.discursivas?.map((item) => [item.numero, item.enunciado, item.limiteDeCaracteres])).toEqual([
        [4, PRIMEIRA.enunciado, 800],
        [5, SEGUNDA.enunciado, 1200],
      ])
    })

    it('a habilidade da discursiva não sai na prova', async () => {
      const resposta = await rotas.comecar(ana, await aplicarMista())
      expect(emAndamento(resposta).discursivas?.[0]).toEqual({ numero: 4, formato: 'discursiva', enunciado: PRIMEIRA.enunciado, genero: 'Resposta curta', limiteDeCaracteres: 800, rubrica: RUBRICA, texto: '', sequencia: null })
      const corpo = JSON.stringify(resposta.corpo)
      for (const proibido of ['habilidade', HABILIDADE_DA_DISCURSIVA.codigo, HABILIDADE_DA_DISCURSIVA.descricao]) expect(corpo).not.toContain(proibido)
    })

    it('o texto salvo volta com a sequência para o aluno da sessão, na leitura e na retomada; o do colega e o de outra aplicação não vêm', async () => {
      const id = await aplicarMista()
      const outra = await aplicarMista()
      for (const [aluno, atividade] of [[ana, id], [bia, id], [ana, outra]] as const) expect((await rotas.comecar(aluno, atividade)).status).toBe(200)
      await salvarTexto(a, a.anoLetivoId, id, ana, 5, 'Texto sintético da Ana na segunda', 7)
      await salvarTexto(a, a.anoLetivoId, id, bia, 5, 'Texto sintético da Bia na segunda', 9)
      await salvarTexto(a, a.anoLetivoId, id, bia, 4, 'Texto sintético da Bia na primeira', 0)
      await salvarTexto(a, a.anoLetivoId, outra, ana, 4, 'Texto sintético da Ana em outra aplicação', 3)

      const salvos = (prova: ProvaEmAndamentoResponse) => prova.discursivas?.map(({ numero, texto, sequencia }) => ({ numero, texto, sequencia }))
      const daAna = [
        { numero: 4, texto: '', sequencia: null },
        { numero: 5, texto: 'Texto sintético da Ana na segunda', sequencia: 7 },
      ]
      expect(salvos(emAndamento(await rotas.prova(ana, id)))).toEqual(daAna)
      expect(salvos(emAndamento(await rotas.comecar(ana, id)))).toEqual(daAna)
      // A sequência 0 é um texto salvo, e não a falta dele.
      expect(salvos(emAndamento(await rotas.prova(bia, id)))).toEqual([
        { numero: 4, texto: 'Texto sintético da Bia na primeira', sequencia: 0 },
        { numero: 5, texto: 'Texto sintético da Bia na segunda', sequencia: 9 },
      ])
    })

    it('a semente da correção cega não está no corpo do aplicar, da listagem nem da prova', async () => {
      const aplicada = await rotas.aplicar(a.professora, { artefatoId: await artefatoCom(mista()), turmaId: a.turma, avaliativa: false })
      expect(aplicada.status).toBe(201)
      const id = aplicada.corpo['id'] as string
      const semente = await sementeDa(id)
      expect(semente).toMatch(/^[0-9a-f-]{36}$/)
      const listagem = await rotas.listar(a.professora, `?turmaId=${a.turma}&limite=100`)
      expect(JSON.stringify(listagem.corpo)).toContain(id)
      const comecada = await rotas.comecar(ana, id)
      const lida = await rotas.prova(ana, id)
      for (const resposta of [aplicada, listagem, comecada, lida]) {
        const corpo = JSON.stringify(resposta.corpo)
        expect(corpo).not.toContain(semente)
        expect(corpo).not.toMatch(/semente/i)
      }
    })
  })

  describe('o plano da leitura do texto salvo, no caminho da prova', () => {
    it('o `EXPLAIN` da consulta do repository entra pela chave única da resposta, com a escola, o ano, a aplicação e o aluno', async () => {
      const id = await aplicarMista()
      expect((await rotas.comecar(ana, id)).status).toBe(200)
      const cliente = await bancada.pool.connect()
      try {
        await cliente.query('begin')
        await cliente.query('set local enable_seqscan = off')
        await cliente.query('set local enable_bitmapscan = off')
        // O volume de um ano de provas da turma, na transação desfeita: 200 aplicações encerradas, com a tentativa e o texto das duas discursivas de cada aluno. Só com ele o índice por aluno perde para a chave única.
        const aplicacoes = await cliente.query(
          `insert into atividade_aplicada (escola_id, ano_letivo_id, turma_id, artefato_id, avaliativa, estado, aplicada_por, encerrada_em)
           select escola_id, ano_letivo_id, turma_id, artefato_id, false, 'encerrada', aplicada_por, now() from atividade_aplicada cross join generate_series(1, 200) where escola_id = $1 and id = $2`,
          [a.escolaId, id],
        )
        await cliente.query(
          `insert into tentativa_atividade (escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id)
           select p.escola_id, p.ano_letivo_id, p.id, v.usuario_id from atividade_aplicada p
           join vinculo v on v.escola_id = p.escola_id and v.ano_letivo_id = p.ano_letivo_id and v.turma_id = p.turma_id and v.papel = 'aluno' and v.estado = 'confirmado'
           where p.escola_id = $1 and p.estado = 'encerrada' and p.artefato_id = (select artefato_id from atividade_aplicada where id = $2)`,
          [a.escolaId, id],
        )
        const textos = await cliente.query(
          `insert into resposta_discursiva (escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id, numero, texto)
           select t.escola_id, t.ano_letivo_id, t.atividade_aplicada_id, t.aluno_id, n, 'Texto sintético de volume' from tentativa_atividade t cross join generate_series(4, 5) n
           where t.escola_id = $1 and t.atividade_aplicada_id in (select id from atividade_aplicada where artefato_id = (select artefato_id from atividade_aplicada where id = $2))`,
          [a.escolaId, id],
        )
        expect([aplicacoes.rowCount, (textos.rowCount ?? 0) >= 800]).toEqual([200, true])
        await cliente.query('analyze resposta_discursiva')
        const { sql: texto, params } = runInContext(contexto(a.escolaId, a.anoLetivoId, ana), () => new MinhaAtividadeRepository(createDatabase(bancada.pool)).consultaDasRespostasDiscursivas(id)).toSQL()
        const { rows } = await cliente.query<{ 'QUERY PLAN': Array<{ Plan: Record<string, unknown> }> }>(`explain (format json) ${texto}`, params as unknown[])
        const plano = rows[0]?.['QUERY PLAN'][0]?.Plan
        const resumo = JSON.stringify(plano)
        expect(plano?.['Index Name'], resumo).toBe('resposta_discursiva_uma_por_numero')
        for (const coluna of ['escola_id', 'ano_letivo_id', 'atividade_aplicada_id', 'aluno_id']) expect(String(plano?.['Index Cond']), resumo).toContain(coluna)
      } finally {
        await cliente.query('rollback')
        cliente.release()
      }
    })
  })

  describe('isolamento da prova com discursiva', () => {
    /** Uma aplicação do ano anterior, por SQL (nenhuma rota escreve em ano encerrado), com a Ana na turma daquele ano, a tentativa dela e um texto salvo. */
    async function aplicacaoDoAnoAnterior(): Promise<{ id: string; anoLetivoId: string }> {
      const c = await montarEscolaComAssistente(api, bancada)
      const [aluno] = (await alunosComSessao(bancada, c, c.turma, ['Aluno Sintético de Dois Anos'])) as [TestSessao]
      const anterior = await montarAnoAnterior(bancada, c)
      await sql(`insert into vinculo (escola_id, ano_letivo_id, usuario_id, turma_id, papel, estado, criado_por, decidido_em) values ($1, $2, $3, $4, 'aluno', 'confirmado', $5, now())`, [c.escolaId, anterior.anoLetivoId, aluno.usuarioId, anterior.turmaId, c.coordenacao.usuarioId])
      const artefatoId = await criarAtividade(bancada, c, { conteudo: mista([PRIMEIRA], c), anoLetivoId: anterior.anoLetivoId, turmaId: anterior.turmaId })
      const [aplicacao] = await sql<{ id: string }>('insert into atividade_aplicada (escola_id, ano_letivo_id, turma_id, artefato_id, avaliativa, aplicada_por) values ($1, $2, $3, $4, false, $5) returning id', [c.escolaId, anterior.anoLetivoId, anterior.turmaId, artefatoId, c.professora.usuarioId])
      const id = aplicacao?.id ?? ''
      await sql('insert into tentativa_atividade (escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id) values ($1, $2, $3, $4)', [c.escolaId, anterior.anoLetivoId, id, aluno.usuarioId])
      await salvarTexto(c, anterior.anoLetivoId, id, aluno, 4, 'Texto sintético do ano anterior', 1)
      daVirada = { escola: c, aluno }
      return { id, anoLetivoId: anterior.anoLetivoId }
    }
    let daVirada: { escola: EscolaComAssistente; aluno: TestSessao }

    it('a escola B, o aluno de outra turma, a aplicação do ano anterior e o id malformado respondem o 404 do inexistente', async () => {
      const id = await aplicarMista()
      expect((await rotas.comecar(ana, id)).status).toBe(200)
      const anterior = await aplicacaoDoAnoAnterior()
      const inexistente = semRequisicao(await rotas.prova(ana, randomUUID()))
      expect(inexistente.status).toBe(404)
      for (const [quem, sessao, alvo] of [
        ['o aluno da escola B', alunoDaB, id],
        ['o aluno de outra turma', alunoDoC, id],
        ['o ano anterior', daVirada.aluno, anterior.id],
        ['o id malformado', ana, 'nao-e-um-uuid'],
      ] as const) {
        const resposta = await rotas.prova(sessao, alvo)
        expect([quem, erro(resposta)]).toEqual([quem, NAO_ENCONTRADO])
        expect([quem, semRequisicao(resposta)]).toEqual([quem, inexistente])
      }
      // O controle: a dona da tentativa lê a dela, com as discursivas.
      expect(emAndamento(await rotas.prova(ana, id)).discursivas).toHaveLength(2)
    })

    it('a escola sem ano letivo em curso responde o mesmo 404', async () => {
      const c = await montarEscolaComAssistente(api, bancada)
      const id = await aplicarAtividade(rotas, c.professora, await artefatoCom(mista([PRIMEIRA], c), c), c.turma)
      expect(emAndamento(await rotas.comecar(c.aluno, id)).discursivas).toHaveLength(1)
      const inexistente = semRequisicao(await rotas.prova(c.aluno, randomUUID()))
      await sql("update ano_letivo set situacao = 'encerrado' where id = $1", [c.anoLetivoId])
      try {
        const resposta = await rotas.prova(c.aluno, id)
        expect(erro(resposta)).toEqual(NAO_ENCONTRADO)
        expect(semRequisicao(resposta)).toEqual(inexistente)
      } finally {
        await sql("update ano_letivo set situacao = 'em_curso' where id = $1", [c.anoLetivoId])
      }
    })

    it('o repository, sozinho: o texto salvo de outra escola e o do ano anterior não voltam; no contexto deles, voltam', async () => {
      const daB = await aplicarAtividade(rotas, b.professora, await artefatoCom(mista([PRIMEIRA], b), b), b.turma)
      expect((await rotas.comecar(alunoDaB, daB)).status).toBe(200)
      await salvarTexto(b, b.anoLetivoId, daB, alunoDaB, 4, 'Texto sintético da escola B', 2)
      const anterior = await aplicacaoDoAnoAnterior()
      const ler = (ctx: RequestContext, id: string) => runInContext(ctx, () => new MinhaAtividadeRepository(bancada.banco).respostasDiscursivas(id))

      expect(await ler(contexto(b.escolaId, b.anoLetivoId, alunoDaB), daB)).toEqual([{ numero: 4, texto: 'Texto sintético da escola B', sequencia: 2 }])
      // Todo id é o da B (o ano, a aplicação, o aluno), lido no contexto da escola A: só a escola separa.
      expect(await ler(contexto(a.escolaId, b.anoLetivoId, alunoDaB), daB)).toEqual([])
      const { escola, aluno } = daVirada
      expect(await ler(contexto(escola.escolaId, anterior.anoLetivoId, aluno), anterior.id)).toHaveLength(1)
      expect(await ler(contexto(escola.escolaId, escola.anoLetivoId, aluno), anterior.id)).toEqual([])
    })
  })
})
