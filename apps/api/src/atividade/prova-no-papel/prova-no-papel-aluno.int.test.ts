import { runInContext, type RequestContext } from '@educa/core'
import { meuDiagnosticoResponseSchema, minhasAtividadesResponseSchema, provaOnlineResponseSchema, type MinhaAtividade } from '@educa/shared'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { MedidorDeTeste } from '../../../../../tools/testes/metricas.ts'
import { aplicarAtividade, aprovarOLote, alunosComSessao, conteudoDeTeste, criarAtividade, responderProva, rotasDaAtividade, type RotasDaAtividade } from '../../../test/atividade.fixture.js'
import { montarEscolaComAssistente, type EscolaComAssistente } from '../../../test/escola-assistente.fixture.js'
import { SessaoFixtures, type TestSessao } from '../../../test/sessao.fixture.js'
import { subirApi, type RespostaHttp, type TestApi } from '../../../test/test-api.js'
import { TEST_APP_OPTIONS } from '../../../test/test-config.js'
import { SaidaDaAbaRepository } from '../minha-atividade/saida-da-aba.repository.js'

/**
 * A prova no papel do lado do aluno (prova-no-papel, 10.0; RF17; Tech Spec §4 e §7b): **as rotas do aluno ficam mudas até o lote dele ser aprovado**, e depois só a leitura do resultado sai. `comecar`, `tempo`, `respostas/:questao`, `enviar` e
 * `saidas-da-aba` respondem como a prova não começada (`NAO_ENCONTRADO`) antes e depois da aprovação, sem gravar nem contar nada; `prova` responde como a não começada até a aprovação e, aprovado o lote, como a online corrigida, na ordem do caderno dele; a lista
 * não diz que a folha foi lida; `meu-diagnostico` separa a anulada do branco.
 *
 * A prova de cada caso é de **uma versão só, com a ordem posta à mão** (a posição 1 é a questão 2, e cada questão tem as alternativas numa ordem que não é a original), como a da leitura e a do encerrar: a conta da posição e a da letra aparecem erradas, cada uma, na
 * resposta que o aluno lê. O caso das duas versões usa a ordem de cada uma, escrita à mão.
 */
