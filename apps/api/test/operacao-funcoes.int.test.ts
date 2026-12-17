import { AuditoriaRepository, runInContext } from '@educa/core'
import { CHAVES_DE_FUNCAO, ErrorCode, FUNCOES, funcaoDaEscolaNaOperacaoResponseSchema, funcoesDaEscolaNaOperacaoResponseSchema, type ChaveDeFuncao, type FuncaoDaEscolaNaOperacao } from '@educa/shared'
import type { INestApplication } from '@nestjs/common'
import { randomUUID } from 'node:crypto'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { MedidorDeTeste } from '../../../tools/testes/metricas.ts'
import { contarNaEscola, execucaoTerminada, montarEscolaComAssistente, zerarLimiteDePedidosDeIa, type EscolaComAssistente } from './escola-assistente.fixture.js'
import { FilaDeIa, type ModeloDeTeste } from './fila-de-ia.fixture.js'
import { OperadorFixtures } from './operador-session.fixture.js'
import { ESPERA_DO_AUTOR, esperarErro, nomeQueVemPrimeiro, pedir, segurarODesativar as segurarODesativarNoBanco, subirApiDoPainel, UUID, type Resposta } from './painel.fixture.js'
import { SessaoFixtures, type TestSessao } from './sessao.fixture.js'
import { chamar, type RespostaHttp } from './test-api.js'
import { esperarNaTrava, WriteBlockTrigger } from './write-block-trigger.js'

/**
 * A Operação suspende e retoma uma função numa escola (agentes, tarefa 3.0; `cenarios.md` §2, RF8, RF10 e RF13, §3 e §4): `GET`, `POST …/suspender` e `POST …/retomar` de
 * `/v1/operacao/escolas/:id/funcoes`, com a API montada pelo `AppModule`, o Postgres e o Redis do compose de teste, a fila de IA de verdade e o adaptador falso. A
 * escola A e a B são montadas pela API, e **toda suspensão da Turmma de A e de B sai desta suíte pelas rotas da Operação**; só a "em todas" (que as rotas da 4.0 gravam) é inserida à mão.
 *
 * A fila de IA sobe **desligada** (`semConsumir`): o primeiro caso do arquivo precisa da execução pendente de antes da suspensão, e quem a liga é o caso que precisa de
 * modelo (`ligarAFila`), uma vez só. Cada caso desfaz o que gravou em A e em B (`afterEach`), porque as escolas da bancada ficam no banco compartilhado.
 */
