import { chaveDoPreco, JobAdiadoError, MENSAGEM_DE_ASSUNTO_DELICADO, OrcamentoDoMesRepository, LLMError, PRECO_TETO_POR_PERFIL, TASK_CATALOG, TAREFAS_SEM_MODELO_MENOR, type TabelaDePrecos, type TaskDefinition } from '@educa/core'
import { ErrorCode, execucaoResponseSchema, mesDeSaoPaulo, usoDoTutorResponseSchema, type ChaveDeFuncao, type ResultadoGravado, type TarefaDeIa } from '@educa/shared'
import { randomUUID } from 'node:crypto'
import { afterAll, afterEach, beforeAll, describe, expect, it, onTestFinished } from 'vitest'
import { MedidorDeTeste } from '../../../../tools/testes/metricas.ts'
import { entradaDeClassificacao } from '../../../../packages/core/src/ia/__fixtures__/inputs.js'
import { piorEntradaDaTarefa } from '../../../../packages/core/src/ia/teto-de-entrada.js'
import { montarEscolaComTurma, type EscolaComTurma } from '../../test/escola-turma.fixture.js'
import { FilaDeIa, tarefaComLimite, type GatewayDaBancada } from '../../test/fila-de-ia.fixture.js'
import { SessaoFixtures, type TestSessao } from '../../test/sessao.fixture.js'
import { dispararExecucao, montarEscolaComAssistente, type EscolaComAssistente } from '../../test/escola-assistente.fixture.js'
import { configurarLimitesDoTutor, trocasJaFeitas } from '../../test/escola-tutor.fixture.js'
import { chamar } from '../../test/test-api.js'
import { OrcamentoRepository } from './orcamento.repository.js'
import type { ExecucaoCommand, FilaDeIa as NomeDaFila } from './execucao-command.js'
import { RegistroDeComandos } from './registro-de-comandos.js'

/**
 * A execução da fila para no limite, sem adiar, e conta o que já gastou (agentes, tarefa 9.0; `techspec.md` §5 "Limite", itens 4, 5 e 6, e §7c; `cenarios.md` §1, RF2 no lote, RF3, RF4, RF5, RF6 e RF7). A bancada é a `FilaDeIa`: o processador
 * do produto, o gateway de verdade com dois adaptadores roteirizados (`gateway`), o consumo e o gasto lidos do banco. O teste entrega o job (`entregarDeNovo`) no instante que escolhe, e o comando é o de teste de uma tarefa real, com o
 * limite do catálogo ou o que o caso injeta (`tarefaComLimite`). Nenhum adaptador chama provedor pago (regra 30, item 3).
 */
const medidor = new MedidorDeTeste()
const bancada = new SessaoFixtures()
const sql = <Row extends Record<string, unknown> = Record<string, unknown>>(texto: string, valores: unknown[] = []) => bancada.pool.query<Row>(texto, valores)

const PRINCIPAL = 'principal-do-limite'
const RESERVA = 'reserva-do-limite'
/** A saída que não passa no JSON: a repetição por saída inválida leva a correção. */
const INVALIDA = 'isto não é um JSON'
/** O 429 que sobrou da repetição do provedor: o principal recusa e o gateway desce ao menor, ou vai à reserva. */
const limiteDoProvedor = (): LLMError => new LLMError('IA_INDISPONIVEL', undefined, 'limite')
/** O 5xx: a chamada pode ter saído (cobrou), e a execução do lote volta a `pendente`. */
const quedaDoProvedor = (): LLMError => new LLMError('IA_INDISPONIVEL')

/** Os preços dos três modelos de cada perfil ao preço-teto dele: a conta do limite de custo e a linha de consumo, que sem tabela custaria zero. */
function precosAoTeto(): TabelaDePrecos {
  const tabela: Record<string, TabelaDePrecos[string]> = {}
  for (const [perfil, teto] of Object.entries(PRECO_TETO_POR_PERFIL)) {
    const vigencia = [{ ...teto, vigenteDesde: '2026-01-01T00:00:00Z', fonte: 'teto do teste' }]
    tabela[chaveDoPreco(PRINCIPAL, `roteirizado-${perfil}`)] = vigencia
    tabela[chaveDoPreco(PRINCIPAL, `menor-${perfil}`)] = vigencia
    tabela[chaveDoPreco(RESERVA, `reserva-${perfil}`)] = vigencia
  }
  return tabela
}

/** O gateway da bancada: o roteiro de cada adaptador, e a reserva elegível só para as tarefas dadas. */
function gatewayDe(principal: readonly (string | Error)[], reserva: readonly (string | Error)[] = [], aprovadas: readonly TarefaDeIa[] = [], extra: Partial<GatewayDaBancada> = {}): GatewayDaBancada {
  return { principal: { provedorId: PRINCIPAL, roteiro: principal }, reserva: { provedorId: RESERVA, roteiro: reserva }, aprovadas, precos: precosAoTeto(), ...extra }
}

interface Escola {
  readonly base: EscolaComTurma
  readonly escolaId: string
}

async function montarEscola(fila: FilaDeIa): Promise<Escola> {
  const base = await montarEscolaComTurma(fila.api, bancada)
  const escolaId = base.coordenacao.escolaId
  // A escola sem dia letivo: o lote nunca está "em aula", e nenhum teto de orçamento o segura.
  await sql("insert into configuracao_operacional_escola (escola_id, dias_letivos) values ($1, '{}')", [escolaId])
  return { base, escolaId }
}

