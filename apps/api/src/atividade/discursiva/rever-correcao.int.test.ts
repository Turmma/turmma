import { CorrecaoDeObjetivaRepository, createDatabase, createPool, runInContext, type DatabasePool, type RequestContext } from '@educa/core'
import { conteudoDeAtividadeSchema, ErrorCode, meuDiagnosticoResponseSchema, type ConteudoDeAtividade, type Discursiva } from '@educa/shared'
import { createHash, randomUUID } from 'node:crypto'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { urlDoBancoDeTeste } from '../../../../../tools/testes/integracao.setup.ts'
import { MedidorDeTeste } from '../../../../../tools/testes/metricas.ts'
import { alunosComSessao, aplicarAtividade, aprovarOLote, conteudoDeTeste, criarAtividade, encerrarAtividade, responderProva, rotasDaAtividade, type RotasDaAtividade } from '../../../test/atividade.fixture.js'
import { montarEscolaComAssistente, type EscolaComAssistente } from '../../../test/escola-assistente.fixture.js'
import { SessaoFixtures, type TestSessao } from '../../../test/sessao.fixture.js'
import { subirApi, type RespostaHttp, type TestApi } from '../../../test/test-api.js'
import { esperarNaTrava, WriteBlockTrigger } from '../../../test/write-block-trigger.js'

/**
 * Rever a correção depois de aprovar, e o lote substituto rejeitado que descarta (discursiva-e-redacao, 9.0; RF14 e RF16; Tech Spec §5.6, §5.7 e §7 "Auditoria"; `cenarios.md` §1 e §3). A API é a de verdade, com o Postgres do compose de teste.
 * O texto entra pela rota do aluno (5.0), a correção e a reabertura pela do professor (7.0 e 9.0) e a rejeição pela da entrega. Cada caso tem a sua aplicação. Nenhum teste dorme: as corridas têm a ordem forçada por um gatilho de parada
 * (`WriteBlockTrigger`) e a espera confere a trava (`esperarNaTrava`). Tudo sintético; a frase sentinela de cada caso é única, para a busca na auditoria não achar a de outro.
 */

const RUBRICA = {
  criterios: [
    { nome: 'Argumentação', niveis: [0, 1, 2, 3, 4, 5].map((indice) => ({ nome: String(indice * 40), descricao: `Nível ${String(indice)} sintético.` })) },
    { nome: 'Coesão', niveis: [{ nome: '0', descricao: 'Sem coesão.' }, { nome: '1', descricao: 'Com coesão.' }] },
  ],
}
const PRIMEIRA: Discursiva = { formato: 'discursiva', enunciado: 'Enunciado sintético da primeira discursiva', habilidade: null, limiteDeCaracteres: 1500, rubrica: RUBRICA }
const NIVEIS = [5, 1]
const OUTROS_NIVEIS = [2, 0]
const OK = { status: 200, codigo: undefined }
const NAO_ENCONTRADO = { status: 404, codigo: ErrorCode.NAO_ENCONTRADO }
const CONFLITO = { status: 409, codigo: ErrorCode.CONFLITO }
const JA_DECIDIDA = { status: 409, codigo: ErrorCode.ENTREGA_JA_DECIDIDA }
const SUSPENSA = { status: 409, codigo: ErrorCode.FUNCAO_SUSPENSA }

const erro = (resposta: RespostaHttp) => ({ status: resposta.status, codigo: resposta.corpo.erro?.codigo })

