import { CorrecaoDeObjetivaRepository, runInContext, type RequestContext } from '@educa/core'
import { correcaoDoLoteResponseSchema, loteAprovadoResponseSchema, type CorrecaoDoLoteResponse } from '@educa/shared'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { MedidorDeTeste } from '../../../../../tools/testes/metricas.ts'
import { aprovarOLote, alunosComSessao, conteudoDeTeste, criarAtividade, rotasDaAtividade, type RotasDaAtividade } from '../../../test/atividade.fixture.js'
import { montarEscolaComAssistente, vincularProfessor, type EscolaComAssistente } from '../../../test/escola-assistente.fixture.js'
import { SessaoFixtures, type TestSessao } from '../../../test/sessao.fixture.js'
import { subirApi, type RespostaHttp, type TestApi } from '../../../test/test-api.js'
import { TEST_APP_OPTIONS } from '../../../test/test-config.js'
import { esperarNaTrava, WriteBlockTrigger } from '../../../test/write-block-trigger.js'

/**
 * Encerrar a prova no papel (prova-no-papel, 7.0; RF15, RF16; Tech Spec §4, §5 passo 6, §7b e §7c): `POST /encerrar` encerra com a marca do gatilho da 0070, corrige **só quem tem tentativa** pela numeração original (a das respostas, que a leitura e o
 * lançamento já levaram do caderno do aluno), conta a anulada como respondida e errada, e gera o lote da prova online, com a origem de cada aluno (`GET /correcao`) e as três contagens no registro da validação. As corridas com a leitura, o lançamento, o desfazer
 * e a reimpressão, a função suspensa e o isolamento do encerrar fecham o arquivo.
 *
 * A prova de cada caso é de **uma versão só, com a ordem posta à mão** (a posição 1 é a questão 2, e cada questão tem as alternativas numa ordem que não é a original nem a de outra), como a da leitura e a do lançamento: a conta da posição e a da letra
 * aparecem erradas, cada uma, numa linha corrigida, e o resultado esperado está escrito por extenso. Os casos de 20 questões usam a ordem original (versão única, sem embaralhar).
 */
