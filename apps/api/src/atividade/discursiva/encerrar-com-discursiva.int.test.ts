import { createDatabase, EncerramentoDaProvaRepository, runInContext, type RequestContext } from '@educa/core'
import { conteudoDeAtividadeSchema, correcaoDoLoteResponseSchema, ErrorCode, type ConteudoDeAtividade, type Discursiva } from '@educa/shared'
import { readFileSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { MedidorDeTeste } from '../../../../../tools/testes/metricas.ts'
import { alunosComSessao, aplicarAtividade, aprovarOLote, conteudoDeTeste, criarAtividade, encerrarAtividade, responderProva, rotasDaAtividade, type RotasDaAtividade } from '../../../test/atividade.fixture.js'
import { montarAnoAnterior, montarEscolaComAssistente, NOME_DA_PROFESSORA_DE_TESTE, type EscolaComAssistente } from '../../../test/escola-assistente.fixture.js'
import { SessaoFixtures, type TestSessao } from '../../../test/sessao.fixture.js'
import { chamar, subirApi, type RespostaHttp, type TestApi } from '../../../test/test-api.js'
import { TEST_APP_OPTIONS } from '../../../test/test-config.js'
import { CorrecaoRepository } from '../correcao/correcao.repository.js'

/**
 * Encerrar a atividade com discursiva (discursiva-e-redacao, 6.0; RF2, RF11, RF14, RF15; Tech Spec §4, §5.4, §7c "Migration e volta"; `cenarios.md` §1 e §3): o lote é o da objetiva, a redação tem `total = 0`, o destaque `em_branco`
 * olha a prova inteira e `GET :id/correcao` diz quantas discursivas esperam o professor em cada questão. A API é a de verdade, com o Postgres do compose de teste. Tudo sintético.
 */

const RUBRICA = { criterios: [{ nome: 'Argumentação', niveis: [{ nome: '0', descricao: 'Não argumenta.' }, { nome: '1', descricao: 'Argumenta com um exemplo.' }] }] }
const PRIMEIRA: Discursiva = { formato: 'discursiva', enunciado: 'Enunciado sintético da primeira discursiva', habilidade: null, limiteDeCaracteres: 1500, rubrica: RUBRICA }
const SEGUNDA: Discursiva = { formato: 'discursiva', enunciado: 'Enunciado sintético da segunda discursiva', habilidade: null, limiteDeCaracteres: 800, rubrica: RUBRICA }
const REDACAO = { formato: 'redacao', enunciado: 'Tema sintético da redação', genero: 'Artigo de opinião', textoMotivador: 'Texto motivador sintético.', habilidade: null, limiteDeCaracteres: 3000, rubrica: RUBRICA }
const NAO_ENCONTRADO = { status: 404, codigo: ErrorCode.NAO_ENCONTRADO }
const SO_ESPACO = '  \n\t \n '
const erro = (resposta: RespostaHttp) => ({ status: resposta.status, codigo: resposta.corpo.erro?.codigo })
/** O corpo do erro sem o id da requisição, que muda a cada chamada: é como "responde igual" se compara. */
const semRequisicao = (resposta: RespostaHttp) => ({ status: resposta.status, erro: { ...resposta.corpo.erro, requisicaoId: undefined } })

describe('encerrar a atividade com discursiva', () => {
  const bancada = new SessaoFixtures()
  const medidor = new MedidorDeTeste()
  const linhasDeLog: string[] = []
  let api: TestApi
  let rotas: RotasDaAtividade
  let a: EscolaComAssistente
  let ana: TestSessao
  let bia: TestSessao
  let caio: TestSessao
  let dani: TestSessao

  const sql = async <Registro extends Record<string, unknown>>(texto: string, valores: unknown[] = []): Promise<Registro[]> => (await bancada.pool.query(texto, valores)).rows as Registro[]
  /** Três objetivas (as questões 1 a 3) e as discursivas 4 e 5. */
  const conteudoDoTeste = (escola: EscolaComAssistente): ConteudoDeAtividade => conteudoDeAtividadeSchema.parse({ ...conteudoDeTeste(escola.materialId, `Mista sintética ${randomUUID()}`, [0, 1, 2]), discursivas: [PRIMEIRA, SEGUNDA] })
  const mista = (): ConteudoDeAtividade => conteudoDoTeste(a)
  const aplicarMista = async (): Promise<string> => aplicarAtividade(rotas, a.professora, await criarAtividade(bancada, a, { conteudo: mista() }), a.turma)
  /** A redação escrita à mão, pela rota, e aplicada: não tem objetiva e não tem entrega a aprovar. */
  async function aplicarRedacao(): Promise<string> {
    const escrita = await chamar(api.url, 'POST', '/v1/artefatos/a-mao', await a.professora.tokenNovo(), { chaveEnvio: randomUUID(), turmaId: a.turma, disciplinaId: a.quimica, titulo: 'Redação sintética', discursivas: [REDACAO] })
    expect(escrita.status).toBe(201)
    return aplicarAtividade(rotas, a.professora, escrita.corpo['id'] as string, a.turma)
  }
  const comecar = async (aluno: TestSessao, id: string): Promise<void> => expect((await rotas.comecar(aluno, id)).status).toBe(200)
  const escrever = async (aluno: TestSessao, id: string, numero: number, texto: string): Promise<void> => expect((await rotas.escrever(aluno, id, numero, texto, 1)).status).toBe(200)
  const correcoesDe = (id: string) =>
    sql<{ aluno_id: string; acertos: number; total: number; em_branco: number; por_habilidade: unknown; destaques: string[] }>('select aluno_id, acertos, total, em_branco, por_habilidade, destaques from correcao where atividade_aplicada_id = $1', [id])
  const destaquesDe = async (id: string, aluno: TestSessao): Promise<string[] | undefined> => (await correcoesDe(id)).find((linha) => linha.aluno_id === aluno.usuarioId)?.destaques
  const lerCorrecao = async (id: string) => correcaoDoLoteResponseSchema.parse((await rotas.correcao(a.professora, id)).corpo)
  const pendentesDe = async (id: string) => (await lerCorrecao(id)).discursivasPendentes
  /** A correção do professor sobre a resposta, gravada direto: a rota de corrigir é da 7.0. */
  const corrigir = (id: string, aluno: TestSessao, numero: number, { aprovada = false, niveis = [0] }: { aprovada?: boolean; niveis?: number[] | null } = {}) =>
    sql(
      `insert into correcao_discursiva (escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id, numero, versao, niveis, devolutiva, cega, corrigida_por, aprovada_em)
       values ($1, $2, $3, $4, $5, 1, $6, 'Devolutiva sintética', false, $7, case when $8 then now() end)`,
      [a.escolaId, a.anoLetivoId, id, aluno.usuarioId, numero, niveis, a.professora.usuarioId, aprovada],
    )
  const contexto = (escolaId: string, anoLetivoId: string, professora: TestSessao): RequestContext => ({ requisicaoId: randomUUID(), escolaId, usuarioId: professora.usuarioId, papel: 'professor', sessaoId: professora.sessaoId, anoLetivoId })
  const pendentesNoRepository = (ctx: RequestContext, id: string, numeros: readonly number[] = [4, 5]) => runInContext(ctx, () => new CorrecaoRepository(createDatabase(bancada.pool)).discursivasPendentes(id, numeros))

  beforeAll(async () => {
    api = await subirApi(medidor.medidor, { ambiente: { LIMITE_REQ_USUARIO_MIN: '2000', LIMITE_REQ_ESCOLA_MIN: '2000' } }, linhasDeLog, TEST_APP_OPTIONS)
    rotas = rotasDaAtividade(api)
    a = await montarEscolaComAssistente(api, bancada)
    ;[ana, bia, caio, dani] = (await alunosComSessao(bancada, a, a.turma, ['Aluna Sintética Ana', 'Aluna Sintética Bia', 'Aluno Sintético Caio', 'Aluna Sintética Dani'])) as [TestSessao, TestSessao, TestSessao, TestSessao]
  })

  afterAll(async () => {
    await api.app.close()
    await bancada.fechar()
  })

  describe('a redação à mão, sem objetiva (RF2)', () => {
    it('encerrada, a correção de quem escreveu tem `total = 0` e a habilidade vazia, e a prova não é destacada como em branco', async () => {
      const id = await aplicarRedacao()
      await comecar(ana, id)
      await escrever(ana, id, 1, 'Redação sintética escrita pela Ana.')
      await encerrarAtividade(rotas, a.professora, id)
      expect(await correcoesDe(id)).toEqual([{ aluno_id: ana.usuarioId, acertos: 0, total: 0, em_branco: 0, por_habilidade: [], destaques: [] }])
      // O lote de `total = 0` se lê pela rota da professora, com a pendente da redação (o item 1, sem objetiva antes dela).
      expect(await pendentesDe(id)).toEqual({ 1: 1 })
    })

    it('a mesma redação deixada em branco, sem linha ou só com espaço, tabulação e quebra de linha, é destacada como em branco; a escrita, do lado, não', async () => {
      const id = await aplicarRedacao()
      for (const aluno of [ana, bia, caio]) await comecar(aluno, id)
      await escrever(ana, id, 1, 'Redação sintética escrita pela Ana.')
      await escrever(bia, id, 1, SO_ESPACO)
      await encerrarAtividade(rotas, a.professora, id)
      expect(await destaquesDe(id, ana)).toEqual([])
      expect(await destaquesDe(id, bia)).toEqual(['em_branco'])
      expect(await destaquesDe(id, caio)).toEqual(['em_branco'])
      expect((await correcoesDe(id)).every((linha) => linha.total === 0 && linha.em_branco === 0)).toBe(true)
    })
  })

  describe('a prova inteira em branco (RF14, D33)', () => {
    it('objetivas em branco com uma discursiva escrita não são prova em branco; com as discursivas vazias, são; objetiva respondida com a discursiva vazia não é', async () => {
      // A Dani escreveu em outra aplicação da mesma turma: o texto de lá não faz da prova daqui uma prova escrita.
      const outra = await aplicarMista()
      await comecar(dani, outra)
      await escrever(dani, outra, 4, 'Texto sintético da Dani, em outra atividade.')
      const id = await aplicarMista()
      await responderProva(rotas, ana, id, [null, null, null], false)
      await responderProva(rotas, bia, id, [null, null, null], false)
      await responderProva(rotas, caio, id, [0, 1, 2], false)
      await responderProva(rotas, dani, id, [null, null, null], false)
      await escrever(ana, id, 4, 'Texto sintético da discursiva 4.')
      await escrever(bia, id, 4, SO_ESPACO)
      await escrever(bia, id, 5, '\t')
      await encerrarAtividade(rotas, a.professora, id)
      // A Ana escreveu na 4 e não tocou na 5; a Bia só deixou espaço; a Dani nem abriu uma linha; o Caio respondeu as objetivas.
      expect(await destaquesDe(id, ana)).toEqual([])
      expect(await destaquesDe(id, bia)).toEqual(['em_branco'])
      expect(await destaquesDe(id, dani)).toEqual(['em_branco'])
      expect(await destaquesDe(id, caio)).toEqual([])
      expect((await correcoesDe(id)).find((linha) => linha.aluno_id === ana.usuarioId)).toMatchObject({ acertos: 0, total: 3, em_branco: 3 })
    })

    it('a atividade só objetiva em branco segue destacada, sem ler o texto de ninguém', async () => {
      const id = await aplicarAtividade(rotas, a.professora, await criarAtividade(bancada, a), a.turma)
      await responderProva(rotas, ana, id, [null, null, null, null, null], false)
      await encerrarAtividade(rotas, a.professora, id)
      expect(await destaquesDe(id, ana)).toEqual(['em_branco'])
    })
  })

  describe('as pendentes por questão (RF11)', () => {
    /**
     * 32 alunos na turma, 30 com a prova aberta. Na discursiva 4, 25 escreveram, três deixaram só espaço e dois não têm linha; na 5, 20 escreveram, seis deixaram só espaço e quatro não têm linha. Os dois que
     * nunca abriram a prova não têm tentativa, e por isso nem linha de texto.
     */
    async function aplicadaCom30(): Promise<{ id: string; alunos: TestSessao[] }> {
      const turma = await alunosComSessao(bancada, a, a.turma, Array.from({ length: 28 }, (_, i) => `Aluno sintético ${String(i + 1).padStart(2, '0')}`))
      const alunos = [ana, bia, ...turma]
      // O texto da Ana numa **outra** aplicação da mesma escola e do mesmo ano não entra nas pendentes desta.
      const outra = await aplicarMista()
      await comecar(ana, outra)
      await escrever(ana, outra, 4, 'Texto sintético da Ana, em outra atividade.')
      const id = await aplicarMista()
      const abriram = alunos.map((aluno) => aluno.usuarioId)
      await sql('insert into tentativa_atividade (escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id, enviada_em) select $1, $2, $3, aluno, now() from unnest($4::uuid[]) as aluno', [a.escolaId, a.anoLetivoId, id, abriram])
      const texto = (numero: number, escreveram: number, soEspaco: number): { aluno: string; texto: string }[] =>
        abriram.slice(0, escreveram + soEspaco).map((aluno, indice) => ({ aluno, texto: indice < escreveram ? `Texto sintético ${String(numero)}-${String(indice)}` : [' ', '\n\t ', ' \n '][indice % 3] ?? ' ' }))
      for (const [numero, escreveram, soEspaco] of [[4, 25, 3], [5, 20, 6]] as const) {
        const linhas = texto(numero, escreveram, soEspaco)
        await sql('insert into resposta_discursiva (escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id, numero, texto) select $1, $2, $3, aluno, $4, texto from unnest($5::uuid[], $6::text[]) as t(aluno, texto)', [a.escolaId, a.anoLetivoId, id, numero, linhas.map((linha) => linha.aluno), linhas.map((linha) => linha.texto)])
      }
      await encerrarAtividade(rotas, a.professora, id)
      return { id, alunos }
    }

    it('com 30 alunos e 5 em branco na discursiva 4, a 4 tem 25 pendentes e a 5, 20: a em branco e quem não tem linha não contam, e todas as discursivas aparecem', async () => {
      const { id } = await aplicadaCom30()
      expect(await pendentesDe(id)).toEqual({ 4: 25, 5: 20 })
    })

    it('o aluno que abriu a prova e não tocou na 5 fica fora da contagem, e a atividade só objetiva não traz o campo', async () => {
      const id = await aplicarMista()
      await responderProva(rotas, ana, id, [0, 1, 2], false)
      await responderProva(rotas, bia, id, [0, 1, 2], false)
      await escrever(ana, id, 4, 'Texto sintético da Ana na 4.')
      await escrever(bia, id, 4, 'Texto sintético da Bia na 4.')
      await escrever(bia, id, 5, 'Texto sintético da Bia na 5.')
      await encerrarAtividade(rotas, a.professora, id)
      expect(await pendentesDe(id)).toEqual({ 4: 2, 5: 1 })
      const objetiva = await aplicarAtividade(rotas, a.professora, await criarAtividade(bancada, a), a.turma)
      await responderProva(rotas, ana, objetiva, [0, 1, 2, 3, 0])
      await encerrarAtividade(rotas, a.professora, objetiva)
      expect(await pendentesDe(objetiva)).toBeUndefined()
    })

    it('uma correção pendente e uma aprovada baixam a contagem da questão e só dela; a correção da resposta em branco não mexe nela', async () => {
      const { id, alunos } = await aplicadaCom30()
      const [primeiro, segundo, terceiro] = alunos as [TestSessao, TestSessao, TestSessao]
      expect(await pendentesDe(id)).toEqual({ 4: 25, 5: 20 })
      // A correção do mesmo aluno na mesma questão de **outra** aplicação não responde a esta.
      const outra = await aplicarMista()
      await sql('insert into tentativa_atividade (escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id, enviada_em) values ($1, $2, $3, $4, now())', [a.escolaId, a.anoLetivoId, outra, primeiro.usuarioId])
      await corrigir(outra, primeiro, 4)
      expect(await pendentesDe(id)).toEqual({ 4: 25, 5: 20 })
      await corrigir(id, primeiro, 4)
      expect(await pendentesDe(id)).toEqual({ 4: 24, 5: 20 })
      await corrigir(id, segundo, 4, { aprovada: true })
      expect(await pendentesDe(id)).toEqual({ 4: 23, 5: 20 })
      // O primeiro tem a 4 corrigida e a 5 escrita: a 5 segue pendente dele. A resposta em branco (sem linha na 4) corrigida só com devolutiva não é pendente nem deixa de ser.
      const semLinhaNa4 = alunos[29] as TestSessao
      await corrigir(id, semLinhaNa4, 4, { niveis: null })
      expect(await pendentesDe(id)).toEqual({ 4: 23, 5: 20 })
      await corrigir(id, terceiro, 5)
      expect(await pendentesDe(id)).toEqual({ 4: 23, 5: 19 })
    })

    it('o aluno transferido depois de escrever segue nas pendências da turma de origem', async () => {
      const [transferido] = (await alunosComSessao(bancada, a, a.turma, ['Aluno Sintético Transferido'])) as [TestSessao]
      const id = await aplicarMista()
      await comecar(transferido, id)
      await comecar(dani, id)
      await escrever(transferido, id, 4, 'Texto sintético antes da transferência.')
      await escrever(dani, id, 4, 'Texto sintético de quem ficou.')
      await sql(`update vinculo set estado = 'encerrado', motivo_encerramento = 'desligamento', encerrado_em = now() where escola_id = $1 and usuario_id = $2 and turma_id = $3`, [a.escolaId, transferido.usuarioId, a.turma])
      await sql(`insert into vinculo (escola_id, ano_letivo_id, usuario_id, turma_id, papel, estado, criado_por, decidido_em) values ($1, $2, $3, $4, 'aluno', 'confirmado', $5, now())`, [a.escolaId, a.anoLetivoId, transferido.usuarioId, a.outraTurma, a.coordenacao.usuarioId])
      await encerrarAtividade(rotas, a.professora, id)
      expect(await pendentesDe(id)).toEqual({ 4: 2, 5: 0 })
    })

    it('o texto que chegou antes do encerramento entra nas pendências, e o que chega depois é recusado e não entra', async () => {
      const id = await aplicarMista()
      await comecar(ana, id)
      await comecar(bia, id)
      await escrever(ana, id, 4, 'Texto sintético que chegou antes.')
      await encerrarAtividade(rotas, a.professora, id)
      expect(erro(await rotas.escrever(bia, id, 4, 'Texto sintético que chegou depois.', 1))).toEqual({ status: 409, codigo: ErrorCode.ATIVIDADE_ENCERRADA })
      expect(await pendentesDe(id)).toEqual({ 4: 1, 5: 0 })
    })

    it('com a função de correção suspensa, a atividade encerra sem lote e as pendentes continuam contadas; retomada a função, o lote nasce com a mesma contagem', async () => {
      const id = await aplicarMista()
      await comecar(ana, id)
      await escrever(ana, id, 4, 'Texto sintético escrito com a função suspensa.')
      await sql('insert into suspensao_de_funcao (escola_id, funcao, suspensa_por) values ($1, $2, $3)', [a.escolaId, 'correcao_de_objetiva', a.coordenacao.usuarioId])
      try {
        expect(await encerrarAtividade(rotas, a.professora, id)).toBeNull()
        expect(await correcoesDe(id)).toEqual([])
        // Sem lote não há `GET :id/correcao`; a contagem é a do repository, que as telas da 14.0 leem.
        expect(erro(await rotas.correcao(a.professora, id))).toEqual(NAO_ENCONTRADO)
        expect(await pendentesNoRepository(contexto(a.escolaId, a.anoLetivoId, a.professora), id)).toEqual({ 4: 1, 5: 0 })
      } finally {
        await sql('update suspensao_de_funcao set retomada_em = greatest(now(), suspensa_em), retomada_por = $2 where escola_id = $1 and retomada_em is null', [a.escolaId, a.coordenacao.usuarioId])
      }
      expect(await encerrarAtividade(rotas, a.professora, id)).not.toBeNull()
      expect(await pendentesDe(id)).toEqual({ 4: 1, 5: 0 })
    })
  })

  describe('o que fica no log (regra 20, item 9)', () => {
    it('depois de escrever, encerrar e ler a correção, nenhuma linha de log tem o texto de um aluno nem o nome de aluno ou da professora', async () => {
      const id = await aplicarMista()
      await comecar(ana, id)
      await comecar(bia, id)
      await escrever(ana, id, 4, 'Texto sintético da Ana que não pode ir ao log.')
      await encerrarAtividade(rotas, a.professora, id)
      expect(erro(await rotas.escrever(bia, id, 4, 'Texto sintético da Bia, recusado, que não pode ir ao log.', 1))).toEqual({ status: 409, codigo: ErrorCode.ATIVIDADE_ENCERRADA })
      expect(await pendentesDe(id)).toEqual({ 4: 1, 5: 0 })
      // Sem linha capturada a asserção de ausência passaria com qualquer log: a API escreveu o que as chamadas acima mandaram.
      expect(linhasDeLog.length).toBeGreaterThan(0)
      const log = linhasDeLog.join('\n')
      for (const proibido of ['Texto sintético', 'Aluna Sintética Ana', 'Aluna Sintética Bia', NOME_DA_PROFESSORA_DE_TESTE]) expect(log).not.toContain(proibido)
    })
  })

  describe('o isolamento das pendentes', () => {
    it('a professora de outra escola e a de outra turma recebem o 404 do inexistente em `GET :id/correcao`, e o mesmo corpo', async () => {
      const b = await montarEscolaComAssistente(api, bancada)
      const id = await aplicarMista()
      await responderProva(rotas, ana, id, [0, 1, 2], false)
      await escrever(ana, id, 4, 'Texto sintético da Ana.')
      await encerrarAtividade(rotas, a.professora, id)
      expect((await rotas.correcao(a.professora, id)).status).toBe(200)
      const inexistente = await rotas.correcao(b.professora, randomUUID())
      for (const intrusa of [b.professora, a.deFisica, a.colega]) {
        const resposta = await rotas.correcao(intrusa, id)
        expect(erro(resposta)).toEqual(NAO_ENCONTRADO)
        expect(semRequisicao(resposta)).toEqual(semRequisicao(inexistente))
      }
    })

    it('a consulta no contexto da escola A com a aplicação da B, ou com a do ano anterior, não acha nada; a da própria escola e do próprio ano acha', async () => {
      const b = await montarEscolaComAssistente(api, bancada)
      const [ele] = await alunosComSessao(bancada, b, b.turma, ['Aluno Sintético da B'])
      const daB = await aplicarAtividade(rotas, b.professora, await criarAtividade(bancada, b, { conteudo: conteudoDoTeste(b) }), b.turma)
      await rotas.comecar(ele as TestSessao, daB)
      expect((await rotas.escrever(ele as TestSessao, daB, 4, 'Texto sintético da B.', 1)).status).toBe(200)
      // Uma aplicação do ano anterior da A, com o texto da Ana, gravada direto: nenhuma rota escreve em ano encerrado.
      const anterior = await montarAnoAnterior(bancada, a)
      await sql(`insert into vinculo (escola_id, ano_letivo_id, usuario_id, turma_id, papel, estado, criado_por, decidido_em) values ($1, $2, $3, $4, 'aluno', 'confirmado', $5, now())`, [a.escolaId, anterior.anoLetivoId, ana.usuarioId, anterior.turmaId, a.coordenacao.usuarioId])
      const artefatoAnterior = await criarAtividade(bancada, a, { conteudo: mista(), anoLetivoId: anterior.anoLetivoId, turmaId: anterior.turmaId })
      const [aplicacao] = await sql<{ id: string }>('insert into atividade_aplicada (escola_id, ano_letivo_id, turma_id, artefato_id, avaliativa, aplicada_por) values ($1, $2, $3, $4, false, $5) returning id', [a.escolaId, anterior.anoLetivoId, anterior.turmaId, artefatoAnterior, a.professora.usuarioId])
      const doAnoAnterior = aplicacao?.id ?? ''
      await sql('insert into tentativa_atividade (escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id) values ($1, $2, $3, $4)', [a.escolaId, anterior.anoLetivoId, doAnoAnterior, ana.usuarioId])
      await sql('insert into resposta_discursiva (escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id, numero, texto) values ($1, $2, $3, $4, 4, $5)', [a.escolaId, anterior.anoLetivoId, doAnoAnterior, ana.usuarioId, 'Texto sintético do ano anterior'])
      const daA = await aplicarMista()
      await comecar(ana, daA)
      await escrever(ana, daA, 4, 'Texto sintético da A.')

      // Só a escola separa: o ano do contexto é o da B, e o texto da B é dele.
      expect(await pendentesNoRepository(contexto(a.escolaId, b.anoLetivoId, a.professora), daB)).toEqual({ 4: 0, 5: 0 })
      // Só o ano separa: a aplicação do ano anterior, no contexto da própria escola e do ano em curso.
      expect(await pendentesNoRepository(contexto(a.escolaId, a.anoLetivoId, a.professora), doAnoAnterior)).toEqual({ 4: 0, 5: 0 })
      // A leitura de quem escreveu, que decide a prova em branco, tem o mesmo escopo.
      const quemEscreveu = (ctx: RequestContext, id: string) => runInContext(ctx, async () => [...(await new EncerramentoDaProvaRepository(createDatabase(bancada.pool)).alunosComDiscursivaEscrita(id))])
      expect(await quemEscreveu(contexto(a.escolaId, b.anoLetivoId, a.professora), daB)).toEqual([])
      expect(await quemEscreveu(contexto(a.escolaId, a.anoLetivoId, a.professora), doAnoAnterior)).toEqual([])
      expect(await quemEscreveu(contexto(b.escolaId, b.anoLetivoId, b.professora), daB)).toEqual([(ele as TestSessao).usuarioId])
      expect(await quemEscreveu(contexto(a.escolaId, anterior.anoLetivoId, a.professora), doAnoAnterior)).toEqual([ana.usuarioId])
      // Os controles: o mesmo contexto acha o que é dele, e o contexto da B acha o da B, e o do ano anterior acha o do ano anterior.
      expect(await pendentesNoRepository(contexto(a.escolaId, a.anoLetivoId, a.professora), daA)).toEqual({ 4: 1, 5: 0 })
      expect(await pendentesNoRepository(contexto(b.escolaId, b.anoLetivoId, b.professora), daB)).toEqual({ 4: 1, 5: 0 })
      expect(await pendentesNoRepository(contexto(a.escolaId, anterior.anoLetivoId, a.professora), doAnoAnterior)).toEqual({ 4: 1, 5: 0 })
    })
  })

  describe('o `EXPLAIN` da consulta das pendentes (regra 80, item 8)', () => {
    it('lê as duas tabelas pelo índice que começa na escola, com a escola nova fora da estatística', async () => {
      const id = await aplicarMista()
      const cliente = await bancada.pool.connect()
      try {
        await cliente.query('begin')
        // O volume das outras escolas, sem montar as FKs: só dentro desta transação, que termina em `rollback`.
        await cliente.query('set local session_replication_role = replica')
        const volume = await cliente.query(
          `insert into resposta_discursiva (escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id, numero, texto)
           select e.escola, e.ano, e.aplicacao, gen_random_uuid(), 4 + n % 2, 'Texto sintético de volume' from (select gen_random_uuid() as escola, gen_random_uuid() as ano, gen_random_uuid() as aplicacao from generate_series(1, 40)) e, generate_series(1, 500) as n`,
        )
        const corrigidas = await cliente.query(
          `insert into correcao_discursiva (escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id, numero, versao, cega, corrigida_por)
           select e.escola, e.ano, e.aplicacao, gen_random_uuid(), 4 + n % 2, 1, false, gen_random_uuid() from (select gen_random_uuid() as escola, gen_random_uuid() as ano, gen_random_uuid() as aplicacao from generate_series(1, 40)) e, generate_series(1, 500) as n`,
        )
        expect([volume.rowCount, corrigidas.rowCount]).toEqual([20_000, 20_000])
        for (const tabela of ['resposta_discursiva', 'correcao_discursiva']) await cliente.query(`analyze ${tabela}`)
        // A escola da A entra depois do `analyze`: para o planejador, ela não tem linha.
        await cliente.query(
          `insert into resposta_discursiva (escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id, numero, texto) select $1, $2, $3, gen_random_uuid(), 4, 'Texto sintético da A' from generate_series(1, 30)`,
          [a.escolaId, a.anoLetivoId, id],
        )
        await cliente.query('set local enable_seqscan = off')
        await cliente.query('set local enable_bitmapscan = off')
        const { sql: texto, params } = runInContext(contexto(a.escolaId, a.anoLetivoId, a.professora), () => new CorrecaoRepository(createDatabase(bancada.pool)).consultaDasPendentes(id)).toSQL()
        const { rows } = await cliente.query<{ 'QUERY PLAN': Array<{ Plan: Record<string, unknown> }> }>(`explain (format json) ${texto}`, params as unknown[])
        const nos: Array<Record<string, unknown>> = []
        const andar = (no: Record<string, unknown> | undefined): void => {
          if (no === undefined) return
          nos.push(no)
          for (const filho of (no['Plans'] as Array<Record<string, unknown>> | undefined) ?? []) andar(filho)
        }
        andar(rows[0]?.['QUERY PLAN'][0]?.Plan)
        const resumo = nos.map((no) => `${String(no['Node Type'])} ${String(no['Relation Name'] ?? '-')} ${String(no['Index Name'] ?? '-')} ${String(no['Index Cond'] ?? '')}`).join(' > ')
        // Qual índice o planejador escolhe muda com o que o banco já tem (com a escola fora da estatística, os dois parecem iguais): a regra é que todo nó das duas tabelas entre por índice e que a condição dele cite a escola.
        for (const tabela of ['resposta_discursiva', 'correcao_discursiva']) {
          const daTabela = nos.filter((no) => no['Relation Name'] === tabela)
          expect(daTabela.length, resumo).toBeGreaterThan(0)
          for (const no of daTabela) {
            expect(no['Node Type'], resumo).toMatch(/Index/)
            expect(String(no['Index Cond']), resumo).toContain('escola_id')
          }
        }
      } finally {
        await cliente.query('rollback')
        cliente.release()
      }
    })
  })

  describe('voltar o código depois da F6c', () => {
    const runbook = (): string => readFileSync(fileURLToPath(new URL('../../../../../docs/runbook.md', import.meta.url)), 'utf8')
    /** O bloco de SQL do runbook que abre com o marcador: o que a pessoa de plantão copia é o que está provado, e o marcador existe **uma vez só**. */
    const blocoDoRunbook = (marcador: string): string => {
      const achados = [...runbook().matchAll(new RegExp('```sql\\n-- ' + marcador.replaceAll('.', '\\.') + '[^\\n]*\\n([\\s\\S]*?)```', 'gu'))]
      if (achados.length !== 1) throw new Error(`o runbook deveria ter o bloco "${marcador}" uma vez, e tem ${String(achados.length)}`)
      return achados[0]?.[1] ?? ''
    }
    const contar = async (consulta: string, valores: unknown[] = []): Promise<number> => Number((await sql<{ count: string }>(consulta, valores))[0]?.count)

    it('o runbook não repete título de seção nem o bloco da volta', () => {
      const titulos = runbook().split('\n').filter((linha) => linha.startsWith('## '))
      expect(titulos.filter((titulo, indice) => titulos.indexOf(titulo) !== indice)).toEqual([])
      expect(runbook().split('-- volta-da-f6c')).toHaveLength(2)
      expect(runbook().split('-- confere-a-volta-da-f6c')).toHaveLength(2)
    })

    it('o bloco apaga as atividades com discursiva (a mista aprovada, a redação, a versão adaptada e o artefato que aponta para ela) e os lotes de `total = 0`, e a atividade só objetiva, com o lote aprovado dela, fica', async () => {
      const c = await montarEscolaComAssistente(api, bancada)
      const [ele] = (await alunosComSessao(bancada, c, c.turma, ['Aluno Sintético da C'])) as [TestSessao]
      const doBloco = async (tabela: string): Promise<number> => contar(`select count(*) from ${tabela} where escola_id = $1`, [c.escolaId])
      // A mista, com o texto do aluno, a correção do professor aprovada pelo lote (a validação e a versão aprovada que aponta para ela).
      const artefatoDaMista = await criarAtividade(bancada, c, { conteudo: conteudoDoTeste(c) })
      const daMista = await aplicarAtividade(rotas, c.professora, artefatoDaMista, c.turma)
      await responderProva(rotas, ele, daMista, [0, 1, 2], false)
      expect((await rotas.escrever(ele, daMista, 4, 'Texto sintético da mista.', 1)).status).toBe(200)
      await encerrarAtividade(rotas, c.professora, daMista)
      await sql(
        `insert into correcao_discursiva (escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id, numero, versao, niveis, devolutiva, cega, corrigida_por) values ($1, $2, $3, $4, 4, 1, '{1}', 'Devolutiva sintética', false, $5)`,
        [c.escolaId, c.anoLetivoId, daMista, ele.usuarioId, c.professora.usuarioId],
      )
      await aprovarOLote(rotas, c.professora, daMista)
      await sql('update correcao_discursiva set aprovada_em = now(), validacao_id = (select id from validacao_do_lote where atividade_aplicada_id = $1) where atividade_aplicada_id = $1', [daMista])
      // A redação à mão, encerrada: o lote de `total = 0`.
      const escrita = await chamar(api.url, 'POST', '/v1/artefatos/a-mao', await c.professora.tokenNovo(), { chaveEnvio: randomUUID(), turmaId: c.turma, disciplinaId: c.quimica, titulo: 'Redação sintética da C', discursivas: [REDACAO] })
      expect(escrita.status).toBe(201)
      const daRedacao = await aplicarAtividade(rotas, c.professora, escrita.corpo['id'] as string, c.turma)
      await comecar(ele, daRedacao)
      expect((await rotas.escrever(ele, daRedacao, 1, 'Redação sintética.', 1)).status).toBe(200)
      await encerrarAtividade(rotas, c.professora, daRedacao)
      // A versão adaptada da mista, com a entrega pendente.
      const adaptada = { ...conteudoDoTeste(c), adaptacao: { tipos: ['fonte_ampliada'] } }
      const [versao] = await sql<{ id: string }>(
        `insert into artefato (escola_id, ano_letivo_id, turma_id, disciplina_id, tipo, titulo, conteudo, origem_id, criado_por) values ($1, $2, $3, $4, 'atividade_objetiva', $5, $6, $7, $8) returning id`,
        [c.escolaId, c.anoLetivoId, c.turma, c.quimica, adaptada.titulo, JSON.stringify(adaptada), artefatoDaMista, c.professora.usuarioId],
      )
      await sql(`insert into entrega (escola_id, ano_letivo_id, turma_id, funcao, tipo, artefato_id, estado) values ($1, $2, $3, 'adaptacao', 'versao_adaptada', $4, 'pendente')`, [c.escolaId, c.anoLetivoId, c.turma, versao?.id])
      // Um artefato sem discursivas cuja origem é a mista (a FK `artefato_origem_*` é `no action`): sem sair junto, o bloco falharia no `delete` da origem.
      const filho = { ...conteudoDeTeste(c.materialId, 'Filho sintético da mista'), adaptacao: { tipos: ['fonte_ampliada'] } }
      await sql(`insert into artefato (escola_id, ano_letivo_id, turma_id, disciplina_id, tipo, titulo, conteudo, origem_id, criado_por) values ($1, $2, $3, $4, 'atividade_objetiva', $5, $6, $7, $8)`, [c.escolaId, c.anoLetivoId, c.turma, c.quimica, filho.titulo, JSON.stringify(filho), artefatoDaMista, c.professora.usuarioId])
      // A só objetiva, com o lote aprovado: não é tocada.
      const artefatoObjetivo = await criarAtividade(bancada, c)
      const daObjetiva = await aplicarAtividade(rotas, c.professora, artefatoObjetivo, c.turma)
      await responderProva(rotas, ele, daObjetiva, [0, 1, 2, 3, 0])
      await encerrarAtividade(rotas, c.professora, daObjetiva)
      await aprovarOLote(rotas, c.professora, daObjetiva)

      const antes = { artefato: await doBloco('artefato'), aplicada: await doBloco('atividade_aplicada'), entrega: await doBloco('entrega'), validacao: await doBloco('validacao_do_lote') }
      expect(antes).toEqual({ artefato: 5, aplicada: 3, entrega: 4, validacao: 2 })
      const conferencia = (): Promise<number> => contar(blocoDoRunbook('confere-a-volta-da-f6c'))
      expect(await conferencia()).toBeGreaterThan(0)

      await sql(blocoDoRunbook('volta-da-f6c'))

      expect(await conferencia()).toBe(0)
      expect({ artefato: await doBloco('artefato'), aplicada: await doBloco('atividade_aplicada'), entrega: await doBloco('entrega'), validacao: await doBloco('validacao_do_lote') }).toEqual({ artefato: 1, aplicada: 1, entrega: 1, validacao: 1 })
      expect(await doBloco('resposta_discursiva')).toBe(0)
      expect(await doBloco('correcao_discursiva')).toBe(0)
      // O que sobrou é a atividade só objetiva, inteira: o lote aprovado e a correção do aluno.
      expect((await sql<{ id: string }>('select id from artefato where escola_id = $1', [c.escolaId])).map((linha) => linha.id)).toEqual([artefatoObjetivo])
      expect(await sql('select estado from entrega where escola_id = $1', [c.escolaId])).toEqual([{ estado: 'aprovada' }])
      expect(await doBloco('correcao')).toBe(1)
    })
  })
})
