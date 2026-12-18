import { AuditoriaRepository, runInContext } from '@educa/core'
import { CHAVES_DE_FUNCAO, ErrorCode, FUNCOES, funcaoDaEscolaNaOperacaoResponseSchema, funcaoDaOperacaoResponseSchema, funcoesDaEscolaNaOperacaoResponseSchema, funcoesDaOperacaoResponseSchema, type ChaveDeFuncao } from '@educa/shared'
import type { INestApplication } from '@nestjs/common'
import { randomUUID } from 'node:crypto'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { MedidorDeTeste } from '../../../tools/testes/metricas.ts'
import { execucaoTerminada, montarEscolaComAssistente, zerarLimiteDePedidosDeIa, type EscolaComAssistente } from './escola-assistente.fixture.js'
import { FilaDeIa } from './fila-de-ia.fixture.js'
import { OperadorFixtures } from './operador-session.fixture.js'
import { ESPERA_DO_AUTOR, esperarErro, nomeQueVemPrimeiro, pedir, segurarODesativar as segurarODesativarNoBanco, subirApiDoPainel, UUID, type Resposta } from './painel.fixture.js'
import { SessaoFixtures } from './sessao.fixture.js'
import { chamar, type RespostaHttp } from './test-api.js'
import { esperarNaTrava, WriteBlockTrigger } from './write-block-trigger.js'

/**
 * A Operação suspende e retoma uma função em **todas as escolas**, tudo ou nada (agentes, tarefa 4.0; `cenarios.md` §2, RF8, RF9, RF10 e RF13, e §4): `GET /v1/operacao/funcoes`, `POST …/funcoes/:chave/suspender` e `…/retomar`,
 * com a API montada pelo `AppModule`, o Postgres e o Redis do compose de teste, a fila de IA de verdade e o adaptador falso. A, B e C são três escolas existentes; **cada caso desfaz o que gravou** (`afterEach`).
 *
 * "Em todas" audita uma linha por escola **existente**, e o banco de teste tem milhares de outras: as contagens daqui são as das três escolas do caso, e a do total é contra `count(*) from escola`, no instante da asserção. A linha global
 * alcança as suítes que rodam junto, por isso cada caso a retoma ou a apaga no `afterEach`.
 */
