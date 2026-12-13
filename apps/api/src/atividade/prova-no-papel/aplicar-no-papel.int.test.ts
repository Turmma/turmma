import { runInContext, type RequestContext } from '@educa/core'
import { atividadeAplicadaResponseSchema, codigoDaFolhaSchema, conteudoDeAtividadeSchema, listaDeAtividadesAplicadasResponseSchema } from '@educa/shared'
import { randomUUID } from 'node:crypto'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { MedidorDeTeste } from '../../../../../tools/testes/metricas.ts'
import { subirApi, type TestApi, type RespostaHttp } from '../../../test/test-api.js'
import { alunosComSessao, aplicarAtividade, conteudoDeTeste, criarAtividade, criarPlanoDeAula, rotasDaAtividade, type RotasDaAtividade } from '../../../test/atividade.fixture.js'
import { montarEscolaComAssistente, vincularProfessor, type EscolaComAssistente } from '../../../test/escola-assistente.fixture.js'
import { SessaoFixtures, type TestSessao } from '../../../test/sessao.fixture.js'
import { TEST_APP_OPTIONS } from '../../../test/test-config.js'
import { esperarNaTrava, WriteBlockTrigger } from '../../../test/write-block-trigger.js'
import { AtividadeAplicadaRepository } from '../atividade-aplicada/atividade-aplicada.repository.js'
import type { Sorteador } from '../minha-atividade/ordem-da-prova.js'

/**
 * Aplicar no papel (prova-no-papel, 2.0; RF1): as versões do caderno, o rodízio, uma folha com código opaco por aluno ativo, tudo na transação do aplicar; o dia que muda só sem tentativa (o feriado); o tempo adicional e a extensão, que
 * não existem no papel. E o isolamento e as duas corridas da tarefa: aplicar duas vezes e mudar a janela × a leitura.
 */
