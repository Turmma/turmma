import { leituraDiferenteResponseSchema } from '@educa/shared'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { MedidorDeTeste } from '../../../../../tools/testes/metricas.ts'
import { alunosComSessao, criarAtividade, rotasDaAtividade, type RotasDaAtividade } from '../../../test/atividade.fixture.js'
import { montarEscolaComAssistente, vincularProfessor, type EscolaComAssistente } from '../../../test/escola-assistente.fixture.js'
import { SessaoFixtures, type TestSessao } from '../../../test/sessao.fixture.js'
import { subirApi, type RespostaHttp, type TestApi } from '../../../test/test-api.js'
import { TEST_APP_OPTIONS } from '../../../test/test-config.js'
import { esperarNaTrava, WriteBlockTrigger } from '../../../test/write-block-trigger.js'

/**
 * O lançamento à mão e o desfazer (prova-no-papel, 6.0; RF12; Tech Spec §3, §4, §5 passo 5, §6, §7 e §7c): as letras na posição do caderno levadas à numeração original, com a origem `manual` e a sessão como autora; as mesmas marcas não mudam nada; outras pedem
 * `substituir`, que é auditado; o desfazer apaga a tentativa e a folha lê de novo; os dois exigem a folha ativa e a prova aberta; e as corridas com a leitura e entre si. O isolamento (a escola B, os vínculos, a coordenação) está em
 * `prova-no-papel-isolamento.int.test.ts`; a leitura, em `leituras.int.test.ts`.
 *
 * A prova de cada caso é de **uma versão só, com a ordem posta à mão** (a posição 1 é a questão 2, e cada questão tem as alternativas numa ordem que não é a original nem a de outra), como a da leitura: a conta da posição e a da letra aparecem erradas, cada
 * uma, numa linha gravada, e o resultado esperado está escrito por extenso. O caso das folhas trocadas usa duas versões.
 */
