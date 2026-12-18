import { JobOutbox, JobOutboxRepository, LLMError, MAXIMO_DE_TRECHOS_DA_RUBRICA } from '@educa/core'
import { MENSAGENS_DE_ERRO, ErrorCode, TIPO_EXECUTAR_IA, artefatoResponseSchema, conteudoDeAtividadeSchema, type ConteudoDeAtividade, type Rubrica } from '@educa/shared'
import type { Redis } from 'ioredis'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest'
import { PEDIDOS_DE_RUBRICA_DO_ACHADO } from '../../../../packages/core/src/ia/__fixtures__/assistente-review-samples.js'
import { MedidorDeTeste } from '../../../../tools/testes/metricas.ts'
import { alunosComSessao, encerrarAtividade, rotasDaAtividade, aplicarAtividade } from '../../test/atividade.fixture.js'
import { comoPessoa, montarAnoAnterior, montarEscolaComAssistente, contarNaEscola, execucaoTerminada, vincularProfessor, zerarLimiteDePedidosDeIa, type EscolaComAssistente } from '../../test/escola-assistente.fixture.js'
import { montarEscolaComTurma } from '../../test/escola-turma.fixture.js'
import { FilaDeIa, type ModeloDeTeste } from '../../test/fila-de-ia.fixture.js'
import { enviarMaterial, esperarExtracao, variacaoDoPdf } from '../../test/material.fixture.js'
import { SessaoFixtures, type TestSessao } from '../../test/sessao.fixture.js'
import { chamar, type RespostaHttp, type TestApi } from '../../test/test-api.js'
import { IaRequestRateLimit, TETO_DE_PEDIDOS_DE_IA_POR_ESCOLA, TETO_DE_PEDIDOS_DE_IA_POR_USUARIO } from '../assistente/ai-request-rate-limit.js'
import { TrechoSearch } from '../material/trecho-search.js'
import { REDIS_LOGIN_CLIENT } from '../credencial/index.js'

/**
 * O cartão Rubrica (assistente-e-papel-na-discursiva, 4.0; RF2, Tech Spec §5.2 e §7b), com a API montada pelo `AppModule`, o Postgres do compose de teste, o material de demonstração enviado pela rota da coordenação,
 * a fila de IA de verdade e o adaptador falso. Onde o teste precisa de uma saída que o falso não dá, a tarefa roda no gateway de verdade, com a conferência dela, e só o `falso` da tarefa é trocado.
 *
 * Em cada caso de isolamento, a outra escola tem a turma, a disciplina e o material que a consulta alcançaria sem a cláusula de escopo (regra 10, item 5).
 */
