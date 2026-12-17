import { type LLMProvider } from '@educa/core'
import { QUESTOES_PADRAO_POR_ATIVIDADE, conteudoDeAtividadeSchema, artefatoResponseSchema, listaDeArtefatosResponseSchema, listaDeEntregasResponseSchema, timeResponseSchema, type ChaveDeFuncao, type ConteudoDeAtividade } from '@educa/shared'
import { randomUUID } from 'node:crypto'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest'
import { normalizarTexto, textoDaPagina } from '../../../../tools/demonstracao/conteudo-estequiometria.ts'
import { extrairTextoPorPagina } from '../../../../tools/demonstracao/extrair-texto.ts'
import { MedidorDeTeste } from '../../../../tools/testes/metricas.ts'
import { chamar, type TestApi, type RespostaHttp } from '../../test/test-api.js'
import { FilaDeIa } from '../../test/fila-de-ia.fixture.js'
import {
  comoPessoa,
  contarNaEscola,
  copiarArtefatoParaOAnoAnterior,
  dispararExecucao,
  enviarMaterialDeDemonstracao,
  execucaoTerminada,
  montarAnoAnterior,
  montarEscolaComAssistente,
  NOME_DA_PROFESSORA_DE_TESTE,
  NOME_DO_ALUNO_DE_TESTE,
  vincularProfessor,
  zerarLimiteDePedidosDeIa,
  type EscolaComAssistente,
} from '../../test/escola-assistente.fixture.js'
import { corrigirGabaritoNoBanco, criarAtividade } from '../../test/atividade.fixture.js'
import { enviarEdicaoDeMaterial, enviarMaterial, esperarExtracao, registrarLicencaDeTeste, variacaoDoPdf } from '../../test/material.fixture.js'
import { SessaoFixtures, type TestSessao } from '../../test/sessao.fixture.js'
import { IaRequestRateLimit } from '../assistente/ai-request-rate-limit.js'
import { TrechoSearch } from '../material/trecho-search.js'
import { ArtefatoRepository } from './artefato.repository.js'
import { ArtefatoService } from './artefato.service.js'
import { ExportacaoDoPdf } from './exportacao-do-pdf.js'
import { DURACAO_PADRAO_DO_PLANO_DE_AULA_MIN } from './ferramentas.command.js'
import { FerramentasService } from './ferramentas.service.js'
import { AVISO_DE_IA_NO_PDF, AVISO_DE_IA_NO_RASCUNHO, MARCA_DE_RASCUNHO } from './pdf-do-artefato.js'

/**
 * As ferramentas e o artefato (MVP, A2), com a API montada pelo `AppModule`, o Postgres do compose de teste, o material
 * de demonstração enviado pela rota da coordenação e o adaptador falso de IA. Onde o teste precisa de uma saída que o
 * adaptador falso não dá (página que não foi entregue, gabarito trocado), o service roda com um provedor de mentira
 * atrás do mesmo agendador, do mesmo executor e do mesmo banco.
 *
 * Em cada caso de isolamento, a outra escola (ou a colega) tem o artefato que a consulta alcançaria sem a cláusula de
 * escopo do repository (regra 10, item 5).
 */