describe('o lançamento à mão e o desfazer da prova no papel', () => {
  const bancada = new SessaoFixtures()
  const medidor = new MedidorDeTeste()
  const linhasDeLog: string[] = []
  let api: TestApi
  let rotas: RotasDaAtividade
  let a: EscolaComAssistente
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
  /** A segunda versão (o caso das folhas trocadas): outra ordem de questões e outra de letras em cada uma. */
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
  /** A, B, C, D, A nas posições 1 a 5. */
  const MARCAS: MarcaLancada[] = [
    { posicao: 1, marca: 'A' },
    { posicao: 2, marca: 'B' },
    { posicao: 3, marca: 'C' },
    { posicao: 4, marca: 'D' },
    { posicao: 5, marca: 'A' },
  ]
  /** O que `MARCAS` vira na numeração original da versão 1, escrito à mão: pos 1 A → q2 (2,3,0,1)[0] = 2; pos 2 B → q3 (3,0,1,2)[1] = 0; pos 3 C → q4 (3,2,1,0)[2] = 1; pos 4 D → q5 (0,2,1,3)[3] = 3; pos 5 A → q1 (1,2,3,0)[0] = 1. */
  const GRAVADAS = [
    { questao: 1, alternativa: 1, anulada: false },
    { questao: 2, alternativa: 2, anulada: false },
    { questao: 3, alternativa: 0, anulada: false },
    { questao: 4, alternativa: 1, anulada: false },
    { questao: 5, alternativa: 3, anulada: false },
  ]
  /** O mesmo que a anterior na versão 2: pos 1 A → q5 (3,0,2,1)[0] = 3; pos 2 B → q4 (2,1,0,3)[1] = 1; pos 3 C → q3 (1,0,3,2)[2] = 3; pos 4 D → q2 (0,3,2,1)[3] = 1; pos 5 A → q1 (3,2,1,0)[0] = 3. */
  const GRAVADAS_DA_VERSAO_2 = [
    { questao: 1, alternativa: 3, anulada: false },
    { questao: 2, alternativa: 1, anulada: false },
    { questao: 3, alternativa: 3, anulada: false },
    { questao: 4, alternativa: 1, anulada: false },
    { questao: 5, alternativa: 3, anulada: false },
  ]
  const comAPosicao1 = (marca: string, marcas: readonly MarcaLancada[] = MARCAS): MarcaLancada[] => marcas.map((item) => (item.posicao === 1 ? { ...item, marca } : item))
  const comConferida = (marcas: readonly MarcaLancada[]) => marcas.map((marca) => ({ ...marca, conferida: false }))
  const NAO_E_DESTA_PROVA = { status: 404, codigo: 'FOLHA_NAO_E_DESTA_PROVA' }
  const NAO_ENCONTRADO = { status: 404, codigo: 'NAO_ENCONTRADO' }

  const sql = async <Registro extends Record<string, unknown>>(texto: string, valores: unknown[] = []): Promise<Registro[]> => (await bancada.pool.query(texto, valores)).rows as Registro[]
  const erro = (resposta: RespostaHttp) => ({ status: resposta.status, codigo: resposta.corpo.erro?.codigo })

  /** Aplica no papel, numa versão só e na ordem original, e põe a `ORDEM` da versão por SQL. Um artefato novo a cada vez (a mesma aberta duas vezes na turma é `CONFLITO`). */
  async function aplicar(versoes: 1 | 2 = 1): Promise<string> {
    const abre = new Date(Date.now() + 24 * 60 * MIN)
    const resposta = await rotas.aplicar(a.professora, {
      artefatoId: await criarAtividade(bancada, a, { turmaId: a.turma }),
      turmaId: a.turma,
      avaliativa: true,
      modo: 'papel_foto',
      versoes,
      janela: { abreEm: abre.toISOString(), fechaEm: new Date(abre.getTime() + 90 * MIN).toISOString() },
      embaralhar: { questoes: versoes > 1, alternativas: false },
    })
    if (resposta.status !== 201) throw new Error(`prova no papel não aplicada: ${String(resposta.status)} ${resposta.corpo.erro?.codigo ?? ''}`)
    const id = resposta.corpo['id'] as string
    await sql('update versao_da_prova set ordem = $2 where atividade_aplicada_id = $1 and numero = 1', [id, JSON.stringify(ORDEM)])
    if (versoes === 2) await sql('update versao_da_prova set ordem = $2 where atividade_aplicada_id = $1 and numero = 2', [id, JSON.stringify(ORDEM_DA_VERSAO_2)])
    return id
  }

  const codigoDe = async (id: string, alunoId: string): Promise<string> => {
    const [folha] = await sql<{ codigo: string }>('select codigo from folha_resposta where atividade_aplicada_id = $1 and aluno_id = $2 and substituida_em is null', [id, alunoId])
    if (folha === undefined) throw new Error('aluno sem folha ativa')
    return folha.codigo
  }
  const lancar = (sessao: TestSessao, id: string, alunoId: string, corpo: unknown) => rotas.pedir(sessao, 'PUT', `/v1/atividades-aplicadas/${id}/papel/alunos/${alunoId}/respostas`, corpo)
  const desfazer = (sessao: TestSessao, id: string, alunoId: string) => rotas.pedir(sessao, 'DELETE', `/v1/atividades-aplicadas/${id}/papel/alunos/${alunoId}/respostas`)
  const ler = (sessao: TestSessao, id: string, codigo: string, corpo: unknown) => rotas.pedir(sessao, 'PUT', `/v1/atividades-aplicadas/${id}/papel/leituras/${codigo}`, corpo)
  const reimprimir = (id: string, alunoId: string) => rotas.pedir(a.professora, 'POST', `/v1/atividades-aplicadas/${id}/papel/folhas/${alunoId}/reimpressao`, {})
  const respostasDe = (id: string, alunoId: string) =>
    sql<{ questao: number; alternativa: number | null; anulada: boolean; origem: string; registrada_por: string }>(
      'select questao, alternativa, anulada, origem, registrada_por from resposta_atividade where atividade_aplicada_id = $1 and aluno_id = $2 order by questao',
      [id, alunoId],
    )
  const semOrigem = (linhas: Array<{ questao: number; alternativa: number | null; anulada: boolean }>) => linhas.map(({ questao, alternativa, anulada }) => ({ questao, alternativa, anulada }))
  const origensDe = (linhas: Array<{ origem: string }>) => new Set(linhas.map((linha) => linha.origem))
  const tentativasDe = (id: string) => sql<{ aluno_id: string; envio: string; iniciada_em: Date; enviada_em: Date | null; limite_base_em: Date | null }>('select aluno_id, envio, iniciada_em, enviada_em, limite_base_em from tentativa_atividade where atividade_aplicada_id = $1', [id])
  /** Toda ação `prova_papel.*` da escola desde que a prova foi aplicada, de qualquer aluno e com o `depois` que tiver: o registro indevido não escapa por ter outra forma. Os casos rodam um depois do outro, e cada um aplica a sua prova. */
  const auditoriasDe = (id: string) =>
    sql<{ acao: string; entidade: string; entidade_id: string; autor_usuario_id: string; antes: unknown; depois: Record<string, unknown> | null }>(
      `select acao, entidade, entidade_id, autor_usuario_id, antes, depois from auditoria where escola_id = $1 and acao like 'prova_papel.%' and em >= (select aplicada_em from atividade_aplicada where id = $2) order by em`,
      [a.escolaId, id],
    )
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
  const transferir = async (aluno: TestSessao): Promise<void> => {
    await sql(`update vinculo set estado = 'encerrado', motivo_encerramento = 'desligamento', encerrado_em = now() where escola_id = $1 and usuario_id = $2 and turma_id = $3`, [a.escolaId, aluno.usuarioId, a.turma])
    await sql(
      `insert into vinculo (escola_id, ano_letivo_id, usuario_id, turma_id, papel, estado, criado_por, decidido_em) values ($1, $2, $3, $4, 'aluno', 'confirmado', $5, now())`,
      [a.escolaId, a.anoLetivoId, aluno.usuarioId, a.outraTurma, a.coordenacao.usuarioId],
    )
  }

  beforeAll(async () => {
    api = await subirApi(medidor.medidor, { ambiente: { LIMITE_REQ_USUARIO_MIN: '2000', LIMITE_REQ_ESCOLA_MIN: '2000' } }, linhasDeLog, TEST_APP_OPTIONS)
    rotas = rotasDaAtividade(api)
    a = await montarEscolaComAssistente(api, bancada)
    ;[ana, bia] = (await alunosComSessao(bancada, a, a.turma, ['Aluna Sintética Ana', 'Aluna Sintética Bia'])) as [TestSessao, TestSessao]
    segundoProfessor = await bancada.sessao(a.escolaId, 'professor')
    await vincularProfessor(bancada, a, segundoProfessor.usuarioId, a.turma, a.quimica)
  })

  afterAll(async () => {
    await api.app.close()
    await bancada.fechar()
  })

  describe('o lançamento à mão', () => {
    it('sem tentativa: `204`, a tentativa `papel` já iniciada e enviada, e as respostas na numeração original com a origem `manual` e a professora da sessão como autora', async () => {
      const id = await aplicar()
      const resposta = await lancar(a.professora, id, ana.usuarioId, { marcas: MARCAS })
      expect(resposta.status).toBe(204)
      const tentativas = await tentativasDe(id)
      expect(tentativas).toHaveLength(1)
      expect(tentativas[0]).toMatchObject({ aluno_id: ana.usuarioId, envio: 'papel', limite_base_em: null })
      expect(tentativas[0]?.iniciada_em).toBeInstanceOf(Date)
      expect(tentativas[0]?.enviada_em).toBeInstanceOf(Date)
      const gravadas = await respostasDe(id, ana.usuarioId)
      expect(semOrigem(gravadas)).toEqual(GRAVADAS)
      expect(origensDe(gravadas)).toEqual(new Set(['manual']))
      expect(new Set(gravadas.map((linha) => linha.registrada_por))).toEqual(new Set([a.professora.usuarioId]))
      // Só a aluna da folha: a colega de turma não ganha tentativa nem resposta.
      expect(await respostasDe(id, bia.usuarioId)).toEqual([])
    })

    it('um lido e um manual da mesma versão, com as mesmas letras: a `resposta_atividade` é idêntica, e as posições não são as da numeração original', async () => {
      const id = await aplicar()
      expect((await ler(a.professora, id, await codigoDe(id, ana.usuarioId), { marcas: comConferida(MARCAS) })).status).toBe(200)
      expect((await lancar(a.professora, id, bia.usuarioId, { marcas: MARCAS })).status).toBe(204)
      const [lida, manual] = [await respostasDe(id, ana.usuarioId), await respostasDe(id, bia.usuarioId)]
      expect(semOrigem(manual)).toEqual(semOrigem(lida))
      expect(semOrigem(manual)).toEqual(GRAVADAS)
      expect([origensDe(lida), origensDe(manual)]).toEqual([new Set(['leitura']), new Set(['manual'])])
    })

    it('o branco grava `alternativa` nula e a anulada grava `anulada`, as duas com a origem `manual`', async () => {
      const id = await aplicar()
      // Posição 2 é a questão 3 (branco); a 4 é a questão 5 (anulada).
      const marcas = MARCAS.map((marca) => (marca.posicao === 2 ? { ...marca, marca: 'branco' } : marca.posicao === 4 ? { ...marca, marca: 'anulada' } : marca))
      expect((await lancar(a.professora, id, ana.usuarioId, { marcas })).status).toBe(204)
      const gravadas = await respostasDe(id, ana.usuarioId)
      expect(semOrigem(gravadas)).toEqual(GRAVADAS.map((linha) => (linha.questao === 3 ? { ...linha, alternativa: null } : linha.questao === 5 ? { ...linha, alternativa: null, anulada: true } : linha)))
      expect(origensDe(gravadas)).toEqual(new Set(['manual']))
    })

    it('a prova tem menos questões que a folha: lançar só as posições que ela tem grava só essas, e a posição que a prova não tem é `400` sem gravar nada', async () => {
      const id = await aplicar()
      expect(erro(await lancar(a.professora, id, ana.usuarioId, { marcas: [...MARCAS, { posicao: 6, marca: 'A' }] }))).toEqual({ status: 400, codigo: 'ENTRADA_INVALIDA' })
      expect(await tentativasDe(id)).toEqual([])
      expect(await respostasDe(id, ana.usuarioId)).toEqual([])
      expect((await lancar(a.professora, id, ana.usuarioId, { marcas: MARCAS.slice(0, 3) })).status).toBe(204)
      // As posições 1 a 3 são as questões 2, 3 e 4.
      expect((await respostasDe(id, ana.usuarioId)).map((linha) => linha.questao)).toEqual([2, 3, 4])
    })

    it('o corpo fora do contrato é `400` e nada é gravado: o autor, a origem e a conferência no corpo, a posição repetida, a lista vazia, a letra que não existe', async () => {
      const id = await aplicar()
      for (const [nome, corpo] of [
        ['o autor no corpo', { marcas: MARCAS, registradaPor: segundoProfessor.usuarioId }],
        ['a origem no corpo', { marcas: MARCAS, origem: 'leitura' }],
        ['a conferência na marca', { marcas: [{ posicao: 1, marca: 'A', conferida: true }] }],
        ['posição repetida', { marcas: [MARCAS[0], MARCAS[0]] }],
        ['lista vazia', { marcas: [] }],
        ['sem as marcas', {}],
        ['letra que não existe', { marcas: [{ posicao: 1, marca: 'E' }] }],
        ['`substituir` que não é booleano', { marcas: MARCAS, substituir: 'sim' }],
      ] as const) expect([nome, erro(await lancar(a.professora, id, ana.usuarioId, corpo))]).toEqual([nome, { status: 400, codigo: 'ENTRADA_INVALIDA' }])
      expect(await tentativasDe(id)).toEqual([])
      expect(await respostasDe(id, ana.usuarioId)).toEqual([])
    })

    it('a segunda professora da turma e da disciplina lança, e é ela a autora; o `registrada_por` nunca vem do corpo', async () => {
      const id = await aplicar()
      expect((await lancar(segundoProfessor, id, ana.usuarioId, { marcas: MARCAS })).status).toBe(204)
      expect(new Set((await respostasDe(id, ana.usuarioId)).map((linha) => linha.registrada_por))).toEqual(new Set([segundoProfessor.usuarioId]))
    })

    it('a resposta não fica em cache: `no-store` no `204`, no `409` e no desfazer', async () => {
      const id = await aplicar()
      const pedir = async (metodo: string, corpo?: unknown) =>
        fetch(`${api.url}/v1/atividades-aplicadas/${id}/papel/alunos/${ana.usuarioId}/respostas`, {
          method: metodo,
          headers: { Authorization: `Bearer ${await a.professora.tokenNovo()}`, ...(corpo === undefined ? {} : { 'Content-Type': 'application/json' }) },
          ...(corpo === undefined ? {} : { body: JSON.stringify(corpo) }),
        })
      const respostas = [await pedir('PUT', { marcas: MARCAS }), await pedir('PUT', { marcas: comAPosicao1('B') }), await pedir('DELETE')]
      expect(respostas.map((resposta) => resposta.status)).toEqual([204, 409, 204])
      expect(respostas.map((resposta) => resposta.headers.get('cache-control'))).toEqual(['no-store', 'no-store', 'no-store'])
    })
  })

  describe('o lançamento por cima do que já está gravado', () => {
    it('o mesmo `PUT` duas vezes: `204` nas duas, uma tentativa, as respostas como estavam e nenhuma auditoria', async () => {
      const id = await aplicar()
      expect((await lancar(a.professora, id, ana.usuarioId, { marcas: MARCAS })).status).toBe(204)
      const antes = await respostasDe(id, ana.usuarioId)
      expect((await lancar(a.professora, id, ana.usuarioId, { marcas: MARCAS })).status).toBe(204)
      expect(await tentativasDe(id)).toHaveLength(1)
      expect(await respostasDe(id, ana.usuarioId)).toEqual(antes)
      expect(await auditoriasDe(id)).toEqual([])
    })

    it('as marcas de uma leitura: `204`, e a origem e a autora ficam as da leitura (a conferida também)', async () => {
      const id = await aplicar()
      const codigo = await codigoDe(id, ana.usuarioId)
      const marcas = comConferida(MARCAS).map((marca) => (marca.posicao === 2 ? { ...marca, conferida: true } : marca))
      expect((await ler(a.professora, id, codigo, { marcas })).status).toBe(200)
      const antes = await respostasDe(id, ana.usuarioId)
      // Em outra ordem de posições, pela segunda professora.
      expect((await lancar(segundoProfessor, id, ana.usuarioId, { marcas: [...MARCAS].reverse() })).status).toBe(204)
      expect(await respostasDe(id, ana.usuarioId)).toEqual(antes)
      // Posição 2 é a questão 3: a única conferida.
      expect(antes.map((linha) => [linha.questao, linha.origem])).toEqual([[1, 'leitura'], [2, 'leitura'], [3, 'conferida'], [4, 'leitura'], [5, 'leitura']])
      expect(new Set(antes.map((linha) => linha.registrada_por))).toEqual(new Set([a.professora.usuarioId]))
      expect(await auditoriasDe(id)).toEqual([])
    })

    it('as mesmas marcas com `substituir: true`, por cima de um lançamento e de uma leitura: nada muda e nenhuma auditoria nasce', async () => {
      const id = await aplicar()
      await lancar(a.professora, id, ana.usuarioId, { marcas: MARCAS })
      await ler(a.professora, id, await codigoDe(id, bia.usuarioId), { marcas: comConferida(MARCAS) })
      const antes = [await respostasDe(id, ana.usuarioId), await respostasDe(id, bia.usuarioId)]
      expect((await lancar(segundoProfessor, id, ana.usuarioId, { marcas: MARCAS, substituir: true })).status).toBe(204)
      expect((await lancar(segundoProfessor, id, bia.usuarioId, { marcas: MARCAS, substituir: true })).status).toBe(204)
      expect([await respostasDe(id, ana.usuarioId), await respostasDe(id, bia.usuarioId)]).toEqual(antes)
      expect(await auditoriasDe(id)).toEqual([])
    })

    it('outras marcas sem `substituir`, por cima de um lançamento e de uma leitura: `409` com as marcas gravadas na posição do caderno, e nada muda', async () => {
      const id = await aplicar()
      await lancar(a.professora, id, ana.usuarioId, { marcas: MARCAS })
      await ler(a.professora, id, await codigoDe(id, bia.usuarioId), { marcas: comConferida(MARCAS) })
      const antes = [await respostasDe(id, ana.usuarioId), await respostasDe(id, bia.usuarioId)]
      for (const aluno of [ana, bia]) {
        const outra = await lancar(a.professora, id, aluno.usuarioId, { marcas: comAPosicao1('B') })
        expect(outra.status).toBe(409)
        const lido = leituraDiferenteResponseSchema.parse(outra.corpo)
        expect(lido.erro.codigo).toBe('LEITURA_DIFERENTE')
        // Na posição do caderno (1 a 5), e não na numeração original: a posição 1 é a letra A.
        expect(lido.erro.marcas).toEqual(MARCAS)
      }
      expect([await respostasDe(id, ana.usuarioId), await respostasDe(id, bia.usuarioId)]).toEqual(antes)
      expect(await auditoriasDe(id)).toEqual([])
      // Também a posição que o lançamento novo não trouxe conta: marcas a menos é outro lançamento.
      expect((await lancar(a.professora, id, ana.usuarioId, { marcas: MARCAS.slice(0, 4) })).status).toBe(409)
      expect(await respostasDe(id, ana.usuarioId)).toEqual(antes[0])
    })

    it('outras marcas com `substituir`: troca as respostas (origem `manual`, autora a segunda professora) e audita o aluno como alvo, sem letras; repetir a troca não audita outra vez', async () => {
      const id = await aplicar()
      await ler(a.professora, id, await codigoDe(id, ana.usuarioId), { marcas: comConferida(MARCAS) })
      const trocada = await lancar(segundoProfessor, id, ana.usuarioId, { marcas: comAPosicao1('B'), substituir: true })
      expect(trocada.status).toBe(204)
      // Posição 1 é a questão 2: a letra B é a alternativa original 3.
      const depois = await respostasDe(id, ana.usuarioId)
      expect(semOrigem(depois)).toEqual(GRAVADAS.map((linha) => (linha.questao === 2 ? { ...linha, alternativa: 3 } : linha)))
      expect(origensDe(depois)).toEqual(new Set(['manual']))
      expect(new Set(depois.map((linha) => linha.registrada_por))).toEqual(new Set([segundoProfessor.usuarioId]))
      expect(await tentativasDe(id)).toHaveLength(1)
      const registros = await auditoriasDe(id)
      expect(registros).toEqual([{ acao: 'prova_papel.leitura_substituida', entidade: 'usuario', entidade_id: ana.usuarioId, autor_usuario_id: segundoProfessor.usuarioId, antes: null, depois: { atividadeAplicadaId: id } }])
      // Sem letra, posição, questão nem origem em nenhum lugar do registro.
      expect(JSON.stringify(registros)).not.toMatch(/marca|posicao|questao|alternativa|origem|conferida/i)
      expect((await lancar(a.professora, id, ana.usuarioId, { marcas: comAPosicao1('B'), substituir: true })).status).toBe(204)
      expect(await auditoriasDe(id)).toHaveLength(1)
    })

    it('a troca só mexe nas respostas do aluno desta aplicação: a colega da mesma prova e o mesmo aluno em outra prova ficam como estavam', async () => {
      const id = await aplicar()
      const outra = await aplicar()
      for (const [aplicacao, aluna] of [[id, ana], [id, bia], [outra, ana]] as const) expect((await lancar(a.professora, aplicacao, aluna.usuarioId, { marcas: MARCAS })).status).toBe(204)
      const [daColega, daOutraProva] = [await respostasDe(id, bia.usuarioId), await respostasDe(outra, ana.usuarioId)]
      expect((await lancar(a.professora, id, ana.usuarioId, { marcas: comAPosicao1('D'), substituir: true })).status).toBe(204)
      // A posição 1 é a questão 2: a letra D é a alternativa original 1.
      expect(semOrigem(await respostasDe(id, ana.usuarioId))).toEqual(GRAVADAS.map((linha) => (linha.questao === 2 ? { ...linha, alternativa: 1 } : linha)))
      expect(await respostasDe(id, bia.usuarioId)).toEqual(daColega)
      expect(await respostasDe(outra, ana.usuarioId)).toEqual(daOutraProva)
      expect(await tentativasDe(outra)).toHaveLength(1)
    })
  })

  describe('o desfazer', () => {
    it('apaga a tentativa e as respostas do aluno, e só as dele nesta aplicação; a folha continua a mesma', async () => {
      const id = await aplicar()
      const outra = await aplicar()
      for (const [aplicacao, aluna] of [[id, ana], [id, bia], [outra, ana]] as const) expect((await lancar(a.professora, aplicacao, aluna.usuarioId, { marcas: MARCAS })).status).toBe(204)
      const [daColega, daOutraProva, codigo] = [await respostasDe(id, bia.usuarioId), await respostasDe(outra, ana.usuarioId), await codigoDe(id, ana.usuarioId)]
      expect((await desfazer(a.professora, id, ana.usuarioId)).status).toBe(204)
      expect(await respostasDe(id, ana.usuarioId)).toEqual([])
      expect((await tentativasDe(id)).map((tentativa) => tentativa.aluno_id)).toEqual([bia.usuarioId])
      expect(await respostasDe(id, bia.usuarioId)).toEqual(daColega)
      expect(await respostasDe(outra, ana.usuarioId)).toEqual(daOutraProva)
      expect(await tentativasDe(outra)).toHaveLength(1)
      expect(await codigoDe(id, ana.usuarioId)).toBe(codigo)
    })

    it('depois de desfazer, a folha lê de novo com o mesmo código e grava', async () => {
      const id = await aplicar()
      const codigo = await codigoDe(id, ana.usuarioId)
      expect((await ler(a.professora, id, codigo, { marcas: comConferida(MARCAS) })).status).toBe(200)
      expect((await desfazer(a.professora, id, ana.usuarioId)).status).toBe(204)
      expect(await tentativasDe(id)).toEqual([])
      // Outras letras: se a tentativa ainda existisse, seria `409`.
      expect((await ler(a.professora, id, codigo, { marcas: comConferida(comAPosicao1('B')) })).status).toBe(200)
      expect(semOrigem(await respostasDe(id, ana.usuarioId))).toEqual(GRAVADAS.map((linha) => (linha.questao === 2 ? { ...linha, alternativa: 3 } : linha)))
      expect(await tentativasDe(id)).toHaveLength(1)
    })

    it('audita `prova_papel.respostas_desfeitas` com o aluno como alvo e a professora como autora, sem as letras; desfazer de novo não audita outra vez', async () => {
      const id = await aplicar()
      await lancar(a.professora, id, ana.usuarioId, { marcas: MARCAS })
      expect((await desfazer(segundoProfessor, id, ana.usuarioId)).status).toBe(204)
      const registros = await auditoriasDe(id)
      expect(registros).toEqual([{ acao: 'prova_papel.respostas_desfeitas', entidade: 'usuario', entidade_id: ana.usuarioId, autor_usuario_id: segundoProfessor.usuarioId, antes: null, depois: { atividadeAplicadaId: id } }])
      expect(JSON.stringify(registros)).not.toMatch(/marca|posicao|questao|alternativa|origem|conferida|"[A-D]"/i)
      expect((await desfazer(a.professora, id, ana.usuarioId)).status).toBe(204)
      expect(await auditoriasDe(id)).toHaveLength(1)
    })

    it('o clique duplo em "Desfazer" (dois `DELETE` ao mesmo tempo): `204` nos dois, e uma só auditoria do desfazer', async () => {
      const id = await aplicar()
      await lancar(a.professora, id, ana.usuarioId, { marcas: MARCAS })
      const [primeiro, segundo] = await Promise.all([desfazer(a.professora, id, ana.usuarioId), desfazer(segundoProfessor, id, ana.usuarioId)])
      expect([primeiro.status, segundo.status]).toEqual([204, 204])
      expect(await tentativasDe(id)).toEqual([])
      expect(await respostasDe(id, ana.usuarioId)).toEqual([])
      expect((await auditoriasDe(id)).map((registro) => registro.acao)).toEqual(['prova_papel.respostas_desfeitas'])
    })

    it('sem respostas: `204`, nada muda e nenhuma auditoria nasce', async () => {
      const id = await aplicar()
      await lancar(a.professora, id, bia.usuarioId, { marcas: MARCAS })
      const daColega = await respostasDe(id, bia.usuarioId)
      expect((await desfazer(a.professora, id, ana.usuarioId)).status).toBe(204)
      expect(await tentativasDe(id)).toHaveLength(1)
      expect(await respostasDe(id, bia.usuarioId)).toEqual(daColega)
      expect(await auditoriasDe(id)).toEqual([])
    })

    it('colegas trocaram de folha, em versões diferentes: desfazem-se as duas, e lançar pelo caderno de cada um grava a numeração certa da versão dele', async () => {
      const id = await aplicar(2)
      const folhas = await sql<{ aluno_id: string; versao: number; codigo: string }>('select aluno_id, versao, codigo from folha_resposta where atividade_aplicada_id = $1 and substituida_em is null order by versao, aluno_id', [id])
      const daVersao1 = folhas.find((folha) => folha.versao === 1)
      const daVersao2 = folhas.find((folha) => folha.versao === 2)
      if (daVersao1 === undefined || daVersao2 === undefined) throw new Error('a turma não ficou nas duas versões')
      // As duas folhas lidas valem cada uma pela versão do dono do código, e a numeração delas é diferente para as mesmas letras.
      for (const folha of [daVersao1, daVersao2]) expect((await ler(a.professora, id, folha.codigo, { marcas: comConferida(MARCAS) })).status).toBe(200)
      expect(semOrigem(await respostasDe(id, daVersao1.aluno_id))).toEqual(GRAVADAS)
      expect(semOrigem(await respostasDe(id, daVersao2.aluno_id))).toEqual(GRAVADAS_DA_VERSAO_2)
      for (const folha of [daVersao1, daVersao2]) expect((await desfazer(a.professora, id, folha.aluno_id)).status).toBe(204)
      expect(await tentativasDe(id)).toEqual([])
      // O caderno de cada um: as mesmas letras em posições iguais viram numerações originais diferentes.
      for (const folha of [daVersao2, daVersao1]) expect((await lancar(a.professora, id, folha.aluno_id, { marcas: MARCAS })).status).toBe(204)
      expect(semOrigem(await respostasDe(id, daVersao1.aluno_id))).toEqual(GRAVADAS)
      expect(semOrigem(await respostasDe(id, daVersao2.aluno_id))).toEqual(GRAVADAS_DA_VERSAO_2)
      expect(GRAVADAS).not.toEqual(GRAVADAS_DA_VERSAO_2)
      expect(origensDe([...(await respostasDe(id, daVersao1.aluno_id)), ...(await respostasDe(id, daVersao2.aluno_id))])).toEqual(new Set(['manual']))
    })
  })

  describe('quem tem folha ativa e a prova aberta', () => {
    /** Uma prova com uma aluna que entrou depois: na lista como `sem_folha`, sem folha ativa, e ainda da turma. */
    async function aplicarComAlunoSemFolha(): Promise<{ id: string; chegou: TestSessao }> {
      const id = await aplicar()
      const [chegou] = (await alunosComSessao(bancada, a, a.turma, ['Aluno Sintético Que Chegou Depois'])) as [TestSessao]
      const lista = await rotas.pedir(a.professora, 'GET', `/v1/atividades-aplicadas/${id}/papel/folhas`)
      expect((lista.corpo['alunos'] as Array<{ alunoId: string; situacao: string }>).find((aluno) => aluno.alunoId === chegou.usuarioId)?.situacao).toBe('sem_folha')
      return { id, chegou }
    }

    it('o lançamento para o aluno sem folha (entrou depois): `404` de "não é desta prova", e nada é gravado', async () => {
      const { id, chegou } = await aplicarComAlunoSemFolha()
      expect(erro(await lancar(a.professora, id, chegou.usuarioId, { marcas: MARCAS }))).toEqual(NAO_E_DESTA_PROVA)
      expect(await tentativasDe(id)).toEqual([])
      expect(await respostasDe(id, chegou.usuarioId)).toEqual([])
      // O controle: com a primeira folha, o lançamento grava.
      expect((await reimprimir(id, chegou.usuarioId)).status).toBe(201)
      expect((await lancar(a.professora, id, chegou.usuarioId, { marcas: MARCAS })).status).toBe(204)
    })

    it('o desfazer para o aluno sem folha (entrou depois): `404` de "não é desta prova", e a tentativa de um colega e a auditoria ficam como estavam', async () => {
      const { id, chegou } = await aplicarComAlunoSemFolha()
      await lancar(a.professora, id, ana.usuarioId, { marcas: MARCAS })
      expect(erro(await desfazer(a.professora, id, chegou.usuarioId))).toEqual(NAO_E_DESTA_PROVA)
      expect(await tentativasDe(id)).toHaveLength(1)
      expect(await auditoriasDe(id)).toEqual([])
    })

    /** Uma prova com a Ana lançada e encerrada por SQL (o encerrar do papel é da 7.0): o que ela tinha fica para comparar. */
    async function encerradaComAnaLancada(): Promise<{ id: string; respostas: Awaited<ReturnType<typeof respostasDe>>; tentativas: Awaited<ReturnType<typeof tentativasDe>> }> {
      const id = await aplicar()
      await lancar(a.professora, id, ana.usuarioId, { marcas: MARCAS })
      const [respostas, tentativas] = [await respostasDe(id, ana.usuarioId), await tentativasDe(id)]
      await encerrarPorSql(id)
      return { id, respostas, tentativas }
    }

    it('o lançamento depois de encerrar (por SQL, com a marca do papel): `404`, e as respostas e a tentativa ficam como estavam, também para quem ainda não tinha tentativa', async () => {
      const { id, respostas, tentativas } = await encerradaComAnaLancada()
      expect(erro(await lancar(a.professora, id, ana.usuarioId, { marcas: comAPosicao1('B'), substituir: true }))).toEqual(NAO_ENCONTRADO)
      expect(erro(await lancar(a.professora, id, bia.usuarioId, { marcas: MARCAS }))).toEqual(NAO_ENCONTRADO)
      expect(await respostasDe(id, ana.usuarioId)).toEqual(respostas)
      expect(await respostasDe(id, bia.usuarioId)).toEqual([])
      expect(await tentativasDe(id)).toEqual(tentativas)
      expect(await auditoriasDe(id)).toEqual([])
    })

    it('o desfazer depois de encerrar (por SQL, com a marca do papel): `404`, e as respostas e a tentativa ficam como estavam', async () => {
      const { id, respostas, tentativas } = await encerradaComAnaLancada()
      expect(erro(await desfazer(a.professora, id, ana.usuarioId))).toEqual(NAO_ENCONTRADO)
      expect(await respostasDe(id, ana.usuarioId)).toEqual(respostas)
      expect(await tentativasDe(id)).toEqual(tentativas)
      expect(await auditoriasDe(id)).toEqual([])
    })

    it('o transferido depois da prova (vínculo encerrado na turma, aberto noutra): o lançamento vale pela folha dele', async () => {
      const [transferido] = (await alunosComSessao(bancada, a, a.turma, ['Aluno Sintético Transferido Do Lançamento'])) as [TestSessao]
      const id = await aplicar()
      await transferir(transferido)
      expect((await lancar(a.professora, id, transferido.usuarioId, { marcas: MARCAS })).status).toBe(204)
      expect(semOrigem(await respostasDe(id, transferido.usuarioId))).toEqual(GRAVADAS)
    })

    it('o transferido depois da prova: o desfazer vale pela folha dele', async () => {
      const [transferido] = (await alunosComSessao(bancada, a, a.turma, ['Aluno Sintético Transferido Do Desfazer'])) as [TestSessao]
      const id = await aplicar()
      await lancar(a.professora, id, transferido.usuarioId, { marcas: MARCAS })
      await transferir(transferido)
      expect((await desfazer(a.professora, id, transferido.usuarioId)).status).toBe(204)
      expect(await respostasDe(id, transferido.usuarioId)).toEqual([])
      expect(await tentativasDe(id)).toEqual([])
      expect(await auditoriasDe(id)).toHaveLength(1)
    })

    it('o aluno que saiu da turma antes do dia, com folha do aplicar: o lançamento grava', async () => {
      const [saiu] = (await alunosComSessao(bancada, a, a.turma, ['Aluno Sintético Que Saiu Antes Do Dia Do Lançamento'])) as [TestSessao]
      const id = await aplicar()
      await sql(`update vinculo set estado = 'encerrado', motivo_encerramento = 'desligamento', encerrado_em = now() where escola_id = $1 and usuario_id = $2 and turma_id = $3`, [a.escolaId, saiu.usuarioId, a.turma])
      expect((await lancar(a.professora, id, saiu.usuarioId, { marcas: MARCAS })).status).toBe(204)
      expect(semOrigem(await respostasDe(id, saiu.usuarioId))).toEqual(GRAVADAS)
    })

    it('a ordem da versão que não é uma ordem de verdade é defeito dos dados: `500` da `InvariantException`, e nada é gravado', async () => {
      const id = await aplicar()
      await sql('update versao_da_prova set ordem = $2::jsonb where atividade_aplicada_id = $1', [id, JSON.stringify({ questoes: 'não é uma lista' })])
      const linhas = linhasDeLog.length
      expect(erro(await lancar(a.professora, id, ana.usuarioId, { marcas: MARCAS }))).toEqual({ status: 500, codigo: 'ERRO_INTERNO' })
      // O defeito é o do dado, e o log diz de que tipo: a guarda que o service lança, e não um `TypeError` de quem usou a ordem sem conferir.
      const doErro = linhasDeLog.slice(linhas).filter((linha) => linha.includes('"evento":"http.erro"')).join('\n')
      expect([doErro.includes('"tipo":"InvariantException"'), doErro.includes('TypeError')]).toEqual([true, false])
      expect(await tentativasDe(id)).toEqual([])
      expect(await respostasDe(id, ana.usuarioId)).toEqual([])
    })

    it('a ordem da versão que é o `null` do JSON (e não mal formada) é defeito dos dados: `500` da `InvariantException` do service, e nada é gravado', async () => {
      const id = await aplicar()
      await sql("update versao_da_prova set ordem = 'null'::jsonb where atividade_aplicada_id = $1", [id])
      const linhas = linhasDeLog.length
      expect(erro(await lancar(a.professora, id, ana.usuarioId, { marcas: MARCAS }))).toEqual({ status: 500, codigo: 'ERRO_INTERNO' })
      const doErro = linhasDeLog.slice(linhas).filter((linha) => linha.includes('"evento":"http.erro"')).join('\n')
      expect([doErro.includes('"tipo":"InvariantException"'), doErro.includes('TypeError')]).toEqual([true, false])
      expect(await tentativasDe(id)).toEqual([])
      expect(await respostasDe(id, ana.usuarioId)).toEqual([])
    })
  })

  describe('as corridas (Tech Spec §7c): o lançamento, a leitura e o desfazer na mesma folha', () => {
    async function paradaNaTentativa(id: string, evento: 'insert' | 'delete'): Promise<WriteBlockTrigger> {
      const parada = new WriteBlockTrigger(bancada.pool, { tabela: 'tentativa_atividade', evento, quando: `${evento === 'insert' ? 'new' : 'old'}.atividade_aplicada_id = '${id}'` })
      await parada.armar()
      return parada
    }

    /**
     * Quem quer a aplicação em `for update`, como o encerrar do papel (7.0) a quer, mas com `nowait`: enquanto a escrita está parada no gatilho (e o corte de consulta da API, `BANCO_TIMEOUT_CONSULTA_MS`, é de 2 s no compose de teste: a prova da trava tem de vir antes dele), em vez de esperar na fila
     * ele é recusado na hora, e é isso que prova que o `for share` está de pé.
     */
    const aplicacaoEstaTravada = async (id: string): Promise<void> => {
      await expect(sql('select 1 as aplicacao from atividade_aplicada where id = $1 for update nowait', [id])).rejects.toThrow(/could not obtain lock/)
    }

    it('o lançamento segura a aplicação em `for share` até o fim: quem a quer em `for update` (o encerrar) não a alcança enquanto ele grava', async () => {
      const id = await aplicar()
      // Por cima de uma tentativa que já existe, parado no apagar das respostas: o `insert` da tentativa tem o gatilho do modo, que lê a aplicação e a seguraria por si, e esconderia a falta do `for share` do service.
      await lancar(a.professora, id, ana.usuarioId, { marcas: MARCAS })
      const parada = new WriteBlockTrigger(bancada.pool, { tabela: 'resposta_atividade', evento: 'delete', quando: `old.atividade_aplicada_id = '${id}'` })
      await parada.armar()
      let lancamento: Promise<RespostaHttp> | undefined
      try {
        lancamento = lancar(a.professora, id, ana.usuarioId, { marcas: comAPosicao1('B'), substituir: true })
        await parada.esperarParadas(1)
        await aplicacaoEstaTravada(id)
      } finally {
        await parada.desarmar()
      }
      expect((await lancamento).status).toBe(204)
      // Terminado o lançamento, a trava foi solta.
      await expect(sql('select 1 as aplicacao from atividade_aplicada where id = $1 for update nowait', [id])).resolves.toHaveLength(1)
    })

    it('o desfazer segura a aplicação em `for share` até o fim: quem a quer em `for update` (o encerrar) não a alcança enquanto ele apaga', async () => {
      const id = await aplicar()
      await lancar(a.professora, id, ana.usuarioId, { marcas: MARCAS })
      const parada = await paradaNaTentativa(id, 'delete')
      let desfeito: Promise<RespostaHttp> | undefined
      try {
        desfeito = desfazer(a.professora, id, ana.usuarioId)
        await parada.esperarParadas(1)
        await aplicacaoEstaTravada(id)
      } finally {
        await parada.desarmar()
      }
      expect((await desfeito).status).toBe(204)
      await expect(sql('select 1 as aplicacao from atividade_aplicada where id = $1 for update nowait', [id])).resolves.toHaveLength(1)
    })

    it('manual × leitura, a leitura primeiro: o manual espera a folha, e sem `substituir` é `409` com as marcas da leitura; uma tentativa só', async () => {
      const id = await aplicar()
      const parada = await paradaNaTentativa(id, 'insert')
      let leitura: Promise<RespostaHttp> | undefined
      let manual: Promise<RespostaHttp> | undefined
      try {
        leitura = ler(a.professora, id, await codigoDe(id, ana.usuarioId), { marcas: comConferida(MARCAS) })
        await parada.esperarParadas(1)
        manual = lancar(segundoProfessor, id, ana.usuarioId, { marcas: comAPosicao1('B') })
        // O manual está na fila da trava da folha: sem ela, passaria direto pela aplicação e gravaria por cima.
        await esperarNaTrava(bancada.pool, '%folha_resposta%')
      } finally {
        await parada.desarmar()
      }
      expect((await leitura).status).toBe(200)
      const doManual = await manual
      expect(doManual.status).toBe(409)
      expect(leituraDiferenteResponseSchema.parse(doManual.corpo).erro.marcas).toEqual(MARCAS)
      expect(await tentativasDe(id)).toHaveLength(1)
      const gravadas = await respostasDe(id, ana.usuarioId)
      expect(semOrigem(gravadas)).toEqual(GRAVADAS)
      expect(origensDe(gravadas)).toEqual(new Set(['leitura']))
    })

    it('leitura × manual, o manual primeiro: a leitura com outras letras espera, e é `409` com as marcas do manual; uma tentativa só', async () => {
      const id = await aplicar()
      const parada = await paradaNaTentativa(id, 'insert')
      let manual: Promise<RespostaHttp> | undefined
      let leitura: Promise<RespostaHttp> | undefined
      try {
        manual = lancar(a.professora, id, ana.usuarioId, { marcas: MARCAS })
        await parada.esperarParadas(1)
        leitura = ler(segundoProfessor, id, await codigoDe(id, ana.usuarioId), { marcas: comConferida(comAPosicao1('B')) })
        await esperarNaTrava(bancada.pool, '%folha_resposta%')
      } finally {
        await parada.desarmar()
      }
      expect((await manual).status).toBe(204)
      const daLeitura = await leitura
      expect(daLeitura.status).toBe(409)
      expect(leituraDiferenteResponseSchema.parse(daLeitura.corpo).erro.marcas).toEqual(MARCAS)
      expect(await tentativasDe(id)).toHaveLength(1)
      expect(origensDe(await respostasDe(id, ana.usuarioId))).toEqual(new Set(['manual']))
    })

    it('manual × manual, marcas diferentes: o segundo espera, e é `409` com as marcas do primeiro; o conjunto gravado é o do primeiro, sem mistura', async () => {
      const id = await aplicar()
      const parada = await paradaNaTentativa(id, 'insert')
      let primeiro: Promise<RespostaHttp> | undefined
      let segundo: Promise<RespostaHttp> | undefined
      try {
        primeiro = lancar(a.professora, id, ana.usuarioId, { marcas: MARCAS })
        await parada.esperarParadas(1)
        segundo = lancar(segundoProfessor, id, ana.usuarioId, { marcas: comAPosicao1('B') })
        await esperarNaTrava(bancada.pool, '%folha_resposta%')
      } finally {
        await parada.desarmar()
      }
      expect((await primeiro).status).toBe(204)
      const doSegundo = await segundo
      expect(doSegundo.status).toBe(409)
      expect(leituraDiferenteResponseSchema.parse(doSegundo.corpo).erro.marcas).toEqual(MARCAS)
      expect(await tentativasDe(id)).toHaveLength(1)
      const gravadas = await respostasDe(id, ana.usuarioId)
      expect(semOrigem(gravadas)).toEqual(GRAVADAS)
      expect(new Set(gravadas.map((linha) => linha.registrada_por))).toEqual(new Set([a.professora.usuarioId]))
    })

    it('manual × manual, as mesmas marcas: as duas são `204`, uma tentativa e as respostas do primeiro, sem auditoria', async () => {
      const id = await aplicar()
      const parada = await paradaNaTentativa(id, 'insert')
      let primeiro: Promise<RespostaHttp> | undefined
      let segundo: Promise<RespostaHttp> | undefined
      try {
        primeiro = lancar(a.professora, id, ana.usuarioId, { marcas: MARCAS })
        await parada.esperarParadas(1)
        segundo = lancar(segundoProfessor, id, ana.usuarioId, { marcas: [...MARCAS].reverse() })
        await esperarNaTrava(bancada.pool, '%folha_resposta%')
      } finally {
        await parada.desarmar()
      }
      expect([(await primeiro).status, (await segundo).status]).toEqual([204, 204])
      expect(await tentativasDe(id)).toHaveLength(1)
      const gravadas = await respostasDe(id, ana.usuarioId)
      expect(semOrigem(gravadas)).toEqual(GRAVADAS)
      expect(new Set(gravadas.map((linha) => linha.registrada_por))).toEqual(new Set([a.professora.usuarioId]))
      expect(await auditoriasDe(id)).toEqual([])
    })

    it('desfazer × leitura, o desfazer primeiro: a leitura espera, e depois grava de novo as mesmas letras; nunca meia tentativa', async () => {
      const id = await aplicar()
      const codigo = await codigoDe(id, ana.usuarioId)
      await ler(a.professora, id, codigo, { marcas: comConferida(MARCAS) })
      const parada = await paradaNaTentativa(id, 'delete')
      let desfeito: Promise<RespostaHttp> | undefined
      let leitura: Promise<RespostaHttp> | undefined
      try {
        desfeito = desfazer(a.professora, id, ana.usuarioId)
        await parada.esperarParadas(1)
        // As mesmas letras de antes: sem a trava do desfazer, a leitura veria a tentativa ainda gravada, diria "repetida" e o desfazer a apagaria depois.
        leitura = ler(segundoProfessor, id, codigo, { marcas: comConferida(MARCAS) })
        await esperarNaTrava(bancada.pool, '%folha_resposta%')
      } finally {
        await parada.desarmar()
      }
      expect((await desfeito).status).toBe(204)
      expect((await leitura).status).toBe(200)
      expect(await tentativasDe(id)).toHaveLength(1)
      const gravadas = await respostasDe(id, ana.usuarioId)
      expect(semOrigem(gravadas)).toEqual(GRAVADAS)
      expect(new Set(gravadas.map((linha) => linha.registrada_por))).toEqual(new Set([segundoProfessor.usuarioId]))
    })

    it('leitura × desfazer, a leitura primeiro: o desfazer espera, e apaga o que a leitura gravou, inteiro e auditado', async () => {
      const id = await aplicar()
      const parada = await paradaNaTentativa(id, 'insert')
      let leitura: Promise<RespostaHttp> | undefined
      let desfeito: Promise<RespostaHttp> | undefined
      try {
        leitura = ler(a.professora, id, await codigoDe(id, ana.usuarioId), { marcas: comConferida(MARCAS) })
        await parada.esperarParadas(1)
        desfeito = desfazer(segundoProfessor, id, ana.usuarioId)
        await esperarNaTrava(bancada.pool, '%folha_resposta%')
      } finally {
        await parada.desarmar()
      }
      expect((await leitura).status).toBe(200)
      expect((await desfeito).status).toBe(204)
      expect(await tentativasDe(id)).toEqual([])
      expect(await respostasDe(id, ana.usuarioId)).toEqual([])
      expect((await auditoriasDe(id)).map((registro) => registro.acao)).toEqual(['prova_papel.respostas_desfeitas'])
    })
  })
})
