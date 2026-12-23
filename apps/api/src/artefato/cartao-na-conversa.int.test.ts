import { JobOutbox, JobOutboxRepository, TrocaDeNome } from '@educa/core'
import { ErrorCode, TIPO_EXECUTAR_IA, mensagensDaConversaResponseSchema, type MensagemDaConversa } from '@educa/shared'
import { randomUUID } from 'node:crypto'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { MedidorDeTeste } from '../../../../tools/testes/metricas.ts'
import { comoPessoa, contarNaEscola, dispararExecucao, execucaoTerminada, montarAnoAnterior, montarEscolaComAssistente, vincularProfessor, zerarLimiteDePedidosDeIa, type EscolaComAssistente } from '../../test/escola-assistente.fixture.js'
import { FilaDeIa, type ModeloDeTeste } from '../../test/fila-de-ia.fixture.js'
import { SessaoFixtures, type TestSessao } from '../../test/sessao.fixture.js'
import { chamar, type RespostaHttp, type TestApi } from '../../test/test-api.js'
import { esperarNaTrava, WriteBlockTrigger } from '../../test/write-block-trigger.js'
import { ArtefatoRepository } from './artefato.repository.js'

/**
 * O que o cartão gera aparece na conversa em que nasceu (chat-e-ferramentas-professor, 4.0; RF2 a RF5, Tech Spec §5.4), com a API montada pelo `AppModule`, o Postgres do compose de teste, o material de demonstração
 * enviado pela coordenação, a fila de IA de verdade e o adaptador falso. O caso que muda ano, vínculo ou a situação da escola monta a escola dele.
 */