describe('a Operação suspende e retoma uma função numa escola (agentes, tarefa 3.0)', () => {
  const bancada = new SessaoFixtures()
  const operadores = new OperadorFixtures()
  const medidor = new MedidorDeTeste()
  const linhasDeLog: string[] = []
  const redesCriadas: string[] = []
  const escolasCriadas: string[] = []
  let fila: FilaDeIa
  let url: string
  let a: EscolaComAssistente
  let b: EscolaComAssistente
  let ligada = false

  const ENUNCIADO = 'Explique o que é o reagente limitante de uma reação química.'
  /** O apelido da suspensão "em todas" que o teste insere à mão: a das rotas da 4.0 ainda não existe. */
  const APELIDO_DA_GLOBAL = 'operador-global-teste'
  const pool = bancada.pool
  const sql = async <Registro extends Record<string, unknown>>(texto: string, valores: unknown[] = []): Promise<Registro[]> => (await pool.query(texto, valores)).rows as Registro[]

  const caminhoDe = (escolaId: string, chave?: string, acao?: 'suspender' | 'retomar') => `/v1/operacao/escolas/${escolaId}/funcoes${chave === undefined ? '' : `/${chave}/${acao ?? 'suspender'}`}`
  const ler = (token: string, escolaId: string) => pedir(url, 'GET', caminhoDe(escolaId), token)
  const suspender = (token: string, escolaId: string, chave: string, corpo: unknown = { motivo: 'incidente' }) => pedir(url, 'POST', caminhoDe(escolaId, chave, 'suspender'), token, corpo)
  const retomar = (token: string, escolaId: string, chave: string, corpo?: unknown) => pedir(url, 'POST', caminhoDe(escolaId, chave, 'retomar'), token, corpo)

  /** A função como a Operação a leu da escola. O `parse` é estrito: campo a mais no corpo reprova aqui. */
  const funcaoDa = (resposta: Resposta, chave: ChaveDeFuncao): FuncaoDaEscolaNaOperacao => {
    const funcao = funcoesDaEscolaNaOperacaoResponseSchema.parse(resposta.corpo).funcoes.find((candidata) => candidata.chave === chave)
    if (funcao === undefined) throw new Error(`a resposta não traz ${chave}`)
    return funcao
  }

  /** O que a Governança da coordenação faz: a suspensão e a retomada dela, pelas rotas dela. */
  const daCoordenacao = async (escola: EscolaComAssistente, acao: 'suspender' | 'retomar', chave: ChaveDeFuncao): Promise<RespostaHttp> =>
    chamar(url, 'POST', `/v1/governanca/funcoes/${chave}/${acao}`, await escola.coordenacao.tokenNovo(), acao === 'suspender' ? { motivo: 'revisao_pedagogica' } : {})

  /** A suspensão "em todas as escolas": as rotas dela são da 4.0, e a linha é gravada como elas a gravarão. */
  const suspenderEmTodas = (chave: ChaveDeFuncao) => sql("insert into suspensao_pela_turmma (escola_id, funcao, motivo, suspensa_por) values (null, $1, 'troca_de_modelo_ou_prompt', $2)", [chave, APELIDO_DA_GLOBAL])

  const vigentesDaTurmma = (escolaId: string) =>
    sql<{ funcao: string; motivo: string; suspensa_por: string }>('select funcao, motivo, suspensa_por from suspensao_pela_turmma where escola_id = $1 and retomada_em is null order by funcao', [escolaId])
  const linhasDaTurmma = (escolaId: string, chave: string) => sql<{ id: string; suspensa_por: string; retomada_por: string | null; retomada_em: Date | null; suspensa_em: Date }>('select id, suspensa_por, retomada_por, retomada_em, suspensa_em from suspensao_pela_turmma where escola_id = $1 and funcao = $2 order by suspensa_em', [escolaId, chave])
  const auditoriasDaTurmma = (escolaId: string) =>
    sql<{ acao: string; escola_id: string | null; autor_operador: string | null; autor_usuario_id: string | null; entidade: string; entidade_id: string; antes: unknown; depois: unknown }>(
      "select acao, escola_id, autor_operador, autor_usuario_id, entidade, entidade_id, antes, depois from auditoria where escola_id = $1 and acao in ('funcao.suspensa_pela_turmma', 'funcao.retomada_pela_turmma') order by em, id",
      [escolaId],
    )
  const linhasComEvento = (evento: string) => linhasDeLog.map((linha) => JSON.parse(linha) as Record<string, unknown>).filter((linha) => linha['msg'] === evento)
  /** O corpo do erro sem o `requisicaoId`, que muda a cada pedido: o resto tem de ser igual, byte a byte. */
  const semRequisicaoId = (resposta: Resposta): unknown => {
    const { requisicaoId: _requisicaoId, ...erro } = (resposta.corpo as { erro: Record<string, unknown> }).erro
    return { status: resposta.status, erro }
  }

  /** O pedido de Rubrica, o cartão da conversa e das ferramentas (`conversa_e_ferramentas`), como o navegador o manda. */
  const corpoDaRubrica = (escola: EscolaComAssistente): Record<string, unknown> => ({ turmaId: escola.turma, disciplinaId: escola.quimica, formato: 'discursiva', enunciado: ENUNCIADO, niveis: 3, chaveEnvio: randomUUID() })
  const pedirRubrica = async (sessao: TestSessao, pedido: unknown): Promise<RespostaHttp> => chamar(fila.api.url, 'POST', '/v1/ferramentas/rubrica/gerar', await sessao.tokenNovo(), pedido)
  /** O que o pedido de rubrica pode criar: a execução, o artefato, a chamada ao modelo (o consumo) e a entrega. */
  const gravado = async (escola: { readonly escolaId: string }) => Promise.all(['execucao_agente', 'artefato', 'consumo_ia', 'entrega'].map((tabela) => contarNaEscola(bancada, tabela, escola.escolaId)))

  function ligarAFila(): void {
    if (ligada) return
    fila.ligar()
    ligada = true
  }

  beforeAll(async () => {
    fila = await FilaDeIa.subir(medidor.medidor, {}, linhasDeLog, { semConsumir: true })
    url = fila.api.url
    a = await montarEscolaComAssistente(fila.api, bancada)
    b = await montarEscolaComAssistente(fila.api, bancada)
  })

  beforeEach(async () => {
    await zerarLimiteDePedidosDeIa(fila.api)
  })

  /** As duas escolas da bancada ficam no banco: cada caso devolve o que gravou nelas (a suspensão da Turmma, a da coordenação e a auditoria das duas). */
  afterEach(async () => {
    fila.restaurar()
    const escolas = [a.escolaId, b.escolaId, ...escolasCriadas]
    await sql('delete from suspensao_pela_turmma where escola_id = any($1::uuid[]) or suspensa_por = $2', [escolas, APELIDO_DA_GLOBAL])
    await sql('delete from suspensao_de_funcao where escola_id = any($1::uuid[])', [escolas])
    await sql("delete from auditoria where escola_id = any($1::uuid[]) and acao in ('funcao.suspensa_pela_turmma', 'funcao.retomada_pela_turmma')", [escolas])
  })

  afterAll(async () => {
    await fila.ociosa()
    await fila.fechar()
    await sql('delete from auditoria where escola_id = any($1::uuid[]) or entidade_id = any($2::uuid[])', [escolasCriadas, redesCriadas])
    await sql('delete from escola where id = any($1::uuid[])', [escolasCriadas])
    await sql('delete from rede where id = any($1::uuid[])', [redesCriadas])
    await bancada.fechar()
    await operadores.fechar()
    await medidor.encerrar()
  })

  describe('a suspensão chega ao pedido e à fila', () => {
    // Este é o primeiro caso do arquivo, de propósito: precisa da fila desligada, para a execução ficar pendente até a Turmma suspender.
    it('a execução pendente de A, de antes da suspensão, falha com FUNCAO_SUSPENSA sem chamar o modelo, e não deixa consumo', async () => {
      expect(ligada, 'este caso roda antes de qualquer outro, com a fila desligada').toBe(false)
      const chamadas: string[] = []
      fila.comModelo(((pedido) => {
        chamadas.push(pedido.tarefa.nome)
        return fila.falso().generate(pedido)
      }) as ModeloDeTeste)
      const operador = await operadores.operadorComSessao()
      const consumoAntes = await contarNaEscola(bancada, 'consumo_ia', a.escolaId)

      const resposta = await pedirRubrica(a.professora, corpoDaRubrica(a))
      expect(resposta.status).toBe(202)
      const execucaoId = String(resposta.corpo['execucaoId'])
      expect(await sql('select estado from execucao_agente where id = $1', [execucaoId])).toEqual([{ estado: 'pendente' }])
      expect((await suspender(operador.token, a.escolaId, 'conversa_e_ferramentas')).status).toBe(200)

      ligarAFila()
      expect(await execucaoTerminada(fila.api, a.professora, execucaoId)).toMatchObject({ estado: 'falhou', erro: 'FUNCAO_SUSPENSA', resultado: null })
      expect(chamadas).toEqual([])
      expect(await contarNaEscola(bancada, 'consumo_ia', a.escolaId)).toBe(consumoAntes)
    })

    it('suspende a ferramenta em A: o POST de A recusa FUNCAO_SUSPENSA sem gravar nada, o de B conclui, e retomada a de A o mesmo pedido é aceito', async () => {
      ligarAFila()
      const operador = await operadores.operadorComSessao()
      expect((await suspender(operador.token, a.escolaId, 'conversa_e_ferramentas')).status).toBe(200)

      const antes = await gravado(a)
      const recusado = await pedirRubrica(a.professora, corpoDaRubrica(a))
      expect({ status: recusado.status, codigo: recusado.corpo.erro?.codigo }).toEqual({ status: 409, codigo: 'FUNCAO_SUSPENSA' })
      expect(await gravado(a)).toEqual(antes)

      const emB = await pedirRubrica(b.professora, corpoDaRubrica(b))
      expect(emB.status).toBe(202)
      expect(await execucaoTerminada(fila.api, b.professora, String(emB.corpo['execucaoId']))).toMatchObject({ estado: 'concluida', erro: null })

      expect((await retomar(operador.token, a.escolaId, 'conversa_e_ferramentas')).status).toBe(200)
      expect((await pedirRubrica(a.professora, corpoDaRubrica(a))).status).toBe(202)
      await fila.ociosa()
    })
  })

  describe('GET /v1/operacao/escolas/:id/funcoes', () => {
    it('as sete funções na ordem do catálogo, e a adaptação com as três vigentes: em todas, nesta escola e a da coordenação, sem quem suspendeu da coordenação', async () => {
      const operador = await operadores.operadorComSessao()
      expect((await suspender(operador.token, a.escolaId, 'adaptacao', { motivo: 'erro_recorrente' })).status).toBe(200)
      await suspenderEmTodas('adaptacao')
      expect((await daCoordenacao(a, 'suspender', 'adaptacao')).status).toBe(200)

      const resposta = await ler(operador.token, a.escolaId)
      expect(resposta.status).toBe(200)
      expect(resposta.cacheControl).toBe('no-store')
      const lida = funcoesDaEscolaNaOperacaoResponseSchema.parse(resposta.corpo)
      expect(lida.funcoes.map((funcao) => funcao.chave)).toEqual(CHAVES_DE_FUNCAO)
      expect(lida.funcoes.map((funcao) => funcao.nome)).toEqual(CHAVES_DE_FUNCAO.map((chave) => FUNCOES[chave].nome))
      expect(funcaoDa(resposta, 'adaptacao')).toEqual({
        chave: 'adaptacao',
        nome: 'Adaptação',
        emTodas: { suspensaEm: expect.any(String), motivo: 'troca_de_modelo_ou_prompt', suspensaPor: APELIDO_DA_GLOBAL },
        naEscola: { suspensaEm: expect.any(String), motivo: 'erro_recorrente', suspensaPor: operador.apelido },
        pelaCoordenacao: { suspensaEm: expect.any(String), motivo: 'revisao_pedagogica' },
      })
      // As outras seis não têm nenhuma das três: a suspensão de uma função não vaza para a vizinha.
      expect(lida.funcoes.filter((funcao) => funcao.chave !== 'adaptacao').every((funcao) => funcao.emTodas === null && funcao.naEscola === null && funcao.pelaCoordenacao === null)).toBe(true)
      // A coordenação suspende por id de pessoa da escola, e a Operação não o lê.
      expect(resposta.texto).not.toContain(a.coordenacao.usuarioId)
    })

    it('com a B suspensa pela Turmma e pela coordenação, o GET de A não traz nada de B (A sem nenhuma), e o de B traz as dela', async () => {
      const deA = await operadores.operadorComSessao()
      const deB = await operadores.operadorComSessao()
      expect((await suspender(deB.token, b.escolaId, 'tutor_com_o_aluno')).status).toBe(200)
      expect((await daCoordenacao(b, 'suspender', 'resumo_e_alerta')).status).toBe(200)

      const emA = await ler(deA.token, a.escolaId)
      expect(funcoesDaEscolaNaOperacaoResponseSchema.parse(emA.corpo).funcoes.every((funcao) => funcao.emTodas === null && funcao.naEscola === null && funcao.pelaCoordenacao === null)).toBe(true)
      expect(emA.texto).not.toContain(deB.apelido)

      const emB = await ler(deA.token, b.escolaId)
      expect(funcaoDa(emB, 'tutor_com_o_aluno').naEscola).toMatchObject({ motivo: 'incidente', suspensaPor: deB.apelido })
      expect(funcaoDa(emB, 'resumo_e_alerta').pelaCoordenacao).toMatchObject({ motivo: 'revisao_pedagogica' })
    })
  })

  describe('a entrada, o guard e o limite', () => {
    it.each([
      { rotulo: 'incidente grave (fora da lista)', corpo: { motivo: 'incidente grave' } },
      { rotulo: 'texto livre com nome de pessoa', corpo: { motivo: 'a professora Ana errou a correção' } },
      { rotulo: 'sem motivo', corpo: {} },
      { rotulo: 'motivo nulo', corpo: { motivo: null } },
      { rotulo: 'o motivo da coordenação', corpo: { motivo: 'revisao_pedagogica' } },
    ])('motivo fora da lista (%#: $rotulo): 400 ENTRADA_INVALIDA, sem suspensão nem auditoria', async ({ corpo }) => {
      const operador = await operadores.operadorComSessao()
      esperarErro(await suspender(operador.token, a.escolaId, 'sinais_para_o_professor', corpo), 400, ErrorCode.ENTRADA_INVALIDA)
      expect(await vigentesDaTurmma(a.escolaId)).toEqual([])
      expect(await auditoriasDaTurmma(a.escolaId)).toEqual([])
    })

    it('corpo com autor, escola ou qualquer campo a mais é 400 ENTRADA_INVALIDA, no suspender e no retomar, e a suspensão vigente segue', async () => {
      const operador = await operadores.operadorComSessao()
      for (const extra of [{ autor: 'outro-operador' }, { escolaId: b.escolaId }, { suspensaPor: 'outro-operador' }]) {
        esperarErro(await suspender(operador.token, a.escolaId, 'sinais_para_o_professor', { motivo: 'incidente', ...extra }), 400, ErrorCode.ENTRADA_INVALIDA)
      }
      expect(await vigentesDaTurmma(a.escolaId)).toEqual([])
      expect((await suspender(operador.token, a.escolaId, 'sinais_para_o_professor')).status).toBe(200)
      for (const extra of [{ autor: 'outro-operador' }, { motivo: 'incidente' }]) esperarErro(await retomar(operador.token, a.escolaId, 'sinais_para_o_professor', extra), 400, ErrorCode.ENTRADA_INVALIDA)
      expect(await vigentesDaTurmma(a.escolaId)).toEqual([{ funcao: 'sinais_para_o_professor', motivo: 'incidente', suspensa_por: operador.apelido }])
      expect((await auditoriasDaTurmma(a.escolaId)).map((registro) => registro.acao)).toEqual(['funcao.suspensa_pela_turmma'])
    })

    describe('o limite do operador (rl:op)', () => {
      // A segunda API escreve no mesmo `linhasDeLog`: o logger do Nest é estático, e o da última API montada vale para o processo todo.
      const LIMITE = 3
      let appLimitado: INestApplication
      let urlLimitada: string

      beforeAll(async () => {
        ;({ app: appLimitado, url: urlLimitada } = await subirApiDoPainel(linhasDeLog, { LIMITE_REQ_OPERADOR_MIN: String(LIMITE) }))
      })

      afterAll(async () => {
        await appLimitado.close()
      })

      it('acima do rl:op do operador, 429 LIMITE_EXCEDIDO com Retry-After e nada suspenso; outro operador, atrás do mesmo IP, segue', async () => {
        const operador = await operadores.operadorComSessao()
        const outro = await operadores.operadorComSessao()
        for (let vez = 1; vez <= LIMITE; vez++) expect((await pedir(urlLimitada, 'GET', caminhoDe(a.escolaId), operador.token)).status).toBe(200)

        const recusado = await pedir(urlLimitada, 'POST', caminhoDe(a.escolaId, 'resumo_e_alerta', 'suspender'), operador.token, { motivo: 'incidente' })
        esperarErro(recusado, 429, ErrorCode.LIMITE_EXCEDIDO)
        expect(Number(recusado.retryAfter)).toBeGreaterThanOrEqual(1)
        expect(await vigentesDaTurmma(a.escolaId)).toEqual([])
        expect(await auditoriasDaTurmma(a.escolaId)).toEqual([])

        expect((await pedir(urlLimitada, 'POST', caminhoDe(a.escolaId, 'resumo_e_alerta', 'suspender'), outro.token, { motivo: 'incidente' })).status).toBe(200)
        expect(await vigentesDaTurmma(a.escolaId)).toEqual([{ funcao: 'resumo_e_alerta', motivo: 'incidente', suspensa_por: outro.apelido }])
      })
    })

    describe('E11: o operador desativado no meio da escrita', () => {
      it('suspender: com o desativar segurando a linha do operador, a escrita espera o for share, responde 401 SESSAO_ENCERRADA e não grava nada', async () => {
        const sessao = await operadores.operadorComSessao()
        const desativar = await segurarODesativarNoBanco(pool, sessao.operadorId)
        try {
          const pedido = suspender(sessao.token, a.escolaId, 'sinais_para_o_professor')
          await esperarNaTrava(pool, ESPERA_DO_AUTOR)
          await desativar.confirmar()
          esperarErro(await pedido, 401, ErrorCode.SESSAO_ENCERRADA)
        } finally {
          await desativar.desfazer()
        }
        expect(await vigentesDaTurmma(a.escolaId)).toEqual([])
        expect(await auditoriasDaTurmma(a.escolaId)).toEqual([])
      })

      it('retomar: o mesmo; a suspensão segue vigente e não há auditoria da retomada', async () => {
        const quemSuspendeu = await operadores.operadorComSessao()
        expect((await suspender(quemSuspendeu.token, a.escolaId, 'sinais_para_o_professor')).status).toBe(200)
        const sessao = await operadores.operadorComSessao()
        const desativar = await segurarODesativarNoBanco(pool, sessao.operadorId)
        try {
          const pedido = retomar(sessao.token, a.escolaId, 'sinais_para_o_professor')
          await esperarNaTrava(pool, ESPERA_DO_AUTOR)
          await desativar.confirmar()
          esperarErro(await pedido, 401, ErrorCode.SESSAO_ENCERRADA)
        } finally {
          await desativar.desfazer()
        }
        expect(await vigentesDaTurmma(a.escolaId)).toEqual([{ funcao: 'sinais_para_o_professor', motivo: 'incidente', suspensa_por: quemSuspendeu.apelido }])
        expect((await auditoriasDaTurmma(a.escolaId)).map((registro) => registro.acao)).toEqual(['funcao.suspensa_pela_turmma'])
      })
    })
  })

  describe('NAO_ENCONTRADO, o mesmo para o que não existe e para o que não está suspenso (regra 10, item 6)', () => {
    it('escola que não existe, ou id que não é UUID, no GET e nos dois POST: NAO_ENCONTRADO com o corpo de retomar o que não está suspenso numa escola que existe, e nada gravado', async () => {
      const operador = await operadores.operadorComSessao()
      const referencia = await retomar(operador.token, a.escolaId, 'sinais_para_o_professor')
      esperarErro(referencia, 404, ErrorCode.NAO_ENCONTRADO)
      const inexistente = randomUUID()
      for (const id of [inexistente, 'nao-e-um-uuid', '1837']) {
        for (const resposta of [await ler(operador.token, id), await suspender(operador.token, id, 'sinais_para_o_professor'), await retomar(operador.token, id, 'sinais_para_o_professor')]) {
          esperarErro(resposta, 404, ErrorCode.NAO_ENCONTRADO)
          expect(semRequisicaoId(resposta), id).toEqual(semRequisicaoId(referencia))
          expect(resposta.texto).not.toContain(id)
        }
      }
      expect(await sql('select 1 from suspensao_pela_turmma where escola_id = $1', [inexistente])).toEqual([])
      expect(await sql('select 1 from auditoria where escola_id = $1', [inexistente])).toEqual([])
    })

    it('chave fora do catálogo, no suspender e no retomar: NAO_ENCONTRADO igual ao da chave válida que não está suspensa, sem suspensão nem auditoria', async () => {
      const operador = await operadores.operadorComSessao()
      const referencia = await retomar(operador.token, a.escolaId, 'sinais_para_o_professor')
      esperarErro(referencia, 404, ErrorCode.NAO_ENCONTRADO)
      for (const chave of ['corretor', 'tutor', 'toString', '__proto__']) {
        const doSuspender = await suspender(operador.token, a.escolaId, chave)
        const doRetomar = await retomar(operador.token, a.escolaId, chave)
        for (const resposta of [doSuspender, doRetomar]) {
          esperarErro(resposta, 404, ErrorCode.NAO_ENCONTRADO)
          expect(semRequisicaoId(resposta), chave).toEqual(semRequisicaoId(referencia))
        }
      }
      expect(await vigentesDaTurmma(a.escolaId)).toEqual([])
      expect(await auditoriasDaTurmma(a.escolaId)).toEqual([])
    })

    it('retomar o que não está suspenso: NAO_ENCONTRADO sem auditoria, e a suspensão vigente da coordenação segue', async () => {
      const operador = await operadores.operadorComSessao()
      expect((await daCoordenacao(a, 'suspender', 'adaptacao')).status).toBe(200)
      esperarErro(await retomar(operador.token, a.escolaId, 'adaptacao'), 404, ErrorCode.NAO_ENCONTRADO)
      expect(funcaoDa(await ler(operador.token, a.escolaId), 'adaptacao')).toMatchObject({ emTodas: null, naEscola: null, pelaCoordenacao: { motivo: 'revisao_pedagogica' } })
      expect(await auditoriasDaTurmma(a.escolaId)).toEqual([])
    })
  })

  describe('RF10: a da Turmma e a da coordenação são independentes, e nenhuma retoma a outra', () => {
    it('só a da coordenação: a Operação retoma e recebe NAO_ENCONTRADO, e a da coordenação segue', async () => {
      const operador = await operadores.operadorComSessao()
      await daCoordenacao(a, 'suspender', 'correcao_de_objetiva')
      esperarErro(await retomar(operador.token, a.escolaId, 'correcao_de_objetiva'), 404, ErrorCode.NAO_ENCONTRADO)
      const funcao = funcaoDa(await ler(operador.token, a.escolaId), 'correcao_de_objetiva')
      expect([funcao.emTodas, funcao.naEscola]).toEqual([null, null])
      expect(funcao.pelaCoordenacao).not.toBeNull()
    })

    it('as duas; a coordenação retoma a dela: a da Turmma segue vigente, e a função continua suspensa', async () => {
      const operador = await operadores.operadorComSessao()
      expect((await suspender(operador.token, a.escolaId, 'correcao_de_objetiva')).status).toBe(200)
      expect((await daCoordenacao(a, 'suspender', 'correcao_de_objetiva')).status).toBe(200)
      expect((await daCoordenacao(a, 'retomar', 'correcao_de_objetiva')).status).toBe(200)
      const funcao = funcaoDa(await ler(operador.token, a.escolaId), 'correcao_de_objetiva')
      expect(funcao.pelaCoordenacao).toBeNull()
      expect(funcao.emTodas).toBeNull()
      expect(funcao.naEscola).toMatchObject({ suspensaPor: operador.apelido })
      expect(await vigentesDaTurmma(a.escolaId)).toEqual([{ funcao: 'correcao_de_objetiva', motivo: 'incidente', suspensa_por: operador.apelido }])
    })

    it('as duas; a Operação retoma a dela: a da coordenação segue vigente', async () => {
      const operador = await operadores.operadorComSessao()
      expect((await suspender(operador.token, a.escolaId, 'correcao_de_objetiva')).status).toBe(200)
      expect((await daCoordenacao(a, 'suspender', 'correcao_de_objetiva')).status).toBe(200)
      expect((await retomar(operador.token, a.escolaId, 'correcao_de_objetiva')).status).toBe(200)
      const funcao = funcaoDa(await ler(operador.token, a.escolaId), 'correcao_de_objetiva')
      expect(funcao.naEscola).toBeNull()
      expect(funcao.pelaCoordenacao).toMatchObject({ motivo: 'revisao_pedagogica' })
      expect(await sql('select 1 from suspensao_de_funcao where escola_id = $1 and funcao = $2 and retomada_em is null', [a.escolaId, 'correcao_de_objetiva'])).toHaveLength(1)
    })

    it('só a da Turmma; a coordenação tenta retomar: NAO_ENCONTRADO, e a da Turmma segue vigente', async () => {
      const operador = await operadores.operadorComSessao()
      expect((await suspender(operador.token, a.escolaId, 'correcao_de_objetiva')).status).toBe(200)
      const tentativa = await daCoordenacao(a, 'retomar', 'correcao_de_objetiva')
      expect({ status: tentativa.status, codigo: tentativa.corpo.erro?.codigo }).toEqual({ status: 404, codigo: 'NAO_ENCONTRADO' })
      // A da Turmma é da Turmma: não aparece como da coordenação, nem como "em todas".
      const funcao = funcaoDa(await ler(operador.token, a.escolaId), 'correcao_de_objetiva')
      expect(funcao.naEscola).not.toBeNull()
      expect([funcao.emTodas, funcao.pelaCoordenacao]).toEqual([null, null])
      expect(await vigentesDaTurmma(a.escolaId)).toHaveLength(1)
    })

    it('em todas e na escola coexistem: retomar a da escola não retoma a em todas, e a Operação não retoma a em todas por esta rota', async () => {
      const operador = await operadores.operadorComSessao()
      await suspenderEmTodas('tutor_com_o_aluno')
      expect((await suspender(operador.token, a.escolaId, 'tutor_com_o_aluno')).status).toBe(200)
      expect(funcaoDa(await ler(operador.token, a.escolaId), 'tutor_com_o_aluno')).toMatchObject({ emTodas: { suspensaPor: APELIDO_DA_GLOBAL }, naEscola: { suspensaPor: operador.apelido } })

      expect((await retomar(operador.token, a.escolaId, 'tutor_com_o_aluno')).status).toBe(200)
      expect(funcaoDa(await ler(operador.token, a.escolaId), 'tutor_com_o_aluno')).toMatchObject({ emTodas: { suspensaPor: APELIDO_DA_GLOBAL }, naEscola: null })
      esperarErro(await retomar(operador.token, a.escolaId, 'tutor_com_o_aluno'), 404, ErrorCode.NAO_ENCONTRADO)
      expect(await sql('select 1 from suspensao_pela_turmma where escola_id is null and suspensa_por = $1 and funcao = $2 and retomada_em is null', [APELIDO_DA_GLOBAL, 'tutor_com_o_aluno'])).toHaveLength(1)
    })
  })

  describe('isolamento: o que se faz numa escola não alcança a outra', () => {
    it('retomar em A com a B suspensa é NAO_ENCONTRADO e não fecha a de B; e suspender em A com a B já suspensa grava a linha própria de A', async () => {
      const operador = await operadores.operadorComSessao()
      expect((await suspender(operador.token, b.escolaId, 'adaptacao')).status).toBe(200)
      esperarErro(await retomar(operador.token, a.escolaId, 'adaptacao'), 404, ErrorCode.NAO_ENCONTRADO)
      expect(await vigentesDaTurmma(b.escolaId)).toHaveLength(1)

      expect((await suspender(operador.token, a.escolaId, 'adaptacao')).status).toBe(200)
      expect(await vigentesDaTurmma(a.escolaId)).toHaveLength(1)
      expect(await vigentesDaTurmma(b.escolaId)).toHaveLength(1)
      expect((await retomar(operador.token, a.escolaId, 'adaptacao')).status).toBe(200)
      expect(await vigentesDaTurmma(a.escolaId)).toEqual([])
      expect(await vigentesDaTurmma(b.escolaId)).toHaveLength(1)
    })
  })

  describe('a retomada fecha só a função pedida', () => {
    it('com duas funções suspensas em A, retomar uma deixa a outra suspensa, e a retomada da que já foi retomada não alcança a vizinha', async () => {
      const operador = await operadores.operadorComSessao()
      expect((await suspender(operador.token, a.escolaId, 'adaptacao')).status).toBe(200)
      expect((await suspender(operador.token, a.escolaId, 'resumo_e_alerta')).status).toBe(200)
      expect((await retomar(operador.token, a.escolaId, 'adaptacao')).status).toBe(200)
      esperarErro(await retomar(operador.token, a.escolaId, 'adaptacao'), 404, ErrorCode.NAO_ENCONTRADO)
      expect(await vigentesDaTurmma(a.escolaId)).toEqual([{ funcao: 'resumo_e_alerta', motivo: 'incidente', suspensa_por: operador.apelido }])
      expect(funcaoDa(await ler(operador.token, a.escolaId), 'adaptacao').naEscola).toBeNull()
    })
  })

  describe('RF13: a auditoria na escola, com o autor como "Turmma", e o registro da Operação com o apelido', () => {
    it('suspender em A: uma funcao.suspensa_pela_turmma em A, com o apelido em autor_operador e sem usuário, e nenhuma em B', async () => {
      const operador = await operadores.operadorComSessao()
      expect((await suspender(operador.token, a.escolaId, 'correcao_de_objetiva', { motivo: 'erro_recorrente' })).status).toBe(200)
      // O segundo clique acha a vigente, devolve a função como está e não grava segunda linha nem segunda auditoria.
      expect((await suspender(operador.token, a.escolaId, 'correcao_de_objetiva', { motivo: 'incidente' })).status).toBe(200)

      expect(await linhasDaTurmma(a.escolaId, 'correcao_de_objetiva')).toHaveLength(1)
      const [linha] = await linhasDaTurmma(a.escolaId, 'correcao_de_objetiva')
      expect(linha).toMatchObject({ suspensa_por: operador.apelido, retomada_em: null })
      expect(await auditoriasDaTurmma(a.escolaId)).toEqual([
        {
          acao: 'funcao.suspensa_pela_turmma',
          escola_id: a.escolaId,
          autor_operador: operador.apelido,
          autor_usuario_id: null,
          entidade: 'suspensao_pela_turmma',
          entidade_id: linha?.id,
          antes: null,
          depois: { funcao: 'correcao_de_objetiva', motivo: 'erro_recorrente', emTodas: false },
        },
      ])
      expect(await auditoriasDaTurmma(b.escolaId)).toEqual([])
    })

    it('retomar duas vezes, em sequência: a primeira audita a retomada, a segunda é NAO_ENCONTRADO e não audita', async () => {
      const operador = await operadores.operadorComSessao()
      const quemRetoma = await operadores.operadorComSessao()
      expect((await suspender(operador.token, a.escolaId, 'correcao_de_objetiva')).status).toBe(200)
      expect((await retomar(quemRetoma.token, a.escolaId, 'correcao_de_objetiva')).status).toBe(200)
      esperarErro(await retomar(quemRetoma.token, a.escolaId, 'correcao_de_objetiva'), 404, ErrorCode.NAO_ENCONTRADO)

      const [linha] = await linhasDaTurmma(a.escolaId, 'correcao_de_objetiva')
      expect(linha).toMatchObject({ suspensa_por: operador.apelido, retomada_por: quemRetoma.apelido })
      expect(linha?.retomada_em?.getTime()).toBeGreaterThanOrEqual(linha?.suspensa_em.getTime() ?? Number.POSITIVE_INFINITY)
      expect((await auditoriasDaTurmma(a.escolaId)).map((registro) => [registro.acao, registro.autor_operador, registro.entidade_id, registro.antes, registro.depois])).toEqual([
        ['funcao.suspensa_pela_turmma', operador.apelido, linha?.id, null, { funcao: 'correcao_de_objetiva', motivo: 'incidente', emTodas: false }],
        [
          'funcao.retomada_pela_turmma',
          quemRetoma.apelido,
          linha?.id,
          { funcao: 'correcao_de_objetiva', suspensaEm: linha?.suspensa_em.toISOString(), emTodas: false },
          { retomadaEm: linha?.retomada_em?.toISOString() },
        ],
      ])
    })

    it('a coordenação lê a auditoria da escola: o autor é "Turmma", e o apelido do operador não está em nenhum registro', async () => {
      const operador = await operadores.operadorComSessao()
      expect((await suspender(operador.token, a.escolaId, 'correcao_de_objetiva')).status).toBe(200)
      expect((await retomar(operador.token, a.escolaId, 'correcao_de_objetiva')).status).toBe(200)

      const registros = await runInContext({ requisicaoId: randomUUID(), escolaId: a.escolaId }, () => new AuditoriaRepository(fila.banco).listDaEscola(500))
      const daTurmma = registros.filter((registro) => registro.acao.endsWith('_pela_turmma'))
      expect(daTurmma.map((registro) => [registro.acao, registro.autorOperador, registro.autorUsuarioId])).toEqual([
        ['funcao.retomada_pela_turmma', 'Turmma', null],
        ['funcao.suspensa_pela_turmma', 'Turmma', null],
      ])
      expect(JSON.stringify(registros)).not.toContain(operador.apelido)
      // O apelido continua onde só a Operação o lê.
      expect(await sql('select 1 from auditoria where escola_id = $1 and autor_operador = $2', [a.escolaId, operador.apelido])).toHaveLength(2)
    })

    it('o log de suspender e de retomar leva só o evento e o id da escola, uma linha cada, e nenhum apelido; a suspensão repetida não loga de novo', async () => {
      const operador = await operadores.operadorComSessao()
      linhasDeLog.length = 0
      expect((await suspender(operador.token, a.escolaId, 'correcao_de_objetiva')).status).toBe(200)
      expect((await suspender(operador.token, a.escolaId, 'correcao_de_objetiva')).status).toBe(200)
      expect((await retomar(operador.token, a.escolaId, 'correcao_de_objetiva')).status).toBe(200)
      esperarErro(await retomar(operador.token, a.escolaId, 'correcao_de_objetiva'), 404, ErrorCode.NAO_ENCONTRADO)

      // Os ids do contexto da requisição seguem na linha (o operador e a requisição), com a escola do caminho: o apelido não está em nenhuma.
      const doContexto = { escolaId: a.escolaId, operadorId: operador.operadorId, requisicaoId: expect.stringMatching(UUID) }
      expect(linhasComEvento('operacao.funcao.suspensa')).toEqual([expect.objectContaining(doContexto)])
      expect(linhasComEvento('operacao.funcao.retomada')).toEqual([expect.objectContaining(doContexto)])
      // A requisição da linha de log é a da auditoria do mesmo ato: a escrita roda no contexto da requisição da chamada, e não num sorteado.
      const requisicoesDaAuditoria = (await sql<{ requisicao_id: string }>("select requisicao_id from auditoria where escola_id = $1 and acao in ('funcao.suspensa_pela_turmma', 'funcao.retomada_pela_turmma') order by em, id", [a.escolaId])).map((linha) => linha.requisicao_id)
      expect(requisicoesDaAuditoria).toEqual([linhasComEvento('operacao.funcao.suspensa')[0]?.['requisicaoId'], linhasComEvento('operacao.funcao.retomada')[0]?.['requisicaoId']])
      expect(linhasDeLog.join('\n')).not.toContain(operador.apelido)
      for (const linha of [...linhasComEvento('operacao.funcao.suspensa'), ...linhasComEvento('operacao.funcao.retomada')]) expect(JSON.stringify(linha)).not.toMatch(/correcao_de_objetiva|incidente/)
    })
  })

  describe('escola sem ano letivo em curso e retomada antes da suspensão', () => {
    it('a escola criada pelo painel, sem ano letivo: o GET e os dois POST funcionam', async () => {
      const operador = await operadores.operadorComSessao()
      const rede = { id: randomUUID(), nome: nomeQueVemPrimeiro('Rede Sintética das Funções'), tipo: 'prefeitura' as const }
      expect((await pedir(url, 'POST', '/v1/operacao/redes', operador.token, rede)).status).toBe(201)
      redesCriadas.push(rede.id)
      const escola = { id: randomUUID(), redeId: rede.id, nome: nomeQueVemPrimeiro('Colégio Sintético das Funções'), slug: `funcoes-${randomUUID().slice(0, 12)}` }
      expect((await pedir(url, 'POST', '/v1/operacao/escolas', operador.token, escola)).status).toBe(201)
      escolasCriadas.push(escola.id)
      expect(await sql('select 1 from ano_letivo where escola_id = $1', [escola.id])).toEqual([])

      expect(funcaoDa(await ler(operador.token, escola.id), 'tutor_com_o_aluno')).toMatchObject({ emTodas: null, naEscola: null, pelaCoordenacao: null })
      const suspensa = await suspender(operador.token, escola.id, 'tutor_com_o_aluno')
      expect(suspensa.status).toBe(200)
      expect(funcaoDaEscolaNaOperacaoResponseSchema.parse(suspensa.corpo)).toMatchObject({ chave: 'tutor_com_o_aluno', naEscola: { suspensaPor: operador.apelido } })
      expect((await retomar(operador.token, escola.id, 'tutor_com_o_aluno')).status).toBe(200)
      expect(funcaoDa(await ler(operador.token, escola.id), 'tutor_com_o_aluno').naEscola).toBeNull()
    })

    it('a suspensão com a data do banco adiantada: retomar fecha com a retomada no instante dela, sem violar o check de a retomada vir depois', async () => {
      const operador = await operadores.operadorComSessao()
      await sql("insert into suspensao_pela_turmma (escola_id, funcao, motivo, suspensa_por, suspensa_em) values ($1, 'sinais_para_o_professor', 'incidente', $2, now() + interval '10 minutes')", [a.escolaId, 'operador-teste'])
      expect((await retomar(operador.token, a.escolaId, 'sinais_para_o_professor')).status).toBe(200)
      expect(await sql('select retomada_em = suspensa_em as no_instante from suspensao_pela_turmma where escola_id = $1 and funcao = $2', [a.escolaId, 'sinais_para_o_professor'])).toEqual([{ no_instante: true }])
    })
  })

  describe('corridas: o índice parcial e o returning decidem, e a primeira segura', () => {
    it('suspender × suspender na mesma escola: a segunda espera no índice e responde 200 com a vigente da primeira; uma linha e uma auditoria', async () => {
      const primeiro = await operadores.operadorComSessao()
      const segundo = await operadores.operadorComSessao()
      const gatilho = new WriteBlockTrigger(pool, { tabela: 'suspensao_pela_turmma', evento: 'insert', quando: `new.escola_id = '${a.escolaId}' and new.funcao = 'resumo_e_alerta'` })
      await gatilho.armar()
      try {
        const primeira = suspender(primeiro.token, a.escolaId, 'resumo_e_alerta')
        await gatilho.esperarParadas()
        const segunda = suspender(segundo.token, a.escolaId, 'resumo_e_alerta', { motivo: 'erro_recorrente' })
        // A segunda chegou com a linha da primeira ainda sem commit: o `insert … on conflict do nothing` espera nela.
        await esperarNaTrava(pool, '%insert into "suspensao_pela_turmma"%')
        await gatilho.soltar()
        const respostas = await Promise.all([primeira, segunda])
        expect(respostas.map((resposta) => resposta.status)).toEqual([200, 200])
        // A segunda devolve a vigente que a primeira gravou, com o motivo e o apelido dela.
        for (const resposta of respostas) expect(funcaoDaEscolaNaOperacaoResponseSchema.parse(resposta.corpo).naEscola).toMatchObject({ motivo: 'incidente', suspensaPor: primeiro.apelido })
        expect(await linhasDaTurmma(a.escolaId, 'resumo_e_alerta')).toHaveLength(1)
        expect((await auditoriasDaTurmma(a.escolaId)).map((registro) => [registro.acao, registro.autor_operador])).toEqual([['funcao.suspensa_pela_turmma', primeiro.apelido]])
      } finally {
        await gatilho.desarmar()
      }
    })

    it('retomar × retomar: a primeira segura a linha, a segunda espera e é NAO_ENCONTRADO; uma retomada e uma auditoria', async () => {
      const quemSuspende = await operadores.operadorComSessao()
      const primeiro = await operadores.operadorComSessao()
      const segundo = await operadores.operadorComSessao()
      expect((await suspender(quemSuspende.token, a.escolaId, 'resumo_e_alerta')).status).toBe(200)
      const gatilho = new WriteBlockTrigger(pool, { tabela: 'suspensao_pela_turmma', evento: 'update', quando: `new.escola_id = '${a.escolaId}' and new.funcao = 'resumo_e_alerta' and new.retomada_em is not null` })
      await gatilho.armar()
      try {
        const primeira = retomar(primeiro.token, a.escolaId, 'resumo_e_alerta')
        await gatilho.esperarParadas()
        const segunda = retomar(segundo.token, a.escolaId, 'resumo_e_alerta')
        // A segunda chegou com a linha ainda travada pela primeira: o `update` espera nela, e relê a linha já fechada.
        await esperarNaTrava(pool, '%update "suspensao_pela_turmma"%')
        await gatilho.soltar()
        const [daPrimeira, daSegunda] = await Promise.all([primeira, segunda])
        expect(daPrimeira.status).toBe(200)
        esperarErro(daSegunda, 404, ErrorCode.NAO_ENCONTRADO)
        expect(await linhasDaTurmma(a.escolaId, 'resumo_e_alerta')).toEqual([expect.objectContaining({ retomada_por: primeiro.apelido })])
        expect((await auditoriasDaTurmma(a.escolaId)).map((registro) => [registro.acao, registro.autor_operador])).toEqual([
          ['funcao.suspensa_pela_turmma', quemSuspende.apelido],
          ['funcao.retomada_pela_turmma', primeiro.apelido],
        ])
      } finally {
        await gatilho.desarmar()
      }
    })
  })

  describe('a linha da suspensão e a auditoria são uma transação só', () => {
    /**
     * Um gatilho de restrição **adiado** faz a confirmação falhar: a transação já gravou a linha e a auditoria quando o erro vem. Com a auditoria na mesma transação, as duas caem juntas; com a
     * auditoria numa conexão à parte (`this.banco` no lugar do `tx`), ela já estaria confirmada, e ficaria uma auditoria de uma suspensão que não existe.
     */
    async function falharNaConfirmacao(quando: string, evento: 'insert' | 'update', trabalho: () => Promise<void>): Promise<void> {
      const nome = `falha_na_confirmacao_${randomUUID().replaceAll('-', '')}`
      await sql(`create function ${nome}() returns trigger language plpgsql as $$ begin raise exception 'falha injetada na confirmação'; end $$`)
      await sql(`create constraint trigger ${nome} after ${evento} on suspensao_pela_turmma deferrable initially deferred for each row when (${quando}) execute function ${nome}()`)
      try {
        await trabalho()
      } finally {
        await sql(`drop trigger if exists ${nome} on suspensao_pela_turmma`)
        await sql(`drop function if exists ${nome}()`)
      }
    }

    it('suspender: a confirmação que falha desfaz a linha e a auditoria, e a resposta é erro, não a função suspensa', async () => {
      const operador = await operadores.operadorComSessao()
      await falharNaConfirmacao(`new.escola_id = '${a.escolaId}' and new.funcao = 'resumo_e_alerta'`, 'insert', async () => {
        const resposta = await suspender(operador.token, a.escolaId, 'resumo_e_alerta')
        expect(resposta.status).toBe(500)
      })
      expect(await vigentesDaTurmma(a.escolaId)).toEqual([])
      expect(await auditoriasDaTurmma(a.escolaId)).toEqual([])
      expect(funcaoDa(await ler(operador.token, a.escolaId), 'resumo_e_alerta').naEscola).toBeNull()
    })

    it('retomar: a confirmação que falha desfaz a retomada e a auditoria, e a suspensão segue vigente', async () => {
      const operador = await operadores.operadorComSessao()
      expect((await suspender(operador.token, a.escolaId, 'resumo_e_alerta')).status).toBe(200)
      await falharNaConfirmacao(`new.escola_id = '${a.escolaId}' and new.funcao = 'resumo_e_alerta' and new.retomada_em is not null`, 'update', async () => {
        const resposta = await retomar(operador.token, a.escolaId, 'resumo_e_alerta')
        expect(resposta.status).toBe(500)
      })
      expect(await vigentesDaTurmma(a.escolaId)).toEqual([{ funcao: 'resumo_e_alerta', motivo: 'incidente', suspensa_por: operador.apelido }])
      expect((await auditoriasDaTurmma(a.escolaId)).map((registro) => registro.acao)).toEqual(['funcao.suspensa_pela_turmma'])
    })
  })

  it('o id da suspensão que a auditoria guarda é um UUID, e a resposta do POST é a função como o GET a lê', async () => {
    const operador = await operadores.operadorComSessao()
    const suspensa = await suspender(operador.token, a.escolaId, 'sinais_para_o_professor')
    const doGet = funcaoDa(await ler(operador.token, a.escolaId), 'sinais_para_o_professor')
    expect(funcaoDaEscolaNaOperacaoResponseSchema.parse(suspensa.corpo)).toEqual(doGet)
    expect(suspensa.cacheControl).toBe('no-store')
    const [registro] = await auditoriasDaTurmma(a.escolaId)
    expect(registro?.entidade_id).toMatch(UUID)
    const retomada = await retomar(operador.token, a.escolaId, 'sinais_para_o_professor')
    expect(funcaoDaEscolaNaOperacaoResponseSchema.parse(retomada.corpo)).toEqual({ ...doGet, naEscola: null })
  })
})