describe('ferramentas e artefato', () => {
  const bancada = new SessaoFixtures()
  const medidor = new MedidorDeTeste()
  const linhasDeLog: string[] = []
  let api: TestApi
  let fila: FilaDeIa
  let a: EscolaComAssistente
  let b: EscolaComAssistente
  /** A atividade objetiva que a professora de A gerou, e a que a de B gerou. */
  let atividadeDeA: string
  let atividadeDeB: string

  const sql = (texto: string, valores: unknown[] = []) => bancada.pool.query(texto, valores)
  const pedir = async (sessao: TestSessao, metodo: string, caminho: string, corpo?: unknown): Promise<RespostaHttp> => chamar(api.url, metodo, caminho, await sessao.tokenNovo(), corpo)
  const get = (sessao: TestSessao, caminho: string) => pedir(sessao, 'GET', caminho)
  const parametros = (escola: EscolaComAssistente, tema: string, extra: Record<string, unknown> = {}) => ({ turmaId: escola.turma, disciplinaId: escola.quimica, tema, ...extra })
  const artefatoDe = async (sessao: TestSessao, id: string) => artefatoResponseSchema.parse((await get(sessao, `/v1/artefatos/${id}`)).corpo)
  const suspender = (escola: EscolaComAssistente, funcao: ChaveDeFuncao) => sql('insert into suspensao_de_funcao (escola_id, funcao, suspensa_por) values ($1, $2, $3)', [escola.escolaId, funcao, escola.coordenacao.usuarioId])
  const retomar = (escola: EscolaComAssistente, funcao: ChaveDeFuncao) =>
    sql('update suspensao_de_funcao set retomada_em = greatest(now(), suspensa_em), retomada_por = $3 where escola_id = $1 and funcao = $2 and retomada_em is null', [escola.escolaId, funcao, escola.coordenacao.usuarioId])
  /** Sem espaço nenhum: a quebra de linha do PDF cai onde a largura da página manda. */
  const semEspaco = (texto: string) => texto.replace(/\s+/gu, '')
  const semId = (resposta: RespostaHttp) => ({ status: resposta.status, codigo: resposta.corpo.erro?.codigo })

  async function gerar(escola: EscolaComAssistente, ferramenta: string, tema: string, extra: Record<string, unknown> = {}): Promise<string> {
    const execucao = await execucaoTerminada(api, escola.professora, await dispararExecucao(api, escola.professora, `/v1/ferramentas/${ferramenta}/gerar`, parametros(escola, tema, extra)))
    if (execucao.estado !== 'concluida' || execucao.resultado?.artefatoId === undefined) throw new Error(`a geração não concluiu: ${execucao.erro ?? execucao.estado}`)
    return execucao.resultado.artefatoId
  }

  /** O PDF como o navegador o recebe: os bytes e os cabeçalhos. */
  async function baixarPdf(sessao: TestSessao, id: string): Promise<{ status: number; tipo: string | null; disposicao: string | null; cache: string | null; bytes: Uint8Array }> {
    const resposta = await fetch(`${api.url}/v1/artefatos/${id}/pdf`, { headers: { Authorization: `Bearer ${await sessao.tokenNovo()}` } })
    return { status: resposta.status, tipo: resposta.headers.get('content-type'), disposicao: resposta.headers.get('content-disposition'), cache: resposta.headers.get('cache-control'), bytes: new Uint8Array(await resposta.arrayBuffer()) }
  }

  /** Os services atrás de um modelo de mentira no worker, com o agendador, a suspensão e o banco de verdade. */
  function comProvedor(gerarSaida: (pedido: { entrada: unknown; execucaoId?: string }) => Promise<unknown>, antesDeRodar?: Promise<void>) {
    fila.comModelo(async (pedido) => ({ saida: await gerarSaida(pedido as { entrada: unknown; execucaoId?: string }), medicao: {} }))
    // `antesDeRodar` segura o começo da execução até o teste liberar: é o intervalo entre o `202` e a execução.
    if (antesDeRodar !== undefined) void antesDeRodar.then(fila.segurar())
    const agendador = fila.agendador()
    const limite = api.app.get(IaRequestRateLimit)
    return { ferramentas: new FerramentasService(bancada.banco, agendador, limite, api.app.get(TrechoSearch)), artefatos: new ArtefatoService(bancada.banco, agendador, limite, api.app.get(ExportacaoDoPdf)) }
  }
  const falso = () => fila.falso()

  beforeAll(async () => {
    fila = await FilaDeIa.subir(medidor.medidor, {}, linhasDeLog)
    api = fila.api
    a = await montarEscolaComAssistente(api, bancada)
    b = await montarEscolaComAssistente(api, bancada)
    atividadeDeA = await gerar(a, 'atividade_objetiva', 'reagente limitante e reagente em excesso', { quantidade: 4 })
    atividadeDeB = await gerar(b, 'atividade_objetiva', 'reagente limitante', { quantidade: 3 })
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

  describe('A2 de ponta a ponta', () => {
    it('a professora pede no chat, aceita a proposta, gera a atividade com a página citada, exporta o PDF, pede a versão adaptada, que nasce pendente, e aprova', async () => {
      // 1. O pedido no chat vira a pergunta "quer abrir a ferramenta?", com os parâmetros para o cartão.
      const conversa = await execucaoTerminada(api, a.professora, await dispararExecucao(api, a.professora, '/v1/assistente/mensagens', { texto: 'monta uma atividade de estequiometria', turmaId: a.turma, disciplinaId: a.quimica }))
      const proposta = conversa.resultado?.mensagem?.['proposta'] as { ferramenta: string; parametros: Record<string, unknown> }
      expect(proposta.ferramenta).toBe('atividade_objetiva')

      // 2. Ela aceita: o cartão manda os parâmetros da proposta para a mesma rota da ferramenta.
      const geracao = await execucaoTerminada(api, a.professora, await dispararExecucao(api, a.professora, `/v1/ferramentas/${proposta.ferramenta}/gerar`, proposta.parametros))
      expect(geracao).toMatchObject({ estado: 'concluida', resultado: { tipo: 'artefato', entregaId: null } })
      const artefatoId = geracao.resultado?.artefatoId ?? ''
      const artefato = await artefatoDe(a.professora, artefatoId)
      expect(artefato).toMatchObject({ tipo: 'atividade_objetiva', turmaId: a.turma, disciplinaId: a.quimica, origemId: null, adaptacao: null, entrega: null, versoesAdaptadas: [], aplicacoes: [] })
      const conteudo = conteudoDeAtividadeSchema.parse(artefato.conteudo)
      expect(conteudo.questoes).toHaveLength(5)
      // Toda questão cita o material da escola, e o trecho citado está mesmo na página citada.
      for (const questao of conteudo.questoes) {
        expect(questao.citacao.materialId).toBe(a.materialId)
        expect(normalizarTexto(textoDaPagina(questao.citacao.pagina))).toContain(normalizarTexto(questao.citacao.trecho).replace(/…$/u, ''))
        expect(questao.alternativas).toHaveLength(4)
      }
      // O artefato é rascunho da professora: não nasce com entrega, e nada foi a aluno nenhum.
      expect(await contarNaEscola(bancada, 'entrega', a.escolaId, `artefato_id = '${artefatoId}'`)).toBe(0)

      // 3. O PDF: as questões e o gabarito, o aviso de IA, e nenhum nome de pessoa nem de turma.
      const pdf = await baixarPdf(a.professora, artefatoId)
      expect(pdf).toMatchObject({ status: 200, tipo: 'application/pdf', cache: 'no-store' })
      expect(pdf.disposicao).toMatch(/^attachment; filename="[a-z0-9-]+\.pdf"$/u)
      const paginas = (await extrairTextoPorPagina(pdf.bytes)).map(normalizarTexto)
      const texto = paginas.join(' ')
      expect(texto).toContain(normalizarTexto(AVISO_DE_IA_NO_PDF))
      conteudo.questoes.forEach((questao, indice) => {
        expect(semEspaco(texto)).toContain(semEspaco(`${String(indice + 1)}. ${questao.enunciado}`))
        expect(texto).toContain(`p. ${String(questao.citacao.pagina)}`)
      })
      expect(paginas.at(-1)).toContain('Gabarito')
      expect(paginas.slice(0, -1).join(' ')).not.toContain('Gabarito')
      for (const proibido of [NOME_DA_PROFESSORA_DE_TESTE, NOME_DO_ALUNO_DE_TESTE, 'Pessoa sintética', '2ºB', '2ºC']) expect(texto).not.toContain(proibido)
      expect(texto).not.toMatch(/[�₀-₉→]/u)

      // 4. A versão adaptada: só os tipos e o tempo extra. Nasce com a entrega pendente, e ninguém decidiu por ela.
      const adaptacao = await execucaoTerminada(api, a.professora, await dispararExecucao(api, a.professora, `/v1/artefatos/${artefatoId}/adaptar`, { tipos: ['fonte_ampliada', 'tempo_adicional'], tempoExtraPercentual: 25 }))
      expect(adaptacao).toMatchObject({ estado: 'concluida', resultado: { tipo: 'artefato' } })
      const adaptadaId = adaptacao.resultado?.artefatoId ?? ''
      const entregaId = adaptacao.resultado?.entregaId ?? ''
      const adaptada = await artefatoDe(a.professora, adaptadaId)
      expect(adaptada).toMatchObject({ origemId: artefatoId, turmaId: a.turma, adaptacao: { tipos: ['fonte_ampliada', 'tempo_adicional'], tempoExtraPercentual: 25 }, entrega: { id: entregaId, estado: 'pendente', decididaEm: null } })
      const questoesAdaptadas = conteudoDeAtividadeSchema.parse(adaptada.conteudo).questoes
      expect(questoesAdaptadas.map((questao) => [questao.gabarito, questao.habilidade, questao.citacao])).toEqual(conteudo.questoes.map((questao) => [questao.gabarito, questao.habilidade, questao.citacao]))
      expect((await artefatoDe(a.professora, artefatoId)).versoesAdaptadas.map((versao) => [versao.id, versao.entrega?.estado])).toEqual([[adaptadaId, 'pendente']])
      const { rows: pendente } = await sql('select estado, funcao, tipo, turma_id, decidida_por, decidida_em from entrega where id = $1', [entregaId])
      expect(pendente).toEqual([{ estado: 'pendente', funcao: 'adaptacao', tipo: 'versao_adaptada', turma_id: a.turma, decidida_por: null, decidida_em: null }])
      // Pendente, a versão não chega à turma: o banco recusa a aplicação.
      await expect(sql('insert into atividade_aplicada (escola_id, ano_letivo_id, turma_id, artefato_id, avaliativa, aplicada_por) values ($1, $2, $3, $4, false, $5)', [a.escolaId, a.anoLetivoId, a.turma, adaptadaId, a.professora.usuarioId])).rejects.toThrow()

      // 5. Ela aprova: a entrega passa a ter autor e data.
      const decisao = await pedir(a.professora, 'POST', `/v1/entregas/${entregaId}/decidir`, { decisao: 'aprovar' })
      expect(decisao).toMatchObject({ status: 200, corpo: { id: entregaId, estado: 'aprovada', artefatoId: adaptadaId, decididaPor: { id: a.professora.usuarioId, nome: NOME_DA_PROFESSORA_DE_TESTE } } })
      expect(Date.parse(String(decisao.corpo['decididaEm']))).not.toBeNaN()
      expect((await artefatoDe(a.professora, adaptadaId)).entrega).toMatchObject({ id: entregaId, estado: 'aprovada' })
      // O PDF da versão adaptada diz os tipos só na página do gabarito.
      const adaptadaEmPdf = (await extrairTextoPorPagina((await baixarPdf(a.professora, adaptadaId)).bytes)).map(normalizarTexto)
      expect(adaptadaEmPdf.at(-1)).toContain('Versão adaptada: Fonte ampliada, Tempo adicional (+25%).')
      expect(adaptadaEmPdf.slice(0, -1).join(' ')).not.toMatch(/Tempo adicional/u)
    })

    it('o plano de aula sai com a duração padrão da aula, as etapas com a página citada, e as habilidades do catálogo da disciplina', async () => {
      const plano = await artefatoDe(a.professora, await gerar(a, 'plano_de_aula', 'reagente limitante'))
      expect(plano.tipo).toBe('plano_de_aula')
      if (plano.conteudo.tipo !== 'plano_de_aula') throw new Error('tipo inesperado')
      expect(plano.conteudo.duracaoMinutos).toBe(DURACAO_PADRAO_DO_PLANO_DE_AULA_MIN)
      expect(plano.conteudo.etapas.reduce((soma, etapa) => soma + etapa.minutos, 0)).toBe(50)
      expect(plano.conteudo.etapas.every((etapa) => etapa.citacao?.materialId === a.materialId)).toBe(true)
      // O catálogo próprio saiu: o plano só leva habilidade da BNCC (a união das seções citadas; vazia quando o material ainda não tem seção classificada).
      expect(plano.conteudo.habilidades.every((habilidade) => /^EM13|^EF\d{2}/u.test(habilidade.codigo))).toBe(true)
      expect(JSON.stringify(plano.conteudo)).not.toContain('QUI.EM')
      expect((await baixarPdf(a.professora, plano.id)).status).toBe(200)
    })

    it('sem material da série na disciplina, o pedido é recusado antes do 202 com SEM_MATERIAL_DA_SERIE, sem execução nem consumo; material excluído ou ainda processando não conta; o tema sem página no material que existe falha com MATERIAL_INSUFICIENTE', async () => {
      await vincularProfessor(bancada, a, a.professora.usuarioId, a.turma, a.fisica)
      const antes = await contarNaEscola(bancada, 'artefato', a.escolaId)
      const gastos = async () => [await contarNaEscola(bancada, 'execucao_agente', a.escolaId), await contarNaEscola(bancada, 'consumo_ia', a.escolaId)]
      const emFisica = () => dispararExecucao(api, a.professora, '/v1/ferramentas/atividade_objetiva/gerar', { turmaId: a.turma, disciplinaId: a.fisica, tema: 'estequiometria' })
      const recusadaEmFisica = async () => semId(await pedir(a.professora, 'POST', '/v1/ferramentas/atividade_objetiva/gerar', { turmaId: a.turma, disciplinaId: a.fisica, tema: 'estequiometria', chaveEnvio: randomUUID() }))
      const gastosAntes = await gastos()
      expect(await recusadaEmFisica()).toEqual({ status: 422, codigo: 'SEM_MATERIAL_DA_SERIE' })
      expect(await gastos()).toEqual(gastosAntes)

      // Com material em Física, gera; excluído ou voltando a `processando`, o único material da série deixa de contar e o pedido nem chega à execução.
      const deFisica = await enviarMaterialDeDemonstracao(api, a, a.fisica, 'Material sintético de Física', variacaoDoPdf())
      expect((await execucaoTerminada(api, a.professora, await emFisica())).estado).toBe('concluida')
      const depoisDeGerar = await gastos()
      await sql(`update material set estado = 'processando' where id = $1`, [deFisica])
      expect(await recusadaEmFisica()).toEqual({ status: 422, codigo: 'SEM_MATERIAL_DA_SERIE' })
      await sql(`update material set estado = 'pronto', excluido_em = now() where id = $1`, [deFisica])
      expect(await recusadaEmFisica()).toEqual({ status: 422, codigo: 'SEM_MATERIAL_DA_SERIE' })
      expect(await gastos()).toEqual(depoisDeGerar)
      // O tema sem nenhuma palavra do material que existe (o de Química) segue falhando depois do 202, como antes.
      expect((await execucaoTerminada(api, a.professora, await dispararExecucao(api, a.professora, '/v1/ferramentas/atividade_objetiva/gerar', parametros(a, 'xilofone zumbi')))).erro).toBe('MATERIAL_INSUFICIENTE')
      expect(await contarNaEscola(bancada, 'artefato', a.escolaId)).toBe(antes + 1)
    })

    it('o corpo é o contrato estrito, e ferramenta fora da lista não existe', async () => {
      const gastos = async () => [await contarNaEscola(bancada, 'execucao_agente', a.escolaId), await contarNaEscola(bancada, 'consumo_ia', a.escolaId)]
      const antes = await gastos()
      for (const extra of [{ escolaId: b.escolaId }, { professorId: a.colega.usuarioId }, { quantidade: 21 }, { aluno: 'descrição' }]) {
        expect(semId(await pedir(a.professora, 'POST', '/v1/ferramentas/atividade_objetiva/gerar', { ...parametros(a, 'mol', extra), chaveEnvio: randomUUID() }))).toEqual({ status: 400, codigo: 'ENTRADA_INVALIDA' })
      }
      for (const ferramenta of ['adaptacao', 'redacao', 'x']) {
        expect(semId(await pedir(a.professora, 'POST', `/v1/ferramentas/${ferramenta}/gerar`, { ...parametros(a, 'mol'), chaveEnvio: randomUUID() }))).toEqual({ status: 404, codigo: 'NAO_ENCONTRADO' })
      }
      // A ferramenta que existe mas não gera (`adaptacao`) e a que nem existe (`x`) respondem ao pé da letra o mesmo (regra 10, item 6).
      const resposta = async (ferramenta: string) => {
        const lida = await pedir(a.professora, 'POST', `/v1/ferramentas/${ferramenta}/gerar`, { ...parametros(a, 'mol'), chaveEnvio: randomUUID() })
        return { status: lida.status, corpo: { erro: { ...lida.corpo.erro, requisicaoId: undefined } } }
      }
      expect(await resposta('adaptacao')).toEqual(await resposta('x'))
      // O corpo fora do contrato, com uma ferramenta que não existe, dá o erro do corpo, o último parâmetro (onda-1a.md T1, 17.0).
      expect(semId(await pedir(a.professora, 'POST', '/v1/ferramentas/x/gerar', { ...parametros(a, 'mol', { escolaId: b.escolaId }), chaveEnvio: randomUUID() }))).toEqual({ status: 400, codigo: 'ENTRADA_INVALIDA' })
      // Nenhuma execução nasce e nada do orçamento de IA é consumido (a linha da tabela da 17.0: "sem execução nem consumo").
      expect(await gastos()).toEqual(antes)
    })
  })

  describe('isolamento', () => {
    it('o artefato de A não é lido, renomeado, exportado nem adaptado pela professora de B, pela colega de outra turma, pela professora de outra disciplina da mesma turma, pela coordenação nem pelo aluno: igual ao inexistente', async () => {
      const inexistente = randomUUID()
      const rotas = (id: string): [string, string, unknown?][] => [
        ['GET', `/v1/artefatos/${id}`],
        ['PATCH', `/v1/artefatos/${id}`, { titulo: 'Título trocado por quem não podia' }],
        ['GET', `/v1/artefatos/${id}/pdf`],
        ['POST', `/v1/artefatos/${id}/adaptar`, { tipos: ['fonte_ampliada'], chaveEnvio: randomUUID() }],
      ]
      const antes = [await contarNaEscola(bancada, 'execucao_agente', a.escolaId), await contarNaEscola(bancada, 'execucao_agente', b.escolaId)]
      for (const sessao of [b.professora, a.colega, a.deFisica, a.coordenacao, a.aluno]) {
        for (const [indice, [metodo, caminho, corpo]] of rotas(atividadeDeA).entries()) {
          const [, caminhoDoInexistente] = rotas(inexistente)[indice] ?? []
          const doInexistente = await pedir(sessao, metodo, caminhoDoInexistente ?? '', corpo)
          expect(semId(await pedir(sessao, metodo, caminho, corpo)), `${metodo} ${caminho}`).toEqual({ status: 404, codigo: 'NAO_ENCONTRADO' })
          expect(semId(doInexistente)).toEqual({ status: 404, codigo: 'NAO_ENCONTRADO' })
        }
      }
      expect((await artefatoDe(a.professora, atividadeDeA)).titulo).not.toBe('Título trocado por quem não podia')
      expect([await contarNaEscola(bancada, 'execucao_agente', a.escolaId), await contarNaEscola(bancada, 'execucao_agente', b.escolaId)]).toEqual(antes)
      // No repository: com o id certo e o contexto errado, nada; com o contexto da dona, o artefato.
      for (const [escola, sessao] of [[b, b.professora], [a, a.colega], [a, a.deFisica]] as const) {
        expect(await comoPessoa(escola, sessao, 'professor', () => new ArtefatoRepository(bancada.banco).porId(atividadeDeA))).toBeUndefined()
        expect(await comoPessoa(escola, sessao, 'professor', () => new ArtefatoRepository(bancada.banco).renomear(atividadeDeA, 'Outro'))).toBe(false)
        expect(await comoPessoa(escola, sessao, 'professor', () => new ArtefatoRepository(bancada.banco).versoesAdaptadas(atividadeDeA))).toEqual([])
      }
      expect((await comoPessoa(a, a.professora, 'professor', () => new ArtefatoRepository(bancada.banco).porId(atividadeDeA)))?.id).toBe(atividadeDeA)
      // O título do material de B não sai no PDF de A, nem que a citação apontasse para ele.
      expect(await comoPessoa(a, a.professora, 'professor', () => new ArtefatoRepository(bancada.banco).fontesDosMateriais([a.materialId, b.materialId]))).toEqual(
        new Map([[a.materialId, { titulo: 'Química 2 — Capítulo 7: Estequiometria', edicao: null, substituido: false }]]),
      )
    })

    it('a listagem traz só os artefatos das turmas da professora, paginados, e o filtro de turma não abre a turma dos outros', async () => {
      const listar = async (sessao: TestSessao, consulta = '') => listaDeArtefatosResponseSchema.parse((await get(sessao, `/v1/artefatos${consulta}`)).corpo)
      const deA = await listar(a.professora)
      expect(deA.itens.map((item) => item.id)).toContain(atividadeDeA)
      expect(deA.itens.map((item) => item.id)).not.toContain(atividadeDeB)
      expect(deA.itens.every((item) => item.turmaId === a.turma)).toBe(true)
      expect(Object.keys(deA.itens[0] ?? {}).sort()).toEqual(['adaptacao', 'criadoEm', 'disciplinaId', 'entrega', 'escritoAMao', 'id', 'origemId', 'tipo', 'titulo', 'turmaId'])
      expect((await listar(a.colega)).itens).toEqual([])
      expect((await listar(a.colega, `?turmaId=${a.turma}`)).itens).toEqual([])
      // A professora de Física do 2ºB vê os artefatos de Física da turma, e nenhum de Química: a disciplina é a do artefato.
      expect(deA.itens.map((item) => item.disciplinaId)).toContain(a.fisica)
      for (const consulta of ['', `?turmaId=${a.turma}`]) {
        const deFisica = (await listar(a.deFisica, consulta)).itens
        expect(deFisica.length).toBeGreaterThan(0)
        expect(deFisica.every((item) => item.disciplinaId === a.fisica)).toBe(true)
        expect(deFisica.map((item) => item.id)).not.toContain(atividadeDeA)
      }
      expect((await listar(b.professora, `?turmaId=${a.turma}`)).itens).toEqual([])
      expect((await listar(b.professora)).itens.map((item) => item.id)).toContain(atividadeDeB)
      // Do mais novo para o mais antigo, uma página por vez.
      const primeira = await listar(a.professora, '?limite=2')
      expect(primeira.itens.map((item) => item.id)).toEqual(deA.itens.slice(0, 2).map((item) => item.id))
      expect(primeira.proxima).toBe(primeira.itens[1]?.id)
      expect((await listar(a.professora, `?limite=2&pagina=${primeira.proxima ?? ''}`)).itens.map((item) => item.id)).toEqual(deA.itens.slice(2, 4).map((item) => item.id))
      for (const sessao of [a.coordenacao, a.aluno]) expect(semId(await get(sessao, '/v1/artefatos'))).toEqual({ status: 404, codigo: 'NAO_ENCONTRADO' })
      expect(semId(await get(a.professora, `/v1/artefatos?escolaId=${b.escolaId}`))).toEqual({ status: 400, codigo: 'ENTRADA_INVALIDA' })
    })

    it('gerar para a turma da colega, para a turma de outra escola ou para a disciplina sem vínculo responde como o inexistente, e nada é gravado', async () => {
      const antes = await contarNaEscola(bancada, 'execucao_agente', a.escolaId)
      for (const alvo of [{ turmaId: a.outraTurma }, { turmaId: b.turma, disciplinaId: b.quimica }, { turmaId: randomUUID() }, { disciplinaId: randomUUID() }]) {
        expect(semId(await pedir(a.professora, 'POST', '/v1/ferramentas/atividade_objetiva/gerar', { ...parametros(a, 'mol', alvo), chaveEnvio: randomUUID() }))).toEqual({ status: 404, codigo: 'NAO_ENCONTRADO' })
      }
      // A disciplina existe na escola, a turma é dela, e o vínculo é em outra disciplina: Física, para quem só dá Química.
      for (const [escola, sessao, turmaId] of [[b, b.professora, b.turma], [a, a.colega, a.outraTurma]] as const) {
        const antesDela = await contarNaEscola(bancada, 'execucao_agente', escola.escolaId)
        expect(semId(await pedir(sessao, 'POST', '/v1/ferramentas/atividade_objetiva/gerar', { turmaId, disciplinaId: escola.fisica, tema: 'mol', chaveEnvio: randomUUID() }))).toEqual({ status: 404, codigo: 'NAO_ENCONTRADO' })
        expect(semId(await pedir(sessao, 'POST', '/v1/ferramentas/plano_de_aula/gerar', { turmaId, disciplinaId: escola.fisica, tema: 'mol', chaveEnvio: randomUUID() }))).toEqual({ status: 404, codigo: 'NAO_ENCONTRADO' })
        expect(await contarNaEscola(bancada, 'execucao_agente', escola.escolaId)).toBe(antesDela)
      }
      for (const sessao of [a.coordenacao, a.aluno]) {
        expect(semId(await pedir(sessao, 'POST', '/v1/ferramentas/atividade_objetiva/gerar', { ...parametros(a, 'mol'), chaveEnvio: randomUUID() }))).toEqual({ status: 404, codigo: 'NAO_ENCONTRADO' })
      }
      expect(await contarNaEscola(bancada, 'execucao_agente', a.escolaId)).toBe(antes)
    })

    it('o artefato do ano letivo anterior não aparece no ano em curso, nem com vínculo confirmado naquele ano: a resposta é a do inexistente', async () => {
      const anterior = await montarAnoAnterior(bancada, b)
      const de2025 = await copiarArtefatoParaOAnoAnterior(bancada, b, anterior, atividadeDeB)
      for (const id of [de2025.artefatoId, de2025.adaptadaId]) {
        for (const [metodo, caminho, corpo] of [
          ['GET', `/v1/artefatos/${id}`],
          ['PATCH', `/v1/artefatos/${id}`, { titulo: 'Título de 2025 trocado em 2026' }],
          ['GET', `/v1/artefatos/${id}/pdf`],
          ['POST', `/v1/artefatos/${id}/adaptar`, { tipos: ['fonte_ampliada'], chaveEnvio: randomUUID() }],
        ] as const) {
          expect(semId(await pedir(b.professora, metodo, caminho, corpo)), `${metodo} ${caminho}`).toEqual({ status: 404, codigo: 'NAO_ENCONTRADO' })
        }
        expect(await comoPessoa(b, b.professora, 'professor', () => new ArtefatoRepository(bancada.banco).porId(id))).toBeUndefined()
      }
      const lista = listaDeArtefatosResponseSchema.parse((await get(b.professora, '/v1/artefatos?limite=100')).corpo).itens
      expect(lista.map((item) => item.id)).toContain(atividadeDeB)
      expect(lista.some((item) => [de2025.artefatoId, de2025.adaptadaId].includes(item.id) || item.turmaId === anterior.turmaId)).toBe(false)
      expect(listaDeArtefatosResponseSchema.parse((await get(b.professora, `/v1/artefatos?turmaId=${anterior.turmaId}`)).corpo).itens).toEqual([])
      expect(await comoPessoa(b, b.professora, 'professor', () => new ArtefatoRepository(bancada.banco).versoesAdaptadas(de2025.artefatoId))).toEqual([])
      const { rows } = await sql('select titulo from artefato where id = $1', [de2025.artefatoId])
      expect((rows[0] as { titulo: string }).titulo).not.toBe('Título de 2025 trocado em 2026')
      // Gerar para a turma de 2025 também responde como o inexistente: a turma do pedido é do ano em curso.
      expect(semId(await pedir(b.professora, 'POST', '/v1/ferramentas/atividade_objetiva/gerar', { turmaId: anterior.turmaId, disciplinaId: b.quimica, tema: 'mol', chaveEnvio: randomUUID() }))).toEqual({ status: 404, codigo: 'NAO_ENCONTRADO' })
    })

    it('quem perdeu o vínculo depois do 202 não recebe o artefato: a execução confere de novo ao rodar', async () => {
      let liberar = (): void => undefined
      let chamadasAoModelo = 0
      const servicos = comProvedor(
        async () => {
          chamadasAoModelo += 1
          return {}
        },
        new Promise<void>((resolver) => (liberar = resolver)),
      )
      await vincularProfessor(bancada, a, a.colega.usuarioId, a.turma, a.quimica)
      const antes = await contarNaEscola(bancada, 'artefato', a.escolaId)
      // O vínculo acaba entre o `202` e a execução.
      const { execucaoId } = await comoPessoa(a, a.colega, 'professor', () => servicos.ferramentas.generate('atividade_objetiva', { ...parametros(a, 'mol'), chaveEnvio: randomUUID() }))
      await sql(`update vinculo set estado = 'encerrado', motivo_encerramento = 'realocacao', encerrado_em = now() where escola_id = $1 and usuario_id = $2 and turma_id = $3`, [a.escolaId, a.colega.usuarioId, a.turma])
      liberar()
      expect(chamadasAoModelo).toBe(0)
      expect(await execucaoTerminada(api, a.colega, execucaoId)).toMatchObject({ estado: 'falhou', erro: 'NAO_ENCONTRADO' })
      // Nada do material foi ao modelo, e nenhum artefato nasceu.
      expect(chamadasAoModelo).toBe(0)
      expect(await contarNaEscola(bancada, 'artefato', a.escolaId)).toBe(antes)
    })
  })

  describe('o comando das ferramentas e da adaptação relê a execução pelo id (X6, 1.0)', () => {
    /** O modelo de mentira que guarda as entradas, com o executor segurando a execução até `liberar()`: é o intervalo entre o `202` e o `preparar`. */
    function comModelo() {
      let liberar = (): void => undefined
      const entradas: Record<string, unknown>[] = []
      const servicos = comProvedor(
        async (pedido) => {
          entradas.push(pedido.entrada as Record<string, unknown>)
          return {}
        },
        new Promise<void>((resolver) => (liberar = resolver)),
      )
      return { ...servicos, liberar, entradas }
    }
    const tema = (escola: EscolaComAssistente, tema: string) => ({ ...parametros(escola, tema), chaveEnvio: randomUUID() })

    it('a atividade e o plano saem pelos parâmetros gravados com a execução, e não pelos do corpo do pedido', async () => {
      for (const [ferramenta, campo] of [['atividade_objetiva', 'tema'], ['plano_de_aula', 'tema']] as const) {
        const { ferramentas, liberar, entradas } = comModelo()
        const { execucaoId } = await comoPessoa(a, a.professora, 'professor', () => ferramentas.generate(ferramenta, tema(a, 'reagente limitante')))
        await sql(`update execucao_agente set entrada = jsonb_set(entrada, '{parametros,tema}', '"reagente em excesso"') where id = $1`, [execucaoId])
        liberar()
        await execucaoTerminada(api, a.professora, execucaoId)
        expect(entradas, ferramenta).toHaveLength(1)
        expect(entradas[0]?.[campo], ferramenta).toBe('reagente em excesso')
      }
    })

    it('a adaptação sai pelos tipos gravados com a execução, e o artefato vem do gravado, relido no alcance', async () => {
      const { artefatos, liberar, entradas } = comModelo()
      const { execucaoId } = await comoPessoa(a, a.professora, 'professor', () => artefatos.adaptar(atividadeDeA, { tipos: ['fonte_ampliada'], chaveEnvio: randomUUID() }))
      await sql(`update execucao_agente set entrada = jsonb_set(entrada, '{tipos}', '["tempo_adicional"]') where id = $1`, [execucaoId])
      liberar()
      await execucaoTerminada(api, a.professora, execucaoId)
      expect(entradas).toHaveLength(1)
      expect(entradas[0]).toMatchObject({ adaptacao: { tipos: ['tempo_adicional'] } })
    })

    it('a entrada gravada que cita a turma, o artefato ou a disciplina de quem a pessoa não alcança, lida no contexto da A, é NAO_ENCONTRADO: nada da B é lido, nada vai ao modelo, e não há consumo', async () => {
      const busca = vi.spyOn(fila.trechos, 'find')
      try {
        const casos = [
          { rotulo: 'turma da B', pedir: (s: ReturnType<typeof comModelo>) => s.ferramentas.generate('atividade_objetiva', tema(a, 'reagente limitante')), mexer: `jsonb_set(jsonb_set(entrada, '{parametros,turmaId}', to_jsonb($2::text)), '{parametros,disciplinaId}', to_jsonb($3::text))`, valores: [b.turma, b.quimica] },
          { rotulo: 'disciplina da B', pedir: (s: ReturnType<typeof comModelo>) => s.ferramentas.generate('plano_de_aula', tema(a, 'reagente limitante')), mexer: `jsonb_set(entrada, '{parametros,disciplinaId}', to_jsonb($2::text))`, valores: [b.fisica] },
          { rotulo: 'artefato da B', pedir: (s: ReturnType<typeof comModelo>) => s.artefatos.adaptar(atividadeDeA, { tipos: ['fonte_ampliada'], chaveEnvio: randomUUID() }), mexer: `jsonb_set(entrada, '{artefatoId}', to_jsonb($2::text))`, valores: [atividadeDeB] },
        ]
        const consumoAntes = await contarNaEscola(bancada, 'consumo_ia', a.escolaId)
        for (const { rotulo, pedir: disparar, mexer, valores } of casos) {
          const servicos = comModelo()
          const { execucaoId } = await comoPessoa(a, a.professora, 'professor', () => disparar(servicos))
          busca.mockClear()
          await sql(`update execucao_agente set entrada = ${mexer} where id = $1`, [execucaoId, ...valores])
          servicos.liberar()
          expect(await execucaoTerminada(api, a.professora, execucaoId), rotulo).toMatchObject({ estado: 'falhou', erro: 'NAO_ENCONTRADO', resultado: null })
          expect(servicos.entradas, rotulo).toEqual([])
          expect(busca, rotulo).not.toHaveBeenCalled()
        }
        expect(await contarNaEscola(bancada, 'consumo_ia', a.escolaId)).toBe(consumoAntes)
      } finally {
        busca.mockRestore()
      }
    })

    it('o vínculo encerrado depois do 202, na adaptação: a execução confere de novo o alcance do artefato, e nada vai ao modelo nem vira versão ou entrega', async () => {
      const busca = vi.spyOn(fila.trechos, 'find')
      try {
        await vincularProfessor(bancada, a, a.colega.usuarioId, a.turma, a.quimica)
        const servicos = comModelo()
        const versoesAntes = await contarNaEscola(bancada, 'artefato', a.escolaId)
        const entregasAntes = await contarNaEscola(bancada, 'entrega', a.escolaId)
        // O vínculo acaba entre o `202` e a execução.
        const { execucaoId } = await comoPessoa(a, a.colega, 'professor', () => servicos.artefatos.adaptar(atividadeDeA, { tipos: ['fonte_ampliada'], chaveEnvio: randomUUID() }))
        await sql(`update vinculo set estado = 'encerrado', motivo_encerramento = 'realocacao', encerrado_em = now() where escola_id = $1 and usuario_id = $2 and turma_id = $3`, [a.escolaId, a.colega.usuarioId, a.turma])
        busca.mockClear()
        servicos.liberar()
        expect(await execucaoTerminada(api, a.colega, execucaoId)).toMatchObject({ estado: 'falhou', erro: 'NAO_ENCONTRADO', resultado: null })
        expect(servicos.entradas).toEqual([])
        expect(busca).not.toHaveBeenCalled()
        expect(await contarNaEscola(bancada, 'artefato', a.escolaId)).toBe(versoesAntes)
        expect(await contarNaEscola(bancada, 'entrega', a.escolaId)).toBe(entregasAntes)
      } finally {
        busca.mockRestore()
        await sql(`delete from vinculo where escola_id = $1 and usuario_id = $2 and turma_id = $3`, [a.escolaId, a.colega.usuarioId, a.turma])
      }
    })

    it.each([
      { origem: 'coordenacao', emTodas: null },
      { origem: 'turmma_na_escola', emTodas: false },
      { origem: 'turmma_em_todas', emTodas: true },
    ] as const)('a função suspensa depois do 202, nas três tarefas do módulo, não chega ao `preparar`: nem busca, nem modelo, nem consumo, e a execução falha com FUNCAO_SUSPENSA (origem: $origem)', async ({ emTodas }) => {
      // A da Turmma não deixa linha da coordenação; a "em todas" fica no banco compartilhado e sai quando o caso termina, mesmo falhando.
      const suspenderDaOrigem = async (funcao: ChaveDeFuncao) => {
        if (emTodas === null) return suspender(a, funcao)
        await sql("insert into suspensao_pela_turmma (escola_id, funcao, motivo, suspensa_por) values ($1, $2, 'incidente', 'operador-teste')", [emTodas ? null : a.escolaId, funcao])
      }
      const retomarDaOrigem = async (funcao: ChaveDeFuncao) => {
        if (emTodas === null) return retomar(a, funcao)
        await sql("update suspensao_pela_turmma set retomada_em = greatest(now(), suspensa_em), retomada_por = 'operador-teste' where funcao = $1 and escola_id is not distinct from $2 and retomada_em is null", [funcao, emTodas ? null : a.escolaId])
      }
      onTestFinished(async () => { await sql("delete from suspensao_pela_turmma where funcao in ('conversa_e_ferramentas', 'adaptacao') and (escola_id = $1 or escola_id is null)", [a.escolaId]) })
      const busca = vi.spyOn(fila.trechos, 'find')
      try {
        const casos = [
          { funcao: 'conversa_e_ferramentas' as const, pedir: (s: ReturnType<typeof comModelo>) => s.ferramentas.generate('atividade_objetiva', tema(a, 'reagente limitante')) },
          { funcao: 'conversa_e_ferramentas' as const, pedir: (s: ReturnType<typeof comModelo>) => s.ferramentas.generate('plano_de_aula', tema(a, 'reagente limitante')) },
          { funcao: 'adaptacao' as const, pedir: (s: ReturnType<typeof comModelo>) => s.artefatos.adaptar(atividadeDeA, { tipos: ['fonte_ampliada'], chaveEnvio: randomUUID() }) },
        ]
        const consumoAntes = await contarNaEscola(bancada, 'consumo_ia', a.escolaId)
        for (const { funcao, pedir: disparar } of casos) {
          const servicos = comModelo()
          const { execucaoId } = await comoPessoa(a, a.professora, 'professor', () => disparar(servicos))
          busca.mockClear()
          await suspenderDaOrigem(funcao)
          try {
            // A da Turmma não deixa linha da coordenação: só a tabela dela explica a recusa.
            if (emTodas !== null) expect((await sql('select 1 from suspensao_de_funcao where escola_id = $1 and retomada_em is null', [a.escolaId])).rowCount, funcao).toBe(0)
            servicos.liberar()
            expect(await execucaoTerminada(api, a.professora, execucaoId), funcao).toMatchObject({ estado: 'falhou', erro: 'FUNCAO_SUSPENSA', resultado: null })
          } finally {
            await retomarDaOrigem(funcao)
          }
          expect(servicos.entradas, funcao).toEqual([])
          expect(busca, funcao).not.toHaveBeenCalled()
        }
        expect(await contarNaEscola(bancada, 'consumo_ia', a.escolaId)).toBe(consumoAntes)
      } finally {
        busca.mockRestore()
      }
    })

    it('a Turmma suspende em todas depois do 202: a pendente da escola B, sem linha própria nem da coordenação, também falha com FUNCAO_SUSPENSA, sem modelo e sem consumo', async () => {
      onTestFinished(async () => { await sql("delete from suspensao_pela_turmma where funcao = 'conversa_e_ferramentas' and escola_id is null") })
      const consumoAntes = await contarNaEscola(bancada, 'consumo_ia', b.escolaId)
      const servicos = comModelo()
      const { execucaoId } = await comoPessoa(b, b.professora, 'professor', () => servicos.ferramentas.generate('atividade_objetiva', tema(b, 'reagente limitante')))
      await sql("insert into suspensao_pela_turmma (escola_id, funcao, motivo, suspensa_por) values (null, 'conversa_e_ferramentas', 'incidente', 'operador-teste')")
      expect((await sql('select 1 from suspensao_pela_turmma where escola_id = $1', [b.escolaId])).rowCount).toBe(0)
      servicos.liberar()

      expect(await execucaoTerminada(api, b.professora, execucaoId)).toMatchObject({ estado: 'falhou', erro: 'FUNCAO_SUSPENSA', resultado: null })
      expect(servicos.entradas).toEqual([])
      expect(await contarNaEscola(bancada, 'consumo_ia', b.escolaId)).toBe(consumoAntes)
    })

    it('sem trecho do material, o comando falha com MATERIAL_INSUFICIENTE antes do modelo: nenhuma entrada, nenhuma chamada, nenhum artefato', async () => {
      const antes = await contarNaEscola(bancada, 'artefato', a.escolaId)
      const { ferramentas, liberar, entradas } = comModelo()
      const { execucaoId } = await comoPessoa(a, a.professora, 'professor', () => ferramentas.generate('atividade_objetiva', tema(a, 'xilofone zumbi')))
      liberar()
      expect(await execucaoTerminada(api, a.professora, execucaoId)).toMatchObject({ estado: 'falhou', erro: 'MATERIAL_INSUFICIENTE', resultado: null })
      expect(entradas).toEqual([])
      expect(await contarNaEscola(bancada, 'artefato', a.escolaId)).toBe(antes)
    })

    it('a tarefa recebe os trechos na ordem do material (por material e, no mesmo material, por página), e a quantidade padrão quando a professora não pede', async () => {
      const busca = vi.spyOn(fila.trechos, 'find')
      try {
        // A busca devolve por relevância, fora de ordem: dois materiais, e páginas trocadas dentro de cada um.
        const [primeiro = '', segundo = ''] = [a.materialId, 'ffffffff-ffff-4fff-8fff-ffffffffffff'].sort()
        const trecho = (materialId: string, pagina: number) => ({ materialId, disciplinaId: a.quimica, titulo: 'Material', pagina, texto: `${materialId}:${String(pagina)}` })
        busca.mockResolvedValueOnce([trecho(segundo, 1), trecho(primeiro, 5), trecho(primeiro, 2), trecho(segundo, 9)])
        const { ferramentas, liberar, entradas } = comModelo()
        const { execucaoId } = await comoPessoa(a, a.professora, 'professor', () => ferramentas.generate('atividade_objetiva', tema(a, 'reagente limitante')))
        liberar()
        await execucaoTerminada(api, a.professora, execucaoId)
        expect(entradas).toHaveLength(1)
        expect((entradas[0]?.['trechos'] as { texto: string }[]).map((item) => item.texto)).toEqual([`${primeiro}:2`, `${primeiro}:5`, `${segundo}:1`, `${segundo}:9`])
        expect(entradas[0]?.['quantidade']).toBe(QUESTOES_PADRAO_POR_ATIVIDADE)
      } finally {
        busca.mockRestore()
      }
    })

    it('a saída da geração que não cabe no contrato, ou que traz a marca de versão adaptada, é IA_SAIDA_INVALIDA: nenhum artefato nasce', async () => {
      const antes = await contarNaEscola(bancada, 'artefato', a.escolaId)
      const saidas = [
        { rotulo: 'objeto vazio', saida: async () => ({}) },
        {
          rotulo: 'atividade com a marca de adaptação',
          saida: async (pedido: Parameters<LLMProvider['generate']>[0]) => ({ ...((await falso().generate(pedido)).saida as ConteudoDeAtividade), adaptacao: { tipos: ['fonte_ampliada'] } }),
        },
      ]
      for (const { rotulo, saida } of saidas) {
        const servicos = comProvedor((pedido) => saida(pedido as Parameters<LLMProvider['generate']>[0]))
        const { execucaoId } = await comoPessoa(a, a.professora, 'professor', () => servicos.ferramentas.generate('atividade_objetiva', tema(a, 'reagente limitante')))
        expect(await execucaoTerminada(api, a.professora, execucaoId), rotulo).toMatchObject({ estado: 'falhou', erro: 'IA_SAIDA_INVALIDA', resultado: null })
      }
      expect(await contarNaEscola(bancada, 'artefato', a.escolaId)).toBe(antes)
    })

    it('a adaptação leva ao modelo só o que foi pedido: sem tempo extra, a chave nem existe; e a saída fora do contrato é IA_SAIDA_INVALIDA', async () => {
      const { artefatos, liberar, entradas } = comModelo()
      const { execucaoId } = await comoPessoa(a, a.professora, 'professor', () => artefatos.adaptar(atividadeDeA, { tipos: ['fonte_ampliada'], chaveEnvio: randomUUID() }))
      liberar()
      expect(await execucaoTerminada(api, a.professora, execucaoId)).toMatchObject({ estado: 'falhou', erro: 'IA_SAIDA_INVALIDA', resultado: null })
      expect(entradas).toHaveLength(1)
      expect(Object.keys((entradas[0] as { adaptacao: object }).adaptacao)).toEqual(['tipos'])
    })

    it('o artefato de origem que some entre o modelo e a gravação é NAO_ENCONTRADO: nem versão adaptada nem entrega', async () => {
      const origem = await gerar(a, 'atividade_objetiva', 'reagente limitante e reagente em excesso', { quantidade: 2 })
      const antes = [await contarNaEscola(bancada, 'artefato', a.escolaId), await contarNaEscola(bancada, 'entrega', a.escolaId)]
      const servicos = comProvedor(async (pedido) => {
        await sql('delete from artefato where escola_id = $1 and id = $2', [a.escolaId, origem])
        return (await falso().generate(pedido as Parameters<LLMProvider['generate']>[0])).saida
      })
      const { execucaoId } = await comoPessoa(a, a.professora, 'professor', () => servicos.artefatos.adaptar(origem, { tipos: ['fonte_ampliada'], chaveEnvio: randomUUID() }))
      expect(await execucaoTerminada(api, a.professora, execucaoId)).toMatchObject({ estado: 'falhou', erro: 'NAO_ENCONTRADO', resultado: null })
      expect([await contarNaEscola(bancada, 'artefato', a.escolaId), await contarNaEscola(bancada, 'entrega', a.escolaId)]).toEqual(antes.map((total, indice) => (indice === 0 ? total - 1 : total)))
    })

    it('o conteúdo gravado que não lê como atividade é CONFLITO, sem execução: o que se adapta é a atividade inteira', async () => {
      const lixo = await gerar(a, 'atividade_objetiva', 'reagente limitante e reagente em excesso', { quantidade: 2 })
      await sql(`update artefato set conteudo = '{"tipo":"atividade_objetiva"}'::jsonb where escola_id = $1 and id = $2`, [a.escolaId, lixo])
      const execucoes = await contarNaEscola(bancada, 'execucao_agente', a.escolaId)
      expect(semId(await pedir(a.professora, 'POST', `/v1/artefatos/${lixo}/adaptar`, { tipos: ['fonte_ampliada'], chaveEnvio: randomUUID() }))).toEqual({ status: 409, codigo: 'CONFLITO' })
      expect(await contarNaEscola(bancada, 'execucao_agente', a.escolaId)).toBe(execucoes)
    })
  })

  /**
   * As `fontes` do artefato (ingestao-do-material, 10.0; RF11): o artefato gerado antes da troca de edição, ou da licença
   * vencer, continua citando o material que usou, com título, edição e "edição anterior"; depois do expurgo da linha, a
   * fonte vira "material da escola". Escola própria (`c`), porque os casos trocam a edição e o título do material dela, e
   * as outras `describe` leem o de `a`. Os casos andam em ordem: cada um parte do que o anterior deixou.
   */
  describe('as fontes do artefato (ingestao-do-material, 10.0; RF11)', () => {
    const TITULO = 'Química 2 — Capítulo 7: Estequiometria'
    const TITULO_DA_OUTRA = 'Título confidencial da escola D'
    const umaLinha = (texto: string): string => texto.replace(/\s+/gu, ' ').trim()
    let c: EscolaComAssistente
    let d: EscolaComAssistente
    let atividadeDeC: string
    let planoDeC: string
    /** A edição que substituiu o material de `c`, e o artefato gerado depois da troca. */
    let edicaoNova: string
    let atividadeDaEdicaoNova: string

    const fontesDe = async (sessao: TestSessao, id: string) => (await artefatoDe(sessao, id)).fontes
    const textoDoPdf = async (sessao: TestSessao, id: string) => (await extrairTextoPorPagina((await baixarPdf(sessao, id)).bytes)).map(umaLinha).join(' ')
    const tokenDaCoordenacao = async (escola: EscolaComAssistente) => ({ token: await escola.coordenacao.tokenNovo() })

    beforeAll(async () => {
      c = await montarEscolaComAssistente(api, bancada)
      d = await montarEscolaComAssistente(api, bancada)
      atividadeDeC = await gerar(c, 'atividade_objetiva', 'reagente limitante e reagente em excesso', { quantidade: 3 })
      planoDeC = await gerar(c, 'plano_de_aula', 'reagente limitante')
      // O título de `d` é outro, para o caso de isolamento ver de quem é o texto que sai.
      await sql('update material set titulo = $1 where escola_id = $2 and id = $3', [TITULO_DA_OUTRA, d.escolaId, d.materialId])
    })

    it('caminho feliz: as fontes dizem o título e a edição de cada material citado, sem repetir o material de três questões, no plano também, e o PDF diz o mesmo', async () => {
      expect(await fontesDe(c.professora, atividadeDeC)).toEqual([{ materialId: c.materialId, titulo: TITULO, edicao: null, substituido: false }])
      await sql('update material set edicao = $1 where escola_id = $2 and id = $3', ['2024', c.escolaId, c.materialId])
      const esperada = [{ materialId: c.materialId, titulo: TITULO, edicao: '2024', substituido: false }]
      expect(await fontesDe(c.professora, atividadeDeC)).toEqual(esperada)
      expect(await fontesDe(c.professora, planoDeC)).toEqual(esperada)
      expect(await textoDoPdf(c.professora, atividadeDeC)).toMatch(new RegExp(`Fonte: ${TITULO} \\(2024\\), p\\. \\d`, 'u'))
      expect(await textoDoPdf(c.professora, planoDeC)).toContain(`• ${TITULO} (2024), p.`)
      // Sem nenhum artefato aberto, o repository não devolve nada para quem não tem o que ler.
      expect(await comoPessoa(c, c.professora, 'professor', () => new ArtefatoRepository(bancada.banco).fontesDosMateriais([]))).toEqual(new Map())
    })

    it('a troca de edição: o artefato antigo segue citando a edição que usou, com "edição anterior", e a geração nova cita só a nova', async () => {
      const enviada = await enviarEdicaoDeMaterial(api, await tokenDaCoordenacao(c), c.materialId, { edicao: '2025' })
      expect(enviada.status).toBe(201)
      edicaoNova = enviada.corpo['id'] as string
      // Enquanto a nova não fica pronta, a antiga é a edição vigente: a fonte do artefato não muda.
      expect((await fontesDe(c.professora, atividadeDeC))[0]).toMatchObject({ edicao: '2024', substituido: false })
      await esperarExtracao(api)

      expect(await fontesDe(c.professora, atividadeDeC)).toEqual([{ materialId: c.materialId, titulo: TITULO, edicao: '2024', substituido: true }])
      expect(await fontesDe(c.professora, planoDeC)).toEqual([{ materialId: c.materialId, titulo: TITULO, edicao: '2024', substituido: true }])
      expect(await textoDoPdf(c.professora, atividadeDeC)).toMatch(new RegExp(`Fonte: ${TITULO} \\(2024, edição anterior\\), p\\. \\d`, 'u'))

      // A geração nova só cita a edição nova, e as fontes dela não trazem a antiga.
      atividadeDaEdicaoNova = await gerar(c, 'atividade_objetiva', 'reagente limitante e reagente em excesso', { quantidade: 3 })
      const nova = await artefatoDe(c.professora, atividadeDaEdicaoNova)
      expect(nova.conteudo.tipo === 'atividade_objetiva' && nova.conteudo.questoes.every((questao) => questao.citacao.materialId === edicaoNova)).toBe(true)
      expect(nova.fontes).toEqual([{ materialId: edicaoNova, titulo: TITULO, edicao: '2025', substituido: false }])
      const pdfDaNova = await textoDoPdf(c.professora, atividadeDaEdicaoNova)
      expect(pdfDaNova).toContain(`Fonte: ${TITULO} (2025), p.`)
      expect(pdfDaNova).not.toContain('edição anterior')
    })

    it('o expurgo da linha: a edição antiga sai, e as fontes do artefato antigo dizem "material da escola", na tela e no PDF, sem edição', async () => {
      // O que o expurgo noturno faz com a edição substituída além do prazo: apaga a linha (a FK da nova solta só `substitui_id`).
      await sql('delete from material where escola_id = $1 and id = $2', [c.escolaId, c.materialId])
      expect(await fontesDe(c.professora, atividadeDeC)).toEqual([{ materialId: c.materialId, titulo: 'material da escola', edicao: null, substituido: false }])
      expect(await textoDoPdf(c.professora, atividadeDeC)).toMatch(/Fonte: material da escola, p\. \d/u)
      // A nova edição segue com a edição dela, e agora sem `substitui_id`.
      expect(await fontesDe(c.professora, atividadeDaEdicaoNova)).toEqual([{ materialId: edicaoNova, titulo: TITULO, edicao: '2025', substituido: false }])
    })

    it('isolamento: o artefato de `c` que cita o material de `d` não ganha o título dele, nem com a linha de `d` lá; o repository só acha o material do contexto', async () => {
      // O id vem do `jsonb`, sem FK: o conteúdo cita o material de outra escola. O título de `d` é diferente do de `c`, para o texto dizer de quem veio.
      const citandoD = await gerar(c, 'atividade_objetiva', 'reagente limitante e reagente em excesso', { quantidade: 2 })
      await sql(`update artefato set conteudo = replace(conteudo::text, $1::text, $2::text)::jsonb where escola_id = $3 and id = $4`, [edicaoNova, d.materialId, c.escolaId, citandoD])
      expect((await sql('select count(*)::int as n from material where escola_id = $1 and id = $2', [d.escolaId, d.materialId])).rows).toEqual([{ n: 1 }])
      expect(await fontesDe(c.professora, citandoD)).toEqual([{ materialId: d.materialId, titulo: 'material da escola', edicao: null, substituido: false }])
      expect(await textoDoPdf(c.professora, citandoD)).toMatch(/Fonte: material da escola, p\. \d/u)
      const doContexto = await comoPessoa(c, c.professora, 'professor', () => new ArtefatoRepository(bancada.banco).fontesDosMateriais([edicaoNova, d.materialId]))
      expect([...doContexto.keys()]).toEqual([edicaoNova])
      // Só o que se pede: o material de `d` pedido sozinho não acha nada em `c`, que tem a edição nova e nenhum outro id na mão.
      expect(await comoPessoa(c, c.professora, 'professor', () => new ArtefatoRepository(bancada.banco).fontesDosMateriais([d.materialId]))).toEqual(new Map())
      // E do outro lado: no contexto de `d`, só o material de `d` é achado, e o de `c` fica de fora.
      const deD = await comoPessoa(d, d.professora, 'professor', () => new ArtefatoRepository(bancada.banco).fontesDosMateriais([edicaoNova, d.materialId]))
      expect([...deD.keys()]).toEqual([d.materialId])
    })

    it('o artefato de B no contexto de A, e quem não é o professor da turma, recebem NAO_ENCONTRADO, igual ao inexistente, sem fontes nem título', async () => {
      const inexistente = semId(await get(c.professora, `/v1/artefatos/${randomUUID()}`))
      expect(inexistente).toEqual({ status: 404, codigo: 'NAO_ENCONTRADO' })
      for (const [sessao, id] of [
        [a.professora, atividadeDeC],
        [c.colega, atividadeDeC],
        [c.deFisica, atividadeDeC],
        [c.coordenacao, atividadeDeC],
        [c.aluno, atividadeDeC],
        [c.professora, atividadeDeA],
      ] as const) {
        const resposta = await get(sessao, `/v1/artefatos/${id}`)
        expect(semId(resposta), `${id}`).toEqual(inexistente)
        expect(JSON.stringify(resposta.corpo)).not.toMatch(/fontes|Estequiometria/u)
      }
    })

    it('a professora de Física, com o vínculo de Química encerrado, perde o artefato de Química e segue com o de Física: as fontes só vêm do que ela alcança', async () => {
      // O artefato de Física: um dos de `c`, com a disciplina trocada (a citação segue sendo a do material de Química).
      const deFisica = await gerar(c, 'atividade_objetiva', 'reagente limitante e reagente em excesso', { quantidade: 2 })
      await sql('update artefato set disciplina_id = $1 where escola_id = $2 and id = $3', [c.fisica, c.escolaId, deFisica])
      await vincularProfessor(bancada, c, c.deFisica.usuarioId, c.turma, c.quimica)
      expect(await fontesDe(c.deFisica, atividadeDaEdicaoNova)).toEqual([{ materialId: edicaoNova, titulo: TITULO, edicao: '2025', substituido: false }])
      await sql(`update vinculo set estado = 'encerrado', motivo_encerramento = 'realocacao', encerrado_em = now() where escola_id = $1 and usuario_id = $2 and turma_id = $3 and disciplina_id = $4`, [c.escolaId, c.deFisica.usuarioId, c.turma, c.quimica])
      expect(semId(await get(c.deFisica, `/v1/artefatos/${atividadeDaEdicaoNova}`))).toEqual({ status: 404, codigo: 'NAO_ENCONTRADO' })
      expect(await fontesDe(c.deFisica, deFisica)).toEqual([{ materialId: edicaoNova, titulo: TITULO, edicao: '2025', substituido: false }])
    })

    it('o rascunho que cita material cuja licença venceu: as fontes e o PDF seguem com título e edição, e a geração nova não usa o material', async () => {
      // Em `d`, só o material de terceiro conta: o próprio dela sai da busca antes de a atividade ser gerada.
      await sql('update material set excluido_em = now() where escola_id = $1 and id = $2', [d.escolaId, d.materialId])
      const licencaId = await registrarLicencaDeTeste(api, await tokenDaCoordenacao(d))
      const enviado = await enviarMaterial(
        api,
        await tokenDaCoordenacao(d),
        { titulo: 'Apostila licenciada', disciplinaId: d.quimica, titularidade: 'terceiro_com_licenca', licencaId, licenca: 'licenca_comercial_autorizada' },
        { arquivo: variacaoDoPdf() },
      )
      expect(enviado.status).toBe(201)
      await esperarExtracao(api)
      // A edição entra pelo banco: o envio acima não a pediu, e o caso prova que a licença vencida não a tira da fonte.
      await sql('update material set edicao = $1 where escola_id = $2 and id = $3', ['2025', d.escolaId, enviado.corpo['id']])
      const doTerceiro = await gerar(d, 'atividade_objetiva', 'reagente limitante e reagente em excesso', { quantidade: 2 })
      expect(await fontesDe(d.professora, doTerceiro)).toEqual([{ materialId: enviado.corpo['id'], titulo: 'Apostila licenciada', edicao: '2025', substituido: false }])

      await sql(`update licenca_de_material set vigente_ate = '2026-01-01' where escola_id = $1 and id = $2`, [d.escolaId, licencaId])
      expect(await fontesDe(d.professora, doTerceiro)).toEqual([{ materialId: enviado.corpo['id'], titulo: 'Apostila licenciada', edicao: '2025', substituido: false }])
      expect(await textoDoPdf(d.professora, doTerceiro)).toMatch(/Fonte: Apostila licenciada \(2025\), p\. \d/u)
      expect(semId(await pedir(d.professora, 'POST', '/v1/ferramentas/atividade_objetiva/gerar', { ...parametros(d, 'mol'), chaveEnvio: randomUUID() }))).toEqual({ status: 422, codigo: 'SEM_MATERIAL_DA_SERIE' })
    })

    it('dois materiais citados: as fontes saem na ordem da primeira citação, sem repetir o que a terceira questão cita de novo', async () => {
      // Um segundo material em `c`, de título e sem edição próprios; o artefato cita os dois, o de id maior primeiro, para uma ordenação por id não passar.
      const segundo = await enviarMaterialDeDemonstracao(api, c, c.quimica, 'Química 3 — Capítulo 2: Termoquímica', variacaoDoPdf())
      const [primeiro, outro] = [edicaoNova, segundo].sort().reverse() as [string, string]
      const dois = await gerar(c, 'atividade_objetiva', 'reagente limitante e reagente em excesso', { quantidade: 3 })
      const { rows } = await sql('select conteudo from artefato where escola_id = $1 and id = $2', [c.escolaId, dois])
      const conteudo = rows[0]?.conteudo as { questoes: { citacao: { materialId: string } }[] }
      const citados = [primeiro, outro, primeiro]
      conteudo.questoes.forEach((questao, indice) => {
        questao.citacao.materialId = citados[indice] ?? primeiro
      })
      await sql('update artefato set conteudo = $1::jsonb where escola_id = $2 and id = $3', [JSON.stringify(conteudo), c.escolaId, dois])
      const dosDois = { [edicaoNova]: { titulo: TITULO, edicao: '2025' }, [segundo]: { titulo: 'Química 3 — Capítulo 2: Termoquímica', edicao: null } } as const
      expect(await fontesDe(c.professora, dois)).toEqual([primeiro, outro].map((materialId) => ({ materialId, ...dosDois[materialId as keyof typeof dosDois], substituido: false })))
    })
  })

  describe('o PDF da versão adaptada segue a entrega (regra 70, itens 3 e 6)', () => {
    const adaptar = async () => {
      const execucao = await execucaoTerminada(api, a.professora, await dispararExecucao(api, a.professora, `/v1/artefatos/${atividadeDeA}/adaptar`, { tipos: ['fonte_ampliada'] }))
      return { adaptadaId: execucao.resultado?.artefatoId ?? '', entregaId: execucao.resultado?.entregaId ?? '' }
    }

    it('pendente, sai como rascunho: a marca em toda página, sem a frase "revisado"; aprovada, sai limpo; rejeitada, não sai', async () => {
      const paraAprovar = await adaptar()
      const paraRejeitar = await adaptar()
      const revisado = /revisado pela professora ou pelo professor/u

      // Pendente: a professora vê a versão, com a fonte ampliada, para decidir; o papel diz que é rascunho.
      const rascunho = await baixarPdf(a.professora, paraAprovar.adaptadaId)
      expect(rascunho.status).toBe(200)
      expect(rascunho.disposicao).toMatch(/^attachment; filename="rascunho-[a-z0-9-]+\.pdf"$/u)
      const paginasDoRascunho = (await extrairTextoPorPagina(rascunho.bytes)).map(normalizarTexto)
      expect(paginasDoRascunho.length).toBeGreaterThan(1)
      for (const pagina of paginasDoRascunho) expect(pagina).toContain(MARCA_DE_RASCUNHO)
      expect(paginasDoRascunho.join(' ')).toContain(normalizarTexto(AVISO_DE_IA_NO_RASCUNHO))
      expect(paginasDoRascunho.join(' ')).not.toMatch(revisado)

      // Aprovada: sem a marca, e com o aviso de quem revisou.
      expect((await pedir(a.professora, 'POST', `/v1/entregas/${paraAprovar.entregaId}/decidir`, { decisao: 'aprovar' })).status).toBe(200)
      const limpo = await baixarPdf(a.professora, paraAprovar.adaptadaId)
      expect(limpo.status).toBe(200)
      expect(limpo.disposicao).not.toContain('rascunho')
      const textoLimpo = (await extrairTextoPorPagina(limpo.bytes)).map(normalizarTexto).join(' ')
      expect(textoLimpo).not.toContain('Rascunho')
      expect(textoLimpo).toMatch(revisado)

      // Rejeitada: nunca sai, nem como rascunho.
      expect((await pedir(a.professora, 'POST', `/v1/entregas/${paraRejeitar.entregaId}/decidir`, { decisao: 'rejeitar', justificativa: 'O enunciado ficou diferente do original.' })).status).toBe(200)
      const recusado = await pedir(a.professora, 'GET', `/v1/artefatos/${paraRejeitar.adaptadaId}/pdf`)
      expect(semId(recusado)).toEqual({ status: 409, codigo: 'VERSAO_ADAPTADA_NAO_APROVADA' })
      // O original, que é rascunho da própria professora e não vai a aluno por aqui, continua saindo limpo.
      const original = (await extrairTextoPorPagina((await baixarPdf(a.professora, atividadeDeA)).bytes)).map(normalizarTexto).join(' ')
      expect(original).not.toContain('Rascunho')
      expect(original).toMatch(revisado)
    })

    it('a versão adaptada já decidida não se renomeia: CONFLITO, e o título fica o que a professora viu ao decidir', async () => {
      const { adaptadaId, entregaId } = await adaptar()
      // Pendente, ainda se renomeia.
      expect((await pedir(a.professora, 'PATCH', `/v1/artefatos/${adaptadaId}`, { titulo: 'Versão com fonte ampliada' })).status).toBe(200)
      expect((await pedir(a.professora, 'POST', `/v1/entregas/${entregaId}/decidir`, { decisao: 'aprovar' })).status).toBe(200)
      expect(semId(await pedir(a.professora, 'PATCH', `/v1/artefatos/${adaptadaId}`, { titulo: 'Outro título, depois de aprovada' }))).toEqual({ status: 409, codigo: 'CONFLITO' })
      const { rows } = await sql(`select titulo, conteudo ->> 'titulo' as no_conteudo from artefato where id = $1`, [adaptadaId])
      expect(rows).toEqual([{ titulo: 'Versão com fonte ampliada', no_conteudo: 'Versão com fonte ampliada' }])
      // Quem não alcança o artefato continua recebendo a resposta do inexistente, e não o conflito.
      expect(semId(await pedir(a.deFisica, 'PATCH', `/v1/artefatos/${adaptadaId}`, { titulo: 'x' }))).toEqual({ status: 404, codigo: 'NAO_ENCONTRADO' })
      // A rejeitada também não.
      const rejeitada = await adaptar()
      expect((await pedir(a.professora, 'POST', `/v1/entregas/${rejeitada.entregaId}/decidir`, { decisao: 'rejeitar', justificativa: 'Não é o que eu pedi nesta versão.' })).status).toBe(200)
      expect(semId(await pedir(a.professora, 'PATCH', `/v1/artefatos/${rejeitada.adaptadaId}`, { titulo: 'Título depois de rejeitada' }))).toEqual({ status: 409, codigo: 'CONFLITO' })
    })
  })

  describe('renomear', () => {
    it('troca o título na coluna e dentro do conteúdo, juntos, e não mexe nas questões', async () => {
      const antes = await artefatoDe(a.professora, atividadeDeA)
      const resposta = await pedir(a.professora, 'PATCH', `/v1/artefatos/${atividadeDeA}`, { titulo: '  Lista 3 — reagente limitante  ' })
      expect(resposta.status).toBe(200)
      const { rows } = await sql(`select titulo, conteudo ->> 'titulo' as no_conteudo, conteudo -> 'questoes' as questoes from artefato where id = $1`, [atividadeDeA])
      expect(rows[0]).toMatchObject({ titulo: 'Lista 3 — reagente limitante', no_conteudo: 'Lista 3 — reagente limitante' })
      const depois = await artefatoDe(a.professora, atividadeDeA)
      expect(depois.titulo).toBe('Lista 3 — reagente limitante')
      expect(depois.conteudo.titulo).toBe('Lista 3 — reagente limitante')
      const questoes = (artefato: typeof antes) => (artefato.conteudo.tipo === 'atividade_objetiva' ? artefato.conteudo.questoes : [])
      expect(questoes(antes).length).toBeGreaterThan(0)
      expect(questoes(depois)).toEqual(questoes(antes))
      // Só o título: mandar o conteúdo, ou título vazio, é recusado.
      for (const corpo of [{ titulo: 'x', conteudo: { tipo: 'atividade_objetiva' } }, { titulo: '   ' }, { titulo: 'a'.repeat(161) }, {}]) {
        expect(semId(await pedir(a.professora, 'PATCH', `/v1/artefatos/${atividadeDeA}`, corpo))).toEqual({ status: 400, codigo: 'ENTRADA_INVALIDA' })
      }
      expect((await artefatoDe(a.professora, atividadeDeA)).titulo).toBe('Lista 3 — reagente limitante')
    })
  })

  describe('adaptação (D35, D67; regra 70, item 3)', () => {
    it('recebe só os tipos e o tempo extra: campo de texto, tipo fora da lista, tipo repetido ou tempo extra sem o tipo são ENTRADA_INVALIDA, e nada é gravado', async () => {
      const antes = [await contarNaEscola(bancada, 'execucao_agente', a.escolaId), await contarNaEscola(bancada, 'artefato', a.escolaId), await contarNaEscola(bancada, 'entrega', a.escolaId)]
      for (const corpo of [
        { tipos: ['fonte_ampliada'], observacao: 'aluno com baixa visão' },
        { tipos: ['fonte_ampliada'], alunoId: a.aluno.usuarioId },
        { tipos: ['fonte_ampliada'], motivo: 'laudo' },
        { tipos: ['dislexia'] },
        { tipos: [] },
        { tipos: ['fonte_ampliada', 'fonte_ampliada'] },
        { tipos: ['fonte_ampliada'], tempoExtraPercentual: 25 },
        { tipos: ['tempo_adicional'], tempoExtraPercentual: 500 },
      ]) {
        expect(semId(await pedir(a.professora, 'POST', `/v1/artefatos/${atividadeDeA}/adaptar`, { ...corpo, chaveEnvio: randomUUID() })), JSON.stringify(corpo)).toEqual({ status: 400, codigo: 'ENTRADA_INVALIDA' })
      }
      expect([await contarNaEscola(bancada, 'execucao_agente', a.escolaId), await contarNaEscola(bancada, 'artefato', a.escolaId), await contarNaEscola(bancada, 'entrega', a.escolaId)]).toEqual(antes)
    })

    it('só atividade objetiva se adapta, e versão adaptada não se adapta de novo: CONFLITO, sem execução', async () => {
      const plano = await gerar(a, 'plano_de_aula', 'mol e massa molar')
      const adaptacao = await execucaoTerminada(api, a.professora, await dispararExecucao(api, a.professora, `/v1/artefatos/${atividadeDeA}/adaptar`, { tipos: ['linguagem_direta'] }))
      const antes = await contarNaEscola(bancada, 'execucao_agente', a.escolaId)
      for (const id of [plano, adaptacao.resultado?.artefatoId ?? '']) {
        expect(semId(await pedir(a.professora, 'POST', `/v1/artefatos/${id}/adaptar`, { tipos: ['fonte_ampliada'], chaveEnvio: randomUUID() }))).toEqual({ status: 409, codigo: 'CONFLITO' })
      }
      expect(await contarNaEscola(bancada, 'execucao_agente', a.escolaId)).toBe(antes)
    })

    it('a mesma chave de envio duas vezes ao mesmo tempo dá uma execução, uma versão adaptada e uma entrega; a chave de outra pessoa não devolve a execução dela', async () => {
      const corpo = { tipos: ['leitura_de_apoio'], chaveEnvio: randomUUID() }
      const respostas = await Promise.all(Array.from({ length: 4 }, () => pedir(a.professora, 'POST', `/v1/artefatos/${atividadeDeA}/adaptar`, corpo)))
      expect(respostas.map((resposta) => resposta.status)).toEqual([202, 202, 202, 202])
      expect(new Set(respostas.map((resposta) => resposta.corpo['execucaoId'])).size).toBe(1)
      const execucaoId = String(respostas[0]?.corpo['execucaoId'])
      const execucao = await execucaoTerminada(api, a.professora, execucaoId)
      expect((await pedir(a.professora, 'POST', `/v1/artefatos/${atividadeDeA}/adaptar`, corpo)).corpo['execucaoId']).toBe(execucaoId)
      await fila.ociosa()
      expect(await contarNaEscola(bancada, 'execucao_agente', a.escolaId, `chave_envio = '${corpo.chaveEnvio}'`)).toBe(1)
      expect(await contarNaEscola(bancada, 'artefato', a.escolaId, `execucao_id = '${execucaoId}'`)).toBe(1)
      expect(await contarNaEscola(bancada, 'entrega', a.escolaId, `execucao_id = '${execucaoId}'`)).toBe(1)
      expect(await contarNaEscola(bancada, 'entrega', a.escolaId, `artefato_id = '${execucao.resultado?.artefatoId ?? ''}'`)).toBe(1)

      // A colega, com vínculo na turma e na disciplina, usa a chave da professora: não recebe a execução dela, e nada novo nasce.
      await vincularProfessor(bancada, a, a.colega.usuarioId, a.turma, a.quimica)
      try {
        const daColega = await pedir(a.colega, 'POST', `/v1/artefatos/${atividadeDeA}/adaptar`, corpo)
        expect(semId(daColega)).toEqual({ status: 404, codigo: 'NAO_ENCONTRADO' })
        expect(JSON.stringify(daColega.corpo)).not.toContain(execucaoId)
        expect(await contarNaEscola(bancada, 'execucao_agente', a.escolaId, `chave_envio = '${corpo.chaveEnvio}'`)).toBe(1)
      } finally {
        await sql(`delete from vinculo where escola_id = $1 and usuario_id = $2 and turma_id = $3`, [a.escolaId, a.colega.usuarioId, a.turma])
      }
    })

    it('a saída que muda o gabarito é recusada: nem a versão adaptada nem a entrega nascem', async () => {
      const antes = [await contarNaEscola(bancada, 'artefato', a.escolaId), await contarNaEscola(bancada, 'entrega', a.escolaId)]
      const servicos = comProvedor(async ({ entrada }) => {
        const { conteudo, adaptacao } = entrada as { conteudo: ConteudoDeAtividade; adaptacao: ConteudoDeAtividade['adaptacao'] }
        return { ...conteudo, titulo: 'Versão com o gabarito trocado', adaptacao, questoes: conteudo.questoes.map((questao, indice) => (indice === 0 ? { ...questao, gabarito: (questao.gabarito + 1) % 4 } : questao)) }
      })
      const { execucaoId } = await comoPessoa(a, a.professora, 'professor', () => servicos.artefatos.adaptar(atividadeDeA, { tipos: ['fonte_ampliada'], chaveEnvio: randomUUID() }))
      expect(await execucaoTerminada(api, a.professora, execucaoId)).toMatchObject({ estado: 'falhou', erro: 'IA_SAIDA_INVALIDA', resultado: null })
      expect([await contarNaEscola(bancada, 'artefato', a.escolaId), await contarNaEscola(bancada, 'entrega', a.escolaId)]).toEqual(antes)
    })

    it('pedida depois de corrigir o gabarito, a adaptação manda ao modelo o gabarito efetivo e a versão nasce com ele (correcao-e-atencao, 9.0)', async () => {
      // A questão 2 era B (1) e um professor a corrigiu para C (2): o artefato continua em B.
      const artefatoId = await criarAtividade(bancada, a)
      await corrigirGabaritoNoBanco(bancada, a, artefatoId, 2, 2)
      const recebido: number[][] = []
      const servicos = comProvedor(async ({ entrada }) => {
        const { conteudo, adaptacao } = entrada as { conteudo: ConteudoDeAtividade; adaptacao: ConteudoDeAtividade['adaptacao'] }
        recebido.push(conteudo.questoes.map((questao) => questao.gabarito))
        return { ...conteudo, titulo: 'Versão no gabarito corrigido', adaptacao }
      })
      const { execucaoId } = await comoPessoa(a, a.professora, 'professor', () => servicos.artefatos.adaptar(artefatoId, { tipos: ['fonte_ampliada'], chaveEnvio: randomUUID() }))
      const execucao = await execucaoTerminada(api, a.professora, execucaoId)
      expect(execucao).toMatchObject({ estado: 'concluida', resultado: { tipo: 'artefato' } })
      expect(recebido).toEqual([[0, 2, 2, 3, 0]])
      const adaptada = conteudoDeAtividadeSchema.parse((await artefatoDe(a.professora, execucao.resultado?.artefatoId ?? '')).conteudo)
      expect(adaptada.questoes.map((questao) => questao.gabarito)).toEqual([0, 2, 2, 3, 0])
      // O original não muda: o que o modelo escreveu fica.
      const original = conteudoDeAtividadeSchema.parse((await artefatoDe(a.professora, artefatoId)).conteudo)
      expect(original.questoes.map((questao) => questao.gabarito)).toEqual([0, 1, 2, 3, 0])
    })

    it('a explicação da questão corrigida não vai ao modelo, e a que ele escrever no lugar não é gravada; a das outras é a dele', async () => {
      // A frase é repetida por extenso de propósito, e não importada: o teste prende o texto que se grava e que o aluno lê.
      const EXPLICACAO_RETIRADA = 'O gabarito desta questão foi corrigido por um professor da escola, e a explicação escrita pela IA para o gabarito anterior foi retirada.'
      const artefatoId = await criarAtividade(bancada, a)
      await corrigirGabaritoNoBanco(bancada, a, artefatoId, 2, 2)
      const doOriginal = conteudoDeAtividadeSchema.parse((await artefatoDe(a.professora, artefatoId)).conteudo).questoes.map((questao) => questao.explicacao)
      const recebido: string[][] = []
      const servicos = comProvedor(async ({ entrada }) => {
        const { conteudo, adaptacao } = entrada as { conteudo: ConteudoDeAtividade; adaptacao: ConteudoDeAtividade['adaptacao'] }
        recebido.push(conteudo.questoes.map((questao) => questao.explicacao))
        return { ...conteudo, titulo: 'Versão com explicações do modelo', adaptacao, questoes: conteudo.questoes.map((questao, indice) => ({ ...questao, explicacao: `Explicação nova do modelo ${String(indice + 1)}` })) }
      })
      const { execucaoId } = await comoPessoa(a, a.professora, 'professor', () => servicos.artefatos.adaptar(artefatoId, { tipos: ['fonte_ampliada'], chaveEnvio: randomUUID() }))
      const execucao = await execucaoTerminada(api, a.professora, execucaoId)
      expect(execucao).toMatchObject({ estado: 'concluida', resultado: { tipo: 'artefato' } })
      expect(recebido).toEqual([doOriginal.map((explicacao, indice) => (indice === 1 ? EXPLICACAO_RETIRADA : explicacao))])
      const adaptada = conteudoDeAtividadeSchema.parse((await artefatoDe(a.professora, execucao.resultado?.artefatoId ?? '')).conteudo)
      expect(adaptada.questoes.map((questao) => questao.explicacao)).toEqual([1, 2, 3, 4, 5].map((numero) => (numero === 2 ? EXPLICACAO_RETIRADA : `Explicação nova do modelo ${String(numero)}`)))
    })

    it('o gabarito corrigido **enquanto o modelo gera** deixa a versão no gabarito de antes, e a conferência a recusa: nem a versão nem a entrega nascem', async () => {
      const artefatoId = await criarAtividade(bancada, a)
      const antes = [await contarNaEscola(bancada, 'artefato', a.escolaId), await contarNaEscola(bancada, 'entrega', a.escolaId)]
      const servicos = comProvedor(async ({ entrada }) => {
        const { conteudo, adaptacao } = entrada as { conteudo: ConteudoDeAtividade; adaptacao: ConteudoDeAtividade['adaptacao'] }
        // Depois do `preparar`, que leu o gabarito em B, e antes do `concluir`: a correção chega.
        await corrigirGabaritoNoBanco(bancada, a, artefatoId, 2, 2)
        return { ...conteudo, titulo: 'Versão no gabarito de antes', adaptacao }
      })
      const { execucaoId } = await comoPessoa(a, a.professora, 'professor', () => servicos.artefatos.adaptar(artefatoId, { tipos: ['fonte_ampliada'], chaveEnvio: randomUUID() }))
      expect(await execucaoTerminada(api, a.professora, execucaoId)).toMatchObject({ estado: 'falhou', erro: 'IA_SAIDA_INVALIDA', resultado: null })
      // O artefato do caso tem versão nenhuma, e nada novo nasceu na escola por causa dele.
      expect((await artefatoDe(a.professora, artefatoId)).versoesAdaptadas).toEqual([])
      expect(await contarNaEscola(bancada, 'artefato', a.escolaId)).toBe(antes[0])
      expect(await contarNaEscola(bancada, 'entrega', a.escolaId)).toBe(antes[1])
    })

    it('a versão adaptada e a entrega nascem juntas ou não nascem: se a conclusão da execução não vale, as duas são desfeitas', async () => {
      const antes = [await contarNaEscola(bancada, 'artefato', a.escolaId), await contarNaEscola(bancada, 'entrega', a.escolaId)]
      // Enquanto o modelo responde, o prazo encerra a execução: a transação que gravaria as duas linhas não conclui.
      const servicos = comProvedor(async (pedido) => {
        await sql(`update execucao_agente set estado = 'falhou', erro = 'IA_TEMPO_ESGOTADO', concluida_em = now() where id = $1`, [pedido.execucaoId])
        return (await falso().generate(pedido as Parameters<LLMProvider['generate']>[0])).saida
      })
      const { execucaoId } = await comoPessoa(a, a.professora, 'professor', () => servicos.artefatos.adaptar(atividadeDeA, { tipos: ['fonte_ampliada'], chaveEnvio: randomUUID() }))
      expect((await execucaoTerminada(api, a.professora, execucaoId)).estado).toBe('falhou')
      expect([await contarNaEscola(bancada, 'artefato', a.escolaId), await contarNaEscola(bancada, 'entrega', a.escolaId)]).toEqual(antes)
      // O mesmo caminho, sem a interrupção, grava as duas, com a mesma execução.
      const normal = comProvedor((pedido) => falso().generate(pedido as Parameters<LLMProvider['generate']>[0]).then((resultado) => resultado.saida))
      const aceita = await comoPessoa(a, a.professora, 'professor', () => normal.artefatos.adaptar(atividadeDeA, { tipos: ['fonte_ampliada'], chaveEnvio: randomUUID() }))
      expect((await execucaoTerminada(api, a.professora, aceita.execucaoId)).estado).toBe('concluida')
      expect([await contarNaEscola(bancada, 'artefato', a.escolaId, `execucao_id = '${aceita.execucaoId}'`), await contarNaEscola(bancada, 'entrega', a.escolaId, `execucao_id = '${aceita.execucaoId}' and estado = 'pendente'`)]).toEqual([1, 1])
    })
  })

  describe('a adaptação de artefato cujo material saiu de uso (ingestao-do-material; RF7, RF11, D5)', () => {
    let e: EscolaComAssistente
    let f: EscolaComAssistente
    let g: EscolaComAssistente
    let h: EscolaComAssistente
    let k: EscolaComAssistente
    let m: EscolaComAssistente
    const tokenDaCoordenacao = async (escola: EscolaComAssistente) => ({ token: await escola.coordenacao.tokenNovo() })
    const contagens = async (escola: EscolaComAssistente) => [await contarNaEscola(bancada, 'execucao_agente', escola.escolaId), await contarNaEscola(bancada, 'artefato', escola.escolaId), await contarNaEscola(bancada, 'entrega', escola.escolaId)]
    const pedirAdaptacao = (escola: EscolaComAssistente, id: string) => pedir(escola.professora, 'POST', `/v1/artefatos/${id}/adaptar`, { tipos: ['fonte_ampliada'], chaveEnvio: randomUUID() })
    /** A atividade que cita o material de terceiro com licença, e o id da licença: em `e`, só ele conta para a geração. */
    const atividadeDoTerceiro = async (escola: EscolaComAssistente) => {
      await sql('update material set excluido_em = now() where escola_id = $1 and id = $2', [escola.escolaId, escola.materialId])
      const licencaId = await registrarLicencaDeTeste(api, await tokenDaCoordenacao(escola))
      const enviado = await enviarMaterial(
        api,
        await tokenDaCoordenacao(escola),
        { titulo: 'Apostila licenciada', disciplinaId: escola.quimica, titularidade: 'terceiro_com_licenca', licencaId, licenca: 'licenca_comercial_autorizada' },
        { arquivo: variacaoDoPdf() },
      )
      expect(enviado.status).toBe(201)
      await esperarExtracao(api)
      return { licencaId, atividadeId: await gerar(escola, 'atividade_objetiva', 'reagente limitante e reagente em excesso', { quantidade: 2 }) }
    }

    beforeAll(async () => {
      e = await montarEscolaComAssistente(api, bancada)
      f = await montarEscolaComAssistente(api, bancada)
      g = await montarEscolaComAssistente(api, bancada)
      h = await montarEscolaComAssistente(api, bancada)
      k = await montarEscolaComAssistente(api, bancada)
      m = await montarEscolaComAssistente(api, bancada)
    })

    it('licença vencida: a adaptação é recusada com LICENCA_VENCIDA antes do 202, sem execução, versão, entrega nem texto do material no modelo; vigente, a mesma atividade se adapta', async () => {
      const { licencaId, atividadeId } = await atividadeDoTerceiro(e)
      // Vigente: a adaptação segue, e a versão nasce pendente (o controle: o caso não recusa tudo).
      const vigente = await execucaoTerminada(api, e.professora, await dispararExecucao(api, e.professora, `/v1/artefatos/${atividadeId}/adaptar`, { tipos: ['fonte_ampliada'] }))
      expect(vigente.estado).toBe('concluida')

      await sql(`update licenca_de_material set vigente_ate = '2026-01-01' where escola_id = $1 and id = $2`, [e.escolaId, licencaId])
      const antes = await contagens(e)
      expect(semId(await pedirAdaptacao(e, atividadeId))).toEqual({ status: 422, codigo: 'LICENCA_VENCIDA' })
      expect(await contagens(e)).toEqual(antes)

      // Entre o 202 e a execução: o pedido foi aceito com a licença vigente, a licença vence, e a execução falha antes de chamar o modelo.
      await sql(`update licenca_de_material set vigente_ate = null where escola_id = $1 and id = $2`, [e.escolaId, licencaId])
      let chamadasAoModelo = 0
      let liberar = (): void => undefined
      const servicos = comProvedor(
        async () => {
          chamadasAoModelo += 1
          return {}
        },
        new Promise<void>((resolver) => (liberar = resolver)),
      )
      const chaveEnvio = randomUUID()
      const { execucaoId } = await comoPessoa(e, e.professora, 'professor', () => servicos.artefatos.adaptar(atividadeId, { tipos: ['fonte_ampliada'], chaveEnvio }))
      await sql(`update licenca_de_material set vigente_ate = '2026-01-01' where escola_id = $1 and id = $2`, [e.escolaId, licencaId])
      const versoes = await contarNaEscola(bancada, 'artefato', e.escolaId)
      liberar()
      expect(await execucaoTerminada(api, e.professora, execucaoId)).toMatchObject({ estado: 'falhou', erro: 'LICENCA_VENCIDA', resultado: null })
      expect(chamadasAoModelo).toBe(0)
      expect(await contarNaEscola(bancada, 'artefato', e.escolaId)).toBe(versoes)
      // O reenvio da chave já aceita devolve a mesma execução, mesmo com a licença vencida: o pedido existe, e quem decide o que ele vira é a execução.
      const reenvio = await pedir(e.professora, 'POST', `/v1/artefatos/${atividadeId}/adaptar`, { tipos: ['fonte_ampliada'], chaveEnvio })
      expect({ status: reenvio.status, execucaoId: reenvio.corpo['execucaoId'] }).toEqual({ status: 202, execucaoId })
    })

    it('edição substituída: a adaptação do artefato antigo é recusada com EDICAO_SUBSTITUIDA, também depois do expurgo da linha, e a atividade gerada da edição nova se adapta', async () => {
      const antiga = await gerar(f, 'atividade_objetiva', 'reagente limitante e reagente em excesso', { quantidade: 2 })
      const enviada = await enviarEdicaoDeMaterial(api, await tokenDaCoordenacao(f), f.materialId, { edicao: '2025' })
      expect(enviada.status).toBe(201)
      await esperarExtracao(api)

      const antes = await contagens(f)
      expect(semId(await pedirAdaptacao(f, antiga))).toEqual({ status: 422, codigo: 'EDICAO_SUBSTITUIDA' })
      expect(await contagens(f)).toEqual(antes)

      // Expurgo da edição antiga (a linha sai): o artefato que a citava continua sem poder ser adaptado.
      await sql('delete from material where escola_id = $1 and id = $2', [f.escolaId, f.materialId])
      expect(semId(await pedirAdaptacao(f, antiga))).toEqual({ status: 422, codigo: 'EDICAO_SUBSTITUIDA' })
      expect(await contagens(f)).toEqual(antes)

      // A geração nova cita a edição atual, e essa se adapta.
      const nova = await gerar(f, 'atividade_objetiva', 'reagente limitante e reagente em excesso', { quantidade: 2 })
      expect((await execucaoTerminada(api, f.professora, await dispararExecucao(api, f.professora, `/v1/artefatos/${nova}/adaptar`, { tipos: ['fonte_ampliada'] }))).estado).toBe('concluida')
    })

    it('isolamento: o artefato de `g` cujo `jsonb` cita um material em uso de `h` não é adaptado: o material de outra escola não conta como o da escola, igual ao que o expurgo apagou', async () => {
      const atividadeDeG = await gerar(g, 'atividade_objetiva', 'reagente limitante e reagente em excesso', { quantidade: 2 })
      // Em uso, na escola dele: sem a cláusula de escopo do repository, a linha de `h` seria achada e a adaptação seguiria.
      expect((await sql('select 1 from material where escola_id = $1 and id = $2 and substituido_por is null and excluido_em is null', [h.escolaId, h.materialId])).rowCount).toBe(1)
      await sql(`update artefato set conteudo = replace(conteudo::text, $3::text, $4::text)::jsonb where escola_id = $1 and id = $2`, [g.escolaId, atividadeDeG, g.materialId, h.materialId])
      const antes = await contagens(g)
      expect(semId(await pedirAdaptacao(g, atividadeDeG))).toEqual({ status: 422, codigo: 'EDICAO_SUBSTITUIDA' })
      expect(await contagens(g)).toEqual(antes)
    })

    it('edição trocada entre o 202 e a execução: a execução falha com EDICAO_SUBSTITUIDA antes de chamar o modelo, e nada nasce', async () => {
      const atividade = await gerar(k, 'atividade_objetiva', 'reagente limitante e reagente em excesso', { quantidade: 2 })
      let chamadasAoModelo = 0
      let liberar = (): void => undefined
      const servicos = comProvedor(
        async () => {
          chamadasAoModelo += 1
          return {}
        },
        new Promise<void>((resolver) => (liberar = resolver)),
      )
      const { execucaoId } = await comoPessoa(k, k.professora, 'professor', () => servicos.artefatos.adaptar(atividade, { tipos: ['fonte_ampliada'], chaveEnvio: randomUUID() }))
      // A coordenação envia a edição nova e a leitura termina, enquanto a execução espera: o material que a atividade cita passa a ser a edição anterior.
      expect((await enviarEdicaoDeMaterial(api, await tokenDaCoordenacao(k), k.materialId, { edicao: '2025' })).status).toBe(201)
      await esperarExtracao(api)
      const versoes = await contarNaEscola(bancada, 'artefato', k.escolaId)
      liberar()
      expect(await execucaoTerminada(api, k.professora, execucaoId)).toMatchObject({ estado: 'falhou', erro: 'EDICAO_SUBSTITUIDA', resultado: null })
      expect(chamadasAoModelo).toBe(0)
      expect(await contarNaEscola(bancada, 'artefato', k.escolaId)).toBe(versoes)
    })

    it('dois materiais citados, um em uso e outro com a licença vencida: a adaptação é recusada com LICENCA_VENCIDA', async () => {
      const atividade = await gerar(m, 'atividade_objetiva', 'reagente limitante e reagente em excesso', { quantidade: 2 })
      const licencaId = await registrarLicencaDeTeste(api, await tokenDaCoordenacao(m))
      const enviado = await enviarMaterial(
        api,
        await tokenDaCoordenacao(m),
        { titulo: 'Apostila licenciada', disciplinaId: m.quimica, titularidade: 'terceiro_com_licenca', licencaId, licenca: 'licenca_comercial_autorizada' },
        { arquivo: variacaoDoPdf() },
      )
      expect(enviado.status).toBe(201)
      await esperarExtracao(api)
      // A primeira questão cita o material próprio da escola (em uso), e a segunda, o de terceiro.
      const { rows } = await sql('select conteudo from artefato where escola_id = $1 and id = $2', [m.escolaId, atividade])
      const conteudo = rows[0]?.conteudo as { questoes: { citacao: { materialId: string } }[] }
      const citados = [m.materialId, enviado.corpo['id'] as string]
      conteudo.questoes.forEach((questao, indice) => {
        questao.citacao.materialId = citados[indice] ?? m.materialId
      })
      await sql('update artefato set conteudo = $1::jsonb where escola_id = $2 and id = $3', [JSON.stringify(conteudo), m.escolaId, atividade])
      await sql(`update licenca_de_material set vigente_ate = '2026-01-01' where escola_id = $1 and id = $2`, [m.escolaId, licencaId])
      const antes = await contagens(m)
      expect(semId(await pedirAdaptacao(m, atividade))).toEqual({ status: 422, codigo: 'LICENCA_VENCIDA' })
      expect(await contagens(m)).toEqual(antes)
    })
  })

  describe('citação (regra 30, item 12)', () => {
    it('a saída que cita página que não foi entregue à tarefa é recusada, e nenhum artefato nasce', async () => {
      const antes = await contarNaEscola(bancada, 'artefato', a.escolaId)
      for (const [caso, trocar] of [
        ['página que não veio', (citacao: { materialId: string; pagina: number }) => ({ ...citacao, pagina: 99 })],
        ['material de outra escola', (citacao: { materialId: string; pagina: number }) => ({ ...citacao, materialId: b.materialId })],
      ] as const) {
        const servicos = comProvedor(async (pedido) => {
          const conteudo = (await falso().generate(pedido as Parameters<LLMProvider['generate']>[0])).saida as ConteudoDeAtividade
          return { ...conteudo, questoes: conteudo.questoes.map((questao, indice) => (indice === 0 ? { ...questao, citacao: { ...questao.citacao, ...trocar(questao.citacao) } } : questao)) }
        })
        const { execucaoId } = await comoPessoa(a, a.professora, 'professor', () => servicos.ferramentas.generate('atividade_objetiva', { ...parametros(a, 'reagente limitante'), chaveEnvio: randomUUID() }))
        expect(await execucaoTerminada(api, a.professora, execucaoId), caso).toMatchObject({ estado: 'falhou', erro: 'IA_SAIDA_INVALIDA', resultado: null })
      }
      expect(await contarNaEscola(bancada, 'artefato', a.escolaId)).toBe(antes)
      // A saída sem a troca, pelo mesmo caminho, vira artefato: o que recusou foi a citação.
      const normal = comProvedor((pedido) => falso().generate(pedido as Parameters<LLMProvider['generate']>[0]).then((resultado) => resultado.saida))
      const aceita = await comoPessoa(a, a.professora, 'professor', () => normal.ferramentas.generate('atividade_objetiva', { ...parametros(a, 'reagente limitante'), chaveEnvio: randomUUID() }))
      expect((await execucaoTerminada(api, a.professora, aceita.execucaoId)).estado).toBe('concluida')
      expect(await contarNaEscola(bancada, 'artefato', a.escolaId)).toBe(antes + 1)
    })
  })

  describe('a atividade com discursivas (assistente-e-papel-na-discursiva; RF1)', () => {
    const pedido = (extra: Record<string, unknown> = {}) => ({ ...parametros(a, 'reagente limitante e reagente em excesso', { quantidade: 3, discursivas: 2, ...extra }), chaveEnvio: randomUUID() })
    const gravadas = async () => [await contarNaEscola(bancada, 'artefato', a.escolaId), await contarNaEscola(bancada, 'execucao_agente', a.escolaId), await contarNaEscola(bancada, 'consumo_ia', a.escolaId)]

    it('pede 3 objetivas e 2 discursivas, e as cinco são gravadas, cada discursiva com a página do material, a habilidade ou nenhuma e a rubrica; o material delas entra nas fontes', async () => {
      const artefato = await artefatoDe(a.professora, await gerar(a, 'atividade_objetiva', 'reagente limitante e reagente em excesso', { quantidade: 3, discursivas: 2 }))
      const conteudo = conteudoDeAtividadeSchema.parse(artefato.conteudo)
      expect(conteudo.questoes).toHaveLength(3)
      expect(conteudo.discursivas).toHaveLength(2)
      for (const discursiva of conteudo.discursivas ?? []) {
        expect(discursiva.formato).toBe('discursiva')
        expect(discursiva.citacao?.materialId).toBe(a.materialId)
        expect(normalizarTexto(textoDaPagina(discursiva.citacao?.pagina ?? 0))).toContain(normalizarTexto(discursiva.citacao?.trecho ?? 'sem trecho').replace(/…$/u, ''))
        // A habilidade é uma da seção da página que ela cita, ou nenhuma.
        const { rows: daSecao } = await sql(
          'select h.codigo from secao_do_material s join habilidade_da_secao h on h.escola_id = s.escola_id and h.secao_id = s.id where s.escola_id = $1 and s.material_id = $2 and $3 between s.pagina_inicial and s.pagina_final',
          [a.escolaId, a.materialId, discursiva.citacao?.pagina],
        )
        expect([null, ...daSecao.map((linha: { codigo: string }) => linha.codigo)]).toContain(discursiva.habilidade === null ? null : discursiva.habilidade.codigo)
        expect(discursiva.rubrica.criterios.length).toBeGreaterThan(0)
      }
      expect(artefato.fontes.map((fonte) => fonte.materialId)).toEqual([a.materialId])
      // Rascunho da professora, como o de objetivas: nada foi a aluno nenhum.
      expect(artefato.entrega).toBeNull()
    })

    it('a discursiva que cita página fora dos trechos, com as objetivas certas, é IA_SAIDA_INVALIDA: nada é gravado', async () => {
      const antes = await contarNaEscola(bancada, 'artefato', a.escolaId)
      for (const [caso, trocar] of [['página que não veio', { pagina: 99 }], ['material de outra escola', { materialId: b.materialId }]] as const) {
        const servicos = comProvedor(async (chamada) => {
          const conteudo = (await falso().generate(chamada as Parameters<LLMProvider['generate']>[0])).saida as ConteudoDeAtividade
          return { ...conteudo, discursivas: conteudo.discursivas?.map((discursiva, indice) => (indice === 0 && discursiva.citacao !== undefined ? { ...discursiva, citacao: { ...discursiva.citacao, ...trocar } } : discursiva)) }
        })
        const { execucaoId } = await comoPessoa(a, a.professora, 'professor', () => servicos.ferramentas.generate('atividade_objetiva', pedido()))
        expect(await execucaoTerminada(api, a.professora, execucaoId), caso).toMatchObject({ estado: 'falhou', erro: 'IA_SAIDA_INVALIDA', resultado: null })
      }
      expect(await contarNaEscola(bancada, 'artefato', a.escolaId)).toBe(antes)
    })

    it('com a conversa e as ferramentas suspensas, o pedido com discursivas é FUNCAO_SUSPENSA, sem execução nem consumo', async () => {
      await suspender(a, 'conversa_e_ferramentas')
      try {
        const antes = await gravadas()
        expect(semId(await pedir(a.professora, 'POST', '/v1/ferramentas/atividade_objetiva/gerar', pedido()))).toEqual({ status: 409, codigo: 'FUNCAO_SUSPENSA' })
        await fila.ociosa()
        expect(await gravadas()).toEqual(antes)
      } finally {
        await retomar(a, 'conversa_e_ferramentas')
      }
    })

    it('a versão adaptada e o PDF dos dois levam a página de cada discursiva', async () => {
      const origem = await gerar(a, 'atividade_objetiva', 'reagente limitante e reagente em excesso', { quantidade: 3, discursivas: 2 })
      const daOrigem = conteudoDeAtividadeSchema.parse((await artefatoDe(a.professora, origem)).conteudo).discursivas ?? []
      expect(daOrigem).toHaveLength(2)
      const adaptacao = await execucaoTerminada(api, a.professora, await dispararExecucao(api, a.professora, `/v1/artefatos/${origem}/adaptar`, { tipos: ['fonte_ampliada'] }))
      const versao = adaptacao.resultado?.artefatoId ?? ''
      expect(conteudoDeAtividadeSchema.parse((await artefatoDe(a.professora, versao)).conteudo).discursivas?.map((discursiva) => discursiva.citacao)).toEqual(daOrigem.map((discursiva) => discursiva.citacao))
      for (const id of [origem, versao]) {
        const texto = normalizarTexto((await extrairTextoPorPagina((await baixarPdf(a.professora, id)).bytes)).join(' '))
        const folhas = texto.slice(0, texto.indexOf('Gabarito'))
        // Do enunciado de cada discursiva até o da seguinte: é ali, e não numa objetiva, que a página dela sai.
        const inicios = daOrigem.map((_, indice) => folhas.indexOf(`${String(4 + indice)}. Explique`))
        expect(inicios.every((inicio) => inicio > 0), id).toBe(true)
        daOrigem.forEach((discursiva, indice) => {
          expect(folhas.slice(inicios[indice], inicios[indice + 1]), id).toContain(`p. ${String(discursiva.citacao?.pagina)}`)
        })
      }
    })
  })

  describe('suspensão por função (D60)', () => {
    it('com a Adaptação suspensa em A, o POST é recusado sem gravar execução nem consumo; gerar segue em A, adaptar segue em B, e a entrega pendente só se rejeita: aprovar é FUNCAO_SUSPENSA, e retomada a função ela volta a se aprovar', async () => {
      const pendente = await execucaoTerminada(api, a.professora, await dispararExecucao(api, a.professora, `/v1/artefatos/${atividadeDeA}/adaptar`, { tipos: ['enunciado_simplificado'] }))
      await suspender(a, 'adaptacao')
      try {
        const antes = [await contarNaEscola(bancada, 'execucao_agente', a.escolaId), await contarNaEscola(bancada, 'consumo_ia', a.escolaId), await contarNaEscola(bancada, 'artefato', a.escolaId)]
        expect(semId(await pedir(a.professora, 'POST', `/v1/artefatos/${atividadeDeA}/adaptar`, { tipos: ['fonte_ampliada'], chaveEnvio: randomUUID() }))).toEqual({ status: 409, codigo: 'FUNCAO_SUSPENSA' })
        await fila.ociosa()
        expect([await contarNaEscola(bancada, 'execucao_agente', a.escolaId), await contarNaEscola(bancada, 'consumo_ia', a.escolaId), await contarNaEscola(bancada, 'artefato', a.escolaId)]).toEqual(antes)
        // A outra função da mesma escola segue, e a mesma função em outra escola também.
        expect(await gerar(a, 'atividade_objetiva', 'mol', { quantidade: 2 })).toMatch(/^[0-9a-f-]{36}$/u)
        expect((await execucaoTerminada(api, b.professora, await dispararExecucao(api, b.professora, `/v1/artefatos/${atividadeDeB}/adaptar`, { tipos: ['fonte_ampliada'] }))).estado).toBe('concluida')

        // O que a função já produziu fica: a entrega pendente aparece, diz de que função é, e o time diz que ela está suspensa.
        const entregas = listaDeEntregasResponseSchema.parse((await get(a.professora, '/v1/entregas?estado=pendente')).corpo)
        const daSuspensa = entregas.itens.find((entrega) => entrega.id === pendente.resultado?.entregaId)
        expect(daSuspensa).toMatchObject({ funcao: 'adaptacao', estado: 'pendente' })
        const time = timeResponseSchema.parse((await get(a.professora, '/v1/time')).corpo)
        expect(time.agentes.flatMap((agente) => agente.funcoes).find((funcao) => funcao.chave === daSuspensa?.funcao)?.suspensa).toBe(true)
        // Aprovar é recusado e nada se grava: a pendente só se rejeita enquanto a função estiver suspensa (RF14).
        expect(semId(await pedir(a.professora, 'POST', `/v1/entregas/${daSuspensa?.id ?? ''}/decidir`, { decisao: 'aprovar' }))).toEqual({ status: 409, codigo: 'FUNCAO_SUSPENSA' })
        const { rows: aindaPendente } = await sql('select estado, decidida_por, decidida_em from entrega where id = $1', [pendente.resultado?.entregaId])
        expect(aindaPendente).toEqual([{ estado: 'pendente', decidida_por: null, decidida_em: null }])
      } finally {
        await retomar(a, 'adaptacao')
      }
      // Retomada a função, a mesma entrega volta a se aprovar.
      expect(await pedir(a.professora, 'POST', `/v1/entregas/${pendente.resultado?.entregaId ?? ''}/decidir`, { decisao: 'aprovar' })).toMatchObject({ status: 200, corpo: { estado: 'aprovada' } })
      expect((await pedir(a.professora, 'POST', `/v1/artefatos/${atividadeDeA}/adaptar`, { tipos: ['fonte_ampliada'], chaveEnvio: randomUUID() })).status).toBe(202)
      await fila.ociosa()
    })

    it('com a conversa e as ferramentas suspensas, gerar é recusado antes de gravar, e adaptar, que é outra função, segue', async () => {
      await suspender(a, 'conversa_e_ferramentas')
      try {
        const antes = [await contarNaEscola(bancada, 'execucao_agente', a.escolaId), await contarNaEscola(bancada, 'consumo_ia', a.escolaId)]
        expect(semId(await pedir(a.professora, 'POST', '/v1/ferramentas/plano_de_aula/gerar', { ...parametros(a, 'mol'), chaveEnvio: randomUUID() }))).toEqual({ status: 409, codigo: 'FUNCAO_SUSPENSA' })
        await fila.ociosa()
        expect([await contarNaEscola(bancada, 'execucao_agente', a.escolaId), await contarNaEscola(bancada, 'consumo_ia', a.escolaId)]).toEqual(antes)
        expect((await pedir(a.professora, 'POST', `/v1/artefatos/${atividadeDeA}/adaptar`, { tipos: ['tempo_adicional'], tempoExtraPercentual: 50, chaveEnvio: randomUUID() })).status).toBe(202)
        await fila.ociosa()
      } finally {
        await retomar(a, 'conversa_e_ferramentas')
      }
    })
  })

  describe('o tema é texto livre da professora (regra 20, item 9)', () => {
    it('o tema e o título ficam na execução, no consumo e no artefato, que são dela; nunca vão para log nem para auditoria, nem quando a execução falha', async () => {
      const proibido = /Bernardo|Queiroz|discalculia/u
      const tema = 'reagente limitante para o Bernardo Queiroz, que tem discalculia'
      const execucaoId = await dispararExecucao(api, a.professora, '/v1/ferramentas/atividade_objetiva/gerar', parametros(a, tema, { quantidade: 2 }))
      const geracao = await execucaoTerminada(api, a.professora, execucaoId)
      expect(geracao.estado).toBe('concluida')
      const artefatoId = geracao.resultado?.artefatoId ?? ''
      // O caminho inteiro: renomear, exportar, adaptar, decidir; e uma geração que falha com o mesmo tipo de tema.
      expect((await pedir(a.professora, 'PATCH', `/v1/artefatos/${artefatoId}`, { titulo: 'Lista do Bernardo Queiroz' })).status).toBe(200)
      expect((await baixarPdf(a.professora, artefatoId)).status).toBe(200)
      const adaptacao = await execucaoTerminada(api, a.professora, await dispararExecucao(api, a.professora, `/v1/artefatos/${artefatoId}/adaptar`, { tipos: ['fonte_ampliada'] }))
      expect((await pedir(a.professora, 'POST', `/v1/entregas/${adaptacao.resultado?.entregaId ?? ''}/decidir`, { decisao: 'aprovar' })).status).toBe(200)
      const falha = await execucaoTerminada(api, a.professora, await dispararExecucao(api, a.professora, '/v1/ferramentas/plano_de_aula/gerar', parametros(a, 'xilofone do Bernardo Queiroz com discalculia')))
      expect(falha).toMatchObject({ estado: 'falhou', erro: 'MATERIAL_INSUFICIENTE' })
      expect(semId(await pedir(a.professora, 'POST', '/v1/ferramentas/atividade_objetiva/gerar', { ...parametros(a, tema, { turmaId: a.outraTurma }), chaveEnvio: randomUUID() }))).toEqual({ status: 404, codigo: 'NAO_ENCONTRADO' })

      // Onde o tema está: na entrada da execução e no consumo dela (aceito pelo contrato), e no título do artefato.
      const { rows: execucoes } = await sql('select entrada from execucao_agente where id = $1', [execucaoId])
      expect(JSON.stringify(execucoes)).toMatch(proibido)
      expect(JSON.stringify((await sql('select entrada from consumo_ia where escola_id = $1 and execucao_id = $2', [a.escolaId, execucaoId])).rows)).toMatch(proibido)
      // Onde ele nunca está: no log (nem o da geração, nem o da falha, nem o da requisição) e na auditoria.
      const log = linhasDeLog.join('\n')
      expect(log).toContain(execucaoId)
      expect(log).not.toMatch(proibido)
      expect(log).not.toMatch(/reagente limitante para|xilofone|Lista do/u)
      const { rows: auditorias } = await sql('select * from auditoria where escola_id = $1', [a.escolaId])
      expect(auditorias.some((linha: { acao: string }) => linha.acao === 'entrega.decidida')).toBe(true)
      expect(JSON.stringify(auditorias)).not.toMatch(proibido)
      expect(JSON.stringify(auditorias)).not.toMatch(/reagente limitante para|Lista do/u)
    })
  })

  describe('o que fica gravado', () => {
    it('a execução guarda só os parâmetros e a referência; o consumo, a função, o custo e o conteúdo, sem pessoa', async () => {
      const execucaoId = await dispararExecucao(api, a.professora, '/v1/ferramentas/atividade_objetiva/gerar', parametros(a, 'mol', { quantidade: 2 }))
      const execucao = await execucaoTerminada(api, a.professora, execucaoId)
      const { rows } = await sql('select funcao, tarefa, entrada, resultado, solicitada_por from execucao_agente where id = $1', [execucaoId])
      expect(rows[0]).toEqual({
        funcao: 'conversa_e_ferramentas',
        tarefa: 'gerar_atividade_objetiva',
        entrada: { tarefa: 'gerar_atividade_objetiva', parametros: { turmaId: a.turma, disciplinaId: a.quimica, tema: 'mol', quantidade: 2 } },
        resultado: { tipo: 'artefato', artefatoId: execucao.resultado?.artefatoId, entregaId: null },
        solicitada_por: a.professora.usuarioId,
      })
      const { rows: consumo } = await sql('select * from consumo_ia where escola_id = $1 and execucao_id = $2', [a.escolaId, execucaoId])
      expect(consumo).toHaveLength(1)
      expect(consumo[0]).toMatchObject({ funcao: 'conversa_e_ferramentas', tarefa: 'gerar_atividade_objetiva', aluno_id: null, estado: 'concluida' })
      expect(JSON.stringify(consumo)).not.toContain(a.professora.usuarioId)
      const { rows: gravado } = await sql('select criado_por, execucao_id, tipo from artefato where id = $1', [execucao.resultado?.artefatoId])
      expect(gravado).toEqual([{ criado_por: a.professora.usuarioId, execucao_id: execucaoId, tipo: 'atividade_objetiva' }])
    })
  })
})
