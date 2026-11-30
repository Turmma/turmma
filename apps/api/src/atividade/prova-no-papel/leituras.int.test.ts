import { METRICS, ROTULO_ESCOLA } from '@educa/core'
import { leituraDiferenteResponseSchema, leituraResponseSchema } from '@educa/shared'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { MedidorDeTeste } from '../../../../../tools/testes/metricas.ts'
import { alunosComSessao, criarAtividade, rotasDaAtividade, type RotasDaAtividade } from '../../../test/atividade.fixture.js'
import { montarEscolaComAssistente, NOME_DA_PROFESSORA_DE_TESTE, vincularProfessor, type EscolaComAssistente } from '../../../test/escola-assistente.fixture.js'
import { SessaoFixtures, type TestSessao } from '../../../test/sessao.fixture.js'
import { subirApi, type RespostaHttp, type TestApi } from '../../../test/test-api.js'
import { TEST_APP_OPTIONS } from '../../../test/test-config.js'
import { esperarNaTrava, WriteBlockTrigger } from '../../../test/write-block-trigger.js'

/**
 * A leitura da folha grava pelo código (prova-no-papel, 5.0; RF6, RF7, RF8 e RF11; Tech Spec §3, §4, §5 passo 5, §6, §7 e §7c): as marcas da posição do caderno à numeração original, com origem e autor; a leitura repetida não duplica; a diferente pede
 * `substituir`, que é auditado; as cinco recusas respondem igual; e as corridas com a outra leitura e com a reimpressão. O isolamento (a escola B, os vínculos, a coordenação) está em `prova-no-papel-isolamento.int.test.ts`.
 *
 * A prova de cada caso é de **uma versão só, com a ordem posta à mão**: a posição 1 é a questão 2, e cada questão tem as alternativas numa ordem que não é a original nem a de outra questão. Assim a conta da posição e a da letra aparecem erradas,
 * cada uma, numa linha gravada, e o resultado esperado está escrito por extenso (e não calculado pela mesma conta que o código usa).
 */
