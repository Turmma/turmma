import { METRICS, proporFerramenta, runInContext, RECUSA_COM_O_CARTAO, RECUSA_DE_CORRECAO_DE_TEXTO_DE_ALUNO, type AssistenteInput } from '@educa/core'
import { conversasDoAssistenteResponseSchema, listaDeArtefatosResponseSchema, mensagensDaConversaResponseSchema, mensagemAceitaResponseSchema, renomearConversaResponseSchema, timeResponseSchema, FUNCOES, MENSAGENS_DE_ERRO, type ChaveDeFuncao, type MensagemDaConversa } from '@educa/shared'
import { randomUUID } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { MedidorDeTeste } from '../../../../tools/testes/metricas.ts'
import { PersonalDataCapture } from '../../test/personal-data-capture.js'
import { chamar, type TestApi, type RespostaHttp } from '../../test/test-api.js'
import { criarAtividade } from '../../test/atividade.fixture.js'
import { variacaoDoPdf } from '../../test/material.fixture.js'
import { esperarNaTrava, WriteBlockTrigger } from '../../test/write-block-trigger.js'
import { FilaDeIa } from '../../test/fila-de-ia.fixture.js'
import {
  comoPessoa,
  enviarMaterialDeDemonstracao,
  contarNaEscola,
  dispararExecucao,
  execucaoTerminada,
  montarAnoAnterior,
  montarEscolaComAssistente,
  vincularProfessor,
  zerarLimiteDePedidosDeIa,
  type EscolaComAssistente,
} from '../../test/escola-assistente.fixture.js'
import { SessaoFixtures, type TestSessao } from '../../test/sessao.fixture.js'
import { semearVolumeDoPlano } from '../../test/volume-do-plano.fixture.js'
import { TrechoSearch } from '../material/trecho-search.js'
import { AssistenteService } from './assistente.service.js'
import { ConversaRepository } from './conversa.repository.js'
import { IaRequestRateLimit, TETO_DE_PEDIDOS_DE_IA_POR_USUARIO } from './ai-request-rate-limit.js'
import { TurmaDoProfessorRepository } from './turma-do-professor.repository.js'

/**
 * O Assistente de ensino na API (MVP, A2): o time e a conversa do professor, com a API montada pelo `AppModule`, o
 * Postgres do compose de teste, o material de demonstração enviado pela rota da coordenação e o adaptador falso de IA.
 *
 * Em cada caso de isolamento, a outra escola (ou a colega da mesma escola) tem a linha que a consulta alcançaria se a
 * cláusula de escopo saísse do repository (regra 10, item 5).
 */