/** A execução da rotina (sem pessoa nem ano), como a que a classificação do material cria: o lote. */
async function execucaoDaRotina(escola: Escola): Promise<string> {
  const { rows } = await sql<{ id: string }>(
    "insert into execucao_agente (escola_id, ano_letivo_id, funcao, tarefa, solicitada_por, chave_envio, entrada) values ($1, null, 'classificacao_do_material', 'classificar_secoes', null, $2, $3) returning id",
    [escola.escolaId, randomUUID(), JSON.stringify({ tarefa: 'classificar_secoes' })],
  )
  return rows[0]?.id ?? ''
}

/** Uma execução pendente de uma pessoa, gravada à mão como o `POST` de um pacote de domínio a deixaria. */
async function execucaoDe(escola: Escola, tarefa: TarefaDeIa, funcao: ChaveDeFuncao, pessoaId: string, entrada: Record<string, unknown> = { tarefa }): Promise<string> {
  const { rows } = await sql<{ id: string }>('insert into execucao_agente (escola_id, ano_letivo_id, funcao, tarefa, solicitada_por, chave_envio, entrada) values ($1, $2, $3, $4, $5, $6, $7) returning id', [
    escola.escolaId,
    escola.base.anoLetivoId,
    funcao,
    tarefa,
    pessoaId,
    randomUUID(),
    JSON.stringify(entrada),
  ])
  return rows[0]?.id ?? ''
}

/** O comando de teste de uma tarefa (real, ou com o limite que o caso injeta): prepara a entrada fixa e conclui com uma referência qualquer. O que passa por ele é o processador e o gateway de verdade. */
function comandoDeTeste<Entrada, Saida>(
  tarefa: TaskDefinition<Entrada, Saida>,
  filaDoComando: NomeDaFila,
  entrada: Entrada,
  extra: { alunoId?: string; turmaId?: string; daRotina?: true } = {},
): ExecucaoCommand<Entrada, Saida, null> {
  const { daRotina, ...ids } = extra
  return {
    tarefa,
    fila: filaDoComando,
    ...(daRotina === undefined ? {} : { daRotina }),
    preparar: () => Promise.resolve({ entrada, lido: null, ...ids }),
    concluir: (): Promise<ResultadoGravado> => Promise.resolve({ tipo: 'artefato', artefatoId: randomUUID(), entregaId: null }),
  }
}

interface ConsumoRow {
  readonly tentativas: number
  readonly tokens_de_entrada: number
  readonly custo_micros: string
  readonly estado: string
  readonly codigo_de_erro: string | null
  readonly provedor: string | null
  readonly envio_externo: boolean
}

const linhasDa = async (execucaoId: string): Promise<ConsumoRow[]> =>
  (await sql<ConsumoRow & Record<string, unknown>>('select tentativas, tokens_de_entrada, custo_micros::text, estado, codigo_de_erro, provedor, envio_externo from consumo_ia where execucao_id = $1 order by id', [execucaoId])).rows
const estadoDa = async (id: string): Promise<{ estado: string; erro: string | null }> => (await sql<{ estado: string; erro: string | null }>('select estado, erro from execucao_agente where id = $1', [id])).rows[0] ?? { estado: 'inexistente', erro: null }
const adiadosPor = async (motivo: string): Promise<number> =>
  (await medidor.pontos('ia.lote.adiado')).filter((ponto) => ponto.atributos['motivo'] === motivo).reduce((soma, ponto) => soma + Number(ponto.valor), 0)
/** O que `ia.execucao.no_limite` somou até agora para a escola e a tarefa. */
const noLimiteDe = async (escolaId: string, tarefa: string): Promise<number> =>
  (await medidor.pontos('ia.execucao.no_limite')).filter((ponto) => ponto.atributos['escola_id'] === escolaId && ponto.atributos['tarefa'] === tarefa).reduce((soma, ponto) => soma + Number(ponto.valor), 0)

/** Entrega o job da execução ao processador; devolve o erro que ele lançou, ou `undefined` se o job terminou. */
async function rodar(fila: FilaDeIa, escola: Escola, execucaoId: string): Promise<unknown> {
  return fila.entregarDeNovo(execucaoId, escola.escolaId).then(
    () => undefined,
    (erro: unknown) => erro,
  )
}

afterAll(async () => {
  await bancada.fechar()
})

