import { conteudoDeAtividadeSchema, correcaoDoLoteResponseSchema, ErrorCode, loteApresentadoSchema, meuDiagnosticoResponseSchema, type ConteudoDeAtividade, type Discursiva } from '@educa/shared'
import { createHash, randomUUID } from 'node:crypto'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { MedidorDeTeste } from '../../../../../tools/testes/metricas.ts'
import { alunosComSessao, aplicarAtividade, aprovarOLote, conteudoDeTeste, corrigirGabaritoNoBanco, criarAtividade, encerrarAtividade, responderProva, rotasDaAtividade, type RotasDaAtividade } from '../../../test/atividade.fixture.js'
import { redacaoAprovada } from '../../../test/discursiva.fixture.js'
import { aplicarAtividade as aplicarDireto, lancarLote } from '../../../test/escola-tutor.fixture.js'
import { montarEscolaComAssistente, vincularProfessor, type EscolaComAssistente } from '../../../test/escola-assistente.fixture.js'
import { SessaoFixtures, type TestSessao } from '../../../test/sessao.fixture.js'
import { chamar, subirApi, type RespostaHttp, type TestApi } from '../../../test/test-api.js'
import { esperarNaTrava, WriteBlockTrigger } from '../../../test/write-block-trigger.js'

/**
 * Aprovar o lote com discursivas, e o aluno que lê o resultado (discursiva-e-redacao, 8.0; RF15 e RF17; Tech Spec §4, §5.6 e §7b(d); `cenarios.md` §1, §2 e §3). A API é a de verdade, com o Postgres do compose de teste. O texto entra pela rota do aluno
 * (5.0) e a correção pela do professor (7.0). Cada caso tem a sua aplicação. Nenhum teste dorme: as corridas têm a ordem forçada por um gatilho de parada. Tudo sintético.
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
const NIVEIS = [5, 1]
const NAO_ENCONTRADO = { status: 404, codigo: ErrorCode.NAO_ENCONTRADO }
const CONFLITO = { status: 409, codigo: ErrorCode.CONFLITO }
const PENDENTES = { status: 409, codigo: ErrorCode.DISCURSIVAS_PENDENTES }
const JA_DECIDIDA = { status: 409, codigo: ErrorCode.ENTREGA_JA_DECIDIDA }

const erro = (resposta: RespostaHttp) => ({ status: resposta.status, codigo: resposta.corpo.erro?.codigo })

describe('aprovar o lote com as discursivas, e o aluno lê o resultado', () => {
  const bancada = new SessaoFixtures()
  const medidor = new MedidorDeTeste()
  let api: TestApi
  let rotas: RotasDaAtividade
  let a: EscolaComAssistente
  let ana: TestSessao
  let bia: TestSessao
  let caio: TestSessao
  let outroProfessor: TestSessao

  const sql = async <Registro extends Record<string, unknown>>(texto: string, valores: unknown[] = []): Promise<Registro[]> => (await bancada.pool.query(texto, valores)).rows as Registro[]
  /** Três objetivas (as questões 1 a 3) e as discursivas 4 e 5. */
  const mista = (): ConteudoDeAtividade => conteudoDeAtividadeSchema.parse({ ...conteudoDeTeste(a.materialId, `Mista sintética ${randomUUID()}`, [0, 1, 2]), discursivas: [PRIMEIRA, SEGUNDA] })
  const criarMista = (): Promise<string> => criarAtividade(bancada, a, { conteudo: mista() })
  const aplicarMista = async (prova: Record<string, unknown> = {}): Promise<string> => aplicarAtividade(rotas, a.professora, await criarMista(), a.turma, false, prova)
  const semente = async (id: string): Promise<string> => (await sql<{ semente: string }>('select semente_da_cega::text as semente from atividade_aplicada where id = $1', [id]))[0]?.semente ?? ''
  const refDe = async (id: string, aluno: TestSessao): Promise<string> => createHash('md5').update(`${await semente(id)}${aluno.usuarioId}`).digest('hex')
  const comecar = async (aluno: TestSessao, id: string): Promise<void> => expect((await rotas.comecar(aluno, id)).status).toBe(200)
  const escrever = async (aluno: TestSessao, id: string, numero: number, texto: string): Promise<void> => expect((await rotas.escrever(aluno, id, numero, texto, 1)).status).toBe(200)
  /** O professor corrige a resposta do aluno: os níveis e a devolutiva. */
  const corrigir = async (id: string, numero: number, aluno: TestSessao, corpo: { niveis?: number[] | null; devolutiva?: string | null } = {}, professor: TestSessao = a.professora): Promise<RespostaHttp> =>
    rotas.pedir(professor, 'PUT', `/v1/atividades-aplicadas/${id}/discursivas/${String(numero)}/respostas/${await refDe(id, aluno)}`, { niveis: NIVEIS, devolutiva: null, ...corpo })
  /** A professora lê a correção, **abre os destaques que faltam** (o aluno que não respondeu a objetiva é destaque) e lê de novo: a leitura que vale é a última, a que a aprovação confere. */
  const lerCorrecao = async (id: string, sessao: TestSessao = a.professora) => {
    const primeira = await rotas.correcao(sessao, id)
    expect(primeira.status).toBe(200)
    for (const destaque of correcaoDoLoteResponseSchema.parse(primeira.corpo).destaques) {
      if (destaque.abertoEm === null) expect((await rotas.abrirDestaque(sessao, id, destaque.alunoId)).status).toBe(200)
    }
    const resposta = await rotas.correcao(sessao, id)
    expect(resposta.status).toBe(200)
    return correcaoDoLoteResponseSchema.parse(resposta.corpo)
  }
  const diagnosticoDe = async (aluno: TestSessao, id: string) => {
    const resposta = await rotas.diagnostico(aluno, id)
    expect(resposta.status).toBe(200)
    return meuDiagnosticoResponseSchema.parse(resposta.corpo)
  }
  /** A devolutiva da discursiva 4 como a Ana a lê. */
  const devolutivaDaQuatro = async (id: string): Promise<string | null | undefined> => (await correcaoDaQuatro(id))?.devolutiva
  /** A correção da discursiva 4 como a Ana a lê. */
  const correcaoDaQuatro = async (id: string) => (await diagnosticoDe(ana, id)).discursivas?.[0]?.correcao
  const versoesDe = (id: string) =>
    sql<{ aluno_id: string; numero: number; versao: number; devolutiva: string | null; cega: boolean; corrigida_por: string; aprovada_em: Date | null; validacao_id: string | null }>(
      'select aluno_id, numero, versao, devolutiva, cega, corrigida_por, aprovada_em, validacao_id from correcao_discursiva where atividade_aplicada_id = $1 order by aluno_id, numero, versao',
      [id],
    )
  const validacoesDe = (id: string) => sql<{ id: string; entrega_id: string; apresentado: unknown }>('select id, entrega_id, apresentado from validacao_do_lote where atividade_aplicada_id = $1 order by confirmada_em', [id])
  const estadosDe = async (id: string) => new Map((await sql<{ id: string; estado: string }>(`select id, estado from entrega where atividade_aplicada_id = $1 and tipo = 'lote_de_correcao'`, [id])).map((linha) => [linha.id, linha.estado]))
  /** A aplicação mista, com quem escreveu o quê, encerrada: o ponto de partida da maioria dos casos. */
  async function encerrada(escritos: readonly (readonly [TestSessao, number, string])[], abriram: readonly TestSessao[] = [], aplicar: () => Promise<string> = aplicarMista): Promise<{ id: string; entregaId: string }> {
    const id = await aplicar()
    for (const aluno of new Set([...abriram, ...escritos.map(([quem]) => quem)])) await comecar(aluno, id)
    for (const [aluno, numero, texto] of escritos) await escrever(aluno, id, numero, texto)
    const entregaId = await encerrarAtividade(rotas, a.professora, id)
    if (entregaId === null) throw new Error('a atividade não criou o lote')
    return { id, entregaId }
  }
  /** A professora lê a correção e aprova o lote, devolvendo a resposta crua (sem exigir o 200). */
  async function tentarAprovar(id: string, entregaId: string, sessao: TestSessao = a.professora): Promise<RespostaHttp> {
    await lerCorrecao(id, sessao)
    return rotas.aprovarLote(sessao, entregaId)
  }

  beforeAll(async () => {
    api = await subirApi(medidor.medidor, { ambiente: { LIMITE_REQ_USUARIO_MIN: '5000', LIMITE_REQ_ESCOLA_MIN: '5000' } })
    rotas = rotasDaAtividade(api)
    a = await montarEscolaComAssistente(api, bancada)
    ;[ana, bia, caio] = (await alunosComSessao(bancada, a, a.turma, ['Aluna Sintética Ana', 'Aluna Sintética Bia', 'Aluno Sintético Caio'])) as [TestSessao, TestSessao, TestSessao]
    outroProfessor = await bancada.sessao(a.escolaId, 'professor')
    await sql('update usuario set nome = $1 where id = $2', ['Professor Sintético Segundo', outroProfessor.usuarioId])
    await vincularProfessor(bancada, a, outroProfessor.usuarioId, a.turma, a.quimica)
  })

  afterAll(async () => {
    await api.app.close()
    await bancada.fechar()
  })

  describe('a atividade mista inteira', () => {
    it('aplicar, responder, encerrar, corrigir e aprovar: o lote leva as 3 objetivas e as discursivas, a validação guarda as quatro contagens e as versões ganham `aprovada_em` e a `validacao_id`', async () => {
      const id = await aplicarMista()
      await responderProva(rotas, ana, id, [0, 1, 2], false)
      await responderProva(rotas, bia, id, [0, 0, 0], false)
      await comecar(caio, id)
      await escrever(ana, id, 4, 'Texto sintético da Ana na quatro.')
      await escrever(ana, id, 5, 'Texto sintético da Ana na cinco.')
      await escrever(bia, id, 4, 'Texto sintético da Bia na quatro.')
      // O que só tem espaço e quebra de linha não é escrito: conta em branco, e não espera correção.
      await escrever(bia, id, 5, '   \n  ')
      const entregaId = await encerrarAtividade(rotas, a.professora, id)
      expect(entregaId).not.toBeNull()
      expect((await corrigir(id, 4, ana, { devolutiva: 'Devolutiva sintética para a Ana.' })).status).toBe(200)
      expect((await corrigir(id, 5, ana)).status).toBe(200)
      expect((await corrigir(id, 4, bia)).status).toBe(200)

      const aprovado = await aprovarOLote(rotas, a.professora, id)

      const validacoes = await validacoesDe(id)
      expect(validacoes).toHaveLength(1)
      // Seis respostas possíveis (3 alunos × 2 discursivas), três escritas e corrigidas, as outras três em branco.
      const apresentado = loteApresentadoSchema.parse(validacoes[0]?.apresentado)
      expect(apresentado.discursivas).toEqual({ corrigidas: 3, emBranco: 3, cega: true, corrigidasPor: [a.professora.usuarioId] })
      expect(apresentado.resumo).toMatchObject({ corrigidos: 3, questoes: 3 })
      expect(aprovado.corpo['validacao']).toMatchObject({ id: validacoes[0]?.id, apresentado: { discursivas: { corrigidas: 3, emBranco: 3 } } })
      const versoes = await versoesDe(id)
      expect(versoes).toHaveLength(3)
      for (const versao of versoes) expect(versao).toMatchObject({ versao: 1, validacao_id: validacoes[0]?.id, aprovada_em: expect.any(Date) as Date })
      expect((await estadosDe(id)).get(validacoes[0]?.entrega_id ?? '')).toBe('aprovada')
      // A objetiva do lote segue como era: a Ana acertou as três.
      expect((await diagnosticoDe(ana, id)).acertos).toBe(3)
    })

    it('uma discursiva pendente: `DISCURSIVAS_PENDENTES`, nada grava, e o botão do `GET` não libera; corrigida a última, aprova', async () => {
      const { id, entregaId } = await encerrada([[ana, 4, 'Texto sintético da Ana na quatro.'], [ana, 5, 'Texto sintético da Ana na cinco.']])
      expect((await corrigir(id, 4, ana)).status).toBe(200)

      const lida = await lerCorrecao(id)
      expect(lida).toMatchObject({ podeAprovar: false, discursivasPendentes: { '4': 0, '5': 1 }, discursivas: { corrigidas: 1, emBranco: 0 } })
      expect(erro(await rotas.aprovarLote(a.professora, entregaId))).toEqual(PENDENTES)
      expect(await validacoesDe(id)).toEqual([])
      expect((await estadosDe(id)).get(entregaId)).toBe('pendente')
      expect((await versoesDe(id)).map((versao) => versao.aprovada_em)).toEqual([null])

      // O banco recusa a validação direta, com a discursiva sem correção: é a segunda barreira.
      await expect(
        sql('insert into validacao_do_lote (escola_id, ano_letivo_id, entrega_id, atividade_aplicada_id, apresentado, aberto, confirmada_por) values ($1, $2, $3, $4, $5, $6, $7)',
          [a.escolaId, a.anoLetivoId, entregaId, id, JSON.stringify({ resumo: { alunosDaTurma: 1, corrigidos: 1, questoes: 3, mediaDeAcertos: 0, distribuicao: [], porHabilidade: [], porQuestao: [] }, destaques: [] }), '[]', a.professora.usuarioId]),
      ).rejects.toMatchObject({ code: '23514', constraint: 'validacao_do_lote_discursivas_corrigidas' })

      expect((await corrigir(id, 5, ana)).status).toBe(200)
      expect(await lerCorrecao(id)).toMatchObject({ podeAprovar: true, discursivasPendentes: { '4': 0, '5': 0 } })
      expect((await rotas.aprovarLote(a.professora, entregaId)).status).toBe(200)
      expect((await versoesDe(id)).every((versao) => versao.aprovada_em !== null && versao.validacao_id !== null)).toBe(true)
    })

    it('no papel, com a prova aplicada, as objetivas lançadas e encerradas pela rota e o resto por SQL: o banco recusa a validação enquanto falta o lançamento de uma discursiva de um aluno do lote, e quem faltou não a segura', async () => {
      // Aplicar a discursiva no papel pela rota é de outra tarefa: a prova se aplica com as três objetivas, e as discursivas entram no artefato por SQL.
      const artefatoId = await criarAtividade(bancada, a)
      const abre = Date.now() + 24 * 60 * 60_000
      const aplicada = await rotas.aplicar(a.professora, {
        artefatoId,
        turmaId: a.turma,
        avaliativa: true,
        modo: 'papel_foto',
        versoes: 1,
        janela: { abreEm: new Date(abre).toISOString(), fechaEm: new Date(abre + 90 * 60_000).toISOString() },
        embaralhar: { questoes: false, alternativas: false },
      })
      expect(aplicada.status).toBe(201)
      const id = aplicada.corpo['id'] as string
      const conteudo = mista()
      await sql('update artefato set conteudo = $2 where id = $1', [artefatoId, JSON.stringify(conteudo)])
      const marcas = conteudo.questoes.map((_, indice) => ({ posicao: indice + 1, marca: 'A' }))
      for (const aluno of [ana, bia]) expect((await rotas.pedir(a.professora, 'PUT', `/v1/atividades-aplicadas/${id}/papel/alunos/${aluno.usuarioId}/respostas`, { marcas })).status).toBe(204)
      const entregaId = await encerrarAtividade(rotas, a.professora, id)
      const lancarDiscursiva = (aluno: TestSessao, numero: number) =>
        sql('insert into correcao_discursiva (escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id, numero, versao, niveis, cega, corrigida_por) values ($1, $2, $3, $4, $5, 1, $6, false, $7)', [a.escolaId, a.anoLetivoId, id, aluno.usuarioId, numero, NIVEIS, a.professora.usuarioId])
      const validarDireto = () =>
        sql('insert into validacao_do_lote (escola_id, ano_letivo_id, entrega_id, atividade_aplicada_id, apresentado, aberto, confirmada_por) values ($1, $2, $3, $4, $5, $6, $7)',
          [a.escolaId, a.anoLetivoId, entregaId, id, JSON.stringify({ resumo: { alunosDaTurma: 3, corrigidos: 2, questoes: 3, mediaDeAcertos: 0, distribuicao: [], porHabilidade: [], porQuestao: [] }, destaques: [] }), '[]', a.professora.usuarioId])

      await lancarDiscursiva(ana, 4)
      await lancarDiscursiva(ana, 5)
      await lancarDiscursiva(bia, 4)
      await expect(validarDireto()).rejects.toMatchObject({ code: '23514', constraint: 'validacao_do_lote_discursivas_corrigidas' })
      expect(await validacoesDe(id)).toEqual([])
      await lancarDiscursiva(bia, 5)
      // O Caio faltou: não tem correção no lote, e não segura a validação.
      await validarDireto()
      expect(await validacoesDe(id)).toHaveLength(1)
    })

    it('as versões marcadas e a validação saem na mesma transação, num sentido: com a entrega recusada no fim, as versões voltam a pendentes e nenhuma validação fica', async () => {
      const { id, entregaId } = await encerrada([[ana, 4, 'Texto sintético da Ana na quatro.']])
      expect((await corrigir(id, 4, ana)).status).toBe(200)
      await lerCorrecao(id)
      const nome = `teste_recusa_${randomUUID().slice(0, 8).replaceAll('-', '')}`
      await sql(`create function ${nome}() returns trigger language plpgsql as $$ begin raise exception 'recusado pelo teste' using errcode = 'P0001'; end $$`)
      await sql(`create trigger ${nome} before update on entrega for each row when (new.id = '${entregaId}' and new.estado = 'aprovada') execute function ${nome}()`)
      try {
        expect((await rotas.aprovarLote(a.professora, entregaId)).status).toBeGreaterThanOrEqual(500)
        expect(await validacoesDe(id)).toEqual([])
        expect(await versoesDe(id)).toMatchObject([{ aprovada_em: null, validacao_id: null }])
      } finally {
        await sql(`drop trigger if exists ${nome} on entrega`)
        await sql(`drop function if exists ${nome}()`)
      }
      expect((await rotas.aprovarLote(a.professora, entregaId)).status).toBe(200)
      expect(await versoesDe(id)).toMatchObject([{ aprovada_em: expect.any(Date) as Date, validacao_id: expect.any(String) as string }])
    })

    it('as versões marcadas e a validação saem na mesma transação, no outro sentido: com a marcação das versões recusada, nenhuma validação fica e a entrega segue pendente', async () => {
      const { id, entregaId } = await encerrada([[ana, 4, 'Texto sintético da Ana na quatro.']])
      expect((await corrigir(id, 4, ana)).status).toBe(200)
      await lerCorrecao(id)
      const nome = `teste_recusa_${randomUUID().slice(0, 8).replaceAll('-', '')}`
      await sql(`create function ${nome}() returns trigger language plpgsql as $$ begin raise exception 'recusado pelo teste' using errcode = 'P0001'; end $$`)
      await sql(`create trigger ${nome} before update on correcao_discursiva for each row when (new.atividade_aplicada_id = '${id}' and new.aprovada_em is not null) execute function ${nome}()`)
      try {
        expect((await rotas.aprovarLote(a.professora, entregaId)).status).toBeGreaterThanOrEqual(500)
        // A validação e a entrega aprovada não ficam sem as versões: a marcação é da mesma transação, e nada é gravado antes dela nem depois dela.
        expect(await validacoesDe(id)).toEqual([])
        expect((await estadosDe(id)).get(entregaId)).toBe('pendente')
        expect(await versoesDe(id)).toMatchObject([{ aprovada_em: null, validacao_id: null }])
      } finally {
        await sql(`drop trigger if exists ${nome} on correcao_discursiva`)
        await sql(`drop function if exists ${nome}()`)
      }
      expect((await rotas.aprovarLote(a.professora, entregaId)).status).toBe(200)
      expect(await versoesDe(id)).toMatchObject([{ aprovada_em: expect.any(Date) as Date, validacao_id: expect.any(String) as string }])
    })
  })

  describe('o que a validação guarda', () => {
    it('dois professores no mesmo lote: os dois em `corrigidasPor`, em ordem de id, e o diálogo (o `GET`) conta o mesmo, com os nomes', async () => {
      const { id, entregaId } = await encerrada([[ana, 4, 'Texto sintético da Ana na quatro.'], [bia, 4, 'Texto sintético da Bia na quatro.'], [ana, 5, 'Texto sintético da Ana na cinco.']], [caio])
      expect((await corrigir(id, 4, ana)).status).toBe(200)
      expect((await corrigir(id, 4, bia, {}, outroProfessor)).status).toBe(200)
      expect((await corrigir(id, 5, ana)).status).toBe(200)

      const lida = await lerCorrecao(id)
      const ordenados = [a.professora.usuarioId, outroProfessor.usuarioId].sort()
      const nomes = new Map([[a.professora.usuarioId, 'Professora Sintética Helena Prado'], [outroProfessor.usuarioId, 'Professor Sintético Segundo']])
      expect(lida.discursivas).toEqual({ corrigidas: 3, emBranco: 3, cega: true, corrigidasPor: ordenados.map((idDe) => ({ id: idDe, nome: nomes.get(idDe) })) })
      expect(erro(await rotas.aprovarLote(a.professora, entregaId))).toEqual({ status: 200, codigo: undefined })

      // O que o diálogo mostrou é o que a validação guarda, só que a validação guarda o id e não o nome.
      const [validacao] = await validacoesDe(id)
      expect(loteApresentadoSchema.parse(validacao?.apresentado).discursivas).toEqual({ corrigidas: 3, emBranco: 3, cega: true, corrigidasPor: ordenados })
      expect(JSON.stringify(validacao?.apresentado)).not.toContain('Segundo')
    })

    it('`apresentado.cega`: verdadeiro com todas as correções às cegas, falso quando uma foi refeita com o nome à vista', async () => {
      const cega = await encerrada([[ana, 4, 'Texto sintético da Ana.'], [bia, 4, 'Texto sintético da Bia.']])
      expect((await corrigir(cega.id, 4, ana)).status).toBe(200)
      expect((await corrigir(cega.id, 4, bia)).status).toBe(200)
      expect(await lerCorrecao(cega.id)).toMatchObject({ discursivas: { cega: true } })
      expect((await versoesDe(cega.id)).map((versao) => versao.cega)).toEqual([true, true])
      expect((await rotas.aprovarLote(a.professora, cega.entregaId)).status).toBe(200)
      expect(loteApresentadoSchema.parse((await validacoesDe(cega.id))[0]?.apresentado).discursivas?.cega).toBe(true)

      // Com o nome à vista (todas corrigidas, o lote revelado), a correção refeita da Ana grava `cega = false`: uma entre duas basta.
      const refeita = await encerrada([[ana, 4, 'Texto sintético da Ana.'], [bia, 4, 'Texto sintético da Bia.']])
      expect((await corrigir(refeita.id, 4, ana)).status).toBe(200)
      expect((await corrigir(refeita.id, 4, bia)).status).toBe(200)
      expect((await corrigir(refeita.id, 4, ana, { devolutiva: 'Revista com o nome à vista.' })).status).toBe(200)
      expect(new Map((await versoesDe(refeita.id)).map((versao) => [versao.aluno_id, versao.cega]))).toEqual(new Map([[ana.usuarioId, false], [bia.usuarioId, true]]))
      expect(await lerCorrecao(refeita.id)).toMatchObject({ discursivas: { cega: false } })
      expect((await rotas.aprovarLote(a.professora, refeita.entregaId)).status).toBe(200)
      expect(loteApresentadoSchema.parse((await validacoesDe(refeita.id))[0]?.apresentado).discursivas?.cega).toBe(false)
    })

    it('a aplicação com a correção às cegas desligada: `cega` falso, e o `GET` e a validação dizem o mesmo', async () => {
      const { id, entregaId } = await encerrada([[ana, 4, 'Texto sintético da Ana.']], [], () => aplicarMista({ correcaoCega: false }))
      expect((await corrigir(id, 4, ana)).status).toBe(200)
      expect(await lerCorrecao(id)).toMatchObject({ discursivas: { cega: false, corrigidas: 1 } })
      expect((await rotas.aprovarLote(a.professora, entregaId)).status).toBe(200)
      expect(loteApresentadoSchema.parse((await validacoesDe(id))[0]?.apresentado).discursivas).toMatchObject({ cega: false, corrigidas: 1 })
    })
  })

  describe('o lote rejeitado, a correção suspensa e o gabarito corrigido', () => {
    it('o primeiro lote rejeitado deixa as pendentes; o lote do novo encerrar as leva; o aluno não lê nada antes', async () => {
      const { id, entregaId } = await encerrada([[ana, 4, 'Texto sintético da Ana.'], [bia, 4, 'Texto sintético da Bia.']])
      expect((await corrigir(id, 4, ana, { devolutiva: 'Devolutiva sintética da Ana.' })).status).toBe(200)
      expect((await corrigir(id, 4, bia)).status).toBe(200)
      await lerCorrecao(id)
      expect((await rotas.rejeitar(a.professora, entregaId)).status).toBe(200)

      expect((await versoesDe(id)).map((versao) => versao.aprovada_em)).toEqual([null, null])
      expect(erro(await rotas.diagnostico(ana, id))).toEqual(NAO_ENCONTRADO)

      expect((await rotas.encerrar(a.professora, id)).status).toBe(200)
      const novo = [...(await estadosDe(id))].find(([, estado]) => estado === 'pendente')?.[0]
      expect(novo).toBeDefined()
      expect(novo).not.toBe(entregaId)
      expect(erro(await tentarAprovar(id, novo ?? ''))).toEqual({ status: 200, codigo: undefined })
      const validacoes = await validacoesDe(id)
      expect(validacoes).toHaveLength(1)
      expect((await versoesDe(id)).map((versao) => versao.validacao_id)).toEqual([validacoes[0]?.id, validacoes[0]?.id])
      expect(await devolutivaDaQuatro(id)).toBe('Devolutiva sintética da Ana.')
    })

    it('com a correção suspensa: encerrada sem lote, o professor corrige as discursivas, e aprovar espera o lote; retomada a função, o lote nasce, as pendentes são zero e a aprovação as leva', async () => {
      const c = await montarEscolaComAssistente(api, bancada)
      const [aluna] = (await alunosComSessao(bancada, c, c.turma, ['Aluna Sintética da Suspensa'])) as [TestSessao]
      const id = await aplicarAtividade(rotas, c.professora, await criarAtividade(bancada, c, { conteudo: conteudoDeAtividadeSchema.parse({ ...conteudoDeTeste(c.materialId, `Mista sintética ${randomUUID()}`, [0, 1, 2]), discursivas: [PRIMEIRA] }) }), c.turma)
      await comecar(aluna, id)
      await escrever(aluna, id, 4, 'Texto sintético da aluna.')
      await sql('insert into suspensao_de_funcao (escola_id, funcao, suspensa_por) values ($1, $2, $3)', [c.escolaId, 'correcao_de_objetiva', c.coordenacao.usuarioId])
      expect(await encerrarAtividade(rotas, c.professora, id)).toBeNull()

      // Sem lote, o `GET` da correção é o 404 de sempre, e a correção da discursiva funciona.
      expect(erro(await rotas.correcao(c.professora, id))).toEqual(NAO_ENCONTRADO)
      const ref = createHash('md5').update(`${await semente(id)}${aluna.usuarioId}`).digest('hex')
      const corrigida = await rotas.pedir(c.professora, 'PUT', `/v1/atividades-aplicadas/${id}/discursivas/4/respostas/${ref}`, { niveis: NIVEIS, devolutiva: 'Devolutiva sintética.' })
      expect(corrigida.status).toBe(200)
      // Aprovar espera o lote: não há entrega a aprovar, e o id de uma entrega que não existe é o 404 de sempre.
      expect(erro(await rotas.aprovarLote(c.professora, randomUUID()))).toEqual(NAO_ENCONTRADO)
      expect(await sql('select 1 from validacao_do_lote where atividade_aplicada_id = $1', [id])).toEqual([])

      await sql('update suspensao_de_funcao set retomada_em = greatest(now(), suspensa_em), retomada_por = $2 where escola_id = $1', [c.escolaId, c.coordenacao.usuarioId])
      const entregaId = await encerrarAtividade(rotas, c.professora, id)
      expect(entregaId).not.toBeNull()
      expect(await lerCorrecao(id, c.professora)).toMatchObject({ discursivasPendentes: { '4': 0 }, podeAprovar: true })
      expect((await rotas.aprovarLote(c.professora, entregaId ?? '')).status).toBe(200)
      expect(await sql('select aprovada_em is not null as aprovada from correcao_discursiva where atividade_aplicada_id = $1', [id])).toEqual([{ aprovada: true }])
    })

    it('o gabarito corrigido (F6d) numa mista aprovada: o lote recorrigido aprova sem `DISCURSIVAS_PENDENTES`, as contagens seguem, e o aluno segue lendo a devolutiva; a versão aprovada fica com a validação dela', async () => {
      const artefatoId = await criarMista()
      const id = await aplicarAtividade(rotas, a.professora, artefatoId, a.turma)
      await responderProva(rotas, ana, id, [0, 1, 2], false)
      await escrever(ana, id, 4, 'Texto sintético da Ana na quatro.')
      await encerrarAtividade(rotas, a.professora, id)
      expect((await corrigir(id, 4, ana, { devolutiva: 'Devolutiva sintética que o aluno segue lendo.' })).status).toBe(200)
      await aprovarOLote(rotas, a.professora, id)
      const [primeira] = await validacoesDe(id)
      const antes = await versoesDe(id)
      expect(antes).toHaveLength(1)

      await corrigirGabaritoNoBanco(bancada, a, artefatoId, 2, 2)
      expect((await rotas.encerrar(a.professora, id)).status).toBe(200)
      const novo = [...(await estadosDe(id))].find(([, estado]) => estado === 'pendente')?.[0] ?? ''
      expect(novo).not.toBe('')

      expect(await lerCorrecao(id)).toMatchObject({ podeAprovar: true, discursivasPendentes: { '4': 0, '5': 0 }, discursivas: { corrigidas: 1, emBranco: 1 } })
      expect(await devolutivaDaQuatro(id)).toBe('Devolutiva sintética que o aluno segue lendo.')
      expect(erro(await rotas.aprovarLote(a.professora, novo))).toEqual({ status: 200, codigo: undefined })

      const validacoes = await validacoesDe(id)
      expect(validacoes).toHaveLength(2)
      expect(loteApresentadoSchema.parse(validacoes[1]?.apresentado).discursivas).toEqual({ corrigidas: 1, emBranco: 1, cega: true, corrigidasPor: [a.professora.usuarioId] })
      // A versão aprovada não mudou: a mesma validação e a mesma hora.
      expect(await versoesDe(id)).toEqual(antes)
      expect((await versoesDe(id))[0]?.validacao_id).toBe(primeira?.id)
      expect(await devolutivaDaQuatro(id)).toBe('Devolutiva sintética que o aluno segue lendo.')
    })

    it('a versão 1 aprovada e a 2 pendente num lote que substitui: aprovar marca só a 2, e a 1 mantém a `validacao_id` dela', async () => {
      const artefatoId = await criarMista()
      const id = await aplicarAtividade(rotas, a.professora, artefatoId, a.turma)
      await comecar(ana, id)
      await escrever(ana, id, 4, 'Texto sintético da Ana na quatro.')
      await encerrarAtividade(rotas, a.professora, id)
      expect((await corrigir(id, 4, ana, { devolutiva: 'Primeira versão.' })).status).toBe(200)
      await aprovarOLote(rotas, a.professora, id)
      const [primeira] = await validacoesDe(id)
      // A versão 2, pendente, como a reabertura (9.0) a deixará, num lote novo que substitui o aprovado.
      await sql(
        `insert into correcao_discursiva (escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id, numero, versao, niveis, devolutiva, cega, corrigida_por) values ($1, $2, $3, $4, 4, 2, '{4,0}', 'Segunda versão.', false, $5)`,
        [a.escolaId, a.anoLetivoId, id, ana.usuarioId, a.professora.usuarioId],
      )
      await corrigirGabaritoNoBanco(bancada, a, artefatoId, 2, 2)
      expect((await rotas.encerrar(a.professora, id)).status).toBe(200)
      const novo = [...(await estadosDe(id))].find(([, estado]) => estado === 'pendente')?.[0] ?? ''

      // Enquanto o lote novo não é aprovado, a versão 2 pendente não é do aluno: ele segue lendo a 1.
      expect(await correcaoDaQuatro(id)).toMatchObject({ niveis: NIVEIS, devolutiva: 'Primeira versão.' })

      expect(erro(await tentarAprovar(id, novo))).toEqual({ status: 200, codigo: undefined })

      const versoes = await versoesDe(id)
      const validacoes = await validacoesDe(id)
      expect(versoes.map((versao) => versao.versao)).toEqual([1, 2])
      expect(versoes[0]?.validacao_id).toBe(primeira?.id)
      // A contagem lê a versão mais nova (a 2, com o nome à vista), e não a 1, feita às cegas.
      expect(loteApresentadoSchema.parse(validacoes[1]?.apresentado).discursivas).toMatchObject({ corrigidas: 1, cega: false })
      expect(versoes[1]?.validacao_id).toBe(validacoes[1]?.id)
      expect(versoes[1]?.aprovada_em).not.toBeNull()
      // O aluno lê agora a versão 2.
      expect(await correcaoDaQuatro(id)).toMatchObject({ niveis: [4, 0], devolutiva: 'Segunda versão.' })
    })
  })

  describe('as corridas da aprovação', () => {
    it('correção × aprovação, aprovação primeiro: a edição que chega depois espera a aprovação e responde `CONFLITO`, e a versão aprovada fica como estava', async () => {
      const { id, entregaId } = await encerrada([[ana, 4, 'Texto sintético da Ana.']])
      expect((await corrigir(id, 4, ana, { devolutiva: 'Devolutiva antes da aprovação.' })).status).toBe(200)
      await lerCorrecao(id)
      const parada = new WriteBlockTrigger(bancada.pool, { tabela: 'validacao_do_lote', evento: 'insert', quando: `new.atividade_aplicada_id = '${id}'` })
      await parada.armar()
      try {
        const aprovando = rotas.aprovarLote(a.professora, entregaId)
        await parada.esperarParadas()
        const editando = corrigir(id, 4, ana, { devolutiva: 'Devolutiva depois da aprovação.' })
        // A edição espera na trava da aplicação (`for update`) que a aprovação segura em `for key share`; sem ela passaria antes.
        await esperarNaTrava(bancada.pool, '%"atividade_aplicada"."correcao_cega"%')
        await parada.soltar()
        expect(erro(await aprovando)).toEqual({ status: 200, codigo: undefined })
        expect(erro(await editando)).toEqual(CONFLITO)
      } finally {
        await parada.desarmar()
      }
      expect(await versoesDe(id)).toMatchObject([{ versao: 1, devolutiva: 'Devolutiva antes da aprovação.', aprovada_em: expect.any(Date) as Date }])
    })

    it('correção × aprovação, edição primeiro: a aprovação espera e leva a versão editada', async () => {
      // Sem a correção às cegas, a edição não muda nada do que a professora leu (a às cegas a muda, no caso a seguir).
      const { id, entregaId } = await encerrada([[ana, 4, 'Texto sintético da Ana.']], [], () => aplicarMista({ correcaoCega: false }))
      expect((await corrigir(id, 4, ana, { devolutiva: 'Devolutiva antes da edição.' })).status).toBe(200)
      await lerCorrecao(id)
      const parada = new WriteBlockTrigger(bancada.pool, { tabela: 'correcao_discursiva', evento: 'update', quando: `new.atividade_aplicada_id = '${id}'` })
      await parada.armar()
      try {
        const editando = corrigir(id, 4, ana, { devolutiva: 'Devolutiva editada na corrida.' })
        await parada.esperarParadas()
        const aprovando = rotas.aprovarLote(a.professora, entregaId)
        // A aprovação espera na trava da aplicação (`for key share`) que a edição segura em `for update`.
        await esperarNaTrava(bancada.pool, '%from "atividade_aplicada"%for key share%')
        await parada.soltar()
        expect(erro(await editando)).toEqual({ status: 200, codigo: undefined })
        expect(erro(await aprovando)).toEqual({ status: 200, codigo: undefined })
      } finally {
        await parada.desarmar()
      }
      expect(await versoesDe(id)).toMatchObject([{ versao: 1, devolutiva: 'Devolutiva editada na corrida.', aprovada_em: expect.any(Date) as Date }])
    })

    it('correção × aprovação, edição primeiro numa correção às cegas: a edição refeita com o nome à vista muda o `cega` que a professora leu, e a aprovação responde `CONFLITO` sem gravar; lida de novo, aprova', async () => {
      const { id, entregaId } = await encerrada([[ana, 4, 'Texto sintético da Ana.']])
      expect((await corrigir(id, 4, ana, { devolutiva: 'Devolutiva antes da edição.' })).status).toBe(200)
      await lerCorrecao(id)
      const parada = new WriteBlockTrigger(bancada.pool, { tabela: 'correcao_discursiva', evento: 'update', quando: `new.atividade_aplicada_id = '${id}'` })
      await parada.armar()
      try {
        const editando = corrigir(id, 4, ana, { devolutiva: 'Devolutiva editada com o nome à vista.' })
        await parada.esperarParadas()
        const aprovando = rotas.aprovarLote(a.professora, entregaId)
        await esperarNaTrava(bancada.pool, '%from "atividade_aplicada"%for key share%')
        await parada.soltar()
        expect(erro(await editando)).toEqual({ status: 200, codigo: undefined })
        expect(erro(await aprovando)).toEqual(CONFLITO)
      } finally {
        await parada.desarmar()
      }
      expect(await validacoesDe(id)).toEqual([])
      expect(await versoesDe(id)).toMatchObject([{ cega: false, aprovada_em: null }])
      expect(erro(await tentarAprovar(id, entregaId))).toEqual({ status: 200, codigo: undefined })
    })

    it('aprovação × correção que falta: a aprovação espera a correção e confere as pendentes depois dela (não `DISCURSIVAS_PENDENTES`); o que o professor leu mudou, e ela responde `CONFLITO` e nada grava; lida de novo, aprova', async () => {
      const { id, entregaId } = await encerrada([[ana, 4, 'Texto sintético da Ana na quatro.'], [ana, 5, 'Texto sintético da Ana na cinco.']])
      expect((await corrigir(id, 4, ana)).status).toBe(200)
      expect(await lerCorrecao(id)).toMatchObject({ discursivasPendentes: { '4': 0, '5': 1 } })
      const parada = new WriteBlockTrigger(bancada.pool, { tabela: 'correcao_discursiva', evento: 'insert', quando: `new.atividade_aplicada_id = '${id}' and new.numero = 5` })
      await parada.armar()
      try {
        const corrigindo = corrigir(id, 5, ana)
        await parada.esperarParadas()
        const aprovando = rotas.aprovarLote(a.professora, entregaId)
        await esperarNaTrava(bancada.pool, '%from "atividade_aplicada"%for key share%')
        await parada.soltar()
        expect(erro(await corrigindo)).toEqual({ status: 200, codigo: undefined })
        // Vê zero pendente depois da trava; o professor leu uma correção a menos, e a leitura dele deixou de valer.
        expect(erro(await aprovando)).toEqual(CONFLITO)
      } finally {
        await parada.desarmar()
      }
      expect(await validacoesDe(id)).toEqual([])
      expect((await versoesDe(id)).map((versao) => versao.aprovada_em)).toEqual([null, null])
      expect(erro(await tentarAprovar(id, entregaId))).toEqual({ status: 200, codigo: undefined })
    })

    it('dois cliques em aprovar, o primeiro parado depois de gravar a validação: uma validação, uma `validacao_id` nas versões, e o segundo responde `ENTREGA_JA_DECIDIDA`', async () => {
      const { id, entregaId } = await encerrada([[ana, 4, 'Texto sintético da Ana.'], [bia, 4, 'Texto sintético da Bia.']])
      expect((await corrigir(id, 4, ana)).status).toBe(200)
      expect((await corrigir(id, 4, bia)).status).toBe(200)
      await lerCorrecao(id)
      const parada = new WriteBlockTrigger(bancada.pool, { tabela: 'validacao_do_lote', evento: 'insert', quando: `new.atividade_aplicada_id = '${id}'` })
      await parada.armar()
      try {
        const primeiro = rotas.aprovarLote(a.professora, entregaId)
        await parada.esperarParadas()
        const segundo = rotas.aprovarLote(a.professora, entregaId)
        await esperarNaTrava(bancada.pool, `select "entrega"."id", "entrega"."estado", "entrega"."criada_em"%`)
        await parada.soltar()
        expect(erro(await primeiro)).toEqual({ status: 200, codigo: undefined })
        expect(erro(await segundo)).toEqual(JA_DECIDIDA)
      } finally {
        await parada.desarmar()
      }
      const validacoes = await validacoesDe(id)
      expect(validacoes).toHaveLength(1)
      expect((await versoesDe(id)).map((versao) => versao.validacao_id)).toEqual([validacoes[0]?.id, validacoes[0]?.id])
    })
  })

  describe('o que o aluno lê', () => {
    it('`meu-diagnostico` aprovado traz o texto, a rubrica, o nível de cada critério, a devolutiva e quem corrigiu, sem nenhum total; o professor eliminado fica sem nome', async () => {
      const { id } = await encerrada([[ana, 4, 'Texto sintético da Ana na quatro.'], [ana, 5, 'Texto sintético da Ana na cinco.']], [caio])
      expect((await corrigir(id, 4, ana, { niveis: [3, 1], devolutiva: 'Devolutiva sintética da quatro.' })).status).toBe(200)
      expect((await corrigir(id, 5, ana, { niveis: [2, 0] }, outroProfessor)).status).toBe(200)
      // Antes da aprovação o aluno não lê nada (a versão pendente não é dele).
      expect(erro(await rotas.diagnostico(ana, id))).toEqual(NAO_ENCONTRADO)
      await aprovarOLote(rotas, a.professora, id)

      const bruto = (await rotas.diagnostico(ana, id)).corpo
      const diagnostico = meuDiagnosticoResponseSchema.parse(bruto)
      expect(diagnostico.discursivas).toHaveLength(2)
      expect(diagnostico.discursivas?.[0]).toMatchObject({
        numero: 4,
        formato: 'discursiva',
        enunciado: PRIMEIRA.enunciado,
        rubrica: RUBRICA,
        texto: 'Texto sintético da Ana na quatro.',
        emBranco: false,
        correcao: { niveis: [3, 1], devolutiva: 'Devolutiva sintética da quatro.', corrigidaPor: { nome: 'Professora Sintética Helena Prado' } },
      })
      expect(diagnostico.discursivas?.[1]).toMatchObject({ numero: 5, correcao: { niveis: [2, 0], devolutiva: null, corrigidaPor: { nome: 'Professor Sintético Segundo' } } })
      // O aluno que abriu e não escreveu lê a questão em branco, sem correção.
      expect(meuDiagnosticoResponseSchema.parse((await rotas.diagnostico(caio, id)).corpo).discursivas?.map((discursiva) => [discursiva.emBranco, discursiva.texto, discursiva.correcao])).toEqual([[true, '', null], [true, '', null]])
      // Nenhum campo de total, soma, média, percentual, nota nem conceito dentro das discursivas.
      const chaves = (valor: unknown): string[] => {
        if (Array.isArray(valor)) return valor.flatMap(chaves)
        if (typeof valor !== 'object' || valor === null) return []
        return Object.entries(valor).flatMap(([chave, dentro]) => [chave, ...chaves(dentro)])
      }
      expect(chaves(diagnostico.discursivas).filter((chave) => /total|soma|media|percent|nota|conceito|pontu|acert/i.test(chave))).toEqual([])

      // O professor eliminado: o `corrigida_por` não acha mais ninguém (sem FK; os gatilhos se desligam só nesta transação).
      const cliente = await bancada.pool.connect()
      try {
        await cliente.query('begin')
        await cliente.query('set local session_replication_role = replica')
        await cliente.query('update correcao_discursiva set corrigida_por = $2 where atividade_aplicada_id = $1 and numero = 5', [id, randomUUID()])
        await cliente.query('commit')
      } finally {
        cliente.release()
      }
      expect(meuDiagnosticoResponseSchema.parse((await rotas.diagnostico(ana, id)).corpo).discursivas?.[1]?.correcao).toEqual({ niveis: [2, 0], devolutiva: null, corrigidaPor: null })
    })

    it('a atividade só objetiva: o lote e o diagnóstico não trazem `discursivas`, e aprovar não confere discursiva nenhuma', async () => {
      const id = await aplicarAtividade(rotas, a.professora, await criarAtividade(bancada, a), a.turma)
      await responderProva(rotas, ana, id, [0, 1, 2, 3, 0], false)
      await encerrarAtividade(rotas, a.professora, id)
      const lida = await lerCorrecao(id)
      expect(lida.podeAprovar).toBe(true)
      expect(Object.keys(lida)).not.toContain('discursivas')
      expect(Object.keys(lida)).not.toContain('discursivasPendentes')
      expect((await aprovarOLote(rotas, a.professora, id)).status).toBe(200)
      expect(Object.keys(loteApresentadoSchema.parse((await validacoesDe(id))[0]?.apresentado))).not.toContain('discursivas')
      expect(Object.keys(await diagnosticoDe(ana, id))).not.toContain('discursivas')
    })

    it('a redação, só discursiva: o lote de `total = 0` aprova, e o aluno lê o texto, os níveis e a devolutiva; a resposta traz `acertos: 0` e `total: 0` (a tela não os mostra), sem questão nem habilidade', async () => {
      const escrita = await chamar(api.url, 'POST', '/v1/artefatos/a-mao', await a.professora.tokenNovo(), { chaveEnvio: randomUUID(), turmaId: a.turma, disciplinaId: a.quimica, titulo: 'Redação sintética', discursivas: [REDACAO] })
      expect(escrita.status).toBe(201)
      const id = await aplicarAtividade(rotas, a.professora, escrita.corpo['id'] as string, a.turma)
      await comecar(ana, id)
      await escrever(ana, id, 1, 'Texto sintético da redação da Ana.')
      await encerrarAtividade(rotas, a.professora, id)
      expect((await corrigir(id, 1, ana, { niveis: [4, 1], devolutiva: 'Devolutiva sintética da redação.' })).status).toBe(200)

      const aprovado = await aprovarOLote(rotas, a.professora, id)
      expect(aprovado.status).toBe(200)
      expect(loteApresentadoSchema.parse((await validacoesDe(id))[0]?.apresentado)).toMatchObject({ resumo: { questoes: 0 }, discursivas: { corrigidas: 1, emBranco: 0, cega: true } })

      const diagnostico = meuDiagnosticoResponseSchema.parse((await rotas.diagnostico(ana, id)).corpo)
      // O esquema da 2.0 exige os dois campos: o `0 de 0` não aparece porque a tela (14.0 e 15.0) o esconde, e não porque a API o omite (divergência da 8.0).
      expect(diagnostico).toMatchObject({ acertos: 0, total: 0, porHabilidade: [], questoes: [] })
      expect(diagnostico.discursivas).toMatchObject([{ numero: 1, formato: 'redacao', genero: 'Artigo de opinião', textoMotivador: 'Texto motivador sintético.', emBranco: false, correcao: { niveis: [4, 1], devolutiva: 'Devolutiva sintética da redação.' } }])
      expect(diagnostico.aprovadoPor).toEqual({ nome: 'Professora Sintética Helena Prado' })
    })
  })

  describe('o lote de `total = 0` fora do histórico do destaque (discursiva-e-redacao, 10.0; Tech Spec §7b(d))', () => {
    it('o destaque aberto depois de uma redação aprovada traz o lote da objetiva no histórico, e o da redação não: nem como "0 de 0", nem gastando uma das vagas', async () => {
      const [dario] = await alunosComSessao(bancada, a, a.turma, ['Aluno Sintético Dario'])
      if (dario === undefined) throw new Error('aluno não criado')
      const titulo = `Lista objetiva sintética ${randomUUID().slice(0, 8)}`
      const objetiva = await aplicarAtividade(rotas, a.professora, await criarAtividade(bancada, a, { conteudo: conteudoDeTeste(a.materialId, titulo) }), a.turma)
      await responderProva(rotas, dario, objetiva, [1, 1, 0, 0, 1])
      await encerrarAtividade(rotas, a.professora, objetiva)
      await aprovarOLote(rotas, a.professora, objetiva)
      // Mais nove lotes de objetiva aprovados (gravados direto): com o da rota são as dez vagas do histórico (`MAXIMO_DE_LOTES_NO_HISTORICO`), e a redação, a mais nova, ocuparia a primeira se contasse.
      for (let indice = 0; indice < 9; indice += 1) {
        const outra = await aplicarDireto(bancada, a, { titulo: `Lista objetiva de enchimento ${String(indice)} ${randomUUID().slice(0, 8)}` })
        await lancarLote(bancada, a, outra, 'aprovada', { alunoId: dario.usuarioId, acertos: 2, total: 5, porHabilidade: [] })
      }
      await redacaoAprovada(rotas, api, bancada, a, dario, 'Texto sintético da redação do Dario.')

      // A prova de agora fica em branco: é destaque, e o histórico dela é o dos lotes aprovados antes na disciplina.
      const agora = await aplicarAtividade(rotas, a.professora, await criarAtividade(bancada, a, { conteudo: conteudoDeTeste(a.materialId, `Lista em branco ${randomUUID().slice(0, 8)}`) }), a.turma)
      await comecar(dario, agora)
      await encerrarAtividade(rotas, a.professora, agora)
      const aberto = await rotas.abrirDestaque(a.professora, agora, dario.usuarioId)
      expect(aberto.status).toBe(200)
      const historico = aberto.corpo['historico'] as Array<{ titulo: string; acertos: number; total: number }>
      // As dez vagas são das dez objetivas, inclusive a mais velha (a da rota): sem o filtro de `total = 0`, a redação tomaria uma e a mais velha sairia.
      expect(historico).toHaveLength(10)
      expect(historico.map((lote) => lote.total)).toEqual(Array(10).fill(5))
      expect(historico).toContainEqual({ titulo, acertos: 1, total: 5 })
      expect(JSON.stringify(aberto.corpo)).not.toMatch(/"total":\s*0\b/)
    })
  })

  describe('o isolamento da aprovação', () => {
    it('o professor de outra turma da mesma escola não aprova o lote: 404 igual, nada marca', async () => {
      const { id, entregaId } = await encerrada([[ana, 4, 'Texto sintético da Ana.']])
      expect((await corrigir(id, 4, ana)).status).toBe(200)
      await lerCorrecao(id)
      const inexistente = erro(await rotas.aprovarLote(a.professora, randomUUID()))
      expect(inexistente).toEqual(NAO_ENCONTRADO)
      expect(erro(await rotas.aprovarLote(a.colega, entregaId))).toEqual(inexistente)
      expect(await validacoesDe(id)).toEqual([])
      expect((await versoesDe(id)).map((versao) => versao.aprovada_em)).toEqual([null])
    })
  })
})