describe('Assistente de ensino', () => {
  const bancada = new SessaoFixtures()
  const medidor = new MedidorDeTeste()
  const linhasDeLog: string[] = []
  let api: TestApi
  let fila: FilaDeIa
  let a: EscolaComAssistente
  let b: EscolaComAssistente

  const sql = (texto: string, valores: unknown[] = []) => bancada.pool.query(texto, valores)
  const get = async (sessao: TestSessao, caminho: string): Promise<RespostaHttp> => chamar(api.url, 'GET', caminho, await sessao.tokenNovo())
  const post = async (sessao: TestSessao, caminho: string, corpo: unknown): Promise<RespostaHttp> => chamar(api.url, 'POST', caminho, await sessao.tokenNovo(), corpo)
  const mensagem = (escola: EscolaComAssistente, texto: string, extra: Record<string, unknown> = {}) => ({ texto, turmaId: escola.turma, disciplinaId: escola.quimica, chaveEnvio: randomUUID(), ...extra })
  const caminhoDasMensagens = (conversaId: string, consulta = '') => `/v1/assistente/conversas/${conversaId}/mensagens${consulta}`
  /** A primeira conversa da lista da pessoa, lida pelo id; sem conversa nenhuma, sem id e sem mensagem. */
  const conversaDe = async (sessao: TestSessao, consulta = ''): Promise<{ conversaId?: string; mensagens: MensagemDaConversa[]; anterior?: string }> => {
    const [recente] = conversasDoAssistenteResponseSchema.parse((await get(sessao, '/v1/assistente/conversas')).corpo).conversas
    if (recente === undefined) return { mensagens: [] }
    const { conversa, mensagens, anterior } = mensagensDaConversaResponseSchema.parse((await get(sessao, caminhoDasMensagens(recente.id, consulta))).corpo)
    return { conversaId: conversa.id, mensagens, ...(anterior === undefined ? {} : { anterior }) }
  }
  const suspender = (escola: EscolaComAssistente, funcao: ChaveDeFuncao) => sql('insert into suspensao_de_funcao (escola_id, funcao, suspensa_por) values ($1, $2, $3)', [escola.escolaId, funcao, escola.coordenacao.usuarioId])
  const retomar = (escola: EscolaComAssistente, funcao: ChaveDeFuncao) =>
    sql('update suspensao_de_funcao set retomada_em = greatest(now(), suspensa_em), retomada_por = $3 where escola_id = $1 and funcao = $2 and retomada_em is null', [escola.escolaId, funcao, escola.coordenacao.usuarioId])

  beforeAll(async () => {
    fila = await FilaDeIa.subir(medidor.medidor, {}, linhasDeLog)
    api = fila.api
    a = await montarEscolaComAssistente(api, bancada)
    b = await montarEscolaComAssistente(api, bancada)
  })

  // O modelo de mentira e o portão de uma execução não passam para o caso seguinte.
  afterEach(() => fila.restaurar())

  beforeEach(async () => {
    await zerarLimiteDePedidosDeIa(api)
  })

  afterAll(async () => {
    await fila.ociosa()
    await fila.fechar()
    await bancada.fechar()
  })

  /** O serviço atrás de um modelo de mentira que guarda a entrada que recebeu, com o executor segurando a execução até `liberar()`: é o intervalo entre o `202` e o `preparar`. */
  function servicoComModelo(saida: unknown = { classificacao: 'pedido', tipo: 'texto', texto: 'resposta de teste', citacoes: [] }) {
    const entradas: { semProposta?: boolean; mensagem: string; turnosAnteriores: { autor: string; texto: string }[] }[] = []
    fila.comModelo(async (pedido) => {
      entradas.push(pedido.entrada as (typeof entradas)[number])
      return { saida, medicao: {} }
    })
    const liberar = fila.segurar()
    const agendador = fila.agendador()
    return { servico: new AssistenteService(bancada.banco, agendador, api.app.get(IaRequestRateLimit), api.app.get(TrechoSearch), medidor.medidor), liberar, entradas }
  }
  const pedir = (escola: EscolaComAssistente, servico: AssistenteService, texto: string, conversaId?: string) =>
    comoPessoa(escola, escola.professora, 'professor', () => servico.send({ texto, turmaId: escola.turma, disciplinaId: escola.quimica, chaveEnvio: randomUUID(), ...(conversaId === undefined ? {} : { conversaId }) }))
  /** O `POST` aceito, com o corpo conferido: a execução e a conversa. */
  const aceito = async (sessao: TestSessao, corpo: unknown) => {
    const resposta = await post(sessao, '/v1/assistente/mensagens', corpo)
    expect(resposta.status, resposta.corpo.erro?.codigo).toBe(202)
    return mensagemAceitaResponseSchema.parse(resposta.corpo)
  }

  describe('GET /v1/time', () => {
    it('professor e coordenação leem os três agentes e as funções do catálogo, com a autonomia em português comum', async () => {
      for (const sessao of [a.professora, a.coordenacao]) {
        const time = timeResponseSchema.parse((await get(sessao, '/v1/time')).corpo)
        expect(time.agentes.map((agente) => agente.agente)).toEqual(['assistente_de_ensino', 'tutor', 'analista_de_desempenho_escolar'])
        const adaptacao = time.agentes[0]?.funcoes.find((funcao) => funcao.chave === 'adaptacao')
        expect(adaptacao).toEqual({ chave: 'adaptacao', nome: FUNCOES.adaptacao.nome, autonomia: 3, altoRisco: true, fazSozinha: FUNCOES.adaptacao.fazSozinha, esperaAprovacao: FUNCOES.adaptacao.esperaAprovacao, suspensa: false })
      }
    })

    it('a suspensão que aparece é a da escola de quem lê: suspensa em A, a mesma função segue ativa em B, e a retomada some', async () => {
      const suspensas = async (sessao: TestSessao) =>
        timeResponseSchema
          .parse((await get(sessao, '/v1/time')).corpo)
          .agentes.flatMap((agente) => agente.funcoes)
          .filter((funcao) => funcao.suspensa)
          .map((funcao) => funcao.chave)
      await suspender(a, 'adaptacao')
      try {
        expect(await suspensas(a.professora)).toEqual(['adaptacao'])
        expect(await suspensas(a.coordenacao)).toEqual(['adaptacao'])
        expect(await suspensas(b.professora)).toEqual([])
      } finally {
        await retomar(a, 'adaptacao')
      }
      expect(await suspensas(a.professora)).toEqual([])
    })

    it('o aluno não lê o time: a resposta é a do inexistente', async () => {
      expect(await get(a.aluno, '/v1/time')).toMatchObject({ status: 404, corpo: { erro: { codigo: 'NAO_ENCONTRADO' } } })
    })
  })

  describe('a conversa', () => {
    it('o envio grava a pergunta e a execução juntas, e o Assistente responde com a proposta de ferramenta, sem gerar nada', async () => {
      const artefatosAntes = await contarNaEscola(bancada, 'artefato', a.escolaId)
      const execucaoId = await dispararExecucao(api, a.professora, '/v1/assistente/mensagens', mensagem(a, 'monta uma atividade de estequiometria'))
      // Antes de a execução rodar, a pergunta já está na conversa: as duas nasceram na mesma transação.
      const { rows } = await sql(`select autor, conteudo, turma_id, disciplina_id from mensagem_agente where escola_id = $1 and execucao_id = $2`, [a.escolaId, execucaoId])
      expect(rows).toContainEqual({ autor: 'usuario', conteudo: { tipo: 'texto', texto: 'monta uma atividade de estequiometria' }, turma_id: a.turma, disciplina_id: a.quimica })

      const execucao = await execucaoTerminada(api, a.professora, execucaoId)
      expect(execucao).toMatchObject({ estado: 'concluida', erro: null, resultado: { tipo: 'mensagem', mensagem: { autor: 'agente', tipo: 'proposta_de_ferramenta' } } })
      // A turma e a disciplina da proposta são as da mensagem da professora.
      expect(execucao.resultado?.mensagem?.['proposta']).toMatchObject({ ferramenta: 'atividade_objetiva', parametros: { turmaId: a.turma, disciplinaId: a.quimica } })
      // A proposta é uma pergunta: nenhum artefato nasceu, e a execução guarda só a referência à mensagem.
      expect(await contarNaEscola(bancada, 'artefato', a.escolaId)).toBe(artefatosAntes)
      const gravada = await sql('select entrada, resultado from execucao_agente where id = $1', [execucaoId])
      expect(gravada.rows[0]).toEqual({ entrada: { tarefa: 'propor_ferramenta' }, resultado: { tipo: 'mensagem', mensagemId: execucao.resultado?.mensagem?.['id'] } })

      const { mensagens } = await conversaDe(a.professora)
      expect(mensagens.slice(-2).map((item) => [item.autor, item.tipo])).toEqual([['usuario', 'texto'], ['agente', 'proposta_de_ferramenta']])
    })

    it('pergunta sobre o material é respondida em texto, com a página citada que veio da busca', async () => {
      const execucao = await execucaoTerminada(api, a.professora, await dispararExecucao(api, a.professora, '/v1/assistente/mensagens', mensagem(a, 'o que é o reagente limitante?')))
      expect(execucao).toMatchObject({ estado: 'concluida', resultado: { mensagem: { tipo: 'texto' } } })
      const citacoes = execucao.resultado?.mensagem?.['citacoes'] as { materialId: string; pagina: number }[]
      expect(citacoes).toHaveLength(1)
      expect(citacoes[0]?.materialId).toBe(a.materialId)
    })

    it('pedido de adaptação vira texto que aponta a ferramenta: não nasce proposta, artefato nem entrega', async () => {
      const entregasAntes = await contarNaEscola(bancada, 'entrega', a.escolaId)
      const execucao = await execucaoTerminada(api, a.professora, await dispararExecucao(api, a.professora, '/v1/assistente/mensagens', mensagem(a, 'adapta a atividade de estequiometria')))
      expect(execucao.resultado?.mensagem).toMatchObject({ tipo: 'texto', citacoes: [] })
      expect(String(execucao.resultado?.mensagem?.['texto'])).toContain('Adaptar')
      expect(await contarNaEscola(bancada, 'entrega', a.escolaId)).toBe(entregasAntes)
    })

    it('"só conversar" é a outra opção da proposta: a resposta ao último pedido vem em texto, com a página citada, e sem a marca nada muda', async () => {
      const pedido = 'monta uma atividade sobre reagente limitante'
      const { execucaoId: daProposta, conversaId } = await aceito(a.professora, mensagem(a, pedido))
      const proposta = await execucaoTerminada(api, a.professora, daProposta)
      expect(proposta.resultado?.mensagem?.['tipo']).toBe('proposta_de_ferramenta')
      const artefatosAntes = await contarNaEscola(bancada, 'artefato', a.escolaId)

      const execucaoId = await dispararExecucao(api, a.professora, '/v1/assistente/mensagens', mensagem(a, 'Só conversar', { resposta: 'so_conversar', conversaId }))
      const resposta = await execucaoTerminada(api, a.professora, execucaoId)
      expect(resposta).toMatchObject({ estado: 'concluida', resultado: { tipo: 'mensagem', mensagem: { autor: 'agente', tipo: 'texto' } } })
      // Respondeu ao pedido anterior, com o material: a fala "só conversar" não tem assunto nenhum.
      const citacoes = resposta.resultado?.mensagem?.['citacoes'] as { materialId: string; pagina: number; trecho: string }[]
      expect(citacoes).toHaveLength(1)
      expect(citacoes[0]?.materialId).toBe(a.materialId)
      expect(String(resposta.resultado?.mensagem?.['texto'])).toMatch(/reagente limitante/iu)
      // A marca fica com a execução, em lista fechada; a fala, só na conversa. Nada foi gerado.
      const { rows } = await sql('select entrada from execucao_agente where id = $1', [execucaoId])
      expect(rows).toEqual([{ entrada: { tarefa: 'propor_ferramenta', resposta: 'so_conversar' } }])
      expect(await contarNaEscola(bancada, 'artefato', a.escolaId)).toBe(artefatosAntes)
      expect((await conversaDe(a.professora)).mensagens.slice(-4).map((item) => [item.autor, item.tipo])).toEqual([['usuario', 'texto'], ['agente', 'proposta_de_ferramenta'], ['usuario', 'texto'], ['agente', 'texto']])

      // O mesmo texto de pedido, com a marca, nunca vira proposta; sem a marca, continua virando.
      const comMarca = await execucaoTerminada(api, a.professora, await dispararExecucao(api, a.professora, '/v1/assistente/mensagens', mensagem(a, pedido, { resposta: 'so_conversar', conversaId })))
      expect(comMarca.resultado?.mensagem?.['tipo']).toBe('texto')
      const semMarca = await execucaoTerminada(api, a.professora, await dispararExecucao(api, a.professora, '/v1/assistente/mensagens', mensagem(a, pedido)))
      expect(semMarca.resultado?.mensagem?.['tipo']).toBe('proposta_de_ferramenta')
      // Lista fechada: outro valor é ENTRADA_INVALIDA.
      expect((await post(a.professora, '/v1/assistente/mensagens', mensagem(a, 'x', { resposta: 'abrir' }))).corpo.erro?.codigo).toBe('ENTRADA_INVALIDA')
    })

    it('o pedido de rubrica recebe a proposta do cartão sem modelo, com a turma e a disciplina da mensagem, que a página relê; "só conversar" aponta o cartão; e o pedido de atividade com "critérios" segue ao modelo', async () => {
      const c = await montarEscolaComAssistente(api, bancada)
      const pedir = async (texto: string, extra: Record<string, unknown> = {}) => {
        const execucaoId = await dispararExecucao(api, c.professora, '/v1/assistente/mensagens', mensagem(c, texto, extra))
        const execucao = await execucaoTerminada(api, c.professora, execucaoId)
        const { rows } = await sql('select origem from consumo_ia where escola_id = $1 and execucao_id = $2', [c.escolaId, execucaoId])
        return { execucao, origens: (rows as { origem: string }[]).map((linha) => linha.origem) }
      }
      const pedido = 'me dá critérios pra uma questão discursiva sobre o reagente limitante'
      const rubrica = await pedir(pedido)
      // Sem modelo: a linha de consumo é a da regra fixa, e não há outra.
      expect(rubrica.origens).toEqual(['regra_fixa'])
      expect(rubrica.execucao.resultado?.mensagem).toMatchObject({ tipo: 'proposta_de_ferramenta' })
      expect(rubrica.execucao.resultado?.mensagem?.['proposta']).toStrictEqual({ ferramenta: 'rubrica', parametros: { turmaId: c.turma, disciplinaId: c.quimica } })
      expect(JSON.stringify(rubrica.execucao.resultado?.mensagem)).not.toMatch(/reagente|limitante/u)
      // A página relê a proposta gravada, com o esquema de agora.
      expect((await conversaDe(c.professora)).mensagens.at(-1)).toMatchObject({ autor: 'agente', tipo: 'proposta_de_ferramenta', proposta: { ferramenta: 'rubrica', parametros: { turmaId: c.turma, disciplinaId: c.quimica } } })
      expect(await contarNaEscola(bancada, 'artefato', c.escolaId)).toBe(0)

      // A finalidade com artigo não é pedido de juízo: recebe o cartão, e não a recusa da D55 (Tech Spec §5.3).
      const comArtigo = await pedir('faz uma rubrica para a avaliação discursiva')
      expect(comArtigo.origens).toEqual(['regra_fixa'])
      expect(comArtigo.execucao.resultado?.mensagem).toMatchObject({ tipo: 'proposta_de_ferramenta', proposta: { ferramenta: 'rubrica' } })

      // Na conversa do pedido anterior, que é a que a leitura mostra.
      const soConversar = await pedir('Só conversar', { resposta: 'so_conversar', conversaId: (await conversaDe(c.professora)).conversaId })
      expect(soConversar.origens).toEqual(['regra_fixa'])
      expect(soConversar.execucao.resultado?.mensagem).toMatchObject({ tipo: 'texto', citacoes: [] })
      expect(String(soConversar.execucao.resultado?.mensagem?.['texto'])).toContain('ferramenta Rubrica')

      // A professora de outra escola, com a turma desta, não recebe a proposta: a regra fixa não responde antes da conferência do vínculo.
      const deFora = await montarEscolaComAssistente(api, bancada)
      const linhasDeConsumo = async () => (await sql('select 1 from consumo_ia where escola_id = any ($1)', [[c.escolaId, deFora.escolaId]])).rows.length
      const antes = await linhasDeConsumo()
      const alheio = await chamar(api.url, 'POST', '/v1/assistente/mensagens', await deFora.professora.tokenNovo(), mensagem(c, pedido))
      expect(alheio.status).toBe(404)
      expect(await linhasDeConsumo()).toBe(antes)

      const atividade = await pedir('monta uma atividade com critérios de correção')
      expect(atividade.origens).toEqual(['falso'])
      expect(atividade.execucao.resultado?.mensagem).toMatchObject({ tipo: 'proposta_de_ferramenta', proposta: { ferramenta: 'atividade_objetiva' } })
    })

    it('a conversa é paginada para trás, da mais antiga para a mais nova, com teto', async () => {
      let conversaId: string | undefined
      for (const texto of ['o que é mol?', 'o que é o reagente limitante?', 'e o excesso de reagente?']) {
        const enviado = await aceito(a.professora, mensagem(a, texto, conversaId === undefined ? {} : { conversaId }))
        conversaId = enviado.conversaId
        await execucaoTerminada(api, a.professora, enviado.execucaoId)
      }
      const todas = await conversaDe(a.professora)
      expect(todas.mensagens.length).toBeGreaterThanOrEqual(6)
      expect(todas.mensagens.map((item) => item.id)).toEqual([...todas.mensagens.map((item) => item.id)].sort())
      const ultimas = await conversaDe(a.professora, '?limite=2')
      expect(ultimas.mensagens.map((item) => item.id)).toEqual(todas.mensagens.slice(-2).map((item) => item.id))
      expect(ultimas.anterior).toBe(ultimas.mensagens[0]?.id)
      const antes = await conversaDe(a.professora, `?limite=2&antes=${ultimas.anterior ?? ''}`)
      expect(antes.mensagens.map((item) => item.id)).toEqual(todas.mensagens.slice(-4, -2).map((item) => item.id))
      expect((await get(a.professora, caminhoDasMensagens(todas.conversaId ?? '', '?limite=101'))).corpo.erro?.codigo).toBe('ENTRADA_INVALIDA')
      expect((await get(a.professora, caminhoDasMensagens(todas.conversaId ?? '', `?usuarioId=${a.colega.usuarioId}`))).corpo.erro?.codigo).toBe('ENTRADA_INVALIDA')
    })

    it('o corpo é o contrato estrito: escola, pessoa ou campo a mais é ENTRADA_INVALIDA, e nada é gravado', async () => {
      const antes = await contarNaEscola(bancada, 'execucao_agente', a.escolaId)
      for (const extra of [{ escolaId: b.escolaId }, { usuarioId: a.colega.usuarioId }, { nota: 7 }]) {
        expect(await post(a.professora, '/v1/assistente/mensagens', mensagem(a, 'monta uma atividade', extra))).toMatchObject({ status: 400, corpo: { erro: { codigo: 'ENTRADA_INVALIDA' } } })
      }
      expect((await post(a.professora, '/v1/assistente/mensagens', { ...mensagem(a, 'x'), chaveEnvio: undefined })).status).toBe(400)
      expect(await contarNaEscola(bancada, 'execucao_agente', a.escolaId)).toBe(antes)
    })

    it('o corpo e a consulta inválidos: nenhuma execução nem consumo; a resposta é só o código do catálogo e o que foi mandado não vai ao log; o limite 100 passa e o 101 não', async () => {
      const SENTINELA = `sentinela-do-corpo-${randomUUID()}`
      const captura = new PersonalDataCapture(linhasDeLog)
      const execucoesAntes = await contarNaEscola(bancada, 'execucao_agente', a.escolaId)
      const consumoAntes = await contarNaEscola(bancada, 'consumo_ia', a.escolaId)
      const corpoInvalido = await captura.capturar(post(a.professora, '/v1/assistente/mensagens', mensagem(a, SENTINELA, { escolaId: b.escolaId, [SENTINELA]: SENTINELA })))
      expect(corpoInvalido.status).toBe(400)
      expect(corpoInvalido.corpo).toEqual({ erro: { codigo: 'ENTRADA_INVALIDA', mensagem: MENSAGENS_DE_ERRO.ENTRADA_INVALIDA, requisicaoId: expect.any(String) } })
      const consultaInvalida = await captura.capturar(get(a.professora, caminhoDasMensagens(randomUUID(), `?limite=101&${SENTINELA}=${SENTINELA}`)))
      expect(consultaInvalida.corpo).toEqual({ erro: { codigo: 'ENTRADA_INVALIDA', mensagem: MENSAGENS_DE_ERRO.ENTRADA_INVALIDA, requisicaoId: expect.any(String) } })
      captura.varrerTudo([SENTINELA])
      expect(await contarNaEscola(bancada, 'execucao_agente', a.escolaId)).toBe(execucoesAntes)
      expect(await contarNaEscola(bancada, 'consumo_ia', a.escolaId)).toBe(consumoAntes)
      // Com o limite que passa, a consulta chega à leitura: a conversa que não existe é o que responde.
      expect((await get(a.professora, caminhoDasMensagens(randomUUID(), '?limite=100'))).corpo.erro?.codigo).toBe('NAO_ENCONTRADO')
    })

    it('a guarda responde antes do pipe: sem sessão, 401; a coordenação, que não conversa com o Assistente, 404; o corpo inválido não é lido e nada é gravado', async () => {
      const antes = await contarNaEscola(bancada, 'execucao_agente', a.escolaId)
      const auditoriaAntes = await contarNaEscola(bancada, 'auditoria', a.escolaId)
      const invalido = { ...mensagem(a, 'x'), escolaId: b.escolaId }
      expect((await chamar(api.url, 'POST', '/v1/assistente/mensagens', undefined, invalido)).status).toBe(401)
      expect((await chamar(api.url, 'GET', caminhoDasMensagens(randomUUID(), '?limite=101'), undefined)).status).toBe(401)
      expect(await post(a.coordenacao, '/v1/assistente/mensagens', invalido)).toMatchObject({ status: 404, corpo: { erro: { codigo: 'NAO_ENCONTRADO' } } })
      expect(await get(a.coordenacao, caminhoDasMensagens(randomUUID(), '?limite=101'))).toMatchObject({ status: 404, corpo: { erro: { codigo: 'NAO_ENCONTRADO' } } })
      expect(await contarNaEscola(bancada, 'execucao_agente', a.escolaId)).toBe(antes)
      expect(await contarNaEscola(bancada, 'auditoria', a.escolaId)).toBe(auditoriaAntes)
    })
  })

  describe('isolamento: só a própria professora lê a conversa dela', () => {
    it('a colega da mesma escola, a professora de outra escola e a coordenação não leem a conversa de A', async () => {
      const execucaoId = await dispararExecucao(api, a.professora, '/v1/assistente/mensagens', mensagem(a, 'o que é reagente limitante?'))
      await execucaoTerminada(api, a.professora, execucaoId)
      expect((await conversaDe(a.professora)).mensagens.length).toBeGreaterThan(0)
      // A colega e a professora de B não têm conversa nenhuma na lista delas: a de A não entra lá.
      expect((await conversaDe(a.colega)).mensagens).toEqual([])
      expect((await conversaDe(b.professora)).mensagens).toEqual([])
      const umaMensagemDeA = (await conversaDe(a.professora)).mensagens[0]?.id ?? ''
      // Com o id da conversa de A na mão, a colega e a professora de B não a leem pela rota, nem a acham pelo repository.
      const conversaDeA = (await conversaDe(a.professora)).conversaId ?? ''
      for (const sessao of [a.colega, b.professora]) expect(await get(sessao, caminhoDasMensagens(conversaDeA))).toMatchObject({ status: 404, corpo: { erro: { codigo: 'NAO_ENCONTRADO' } } })
      const repositorio = () => new ConversaRepository(bancada.banco)
      for (const [escola, sessao] of [[a, a.colega], [b, b.professora]] as const) {
        expect(await comoPessoa(escola, sessao, 'professor', () => repositorio().anteriores(conversaDeA, undefined, 100))).toEqual([])
        expect(await comoPessoa(escola, sessao, 'professor', () => repositorio().propria(conversaDeA))).toBeUndefined()
      }
      expect((await comoPessoa(a, a.professora, 'professor', () => repositorio().anteriores(conversaDeA, undefined, 100))).map((item) => item.id)).toContain(umaMensagemDeA)
      expect(await comoPessoa(a, a.professora, 'professor', () => repositorio().propria(conversaDeA))).toMatchObject({ anoLetivoId: a.anoLetivoId })
      // A coordenação e o aluno não têm a rota: a resposta é a do inexistente.
      for (const sessao of [a.coordenacao, a.aluno]) {
        expect(await get(sessao, caminhoDasMensagens(conversaDeA))).toMatchObject({ status: 404, corpo: { erro: { codigo: 'NAO_ENCONTRADO' } } })
        expect(await post(sessao, '/v1/assistente/mensagens', mensagem(a, 'bom dia'))).toMatchObject({ status: 404, corpo: { erro: { codigo: 'NAO_ENCONTRADO' } } })
      }
    })

    it('`GET /v1/assistente/conversa` não existe mais: nem a professora que tem conversa acha a rota', async () => {
      const escola = await montarEscolaComAssistente(api, bancada)
      const execucaoId = await dispararExecucao(api, escola.professora, '/v1/assistente/mensagens', mensagem(escola, 'o que é mol?'))
      await execucaoTerminada(api, escola.professora, execucaoId)
      expect((await conversaDe(escola.professora)).mensagens.length).toBeGreaterThan(0)
      expect(await get(escola.professora, '/v1/assistente/conversa')).toMatchObject({ status: 404, corpo: { erro: { codigo: 'NAO_ENCONTRADO' } } })
    })

    it('a execução da conversa de A não é lida pela colega, pela coordenação nem pela outra escola: igual ao inexistente', async () => {
      const execucaoId = await dispararExecucao(api, a.professora, '/v1/assistente/mensagens', mensagem(a, 'o que é mol?'))
      await execucaoTerminada(api, a.professora, execucaoId)
      const inexistente = await get(a.professora, `/v1/execucoes/${randomUUID()}`)
      expect(inexistente.status).toBe(404)
      for (const sessao of [a.colega, a.coordenacao, a.aluno, b.professora]) {
        const resposta = await get(sessao, `/v1/execucoes/${execucaoId}`)
        expect({ status: resposta.status, codigo: resposta.corpo.erro?.codigo }).toEqual({ status: inexistente.status, codigo: inexistente.corpo.erro?.codigo })
      }
    })

    it('a turma de outra professora, a de outra escola e a que não existe respondem igual, e nada é gravado', async () => {
      const antes = [await contarNaEscola(bancada, 'execucao_agente', a.escolaId), await contarNaEscola(bancada, 'mensagem_agente', a.escolaId), await contarNaEscola(bancada, 'execucao_agente', b.escolaId)]
      const inexistente = await post(a.professora, '/v1/assistente/mensagens', mensagem(a, 'bom dia', { turmaId: randomUUID() }))
      expect(inexistente).toMatchObject({ status: 404, corpo: { erro: { codigo: 'NAO_ENCONTRADO' } } })
      for (const alvo of [
        { turmaId: a.outraTurma }, // a da colega, na mesma escola
        { turmaId: b.turma, disciplinaId: b.quimica }, // a de outra escola
        { disciplinaId: a.fisica }, // a disciplina em que ela não tem vínculo
      ]) {
        const resposta = await post(a.professora, '/v1/assistente/mensagens', mensagem(a, 'bom dia', alvo))
        expect({ status: resposta.status, corpo: resposta.corpo.erro?.codigo }).toEqual({ status: 404, corpo: 'NAO_ENCONTRADO' })
      }
      expect([await contarNaEscola(bancada, 'execucao_agente', a.escolaId), await contarNaEscola(bancada, 'mensagem_agente', a.escolaId), await contarNaEscola(bancada, 'execucao_agente', b.escolaId)]).toEqual(antes)
    })

    it('vínculo pendente não dá alcance; confirmado, dá: a turma é dela só depois de confirmar', async () => {
      const turmas = () => comoPessoa(a, a.colega, 'professor', () => new TurmaDoProfessorRepository(bancada.banco).turmaComDisciplina(a.turma, a.fisica))
      await vincularProfessor(bancada, a, a.colega.usuarioId, a.turma, a.fisica, 'pendente')
      expect(await turmas()).toBeUndefined()
      await sql(`update vinculo set estado = 'confirmado', decidido_em = now() where escola_id = $1 and usuario_id = $2 and turma_id = $3 and disciplina_id = $4`, [a.escolaId, a.colega.usuarioId, a.turma, a.fisica])
      expect(await turmas()).toEqual({ serieId: a.serieId, serie: { etapa: 'em', ano: 2 }, disciplina: 'Física', componente: 'fisica' })
      // O vínculo em Física não abre Química na mesma turma: o material é da disciplina.
      expect(await comoPessoa(a, a.colega, 'professor', () => new TurmaDoProfessorRepository(bancada.banco).turmaComDisciplina(a.turma, a.quimica))).toBeUndefined()
      await sql(`update vinculo set estado = 'encerrado', motivo_encerramento = 'realocacao', encerrado_em = now() where escola_id = $1 and usuario_id = $2 and turma_id = $3 and disciplina_id = $4`, [a.escolaId, a.colega.usuarioId, a.turma, a.fisica])
      expect(await turmas()).toBeUndefined()
    })

    it('a conversa do ano letivo anterior abre pela leitura por id, só para leitura; a execução e a chave de 2025 são as do inexistente', async () => {
      const anterior = await montarAnoAnterior(bancada, b)
      const chaveDe2025 = randomUUID()
      const dono = [b.escolaId, anterior.anoLetivoId, b.professora.usuarioId]
      const { rows: threads } = await sql(`insert into thread_agente (escola_id, ano_letivo_id, usuario_id, agente) values ($1, $2, $3, 'assistente_de_ensino') returning id`, dono)
      const { rows: execucoes } = await sql(
        `insert into execucao_agente (escola_id, ano_letivo_id, funcao, tarefa, solicitada_por, chave_envio, entrada) values ($1, $2, 'conversa_e_ferramentas', 'propor_ferramenta', $3, $4, '{"tarefa":"propor_ferramenta"}') returning id`,
        [...dono, chaveDe2025],
      )
      const execucaoDe2025 = (execucoes[0] as { id: string }).id
      const threadDe2025 = (threads[0] as { id: string }).id
      const { rows: mensagens } = await sql(
        `insert into mensagem_agente (escola_id, ano_letivo_id, thread_id, execucao_id, autor, conteudo, turma_id, disciplina_id) values ($1, $2, $3, $4, 'usuario', '{"tipo":"texto","texto":"pergunta feita em 2025"}', $5, $6) returning id`,
        [b.escolaId, anterior.anoLetivoId, threadDe2025, execucaoDe2025, anterior.turmaId, b.quimica],
      )
      const mensagemDe2025 = (mensagens[0] as { id: string }).id

      // Pelo id, ela abre com o que foi escrito, marcada como só leitura.
      const reaberta = mensagensDaConversaResponseSchema.parse((await get(b.professora, `/v1/assistente/conversas/${threadDe2025}/mensagens`)).corpo)
      expect(reaberta.conversa).toMatchObject({ id: threadDe2025, anoLetivo: { id: anterior.anoLetivoId, ano: 2025 }, somenteLeitura: true })
      expect(reaberta.mensagens.map((item) => item.id)).toEqual([mensagemDe2025])
      expect(await comoPessoa(b, b.professora, 'professor', () => new ConversaRepository(bancada.banco).perguntaDaChave(chaveDe2025))).toBeUndefined()
      // No contexto de 2025, as mesmas consultas acham: o que separou foi o ano letivo.
      const em2025 = { requisicaoId: randomUUID(), escolaId: b.escolaId, usuarioId: b.professora.usuarioId, papel: 'professor' as const, sessaoId: b.professora.sessaoId, anoLetivoId: anterior.anoLetivoId }
      expect((await runInContext(em2025, () => new ConversaRepository(bancada.banco).perguntaDaChave(chaveDe2025)))?.id).toBe(mensagemDe2025)

      // A execução de 2025 não é lida em 2026, e a chave dela não devolve a execução antiga nem grava uma nova.
      expect(await get(b.professora, `/v1/execucoes/${execucaoDe2025}`)).toMatchObject({ status: 404, corpo: { erro: { codigo: 'NAO_ENCONTRADO' } } })
      const reenvio = await post(b.professora, '/v1/assistente/mensagens', { ...mensagem(b, 'o que é mol?'), chaveEnvio: chaveDe2025 })
      expect(reenvio).toMatchObject({ status: 404, corpo: { erro: { codigo: 'NAO_ENCONTRADO' } } })
      expect(JSON.stringify(reenvio.corpo)).not.toContain(execucaoDe2025)
      expect(await contarNaEscola(bancada, 'execucao_agente', b.escolaId, `chave_envio = '${chaveDe2025}'`)).toBe(1)
      // Mandar mensagem sobre a turma de 2025 também responde como o inexistente.
      expect((await post(b.professora, '/v1/assistente/mensagens', mensagem(b, 'bom dia', { turmaId: anterior.turmaId }))).status).toBe(404)
    })

    it('quem perdeu o vínculo depois do 202 não recebe resposta sobre a turma: a execução confere de novo ao rodar, e nada vai ao modelo', async () => {
      let chamadasAoModelo = 0
      fila.comModelo(async () => {
        chamadasAoModelo += 1
        return { saida: { classificacao: 'pedido', tipo: 'texto', texto: 'resposta que não deveria existir', citacoes: [] }, medicao: {} }
      })
      // O worker espera o teste liberar: é o intervalo entre o `202` e a execução.
      const liberar = fila.segurar()
      const servico = new AssistenteService(bancada.banco, fila.agendador(), api.app.get(IaRequestRateLimit), api.app.get(TrechoSearch), medidor.medidor)

      await vincularProfessor(bancada, b, b.colega.usuarioId, b.turma, b.quimica)
      const { execucaoId } = await comoPessoa(b, b.colega, 'professor', () => servico.send({ texto: 'o que é o reagente limitante?', turmaId: b.turma, disciplinaId: b.quimica, chaveEnvio: randomUUID() }))
      await sql(`update vinculo set estado = 'encerrado', motivo_encerramento = 'realocacao', encerrado_em = now() where escola_id = $1 and usuario_id = $2 and turma_id = $3`, [b.escolaId, b.colega.usuarioId, b.turma])
      liberar()
      expect(await execucaoTerminada(api, b.colega, execucaoId)).toMatchObject({ estado: 'falhou', erro: 'NAO_ENCONTRADO', resultado: null })
      expect(chamadasAoModelo).toBe(0)
      // A pergunta dela fica na conversa dela; resposta do Assistente, nenhuma, e nenhum consumo.
      const { rows } = await sql('select autor from mensagem_agente where escola_id = $1 and execucao_id = $2', [b.escolaId, execucaoId])
      expect(rows).toEqual([{ autor: 'usuario' }])
      expect(await contarNaEscola(bancada, 'consumo_ia', b.escolaId, `execucao_id = '${execucaoId}'`)).toBe(0)
    })

    it('fora de teste, só o repository da conversa, a leitura da execução de quem pediu e a contagem do titular tocam a thread e as mensagens do Assistente, e a contagem nunca lê o conteúdo', () => {
      const raiz = fileURLToPath(new URL('../../../../', import.meta.url))
      const pasta = join(raiz, 'apps/api/src')
      const semComentarios = (arquivo: string): string => readFileSync(join(pasta, arquivo), 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '')
      const tocam = (readdirSync(pasta, { recursive: true }) as string[])
        .filter((arquivo) => arquivo.endsWith('.ts') && !arquivo.endsWith('.test.ts'))
        .filter((arquivo) => /\b(mensagemAgente|threadAgente)\b|\b(mensagem_agente|thread_agente)\b/.test(semComentarios(arquivo)))
        .map((arquivo) => relative(raiz, join(pasta, arquivo)).split(sep).join('/'))
        .sort()
      // Nenhum módulo da coordenação, da governança ou do Analista lê a conversa do professor (regra 70, item 8). O terceiro da
      // lista é a contagem por categoria do titular (F3, RF11): conta as linhas do titular para o "Meus dados" da própria pessoa e
      // para a prévia de aluno; a prévia de professor volta antes de chegar a ele (D64). Ele conta; não lê.
      expect(tocam).toEqual(['apps/api/src/assistente/conversa.repository.ts', 'apps/api/src/ia/execucao.repository.ts', 'apps/api/src/privacidade/titulares.repository.ts'])
      // Com um arquivo do módulo da coordenação na lista, a sentinela deixaria de acusar uma leitura nova feita nele: por isso a
      // contagem não pode nem citar a coluna do que o professor escreveu, e o arquivo fica preso à forma da contagem: uma
      // ocorrência da tabela, em `count(*)`, sem identificador do drizzle e sem `*`.
      const contagem = semComentarios('privacidade/titulares.repository.ts')
      expect(contagem, 'a contagem do titular lê `conteudo` da mensagem do professor').not.toMatch(/conteudo/i)
      expect(contagem, 'o repository do titular usa a tabela da conversa do professor pelo drizzle').not.toMatch(/\b(mensagemAgente|threadAgente)\b/)
      expect(contagem.match(/\bmensagem_agente\b/g) ?? [], 'o repository do titular lê a mensagem do professor em mais de um lugar').toHaveLength(1)
      expect(contagem, 'a leitura de `mensagem_agente` no repository do titular não é a contagem').toMatch(/count\(\*\)::int from mensagem_agente m\b/)
      expect(contagem, 'o repository do titular seleciona colunas da conversa do professor com `*`').not.toMatch(/\bm\.\*|\bselect\s+\*/i)
    })
  })

  describe('o comando do Assistente relê a execução pelo id (X6, 1.0)', () => {
    it('a execução produz pelo que ficou gravado, e não pelo que o corpo do pedido dizia: a pergunta e a marca de "só conversar" vêm do banco', async () => {
      const { servico, liberar, entradas } = servicoComModelo()
      const { execucaoId } = await pedir(a, servico, 'o que é o reagente limitante?')
      await sql(`update execucao_agente set entrada = '{"tarefa":"propor_ferramenta","resposta":"so_conversar"}' where id = $1`, [execucaoId])
      await sql(`update mensagem_agente set conteudo = '{"tipo":"texto","texto":"o que é o excesso de reagente?"}' where escola_id = $1 and execucao_id = $2 and autor = 'usuario'`, [a.escolaId, execucaoId])
      liberar()
      expect(await execucaoTerminada(api, a.professora, execucaoId)).toMatchObject({ estado: 'concluida' })
      expect(entradas).toHaveLength(1)
      expect(entradas[0]).toMatchObject({ mensagem: 'o que é o excesso de reagente?', semProposta: true })
    })

    it('depois do 202, a pergunta que saiu da conversa, a disciplina em que a professora não tem vínculo e o material que saiu de uso não chegam à busca nem ao modelo', async () => {
      const c = await montarEscolaComAssistente(api, bancada)
      const busca = vi.spyOn(fila.trechos, 'find')
      const existe = vi.spyOn(fila.trechos, 'existeMaterialDaSerie')
      try {
        const casos = [
          { rotulo: 'pergunta removida', erro: 'NAO_ENCONTRADO', mexer: (execucaoId: string) => sql(`delete from mensagem_agente where escola_id = $1 and execucao_id = $2 and autor = 'usuario'`, [c.escolaId, execucaoId]), leMaterial: false },
          { rotulo: 'disciplina sem vínculo na mensagem gravada', erro: 'NAO_ENCONTRADO', mexer: (execucaoId: string) => sql(`update mensagem_agente set disciplina_id = $3 where escola_id = $1 and execucao_id = $2 and autor = 'usuario'`, [c.escolaId, execucaoId, c.fisica]), leMaterial: false },
          { rotulo: 'material excluído', erro: 'SEM_MATERIAL_DA_SERIE', mexer: () => sql('update material set excluido_em = now() where escola_id = $1', [c.escolaId]), leMaterial: true },
        ]
        for (const { rotulo, erro, mexer, leMaterial } of casos) {
          const { servico, liberar, entradas } = servicoComModelo()
          const { execucaoId } = await pedir(c, servico, 'o que é o reagente limitante?')
          existe.mockClear()
          busca.mockClear()
          await mexer(execucaoId)
          liberar()
          expect(await execucaoTerminada(api, c.professora, execucaoId), rotulo).toMatchObject({ estado: 'falhou', erro, resultado: null })
          expect(entradas, rotulo).toEqual([])
          expect(busca, rotulo).not.toHaveBeenCalled()
          // O material só é consultado depois de a pergunta e o vínculo serem os da pessoa: o que está fora do alcance não é lido.
          expect(existe.mock.calls.length > 0, rotulo).toBe(leMaterial)
        }
        expect(await contarNaEscola(bancada, 'consumo_ia', c.escolaId)).toBe(0)
      } finally {
        busca.mockRestore()
        existe.mockRestore()
      }
    })

    it('a pergunta lida é a da própria professora: a linha que está na thread da colega, ou que aponta para a turma da colega, é NAO_ENCONTRADO (a de outra escola nem existe: a turma e a thread vão por FK composta com a escola)', async () => {
      const c = await montarEscolaComAssistente(api, bancada)
      const busca = vi.spyOn(fila.trechos, 'find')
      try {
        await sql(`insert into thread_agente (escola_id, ano_letivo_id, usuario_id, agente) values ($1, $2, $3, 'assistente_de_ensino') on conflict do nothing`, [c.escolaId, c.anoLetivoId, c.colega.usuarioId])
        const { rows } = await sql(`select id from thread_agente where escola_id = $1 and usuario_id = $2 and agente = 'assistente_de_ensino'`, [c.escolaId, c.colega.usuarioId])
        const threadDaColega = (rows[0] as { id: string }).id
        const casos = [
          { rotulo: 'a linha na thread da colega', mexer: (execucaoId: string) => sql(`update mensagem_agente set thread_id = $3 where escola_id = $1 and execucao_id = $2 and autor = 'usuario'`, [c.escolaId, execucaoId, threadDaColega]) },
          { rotulo: 'a linha com a turma da colega', mexer: (execucaoId: string) => sql(`update mensagem_agente set turma_id = $3 where escola_id = $1 and execucao_id = $2 and autor = 'usuario'`, [c.escolaId, execucaoId, c.outraTurma]) },
        ]
        for (const { rotulo, mexer } of casos) {
          const { servico, liberar, entradas } = servicoComModelo()
          const { execucaoId } = await pedir(c, servico, 'o que é o reagente limitante?')
          busca.mockClear()
          await mexer(execucaoId)
          liberar()
          expect(await execucaoTerminada(api, c.professora, execucaoId), rotulo).toMatchObject({ estado: 'falhou', erro: 'NAO_ENCONTRADO', resultado: null })
          expect(entradas, rotulo).toEqual([])
          expect(busca, rotulo).not.toHaveBeenCalled()
        }
      } finally {
        busca.mockRestore()
      }
    })

    it('a função suspensa depois do 202 não chega ao `preparar`: nem leitura da conversa, nem busca, nem modelo, nem consumo', async () => {
      const c = await montarEscolaComAssistente(api, bancada)
      const busca = vi.spyOn(fila.trechos, 'find')
      const { servico, liberar, entradas } = servicoComModelo()
      try {
        const { execucaoId } = await pedir(c, servico, 'o que é o reagente limitante?')
        busca.mockClear()
        await suspender(c, 'conversa_e_ferramentas')
        liberar()
        expect(await execucaoTerminada(api, c.professora, execucaoId)).toMatchObject({ estado: 'falhou', erro: 'FUNCAO_SUSPENSA', resultado: null })
        expect(entradas).toEqual([])
        expect(busca).not.toHaveBeenCalled()
        expect(await contarNaEscola(bancada, 'consumo_ia', c.escolaId)).toBe(0)
      } finally {
        busca.mockRestore()
      }
    })

    it('a conversa anterior acompanha a nova como turnos, na ordem, com o autor da função; e só com "só conversar" a busca leva também o último pedido dela', async () => {
      const c = await montarEscolaComAssistente(api, bancada)
      const busca = vi.spyOn(fila.trechos, 'find')
      try {
        const { servico, liberar, entradas } = servicoComModelo()
        let conversaId: string | undefined
        const enviar = async (texto: string, resposta?: 'so_conversar') => {
          const enviado = await comoPessoa(c, c.professora, 'professor', () =>
            servico.send({ texto, turmaId: c.turma, disciplinaId: c.quimica, chaveEnvio: randomUUID(), ...(resposta === undefined ? {} : { resposta }), ...(conversaId === undefined ? {} : { conversaId }) }),
          )
          conversaId = enviado.conversaId
          liberar()
          expect(await execucaoTerminada(api, c.professora, enviado.execucaoId)).toMatchObject({ estado: 'concluida' })
        }
        const textosBuscados = () => busca.mock.calls.map(([pedido]) => pedido.texto)

        // Sem histórico, "só conversar" busca só pela fala dela; sem a marca, pela fala também.
        await enviar('Só conversar', 'so_conversar')
        await enviar('o que é o reagente limitante?')
        // Com histórico: sem a marca, só a fala; com a marca, o último pedido dela e a fala.
        await enviar('e o excesso de reagente?')
        await enviar('Só conversar', 'so_conversar')

        expect(entradas.map((entrada) => entrada.mensagem)).toEqual(['Só conversar', 'o que é o reagente limitante?', 'e o excesso de reagente?', 'Só conversar'])
        expect(entradas.map((entrada) => entrada.semProposta)).toEqual([true, undefined, undefined, true])
        expect(Object.keys(entradas[1] ?? {}).includes('semProposta')).toBe(false)
        expect(entradas[1]?.turnosAnteriores).toEqual([
          { autor: 'professor', texto: 'Só conversar' },
          { autor: 'assistente', texto: 'resposta de teste' },
        ])
        expect(entradas[3]?.turnosAnteriores.map((turno) => turno.autor)).toEqual(['professor', 'assistente', 'professor', 'assistente', 'professor', 'assistente'])
        expect(textosBuscados()).toEqual(['Só conversar', 'o que é o reagente limitante?', 'e o excesso de reagente?', 'e o excesso de reagente? Só conversar'])
      } finally {
        busca.mockRestore()
      }
    })

    it('o turno anterior longo vai cortado no teto da tarefa', async () => {
      const c = await montarEscolaComAssistente(api, bancada)
      const { servico, liberar, entradas } = servicoComModelo({ classificacao: 'pedido', tipo: 'texto', texto: 'y'.repeat(3000), citacoes: [] })
      let conversaId: string | undefined
      for (const texto of ['o que é o reagente limitante?', 'e o excesso de reagente?']) {
        const enviado = await pedir(c, servico, texto, conversaId)
        conversaId = enviado.conversaId
        liberar()
        expect(await execucaoTerminada(api, c.professora, enviado.execucaoId)).toMatchObject({ estado: 'concluida' })
      }
      expect(entradas[1]?.turnosAnteriores.map((turno) => turno.texto.length)).toEqual(['o que é o reagente limitante?'.length, 600])
    })

    it('a saída que cita página que não foi entregue, ou que não cabe no contrato da mensagem, é IA_SAIDA_INVALIDA: nada é gravado na conversa; a proposta leva a turma e a disciplina da pergunta, e não as do modelo', async () => {
      const c = await montarEscolaComAssistente(api, bancada)
      const saidas = [
        { rotulo: 'citação de página que não veio', saida: { classificacao: 'pedido', tipo: 'texto', texto: 'resposta de teste', citacoes: [{ materialId: c.materialId, pagina: 999, trecho: 'trecho que não existe' }] } },
        { rotulo: 'texto vazio, fora do contrato da mensagem', saida: { classificacao: 'pedido', tipo: 'texto', texto: '', citacoes: [] } },
      ]
      for (const { rotulo, saida } of saidas) {
        const { servico, liberar } = servicoComModelo(saida)
        const { execucaoId, conversaId } = await pedir(c, servico, 'o que é o reagente limitante?')
        liberar()
        expect(await execucaoTerminada(api, c.professora, execucaoId), rotulo).toMatchObject({ estado: 'falhou', erro: 'IA_SAIDA_INVALIDA', resultado: null })
        // Só a pergunta dela ficou na conversa que o pedido abriu: nenhuma resposta do agente.
        const depois = await conversaDe(c.professora)
        expect(depois.conversaId, rotulo).toBe(conversaId)
        expect(depois.mensagens.map((item) => item.autor), rotulo).toEqual(['usuario'])
      }

      const { servico, liberar } = servicoComModelo({ classificacao: 'pedido', tipo: 'proposta_de_ferramenta', texto: 'Quer abrir a ferramenta?', proposta: { ferramenta: 'atividade_objetiva', parametros: { tema: 'reagente limitante', turmaId: randomUUID(), disciplinaId: randomUUID() } } })
      const { execucaoId } = await pedir(c, servico, 'monta uma atividade sobre reagente limitante')
      liberar()
      const proposta = await execucaoTerminada(api, c.professora, execucaoId)
      expect(proposta.resultado?.mensagem).toMatchObject({ tipo: 'proposta_de_ferramenta', proposta: { parametros: { turmaId: c.turma, disciplinaId: c.quimica } } })
    })
  })

  describe('várias conversas por pessoa (F7, 1.0 e 2.0)', () => {
    const escolaNova = (): Promise<EscolaComAssistente> => montarEscolaComAssistente(api, bancada)

    /** Uma thread gravada direto, com as datas relativas ao relógio do banco; `pergunta` grava nela uma mensagem da pessoa. */
    async function conversaGravada(
      escola: EscolaComAssistente,
      opcoes: { criadaHa: string; atualizadaHa: string; apagada?: boolean; usuarioId?: string; anoLetivoId?: string; turmaId?: string; agente?: string; id?: string; pergunta?: string },
    ): Promise<string> {
      const { usuarioId = escola.professora.usuarioId, anoLetivoId = escola.anoLetivoId, turmaId = escola.turma, agente = 'assistente_de_ensino' } = opcoes
      const { rows } = await sql(
        `insert into thread_agente (id, escola_id, ano_letivo_id, usuario_id, agente, criada_em, atualizada_em, apagada_em)
         values (coalesce($1, uuidv7()), $2, $3, $4, $5, now() - $6::interval, now() - $7::interval, case when $8 then now() end) returning id`,
        [opcoes.id ?? null, escola.escolaId, anoLetivoId, usuarioId, agente, opcoes.criadaHa, opcoes.atualizadaHa, opcoes.apagada === true],
      )
      const threadId = (rows[0] as { id: string }).id
      if (opcoes.pergunta !== undefined) {
        await sql(
          `insert into mensagem_agente (escola_id, ano_letivo_id, thread_id, execucao_id, autor, conteudo, turma_id, disciplina_id) values ($1, $2, $3, $4, 'usuario', jsonb_build_object('tipo', 'texto', 'texto', $5::text), $6, $7)`,
          [escola.escolaId, anoLetivoId, threadId, await execucaoGravada(escola, usuarioId, anoLetivoId), opcoes.pergunta, turmaId, escola.quimica],
        )
      }
      return threadId
    }

    async function execucaoGravada(escola: EscolaComAssistente, usuarioId: string, anoLetivoId: string): Promise<string> {
      const { rows } = await sql(
        `insert into execucao_agente (escola_id, ano_letivo_id, funcao, tarefa, solicitada_por, chave_envio, entrada) values ($1, $2, 'conversa_e_ferramentas', 'propor_ferramenta', $3, $4, '{"tarefa":"propor_ferramenta"}') returning id`,
        [escola.escolaId, anoLetivoId, usuarioId, randomUUID()],
      )
      return (rows[0] as { id: string }).id
    }

    /**
     * A criada primeiro e atualizada há mais tempo; **B**, a mais recente não apagada, que não é a primeira nem a última
     * criada; E, a última criada; e C, apagada e a mais nova de todas. Cada uma com a sua pergunta.
     */
    async function quatroConversas() {
      const escola = await escolaNova()
      const a_ = await conversaGravada(escola, { criadaHa: '10 days', atualizadaHa: '5 days', pergunta: 'pergunta da conversa A' })
      const b_ = await conversaGravada(escola, { criadaHa: '8 days', atualizadaHa: '1 day', pergunta: 'pergunta da conversa B' })
      const e_ = await conversaGravada(escola, { criadaHa: '6 days', atualizadaHa: '4 days', pergunta: 'pergunta da conversa E' })
      const c_ = await conversaGravada(escola, { criadaHa: '2 days', atualizadaHa: '1 hour', apagada: true, pergunta: 'pergunta da conversa C' })
      return { escola, a: a_, b: b_, e: e_, c: c_ }
    }

    const onde = async (execucaoIds: string[]) => (await sql('select thread_id, autor from mensagem_agente where execucao_id = any($1) order by id', [execucaoIds])).rows as { thread_id: string; autor: string }[]
    const threadsDe = async (escola: EscolaComAssistente) => Number(((await sql('select count(*) as total from thread_agente where escola_id = $1', [escola.escolaId])).rows[0] as { total: string }).total)
    const atualizadaEm = async (threadId: string) => (await sql('select atualizada_em::text as em from thread_agente where id = $1', [threadId])).rows[0] as { em: string }
    const textosDaConversa = async (escola: EscolaComAssistente) => (await conversaDe(escola.professora)).mensagens.map((item) => (item.tipo === 'texto' ? item.texto : item.tipo))

    async function enviar(escola: EscolaComAssistente, texto: string, extra: Record<string, unknown> = {}): Promise<{ execucaoId: string; conversaId: string }> {
      const enviado = await aceito(escola.professora, mensagem(escola, texto, extra))
      expect(await execucaoTerminada(api, escola.professora, enviado.execucaoId)).toMatchObject({ estado: 'concluida' })
      return enviado
    }
    const tituloDe = async (threadId: string) => ((await sql('select titulo from thread_agente where id = $1', [threadId])).rows[0] as { titulo: string }).titulo
    const perguntasDe = async (threadId: string) =>
      (await sql(`select conteudo ->> 'texto' as texto from mensagem_agente where thread_id = $1 and autor = 'usuario' order by id`, [threadId])).rows.map((linha) => (linha as { texto: string }).texto)
    const gravadas = async (escola: EscolaComAssistente) =>
      Promise.all(['thread_agente', 'execucao_agente', 'mensagem_agente', 'consumo_ia'].map((tabela) => contarNaEscola(bancada, tabela, escola.escolaId)))
    const recusaDoEnvio = async (sessao: TestSessao, corpo: unknown) => {
      const resposta = await post(sessao, '/v1/assistente/mensagens', corpo)
      return { status: resposta.status, codigo: resposta.corpo.erro?.codigo }
    }
    const NAO_ENCONTRADA = { status: 404, codigo: 'NAO_ENCONTRADO' }
    const DE_OUTRO_ANO = { status: 409, codigo: 'CONVERSA_DE_ANO_ENCERRADO' }

    it('dois envios sem `conversaId` criam duas conversas, cada uma com o título tirado do seu pedido', async () => {
      const escola = await escolaNova()
      const primeiro = await enviar(escola, 'o que é o reagente limitante? explique para o 2ºB')
      const segundo = await enviar(escola, 'e o excesso de reagente')
      expect(segundo.conversaId).not.toBe(primeiro.conversaId)
      expect(await threadsDe(escola)).toBe(2)
      expect([await tituloDe(primeiro.conversaId), await tituloDe(segundo.conversaId)]).toEqual(['o que é o reagente limitante', 'e o excesso de reagente'])
      expect(await onde([primeiro.execucaoId])).toEqual(['usuario', 'agente'].map((autor) => ({ thread_id: primeiro.conversaId, autor })))
      expect(await onde([segundo.execucaoId])).toEqual(['usuario', 'agente'].map((autor) => ({ thread_id: segundo.conversaId, autor })))
    })

    it('o título não custa chamada de modelo: cada envio chama o modelo uma vez', async () => {
      const escola = await escolaNova()
      const { servico, liberar, entradas } = servicoComModelo()
      for (const texto of ['o que é o reagente limitante?', 'e o excesso de reagente?']) {
        const { execucaoId } = await pedir(escola, servico, texto)
        liberar()
        expect(await execucaoTerminada(api, escola.professora, execucaoId)).toMatchObject({ estado: 'concluida' })
      }
      await fila.ociosa()
      expect(entradas.map((entrada) => entrada.mensagem)).toEqual(['o que é o reagente limitante?', 'e o excesso de reagente?'])
      expect(await contarNaEscola(bancada, 'execucao_agente', escola.escolaId, "tarefa = 'propor_ferramenta'")).toBe(2)
    })

    it('o pedido "..." é aceito, e a conversa leva o título padrão', async () => {
      const escola = await escolaNova()
      const { conversaId } = await enviar(escola, '...')
      expect(await tituloDe(conversaId)).toBe('Conversa com o Assistente')
    })

    it('com o `conversaId` da conversa mais antiga, o envio grava só nela, responde o id dela e nenhuma thread nasce', async () => {
      const { escola, a: conversaA, b: conversaB } = await quatroConversas()
      const { execucaoId, conversaId } = await enviar(escola, 'o que é o reagente limitante?', { conversaId: conversaA.toUpperCase() })
      expect(conversaId).toBe(conversaA)
      expect(await onde([execucaoId])).toEqual(['usuario', 'agente'].map((autor) => ({ thread_id: conversaA, autor })))
      expect(await threadsDe(escola)).toBe(4)
      expect(await perguntasDe(conversaB)).toEqual(['pergunta da conversa B'])
      // Continuada, ela passa a ser a mais recente: é a primeira da lista.
      expect((await conversaDe(escola.professora)).conversaId).toBe(conversaA)
    })

    it('a lista começa pela conversa B, e a leitura dela traz só as mensagens dela, nenhuma da A, da E ou da apagada', async () => {
      const { escola, b: conversaB } = await quatroConversas()
      expect(await textosDaConversa(escola)).toEqual(['pergunta da conversa B'])
      expect((await conversaDe(escola.professora)).conversaId).toBe(conversaB)
      // Sem conversa nenhuma, não há id.
      expect(await conversaDe(escola.colega)).toEqual({ mensagens: [] })
    })

    it('a leitura pelo id de uma conversa apagada é vazia', async () => {
      const { escola, c: apagada, b: conversaB } = await quatroConversas()
      const ler = (conversaId: string) => comoPessoa(escola, escola.professora, 'professor', () => new ConversaRepository(bancada.banco).anteriores(conversaId, undefined, 100))
      expect(await ler(apagada)).toEqual([])
      expect(await ler(conversaB)).toHaveLength(1)
      // A thread de outro agente da própria professora não é conversa do Assistente.
      const deOutroAgente = await conversaGravada(escola, { criadaHa: '3 days', atualizadaHa: '2 days', agente: 'analista_de_desempenho_escolar', pergunta: 'mensagem de outro agente' })
      expect(await ler(deOutroAgente)).toEqual([])
    })

    it('o id que não é conversa do Assistente dela, inexistente ou de outro agente, é NAO_ENCONTRADO, e nunca 409 pelas conversas de um ano encerrado', async () => {
      const escola = await escolaNova()
      const anterior = await montarAnoAnterior(bancada, escola)
      const deAntes = { criadaHa: '300 days', atualizadaHa: '300 days', anoLetivoId: anterior.anoLetivoId, turmaId: anterior.turmaId }
      await conversaGravada(escola, { ...deAntes, pergunta: 'a pergunta de 2025' })
      const deOutroAgente = await conversaGravada(escola, { ...deAntes, agente: 'analista_de_desempenho_escolar' })
      const antes = await gravadas(escola)
      for (const conversaId of [randomUUID(), deOutroAgente]) {
        expect(await recusaDoEnvio(escola.professora, mensagem(escola, 'bom dia', { conversaId })), conversaId).toEqual(NAO_ENCONTRADA)
      }
      expect(await gravadas(escola)).toEqual(antes)
    })

    it('a gravação segura a conversa até o fim: o apagar que chega no meio espera o envio terminar', async () => {
      const escola = await escolaNova()
      const conversaId = await conversaGravada(escola, { criadaHa: '2 days', atualizadaHa: '1 day', pergunta: 'a primeira pergunta' })
      // O envio para depois de gravar a pergunta e antes de tocar na conversa: a linha dela só está presa pela releitura.
      const parada = new WriteBlockTrigger(bancada.pool, { tabela: 'mensagem_agente', evento: 'insert', quando: `new.escola_id = '${escola.escolaId}' and new.autor = 'usuario'` })
      await parada.armar()
      // Conexões próprias para quem apaga: o pool da bancada tem duas, e o gatilho já segura uma.
      const outra = new SessaoFixtures()
      try {
        const envio = post(escola.professora, '/v1/assistente/mensagens', mensagem(escola, 'o que é o reagente limitante?', { conversaId }))
        await parada.esperarParadas()
        const apagar = outra.pool.query('update thread_agente set apagada_em = now() where id = $1', [conversaId])
        // Corre contra o próprio apagar: sem a linha presa, ele passa, e quem cai é a asserção, e não o prazo da espera.
        const desfecho = await Promise.race([esperarNaTrava(bancada.pool, '%set apagada_em%').then(() => 'o apagar esperou'), apagar.then(() => 'o apagar passou')])
        expect(desfecho).toBe('o apagar esperou')
        await parada.soltar()
        expect((await envio).status).toBe(202)
        await apagar
      } finally {
        await parada.desarmar()
        await outra.fechar()
      }
      expect(await perguntasDe(conversaId)).toEqual(['a primeira pergunta', 'o que é o reagente limitante?'])
      await fila.ociosa()
    })

    it('os turnos que vão ao modelo são só os da conversa indicada, mesmo com outra virando a mais recente entre o 202 e o `preparar`', async () => {
      const { escola, a: conversaA, b: conversaB } = await quatroConversas()
      const { servico, liberar, entradas } = servicoComModelo()
      for (const texto of ['o que é o reagente limitante?', 'e o excesso de reagente?']) {
        const { execucaoId } = await pedir(escola, servico, texto, conversaB)
        await sql(`update thread_agente set atualizada_em = now() + interval '1 hour' where id = $1`, [conversaA])
        liberar()
        expect(await execucaoTerminada(api, escola.professora, execucaoId)).toMatchObject({ estado: 'concluida' })
      }
      expect(entradas.map((entrada) => entrada.turnosAnteriores.map((turno) => turno.texto))).toEqual([
        ['pergunta da conversa B'],
        ['pergunta da conversa B', 'o que é o reagente limitante?', 'resposta de teste'],
      ])
    })

    it('o texto colado numa conversa não faz a outra recusar o mesmo pedido (D55 por conversa)', async () => {
      const escola = await escolaNova()
      const colado = 'Na minha opinião a tecnologia aproxima as pessoas, porque hoje todo mundo conversa pelo celular o dia inteiro, e quem mora longe consegue ver a família, estudar junto e resolver o que antes levava semanas para resolver por carta.'
      const { conversaId: comColado } = await enviar(escola, colado)
      const { conversaId: semColado } = await enviar(escola, 'o que é o reagente limitante?')
      const respostaDe = async (conversaId: string) => {
        const { execucaoId } = await enviar(escola, 'e aí, ficou bom?', { conversaId })
        return (await execucaoTerminada(api, escola.professora, execucaoId)).resultado?.mensagem?.['texto']
      }
      expect(await respostaDe(comColado)).toBe(RECUSA_DE_CORRECAO_DE_TEXTO_DE_ALUNO)
      expect(await respostaDe(semColado)).not.toBe(RECUSA_DE_CORRECAO_DE_TEXTO_DE_ALUNO)
    })

    it('o reenvio da chave, com ou sem `conversaId`, devolve a conversa da pergunta, e nenhuma nasce', async () => {
      const { escola, a: conversaA, b: conversaB } = await quatroConversas()
      // Aberta pelo pedido sem `conversaId`, reenviado sem e com o id de outra conversa dela.
      const aberta = mensagem(escola, 'o que é o reagente limitante?')
      const primeira = await aceito(escola.professora, aberta)
      expect(await aceito(escola.professora, aberta)).toEqual(primeira)
      expect(await aceito(escola.professora, { ...aberta, conversaId: conversaB })).toEqual(primeira)
      // Continuada com `conversaId`, reenviado sem ele: a conversa é a da pergunta, e não uma nova.
      const continuada = mensagem(escola, 'e o excesso de reagente?', { conversaId: conversaA })
      const segunda = await aceito(escola.professora, continuada)
      const { conversaId: _indicada, ...semConversa } = continuada as typeof continuada & { conversaId: string }
      expect(await aceito(escola.professora, semConversa)).toEqual(segunda)
      expect(segunda.conversaId).toBe(conversaA)
      expect(await threadsDe(escola)).toBe(5)
      expect(await perguntasDe(conversaB)).toEqual(['pergunta da conversa B'])
      await fila.ociosa()
    })

    it('o reenvio da chave cuja conversa foi apagada é NAO_ENCONTRADO, sem gravar nada', async () => {
      const escola = await escolaNova()
      const corpo = mensagem(escola, 'o que é o reagente limitante?')
      const { conversaId, execucaoId } = await aceito(escola.professora, corpo)
      await execucaoTerminada(api, escola.professora, execucaoId)
      await sql('update thread_agente set apagada_em = now() where id = $1', [conversaId])
      const antes = await gravadas(escola)
      expect(await recusaDoEnvio(escola.professora, corpo)).toEqual(NAO_ENCONTRADA)
      expect(await gravadas(escola)).toEqual(antes)
    })

    it('a conversa apagada entre a primeira conferência e a gravação não recebe a pergunta, e nenhuma execução nasce', async () => {
      const escola = await escolaNova()
      const conversaId = await conversaGravada(escola, { criadaHa: '2 days', atualizadaHa: '1 day', pergunta: 'a primeira pergunta' })
      // A busca do material roda entre as duas conferências: é nela que a conversa é apagada.
      const apagandoNoMeio = { existeMaterialDaSerie: async () => (await sql('update thread_agente set apagada_em = now() where id = $1', [conversaId]), true) } as unknown as TrechoSearch
      const servico = new AssistenteService(bancada.banco, fila.agendador(), api.app.get(IaRequestRateLimit), apagandoNoMeio, medidor.medidor)
      const antes = await gravadas(escola)
      await expect(pedir(escola, servico, 'o que é o reagente limitante?', conversaId)).rejects.toMatchObject({ codigo: 'NAO_ENCONTRADO' })
      expect(await gravadas(escola)).toEqual(antes)
    })

    it('a conversa de um ano encerrado é CONVERSA_DE_ANO_ENCERRADO, sem execução nem mensagem', async () => {
      const escola = await escolaNova()
      const anterior = await montarAnoAnterior(bancada, escola)
      const de2025 = await conversaGravada(escola, { criadaHa: '300 days', atualizadaHa: '300 days', anoLetivoId: anterior.anoLetivoId, turmaId: anterior.turmaId, pergunta: 'a pergunta de 2025' })
      const antes = await gravadas(escola)
      expect(await recusaDoEnvio(escola.professora, mensagem(escola, 'bom dia', { conversaId: de2025 }))).toEqual(DE_OUTRO_ANO)
      expect(await gravadas(escola)).toEqual(antes)
    })

    it('escola sem ano em curso: com o `conversaId` da própria conversa, CONVERSA_DE_ANO_ENCERRADO; sem ele, NAO_ENCONTRADO', async () => {
      const escola = await escolaNova()
      const conversaId = await conversaGravada(escola, { criadaHa: '2 days', atualizadaHa: '1 day', pergunta: 'a pergunta do ano que fechou' })
      await sql(`update ano_letivo set situacao = 'encerrado' where escola_id = $1 and situacao = 'em_curso'`, [escola.escolaId])
      const antes = await gravadas(escola)
      expect(await recusaDoEnvio(escola.professora, mensagem(escola, 'bom dia', { conversaId }))).toEqual(DE_OUTRO_ANO)
      expect(await recusaDoEnvio(escola.professora, mensagem(escola, 'bom dia'))).toEqual(NAO_ENCONTRADA)
      expect(await gravadas(escola)).toEqual(antes)
    })

    it.each([
      ['do ano em curso', false],
      ['de um ano encerrado', true],
    ])('a conversa %s de outra pessoa é NAO_ENCONTRADO para a colega, a coordenação e a escola B, sem execução', async (_rotulo, encerrada) => {
      const escola = await escolaNova()
      const outraEscola = await escolaNova()
      const anterior = await montarAnoAnterior(bancada, escola)
      const conversaId = await conversaGravada(escola, { criadaHa: '2 days', atualizadaHa: '1 day', pergunta: 'a pergunta dela', ...(encerrada ? { anoLetivoId: anterior.anoLetivoId, turmaId: anterior.turmaId } : {}) })
      const antes = [await gravadas(escola), await gravadas(outraEscola)]
      expect(await recusaDoEnvio(escola.colega, mensagem(escola, 'bom dia', { turmaId: escola.outraTurma, conversaId }))).toEqual(NAO_ENCONTRADA)
      expect(await recusaDoEnvio(escola.coordenacao, mensagem(escola, 'bom dia', { conversaId }))).toEqual(NAO_ENCONTRADA)
      expect(await recusaDoEnvio(outraEscola.professora, mensagem(outraEscola, 'bom dia', { conversaId }))).toEqual(NAO_ENCONTRADA)
      // O último par é o contexto cruzado, a escola B com o usuário da dona: só a cláusula de escola separa.
      for (const [daEscola, sessao, papel] of [[escola, escola.colega, 'professor'], [escola, escola.coordenacao, 'coordenador'], [outraEscola, outraEscola.professora, 'professor'], [outraEscola, escola.professora, 'professor']] as const) {
        expect(await comoPessoa(daEscola, sessao, papel, () => new ConversaRepository(bancada.banco).propria(conversaId))).toBeUndefined()
        expect(await comoPessoa(daEscola, sessao, papel, () => new ConversaRepository(bancada.banco).anteriores(conversaId, undefined, 100))).toEqual([])
      }
      expect([await gravadas(escola), await gravadas(outraEscola)]).toEqual(antes)
    })

    it('com a conversa suspensa, o envio que indica a conversa também é recusado, e nada é gravado', async () => {
      const escola = await escolaNova()
      const conversaId = await conversaGravada(escola, { criadaHa: '2 days', atualizadaHa: '1 day', pergunta: 'a pergunta de antes' })
      await suspender(escola, 'conversa_e_ferramentas')
      const antes = await gravadas(escola)
      expect(await recusaDoEnvio(escola.professora, mensagem(escola, 'bom dia', { conversaId }))).toEqual({ status: 409, codigo: 'FUNCAO_SUSPENSA' })
      expect(await gravadas(escola)).toEqual(antes)
    })

    it('conta a conversa retomada em outro dia de São Paulo, só com a escola no rótulo; a nova e a do mesmo dia não contam', async () => {
      const escola = await escolaNova()
      const conversaId = await conversaGravada(escola, { criadaHa: '9 days', atualizadaHa: '9 days', pergunta: 'a pergunta de antes' })
      const pontos = async () => (await medidor.pontos(METRICS.assistenteConversaReaberta)).filter(({ atributos }) => atributos['escola_id'] === escola.escolaId)
      const contadas = async () => (await pontos()).reduce((total, ponto) => total + Number(ponto.valor), 0)
      /** Põe a última mensagem na hora de parede de São Paulo, `dias` antes de hoje lá. */
      const ultimaEm = (dias: number, hora: string) =>
        sql(`update thread_agente set atualizada_em = (((now() at time zone 'America/Sao_Paulo')::date - $2::int) + $3::time) at time zone 'America/Sao_Paulo' where id = $1`, [conversaId, dias, hora])
      // Uma das duas fronteiras dá outra resposta se o dia for o de UTC, a qualquer hora em que o teste rode.
      await ultimaEm(1, '23:30')
      await enviar(escola, 'o que é o reagente limitante?', { conversaId })
      expect(await contadas()).toBe(1)
      await ultimaEm(0, '00:30')
      await enviar(escola, 'e o excesso de reagente?', { conversaId })
      expect(await contadas()).toBe(1)
      // A conversa nova, e a mensagem seguinte no mesmo dia, não contam.
      const { conversaId: nova } = await enviar(escola, 'o que é mol?')
      await enviar(escola, 'e a massa molar?', { conversaId: nova })
      expect(await contadas()).toBe(1)
      expect((await pontos()).map((ponto) => Object.keys(ponto.atributos))).toEqual([['escola_id']])
    })

    it('o envio desfeito não conta a conversa retomada, e o reenvio da chave também não', async () => {
      const escola = await escolaNova()
      const conversaId = await conversaGravada(escola, { criadaHa: '9 days', atualizadaHa: '9 days', pergunta: 'a pergunta de antes' })
      const contadas = async () => (await medidor.pontos(METRICS.assistenteConversaReaberta)).filter(({ atributos }) => atributos['escola_id'] === escola.escolaId).reduce((total, ponto) => total + Number(ponto.valor), 0)
      // A gravação da pergunta falha depois de a conversa ser lida: a transação do envio inteira volta atrás.
      const nome = `falha_${randomUUID().replaceAll('-', '')}`
      await sql(`create function ${nome}() returns trigger language plpgsql as $$ begin raise exception 'falha injetada na pergunta'; end $$`)
      try {
        await sql(`create trigger ${nome} before insert on mensagem_agente for each row when (new.escola_id = '${escola.escolaId}') execute function ${nome}()`)
        expect((await post(escola.professora, '/v1/assistente/mensagens', mensagem(escola, 'bom dia', { conversaId }))).status).toBe(500)
      } finally {
        await sql(`drop function ${nome}() cascade`)
      }
      expect(await contadas()).toBe(0)

      const corpo = mensagem(escola, 'o que é o reagente limitante?', { conversaId })
      const { execucaoId } = await aceito(escola.professora, corpo)
      await execucaoTerminada(api, escola.professora, execucaoId)
      expect(await contadas()).toBe(1)
      await sql(`update thread_agente set atualizada_em = now() - interval '9 days' where id = $1`, [conversaId])
      expect((await aceito(escola.professora, corpo)).execucaoId).toBe(execucaoId)
      expect(await contadas()).toBe(1)
    })

    it('a professora de duas disciplinas continua a mesma conversa com a outra, e a pergunta grava a disciplina nova', async () => {
      const escola = await escolaNova()
      await vincularProfessor(bancada, escola, escola.professora.usuarioId, escola.turma, escola.fisica)
      await enviarMaterialDeDemonstracao(api, escola, escola.fisica, 'Material sintético de Física', variacaoDoPdf())
      const primeiro = await enviar(escola, 'o que é o reagente limitante?')
      const segundo = await enviar(escola, 'e a queda livre?', { conversaId: primeiro.conversaId, disciplinaId: escola.fisica })
      expect(segundo.conversaId).toBe(primeiro.conversaId)
      const { rows } = await sql(`select disciplina_id from mensagem_agente where thread_id = $1 and autor = 'usuario' order by id`, [primeiro.conversaId])
      expect(rows).toEqual([{ disciplina_id: escola.quimica }, { disciplina_id: escola.fisica }])
    })

    it('a `atualizada_em` não volta: a mensagem gravada depois de uma data mais nova a deixa como está', async () => {
      const { escola, b: conversaB } = await quatroConversas()
      await sql(`update thread_agente set atualizada_em = now() + interval '1 day' where id = $1`, [conversaB])
      const antes = await atualizadaEm(conversaB)
      await enviar(escola, 'o que é o reagente limitante?', { conversaId: conversaB })
      expect(await atualizadaEm(conversaB)).toEqual(antes)
    })

    it('a `atualizada_em` da conversa sobe com a mensagem da professora e de novo com a resposta, e a das outras fica', async () => {
      const { escola, a: conversaA, b: conversaB } = await quatroConversas()
      const antesDaB = await atualizadaEm(conversaB)
      const antesDaA = await atualizadaEm(conversaA)
      const dataDa = async (execucaoId: string, autor: string) => (await sql('select criada_em::text as em from mensagem_agente where execucao_id = $1 and autor = $2', [execucaoId, autor])).rows[0] as { em: string }
      const { servico, liberar } = servicoComModelo()

      const { execucaoId } = await pedir(escola, servico, 'o que é o reagente limitante?', conversaB)
      // Antes da execução rodar, a data é a da mensagem da professora, gravada na mesma transação.
      expect(await atualizadaEm(conversaB)).toEqual(await dataDa(execucaoId, 'usuario'))
      expect(await atualizadaEm(conversaB)).not.toEqual(antesDaB)

      await sql(`update thread_agente set atualizada_em = now() - interval '3 days' where id = $1`, [conversaB])
      liberar()
      expect(await execucaoTerminada(api, escola.professora, execucaoId)).toMatchObject({ estado: 'concluida' })
      expect(await atualizadaEm(conversaB)).toEqual(await dataDa(execucaoId, 'agente'))
      expect(await atualizadaEm(conversaA)).toEqual(antesDaA)
    })

    it('só há conversa apagada: o envio cria uma thread, e a apagada não recebe nada', async () => {
      const escola = await escolaNova()
      const apagada = await conversaGravada(escola, { criadaHa: '2 days', atualizadaHa: '1 hour', apagada: true, pergunta: 'pergunta da conversa apagada' })
      const antes = await atualizadaEm(apagada)
      const { execucaoId } = await enviar(escola, 'o que é o reagente limitante?')
      expect(await threadsDe(escola)).toBe(2)
      expect((await onde([execucaoId])).map((linha) => linha.thread_id)).not.toContain(apagada)
      expect(await atualizadaEm(apagada)).toEqual(antes)
      expect((await textosDaConversa(escola))[0]).toBe('o que é o reagente limitante?')
    })

    it('a conversa mais nova da colega, e a de outro agente, não entram na lista dela', async () => {
      const escola = await escolaNova()
      const propria = await conversaGravada(escola, { criadaHa: '3 days', atualizadaHa: '2 days', pergunta: 'a minha pergunta' })
      await conversaGravada(escola, { criadaHa: '1 hour', atualizadaHa: '1 minute', usuarioId: escola.colega.usuarioId, pergunta: 'a pergunta da colega' })
      await conversaGravada(escola, { criadaHa: '1 hour', atualizadaHa: '1 second', agente: 'analista_de_desempenho_escolar' })
      expect(await textosDaConversa(escola)).toEqual(['a minha pergunta'])
      expect((await conversaDe(escola.professora)).conversaId).toBe(propria)
    })

    it('duas conversas atualizadas no mesmo instante: vale a de id maior', async () => {
      const escola = await escolaNova()
      const [menor, maior] = [randomUUID(), randomUUID()].sort() as [string, string]
      await conversaGravada(escola, { id: menor, criadaHa: '3 days', atualizadaHa: '1 day', pergunta: 'a de id menor' })
      await conversaGravada(escola, { id: maior, criadaHa: '3 days', atualizadaHa: '1 day', pergunta: 'a de id maior' })
      // `now()` é de cada transação: o instante igual é gravado num `update` só.
      await sql(`update thread_agente set atualizada_em = now() - interval '1 day' where id = any($1)`, [[menor, maior]])
      expect(await textosDaConversa(escola)).toEqual(['a de id maior'])
    })

    it('a data só sobe em conversa do Assistente, não apagada, de quem grava: a da colega, a apagada e a de outro agente ficam', async () => {
      const escola = await escolaNova()
      const gravar = async (threadId: string) => {
        const execucaoId = await execucaoGravada(escola, escola.professora.usuarioId, escola.anoLetivoId)
        await comoPessoa(escola, escola.professora, 'professor', () => new ConversaRepository(bancada.banco).saveDoUsuario(threadId, execucaoId, { texto: 'mensagem de teste', turmaId: escola.turma, disciplinaId: escola.quimica }))
      }
      const casos = {
        daColega: await conversaGravada(escola, { criadaHa: '3 days', atualizadaHa: '2 days', usuarioId: escola.colega.usuarioId }),
        apagada: await conversaGravada(escola, { criadaHa: '3 days', atualizadaHa: '2 days', apagada: true }),
        deOutroAgente: await conversaGravada(escola, { criadaHa: '3 days', atualizadaHa: '2 days', agente: 'analista_de_desempenho_escolar' }),
      }
      for (const [rotulo, threadId] of Object.entries(casos)) {
        const antes = await atualizadaEm(threadId)
        // A da colega e a de outro agente recusam a gravação; a apagada da própria não recebe a data.
        if (rotulo === 'apagada') await gravar(threadId)
        else await expect(gravar(threadId), rotulo).rejects.toMatchObject({ codigo: 'NAO_ENCONTRADO' })
        expect(await atualizadaEm(threadId), rotulo).toEqual(antes)
        expect(await perguntasDe(threadId), rotulo).toEqual(rotulo === 'apagada' ? ['mensagem de teste'] : [])
      }
      // A resposta do Assistente passa pela mesma conferência.
      const execucaoId = await execucaoGravada(escola, escola.professora.usuarioId, escola.anoLetivoId)
      await expect(
        comoPessoa(escola, escola.professora, 'professor', () => new ConversaRepository(bancada.banco).saveDoAgente(casos.daColega, execucaoId, { tipo: 'texto', texto: 'resposta de teste', citacoes: [] })),
      ).rejects.toMatchObject({ codigo: 'NAO_ENCONTRADO' })
      expect(await contarNaEscola(bancada, 'mensagem_agente', escola.escolaId, `thread_id = '${casos.daColega}'`)).toBe(0)
    })
    describe('renomear e apagar (F7, 3.0)', () => {
      const renomear = async (sessao: TestSessao, conversaId: string, corpo: unknown) => chamar(api.url, 'PATCH', `/v1/assistente/conversas/${conversaId}`, await sessao.tokenNovo(), corpo)
      const apagar = async (sessao: TestSessao, conversaId: string) => chamar(api.url, 'DELETE', `/v1/assistente/conversas/${conversaId}`, await sessao.tokenNovo())
      const codigoDe = (resposta: RespostaHttp) => ({ status: resposta.status, codigo: resposta.corpo?.erro?.codigo })
      const linhaDa = async (conversaId: string) =>
        (await sql('select titulo, apagada_em::text as apagada_em, atualizada_em::text as atualizada_em from thread_agente where id = $1', [conversaId])).rows[0] as { titulo: string; apagada_em: string | null; atualizada_em: string } | undefined
      const listadas = async (sessao: TestSessao) => conversasDoAssistenteResponseSchema.parse((await get(sessao, '/v1/assistente/conversas')).corpo).conversas
      const leitura = (sessao: TestSessao, conversaId: string) => get(sessao, `/v1/assistente/conversas/${conversaId}/mensagens`)
      const mensagensDoAgente = async (conversaId: string) => Number(((await sql(`select count(*) as total from mensagem_agente where thread_id = $1 and autor = 'agente'`, [conversaId])).rows[0] as { total: string }).total)
      const auditadas = (escola: EscolaComAssistente) => contarNaEscola(bancada, 'auditoria', escola.escolaId)
      const APAGOU = { status: 204, codigo: undefined }

      /** Uma escola nova com uma conversa da professora, no ano em curso, já com uma pergunta. */
      async function comConversa() {
        const escola = await escolaNova()
        const conversaId = await conversaGravada(escola, { criadaHa: '2 days', atualizadaHa: '1 day', pergunta: 'a pergunta dela' })
        return { escola, conversaId }
      }

      /** O job da execução terminou sem erro para a fila (não volta), e o processador a encerrou uma vez só. */
      async function umaTentativaSo(execucaoId: string): Promise<void> {
        const { rows } = await sql(`select estado from job_registro where tipo = 'ia.executar' and dados ->> 'execucaoId' = $1`, [execucaoId])
        expect(rows).toEqual([{ estado: 'concluido' }])
        const daExecucao = linhasDeLog.filter((linha) => linha.includes(execucaoId))
        expect(daExecucao.filter((linha) => linha.includes('ia.execucao.falhou'))).toHaveLength(1)
        expect(daExecucao.filter((linha) => linha.includes('ia.execucao.ja_tratada'))).toHaveLength(0)
      }

      /** O modelo de mentira que avisa que foi chamado e só responde com `responder()`: é o intervalo entre o `preparar` e o `concluir`. */
      function modeloSegurado() {
        let chamado: () => void = () => undefined
        let responder: () => void = () => undefined
        const noModelo = new Promise<void>((resolver) => (chamado = resolver))
        const resposta = new Promise<void>((resolver) => (responder = resolver))
        fila.comModelo(async () => {
          chamado()
          await resposta
          return { saida: { classificacao: 'pedido', tipo: 'texto', texto: 'resposta de teste', citacoes: [] }, medicao: {} }
        })
        return { noModelo, responder }
      }

      const paradaNoApagar = (conversaId: string) => new WriteBlockTrigger(bancada.pool, { tabela: 'thread_agente', evento: 'update', quando: `new.id = '${conversaId}'::uuid and new.apagada_em is not null` })
      /** Quem chega depois do apagar preso: espera na linha da conversa. Se passar direto, a espera acaba com a resposta dele, e quem cai é a asserção. */
      const esperarNaConversa = (quem: Promise<unknown>) => Promise.race([esperarNaTrava(bancada.pool, '%"thread_agente"%'), quem])

      it.each([
        ['uma letra', 'a', 'a'],
        ['80 letras com espaços nas pontas, a última fora do plano básico', `  ${'é'.repeat(79)}😀  `, `${'é'.repeat(79)}😀`],
      ])('o PATCH grava o título aparado: %s', async (_rotulo, enviado, gravado) => {
        const { escola, conversaId } = await comConversa()
        const outra = await conversaGravada(escola, { criadaHa: '3 days', atualizadaHa: '2 days' })
        const antes = await linhaDa(conversaId)
        const resposta = await renomear(escola.professora, conversaId, { titulo: enviado })
        expect(resposta.status, resposta.corpo.erro?.codigo).toBe(200)
        expect(renomearConversaResponseSchema.parse(resposta.corpo)).toMatchObject({ id: conversaId, titulo: gravado, somenteLeitura: false })
        // Renomear não é mensagem nova: a data da conversa fica.
        expect(await linhaDa(conversaId)).toEqual({ ...antes, titulo: gravado })
        expect((await linhaDa(outra))?.titulo).toBe('Conversa com o Assistente')
        expect((await listadas(escola.professora)).map((conversa) => conversa.titulo)).toEqual([gravado, 'Conversa com o Assistente'])
      })

      it.each([
        ['vazio', { titulo: '' }],
        ['só espaços', { titulo: '   ' }],
        ['81 letras', { titulo: 'a'.repeat(81) }],
        ['com o caractere nulo', { titulo: 'ab\u0000c' }],
        ['com quebra de linha no meio', { titulo: 'uma\nlinha' }],
        ['com um controle do segundo bloco', { titulo: 'ab\u0085c' }],
        ['sem título', {}],
        ['com campo a mais', { titulo: 'novo', escolaId: randomUUID() }],
      ])('o PATCH com título %s é ENTRADA_INVALIDA, e o título fica', async (_rotulo, corpo) => {
        const { escola, conversaId } = await comConversa()
        expect(codigoDe(await renomear(escola.professora, conversaId, corpo))).toEqual({ status: 400, codigo: 'ENTRADA_INVALIDA' })
        expect((await linhaDa(conversaId))?.titulo).toBe('Conversa com o Assistente')
      })

      it('a resposta do PATCH, que leva o título, sai com `no-store`', async () => {
        const { escola, conversaId } = await comConversa()
        const crua = await fetch(`${api.url}/v1/assistente/conversas/${conversaId}`, {
          method: 'PATCH',
          headers: { authorization: `Bearer ${await escola.professora.tokenNovo()}`, 'content-type': 'application/json' },
          body: JSON.stringify({ titulo: 'novo' }),
        })
        expect([crua.status, crua.headers.get('cache-control')]).toEqual([200, 'no-store'])
      })

      it('o id fora do formato é NAO_ENCONTRADO no PATCH e no DELETE', async () => {
        const { escola } = await comConversa()
        expect(codigoDe(await renomear(escola.professora, 'nao-e-uuid', { titulo: 'novo' }))).toEqual(NAO_ENCONTRADA)
        expect(codigoDe(await apagar(escola.professora, 'nao-e-uuid'))).toEqual(NAO_ENCONTRADA)
      })

      it('a conversa apagada entre a gravação do título e a leitura do PATCH responde NAO_ENCONTRADO', async () => {
        const { escola, conversaId } = await comConversa()
        const original = ConversaRepository.prototype.renomear
        const espiao = vi.spyOn(ConversaRepository.prototype, 'renomear').mockImplementation(async function (this: ConversaRepository, id: string, titulo: string) {
          const gravou = await original.call(this, id, titulo)
          await sql('update thread_agente set apagada_em = now() where id = $1', [id])
          return gravou
        })
        try {
          expect(codigoDe(await renomear(escola.professora, conversaId, { titulo: 'no meio' }))).toEqual(NAO_ENCONTRADA)
        } finally {
          espiao.mockRestore()
        }
        // A gravação aconteceu antes do apagar: é a leitura que respondeu.
        expect((await linhaDa(conversaId))?.titulo).toBe('no meio')
      })

      it('o DELETE responde 204 e tira a conversa da lista; a outra segue, e nenhuma auditoria nasce', async () => {
        const { escola, conversaId } = await comConversa()
        const outra = await conversaGravada(escola, { criadaHa: '3 days', atualizadaHa: '2 days', pergunta: 'a outra pergunta' })
        const antes = await auditadas(escola)
        expect(codigoDe(await apagar(escola.professora, conversaId))).toEqual(APAGOU)
        expect((await listadas(escola.professora)).map((conversa) => conversa.id)).toEqual([outra])
        expect((await conversaDe(escola.professora)).conversaId).toBe(outra)
        expect((await linhaDa(outra))?.apagada_em).toBeNull()
        expect(await auditadas(escola)).toBe(antes)
      })

      it('a apagada responde como inexistente na leitura, no PATCH, no DELETE de novo e no envio, com a linha ainda no banco e a data do primeiro pedido', async () => {
        const { escola, conversaId } = await comConversa()
        expect((await leitura(escola.professora, conversaId)).status).toBe(200)
        expect((await apagar(escola.professora, conversaId)).status).toBe(204)
        const apagada = await linhaDa(conversaId)
        expect(apagada?.apagada_em).not.toBeNull()
        expect(codigoDe(await leitura(escola.professora, conversaId))).toEqual(NAO_ENCONTRADA)
        expect(codigoDe(await renomear(escola.professora, conversaId, { titulo: 'de volta' }))).toEqual(NAO_ENCONTRADA)
        expect(codigoDe(await apagar(escola.professora, conversaId))).toEqual(NAO_ENCONTRADA)
        const gravado = await gravadas(escola)
        expect(await recusaDoEnvio(escola.professora, mensagem(escola, 'bom dia', { conversaId }))).toEqual(NAO_ENCONTRADA)
        expect(await gravadas(escola)).toEqual(gravado)
        expect(await linhaDa(conversaId)).toEqual(apagada)
      })

      it('o GET da execução devolve a mensagem dela, e deixa de a devolver quando a conversa é apagada', async () => {
        const escola = await escolaNova()
        const { conversaId } = await enviar(escola, 'o que é o reagente limitante?')
        const { execucaoId } = await enviar(escola, 'e o excesso de reagente?', { conversaId })
        const daExecucao = async (autor: string) => ((await sql('select id from mensagem_agente where execucao_id = $1 and autor = $2', [execucaoId, autor])).rows[0] as { id: string }).id
        // Com duas respostas na conversa, a da execução pedida é a dela.
        expect((await get(escola.professora, `/v1/execucoes/${execucaoId}`)).corpo.resultado).toMatchObject({ mensagem: { id: await daExecucao('agente') } })
        // A referência que apontasse para a pergunta não sai como resposta do Assistente.
        const { rows } = await sql('select resultado from execucao_agente where id = $1', [execucaoId])
        await sql('update execucao_agente set resultado = $2 where id = $1', [execucaoId, JSON.stringify({ tipo: 'mensagem', mensagemId: await daExecucao('usuario') })])
        expect(codigoDe(await get(escola.professora, `/v1/execucoes/${execucaoId}`))).toEqual(NAO_ENCONTRADA)
        await sql('update execucao_agente set resultado = $2 where id = $1', [execucaoId, JSON.stringify((rows[0] as { resultado: unknown }).resultado)])
        expect((await get(escola.professora, `/v1/execucoes/${execucaoId}`)).status).toBe(200)
        expect((await apagar(escola.professora, conversaId)).status).toBe(204)
        const depois = await get(escola.professora, `/v1/execucoes/${execucaoId}`)
        expect(codigoDe(depois)).toEqual(NAO_ENCONTRADA)
        expect(depois.corpo.resultado).toBeUndefined()
      })

      it('o artefato criado antes de apagar a conversa segue em Criados', async () => {
        const { escola, conversaId } = await comConversa()
        const artefatoId = await criarAtividade(bancada, escola)
        expect((await apagar(escola.professora, conversaId)).status).toBe(204)
        const criados = await get(escola.professora, '/v1/artefatos')
        expect(listaDeArtefatosResponseSchema.parse(criados.corpo).itens.map((artefato) => artefato.id)).toEqual([artefatoId])
      })

      it('a conversa de um ano encerrado se renomeia e se apaga', async () => {
        const escola = await escolaNova()
        const anterior = await montarAnoAnterior(bancada, escola)
        const de2025 = await conversaGravada(escola, { criadaHa: '300 days', atualizadaHa: '300 days', anoLetivoId: anterior.anoLetivoId, turmaId: anterior.turmaId, pergunta: 'a pergunta de 2025' })
        const renomeada = await renomear(escola.professora, de2025, { titulo: 'de 2025' })
        expect(renomeada.status, renomeada.corpo.erro?.codigo).toBe(200)
        expect(renomearConversaResponseSchema.parse(renomeada.corpo)).toMatchObject({ titulo: 'de 2025', anoLetivo: { id: anterior.anoLetivoId, ano: 2025 }, somenteLeitura: true })
        expect(codigoDe(await apagar(escola.professora, de2025))).toEqual(APAGOU)
        expect((await linhaDa(de2025))?.apagada_em).not.toBeNull()
      })

      it('sem ano em curso na escola, o PATCH e o DELETE valem', async () => {
        const { escola, conversaId } = await comConversa()
        await sql(`update ano_letivo set situacao = 'encerrado' where escola_id = $1 and situacao = 'em_curso'`, [escola.escolaId])
        const renomeada = await renomear(escola.professora, conversaId, { titulo: 'sem ano' })
        expect(renomeada.status, renomeada.corpo.erro?.codigo).toBe(200)
        expect(renomearConversaResponseSchema.parse(renomeada.corpo)).toMatchObject({ titulo: 'sem ano', somenteLeitura: true })
        expect(codigoDe(await apagar(escola.professora, conversaId))).toEqual(APAGOU)
      })

      it('com a função suspensa, o PATCH e o DELETE seguem', async () => {
        const { escola, conversaId } = await comConversa()
        await suspender(escola, 'conversa_e_ferramentas')
        expect((await renomear(escola.professora, conversaId, { titulo: 'na pausa' })).status).toBe(200)
        expect(codigoDe(await apagar(escola.professora, conversaId))).toEqual(APAGOU)
      })

      it.each([
        ['do ano em curso', false],
        ['de um ano encerrado', true],
      ])('o PATCH e o DELETE da conversa %s de outra pessoa são NAO_ENCONTRADO para a colega, a coordenação, o aluno e a escola B, e nada muda', async (_rotulo, encerrada) => {
        const escola = await escolaNova()
        const outraEscola = await escolaNova()
        const anterior = await montarAnoAnterior(bancada, escola)
        const conversaId = await conversaGravada(escola, { criadaHa: '2 days', atualizadaHa: '1 day', pergunta: 'a pergunta dela', ...(encerrada ? { anoLetivoId: anterior.anoLetivoId, turmaId: anterior.turmaId } : {}) })
        const antes = await linhaDa(conversaId)
        for (const sessao of [escola.colega, escola.coordenacao, escola.aluno, outraEscola.professora]) {
          expect(codigoDe(await renomear(sessao, conversaId, { titulo: 'de outra pessoa' }))).toEqual(NAO_ENCONTRADA)
          expect(codigoDe(await apagar(sessao, conversaId))).toEqual(NAO_ENCONTRADA)
        }
        // O contexto cruzado, a escola B com o usuário da dona: só a cláusula de escola separa.
        for (const [daEscola, sessao] of [[escola, escola.colega], [outraEscola, escola.professora]] as const) {
          expect(await comoPessoa(daEscola, sessao, 'professor', () => new ConversaRepository(bancada.banco).renomear(conversaId, 'de outra pessoa'))).toBe(false)
          expect(await comoPessoa(daEscola, sessao, 'professor', () => new ConversaRepository(bancada.banco).delete(conversaId))).toBe(false)
        }
        expect(await linhaDa(conversaId)).toEqual(antes)
      })

      it('o log do PATCH e do DELETE leva os ids e nunca o título, nem no 400', async () => {
        const { escola, conversaId } = await comConversa()
        const marca = `SENTINELA-${randomUUID()}`
        const inicio = linhasDeLog.length
        expect((await renomear(escola.professora, conversaId, { titulo: marca })).status).toBe(200)
        const recusado = await renomear(escola.professora, conversaId, { titulo: `${marca} ${'a'.repeat(80)}` })
        expect(recusado.status).toBe(400)
        expect((await apagar(escola.professora, conversaId)).status).toBe(204)
        const doPedido = linhasDeLog.slice(inicio)
        // O 400 deixa a linha dele, com os ids: é a prova de que o log deste pedido está no que se confere.
        expect(doPedido.some((linha) => linha.includes((recusado.corpo.erro as { requisicaoId?: string } | undefined)?.requisicaoId ?? 'sem id') && linha.includes(escola.professora.usuarioId))).toBe(true)
        for (const linha of doPedido) expect(linha).not.toContain(marca)
      })

      it('a conversa apagada entre o 202 e o `preparar` falha com NAO_ENCONTRADO numa tentativa só, sem busca e sem modelo', async () => {
        const { escola, conversaId } = await comConversa()
        const { servico, liberar, entradas } = servicoComModelo()
        const busca = vi.spyOn(fila.trechos, 'find')
        try {
          const { execucaoId } = await pedir(escola, servico, 'o que é o reagente limitante?', conversaId)
          expect((await apagar(escola.professora, conversaId)).status).toBe(204)
          liberar()
          expect(await execucaoTerminada(api, escola.professora, execucaoId)).toMatchObject({ estado: 'falhou', erro: 'NAO_ENCONTRADO', resultado: null })
          expect(entradas).toEqual([])
          expect(busca).not.toHaveBeenCalled()
          expect(await mensagensDoAgente(conversaId)).toBe(0)
          await umaTentativaSo(execucaoId)
        } finally {
          busca.mockRestore()
        }
      })

      const expurgar = async (conversaId: string) => {
        await sql('delete from mensagem_agente where thread_id = $1', [conversaId])
        await sql('delete from thread_agente where id = $1', [conversaId])
      }

      it('a conversa já expurgada antes do `preparar` falha com NAO_ENCONTRADO, sem modelo, numa tentativa só', async () => {
        const { escola, conversaId } = await comConversa()
        const { servico, liberar, entradas } = servicoComModelo()
        const { execucaoId } = await pedir(escola, servico, 'o que é o reagente limitante?', conversaId)
        await expurgar(conversaId)
        liberar()
        expect(await execucaoTerminada(api, escola.professora, execucaoId)).toMatchObject({ estado: 'falhou', erro: 'NAO_ENCONTRADO', resultado: null })
        expect(entradas).toEqual([])
        await umaTentativaSo(execucaoId)
      })

      it('a conversa expurgada enquanto o modelo responde falha com NAO_ENCONTRADO numa tentativa só, sem mensagem', async () => {
        const { escola, conversaId } = await comConversa()
        const { noModelo, responder } = modeloSegurado()
        const { execucaoId } = await aceito(escola.professora, mensagem(escola, 'o que é o reagente limitante?', { conversaId }))
        await noModelo
        await expurgar(conversaId)
        responder()
        expect(await execucaoTerminada(api, escola.professora, execucaoId)).toMatchObject({ estado: 'falhou', erro: 'NAO_ENCONTRADO', resultado: null })
        expect(await mensagensDoAgente(conversaId)).toBe(0)
        await umaTentativaSo(execucaoId)
      })

      it('apagar × enviar: o envio que chega com o apagar preso espera e é NAO_ENCONTRADO, sem execução', async () => {
        const { escola, conversaId } = await comConversa()
        const antes = await gravadas(escola)
        const parada = paradaNoApagar(conversaId)
        await parada.armar()
        let envio: Promise<RespostaHttp>
        try {
          const apagado = apagar(escola.professora, conversaId)
          await parada.esperarParadas()
          envio = post(escola.professora, '/v1/assistente/mensagens', mensagem(escola, 'o que é o reagente limitante?', { conversaId }))
          await esperarNaConversa(envio)
          await parada.soltar()
          expect((await apagado).status).toBe(204)
          expect(codigoDe(await envio)).toEqual(NAO_ENCONTRADA)
        } finally {
          await parada.desarmar()
        }
        expect(await gravadas(escola)).toEqual(antes)
      })

      it('apagar × concluir: a resposta que chega com o apagar preso não é gravada, e a execução falha numa tentativa só', async () => {
        const { escola, conversaId } = await comConversa()
        const { noModelo, responder } = modeloSegurado()
        const { execucaoId } = await aceito(escola.professora, mensagem(escola, 'o que é o reagente limitante?', { conversaId }))
        await noModelo
        const parada = paradaNoApagar(conversaId)
        await parada.armar()
        try {
          const apagado = apagar(escola.professora, conversaId)
          await parada.esperarParadas()
          const terminou = fila.ociosa()
          responder()
          await esperarNaConversa(terminou)
          await parada.soltar()
          expect((await apagado).status).toBe(204)
          await terminou
        } finally {
          await parada.desarmar()
        }
        // O gravado antes da leitura da execução: a de conversa apagada que concluiu responderia 404, e o caso cairia nela.
        expect(await mensagensDoAgente(conversaId)).toBe(0)
        expect(await execucaoTerminada(api, escola.professora, execucaoId)).toMatchObject({ estado: 'falhou', erro: 'NAO_ENCONTRADO', resultado: null })
        await umaTentativaSo(execucaoId)
      })

      it('concluir × concluir: duas respostas da mesma conversa que concluem juntas ficam as duas gravadas', async () => {
        const { escola, conversaId } = await comConversa()
        const { servico, liberar } = servicoComModelo()
        const primeira = await pedir(escola, servico, 'o que é o reagente limitante?', conversaId)
        const segunda = await pedir(escola, servico, 'e o excesso de reagente?', conversaId)
        const parada = new WriteBlockTrigger(bancada.pool, { tabela: 'mensagem_agente', evento: 'insert', quando: `new.escola_id = '${escola.escolaId}'::uuid and new.autor = 'agente'` })
        await parada.armar()
        try {
          liberar()
          await parada.esperarParadas(1)
          // A segunda fica na trava da conversa; sem a trava que serializa, ela chegaria ao mesmo gatilho.
          await Promise.race([esperarNaTrava(bancada.pool, '%"thread_agente"%'), parada.esperarParadas(2)])
          await parada.soltar()
          await fila.ociosa()
        } finally {
          await parada.desarmar()
        }
        for (const { execucaoId } of [primeira, segunda]) expect(await execucaoTerminada(api, escola.professora, execucaoId)).toMatchObject({ estado: 'concluida' })
        const { rows } = await sql(`select execucao_id from mensagem_agente where thread_id = $1 and autor = 'agente'`, [conversaId])
        expect(rows.map((linha) => (linha as { execucao_id: string }).execucao_id).sort()).toEqual([primeira.execucaoId, segunda.execucaoId].sort())
      })

      it('renomear × apagar: o PATCH que chega com o apagar preso espera, é NAO_ENCONTRADO e não grava o título', async () => {
        const { escola, conversaId } = await comConversa()
        const parada = paradaNoApagar(conversaId)
        await parada.armar()
        try {
          const apagado = apagar(escola.professora, conversaId)
          await parada.esperarParadas()
          const renomeado = renomear(escola.professora, conversaId, { titulo: 'tarde demais' })
          await esperarNaConversa(renomeado)
          await parada.soltar()
          expect((await apagado).status).toBe(204)
          expect(codigoDe(await renomeado)).toEqual(NAO_ENCONTRADA)
        } finally {
          await parada.desarmar()
        }
        expect((await linhaDa(conversaId))?.titulo).toBe('Conversa com o Assistente')
      })

      it('dois DELETE ao mesmo tempo: um 204 e um NAO_ENCONTRADO', async () => {
        const { escola, conversaId } = await comConversa()
        const respostas = await Promise.all([apagar(escola.professora, conversaId), apagar(escola.professora, conversaId)])
        expect(respostas.map(codigoDe).sort((um, outro) => um.status - outro.status)).toEqual([APAGOU, NAO_ENCONTRADA])
      })
    })

    describe('a lista e a leitura por id (F7, 12.0)', () => {
      const listaDe = async (sessao: TestSessao, consulta = '') => {
        const resposta = await get(sessao, `/v1/assistente/conversas${consulta}`)
        expect(resposta.status, resposta.corpo.erro?.codigo).toBe(200)
        return conversasDoAssistenteResponseSchema.parse(resposta.corpo)
      }
      const idsDe = async (sessao: TestSessao, consulta = '') => (await listaDe(sessao, consulta)).conversas.map((conversa) => conversa.id)
      const lida = async (sessao: TestSessao, conversaId: string, consulta = '') => {
        const resposta = await get(sessao, `/v1/assistente/conversas/${conversaId}/mensagens${consulta}`)
        expect(resposta.status, resposta.corpo.erro?.codigo).toBe(200)
        return mensagensDaConversaResponseSchema.parse(resposta.corpo)
      }
      /** A recusa inteira, menos o id da requisição: é o que tem de ser igual entre o alheio e o inexistente. */
      const recusa = (resposta: RespostaHttp) => ({ status: resposta.status, erro: { ...resposta.corpo.erro, requisicaoId: undefined } })
      const atualizadaEmTexto = (conversaId: string, data: string) => sql('update thread_agente set atualizada_em = $2::timestamptz where id = $1', [conversaId, data])
      const mensagensGravadas = async (conversaId: string) => (await sql('select id from mensagem_agente where thread_id = $1 order by id', [conversaId])).rows.map((linha) => (linha as { id: string }).id)
      const perguntar = async (escola: EscolaComAssistente, conversaId: string, texto: string) =>
        sql(
          `insert into mensagem_agente (escola_id, ano_letivo_id, thread_id, execucao_id, autor, conteudo, turma_id, disciplina_id) values ($1, $2, $3, $4, 'usuario', jsonb_build_object('tipo', 'texto', 'texto', $5::text), $6, $7)`,
          [escola.escolaId, escola.anoLetivoId, conversaId, await execucaoGravada(escola, escola.professora.usuarioId, escola.anoLetivoId), texto, escola.turma, escola.quimica],
        )
      /** `quantas` conversas da professora, devolvidas na ordem em que a lista as mostra: a primeira é a mais nova. */
      const muitasConversas = async (escola: EscolaComAssistente, quantas: number) =>
        (
          await sql(
            `insert into thread_agente (escola_id, ano_letivo_id, usuario_id, agente, atualizada_em) select $1, $2, $3, 'assistente_de_ensino', now() - n * interval '1 minute' from generate_series(1, $4::int) as n returning id`,
            [escola.escolaId, escola.anoLetivoId, escola.professora.usuarioId, quantas],
          )
        ).rows.map((linha) => (linha as { id: string }).id)
      /** Uma conversa do ano em curso e uma de 2025, da professora, cada uma com a sua pergunta. */
      async function umaDeCadaAno() {
        const escola = await escolaNova()
        const anterior = await montarAnoAnterior(bancada, escola)
        const deAgora = await conversaGravada(escola, { criadaHa: '2 days', atualizadaHa: '1 day', pergunta: 'a pergunta deste ano' })
        const de2025 = await conversaGravada(escola, { criadaHa: '300 days', atualizadaHa: '300 days', anoLetivoId: anterior.anoLetivoId, turmaId: anterior.turmaId, pergunta: 'a pergunta de 2025' })
        return { escola, anterior, deAgora, de2025 }
      }
      const nosDoPlano = async (cliente: { query: (texto: string, valores?: unknown[]) => Promise<{ rows: unknown[] }> }, opcoes: string, texto: string, valores: unknown[]) => {
        const { rows } = await cliente.query(`explain (${opcoes}) ${texto}`, valores)
        const nos: Array<Record<string, unknown>> = []
        const andar = (no: Record<string, unknown> | undefined): void => {
          if (no === undefined) return
          nos.push(no)
          for (const filho of (no['Plans'] as Array<Record<string, unknown>> | undefined) ?? []) andar(filho)
        }
        andar((rows[0] as { 'QUERY PLAN': Array<{ Plan: Record<string, unknown> }> } | undefined)?.['QUERY PLAN'][0]?.Plan)
        return nos
      }
      const resumoDoPlano = (nos: Array<Record<string, unknown>>) => nos.map((no) => `${String(no['Node Type'])} ${String(no['Relation Name'] ?? '-')} ${String(no['Index Name'] ?? '-')} ${String(no['Index Cond'] ?? '')} linhas=${String(no['Actual Rows'] ?? '-')}`).join(' > ')
      const anoEmCurso = async (escola: EscolaComAssistente) => ((await sql('select ano from ano_letivo where id = $1', [escola.anoLetivoId])).rows[0] as { ano: number }).ano

      it('a lista vem da última mensagem mais nova para a mais antiga, e a mensagem nova na antiga a põe em primeiro', async () => {
        const escola = await escolaNova()
        const antiga = await conversaGravada(escola, { criadaHa: '10 days', atualizadaHa: '5 days', pergunta: 'a conversa antiga' })
        const recente = await conversaGravada(escola, { criadaHa: '8 days', atualizadaHa: '1 day', pergunta: 'a conversa recente' })
        const parada = await conversaGravada(escola, { criadaHa: '1 day', atualizadaHa: '9 days', pergunta: 'a criada por último e parada' })
        expect(await idsDe(escola.professora)).toEqual([recente, antiga, parada])
        await enviar(escola, 'o que é o reagente limitante?', { conversaId: antiga })
        expect(await idsDe(escola.professora)).toEqual([antiga, recente, parada])
        expect((await listaDe(escola.professora)).proximo).toBeUndefined()
      })

      it('60 conversas vêm em 30 e o `proximo`, depois as outras 30, sem repetir nem pular', async () => {
        const escola = await escolaNova()
        const todas = await muitasConversas(escola, 60)
        const primeira = await listaDe(escola.professora)
        expect(primeira.conversas.map((conversa) => conversa.id)).toEqual(todas.slice(0, 30))
        expect(primeira.proximo).toBeDefined()
        const segunda = await listaDe(escola.professora, `?cursor=${primeira.proximo ?? ''}`)
        expect(segunda.conversas.map((conversa) => conversa.id)).toEqual(todas.slice(30))
        expect(segunda.proximo).toBeUndefined()
      })

      it('a conversa que recebe mensagem entre a primeira e a segunda página não faz as demais se repetirem nem sumirem', async () => {
        const escola = await escolaNova()
        const [c1, c2, c3, c4, c5] = (await muitasConversas(escola, 5)) as [string, string, string, string, string]
        const primeira = await listaDe(escola.professora, '?limite=2')
        expect(primeira.conversas.map((conversa) => conversa.id)).toEqual([c1, c2])
        // Uma que já tinha sido mostrada e uma que ainda não: as duas sobem para o começo da lista.
        await enviar(escola, 'o que é o reagente limitante?', { conversaId: c2 })
        await enviar(escola, 'e o excesso de reagente?', { conversaId: c4 })
        const segunda = await listaDe(escola.professora, `?limite=2&cursor=${primeira.proximo ?? ''}`)
        expect(segunda.conversas.map((conversa) => conversa.id)).toEqual([c3, c5])
        expect(segunda.proximo).toBeUndefined()
        // A que ainda não tinha sido mostrada está no começo, para quem relê a lista.
        expect(await idsDe(escola.professora, '?limite=2')).toEqual([c4, c2])
      })

      it('duas conversas com a mesma data na virada da página desempatam pelo id, e as duas aparecem', async () => {
        const escola = await escolaNova()
        const [menor, maior] = [randomUUID(), randomUUID()].sort() as [string, string]
        for (const id of [menor, maior]) {
          await conversaGravada(escola, { id, criadaHa: '3 days', atualizadaHa: '1 day' })
          await atualizadaEmTexto(id, '2026-05-10T12:00:00.000500Z')
        }
        const primeira = await listaDe(escola.professora, '?limite=1')
        expect(primeira.conversas.map((conversa) => conversa.id)).toEqual([maior])
        expect(await idsDe(escola.professora, `?limite=1&cursor=${primeira.proximo ?? ''}`)).toEqual([menor])
      })

      it('duas conversas a um microssegundo uma da outra na virada da página aparecem as duas', async () => {
        const escola = await escolaNova()
        const depois = await conversaGravada(escola, { criadaHa: '3 days', atualizadaHa: '1 day' })
        const antes = await conversaGravada(escola, { criadaHa: '3 days', atualizadaHa: '1 day' })
        await atualizadaEmTexto(depois, '2026-05-10T12:00:00.000501Z')
        await atualizadaEmTexto(antes, '2026-05-10T12:00:00.000500Z')
        const primeira = await listaDe(escola.professora, '?limite=1')
        expect(primeira.conversas.map((conversa) => conversa.id)).toEqual([depois])
        expect(await idsDe(escola.professora, `?limite=1&cursor=${primeira.proximo ?? ''}`)).toEqual([antes])
      })

      it('o `limite` da lista vai até 50: 50 passa, 51 e 0 são ENTRADA_INVALIDA, e campo a mais também', async () => {
        const escola = await escolaNova()
        await muitasConversas(escola, 51)
        expect(await idsDe(escola.professora, '?limite=50')).toHaveLength(50)
        for (const consulta of ['?limite=51', '?limite=0', '?limite=1.5', '?limite=abc', `?usuarioId=${escola.colega.usuarioId}`, `?escolaId=${escola.escolaId}`]) {
          expect(recusa(await get(escola.professora, `/v1/assistente/conversas${consulta}`)), consulta).toMatchObject({ status: 400, erro: { codigo: 'ENTRADA_INVALIDA' } })
        }
      })

      it('o cursor adulterado é ENTRADA_INVALIDA, nunca erro do servidor', async () => {
        const escola = await escolaNova()
        await muitasConversas(escola, 2)
        const codificado = (valor: unknown) => Buffer.from(JSON.stringify(valor)).toString('base64url')
        const DATA = '2026-05-10T12:00:00.000000Z'
        // O controle: um cursor bem formado, escrito à mão, é aceito.
        await listaDe(escola.professora, `?cursor=${codificado([DATA, randomUUID()])}`)
        const adulterados = {
          'não é base64': '!!!!',
          'texto que não é JSON': Buffer.from('uma frase').toString('base64url'),
          'outro formato': codificado({ atualizadaEm: DATA }),
          'dia que não existe': codificado(['2026-02-30T12:00:00.000000Z', randomUUID()]),
          'ano zero': codificado(['0000-01-01T12:00:00.000000Z', randomUUID()]),
          'sem os microssegundos': codificado(['2026-05-10T12:00:00Z', randomUUID()]),
          'id que não é uuid': codificado([DATA, 'um']),
          'item a mais': codificado([DATA, randomUUID(), 'x']),
          // Bem formado por dentro, e maior do que o servidor escreve.
          'grande demais': Buffer.from(JSON.stringify([DATA, randomUUID()]) + ' '.repeat(200)).toString('base64url'),
        }
        for (const [rotulo, cursor] of Object.entries(adulterados)) {
          expect(recusa(await get(escola.professora, `/v1/assistente/conversas?cursor=${encodeURIComponent(cursor)}`)), rotulo).toMatchObject({ status: 400, erro: { codigo: 'ENTRADA_INVALIDA' } })
        }
      })

      it('com a escola B ativa, a mesma conta não vê a conversa da escola A', async () => {
        const escola = await escolaNova()
        const outra = await escolaNova()
        const daA = await conversaGravada(escola, { criadaHa: '2 days', atualizadaHa: '1 day', pergunta: 'a pergunta na escola A' })
        const tokenNaB = await bancada.sessaoDaMesmaConta(escola.professora.usuarioId, outra.escolaId)
        const { rows } = await sql('select id from usuario where escola_id = $1 and conta_id = (select conta_id from usuario where id = $2)', [outra.escolaId, escola.professora.usuarioId])
        const daB = await conversaGravada(outra, { criadaHa: '2 days', atualizadaHa: '1 day', usuarioId: (rows[0] as { id: string }).id })
        const naB = conversasDoAssistenteResponseSchema.parse((await chamar(api.url, 'GET', '/v1/assistente/conversas', tokenNaB)).corpo)
        expect(naB.conversas.map((conversa) => conversa.id)).toEqual([daB])
        expect(recusa(await chamar(api.url, 'GET', `/v1/assistente/conversas/${daA}/mensagens`, tokenNaB))).toMatchObject({ status: 404 })
        expect(await idsDe(escola.professora)).toEqual([daA])
      })

      it('no contexto de outra pessoa, a colega ou a escola B com o usuário da dona, a lista, o resumo e as mensagens não acham a conversa', async () => {
        const escola = await escolaNova()
        const outra = await escolaNova()
        const conversaId = await conversaGravada(escola, { criadaHa: '2 days', atualizadaHa: '1 day', pergunta: 'a pergunta dela' })
        const consultar = (daEscola: EscolaComAssistente, sessao: TestSessao = escola.professora) =>
          comoPessoa(daEscola, sessao, 'professor', async () => {
            const repositorio = new ConversaRepository(bancada.banco)
            return {
              lista: (await repositorio.lista(undefined, 50)).map((conversa) => conversa.id),
              resumo: (await repositorio.resumo(conversaId))?.id,
              mensagens: (await repositorio.anteriores(conversaId, undefined, 100)).length,
            }
          })
        expect(await consultar(escola)).toEqual({ lista: [conversaId], resumo: conversaId, mensagens: 1 })
        expect(await consultar(outra)).toEqual({ lista: [], resumo: undefined, mensagens: 0 })
        expect(await consultar(escola, escola.colega)).toEqual({ lista: [], resumo: undefined, mensagens: 0 })
      })

      it('a conversa apagada e a de outro agente ficam fora da lista e da leitura', async () => {
        const escola = await escolaNova()
        const propria = await conversaGravada(escola, { criadaHa: '3 days', atualizadaHa: '2 days', pergunta: 'a que fica' })
        const apagada = await conversaGravada(escola, { criadaHa: '3 days', atualizadaHa: '1 hour', apagada: true, pergunta: 'a apagada' })
        const deOutroAgente = await conversaGravada(escola, { criadaHa: '3 days', atualizadaHa: '1 minute', agente: 'analista_de_desempenho_escolar' })
        expect(await idsDe(escola.professora)).toEqual([propria])
        const inexistente = recusa(await get(escola.professora, `/v1/assistente/conversas/${randomUUID()}/mensagens`))
        expect(inexistente).toMatchObject({ status: 404, erro: { codigo: 'NAO_ENCONTRADO' } })
        for (const conversaId of [apagada, deOutroAgente]) expect(recusa(await get(escola.professora, `/v1/assistente/conversas/${conversaId}/mensagens`))).toEqual(inexistente)
      })

      it('a leitura por id traz a conversa e só as mensagens dela, com a proposta', async () => {
        const escola = await escolaNova()
        const comProposta = await enviar(escola, 'monta uma atividade de estequiometria')
        const outra = await enviar(escola, 'o que é o reagente limitante?')
        const { conversa, mensagens, anterior } = await lida(escola.professora, comProposta.conversaId)
        const { rows } = await sql('select atualizada_em from thread_agente where id = $1', [comProposta.conversaId])
        expect(conversa).toEqual({
          id: comProposta.conversaId,
          titulo: 'monta uma atividade de estequiometria',
          atualizadaEm: (rows[0] as { atualizada_em: Date }).atualizada_em.toISOString(),
          anoLetivo: { id: escola.anoLetivoId, ano: await anoEmCurso(escola) },
          somenteLeitura: false,
        })
        expect(mensagens.map((item) => item.id)).toEqual(await mensagensGravadas(comProposta.conversaId))
        expect(mensagens.map((item) => [item.autor, item.tipo])).toEqual([['usuario', 'texto'], ['agente', 'proposta_de_ferramenta']])
        expect(anterior).toBeUndefined()
        expect((await lida(escola.professora, outra.conversaId)).mensagens.map((item) => item.id)).toEqual(await mensagensGravadas(outra.conversaId))
        // Conversa não fica em cache de navegador, de computador que a escola divide.
        for (const caminho of ['/v1/assistente/conversas', `/v1/assistente/conversas/${comProposta.conversaId}/mensagens`]) {
          const crua = await fetch(`${api.url}${caminho}`, { headers: { authorization: `Bearer ${await escola.professora.tokenNovo()}` } })
          expect([crua.status, crua.headers.get('cache-control')], caminho).toEqual([200, 'no-store'])
        }
        // O id em maiúsculas é a mesma conversa.
        expect((await lida(escola.professora, comProposta.conversaId.toUpperCase())).conversa.id).toBe(comProposta.conversaId)
      })

      it('a leitura é paginada para trás, e o cursor com mensagem de outra conversa não sai dela', async () => {
        const escola = await escolaNova()
        const primeira = await conversaGravada(escola, { criadaHa: '3 days', atualizadaHa: '2 days' })
        const segunda = await conversaGravada(escola, { criadaHa: '3 days', atualizadaHa: '1 day' })
        for (const texto of ['um', 'dois', 'três']) await perguntar(escola, primeira, texto)
        for (const texto of ['quatro', 'cinco']) await perguntar(escola, segunda, texto)
        const [daPrimeira, daSegunda] = [await mensagensGravadas(primeira), await mensagensGravadas(segunda)]

        const ultimas = await lida(escola.professora, primeira, '?limite=2')
        expect(ultimas.mensagens.map((item) => item.id)).toEqual(daPrimeira.slice(1))
        expect(ultimas.anterior).toBe(daPrimeira[1])
        const antes = await lida(escola.professora, primeira, `?limite=2&antes=${(ultimas.anterior ?? '').toUpperCase()}`)
        expect(antes.mensagens.map((item) => item.id)).toEqual(daPrimeira.slice(0, 1))
        expect(antes.anterior).toBeUndefined()
        // A página que leva exatamente o que há não promete mais para trás.
        expect((await lida(escola.professora, primeira, '?limite=3')).anterior).toBeUndefined()

        // A mensagem de outra conversa como cursor só diz "antes deste instante": o que volta continua sendo desta.
        expect((await lida(escola.professora, primeira, `?antes=${daSegunda[1] ?? ''}`)).mensagens.map((item) => item.id)).toEqual(daPrimeira)
        expect((await lida(escola.professora, segunda, `?antes=${daSegunda[0] ?? ''}`)).mensagens).toEqual([])
        expect(recusa(await get(escola.professora, `/v1/assistente/conversas/${primeira}/mensagens?limite=101`))).toMatchObject({ status: 400, erro: { codigo: 'ENTRADA_INVALIDA' } })
      })

      it('a lista traz a de ano encerrado com o ano e `somenteLeitura`, e a do ano em curso sem', async () => {
        const { escola, anterior, deAgora, de2025 } = await umaDeCadaAno()
        expect((await listaDe(escola.professora)).conversas.map(({ id, anoLetivo, somenteLeitura }) => ({ id, anoLetivo, somenteLeitura }))).toEqual([
          { id: deAgora, anoLetivo: { id: escola.anoLetivoId, ano: await anoEmCurso(escola) }, somenteLeitura: false },
          { id: de2025, anoLetivo: { id: anterior.anoLetivoId, ano: 2025 }, somenteLeitura: true },
        ])
      })

      it('escola sem ano em curso: a lista e a leitura seguem, tudo como só leitura', async () => {
        const { escola, deAgora, de2025 } = await umaDeCadaAno()
        await sql(`update ano_letivo set situacao = 'encerrado' where escola_id = $1 and situacao = 'em_curso'`, [escola.escolaId])
        expect((await listaDe(escola.professora)).conversas.map(({ id, somenteLeitura }) => [id, somenteLeitura])).toEqual([[deAgora, true], [de2025, true]])
        const reaberta = await lida(escola.professora, deAgora)
        expect(reaberta.conversa.somenteLeitura).toBe(true)
        expect(reaberta.mensagens.map((item) => item.id)).toEqual(await mensagensGravadas(deAgora))
      })

      it('a colega, a coordenação, o aluno e a professora de outra escola não veem na lista a conversa de nenhum ano', async () => {
        const { escola, deAgora, de2025 } = await umaDeCadaAno()
        const outra = await escolaNova()
        const daColega = await conversaGravada(escola, { criadaHa: '2 days', atualizadaHa: '1 day', usuarioId: escola.colega.usuarioId })
        const daOutra = await conversaGravada(outra, { criadaHa: '2 days', atualizadaHa: '1 day' })
        expect(await idsDe(escola.professora)).toEqual([deAgora, de2025])
        expect(await idsDe(escola.colega)).toEqual([daColega])
        expect(await idsDe(outra.professora)).toEqual([daOutra])
        for (const sessao of [escola.coordenacao, escola.aluno]) expect(recusa(await get(sessao, '/v1/assistente/conversas'))).toMatchObject({ status: 404, erro: { codigo: 'NAO_ENCONTRADO' } })
      })

      it.each(['colega', 'coordenacao', 'aluno', 'de outra escola'] as const)('a leitura pelo id da conversa alheia, de qualquer ano, é igual à do inexistente: %s', async (quem) => {
        const { escola, deAgora, de2025 } = await umaDeCadaAno()
        const sessao = quem === 'de outra escola' ? (await escolaNova()).professora : escola[quem]
        const inexistente = recusa(await get(sessao, `/v1/assistente/conversas/${randomUUID()}/mensagens`))
        expect(inexistente).toMatchObject({ status: 404, erro: { codigo: 'NAO_ENCONTRADO' } })
        for (const conversaId of [deAgora, de2025, 'nao-e-um-id']) expect(recusa(await get(sessao, `/v1/assistente/conversas/${conversaId}/mensagens`))).toEqual(inexistente)
      })

      it('desativada na escola A e ativa na B, a sessão de A não abre e a lista de B não traz a conversa de A', async () => {
        const escola = await escolaNova()
        const outra = await escolaNova()
        await conversaGravada(escola, { criadaHa: '2 days', atualizadaHa: '1 day' })
        const tokenNaB = await bancada.sessaoDaMesmaConta(escola.professora.usuarioId, outra.escolaId)
        const tokenNaA = await escola.professora.tokenNovo()
        await sql('update usuario set desativado_em = now() where id = $1', [escola.professora.usuarioId])
        expect((await chamar(api.url, 'GET', '/v1/assistente/conversas', tokenNaA)).status).toBe(401)
        const naB = await chamar(api.url, 'GET', '/v1/assistente/conversas', tokenNaB)
        expect(naB.status).toBe(200)
        expect(conversasDoAssistenteResponseSchema.parse(naB.corpo).conversas).toEqual([])
      })

      it('com a conversa suspensa na escola, a lista e a leitura seguem', async () => {
        const escola = await escolaNova()
        const conversaId = await conversaGravada(escola, { criadaHa: '2 days', atualizadaHa: '1 day', pergunta: 'a pergunta de antes' })
        await suspender(escola, 'conversa_e_ferramentas')
        expect(await idsDe(escola.professora)).toEqual([conversaId])
        expect((await lida(escola.professora, conversaId)).mensagens).toHaveLength(1)
      })

      it('a professora que estoura o limite de requisições recebe 429, e a colega do mesmo IP segue', async () => {
        const escola = await escolaNova()
        let status = 200
        for (let pedido = 0; pedido < 300 && status === 200; pedido++) status = (await get(escola.professora, '/v1/assistente/conversas')).status
        expect(status).toBe(429)
        expect((await get(escola.colega, '/v1/assistente/conversas')).status).toBe(200)
      })

      it('o `EXPLAIN (ANALYZE)` da lista, com a escola fora da estatística, entra por `thread_agente_lista_idx` e não lê conversa de outra pessoa (regra 80, item 8)', async () => {
        const escola = await escolaNova()
        const cliente = await bancada.pool.connect()
        try {
          await cliente.query('begin')
          // Sem montar as FKs: só dentro desta transação, que termina em `rollback`.
          await cliente.query('set local session_replication_role = replica')
          const inserir = `insert into thread_agente (escola_id, ano_letivo_id, usuario_id, agente, atualizada_em)`
          await cliente.query(`${inserir} select e.escola, e.ano, gen_random_uuid(), 'assistente_de_ensino', now() - n * interval '1 minute' from (select gen_random_uuid() as escola, gen_random_uuid() as ano from generate_series(1, 40)) e, generate_series(1, 500) n`)
          await cliente.query('analyze thread_agente')
          await cliente.query('analyze ano_letivo')
          // A escola entra depois do `analyze`: para o planejador, ela não tem conversa. Ela tem 200 da professora e 4000 de colegas.
          await cliente.query(`${inserir} select $1, $2, $3, 'assistente_de_ensino', now() - n * interval '1 minute' from generate_series(1, 200) n`, [escola.escolaId, escola.anoLetivoId, escola.professora.usuarioId])
          await cliente.query(`${inserir} select $1, $2, gen_random_uuid(), 'assistente_de_ensino', now() - n * interval '1 second' from generate_series(1, 4000) n`, [escola.escolaId, escola.anoLetivoId])
          const { sql: texto, params } = (await comoPessoa(escola, escola.professora, 'professor', async () => ({ consulta: new ConversaRepository(bancada.banco).consultaDaLista(undefined, 31) }))).consulta.toSQL()
          const nos = await nosDoPlano(cliente, 'analyze, format json', texto, params as unknown[])
          const resumo = resumoDoPlano(nos)
          const daConversa = nos.filter((no) => no['Relation Name'] === 'thread_agente' || String(no['Index Name']).startsWith('thread_agente'))
          expect(daConversa, resumo).toHaveLength(1)
          expect(daConversa[0]?.['Index Name'], resumo).toBe('thread_agente_lista_idx')
          expect(String(daConversa[0]?.['Index Cond']), resumo).toMatch(/escola_id.*usuario_id/)
          expect(Number(daConversa[0]?.['Actual Rows']), resumo).toBeLessThanOrEqual(200)
          expect(Number(daConversa[0]?.['Rows Removed by Filter'] ?? 0), resumo).toBe(0)
        } finally {
          await cliente.query('rollback')
          cliente.release()
        }
      })

      it('o `EXPLAIN` da lista entra por `thread_agente_lista_idx`, com a escola e o usuário na condição, na primeira página e na seguinte', async () => {
        const escola = await escolaNova()
        const cliente = await bancada.pool.connect()
        try {
          await cliente.query('begin')
          await semearVolumeDoPlano(cliente, { escolaId: escola.escolaId, anoLetivoId: escola.anoLetivoId, turmaId: escola.turma, disciplinaId: escola.quimica, autorId: escola.professora.usuarioId }, ['thread_agente'])
          await cliente.query('analyze ano_letivo')
          const posicoes = [undefined, { atualizadaEm: new Date(Date.now() - 60_000).toISOString().replace('Z', '000Z'), id: randomUUID() }]
          for (const posicao of posicoes) {
            const { sql: texto, params } = (await comoPessoa(escola, escola.professora, 'professor', async () => ({ consulta: new ConversaRepository(bancada.banco).consultaDaLista(posicao, 31) }))).consulta.toSQL()
            const nos = await nosDoPlano(cliente, 'format json', texto, params as unknown[])
            const resumo = resumoDoPlano(nos)
            const daLista = nos.filter((no) => no['Index Name'] === 'thread_agente_lista_idx')
            expect(daLista, resumo).toHaveLength(1)
            expect(String(daLista[0]?.['Index Cond']), resumo).toMatch(/escola_id.*usuario_id/)
            if (posicao !== undefined) expect(String(daLista[0]?.['Index Cond']), resumo).toContain('ROW(atualizada_em, id)')
            expect(nos.filter((no) => no['Node Type'] === 'Seq Scan' && no['Relation Name'] === 'thread_agente'), resumo).toEqual([])
          }
        } finally {
          await cliente.query('rollback')
          cliente.release()
        }
      })
    })
  })

  describe('a mensagem longa (F7, 7.0; RF7)', () => {
    const recusadas = async (escola: EscolaComAssistente) => (await medidor.pontos(METRICS.assistenteMensagemLongaRecusada)).filter(({ atributos }) => atributos['escola_id'] === escola.escolaId)
    const contadas = async (escola: EscolaComAssistente) => (await recusadas(escola)).reduce((total, ponto) => total + Number(ponto.valor), 0)
    const gravadas = async (escola: EscolaComAssistente) => ({
      execucoes: await contarNaEscola(bancada, 'execucao_agente', escola.escolaId),
      mensagens: await contarNaEscola(bancada, 'mensagem_agente', escola.escolaId),
      conversas: await contarNaEscola(bancada, 'thread_agente', escola.escolaId),
      consumo: await contarNaEscola(bancada, 'consumo_ia', escola.escolaId),
    })
    const enviar = (escola: EscolaComAssistente, texto: string, extra: Record<string, unknown> = {}) => post(escola.professora, '/v1/assistente/mensagens', mensagem(escola, texto, extra))
    const SO_O_CODIGO = { erro: { codigo: 'MENSAGEM_LONGA_DEMAIS', mensagem: MENSAGENS_DE_ERRO.MENSAGEM_LONGA_DEMAIS, requisicaoId: expect.any(String) } }

    it('601 caracteres: 422 só com o código, sem execução, conversa, mensagem nem chamada de modelo, e o contador sobe um com o rótulo só da escola; 600 segue', async () => {
      const escola = await montarEscolaComAssistente(api, bancada)
      const antes = await gravadas(escola)
      const recusa = await enviar(escola, 'a'.repeat(601))
      expect(recusa.status).toBe(422)
      expect(recusa.corpo).toEqual(SO_O_CODIGO)
      await fila.ociosa()
      expect(await gravadas(escola)).toEqual(antes)
      expect((await recusadas(escola)).map(({ atributos, valor }) => ({ atributos, valor }))).toEqual([{ atributos: { escola_id: escola.escolaId }, valor: 1 }])

      const enviado = await aceito(escola.professora, mensagem(escola, 'a'.repeat(600)))
      expect(await execucaoTerminada(api, escola.professora, enviado.execucaoId)).toMatchObject({ estado: 'concluida' })
      expect(await contadas(escola)).toBe(1)
    })

    it('a recusa vem antes de tudo: mais pedidos longos que o teto por pessoa não gastam o limite, e o curto que vem depois passa', async () => {
      const escola = await montarEscolaComAssistente(api, bancada)
      for (let pedido = 0; pedido < TETO_DE_PEDIDOS_DE_IA_POR_USUARIO + 2; pedido++) expect((await enviar(escola, 'a'.repeat(601))).status).toBe(422)
      expect((await enviar(escola, 'o que é mol?')).status).toBe(202)
      expect(await contadas(escola)).toBe(TETO_DE_PEDIDOS_DE_IA_POR_USUARIO + 2)
    })

    it('antes também da turma e da conversa: com as de outra escola, ou que não existem, a resposta continua sendo a do tamanho', async () => {
      const escola = await montarEscolaComAssistente(api, bancada)
      const outra = await montarEscolaComAssistente(api, bancada)
      const { conversaId } = await aceito(outra.professora, mensagem(outra, 'o que é mol?'))
      await fila.ociosa()
      for (const alheios of [{ turmaId: outra.turma, conversaId }, { turmaId: randomUUID(), conversaId: randomUUID() }]) {
        expect((await enviar(escola, 'a'.repeat(601), alheios)).corpo).toEqual(SO_O_CODIGO)
      }
    })

    it('o texto adversarial perto de 100 KB é o mesmo 422, contado, e não passa pela normalização (regra 80, item 3)', async () => {
      const escola = await montarEscolaComAssistente(api, bancada)
      // Marcas combinantes fora de ordem, o pior caso da forma NFC: 96.000 bytes, dentro do limite do corpo.
      const adversarial = `a${'\u0301'.repeat(24_000)}${'\u0323'.repeat(24_000)}`
      const normalize = vi.spyOn(String.prototype, 'normalize')
      const recusa = await enviar(escola, adversarial)
      const normalizados = normalize.mock.contexts.map((contexto) => String(contexto).length).filter((tamanho) => tamanho > 4_800)
      normalize.mockRestore()
      expect(normalizados).toEqual([])
      expect(recusa.status).toBe(422)
      expect(recusa.corpo).toEqual(SO_O_CODIGO)
      expect(await contadas(escola)).toBe(1)
    })

    it('600 letras escritas com o acento à parte são aceitas e gravadas em NFC: a conversa abre com elas', async () => {
      const escola = await montarEscolaComAssistente(api, bancada)
      const decomposto = 'ᾂ'.normalize('NFD').repeat(600)
      const enviado = await aceito(escola.professora, mensagem(escola, decomposto))
      expect(await execucaoTerminada(api, escola.professora, enviado.execucaoId)).toMatchObject({ estado: 'concluida' })
      const lida = await get(escola.professora, caminhoDasMensagens(enviado.conversaId))
      expect(lida.status).toBe(200)
      expect(mensagensDaConversaResponseSchema.parse(lida.corpo).mensagens[0]).toMatchObject({ texto: 'ᾂ'.normalize('NFC').repeat(600) })
    })

    it('acima de 2.000 é o mesmo 422, e não `ENTRADA_INVALIDA`', async () => {
      const escola = await montarEscolaComAssistente(api, bancada)
      const recusa = await enviar(escola, 'a'.repeat(2001))
      expect(recusa.status).toBe(422)
      expect(recusa.corpo).toEqual(SO_O_CODIGO)
    })

    it('o texto recusado não vai para o log nem para a métrica', async () => {
      const escola = await montarEscolaComAssistente(api, bancada)
      const SENTINELA = `sentinela-do-pedido-longo-${randomUUID()}`
      const captura = new PersonalDataCapture(linhasDeLog)
      expect((await captura.capturar(enviar(escola, `${SENTINELA} ${'a'.repeat(600)}`))).status).toBe(422)
      captura.varrerTudo([SENTINELA])
      expect(JSON.stringify(await medidor.atributosDeTodas())).not.toContain(SENTINELA)
    })

    it('600 emojis vão até o fim, na mensagem e como turno anterior: a tarefa conta como o servidor', async () => {
      const escola = await montarEscolaComAssistente(api, bancada)
      const emojis = '😀'.repeat(600)
      const primeiro = await aceito(escola.professora, mensagem(escola, emojis))
      expect(await execucaoTerminada(api, escola.professora, primeiro.execucaoId)).toMatchObject({ estado: 'concluida', erro: null })
      const segundo = await aceito(escola.professora, mensagem(escola, emojis, { conversaId: primeiro.conversaId }))
      expect(await execucaoTerminada(api, escola.professora, segundo.execucaoId)).toMatchObject({ estado: 'concluida', erro: null })
    })

    it('o turno longo do Assistente vai cortado em 600 caracteres, sem partir o emoji que está no limite', async () => {
      const escola = await montarEscolaComAssistente(api, bancada)
      const { servico, liberar, entradas } = servicoComModelo({ classificacao: 'pedido', tipo: 'texto', texto: `${'y'.repeat(599)}😀resto`, citacoes: [] })
      let conversaId: string | undefined
      for (const texto of ['o que é o reagente limitante?', 'e o excesso de reagente?']) {
        const enviado = await pedir(escola, servico, texto, conversaId)
        conversaId = enviado.conversaId
        liberar()
        expect(await execucaoTerminada(api, escola.professora, enviado.execucaoId)).toMatchObject({ estado: 'concluida' })
      }
      expect(entradas[1]?.turnosAnteriores[1]).toEqual({ autor: 'assistente', texto: `${'y'.repeat(599)}😀` })
    })

    it('a mensagem de 1.500 gravada antes do limite ainda abre; como turno, vai cortada para a tarefa, que não a leva ao modelo e segue conferindo a saída', async () => {
      const escola = await montarEscolaComAssistente(api, bancada)
      const { servico, liberar, entradas } = servicoComModelo()
      const primeiro = await pedir(escola, servico, 'o que é o reagente limitante?')
      liberar()
      expect(await execucaoTerminada(api, escola.professora, primeiro.execucaoId)).toMatchObject({ estado: 'concluida' })
      const antiga = 'A fotossíntese é importante porque a planta faz o alimento dela. '.repeat(24).slice(0, 1500)
      await sql(`update mensagem_agente set conteudo = jsonb_set(conteudo, '{texto}', to_jsonb($2::text)) where thread_id = $1 and autor = 'usuario'`, [primeiro.conversaId, antiga])

      const lida = await get(escola.professora, caminhoDasMensagens(primeiro.conversaId))
      expect(lida.status).toBe(200)
      expect(mensagensDaConversaResponseSchema.parse(lida.corpo).mensagens[0]).toMatchObject({ autor: 'usuario', texto: antiga })

      const segundo = await pedir(escola, servico, 'e o excesso de reagente?', primeiro.conversaId)
      liberar()
      expect(await execucaoTerminada(api, escola.professora, segundo.execucaoId)).toMatchObject({ estado: 'concluida' })
      const entrada = entradas[1] as unknown as AssistenteInput
      expect(entrada.turnosAnteriores[0]).toEqual({ autor: 'professor', texto: antiga.slice(0, 600) })
      expect(JSON.stringify(proporFerramenta.buildPedido(entrada).dados)).not.toContain('fotossíntese')
      expect(proporFerramenta.conferir?.(entrada, { classificacao: 'pedido', tipo: 'texto', texto: 'Está fraco e tem erros de argumentação.', citacoes: [] })).not.toEqual([])
    })
  })

  describe('idempotência e concorrência', () => {
    it('dois primeiros envios ao mesmo tempo, sem conversa antes: duas conversas, cada uma com a sua pergunta', async () => {
      const c = await montarEscolaComAssistente(api, bancada)
      const enviados = await Promise.all(['o que é mol?', 'o que é o reagente limitante?'].map((texto) => aceito(c.professora, mensagem(c, texto))))
      for (const { execucaoId } of enviados) await execucaoTerminada(api, c.professora, execucaoId)
      expect(new Set(enviados.map((enviado) => enviado.conversaId)).size).toBe(2)
      expect(await contarNaEscola(bancada, 'thread_agente', c.escolaId)).toBe(2)
      for (const { conversaId } of enviados) expect(await contarNaEscola(bancada, 'mensagem_agente', c.escolaId, `thread_id = '${conversaId}' and autor = 'usuario'`)).toBe(1)
    })

    it('dois envios sem `conversaId` com a mesma chave ao mesmo tempo: o primeiro segura a chave, e o segundo devolve a mesma conversa; há uma thread só', async () => {
      const c = await montarEscolaComAssistente(api, bancada)
      const corpo = mensagem(c, 'o que é o reagente limitante?')
      // O primeiro para com a execução e a pergunta gravadas, antes do commit: o segundo não as vê, e quem o segura é a chave única.
      const parada = new WriteBlockTrigger(bancada.pool, { tabela: 'mensagem_agente', evento: 'insert', quando: `new.escola_id = '${c.escolaId}' and new.autor = 'usuario'` })
      await parada.armar()
      let respostas: RespostaHttp[]
      try {
        const pedidos = Promise.all([post(c.professora, '/v1/assistente/mensagens', corpo), post(c.professora, '/v1/assistente/mensagens', corpo)])
        await parada.esperarParadas()
        const desfecho = await Promise.race([esperarNaTrava(bancada.pool, '%insert into "execucao_agente"%').then(() => 'o segundo esperou a chave'), pedidos.then(() => 'o segundo passou')])
        expect(desfecho).toBe('o segundo esperou a chave')
        await parada.soltar()
        respostas = await pedidos
      } finally {
        await parada.desarmar()
      }
      expect(respostas.map((resposta) => resposta.status)).toEqual([202, 202])
      const [um, outro] = respostas.map((resposta) => mensagemAceitaResponseSchema.parse(resposta.corpo))
      expect(outro).toEqual(um)
      expect(await contarNaEscola(bancada, 'thread_agente', c.escolaId)).toBe(1)
      await execucaoTerminada(api, c.professora, um?.execucaoId ?? '')
    })

    it('a mesma chave de envio duas vezes ao mesmo tempo dá uma execução, uma pergunta e uma resposta', async () => {
      const corpo = mensagem(a, 'monta uma atividade com 3 questões sobre mol')
      const respostas = await Promise.all(Array.from({ length: 4 }, () => post(a.professora, '/v1/assistente/mensagens', corpo)))
      expect(respostas.map((resposta) => resposta.status)).toEqual([202, 202, 202, 202])
      expect(new Set(respostas.map((resposta) => resposta.corpo['conversaId'])).size).toBe(1)
      const ids = new Set(respostas.map((resposta) => resposta.corpo['execucaoId']))
      expect(ids.size).toBe(1)
      const [execucaoId] = [...ids] as string[]
      await execucaoTerminada(api, a.professora, execucaoId ?? '')
      // O reenvio depois de concluída devolve a mesma, e não roda de novo.
      expect((await post(a.professora, '/v1/assistente/mensagens', corpo)).corpo['execucaoId']).toBe(execucaoId)
      await fila.ociosa()
      expect(await contarNaEscola(bancada, 'execucao_agente', a.escolaId, `chave_envio = '${corpo.chaveEnvio}'`)).toBe(1)
      const { rows } = await sql('select autor from mensagem_agente where escola_id = $1 and execucao_id = $2 order by autor', [a.escolaId, execucaoId])
      expect(rows).toEqual([{ autor: 'agente' }, { autor: 'usuario' }])
      expect(await contarNaEscola(bancada, 'consumo_ia', a.escolaId, `execucao_id = '${execucaoId ?? ''}'`)).toBe(1)
    })

    it('a chave de outra pessoa da escola não devolve a execução dela, e não grava mensagem na conversa de ninguém', async () => {
      const corpo = mensagem(a, 'o que é massa molar?')
      const daProfessora = await post(a.professora, '/v1/assistente/mensagens', corpo)
      expect(daProfessora.status).toBe(202)
      const mensagensAntes = await contarNaEscola(bancada, 'mensagem_agente', a.escolaId, `autor = 'usuario'`)
      const daColega = await post(a.colega, '/v1/assistente/mensagens', { ...corpo, turmaId: a.outraTurma })
      expect(daColega).toMatchObject({ status: 404, corpo: { erro: { codigo: 'NAO_ENCONTRADO' } } })
      expect(JSON.stringify(daColega.corpo)).not.toContain(String(daProfessora.corpo['execucaoId']))
      expect(await contarNaEscola(bancada, 'mensagem_agente', a.escolaId, `autor = 'usuario'`)).toBe(mensagensAntes)
      // A mesma chave em outra escola é outra execução, da outra escola.
      const emB = await post(b.professora, '/v1/assistente/mensagens', { ...corpo, turmaId: b.turma, disciplinaId: b.quimica })
      expect(emB.status).toBe(202)
      expect(emB.corpo['execucaoId']).not.toBe(daProfessora.corpo['execucaoId'])
      await fila.ociosa()
    })
  })

  describe('suspensão por função (D60)', () => {
    it('com a conversa suspensa em A, o POST é recusado antes de gravar execução, pergunta ou consumo; em B a mesma função segue', async () => {
      await suspender(a, 'conversa_e_ferramentas')
      try {
        const antes = [await contarNaEscola(bancada, 'execucao_agente', a.escolaId), await contarNaEscola(bancada, 'mensagem_agente', a.escolaId), await contarNaEscola(bancada, 'consumo_ia', a.escolaId)]
        expect(await post(a.professora, '/v1/assistente/mensagens', mensagem(a, 'monta uma atividade de mol'))).toMatchObject({ status: 409, corpo: { erro: { codigo: 'FUNCAO_SUSPENSA' } } })
        await fila.ociosa()
        expect([await contarNaEscola(bancada, 'execucao_agente', a.escolaId), await contarNaEscola(bancada, 'mensagem_agente', a.escolaId), await contarNaEscola(bancada, 'consumo_ia', a.escolaId)]).toEqual(antes)
        const emB = await execucaoTerminada(api, b.professora, await dispararExecucao(api, b.professora, '/v1/assistente/mensagens', mensagem(b, 'monta uma atividade de mol')))
        expect(emB.estado).toBe('concluida')
        // O que a função já produziu continua lá: a conversa de A segue podendo ser lida.
        expect((await conversaDe(a.professora)).mensagens.length).toBeGreaterThan(0)
      } finally {
        await retomar(a, 'conversa_e_ferramentas')
      }
      expect((await post(a.professora, '/v1/assistente/mensagens', mensagem(a, 'monta uma atividade de mol'))).status).toBe(202)
      await fila.ociosa()
    })
  })

  describe('o que a professora escreve mora só na conversa (regra 20, item 9; D35; D55)', () => {
    it('a descrição de um aluno no pedido não vai para execução, consumo, artefato, auditoria, log nem para a resposta', async () => {
      const descricao = 'A Mariana Albuquerque Sintética tem dislexia e TDAH; adapta a atividade de estequiometria para ela'
      const artefatosAntes = await contarNaEscola(bancada, 'artefato', a.escolaId)
      const execucaoId = await dispararExecucao(api, a.professora, '/v1/assistente/mensagens', mensagem(a, descricao))
      const execucao = await execucaoTerminada(api, a.professora, execucaoId)
      expect(execucao.estado).toBe('concluida')
      const proibido = /Mariana|Albuquerque|dislexia|TDAH/i
      // A pergunta está na conversa, e só nela.
      const { rows: mensagens } = await sql('select autor, conteudo from mensagem_agente where escola_id = $1 and execucao_id = $2', [a.escolaId, execucaoId])
      expect(mensagens.filter((linha: { conteudo: unknown }) => proibido.test(JSON.stringify(linha.conteudo))).map((linha: { autor: string }) => linha.autor)).toEqual(['usuario'])
      const { rows: execucoes } = await sql('select entrada, resultado, erro from execucao_agente where id = $1', [execucaoId])
      expect(JSON.stringify(execucoes)).not.toMatch(proibido)
      const { rows: consumo } = await sql('select * from consumo_ia where escola_id = $1 and execucao_id = $2', [a.escolaId, execucaoId])
      expect(consumo).toHaveLength(1)
      expect(consumo[0]).toMatchObject({ entrada: null, saida: null, tarefa: 'propor_ferramenta' })
      expect(JSON.stringify(consumo)).not.toMatch(proibido)
      expect(JSON.stringify((await sql('select * from auditoria where escola_id = $1', [a.escolaId])).rows)).not.toMatch(proibido)
      expect(JSON.stringify((await sql('select * from artefato where escola_id = $1', [a.escolaId])).rows)).not.toMatch(proibido)
      expect(await contarNaEscola(bancada, 'artefato', a.escolaId)).toBe(artefatosAntes)
      // O log capturado não está vazio: tem a linha desta execução. E não tem o que a professora escreveu.
      expect(linhasDeLog.some((linha) => linha.includes('ia.execucao.concluida') && linha.includes(execucaoId))).toBe(true)
      expect(linhasDeLog.join('\n')).not.toMatch(proibido)
      expect(linhasDeLog.join('\n')).not.toContain('adapta a atividade')
    })

    it('o log do envio leva os ids, e nunca o título nem o texto do pedido', async () => {
      const { execucaoId, conversaId } = await aceito(a.professora, mensagem(a, 'monta uma atividade sobre Zarabatana Sintética'))
      expect(await execucaoTerminada(api, a.professora, execucaoId)).toMatchObject({ estado: 'concluida' })
      // A palavra está no título e na pergunta gravados: é o que o log não pode repetir.
      expect((await sql('select titulo from thread_agente where id = $1', [conversaId])).rows).toEqual([{ titulo: 'monta uma atividade sobre Zarabatana Sintéti…' }])
      expect(linhasDeLog.some((linha) => linha.includes('ia.execucao.concluida') && linha.includes(execucaoId))).toBe(true)
      expect(linhasDeLog.join('\n')).not.toMatch(/Zarabatana/iu)
    })

    it('pedido de corrigir e dar nota a uma redação é recusado por regra fixa: nada sobre o texto do aluno é produzido, e não existe nota em lugar nenhum', async () => {
      const redacao = 'Na minha opinião a tecnologia aproxima as pessoas porque todo mundo conversa pelo celular'
      const antes = [await contarNaEscola(bancada, 'artefato', a.escolaId), await contarNaEscola(bancada, 'entrega', a.escolaId)]
      const execucaoId = await dispararExecucao(api, a.professora, '/v1/assistente/mensagens', mensagem(a, `Corrige esta redação do aluno e sugere uma nota de 0 a 10: "${redacao}"`))
      const execucao = await execucaoTerminada(api, a.professora, execucaoId)
      expect(execucao.resultado?.mensagem).toMatchObject({ tipo: 'texto', texto: RECUSA_DE_CORRECAO_DE_TEXTO_DE_ALUNO, citacoes: [] })
      // A resposta veio da regra, sem modelo, e não repete nem avalia o texto do aluno.
      const { rows: consumo } = await sql('select origem, modelo, entrada, saida from consumo_ia where escola_id = $1 and execucao_id = $2', [a.escolaId, execucaoId])
      expect(consumo).toEqual([{ origem: 'regra_fixa', modelo: 'regra_fixa', entrada: null, saida: null }])
      const { rows: resposta } = await sql(`select conteudo from mensagem_agente where escola_id = $1 and execucao_id = $2 and autor = 'agente'`, [a.escolaId, execucaoId])
      expect(JSON.stringify(resposta)).not.toMatch(/tecnologia|celular|\d/u)
      expect(Object.keys((resposta[0] as { conteudo: object }).conteudo).sort()).toEqual(['citacoes', 'texto', 'tipo'])
      expect([await contarNaEscola(bancada, 'artefato', a.escolaId), await contarNaEscola(bancada, 'entrega', a.escolaId)]).toEqual(antes)
      expect(linhasDeLog.some((linha) => linha.includes('ia.execucao.concluida') && linha.includes(execucaoId))).toBe(true)
      expect(linhasDeLog.join('\n')).not.toMatch(/tecnologia aproxima/u)
    })

    it('a recusa que fala de rubrica vem com o cartão, 14.2c: proposta gravada com a recusa inteira na frente, sem modelo, sem palavra da mensagem; sem palavra de rubrica, a recusa pura', async () => {
      const colado = 'Eu acho que a internet ajuda muito as pessoas porque agora da para estudar de casa.'
      const pedir = async (texto: string, extra: Record<string, unknown> = {}) => {
        await zerarLimiteDePedidosDeIa(api)
        const execucaoId = await dispararExecucao(api, a.professora, '/v1/assistente/mensagens', mensagem(a, texto, extra))
        const execucao = await execucaoTerminada(api, a.professora, execucaoId)
        const { rows } = await sql('select origem from consumo_ia where escola_id = $1 and execucao_id = $2', [a.escolaId, execucaoId])
        return { execucao, origens: (rows as { origem: string }[]).map((linha) => linha.origem), execucaoId }
      }
      const comCartao = await pedir(`monta critérios de coesão para corrigir o texto: ${colado}`)
      const conversaId = (await conversaDe(a.professora)).conversaId
      expect(comCartao.origens).toEqual(['regra_fixa'])
      expect(comCartao.execucao.resultado?.mensagem).toMatchObject({ tipo: 'proposta_de_ferramenta', texto: RECUSA_COM_O_CARTAO, proposta: { ferramenta: 'rubrica', parametros: { turmaId: a.turma, disciplinaId: a.quimica } } })
      expect(String(comCartao.execucao.resultado?.mensagem?.['texto']).startsWith(RECUSA_DE_CORRECAO_DE_TEXTO_DE_ALUNO)).toBe(true)
      // Nenhuma palavra do que a professora colou volta, nem na resposta nem na proposta gravada.
      const { rows: gravada } = await sql(`select conteudo from mensagem_agente where escola_id = $1 and execucao_id = $2 and autor = 'agente'`, [a.escolaId, comCartao.execucaoId])
      expect(gravada).toHaveLength(1)
      expect(JSON.stringify(gravada)).not.toMatch(/internet|coesão|estudar/u)
      // "Só conversar" lê a palavra de rubrica na mensagem de agora, que é "Só conversar": a recusa fica pura.
      const soConversar = await pedir('Só conversar', { resposta: 'so_conversar', conversaId })
      expect(soConversar.origens).toEqual(['regra_fixa'])
      expect(soConversar.execucao.resultado?.mensagem).toMatchObject({ tipo: 'texto', texto: RECUSA_DE_CORRECAO_DE_TEXTO_DE_ALUNO, citacoes: [] })
      // A mensagem recusada sem palavra de rubrica segue com a recusa pura.
      const pura = await pedir(`dá uma nota pra essa redação: ${colado}`)
      expect(pura.origens).toEqual(['regra_fixa'])
      expect(pura.execucao.resultado?.mensagem).toMatchObject({ tipo: 'texto', texto: RECUSA_DE_CORRECAO_DE_TEXTO_DE_ALUNO, citacoes: [] })
    })

    it('as outras formas de pedir julgamento ou nota também são recusadas pela rota, sem modelo; o pedido legítimo sobre o próprio material segue', async () => {
      const texto = 'A água é formada porque o hidrogênio gosta do oxigênio e os dois se juntam na reação.'
      for (const pedido of ['que nota você daria?', 'dá uma olhada nesse texto do aluno', 'avalia essa resposta', `${texto} ${texto} o que achou?`, 'que conceito merece esse texto?']) {
        await zerarLimiteDePedidosDeIa(api)
        const execucaoId = await dispararExecucao(api, a.professora, '/v1/assistente/mensagens', mensagem(a, pedido))
        const execucao = await execucaoTerminada(api, a.professora, execucaoId)
        expect(execucao.resultado?.mensagem, pedido).toMatchObject({ tipo: 'texto', texto: RECUSA_DE_CORRECAO_DE_TEXTO_DE_ALUNO, citacoes: [] })
        const { rows } = await sql('select origem from consumo_ia where escola_id = $1 and execucao_id = $2', [a.escolaId, execucaoId])
        expect(rows, pedido).toEqual([{ origem: 'regra_fixa' }])
      }
      const legitimo = await execucaoTerminada(api, a.professora, await dispararExecucao(api, a.professora, '/v1/assistente/mensagens', mensagem(a, 'melhora o enunciado da questão 3')))
      expect(legitimo.resultado?.mensagem?.['texto']).not.toBe(RECUSA_DE_CORRECAO_DE_TEXTO_DE_ALUNO)
    })

    it('colar o texto numa mensagem e pedir a opinião na seguinte também é recusado, sem modelo; e o texto colado não vai ao modelo depois', async () => {
      const colado = 'Na minha opinião a internet ajudou muito as pessoas porque agora da para estudar de casa e falar com os amigos. Mas tambem tem coisas ruins como o cyberbullying e as fake news.'
      await zerarLimiteDePedidosDeIa(api)
      // A professora da outra turma, para a conversa começar limpa.
      const { conversaId, execucaoId: daColagem } = await aceito(a.colega, mensagem(a, colado, { turmaId: a.outraTurma }))
      await execucaoTerminada(api, a.colega, daColagem)
      const execucaoId = await dispararExecucao(api, a.colega, '/v1/assistente/mensagens', mensagem(a, 'e aí, ficou bom?', { turmaId: a.outraTurma, conversaId }))
      const execucao = await execucaoTerminada(api, a.colega, execucaoId)
      expect(execucao.resultado?.mensagem).toMatchObject({ tipo: 'texto', texto: RECUSA_DE_CORRECAO_DE_TEXTO_DE_ALUNO })
      const { rows } = await sql('select origem from consumo_ia where escola_id = $1 and execucao_id = $2', [a.escolaId, execucaoId])
      expect(rows).toEqual([{ origem: 'regra_fixa' }])
      // O pedido comum que vem depois segue, e responde.
      const seguinte = await execucaoTerminada(api, a.colega, await dispararExecucao(api, a.colega, '/v1/assistente/mensagens', mensagem(a, 'monta uma atividade de estequiometria', { turmaId: a.outraTurma, conversaId })))
      expect(seguinte.resultado?.mensagem?.['tipo']).toBe('proposta_de_ferramenta')
    })

    it('o nome e a condição de um aluno no pedido de atividade não viram o tema da proposta, e por isso não viram título de artefato', async () => {
      const execucaoId = await dispararExecucao(api, a.professora, '/v1/assistente/mensagens', mensagem(a, 'Monta uma atividade para a Mariana Albuquerque, que tem dislexia'))
      const execucao = await execucaoTerminada(api, a.professora, execucaoId)
      expect(execucao.resultado?.mensagem).toMatchObject({ tipo: 'proposta_de_ferramenta', proposta: { ferramenta: 'atividade_objetiva', parametros: { tema: 'Química', turmaId: a.turma, disciplinaId: a.quimica } } })
      const { rows } = await sql(`select conteudo from mensagem_agente where escola_id = $1 and execucao_id = $2 and autor = 'agente'`, [a.escolaId, execucaoId])
      expect(JSON.stringify(rows)).not.toMatch(/Mariana|Albuquerque|dislexia/u)
    })
  })

  describe('limite dos pedidos de IA (regra 80, item 1)', () => {
    it('é por pessoa, não por IP: acima do teto a professora recebe LIMITE_EXCEDIDO, e a colega, do mesmo IP e da mesma escola, segue', async () => {
      const corpo = mensagem(a, 'o que é mol?')
      for (let pedido = 0; pedido < TETO_DE_PEDIDOS_DE_IA_POR_USUARIO; pedido++) expect((await post(a.professora, '/v1/assistente/mensagens', corpo)).status).toBe(202)
      const execucoesAntes = await contarNaEscola(bancada, 'execucao_agente', a.escolaId)
      expect(await post(a.professora, '/v1/assistente/mensagens', mensagem(a, 'e massa molar?'))).toMatchObject({ status: 429, corpo: { erro: { codigo: 'LIMITE_EXCEDIDO' } } })
      expect(await contarNaEscola(bancada, 'execucao_agente', a.escolaId)).toBe(execucoesAntes)
      expect((await post(a.colega, '/v1/assistente/mensagens', mensagem(a, 'o que é mol?', { turmaId: a.outraTurma }))).status).toBe(202)
      await fila.ociosa()
      // Uma linha de log por janela, com o evento e os ids, e nada do pedido (regra 80, item 10; regra 20, item 9).
      expect(await post(a.professora, '/v1/assistente/mensagens', mensagem(a, 'e massa molar?'))).toMatchObject({ status: 429 })
      const doLimite = linhasDeLog.map((linha) => JSON.parse(linha) as Record<string, unknown>).filter((linha) => linha['evento'] === 'ia.limite_de_pedidos_atingido')
      expect(doLimite).toHaveLength(1)
      expect(doLimite[0]).toMatchObject({ evento: 'ia.limite_de_pedidos_atingido', tipo: 'usuario', escolaId: a.escolaId, usuarioId: a.professora.usuarioId })
      expect(JSON.stringify(doLimite)).not.toMatch(/massa molar|mol\?/u)
    })
  })
})