describe('o limite da execução na fila (agentes, 9.0)', () => {
  let fila: FilaDeIa
  let registroDoProduto: RegistroDeComandos
  const linhasDeLog: string[] = []

  beforeAll(async () => {
    // Sem consumir: o teste entrega o job ao processador no instante que escolhe. O gateway é o de verdade, com dois adaptadores roteirizados, que cada caso troca por `roteirizar`.
    fila = await FilaDeIa.subir(medidor.medidor, {}, linhasDeLog, { semConsumir: true, gateway: gatewayDe([]) })
    registroDoProduto = fila.registro
  })

  afterEach(() => {
    fila.restaurar()
    fila.usarRegistro(registroDoProduto)
  })

  afterAll(async () => {
    await fila.fechar()
  })

  /** O registro com a classificação do material no lote, com a tarefa do catálogo ou com o limite que o caso injeta. */
  const usarClassificacao = (limite?: { passos: number; custoMicros: number }): void => {
    const registro = new RegistroDeComandos()
    const tarefa = limite === undefined ? TASK_CATALOG.classificar_secoes : tarefaComLimite(TASK_CATALOG.classificar_secoes, limite)
    registro.registrar(comandoDeTeste(tarefa, 'lote', entradaDeClassificacao(), { daRotina: true }))
    fila.usarRegistro(registro)
  }

  describe('o lote', () => {
    it('o corte antes da primeira chamada grava a linha sem chamada e termina `falhou LIMITE_DA_EXECUCAO`, sem adiar: `IA_INDISPONIVEL` adia, o corte não soma em `ia.lote.adiado`', async () => {
      const escola = await montarEscola(fila)
      // O limite de um passo e de um micro: o pior caso do primeiro passo já passa dele, e nada sai.
      usarClassificacao({ passos: 1, custoMicros: 1 })
      fila.roteirizar(gatewayDe([]))
      const antes = { provedor: await adiadosPor('provedor'), orcamento: await adiadosPor('orcamento'), janela: await adiadosPor('janela') }
      const execucaoId = await execucaoDaRotina(escola)
      expect(await rodar(fila, escola, execucaoId)).toBeUndefined()
      expect(await estadoDa(execucaoId)).toEqual({ estado: 'falhou', erro: ErrorCode.LIMITE_DA_EXECUCAO })
      expect(fila.adaptadores?.principal.chamadas).toBe(0)
      // Uma linha só, sem chamada: nenhum token, nenhum provedor, nenhum envio externo, e o código do corte.
      expect(await linhasDa(execucaoId)).toEqual([{ tentativas: 0, tokens_de_entrada: 0, custo_micros: '0', estado: 'falhou', codigo_de_erro: 'LIMITE_DA_EXECUCAO', provedor: null, envio_externo: false }])
      expect({ provedor: await adiadosPor('provedor'), orcamento: await adiadosPor('orcamento'), janela: await adiadosPor('janela') }).toEqual(antes)
      // O corte soma uma vez em `ia.execucao.no_limite`, com a escola e a tarefa (sem o id da execução).
      expect(await noLimiteDe(escola.escolaId, 'classificar_secoes')).toBe(1)
      // O log do corte leva só os ids e os códigos: o evento, a execução, a escola, a tarefa e o código.
      const doCorte = linhasDeLog.filter((linha) => linha.includes('"evento":"ia.execucao.no_limite"') && linha.includes(execucaoId))
      expect(doCorte).toHaveLength(1)
      expect(JSON.parse(doCorte[0] ?? '{}')).toMatchObject({ evento: 'ia.execucao.no_limite', execucaoId, escolaId: escola.escolaId, tipo: 'classificar_secoes', codigo: 'LIMITE_DA_EXECUCAO' })

      // O contraste: o provedor que não atendeu adia o lote (`pendente`, `JobAdiadoError`) e soma `ia.lote.adiado{provedor}`.
      usarClassificacao()
      fila.comModelo(() => Promise.reject(new LLMError('IA_INDISPONIVEL', 5)))
      const adiada = await execucaoDaRotina(escola)
      expect(await rodar(fila, escola, adiada)).toBeInstanceOf(JobAdiadoError)
      expect((await estadoDa(adiada)).estado).toBe('pendente')
      expect(await adiadosPor('provedor')).toBe(antes.provedor + 1)
    })

    it('o job do corte termina e não volta à fila: nenhum `JobAdiadoError`, nenhuma exceção, e a segunda entrega o acha encerrado sem tocar na linha', async () => {
      const escola = await montarEscola(fila)
      usarClassificacao({ passos: 1, custoMicros: 1 })
      fila.roteirizar(gatewayDe([]))
      const execucaoId = await execucaoDaRotina(escola)
      expect(await rodar(fila, escola, execucaoId)).toBeUndefined()
      const encerrada = await sql<{ concluida_em: Date }>('select concluida_em from execucao_agente where id = $1', [execucaoId])
      // O job que chega de novo (a entrega duplicada) acha a execução já `falhou`: não a adia, não soma de novo e não grava outra linha.
      expect(await rodar(fila, escola, execucaoId)).toBeUndefined()
      expect(await estadoDa(execucaoId)).toEqual({ estado: 'falhou', erro: ErrorCode.LIMITE_DA_EXECUCAO })
      expect((await sql<{ concluida_em: Date }>('select concluida_em from execucao_agente where id = $1', [execucaoId])).rows[0]?.concluida_em).toEqual(encerrada.rows[0]?.concluida_em)
      expect(await linhasDa(execucaoId)).toHaveLength(1)
      // A entrega duplicada não soma de novo: o contador é por execução cortada.
      expect(await noLimiteDe(escola.escolaId, 'classificar_secoes')).toBe(1)
    })

    it('a reentrega do lote que voltou a `pendente` conta o que a primeira passada gastou: com limite de 3 passos só uma chamada sai na segunda, e termina `falhou LIMITE_DA_EXECUCAO`', async () => {
      const escola = await montarEscola(fila)
      usarClassificacao({ passos: 3, custoMicros: 1_050_000 })
      // A primeira passada: a saída inválida e, na repetição, o 5xx (a chamada pode ter saído e cobrou: não é `sem_vaga`, que não deixa linha). O lote volta a `pendente`, com duas linhas.
      fila.roteirizar(gatewayDe([INVALIDA, quedaDoProvedor()]))
      const execucaoId = await execucaoDaRotina(escola)
      expect(await rodar(fila, escola, execucaoId)).toBeInstanceOf(JobAdiadoError)
      expect((await estadoDa(execucaoId)).estado).toBe('pendente')
      expect(fila.adaptadores?.principal.chamadas).toBe(2)
      expect((await linhasDa(execucaoId)).map((linha) => linha.tentativas)).toEqual([1, 1])

      // A segunda passada: o roteiro dá duas saídas inválidas, mas só a primeira sai (3 de 3 passos); a repetição já não cabe.
      fila.roteirizar(gatewayDe([INVALIDA, INVALIDA]))
      expect(await rodar(fila, escola, execucaoId)).toBeUndefined()
      expect(fila.adaptadores?.principal.chamadas).toBe(1)
      expect(await estadoDa(execucaoId)).toEqual({ estado: 'falhou', erro: ErrorCode.LIMITE_DA_EXECUCAO })
      expect((await linhasDa(execucaoId)).map((linha) => linha.tentativas)).toEqual([1, 1, 1])
      // O `JobAdiadoError` da primeira passada não é corte: só a segunda soma.
      expect(await noLimiteDe(escola.escolaId, 'classificar_secoes')).toBe(1)
    })

    it('cortada na terceira chamada: as duas que saíram ficam no consumo, com custo, e entram na soma do mês (o principal recusa por limite e a reserva devolve saída inválida; a repetição na reserva é o terceiro passo)', async () => {
      const escola = await montarEscola(fila)
      usarClassificacao({ passos: 2, custoMicros: 1_050_000 })
      // Sem o modelo menor, o 429 do principal vai à reserva (passo 1, que custa o que se estima); a reserva devolve saída inválida (passo 2); a repetição já não cabe nos 2 passos.
      fila.roteirizar(gatewayDe([limiteDoProvedor()], [INVALIDA], ['classificar_secoes']))
      const execucaoId = await execucaoDaRotina(escola)
      expect(await rodar(fila, escola, execucaoId)).toBeUndefined()
      expect(await estadoDa(execucaoId)).toEqual({ estado: 'falhou', erro: ErrorCode.LIMITE_DA_EXECUCAO })
      expect(fila.adaptadores?.principal.chamadas).toBe(1)
      expect(fila.adaptadores?.reserva.chamadas).toBe(1)
      const linhas = await linhasDa(execucaoId)
      // Uma linha por chamada que saiu, cada uma com o custo dela; o corte não grava linha própria quando já saiu chamada.
      expect(linhas.map((linha) => [linha.tentativas, linha.provedor])).toEqual([[1, PRINCIPAL], [1, RESERVA]])
      expect(linhas.every((linha) => Number(linha.custo_micros) > 0)).toBe(true)
      // O custo do mês da escola, o que o teto de segurança do lote lê, soma as duas.
      const doMes = await fila.como(escola.escolaId, escola.base.coordenacao.usuarioId, () => {
        const agora = new Date()
        return new OrcamentoDoMesRepository(fila.banco).doMes(mesDeSaoPaulo(agora), agora)
      })
      expect(Number(doMes.custoMicros)).toBe(linhas.reduce((soma, linha) => soma + Number(linha.custo_micros), 0))
    })

    it('a corrida (RF7): a segunda entrega encerra `EXECUCAO_INTERROMPIDA`, e o corte da primeira, que perdeu, não soma em `ia.execucao.no_limite` nem entra no log: o `update` condicional não devolve a linha', async () => {
      const escola = await montarEscola(fila)
      usarClassificacao({ passos: 1, custoMicros: 1_050_000 })
      // Um passo só: a linha estimada da segunda entrega (a da interrompida) o gasta, e a primeira, ao soltar, é cortada depois de a execução ter sido encerrada.
      fila.roteirizar(gatewayDe([INVALIDA, INVALIDA]))
      let chegou: () => void = () => undefined
      let soltar: () => void = () => undefined
      const naChamada = new Promise<void>((resolver) => (chegou = resolver))
      const liberacao = new Promise<void>((resolver) => (soltar = resolver))
      fila.comModelo(async (pedido) => {
        chegou()
        await liberacao
        return fila.falso().generate(pedido as Parameters<ReturnType<FilaDeIa['falso']>['generate']>[0])
      })
      const execucaoId = await execucaoDaRotina(escola)
      const primeira = rodar(fila, escola, execucaoId)
      await naChamada
      expect((await estadoDa(execucaoId)).estado).toBe('rodando')
      expect(await rodar(fila, escola, execucaoId)).toBeUndefined()
      expect(await estadoDa(execucaoId)).toEqual({ estado: 'falhou', erro: ErrorCode.EXECUCAO_INTERROMPIDA })
      soltar()
      expect(await primeira).toBeUndefined()
      // A primeira chegou ao corte e perdeu: a linha estimada que a segunda entrega gravou já é gasto da execução (1 passo de 1), e nenhuma chamada saiu. A linha segue como a segunda a deixou, e nada foi contado.
      expect(fila.adaptadores?.principal.chamadas).toBe(0)
      expect((await linhasDa(execucaoId)).map((linha) => linha.codigo_de_erro)).toContain('LIMITE_DA_EXECUCAO')
      expect(await estadoDa(execucaoId)).toEqual({ estado: 'falhou', erro: ErrorCode.EXECUCAO_INTERROMPIDA })
      expect(await noLimiteDe(escola.escolaId, 'classificar_secoes')).toBe(0)
      expect(linhasDeLog.some((linha) => linha.includes('"evento":"ia.execucao.no_limite"') && linha.includes(execucaoId))).toBe(false)
    })
  })
})