describe('o que o cartão gera na conversa', () => {
  const bancada = new SessaoFixtures()
  const medidor = new MedidorDeTeste()
  const linhasDeLog: string[] = []
  let api: TestApi
  let fila: FilaDeIa
  let a: EscolaComAssistente
  let b: EscolaComAssistente

  const sql = async <Registro extends Record<string, unknown>>(texto: string, valores: unknown[] = []): Promise<Registro[]> => (await bancada.pool.query(texto, valores)).rows as Registro[]
  const semId = (resposta: RespostaHttp) => ({ status: resposta.status, codigo: resposta.corpo.erro?.codigo })
  const NAO_ENCONTRADO = { status: 404, codigo: ErrorCode.NAO_ENCONTRADO }
  const DE_ANO_ENCERRADO = { status: 409, codigo: ErrorCode.CONVERSA_DE_ANO_ENCERRADO }

  const parametros = (c: EscolaComAssistente, extra: Record<string, unknown> = {}) => ({ turmaId: c.turma, disciplinaId: c.quimica, tema: 'reagente limitante', ...extra })
  const daRubrica = (c: EscolaComAssistente, extra: Record<string, unknown> = {}) => ({ turmaId: c.turma, disciplinaId: c.quimica, formato: 'discursiva', enunciado: 'Explique o que é o reagente limitante de uma reação química.', niveis: 3, ...extra })
  const ATIVIDADE = '/v1/ferramentas/atividade_objetiva/gerar'
  const PLANO = '/v1/ferramentas/plano_de_aula/gerar'
  const RUBRICA = '/v1/ferramentas/rubrica/gerar'

  const pedir = async (sessao: TestSessao, caminho: string, corpo: Record<string, unknown>): Promise<RespostaHttp> => chamar(api.url, 'POST', caminho, await sessao.tokenNovo(), { chaveEnvio: randomUUID(), ...corpo })

  /** O `202` do cartão e a execução já terminada. */
  async function gerar(c: EscolaComAssistente, caminho: string, corpo: Record<string, unknown>, sessao: TestSessao = c.professora) {
    const execucaoId = await dispararExecucao(api, sessao, caminho, corpo)
    const execucao = await execucaoTerminada(api, sessao, execucaoId)
    return { execucaoId, execucao, artefatoId: execucao.resultado?.artefatoId ?? '' }
  }

  /** Um envio ao Assistente até a resposta gravada: sem `conversaId`, abre uma conversa. */
  async function enviar(c: EscolaComAssistente, texto: string, extra: Record<string, unknown> = {}, sessao: TestSessao = c.professora): Promise<string> {
    const resposta = await pedir(sessao, '/v1/assistente/mensagens', { texto, turmaId: c.turma, disciplinaId: c.quimica, ...extra })
    expect(resposta.status, resposta.corpo.erro?.codigo).toBe(202)
    expect((await execucaoTerminada(api, sessao, String(resposta.corpo['execucaoId']))).estado).toBe('concluida')
    return String(resposta.corpo['conversaId'])
  }

  /** Uma conversa sem mensagem nenhuma, gravada direto: a da professora, no ano pedido. */
  async function conversaVazia(c: EscolaComAssistente, anoLetivoId = c.anoLetivoId): Promise<string> {
    const [thread] = await sql<{ id: string }>(`insert into thread_agente (escola_id, ano_letivo_id, usuario_id, agente, atualizada_em) values ($1, $2, $3, 'assistente_de_ensino', now() - interval '1 day') returning id`, [
      c.escolaId,
      anoLetivoId,
      c.professora.usuarioId,
    ])
    return thread?.id ?? ''
  }

  /** As linhas de artefato gerado gravadas na conversa, na ordem. */
  const gerados = async (conversaId: string) =>
    (await sql<{ conteudo: Record<string, unknown> }>(`select conteudo from mensagem_agente where thread_id = $1 and autor = 'agente' and conteudo ->> 'tipo' = 'artefato_gerado' order by id`, [conversaId])).map((linha) => linha.conteudo)
  const geradosNaEscola = (c: EscolaComAssistente) => contarNaEscola(bancada, 'mensagem_agente', c.escolaId, `conteudo ->> 'tipo' = 'artefato_gerado'`)
  const entradaDa = async (execucaoId: string) => (await sql<{ entrada: Record<string, unknown> }>('select entrada from execucao_agente where id = $1', [execucaoId]))[0]?.entrada
  const artefatoDa = async (execucaoId: string) => (await sql<{ id: string; titulo: string }>('select id, titulo from artefato where execucao_id = $1', [execucaoId]))
  const contagem = async (c: EscolaComAssistente) => Promise.all(['execucao_agente', 'artefato', 'consumo_ia', 'mensagem_agente'].map((tabela) => contarNaEscola(bancada, tabela, c.escolaId)))

  /** A leitura da conversa pela rota, já no contrato dela. */
  async function ler(c: EscolaComAssistente, conversaId: string): Promise<readonly MensagemDaConversa[]> {
    const resposta = await chamar(api.url, 'GET', `/v1/assistente/conversas/${conversaId}/mensagens`, await c.professora.tokenNovo())
    expect(resposta.status, resposta.corpo.erro?.codigo).toBe(200)
    return mensagensDaConversaResponseSchema.parse(resposta.corpo).mensagens
  }
  const artefatosLidos = async (c: EscolaComAssistente, conversaId: string) => (await ler(c, conversaId)).flatMap((mensagem) => (mensagem.autor === 'agente' && mensagem.tipo === 'artefato_gerado' ? [mensagem] : []))
  const statusDoArtefato = async (c: EscolaComAssistente, artefatoId: string) => semId(await chamar(api.url, 'GET', `/v1/artefatos/${artefatoId}`, await c.professora.tokenNovo()))

  /** O modelo que avisa que foi chamado e só responde quando o teste manda: o intervalo entre o `preparar` e o `concluir`. */
  function modeloSegurado() {
    let chamado: () => void = () => undefined
    let responder: () => void = () => undefined
    const noModelo = new Promise<void>((resolver) => (chamado = resolver))
    const resposta = new Promise<void>((resolver) => (responder = resolver))
    fila.comModelo(async (pedido) => {
      chamado()
      await resposta
      return fila.falso().generate(pedido)
    })
    return { noModelo, responder }
  }

  /** As entradas que o modelo recebeu, com o falso respondendo. */
  function contandoEntradas(): unknown[] {
    const entradas: unknown[] = []
    fila.comModelo(((pedido) => {
      entradas.push(pedido.entrada)
      return fila.falso().generate(pedido)
    }) as ModeloDeTeste)
    return entradas
  }

  beforeAll(async () => {
    fila = await FilaDeIa.subir(medidor.medidor, {}, linhasDeLog)
    api = fila.api
    a = await montarEscolaComAssistente(api, bancada)
    b = await montarEscolaComAssistente(api, bancada)
  })

  afterEach(() => fila.restaurar())

  beforeEach(async () => {
    await zerarLimiteDePedidosDeIa(api)
  })

  afterAll(async () => {
    await fila.ociosa()
    await fila.fechar()
    await bancada.fechar()
    await medidor.encerrar()
  })

  describe('gravação', () => {
    it('a atividade e o plano com conversaId gravam o artefato e a linha dele na conversa indicada, e não na outra', async () => {
      const escolhida = await enviar(a, 'o que é mol?')
      const outra = await enviar(a, 'o que é massa molar?')
      const atividade = await gerar(a, ATIVIDADE, parametros(a, { conversaId: escolhida.toUpperCase() }))
      expect(atividade.execucao.estado).toBe('concluida')
      const plano = await gerar(a, PLANO, parametros(a, { conversaId: escolhida }))
      const [daAtividade] = await artefatoDa(atividade.execucaoId)
      const [doPlano] = await artefatoDa(plano.execucaoId)
      expect(await gerados(escolhida)).toStrictEqual([
        { tipo: 'artefato_gerado', artefatoId: atividade.artefatoId, ferramenta: 'atividade_objetiva', titulo: daAtividade?.titulo },
        { tipo: 'artefato_gerado', artefatoId: plano.artefatoId, ferramenta: 'plano_de_aula', titulo: doPlano?.titulo },
      ])
      expect(daAtividade?.id).toBe(atividade.artefatoId)
      expect(await gerados(outra)).toEqual([])
      expect(await entradaDa(atividade.execucaoId)).toStrictEqual({ tarefa: 'gerar_atividade_objetiva', conversaId: escolhida, parametros: parametros(a) })
      // A conversa que recebeu o material volta a ser a primeira da lista.
      const [primeira] = await sql<{ id: string }>('select id from thread_agente where escola_id = $1 and usuario_id = $2 order by atualizada_em desc, id desc limit 1', [a.escolaId, a.professora.usuarioId])
      expect(primeira?.id).toBe(escolhida)
    })

    it('a rubrica com conversaId grava a linha dela na conversa, e sem ele, só o artefato', async () => {
      const conversaId = await conversaVazia(a)
      const com = await gerar(a, RUBRICA, daRubrica(a, { conversaId: conversaId.toUpperCase() }))
      expect(await gerados(conversaId)).toStrictEqual([{ tipo: 'artefato_gerado', artefatoId: com.artefatoId, ferramenta: 'rubrica', titulo: 'Questão discursiva de Química' }])
      expect(await entradaDa(com.execucaoId)).toMatchObject({ conversaId })
      // E a rota a lê de volta, com o artefato que se abre.
      expect((await artefatosLidos(a, conversaId)).map(({ ferramenta, artefatoId }) => ({ ferramenta, artefatoId }))).toEqual([{ ferramenta: 'rubrica', artefatoId: com.artefatoId }])
      const antes = await geradosNaEscola(a)
      const sem = await gerar(a, RUBRICA, daRubrica(a))
      expect(sem.execucao.estado).toBe('concluida')
      expect(await artefatoDa(sem.execucaoId)).toHaveLength(1)
      expect(await geradosNaEscola(a)).toBe(antes)
      expect(await entradaDa(sem.execucaoId)).not.toHaveProperty('conversaId')
    })

    it('o cartão sem conversaId grava só o artefato, mesmo com conversa aberta', async () => {
      await enviar(a, 'o que é mol?')
      const antes = await geradosNaEscola(a)
      const sem = await gerar(a, ATIVIDADE, parametros(a))
      expect(sem.execucao.estado).toBe('concluida')
      expect(await artefatoDa(sem.execucaoId)).toHaveLength(1)
      expect(await geradosNaEscola(a)).toBe(antes)
      expect(await entradaDa(sem.execucaoId)).toStrictEqual({ tarefa: 'gerar_atividade_objetiva', parametros: parametros(a) })
    })

    it('o conversaId não vai ao modelo nem ao artefato', async () => {
      const conversaId = await conversaVazia(a)
      const entradas = contandoEntradas()
      const atividade = await gerar(a, ATIVIDADE, parametros(a, { conversaId }))
      const rubrica = await gerar(a, RUBRICA, daRubrica(a, { conversaId }))
      expect(entradas).toHaveLength(2)
      expect(JSON.stringify(entradas)).not.toContain(conversaId)
      const conteudos = await sql<{ conteudo: unknown }>('select conteudo from artefato where id in ($1, $2)', [atividade.artefatoId, rubrica.artefatoId])
      expect(conteudos).toHaveLength(2)
      expect(JSON.stringify(conteudos)).not.toContain(conversaId)
    })

    it('a conclusão que se desfaz porque a execução já estava encerrada não deixa artefato nem linha na conversa', async () => {
      const conversaId = await conversaVazia(a)
      const artefatos = await contarNaEscola(bancada, 'artefato', a.escolaId)
      // Enquanto o modelo responde, o prazo encerra a execução.
      fila.comModelo(async (pedido) => {
        await sql(`update execucao_agente set estado = 'falhou', erro = 'IA_TEMPO_ESGOTADO', concluida_em = now() where id = $1`, [pedido.execucaoId])
        return fila.falso().generate(pedido)
      })
      for (const [caminho, corpo] of [[ATIVIDADE, parametros(a, { conversaId })], [RUBRICA, daRubrica(a, { conversaId })]] as const) {
        expect((await gerar(a, caminho, corpo)).execucao.estado).toBe('falhou')
      }
      expect(await gerados(conversaId)).toEqual([])
      expect(await contarNaEscola(bancada, 'artefato', a.escolaId)).toBe(artefatos)
    })

    it('o job entregue de novo sobre a execução concluída deixa um artefato e uma linha na conversa', async () => {
      const conversaId = await conversaVazia(a)
      const { execucaoId } = await gerar(a, ATIVIDADE, parametros(a, { conversaId }))
      await fila.como(a.escolaId, a.professora.usuarioId, () => fila.banco.transaction((tx) => new JobOutbox(new JobOutboxRepository(tx)).enfileirarUmaVez(tx, TIPO_EXECUTAR_IA, { execucaoId }, randomUUID(), { fila: 'ferramenta' })))
      await fila.ociosa()
      expect(await sql(`select estado from job_registro where dados ->> 'execucaoId' = $1`, [execucaoId])).toEqual([{ estado: 'concluido' }, { estado: 'concluido' }])
      expect(await artefatoDa(execucaoId)).toHaveLength(1)
      expect(await gerados(conversaId)).toHaveLength(1)
    })

    it('quatro cliques com a mesma chave na conversa dão uma execução, um artefato e uma linha', async () => {
      const conversaId = await conversaVazia(a)
      const chaveEnvio = randomUUID()
      const corpo = { ...parametros(a, { conversaId }), chaveEnvio }
      const respostas = await Promise.all(Array.from({ length: 4 }, () => pedir(a.professora, ATIVIDADE, corpo)))
      expect(respostas.map((resposta) => resposta.status)).toEqual([202, 202, 202, 202])
      expect(new Set(respostas.map((resposta) => resposta.corpo['execucaoId'])).size).toBe(1)
      await execucaoTerminada(api, a.professora, String(respostas[0]?.corpo['execucaoId']))
      await fila.ociosa()
      expect(await contarNaEscola(bancada, 'execucao_agente', a.escolaId, `chave_envio = '${chaveEnvio}'`)).toBe(1)
      expect(await artefatoDa(String(respostas[0]?.corpo['execucaoId']))).toHaveLength(1)
      expect(await gerados(conversaId)).toHaveLength(1)
    })

    it('o log do gerar na conversa leva os ids e nunca o tema nem o título', async () => {
      const conversaId = await conversaVazia(a)
      linhasDeLog.length = 0
      const { execucaoId } = await gerar(a, ATIVIDADE, parametros(a, { tema: 'reagente limitante SENTINELA-ZYXW', conversaId }))
      const [linha] = await gerados(conversaId)
      expect(String(linha?.['titulo'])).toContain('SENTINELA-ZYXW')
      // A rubrica conclui por outro caminho: a sentinela dela vai no enunciado.
      const rubrica = await gerar(a, RUBRICA, daRubrica(a, { enunciado: 'Explique o reagente limitante no preparo SENTINELA-QPON.', conversaId }))
      expect(await gerados(conversaId)).toHaveLength(2)
      for (const id of [execucaoId, rubrica.execucaoId]) expect(linhasDeLog.some((registro) => registro.includes(id))).toBe(true)
      expect(linhasDeLog.join('\n')).not.toMatch(/SENTINELA/u)
    })
  })

  describe('leitura', () => {
    it('a leitura devolve artefatoId, ferramenta e o título gravado na mensagem, mesmo com o artefato renomeado depois', async () => {
      const c = await montarEscolaComAssistente(api, bancada)
      const conversaId = await conversaVazia(c)
      const { artefatoId, execucaoId } = await gerar(c, ATIVIDADE, parametros(c, { conversaId }))
      const titulo = (await artefatoDa(execucaoId))[0]?.titulo
      expect((await chamar(api.url, 'PATCH', `/v1/artefatos/${artefatoId}`, await c.professora.tokenNovo(), { titulo: 'Outro nome' })).status).toBe(200)
      const esperada = { id: expect.any(String) as string, criadaEm: expect.any(String) as string, autor: 'agente', tipo: 'artefato_gerado', artefatoId, ferramenta: 'atividade_objetiva', titulo }
      expect(await ler(c, conversaId)).toStrictEqual([esperada])
    })

    it('o título que a troca de nome alonga para além de 160 letras continua abrindo na leitura', async () => {
      const c = await montarEscolaComAssistente(api, bancada)
      const conversaId = await conversaVazia(c)
      // "Ana Souza" é mais curto que "[nome removido]": o título de 158 passa a 164.
      const tema = `reagente limitante com Ana Souza ${'e'.repeat(113)}`
      const { artefatoId } = await gerar(c, ATIVIDADE, parametros(c, { tema, conversaId }))
      expect(String((await gerados(conversaId))[0]?.['titulo'])).toHaveLength(158)
      await comoPessoa(c, c.coordenacao, 'coordenador', () => new TrocaDeNome(bancada.banco).trocar({ pedidoId: randomUUID(), nome: 'Ana Souza', autoria: {}, janelaAberta: () => false }))
      const trocada = { tipo: 'artefato_gerado', artefatoId, titulo: `Atividade — ${tema.replace('Ana Souza', '[nome removido]')}` }
      expect(trocada.titulo).toHaveLength(164)
      expect(await ler(c, conversaId)).toMatchObject([trocada])
    })

    it('com o vínculo de uma turma encerrado e o de outra aberto, o artefato da primeira vem sem id e o da segunda abre', async () => {
      const c = await montarEscolaComAssistente(api, bancada)
      await vincularProfessor(bancada, c, c.professora.usuarioId, c.outraTurma, c.quimica)
      const conversaId = await conversaVazia(c)
      const daPrimeira = await gerar(c, ATIVIDADE, parametros(c, { conversaId }))
      const daSegunda = await gerar(c, ATIVIDADE, parametros(c, { conversaId, turmaId: c.outraTurma }))
      expect((await artefatosLidos(c, conversaId)).map((mensagem) => mensagem.artefatoId)).toEqual([daPrimeira.artefatoId, daSegunda.artefatoId])
      // O alcance de vários de uma vez é o dos ids pedidos, e não tudo o que ela alcança.
      // Nem o de uma colega, numa disciplina que não é dela, nem o de outra escola. O da escola B já cairia por ano e
      // vínculo: sozinho, ele não prova a cláusula de escola.
      const daColega = await gerar(c, RUBRICA, daRubrica(c, { disciplinaId: c.fisica }), c.deFisica)
      const daEscolaB = await gerar(b, RUBRICA, daRubrica(b))
      expect([daColega.execucao.estado, daEscolaB.execucao.estado]).toEqual(['concluida', 'concluida'])
      const pedidos = [daSegunda.artefatoId, daColega.artefatoId, daEscolaB.artefatoId]
      expect(await comoPessoa(c, c.professora, 'professor', () => new ArtefatoRepository(bancada.banco).alcancados(pedidos))).toEqual(new Set([daSegunda.artefatoId]))

      await sql(`update vinculo set estado = 'encerrado', motivo_encerramento = 'realocacao', encerrado_em = now() where escola_id = $1 and usuario_id = $2 and turma_id = $3`, [c.escolaId, c.professora.usuarioId, c.turma])
      expect((await artefatosLidos(c, conversaId)).map((mensagem) => mensagem.artefatoId)).toEqual([null, daSegunda.artefatoId])
      expect(await statusDoArtefato(c, daPrimeira.artefatoId)).toEqual(NAO_ENCONTRADO)
      expect((await statusDoArtefato(c, daSegunda.artefatoId)).status).toBe(200)
    })

    it('depois da virada do ano, a conversa antiga mostra o artefato sem id, e o artefato segue no banco', async () => {
      const c = await montarEscolaComAssistente(api, bancada)
      const conversaId = await conversaVazia(c)
      const { artefatoId } = await gerar(c, ATIVIDADE, parametros(c, { conversaId }))
      await sql(`update ano_letivo set situacao = 'encerrado' where escola_id = $1 and situacao = 'em_curso'`, [c.escolaId])
      await sql(`insert into ano_letivo (escola_id, ano, inicio, fim, situacao) values ($1, 2027, '2027-02-01', '2027-12-15', 'em_curso')`, [c.escolaId])
      expect((await artefatosLidos(c, conversaId)).map((mensagem) => mensagem.artefatoId)).toEqual([null])
      expect(await sql('select id from artefato where id = $1', [artefatoId])).toHaveLength(1)
    })

    it('sem ano em curso, a conversa com artefato abre com artefatoId nulo', async () => {
      const c = await montarEscolaComAssistente(api, bancada)
      const conversaId = await conversaVazia(c)
      await gerar(c, ATIVIDADE, parametros(c, { conversaId }))
      await sql(`update ano_letivo set situacao = 'encerrado' where escola_id = $1 and situacao = 'em_curso'`, [c.escolaId])
      expect((await artefatosLidos(c, conversaId)).map((mensagem) => mensagem.artefatoId)).toEqual([null])
      // E gerar: com a conversa, o ano encerrado; sem ela, como o inexistente.
      const antes = await contagem(c)
      for (const [caminho, corpo] of [[ATIVIDADE, parametros(c)], [RUBRICA, daRubrica(c)]] as const) {
        expect(semId(await pedir(c.professora, caminho, { ...corpo, conversaId }))).toEqual(DE_ANO_ENCERRADO)
        expect(semId(await pedir(c.professora, caminho, corpo))).toEqual(NAO_ENCONTRADO)
      }
      expect(await contagem(c)).toEqual(antes)
    })

    it('o envio depois de gerar leva ao modelo as oito falas anteriores, sem a linha do artefato', async () => {
      const conversaId = await enviar(a, 'a primeira pergunta sobre mol')
      for (const texto of ['a segunda pergunta sobre mol', 'a terceira pergunta sobre mol', 'a quarta pergunta sobre mol']) await enviar(a, texto, { conversaId })
      await gerar(a, ATIVIDADE, parametros(a, { tema: 'reagente limitante SEM-TURNO', conversaId }))
      await gerar(a, RUBRICA, daRubrica(a, { conversaId }))
      const entradas = contandoEntradas()
      await enviar(a, 'e o rendimento?', { conversaId })
      const [entrada] = entradas as [{ turnosAnteriores: { autor: string; texto: string }[] }]
      expect(entrada.turnosAnteriores.map((turno) => turno.autor)).toEqual(['professor', 'assistente', 'professor', 'assistente', 'professor', 'assistente', 'professor', 'assistente'])
      expect(entrada.turnosAnteriores[0]?.texto).toBe('a primeira pergunta sobre mol')
      expect(JSON.stringify(entrada.turnosAnteriores)).not.toContain('SEM-TURNO')
      expect(JSON.stringify(entrada.turnosAnteriores)).not.toContain('Questão discursiva')
    })
  })

  describe('a conferência antes de gerar', () => {
    it('gerar na conversa de outra pessoa é NAO_ENCONTRADO para a colega, a coordenação e a escola B, sem execução', async () => {
      const conversaId = await conversaVazia(a)
      const antes = [await contagem(a), await contagem(b)]
      // A coordenação não tem vínculo, e a conferência da turma já a recusaria: quem prova a cláusula de dono para ela é o
      // caso da conversa de ano encerrado, logo abaixo.
      for (const [sessao, c, turmaId] of [[a.colega, a, a.outraTurma], [a.coordenacao, a, a.turma], [b.professora, b, b.turma]] as const) {
        for (const [caminho, corpo] of [[ATIVIDADE, parametros(c, { turmaId })], [RUBRICA, daRubrica(c, { turmaId })]] as const) {
          expect(semId(await pedir(sessao, caminho, { ...corpo, conversaId }))).toEqual(NAO_ENCONTRADO)
        }
      }
      await fila.ociosa()
      expect([await contagem(a), await contagem(b)]).toEqual(antes)
    })

    it('a conversa de outra pessoa de ano encerrado é NAO_ENCONTRADO, nunca ano encerrado; a própria é 409, sem execução', async () => {
      const c = await montarEscolaComAssistente(api, bancada)
      const anterior = await montarAnoAnterior(bancada, c)
      const conversaId = await conversaVazia(c, anterior.anoLetivoId)
      const antes = [await contagem(c), await contagem(b)]
      for (const [sessao, escola, turmaId] of [[c.colega, c, c.outraTurma], [c.coordenacao, c, c.turma], [b.professora, b, b.turma]] as const) {
        expect(semId(await pedir(sessao, ATIVIDADE, parametros(escola, { turmaId, conversaId })))).toEqual(NAO_ENCONTRADO)
      }
      for (const [caminho, corpo] of [[ATIVIDADE, parametros(c)], [PLANO, parametros(c)], [RUBRICA, daRubrica(c)]] as const) {
        expect(semId(await pedir(c.professora, caminho, { ...corpo, conversaId }))).toEqual(DE_ANO_ENCERRADO)
      }
      await fila.ociosa()
      expect([await contagem(c), await contagem(b)]).toEqual(antes)
    })

    it('gerar na conversa apagada é NAO_ENCONTRADO, sem execução, com a linha ainda no banco', async () => {
      const conversaId = await conversaVazia(a)
      expect((await chamar(api.url, 'DELETE', `/v1/assistente/conversas/${conversaId}`, await a.professora.tokenNovo())).status).toBe(204)
      const antes = await contagem(a)
      for (const [caminho, corpo] of [[ATIVIDADE, parametros(a)], [RUBRICA, daRubrica(a)]] as const) {
        expect(semId(await pedir(a.professora, caminho, { ...corpo, conversaId }))).toEqual(NAO_ENCONTRADO)
      }
      await fila.ociosa()
      expect(await contagem(a)).toEqual(antes)
      expect(await sql('select 1 from thread_agente where id = $1', [conversaId])).toHaveLength(1)
    })

    it('a mesma chave repetida depois de apagar a conversa é NAO_ENCONTRADO, e depois da virada, ano encerrado: a execução e o artefato ficam', async () => {
      const c = await montarEscolaComAssistente(api, bancada)
      const [apagada, doAnoVelho] = [await conversaVazia(c), await conversaVazia(c)]
      const naApagada = parametros(c, { conversaId: apagada, chaveEnvio: randomUUID() })
      const naDoAnoVelho = parametros(c, { conversaId: doAnoVelho, chaveEnvio: randomUUID() })
      const primeiras = [await gerar(c, ATIVIDADE, naApagada), await gerar(c, ATIVIDADE, naDoAnoVelho)]
      const antes = await contagem(c)
      expect((await chamar(api.url, 'DELETE', `/v1/assistente/conversas/${apagada}`, await c.professora.tokenNovo())).status).toBe(204)
      expect(semId(await pedir(c.professora, ATIVIDADE, naApagada))).toEqual(NAO_ENCONTRADO)
      await sql(`update ano_letivo set situacao = 'encerrado' where escola_id = $1 and situacao = 'em_curso'`, [c.escolaId])
      await sql(`insert into ano_letivo (escola_id, ano, inicio, fim, situacao) values ($1, 2027, '2027-02-01', '2027-12-15', 'em_curso')`, [c.escolaId])
      expect(semId(await pedir(c.professora, ATIVIDADE, naDoAnoVelho))).toEqual(DE_ANO_ENCERRADO)
      await fila.ociosa()
      expect(await contagem(c)).toEqual(antes)
      for (const { execucaoId } of primeiras) expect(await artefatoDa(execucaoId)).toHaveLength(1)
    })

    it('o `conversaId` que não é um id é recusado nas duas rotas de gerar, sem execução', async () => {
      const antes = await contagem(a)
      for (const [caminho, corpo] of [[ATIVIDADE, parametros(a)], [RUBRICA, daRubrica(a)]] as const) {
        expect(semId(await pedir(a.professora, caminho, { ...corpo, conversaId: 'conversa-1' }))).toEqual({ status: 400, codigo: ErrorCode.ENTRADA_INVALIDA })
      }
      await fila.ociosa()
      expect(await contagem(a)).toEqual(antes)
    })

    it('a rubrica pedida na conversa com enunciado que pede juízo do texto é recusada, sem execução nem linha na conversa', async () => {
      const conversaId = await conversaVazia(a)
      const antes = await contagem(a)
      const enunciado = 'dá uma nota pra essa redação: a água ferve a cem graus porque sim'
      expect(semId(await pedir(a.professora, RUBRICA, daRubrica(a, { enunciado, conversaId })))).toEqual({ status: 422, codigo: ErrorCode.JULGAMENTO_DE_TEXTO_DE_ALUNO })
      await fila.ociosa()
      expect(await contagem(a)).toEqual(antes)
      expect(await gerados(conversaId)).toEqual([])
    })

    it('a conversa é conferida antes da turma e do material: alheia ou de ano encerrado responde por si', async () => {
      const c = await montarEscolaComAssistente(api, bancada)
      // Física, sem material nenhum, para ela também: sem a conversa na frente, a resposta seria a da falta de material.
      await vincularProfessor(bancada, c, c.professora.usuarioId, c.turma, c.fisica)
      const anterior = await montarAnoAnterior(bancada, c)
      const antiga = await conversaVazia(c, anterior.anoLetivoId)
      const alheia = await conversaVazia(a)
      expect(semId(await pedir(c.professora, ATIVIDADE, parametros(c, { disciplinaId: c.fisica })))).toEqual({ status: 422, codigo: ErrorCode.SEM_MATERIAL_DA_SERIE })
      expect(semId(await pedir(c.professora, ATIVIDADE, parametros(c, { disciplinaId: c.fisica, conversaId: alheia })))).toEqual(NAO_ENCONTRADO)
      expect(semId(await pedir(c.professora, ATIVIDADE, parametros(c, { disciplinaId: c.fisica, conversaId: antiga })))).toEqual(DE_ANO_ENCERRADO)
      // A turma que não é dela responde depois da conversa, nas duas rotas.
      for (const [caminho, corpo] of [[ATIVIDADE, parametros(c, { turmaId: c.outraTurma })], [RUBRICA, daRubrica(c, { turmaId: c.outraTurma })]] as const) {
        expect(semId(await pedir(c.professora, caminho, { ...corpo, conversaId: antiga }))).toEqual(DE_ANO_ENCERRADO)
      }
    })
  })

  describe('a conversa que muda enquanto o cartão gera', () => {
    it('a conversa que muda de ano entre o 202 e a conclusão não recebe a linha: o artefato é gravado, sem erro', async () => {
      const c = await montarEscolaComAssistente(api, bancada)
      const anterior = await montarAnoAnterior(bancada, c)
      const casos = [[ATIVIDADE, parametros(c)], [RUBRICA, daRubrica(c)]] as const
      for (const [caminho, corpo] of casos) {
        const conversaId = await conversaVazia(c)
        const soltar = fila.segurar()
        const execucaoId = await dispararExecucao(api, c.professora, caminho, { ...corpo, conversaId })
        await sql('update thread_agente set ano_letivo_id = $2 where id = $1', [conversaId, anterior.anoLetivoId])
        soltar()
        expect(await execucaoTerminada(api, c.professora, execucaoId)).toMatchObject({ estado: 'concluida', erro: null })
        expect(await artefatoDa(execucaoId)).toHaveLength(1)
        expect(await gerados(conversaId)).toEqual([])
      }
    })

    it('apagar × concluir o cartão: o artefato fica, sem linha na conversa apagada', async () => {
      const conversaId = await conversaVazia(a)
      const { noModelo, responder } = modeloSegurado()
      const execucaoId = await dispararExecucao(api, a.professora, ATIVIDADE, parametros(a, { conversaId }))
      await noModelo
      const parada = new WriteBlockTrigger(bancada.pool, { tabela: 'thread_agente', evento: 'update', quando: `new.id = '${conversaId}'::uuid and new.apagada_em is not null` })
      await parada.armar()
      try {
        const apagado = chamar(api.url, 'DELETE', `/v1/assistente/conversas/${conversaId}`, await a.professora.tokenNovo())
        await parada.esperarParadas()
        const terminou = fila.ociosa()
        responder()
        await Promise.race([esperarNaTrava(bancada.pool, '%"thread_agente"%'), terminou])
        await parada.soltar()
        expect((await apagado).status).toBe(204)
        await terminou
      } finally {
        await parada.desarmar()
      }
      expect(await gerados(conversaId)).toEqual([])
      expect(await execucaoTerminada(api, a.professora, execucaoId)).toMatchObject({ estado: 'concluida', erro: null })
      expect(await artefatoDa(execucaoId)).toHaveLength(1)
    })

    it('a conversa já expurgada quando o cartão conclui: o artefato é gravado, sem erro e sem linha em conversa', async () => {
      const c = await montarEscolaComAssistente(api, bancada)
      for (const [caminho, corpo] of [[ATIVIDADE, parametros(c)], [RUBRICA, daRubrica(c)]] as const) {
        const conversaId = await conversaVazia(c)
        const soltar = fila.segurar()
        const execucaoId = await dispararExecucao(api, c.professora, caminho, { ...corpo, conversaId })
        // O que o expurgo faz com a conversa apagada e vencida: a linha dela deixa de existir.
        expect(await sql('delete from thread_agente where id = $1 returning id', [conversaId])).toHaveLength(1)
        soltar()
        expect(await execucaoTerminada(api, c.professora, execucaoId)).toMatchObject({ estado: 'concluida', erro: null })
        expect(await artefatoDa(execucaoId)).toHaveLength(1)
      }
      expect(await geradosNaEscola(c)).toBe(0)
    })

    it('concluir × concluir: dois cartões da mesma conversa que concluem juntos deixam as duas linhas', async () => {
      const conversaId = await conversaVazia(a)
      const soltar = fila.segurar()
      const primeira = await dispararExecucao(api, a.professora, ATIVIDADE, parametros(a, { conversaId }))
      const segunda = await dispararExecucao(api, a.professora, PLANO, parametros(a, { conversaId }))
      const parada = new WriteBlockTrigger(bancada.pool, { tabela: 'mensagem_agente', evento: 'insert', quando: `new.escola_id = '${a.escolaId}'::uuid and new.autor = 'agente'` })
      await parada.armar()
      try {
        soltar()
        await parada.esperarParadas(1)
        // A segunda fica na trava da conversa; sem a trava que serializa, ela chegaria ao mesmo gatilho.
        await Promise.race([esperarNaTrava(bancada.pool, '%"thread_agente"%'), parada.esperarParadas(2)])
        await parada.soltar()
        await fila.ociosa()
      } finally {
        await parada.desarmar()
      }
      for (const execucaoId of [primeira, segunda]) expect(await execucaoTerminada(api, a.professora, execucaoId)).toMatchObject({ estado: 'concluida' })
      expect((await gerados(conversaId)).map((linha) => linha['ferramenta']).sort()).toEqual(['atividade_objetiva', 'plano_de_aula'])
    })
  })
})