describe('a leitura da folha da prova no papel', () => {
  const bancada = new SessaoFixtures()
  const medidor = new MedidorDeTeste()
  const linhasDeLog: string[] = []
  let api: TestApi
  let rotas: RotasDaAtividade
  let a: EscolaComAssistente
  let b: EscolaComAssistente
  let ana: TestSessao
  let bia: TestSessao
  let segundoProfessor: TestSessao
  const MIN = 60_000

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
  type MarcaLida = { posicao: number; marca: string; conferida: boolean }
  /** A, B, C, D, A nas posições 1 a 5. */
  const MARCAS: MarcaLida[] = [
    { posicao: 1, marca: 'A', conferida: false },
    { posicao: 2, marca: 'B', conferida: false },
    { posicao: 3, marca: 'C', conferida: false },
    { posicao: 4, marca: 'D', conferida: false },
    { posicao: 5, marca: 'A', conferida: false },
  ]
  /** O que `MARCAS` vira na numeração original, escrito à mão: pos 1 A → q2 (2,3,0,1)[0] = 2; pos 2 B → q3 (3,0,1,2)[1] = 0; pos 3 C → q4 (3,2,1,0)[2] = 1; pos 4 D → q5 (0,2,1,3)[3] = 3; pos 5 A → q1 (1,2,3,0)[0] = 1. */
  const GRAVADAS = [
    { questao: 1, alternativa: 1, anulada: false, origem: 'leitura' },
    { questao: 2, alternativa: 2, anulada: false, origem: 'leitura' },
    { questao: 3, alternativa: 0, anulada: false, origem: 'leitura' },
    { questao: 4, alternativa: 1, anulada: false, origem: 'leitura' },
    { questao: 5, alternativa: 3, anulada: false, origem: 'leitura' },
  ]
  const semConferida = (marcas: readonly MarcaLida[]) => marcas.map(({ posicao, marca }) => ({ posicao, marca }))
  const comAPosicao1 = (marca: string, marcas: readonly MarcaLida[] = MARCAS): MarcaLida[] => marcas.map((item) => (item.posicao === 1 ? { ...item, marca } : item))
  const NAO_E_DESTA_PROVA = { status: 404, codigo: 'FOLHA_NAO_E_DESTA_PROVA' }
  const NAO_ENCONTRADO = { status: 404, codigo: 'NAO_ENCONTRADO' }

  const sql = async <Registro extends Record<string, unknown>>(texto: string, valores: unknown[] = []): Promise<Registro[]> => (await bancada.pool.query(texto, valores)).rows as Registro[]
  const erro = (resposta: RespostaHttp) => ({ status: resposta.status, codigo: resposta.corpo.erro?.codigo })
  const semRequisicao = (resposta: RespostaHttp) => ({ status: resposta.status, erro: { ...resposta.corpo.erro, requisicaoId: undefined } })

  /** Aplica no papel, numa versão só e na ordem original, e põe a `ORDEM` da versão por SQL. Um artefato novo a cada vez (a mesma aberta duas vezes na turma é `CONFLITO`). */
  async function aplicar(sessao: TestSessao = a.professora, escola: EscolaComAssistente = a, turmaId: string = escola.turma): Promise<string> {
    const abre = new Date(Date.now() + 24 * 60 * MIN)
    const resposta = await rotas.aplicar(sessao, {
      artefatoId: await criarAtividade(bancada, escola, { turmaId }),
      turmaId,
      avaliativa: true,
      modo: 'papel_foto',
      versoes: 1,
      janela: { abreEm: abre.toISOString(), fechaEm: new Date(abre.getTime() + 90 * MIN).toISOString() },
      embaralhar: { questoes: false, alternativas: false },
    })
    if (resposta.status !== 201) throw new Error(`prova no papel não aplicada: ${String(resposta.status)} ${resposta.corpo.erro?.codigo ?? ''}`)
    const id = resposta.corpo['id'] as string
    await sql('update versao_da_prova set ordem = $2 where atividade_aplicada_id = $1', [id, JSON.stringify(ORDEM)])
    return id
  }

  const codigoDe = async (id: string, aluno: TestSessao): Promise<string> => {
    const [folha] = await sql<{ codigo: string }>('select codigo from folha_resposta where atividade_aplicada_id = $1 and aluno_id = $2 and substituida_em is null', [id, aluno.usuarioId])
    if (folha === undefined) throw new Error('aluno sem folha ativa')
    return folha.codigo
  }
  const ler = (sessao: TestSessao, id: string, codigo: string, corpo: unknown) => rotas.pedir(sessao, 'PUT', `/v1/atividades-aplicadas/${id}/papel/leituras/${codigo}`, corpo)
  const reimprimir = (id: string, alunoId: string) => rotas.pedir(a.professora, 'POST', `/v1/atividades-aplicadas/${id}/papel/folhas/${alunoId}/reimpressao`, {})
  const respostasDe = (id: string, aluno: TestSessao) =>
    sql<{ questao: number; alternativa: number | null; anulada: boolean; origem: string; registrada_por: string }>(
      'select questao, alternativa, anulada, origem, registrada_por from resposta_atividade where atividade_aplicada_id = $1 and aluno_id = $2 order by questao',
      [id, aluno.usuarioId],
    )
  const semAutor = (linhas: Array<{ questao: number; alternativa: number | null; anulada: boolean; origem: string }>) => linhas.map(({ questao, alternativa, anulada, origem }) => ({ questao, alternativa, anulada, origem }))
  const tentativasDe = (id: string) => sql<{ aluno_id: string; envio: string; iniciada_em: Date; enviada_em: Date | null; limite_base_em: Date | null }>('select aluno_id, envio, iniciada_em, enviada_em, limite_base_em from tentativa_atividade where atividade_aplicada_id = $1', [id])
  const auditoriasDe = (id: string) => sql<{ acao: string; entidade: string; entidade_id: string; autor_usuario_id: string; antes: unknown; depois: Record<string, unknown> | null }>(
    `select acao, entidade, entidade_id, autor_usuario_id, antes, depois from auditoria where escola_id = $1 and acao like 'prova_papel.%' and depois->>'atividadeAplicadaId' = $2 order by em`,
    [a.escolaId, id],
  )
  const leituraEm = async (resultado: string): Promise<number> => {
    const pontos = (await medidor.pontos(METRICS.leituraDaFolhaDoPapel)).filter((ponto) => ponto.atributos[ROTULO_ESCOLA] === a.escolaId && ponto.atributos['resultado'] === resultado)
    return pontos.reduce((soma, ponto) => soma + (typeof ponto.valor === 'number' ? ponto.valor : 0), 0)
  }
  /** Encerra a prova do papel por SQL, com a marca que o gatilho da 0070 exige (o encerrar do papel é da 7.0). */
  async function encerrarPorSql(id: string): Promise<void> {
    const conexao = await bancada.pool.connect()
    try {
      await conexao.query('begin')
      await conexao.query("select set_config('educa.encerra_papel', 'sim', true)")
      await conexao.query("update atividade_aplicada set estado = 'encerrada', encerrada_em = now() where id = $1", [id])
      await conexao.query('commit')
    } finally {
      conexao.release()
    }
  }

  beforeAll(async () => {
    api = await subirApi(medidor.medidor, { ambiente: { LIMITE_REQ_USUARIO_MIN: '2000', LIMITE_REQ_ESCOLA_MIN: '2000' } }, linhasDeLog, TEST_APP_OPTIONS)
    rotas = rotasDaAtividade(api)
    a = await montarEscolaComAssistente(api, bancada)
    b = await montarEscolaComAssistente(api, bancada)
    ;[ana, bia] = (await alunosComSessao(bancada, a, a.turma, ['Aluna Sintética Ana', 'Aluna Sintética Bia'])) as [TestSessao, TestSessao]
    await alunosComSessao(bancada, a, a.outraTurma, ['Aluno Sintético do 2ºC Um', 'Aluno Sintético do 2ºC Dois'])
    await alunosComSessao(bancada, b, b.turma, ['Aluno Sintético da B Um'])
    segundoProfessor = await bancada.sessao(a.escolaId, 'professor')
    await vincularProfessor(bancada, a, segundoProfessor.usuarioId, a.turma, a.quimica)
    // A professora também dá Química no 2ºC: o código da folha de lá, na aplicação do 2ºB, é o caso "outra turma do professor".
    await vincularProfessor(bancada, a, a.professora.usuarioId, a.outraTurma, a.quimica)
  })

  afterAll(async () => {
    await api.app.close()
    await bancada.fechar()
  })

  describe('a gravação', () => {
    it('caminho feliz: `{ alunoId }`, a tentativa `papel` já iniciada e enviada, e as respostas na numeração original, com a professora da sessão como autora', async () => {
      const id = await aplicar()
      const resposta = await ler(a.professora, id, await codigoDe(id, ana), { marcas: MARCAS })
      expect(resposta.status).toBe(200)
      expect(leituraResponseSchema.parse(resposta.corpo)).toEqual({ alunoId: ana.usuarioId })
      expect(Object.keys(resposta.corpo)).toEqual(['alunoId'])
      const tentativas = await tentativasDe(id)
      expect(tentativas).toHaveLength(1)
      expect(tentativas[0]).toMatchObject({ aluno_id: ana.usuarioId, envio: 'papel', limite_base_em: null })
      expect(tentativas[0]?.iniciada_em).toBeInstanceOf(Date)
      expect(tentativas[0]?.enviada_em).toBeInstanceOf(Date)
      const gravadas = await respostasDe(id, ana)
      expect(semAutor(gravadas)).toEqual(GRAVADAS)
      expect(new Set(gravadas.map((linha) => linha.registrada_por))).toEqual(new Set([a.professora.usuarioId]))
      // Só a aluna da folha: a colega de turma não ganha tentativa nem resposta.
      expect(await respostasDe(id, bia)).toEqual([])
    })

    it('a origem acompanha a conferência: `conferida: true` grava `conferida`, `false` grava `leitura`, as duas na mesma folha', async () => {
      const id = await aplicar()
      const marcas = MARCAS.map((marca) => ({ ...marca, conferida: marca.posicao === 1 || marca.posicao === 3 }))
      expect((await ler(a.professora, id, await codigoDe(id, ana), { marcas })).status).toBe(200)
      // Posição 1 é a questão 2; a 3 é a questão 4.
      expect((await respostasDe(id, ana)).map((linha) => [linha.questao, linha.origem])).toEqual([
        [1, 'leitura'],
        [2, 'conferida'],
        [3, 'leitura'],
        [4, 'conferida'],
        [5, 'leitura'],
      ])
    })

    it('branco grava `alternativa` nula com a origem, sem `anulada`', async () => {
      const id = await aplicar()
      expect((await ler(a.professora, id, await codigoDe(id, ana), { marcas: MARCAS.map((marca) => (marca.posicao === 2 ? { ...marca, marca: 'branco' } : marca)) })).status).toBe(200)
      // Posição 2 é a questão 3.
      expect(semAutor(await respostasDe(id, ana))).toEqual(GRAVADAS.map((linha) => (linha.questao === 3 ? { ...linha, alternativa: null } : linha)))
    })

    it('anulada sem `conferida` é `400` e nada é gravado; com `conferida` grava `anulada` sem alternativa, com a origem `conferida`', async () => {
      const id = await aplicar()
      const codigo = await codigoDe(id, ana)
      const anulada = (conferida: boolean) => MARCAS.map((marca) => (marca.posicao === 4 ? { ...marca, marca: 'anulada', conferida } : marca))
      expect(erro(await ler(a.professora, id, codigo, { marcas: anulada(false) }))).toEqual({ status: 400, codigo: 'ENTRADA_INVALIDA' })
      expect(await tentativasDe(id)).toEqual([])
      expect(await respostasDe(id, ana)).toEqual([])
      expect((await ler(a.professora, id, codigo, { marcas: anulada(true) })).status).toBe(200)
      // Posição 4 é a questão 5.
      expect(semAutor(await respostasDe(id, ana))).toEqual(GRAVADAS.map((linha) => (linha.questao === 5 ? { ...linha, alternativa: null, anulada: true, origem: 'conferida' } : linha)))
    })

    it('a posição que a prova não tem é `400` e nada é gravado: a folha de 20 linhas serve a prova de 5 questões', async () => {
      const id = await aplicar()
      expect(erro(await ler(a.professora, id, await codigoDe(id, ana), { marcas: [...MARCAS, { posicao: 6, marca: 'A', conferida: false }] }))).toEqual({ status: 400, codigo: 'ENTRADA_INVALIDA' })
      expect(await tentativasDe(id)).toEqual([])
      expect(await respostasDe(id, ana)).toEqual([])
    })

    it('o corpo fora do contrato é `400` e nada é gravado: o autor no corpo, a posição repetida, a lista vazia, a letra que não existe', async () => {
      const id = await aplicar()
      const codigo = await codigoDe(id, ana)
      for (const [nome, corpo] of [
        ['o autor no corpo', { marcas: MARCAS, registradaPor: segundoProfessor.usuarioId }],
        ['a origem no corpo', { marcas: MARCAS, origem: 'manual' }],
        ['posição repetida', { marcas: [MARCAS[0], MARCAS[0]] }],
        ['lista vazia', { marcas: [] }],
        ['letra que não existe', { marcas: [{ posicao: 1, marca: 'E', conferida: false }] }],
        ['sem `conferida`', { marcas: [{ posicao: 1, marca: 'A' }] }],
      ] as const) expect([nome, erro(await ler(a.professora, id, codigo, corpo))]).toEqual([nome, { status: 400, codigo: 'ENTRADA_INVALIDA' }])
      expect(await tentativasDe(id)).toEqual([])
      expect(await respostasDe(id, ana)).toEqual([])
    })

    it('duas "Ana Souza" na turma: cada código grava no `alunoId` dela, e só nele', async () => {
      const [primeira, segunda] = (await alunosComSessao(bancada, a, a.turma, ['Ana Souza', 'Ana Souza'])) as [TestSessao, TestSessao]
      const id = await aplicar()
      const [codigoDaPrimeira, codigoDaSegunda] = [await codigoDe(id, primeira), await codigoDe(id, segunda)]
      expect(codigoDaPrimeira).not.toBe(codigoDaSegunda)
      const lida = await ler(a.professora, id, codigoDaSegunda, { marcas: MARCAS })
      expect(leituraResponseSchema.parse(lida.corpo).alunoId).toBe(segunda.usuarioId)
      expect(await respostasDe(id, primeira)).toEqual([])
      expect(semAutor(await respostasDe(id, segunda))).toEqual(GRAVADAS)
      expect(leituraResponseSchema.parse((await ler(a.professora, id, codigoDaPrimeira, { marcas: MARCAS })).corpo).alunoId).toBe(primeira.usuarioId)
      expect((await tentativasDe(id)).map((tentativa) => tentativa.aluno_id).sort()).toEqual([primeira.usuarioId, segunda.usuarioId].sort())
    })

    it('a segunda professora da turma e da disciplina lê, e é ela a autora; o `registrada_por` nunca vem do corpo', async () => {
      const id = await aplicar()
      expect((await ler(segundoProfessor, id, await codigoDe(id, ana), { marcas: MARCAS })).status).toBe(200)
      expect(new Set((await respostasDe(id, ana)).map((linha) => linha.registrada_por))).toEqual(new Set([segundoProfessor.usuarioId]))
    })
  })

  describe('a leitura repetida e a diferente', () => {
    it('o mesmo `PUT` duas vezes: `200` nas duas, uma tentativa, as respostas como estavam e nenhuma auditoria', async () => {
      const id = await aplicar()
      const codigo = await codigoDe(id, ana)
      expect((await ler(a.professora, id, codigo, { marcas: MARCAS })).status).toBe(200)
      const antes = await respostasDe(id, ana)
      const segunda = await ler(a.professora, id, codigo, { marcas: MARCAS })
      expect(segunda.status).toBe(200)
      expect(leituraResponseSchema.parse(segunda.corpo)).toEqual({ alunoId: ana.usuarioId })
      expect(await tentativasDe(id)).toHaveLength(1)
      expect(await respostasDe(id, ana)).toEqual(antes)
      expect(await auditoriasDe(id)).toEqual([])
    })

    it('as mesmas marcas com a `conferida` diferente e em outra ordem: `200`, nada muda, nem a origem nem a autora', async () => {
      const id = await aplicar()
      const codigo = await codigoDe(id, ana)
      expect((await ler(a.professora, id, codigo, { marcas: MARCAS })).status).toBe(200)
      const antes = await respostasDe(id, ana)
      const outraConferencia = [...MARCAS].reverse().map((marca) => ({ ...marca, conferida: true }))
      expect((await ler(segundoProfessor, id, codigo, { marcas: outraConferencia })).status).toBe(200)
      expect(await respostasDe(id, ana)).toEqual(antes)
      expect(new Set((await respostasDe(id, ana)).map((linha) => [linha.origem, linha.registrada_por].join()))).toEqual(new Set([['leitura', a.professora.usuarioId].join()]))
      expect(await auditoriasDe(id)).toEqual([])
    })

    it('as mesmas marcas com `substituir: true`: nada muda e nenhuma auditoria nasce', async () => {
      const id = await aplicar()
      const codigo = await codigoDe(id, ana)
      await ler(a.professora, id, codigo, { marcas: MARCAS })
      const antes = await respostasDe(id, ana)
      expect((await ler(a.professora, id, codigo, { marcas: MARCAS, substituir: true })).status).toBe(200)
      expect(await respostasDe(id, ana)).toEqual(antes)
      expect(await auditoriasDe(id)).toEqual([])
    })

    it('outra letra sem `substituir`: `409` com as marcas gravadas na posição do caderno, as da primeira leitura, e nada muda', async () => {
      const id = await aplicar()
      const codigo = await codigoDe(id, ana)
      expect((await ler(a.professora, id, codigo, { marcas: MARCAS })).status).toBe(200)
      const antes = await respostasDe(id, ana)
      const outra = await ler(a.professora, id, codigo, { marcas: comAPosicao1('B') })
      expect(outra.status).toBe(409)
      const lido = leituraDiferenteResponseSchema.parse(outra.corpo)
      expect(lido.erro.codigo).toBe('LEITURA_DIFERENTE')
      // Na posição do caderno (1 a 5, como a folha), e não na numeração original (a questão 1 é a posição 5): a posição 1 é a letra A da primeira leitura.
      expect(lido.erro.marcas).toEqual(semConferida(MARCAS))
      expect(await respostasDe(id, ana)).toEqual(antes)
      expect(await auditoriasDe(id)).toEqual([])
      // Também a posição que a segunda leitura não trouxe conta: marcas a menos é outra leitura.
      expect((await ler(a.professora, id, codigo, { marcas: MARCAS.slice(0, 4) })).status).toBe(409)
      expect(await respostasDe(id, ana)).toEqual(antes)
    })

    it('outra letra com `substituir`: troca as respostas, e audita o aluno como alvo, sem letras, com a professora como autora; ler a troca de novo não audita outra vez', async () => {
      const id = await aplicar()
      const codigo = await codigoDe(id, ana)
      await ler(a.professora, id, codigo, { marcas: MARCAS })
      const trocada = await ler(segundoProfessor, id, codigo, { marcas: comAPosicao1('B').map((marca) => (marca.posicao === 3 ? { ...marca, conferida: true } : marca)), substituir: true })
      expect(trocada.status).toBe(200)
      expect(leituraResponseSchema.parse(trocada.corpo)).toEqual({ alunoId: ana.usuarioId })
      // Posição 1 é a questão 2: a letra B é a alternativa original 3. A posição 3 (questão 4) agora é `conferida`, e a autora é a segunda professora, em todas.
      const depois = await respostasDe(id, ana)
      expect(semAutor(depois)).toEqual(GRAVADAS.map((linha) => (linha.questao === 2 ? { ...linha, alternativa: 3 } : linha.questao === 4 ? { ...linha, origem: 'conferida' } : linha)))
      expect(new Set(depois.map((linha) => linha.registrada_por))).toEqual(new Set([segundoProfessor.usuarioId]))
      expect(await tentativasDe(id)).toHaveLength(1)
      const registros = await auditoriasDe(id)
      expect(registros).toEqual([{ acao: 'prova_papel.leitura_substituida', entidade: 'usuario', entidade_id: ana.usuarioId, autor_usuario_id: segundoProfessor.usuarioId, antes: null, depois: { atividadeAplicadaId: id } }])
      // Sem letra, posição, questão nem origem em nenhum lugar do registro.
      expect(JSON.stringify(registros)).not.toMatch(/marca|posicao|questao|alternativa|origem|conferida/i)
      // A troca repetida é a mesma leitura: nada muda e nada é auditado de novo.
      expect((await ler(a.professora, id, codigo, { marcas: comAPosicao1('B'), substituir: true })).status).toBe(200)
      expect(await auditoriasDe(id)).toHaveLength(1)
    })

    it('a troca que tira uma questão: a resposta que a leitura nova não traz não fica com a letra antiga', async () => {
      const id = await aplicar()
      const codigo = await codigoDe(id, ana)
      await ler(a.professora, id, codigo, { marcas: MARCAS })
      expect((await ler(a.professora, id, codigo, { marcas: MARCAS.slice(0, 3), substituir: true })).status).toBe(200)
      // As posições 1 a 3 são as questões 2, 3 e 4.
      expect((await respostasDe(id, ana)).map((linha) => linha.questao)).toEqual([2, 3, 4])
    })

    it('a troca só mexe nas respostas da aluna desta aplicação: a colega da mesma prova e a mesma aluna em outra prova ficam como estavam', async () => {
      const id = await aplicar()
      const outra = await aplicar()
      for (const [aplicacao, aluna] of [[id, ana], [id, bia], [outra, ana]] as const) expect((await ler(a.professora, aplicacao, await codigoDe(aplicacao, aluna), { marcas: MARCAS })).status).toBe(200)
      const [daColega, daOutraProva] = [await respostasDe(id, bia), await respostasDe(outra, ana)]
      expect((await ler(a.professora, id, await codigoDe(id, ana), { marcas: comAPosicao1('D'), substituir: true })).status).toBe(200)
      // A posição 1 é a questão 2: a letra D é a alternativa original 1.
      expect(semAutor(await respostasDe(id, ana))).toEqual(GRAVADAS.map((linha) => (linha.questao === 2 ? { ...linha, alternativa: 1 } : linha)))
      expect(await respostasDe(id, bia)).toEqual(daColega)
      expect(await respostasDe(outra, ana)).toEqual(daOutraProva)
      expect(await tentativasDe(outra)).toHaveLength(1)
    })

    it('a resposta do `PUT` não fica em cache: `no-store` no `200` e no `409`', async () => {
      const id = await aplicar()
      const codigo = await codigoDe(id, ana)
      const pedir = async (corpo: unknown) => fetch(`${api.url}/v1/atividades-aplicadas/${id}/papel/leituras/${codigo}`, { method: 'PUT', headers: { Authorization: `Bearer ${await a.professora.tokenNovo()}`, 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) })
      const [primeira, diferente] = [await pedir({ marcas: MARCAS }), await pedir({ marcas: comAPosicao1('B') })]
      expect([primeira.status, diferente.status]).toEqual([200, 409])
      expect([primeira.headers.get('cache-control'), diferente.headers.get('cache-control')]).toEqual(['no-store', 'no-store'])
    })

    it('o `200` e o `409` não trazem versão, ordem, gabarito, explicação, origem nem numeração original, em nenhum fundo', async () => {
      const id = await aplicar()
      const codigo = await codigoDe(id, ana)
      const primeira = await ler(a.professora, id, codigo, { marcas: MARCAS })
      const diferente = await ler(a.professora, id, codigo, { marcas: comAPosicao1('C') })
      for (const resposta of [primeira, diferente]) {
        expect(JSON.stringify(resposta.corpo)).not.toMatch(/versao|versoes|ordem|gabarito|explica|origem|questao|alternativa|registrada|conferida/i)
      }
      expect(Object.keys(diferente.corpo.erro ?? {}).sort()).toEqual(['codigo', 'marcas', 'mensagem', 'requisicaoId'])
    })
  })

  describe('as cinco recusas, de corpo igual ao do código que não existe', () => {
    /** Nenhuma tentativa nem resposta nasce em nenhuma aplicação da escola A (o que já havia é lido antes e comparado depois). */
    const gravacaoDaEscola = async () => ({
      tentativas: Number((await sql<{ total: string }>('select count(*) as total from tentativa_atividade where escola_id = $1', [a.escolaId]))[0]?.total),
      respostas: Number((await sql<{ total: string }>('select count(*) as total from resposta_atividade where escola_id = $1', [a.escolaId]))[0]?.total),
    })

    it('o código de outra prova da turma, o de outra turma da professora, o da escola B, o substituído e o da prova encerrada: `404` com o corpo inteiro igual ao do inexistente, e nada gravado', async () => {
      const id = await aplicar()
      const outraDaTurma = await aplicar()
      const doDois = await aplicar(a.professora, a, a.outraTurma)
      const daB = await aplicar(b.professora, b)
      const encerrada = await aplicar()
      const reimpressa = await aplicar()
      const [alunoDoDois] = await sql<{ aluno_id: string }>('select aluno_id from folha_resposta where atividade_aplicada_id = $1 and substituida_em is null order by aluno_id limit 1', [doDois])
      const [alunoDaB] = await sql<{ aluno_id: string }>('select aluno_id from folha_resposta where atividade_aplicada_id = $1 and substituida_em is null order by aluno_id limit 1', [daB])
      const codigoDoDois = (await sql<{ codigo: string }>('select codigo from folha_resposta where atividade_aplicada_id = $1 and aluno_id = $2 and substituida_em is null', [doDois, alunoDoDois?.aluno_id]))[0]?.codigo as string
      const codigoDaB = (await sql<{ codigo: string }>('select codigo from folha_resposta where atividade_aplicada_id = $1 and aluno_id = $2 and substituida_em is null', [daB, alunoDaB?.aluno_id]))[0]?.codigo as string
      const codigoSubstituido = await codigoDe(reimpressa, ana)
      expect((await reimprimir(reimpressa, ana.usuarioId)).status).toBe(201)
      const codigoDaEncerrada = await codigoDe(encerrada, ana)
      await encerrarPorSql(encerrada)
      // A folha ativa e o código certo: é a prova encerrada que recusa, e não a falta da folha.
      expect(await sql('select 1 from folha_resposta where atividade_aplicada_id = $1 and codigo = $2 and substituida_em is null', [encerrada, codigoDaEncerrada])).toHaveLength(1)

      const antes = await gravacaoDaEscola()
      const inexistente = await ler(a.professora, id, '0123456789AB', { marcas: MARCAS })
      expect(erro(inexistente)).toEqual(NAO_E_DESTA_PROVA)
      const recusas: Array<[string, RespostaHttp]> = [
        ['o código de outra prova da turma', await ler(a.professora, id, await codigoDe(outraDaTurma, ana), { marcas: MARCAS })],
        ['o código de outra turma da professora', await ler(a.professora, id, codigoDoDois, { marcas: MARCAS })],
        ['o código da escola B', await ler(a.professora, id, codigoDaB, { marcas: MARCAS })],
        ['o código substituído pela reimpressão', await ler(a.professora, reimpressa, codigoSubstituido, { marcas: MARCAS })],
        ['o código certo de uma prova encerrada', await ler(a.professora, encerrada, codigoDaEncerrada, { marcas: MARCAS })],
        ['o código fora do formato', await ler(a.professora, id, 'curto', { marcas: MARCAS })],
        ['o código em minúsculas', await ler(a.professora, id, '0123456789ab', { marcas: MARCAS })],
      ]
      for (const [nome, resposta] of recusas) expect([nome, semRequisicao(resposta)]).toEqual([nome, semRequisicao(inexistente)])
      expect(await gravacaoDaEscola()).toEqual(antes)
      // O controle: o código certo da prova que a professora alcança grava.
      expect((await ler(a.professora, id, await codigoDe(id, ana), { marcas: MARCAS })).status).toBe(200)
    })

    it('a aplicação que não existe é o `404` de não encontrada, e o código certo numa aplicação que não é a dele é o mesmo da folha que não é desta prova', async () => {
      const id = await aplicar()
      const outra = await aplicar()
      expect(erro(await ler(a.professora, '00000000-0000-4000-8000-000000000000', await codigoDe(id, ana), { marcas: MARCAS }))).toEqual(NAO_ENCONTRADO)
      expect(erro(await ler(a.professora, 'nao-e-um-uuid', await codigoDe(id, ana), { marcas: MARCAS }))).toEqual(NAO_ENCONTRADO)
      expect(erro(await ler(a.professora, outra, await codigoDe(id, ana), { marcas: MARCAS }))).toEqual(NAO_E_DESTA_PROVA)
      expect(await tentativasDe(id)).toEqual([])
      expect(await tentativasDe(outra)).toEqual([])
    })

    it('o transferido depois da prova (vínculo encerrado na turma, aberto noutra) grava pela folha ativa, e a professora da turma nova não alcança a tentativa', async () => {
      const [transferido] = (await alunosComSessao(bancada, a, a.turma, ['Aluno Sintético Transferido Da Leitura'])) as [TestSessao]
      const id = await aplicar()
      const codigo = await codigoDe(id, transferido)
      await sql(`update vinculo set estado = 'encerrado', motivo_encerramento = 'desligamento', encerrado_em = now() where escola_id = $1 and usuario_id = $2 and turma_id = $3`, [a.escolaId, transferido.usuarioId, a.turma])
      await sql(
        `insert into vinculo (escola_id, ano_letivo_id, usuario_id, turma_id, papel, estado, criado_por, decidido_em) values ($1, $2, $3, $4, 'aluno', 'confirmado', $5, now())`,
        [a.escolaId, a.anoLetivoId, transferido.usuarioId, a.outraTurma, a.coordenacao.usuarioId],
      )
      expect((await ler(a.professora, id, codigo, { marcas: MARCAS })).status).toBe(200)
      expect(semAutor(await respostasDe(id, transferido))).toEqual(GRAVADAS)
      // A professora que só tem a turma nova (a `colega`, do 2ºC) não alcança a aplicação do 2ºB: a leitura é `404`, igual ao inexistente.
      expect(erro(await ler(a.colega, id, codigo, { marcas: comAPosicao1('D') }))).toEqual(NAO_ENCONTRADO)
      expect(semAutor(await respostasDe(id, transferido))).toEqual(GRAVADAS)
      // E a lista das folhas, na mão dela, é o mesmo `404` e não leva o aluno: a turma nova não alcança a aplicação nem a tentativa.
      const lista = await rotas.pedir(a.colega, 'GET', `/v1/atividades-aplicadas/${id}/papel/folhas`)
      expect(erro(lista)).toEqual(NAO_ENCONTRADO)
      expect(JSON.stringify(lista.corpo)).not.toContain(transferido.usuarioId)
      // O código também não: é de 12 caracteres e não cabe num UUID, então a ausência é dele.
      expect(JSON.stringify(lista.corpo)).not.toContain(codigo)
    })

    it('o aluno que saiu antes do dia, com folha do aplicar, tem a leitura gravada', async () => {
      const [saiu] = (await alunosComSessao(bancada, a, a.turma, ['Aluno Sintético Que Saiu Antes Do Dia'])) as [TestSessao]
      const id = await aplicar()
      await sql(`update vinculo set estado = 'encerrado', motivo_encerramento = 'desligamento', encerrado_em = now() where escola_id = $1 and usuario_id = $2 and turma_id = $3`, [a.escolaId, saiu.usuarioId, a.turma])
      const resposta = await ler(a.professora, id, await codigoDe(id, saiu), { marcas: MARCAS })
      expect(resposta.status).toBe(200)
      expect(leituraResponseSchema.parse(resposta.corpo).alunoId).toBe(saiu.usuarioId)
    })

    it('a ordem da versão que não é uma ordem de verdade, ou que é nula, é defeito dos dados: `500`, nada gravado, e a leitura não entra na métrica como recusa', async () => {
      for (const [nome, ordem] of [
        ['uma ordem que não é uma ordem', JSON.stringify({ questoes: 'não é uma lista' })],
        ['o `null` do JSON', 'null'],
      ] as const) {
        const id = await aplicar()
        const codigo = await codigoDe(id, ana)
        await sql('update versao_da_prova set ordem = $2::jsonb where atividade_aplicada_id = $1', [id, ordem])
        const antes = await leituraEm('recusada')
        const linhas = linhasDeLog.length
        const resposta = await ler(a.professora, id, codigo, { marcas: MARCAS })
        expect([nome, erro(resposta)]).toEqual([nome, { status: 500, codigo: 'ERRO_INTERNO' }])
        expect(JSON.stringify(resposta.corpo)).not.toMatch(/ordem|questoes|zod|issues/i)
        // O defeito é o do dado, e o log diz de que tipo: a `InvariantException` que as guardas lançam, e não um `TypeError` de quem usou a ordem sem conferir.
        const doErro = linhasDeLog.slice(linhas).filter((linha) => linha.includes('"evento":"http.erro"')).join('\n')
        expect([nome, doErro.includes('"tipo":"InvariantException"'), doErro.includes('TypeError')]).toEqual([nome, true, false])
        expect(await tentativasDe(id)).toEqual([])
        expect(await respostasDe(id, ana)).toEqual([])
        expect(await leituraEm('recusada')).toBe(antes)
      }
    })

    it('a virada do ano com a prova aberta: `404`, e nada é gravado', async () => {
      const id = await aplicar()
      const codigo = await codigoDe(id, ana)
      // O corpo do `404` de uma aplicação que não existe, tirado antes da virada: o do ano encerrado não pode dizer mais que ele.
      const inexistente = await ler(a.professora, '00000000-0000-4000-8000-000000000000', codigo, { marcas: MARCAS })
      expect(erro(inexistente)).toEqual(NAO_ENCONTRADO)
      const situacao = (await sql<{ situacao: string }>('select situacao from ano_letivo where id = $1', [a.anoLetivoId]))[0]?.situacao
      await sql("update ano_letivo set situacao = 'encerrado' where id = $1", [a.anoLetivoId])
      try {
        const recusada = await ler(a.professora, id, codigo, { marcas: MARCAS })
        expect(semRequisicao(recusada)).toEqual(semRequisicao(inexistente))
      } finally {
        await sql('update ano_letivo set situacao = $2 where id = $1', [a.anoLetivoId, situacao])
      }
      expect(await tentativasDe(id)).toEqual([])
      expect(await respostasDe(id, ana)).toEqual([])
    })
  })

  describe('a métrica e o log', () => {
    it('cada leitura conta um resultado com `escola_id` e `resultado`: gravada, repetida, substituida, diferente e recusada', async () => {
      const antes = { gravada: await leituraEm('gravada'), repetida: await leituraEm('repetida'), substituida: await leituraEm('substituida'), diferente: await leituraEm('diferente'), recusada: await leituraEm('recusada') }
      const id = await aplicar()
      const codigo = await codigoDe(id, ana)
      await ler(a.professora, id, codigo, { marcas: MARCAS })
      await ler(a.professora, id, codigo, { marcas: MARCAS })
      await ler(a.professora, id, codigo, { marcas: comAPosicao1('B') })
      await ler(a.professora, id, codigo, { marcas: comAPosicao1('B'), substituir: true })
      await ler(a.professora, id, '0123456789AB', { marcas: MARCAS })
      await ler(a.professora, id, codigo, { marcas: [{ posicao: 9, marca: 'A', conferida: false }] })
      expect({ gravada: await leituraEm('gravada'), repetida: await leituraEm('repetida'), substituida: await leituraEm('substituida'), diferente: await leituraEm('diferente'), recusada: await leituraEm('recusada') }).toEqual({
        gravada: antes.gravada + 1,
        repetida: antes.repetida + 1,
        substituida: antes.substituida + 1,
        diferente: antes.diferente + 1,
        // O código que não existe e a posição que a prova não tem.
        recusada: antes.recusada + 2,
      })
      // A métrica não leva o código nem a aplicação como rótulo.
      const rotulos = (await medidor.pontos(METRICS.leituraDaFolhaDoPapel)).flatMap((ponto) => Object.keys(ponto.atributos))
      expect(new Set(rotulos)).toEqual(new Set([ROTULO_ESCOLA, 'resultado']))
    })

    it('o log leva só os ids e o resultado: nem nome, nem o código da folha, nem as marcas', async () => {
      const id = await aplicar()
      const codigo = await codigoDe(id, ana)
      const antes = linhasDeLog.length
      await ler(a.professora, id, codigo, { marcas: MARCAS })
      await ler(a.professora, id, codigo, { marcas: comAPosicao1('B') })
      const novas = linhasDeLog.slice(antes)
      const daLeitura = novas.filter((linha) => linha.includes('"prova_papel.leitura"'))
      expect(daLeitura).toHaveLength(1)
      const linha = JSON.parse(daLeitura[0] as string) as Record<string, unknown>
      expect(linha).toMatchObject({ evento: 'prova_papel.leitura', escolaId: a.escolaId, aplicacaoId: id, alunoId: ana.usuarioId, tipo: 'gravada' })
      const texto = novas.join('\n')
      // O código de 12 caracteres não cabe num UUID: se ele aparece, aparece como ele mesmo.
      for (const proibido of [codigo, 'Aluna Sintética Ana', 'Aluna Sintética Bia', NOME_DA_PROFESSORA_DE_TESTE]) expect(texto, proibido).not.toContain(proibido)
      expect(texto).not.toMatch(/"marcas?"|"posicao"/)
    })
  })

  describe('as corridas (Tech Spec §7c): a leitura, a outra leitura e a reimpressão', () => {
    async function paradaNaTentativa(id: string): Promise<WriteBlockTrigger> {
      const parada = new WriteBlockTrigger(bancada.pool, { tabela: 'tentativa_atividade', evento: 'insert', quando: `new.atividade_aplicada_id = '${id}'` })
      await parada.armar()
      return parada
    }

    it('leitura × leitura, letras diferentes: a segunda espera a primeira, e é `409` com as marcas dela; uma tentativa só', async () => {
      const id = await aplicar()
      const codigo = await codigoDe(id, ana)
      const parada = await paradaNaTentativa(id)
      let primeira: Promise<RespostaHttp> | undefined
      let segunda: Promise<RespostaHttp> | undefined
      try {
        primeira = ler(a.professora, id, codigo, { marcas: MARCAS })
        await parada.esperarParadas(1)
        segunda = ler(segundoProfessor, id, codigo, { marcas: comAPosicao1('B') })
        // A segunda está na fila da trava da folha: sem ela, passaria direto pela aplicação e gravaria a tentativa por cima.
        await esperarNaTrava(bancada.pool, '%folha_resposta%')
      } finally {
        await parada.desarmar()
      }
      expect((await primeira).status).toBe(200)
      const daSegunda = await segunda
      expect(daSegunda.status).toBe(409)
      expect(leituraDiferenteResponseSchema.parse(daSegunda.corpo).erro.marcas).toEqual(semConferida(MARCAS))
      expect(await tentativasDe(id)).toHaveLength(1)
      expect(semAutor(await respostasDe(id, ana))).toEqual(GRAVADAS)
      expect(new Set((await respostasDe(id, ana)).map((linha) => linha.registrada_por))).toEqual(new Set([a.professora.usuarioId]))
    })

    it('leitura × leitura, as mesmas letras: as duas são `200`, uma tentativa e as respostas da primeira', async () => {
      const id = await aplicar()
      const codigo = await codigoDe(id, ana)
      const parada = await paradaNaTentativa(id)
      let primeira: Promise<RespostaHttp> | undefined
      let segunda: Promise<RespostaHttp> | undefined
      try {
        primeira = ler(a.professora, id, codigo, { marcas: MARCAS })
        await parada.esperarParadas(1)
        segunda = ler(segundoProfessor, id, codigo, { marcas: MARCAS.map((marca) => ({ ...marca, conferida: true })) })
        await esperarNaTrava(bancada.pool, '%folha_resposta%')
      } finally {
        await parada.desarmar()
      }
      expect([(await primeira).status, (await segunda).status]).toEqual([200, 200])
      expect(await tentativasDe(id)).toHaveLength(1)
      expect(await respostasDe(id, ana)).toHaveLength(5)
      expect(semAutor(await respostasDe(id, ana))).toEqual(GRAVADAS)
      expect(await auditoriasDe(id)).toEqual([])
    })

    it('reimpressão antes da leitura: a leitura com o código antigo espera, depois é `404`, e nada é gravado', async () => {
      const id = await aplicar()
      const antigo = await codigoDe(id, ana)
      const parada = new WriteBlockTrigger(bancada.pool, { tabela: 'folha_resposta', evento: 'update', quando: `new.atividade_aplicada_id = '${id}'` })
      await parada.armar()
      let reimpressao: Promise<RespostaHttp> | undefined
      let leitura: Promise<RespostaHttp> | undefined
      try {
        reimpressao = reimprimir(id, ana.usuarioId)
        await parada.esperarParadas(1)
        leitura = ler(a.professora, id, antigo, { marcas: MARCAS })
        // Dois na trava: a reimpressão, parada no gatilho do `update` da folha, e a leitura, esperando a linha que a reimpressão segura.
        await esperarNaTrava(bancada.pool, '%folha_resposta%', 2)
      } finally {
        await parada.desarmar()
      }
      expect((await reimpressao).status).toBe(201)
      expect(erro(await leitura)).toEqual(NAO_E_DESTA_PROVA)
      expect(await tentativasDe(id)).toEqual([])
      expect(await respostasDe(id, ana)).toEqual([])
      // O código novo é o que vale agora.
      expect((await ler(a.professora, id, await codigoDe(id, ana), { marcas: MARCAS })).status).toBe(200)
    })

    it('leitura antes da reimpressão: a reimpressão espera a leitura, vale, e a tentativa fica', async () => {
      const id = await aplicar()
      const antigo = await codigoDe(id, ana)
      const parada = await paradaNaTentativa(id)
      let leitura: Promise<RespostaHttp> | undefined
      let reimpressao: Promise<RespostaHttp> | undefined
      try {
        leitura = ler(a.professora, id, antigo, { marcas: MARCAS })
        await parada.esperarParadas(1)
        reimpressao = reimprimir(id, ana.usuarioId)
        await esperarNaTrava(bancada.pool, '%folha_resposta%')
      } finally {
        await parada.desarmar()
      }
      expect((await leitura).status).toBe(200)
      const nova = await reimpressao
      expect(nova.status).toBe(201)
      expect(nova.corpo['codigo']).toBe(await codigoDe(id, ana))
      expect(nova.corpo['codigo']).not.toBe(antigo)
      expect(await tentativasDe(id)).toHaveLength(1)
      expect(semAutor(await respostasDe(id, ana))).toEqual(GRAVADAS)
      // O código antigo já não lê.
      expect(erro(await ler(a.professora, id, antigo, { marcas: MARCAS }))).toEqual(NAO_E_DESTA_PROVA)
    })
  })
})