describe('aplicar a prova no papel', () => {
  const bancada = new SessaoFixtures()
  const medidor = new MedidorDeTeste()
  let api: TestApi
  let rotas: RotasDaAtividade
  let a: EscolaComAssistente
  let b: EscolaComAssistente
  let ana: TestSessao
  let bia: TestSessao
  let caio: TestSessao
  let colega: TestSessao
  /** Aluno da turma que saiu dela (vínculo encerrado) e está ativo noutra turma da escola; aluno do outro 2ºC; vínculo pendente; conta desativada: nenhum recebe folha. */
  let saiu: TestSessao
  let alunoDoC: TestSessao
  let pendente: TestSessao
  let desativado: TestSessao

  /**
   * O sorteio da API: o teste põe a sequência que quer; o que sobra anda de um em um (0, 1, 2…), e não fica em 0. Um sorteador parado em 0 sortearia a mesma ordem para toda versão, e as ordens das versões são distintas (Tech Spec §5, passo 1):
   * a aplicação com 2 ou mais versões, sem roteiro, sorteia de novo até achar outra.
   */
  const roteiro: number[] = []
  let passo = 0
  const sorteador: Sorteador = (limite) => (roteiro.shift() ?? passo++) % limite

  const sql = async <Registro extends Record<string, unknown>>(texto: string, valores: unknown[] = []): Promise<Registro[]> => (await bancada.pool.query(texto, valores)).rows as Registro[]
  const erro = (resposta: RespostaHttp) => ({ status: resposta.status, codigo: resposta.corpo.erro?.codigo })
  const contar = async (tabela: string, filtro: string, valores: unknown[]): Promise<number> => Number((await sql<{ total: string }>(`select count(*) as total from ${tabela} where ${filtro}`, valores))[0]?.total)
  const NAO_ENCONTRADO = { status: 404, codigo: 'NAO_ENCONTRADO' }
  const ENTRADA_INVALIDA = { status: 400, codigo: 'ENTRADA_INVALIDA' }
  const PROVA_JA_COMECOU = { status: 409, codigo: 'PROVA_JA_COMECOU' }
  const TUDO = { questoes: true, alternativas: true }
  const SEM_EMBARALHAR = { questoes: false, alternativas: false }
  const MIN = 60_000

  /** 4 voltas das questões e 3 por questão nas alternativas, com 0 em todas: cada lista gira uma casa (`embaralhamento.int.test.ts`). */
  const ZEROS = Array<number>(4 + 5 * 3).fill(0)
  const ROTEIRO_DA_BIA = [1, 1, 1, 1, 3, 0, 0, 0, 0, 0, 3, 2, 1, 1, 1, 1, 2, 1, 0]
  const ORDEM_DA_ANA = { questoes: [2, 3, 4, 5, 1], alternativas: [[1, 2, 3, 0], [1, 2, 3, 0], [1, 2, 3, 0], [1, 2, 3, 0], [1, 2, 3, 0]] }
  const ORDEM_DA_BIA = { questoes: [1, 3, 4, 5, 2], alternativas: [[1, 2, 0, 3], [1, 2, 3, 0], [0, 1, 2, 3], [0, 2, 3, 1], [3, 0, 1, 2]] }
  const ORIGINAL = { questoes: [1, 2, 3, 4, 5], alternativas: Array.from({ length: 5 }, () => [0, 1, 2, 3]) }

  /** O dia da prova: amanhã, de `minutos` de duração. */
  const janelaDe = (minutos = 90, deslocamentoMin = 24 * 60): { abreEm: string; fechaEm: string } => {
    const abre = new Date(Date.now() + deslocamentoMin * MIN)
    return { abreEm: abre.toISOString(), fechaEm: new Date(abre.getTime() + minutos * MIN).toISOString() }
  }

  /** O corpo do papel, válido: o que cada caso muda é o campo que quer provar. */
  const corpoDoPapel = (artefatoId: string, extra: Record<string, unknown> = {}): Record<string, unknown> => ({
    artefatoId,
    turmaId: a.turma,
    avaliativa: true,
    modo: 'papel_foto',
    versoes: 2,
    janela: janelaDe(),
    embaralhar: { questoes: true, alternativas: false },
    ...extra,
  })

  /** Aplica no papel, de um artefato novo (a mesma aberta duas vezes na turma é `CONFLITO`), e devolve o id da aplicação. */
  async function aplicarNoPapel(extra: Record<string, unknown> = {}, escola: EscolaComAssistente = a): Promise<string> {
    const resposta = await rotas.aplicar(escola.professora, { ...corpoDoPapel(await criarAtividade(bancada, escola), extra), turmaId: escola.turma, ...extra })
    if (resposta.status !== 201) throw new Error(`prova no papel não aplicada: ${String(resposta.status)} ${resposta.corpo.erro?.codigo ?? ''}`)
    return resposta.corpo['id'] as string
  }

  /** Os alunos que hoje recebem folha na turma, lidos do banco por um predicado escrito à parte do código: vínculo `confirmado` e conta ativa. */
  const ativosDaTurma = async (turmaId: string, escolaId = a.escolaId, anoLetivoId = a.anoLetivoId): Promise<string[]> =>
    (
      await sql<{ id: string }>(
        `select distinct v.usuario_id as id from vinculo v join usuario u on u.escola_id = v.escola_id and u.id = v.usuario_id
          where v.escola_id = $1 and v.turma_id = $2 and v.ano_letivo_id = $3 and v.papel = 'aluno' and v.estado = 'confirmado' and u.desativado_em is null`,
        [escolaId, turmaId, anoLetivoId],
      )
    )
      .map((linha) => linha.id)
      .sort()
  const folhasDa = (id: string) => sql<{ aluno_id: string; versao: number; codigo: string; escola_id: string; ano_letivo_id: string; substituida_em: Date | null }>('select aluno_id, versao, codigo, escola_id, ano_letivo_id, substituida_em from folha_resposta where atividade_aplicada_id = $1 order by aluno_id', [id])
  const versoesDa = (id: string) => sql<{ numero: number; ordem: unknown }>('select numero, ordem from versao_da_prova where atividade_aplicada_id = $1 order by numero', [id])
  const retratoDaJanela = async (id: string) => (await sql<{ abre_em: Date; fecha_em: Date; duracao_min: number | null; estado: string }>('select abre_em, fecha_em, duracao_min, estado from atividade_aplicada where id = $1', [id]))[0]
  /** A tentativa que a leitura criará (5.0), por SQL: já iniciada e enviada, com o envio `papel`. */
  const lerPorSql = (id: string, aluno: TestSessao) =>
    sql("insert into tentativa_atividade (escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id, enviada_em, envio) values ($1, $2, $3, $4, now(), 'papel')", [a.escolaId, a.anoLetivoId, id, aluno.usuarioId])

  beforeAll(async () => {
    api = await subirApi(medidor.medidor, { ambiente: { LIMITE_REQ_USUARIO_MIN: '2000', LIMITE_REQ_ESCOLA_MIN: '2000' } }, undefined, { ...TEST_APP_OPTIONS, sorteadorDaProva: sorteador })
    rotas = rotasDaAtividade(api)
    a = await montarEscolaComAssistente(api, bancada)
    b = await montarEscolaComAssistente(api, bancada)
    ;[ana, bia, caio, colega, saiu, pendente, desativado] = (await alunosComSessao(bancada, a, a.turma, [
      'Aluna Sintética Ana',
      'Aluna Sintética Bia',
      'Aluno Sintético Caio',
      'Aluno Sintético Colega',
      'Aluno Sintético Que Saiu',
      'Aluno Sintético Pendente',
      'Aluno Sintético Desativado',
    ])) as [TestSessao, TestSessao, TestSessao, TestSessao, TestSessao, TestSessao, TestSessao]
    ;[alunoDoC] = (await alunosComSessao(bancada, a, a.outraTurma, ['Aluno Sintético do 2ºC'])) as [TestSessao]
    await sql(`update vinculo set estado = 'encerrado', motivo_encerramento = 'desligamento', encerrado_em = now() where escola_id = $1 and usuario_id = $2 and turma_id = $3`, [a.escolaId, saiu.usuarioId, a.turma])
    await sql(
      `insert into vinculo (escola_id, ano_letivo_id, usuario_id, turma_id, papel, estado, criado_por, decidido_em) values ($1, $2, $3, $4, 'aluno', 'confirmado', $5, now())`,
      [a.escolaId, a.anoLetivoId, saiu.usuarioId, a.outraTurma, a.coordenacao.usuarioId],
    )
    await sql(`update vinculo set estado = 'pendente', decidido_em = null where escola_id = $1 and usuario_id = $2`, [a.escolaId, pendente.usuarioId])
    await sql('update usuario set desativado_em = now() where id = $1', [desativado.usuarioId])
  })

  afterEach(() => {
    roteiro.length = 0
  })

  afterAll(async () => {
    await api.app.close()
    await bancada.fechar()
  })

  describe('a prova com discursiva no papel (assistente-e-papel-na-discursiva, 5.0; RF4)', () => {
    const RUBRICA = { criterios: [{ nome: 'Argumentação', niveis: [{ nome: 'Ausente', descricao: 'Sem argumento.' }, { nome: 'Presente', descricao: 'Com argumento.' }] }] }
    const DISCURSIVA = { formato: 'discursiva', enunciado: 'Explique o reagente limitante.', habilidade: null, limiteDeCaracteres: 800, rubrica: RUBRICA }
    /** A atividade com as objetivas dos gabaritos dados (nenhuma, na redação) e as discursivas. */
    const comDiscursivas = (discursivas: readonly unknown[], gabaritos: readonly number[]) => {
      const titulo = `Mista sintética ${randomUUID()}`
      const questoes = gabaritos.length === 0 ? [] : conteudoDeTeste(a.materialId, titulo, gabaritos).questoes
      return criarAtividade(bancada, a, { conteudo: conteudoDeAtividadeSchema.parse({ tipo: 'atividade_objetiva', titulo, questoes, discursivas }) })
    }

    it('com 3 objetivas, 2 discursivas e 2 versões, só as objetivas embaralham: cada versão ordena as questões 1 a 3, e nada da 4 e da 5', async () => {
      // As duas ordens das três objetivas: [2, 3, 1] e [1, 2, 3].
      roteiro.push(0, 0, 2, 1)
      const resposta = await rotas.aplicar(a.professora, corpoDoPapel(await comDiscursivas([DISCURSIVA, { ...DISCURSIVA, enunciado: 'Compare.' }], [0, 1, 2])))
      expect([resposta.status, resposta.corpo.erro?.codigo]).toEqual([201, undefined])
      const id = resposta.corpo['id'] as string
      expect((await versoesDa(id)).map((versao) => (versao.ordem as { questoes: number[]; alternativas: number[][] }))).toEqual([
        { questoes: [2, 3, 1], alternativas: Array.from({ length: 3 }, () => [0, 1, 2, 3]) },
        { questoes: [1, 2, 3], alternativas: Array.from({ length: 3 }, () => [0, 1, 2, 3]) },
      ])
      expect((await folhasDa(id)).map((folha) => folha.aluno_id)).toEqual(await ativosDaTurma(a.turma))
    })

    it('sem objetiva (a redação), duas versões são ENTRADA_INVALIDA sem nada gravado; com uma, a versão tem a ordem vazia e cada aluno a sua folha', async () => {
      const artefatoId = await comDiscursivas([{ ...DISCURSIVA, formato: 'redacao', enunciado: 'Tema sintético', genero: 'Artigo' }], [])
      expect(erro(await rotas.aplicar(a.professora, corpoDoPapel(artefatoId, { versoes: 2 })))).toEqual(ENTRADA_INVALIDA)
      expect(await contar('atividade_aplicada', 'artefato_id = $1', [artefatoId])).toBe(0)
      const resposta = await rotas.aplicar(a.professora, corpoDoPapel(artefatoId, { versoes: 1 }))
      expect(resposta.status).toBe(201)
      const id = resposta.corpo['id'] as string
      expect(await versoesDa(id)).toEqual([{ numero: 1, ordem: { questoes: [], alternativas: [] } }])
      expect((await folhasDa(id)).map((folha) => folha.aluno_id)).toEqual(await ativosDaTurma(a.turma))
    })
  })

  describe('as folhas e as versões', () => {
    it('com 3 versões: a aplicação nasce no papel, e há três versões e uma folha por aluno ativo, com código opaco e versão de 1 a 3; ficam de fora o que saiu da turma, o pendente, o desativado e o de outra turma', async () => {
      const resposta = await rotas.aplicar(a.professora, corpoDoPapel(await criarAtividade(bancada, a), { versoes: 3 }))
      expect(resposta.status).toBe(201)
      const lida = atividadeAplicadaResponseSchema.parse(resposta.corpo)
      expect(lida).toMatchObject({ modo: 'papel_foto', versoes: 3, avaliativa: true, estado: 'aberta', duracaoMin: null })
      // O professor nunca vê a versão de ninguém, nem o código (§4): a resposta só diz quantas versões há.
      expect(Object.keys(resposta.corpo).filter((chave) => ['versao', 'ordem', 'codigo', 'folhas'].includes(chave))).toEqual([])

      expect((await versoesDa(lida.id)).map((versao) => versao.numero)).toEqual([1, 2, 3])
      const folhas = await folhasDa(lida.id)
      const ativos = await ativosDaTurma(a.turma)
      expect(ativos.length).toBeGreaterThanOrEqual(4)
      expect(folhas.map((folha) => folha.aluno_id)).toEqual(ativos)
      for (const aluno of [ana, bia, caio, colega]) expect(folhas.map((folha) => folha.aluno_id)).toContain(aluno.usuarioId)
      for (const fora of [saiu, pendente, desativado, alunoDoC]) expect(folhas.map((folha) => folha.aluno_id), fora.usuarioId).not.toContain(fora.usuarioId)
      for (const folha of folhas) {
        expect(codigoDaFolhaSchema.safeParse(folha.codigo).success, folha.codigo).toBe(true)
        expect([1, 2, 3]).toContain(folha.versao)
        expect([folha.escola_id, folha.ano_letivo_id, folha.substituida_em]).toEqual([a.escolaId, a.anoLetivoId, null])
      }
      expect(new Set(folhas.map((folha) => folha.codigo)).size).toBe(folhas.length)
      const porVersao = [1, 2, 3].map((numero) => folhas.filter((folha) => folha.versao === numero).length)
      expect(Math.max(...porVersao) - Math.min(...porVersao)).toBeLessThanOrEqual(1)
      // A auditoria diz como a prova foi aplicada, sem consultar a aplicação, e só com números: nenhum aluno, nenhum código.
      const auditorias = await sql<{ depois: Record<string, unknown> }>(`select depois from auditoria where acao = 'atividade.aplicada' and entidade_id = $1`, [lida.id])
      expect(auditorias).toHaveLength(1)
      expect(auditorias[0]?.depois).toMatchObject({ modo: 'papel_foto', versoes: 3 })
      const texto = JSON.stringify(auditorias[0]?.depois)
      for (const folha of folhas) expect(texto).not.toContain(folha.codigo)
      for (const aluno of [ana, bia, caio, colega]) expect(texto).not.toContain(aluno.usuarioId)
    })

    it('o aluno com vínculo encerrado na turma, ativo noutra turma da escola, não recebe folha; e com a turma do aluno que saiu, a folha dele não nasce nem na outra', async () => {
      const id = await aplicarNoPapel()
      expect((await folhasDa(id)).map((folha) => folha.aluno_id)).not.toContain(saiu.usuarioId)
      // Aplicada na outra turma (a do 2ºC), é ali que ele é aluno ativo.
      const noC = await rotas.aplicar(a.colega, corpoDoPapel(await criarAtividade(bancada, a, { turmaId: a.outraTurma }), { turmaId: a.outraTurma }))
      expect(noC.status).toBe(201)
      const folhasDoC = (await folhasDa(noC.corpo['id'] as string)).map((folha) => folha.aluno_id)
      expect(folhasDoC).toContain(saiu.usuarioId)
      expect(folhasDoC).toContain(alunoDoC.usuarioId)
      expect(folhasDoC).not.toContain(ana.usuarioId)
    })

    it('versão única, sem embaralhar: a ordem original, mesmo com o sorteador devolvendo outra coisa', async () => {
      roteiro.push(...Array<number>(200).fill(1))
      const id = await aplicarNoPapel({ versoes: 1, embaralhar: SEM_EMBARALHAR })
      expect(await versoesDa(id)).toEqual([{ numero: 1, ordem: ORIGINAL }])
      expect((await folhasDa(id)).every((folha) => folha.versao === 1)).toBe(true)
      // Só o rodízio da lista dos alunos sorteou (uma volta a menos que o número deles): as ordens, sem embaralhar, não consumiram nada do roteiro.
      expect(roteiro).toHaveLength(200 - ((await ativosDaTurma(a.turma)).length - 1))
    })

    it('duas versões com embaralhar: ordens diferentes, de questão e de alternativa, as sorteadas pela sequência dada', async () => {
      // Depois das duas ordens, o rodízio sorteia a lista dos alunos (uma volta a menos que o número deles): o roteiro tem de acabar exatamente aí.
      roteiro.push(...ZEROS, ...ROTEIRO_DA_BIA, ...Array<number>((await ativosDaTurma(a.turma)).length - 1).fill(0))
      const id = await aplicarNoPapel({ versoes: 2, embaralhar: TUDO })
      expect(roteiro, 'a aplicação consumiu o roteiro inteiro, e só ele').toEqual([])
      const versoes = await versoesDa(id)
      expect(versoes).toEqual([
        { numero: 1, ordem: ORDEM_DA_ANA },
        { numero: 2, ordem: ORDEM_DA_BIA },
      ])
      expect(ORDEM_DA_ANA.questoes).not.toEqual(ORDEM_DA_BIA.questoes)
      expect(ORDEM_DA_ANA.alternativas).not.toEqual(ORDEM_DA_BIA.alternativas)
    })

    it('a versão sorteada igual à anterior é sorteada de novo: a 2ª repete a sequência da 1ª, recebe outra e grava ordens diferentes', async () => {
      // 4 voltas por ordem só com as questões: a 1ª e a 2ª com zeros (a mesma ordem), a terceira volta de sorteio com uns; depois, o rodízio dos alunos.
      roteiro.push(0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, ...Array<number>((await ativosDaTurma(a.turma)).length - 1).fill(0))
      const id = await aplicarNoPapel({ versoes: 2, embaralhar: { questoes: true, alternativas: false } })
      expect(roteiro, 'a aplicação consumiu o roteiro inteiro, e só ele').toEqual([])
      expect(await versoesDa(id)).toEqual([
        { numero: 1, ordem: { ...ORIGINAL, questoes: [2, 3, 4, 5, 1] } },
        { numero: 2, ordem: { ...ORIGINAL, questoes: [1, 3, 4, 5, 2] } },
      ])
    })

    it('só as questões, ou só as alternativas: a outra fica na ordem original em todas as versões', async () => {
      const soQuestoes = await versoesDa(await aplicarNoPapel({ versoes: 2, embaralhar: { questoes: true, alternativas: false } }))
      for (const versao of soQuestoes) expect((versao.ordem as typeof ORIGINAL).alternativas).toEqual(ORIGINAL.alternativas)
      const soAlternativas = await versoesDa(await aplicarNoPapel({ versoes: 2, embaralhar: { questoes: false, alternativas: true } }))
      for (const versao of soAlternativas) expect((versao.ordem as typeof ORIGINAL).questoes).toEqual(ORIGINAL.questoes)
    })

    it('duas aplicações, versão única, o mesmo aluno: códigos diferentes (um código derivado do aluno e da versão daria o mesmo)', async () => {
      const primeira = await folhasDa(await aplicarNoPapel({ versoes: 1 }))
      const segunda = await folhasDa(await aplicarNoPapel({ versoes: 1 }))
      expect(primeira.map((folha) => folha.aluno_id)).toEqual(segunda.map((folha) => folha.aluno_id))
      expect(primeira.map((folha) => folha.versao)).toEqual(segunda.map((folha) => folha.versao))
      for (const [posicao, folha] of primeira.entries()) expect(folha.codigo).not.toBe(segunda[posicao]?.codigo)
    })

    it('a turma sem aluno ativo: a aplicação e as versões nascem, e não há folha', async () => {
      expect(await ativosDaTurma(b.outraTurma, b.escolaId, b.anoLetivoId)).toEqual([])
      const vazia = await rotas.aplicar(b.colega, corpoDoPapel(await criarAtividade(bancada, b, { turmaId: b.outraTurma }), { turmaId: b.outraTurma }))
      expect(vazia.status).toBe(201)
      const id = vazia.corpo['id'] as string
      expect(await versoesDa(id)).toHaveLength(2)
      expect(await folhasDa(id)).toEqual([])
    })

    it('a listagem e a resposta da online dizem o modo: `papel_foto` com as versões, e `online_objetiva` sem elas', async () => {
      const noPapel = await rotas.aplicar(a.professora, corpoDoPapel(await criarAtividade(bancada, a), { versoes: 4, embaralhar: TUDO }))
      expect(noPapel.status).toBe(201)
      expect(atividadeAplicadaResponseSchema.parse(noPapel.corpo)).toMatchObject({ modo: 'papel_foto', versoes: 4 })
      const id = noPapel.corpo['id'] as string
      const respostaOnline = await rotas.aplicar(a.professora, { artefatoId: await criarAtividade(bancada, a), turmaId: a.turma, avaliativa: true, janela: janelaDe(), duracaoMin: 40 })
      expect(respostaOnline.status).toBe(201)
      expect(atividadeAplicadaResponseSchema.parse(respostaOnline.corpo)).toMatchObject({ modo: 'online_objetiva', versoes: null })
      const online = respostaOnline.corpo['id'] as string
      const lista = listaDeAtividadesAplicadasResponseSchema.parse((await rotas.listar(a.professora, `?turmaId=${a.turma}&limite=50`)).corpo)
      expect(lista.itens.find((item) => item.id === id)).toMatchObject({ modo: 'papel_foto', versoes: 4 })
      expect(lista.itens.find((item) => item.id === online)).toMatchObject({ modo: 'online_objetiva', versoes: null })
    })
  })

  describe('o que o aplicar recusa', () => {
    it('um `400` por campo, com o resto do corpo válido: duração, sem janela, não avaliativa, versões 0, 5 e ausentes, online com versões, versões sem embaralhar, tempo adicional, chave a mais; nada é gravado, e 4 versões passa', async () => {
      const artefatoId = await criarAtividade(bancada, a)
      for (const [campo, extra] of [
        ['duracaoMin', { duracaoMin: 40 }],
        ['janela', { janela: undefined }],
        ['avaliativa', { avaliativa: false }],
        ['versoes 0', { versoes: 0 }],
        ['versoes 5', { versoes: 5 }],
        ['versoes ausente', { versoes: undefined }],
        ['online com versoes', { modo: 'online_objetiva', duracaoMin: 40 }],
        ['versoes sem embaralhar', { versoes: 2, embaralhar: SEM_EMBARALHAR }],
        ['tempo adicional', { tempoAdicional: [{ alunoId: ana.usuarioId, percentual: 25 }] }],
        ['modo desconhecido', { modo: 'presencial' }],
        ['imagem', { imagem: 'x' }],
      ] as const) {
        expect(erro(await rotas.aplicar(a.professora, corpoDoPapel(artefatoId, extra))), campo).toEqual(ENTRADA_INVALIDA)
      }
      expect(await contar('atividade_aplicada', 'artefato_id = $1', [artefatoId])).toBe(0)
      expect(await contar('versao_da_prova', 'escola_id = $1 and numero > 4', [a.escolaId])).toBe(0)
      const quatro = await rotas.aplicar(a.professora, corpoDoPapel(artefatoId, { versoes: 4, embaralhar: TUDO }))
      expect(quatro.status).toBe(201)
      expect(await versoesDa(quatro.corpo['id'] as string)).toHaveLength(4)
    })

    it('mais versões que ordens distintas: 1 questão com 2 versões e 2 questões com 3, só embaralhando as questões, são `ENTRADA_INVALIDA` e não gravam nada; 2 questões com 2 versões e 1 questão com 4 versões e alternativas passam, com ordens diferentes', async () => {
      const umaQuestao = await criarAtividade(bancada, a, { conteudo: conteudoDeTeste(a.materialId, 'Uma questão', [0]) })
      const duasQuestoes = await criarAtividade(bancada, a, { conteudo: conteudoDeTeste(a.materialId, 'Duas questões', [0, 1]) })
      const SO_QUESTOES = { questoes: true, alternativas: false }
      expect(erro(await rotas.aplicar(a.professora, corpoDoPapel(umaQuestao, { versoes: 2, embaralhar: SO_QUESTOES })))).toEqual(ENTRADA_INVALIDA)
      expect(erro(await rotas.aplicar(a.professora, corpoDoPapel(duasQuestoes, { versoes: 3, embaralhar: SO_QUESTOES })))).toEqual(ENTRADA_INVALIDA)
      expect(await contar('atividade_aplicada', 'artefato_id = any($1::uuid[])', [[umaQuestao, duasQuestoes]])).toBe(0)
      expect(await contar('versao_da_prova', 'escola_id = $1 and atividade_aplicada_id in (select id from atividade_aplicada where artefato_id = any($2::uuid[]))', [a.escolaId, [umaQuestao, duasQuestoes]])).toBe(0)
      const duas = await rotas.aplicar(a.professora, corpoDoPapel(duasQuestoes, { versoes: 2, embaralhar: SO_QUESTOES }))
      expect(duas.status).toBe(201)
      expect(new Set((await versoesDa(duas.corpo['id'] as string)).map((versao) => JSON.stringify(versao.ordem))).size).toBe(2)
      const quatro = await rotas.aplicar(a.professora, corpoDoPapel(await criarAtividade(bancada, a, { conteudo: conteudoDeTeste(a.materialId, 'Uma questão', [0]) }), { versoes: 4, embaralhar: { questoes: false, alternativas: true } }))
      expect(quatro.status).toBe(201)
      expect(new Set((await versoesDa(quatro.corpo['id'] as string)).map((versao) => JSON.stringify(versao.ordem))).size).toBe(4)
    })

    it('artefato que não é atividade objetiva: `ENTRADA_INVALIDA`, e nada é gravado', async () => {
      const planoId = await criarPlanoDeAula(bancada, a)
      expect(erro(await rotas.aplicar(a.professora, corpoDoPapel(planoId)))).toEqual(ENTRADA_INVALIDA)
      expect(await contar('atividade_aplicada', 'artefato_id = $1', [planoId])).toBe(0)
    })

    it('a falha na última folha desfaz tudo: a aplicação, as versões e as folhas já inseridas não ficam', async () => {
      const ativos = (await ativosDaTurma(a.turma)).length
      const funcao = `teste_falha_na_ultima_folha_${randomUUID().replaceAll('-', '').slice(0, 8)}`
      const artefatoId = await criarAtividade(bancada, a)
      const gravado = async () => [await contar('atividade_aplicada', 'escola_id = $1', [a.escolaId]), await contar('versao_da_prova', 'escola_id = $1', [a.escolaId]), await contar('folha_resposta', 'escola_id = $1', [a.escolaId])]
      const antes = await gravado()
      await sql(
        `create function ${funcao}() returns trigger language plpgsql as $$
         begin
           if (select count(*) from folha_resposta where atividade_aplicada_id = new.atividade_aplicada_id) >= ${String(ativos - 1)} then raise exception 'falha de teste na última folha'; end if;
           return new;
         end $$`,
      )
      await sql(`create trigger ${funcao} before insert on folha_resposta for each row when (new.escola_id = '${a.escolaId}') execute function ${funcao}()`)
      try {
        const falhou = await rotas.aplicar(a.professora, corpoDoPapel(artefatoId, { versoes: 2 }))
        expect(falhou.status).toBe(500)
      } finally {
        await sql(`drop trigger ${funcao} on folha_resposta`)
        await sql(`drop function ${funcao}()`)
      }
      expect(await contar('atividade_aplicada', 'artefato_id = $1', [artefatoId])).toBe(0)
      // A aplicação, as versões e as folhas que já tinham sido inseridas da escola ficam como estavam: a transação toda foi desfeita.
      expect(await gravado()).toEqual(antes)
      expect(await contar('auditoria', `acao = 'atividade.aplicada' and depois ->> 'artefatoId' = $1`, [artefatoId])).toBe(0)
      // Sem o gatilho, o mesmo pedido passa e grava o jogo todo.
      const depois = await rotas.aplicar(a.professora, corpoDoPapel(artefatoId, { versoes: 2 }))
      expect(depois.status).toBe(201)
      expect(await folhasDa(depois.corpo['id'] as string)).toHaveLength(ativos)
    })
  })

  describe('o dia da prova', () => {
    it('o feriado: `PATCH /janela` antes da primeira leitura muda o dia, e as versões e as folhas ficam como estavam', async () => {
      const id = await aplicarNoPapel({ versoes: 2 })
      const folhasAntes = await folhasDa(id)
      const nova = janelaDe(120, 3 * 24 * 60)
      const resposta = await rotas.mudarJanela(a.professora, id, { janela: nova })
      expect(resposta.status).toBe(200)
      expect(atividadeAplicadaResponseSchema.parse(resposta.corpo)).toMatchObject({ modo: 'papel_foto', versoes: 2, janela: nova })
      const linha = await retratoDaJanela(id)
      expect({ abreEm: linha?.abre_em.toISOString(), fechaEm: linha?.fecha_em.toISOString() }).toEqual(nova)
      expect(await folhasDa(id)).toEqual(folhasAntes)
      expect(await versoesDa(id)).toHaveLength(2)
    })

    it('com a tentativa de uma leitura (por SQL), o `PATCH /janela` é recusado e o dia não muda', async () => {
      const id = await aplicarNoPapel()
      const antes = await retratoDaJanela(id)
      await lerPorSql(id, ana)
      expect(erro(await rotas.mudarJanela(a.professora, id, { janela: janelaDe(120, 3 * 24 * 60) }))).toEqual(PROVA_JA_COMECOU)
      expect(await retratoDaJanela(id)).toEqual(antes)
    })

    it('janela × leitura: a leitura segura a aplicação em `for share`, e o `PATCH` espera a trava, relê e é recusado', async () => {
      const id = await aplicarNoPapel()
      const antes = await retratoDaJanela(id)
      const conexao = await bancada.pool.connect()
      let mudanca: Promise<RespostaHttp> | undefined
      try {
        await conexao.query('begin')
        await conexao.query('select id from atividade_aplicada where id = $1 for share', [id])
        await conexao.query("insert into tentativa_atividade (escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id, enviada_em, envio) values ($1, $2, $3, $4, now(), 'papel')", [a.escolaId, a.anoLetivoId, id, ana.usuarioId])
        mudanca = rotas.mudarJanela(a.professora, id, { janela: janelaDe(120, 3 * 24 * 60) })
        await esperarNaTrava(bancada.pool, '%atividade_aplicada%for update%')
        await conexao.query('commit')
      } finally {
        conexao.release()
      }
      expect(erro(await (mudanca as Promise<RespostaHttp>))).toEqual(PROVA_JA_COMECOU)
      expect(await retratoDaJanela(id)).toEqual(antes)
      expect(await contar('tentativa_atividade', 'atividade_aplicada_id = $1', [id])).toBe(1)
    })

    it('tempo adicional e duração no `PATCH /janela` do papel são recusados, sem gravar; e a online com a mesma duração passa', async () => {
      const id = await aplicarNoPapel()
      const antes = await retratoDaJanela(id)
      expect(erro(await rotas.mudarJanela(a.professora, id, { tempoAdicional: [{ alunoId: ana.usuarioId, percentual: 25 }] }))).toEqual(ENTRADA_INVALIDA)
      expect(erro(await rotas.mudarJanela(a.professora, id, { duracaoMin: 40 }))).toEqual(ENTRADA_INVALIDA)
      expect(await retratoDaJanela(id)).toEqual(antes)
      expect(await contar('tempo_adicional', 'atividade_aplicada_id = $1', [id])).toBe(0)
      const online = await aplicarAtividade(rotas, a.professora, await criarAtividade(bancada, a), a.turma, true, { janela: janelaDe(90), duracaoMin: 40, tempoAdicional: [{ alunoId: ana.usuarioId, percentual: 25 }] })
      expect((await rotas.mudarJanela(a.professora, online, { tempoAdicional: [{ alunoId: bia.usuarioId, percentual: 50 }] })).status).toBe(200)
    })

    it('a extensão de tempo no papel é recusada, sem gravar; na online passa', async () => {
      const id = await aplicarNoPapel()
      expect(erro(await rotas.pedir(a.professora, 'POST', `/v1/atividades-aplicadas/${id}/extensoes`, { minutos: 10, chave: randomUUID() }))).toEqual(ENTRADA_INVALIDA)
      expect(await contar('extensao_de_tempo', 'atividade_aplicada_id = $1', [id])).toBe(0)
      const online = await aplicarAtividade(rotas, a.professora, await criarAtividade(bancada, a), a.turma, true, { duracaoMin: 40 })
      expect((await rotas.pedir(a.professora, 'POST', `/v1/atividades-aplicadas/${online}/extensoes`, { minutos: 10, chave: randomUUID() })).status).toBe(200)
      expect(await contar('extensao_de_tempo', 'atividade_aplicada_id = $1', [online])).toBe(1)
    })
  })

  describe('aplicar duas vezes, em paralelo', () => {
    it('o primeiro segura a aplicação já inserida; o segundo espera, e a corrida termina em uma aplicação, um jogo de folhas e `CONFLITO`', async () => {
      const artefatoId = await criarAtividade(bancada, a)
      const corpo = corpoDoPapel(artefatoId, { versoes: 2 })
      const parada = new WriteBlockTrigger(bancada.pool, { tabela: 'atividade_aplicada', evento: 'insert', quando: `new.artefato_id = '${artefatoId}'` })
      await parada.armar()
      let primeira: Promise<RespostaHttp> | undefined
      let segunda: Promise<RespostaHttp> | undefined
      try {
        primeira = rotas.aplicar(a.professora, corpo)
        await parada.esperarParadas()
        segunda = rotas.aplicar(a.professora, corpo)
        await esperarNaTrava(bancada.pool, '%artefato%for update%')
        await parada.soltar()
        expect((await primeira).status).toBe(201)
        expect(erro(await segunda)).toEqual({ status: 409, codigo: 'CONFLITO' })
      } finally {
        await parada.desarmar()
        await Promise.allSettled([primeira, segunda])
      }
      const aplicacoes = await sql<{ id: string }>('select id from atividade_aplicada where artefato_id = $1', [artefatoId])
      expect(aplicacoes).toHaveLength(1)
      const [unica] = aplicacoes
      expect(await folhasDa(unica?.id ?? '')).toHaveLength((await ativosDaTurma(a.turma)).length)
      expect(await versoesDa(unica?.id ?? '')).toHaveLength(2)
    })
  })

  describe('isolamento e permissão', () => {
    const contexto = (escola: EscolaComAssistente, sessao: TestSessao): RequestContext => ({ requisicaoId: randomUUID(), escolaId: escola.escolaId, usuarioId: sessao.usuarioId, papel: 'professor', sessaoId: sessao.sessaoId, anoLetivoId: escola.anoLetivoId })

    it('o artefato da escola B, ou a turma da B, no contexto da A: `404`, nada gravado em nenhuma das duas escolas', async () => {
      const artefatoDaB = await criarAtividade(bancada, b)
      const artefatoDaA = await criarAtividade(bancada, a)
      const gravado = async () => [await contar('folha_resposta', 'escola_id in ($1, $2)', [a.escolaId, b.escolaId]), await contar('versao_da_prova', 'escola_id in ($1, $2)', [a.escolaId, b.escolaId])]
      const antes = await gravado()
      expect(erro(await rotas.aplicar(a.professora, corpoDoPapel(artefatoDaB)))).toEqual(NAO_ENCONTRADO)
      expect(erro(await rotas.aplicar(a.professora, corpoDoPapel(artefatoDaA, { turmaId: b.turma })))).toEqual(NAO_ENCONTRADO)
      expect(await contar('atividade_aplicada', 'artefato_id in ($1, $2)', [artefatoDaA, artefatoDaB])).toBe(0)
      expect(await gravado()).toEqual(antes)
    })

    it('o professor com vínculo na turma, mas noutra disciplina: `404`, embora o vínculo confirmado exista', async () => {
      const artefatoId = await criarAtividade(bancada, a)
      expect(erro(await rotas.aplicar(a.deFisica, corpoDoPapel(artefatoId)))).toEqual(NAO_ENCONTRADO)
      expect(await contar('atividade_aplicada', 'artefato_id = $1', [artefatoId])).toBe(0)
      // E a professora de Química da outra turma não aplica na turma da colega.
      const emOutraTurma = await bancada.sessao(a.escolaId, 'professor')
      await vincularProfessor(bancada, a, emOutraTurma.usuarioId, a.outraTurma, a.quimica)
      expect(erro(await rotas.aplicar(emOutraTurma, corpoDoPapel(artefatoId)))).toEqual(NAO_ENCONTRADO)
    })

    it('a coordenação e o aluno no `POST`: `404`, o mesmo do inexistente (a guarda da matriz; regra 10, item 6), nada gravado', async () => {
      const artefatoId = await criarAtividade(bancada, a)
      expect(erro(await rotas.aplicar(a.coordenacao, corpoDoPapel(artefatoId)))).toEqual(NAO_ENCONTRADO)
      expect(erro(await rotas.aplicar(ana, corpoDoPapel(artefatoId)))).toEqual(NAO_ENCONTRADO)
      expect(await contar('atividade_aplicada', 'artefato_id = $1', [artefatoId])).toBe(0)
    })

    it('escola sem ano letivo em curso: `404`, nada gravado', async () => {
      const artefatoId = await criarAtividade(bancada, a)
      const antes = await sql<{ situacao: string }>('select situacao from ano_letivo where id = $1', [a.anoLetivoId])
      await sql("update ano_letivo set situacao = 'encerrado' where id = $1", [a.anoLetivoId])
      try {
        expect(erro(await rotas.aplicar(a.professora, corpoDoPapel(artefatoId)))).toEqual(NAO_ENCONTRADO)
      } finally {
        await sql('update ano_letivo set situacao = $2 where id = $1', [a.anoLetivoId, antes[0]?.situacao])
      }
      expect(await contar('atividade_aplicada', 'artefato_id = $1', [artefatoId])).toBe(0)
    })

    it('o repository acha os alunos só da escola e do ano do contexto: a turma da A no contexto da B, ou no ano da B, volta vazia', async () => {
      const daA = await runInContext(contexto(a, a.professora), () => new AtividadeAplicadaRepository(bancada.banco).alunosAtivosDaTurma(a.turma))
      expect([...daA].sort()).toEqual(await ativosDaTurma(a.turma))
      expect(await runInContext(contexto(b, b.professora), () => new AtividadeAplicadaRepository(bancada.banco).alunosAtivosDaTurma(a.turma))).toEqual([])
      expect(await runInContext({ ...contexto(a, a.professora), anoLetivoId: b.anoLetivoId }, () => new AtividadeAplicadaRepository(bancada.banco).alunosAtivosDaTurma(a.turma))).toEqual([])
      // A escola da B com o ano e a turma da A: só o termo da escola separa.
      expect(await runInContext({ ...contexto(b, b.professora), anoLetivoId: a.anoLetivoId }, () => new AtividadeAplicadaRepository(bancada.banco).alunosAtivosDaTurma(a.turma))).toEqual([])
    })
  })
})
