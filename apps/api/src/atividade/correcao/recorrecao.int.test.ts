import { CorrecaoDeObjetivaRepository, GabaritoRepository, runInContext, type RequestContext } from '@educa/core'
import { correcaoDoLoteResponseSchema, destaqueAbertoResponseSchema, listaDeAtividadesAplicadasResponseSchema, meuDiagnosticoResponseSchema, type PapelDeUsuario } from '@educa/shared'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { MedidorDeTeste } from '../../../../../tools/testes/metricas.ts'
import {
  alunosComSessao,
  aplicarAtividade,
  aprovarOLote,
  conteudoDeTeste,
  corrigirGabaritoNoBanco,
  criarAtividade,
  criarVersaoAdaptada,
  encerrarAtividade,
  GABARITO_DE_TESTE,
  responderProva,
  rotasDaAtividade,
  semearLote,
  type EstadoSemeado,
  type RotasDaAtividade,
} from '../../../test/atividade.fixture.js'
import { montarEscolaComAssistente, type EscolaComAssistente } from '../../../test/escola-assistente.fixture.js'
import { SessaoFixtures, type TestSessao } from '../../../test/sessao.fixture.js'
import { semearVolumeDoPlano } from '../../../test/volume-do-plano.fixture.js'
import { subirApi, type RespostaHttp, type TestApi } from '../../../test/test-api.js'
import { aguardar, WriteBlockTrigger } from '../../../test/write-block-trigger.js'

/**
 * "Corrigir de novo" recorrige o lote pelo gabarito efetivo (correcao-e-atencao, 4.0; Tech Spec, seções 1, 5.2 e 5.7; `cenarios.md`, RF2): com um `gabarito_corrigido` na questão (gravado por SQL: a rota é a 6.0), o
 * `encerrar` recalcula o pendente no lugar, ou dá ao aprovado um pendente com `substitui_id`; o aluno continua lendo o aprovado, pelo gabarito gravado nele. O efetivo da questão 2 de cada caso vai de B (1) para C (2).
 */