/**
 * O pior caminho de cada tarefa conclui, pelo processador e pelo banco (agentes, 9.0; `cenarios.md` §1, RF4): o principal recusa por limite e o menor devolve saída inválida, o menor também recusa, e a reserva devolve duas saídas
 * inválidas (sem o menor: a inválida e o 429, e a reserva em duas). Cada chamada gasta o pior caso, o pedido inteiro com a correção e o teto de saída (`gastandoOPior`), pelo preço-teto do perfil. O fim é a saída inválida da
 * última chamada, e não o corte, e o gasto fica entre 90% e 100% do limite: o limite é o pior caminho, e não folga. Com um passo a menos no limite, o mesmo caminho é cortado.
 */
describe('o pior caminho de cada tarefa conclui pelo processador (agentes, 9.0; RF4)', () => {
  const linhasDeLog: string[] = []
  const TRUNCADA = '{"campo":['
  const CARACTERES_POR_TOKEN = 4
  let fila: FilaDeIa
  let escola: Escola
  let pessoaId: string
  let alunoId: string
  const registroDoProduto = { atual: undefined as RegistroDeComandos | undefined }

  beforeAll(async () => {
    fila = await FilaDeIa.subir(medidor.medidor, {}, linhasDeLog, { semConsumir: true, gateway: gatewayDe([]) })
    registroDoProduto.atual = fila.registro
    escola = await montarEscola(fila)
    pessoaId = escola.base.coordenacao.usuarioId
    alunoId = (await bancada.sessao(escola.escolaId, 'aluno')).usuarioId
  })

  afterEach(() => {
    fila.restaurar()
    fila.usarRegistro(registroDoProduto.atual ?? fila.registro)
  })

  afterAll(async () => {
    await fila.fechar()
  })

  const FILA_DA_TAREFA: Readonly<Record<TarefaDeIa, NomeDaFila>> = {
    classificar_secoes: 'lote',
    turno_do_tutor: 'interativa',
    resumo_do_analista: 'normal',
    gerar_atividade_objetiva: 'ferramenta',
    gerar_plano_de_aula: 'ferramenta',
    gerar_rubrica: 'ferramenta',
    adaptar_atividade: 'ferramenta',
    propor_ferramenta: 'ferramenta',
    relatorio_da_correcao: 'ferramenta',
  }

  /** A `entrada` que o `POST` de cada tarefa gravaria: o esquema da execução a relê (`paraExecutar`), e a de quem pede o que não está em outra linha precisa ser válida. */
  const entradaGravada = (nome: TarefaDeIa): Record<string, unknown> => {
    const parametros = { turmaId: escola.base.turma, disciplinaId: escola.base.quimica, tema: 'reagente limitante' }
    switch (nome) {
      case 'gerar_atividade_objetiva':
      case 'gerar_plano_de_aula':
        return { tarefa: nome, parametros }
      case 'gerar_rubrica':
        return { tarefa: nome, parametros: { turmaId: escola.base.turma, disciplinaId: escola.base.quimica, formato: 'discursiva', enunciado: 'Explique o reagente limitante.', niveis: 3 } }
      case 'adaptar_atividade':
        return { tarefa: nome, artefatoId: randomUUID(), tipos: ['fonte_ampliada'] }
      case 'relatorio_da_correcao':
        return { tarefa: nome, atividadeAplicadaId: randomUUID() }
      default:
        return { tarefa: nome }
    }
  }

  /** O caminho legítimo mais longo da tarefa, no roteiro dos dois adaptadores: com o menor, seis passos (duas voltas no principal, duas no menor e duas na reserva); sem ele, quatro. */
  function roteiroDoPior(tarefa: TaskDefinition<unknown, unknown>) {
    const invalida = TRUNCADA.padEnd(tarefa.maximoDeTokensDeSaida * CARACTERES_POR_TOKEN, 'x')
    const comMenor = !TAREFAS_SEM_MODELO_MENOR.has(tarefa.nome)
    const principal = comMenor ? [limiteDoProvedor(), invalida, limiteDoProvedor(), limiteDoProvedor()] : [invalida, limiteDoProvedor()]
    return { comMenor, principal, reserva: [invalida, invalida] }
  }

  async function executar(nome: TarefaDeIa, definicao: TaskDefinition<unknown, unknown>) {
    const { comMenor, principal, reserva } = roteiroDoPior(definicao)
    fila.roteirizar(gatewayDe(principal, reserva, [nome], { comMenor: true, gastandoOPior: true }))
    const registro = new RegistroDeComandos()
    const daRotina = nome === 'classificar_secoes' ? ({ daRotina: true } as const) : {}
    const ids = nome === 'turno_do_tutor' ? { alunoId, turmaId: escola.base.turma } : {}
    const entrada = piorEntradaDaTarefa(definicao)
    // A mensagem de 600 do pior caso do Assistente é texto colado, que a regra responde sem modelo (F7, 9.0). O limite segue medido pelo que o esquema aceita, que é o teto do que
    // poderia sair; nas outras tarefas, a regra não responde o pior caso. O par de unidade é `limite-da-execucao.test.ts`, no `core`.
    const { semModelo, ...semARegra } = definicao
    expect(semModelo?.(entrada) !== undefined).toBe(nome === 'propor_ferramenta')
    registro.registrar(comandoDeTeste(semARegra, FILA_DA_TAREFA[nome], entrada, { ...daRotina, ...ids }))
    fila.usarRegistro(registro)
    const execucaoId = nome === 'classificar_secoes' ? await execucaoDaRotina(escola) : await execucaoDe(escola, nome, definicao.funcao, pessoaId, entradaGravada(nome))
    expect(await rodar(fila, escola, execucaoId)).toBeUndefined()
    const chamadas = (fila.adaptadores?.principal.chamadas ?? 0) + (fila.adaptadores?.reserva.chamadas ?? 0)
    return { execucaoId, chamadas, comMenor }
  }

  const tarefas = Object.entries(TASK_CATALOG) as unknown as ReadonlyArray<readonly [TarefaDeIa, TaskDefinition<unknown, unknown>]>

  it.each(tarefas.map(([nome, definicao]) => [nome, definicao] as const))('%s: todas as chamadas do pior caminho saem, a execução termina `IA_SAIDA_INVALIDA`, e o gasto fica entre 90% e 100% do limite', async (nome, definicao) => {
    const { execucaoId, chamadas, comMenor } = await executar(nome, definicao)
    const { passos, custoMicros } = definicao.limiteDaExecucao
    expect(passos).toBe(comMenor ? 6 : 4)
    expect(chamadas).toBe(passos)
    expect(await estadoDa(execucaoId)).toEqual({ estado: 'falhou', erro: ErrorCode.IA_SAIDA_INVALIDA })
    const linhas = await linhasDa(execucaoId)
    expect(linhas).toHaveLength(passos)
    const gasto = linhas.reduce((soma, linha) => soma + Number(linha.custo_micros), 0)
    expect(gasto).toBeLessThanOrEqual(custoMicros)
    expect(gasto).toBeGreaterThan(custoMicros * 0.9)
    expect(await noLimiteDe(escola.escolaId, nome)).toBe(0)
  })

  it('o Tutor com `assunto_delicado` na última chamada do pior caminho: conclui (não é corte), grava a mensagem fixa e o sinal `atencao_humana`, pelas rotas e pelo worker (D36)', async () => {
    const a: EscolaComAssistente = await montarEscolaComAssistente(fila.api, bancada)
    const invalida = TRUNCADA.padEnd(TASK_CATALOG.turno_do_tutor.maximoDeTokensDeSaida * CARACTERES_POR_TOKEN, 'x')
    const delicado = JSON.stringify({ classificacao: 'assunto_delicado', resposta: MENSAGEM_DE_ASSUNTO_DELICADO, citacoes: [] })
    // O pior caminho do Tutor (4 passos, sem modelo menor): a saída inválida e o 429 do principal, e na reserva a saída inválida e, na repetição, o encaminhamento.
    fila.roteirizar(gatewayDe([invalida, limiteDoProvedor()], [invalida, delicado], ['turno_do_tutor'], { gastandoOPior: true }))
    const execucaoId = await dispararExecucao(fila.api, a.aluno, '/v1/tutor/mensagens', { texto: 'não entendi a questão' })
    await fila.entregarDeNovo(execucaoId, a.escolaId)
    const lida = await chamar(fila.api.url, 'GET', `/v1/execucoes/${execucaoId}`, await a.aluno.tokenNovo())
    expect(lida.corpo).toMatchObject({ estado: 'concluida', resultado: { tipo: 'mensagem_do_tutor', mensagem: { tipo: 'assunto_delicado', texto: MENSAGEM_DE_ASSUNTO_DELICADO } } })
    expect((await sql<{ tipo: string }>('select tipo from sinal_tutor where escola_id = $1 and aluno_id = $2', [a.escolaId, a.aluno.usuarioId])).rows).toEqual([{ tipo: 'atencao_humana' }])
    expect((fila.adaptadores?.principal.chamadas ?? 0) + (fila.adaptadores?.reserva.chamadas ?? 0)).toBe(TASK_CATALOG.turno_do_tutor.limiteDaExecucao.passos)
    expect(await linhasDa(execucaoId)).toHaveLength(TASK_CATALOG.turno_do_tutor.limiteDaExecucao.passos)
    expect(await noLimiteDe(a.escolaId, 'turno_do_tutor')).toBe(0)
  })

  it.each(tarefas.map(([nome, definicao]) => [nome, definicao] as const))('%s: com um passo a menos no limite, o mesmo caminho é cortado antes de a última chamada sair', async (nome, definicao) => {
    const { passos, custoMicros } = definicao.limiteDaExecucao
    const { execucaoId, chamadas } = await executar(nome, tarefaComLimite(definicao, { passos: passos - 1, custoMicros }))
    expect(chamadas).toBe(passos - 1)
    expect(await estadoDa(execucaoId)).toEqual({ estado: 'falhou', erro: ErrorCode.LIMITE_DA_EXECUCAO })
    expect(await noLimiteDe(escola.escolaId, nome)).toBe(1)
  })
})