describe('rever a correção depois de aprovar, e rejeitar o lote substituto', () => {
  const bancada = new SessaoFixtures()
  const medidor = new MedidorDeTeste()
  let api: TestApi
  let rotas: RotasDaAtividade
  let a: EscolaComAssistente
  let b: EscolaComAssistente
  let ana: TestSessao
  let bia: TestSessao
  /** O pool dos gatilhos e das esperas: cada gatilho armado segura uma conexão, e a bancada só tem duas. */
  let apoio: DatabasePool

  const sql = async <Registro extends Record<string, unknown>>(texto: string, valores: unknown[] = []): Promise<Registro[]> => (await bancada.pool.query(texto, valores)).rows as Registro[]
  /** Três objetivas (as questões 1 a 3) e a discursiva 4. */
  const mista = (): ConteudoDeAtividade => conteudoDeAtividadeSchema.parse({ ...conteudoDeTeste(a.materialId, `Mista sintética ${randomUUID()}`, [0, 1, 2]), discursivas: [PRIMEIRA] })
  const semente = async (id: string): Promise<string> => (await sql<{ semente: string }>('select semente_da_cega::text as semente from atividade_aplicada where id = $1', [id]))[0]?.semente ?? ''
  const refDe = async (id: string, aluno: TestSessao): Promise<string> => createHash('md5').update(`${await semente(id)}${aluno.usuarioId}`).digest('hex')
  const comecar = async (aluno: TestSessao, id: string): Promise<void> => expect((await rotas.comecar(aluno, id)).status).toBe(200)
  const escrever = async (aluno: TestSessao, id: string, numero: number, texto: string): Promise<void> => expect((await rotas.escrever(aluno, id, numero, texto, 1)).status).toBe(200)
  /** O professor corrige (ou, com `reabrir`, reabre) a resposta do aluno: os níveis e a devolutiva. */
  const corrigir = async (id: string, numero: number, aluno: TestSessao, corpo: { niveis?: number[] | null; devolutiva?: string | null; reabrir?: boolean } = {}, professor: TestSessao = a.professora): Promise<RespostaHttp> =>
    rotas.pedir(professor, 'PUT', `/v1/atividades-aplicadas/${id}/discursivas/${String(numero)}/respostas/${await refDe(id, aluno)}`, { niveis: NIVEIS, devolutiva: null, ...corpo })
  const reabrir = (id: string, numero: number, aluno: TestSessao, corpo: { niveis?: number[] | null; devolutiva?: string | null } = {}, professor: TestSessao = a.professora): Promise<RespostaHttp> => corrigir(id, numero, aluno, { ...corpo, reabrir: true }, professor)
  const diagnosticoDe = async (aluno: TestSessao, id: string) => {
    const resposta = await rotas.diagnostico(aluno, id)
    expect(resposta.status).toBe(200)
    return meuDiagnosticoResponseSchema.parse(resposta.corpo)
  }
  /** A correção da discursiva 4 como o aluno a lê. */
  const correcaoDaQuatro = async (aluno: TestSessao, id: string) => (await diagnosticoDe(aluno, id)).discursivas?.[0]?.correcao
  const versoesDe = (id: string) =>
    sql<{ aluno_id: string; numero: number; versao: number; niveis: number[] | null; devolutiva: string | null; cega: boolean; aprovada_em: Date | null; validacao_id: string | null }>(
      'select aluno_id, numero, versao, niveis, devolutiva, cega, aprovada_em, validacao_id from correcao_discursiva where atividade_aplicada_id = $1 order by aluno_id, numero, versao',
      [id],
    )
  const versoesDoAluno = async (id: string, aluno: TestSessao) => (await versoesDe(id)).filter((versao) => versao.aluno_id === aluno.usuarioId)
  const lotesDe = (id: string) => sql<{ id: string; estado: string; substitui_id: string | null; gabarito: number[] | null }>(`select id, estado, substitui_id, gabarito from entrega where atividade_aplicada_id = $1 and tipo = 'lote_de_correcao' order by id`, [id])
  const validacoesDe = (id: string) => sql<{ id: string; entrega_id: string }>('select id, entrega_id from validacao_do_lote where atividade_aplicada_id = $1 order by confirmada_em', [id])
  const correcoesDoLote = (entregaId: string) => sql<{ aluno_id: string; acertos: number; total: number; em_branco: number; corrigida_em: Date }>('select aluno_id, acertos, total, em_branco, corrigida_em from correcao where entrega_id = $1 order by aluno_id', [entregaId])
  const auditoriasDe = (acao: string, id: string) =>
    sql<{ entidade: string; autor_usuario_id: string | null; antes: unknown; depois: Record<string, unknown> }>('select entidade, autor_usuario_id, antes, depois from auditoria where escola_id = $1 and acao = $2 and entidade_id = $3 order by em, id', [a.escolaId, acao, id])
  /** O lote pendente da aplicação (o substituto): só pode haver um. */
  const pendenteDe = async (id: string): Promise<string> => {
    const pendentes = (await lotesDe(id)).filter((lote) => lote.estado === 'pendente')
    expect(pendentes).toHaveLength(1)
    return pendentes[0]?.id ?? ''
  }
  /** A aplicação mista, com quem escreveu o quê, encerrada. `abriram` são os que abriram a prova sem escrever. */
  async function encerrada(escritos: readonly (readonly [TestSessao, number, string])[], abriram: readonly TestSessao[] = [], artefatoId?: string): Promise<string> {
    const id = await aplicarAtividade(rotas, a.professora, artefatoId ?? (await criarAtividade(bancada, a, { conteudo: mista() })), a.turma, false)
    // Quem escreve também marca as três objetivas no gabarito: o lote tem acertos para a reabertura recorrigir iguais.
    for (const aluno of new Set(escritos.map(([quem]) => quem))) await responderProva(rotas, aluno, id, [0, 1, 2], false)
    for (const aluno of abriram) await comecar(aluno, id)
    for (const [aluno, numero, texto] of escritos) await escrever(aluno, id, numero, texto)
    expect(await encerrarAtividade(rotas, a.professora, id)).not.toBeNull()
    return id
  }
  /** A aplicação encerrada, cada resposta escrita corrigida com a devolutiva "Primeira versão" e o lote aprovado: o ponto de partida de toda reabertura. */
  async function aprovada(escritos: readonly (readonly [TestSessao, number, string])[], abriram: readonly TestSessao[] = [], artefatoId?: string): Promise<string> {
    const id = await encerrada(escritos, abriram, artefatoId)
    for (const [aluno, numero] of escritos) expect((await corrigir(id, numero, aluno, { devolutiva: `Primeira versão da resposta ${String(numero)}.` })).status).toBe(200)
    await aprovarOLote(rotas, a.professora, id)
    return id
  }
  /** A professora lê a correção do lote pendente (a marca que a aprovação confere) e abre os destaques que faltam. */
  async function lerCorrecao(id: string): Promise<void> {
    const lida = await rotas.correcao(a.professora, id)
    expect(lida.status).toBe(200)
    for (const destaque of lida.corpo['destaques'] as { alunoId: string; abertoEm: string | null }[]) if (destaque.abertoEm === null) expect((await rotas.abrirDestaque(a.professora, id, destaque.alunoId)).status).toBe(200)
    expect((await rotas.correcao(a.professora, id)).status).toBe(200)
  }

  beforeAll(async () => {
    apoio = createPool({ url: urlDoBancoDeTeste(), maximoConexoes: 5, timeoutConexaoMs: 5_000, timeoutConsultaMs: 30_000 }, () => undefined)
    api = await subirApi(medidor.medidor, { ambiente: { LIMITE_REQ_USUARIO_MIN: '5000', LIMITE_REQ_ESCOLA_MIN: '5000' } })
    rotas = rotasDaAtividade(api)
    a = await montarEscolaComAssistente(api, bancada)
    b = await montarEscolaComAssistente(api, bancada)
    ;[ana, bia] = (await alunosComSessao(bancada, a, a.turma, ['Aluna Sintética Ana', 'Aluna Sintética Bia'])) as [TestSessao, TestSessao]
  })

  afterAll(async () => {
    await api.app.close()
    await apoio.end()
    await bancada.fechar()
  })

  describe('reabrir', () => {
    it('o lote aprovado, `PUT` sem `reabrir`: `CONFLITO`, e nenhuma versão nem lote nasce', async () => {
      const id = await aprovada([[ana, 4, 'Texto sintético da Ana.']])
      const antes = await versoesDe(id)

      expect(erro(await corrigir(id, 4, ana, { devolutiva: 'Tentativa sem reabrir.' }))).toEqual(CONFLITO)

      expect(await versoesDe(id)).toEqual(antes)
      expect(await lotesDe(id)).toMatchObject([{ estado: 'aprovada' }])
    })

    it('com `reabrir`: a versão 2 nasce pendente, num lote pendente que substitui o aprovado, com a auditoria; o aluno segue lendo a 1', async () => {
      const id = await aprovada([[ana, 4, 'Texto sintético da Ana.']])
      const [aprovado] = await lotesDe(id)
      const sentinela = `SENTINELA-${randomUUID()}`

      const reaberta = await reabrir(id, 4, ana, { niveis: OUTROS_NIVEIS, devolutiva: sentinela })

      expect(reaberta.status).toBe(200)
      expect(reaberta.corpo['correcao']).toMatchObject({ niveis: OUTROS_NIVEIS, devolutiva: sentinela, aprovada: false })
      // A versão 1 não muda no lugar: a 2 é uma linha nova, pendente.
      expect(await versoesDe(id)).toMatchObject([
        { versao: 1, niveis: NIVEIS, devolutiva: 'Primeira versão da resposta 4.', aprovada_em: expect.any(Date) as Date, validacao_id: expect.any(String) as string },
        { versao: 2, niveis: OUTROS_NIVEIS, devolutiva: sentinela, aprovada_em: null, validacao_id: null },
      ])
      const lotes = await lotesDe(id)
      expect(lotes).toMatchObject([{ id: aprovado?.id, estado: 'aprovada' }, { estado: 'pendente', substitui_id: aprovado?.id }])
      // O aluno segue lendo a versão aprovada, e a pendente não é dele.
      expect(await correcaoDaQuatro(ana, id)).toMatchObject({ niveis: NIVEIS, devolutiva: 'Primeira versão da resposta 4.' })
      expect(JSON.stringify((await rotas.diagnostico(ana, id)).corpo)).not.toContain(sentinela)
      const auditorias = await auditoriasDe('correcao_discursiva.reaberta', id)
      expect(auditorias).toEqual([{ entidade: 'atividade_aplicada', autor_usuario_id: a.professora.usuarioId, antes: null, depois: { alunoId: ana.usuarioId, numero: 4, versao: 2, entregaId: lotes[1]?.id } }])
      expect(JSON.stringify(auditorias)).not.toContain(sentinela)
    })

    it('a versão da reabertura grava `cega = false`, e a da correção às cegas antes de revelar é `true`', async () => {
      const id = await encerrada([[ana, 4, 'Texto sintético da Ana.'], [bia, 4, 'Texto sintético da Bia.']])
      expect((await corrigir(id, 4, ana)).status).toBe(200)
      expect((await corrigir(id, 4, bia)).status).toBe(200)
      await aprovarOLote(rotas, a.professora, id)

      expect((await reabrir(id, 4, ana, { devolutiva: 'Reaberta.' })).status).toBe(200)

      const cegas = (await versoesDe(id)).map(({ aluno_id: aluno, versao, cega }) => `${aluno === ana.usuarioId ? 'ana' : 'bia'}${String(versao)}:${String(cega)}`)
      expect(cegas.sort()).toEqual(['ana1:true', 'ana2:false', 'bia1:true'])
    })

    it('reaprovado: o lote anterior fica `substituida`, as duas validações ficam, o aluno lê a 2, as objetivas saem iguais, e a versão 1 mantém a `validacao_id` e o `aprovada_em` da primeira', async () => {
      const id = await aprovada([[ana, 4, 'Texto sintético da Ana.']])
      const [aprovado] = await lotesDe(id)
      const antes = await versoesDe(id)
      const objetivasAntes = await correcoesDoLote(aprovado?.id ?? '')
      expect((await reabrir(id, 4, ana, { niveis: OUTROS_NIVEIS, devolutiva: 'Segunda versão da resposta 4.' })).status).toBe(200)
      // Enquanto o lote novo espera a validação, o aluno lê a 1.
      expect(await correcaoDaQuatro(ana, id)).toMatchObject({ niveis: NIVEIS, devolutiva: 'Primeira versão da resposta 4.' })

      await aprovarOLote(rotas, a.professora, id)

      const lotes = await lotesDe(id)
      expect(lotes.map((lote) => lote.estado)).toEqual(['substituida', 'aprovada'])
      const validacoes = await validacoesDe(id)
      expect(validacoes).toHaveLength(2)
      const versoes = await versoesDe(id)
      expect(versoes[0]).toEqual(antes[0])
      expect(versoes[0]?.validacao_id).toBe(validacoes[0]?.id)
      expect(versoes[1]).toMatchObject({ versao: 2, validacao_id: validacoes[1]?.id, aprovada_em: expect.any(Date) as Date })
      expect(await correcaoDaQuatro(ana, id)).toMatchObject({ niveis: OUTROS_NIVEIS, devolutiva: 'Segunda versão da resposta 4.' })
      // As objetivas do lote novo são as mesmas do aprovado: acertos, total e brancos (a hora da conta é outra).
      const semAHora = (contas: { aluno_id: string; acertos: number; total: number; em_branco: number }[]) => contas.map(({ aluno_id: aluno, acertos, total, em_branco: emBranco }) => ({ aluno, acertos, total, emBranco }))
      expect(objetivasAntes).toHaveLength(1)
      expect(semAHora(await correcoesDoLote(lotes[1]?.id ?? ''))).toEqual(semAHora(objetivasAntes))
      expect((await diagnosticoDe(ana, id)).acertos).toBe(3)
    })

    it('a resposta em branco sem correção, depois da aprovação: sem `reabrir`, `CONFLITO`; com ele, a versão 1 nasce pendente num lote pendente', async () => {
      const id = await encerrada([[ana, 4, 'Texto sintético da Ana.']], [bia])
      expect((await corrigir(id, 4, ana)).status).toBe(200)
      // A Bia abriu a prova e não escreveu: em branco, sem nível, e sem correção até alguém escrever a devolutiva.
      await aprovarOLote(rotas, a.professora, id)
      expect(await versoesDoAluno(id, bia)).toEqual([])

      expect(erro(await corrigir(id, 4, bia, { niveis: null, devolutiva: 'Nada respondido.' }))).toEqual(CONFLITO)
      expect(await versoesDoAluno(id, bia)).toEqual([])
      expect(await lotesDe(id)).toHaveLength(1)

      expect((await reabrir(id, 4, bia, { niveis: null, devolutiva: 'Nada respondido.' })).status).toBe(200)

      expect(await versoesDoAluno(id, bia)).toMatchObject([{ versao: 1, niveis: null, devolutiva: 'Nada respondido.', aprovada_em: null }])
      const [aprovado, substituto] = await lotesDe(id)
      expect(aprovado?.estado).toBe('aprovada')
      expect(substituto).toMatchObject({ estado: 'pendente', substitui_id: aprovado?.id })
      expect(await auditoriasDe('correcao_discursiva.reaberta', id)).toMatchObject([{ depois: { alunoId: bia.usuarioId, numero: 4, versao: 1, entregaId: substituto?.id } }])
      // O aluno em branco não lê nada antes da validação nova.
      expect((await diagnosticoDe(bia, id)).discursivas?.[0]?.correcao).toBeNull()
    })

    it('`reabrir` onde não há o que reabrir é só salvar: a aplicação que nunca teve o lote aprovado, e a resposta com versão pendente, gravam no lugar', async () => {
      const id = await encerrada([[ana, 4, 'Texto sintético da Ana.']])
      expect((await reabrir(id, 4, ana, { devolutiva: 'Primeira.' })).status).toBe(200)
      expect((await reabrir(id, 4, ana, { devolutiva: 'Segunda, no lugar.' })).status).toBe(200)

      expect(await versoesDe(id)).toMatchObject([{ versao: 1, devolutiva: 'Segunda, no lugar.', aprovada_em: null }])
      expect(await lotesDe(id)).toMatchObject([{ estado: 'pendente', substitui_id: null }])
      expect(await auditoriasDe('correcao_discursiva.reaberta', id)).toEqual([])
    })

    it('reabrir o segundo aluno com o substituto pendente: junta-se a ele, sem lote novo e sem recalcular o que já está nele', async () => {
      const id = await aprovada([[ana, 4, 'Texto sintético da Ana.'], [bia, 4, 'Texto sintético da Bia.']])
      expect((await reabrir(id, 4, ana, { devolutiva: 'Reaberta a Ana.' })).status).toBe(200)
      const substituto = await pendenteDe(id)
      const antes = await correcoesDoLote(substituto)

      expect((await reabrir(id, 4, bia, { devolutiva: 'Reaberta a Bia.' })).status).toBe(200)

      expect(await pendenteDe(id)).toBe(substituto)
      expect(await lotesDe(id)).toHaveLength(2)
      expect(await correcoesDoLote(substituto)).toEqual(antes)
      expect(await auditoriasDe('correcao_discursiva.reaberta', id)).toMatchObject([{ depois: { entregaId: substituto } }, { depois: { entregaId: substituto } }])
      await aprovarOLote(rotas, a.professora, id)
      expect((await versoesDe(id)).filter((versao) => versao.versao === 2).every((versao) => versao.aprovada_em !== null)).toBe(true)
    })
  })

  describe('rejeitar o lote', () => {
    it('o primeiro lote rejeitado (sem substituto) deixa as versões pendentes e não grava descarte', async () => {
      const id = await encerrada([[ana, 4, 'Texto sintético da Ana.']])
      expect((await corrigir(id, 4, ana, { devolutiva: 'Pendente que fica.' })).status).toBe(200)
      const [primeiro] = await lotesDe(id)
      expect(primeiro?.substitui_id).toBeNull()

      expect((await rotas.rejeitar(a.professora, primeiro?.id ?? '')).status).toBe(200)

      expect(await versoesDe(id)).toMatchObject([{ versao: 1, devolutiva: 'Pendente que fica.', aprovada_em: null }])
      expect(await auditoriasDe('correcao_discursiva.descartada', id)).toEqual([])
      expect(await lotesDe(id)).toMatchObject([{ estado: 'rejeitada' }])
    })

    it('rejeitar o substituto: a versão 2 é apagada, com `correcao_discursiva.descartada`, e o aluno segue lendo a 1', async () => {
      const id = await aprovada([[ana, 4, 'Texto sintético da Ana.']])
      const sentinela = `SENTINELA-${randomUUID()}`
      expect((await reabrir(id, 4, ana, { niveis: OUTROS_NIVEIS, devolutiva: sentinela })).status).toBe(200)
      const substituto = await pendenteDe(id)

      const rejeitada = await rotas.rejeitar(a.professora, substituto)

      expect(rejeitada.status).toBe(200)
      expect(await versoesDe(id)).toMatchObject([{ versao: 1, devolutiva: 'Primeira versão da resposta 4.', aprovada_em: expect.any(Date) as Date }])
      expect(await lotesDe(id)).toMatchObject([{ estado: 'aprovada' }, { id: substituto, estado: 'rejeitada' }])
      expect(await correcaoDaQuatro(ana, id)).toMatchObject({ niveis: NIVEIS, devolutiva: 'Primeira versão da resposta 4.' })
      const auditorias = await auditoriasDe('correcao_discursiva.descartada', id)
      expect(auditorias).toEqual([{ entidade: 'atividade_aplicada', autor_usuario_id: a.professora.usuarioId, antes: null, depois: { alunoId: ana.usuarioId, numero: 4, versao: 2, entregaId: substituto } }])
      expect(JSON.stringify(auditorias)).not.toContain(sentinela)
    })

    it('depois de rejeitar o substituto, reabrir outro aluno cria um lote que aprova só a versão nova dele, e a rejeitada não chega ao aluno', async () => {
      const id = await aprovada([[ana, 4, 'Texto sintético da Ana.'], [bia, 4, 'Texto sintético da Bia.']])
      const [aprovado] = await lotesDe(id)
      expect((await reabrir(id, 4, ana, { niveis: OUTROS_NIVEIS, devolutiva: 'Reaberta e rejeitada.' })).status).toBe(200)
      expect((await rotas.rejeitar(a.professora, await pendenteDe(id))).status).toBe(200)

      expect((await reabrir(id, 4, bia, { niveis: OUTROS_NIVEIS, devolutiva: 'Reaberta e aprovada.' })).status).toBe(200)

      const lotes = await lotesDe(id)
      expect(lotes).toMatchObject([{ estado: 'aprovada' }, { estado: 'rejeitada' }, { estado: 'pendente', substitui_id: aprovado?.id }])
      await aprovarOLote(rotas, a.professora, id)
      // A Ana segue na versão 1; a Bia lê a 2. A versão apagada da Ana não volta pelo lote mais novo.
      expect(await versoesDoAluno(id, ana)).toMatchObject([{ versao: 1 }])
      expect(await versoesDoAluno(id, bia)).toMatchObject([{ versao: 1 }, { versao: 2, aprovada_em: expect.any(Date) as Date }])
      expect(await correcaoDaQuatro(ana, id)).toMatchObject({ niveis: NIVEIS, devolutiva: 'Primeira versão da resposta 4.' })
      expect(await correcaoDaQuatro(bia, id)).toMatchObject({ niveis: OUTROS_NIVEIS, devolutiva: 'Reaberta e aprovada.' })
    })

    it('rejeitar de novo o lote já rejeitado: `ENTREGA_JA_DECIDIDA`, e a versão pendente do lote que nasceu depois fica; o mesmo para o lote já aprovado', async () => {
      const id = await aprovada([[ana, 4, 'Texto sintético da Ana.'], [bia, 4, 'Texto sintético da Bia.']])
      expect((await reabrir(id, 4, ana, { devolutiva: 'Reaberta e rejeitada.' })).status).toBe(200)
      const rejeitado = await pendenteDe(id)
      expect((await rotas.rejeitar(a.professora, rejeitado)).status).toBe(200)
      expect((await reabrir(id, 4, bia, { devolutiva: 'Reaberta num lote novo.' })).status).toBe(200)
      const [aprovado] = await lotesDe(id)

      expect(erro(await rotas.rejeitar(a.professora, rejeitado))).toEqual(JA_DECIDIDA)
      expect(erro(await rotas.rejeitar(a.professora, aprovado?.id ?? ''))).toEqual(JA_DECIDIDA)

      expect(await versoesDoAluno(id, bia)).toMatchObject([{ versao: 1 }, { versao: 2, devolutiva: 'Reaberta num lote novo.', aprovada_em: null }])
      expect(await auditoriasDe('correcao_discursiva.descartada', id)).toHaveLength(1)
      expect((await lotesDe(id)).map((lote) => lote.estado)).toEqual(['aprovada', 'rejeitada', 'pendente'])
    })

    it('a auditoria das duas ações: uma por alvo, só ids, sem texto nem devolutiva nem nível', async () => {
      const id = await aprovada([[ana, 4, 'Texto sintético da Ana.'], [bia, 4, 'Texto sintético da Bia.']])
      const sentinela = `SENTINELA-${randomUUID()}`
      expect((await reabrir(id, 4, ana, { niveis: OUTROS_NIVEIS, devolutiva: sentinela })).status).toBe(200)
      expect((await reabrir(id, 4, bia, { niveis: OUTROS_NIVEIS, devolutiva: sentinela })).status).toBe(200)
      const substituto = await pendenteDe(id)
      expect((await rotas.rejeitar(a.professora, substituto)).status).toBe(200)

      const alvos = [ana.usuarioId, bia.usuarioId].sort()
      for (const acao of ['correcao_discursiva.reaberta', 'correcao_discursiva.descartada']) {
        const auditorias = await auditoriasDe(acao, id)
        expect(auditorias, acao).toHaveLength(2)
        expect(auditorias.map((auditoria) => auditoria.depois['alunoId']).sort(), acao).toEqual(alvos)
        for (const auditoria of auditorias) {
          expect(Object.keys(auditoria.depois).sort(), acao).toEqual(['alunoId', 'entregaId', 'numero', 'versao'])
          expect(auditoria.autor_usuario_id, acao).toBe(a.professora.usuarioId)
        }
        expect(JSON.stringify(auditorias), acao).not.toContain(sentinela)
      }
    })
  })

  describe('com a correção de objetiva suspensa', () => {
    const suspender = (escola: EscolaComAssistente) => sql('insert into suspensao_de_funcao (escola_id, funcao, suspensa_por) values ($1, $2, $3)', [escola.escolaId, 'correcao_de_objetiva', escola.coordenacao.usuarioId])

    it('reabrir sem lote pendente é recusado sem gravar nada (`FUNCAO_SUSPENSA`); com o substituto já pendente, a reabertura se junta a ele; retomada a função, reabrir volta a valer', async () => {
      const c = await montarEscolaComAssistente(api, bancada)
      const [aluna, colega] = (await alunosComSessao(bancada, c, c.turma, ['Aluna Sintética da Suspensa', 'Aluna Sintética Colega'])) as [TestSessao, TestSessao]
      const id = await aplicarAtividade(rotas, c.professora, await criarAtividade(bancada, c, { conteudo: conteudoDeAtividadeSchema.parse({ ...conteudoDeTeste(c.materialId, `Mista sintética ${randomUUID()}`, [0, 1, 2]), discursivas: [PRIMEIRA] }) }), c.turma)
      for (const aluno of [aluna, colega]) {
        expect((await rotas.comecar(aluno, id)).status).toBe(200)
        expect((await rotas.escrever(aluno, id, 4, 'Texto sintético.', 1)).status).toBe(200)
      }
      expect(await encerrarAtividade(rotas, c.professora, id)).not.toBeNull()
      for (const aluno of [aluna, colega]) expect((await corrigir(id, 4, aluno, { devolutiva: 'Primeira versão.' }, c.professora)).status).toBe(200)
      await aprovarOLote(rotas, c.professora, id)
      await suspender(c)

      expect(erro(await reabrir(id, 4, aluna, { devolutiva: 'Reaberta com a função suspensa.' }, c.professora))).toEqual(SUSPENSA)
      expect((await sql('select versao from correcao_discursiva where atividade_aplicada_id = $1 and aluno_id = $2', [id, aluna.usuarioId])).map((linha) => linha['versao'])).toEqual([1])
      expect(await sql(`select 1 from entrega where atividade_aplicada_id = $1 and tipo = 'lote_de_correcao' and estado = 'pendente'`, [id])).toEqual([])
      expect(await sql(`select 1 from auditoria where escola_id = $1 and acao = 'correcao_discursiva.reaberta'`, [c.escolaId])).toEqual([])

      // Retomada a função, a reabertura escreve o lote substituto; suspensa de novo, a do outro aluno só se junta a ele, porque nada precisa ser corrigido.
      await sql('update suspensao_de_funcao set retomada_em = greatest(now(), suspensa_em), retomada_por = $2 where escola_id = $1 and retomada_em is null', [c.escolaId, c.coordenacao.usuarioId])
      expect((await reabrir(id, 4, aluna, { devolutiva: 'Reaberta com a função de volta.' }, c.professora)).status).toBe(200)
      await suspender(c)
      expect((await reabrir(id, 4, colega, { devolutiva: 'Reaberta, junta ao substituto.' }, c.professora)).status).toBe(200)
      expect(await sql(`select 1 from entrega where atividade_aplicada_id = $1 and tipo = 'lote_de_correcao' and estado = 'pendente'`, [id])).toHaveLength(1)
    })
  })

  describe('as corridas', () => {
    it('reabrir duas vezes, o primeiro segurando a aplicação: uma versão 2 só, um lote novo só; o segundo, esperado na trava, grava no lugar', async () => {
      const id = await aprovada([[ana, 4, 'Texto sintético da Ana.']])
      const parada = new WriteBlockTrigger(apoio, { tabela: 'correcao_discursiva', evento: 'insert', quando: `new.atividade_aplicada_id = '${id}' and new.versao = 2` })
      await parada.armar()
      let primeira: Promise<RespostaHttp> | undefined
      let segunda: Promise<RespostaHttp> | undefined
      try {
        primeira = reabrir(id, 4, ana, { devolutiva: 'Primeira reabertura.' })
        await parada.esperarParadas()
        segunda = reabrir(id, 4, ana, { devolutiva: 'Segunda reabertura.' })
        await esperarNaTrava(apoio, '%"atividade_aplicada"."correcao_cega"%')
        await parada.soltar()
        expect(erro(await primeira)).toEqual(OK)
        expect(erro(await segunda)).toEqual(OK)
      } finally {
        await parada.desarmar()
        await Promise.allSettled([primeira, segunda])
      }
      expect(await versoesDe(id)).toMatchObject([{ versao: 1, aprovada_em: expect.any(Date) as Date }, { versao: 2, devolutiva: 'Segunda reabertura.', aprovada_em: null }])
      expect(await lotesDe(id)).toHaveLength(2)
      expect(await auditoriasDe('correcao_discursiva.reaberta', id)).toHaveLength(1)
    })

    it('reabrir dois alunos, o primeiro segurando a aplicação: um lote pendente só, com as duas versões; a aprovação marca as duas', async () => {
      const id = await aprovada([[ana, 4, 'Texto sintético da Ana.'], [bia, 4, 'Texto sintético da Bia.']])
      const parada = new WriteBlockTrigger(apoio, { tabela: 'correcao_discursiva', evento: 'insert', quando: `new.atividade_aplicada_id = '${id}' and new.aluno_id = '${ana.usuarioId}' and new.versao = 2` })
      await parada.armar()
      let primeira: Promise<RespostaHttp> | undefined
      let segunda: Promise<RespostaHttp> | undefined
      try {
        primeira = reabrir(id, 4, ana, { devolutiva: 'Reaberta a Ana.' })
        await parada.esperarParadas()
        segunda = reabrir(id, 4, bia, { devolutiva: 'Reaberta a Bia.' })
        await esperarNaTrava(apoio, '%"atividade_aplicada"."correcao_cega"%')
        await parada.soltar()
        expect(erro(await primeira)).toEqual(OK)
        expect(erro(await segunda)).toEqual(OK)
      } finally {
        await parada.desarmar()
        await Promise.allSettled([primeira, segunda])
      }
      expect(await lotesDe(id)).toHaveLength(2)
      expect((await versoesDe(id)).filter((versao) => versao.versao === 2 && versao.aprovada_em === null)).toHaveLength(2)
      await aprovarOLote(rotas, a.professora, id)
      const marcadas = (await versoesDe(id)).filter((versao) => versao.versao === 2)
      expect(marcadas).toHaveLength(2)
      expect(marcadas.every((versao) => versao.aprovada_em !== null && versao.validacao_id === marcadas[0]?.validacao_id)).toBe(true)
    })

    it('reabrir × gabarito corrigido, o gabarito primeiro: a reabertura espera a aplicação e se junta ao lote pendente que ele escreveu: um lote pendente só', async () => {
      const artefatoId = await criarAtividade(bancada, a, { conteudo: mista() })
      const id = await aprovada([[ana, 4, 'Texto sintético da Ana.']], [], artefatoId)
      const [aprovado] = await lotesDe(id)
      // A auditoria é a última escrita da correção do gabarito: parada nela, o lote pendente já existe e as travas estão na mão.
      const parada = new WriteBlockTrigger(apoio, { tabela: 'auditoria', evento: 'insert', quando: `new.acao = 'gabarito.corrigido' and new.entidade_id = '${artefatoId}'` })
      await parada.armar()
      let gabarito: Promise<RespostaHttp> | undefined
      let reabertura: Promise<RespostaHttp> | undefined
      try {
        gabarito = rotas.pedir(a.professora, 'POST', `/v1/atividades-aplicadas/${id}/gabarito`, { questao: 2, alternativa: 2 })
        await parada.esperarParadas()
        reabertura = reabrir(id, 4, ana, { devolutiva: 'Reaberta depois do gabarito.' })
        await esperarNaTrava(apoio, '%"atividade_aplicada"."correcao_cega"%')
        await parada.soltar()
        expect(erro(await gabarito)).toEqual(OK)
        expect(erro(await reabertura)).toEqual(OK)
      } finally {
        await parada.desarmar()
        await Promise.allSettled([gabarito, reabertura])
      }
      expect(await lotesDe(id)).toMatchObject([{ id: aprovado?.id, estado: 'aprovada' }, { estado: 'pendente', substitui_id: aprovado?.id, gabarito: [0, 2, 2] }])
      expect(await versoesDoAluno(id, ana)).toMatchObject([{ versao: 1 }, { versao: 2, aprovada_em: null }])
    })

    it('reabrir × gabarito corrigido, a reabertura primeiro: o gabarito espera e recalcula o lote que ela criou, no lugar: um lote pendente só', async () => {
      const artefatoId = await criarAtividade(bancada, a, { conteudo: mista() })
      const id = await aprovada([[ana, 4, 'Texto sintético da Ana.']], [], artefatoId)
      const [aprovado] = await lotesDe(id)
      const parada = new WriteBlockTrigger(apoio, { tabela: 'correcao_discursiva', evento: 'insert', quando: `new.atividade_aplicada_id = '${id}' and new.versao = 2` })
      await parada.armar()
      let reabertura: Promise<RespostaHttp> | undefined
      let gabarito: Promise<RespostaHttp> | undefined
      try {
        reabertura = reabrir(id, 4, ana, { devolutiva: 'Reaberta antes do gabarito.' })
        await parada.esperarParadas()
        gabarito = rotas.pedir(a.professora, 'POST', `/v1/atividades-aplicadas/${id}/gabarito`, { questao: 2, alternativa: 2 })
        // O gabarito espera a trava da aplicação que a reabertura segura (`for update of "atividade_aplicada"`).
        await esperarNaTrava(apoio, '%of "atividade_aplicada"%')
        await parada.soltar()
        expect(erro(await reabertura)).toEqual(OK)
        expect(erro(await gabarito)).toEqual(OK)
      } finally {
        await parada.desarmar()
        await Promise.allSettled([reabertura, gabarito])
      }
      expect(await lotesDe(id)).toMatchObject([{ id: aprovado?.id, estado: 'aprovada' }, { estado: 'pendente', substitui_id: aprovado?.id, gabarito: [0, 2, 2] }])
      expect(await versoesDoAluno(id, ana)).toMatchObject([{ versao: 1 }, { versao: 2, aprovada_em: null }])
    })

    it('rejeição × reabertura, a rejeição primeiro: a reabertura de outro aluno espera a aplicação e cria um lote novo, sem a versão descartada', async () => {
      const id = await aprovada([[ana, 4, 'Texto sintético da Ana.'], [bia, 4, 'Texto sintético da Bia.']])
      const [aprovado] = await lotesDe(id)
      expect((await reabrir(id, 4, ana, { devolutiva: 'Reaberta a Ana.' })).status).toBe(200)
      const substituto = await pendenteDe(id)
      const parada = new WriteBlockTrigger(apoio, { tabela: 'entrega', evento: 'update', quando: `new.id = '${substituto}' and new.estado = 'rejeitada'` })
      await parada.armar()
      let rejeicao: Promise<RespostaHttp> | undefined
      let reabertura: Promise<RespostaHttp> | undefined
      try {
        rejeicao = rotas.rejeitar(a.professora, substituto)
        await parada.esperarParadas()
        reabertura = reabrir(id, 4, bia, { devolutiva: 'Reaberta a Bia.' })
        await esperarNaTrava(apoio, '%"atividade_aplicada"."correcao_cega"%')
        await parada.soltar()
        expect(erro(await rejeicao)).toEqual(OK)
        expect(erro(await reabertura)).toEqual(OK)
      } finally {
        await parada.desarmar()
        await Promise.allSettled([rejeicao, reabertura])
      }
      const lotes = await lotesDe(id)
      expect(lotes).toMatchObject([{ id: aprovado?.id, estado: 'aprovada' }, { id: substituto, estado: 'rejeitada' }, { estado: 'pendente', substitui_id: aprovado?.id }])
      // Nenhuma versão pendente presa ao lote rejeitado: só a da Bia, no lote novo.
      expect((await versoesDe(id)).filter((versao) => versao.aprovada_em === null).map((versao) => [versao.aluno_id, versao.versao])).toEqual([[bia.usuarioId, 2]])
      expect(await auditoriasDe('correcao_discursiva.descartada', id)).toMatchObject([{ depois: { alunoId: ana.usuarioId, versao: 2, entregaId: substituto } }])
    })

    it('rejeição × reabertura, a reabertura primeiro: a rejeição espera, e descarta as duas versões; nenhuma pendente fica presa ao lote rejeitado', async () => {
      const id = await aprovada([[ana, 4, 'Texto sintético da Ana.'], [bia, 4, 'Texto sintético da Bia.']])
      expect((await reabrir(id, 4, ana, { devolutiva: 'Reaberta a Ana.' })).status).toBe(200)
      const substituto = await pendenteDe(id)
      const parada = new WriteBlockTrigger(apoio, { tabela: 'correcao_discursiva', evento: 'insert', quando: `new.atividade_aplicada_id = '${id}' and new.aluno_id = '${bia.usuarioId}' and new.versao = 2` })
      await parada.armar()
      let reabertura: Promise<RespostaHttp> | undefined
      let rejeicao: Promise<RespostaHttp> | undefined
      try {
        reabertura = reabrir(id, 4, bia, { devolutiva: 'Reaberta a Bia.' })
        await parada.esperarParadas()
        rejeicao = rotas.rejeitar(a.professora, substituto)
        // A rejeição espera na trava da aplicação (`for key share`), que a reabertura segura em `for update`.
        await esperarNaTrava(apoio, '%for key share%')
        await parada.soltar()
        expect(erro(await reabertura)).toEqual(OK)
        expect(erro(await rejeicao)).toEqual(OK)
      } finally {
        await parada.desarmar()
        await Promise.allSettled([reabertura, rejeicao])
      }
      expect((await lotesDe(id)).map((lote) => lote.estado)).toEqual(['aprovada', 'rejeitada'])
      expect((await versoesDe(id)).filter((versao) => versao.aprovada_em === null)).toEqual([])
      expect(await auditoriasDe('correcao_discursiva.descartada', id)).toHaveLength(2)
    })

    it('aprovar × rejeitar o substituto, a aprovação primeiro (parada depois de gravar a validação, antes de marcar `aprovada_em`): a rejeição espera o lote e responde `ENTREGA_JA_DECIDIDA`, e a versão 2 fica aprovada', async () => {
      const id = await aprovada([[ana, 4, 'Texto sintético da Ana.']])
      expect((await reabrir(id, 4, ana, { niveis: OUTROS_NIVEIS, devolutiva: 'Segunda versão.' })).status).toBe(200)
      const substituto = await pendenteDe(id)
      await lerCorrecao(id)
      // A parada é o `insert` da validação do lote: acontece **depois** das duas travas da aprovação (a aplicação em `for key share`, o lote em `for update`) e **antes** de ela marcar `aprovada_em`. Quem apagasse as pendentes antes de travar o lote
      // as apagaria nesse intervalo, e a aprovação, ao retomar, esperaria a linha que o `delete` segura, enquanto o `delete` espera o lote da aprovação: `40P01`.
      const parada = new WriteBlockTrigger(apoio, { tabela: 'validacao_do_lote', evento: 'insert', quando: `new.entrega_id = '${substituto}'` })
      await parada.armar()
      let aprovando: Promise<RespostaHttp> | undefined
      let rejeitando: Promise<RespostaHttp> | undefined
      try {
        aprovando = rotas.aprovarLote(a.professora, substituto)
        await parada.esperarParadas()
        rejeitando = rotas.rejeitar(a.professora, substituto)
        // A rejeição espera o lote (`#lotes … for update`) que a aprovação segura. A consulta do lote é longa e o Postgres a corta no começo (`track_activity_query_size`): o padrão é o das colunas, e o `for update` não aparece.
        await esperarNaTrava(apoio, 'select "entrega"."id", "entrega"."estado", "entrega"."criada_em"%')
        await parada.soltar()
        expect(erro(await aprovando)).toEqual(OK)
        expect(erro(await rejeitando)).toEqual(JA_DECIDIDA)
      } finally {
        await parada.desarmar()
        await Promise.allSettled([aprovando, rejeitando])
      }
      expect((await lotesDe(id)).map((lote) => lote.estado)).toEqual(['substituida', 'aprovada'])
      expect(await versoesDe(id)).toMatchObject([{ versao: 1 }, { versao: 2, aprovada_em: expect.any(Date) as Date }])
      expect(await auditoriasDe('correcao_discursiva.descartada', id)).toEqual([])
      expect(await correcaoDaQuatro(ana, id)).toMatchObject({ niveis: OUTROS_NIVEIS, devolutiva: 'Segunda versão.' })
    })

    it('aprovar × rejeitar o substituto, a rejeição primeiro: a aprovação é recusada com `ENTREGA_JA_DECIDIDA`, a versão 2 fica apagada e nenhuma validação nova nasce', async () => {
      const id = await aprovada([[ana, 4, 'Texto sintético da Ana.']])
      expect((await reabrir(id, 4, ana, { niveis: OUTROS_NIVEIS, devolutiva: 'Segunda versão.' })).status).toBe(200)
      const substituto = await pendenteDe(id)
      await lerCorrecao(id)
      const parada = new WriteBlockTrigger(apoio, { tabela: 'entrega', evento: 'update', quando: `new.id = '${substituto}' and new.estado = 'rejeitada'` })
      await parada.armar()
      let rejeitando: Promise<RespostaHttp> | undefined
      let aprovando: Promise<RespostaHttp> | undefined
      try {
        rejeitando = rotas.rejeitar(a.professora, substituto)
        await parada.esperarParadas()
        aprovando = rotas.aprovarLote(a.professora, substituto)
        // A aprovação passa pela aplicação (`for key share`, compatível com a da rejeição) e espera o lote (`#lotes … for update`) que a rejeição segura; o padrão é o das colunas (a consulta é cortada no começo).
        await esperarNaTrava(apoio, 'select "entrega"."id", "entrega"."estado", "entrega"."criada_em"%')
        await parada.soltar()
        expect(erro(await rejeitando)).toEqual(OK)
        expect(erro(await aprovando)).toEqual(JA_DECIDIDA)
      } finally {
        await parada.desarmar()
        await Promise.allSettled([rejeitando, aprovando])
      }
      expect((await lotesDe(id)).map((lote) => lote.estado)).toEqual(['aprovada', 'rejeitada'])
      expect(await versoesDe(id)).toMatchObject([{ versao: 1 }])
      expect(await validacoesDe(id)).toHaveLength(1)
      expect(await correcaoDaQuatro(ana, id)).toMatchObject({ niveis: NIVEIS, devolutiva: 'Primeira versão da resposta 4.' })
    })
  })

  describe('o isolamento', () => {
    it('o professor de outra turma da mesma escola não reabre nem rejeita: 404 igual ao do inexistente, e nada muda', async () => {
      const id = await aprovada([[ana, 4, 'Texto sintético da Ana.']])
      expect((await reabrir(id, 4, ana, { devolutiva: 'Reaberta pela dona.' })).status).toBe(200)
      const substituto = await pendenteDe(id)
      const antes = await versoesDe(id)

      expect(erro(await reabrir(id, 4, ana, { devolutiva: 'Reaberta pela colega.' }, a.colega))).toEqual(NAO_ENCONTRADO)
      expect(erro(await rotas.rejeitar(a.colega, substituto))).toEqual(NAO_ENCONTRADO)
      expect(erro(await rotas.rejeitar(a.colega, randomUUID()))).toEqual(NAO_ENCONTRADO)

      expect(await versoesDe(id)).toEqual(antes)
      expect(await lotesDe(id)).toMatchObject([{ estado: 'aprovada' }, { id: substituto, estado: 'pendente' }])
      expect(await auditoriasDe('correcao_discursiva.descartada', id)).toEqual([])
    })

    it('a professora da escola B não reabre nem rejeita o que é da escola A, pela rota: 404 igual ao do inexistente, e nada muda', async () => {
      const id = await aprovada([[ana, 4, 'Texto sintético da Ana.']])
      expect((await reabrir(id, 4, ana, { devolutiva: 'Reaberta pela dona.' })).status).toBe(200)
      const substituto = await pendenteDe(id)
      const antes = await versoesDe(id)

      expect(erro(await reabrir(id, 4, ana, { devolutiva: 'Reaberta pela outra escola.' }, b.professora))).toEqual(NAO_ENCONTRADO)
      expect(erro(await reabrir(randomUUID(), 4, ana, { devolutiva: 'Reaberta numa aplicação que não existe.' }, b.professora))).toEqual(NAO_ENCONTRADO)
      expect(erro(await rotas.rejeitar(b.professora, substituto))).toEqual(NAO_ENCONTRADO)
      expect(erro(await rotas.aprovarLote(b.professora, substituto))).toEqual(NAO_ENCONTRADO)

      expect(await versoesDe(id)).toEqual(antes)
      expect(await lotesDe(id)).toMatchObject([{ estado: 'aprovada' }, { id: substituto, estado: 'pendente' }])
      expect(await auditoriasDe('correcao_discursiva.descartada', id)).toEqual([])
    })

    it('no repository, o descarte das pendentes no contexto da escola B, do ano da B ou de outra aplicação não apaga nada; no contexto certo apaga só a da aplicação, e a aprovada fica', async () => {
      const id = await aprovada([[ana, 4, 'Texto sintético da Ana.']])
      const outra = await aprovada([[bia, 4, 'Texto sintético da Bia.']])
      expect((await reabrir(id, 4, ana, { devolutiva: 'Reaberta numa.' })).status).toBe(200)
      expect((await reabrir(outra, 4, bia, { devolutiva: 'Reaberta na outra.' })).status).toBe(200)
      const descartar = (escolaId: string, anoLetivoId: string, aplicacao: string) =>
        runInContext({ requisicaoId: randomUUID(), escolaId, usuarioId: a.professora.usuarioId, papel: 'professor', sessaoId: a.professora.sessaoId, anoLetivoId } satisfies RequestContext, () =>
          new CorrecaoDeObjetivaRepository(createDatabase(bancada.pool)).deleteDiscursivasPendentes(aplicacao),
        )

      // Só a escola separa, só o ano separa e só a aplicação separa: cada um sozinho já esvazia a busca.
      expect(await descartar(b.escolaId, a.anoLetivoId, id)).toEqual([])
      expect(await descartar(a.escolaId, b.anoLetivoId, id)).toEqual([])
      expect(await descartar(a.escolaId, a.anoLetivoId, randomUUID())).toEqual([])
      expect(await versoesDoAluno(id, ana)).toHaveLength(2)

      expect(await descartar(a.escolaId, a.anoLetivoId, id)).toEqual([{ alunoId: ana.usuarioId, numero: 4, versao: 2 }])
      expect(await versoesDoAluno(id, ana)).toMatchObject([{ versao: 1, aprovada_em: expect.any(Date) as Date }])
      expect(await versoesDoAluno(outra, bia)).toHaveLength(2)
    })

    it('o descarte é da aplicação do lote rejeitado: as pendentes de outra aplicação da mesma turma ficam', async () => {
      const dele = await aprovada([[ana, 4, 'Texto sintético da Ana.']])
      const dela = await aprovada([[ana, 4, 'Texto sintético da Ana, na outra.']])
      expect((await reabrir(dele, 4, ana, { devolutiva: 'Reaberta numa.' })).status).toBe(200)
      expect((await reabrir(dela, 4, ana, { devolutiva: 'Reaberta na outra.' })).status).toBe(200)

      expect((await rotas.rejeitar(a.professora, await pendenteDe(dele))).status).toBe(200)

      expect(await versoesDe(dele)).toMatchObject([{ versao: 1 }])
      expect(await versoesDe(dela)).toMatchObject([{ versao: 1 }, { versao: 2, devolutiva: 'Reaberta na outra.', aprovada_em: null }])
    })
  })
})