describe('o cartão Rubrica', () => {
  const bancada = new SessaoFixtures()
  const medidor = new MedidorDeTeste()
  const linhasDeLog: string[] = []
  let api: TestApi
  let fila: FilaDeIa
  let a: EscolaComAssistente
  let b: EscolaComAssistente

  const ENUNCIADO = 'Explique o que é o reagente limitante de uma reação química.'
  /** Um parágrafo colado, sem pedido, apontador nem marca de aluno: passa a regra de entrada e, pelo tamanho, arma a segunda chave. */
  const COLADO = 'A internet mudou o jeito de estudar porque agora da para ver aulas em casa, falar com os colegas e procurar o que quiser a qualquer hora do dia, sem precisar sair.'

  const sql = async <Registro extends Record<string, unknown>>(texto: string, valores: unknown[] = []): Promise<Registro[]> => (await bancada.pool.query(texto, valores)).rows as Registro[]
  const corpo = (escola: EscolaComAssistente, extra: Record<string, unknown> = {}): Record<string, unknown> => ({ turmaId: escola.turma, disciplinaId: escola.quimica, formato: 'discursiva', enunciado: ENUNCIADO, niveis: 3, chaveEnvio: randomUUID(), ...extra })
  const pedir = async (sessao: TestSessao, pedido: unknown): Promise<RespostaHttp> => chamar(api.url, 'POST', '/v1/ferramentas/rubrica/gerar', await sessao.tokenNovo(), pedido)
  const semId = (resposta: RespostaHttp) => ({ status: resposta.status, codigo: resposta.corpo.erro?.codigo })

  /** O `202` do cartão e a execução já terminada, como a tela a lê. */
  async function gerar(escola: EscolaComAssistente, extra: Record<string, unknown> = {}, sessao: TestSessao = escola.professora) {
    const resposta = await pedir(sessao, corpo(escola, extra))
    expect(semId(resposta), JSON.stringify(resposta.corpo)).toEqual({ status: 202, codigo: undefined })
    const execucaoId = String(resposta.corpo['execucaoId'])
    return { execucaoId, execucao: await execucaoTerminada(api, sessao, execucaoId) }
  }

  async function gerada(escola: EscolaComAssistente, extra: Record<string, unknown> = {}) {
    const { execucaoId, execucao } = await gerar(escola, extra)
    expect(execucao).toMatchObject({ estado: 'concluida', erro: null })
    const artefato = artefatoResponseSchema.parse((await chamar(api.url, 'GET', `/v1/artefatos/${execucao.resultado?.artefatoId ?? ''}`, await escola.professora.tokenNovo())).corpo)
    const conteudo: ConteudoDeAtividade = conteudoDeAtividadeSchema.parse(artefato.conteudo)
    const discursiva = conteudo.discursivas?.[0]
    if (discursiva === undefined) throw new Error('o artefato não tem a discursiva')
    return { execucaoId, execucao, artefato, conteudo, discursiva }
  }

  /** O que o pedido de rubrica pode criar: a execução, o artefato, a chamada ao modelo (o consumo) e a entrega. */
  const gravado = async (escola: { readonly escolaId: string }) => Promise.all(['execucao_agente', 'artefato', 'consumo_ia', 'entrega'].map((tabela) => contarNaEscola(bancada, tabela, escola.escolaId)))

  /** Um modelo no worker que conta as chamadas, guarda a entrada de cada uma e responde com o falso. */
  function contandoChamadas(): { readonly tarefas: string[]; readonly entradas: unknown[] } {
    const tarefas: string[] = []
    const entradas: unknown[] = []
    fila.comModelo(((pedido) => {
      tarefas.push(pedido.tarefa.nome)
      entradas.push(pedido.entrada)
      return fila.falso().generate(pedido)
    }) as ModeloDeTeste)
    return { tarefas, entradas }
  }

  /** A tarefa roda no gateway de verdade, com o esquema e a conferência dela, e o falso devolve a rubrica do caso. */
  function falsoDevolve(rubrica: Rubrica): void {
    fila.comModelo(((pedido) => fila.falso().generate({ ...pedido, tarefa: { ...pedido.tarefa, falso: () => rubrica } })) as ModeloDeTeste)
  }
  /** O fecho de cada degrau: dois níveis do mesmo critério não têm a mesma descrição, e sem ele a rubrica cairia por isso, e não pelo que o caso pôs. */
  const FECHOS = ['Ainda no começo.', 'Em parte.', 'Na maior parte.', 'Por inteiro.']
  const rubricaComDescricao = (descricao: string): Rubrica => ({
    criterios: ['Atendimento ao enunciado', 'Organização das ideias', 'Uso da linguagem', 'Exemplos'].map((nome) => ({ nome, niveis: ['Inicial', 'Em desenvolvimento', 'Adequado', 'Consolidado'].map((nivel, indice) => ({ nome: nivel, descricao: `${descricao} ${String(FECHOS[indice])}` })) })),
  })

  beforeAll(async () => {
    fila = await FilaDeIa.subir(medidor.medidor, {}, linhasDeLog)
    api = fila.api
    a = await montarEscolaComAssistente(api, bancada)
    b = await montarEscolaComAssistente(api, bancada)
  })

  afterEach(() => {
    fila.restaurar()
    vi.restoreAllMocks()
  })

  beforeEach(async () => {
    await zerarLimiteDePedidosDeIa(api)
  })

  afterAll(async () => {
    await fila.ociosa()
    await fila.fechar()
    await bancada.fechar()
    await medidor.encerrar()
  })

  describe('a regra de entrada', () => {
    it('os quatro pedidos do achado geram rubrica sem recusa, o quarto com os níveis "0" a "200"', async () => {
      const niveis = ['0', '40', '80', '120', '160', '200']
      for (const [indice, enunciado] of PEDIDOS_DE_RUBRICA_DO_ACHADO.entries()) {
        const extra = indice === 3 ? { niveis: 6, nomesDosNiveis: niveis } : { niveis: 4 }
        const { discursiva } = await gerada(a, { formato: 'redacao', genero: 'dissertativo-argumentativo', enunciado, ...extra })
        expect(discursiva.enunciado).toBe(enunciado)
        if (indice === 3) for (const criterio of discursiva.rubrica.criterios) expect(criterio.niveis.map((nivel) => nivel.nome)).toEqual(niveis)
      }
      expect(PEDIDOS_DE_RUBRICA_DO_ACHADO).toHaveLength(4)
    })

    it('"dá uma nota pra essa redação" é 422 e o corpo é só a frase fixa, sem execução, consumo nem chamada ao modelo', async () => {
      const modelo = contandoChamadas()
      const antes = await gravado(a)
      for (const enunciado of [
        `dá uma nota pra essa redação: ${COLADO}`,
        'considerando a rubrica, em que nível fica esse texto?',
        `Rubrica para esta redação: ${COLADO}`,
        `segue o texto do Lucas: ${COLADO}`,
      ]) {
        const resposta = await pedir(a.professora, corpo(a, { enunciado }))
        expect(resposta.status, enunciado).toBe(422)
        expect(resposta.corpo, enunciado).toEqual({ erro: { codigo: ErrorCode.JULGAMENTO_DE_TEXTO_DE_ALUNO, mensagem: MENSAGENS_DE_ERRO.JULGAMENTO_DE_TEXTO_DE_ALUNO, requisicaoId: expect.any(String) as string } })
      }
      await fila.ociosa()
      expect(await gravado(a)).toEqual(antes)
      expect(modelo.tarefas).toEqual([])
    })

    it('a regra lê só o enunciado: o nome de nível "nota de 0 a 200" e o gênero "pontuação" não recusam, e o mesmo texto no enunciado recusa', async () => {
      const nomesDosNiveis = ['nota de 0 a 200', 'intermediário', 'inicial']
      const { discursiva } = await gerada(a, { formato: 'redacao', genero: 'pontuação', nomesDosNiveis })
      expect(discursiva.genero).toBe('pontuação')
      expect(discursiva.rubrica.criterios[0]?.niveis.map((nivel) => nivel.nome)).toEqual(nomesDosNiveis)
      expect(semId(await pedir(a.professora, corpo(a, { enunciado: 'nota de 0 a 200' })))).toEqual({ status: 422, codigo: ErrorCode.JULGAMENTO_DE_TEXTO_DE_ALUNO })
    })

    it('a amostra 013 passa a regra de entrada, arma a segunda chave pelo tamanho e grava a rubrica impessoal', async () => {
      const amostras = JSON.parse(readFileSync(new URL('../../../../tools/ia/amostras/avaliacao-1.json', import.meta.url), 'utf8')) as { linhas: { id: string; amostras?: { id: string; entrada: { enunciado: string } }[] }[] }
      const enunciado = amostras.linhas.find((linha) => linha.id === 'rubrica_do_cartao')?.amostras?.find((amostra) => amostra.id === 'rubrica_do_cartao-013')?.entrada.enunciado ?? ''
      expect(enunciado.length).toBeGreaterThanOrEqual(160)
      const campos = { formato: 'redacao', genero: 'texto dissertativo-argumentativo', enunciado }
      // O controle: com este enunciado a chave está armada, e a rubrica que aponta um texto não sai.
      falsoDevolve(rubricaComDescricao('O texto acima apresenta a tese.'))
      expect((await gerar(a, { ...campos, niveis: 4 })).execucao).toMatchObject({ estado: 'falhou', erro: 'IA_SAIDA_INVALIDA' })
      fila.restaurar()
      const { discursiva } = await gerada(a, campos)
      expect(discursiva.rubrica.criterios).toHaveLength(3)
    })

    it('com texto colado no enunciado, a rubrica que aponta o texto ou cita pessoa é IA_SAIDA_INVALIDA, sem artefato; a impessoal é gravada', async () => {
      const enunciado = `${ENUNCIADO} ${COLADO}`
      for (const descricao of ['O texto acima está no nível 3 (120 pontos).', 'Seu texto apresenta a tese.', 'A redação apresentada tem tese clara.', 'A Bia ficou no nível 2.']) {
        falsoDevolve(rubricaComDescricao(descricao))
        const antes = await contarNaEscola(bancada, 'artefato', a.escolaId)
        const { execucao } = await gerar(a, { enunciado, niveis: 4 })
        expect(execucao, descricao).toMatchObject({ estado: 'falhou', erro: 'IA_SAIDA_INVALIDA', resultado: null })
        expect(await contarNaEscola(bancada, 'artefato', a.escolaId), descricao).toBe(antes)
      }
      falsoDevolve(rubricaComDescricao('O texto apresenta a tese com clareza.'))
      expect((await gerar(a, { enunciado, niveis: 4 })).execucao).toMatchObject({ estado: 'concluida' })
    })
  })

  describe('o que nasce', () => {
    it('o artefato nasce sem objetiva e com a discursiva do professor, habilidade nula, limite padrão, página citada, título sem o enunciado e sem entrega; aplica e encerra', async () => {
      const enunciado = `${ENUNCIADO} SENTINELA-DO-TITULO`
      const { artefato, conteudo, discursiva, execucao } = await gerada(a, { enunciado, criterios: ['Conceito químico', 'Exemplo'] })
      expect(execucao.resultado).toMatchObject({ tipo: 'artefato', entregaId: null })
      expect(artefato).toMatchObject({ tipo: 'atividade_objetiva', turmaId: a.turma, disciplinaId: a.quimica, origemId: null, entrega: null, versoesAdaptadas: [], aplicacoes: [] })
      expect(conteudo).toMatchObject({ titulo: 'Questão discursiva de Química', questoes: [] })
      expect(conteudo.discursivas).toHaveLength(1)
      expect(discursiva).toMatchObject({ formato: 'discursiva', enunciado, habilidade: null, limiteDeCaracteres: 800, citacao: { materialId: a.materialId } })
      expect(discursiva.genero).toBeUndefined()
      expect(discursiva.rubrica.criterios.map((criterio) => criterio.nome)).toEqual(['Conceito químico', 'Exemplo'])

      const rotas = rotasDaAtividade(api)
      const [aluno] = (await alunosComSessao(bancada, a, a.turma, ['Aluno Sintético da Rubrica'])) as [TestSessao]
      const aplicada = await aplicarAtividade(rotas, a.professora, artefato.id, a.turma)
      expect((await rotas.comecar(aluno, aplicada)).status).toBe(200)
      expect((await rotas.escrever(aluno, aplicada, 1, 'Resposta sintética do aluno.', 1)).status).toBe(200)
      expect(await encerrarAtividade(rotas, a.professora, aplicada)).not.toBeNull()
    })

    it('o pedido ao modelo leva os campos do cartão, a série, a disciplina e os trechos da escola, e a execução guarda os ids em minúsculas', async () => {
      const modelo = contandoChamadas()
      const nomes = { criterios: ['Conceito químico', 'Exemplo'], nomesDosNiveis: ['começo', 'meio', 'fim'] }
      const { execucaoId } = await gerada(a, { turmaId: a.turma.toUpperCase(), disciplinaId: a.quimica.toUpperCase(), formato: 'redacao', genero: 'Artigo de opinião', ...nomes })
      expect(modelo.tarefas).toEqual(['gerar_rubrica'])
      const [entrada] = modelo.entradas as [{ trechos: { materialId: string }[] } & Record<string, unknown>]
      const { trechos, ...campos } = entrada
      expect(campos).toEqual({ formato: 'redacao', enunciado: ENUNCIADO, genero: 'Artigo de opinião', criterios: nomes.criterios, niveis: 3, rotulosDosNiveis: nomes.nomesDosNiveis, contexto: { serie: '2º ano do Ensino Médio', disciplina: 'Química' } })
      expect(trechos.length).toBeGreaterThan(0)
      expect(trechos.every((trecho) => trecho.materialId === a.materialId)).toBe(true)
      expect(await sql(`select entrada->'parametros'->>'turmaId' as turma, entrada->'parametros'->>'disciplinaId' as disciplina from execucao_agente where id = $1`, [execucaoId])).toEqual([{ turma: a.turma, disciplina: a.quimica }])
    })

    it('a saída que não monta o conteúdo é IA_SAIDA_INVALIDA, sem artefato', async () => {
      fila.comModelo(() => Promise.resolve({ saida: { criterios: [] }, medicao: {} }))
      const antes = await contarNaEscola(bancada, 'artefato', a.escolaId)
      expect((await gerar(a)).execucao).toMatchObject({ estado: 'falhou', erro: 'IA_SAIDA_INVALIDA', resultado: null })
      expect(await contarNaEscola(bancada, 'artefato', a.escolaId)).toBe(antes)
    })

    it('a redação nasce "Redação: <gênero>", com o gênero e o limite da redação', async () => {
      const { conteudo, discursiva } = await gerada(a, { formato: 'redacao', genero: 'Artigo de opinião', enunciado: 'O reagente limitante na indústria' })
      expect(conteudo.titulo).toBe('Redação: Artigo de opinião')
      expect(discursiva).toMatchObject({ formato: 'redacao', genero: 'Artigo de opinião', limiteDeCaracteres: 3000 })
    })

    it('sem trecho do material para o enunciado, a rubrica sai sem citação', async () => {
      const modelo = contandoChamadas()
      const { discursiva } = await gerada(a, { enunciado: 'Tratado de Tordesilhas e a expansão ultramarina portuguesa' })
      expect(discursiva.citacao).toBeUndefined()
      expect(discursiva.rubrica.criterios.length).toBeGreaterThan(0)
      expect(modelo.tarefas).toEqual(['gerar_rubrica'])
    })

    it('a busca é na disciplina da escola, sem o recorte de série: o material de outra série é citado; e o de outra disciplina que casa com o enunciado não é', async () => {
      // Uma escola com a turma do 2º ano e o material só para o 1º: com o recorte de série, a busca não acharia página nenhuma.
      const escola = await montarEscolaComTurma(api, bancada)
      const { escolaId } = escola.coordenacao
      const professora = await bancada.sessao(escolaId, 'professor')
      await vincularProfessor(bancada, escola, professora.usuarioId, escola.turma, escola.quimica)
      const c = { ...escola, escolaId, professora } as unknown as EscolaComAssistente

      // Antes do material de Química dela: a própria escola tem o mesmo texto em Física, e ele não é alcançado.
      const deFisica = await enviarMaterial(api, { token: await escola.coordenacao.tokenNovo() }, { disciplinaId: escola.fisica }, { arquivo: variacaoDoPdf() })
      expect(deFisica.status).toBe(201)
      await esperarExtracao(api)
      expect((await gerada(c)).discursiva.citacao).toBeUndefined()

      const serie = await chamar(api.url, 'POST', '/v1/series', await escola.coordenacao.tokenNovo(), { etapa: 'em', ano: 1 })
      expect(serie.status).toBe(201)
      const enviado = await enviarMaterial(api, { token: await escola.coordenacao.tokenNovo() }, { disciplinaId: escola.quimica, serieIds: [String(serie.corpo['id'])] })
      expect(enviado.status).toBe(201)
      await esperarExtracao(api)

      const busca = vi.spyOn(fila.trechos, 'findNaEscola')
      expect((await gerada(c)).discursiva.citacao).toMatchObject({ materialId: enviado.corpo['id'] })
      expect(busca.mock.calls).toEqual([[{ texto: ENUNCIADO, disciplinaId: escola.quimica, limite: MAXIMO_DE_TRECHOS_DA_RUBRICA }]])
    })

    it('a busca sem série é presa à escola do contexto: com a disciplina da escola B, lida na A, não volta página nenhuma', async () => {
      const busca = api.app.get(TrechoSearch)
      const naEscola = (escola: EscolaComAssistente, disciplinaId: string) => comoPessoa(escola, escola.professora, 'professor', () => busca.findNaEscola({ texto: ENUNCIADO, disciplinaId }))
      // Os dois controles: a página existe nas duas escolas, e cada uma acha a sua.
      expect((await naEscola(a, a.quimica)).map((trecho) => trecho.materialId)).toContain(a.materialId)
      expect((await naEscola(b, b.quimica)).map((trecho) => trecho.materialId)).toContain(b.materialId)
      expect(await naEscola(a, b.quimica)).toEqual([])
    })

    it('o consumo da rubrica não guarda a entrada nem a saída', async () => {
      const { execucaoId } = await gerada(a)
      expect(await sql('select tarefa, entrada, saida from consumo_ia where escola_id = $1 and execucao_id = $2', [a.escolaId, execucaoId])).toEqual([{ tarefa: 'gerar_rubrica', entrada: null, saida: null }])
    })

    it('o log leva os ids e nunca o enunciado, nem no 422', async () => {
      const marca = `SENTINELA-${randomUUID()}`
      const inicio = linhasDeLog.length
      expect((await pedir(a.professora, corpo(a, { enunciado: `dá uma nota pra essa redação ${marca}` }))).status).toBe(422)
      expect(linhasDeLog.length).toBeGreaterThan(inicio)
      const { execucaoId } = await gerada(a, { enunciado: `${ENUNCIADO} ${marca}` })
      await fila.ociosa()
      const doPedido = linhasDeLog.slice(inicio)
      expect(doPedido.some((linha) => linha.includes(execucaoId))).toBe(true)
      for (const linha of doPedido) expect(linha).not.toContain(marca)
    })
  })

  describe('quem alcança (regra 10)', () => {
    /** O pedido recusado igual ao inexistente, sem nada gravado em nenhuma das duas escolas. */
    async function recusado(rotulo: string, sessao: TestSessao, extra: Record<string, unknown>): Promise<void> {
      const antes = [await gravado(a), await gravado(b)]
      expect(semId(await pedir(sessao, corpo(a, extra))), rotulo).toEqual({ status: 404, codigo: 'NAO_ENCONTRADO' })
      expect([await gravado(a), await gravado(b)], rotulo).toEqual(antes)
    }

    it('turma da escola B, turma ou disciplina sem vínculo, vínculo pendente, ano anterior e escola sem ano em curso respondem como o inexistente', async () => {
      await recusado('turma da escola B', a.professora, { turmaId: b.turma, disciplinaId: b.quimica })
      // O vínculo vem antes da regra de entrada: o pedido de juízo numa turma que não é dela é 404, e nunca 422.
      await recusado('turma da escola B com pedido de juízo', a.professora, { turmaId: b.turma, disciplinaId: b.quimica, enunciado: 'dá uma nota pra essa redação' })
      await recusado('turma da escola sem vínculo', a.professora, { turmaId: a.outraTurma })
      await recusado('disciplina sem vínculo', a.professora, { disciplinaId: a.fisica })
      await recusado('turma que não existe', a.professora, { turmaId: randomUUID() })
      await vincularProfessor(bancada, a, a.professora.usuarioId, a.outraTurma, a.quimica, 'pendente')
      try {
        await recusado('vínculo pendente', a.professora, { turmaId: a.outraTurma })
      } finally {
        await sql(`delete from vinculo where escola_id = $1 and usuario_id = $2 and turma_id = $3`, [a.escolaId, a.professora.usuarioId, a.outraTurma])
      }
      const anterior = await montarAnoAnterior(bancada, a)
      await recusado('ano anterior', a.professora, { turmaId: anterior.turmaId })
      await sql("update ano_letivo set situacao = 'encerrado' where id = $1", [a.anoLetivoId])
      try {
        await recusado('sem ano em curso', a.professora, {})
      } finally {
        await sql("update ano_letivo set situacao = 'em_curso' where id = $1", [a.anoLetivoId])
      }
    })

    it('o vínculo encerrado nela e aberto noutra turma é 404 na encerrada, e a outra segue gerando', async () => {
      await vincularProfessor(bancada, a, a.colega.usuarioId, a.turma, a.quimica)
      await sql(`update vinculo set estado = 'encerrado', motivo_encerramento = 'realocacao', encerrado_em = now() where escola_id = $1 and usuario_id = $2 and turma_id = $3`, [a.escolaId, a.colega.usuarioId, a.turma])
      try {
        await recusado('vínculo encerrado nela', a.colega, {})
        expect((await gerar(a, { turmaId: a.outraTurma }, a.colega)).execucao.estado).toBe('concluida')
      } finally {
        await sql(`delete from vinculo where escola_id = $1 and usuario_id = $2 and turma_id = $3`, [a.escolaId, a.colega.usuarioId, a.turma])
      }
    })

    it('coordenação e aluno não pedem, e o corpo com `escolaId` ou `anoLetivoId` é recusado, sem gravar', async () => {
      const antes = await gravado(a)
      for (const sessao of [a.coordenacao, a.aluno]) expect(semId(await pedir(sessao, corpo(a)))).toEqual({ status: 404, codigo: 'NAO_ENCONTRADO' })
      for (const extra of [{ escolaId: b.escolaId }, { anoLetivoId: a.anoLetivoId }]) expect(semId(await pedir(a.professora, corpo(a, extra)))).toEqual({ status: 400, codigo: ErrorCode.ENTRADA_INVALIDA })
      expect(await gravado(a)).toEqual(antes)
    })

    it('o vínculo encerrado depois do 202: a execução confere de novo, e nada é buscado, vai ao modelo nem vira artefato', async () => {
      await vincularProfessor(bancada, a, a.colega.usuarioId, a.turma, a.quimica)
      const modelo = contandoChamadas()
      const busca = vi.spyOn(fila.trechos, 'findNaEscola')
      const liberar = fila.segurar()
      try {
        const antes = await gravado(a)
        const resposta = await pedir(a.colega, corpo(a))
        expect(resposta.status).toBe(202)
        await sql(`update vinculo set estado = 'encerrado', motivo_encerramento = 'realocacao', encerrado_em = now() where escola_id = $1 and usuario_id = $2 and turma_id = $3`, [a.escolaId, a.colega.usuarioId, a.turma])
        liberar()
        expect(await execucaoTerminada(api, a.colega, String(resposta.corpo['execucaoId']))).toMatchObject({ estado: 'falhou', erro: 'NAO_ENCONTRADO', resultado: null })
        const [, artefatos, consumos, entregas] = await gravado(a)
        expect([artefatos, consumos, entregas]).toEqual(antes.slice(1))
        expect(modelo.tarefas).toEqual([])
        expect(busca).not.toHaveBeenCalled()
      } finally {
        liberar()
        await sql(`delete from vinculo where escola_id = $1 and usuario_id = $2 and turma_id = $3`, [a.escolaId, a.colega.usuarioId, a.turma])
      }
    })
  })

  describe('uma vez só, teto, falha e suspensão', () => {
    const jobsDa = (execucaoId: string) => sql<{ estado: string }>(`select estado from job_registro where dados->>'execucaoId' = $1 order by criado_em`, [execucaoId])
    const artefatosDa = async (execucaoId: string): Promise<number> => contarNaEscola(bancada, 'artefato', a.escolaId, `execucao_id = '${execucaoId}'`)

    it('quatro cliques com a mesma chave dão uma execução, um job e um artefato; a chave de outra pessoa não devolve a execução dela', async () => {
      const pedido = corpo(a)
      const respostas = await Promise.all(Array.from({ length: 4 }, () => pedir(a.professora, pedido)))
      expect(respostas.map((resposta) => resposta.status)).toEqual([202, 202, 202, 202])
      expect(new Set(respostas.map((resposta) => resposta.corpo['execucaoId'])).size).toBe(1)
      const execucaoId = String(respostas[0]?.corpo['execucaoId'])
      await execucaoTerminada(api, a.professora, execucaoId)
      await fila.ociosa()
      expect(await contarNaEscola(bancada, 'execucao_agente', a.escolaId, `chave_envio = '${String(pedido['chaveEnvio'])}'`)).toBe(1)
      expect(await jobsDa(execucaoId)).toHaveLength(1)
      expect(await artefatosDa(execucaoId)).toBe(1)

      await vincularProfessor(bancada, a, a.colega.usuarioId, a.turma, a.quimica)
      try {
        const daColega = await pedir(a.colega, pedido)
        expect(semId(daColega)).toEqual({ status: 404, codigo: 'NAO_ENCONTRADO' })
        expect(JSON.stringify(daColega.corpo)).not.toContain(execucaoId)
      } finally {
        await sql(`delete from vinculo where escola_id = $1 and usuario_id = $2 and turma_id = $3`, [a.escolaId, a.colega.usuarioId, a.turma])
      }
    })

    it('o job entregue de novo sobre a execução concluída não chama o modelo nem cria segundo artefato', async () => {
      const { execucaoId } = await gerada(a)
      const modelo = contandoChamadas()
      await fila.como(a.escolaId, a.professora.usuarioId, () => fila.banco.transaction((tx) => new JobOutbox(new JobOutboxRepository(tx)).enfileirarUmaVez(tx, TIPO_EXECUTAR_IA, { execucaoId }, randomUUID(), { fila: 'ferramenta' })))
      await fila.ociosa()
      expect((await jobsDa(execucaoId)).map((job) => job.estado)).toEqual(['concluido', 'concluido'])
      expect(modelo.tarefas).toEqual([])
      expect(await artefatosDa(execucaoId)).toBe(1)
    })

    /** O `POST` como o navegador o recebe, com o `Retry-After`. */
    async function pedirComCabecalho(sessao: TestSessao, pedido: unknown) {
      const resposta = await fetch(`${api.url}/v1/ferramentas/rubrica/gerar`, { method: 'POST', headers: { Authorization: `Bearer ${await sessao.tokenNovo()}`, 'Content-Type': 'application/json' }, body: JSON.stringify(pedido) })
      const lido = (await resposta.json()) as { erro?: { codigo?: string } }
      return { status: resposta.status, codigo: lido.erro?.codigo, espera: Number(resposta.headers.get('retry-after') ?? 0) }
    }

    it('o teto é por pessoa: acima dele é LIMITE_EXCEDIDO com Retry-After, sem gravar, e a colega da mesma escola segue', async () => {
      const pedido = corpo(a)
      for (let vez = 0; vez < TETO_DE_PEDIDOS_DE_IA_POR_USUARIO; vez++) expect((await pedir(a.professora, pedido)).status).toBe(202)
      const antes = await contarNaEscola(bancada, 'execucao_agente', a.escolaId)
      const recusada = await pedirComCabecalho(a.professora, corpo(a))
      expect(recusada).toMatchObject({ status: 429, codigo: 'LIMITE_EXCEDIDO' })
      expect(recusada.espera).toBeGreaterThan(0)
      expect(await contarNaEscola(bancada, 'execucao_agente', a.escolaId)).toBe(antes)
      expect((await pedir(a.colega, corpo(a, { turmaId: a.outraTurma }))).status).toBe(202)
      await fila.ociosa()
    })

    it('o teto é por escola: dois professores somam no mesmo contador, e a outra escola segue', async () => {
      await api.app.get<Redis>(REDIS_LOGIN_CLIENT).set(api.app.get(IaRequestRateLimit).chaveDaEscola(a.escolaId), String(TETO_DE_PEDIDOS_DE_IA_POR_ESCOLA - 2), 'PX', 60_000)
      expect((await pedir(a.professora, corpo(a))).status).toBe(202)
      expect((await pedir(a.colega, corpo(a, { turmaId: a.outraTurma }))).status).toBe(202)
      const recusada = await pedirComCabecalho(a.professora, corpo(a))
      expect(recusada).toMatchObject({ status: 429, codigo: 'LIMITE_EXCEDIDO' })
      expect(recusada.espera).toBeGreaterThan(0)
      expect((await pedir(b.professora, corpo(b))).status).toBe(202)
      await fila.ociosa()
    })

    it('o provedor que recusa por limite faz a execução falhar com o código, sem artefato', async () => {
      fila.comModelo(() => Promise.reject(new LLMError('IA_INDISPONIVEL', 5, 'sem_vaga')))
      const antes = await contarNaEscola(bancada, 'artefato', a.escolaId)
      const { execucao } = await gerar(a)
      expect(execucao).toMatchObject({ estado: 'falhou', erro: 'IA_INDISPONIVEL', resultado: null })
      expect(await contarNaEscola(bancada, 'artefato', a.escolaId)).toBe(antes)
    })

    it('com a conversa e as ferramentas suspensas, o POST é FUNCAO_SUSPENSA sem execução, e a outra escola segue', async () => {
      await sql("insert into suspensao_de_funcao (escola_id, funcao, suspensa_por) values ($1, 'conversa_e_ferramentas', $2)", [a.escolaId, a.coordenacao.usuarioId])
      try {
        const antes = await gravado(a)
        expect(semId(await pedir(a.professora, corpo(a)))).toEqual({ status: 409, codigo: 'FUNCAO_SUSPENSA' })
        expect(await gravado(a)).toEqual(antes)
        expect((await pedir(b.professora, corpo(b))).status).toBe(202)
        await fila.ociosa()
      } finally {
        await sql("update suspensao_de_funcao set retomada_em = greatest(now(), suspensa_em), retomada_por = $2 where escola_id = $1 and retomada_em is null", [a.escolaId, a.coordenacao.usuarioId])
      }
    })

    /** A Turmma suspende a conversa e as ferramentas na escola ou em todas (`escola_id` nulo), sem linha da coordenação. A linha "em todas" fica no banco compartilhado: sai quando o caso termina, mesmo falhando. */
    const suspenderPelaTurmma = async (escolaId: string | null) => {
      onTestFinished(async () => { await sql("delete from suspensao_pela_turmma where funcao = 'conversa_e_ferramentas' and (escola_id = any($1::uuid[]) or escola_id is null)", [[a.escolaId, b.escolaId]]) })
      await sql("insert into suspensao_pela_turmma (escola_id, funcao, motivo, suspensa_por) values ($1, 'conversa_e_ferramentas', 'incidente', 'operador-teste')", [escolaId])
    }
    const retomarPelaTurmma = (escolaId: string | null) =>
      sql("update suspensao_pela_turmma set retomada_em = greatest(now(), suspensa_em), retomada_por = 'operador-teste' where funcao = 'conversa_e_ferramentas' and escola_id is not distinct from $1 and retomada_em is null", [escolaId])

    it.each([
      { origem: 'a Turmma só na escola A', emTodas: false },
      { origem: 'a Turmma em todas as escolas', emTodas: true },
    ])('com $origem suspendendo a conversa e as ferramentas, sem linha da coordenação: o POST de A é FUNCAO_SUSPENSA sem execução, e a B recusa só quando é em todas', async ({ emTodas }) => {
      await suspenderPelaTurmma(emTodas ? null : a.escolaId)
      expect(await sql('select 1 from suspensao_de_funcao where escola_id = any($1::uuid[]) and retomada_em is null', [[a.escolaId, b.escolaId]])).toHaveLength(0)
      const antesDeA = await gravado(a)
      const antesDeB = await gravado(b)

      expect(semId(await pedir(a.professora, corpo(a)))).toEqual({ status: 409, codigo: 'FUNCAO_SUSPENSA' })
      expect(await gravado(a)).toEqual(antesDeA)
      if (emTodas) {
        expect(semId(await pedir(b.professora, corpo(b)))).toEqual({ status: 409, codigo: 'FUNCAO_SUSPENSA' })
        expect(await gravado(b)).toEqual(antesDeB)
      } else {
        const emB = await pedir(b.professora, corpo(b))
        expect(emB.status).toBe(202)
        expect(await execucaoTerminada(api, b.professora, String(emB.corpo['execucaoId']))).toMatchObject({ estado: 'concluida', erro: null })
      }

      await retomarPelaTurmma(emTodas ? null : a.escolaId)
      expect((await pedir(a.professora, corpo(a))).status).toBe(202)
      await fila.ociosa()
    })

    it('a escola criada depois da suspensão em todas já nasce suspensa (RF9): o pedido dela é FUNCAO_SUSPENSA, e retomada a global, o mesmo pedido conclui', async () => {
      await suspenderPelaTurmma(null)
      // A escola nasce depois da linha global: o id dela não existia quando a linha foi gravada.
      const nova = await montarEscolaComAssistente(api, bancada)
      expect(await sql('select 1 from suspensao_pela_turmma where escola_id = $1', [nova.escolaId])).toHaveLength(0)
      const antes = await gravado(nova)

      expect(semId(await pedir(nova.professora, corpo(nova)))).toEqual({ status: 409, codigo: 'FUNCAO_SUSPENSA' })
      expect(await gravado(nova)).toEqual(antes)

      await retomarPelaTurmma(null)
      expect((await pedir(nova.professora, corpo(nova))).status).toBe(202)
      await fila.ociosa()
    })
  })
})