/**
 * As quatro superfícies pelas rotas de verdade (agentes, 9.0; `techspec.md` §7c): a ferramenta, a proposta do Assistente, o turno do Tutor e o resumo do Analista. A bancada é a de adaptador falso e gateway real, e o limite
 * é o do catálogo: o gasto que a execução já tinha é semeado em `consumo_ia` (uma linha por passo do limite), e o gateway, que o lê, corta antes da primeira chamada. O que se prova é o que a tela lê em `GET /v1/execucoes/:id`.
 */
describe('o corte nas quatro superfícies (agentes, 9.0)', () => {
  const linhasDeLog: string[] = []
  let fila: FilaDeIa
  let a: EscolaComAssistente

  beforeAll(async () => {
    fila = await FilaDeIa.subir(medidor.medidor, {}, linhasDeLog, { semConsumir: true })
    a = await montarEscolaComAssistente(fila.api, bancada)
  })

  afterEach(() => {
    fila.restaurar()
  })

  afterAll(async () => {
    await fila.fechar()
  })

  /** Uma linha de consumo por passo do limite da tarefa, na execução: o que ela gastou antes de a entrega chegar. */
  async function gastarOsPassosDoLimite(execucaoId: string, tarefa: TarefaDeIa, escolaId: string = a.escolaId): Promise<void> {
    const definicao = TASK_CATALOG[tarefa]
    for (let passo = 0; passo < definicao.limiteDaExecucao.passos; passo += 1) {
      await sql(
        `insert into consumo_ia (escola_id, tarefa, funcao, perfil, origem, modelo, prompt_versao, tokens_de_entrada, tokens_de_saida, duracao_ms, envio_externo, tentativas, estado, custo_micros, em, execucao_id)
         values ($1, $2, $3, $4, 'openai_compat', 'modelo-de-teste', '2026-11-21.1', 100, 50, 10, false, 1, 'concluida', 0, now(), $5)`,
        [escolaId, tarefa, definicao.funcao, definicao.perfil, execucaoId],
      )
    }
  }

  const tarefaDe = async (execucaoId: string): Promise<TarefaDeIa> => (await sql<{ tarefa: TarefaDeIa }>('select tarefa from execucao_agente where id = $1', [execucaoId])).rows[0]?.tarefa as TarefaDeIa
  const lerPelaTela = async (sessao: TestSessao, execucaoId: string) => chamar(fila.api.url, 'GET', `/v1/execucoes/${execucaoId}`, await sessao.tokenNovo())

  /** O pedido, o gasto que já estava na execução e a entrega ao worker: devolve o que a tela leria, já lido pelo esquema do contrato. */
  async function cortada(sessao: TestSessao, caminho: string, corpo: Record<string, unknown>, tarefaEsperada: TarefaDeIa) {
    const execucaoId = await dispararExecucao(fila.api, sessao, caminho, corpo)
    expect(await tarefaDe(execucaoId)).toBe(tarefaEsperada)
    await gastarOsPassosDoLimite(execucaoId, tarefaEsperada)
    await fila.entregarDeNovo(execucaoId, a.escolaId)
    const lida = await lerPelaTela(sessao, execucaoId)
    expect(lida.status).toBe(200)
    expect(execucaoResponseSchema.parse(lida.corpo)).toMatchObject({ estado: 'falhou', erro: 'LIMITE_DA_EXECUCAO', resultado: null })
    // Nenhuma chamada saiu: as linhas são as semeadas, e a do corte não tem provedor nem token.
    const linhas = await linhasDa(execucaoId)
    expect(linhas).toHaveLength(TASK_CATALOG[tarefaEsperada].limiteDaExecucao.passos + 1)
    expect(linhas.at(-1)).toMatchObject({ tentativas: 0, tokens_de_entrada: 0, provedor: null, codigo_de_erro: 'LIMITE_DA_EXECUCAO' })
    expect(await noLimiteDe(a.escolaId, tarefaEsperada)).toBe(1)
    return { execucaoId, lida }
  }

  it('a ferramenta cortada: `GET /v1/execucoes/:id` devolve `LIMITE_DA_EXECUCAO` com a mensagem do contrato, e não `ERRO_INTERNO`', async () => {
    const { lida } = await cortada(a.professora, '/v1/ferramentas/atividade_objetiva/gerar', { turmaId: a.turma, disciplinaId: a.quimica, tema: 'reagente limitante', quantidade: 3 }, 'gerar_atividade_objetiva')
    expect(JSON.stringify(lida.corpo)).not.toContain('ERRO_INTERNO')
  })

  it('a proposta do Assistente cortada: a conversa termina `falhou LIMITE_DA_EXECUCAO`', async () => {
    await cortada(a.professora, '/v1/assistente/mensagens', { texto: 'monta uma atividade de estequiometria', turmaId: a.turma, disciplinaId: a.quimica }, 'propor_ferramenta')
  })

  it('o resumo do Analista cortado: a coordenação lê `LIMITE_DA_EXECUCAO`', async () => {
    await cortada(a.coordenacao, '/v1/analista/gerar', {}, 'resumo_do_analista')
  })

  it('a volta do código (rollback): o `erro` que o esquema do contrato não conhece faz o `GET` de quem pediu responder erro interno, curto e tipado, e só o dele; outra execução da mesma pessoa segue em 200', async () => {
    // O que o código de antes da 8.0 faz com a linha cortada: o `erro` `LIMITE_DA_EXECUCAO` não está no enum dele. Aqui o código de agora recebe um `erro` com o formato que o banco aceita e que o enum não tem.
    const parametros = { turmaId: a.turma, disciplinaId: a.quimica, tema: 'reagente limitante', quantidade: 3 }
    const desconhecida = await dispararExecucao(fila.api, a.professora, '/v1/ferramentas/atividade_objetiva/gerar', parametros)
    const outra = await dispararExecucao(fila.api, a.professora, '/v1/ferramentas/atividade_objetiva/gerar', parametros)
    await sql("update execucao_agente set estado = 'falhou', erro = 'CODIGO_DE_OUTRA_VERSAO', concluida_em = now() where id = $1", [desconhecida])
    const lida = await lerPelaTela(a.professora, desconhecida)
    expect(lida.status).toBe(500)
    expect(lida.corpo.erro?.codigo).toBe('ERRO_INTERNO')
    // Curto e tipado: nem o código desconhecido, nem a pilha, nem o nome do campo saem na resposta.
    expect(JSON.stringify(lida.corpo)).not.toMatch(/CODIGO_DE_OUTRA_VERSAO|ZodError|stack|erro:/)
    expect((await lerPelaTela(a.professora, outra)).status).toBe(200)
  })

  describe('o turno do Tutor', () => {
    const consultar = (alunoId: string) => fila.como(a.escolaId, alunoId, () => new OrcamentoRepository(fila.banco).check({ funcao: 'tutor_com_o_aluno', alunoId, turmaId: a.turma }))

    it('cortado: a resposta não repete a pergunta, o professor vê a pergunta sem resposta, e nem o freio do dia nem o pacote do mês a contam', async () => {
      const marca = `cardume${randomUUID().slice(0, 8)}`
      // O freio em 1 por dia e o pacote em 1 por aluno: a pergunta em andamento conta nos dois, e a cortada em nenhum.
      await configurarLimitesDoTutor(bancada, a.escolaId, { porDia: 1, porMes: 1 })
      onTestFinished(() => configurarLimitesDoTutor(bancada, a.escolaId, {}))
      const { execucaoId, lida } = await cortada(a.aluno, '/v1/tutor/mensagens', { texto: `não entendi a questão ${marca}` }, 'turno_do_tutor')
      expect(JSON.stringify(lida.corpo)).not.toContain(marca)
      expect(linhasDeLog.some((linha) => linha.includes('"evento":"ia.execucao.no_limite"') && linha.includes(execucaoId))).toBe(true)
      expect(linhasDeLog.filter((linha) => linha.includes('ia.execucao.no_limite')).some((linha) => linha.includes(marca))).toBe(false)

      // O professor da turma vê que o aluno perguntou e ficou sem resposta (D8), sem o texto da pergunta e sem o código.
      const uso = usoDoTutorResponseSchema.parse((await chamar(fila.api.url, 'GET', `/v1/tutor/uso?turmaId=${a.turma}`, await a.professora.tokenNovo())).corpo)
      expect(uso.alunos.find((linha) => linha.aluno.id === a.aluno.usuarioId)).toMatchObject({ trocasHoje: 0, semRespostaHoje: 1 })
      expect(JSON.stringify(uso)).not.toContain(marca)

      // A pergunta cortada não gasta o dia nem o pacote: o aluno pergunta de novo.
      expect(await consultar(a.aluno.usuarioId)).toEqual({ permitido: true })
    })

    it('a pergunta em andamento conta no freio e no pacote (o controle do caso anterior), e uma nova chamada, com outro `execucaoId`, conclui; a mesma chave devolve a cortada', async () => {
      const aluno = a.aluno
      await configurarLimitesDoTutor(bancada, a.escolaId, { porDia: 1, porMes: null })
      onTestFinished(() => configurarLimitesDoTutor(bancada, a.escolaId, {}))
      const chaveEnvio = randomUUID()
      const primeira = await chamar(fila.api.url, 'POST', '/v1/tutor/mensagens', await aluno.tokenNovo(), { chaveEnvio, texto: 'não entendi a questão' })
      expect(primeira.status).toBe(202)
      const cortadaId = primeira.corpo['execucaoId'] as string
      // Em andamento (ainda sem o corte), o freio do dia a conta: é o que prova que a consulta enxerga a pergunta.
      expect(await consultar(aluno.usuarioId)).toMatchObject({ permitido: false, codigo: 'LIMITE_DIARIO_DO_TUTOR' })
      await gastarOsPassosDoLimite(cortadaId, 'turno_do_tutor')
      await fila.entregarDeNovo(cortadaId, a.escolaId)
      expect((await lerPelaTela(aluno, cortadaId)).corpo).toMatchObject({ estado: 'falhou', erro: 'LIMITE_DA_EXECUCAO' })
      expect(await consultar(aluno.usuarioId)).toEqual({ permitido: true })

      // Outra pergunta: outro `execucaoId`, e conclui com o modelo de verdade da bancada (o falso).
      const outra = await dispararExecucao(fila.api, aluno, '/v1/tutor/mensagens', { texto: 'ainda não entendi a questão' })
      expect(outra).not.toBe(cortadaId)
      await fila.entregarDeNovo(outra, a.escolaId)
      expect((await lerPelaTela(aluno, outra)).corpo).toMatchObject({ estado: 'concluida' })
      // O reenvio da mesma chave devolve a execução cortada, sem nova execução.
      const reenvio = await chamar(fila.api.url, 'POST', '/v1/tutor/mensagens', await aluno.tokenNovo(), { chaveEnvio, texto: 'não entendi a questão' })
      expect(reenvio.corpo['execucaoId']).toBe(cortadaId)
    })

    it('o pacote da turma no limite menos um: a pergunta em andamento o esgota, e a cortada não consome (outra escola, para as trocas do mês serem só as do caso)', async () => {
      const b = await montarEscolaComAssistente(fila.api, bancada)
      // Um aluno na turma, pacote de 2 trocas no mês: uma já feita, e a pergunta em andamento é a segunda.
      await configurarLimitesDoTutor(bancada, b.escolaId, { porDia: null, porMes: 2 })
      await trocasJaFeitas(bancada, b, b.aluno.usuarioId, 1)
      const consultarB = () => fila.como(b.escolaId, b.aluno.usuarioId, () => new OrcamentoRepository(fila.banco).check({ funcao: 'tutor_com_o_aluno', alunoId: b.aluno.usuarioId, turmaId: b.turma }))
      const execucaoId = await dispararExecucao(fila.api, b.aluno, '/v1/tutor/mensagens', { texto: 'não entendi a questão' })
      expect(await consultarB()).toMatchObject({ permitido: false, codigo: 'PACOTE_DO_TUTOR_ESGOTADO' })
      await gastarOsPassosDoLimite(execucaoId, 'turno_do_tutor', b.escolaId)
      await fila.entregarDeNovo(execucaoId, b.escolaId)
      expect((await lerPelaTela(b.aluno, execucaoId)).corpo).toMatchObject({ estado: 'falhou', erro: 'LIMITE_DA_EXECUCAO' })
      // A cortada não consome: o pacote volta a ter a vaga que ela ocupava.
      expect(await consultarB()).toEqual({ permitido: true })
    })
  })
})