describe('encerrar a prova no papel: a correção pela numeração original e a origem de cada resposta', () => {
  const bancada = new SessaoFixtures()
  const medidor = new MedidorDeTeste()
  const linhasDeLog: string[] = []
  let api: TestApi
  let rotas: RotasDaAtividade
  let a: EscolaComAssistente
  let b: EscolaComAssistente
  let ana: TestSessao
  let bia: TestSessao
  let davi: TestSessao
  let eva: TestSessao
  let fabio: TestSessao
  let segundoProfessor: TestSessao
  const MIN = 60_000
  /** O começo do `select` do `lock` da aplicação (o `pg_stat_activity` não mostra o fim dele, onde está o `for update`). */
  const LOCK_DA_APLICACAO = '%select "atividade_aplicada"."id", "atividade_aplicada"."turma_id", "atividade_aplicada"."estado"%'

  /** A posição `p` é a questão `questoes[p - 1]`; a letra `j` da questão `q` é a alternativa original `alternativas[q - 1][j]`. */
  const ORDEM = {
    questoes: [2, 3, 4, 5, 1],
    alternativas: [
      [1, 2, 3, 0],
      [2, 3, 0, 1],
      [3, 0, 1, 2],
      [3, 2, 1, 0],
      [0, 2, 1, 3],
    ],
  }
  /** A segunda versão: outra ordem de questões e outra de letras em cada uma. */
  const ORDEM_DA_VERSAO_2 = {
    questoes: [5, 4, 3, 2, 1],
    alternativas: [
      [3, 2, 1, 0],
      [0, 3, 2, 1],
      [1, 0, 3, 2],
      [2, 1, 0, 3],
      [3, 0, 2, 1],
    ],
  }
  type MarcaLancada = { posicao: number; marca: string }
  const marcas = (...letras: string[]): MarcaLancada[] => letras.map((marca, indice) => ({ posicao: indice + 1, marca }))
  const comConferida = (lista: readonly MarcaLancada[], conferidas: readonly number[] = []) => lista.map((marca) => ({ ...marca, conferida: conferidas.includes(marca.posicao) }))
  /** A, B, C, D, A nas posições 1 a 5 da versão 1: viram as alternativas originais 1, 2, 0, 1, 3 nas questões 1 a 5 (a conta está em `lancamento.int.test.ts`). Todas erradas contra o gabarito `[0, 1, 2, 3, 0]`. */
  const MARCAS = marcas('A', 'B', 'C', 'D', 'A')
  /**
   * A mesma resposta lógica nas duas versões, escrita à mão: q1 → 0 (certa), q2 → 1 (certa), q3 → 3 (errada), q4 → 3 (certa), q5 → 2 (errada), contra o gabarito `[0, 1, 2, 3, 0]`: 3 acertos.
   * Na versão 1 (posição → questão: 1→2, 2→3, 3→4, 4→5, 5→1): p1 é a q2, alternativa 1, que está na posição 3 de `[2,3,0,1]` (D); p2 é a q3, alternativa 3, posição 0 de `[3,0,1,2]` (A); p3 é a q4, alternativa 3, posição 0 de `[3,2,1,0]` (A);
   * p4 é a q5, alternativa 2, posição 1 de `[0,2,1,3]` (B); p5 é a q1, alternativa 0, posição 3 de `[1,2,3,0]` (D).
   */
  const LOGICA_NA_VERSAO_1 = marcas('D', 'A', 'A', 'B', 'D')
  /**
   * Na versão 2 (posição → questão: 1→5, 2→4, 3→3, 4→2, 5→1): p1 é a q5, alternativa 2, posição 2 de `[3,0,2,1]` (C); p2 é a q4, alternativa 3, posição 3 de `[2,1,0,3]` (D); p3 é a q3, alternativa 3, posição 2 de `[1,0,3,2]` (C);
   * p4 é a q2, alternativa 1, posição 3 de `[0,3,2,1]` (D); p5 é a q1, alternativa 0, posição 3 de `[3,2,1,0]` (D).
   */
  const LOGICA_NA_VERSAO_2 = marcas('C', 'D', 'C', 'D', 'D')
  const RESPOSTAS_DA_LOGICA = [
    { questao: 1, alternativa: 0, anulada: false },
    { questao: 2, alternativa: 1, anulada: false },
    { questao: 3, alternativa: 3, anulada: false },
    { questao: 4, alternativa: 3, anulada: false },
    { questao: 5, alternativa: 2, anulada: false },
  ]
  const CORRECAO_DA_LOGICA = {
    acertos: 3,
    total: 5,
    em_branco: 0,
    por_habilidade: [
      { codigo: 'EM13CNT102', acertos: 2, total: 3 },
      { codigo: 'EM13CNT103', acertos: 1, total: 2 },
    ],
  }
  /** Uma prova de 20 questões: a questão `n` tem o gabarito `(n - 1) % 4`. */
  const GABARITO_DE_20 = Array.from({ length: 20 }, (_, indice) => indice % 4)
  const LETRAS = ['A', 'B', 'C', 'D']
  const NAO_E_DESTA_PROVA = { status: 404, codigo: 'FOLHA_NAO_E_DESTA_PROVA' }
  const NAO_ENCONTRADO = { status: 404, codigo: 'NAO_ENCONTRADO' }

  const sql = async <Registro extends Record<string, unknown>>(texto: string, valores: unknown[] = []): Promise<Registro[]> => (await bancada.pool.query(texto, valores)).rows as Registro[]
  const contextoDe = (escolaId: string, anoLetivoId: string): RequestContext => ({ requisicaoId: randomUUID(), escolaId, usuarioId: a.professora.usuarioId, papel: 'professor', sessaoId: a.professora.sessaoId, anoLetivoId })
  const erro = (resposta: RespostaHttp) => ({ status: resposta.status, codigo: resposta.corpo.erro?.codigo })

  interface OpcoesDaProva {
    readonly escola?: EscolaComAssistente
    readonly versoes?: 1 | 2
    /** As questões da prova; sem isto, as 5 do gabarito de teste. Com mais de 5, a ordem fica a original (versão única, sem embaralhar), e `ORDEM` não se põe. */
    readonly gabarito?: readonly number[]
  }

  /** Aplica no papel e põe a `ORDEM` da versão por SQL (as das 5 questões). Um artefato novo a cada vez: a mesma atividade aberta duas vezes na turma é `CONFLITO`. */
  async function aplicar({ escola = a, versoes = 1, gabarito }: OpcoesDaProva = {}): Promise<string> {
    const abre = new Date(Date.now() + 24 * 60 * MIN)
    const resposta = await rotas.aplicar(escola.professora, {
      artefatoId: await criarAtividade(bancada, escola, { turmaId: escola.turma, ...(gabarito === undefined ? {} : { conteudo: conteudoDeTeste(escola.materialId, `Prova de ${String(gabarito.length)} questões`, gabarito) }) }),
      turmaId: escola.turma,
      avaliativa: true,
      modo: 'papel_foto',
      versoes,
      janela: { abreEm: abre.toISOString(), fechaEm: new Date(abre.getTime() + 90 * MIN).toISOString() },
      embaralhar: { questoes: versoes > 1, alternativas: false },
    })
    if (resposta.status !== 201) throw new Error(`prova no papel não aplicada: ${String(resposta.status)} ${resposta.corpo.erro?.codigo ?? ''}`)
    const id = resposta.corpo['id'] as string
    if (gabarito === undefined) {
      await sql('update versao_da_prova set ordem = $2 where atividade_aplicada_id = $1 and numero = 1', [id, JSON.stringify(ORDEM)])
      if (versoes === 2) await sql('update versao_da_prova set ordem = $2 where atividade_aplicada_id = $1 and numero = 2', [id, JSON.stringify(ORDEM_DA_VERSAO_2)])
    }
    return id
  }

  const codigoDe = async (id: string, alunoId: string): Promise<string> => {
    const [folha] = await sql<{ codigo: string }>('select codigo from folha_resposta where atividade_aplicada_id = $1 and aluno_id = $2 and substituida_em is null', [id, alunoId])
    if (folha === undefined) throw new Error('aluno sem folha ativa')
    return folha.codigo
  }
  const ler = (sessao: TestSessao, id: string, codigo: string, corpo: unknown) => rotas.pedir(sessao, 'PUT', `/v1/atividades-aplicadas/${id}/papel/leituras/${codigo}`, corpo)
  const lancar = (sessao: TestSessao, id: string, alunoId: string, corpo: unknown) => rotas.pedir(sessao, 'PUT', `/v1/atividades-aplicadas/${id}/papel/alunos/${alunoId}/respostas`, corpo)
  const desfazer = (sessao: TestSessao, id: string, alunoId: string) => rotas.pedir(sessao, 'DELETE', `/v1/atividades-aplicadas/${id}/papel/alunos/${alunoId}/respostas`)
  const reimprimir = (sessao: TestSessao, id: string, alunoId: string) => rotas.pedir(sessao, 'POST', `/v1/atividades-aplicadas/${id}/papel/folhas/${alunoId}/reimpressao`, {})
  /** A leitura da folha do aluno, com as marcas e as posições conferidas. */
  const lerDoAluno = async (id: string, alunoId: string, lista: readonly MarcaLancada[], conferidas: readonly number[] = [], sessao: TestSessao = a.professora): Promise<void> => {
    const lida = await ler(sessao, id, await codigoDe(id, alunoId), { marcas: comConferida(lista, conferidas) })
    if (lida.status !== 200) throw new Error(`folha não lida: ${String(lida.status)} ${lida.corpo.erro?.codigo ?? ''}`)
  }
  const lancarDoAluno = async (id: string, alunoId: string, lista: readonly MarcaLancada[]): Promise<void> => {
    const lancada = await lancar(a.professora, id, alunoId, { marcas: lista })
    if (lancada.status !== 204) throw new Error(`respostas não lançadas: ${String(lancada.status)} ${lancada.corpo.erro?.codigo ?? ''}`)
  }
  const lerCorrecao = async (sessao: TestSessao, id: string): Promise<CorrecaoDoLoteResponse> => {
    const resposta = await rotas.correcao(sessao, id)
    if (resposta.status !== 200) throw new Error(`correção não lida: ${String(resposta.status)} ${resposta.corpo.erro?.codigo ?? ''}`)
    return correcaoDoLoteResponseSchema.parse(resposta.corpo)
  }
  const doAluno = (lote: CorrecaoDoLoteResponse, alunoId: string) => [...lote.destaques, ...lote.outras].find((correcao) => correcao.alunoId === alunoId)

  const respostasDe = (id: string, alunoId: string) =>
    sql<{ questao: number; alternativa: number | null; anulada: boolean; origem: string }>('select questao, alternativa, anulada, origem from resposta_atividade where atividade_aplicada_id = $1 and aluno_id = $2 order by questao', [id, alunoId])
  const semOrigem = (linhas: Array<{ questao: number; alternativa: number | null; anulada: boolean }>) => linhas.map(({ questao, alternativa, anulada }) => ({ questao, alternativa, anulada }))
  const tentativasDe = (id: string) => sql<{ aluno_id: string }>('select aluno_id from tentativa_atividade where atividade_aplicada_id = $1 order by aluno_id', [id])
  const correcoesDe = (id: string) =>
    sql<{ aluno_id: string; acertos: number; total: number; em_branco: number; por_habilidade: unknown; destaques: string[] }>(
      'select aluno_id, acertos, total, em_branco, por_habilidade, destaques from correcao where atividade_aplicada_id = $1 order by aluno_id',
      [id],
    )
  const lotesDe = (id: string) => sql<{ id: string; estado: string }>(`select id, estado from entrega where atividade_aplicada_id = $1 and tipo = 'lote_de_correcao'`, [id])
  const estadoDe = async (id: string): Promise<string> => (await sql<{ estado: string }>('select estado from atividade_aplicada where id = $1', [id]))[0]?.estado ?? 'sumiu'
  const idsEmOrdem = (...sessoes: TestSessao[]): string[] => sessoes.map((sessao) => sessao.usuarioId).sort()

  /** Todo caminho de chaves de um corpo JSON, para a varredura do DTO (`a.b[].c`). */
  const caminhos = (valor: unknown, caminho = ''): string[] => {
    if (Array.isArray(valor)) return valor.flatMap((item) => caminhos(item, `${caminho}[]`))
    if (valor !== null && typeof valor === 'object') return Object.entries(valor).flatMap(([chave, filho]) => [caminho === '' ? chave : `${caminho}.${chave}`, ...caminhos(filho, caminho === '' ? chave : `${caminho}.${chave}`)])
    return []
  }

  beforeAll(async () => {
    api = await subirApi(medidor.medidor, { ambiente: { LIMITE_REQ_USUARIO_MIN: '2000', LIMITE_REQ_ESCOLA_MIN: '2000' } }, linhasDeLog, TEST_APP_OPTIONS)
    rotas = rotasDaAtividade(api)
    a = await montarEscolaComAssistente(api, bancada)
    b = await montarEscolaComAssistente(api, bancada)
    ;[ana, bia, davi, eva, fabio] = (await alunosComSessao(bancada, a, a.turma, ['Aluna Sintética Ana', 'Aluna Sintética Bia', 'Aluno Sintético Davi', 'Aluna Sintética Eva', 'Aluno Sintético Fabio'])) as [
      TestSessao,
      TestSessao,
      TestSessao,
      TestSessao,
      TestSessao,
    ]
    segundoProfessor = await bancada.sessao(a.escolaId, 'professor')
    await vincularProfessor(bancada, a, segundoProfessor.usuarioId, a.turma, a.quimica)
  })

  afterAll(async () => {
    await api.app.close()
    await bancada.fechar()
  })

  describe('o encerrar do papel', () => {
    it('encerra com a marca do gatilho e gera o lote só de quem tem tentativa: o aluno sem folha lida fica fora e não é corrigido como em branco', async () => {
      const id = await aplicar()
      // Sem a marca, o gatilho da 0070 recusa: é ela que o encerrar da 7.0 põe.
      await expect(sql("update atividade_aplicada set estado = 'encerrada', encerrada_em = now() where id = $1", [id])).rejects.toThrow(/prova no papel só se encerra pelo código que a conhece/)
      expect(await estadoDe(id)).toBe('aberta')
      await lerDoAluno(id, ana.usuarioId, MARCAS)
      await lancarDoAluno(id, bia.usuarioId, MARCAS)
      const encerrada = await rotas.encerrar(a.professora, id)
      expect(encerrada.status).toBe(200)
      expect(encerrada.corpo['atividade']).toMatchObject({ estado: 'encerrada', entrega: { estado: 'pendente' } })
      expect(await estadoDe(id)).toBe('encerrada')
      const [encerradaEm] = await sql<{ encerrada_em: Date | null }>('select encerrada_em from atividade_aplicada where id = $1', [id])
      expect(encerradaEm?.encerrada_em).toBeInstanceOf(Date)
      // Só as duas tentativas têm correção; os outros alunos da turma não ganham linha nenhuma.
      expect((await correcoesDe(id)).map((correcao) => correcao.aluno_id)).toEqual(idsEmOrdem(ana, bia))
      const lote = await lerCorrecao(a.professora, id)
      expect(lote.resumo.corrigidos).toBe(2)
      expect(lote.resumo.alunosDaTurma).toBeGreaterThan(2)
      expect([...lote.destaques, ...lote.outras].map((correcao) => correcao.alunoId).sort()).toEqual(idsEmOrdem(ana, bia))
      // O lote nasce pendente, e nada foi aprovado por ninguém: quem aprova é a professora.
      expect(lote.entrega.estado).toBe('pendente')
      expect(lote.validacao).toBeNull()
    })

    it('encerrar de novo não corrige de novo: `200`, um lote só e as mesmas correções', async () => {
      const id = await aplicar()
      await lerDoAluno(id, ana.usuarioId, MARCAS)
      expect((await rotas.encerrar(a.professora, id)).status).toBe(200)
      const antes = await correcoesDe(id)
      const segunda = await rotas.encerrar(a.professora, id)
      expect(segunda.status).toBe(200)
      expect(await lotesDe(id)).toHaveLength(1)
      expect(await correcoesDe(id)).toEqual(antes)
    })

    it('ninguém leu a folha: encerra, e o lote não nasce (quem nunca abriu não tem correção)', async () => {
      const id = await aplicar()
      const encerrada = await rotas.encerrar(a.professora, id)
      expect(encerrada.status).toBe(200)
      expect(encerrada.corpo['atividade']).toMatchObject({ estado: 'encerrada', entrega: null })
      expect(await lotesDe(id)).toEqual([])
      expect(await correcoesDe(id)).toEqual([])
    })

    it('ler e lançar não geram correção nem lote: a correção só nasce no encerrar, e pendente (D33)', async () => {
      const id = await aplicar()
      await lerDoAluno(id, ana.usuarioId, MARCAS)
      await lancarDoAluno(id, bia.usuarioId, MARCAS)
      expect(await correcoesDe(id)).toEqual([])
      expect(await lotesDe(id)).toEqual([])
      expect((await rotas.correcao(a.professora, id)).status).toBe(404)
      await rotas.encerrar(a.professora, id)
      expect((await lotesDe(id)).map((lote) => lote.estado)).toEqual(['pendente'])
    })

    it('antes de o lote ser aprovado, o aluno não alcança o diagnóstico nem a correção dele: a resposta é a de quem não tem o que ver', async () => {
      const id = await aplicar()
      await lerDoAluno(id, ana.usuarioId, MARCAS)
      await rotas.encerrar(a.professora, id)
      const diagnostico = await rotas.diagnostico(ana, id)
      // A mesma resposta de quem pede um id que não existe: o status e o código exatos, e nada do resultado no corpo.
      expect(erro(diagnostico)).toEqual(NAO_ENCONTRADO)
      expect(erro(diagnostico)).toEqual(erro(await rotas.diagnostico(ana, randomUUID())))
      expect(JSON.stringify(diagnostico.corpo)).not.toMatch(/acertos|porHabilidade|gabarito|explicacao/)
      expect(erro(await rotas.correcao(ana, id))).toEqual(NAO_ENCONTRADO)
    })
  })

  describe('a correção pela numeração original (RF15)', () => {
    it('a mesma resposta lógica em duas versões, com a questão e a alternativa em posições diferentes: as mesmas respostas, os mesmos `acertos` e o mesmo `por_habilidade`', async () => {
      const id = await aplicar({ versoes: 2 })
      const folhas = await sql<{ aluno_id: string; versao: number }>('select aluno_id, versao from folha_resposta where atividade_aplicada_id = $1 and substituida_em is null order by versao, aluno_id', [id])
      const daVersao1 = folhas.find((folha) => folha.versao === 1)
      const daVersao2 = folhas.find((folha) => folha.versao === 2)
      if (daVersao1 === undefined || daVersao2 === undefined) throw new Error('a turma não ficou nas duas versões')
      // As letras escritas não são as mesmas, nem a posição de cada questão: o que é igual é a resposta de cada questão.
      expect(LOGICA_NA_VERSAO_1.map((marca) => marca.marca)).not.toEqual(LOGICA_NA_VERSAO_2.map((marca) => marca.marca))
      await lerDoAluno(id, daVersao1.aluno_id, LOGICA_NA_VERSAO_1)
      await lerDoAluno(id, daVersao2.aluno_id, LOGICA_NA_VERSAO_2)
      expect(semOrigem(await respostasDe(id, daVersao1.aluno_id))).toEqual(RESPOSTAS_DA_LOGICA)
      expect(semOrigem(await respostasDe(id, daVersao2.aluno_id))).toEqual(RESPOSTAS_DA_LOGICA)
      expect((await rotas.encerrar(a.professora, id)).status).toBe(200)
      const correcoes = await correcoesDe(id)
      expect(correcoes.map((correcao) => correcao.aluno_id).sort()).toEqual([daVersao1.aluno_id, daVersao2.aluno_id].sort())
      for (const correcao of correcoes) expect(correcao).toMatchObject({ ...CORRECAO_DA_LOGICA, destaques: [] })
    })

    it('uma folha lida e outra lançada à mão, na mesma versão e com as mesmas letras: a correção é a mesma', async () => {
      const id = await aplicar()
      await lerDoAluno(id, ana.usuarioId, LOGICA_NA_VERSAO_1)
      await lancarDoAluno(id, bia.usuarioId, LOGICA_NA_VERSAO_1)
      await rotas.encerrar(a.professora, id)
      const [daAna, daBia] = await correcoesDe(id).then((linhas) => [linhas.find((linha) => linha.aluno_id === ana.usuarioId), linhas.find((linha) => linha.aluno_id === bia.usuarioId)])
      expect(daAna).toMatchObject(CORRECAO_DA_LOGICA)
      expect(daBia).toMatchObject(CORRECAO_DA_LOGICA)
      const { aluno_id: _a, ...restoDaAna } = daAna ?? { aluno_id: '' }
      const { aluno_id: _b, ...restoDaBia } = daBia ?? { aluno_id: '' }
      expect(restoDaBia).toEqual(restoDaAna)
    })

    describe('a prova de 20 questões, na ordem original (versão única, sem embaralhar)', () => {
      const certas = (): MarcaLancada[] => GABARITO_DE_20.map((gabarito, indice) => ({ posicao: indice + 1, marca: LETRAS[gabarito] ?? 'A' }))
      const com = (lista: readonly MarcaLancada[], trocas: Record<number, string>): MarcaLancada[] => lista.map((marca) => ({ ...marca, marca: trocas[marca.posicao] ?? marca.marca }))

      it('18 certas, 1 anulada e 1 em branco: 18 acertos, 1 em branco, não 2, e `anuladas` 1 na questão anulada', async () => {
        const id = await aplicar({ gabarito: GABARITO_DE_20 })
        // A anulada só existe conferida (a leitura nunca a decide sozinha), e o branco também foi conferido na tela, como diz o cenário.
        await lerDoAluno(id, ana.usuarioId, com(certas(), { 7: 'anulada', 12: 'branco' }), [7, 12])
        await rotas.encerrar(a.professora, id)
        const [correcao] = await correcoesDe(id)
        expect(correcao).toMatchObject({
          aluno_id: ana.usuarioId,
          acertos: 18,
          total: 20,
          em_branco: 1,
          // As questões 1 a 3 são da primeira habilidade, e as 4 a 20, da segunda: 17 questões, 15 certas (a 7 anulada e a 12 em branco são erro).
          por_habilidade: [
            { codigo: 'EM13CNT102', acertos: 3, total: 3 },
            { codigo: 'EM13CNT103', acertos: 15, total: 17 },
          ],
          destaques: [],
        })
        const lote = await lerCorrecao(a.professora, id)
        const porQuestao = lote.resumo.porQuestao
        expect(porQuestao[6]).toMatchObject({ numero: 7, emBranco: 0, anuladas: 1, acertos: 0, porAlternativa: [0, 0, 0, 0] })
        expect(porQuestao[11]).toMatchObject({ numero: 12, emBranco: 1, acertos: 0 })
        expect(porQuestao[11]).not.toHaveProperty('anuladas')
        // As outras 18 não têm anulada nem branco.
        expect(porQuestao.filter((questao) => questao.numero !== 7 && questao.numero !== 12).every((questao) => questao.emBranco === 0 && questao.anuladas === undefined && questao.acertos === 1)).toBe(true)
        expect(lote.resumo.distribuicao.find((faixa) => faixa.alunos > 0)).toEqual({ de: 18, ate: 18, alunos: 1 })
      })

      it('a linha toda vazia sai em branco sem conferência e vira o destaque "em branco"; toda anulada, não: a anulada é resposta', async () => {
        const id = await aplicar({ gabarito: GABARITO_DE_20 })
        await lerDoAluno(id, ana.usuarioId, com(certas(), Object.fromEntries(GABARITO_DE_20.map((_, indice) => [indice + 1, 'branco']))))
        await lancarDoAluno(id, bia.usuarioId, com(certas(), Object.fromEntries(GABARITO_DE_20.map((_, indice) => [indice + 1, 'anulada']))))
        await rotas.encerrar(a.professora, id)
        const correcoes = await correcoesDe(id)
        expect(correcoes.find((correcao) => correcao.aluno_id === ana.usuarioId)).toMatchObject({ acertos: 0, em_branco: 20, destaques: ['em_branco'] })
        expect(correcoes.find((correcao) => correcao.aluno_id === bia.usuarioId)).toMatchObject({ acertos: 0, em_branco: 0, destaques: [] })
        const lote = await lerCorrecao(a.professora, id)
        expect(lote.destaques.map((destaque) => [destaque.alunoId, destaque.motivos])).toEqual([[ana.usuarioId, ['em_branco']]])
        expect(lote.resumo.porQuestao.every((questao) => questao.emBranco === 1 && questao.anuladas === 1)).toBe(true)
      })
    })

    it('a anulada só entra conferida: a leitura com `anulada` e sem conferência é `400`, e nada é gravado nem corrigido', async () => {
      const id = await aplicar()
      const recusada = await ler(a.professora, id, await codigoDe(id, ana.usuarioId), { marcas: comConferida(marcas('anulada', 'B', 'C', 'D', 'A'), []) })
      expect(erro(recusada)).toEqual({ status: 400, codigo: 'ENTRADA_INVALIDA' })
      expect(await tentativasDe(id)).toEqual([])
      expect(await rotas.encerrar(a.professora, id).then((resposta) => resposta.corpo['atividade'])).toMatchObject({ entrega: null })
      expect(await correcoesDe(id)).toEqual([])
    })
  })

  describe('a origem de cada resposta (RF16)', () => {
    it('`GET /correcao` traz a origem de cada aluno, com as conferidas na numeração original e não na posição do caderno', async () => {
      const id = await aplicar()
      // As posições 2 e 5 são as questões 3 e 1: a lista da origem vem em questões, e em ordem crescente.
      await lerDoAluno(id, ana.usuarioId, MARCAS, [2, 5])
      await lancarDoAluno(id, bia.usuarioId, MARCAS)
      await lerDoAluno(id, a.aluno.usuarioId, MARCAS)
      await rotas.encerrar(a.professora, id)
      const lote = await lerCorrecao(a.professora, id)
      expect(doAluno(lote, ana.usuarioId)?.origem).toEqual({ leitura: true, conferidas: [1, 3], manual: false })
      expect(doAluno(lote, bia.usuarioId)?.origem).toEqual({ leitura: false, conferidas: [], manual: true })
      expect(doAluno(lote, a.aluno.usuarioId)?.origem).toEqual({ leitura: true, conferidas: [], manual: false })
    })

    it('a origem é a daquela prova: o mesmo aluno em duas provas tem a origem de cada uma, e uma não traz a da outra', async () => {
      const primeira = await aplicar()
      const segunda = await aplicar()
      await lancarDoAluno(primeira, ana.usuarioId, MARCAS)
      await lerDoAluno(segunda, ana.usuarioId, MARCAS, [1])
      await rotas.encerrar(a.professora, primeira)
      await rotas.encerrar(a.professora, segunda)
      expect(doAluno(await lerCorrecao(a.professora, primeira), ana.usuarioId)?.origem).toEqual({ leitura: false, conferidas: [], manual: true })
      // A posição 1 é a questão 2.
      expect(doAluno(await lerCorrecao(a.professora, segunda), ana.usuarioId)?.origem).toEqual({ leitura: true, conferidas: [2], manual: false })
    })

    it('a prova online não traz origem: nem por aluno nem no registro', async () => {
      const artefatoId = await criarAtividade(bancada, a, { turmaId: a.turma })
      const aplicada = await rotas.aplicar(a.professora, { artefatoId, turmaId: a.turma, avaliativa: false })
      expect(aplicada.status).toBe(201)
      const id = aplicada.corpo['id'] as string
      expect((await rotas.comecar(a.aluno, id)).status).toBe(200)
      expect((await rotas.responder(a.aluno, id, 1, 0)).status).toBe(200)
      expect((await rotas.enviar(a.aluno, id)).status).toBe(200)
      await rotas.encerrar(a.professora, id)
      const lote = await lerCorrecao(a.professora, id)
      expect([...lote.destaques, ...lote.outras].map((correcao) => correcao.origem)).toEqual([undefined])
      // No repository, a resposta online (sem `origem`) não é "lida": o aluno que respondeu na tela não tem origem nenhuma.
      expect([...(await runInContext(contextoDe(a.escolaId, a.anoLetivoId), () => new CorrecaoDeObjetivaRepository(bancada.banco).origemPorAluno(id)))]).toEqual([])
      const aprovado = loteAprovadoResponseSchema.parse((await aprovarOLote(rotas, a.professora, id)).corpo)
      expect(aprovado.validacao.apresentado.origemDasRespostas).toBeUndefined()
      expect(aprovado.validacao.apresentado.resumo.porQuestao.every((questao) => questao.anuladas === undefined)).toBe(true)
    })

    it('o registro da validação guarda as três contagens, como foram mostradas: três lidas, duas conferidas e uma lançada à mão, valores diferentes entre si, e a anulada contada', async () => {
      const id = await aplicar()
      await lerDoAluno(id, ana.usuarioId, MARCAS)
      await lerDoAluno(id, bia.usuarioId, MARCAS)
      await lerDoAluno(id, a.aluno.usuarioId, MARCAS)
      await lerDoAluno(id, davi.usuarioId, MARCAS, [1])
      await lerDoAluno(id, eva.usuarioId, MARCAS, [3, 4])
      // Fabio lança à mão, e anula a posição 3 (a questão 4).
      await lancarDoAluno(id, fabio.usuarioId, marcas('A', 'B', 'anulada', 'D', 'A'))
      await rotas.encerrar(a.professora, id)
      const mostrada = await lerCorrecao(a.professora, id)
      expect(mostrada.resumo.corrigidos).toBe(6)
      expect(mostrada.resumo.porQuestao[3]).toMatchObject({ numero: 4, anuladas: 1 })
      const aprovado = loteAprovadoResponseSchema.parse((await aprovarOLote(rotas, a.professora, id)).corpo)
      expect(aprovado.validacao.apresentado.origemDasRespostas).toEqual({ lidas: 3, conferidas: 2, manuais: 1 })
      // O que ficou gravado é o que foi mostrado: o resumo e as questões com a anulada.
      expect(aprovado.validacao.apresentado.resumo).toEqual(mostrada.resumo)
      const [gravada] = await sql<{ apresentado: { origemDasRespostas?: unknown; resumo: { porQuestao: Array<{ numero: number; anuladas?: number }> } } }>(
        `select v.apresentado from validacao_do_lote v where v.atividade_aplicada_id = $1`,
        [id],
      )
      expect(gravada?.apresentado.origemDasRespostas).toEqual({ lidas: 3, conferidas: 2, manuais: 1 })
      expect(gravada?.apresentado.resumo.porQuestao.find((questao) => questao.numero === 4)?.anuladas).toBe(1)
      // As três contagens são as da origem de cada aluno que a professora viu, e só número: nenhum aluno, nenhuma professora.
      const porAluno = [...mostrada.destaques, ...mostrada.outras].map((correcao) => correcao.origem)
      expect({
        lidas: porAluno.filter((origem) => origem?.manual === false && origem.conferidas.length === 0).length,
        conferidas: porAluno.filter((origem) => origem?.manual === false && origem.conferidas.length > 0).length,
        manuais: porAluno.filter((origem) => origem?.manual === true).length,
      }).toEqual(gravada?.apresentado.origemDasRespostas)
      const registro = JSON.stringify(gravada?.apresentado.origemDasRespostas)
      for (const proibido of [ana.usuarioId, fabio.usuarioId, a.professora.usuarioId]) expect(registro).not.toContain(proibido)
    })

    it('`GET /correcao` e a abertura do destaque não trazem versão, ordem, explicação nem autor; o gabarito só vem na linha da questão', async () => {
      const id = await aplicar()
      await lerDoAluno(id, ana.usuarioId, MARCAS, [2])
      await lancarDoAluno(id, bia.usuarioId, marcas('A', 'branco', 'C', 'D', 'anulada'))
      // Davi entrega a linha toda em branco: é o destaque `em_branco`, que não depende de histórico nem de colegas, e é o que se abre abaixo.
      await lancarDoAluno(id, davi.usuarioId, marcas('branco', 'branco', 'branco', 'branco', 'branco'))
      await rotas.encerrar(a.professora, id)
      const resposta = await rotas.correcao(a.professora, id)
      expect(resposta.status).toBe(200)
      const chaves = caminhos(resposta.corpo)
      expect(chaves.filter((chave) => /versa?o|versoes|ordem|explica|registrada|codigo$/i.test(chave) && !/porHabilidade|habilidade\.codigo/.test(chave))).toEqual([])
      // O gabarito é o da questão (o resumo por questão, como na prova online), nunca o de um aluno; `gabaritoDesatualizado` é o aviso de "Corrigir de novo" (um booleano da aplicação, correcao-e-atencao 4.0), não um gabarito.
      expect([...new Set(chaves.filter((chave) => /gabarito/i.test(chave)))].sort()).toEqual(['gabaritoDesatualizado', 'resumo.porQuestao[].gabarito'])
      expect(resposta.corpo['gabaritoDesatualizado']).toBe(false)
      expect(JSON.stringify(resposta.corpo)).not.toMatch(/Explicação sintética|"origem":"|registradaPor/)
      // A abertura do destaque também: a conta do papel é a original, e a anulada não é "em branco".
      expect((resposta.corpo['destaques'] as Array<{ alunoId: string; motivos: string[] }>).map((destaque) => [destaque.alunoId, destaque.motivos])).toEqual([[davi.usuarioId, ['em_branco']]])
      const aberta = await rotas.abrirDestaque(a.professora, id, davi.usuarioId)
      expect(aberta.status).toBe(200)
      expect(aberta.corpo['respostas']).toHaveLength(5)
      expect(caminhos(aberta.corpo).filter((chave) => /versa?o|versoes|ordem|explica|registrada/i.test(chave))).toEqual([])
      expect([...new Set(caminhos(aberta.corpo).filter((chave) => /gabarito/i.test(chave)))]).toEqual(['respostas[].gabarito'])
    })

    it('a anulada fora de "mesma alternativa em todas" e aberta no destaque: o padrão de erro dispara com a anulada no meio, a questão diz `anulada: true` e conta como errada, e a origem vem na abertura', async () => {
      const id = await aplicar({ gabarito: GABARITO_DE_20 })
      // A letra A em todas as questões menos a 20, anulada: o conjunto das alternativas escolhidas é uma só, e a anulada não o desfaz.
      await lancarDoAluno(id, ana.usuarioId, GABARITO_DE_20.map((_, indice) => ({ posicao: indice + 1, marca: indice === 19 ? 'anulada' : 'A' })))
      await rotas.encerrar(a.professora, id)
      const lote = await lerCorrecao(a.professora, id)
      // 5 acertos (as questões 1, 5, 9, 13 e 17 têm o gabarito A), contra 19 respostas: a anulada não é uma delas.
      expect(lote.destaques.map((destaque) => [destaque.alunoId, destaque.acertos, destaque.motivos])).toEqual([[ana.usuarioId, 5, ['padrao_de_erro']]])
      const aberta = await rotas.abrirDestaque(a.professora, id, ana.usuarioId)
      expect(aberta.status).toBe(200)
      const respostas = aberta.corpo['respostas'] as Array<Record<string, unknown>>
      expect(respostas).toHaveLength(20)
      expect(respostas[19]).toEqual({ questao: 20, alternativa: null, gabarito: 3, correta: false, anulada: true })
      expect(respostas[0]).toEqual({ questao: 1, alternativa: 0, gabarito: 0, correta: true })
      expect(respostas[1]).toEqual({ questao: 2, alternativa: 0, gabarito: 1, correta: false })
      expect(respostas.filter((resposta) => 'anulada' in resposta)).toHaveLength(1)
      expect((aberta.corpo['destaque'] as { origem?: unknown }).origem).toEqual({ leitura: false, conferidas: [], manual: true })
    })

    it('o lote do papel não traz "Saiu da aba": nem a contagem por aluno, nem na abertura do destaque, e o registro da validação não afirma que a coluna foi mostrada (D56, D70)', async () => {
      const id = await aplicar({ gabarito: GABARITO_DE_20 })
      // Ana é o destaque (a mesma letra em todas); Bia, de outra letra, é das outras. A prova é avaliativa, e a do papel não tem aba.
      await lancarDoAluno(id, ana.usuarioId, GABARITO_DE_20.map((_, indice) => ({ posicao: indice + 1, marca: 'A' })))
      await lancarDoAluno(id, bia.usuarioId, GABARITO_DE_20.map((_, indice) => ({ posicao: indice + 1, marca: indice % 2 === 0 ? 'A' : 'B' })))
      await rotas.encerrar(a.professora, id)
      const lote = await lerCorrecao(a.professora, id)
      // Quem cai em "outras" depende do histórico de cada aluno: o que vale aqui são os dois da lista, e Ana, destaque pela mesma letra em todas.
      expect([...lote.destaques, ...lote.outras]).toHaveLength(2)
      expect(lote.destaques.map((destaque) => destaque.alunoId)).toContain(ana.usuarioId)
      for (const correcao of [...lote.destaques, ...lote.outras]) expect(correcao).not.toHaveProperty('saidasDaAba')
      const aberta = await rotas.abrirDestaque(a.professora, id, ana.usuarioId)
      expect(aberta.status).toBe(200)
      expect(aberta.corpo['destaque']).not.toHaveProperty('saidasDaAba')
      const aprovado = loteAprovadoResponseSchema.parse((await aprovarOLote(rotas, a.professora, id)).corpo)
      expect(aprovado.validacao.apresentado.saidaDaAbaMostrada).toBeUndefined()
      const [gravada] = await sql<{ apresentado: Record<string, unknown> }>(`select v.apresentado from validacao_do_lote v where v.atividade_aplicada_id = $1`, [id])
      expect(gravada?.apresentado).not.toHaveProperty('saidaDaAbaMostrada')
    })
  })

  describe('a função de correção suspensa (RF15; `docs/aia/correcao-de-objetiva.md` 1.7, no papel)', () => {
    it('ler e lançar gravam, encerrar encerra e não cria lote, como na online; retomada a função, encerrar de novo corrige', async () => {
      const [daB] = (await alunosComSessao(bancada, b, b.turma, ['Aluna Sintética da B'])) as [TestSessao]
      const id = await aplicar({ escola: b })
      await sql('insert into suspensao_de_funcao (escola_id, funcao, suspensa_por) values ($1, $2, $3)', [b.escolaId, 'correcao_de_objetiva', b.coordenacao.usuarioId])
      try {
        const lida = await ler(b.professora, id, await codigoDe(id, b.aluno.usuarioId), { marcas: comConferida(MARCAS) })
        const lancada = await lancar(b.professora, id, daB.usuarioId, { marcas: MARCAS })
        expect([lida.status, lancada.status]).toEqual([200, 204])
        expect((await tentativasDe(id)).map((tentativa) => tentativa.aluno_id)).toEqual(idsEmOrdem(b.aluno, daB))
        const encerrada = await rotas.encerrar(b.professora, id)
        expect(encerrada.status).toBe(200)
        expect(encerrada.corpo['atividade']).toMatchObject({ estado: 'encerrada', entrega: null })
        expect(await lotesDe(id)).toEqual([])
        expect(await correcoesDe(id)).toEqual([])
        expect((await rotas.correcao(b.professora, id)).status).toBe(404)
      } finally {
        await sql('update suspensao_de_funcao set retomada_em = now(), retomada_por = $2 where escola_id = $1 and funcao = $3 and retomada_em is null', [b.escolaId, b.coordenacao.usuarioId, 'correcao_de_objetiva'])
      }
      const retomada = await rotas.encerrar(b.professora, id)
      expect(retomada.status).toBe(200)
      expect(retomada.corpo['atividade']).toMatchObject({ estado: 'encerrada', entrega: { estado: 'pendente' } })
      expect((await correcoesDe(id)).map((correcao) => correcao.aluno_id)).toEqual(idsEmOrdem(b.aluno, daB))
    })
  })

  describe('as corridas (Tech Spec §7c): o encerrar segura a aplicação, e a escrita do papel a segura em `for share`', () => {
    /** Para o `UPDATE` que encerra a aplicação, já com o `for update` na mão: a escrita que chegar espera a trava. */
    async function paradaNoEncerrar(id: string): Promise<WriteBlockTrigger> {
      const parada = new WriteBlockTrigger(bancada.pool, { tabela: 'atividade_aplicada', evento: 'update', quando: `new.id = '${id}' and new.estado = 'encerrada'` })
      await parada.armar()
      return parada
    }
    async function paradaNaTentativa(id: string): Promise<WriteBlockTrigger> {
      const parada = new WriteBlockTrigger(bancada.pool, { tabela: 'tentativa_atividade', evento: 'insert', quando: `new.atividade_aplicada_id = '${id}'` })
      await parada.armar()
      return parada
    }

    /**
     * O encerrar segura a aplicação (parado no `UPDATE`) e a escrita pedida chega: ela espera a trava `for share` e, quando o encerrar termina, responde `404`. O lote é o do encerrar, sem o aluno da escrita, e nada foi gravado.
     */
    async function escritaDuranteOEncerrar(escreve: (id: string) => Promise<RespostaHttp>, preparar: (id: string) => Promise<void> = async () => undefined): Promise<{ id: string; escrita: RespostaHttp; encerrada: RespostaHttp }> {
      const id = await aplicar()
      await lerDoAluno(id, bia.usuarioId, MARCAS)
      await preparar(id)
      const parada = await paradaNoEncerrar(id)
      let encerrando: Promise<RespostaHttp> | undefined
      let escrevendo: Promise<RespostaHttp> | undefined
      try {
        encerrando = rotas.encerrar(a.professora, id)
        await parada.esperarParadas(1)
        escrevendo = escreve(id)
        await esperarNaTrava(bancada.pool, '%for share%')
      } finally {
        await parada.desarmar()
      }
      return { id, escrita: await escrevendo, encerrada: await encerrando }
    }

    it('leitura × encerrar, o encerrar primeiro: a leitura espera e responde `404`; o aluno dela fica fora do lote, sem tentativa', async () => {
      const { id, escrita, encerrada } = await escritaDuranteOEncerrar(async (aplicada) => ler(segundoProfessor, aplicada, await codigoDe(aplicada, ana.usuarioId), { marcas: comConferida(MARCAS) }))
      expect(encerrada.status).toBe(200)
      expect(erro(escrita)).toEqual(NAO_E_DESTA_PROVA)
      expect(await tentativasDe(id)).toEqual(idsEmOrdem(bia).map((alunoId) => ({ aluno_id: alunoId })))
      expect((await correcoesDe(id)).map((correcao) => correcao.aluno_id)).toEqual(idsEmOrdem(bia))
      expect(await respostasDe(id, ana.usuarioId)).toEqual([])
    })

    it('lançamento × encerrar, o encerrar primeiro: o lançamento espera e responde `404`; o aluno dele fica fora do lote', async () => {
      const { id, escrita, encerrada } = await escritaDuranteOEncerrar((aplicada) => lancar(segundoProfessor, aplicada, ana.usuarioId, { marcas: MARCAS }))
      expect(encerrada.status).toBe(200)
      expect(erro(escrita)).toEqual(NAO_ENCONTRADO)
      expect((await correcoesDe(id)).map((correcao) => correcao.aluno_id)).toEqual(idsEmOrdem(bia))
      expect(await respostasDe(id, ana.usuarioId)).toEqual([])
    })

    it('lançamento por cima × encerrar, o encerrar primeiro: o lançamento espera e responde `404`, e a correção da aluna é a das respostas de antes', async () => {
      const { id, escrita, encerrada } = await escritaDuranteOEncerrar(
        (aplicada) => lancar(segundoProfessor, aplicada, bia.usuarioId, { marcas: LOGICA_NA_VERSAO_1, substituir: true }),
      )
      expect(encerrada.status).toBe(200)
      expect(erro(escrita)).toEqual(NAO_ENCONTRADO)
      expect(semOrigem(await respostasDe(id, bia.usuarioId)).map((resposta) => resposta.alternativa)).toEqual([1, 2, 0, 1, 3])
      expect(await correcoesDe(id)).toMatchObject([{ aluno_id: bia.usuarioId, acertos: 0 }])
    })

    it('desfazer × encerrar, o encerrar primeiro: o desfazer espera e responde `404`; as respostas ficam e o lote as corrigiu', async () => {
      const { id, escrita, encerrada } = await escritaDuranteOEncerrar((aplicada) => desfazer(segundoProfessor, aplicada, bia.usuarioId))
      expect(encerrada.status).toBe(200)
      expect(erro(escrita)).toEqual(NAO_ENCONTRADO)
      expect(await tentativasDe(id)).toHaveLength(1)
      expect(await respostasDe(id, bia.usuarioId)).toHaveLength(5)
      expect((await correcoesDe(id)).map((correcao) => correcao.aluno_id)).toEqual(idsEmOrdem(bia))
    })

    it('reimpressão × encerrar, o encerrar primeiro: a reimpressão espera e responde `404`, e a folha segue com o mesmo código', async () => {
      let antes = ''
      const { id, escrita, encerrada } = await escritaDuranteOEncerrar(
        (aplicada) => reimprimir(segundoProfessor, aplicada, ana.usuarioId),
        async (aplicada) => {
          antes = await codigoDe(aplicada, ana.usuarioId)
        },
      )
      expect(encerrada.status).toBe(200)
      expect(erro(escrita)).toEqual(NAO_ENCONTRADO)
      expect(await codigoDe(id, ana.usuarioId)).toBe(antes)
      expect(await sql('select 1 from folha_resposta where atividade_aplicada_id = $1 and aluno_id = $2', [id, ana.usuarioId])).toHaveLength(1)
    })

    it('encerrar × leitura, a leitura primeiro: o encerrar espera a trava `for update`, e o aluno da leitura entra no lote', async () => {
      const id = await aplicar()
      await lerDoAluno(id, bia.usuarioId, MARCAS)
      const parada = await paradaNaTentativa(id)
      let leitura: Promise<RespostaHttp> | undefined
      let encerrando: Promise<RespostaHttp> | undefined
      try {
        leitura = ler(segundoProfessor, id, await codigoDe(id, ana.usuarioId), { marcas: comConferida(MARCAS) })
        await parada.esperarParadas(1)
        encerrando = rotas.encerrar(a.professora, id)
        // O encerrar está na fila do `for update` da aplicação, que a leitura segura em `for share`: a consulta que espera é o `select` do `lock` (só ele espera num `select`, e só com o `for update`; sem ele o `UPDATE` esperaria depois de ter lido as tentativas).
        // O `pg_stat_activity` corta a consulta em 1 kB, e o `for update` fica no fim dela: o padrão é o começo do `select`.
        await esperarNaTrava(bancada.pool, LOCK_DA_APLICACAO)
      } finally {
        await parada.desarmar()
      }
      expect((await leitura).status).toBe(200)
      expect((await encerrando).status).toBe(200)
      expect((await correcoesDe(id)).map((correcao) => correcao.aluno_id)).toEqual(idsEmOrdem(ana, bia))
      expect(await respostasDe(id, ana.usuarioId)).toHaveLength(5)
    })

    it('dois cliques em "Encerrar" ao mesmo tempo, da mesma professora e de duas: `200` nos dois e um lote só', async () => {
      for (const [primeira, segunda] of [
        [a.professora, a.professora],
        [a.professora, segundoProfessor],
      ] as const) {
        const id = await aplicar()
        await lerDoAluno(id, ana.usuarioId, MARCAS)
        const [primeiro, segundo] = await Promise.all([rotas.encerrar(primeira, id), rotas.encerrar(segunda, id)])
        expect([primeiro.status, segundo.status]).toEqual([200, 200])
        expect(await lotesDe(id)).toHaveLength(1)
        expect(await correcoesDe(id)).toHaveLength(1)
      }
    })
  })

  describe('o isolamento do encerrar', () => {
    it('a professora da escola B, a de A sem vínculo na turma, a da mesma turma em outra disciplina, a coordenação, o aluno e o id inexistente recebem o mesmo `404`; a prova continua aberta e nada é corrigido', async () => {
      const id = await aplicar()
      await lerDoAluno(id, ana.usuarioId, MARCAS)
      const semVinculo = await bancada.sessao(a.escolaId, 'professor')
      const respostas = new Map<string, RespostaHttp>([
        ['a professora da escola B', await rotas.encerrar(b.professora, id)],
        ['a professora de A sem vínculo', await rotas.encerrar(semVinculo, id)],
        ['a professora de Física da mesma turma', await rotas.encerrar(a.deFisica, id)],
        ['a coordenação', await rotas.encerrar(a.coordenacao, id)],
        ['a aluna', await rotas.encerrar(ana, id)],
        ['o id inexistente', await rotas.encerrar(a.professora, randomUUID())],
      ])
      for (const [quem, resposta] of respostas) expect([quem, erro(resposta)]).toEqual([quem, NAO_ENCONTRADO])
      expect(await estadoDe(id)).toBe('aberta')
      expect(await correcoesDe(id)).toEqual([])
      expect(await lotesDe(id)).toEqual([])
      // O controle: quem tem o vínculo encerra.
      expect((await rotas.encerrar(a.professora, id)).status).toBe(200)
    })

    it('no repository, a origem do aluno só se acha no contexto da dona: a escola trocada, o ano letivo trocado e outro aluno não acham nada', async () => {
      const id = await aplicar()
      await lancarDoAluno(id, ana.usuarioId, MARCAS)
      const origem = (escolaId: string, anoLetivoId: string, alunoId?: string) =>
        runInContext(contextoDe(escolaId, anoLetivoId), () => new CorrecaoDeObjetivaRepository(bancada.banco).origemPorAluno(id, alunoId))
      expect([...(await origem(a.escolaId, a.anoLetivoId))]).toEqual([[ana.usuarioId, { leitura: false, conferidas: [], manual: true }]])
      expect([...(await origem(a.escolaId, a.anoLetivoId, ana.usuarioId))]).toHaveLength(1)
      expect((await origem(b.escolaId, a.anoLetivoId)).size).toBe(0)
      expect((await origem(a.escolaId, randomUUID())).size).toBe(0)
      expect((await origem(a.escolaId, a.anoLetivoId, bia.usuarioId)).size).toBe(0)
    })

    it('a correção da prova no papel só chega a quem tem o vínculo: a de B e a coordenação recebem `404` na leitura do lote e na abertura do destaque', async () => {
      const id = await aplicar()
      await lerDoAluno(id, ana.usuarioId, marcas('branco', 'branco', 'branco', 'branco', 'branco'))
      await rotas.encerrar(a.professora, id)
      for (const intrusa of [b.professora, a.coordenacao, ana]) {
        expect(erro(await rotas.correcao(intrusa, id))).toEqual(NAO_ENCONTRADO)
        expect(erro(await rotas.abrirDestaque(intrusa, id, ana.usuarioId))).toEqual(NAO_ENCONTRADO)
      }
      expect((await rotas.correcao(a.professora, id)).status).toBe(200)
    })
  })
})