describe('a Operação suspende e retoma uma função em todas as escolas (agentes, tarefa 4.0)', () => {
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
  let c: string

  /** As funções que os casos deste arquivo suspendem em todas: o `afterEach` só desfaz a linha global dessas, e não a de outra suíte. */
  const FUNCOES_DO_ARQUIVO = ['conversa_e_ferramentas', 'resumo_e_alerta', 'sinais_para_o_professor', 'correcao_de_objetiva', 'tutor_com_o_aluno', 'adaptacao']
  const ENUNCIADO = 'Explique o que é o reagente limitante de uma reação química.'
  const AUDITORIAS = "('funcao.suspensa_pela_turmma', 'funcao.retomada_pela_turmma')"
  const pool = bancada.pool
  const sql = async <Registro extends Record<string, unknown>>(texto: string, valores: unknown[] = []): Promise<Registro[]> => (await pool.query(texto, valores)).rows as Registro[]

  const caminhoDaEscola = (escolaId: string, chave?: string, acao?: 'suspender' | 'retomar') => `/v1/operacao/escolas/${escolaId}/funcoes${chave === undefined ? '' : `/${chave}/${acao ?? 'suspender'}`}`
  const caminhoEmTodas = (chave?: string, acao?: 'suspender' | 'retomar') => `/v1/operacao/funcoes${chave === undefined ? '' : `/${chave}/${acao ?? 'suspender'}`}`
  const lerEmTodas = (token: string) => pedir(url, 'GET', caminhoEmTodas(), token)
  const suspenderEmTodas = (token: string, chave: string, corpo: unknown = { motivo: 'troca_de_modelo_ou_prompt' }) => pedir(url, 'POST', caminhoEmTodas(chave, 'suspender'), token, corpo)
  const retomarEmTodas = (token: string, chave: string, corpo?: unknown) => pedir(url, 'POST', caminhoEmTodas(chave, 'retomar'), token, corpo)
  const lerDaEscola = (token: string, escolaId: string) => pedir(url, 'GET', caminhoDaEscola(escolaId), token)
  const suspenderNaEscola = (token: string, escolaId: string, chave: string) => pedir(url, 'POST', caminhoDaEscola(escolaId, chave, 'suspender'), token, { motivo: 'incidente' })
  const retomarNaEscola = (token: string, escolaId: string, chave: string) => pedir(url, 'POST', caminhoDaEscola(escolaId, chave, 'retomar'), token)

  /** A função como a Operação a lê em todas. O `parse` é estrito: campo a mais no corpo reprova aqui. */
  const emTodas = (resposta: Resposta, chave: ChaveDeFuncao) => {
    const funcao = funcoesDaOperacaoResponseSchema.parse(resposta.corpo).funcoes.find((candidata) => candidata.chave === chave)
    if (funcao === undefined) throw new Error(`a resposta não traz ${chave}`)
    return funcao
  }
  const daEscola = (resposta: Resposta, chave: ChaveDeFuncao) => {
    const funcao = funcoesDaEscolaNaOperacaoResponseSchema.parse(resposta.corpo).funcoes.find((candidata) => candidata.chave === chave)
    if (funcao === undefined) throw new Error(`a resposta não traz ${chave}`)
    return funcao
  }

  /** O que a Governança da coordenação faz: a suspensão e a retomada dela, pelas rotas dela. */
  const daCoordenacao = async (escola: EscolaComAssistente, acao: 'suspender' | 'retomar', chave: ChaveDeFuncao): Promise<RespostaHttp> =>
    chamar(url, 'POST', `/v1/governanca/funcoes/${chave}/${acao}`, await escola.coordenacao.tokenNovo(), acao === 'suspender' ? { motivo: 'revisao_pedagogica' } : {})

  /** O pedido de Rubrica, o cartão da conversa e das ferramentas (`conversa_e_ferramentas`), como o navegador o manda. */
  const pedirRubrica = async (escola: EscolaComAssistente): Promise<RespostaHttp> =>
    chamar(
      fila.api.url,
      'POST',
      '/v1/ferramentas/rubrica/gerar',
      await escola.professora.tokenNovo(),
      { turmaId: escola.turma, disciplinaId: escola.quimica, formato: 'discursiva', enunciado: ENUNCIADO, niveis: 3, chaveEnvio: randomUUID() },
    )

  /** O pedido aceito e a execução **concluída** (o `202` sozinho não prova que a função voltou a rodar). */
  const pedidoConcluido = async (escola: EscolaComAssistente): Promise<void> => {
    const aceito = await pedirRubrica(escola)
    expect(aceito.status).toBe(202)
    expect(await execucaoTerminada(fila.api, escola.professora, String(aceito.corpo['execucaoId']))).toMatchObject({ estado: 'concluida', erro: null })
  }

  const globaisVigentes = (chave?: string) =>
    sql<{ id: string; funcao: string; motivo: string; suspensa_por: string; retomada_em: Date | null }>('select id, funcao, motivo, suspensa_por, retomada_em from suspensao_pela_turmma where escola_id is null and retomada_em is null and ($1::text is null or funcao = $1) order by funcao', [chave ?? null])
  const globais = (chave: string) => sql<{ id: string; suspensa_por: string; retomada_por: string | null; retomada_em: Date | null; suspensa_em: Date }>('select id, suspensa_por, retomada_por, retomada_em, suspensa_em from suspensao_pela_turmma where escola_id is null and funcao = $1 order by suspensa_em', [chave])
  /** A linha global da função (a única que o caso criou); sem ela o caso falha aqui, e não numa condição de cada asserção. */
  const globalDe = async (chave: string) => {
    const [linha] = await globais(chave)
    if (linha === undefined) throw new Error(`a função ${chave} não tem linha global`)
    return linha
  }
  const daEscolaNoBanco = (escolaId: string) => sql<{ funcao: string }>('select funcao from suspensao_pela_turmma where escola_id = $1 and retomada_em is null order by funcao', [escolaId])
  /** A auditoria das três escolas do caso, e a global (sem escola), de uma suspensão. */
  const auditoriasDas = (suspensaoId: string, escolas: readonly string[]) =>
    sql<{ acao: string; escola_id: string | null; autor_operador: string | null; autor_usuario_id: string | null; entidade: string; antes: unknown; depois: unknown }>(
      `select acao, escola_id, autor_operador, autor_usuario_id, entidade, antes, depois from auditoria where entidade_id = $1 and acao in ${AUDITORIAS} and (escola_id is null or escola_id = any($2::uuid[])) order by escola_id nulls first, em, id`,
      [suspensaoId, escolas],
    )
  /** Quantas linhas por escola uma suspensão deixou, no banco inteiro: tem de ser uma por escola existente agora. */
  const porEscolaNoBanco = async (suspensaoId: string, acao: string) =>
    Number((await sql<{ total: string }>('select count(*)::text as total from auditoria where entidade_id = $1 and acao = $2 and escola_id is not null', [suspensaoId, acao]))[0]?.total)
  const escolasNoBanco = async () => Number((await sql<{ total: string }>('select count(*)::text as total from escola'))[0]?.total)
  const linhasComEvento = (evento: string) => linhasDeLog.map((linha) => JSON.parse(linha) as Record<string, unknown>).filter((linha) => linha['msg'] === evento)
  /** O corpo do erro sem o `requisicaoId`, que muda a cada pedido: o resto tem de ser igual, byte a byte. */
  const semRequisicaoId = (resposta: Resposta): unknown => {
    const { requisicaoId: _requisicaoId, ...erro } = (resposta.corpo as { erro: Record<string, unknown> }).erro
    return { status: resposta.status, erro }
  }

  /** Um gatilho comum **antes** do insert em `auditoria`, só do banco de teste, que lança para a linha da escola e da ação dadas. */
  async function lancarNaAuditoriaDe(escolaId: string, acao: string, trabalho: () => Promise<void>): Promise<void> {
    const nome = `falha_na_auditoria_${randomUUID().replaceAll('-', '')}`
    await sql(`create function ${nome}() returns trigger language plpgsql as $$ begin raise exception 'falha injetada na auditoria'; end $$`)
    await sql(`create trigger ${nome} before insert on auditoria for each row when (new.escola_id = '${escolaId}' and new.acao = '${acao}') execute function ${nome}()`)
    try {
      await trabalho()
    } finally {
      await sql(`drop trigger if exists ${nome} on auditoria`)
      await sql(`drop function if exists ${nome}()`)
    }
  }

  beforeAll(async () => {
    fila = await FilaDeIa.subir(medidor.medidor, {}, linhasDeLog)
    url = fila.api.url
    a = await montarEscolaComAssistente(fila.api, bancada)
    b = await montarEscolaComAssistente(fila.api, bancada)
    c = await bancada.escola('Escola sintética C das funções em todas')
  })

  beforeEach(async () => {
    await zerarLimiteDePedidosDeIa(fila.api)
  })

  /** A linha global e a auditoria dela (a global e as das escolas), e o que o caso gravou nas três escolas, voltam como estavam. */
  afterEach(async () => {
    fila.restaurar()
    const escolas = [a.escolaId, b.escolaId, c, ...escolasCriadas]
    await sql(`delete from auditoria where acao in ${AUDITORIAS} and entidade_id in (select id from suspensao_pela_turmma where escola_id is null and funcao = any($1::text[]))`, [FUNCOES_DO_ARQUIVO])
    // A global que uma execução morta deixou sem a linha da suspensão (a auditoria saiu da transação) não é de caso nenhum.
    await sql(`delete from auditoria where escola_id is null and acao in ${AUDITORIAS} and entidade_id not in (select id from suspensao_pela_turmma)`)
    await sql('delete from suspensao_pela_turmma where escola_id is null and funcao = any($1::text[])', [FUNCOES_DO_ARQUIVO])
    await sql('delete from suspensao_pela_turmma where escola_id = any($1::uuid[])', [escolas])
    await sql('delete from suspensao_de_funcao where escola_id = any($1::uuid[])', [escolas])
    await sql(`delete from auditoria where escola_id = any($1::uuid[]) and acao in ${AUDITORIAS}`, [escolas])
  })

  afterAll(async () => {
    await fila.ociosa()
    await fila.fechar()
    await sql('delete from auditoria where escola_id = any($1::uuid[]) or entidade_id = any($2::uuid[])', [escolasCriadas, redesCriadas])
    // A escola do painel ganhou ano, turma e professora (RF9): fica, como as da bancada, e a rede dela com ela.
    await bancada.fechar()
    await operadores.fechar()
    await medidor.encerrar()
  })

  describe('a suspensão em todas chega ao pedido, e a escola criada depois a herda', () => {
    it('suspende a ferramenta em todas: o POST de A e o de B recusam FUNCAO_SUSPENSA sem a escola ter linha própria, e retomada em todas o pedido é aceito de novo', async () => {
      const operador = await operadores.operadorComSessao()
      expect((await suspenderEmTodas(operador.token, 'conversa_e_ferramentas')).status).toBe(200)
      // Nenhuma escola tem linha própria: o que recusa é a linha global.
      expect(await daEscolaNoBanco(a.escolaId)).toEqual([])
      expect(await daEscolaNoBanco(b.escolaId)).toEqual([])

      for (const escola of [a, b]) {
        const recusado = await pedirRubrica(escola)
        expect({ status: recusado.status, codigo: recusado.corpo.erro?.codigo }).toEqual({ status: 409, codigo: 'FUNCAO_SUSPENSA' })
      }
      expect((await retomarEmTodas(operador.token, 'conversa_e_ferramentas')).status).toBe(200)
      await pedidoConcluido(a)
      await pedidoConcluido(b)
      await fila.ociosa()
    })

    it('a escola criada pelo painel depois da global a herda; o pedido dela recusa, e retomada a global o pedido conclui', async () => {
      const operador = await operadores.operadorComSessao()
      expect((await suspenderEmTodas(operador.token, 'conversa_e_ferramentas')).status).toBe(200)

      const rede = { id: randomUUID(), nome: nomeQueVemPrimeiro('Rede Sintética das Funções em Todas'), tipo: 'prefeitura' as const }
      expect((await pedir(url, 'POST', '/v1/operacao/redes', operador.token, rede)).status).toBe(201)
      redesCriadas.push(rede.id)
      const nova = { id: randomUUID(), redeId: rede.id, nome: nomeQueVemPrimeiro('Colégio Sintético das Funções em Todas'), slug: `todas-${randomUUID().slice(0, 12)}` }
      expect((await pedir(url, 'POST', '/v1/operacao/escolas', operador.token, nova)).status).toBe(201)
      escolasCriadas.push(nova.id)
      // A escola nasceu depois da suspensão, sem linha própria nem auditoria própria, e a Operação a lê suspensa em todas.
      expect(await daEscolaNoBanco(nova.id)).toEqual([])
      expect(daEscola(await lerDaEscola(operador.token, nova.id), 'conversa_e_ferramentas')).toMatchObject({ emTodas: { motivo: 'troca_de_modelo_ou_prompt', suspensaPor: operador.apelido }, naEscola: null })

      // A escola do painel ganha a coordenação, o ano letivo, a turma e a professora pela fixture (a mesma que monta A e B): o pedido dela recusa, sem nenhuma linha dela.
      const doPainel = await montarEscolaComAssistente(fila.api, bancada, nova.id)
      const recusado = await pedirRubrica(doPainel)
      expect({ status: recusado.status, codigo: recusado.corpo.erro?.codigo }).toEqual({ status: 409, codigo: 'FUNCAO_SUSPENSA' })
      expect(await daEscolaNoBanco(nova.id)).toEqual([])

      expect((await retomarEmTodas(operador.token, 'conversa_e_ferramentas')).status).toBe(200)
      await pedidoConcluido(doPainel)
      await fila.ociosa()
    })

    it('a Turmma em todas e a coordenação em A; a Turmma retoma em todas: A segue suspensa, B volta a executar', async () => {
      const operador = await operadores.operadorComSessao()
      expect((await daCoordenacao(a, 'suspender', 'conversa_e_ferramentas')).status).toBe(200)
      expect((await suspenderEmTodas(operador.token, 'conversa_e_ferramentas')).status).toBe(200)
      expect((await retomarEmTodas(operador.token, 'conversa_e_ferramentas')).status).toBe(200)

      const deA = await pedirRubrica(a)
      expect({ status: deA.status, codigo: deA.corpo.erro?.codigo }).toEqual({ status: 409, codigo: 'FUNCAO_SUSPENSA' })
      expect((await pedirRubrica(b)).status).toBe(202)
      expect(daEscola(await lerDaEscola(operador.token, a.escolaId), 'conversa_e_ferramentas')).toMatchObject({ emTodas: null, naEscola: null, pelaCoordenacao: { motivo: 'revisao_pedagogica' } })
      await fila.ociosa()
    })
  })

  describe('GET /v1/operacao/funcoes', () => {
    it('as sete funções na ordem do catálogo: o emTodas só na função suspensa em todas, e a suspensa só numa escola não aparece nele', async () => {
      const operador = await operadores.operadorComSessao()
      expect((await suspenderEmTodas(operador.token, 'adaptacao', { motivo: 'erro_recorrente' })).status).toBe(200)
      expect((await suspenderNaEscola(operador.token, a.escolaId, 'tutor_com_o_aluno')).status).toBe(200)

      const resposta = await lerEmTodas(operador.token)
      expect(resposta.status).toBe(200)
      expect(resposta.cacheControl).toBe('no-store')
      const lida = funcoesDaOperacaoResponseSchema.parse(resposta.corpo)
      expect(lida.funcoes.map((funcao) => funcao.chave)).toEqual(CHAVES_DE_FUNCAO)
      expect(lida.funcoes.map((funcao) => funcao.nome)).toEqual(CHAVES_DE_FUNCAO.map((chave) => FUNCOES[chave].nome))
      expect(emTodas(resposta, 'adaptacao')).toEqual({ chave: 'adaptacao', nome: 'Adaptação', emTodas: { suspensaEm: expect.any(String), motivo: 'erro_recorrente', suspensaPor: operador.apelido } })
      expect(lida.funcoes.filter((funcao) => funcao.emTodas !== null).map((funcao) => funcao.chave)).toEqual(['adaptacao'])
      expect(emTodas(resposta, 'tutor_com_o_aluno').emTodas).toBeNull()
    })
  })

  describe('a auditoria: a global e uma por escola existente', () => {
    it('suspender em todas: a global, sem escola, e uma linha em cada uma das três escolas e nas outras existentes, com o apelido em autor_operador e sem usuário', async () => {
      const operador = await operadores.operadorComSessao()
      expect((await suspenderEmTodas(operador.token, 'correcao_de_objetiva', { motivo: 'revisao_da_aia' })).status).toBe(200)
      const linha = await globalDe('correcao_de_objetiva')
      expect(linha).toMatchObject({ suspensa_por: operador.apelido, retomada_em: null })

      const registros = await auditoriasDas(linha.id, [a.escolaId, b.escolaId, c])
      const esperado = { acao: 'funcao.suspensa_pela_turmma', autor_operador: operador.apelido, autor_usuario_id: null, entidade: 'suspensao_pela_turmma', antes: null, depois: { funcao: 'correcao_de_objetiva', motivo: 'revisao_da_aia', emTodas: true } }
      // A global (escola nula) vem primeiro; depois uma por escola, e nenhuma escola repetida.
      expect(registros).toEqual([{ ...esperado, escola_id: null }, ...[a.escolaId, b.escolaId, c].toSorted().map((escolaId) => ({ ...esperado, escola_id: escolaId }))])
      // Uma por escola existente: o total é o das escolas do banco agora, e as que nasceram antes e depois do caso não faltam nem sobram.
      expect(await porEscolaNoBanco(linha.id, 'funcao.suspensa_pela_turmma')).toBe(await escolasNoBanco())
      expect(await sql('select 1 from auditoria where entidade_id = $1 and escola_id is null', [linha.id])).toHaveLength(1)
    })

    it('retomar em todas: a global e a retomada em cada uma das três escolas, com a suspensão e o instante da retomada', async () => {
      const operador = await operadores.operadorComSessao()
      const quemRetoma = await operadores.operadorComSessao()
      expect((await suspenderEmTodas(operador.token, 'correcao_de_objetiva')).status).toBe(200)
      expect((await retomarEmTodas(quemRetoma.token, 'correcao_de_objetiva')).status).toBe(200)
      const linha = await globalDe('correcao_de_objetiva')
      expect(linha).toMatchObject({ suspensa_por: operador.apelido, retomada_por: quemRetoma.apelido })
      expect(linha.retomada_em?.getTime()).toBeGreaterThanOrEqual(linha.suspensa_em.getTime())

      const retomadas = (await auditoriasDas(linha.id, [a.escolaId, b.escolaId, c])).filter((registro) => registro.acao === 'funcao.retomada_pela_turmma')
      const esperado = {
        acao: 'funcao.retomada_pela_turmma',
        autor_operador: quemRetoma.apelido,
        autor_usuario_id: null,
        entidade: 'suspensao_pela_turmma',
        antes: { funcao: 'correcao_de_objetiva', suspensaEm: linha.suspensa_em.toISOString(), emTodas: true },
        depois: { retomadaEm: linha.retomada_em?.toISOString() },
      }
      expect(retomadas).toEqual([{ ...esperado, escola_id: null }, ...[a.escolaId, b.escolaId, c].toSorted().map((escolaId) => ({ ...esperado, escola_id: escolaId }))])
      expect(await porEscolaNoBanco(linha.id, 'funcao.retomada_pela_turmma')).toBe(await escolasNoBanco())
    })

    it('a coordenação lê a linha que o insert … select gravou na escola: o autor é "Turmma", e o apelido do operador não está em registro nenhum', async () => {
      const operador = await operadores.operadorComSessao()
      expect((await suspenderEmTodas(operador.token, 'resumo_e_alerta')).status).toBe(200)
      expect((await retomarEmTodas(operador.token, 'resumo_e_alerta')).status).toBe(200)

      // O mesmo caminho da tela da escola (`listDaEscola`), numa das três escolas: a linha vem do `insert … select`, e não da rota da escola (3.0).
      const registros = await runInContext({ requisicaoId: randomUUID(), escolaId: b.escolaId }, () => new AuditoriaRepository(fila.banco).listDaEscola(500))
      expect(registros.filter((registro) => registro.acao.endsWith('_pela_turmma')).map((registro) => [registro.acao, registro.autorOperador, registro.autorUsuarioId])).toEqual([
        ['funcao.retomada_pela_turmma', 'Turmma', null],
        ['funcao.suspensa_pela_turmma', 'Turmma', null],
      ])
      expect(JSON.stringify(registros)).not.toContain(operador.apelido)
      // O apelido continua onde só a Operação o lê.
      expect(await sql('select 1 from auditoria where escola_id = $1 and autor_operador = $2', [b.escolaId, operador.apelido])).toHaveLength(2)
    })

    it('a escola criada entre suspender e retomar tem a retomada e não a suspensa; a que a Turmma suspendeu duas vezes em sequência não audita a segunda', async () => {
      const operador = await operadores.operadorComSessao()
      expect((await suspenderEmTodas(operador.token, 'resumo_e_alerta')).status).toBe(200)
      expect((await suspenderEmTodas(operador.token, 'resumo_e_alerta', { motivo: 'incidente' })).status).toBe(200)
      const linha = await globalDe('resumo_e_alerta')
      expect(await globaisVigentes('resumo_e_alerta')).toHaveLength(1)
      expect(linha.suspensa_por).toBe(operador.apelido)

      const nova = await bancada.escola('Escola sintética criada no meio da suspensão em todas')
      expect((await retomarEmTodas(operador.token, 'resumo_e_alerta')).status).toBe(200)

      const daNova = await auditoriasDas(linha.id, [nova])
      expect(daNova.filter((registro) => registro.escola_id === nova).map((registro) => registro.acao)).toEqual(['funcao.retomada_pela_turmma'])
      // O segundo clique da suspensão não repetiu nenhuma linha: uma suspensa por escola que já existia, e a global.
      expect(await sql('select 1 from auditoria where entidade_id = $1 and acao = $2 and escola_id is null', [linha.id, 'funcao.suspensa_pela_turmma'])).toHaveLength(1)
      expect(await sql('select 1 from auditoria where entidade_id = $1 and acao = $2 and escola_id = $3', [linha.id, 'funcao.suspensa_pela_turmma', a.escolaId])).toHaveLength(1)
    })
  })

  describe('tudo ou nada: a auditoria de uma escola que lança desfaz a suspensão e as outras auditorias', () => {
    it('retomar em todas com a auditoria de B lançando: a retomada_em segue nula, e nenhuma auditoria de retomada em nenhuma escola', async () => {
      const operador = await operadores.operadorComSessao()
      expect((await suspenderEmTodas(operador.token, 'resumo_e_alerta')).status).toBe(200)
      const linha = await globalDe('resumo_e_alerta')
      await lancarNaAuditoriaDe(b.escolaId, 'funcao.retomada_pela_turmma', async () => {
        const resposta = await retomarEmTodas(operador.token, 'resumo_e_alerta')
        expect(resposta.status).toBe(500)
      })
      expect(await globaisVigentes('resumo_e_alerta')).toEqual([expect.objectContaining({ id: linha.id, retomada_em: null })])
      expect(await sql("select 1 from auditoria where entidade_id = $1 and acao = 'funcao.retomada_pela_turmma'", [linha.id])).toEqual([])
      // A suspensão e a auditoria dela, de antes, ficam: o que desfez foi só a transação da retomada.
      expect(await sql("select 1 from auditoria where entidade_id = $1 and acao = 'funcao.suspensa_pela_turmma' and escola_id is null", [linha.id])).toHaveLength(1)
    })

    it('suspender em todas com a auditoria de B lançando: nenhuma linha vigente, e nenhuma auditoria de suspensão em escola nenhuma nem a global', async () => {
      const operador = await operadores.operadorComSessao()
      const globaisAntes = await sql("select 1 from auditoria where acao = 'funcao.suspensa_pela_turmma' and escola_id is null")
      await lancarNaAuditoriaDe(b.escolaId, 'funcao.suspensa_pela_turmma', async () => {
        const resposta = await suspenderEmTodas(operador.token, 'resumo_e_alerta')
        expect(resposta.status).toBe(500)
      })
      expect(await globais('resumo_e_alerta')).toEqual([])
      // A global é contada contra o que o banco já tinha (a de uma execução que morreu no meio não é deste caso); as das escolas, não pode haver nenhuma.
      expect(await sql("select 1 from auditoria where acao = 'funcao.suspensa_pela_turmma' and escola_id is null")).toHaveLength(globaisAntes.length)
      expect(await sql("select 1 from auditoria where acao = 'funcao.suspensa_pela_turmma' and escola_id = any($1::uuid[])", [[a.escolaId, b.escolaId, c]])).toEqual([])
      expect(emTodas(await lerEmTodas(operador.token), 'resumo_e_alerta').emTodas).toBeNull()
    })
  })

  describe('corrida: o índice parcial, que trata o nulo como valor, decide', () => {
    it('suspender × suspender em todas: a segunda espera no índice e responde 200 com a vigente da primeira; uma linha global e uma auditoria por escola', async () => {
      const primeiro = await operadores.operadorComSessao()
      const segundo = await operadores.operadorComSessao()
      const gatilho = new WriteBlockTrigger(pool, { tabela: 'suspensao_pela_turmma', evento: 'insert', quando: "new.escola_id is null and new.funcao = 'resumo_e_alerta'" })
      await gatilho.armar()
      try {
        const primeira = suspenderEmTodas(primeiro.token, 'resumo_e_alerta')
        await gatilho.esperarParadas()
        const segunda = suspenderEmTodas(segundo.token, 'resumo_e_alerta', { motivo: 'erro_recorrente' })
        // Dois backends esperam com o `insert` na tela: a primeira, parada no gatilho (trava consultiva), e a segunda, que chegou com a linha da primeira ainda sem commit e espera nela, no índice (`on conflict do nothing`).
        // Um só já seria a primeira sozinha, e a trava soltaria sem a segunda ter chegado ao banco.
        await esperarNaTrava(pool, '%insert into "suspensao_pela_turmma"%', 2)
        await gatilho.soltar()
        const respostas = await Promise.all([primeira, segunda])
        expect(respostas.map((resposta) => resposta.status)).toEqual([200, 200])
        for (const resposta of respostas) expect(funcaoDaOperacaoResponseSchema.parse(resposta.corpo).emTodas).toMatchObject({ motivo: 'troca_de_modelo_ou_prompt', suspensaPor: primeiro.apelido })
        const linhas = await globais('resumo_e_alerta')
        expect(linhas).toHaveLength(1)
        const registros = await auditoriasDas(linhas[0]?.id ?? '', [a.escolaId, b.escolaId, c])
        expect(registros.map((registro) => [registro.escola_id, registro.autor_operador])).toEqual([[null, primeiro.apelido], ...[a.escolaId, b.escolaId, c].toSorted().map((escolaId) => [escolaId, primeiro.apelido])])
        expect(await porEscolaNoBanco(linhas[0]?.id ?? '', 'funcao.suspensa_pela_turmma')).toBe(await escolasNoBanco())
      } finally {
        await gatilho.desarmar()
      }
    })
  })

  describe('RF10: em todas e na escola são independentes', () => {
    it('em todas e na escola, em sequência: coexistem, retomar a da escola não retoma a em todas, nem o contrário, e as duas retomadas deixam a função livre', async () => {
      const operador = await operadores.operadorComSessao()
      expect((await suspenderEmTodas(operador.token, 'tutor_com_o_aluno')).status).toBe(200)
      expect((await suspenderNaEscola(operador.token, a.escolaId, 'tutor_com_o_aluno')).status).toBe(200)
      expect(daEscola(await lerDaEscola(operador.token, a.escolaId), 'tutor_com_o_aluno')).toMatchObject({ emTodas: { suspensaPor: operador.apelido }, naEscola: { suspensaPor: operador.apelido } })

      // Retomar a da escola: a em todas segue.
      expect((await retomarNaEscola(operador.token, a.escolaId, 'tutor_com_o_aluno')).status).toBe(200)
      expect(daEscola(await lerDaEscola(operador.token, a.escolaId), 'tutor_com_o_aluno')).toMatchObject({ emTodas: { suspensaPor: operador.apelido }, naEscola: null })
      expect(await globaisVigentes('tutor_com_o_aluno')).toHaveLength(1)

      // Suspender de novo na escola e retomar em todas: a da escola segue, e a rota da escola não alcança a em todas.
      expect((await suspenderNaEscola(operador.token, a.escolaId, 'tutor_com_o_aluno')).status).toBe(200)
      expect((await retomarEmTodas(operador.token, 'tutor_com_o_aluno')).status).toBe(200)
      expect(daEscola(await lerDaEscola(operador.token, a.escolaId), 'tutor_com_o_aluno')).toMatchObject({ emTodas: null, naEscola: { suspensaPor: operador.apelido } })
      expect(await daEscolaNoBanco(a.escolaId)).toEqual([{ funcao: 'tutor_com_o_aluno' }])
      esperarErro(await retomarEmTodas(operador.token, 'tutor_com_o_aluno'), 404, ErrorCode.NAO_ENCONTRADO)

      expect((await retomarNaEscola(operador.token, a.escolaId, 'tutor_com_o_aluno')).status).toBe(200)
      expect(daEscola(await lerDaEscola(operador.token, a.escolaId), 'tutor_com_o_aluno')).toMatchObject({ emTodas: null, naEscola: null, pelaCoordenacao: null })
    })
  })

  describe('a retomada em todas fecha só a função pedida', () => {
    it('com duas funções suspensas em todas, retomar uma deixa a outra suspensa, e retomar de novo a retomada é NAO_ENCONTRADO sem alcançar a vizinha', async () => {
      const operador = await operadores.operadorComSessao()
      expect((await suspenderEmTodas(operador.token, 'adaptacao')).status).toBe(200)
      expect((await suspenderEmTodas(operador.token, 'resumo_e_alerta')).status).toBe(200)
      expect((await retomarEmTodas(operador.token, 'adaptacao')).status).toBe(200)
      esperarErro(await retomarEmTodas(operador.token, 'adaptacao'), 404, ErrorCode.NAO_ENCONTRADO)
      expect(await globaisVigentes()).toEqual([expect.objectContaining({ funcao: 'resumo_e_alerta', suspensa_por: operador.apelido })])
      expect(emTodas(await lerEmTodas(operador.token), 'adaptacao').emTodas).toBeNull()
      expect(emTodas(await lerEmTodas(operador.token), 'resumo_e_alerta').emTodas).not.toBeNull()
      // A retomada de `adaptacao` auditou só a ela: a de `resumo_e_alerta` segue sem registro de retomada.
      const [retomada] = await globais('adaptacao')
      expect(await porEscolaNoBanco(retomada?.id ?? '', 'funcao.retomada_pela_turmma')).toBe(await escolasNoBanco())
      const [seguida] = await globais('resumo_e_alerta')
      expect(await porEscolaNoBanco(seguida?.id ?? '', 'funcao.retomada_pela_turmma')).toBe(0)
    })
  })

  describe('a entrada, o guard e o limite', () => {
    it('motivo fora da lista, ou corpo com campo a mais, é 400 ENTRADA_INVALIDA, no suspender e no retomar, sem linha nem auditoria', async () => {
      const operador = await operadores.operadorComSessao()
      for (const corpo of [{ motivo: 'incidente grave' }, {}, { motivo: null }, { motivo: 'revisao_pedagogica' }, { motivo: 'incidente', autor: 'outro-operador' }, { motivo: 'incidente', escolaId: b.escolaId }]) {
        esperarErro(await suspenderEmTodas(operador.token, 'sinais_para_o_professor', corpo), 400, ErrorCode.ENTRADA_INVALIDA)
      }
      expect(await globais('sinais_para_o_professor')).toEqual([])
      expect((await suspenderEmTodas(operador.token, 'sinais_para_o_professor', { motivo: 'incidente' })).status).toBe(200)
      for (const extra of [{ autor: 'outro-operador' }, { motivo: 'incidente' }]) esperarErro(await retomarEmTodas(operador.token, 'sinais_para_o_professor', extra), 400, ErrorCode.ENTRADA_INVALIDA)
      expect(await globaisVigentes('sinais_para_o_professor')).toHaveLength(1)
    })

    it('chave fora do catálogo, em todas: NAO_ENCONTRADO igual ao da chave válida que não está suspensa, com o corpo da chave válida', async () => {
      const operador = await operadores.operadorComSessao()
      const referencia = await retomarEmTodas(operador.token, 'sinais_para_o_professor')
      esperarErro(referencia, 404, ErrorCode.NAO_ENCONTRADO)
      for (const chave of ['corretor', 'tutor', 'toString', '__proto__']) {
        for (const resposta of [await suspenderEmTodas(operador.token, chave), await retomarEmTodas(operador.token, chave)]) {
          esperarErro(resposta, 404, ErrorCode.NAO_ENCONTRADO)
          expect(semRequisicaoId(resposta), chave).toEqual(semRequisicaoId(referencia))
        }
      }
      expect(await globaisVigentes()).toEqual([])
    })

    it('retomar em todas o que não está suspenso: NAO_ENCONTRADO sem auditoria, também com a da escola e a da coordenação vigentes', async () => {
      const operador = await operadores.operadorComSessao()
      expect((await suspenderNaEscola(operador.token, a.escolaId, 'adaptacao')).status).toBe(200)
      expect((await daCoordenacao(a, 'suspender', 'adaptacao')).status).toBe(200)
      esperarErro(await retomarEmTodas(operador.token, 'adaptacao'), 404, ErrorCode.NAO_ENCONTRADO)
      // A da escola e a da coordenação seguem: a rota em todas só fecha a de escola nula.
      expect(daEscola(await lerDaEscola(operador.token, a.escolaId), 'adaptacao')).toMatchObject({ naEscola: { suspensaPor: operador.apelido }, pelaCoordenacao: { motivo: 'revisao_pedagogica' } })
      expect(await sql("select 1 from auditoria where acao = 'funcao.retomada_pela_turmma' and escola_id = any($1::uuid[])", [[a.escolaId, b.escolaId, c]])).toEqual([])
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

      it('acima do rl:op do operador, 429 LIMITE_EXCEDIDO com Retry-After e nada suspenso em escola nenhuma; outro operador segue', async () => {
        const operador = await operadores.operadorComSessao()
        const outro = await operadores.operadorComSessao()
        for (let vez = 1; vez <= LIMITE; vez++) expect((await pedir(urlLimitada, 'GET', caminhoEmTodas(), operador.token)).status).toBe(200)

        const recusado = await pedir(urlLimitada, 'POST', caminhoEmTodas('resumo_e_alerta', 'suspender'), operador.token, { motivo: 'incidente' })
        esperarErro(recusado, 429, ErrorCode.LIMITE_EXCEDIDO)
        expect(Number(recusado.retryAfter)).toBeGreaterThanOrEqual(1)
        expect(await globais('resumo_e_alerta')).toEqual([])
        expect(await sql("select 1 from auditoria where acao = 'funcao.suspensa_pela_turmma' and escola_id = any($1::uuid[])", [[a.escolaId, b.escolaId, c]])).toEqual([])

        expect((await pedir(urlLimitada, 'POST', caminhoEmTodas('resumo_e_alerta', 'suspender'), outro.token, { motivo: 'incidente' })).status).toBe(200)
        expect(await globaisVigentes('resumo_e_alerta')).toEqual([expect.objectContaining({ suspensa_por: outro.apelido })])
      })
    })

    describe('E11: o operador desativado no meio da escrita', () => {
      it('suspender: com o desativar segurando a linha do operador, a escrita espera o for share, responde 401 SESSAO_ENCERRADA e não grava nada em escola nenhuma', async () => {
        const sessao = await operadores.operadorComSessao()
        const globaisAntes = await sql("select 1 from auditoria where acao = 'funcao.suspensa_pela_turmma' and escola_id is null")
        const desativar = await segurarODesativarNoBanco(pool, sessao.operadorId)
        try {
          const pedido = suspenderEmTodas(sessao.token, 'sinais_para_o_professor')
          await esperarNaTrava(pool, ESPERA_DO_AUTOR)
          await desativar.confirmar()
          esperarErro(await pedido, 401, ErrorCode.SESSAO_ENCERRADA)
        } finally {
          await desativar.desfazer()
        }
        expect(await globais('sinais_para_o_professor')).toEqual([])
        // A global é contada contra o que o banco já tinha (a de outra execução que morreu no meio não é deste caso); as das escolas, não pode haver nenhuma.
        expect(await sql("select 1 from auditoria where acao = 'funcao.suspensa_pela_turmma' and escola_id is null")).toHaveLength(globaisAntes.length)
        expect(await sql("select 1 from auditoria where acao = 'funcao.suspensa_pela_turmma' and escola_id = any($1::uuid[])", [[a.escolaId, b.escolaId, c]])).toEqual([])
      })

      it('retomar: o mesmo; a suspensão em todas segue vigente e não há auditoria da retomada', async () => {
        const quemSuspendeu = await operadores.operadorComSessao()
        expect((await suspenderEmTodas(quemSuspendeu.token, 'sinais_para_o_professor')).status).toBe(200)
        const sessao = await operadores.operadorComSessao()
        const desativar = await segurarODesativarNoBanco(pool, sessao.operadorId)
        try {
          const pedido = retomarEmTodas(sessao.token, 'sinais_para_o_professor')
          await esperarNaTrava(pool, ESPERA_DO_AUTOR)
          await desativar.confirmar()
          esperarErro(await pedido, 401, ErrorCode.SESSAO_ENCERRADA)
        } finally {
          await desativar.desfazer()
        }
        expect(await globaisVigentes('sinais_para_o_professor')).toEqual([expect.objectContaining({ suspensa_por: quemSuspendeu.apelido })])
        expect(await sql("select 1 from auditoria where acao = 'funcao.retomada_pela_turmma' and (escola_id is null or escola_id = any($1::uuid[]))", [[a.escolaId, b.escolaId, c]])).toEqual([])
      })
    })
  })

  describe('o log', () => {
    it('suspender e retomar em todas logam só o evento e os ids do contexto, uma linha cada, sem escola, sem apelido, sem função e sem motivo; a suspensão repetida não loga de novo', async () => {
      const operador = await operadores.operadorComSessao()
      linhasDeLog.length = 0
      expect((await suspenderEmTodas(operador.token, 'correcao_de_objetiva', { motivo: 'erro_recorrente' })).status).toBe(200)
      expect((await suspenderEmTodas(operador.token, 'correcao_de_objetiva', { motivo: 'erro_recorrente' })).status).toBe(200)
      expect((await retomarEmTodas(operador.token, 'correcao_de_objetiva')).status).toBe(200)
      esperarErro(await retomarEmTodas(operador.token, 'correcao_de_objetiva'), 404, ErrorCode.NAO_ENCONTRADO)

      const doContexto = { operadorId: operador.operadorId, requisicaoId: expect.stringMatching(UUID) }
      expect(linhasComEvento('operacao.funcao.suspensa')).toEqual([expect.objectContaining(doContexto)])
      expect(linhasComEvento('operacao.funcao.retomada')).toEqual([expect.objectContaining(doContexto)])
      // Em todas não há escola no contexto: nenhuma linha leva `escolaId`.
      for (const linha of [...linhasComEvento('operacao.funcao.suspensa'), ...linhasComEvento('operacao.funcao.retomada')]) expect(Object.keys(linha)).not.toContain('escolaId')
      const todas = linhasDeLog.join('\n')
      expect(todas).not.toContain(operador.apelido)
      for (const nome of ['Colégio', 'Escola sintética', 'Professora Sintética']) expect(todas).not.toContain(nome)
      for (const linha of [...linhasComEvento('operacao.funcao.suspensa'), ...linhasComEvento('operacao.funcao.retomada')]) expect(JSON.stringify(linha)).not.toMatch(/correcao_de_objetiva|erro_recorrente/)
    })
  })

  it('a resposta do POST em todas é a função como o GET a lê, com no-store', async () => {
    const operador = await operadores.operadorComSessao()
    const suspensa = await suspenderEmTodas(operador.token, 'sinais_para_o_professor')
    const doGet = emTodas(await lerEmTodas(operador.token), 'sinais_para_o_professor')
    expect(funcaoDaOperacaoResponseSchema.parse(suspensa.corpo)).toEqual(doGet)
    expect(suspensa.cacheControl).toBe('no-store')
    const retomada = await retomarEmTodas(operador.token, 'sinais_para_o_professor')
    expect(retomada.cacheControl).toBe('no-store')
    expect(funcaoDaOperacaoResponseSchema.parse(retomada.corpo)).toEqual({ ...doGet, emTodas: null })
    // A leitura da escola e a de todas se entendem: depois da retomada, nenhuma das duas mostra a suspensão.
    expect(funcaoDaEscolaNaOperacaoResponseSchema.parse(daEscola(await lerDaEscola(operador.token, a.escolaId), 'sinais_para_o_professor')).emTodas).toBeNull()
  })
})