describe('prova no papel: o aluno não começa, não responde e não vê a leitura antes da aprovação', () => {
  const bancada = new SessaoFixtures()
  const medidor = new MedidorDeTeste()
  let api: TestApi
  let rotas: RotasDaAtividade
  let a: EscolaComAssistente
  let ana: TestSessao
  let bia: TestSessao
  let davi: TestSessao
  let eva: TestSessao
  let doC: TestSessao
  let deB: TestSessao
  const MIN = 60_000
  const NAO_ENCONTRADO = { status: 404, codigo: 'NAO_ENCONTRADO' }
  const ID_INEXISTENTE = randomUUID()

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
  type LetraLida = { posicao: number; marca: string; conferida: boolean }
  const marcas = (...letras: string[]): LetraLida[] => letras.map((marca, indice) => ({ posicao: indice + 1, marca, conferida: marca === 'anulada' }))
  /**
   * O aluno da Ana, na versão 1, contra o gabarito `[0, 1, 2, 3, 0]`: p1 `D` é a q2, alternativa 1 (certa); p2 branco é a q3; p3 anulada é a q4; p4 `B` é a q5, alternativa 2 (errada); p5 `D` é a q1, alternativa 0 (certa).
   * Uma letra, um branco e uma anulada no mesmo aluno: duas certas, uma errada com letra, e as duas sem letra.
   */
  const DA_ANA = marcas('D', 'branco', 'anulada', 'B', 'D')
  const DA_BIA = marcas('A', 'A', 'A', 'A', 'A')
  const GABARITO_DE_20 = Array.from({ length: 20 }, (_, indice) => indice % 4)
  const LETRAS = ['A', 'B', 'C', 'D']

  const sql = async <Registro extends Record<string, unknown>>(texto: string, valores: unknown[] = []): Promise<Registro[]> => (await bancada.pool.query(texto, valores)).rows as Registro[]
  const erro = (resposta: RespostaHttp) => ({ status: resposta.status, codigo: resposta.corpo.erro?.codigo })
  const contexto = (sessao: TestSessao): RequestContext => ({ requisicaoId: randomUUID(), escolaId: a.escolaId, usuarioId: sessao.usuarioId, papel: 'aluno', sessaoId: sessao.sessaoId, anoLetivoId: a.anoLetivoId })

  interface OpcoesDaProva {
    readonly versoes?: 1 | 2
    /** As questões da prova; sem isto, as 5 do gabarito de teste, com a ordem `ORDEM` posta por SQL. */
    readonly gabarito?: readonly number[]
    /** A janela de hoje: aberta há 5 min, a prova do dia. Sem isto, a janela é a de amanhã. */
    readonly agora?: boolean
  }

  /** Aplica no papel e põe a ordem de cada versão por SQL. Um artefato novo a cada vez: a mesma atividade aberta duas vezes na turma é `CONFLITO`. */
  async function aplicarNoPapel({ versoes = 1, gabarito, agora = false }: OpcoesDaProva = {}): Promise<string> {
    const abre = new Date(Date.now() + (agora ? -5 : 24 * 60) * MIN)
    const resposta = await rotas.aplicar(a.professora, {
      artefatoId: await criarAtividade(bancada, a, { turmaId: a.turma, ...(gabarito === undefined ? {} : { conteudo: conteudoDeTeste(a.materialId, `Prova de ${String(gabarito.length)} questões`, gabarito) }) }),
      turmaId: a.turma,
      avaliativa: true,
      modo: 'papel_foto',
      versoes,
      janela: { abreEm: abre.toISOString(), fechaEm: new Date(abre.getTime() + 90 * MIN).toISOString() },
      embaralhar: { questoes: versoes > 1, alternativas: false },
    })
    if (resposta.status !== 201) throw new Error(`prova no papel não aplicada: ${String(resposta.status)} ${resposta.corpo.erro?.codigo ?? ''}`)
    const id = resposta.corpo['id'] as string
    if (gabarito === undefined) await porAsOrdens(id, versoes)
    return id
  }

  /** A ordem posta à mão em cada versão da aplicação (a da versão 2 só quando há duas). */
  async function porAsOrdens(id: string, versoes: 1 | 2): Promise<void> {
    await sql('update versao_da_prova set ordem = $2 where atividade_aplicada_id = $1 and numero = 1', [id, JSON.stringify(ORDEM)])
    if (versoes === 2) await sql('update versao_da_prova set ordem = $2 where atividade_aplicada_id = $1 and numero = 2', [id, JSON.stringify(ORDEM_DA_VERSAO_2)])
  }

  /** A professora lê a folha do aluno (as marcas na posição do caderno dele). */
  async function ler(id: string, aluno: TestSessao, lista: readonly LetraLida[]): Promise<void> {
    const [folha] = await sql<{ codigo: string }>('select codigo from folha_resposta where atividade_aplicada_id = $1 and aluno_id = $2 and substituida_em is null', [id, aluno.usuarioId])
    if (folha === undefined) throw new Error('aluno sem folha ativa')
    const lida = await rotas.pedir(a.professora, 'PUT', `/v1/atividades-aplicadas/${id}/papel/leituras/${folha.codigo}`, { marcas: lista })
    if (lida.status !== 200) throw new Error(`folha não lida: ${String(lida.status)} ${lida.corpo.erro?.codigo ?? ''}`)
  }

  const encerrar = async (id: string): Promise<void> => {
    const encerrada = await rotas.encerrar(a.professora, id)
    if (encerrada.status !== 200) throw new Error(`prova não encerrada: ${String(encerrada.status)}`)
  }

  /** Uma prova aplicada, com a Ana (a `DA_ANA`) e a Bia (a `DA_BIA`) lidas, encerrada e com o lote aprovado. A Davi e a Eva ficam sem leitura. */
  async function aprovada(): Promise<string> {
    const id = await aplicarNoPapel()
    await ler(id, ana, DA_ANA)
    await ler(id, bia, DA_BIA)
    await encerrar(id)
    await aprovarOLote(rotas, a.professora, id)
    return id
  }

  /** O que o aluno tem gravado numa prova: a tentativa, as respostas e as chaves de saída da aba. Antes e depois de uma rota muda, tem de ser o mesmo. */
  async function rastro(id: string, aluno: TestSessao) {
    return {
      tentativa: await sql('select envio, iniciada_em, enviada_em, saidas_da_aba from tentativa_atividade where atividade_aplicada_id = $1 and aluno_id = $2', [id, aluno.usuarioId]),
      respostas: await sql('select questao, alternativa, anulada, origem, sequencia from resposta_atividade where atividade_aplicada_id = $1 and aluno_id = $2 order by questao', [id, aluno.usuarioId]),
      chaves: await sql('select chave from saida_da_aba where atividade_aplicada_id = $1 and aluno_id = $2', [id, aluno.usuarioId]),
    }
  }

  const naLista = async (sessao: TestSessao, id: string): Promise<MinhaAtividade | undefined> => {
    const lista = await rotas.minhas(sessao, '?limite=100')
    expect(lista.status).toBe(200)
    return minhasAtividadesResponseSchema.parse(lista.corpo).itens.find((item) => item.id === id)
  }

  /** Todo caminho de chaves de um corpo JSON, para a varredura do DTO (`a.b[].c`). */
  const caminhos = (valor: unknown, caminho = ''): string[] => {
    if (Array.isArray(valor)) return valor.flatMap((item) => caminhos(item, `${caminho}[]`))
    if (valor !== null && typeof valor === 'object') return Object.entries(valor).flatMap(([chave, filho]) => [caminho === '' ? chave : `${caminho}.${chave}`, ...caminhos(filho, caminho === '' ? chave : `${caminho}.${chave}`)])
    return []
  }
  const SEM_VERSAO_NEM_ORIGEM = /versa?o|versoes|origem|registrada|folha|conferida/i

  /** As cinco rotas do aluno que ficam mudas, cada uma com o pedido que a tela faria. */
  const ROTAS_MUDAS: ReadonlyArray<readonly [string, (id: string, aluno: TestSessao) => Promise<RespostaHttp>]> = [
    ['`comecar`', (id, aluno) => rotas.comecar(aluno, id)],
    ['`tempo`', (id, aluno) => rotas.tempo(aluno, id)],
    ['`respostas/:questao`', (id, aluno) => rotas.responder(aluno, id, 1, 0)],
    ['`enviar`', (id, aluno) => rotas.enviar(aluno, id)],
    ['`saidas-da-aba`', (id, aluno) => rotas.saidaDaAba(aluno, id, { chave: randomUUID() })],
  ]

  beforeAll(async () => {
    api = await subirApi(medidor.medidor, { ambiente: { LIMITE_REQ_USUARIO_MIN: '2000', LIMITE_REQ_ESCOLA_MIN: '2000' } }, [], TEST_APP_OPTIONS)
    rotas = rotasDaAtividade(api)
    a = await montarEscolaComAssistente(api, bancada)
    ;[ana, bia, davi, eva] = (await alunosComSessao(bancada, a, a.turma, ['Aluna Sintética Ana', 'Aluna Sintética Bia', 'Aluno Sintético Davi', 'Aluna Sintética Eva'])) as [TestSessao, TestSessao, TestSessao, TestSessao]
    ;[doC] = (await alunosComSessao(bancada, a, a.outraTurma, ['Aluno Sintético do 2ºC'])) as [TestSessao]
    // Uma segunda escola, com um aluno: o que prova o isolamento entre escolas é ele não alcançar a prova no papel da escola `a`.
    const b = await montarEscolaComAssistente(api, bancada)
    ;[deB] = (await alunosComSessao(bancada, b, b.turma, ['Aluno Sintético da Escola B'])) as [TestSessao]
    // Um lote já aprovado na escola, antes de qualquer caso: o que prova que a aprovação de outra prova não abre a prova pendente é haver uma aprovada ao lado.
    await aprovada()
  })

  afterAll(async () => {
    await api.app.close()
    await bancada.fechar()
  })

  describe('antes da aprovação: a prova lida e não aprovada', () => {
    let aberta: string
    let encerradaPendente: string
    let de20: string

    beforeAll(async () => {
      aberta = await aplicarNoPapel()
      await ler(aberta, ana, DA_ANA)
      encerradaPendente = await aplicarNoPapel()
      await ler(encerradaPendente, ana, DA_ANA)
      await encerrar(encerradaPendente)
      de20 = await aplicarNoPapel({ gabarito: GABARITO_DE_20 })
      await ler(
        de20,
        ana,
        GABARITO_DE_20.map((gabarito, indice) => ({ posicao: indice + 1, marca: LETRAS[gabarito] as string, conferida: false })),
      )
    })

    it('lida e não aprovada, aberta: `prova` responde como a não começada, com o modo e a janela, sem questão nem resposta, para a lida e para quem não foi lido', async () => {
      for (const aluno of [ana, davi]) {
        const resposta = await rotas.prova(aluno, aberta)
        expect(resposta.status).toBe(200)
        const prova = provaOnlineResponseSchema.parse(resposta.corpo)
        expect(prova.comecou).toBe(false)
        expect(prova.modo).toBe('papel_foto')
        expect(prova.janela).not.toBeNull()
        expect(resposta.corpo['duracaoMin']).toBeNull()
        expect(Object.keys(resposta.corpo).sort()).toEqual(['atividadeAplicadaId', 'comecou', 'duracaoMin', 'janela', 'modo', 'titulo'])
      }
    })

    it('encerrada com o lote pendente: `prova` continua como a não começada, a da lida e a de quem não foi lido', async () => {
      const lotes = await sql<{ estado: string }>(`select estado from entrega where atividade_aplicada_id = $1 and tipo = 'lote_de_correcao'`, [encerradaPendente])
      expect(lotes.map(({ estado }) => estado)).toEqual(['pendente'])
      for (const aluno of [ana, davi]) {
        const resposta = await rotas.prova(aluno, encerradaPendente)
        expect(resposta.status).toBe(200)
        expect(provaOnlineResponseSchema.parse(resposta.corpo)).toMatchObject({ comecou: false, modo: 'papel_foto' })
      }
      expect(Object.keys((await rotas.prova(ana, encerradaPendente)).corpo)).not.toContain('questoes')
    })

    it.each(ROTAS_MUDAS)('%s antes da aprovação: responde como a prova não começada, e nada é gravado nem contado, na prova aberta, com a folha lida e sem ela', async (_nome, pedir) => {
      const antes = { ana: await rastro(aberta, ana), davi: await rastro(aberta, davi) }
      expect(antes.ana.tentativa).toHaveLength(1)
      expect(antes.davi.tentativa).toHaveLength(0)
      for (const aluno of [ana, davi]) expect(erro(await pedir(aberta, aluno))).toEqual(NAO_ENCONTRADO)
      expect({ ana: await rastro(aberta, ana), davi: await rastro(aberta, davi) }).toEqual(antes)
    })

    it('`comecar` com a janela de hoje recusa pelo serviço: `NAO_ENCONTRADO`, e nenhuma tentativa nasce (o gatilho do banco é só a última barreira)', async () => {
      const hoje = await aplicarNoPapel({ agora: true })
      expect(await rastro(hoje, davi)).toMatchObject({ tentativa: [] })
      const recusada = await rotas.comecar(davi, hoje)
      expect(erro(recusada)).toEqual(NAO_ENCONTRADO)
      expect(await rastro(hoje, davi)).toMatchObject({ tentativa: [] })
    })

    it('`comecar` com a janela de amanhã recusa pelo serviço, e não por `PROVA_FORA_DA_JANELA`: o aluno não vê que a janela ainda não abriu', async () => {
      expect(erro(await rotas.comecar(davi, aberta))).toEqual(NAO_ENCONTRADO)
    })

    it('antes: `respondidas` 0, sem `enviadaEm`, e `para_fazer` com a prova aberta, para o aluno lido com 20 respostas', async () => {
      const gravado = await rastro(de20, ana)
      expect(gravado.respostas).toHaveLength(20)
      // A tentativa do papel nasce com a hora da leitura em `iniciada_em`: a lista não a mostra, e é por isso que `iniciadaEm: null` na lista é o que mantém a `situacao` em `para_fazer` e não `em_andamento`.
      expect(gravado.tentativa).toMatchObject([{ envio: 'papel' }])
      expect(gravado.tentativa[0]?.['iniciada_em']).not.toBeNull()
      const item = await naLista(ana, de20)
      expect(item).toMatchObject({ respondidas: 0, enviadaEm: null, situacao: 'para_fazer', questoes: 20 })
      expect(await naLista(davi, de20)).toMatchObject({ respondidas: 0, enviadaEm: null, situacao: 'para_fazer' })
    })

    it('antes: encerrada e sem lote aprovado, o lido e o ausente leem `encerrada`, sem `enviadaEm`', async () => {
      for (const aluno of [ana, davi]) expect(await naLista(aluno, encerradaPendente)).toMatchObject({ respondidas: 0, enviadaEm: null, situacao: 'encerrada' })
    })

    it('encerrada com o lote rejeitado: `prova` continua como a não começada, a lista lê `encerrada`, e `meu-diagnostico` responde como o id que não existe', async () => {
      const rejeitada = await aplicarNoPapel()
      await ler(rejeitada, ana, DA_ANA)
      await encerrar(rejeitada)
      const correcao = await rotas.correcao(a.professora, rejeitada)
      expect(correcao.status).toBe(200)
      expect((await rotas.rejeitar(a.professora, (correcao.corpo['entrega'] as { id: string }).id)).status).toBe(200)
      const lotes = await sql<{ estado: string }>(`select estado from entrega where atividade_aplicada_id = $1 and tipo = 'lote_de_correcao'`, [rejeitada])
      expect(lotes.map(({ estado }) => estado)).toEqual(['rejeitada'])
      const resposta = await rotas.prova(ana, rejeitada)
      expect(resposta.status).toBe(200)
      expect(provaOnlineResponseSchema.parse(resposta.corpo)).toMatchObject({ comecou: false, modo: 'papel_foto' })
      expect(Object.keys(resposta.corpo)).not.toContain('questoes')
      expect(await naLista(ana, rejeitada)).toMatchObject({ respondidas: 0, enviadaEm: null, situacao: 'encerrada' })
      expect(erro(await rotas.diagnostico(ana, rejeitada))).toEqual(NAO_ENCONTRADO)
    })

    it('`meu-diagnostico` antes da aprovação responde como o id que não existe', async () => {
      for (const id of [aberta, encerradaPendente]) {
        const resposta = await rotas.diagnostico(ana, id)
        expect(erro(resposta)).toEqual(NAO_ENCONTRADO)
        expect(erro(resposta)).toEqual(erro(await rotas.diagnostico(ana, ID_INEXISTENTE)))
      }
    })
  })

  describe('depois da aprovação do lote', () => {
    let id: string

    beforeAll(async () => {
      id = await aprovada()
      // A Eva tem tentativa nesta prova, mas o lote aprovado não tem correção dela: a leitura dela depois de encerrada não existe pelo produto, e o SQL a põe para provar que a aprovação de outra aluna não a abre.
      await sql(`insert into tentativa_atividade (escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id, enviada_em, envio) values ($1, $2, $3, $4, now(), 'papel')`, [a.escolaId, a.anoLetivoId, id, eva.usuarioId])
    })

    it('aprovada: `prova` é `200` na ordem do caderno da aluna, com a ordem das alternativas de cada questão, e não na numeração original', async () => {
      const resposta = await rotas.prova(ana, id)
      expect(resposta.status).toBe(200)
      const prova = provaOnlineResponseSchema.parse(resposta.corpo)
      if (!prova.comecou) throw new Error('a prova aprovada devia vir em andamento')
      expect(prova.questoes.map((questao) => questao.numero)).toEqual(ORDEM.questoes)
      expect(prova.questoes.map((questao) => questao.ordemDasAlternativas)).toEqual(ORDEM.questoes.map((numero) => ORDEM.alternativas[numero - 1]))
      expect(prova.estado).toBe('encerrada')
    })

    it('aprovada: `respostas` só com a letra, na numeração original: o branco e a anulada da mesma aluna ficam fora', async () => {
      const gravadas = await sql<{ total: string }>('select count(*) as total from resposta_atividade where atividade_aplicada_id = $1 and aluno_id = $2', [id, ana.usuarioId])
      // Cinco linhas gravadas (três com letra, um branco, uma anulada), e o aluno lê três.
      expect(Number(gravadas[0]?.total)).toBe(5)
      const prova = provaOnlineResponseSchema.parse((await rotas.prova(ana, id)).corpo)
      if (!prova.comecou) throw new Error('a prova aprovada devia vir em andamento')
      expect(prova.respostas.map(({ questao, alternativa }) => ({ questao, alternativa }))).toEqual([
        { questao: 1, alternativa: 0 },
        { questao: 2, alternativa: 1 },
        { questao: 5, alternativa: 2 },
      ])
    })

    it('aprovada: nem `versao` nem origem em lugar nenhum de `prova`, e o `tempo` diz `papel` sem hora de envio', async () => {
      const resposta = await rotas.prova(ana, id)
      expect(caminhos(resposta.corpo).filter((campo) => SEM_VERSAO_NEM_ORIGEM.test(campo))).toEqual([])
      expect(caminhos(resposta.corpo).filter((campo) => /anulada/i.test(campo))).toEqual([])
      const prova = provaOnlineResponseSchema.parse(resposta.corpo)
      if (!prova.comecou) throw new Error('a prova aprovada devia vir em andamento')
      expect(prova.enviadaEm).toBeNull()
      expect(prova.tempo.envio).toBe('papel')
      expect(prova.tempo.limiteEm).toBeNull()
    })

    it('aprovada: `modo` e `janela` no `comecou: true`, e o aprovado do papel, com `tempo.envio` `papel`, passa por `provaOnlineResponseSchema`', async () => {
      const resposta = await rotas.prova(bia, id)
      const prova = provaOnlineResponseSchema.parse(resposta.corpo)
      expect(prova.comecou).toBe(true)
      expect(prova).toMatchObject({ modo: 'papel_foto', tempo: { envio: 'papel' } })
      const [aplicacao] = await sql<{ abre_em: Date; fecha_em: Date }>('select abre_em, fecha_em from atividade_aplicada where id = $1', [id])
      expect(resposta.corpo['janela']).toEqual({ abreEm: aplicacao?.abre_em.toISOString(), fechaEm: aplicacao?.fecha_em.toISOString() })
    })

    it('a prova online segue como era: `modo` `online_objetiva` e a `janela` no `comecou: true`, e a online enviada continua `enviada` na lista, com as respondidas dela', async () => {
      const artefatoId = await criarAtividade(bancada, a, { turmaId: a.turma })
      const online = await aplicarAtividade(rotas, a.professora, artefatoId, a.turma, true, { duracaoMin: 40 })
      expect(provaOnlineResponseSchema.parse((await rotas.prova(ana, online)).corpo)).toMatchObject({ comecou: false, modo: 'online_objetiva' })
      await responderProva(rotas, ana, online, [0, 1])
      const resposta = await rotas.prova(ana, online)
      expect(provaOnlineResponseSchema.parse(resposta.corpo)).toMatchObject({ comecou: true, modo: 'online_objetiva', tempo: { envio: 'aluno' } })
      expect(resposta.corpo['janela']).not.toBeNull()
      expect(await naLista(ana, online)).toMatchObject({ respondidas: 2, situacao: 'enviada' })
      expect((await naLista(ana, online))?.enviadaEm).not.toBeNull()
    })

    it('aprovada: a prova de duas versões vem na ordem do caderno de cada aluno, e as duas ordens são diferentes da original', async () => {
      const dois = await aplicarNoPapel({ versoes: 2 })
      const versaoDe = async (aluno: TestSessao) => Number((await sql<{ versao: number }>('select versao from folha_resposta where atividade_aplicada_id = $1 and aluno_id = $2 and substituida_em is null', [dois, aluno.usuarioId]))[0]?.versao)
      const versoes = new Map([ana, bia, davi, eva].map((aluno) => [aluno, 0]))
      for (const aluno of versoes.keys()) versoes.set(aluno, await versaoDe(aluno))
      const daVersao1 = [...versoes].find(([, versao]) => versao === 1)?.[0]
      const daVersao2 = [...versoes].find(([, versao]) => versao === 2)?.[0]
      if (daVersao1 === undefined || daVersao2 === undefined) throw new Error('a turma devia ter as duas versões')
      await ler(dois, daVersao1, DA_BIA)
      await ler(dois, daVersao2, DA_BIA)
      await encerrar(dois)
      await aprovarOLote(rotas, a.professora, dois)
      const ordemDe = async (aluno: TestSessao, ordem: typeof ORDEM) => {
        const prova = provaOnlineResponseSchema.parse((await rotas.prova(aluno, dois)).corpo)
        if (!prova.comecou) throw new Error('a prova aprovada devia vir em andamento')
        expect(prova.questoes.map((questao) => questao.numero)).toEqual(ordem.questoes)
        expect(prova.questoes.map((questao) => questao.ordemDasAlternativas)).toEqual(ordem.questoes.map((numero) => ordem.alternativas[numero - 1]))
      }
      await ordemDe(daVersao1, ORDEM)
      await ordemDe(daVersao2, ORDEM_DA_VERSAO_2)
    })

    it('`prova` do ausente e de quem tem tentativa sem correção no lote aprovado: como não começada', async () => {
      for (const aluno of [davi, eva]) {
        const resposta = await rotas.prova(aluno, id)
        expect(resposta.status).toBe(200)
        expect(provaOnlineResponseSchema.parse(resposta.corpo)).toMatchObject({ comecou: false, modo: 'papel_foto' })
      }
    })

    it.each(ROTAS_MUDAS)('%s depois da aprovação: responde como a prova não começada, e nada é gravado nem contado, para a aluna lida e para o ausente', async (_nome, pedir) => {
      const antes = { ana: await rastro(id, ana), davi: await rastro(id, davi) }
      for (const aluno of [ana, davi]) expect(erro(await pedir(id, aluno))).toEqual(NAO_ENCONTRADO)
      expect({ ana: await rastro(id, ana), davi: await rastro(id, davi) }).toEqual(antes)
    })

    it('depois: o lido lê `com_diagnostico`, o ausente `encerrada`, e nenhum dos dois lê `respondidas` nem `enviadaEm`', async () => {
      expect(await naLista(ana, id)).toMatchObject({ respondidas: 0, enviadaEm: null, situacao: 'com_diagnostico' })
      expect(await naLista(davi, id)).toMatchObject({ respondidas: 0, enviadaEm: null, situacao: 'encerrada' })
    })

    it('`meu-diagnostico`: a anulada vem `anulada: true` e errada, o branco não, a letra errada não, e a colega sem anulada não tem a chave', async () => {
      const resposta = await rotas.diagnostico(ana, id)
      expect(resposta.status).toBe(200)
      const diagnostico = meuDiagnosticoResponseSchema.parse(resposta.corpo)
      expect(diagnostico).toMatchObject({ acertos: 2, total: 5 })
      expect(diagnostico.questoes.map(({ numero, alternativa, correta }) => ({ numero, alternativa, correta }))).toEqual([
        { numero: 1, alternativa: 0, correta: true },
        { numero: 2, alternativa: 1, correta: true },
        { numero: 3, alternativa: null, correta: false },
        { numero: 4, alternativa: null, correta: false },
        { numero: 5, alternativa: 2, correta: false },
      ])
      expect(diagnostico.questoes.map((questao) => 'anulada' in questao)).toEqual([false, false, false, true, false])
      expect(diagnostico.questoes[3]?.anulada).toBe(true)
      const daColega = meuDiagnosticoResponseSchema.parse((await rotas.diagnostico(bia, id)).corpo)
      expect(daColega.questoes.map((questao) => 'anulada' in questao)).toEqual([false, false, false, false, false])
    })

    it('`meu-diagnostico` sem `versao`, `origem` nem a ordem do caderno: as chaves são as do diagnóstico online, mais `anulada` na questão', async () => {
      const campos = caminhos((await rotas.diagnostico(ana, id)).corpo)
      expect(campos.filter((campo) => SEM_VERSAO_NEM_ORIGEM.test(campo) || /ordem/i.test(campo))).toEqual([])
      expect(new Set(campos.filter((campo) => campo.startsWith('questoes[].')))).toEqual(
        new Set(['questoes[].numero', 'questoes[].alternativa', 'questoes[].anulada', 'questoes[].gabarito', 'questoes[].correta', 'questoes[].explicacao', 'questoes[].citacao', ...campos.filter((campo) => campo.startsWith('questoes[].citacao.'))]),
      )
    })

    it('`meu-diagnostico` do ausente continua como o id que não existe', async () => {
      expect(erro(await rotas.diagnostico(davi, id))).toEqual(erro(await rotas.diagnostico(davi, ID_INEXISTENTE)))
    })
  })

  describe('o isolamento e o repository', () => {
    it('aluno de outra turma da escola: a prova no papel não aparece na lista dele, e `prova`, `tempo` e `meu-diagnostico` respondem como a inexistente', async () => {
      const id = await aprovada()
      expect(await naLista(ana, id)).toBeDefined()
      expect(await naLista(doC, id)).toBeUndefined()
      expect(erro(await rotas.prova(doC, id))).toEqual(NAO_ENCONTRADO)
      expect(erro(await rotas.tempo(doC, id))).toEqual(NAO_ENCONTRADO)
      expect(erro(await rotas.diagnostico(doC, id))).toEqual(NAO_ENCONTRADO)
      for (const [, pedir] of ROTAS_MUDAS) expect(erro(await pedir(id, doC))).toEqual(NAO_ENCONTRADO)
    })

    it('aluno de outra escola: a prova no papel aprovada não aparece na lista dele, e `prova`, `tempo`, `meu-diagnostico` e as rotas mudas respondem como a inexistente', async () => {
      const id = await aprovada()
      expect(await naLista(ana, id)).toBeDefined()
      expect(await naLista(deB, id)).toBeUndefined()
      expect(erro(await rotas.prova(deB, id))).toEqual(NAO_ENCONTRADO)
      expect(erro(await rotas.prova(deB, id))).toEqual(erro(await rotas.prova(deB, ID_INEXISTENTE)))
      expect(erro(await rotas.tempo(deB, id))).toEqual(NAO_ENCONTRADO)
      expect(erro(await rotas.diagnostico(deB, id))).toEqual(NAO_ENCONTRADO)
      for (const [, pedir] of ROTAS_MUDAS) expect(erro(await pedir(id, deB))).toEqual(NAO_ENCONTRADO)
      expect(await rastro(id, deB)).toEqual({ tentativa: [], respostas: [], chaves: [] })
    })

    it('`SaidaDaAbaRepository`: a aplicação no papel não grava chave nem soma, mesmo com a tentativa do aluno e o contexto certos; a online grava', async () => {
      const { banco } = bancada
      const registrar = (sessao: TestSessao, id: string) => runInContext(contexto(sessao), () => new SaidaDaAbaRepository(banco).registrar(id, randomUUID()))
      // A prova online da escola existe antes: sem o termo que prende a aplicação à tentativa, ela sozinha deixaria o papel gravar.
      const online = await aplicarAtividade(rotas, a.professora, await criarAtividade(bancada, a, { turmaId: a.turma }), a.turma, true, { duracaoMin: 40 })
      const papel = await aplicarNoPapel({ agora: true })
      await ler(papel, ana, DA_ANA)
      expect((await rastro(papel, ana)).tentativa).toHaveLength(1)
      expect(await registrar(ana, papel)).toBe(false)
      expect(await rastro(papel, ana)).toMatchObject({ tentativa: [{ saidas_da_aba: 0 }], chaves: [] })
      // A mesma chamada numa prova online com tentativa grava: a recusa de cima é do modo, e não do contexto.
      expect((await rotas.comecar(bia, online)).status).toBe(200)
      expect(await registrar(bia, online)).toBe(true)
      expect(await rastro(online, bia)).toMatchObject({ tentativa: [{ saidas_da_aba: 1 }] })
    })
  })
})