describe('recorrigir o lote pelo gabarito efetivo', () => {
  const bancada = new SessaoFixtures()
  const medidor = new MedidorDeTeste()
  const linhasDeLog: string[] = []
  let api: TestApi
  let rotas: RotasDaAtividade

  const GABARITO_COM_A_Q2_EM_C = [0, 2, 2, 3, 0]
  const NAO_ENCONTRADO = { status: 404, codigo: 'NAO_ENCONTRADO' }
  const CONFLITO = { status: 409, codigo: 'CONFLITO' }
  const MIN = 60_000

  const sql = async <Row extends Record<string, unknown>>(texto: string, valores: unknown[] = []): Promise<Row[]> => (await bancada.pool.query(texto, valores)).rows as Row[]
  const erro = (resposta: RespostaHttp) => ({ status: resposta.status, codigo: resposta.corpo.erro?.codigo })
  const contexto = (escolaId: string, anoLetivoId: string, sessao: TestSessao, papel: PapelDeUsuario): RequestContext => ({ requisicaoId: randomUUID(), escolaId, usuarioId: sessao.usuarioId, papel, sessaoId: sessao.sessaoId, anoLetivoId })
  const doProfessor = (escola: EscolaComAssistente): RequestContext => contexto(escola.escolaId, escola.anoLetivoId, escola.professora, 'professor')

  type Lote = { readonly id: string; readonly estado: string; readonly gabarito: number[] | null; readonly substitui_id: string | null }
  const lotesDe = (aplicacaoId: string) => sql<Lote>(`select id, estado, gabarito, substitui_id from entrega where atividade_aplicada_id = $1 and tipo = 'lote_de_correcao' order by id`, [aplicacaoId])
  const correcoesDe = (entregaId: string) =>
    sql<{ id: string; aluno_id: string; acertos: number; total: number; destaques: string[]; destaque_aberto_em: Date | null; destaque_aberto_por: string | null; corrigida_em: Date }>('select id, aluno_id, acertos, total, destaques, destaque_aberto_em, destaque_aberto_por, corrigida_em from correcao where entrega_id = $1 order by aluno_id', [entregaId])
  const acertosDe = async (entregaId: string): Promise<Map<string, number>> => new Map((await correcoesDe(entregaId)).map((correcao) => [correcao.aluno_id, correcao.acertos]))
  const lerCorrecao = async (sessao: TestSessao, id: string) => correcaoDoLoteResponseSchema.parse((await rotas.correcao(sessao, id)).corpo)
  const lerDiagnostico = async (aluno: TestSessao, id: string) => meuDiagnosticoResponseSchema.parse((await rotas.diagnostico(aluno, id)).corpo)
  const itemDaLista = async (escola: EscolaComAssistente, id: string) => listaDeAtividadesAplicadasResponseSchema.parse((await rotas.listar(escola.professora, `?turmaId=${escola.turma}&limite=100`)).corpo).itens.find((item) => item.id === id)
  const gabaritoDesatualizadoNaLista = async (escola: EscolaComAssistente, id: string) => (await itemDaLista(escola, id))?.gabaritoDesatualizado

  interface Turma {
    readonly escola: EscolaComAssistente
    readonly caio: TestSessao
    readonly ana: TestSessao
  }
  async function turmaNova(): Promise<Turma> {
    const escola = await montarEscolaComAssistente(api, bancada)
    const [ana] = (await alunosComSessao(bancada, escola, escola.turma, ['Aluna Sintética Ana Lima'])) as [TestSessao]
    return { escola, caio: escola.aluno, ana }
  }

  /** Uma atividade nova aplicada ao 2ºB, respondida como o caso pede e encerrada: o lote nasce pendente. */
  async function atividadeRespondida(turma: Turma, respostas: readonly (readonly [TestSessao, readonly (number | null)[]])[], titulo = `Lista sintética ${randomUUID()}`): Promise<{ id: string; artefatoId: string; entregaId: string; titulo: string }> {
    const { escola } = turma
    const artefatoId = await criarAtividade(bancada, escola, { conteudo: conteudoDeTeste(escola.materialId, titulo) })
    const id = await aplicarAtividade(rotas, escola.professora, artefatoId, escola.turma)
    for (const [aluno, marcadas] of respostas) await responderProva(rotas, aluno, id, marcadas)
    const entregaId = await encerrarAtividade(rotas, escola.professora, id)
    if (entregaId === null) throw new Error('o lote não nasceu')
    return { id, artefatoId, entregaId, titulo }
  }

  /** Caio acerta 4 (erra a 5), Ana erra só a questão 2 (marca C): com a questão 2 corrigida para C, Ana passa a 5 e Caio a 3. */
  const respostasDoCaso = (turma: Turma): readonly (readonly [TestSessao, readonly (number | null)[]])[] => [
    [turma.caio, [0, 1, 2, 3, 1]],
    [turma.ana, [0, 2, 2, 3, 0]],
  ]

  beforeAll(async () => {
    api = await subirApi(medidor.medidor, { ambiente: { LIMITE_REQ_USUARIO_MIN: '2000', LIMITE_REQ_ESCOLA_MIN: '2000' } }, linhasDeLog)
    rotas = rotasDaAtividade(api)
  })

  afterAll(async () => {
    await api.app.close()
    await bancada.fechar()
  })

  describe('o lote aprovado e o lote pendente', () => {
    it('o aprovado desatualizado ganha um pendente com `substitui_id`, e o aluno e o desempenho continuam lendo o aprovado, no gabarito dele', async () => {
      const turma = await turmaNova()
      const { escola } = turma
      const { id, artefatoId, entregaId } = await atividadeRespondida(turma, respostasDoCaso(turma))
      await aprovarOLote(rotas, escola.professora, id)
      const diagnosticoAntes = await lerDiagnostico(turma.ana, id)
      const desempenhoAntes = (await rotas.desempenho(escola.professora, escola.turma)).corpo
      expect(diagnosticoAntes).toMatchObject({ acertos: 4, total: 5 })
      expect(diagnosticoAntes.questoes[1]).toMatchObject({ alternativa: 2, gabarito: 1, correta: false })

      // O lote está em B, o efetivo passa a C, e ainda não há pendente.
      await corrigirGabaritoNoBanco(bancada, escola, artefatoId, 2, 2)
      expect(await lotesDe(id)).toMatchObject([{ id: entregaId, estado: 'aprovada', substitui_id: null }])
      expect((await rotas.encerrar(escola.professora, id)).status).toBe(200)

      const lotes = await lotesDe(id)
      expect(lotes.map((lote) => lote.estado).sort()).toEqual(['aprovada', 'pendente'])
      const pendente = lotes.find((lote) => lote.estado === 'pendente')
      expect(pendente).toMatchObject({ substitui_id: entregaId, gabarito: GABARITO_COM_A_Q2_EM_C })
      // O pendente é a conta no gabarito novo: Ana passa a 5 e Caio a 3. O aprovado fica como estava.
      expect(await acertosDe(pendente?.id ?? '')).toEqual(new Map([[turma.ana.usuarioId, 5], [turma.caio.usuarioId, 3]]))
      expect(await acertosDe(entregaId)).toEqual(new Map([[turma.ana.usuarioId, 4], [turma.caio.usuarioId, 4]]))
      // O aluno e o desempenho da turma leem o aprovado, nada do recorrigido antes da aprovação (D56).
      expect(await lerDiagnostico(turma.ana, id)).toEqual(diagnosticoAntes)
      expect((await rotas.desempenho(escola.professora, escola.turma)).corpo).toEqual(desempenhoAntes)
      // A tela é a do pendente, já no efetivo: não está desatualizado.
      const lote = await lerCorrecao(escola.professora, id)
      expect(lote.entrega).toMatchObject({ id: pendente?.id, estado: 'pendente' })
      expect(lote.gabaritoDesatualizado).toBe(false)
      expect(lote.resumo.porQuestao[1]).toMatchObject({ numero: 2, gabarito: 2, acertos: 1 })
    })

    it('o pendente desatualizado é recalculado no lugar: o mesmo lote, o `gabarito` novo, as aberturas perdidas, e a leitura anterior não aprova (`CONFLITO`)', async () => {
      const turma = await turmaNova()
      const { escola } = turma
      const [bia] = (await alunosComSessao(bancada, escola, escola.turma, ['Aluna Sintética Bia Souza'])) as [TestSessao]
      const { id, artefatoId, entregaId } = await atividadeRespondida(turma, [...respostasDoCaso(turma), [bia, []]])
      // A professora lê e abre o destaque da Bia (em branco): é a leitura que a recorreção vai invalidar.
      const lida = await lerCorrecao(escola.professora, id)
      expect(lida.destaques.map((destaque) => destaque.alunoId)).toEqual([bia.usuarioId])
      expect((await rotas.abrirDestaque(escola.professora, id, bia.usuarioId)).status).toBe(200)
      const antes = await correcoesDe(entregaId)
      expect(antes.find((correcao) => correcao.aluno_id === bia.usuarioId)).toMatchObject({ destaque_aberto_por: escola.professora.usuarioId })
      expect(antes.find((correcao) => correcao.aluno_id === bia.usuarioId)?.destaque_aberto_em).toBeInstanceOf(Date)

      await corrigirGabaritoNoBanco(bancada, escola, artefatoId, 2, 2)
      // O pendente, ainda no gabarito de antes, está desatualizado: a tela e a lista pedem "Corrigir de novo".
      expect((await lerCorrecao(escola.professora, id)).gabaritoDesatualizado).toBe(true)
      expect(await gabaritoDesatualizadoNaLista(escola, id)).toBe(true)
      expect((await rotas.encerrar(escola.professora, id)).status).toBe(200)

      // O mesmo lote, no gabarito novo; nenhum lote a mais.
      expect(await lotesDe(id)).toMatchObject([{ id: entregaId, estado: 'pendente', gabarito: GABARITO_COM_A_Q2_EM_C, substitui_id: null }])
      expect(await acertosDe(entregaId)).toEqual(new Map([[turma.ana.usuarioId, 5], [turma.caio.usuarioId, 3], [bia.usuarioId, 0]]))
      const depois = await correcoesDe(entregaId)
      expect(depois.map((correcao) => correcao.aluno_id)).toEqual(antes.map((correcao) => correcao.aluno_id))
      // A abertura se perdeu: a professora abriu a correção antiga, e não esta.
      expect(depois.find((correcao) => correcao.aluno_id === bia.usuarioId)).toMatchObject({ destaques: ['em_branco'], destaque_aberto_em: null, destaque_aberto_por: null })
      // Cada correção foi regravada agora: a hora da correção anda, e o id da linha é o mesmo (recalculada no lugar, e não apagada e feita de novo).
      for (const correcao of depois) {
        const anterior = antes.find((velha) => velha.aluno_id === correcao.aluno_id)
        expect(correcao.id).toBe(anterior?.id)
        expect(correcao.corrigida_em.getTime()).toBeGreaterThan(anterior?.corrigida_em.getTime() ?? Infinity)
      }
      // A leitura anterior não aprova; relida e com o destaque aberto de novo, aprova.
      // Este `CONFLITO` tem duas causas juntas: a abertura perdida do destaque da Bia e a leitura que ficou velha. O caso "aprovar × correção" prova a leitura velha sozinha, sem destaque; este prova a abertura perdida.
      expect(erro(await rotas.aprovarLote(escola.professora, entregaId))).toEqual(CONFLITO)
      expect((await lotesDe(id))[0]?.estado).toBe('pendente')
      // Recalculado, o pendente já está no efetivo: nada a corrigir de novo.
      expect((await lerCorrecao(escola.professora, id)).gabaritoDesatualizado).toBe(false)
      expect(await gabaritoDesatualizadoNaLista(escola, id)).toBe(false)
      await aprovarOLote(rotas, escola.professora, id)
      expect((await lotesDe(id))[0]?.estado).toBe('aprovada')
    })

    it('o encerrar repetido, com o lote já no efetivo e o artefato em outro gabarito, não escreve nada', async () => {
      const turma = await turmaNova()
      const { escola } = turma
      const artefatoId = await criarAtividade(bancada, escola)
      const id = await aplicarAtividade(rotas, escola.professora, artefatoId, escola.turma)
      for (const [aluno, marcadas] of respostasDoCaso(turma)) await responderProva(rotas, aluno, id, marcadas)
      // A correção do gabarito vem antes do primeiro encerrar: o lote nasce no efetivo, que não é o do artefato.
      await corrigirGabaritoNoBanco(bancada, escola, artefatoId, 2, 2)
      const entregaId = await encerrarAtividade(rotas, escola.professora, id)
      expect(await lotesDe(id)).toMatchObject([{ id: entregaId, estado: 'pendente', gabarito: GABARITO_COM_A_Q2_EM_C }])
      const correcoes = await correcoesDe(entregaId ?? '')
      expect(correcoes.find((correcao) => correcao.aluno_id === turma.ana.usuarioId)?.acertos).toBe(5)

      expect((await rotas.encerrar(escola.professora, id)).status).toBe(200)
      expect((await rotas.encerrar(escola.professora, id)).status).toBe(200)
      expect(await lotesDe(id)).toHaveLength(1)
      expect(await correcoesDe(entregaId ?? '')).toEqual(correcoes)

      // Depois de aprovado, também: o aprovado no efetivo não ganha pendente.
      await aprovarOLote(rotas, escola.professora, id)
      expect((await rotas.encerrar(escola.professora, id)).status).toBe(200)
      expect(await lotesDe(id)).toHaveLength(1)
      // E o aluno lê o gabarito do lote (C na questão 2), e não o do artefato (B): Ana acertou a questão 2.
      const diagnostico = await lerDiagnostico(turma.ana, id)
      expect(diagnostico.acertos).toBe(5)
      expect(diagnostico.questoes[1]).toMatchObject({ gabarito: 2, correta: true })
    })

    it('rejeitar o recorrigido deixa o aprovado valendo, com `gabaritoDesatualizado` verdadeiro na correção e na lista, e o `encerrar` cria outro recorrigido sobre o aprovado', async () => {
      const turma = await turmaNova()
      const { escola } = turma
      const { id, artefatoId, entregaId } = await atividadeRespondida(turma, respostasDoCaso(turma))
      await aprovarOLote(rotas, escola.professora, id)
      await corrigirGabaritoNoBanco(bancada, escola, artefatoId, 2, 2)
      await rotas.encerrar(escola.professora, id)
      const recorrigido = (await lotesDe(id)).find((lote) => lote.estado === 'pendente')
      expect(recorrigido).toBeDefined()
      expect((await rotas.rejeitar(escola.professora, recorrigido?.id ?? '')).status).toBe(200)

      // O aprovado continua o lote da tela, e o efetivo está em C: pede "Corrigir de novo", na tela e na lista.
      const lote = await lerCorrecao(escola.professora, id)
      expect(lote.entrega).toMatchObject({ id: entregaId, estado: 'aprovada' })
      expect(lote.gabaritoDesatualizado).toBe(true)
      expect(await itemDaLista(escola, id)).toMatchObject({ entrega: { id: entregaId, estado: 'aprovada' }, gabaritoDesatualizado: true })
      // Na mesma lista, a aplicação sem lote e a de um lote que ninguém corrigiu o gabarito não pedem nada.
      const semLote = await aplicarAtividade(rotas, escola.professora, artefatoId, escola.turma)
      const semCorrecao = await atividadeRespondida(turma, respostasDoCaso(turma))
      expect(await itemDaLista(escola, semLote)).toMatchObject({ entrega: null, gabaritoDesatualizado: false })
      expect(await itemDaLista(escola, semCorrecao.id)).toMatchObject({ entrega: { estado: 'pendente' }, gabaritoDesatualizado: false })
      expect((await lerDiagnostico(turma.ana, id)).acertos).toBe(4)

      // O segundo "Corrigir de novo" faz outro recorrigido sobre o aprovado, e o rejeitado fica.
      expect((await rotas.encerrar(escola.professora, id)).status).toBe(200)
      const lotes = await lotesDe(id)
      expect(lotes.map((item) => item.estado).sort()).toEqual(['aprovada', 'pendente', 'rejeitada'])
      expect(lotes.find((item) => item.estado === 'pendente')).toMatchObject({ substitui_id: entregaId, gabarito: GABARITO_COM_A_Q2_EM_C })
      expect(lotes.find((item) => item.id === recorrigido?.id)?.estado).toBe('rejeitada')
      expect((await lerCorrecao(escola.professora, id)).gabaritoDesatualizado).toBe(false)
    })

    it('a prova no papel de duas versões é corrigida pela numeração original: quem marcou a alternativa nova, na versão 2, passa a acertar, pelo gatilho `encerrar_papel`', async () => {
      const turma = await turmaNova()
      const { escola } = turma
      // A terceira aluna da turma: com duas versões, uma delas fica com um aluno só, e alguém tem folha e não marca nada.
      await alunosComSessao(bancada, escola, escola.turma, ['Aluna Sintética Bia Souza'])
      const artefatoId = await criarAtividade(bancada, escola)
      const abre = new Date(Date.now() + 24 * 60 * MIN)
      const aplicada = await rotas.aplicar(escola.professora, {
        artefatoId,
        turmaId: escola.turma,
        avaliativa: true,
        modo: 'papel_foto',
        versoes: 2,
        janela: { abreEm: abre.toISOString(), fechaEm: new Date(abre.getTime() + 90 * MIN).toISOString() },
        embaralhar: { questoes: true, alternativas: false },
      })
      expect(aplicada.status).toBe(201)
      const id = aplicada.corpo['id'] as string
      // A posição 1 é a questão 5 na versão 2 e a questão 2 na versão 1, e cada questão tem as letras numa ordem que não é a original.
      await sql('update versao_da_prova set ordem = $2 where atividade_aplicada_id = $1 and numero = 1', [id, JSON.stringify({ questoes: [2, 3, 4, 5, 1], alternativas: [[1, 2, 3, 0], [2, 3, 0, 1], [3, 0, 1, 2], [3, 2, 1, 0], [0, 2, 1, 3]] })])
      await sql('update versao_da_prova set ordem = $2 where atividade_aplicada_id = $1 and numero = 2', [id, JSON.stringify({ questoes: [5, 4, 3, 2, 1], alternativas: [[3, 2, 1, 0], [0, 3, 2, 1], [1, 0, 3, 2], [2, 1, 0, 3], [3, 0, 2, 1]] })])
      const folhas = await sql<{ aluno_id: string; versao: number }>('select aluno_id, versao from folha_resposta where atividade_aplicada_id = $1 and substituida_em is null order by versao, aluno_id', [id])
      const daVersao1 = folhas.find((folha) => folha.versao === 1)
      const daVersao2 = folhas.find((folha) => folha.versao === 2)
      if (daVersao1 === undefined || daVersao2 === undefined) throw new Error('a turma não ficou nas duas versões')
      // Quem tem folha e não vai marcar nada sai das folhas, não do nome: quem cai em cada versão é sorteio.
      const semMarca = folhas.filter((folha) => folha.aluno_id !== daVersao1.aluno_id && folha.aluno_id !== daVersao2.aluno_id).map((folha) => folha.aluno_id)
      expect(semMarca).toHaveLength(1)
      // A mesma resposta lógica nas duas versões: q1 → A, q2 → B, q3 → D (errada), q4 → D, q5 → C (errada), contra `[0, 1, 2, 3, 0]`: 3 acertos.
      const marcas = (...letras: string[]) => letras.map((marca, indice) => ({ posicao: indice + 1, marca }))
      for (const [alunoId, lista] of [[daVersao1.aluno_id, marcas('D', 'A', 'A', 'B', 'D')], [daVersao2.aluno_id, marcas('C', 'D', 'C', 'D', 'D')]] as const) {
        expect((await rotas.pedir(escola.professora, 'PUT', `/v1/atividades-aplicadas/${id}/papel/alunos/${alunoId}/respostas`, { marcas: lista })).status).toBe(204)
      }
      const entregaId = await encerrarAtividade(rotas, escola.professora, id)
      expect([...(await acertosDe(entregaId ?? '')).values()]).toEqual([3, 3])

      // A questão 3 passa a ser D (3): quem marcou a alternativa original 3 nela, nas duas versões, passa a acertar.
      await corrigirGabaritoNoBanco(bancada, escola, artefatoId, 3, 3)
      expect((await rotas.encerrar(escola.professora, id)).status).toBe(200)
      expect(await lotesDe(id)).toMatchObject([{ id: entregaId, estado: 'pendente', gabarito: [0, 1, 3, 3, 0] }])
      expect(await acertosDe(entregaId ?? '')).toEqual(new Map([[daVersao1.aluno_id, 4], [daVersao2.aluno_id, 4]]))
      // O terceiro aluno tem folha e não marcou nada: nem a correção do encerrar nem a recorreção lhe inventam uma linha.
      expect((await acertosDe(entregaId ?? '')).has(semMarca[0] ?? '')).toBe(false)
    })

    it('o lote de antes da F6d (`gabarito` nulo) lê o gabarito do artefato, mesmo com o efetivo diferente, e o `encerrar` o recorrige', async () => {
      const turma = await turmaNova()
      const { escola } = turma
      const { id, artefatoId, entregaId } = await atividadeRespondida(turma, respostasDoCaso(turma))
      await aprovarOLote(rotas, escola.professora, id)
      // Como o lote gravado antes da F6d: sem gabarito. O efetivo da questão 2 muda para C.
      await sql('update entrega set gabarito = null where id = $1', [entregaId])
      await corrigirGabaritoNoBanco(bancada, escola, artefatoId, 2, 2)

      const diagnostico = await lerDiagnostico(turma.ana, id)
      expect(diagnostico.acertos).toBe(4)
      expect(diagnostico.questoes[1]).toMatchObject({ gabarito: 1, correta: false })
      expect((await lerCorrecao(escola.professora, id)).gabaritoDesatualizado).toBe(true)

      expect((await rotas.encerrar(escola.professora, id)).status).toBe(200)
      const pendente = (await lotesDe(id)).find((lote) => lote.estado === 'pendente')
      expect(pendente).toMatchObject({ substitui_id: entregaId, gabarito: GABARITO_COM_A_Q2_EM_C })
      // O lote de antes sem correção do gabarito, no mesmo efetivo do artefato, não ganha pendente.
      const outra = await atividadeRespondida(turma, respostasDoCaso(turma))
      await sql('update entrega set gabarito = null where id = $1', [outra.entregaId])
      expect((await rotas.encerrar(escola.professora, outra.id)).status).toBe(200)
      expect(await lotesDe(outra.id)).toHaveLength(1)
    })

    it('com a função suspensa o gabarito corrigido não recorrige nada; retomada a função, o `encerrar` recorrige', async () => {
      const turma = await turmaNova()
      const { escola } = turma
      const { id, artefatoId, entregaId } = await atividadeRespondida(turma, respostasDoCaso(turma))
      await aprovarOLote(rotas, escola.professora, id)
      await corrigirGabaritoNoBanco(bancada, escola, artefatoId, 2, 2)
      await sql('insert into suspensao_de_funcao (escola_id, funcao, suspensa_por) values ($1, $2, $3)', [escola.escolaId, 'correcao_de_objetiva', escola.coordenacao.usuarioId])
      expect((await rotas.encerrar(escola.professora, id)).status).toBe(200)
      expect(await lotesDe(id)).toMatchObject([{ id: entregaId, estado: 'aprovada' }])

      await sql('update suspensao_de_funcao set retomada_em = greatest(now(), suspensa_em), retomada_por = $2 where escola_id = $1', [escola.escolaId, escola.coordenacao.usuarioId])
      expect((await rotas.encerrar(escola.professora, id)).status).toBe(200)
      expect((await lotesDe(id)).find((lote) => lote.estado === 'pendente')).toMatchObject({ substitui_id: entregaId, gabarito: GABARITO_COM_A_Q2_EM_C })
    })

    it('a versão adaptada aplicada lê o gabarito corrigido do original: o lote dela nasce no efetivo', async () => {
      const turma = await turmaNova()
      const { escola } = turma
      const originalId = await criarAtividade(bancada, escola)
      const adaptadaId = await criarVersaoAdaptada(bancada, escola, originalId, 'aprovada')
      // A correção grava no original (6.0); a adaptada, que nunca teve registro, lê o do `origem_id`.
      await corrigirGabaritoNoBanco(bancada, escola, originalId, 2, 2)
      const id = await aplicarAtividade(rotas, escola.professora, adaptadaId, escola.turma)
      for (const [aluno, marcadas] of respostasDoCaso(turma)) await responderProva(rotas, aluno, id, marcadas)
      const entregaId = await encerrarAtividade(rotas, escola.professora, id)
      expect(await lotesDe(id)).toMatchObject([{ id: entregaId, gabarito: GABARITO_COM_A_Q2_EM_C }])
      expect(await acertosDe(entregaId ?? '')).toEqual(new Map([[turma.ana.usuarioId, 5], [turma.caio.usuarioId, 3]]))
      expect(await gabaritoDesatualizadoNaLista(escola, id)).toBe(false)
      // Outra correção no original (a questão 4 passa a A): a lista da adaptada, que lê os registros do `origem_id`, pede "Corrigir de novo".
      await corrigirGabaritoNoBanco(bancada, escola, originalId, 4, 0)
      expect(await gabaritoDesatualizadoNaLista(escola, id)).toBe(true)
    })
  })

  describe('o que recalcular um pendente não pode alcançar', () => {
    it('recalcular o pendente de uma atividade não mexe no lote nem nas correções de outra atividade da mesma turma, com os mesmos alunos', async () => {
      const turma = await turmaNova()
      const { escola } = turma
      const x = await atividadeRespondida(turma, respostasDoCaso(turma))
      const y = await atividadeRespondida(turma, respostasDoCaso(turma))
      const doYAntes = { lotes: await lotesDe(y.id), correcoes: await correcoesDe(y.entregaId) }
      await corrigirGabaritoNoBanco(bancada, escola, x.artefatoId, 2, 2)
      expect((await rotas.encerrar(escola.professora, x.id)).status).toBe(200)
      expect(await acertosDe(x.entregaId)).toEqual(new Map([[turma.ana.usuarioId, 5], [turma.caio.usuarioId, 3]]))
      // O da Y, no mesmo gabarito de antes, ficou como estava: o gabarito, as contas e a hora em que foram feitas.
      expect(await lotesDe(y.id)).toEqual(doYAntes.lotes)
      expect(await correcoesDe(y.entregaId)).toEqual(doYAntes.correcoes)
    })

    it('`recalcularLote` só recalcula o pendente da aplicação pedida, no contexto da dona: escola, ano, aplicação, id e estado errados lançam, e nada muda', async () => {
      const a = await turmaNova()
      const b = await turmaNova()
      const x = await atividadeRespondida(a, respostasDoCaso(a))
      const y = await atividadeRespondida(a, respostasDoCaso(a))
      const aprovadoDeX = await semearLote(bancada, a.escola, x.id, 'aprovada', { posicao: 1 })
      const antes = { lotes: await lotesDe(x.id), correcoes: await correcoesDe(x.entregaId) }
      const recalcular = (contextoDe: RequestContext, entregaId: string, aplicacaoId: string) =>
        runInContext(contextoDe, () => new CorrecaoDeObjetivaRepository(bancada.banco).recalcularLote(entregaId, aplicacaoId, [3, 3, 3, 3, 3], []))
      const escolaTrocada = contexto(b.escola.escolaId, a.escola.anoLetivoId, b.escola.professora, 'professor')
      const anoTrocado = contexto(a.escola.escolaId, randomUUID(), a.escola.professora, 'professor')
      const daDona = doProfessor(a.escola)
      const NAO_RECALCULADO = /lote pendente não recalculado/
      await expect(recalcular(escolaTrocada, x.entregaId, x.id)).rejects.toThrow(NAO_RECALCULADO)
      await expect(recalcular(anoTrocado, x.entregaId, x.id)).rejects.toThrow(NAO_RECALCULADO)
      // A aplicação de outra atividade da mesma escola, um id que não é lote, e o lote aprovado (que não é pendente) da mesma aplicação.
      await expect(recalcular(daDona, x.entregaId, y.id)).rejects.toThrow(NAO_RECALCULADO)
      await expect(recalcular(daDona, randomUUID(), x.id)).rejects.toThrow(NAO_RECALCULADO)
      await expect(recalcular(daDona, aprovadoDeX, x.id)).rejects.toThrow(NAO_RECALCULADO)
      expect(await lotesDe(x.id)).toEqual(antes.lotes)
      expect(await correcoesDe(x.entregaId)).toEqual(antes.correcoes)
      // E no contexto da dona, com os ids certos, recalcula: o lançar de cima é do escopo e dos ids, e não de o lote não poder ser recalculado.
      await recalcular(daDona, x.entregaId, x.id)
      expect((await lotesDe(x.id)).find((lote) => lote.id === x.entregaId)?.gabarito).toEqual([3, 3, 3, 3, 3])
    })
  })

  describe('o histórico do aluno, no cálculo e na abertura do destaque (RF2)', () => {
    const horario = (hora: number, minuto = 0) => new Date(Date.UTC(2026, 5, 10, hora, minuto))

    /** Uma correção de aluno num lote semeado: a aplicação e o aluno já existem (o aluno tem tentativa nela). */
    async function semearCorrecao(escola: EscolaComAssistente, entregaId: string, aplicacaoId: string, alunoId: string, acertos: number): Promise<void> {
      await sql(
        `insert into correcao (escola_id, ano_letivo_id, entrega_id, atividade_aplicada_id, aluno_id, acertos, total, em_branco, por_habilidade) values ($1, $2, $3, $4, $5, $6, 5, 0, '[]'::jsonb)`,
        [escola.escolaId, escola.anoLetivoId, entregaId, aplicacaoId, alunoId, acertos],
      )
    }

    it('o repository lê o lote aprovado **naquele instante**: o decidido antes do corte, menos o substituído cujo substituto foi aprovado antes dele, e nunca a própria aplicação', async () => {
      const turma = await turmaNova()
      const { escola, caio } = turma
      const lido = (corte: Date, excetoAplicacaoId: string) =>
        runInContext(doProfessor(escola), async () => (await new CorrecaoDeObjetivaRepository(bancada.banco).historicoAprovado([caio.usuarioId], escola.quimica, { antes: corte, excetoAplicacaoId })).map(({ titulo, acertos }) => `${titulo}:${String(acertos)}`).sort())
      let posicao = 0
      /** Uma aplicação de Caio (4 acertos no lote pendente real, que o histórico nunca conta) e os lotes semeados dela, cada um com 4, 5 ou 3 acertos. */
      async function aplicacao(titulo: string, lotes: readonly { readonly estado: EstadoSemeado; readonly hora: [number, number]; readonly acertos: number; readonly substitui?: number }[]): Promise<string> {
        const { id } = await atividadeRespondida(turma, [[caio, [0, 1, 2, 3, 1]]], titulo)
        const criados: string[] = []
        for (const lote of lotes) {
          posicao += 1
          const entregaId = await semearLote(bancada, escola, id, lote.estado, { posicao, decididaEm: horario(...lote.hora), ...(lote.substitui === undefined ? {} : { substituiId: criados[lote.substitui] ?? '' }) })
          await semearCorrecao(escola, entregaId, id, caio.usuarioId, lote.acertos)
          criados.push(entregaId)
        }
        return id
      }
      const a = await aplicacao('A', [{ estado: 'aprovada', hora: [11, 0], acertos: 4 }])
      await aplicacao('B', [{ estado: 'aprovada', hora: [13, 0], acertos: 4 }])
      // C: substituído às 9h, e o substituto foi aprovado às 11h30, antes do corte das 12h: só o substituto conta.
      await aplicacao('C', [{ estado: 'substituida', hora: [9, 0], acertos: 4 }, { estado: 'aprovada', hora: [11, 30], acertos: 5, substitui: 0 }])
      // D: o substituto só foi aprovado às 13h, depois do corte das 12h: ainda vale o substituído, que já estava aprovado.
      await aplicacao('D', [{ estado: 'substituida', hora: [9, 0], acertos: 4 }, { estado: 'aprovada', hora: [13, 0], acertos: 5, substitui: 0 }])
      // E: o substituto foi rejeitado antes do corte: não tira o lote dele do histórico, e o rejeitado nunca conta.
      await aplicacao('E', [{ estado: 'aprovada', hora: [10, 0], acertos: 4 }, { estado: 'rejeitada', hora: [11, 0], acertos: 5, substitui: 0 }])
      // F: duas trocas seguidas. Às 12h, F foi trocado pelo G (aprovado às 9h30), e o G ainda vale; o H só foi aprovado às 13h.
      await aplicacao('F', [{ estado: 'substituida', hora: [8, 0], acertos: 4 }, { estado: 'substituida', hora: [9, 30], acertos: 3, substitui: 0 }, { estado: 'aprovada', hora: [13, 0], acertos: 5, substitui: 1 }])

      // G: aprovado **no instante** do corte das 12h: o corte é estrito, o lote ainda não estava aprovado quando o outro nasceu.
      await aplicacao('G', [{ estado: 'aprovada', hora: [12, 0], acertos: 2 }])

      expect(await lido(horario(12), randomUUID())).toEqual(['A:4', 'C:5', 'D:4', 'E:4', 'F:3'])
      // Às 14h, tudo o que foi trocado saiu, e o que vale é o último lote de cada aplicação (o rejeitado nunca vale), e o G, do instante das 12h, já entrou.
      expect(await lido(horario(14), randomUUID())).toEqual(['A:4', 'B:4', 'C:5', 'D:5', 'E:4', 'F:5', 'G:2'])
      // A própria aplicação nunca entra: o lote do recorrigido não se compara com a aplicação que ele substitui.
      expect(await lido(horario(12), a)).toEqual(['C:5', 'D:4', 'E:4', 'F:3'])
    })

    it('o `fora_do_historico` do recorrigido não conta a aplicação dele mesma, e a abertura do destaque mostra o mesmo histórico', async () => {
      const turma = await turmaNova()
      const { escola, caio } = turma
      // O histórico de Caio: uma atividade em que ele acertou 0 de 5, aprovada.
      const x = await atividadeRespondida(turma, [[caio, [1, 2, 3, 0, 1]]], 'Atividade anterior')
      await aprovarOLote(rotas, escola.professora, x.id)
      // Na seguinte ele acerta 5 de 5: 100 pontos acima do histórico (0%), `fora_do_historico`, e a professora o abre e aprova.
      const y = await atividadeRespondida(turma, [[caio, [...GABARITO_DE_TESTE]]], 'Atividade seguinte')
      expect((await lerCorrecao(escola.professora, y.id)).destaques).toMatchObject([{ alunoId: caio.usuarioId, motivos: ['fora_do_historico'] }])
      await aprovarOLote(rotas, escola.professora, y.id)

      // A questão 5 passa a ser D: Caio acerta 4 de 5. Contra o histórico de 0 de 5 (sem a própria atividade), 80 pontos: continua `fora_do_historico`. Se o aprovado dele entrasse, o histórico seria 5 de 10 e a distância, 30.
      await corrigirGabaritoNoBanco(bancada, escola, y.artefatoId, 5, 3)
      expect((await rotas.encerrar(escola.professora, y.id)).status).toBe(200)
      const recorrigido = await lerCorrecao(escola.professora, y.id)
      expect(recorrigido.entrega.estado).toBe('pendente')
      expect(recorrigido.destaques).toMatchObject([{ alunoId: caio.usuarioId, acertos: 4, motivos: ['fora_do_historico'] }])
      // A abertura lê o mesmo histórico: só a atividade anterior.
      const aberto = destaqueAbertoResponseSchema.parse((await rotas.abrirDestaque(escola.professora, y.id, caio.usuarioId)).corpo)
      expect(aberto.historico).toEqual([{ titulo: x.titulo, acertos: 0, total: 5 }])
    })

    it('o pendente recalculado no lugar lê o histórico de quando o lote nasceu: a atividade aprovada depois não entra', async () => {
      const turma = await turmaNova()
      const { escola, caio } = turma
      const [bia] = (await alunosComSessao(bancada, escola, escola.turma, ['Aluna Sintética Bia Souza'])) as [TestSessao]
      // A Bia entrega em branco: o destaque `em_branco` não depende de histórico e é o que a professora abre.
      const y = await atividadeRespondida(turma, [[caio, [...GABARITO_DE_TESTE]], [bia, []]], 'Atividade corrigida de novo')
      expect((await lerCorrecao(escola.professora, y.id)).destaques.map((destaque) => destaque.alunoId)).toEqual([bia.usuarioId])
      // Depois que o lote nasceu, outra atividade em que os dois acertaram 0 de 5 é aprovada: não é histórico daquele lote.
      const x = await atividadeRespondida(turma, [[caio, [1, 2, 3, 0, 1]], [bia, [1, 2, 3, 0, 1]]], 'Atividade aprovada depois')
      await aprovarOLote(rotas, escola.professora, x.id)

      await corrigirGabaritoNoBanco(bancada, escola, y.artefatoId, 5, 3)
      expect((await rotas.encerrar(escola.professora, y.id)).status).toBe(200)
      expect((await lotesDe(y.id)).map((lote) => lote.id)).toEqual([y.entregaId])
      const recalculado = await lerCorrecao(escola.professora, y.id)
      // O cálculo leu o histórico de antes: o Caio (4 de 5) não ficou 80 pontos acima de um 0 de 5 que ainda não existia.
      expect(recalculado.destaques.map((destaque) => [destaque.alunoId, destaque.motivos])).toEqual([[bia.usuarioId, ['em_branco']]])
      expect(recalculado.outras).toMatchObject([{ alunoId: caio.usuarioId, acertos: 4 }])
      // E a abertura do destaque leu o mesmo corte: a Bia não tem histórico, porque a outra atividade foi aprovada depois de o lote nascer.
      const aberto = destaqueAbertoResponseSchema.parse((await rotas.abrirDestaque(escola.professora, y.id, bia.usuarioId)).corpo)
      expect(aberto.historico).toEqual([])
    })
  })

  describe('as corridas', () => {
    /** Há quem espere numa trava de linha com uma consulta que casa o padrão? */
    const haQuemEspere = async (padroes: readonly string[]): Promise<boolean> => {
      const { rows } = await bancada.pool.query<{ total: number }>(
        `select count(*)::int as total from pg_stat_activity where datname = current_database() and pid <> pg_backend_pid() and wait_event_type = 'Lock' and query ilike any($1::text[])`,
        [padroes],
      )
      return (rows[0]?.total ?? 0) > 0
    }
    /**
     * Espera a chamada ficar na fila da trava **ou** terminar: com a trava tirada do código (a mutação), a chamada não espera, termina, e o caso segue até a asserção do estado final, que cai pelo motivo certo
     * (e não por um prazo estourado). O padrão não tem o `for update` que a mutação tira.
     */
    const esperarNaFilaOuTerminar = async (chamada: Promise<unknown>, padroes: readonly string[]): Promise<void> => {
      let terminou = false
      void chamada.then(
        () => (terminou = true),
        () => (terminou = true),
      )
      await aguardar(async () => terminou || (await haQuemEspere(padroes)), `a chamada ficar na fila da trava (${padroes.join(' | ')})`)
    }
    const NA_LEITURA_DOS_LOTES = '%"criada_em" from "entrega"%'
    // O `pg_stat_activity.query` é cortado em 1024 bytes e o `for update` do `lock` da aplicação fica depois disso: o padrão é o começo da consulta (a única que espera aqui com essa projeção).
    const NA_ATUALIZACAO_DO_LOTE = 'update "entrega" set%'
    const NA_TRAVA_DA_APLICACAO = '%"artefato"."conteudo", "atividade_aplicada"."modo" from "atividade_aplicada"%'

    it('correção × aprovar: a aprovação segura o pendente; a correção espera, acha o aprovado desatualizado e cria o recorrigido', async () => {
      const turma = await turmaNova()
      const { escola } = turma
      const { id, artefatoId, entregaId } = await atividadeRespondida(turma, respostasDoCaso(turma))
      await lerCorrecao(escola.professora, id)
      await corrigirGabaritoNoBanco(bancada, escola, artefatoId, 2, 2)
      // Antes da gravação: as FKs da validação (a da aplicação toma `KEY SHARE`) ainda não rodaram, e a aprovação segura só o lote.
      const parada = new WriteBlockTrigger(bancada.pool, { tabela: 'validacao_do_lote', evento: 'insert', quando: `new.entrega_id = '${entregaId}'`, momento: 'before' })
      await parada.armar()
      let aprovacao: Promise<RespostaHttp> | undefined
      let correcao: Promise<RespostaHttp> | undefined
      try {
        aprovacao = rotas.aprovarLote(escola.professora, entregaId)
        await parada.esperarParadas()
        correcao = rotas.encerrar(escola.professora, id)
        // A aprovação tem o lote e a aplicação (a FK da validação); o `encerrar` espera a aplicação, e não o contrário (`40P01`).
        await esperarNaFilaOuTerminar(correcao, [NA_TRAVA_DA_APLICACAO, NA_LEITURA_DOS_LOTES])
        await parada.soltar()
        expect(erro(await aprovacao)).toEqual({ status: 200, codigo: undefined })
        expect(erro(await correcao)).toEqual({ status: 200, codigo: undefined })
      } finally {
        await parada.desarmar()
        await Promise.allSettled([aprovacao, correcao])
      }
      const lotes = await lotesDe(id)
      expect(lotes.map((lote) => lote.estado).sort()).toEqual(['aprovada', 'pendente'])
      expect(lotes.find((lote) => lote.estado === 'aprovada')?.id).toBe(entregaId)
      expect(lotes.find((lote) => lote.estado === 'pendente')).toMatchObject({ substitui_id: entregaId, gabarito: GABARITO_COM_A_Q2_EM_C })
    })

    it('aprovar × correção: a correção segura o pendente e o recalcula; a aprovação, que leu o lote de antes, responde `CONFLITO` e o lote segue pendente', async () => {
      const turma = await turmaNova()
      const { escola } = turma
      const { id, artefatoId, entregaId } = await atividadeRespondida(turma, respostasDoCaso(turma))
      await lerCorrecao(escola.professora, id)
      await corrigirGabaritoNoBanco(bancada, escola, artefatoId, 2, 2)
      const parada = new WriteBlockTrigger(bancada.pool, { tabela: 'correcao', evento: 'update', quando: `new.entrega_id = '${entregaId}'` })
      await parada.armar()
      let correcao: Promise<RespostaHttp> | undefined
      let aprovacao: Promise<RespostaHttp> | undefined
      try {
        correcao = rotas.encerrar(escola.professora, id)
        await parada.esperarParadas()
        aprovacao = rotas.aprovarLote(escola.professora, entregaId)
        await esperarNaFilaOuTerminar(aprovacao, ['%for key share%'])
        await parada.soltar()
        expect(erro(await correcao)).toEqual({ status: 200, codigo: undefined })
        expect(erro(await aprovacao)).toEqual(CONFLITO)
      } finally {
        await parada.desarmar()
        await Promise.allSettled([correcao, aprovacao])
      }
      expect(await lotesDe(id)).toMatchObject([{ id: entregaId, estado: 'pendente', gabarito: GABARITO_COM_A_Q2_EM_C }])
    })

    it('a aprovação de uma atividade não segura o `encerrar` de outra da mesma escola: ela trava só a aplicação do lote que decide', async () => {
      const turma = await turmaNova()
      const { escola } = turma
      const x = await atividadeRespondida(turma, respostasDoCaso(turma))
      await lerCorrecao(escola.professora, x.id)
      // A outra atividade, respondida e ainda aberta: o `encerrar` dela trava a aplicação dela.
      const outraId = await aplicarAtividade(rotas, escola.professora, await criarAtividade(bancada, escola), escola.turma)
      for (const [aluno, marcadas] of respostasDoCaso(turma)) await responderProva(rotas, aluno, outraId, marcadas)
      const parada = new WriteBlockTrigger(bancada.pool, { tabela: 'validacao_do_lote', evento: 'insert', quando: `new.entrega_id = '${x.entregaId}'`, momento: 'before' })
      await parada.armar()
      let aprovacao: Promise<RespostaHttp> | undefined
      try {
        aprovacao = rotas.aprovarLote(escola.professora, x.entregaId)
        await parada.esperarParadas()
        // A aprovação da X está parada com as travas dela, e o `encerrar` da outra passa sem esperar (o `statement_timeout` da API, de 2 s, o cortaria).
        expect(erro(await rotas.encerrar(escola.professora, outraId))).toEqual({ status: 200, codigo: undefined })
        expect(await lotesDe(outraId)).toMatchObject([{ estado: 'pendente' }])
        await parada.soltar()
        expect(erro(await aprovacao)).toEqual({ status: 200, codigo: undefined })
      } finally {
        await parada.desarmar()
        await Promise.allSettled([aprovacao])
      }
    })

    it('rejeitar × corrigir de novo: a rejeição segura o pendente; a correção cria outro recorrigido sobre o aprovado, e o rejeitado fica rejeitado', async () => {
      const turma = await turmaNova()
      const { escola } = turma
      const { id, artefatoId, entregaId } = await atividadeRespondida(turma, respostasDoCaso(turma))
      await aprovarOLote(rotas, escola.professora, id)
      await corrigirGabaritoNoBanco(bancada, escola, artefatoId, 2, 2)
      await rotas.encerrar(escola.professora, id)
      const recorrigido = (await lotesDe(id)).find((lote) => lote.estado === 'pendente')?.id ?? ''
      // O efetivo muda de novo, para o pendente também ficar desatualizado: é o que a correção tentaria recalcular.
      await corrigirGabaritoNoBanco(bancada, escola, artefatoId, 5, 3)

      const rejeicao = await bancada.pool.connect()
      let correcao: Promise<RespostaHttp> | undefined
      try {
        await rejeicao.query('begin')
        await rejeicao.query(`update entrega set estado = 'rejeitada', decidida_por = $2, decidida_em = now(), justificativa = 'Gabarito errado na questão 2.' where id = $1`, [recorrigido, escola.professora.usuarioId])
        correcao = rotas.encerrar(escola.professora, id)
        await esperarNaFilaOuTerminar(correcao, [NA_LEITURA_DOS_LOTES, NA_ATUALIZACAO_DO_LOTE])
        await rejeicao.query('commit')
        expect(erro(await correcao)).toEqual({ status: 200, codigo: undefined })
      } finally {
        await rejeicao.query('rollback').catch(() => undefined)
        rejeicao.release()
        await Promise.allSettled([correcao])
      }
      const lotes = await lotesDe(id)
      expect(lotes.map((lote) => lote.estado).sort()).toEqual(['aprovada', 'pendente', 'rejeitada'])
      expect(lotes.find((lote) => lote.id === recorrigido)?.estado).toBe('rejeitada')
      expect(lotes.find((lote) => lote.estado === 'pendente')).toMatchObject({ substitui_id: entregaId, gabarito: [0, 2, 2, 3, 3] })
    })
  })

  describe('o `EXPLAIN` do histórico (regra 80, item 8)', () => {
    it('a consulta do histórico lê a correção pelo índice do aluno e nunca varre `entrega`, `correcao`, a aplicação nem o artefato, com o volume da escola', async () => {
      const turma = await turmaNova()
      const { escola, caio } = turma
      const cliente = await bancada.pool.connect()
      try {
        await cliente.query('begin')
        // O volume sem montar as FKs: só dentro desta transação, que termina em `rollback`. 4000 lotes aprovados e uma correção em cada, 1 em 20 do Caio.
        await cliente.query('set local session_replication_role = replica')
        const correcoes = await cliente.query(
          `with base as (select n, gen_random_uuid() as aplicacao, case when n % 20 = 0 then $3::uuid else gen_random_uuid() end as aluno from generate_series(1, 4000) as n),
                lotes as (
                  insert into entrega (escola_id, ano_letivo_id, turma_id, funcao, tipo, atividade_aplicada_id, estado, decidida_por, decidida_em, criada_em)
                  select $1, $2, case when n % 40 = 0 then $4::uuid else gen_random_uuid() end, 'correcao_de_objetiva', 'lote_de_correcao', aplicacao, 'aprovada', $5, now() - n * interval '1 minute', now() - n * interval '2 minute' from base
                  returning id, atividade_aplicada_id
                )
           insert into correcao (escola_id, ano_letivo_id, entrega_id, atividade_aplicada_id, aluno_id, acertos, total, em_branco, por_habilidade)
           select $1, $2, lotes.id, lotes.atividade_aplicada_id, base.aluno, 3, 5, 0, '[]'::jsonb from lotes join base on base.aplicacao = lotes.atividade_aplicada_id`,
          [escola.escolaId, escola.anoLetivoId, caio.usuarioId, escola.turma, escola.professora.usuarioId],
        )
        // Um lote por linha da `base`: 4000 correções são também os 4000 lotes.
        expect(correcoes.rowCount).toBe(4000)
        // A aplicação e o artefato que o histórico junta, na mesma transação.
        await semearVolumeDoPlano(cliente, { escolaId: escola.escolaId, anoLetivoId: escola.anoLetivoId, turmaId: escola.turma, disciplinaId: escola.quimica, autorId: escola.professora.usuarioId }, ['artefato', 'atividade_aplicada'])
        for (const tabela of ['entrega', 'correcao']) await cliente.query(`analyze ${tabela}`)
        // Com o `seqscan` e o `bitmapscan` desligados o teste prova que há um caminho pelo índice com a escola, e não que o planejador o escolhe com as estatísticas reais.
        await cliente.query('set local enable_seqscan = off')
        await cliente.query('set local enable_bitmapscan = off')

        const consulta = runInContext(doProfessor(escola), () => new CorrecaoDeObjetivaRepository(bancada.banco).consultaDoHistorico([caio.usuarioId], escola.quimica, { antes: new Date(Date.now() + 3_600_000), excetoAplicacaoId: randomUUID() }))
        const { sql: texto, params } = consulta.toSQL()
        const { rows } = await cliente.query<{ 'QUERY PLAN': Array<{ Plan: Record<string, unknown> }> }>(`explain (format json) ${texto}`, params as unknown[])
        const nos: Array<Record<string, unknown>> = []
        const andar = (no: Record<string, unknown> | undefined): void => {
          if (no === undefined) return
          nos.push(no)
          for (const filho of (no['Plans'] as Array<Record<string, unknown>> | undefined) ?? []) andar(filho)
        }
        andar(rows[0]?.['QUERY PLAN'][0]?.Plan)
        const resumo = nos.map((no) => `${String(no['Node Type'])} ${String(no['Relation Name'] ?? '-')} ${String(no['Alias'] ?? '-')} ${String(no['Index Name'] ?? '-')} ${String(no['Index Cond'] ?? '')}`).join(' > ')
        const daCorrecao = nos.filter((no) => no['Relation Name'] === 'correcao')
        expect(daCorrecao.length, resumo).toBeGreaterThan(0)
        for (const no of daCorrecao) {
          expect(String(no['Index Name']), resumo).toBe('correcao_aluno_idx')
          expect(String(no['Index Cond']), resumo).toMatch(/escola_id.*aluno_id/)
        }
        // Nenhuma das tabelas do histórico, nem a do substituto, é varrida de ponta a ponta.
        const varridas = nos.filter((no) => ['entrega', 'correcao', 'atividade_aplicada', 'artefato'].includes(String(no['Relation Name'])) && no['Node Type'] === 'Seq Scan')
        expect(varridas, resumo).toEqual([])
        // O `substituto` é lido por índice que começa pela escola e pela turma (regra 80, item 8): um `Index Scan` inteiro em `entrega_ano_idx` não passaria.
        const doSubstituto = nos.filter((no) => no['Alias'] === 'substituto')
        expect(doSubstituto.length, resumo).toBeGreaterThan(0)
        for (const no of doSubstituto) expect(String(no['Index Cond']), resumo).toMatch(/escola_id.*turma_id/)
      } finally {
        await cliente.query('rollback')
        cliente.release()
      }
    })
  })

  describe('o escopo e o alcance', () => {
    it('o `gabarito.repository` lê o gabarito do artefato da aplicação no contexto da dona, e nada com os ids de outra escola, com a escola trocada ou com o ano letivo trocado', async () => {
      const a = await turmaNova()
      const b = await turmaNova()
      const daA = await atividadeRespondida(a, respostasDoCaso(a))
      const daB = await atividadeRespondida(b, respostasDoCaso(b))
      const questao2 = await corrigirGabaritoNoBanco(bancada, a.escola, daA.artefatoId, 2, 2)
      const questao4 = await corrigirGabaritoNoBanco(bancada, a.escola, daA.artefatoId, 4, 0)
      await corrigirGabaritoNoBanco(bancada, b.escola, daB.artefatoId, 3, 3)
      // Outra atividade da mesma escola A, com a correção dela: o gabarito de uma aplicação é o do artefato **dela**, e não o de toda a escola.
      const outraDaA = await atividadeRespondida(a, respostasDoCaso(a))
      const daOutra = await corrigirGabaritoNoBanco(bancada, a.escola, outraDaA.artefatoId, 1, 3)
      const dataDe = async (gabaritoCorrigidoId: string) => (await sql<{ corrigido_em: Date }>('select corrigido_em from gabarito_corrigido where id = $1', [gabaritoCorrigidoId]))[0]?.corrigido_em
      const { banco } = bancada
      // A questão e a alternativa, que é o que o efetivo lê, e a data; o autor (a 5.0, para a tela da recorreção) tem o caso dele em `substituicao.int.test.ts`.
      const daAplicacao = async (aplicacaoId: string, contextoDe: RequestContext) =>
        (await runInContext(contextoDe, () => new GabaritoRepository(banco).registrosDaAplicacao(aplicacaoId))).map(({ questao, alternativa, corrigidoEm }) => ({ questao, alternativa, corrigidoEm }))
      const dosOriginais = (ids: string[], contextoDe: RequestContext) => runInContext(contextoDe, () => new GabaritoRepository(banco).registrosDosOriginais(ids))

      // No contexto da dona acha, e só o dela, da mais antiga para a mais nova (a última da questão vale).
      const dela = [{ questao: 2, alternativa: 2 }, { questao: 4, alternativa: 0 }]
      // A leitura da aplicação traz também a data de cada correção (a 9.0 a mostra ao aluno): os registros dos originais, não.
      const comData = (registros: readonly { questao: number; alternativa: number }[], datas: readonly (Date | undefined)[]) => registros.map((registro, indice) => ({ ...registro, corrigidoEm: datas[indice] }))
      expect(await daAplicacao(daA.id, doProfessor(a.escola))).toEqual(comData(dela, [await dataDe(questao2), await dataDe(questao4)]))
      expect(await daAplicacao(outraDaA.id, doProfessor(a.escola))).toEqual(comData([{ questao: 1, alternativa: 3 }], [await dataDe(daOutra)]))
      expect([...(await dosOriginais([daA.artefatoId], doProfessor(a.escola))).entries()]).toEqual([[daA.artefatoId, dela]])
      // Com os ids da B no contexto da A: nada.
      expect(await daAplicacao(daB.id, doProfessor(a.escola))).toEqual([])
      expect((await dosOriginais([daB.artefatoId], doProfessor(a.escola))).size).toBe(0)
      // A escola trocada (a B, com o ano da A) e o ano trocado, cada um, com os ids da A.
      const escolaTrocada = contexto(b.escola.escolaId, a.escola.anoLetivoId, b.escola.professora, 'professor')
      const anoTrocado = contexto(a.escola.escolaId, randomUUID(), a.escola.professora, 'professor')
      for (const trocado of [escolaTrocada, anoTrocado]) {
        expect(await daAplicacao(daA.id, trocado)).toEqual([])
        expect((await dosOriginais([daA.artefatoId], trocado)).size).toBe(0)
      }
    })

    it('`lotesVigentes` acha o pendente e o aprovado **da aplicação pedida**, e nada com a escola trocada ou o ano trocado', async () => {
      const a = await turmaNova()
      const b = await turmaNova()
      // Duas aplicações da mesma escola, cada uma com o seu pendente (real) e o seu aprovado (semeado): quem esquecesse a aplicação acharia o lote da outra.
      const x = await atividadeRespondida(a, respostasDoCaso(a))
      const y = await atividadeRespondida(a, respostasDoCaso(a))
      const aprovadoDeX = await semearLote(bancada, a.escola, x.id, 'aprovada', { posicao: 1 })
      const aprovadoDeY = await semearLote(bancada, a.escola, y.id, 'aprovada', { posicao: 2 })
      const vigentes = (aplicacaoId: string, contextoDe: RequestContext) =>
        runInContext(contextoDe, async () => {
          const { pendente, aprovado } = await new CorrecaoDeObjetivaRepository(bancada.banco).lotesVigentes(aplicacaoId)
          return { pendente: pendente?.id, aprovado: aprovado?.id }
        })
      expect(await vigentes(x.id, doProfessor(a.escola))).toEqual({ pendente: x.entregaId, aprovado: aprovadoDeX })
      expect(await vigentes(y.id, doProfessor(a.escola))).toEqual({ pendente: y.entregaId, aprovado: aprovadoDeY })
      // Só o pendente, e só o aprovado (com um rejeitado ao lado): o estado de cada um é o que decide, e quem o esquecesse acharia o outro como se fosse o seu.
      const soPendente = await aplicarAtividade(rotas, a.escola.professora, await criarAtividade(bancada, a.escola), a.escola.turma)
      const pendenteSozinho = await semearLote(bancada, a.escola, soPendente, 'pendente', { posicao: 3 })
      const soAprovado = await aplicarAtividade(rotas, a.escola.professora, await criarAtividade(bancada, a.escola), a.escola.turma)
      const aprovadoSozinho = await semearLote(bancada, a.escola, soAprovado, 'aprovada', { posicao: 4 })
      await semearLote(bancada, a.escola, soAprovado, 'rejeitada', { posicao: 5 })
      expect(await vigentes(soPendente, doProfessor(a.escola))).toEqual({ pendente: pendenteSozinho, aprovado: undefined })
      expect(await vigentes(soAprovado, doProfessor(a.escola))).toEqual({ pendente: undefined, aprovado: aprovadoSozinho })
      // A escola trocada (a B, com o ano da A) e o ano trocado, cada um, com a aplicação da A: nenhum dos dois estados é achado.
      const escolaTrocada = contexto(b.escola.escolaId, a.escola.anoLetivoId, b.escola.professora, 'professor')
      const anoTrocado = contexto(a.escola.escolaId, randomUUID(), a.escola.professora, 'professor')
      for (const trocado of [escolaTrocada, anoTrocado]) expect(await vigentes(x.id, trocado)).toEqual({ pendente: undefined, aprovado: undefined })
    })

    it('aprovar o lote de outra escola e aprovar um id que não existe respondem igual, `NAO_ENCONTRADO`, e o lote da outra escola segue pendente', async () => {
      const a = await turmaNova()
      const b = await turmaNova()
      const daB = await atividadeRespondida(b, respostasDoCaso(b))
      await lerCorrecao(b.escola.professora, daB.id)
      const deOutraEscola = erro(await rotas.aprovarLote(a.escola.professora, daB.entregaId))
      expect(deOutraEscola).toEqual(NAO_ENCONTRADO)
      expect(erro(await rotas.aprovarLote(a.escola.professora, randomUUID()))).toEqual(deOutraEscola)
      expect(await lotesDe(daB.id)).toMatchObject([{ id: daB.entregaId, estado: 'pendente' }])
    })

    it('a escola sem ano letivo em curso: o `encerrar` é `NAO_ENCONTRADO`, mesmo com o efetivo diferente, e nada se grava', async () => {
      const turma = await turmaNova()
      const { escola } = turma
      const { id, artefatoId, entregaId } = await atividadeRespondida(turma, respostasDoCaso(turma))
      await aprovarOLote(rotas, escola.professora, id)
      await corrigirGabaritoNoBanco(bancada, escola, artefatoId, 2, 2)
      expect((await rotas.pedir(escola.coordenacao, 'POST', `/v1/anos-letivos/${escola.anoLetivoId}/encerrar`)).status).toBe(200)
      expect(erro(await rotas.encerrar(escola.professora, id))).toEqual(NAO_ENCONTRADO)
      expect(await lotesDe(id)).toMatchObject([{ id: entregaId, estado: 'aprovada' }])
    })
  })
})
