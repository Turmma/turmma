import { TAREFAS_DE_IA, type TarefaDeIa } from '@educa/shared'
import { describe, expect, it } from 'vitest'
import { ALUNO_1, ESCOLA_A, ESCOLA_B } from './__fixtures__/inputs.js'
import { withEscolaContextOfRequest } from './__fixtures__/escola-context.js'
import { ScriptedAdapter, PROVEDOR_ROTEIRIZADO } from './__fixtures__/scripted-adapter.js'
import type { ModelCall, ModelResponse } from './adapter.js'
import { chaveDoPreco, InMemoryConsumo, InMemoryOrcamento, PRECO_DOS_MODELOS, type PrecoDoModelo, type TabelaDePrecos } from './consumo.js'
import { LLMError } from './errors.js'
import { custoDoPiorCaminho, custoDoPasso, passoCabe, passosDoPiorCaminho, PRECO_TETO_POR_PERFIL, TAREFAS_SEM_MODELO_MENOR } from './limite-da-execucao.js'
import { runInContext } from '../context/context.js'
import { LLMGateway } from './llm-gateway.js'
import type { ModeloAprovado } from './modelos-aprovados.js'
import { PERFIS } from './perfis.js'
import { InMemorySuspensoes } from './suspensao.js'
import type { TaskDefinition } from './task.js'
import { TASK_CATALOG } from './tasks/index.js'
import { piorEntradaDaTarefa, tokensDoPedido } from './teto-de-entrada.js'
import type { LimiteDeTokens, ResultadoDaReserva } from './token-limiter.js'

// As nove definições têm entradas e saídas diferentes: aqui só importam o limite, o teto e o esquema.
const tarefas = Object.values(TASK_CATALOG) as unknown as ReadonlyArray<TaskDefinition<unknown, unknown>>
const porNome = (nome: TarefaDeIa): TaskDefinition<unknown, unknown> => TASK_CATALOG[nome] as unknown as TaskDefinition<unknown, unknown>

/** A sobra que o `custoMicros` escrito à mão pode ter sobre o pior caminho: o mesmo 10% do teto de entrada (`SOBRA_MAXIMA_DO_TETO`), para não afrouxar o que o limite protege. */
const SOBRA_MAXIMA_DO_LIMITE = 0.1
/** Passos do pior caminho: duas voltas de principal e menor, e duas na reserva; sem o menor, duas e duas. */
const PASSOS_COM_MENOR = 6
const PASSOS_SEM_MENOR = 4

describe('o limite da execução de cada tarefa é o pior caminho legítimo (agentes, 8.0; RF1, RF4)', () => {
  it.each(tarefas.map((tarefa) => [tarefa.nome, tarefa] as const))('%s: o pior caminho ao preço-teto do perfil cabe no custo, e o custo não passa do pior mais a margem', (_nome, tarefa) => {
    const pior = custoDoPiorCaminho(tarefa, PRECO_TETO_POR_PERFIL[tarefa.perfil])
    expect(pior).toBeGreaterThan(0)
    // Um limite abaixo do pior caminho cortaria uso legítimo; um muito acima deixaria de proteger o mês da escola.
    expect(tarefa.limiteDaExecucao.custoMicros).toBeGreaterThanOrEqual(pior)
    expect(tarefa.limiteDaExecucao.custoMicros).toBeLessThanOrEqual(Math.floor(pior * (1 + SOBRA_MAXIMA_DO_LIMITE)))
  })

  it('o pior caminho do Tutor, da atividade e do Analista ao preço-teto: R$ 0,22, R$ 3,42 e R$ 40,04 (a Tech Spec, §5, "Limite", 1)', () => {
    const emReais = (nome: TarefaDeIa): number => Math.round(custoDoPiorCaminho(porNome(nome), PRECO_TETO_POR_PERFIL[porNome(nome).perfil]) / 10_000) / 100
    expect([emReais('turno_do_tutor'), emReais('gerar_atividade_objetiva'), emReais('resumo_do_analista')]).toEqual([0.22, 3.42, 40.04])
  })

  it.each(tarefas.map((tarefa) => [tarefa.nome, tarefa] as const))('%s: os passos são 6 se o catálogo lhe dá o modelo menor e 4 se não', (nome, tarefa) => {
    const semMenor = TAREFAS_SEM_MODELO_MENOR.has(nome)
    expect(tarefa.limiteDaExecucao.passos).toBe(semMenor ? PASSOS_SEM_MENOR : PASSOS_COM_MENOR)
    expect(passosDoPiorCaminho(tarefa)).toBe(tarefa.limiteDaExecucao.passos)
  })

  it('só o Tutor e a classificação não têm o modelo menor: as outras sete têm seis passos', () => {
    expect([...TAREFAS_SEM_MODELO_MENOR].sort()).toEqual(['classificar_secoes', 'turno_do_tutor'])
    expect(tarefas.filter((tarefa) => tarefa.limiteDaExecucao.passos === PASSOS_COM_MENOR)).toHaveLength(TAREFAS_DE_IA.length - 2)
  })

  it('cada preço de PRECO_DOS_MODELOS fica dentro do preço-teto: o pior caminho de toda tarefa cabe no limite a ele; um preço acima do teto não cabe', () => {
    const maiorTeto = (campo: keyof PrecoDoModelo): number => Math.max(...PERFIS.map((perfil) => PRECO_TETO_POR_PERFIL[perfil][campo]))
    for (const [chave, vigencias] of Object.entries(PRECO_DOS_MODELOS)) {
      for (const vigencia of vigencias) {
        expect(vigencia.entradaMicrosPorMilTokens, chave).toBeLessThanOrEqual(maiorTeto('entradaMicrosPorMilTokens'))
        expect(vigencia.saidaMicrosPorMilTokens, chave).toBeLessThanOrEqual(maiorTeto('saidaMicrosPorMilTokens'))
        for (const tarefa of tarefas) expect(custoDoPiorCaminho(tarefa, vigencia), `${chave} em ${tarefa.nome}`).toBeLessThanOrEqual(tarefa.limiteDaExecucao.custoMicros)
      }
    }
    // O ensaio da guarda: um preço duas vezes o teto do perfil estoura o limite da tarefa, e é esse o vermelho que a tabela real teria.
    const dobrado: PrecoDoModelo = { entradaMicrosPorMilTokens: 2 * PRECO_TETO_POR_PERFIL.padrao.entradaMicrosPorMilTokens, saidaMicrosPorMilTokens: 2 * PRECO_TETO_POR_PERFIL.padrao.saidaMicrosPorMilTokens }
    expect(custoDoPiorCaminho(porNome('gerar_atividade_objetiva'), dobrado)).toBeGreaterThan(porNome('gerar_atividade_objetiva').limiteDaExecucao.custoMicros)
  })

  it('o preço-teto é o do Joaquim: R$ 2 e R$ 8 por milhão no rápido, R$ 10 e R$ 40 nos outros três perfis', () => {
    expect(PRECO_TETO_POR_PERFIL.rapido).toEqual({ entradaMicrosPorMilTokens: 2_000, saidaMicrosPorMilTokens: 8_000 })
    for (const perfil of ['padrao', 'complexo', 'visao'] as const) expect(PRECO_TETO_POR_PERFIL[perfil]).toEqual({ entradaMicrosPorMilTokens: 10_000, saidaMicrosPorMilTokens: 40_000 })
  })

  it('o custo do pior caminho é a soma, nas voltas: com o menor, três passos sem correção e três com; sem ele, dois e dois', () => {
    const preco: PrecoDoModelo = { entradaMicrosPorMilTokens: 1_000, saidaMicrosPorMilTokens: 0 }
    const comMenor = porNome('gerar_atividade_objetiva')
    const semMenor = porNome('turno_do_tutor')
    const doPrimeiro = (tarefa: TaskDefinition<unknown, unknown>): number => custoDoPasso(tarefa, tokensDoPedido(tarefa, piorEntradaDaTarefa(tarefa)), preco)
    // Com o preço da saída zerado, só a entrada pesa, e a correção a faz crescer: o total passa de N vezes o primeiro e fica abaixo de 2N.
    expect(custoDoPiorCaminho(comMenor, preco)).toBeGreaterThan(PASSOS_COM_MENOR * doPrimeiro(comMenor))
    expect(custoDoPiorCaminho(semMenor, preco)).toBeGreaterThan(PASSOS_SEM_MENOR * doPrimeiro(semMenor))
    expect(custoDoPiorCaminho(semMenor, preco)).toBeLessThan(PASSOS_SEM_MENOR * doPrimeiro(semMenor) * 1.2)
  })
})

describe('passoCabe: os dois limites valem juntos, cada termo na sua fronteira (agentes, 8.0; RF2)', () => {
  const limite = { passos: 6, custoMicros: 1_000 }
  const zero = { passos: 0, custoMicros: 0 }
  const cabe = (parcial: { anterior?: typeof zero; daVolta?: typeof zero; custoDoPasso?: number }) => passoCabe({ limite, anterior: zero, daVolta: zero, custoDoPasso: 1, ...parcial })

  it('os passos: o sexto cabe e o sétimo não, contando os de antes e os da volta, mais o que vai sair', () => {
    expect(cabe({ anterior: { passos: 5, custoMicros: 0 } })).toBe(true)
    expect(cabe({ anterior: { passos: 6, custoMicros: 0 } })).toBe(false)
    expect(cabe({ daVolta: { passos: 5, custoMicros: 0 } })).toBe(true)
    expect(cabe({ daVolta: { passos: 6, custoMicros: 0 } })).toBe(false)
    expect(cabe({ anterior: { passos: 3, custoMicros: 0 }, daVolta: { passos: 3, custoMicros: 0 } })).toBe(false)
    expect(cabe({ anterior: { passos: 2, custoMicros: 0 }, daVolta: { passos: 3, custoMicros: 0 } })).toBe(true)
  })

  it('o custo: o que resta cabe até o último micro, somando o de antes, o da volta e o do passo', () => {
    expect(cabe({ custoDoPasso: 1_000 })).toBe(true)
    expect(cabe({ custoDoPasso: 1_001 })).toBe(false)
    expect(cabe({ anterior: { passos: 0, custoMicros: 400 }, custoDoPasso: 600 })).toBe(true)
    expect(cabe({ anterior: { passos: 0, custoMicros: 401 }, custoDoPasso: 600 })).toBe(false)
    expect(cabe({ daVolta: { passos: 0, custoMicros: 400 }, custoDoPasso: 600 })).toBe(true)
    expect(cabe({ daVolta: { passos: 0, custoMicros: 401 }, custoDoPasso: 600 })).toBe(false)
    expect(cabe({ anterior: { passos: 0, custoMicros: 300 }, daVolta: { passos: 0, custoMicros: 300 }, custoDoPasso: 401 })).toBe(false)
  })

  it('os dois valem juntos: o passo que cabe no custo e não nos passos não sai, e o contrário também', () => {
    expect(cabe({ anterior: { passos: 6, custoMicros: 0 }, custoDoPasso: 1 })).toBe(false)
    expect(cabe({ anterior: { passos: 0, custoMicros: 0 }, custoDoPasso: 2_000 })).toBe(false)
  })
})

describe('o pior caminho montado no gateway conclui sem corte, por tarefa (agentes, 8.0; RF4)', () => {
  const RESERVA_ID = 'reserva-do-pior-caminho'
  const TRUNCADA = '{"campo":['
  const CARACTERES_POR_TOKEN = 4
  const limiteDoProvedor = () => new LLMError('IA_INDISPONIVEL', undefined, 'limite')

  /** Um balde que sempre dá vaga: o que se prova é o limite, e não o limitador de tokens. */
  const limiteSempre: LimiteDeTokens = {
    async reservar(): Promise<ResultadoDaReserva> {
      return { concedida: true, reserva: { acertar: async () => undefined }, usoDoTeto: 0 }
    },
  }

  /** O modelo que gasta o pior caso em toda chamada que volta: o pedido inteiro (com a correção) e o teto de saída, que é o que a linha de consumo guarda. */
  class NoPior extends ScriptedAdapter {
    override async chamar<Entrada, Saida>(chamada: ModelCall<Entrada, Saida>): Promise<ModelResponse> {
      const resposta = await super.chamar(chamada)
      return { ...resposta, tokensDeEntrada: tokensDoPedido(chamada.tarefa, chamada.entrada, chamada.correcao), tokensDeSaida: chamada.tarefa.maximoDeTokensDeSaida }
    }
  }

  const aprovada = (tarefa: TarefaDeIa, modelo: string): ModeloAprovado => ({ tarefa, provedorId: RESERVA_ID, modelo, relatorio: 'docs/avaliacao/teste/relatorio.md', sha256: 'sha-do-teste', aprovadoPor: 'teste', aprovadoEm: '2026-11-22' })

  it.each(tarefas.map((tarefa) => [tarefa.nome, tarefa] as const))('%s: todas as chamadas do pior caminho saem, a última é a saída inválida da reserva, e nenhuma é cortada', async (nome, tarefa) => {
    const perfil = tarefa.perfil
    const teto = PRECO_TETO_POR_PERFIL[perfil]
    const doModelo = (provedor: string, modelo: string): TabelaDePrecos => ({ [chaveDoPreco(provedor, modelo)]: [{ ...teto, vigenteDesde: '2026-01-01T00:00:00Z', fonte: 'teto do teste' }] })
    const precos: TabelaDePrecos = { ...doModelo(PROVEDOR_ROTEIRIZADO, `roteirizado-${perfil}`), ...doModelo(PROVEDOR_ROTEIRIZADO, `menor-${perfil}`), ...doModelo(RESERVA_ID, `roteirizado-${perfil}`) }
    const comMenor = !TAREFAS_SEM_MODELO_MENOR.has(nome)
    // A resposta inválida no tamanho que a tarefa pode devolver: é ela que a repetição leva de volta, e é o que faz o custo do pior caminho andar de verdade.
    const invalida = TRUNCADA.padEnd(tarefa.maximoDeTokensDeSaida * CARACTERES_POR_TOKEN, 'x')
    // Com o menor: o 429 e o menor inválido, o 429 e o menor que também recusa (e a queda à reserva); sem ele, a saída inválida e, na repetição, o 429 que leva à reserva.
    const principal = new NoPior(comMenor ? [limiteDoProvedor(), invalida, limiteDoProvedor(), limiteDoProvedor()] : [invalida, limiteDoProvedor()], true, PROVEDOR_ROTEIRIZADO)
    const reserva = new NoPior([invalida, invalida], true, RESERVA_ID)
    const consumo = new InMemoryConsumo()
    const gateway = new LLMGateway({
      adaptador: principal,
      registro: consumo,
      orcamento: new InMemoryOrcamento(consumo),
      suspensao: new InMemorySuspensoes(),
      gasto: consumo,
      precos,
      soberania: { conferida: true },
      soberaniaDaReserva: { conferida: true },
      limiteDeTokens: limiteSempre,
      ...(comMenor ? { modelosMenores: { [perfil]: `menor-${perfil}` } } : {}),
      reserva: { adaptador: reserva, ambiente: 'local', aprovados: [aprovada(nome, `roteirizado-${perfil}`)] },
    })
    const ia = withEscolaContextOfRequest(gateway)
    const entrada = piorEntradaDaTarefa(tarefa)
    // A mensagem de 600 do pior caso do Assistente é texto colado, que a regra responde sem modelo (F7, 9.0). O limite segue medido pelo que o esquema aceita, que é o teto do que
    // poderia sair; nas outras tarefas, a regra não responde o pior caso.
    const { semModelo, ...semARegra } = tarefa
    expect(semModelo?.(entrada) !== undefined).toBe(nome === 'propor_ferramenta')
    const erro = await ia.generate({ tarefa: semARegra, entrada, escolaId: ESCOLA_A, alunoId: ALUNO_1, execucaoId: '1d2e3f4a-5b6c-4d7e-8f90-a1b2c3d4e5f6' }).catch((falha: unknown) => falha)
    expect(erro).toBeInstanceOf(LLMError)
    // O fim é o da saída inválida da última chamada, e não o do limite: o pior caminho legítimo cabe.
    expect((erro as LLMError).codigoDeIa).toBe('IA_SAIDA_INVALIDA')
    expect(principal.chamadas + reserva.chamadas).toBe(tarefa.limiteDaExecucao.passos)
    expect(consumo.registros).toHaveLength(tarefa.limiteDaExecucao.passos)
    const gasto = consumo.registros.reduce((soma, registro) => soma + registro.custoMicros, 0)
    expect(gasto).toBeLessThanOrEqual(tarefa.limiteDaExecucao.custoMicros)
    // E perto dele: com a correção no tamanho do teto, o gasto passa de 90% do limite (a margem de 10% sobre o pior caminho e o teto de saída que o falso gasta). Sem o custo da correção ele ficaria muito abaixo.
    expect(gasto).toBeGreaterThan(tarefa.limiteDaExecucao.custoMicros * 0.9)
  })
})

describe('InMemoryConsumo.daExecucao: o falso do gasto soma como o repository (agentes, 8.0; RF3)', () => {
  const EXECUCAO_A = '2a4c6e80-1b3d-4f50-8a72-9c0e1d2f3a44'
  const linha = (execucaoId: string, extra: Partial<{ tentativas: number; custoMicros: number }> = {}) =>
    ({
      tarefa: 'gerar_atividade_objetiva',
      funcao: 'conversa_e_ferramentas',
      perfil: 'padrao',
      origem: 'falso',
      modelo: 'falso-deterministico',
      promptVersao: '2026-10-04.1',
      tokensDeEntrada: 1,
      tokensDeSaida: 1,
      custoMicros: 0,
      duracaoMs: 1,
      envioExterno: false,
      provedorId: null,
      tentativas: 1,
      estado: 'concluida',
      entrada: null,
      saida: null,
      em: new Date(),
      execucaoId,
      ...extra,
    }) as const
  const em = <T>(escolaId: string, funcao: () => T): T => runInContext({ requisicaoId: 'teste-de-unidade', escolaId }, funcao)

  it('soma `tentativas` e `custoMicros` da execução; a linha sem chamada não é passo, e outra execução da mesma escola não entra', async () => {
    const consumo = new InMemoryConsumo()
    await em(ESCOLA_A, async () => {
      await consumo.registrar(linha(EXECUCAO_A, { tentativas: 0 }))
      await consumo.registrar(linha(EXECUCAO_A, { custoMicros: 1_300 }))
      await consumo.registrar(linha(EXECUCAO_A, { custoMicros: 4_100 }))
      await consumo.registrar(linha('outra-execucao', { custoMicros: 900 }))
    })
    expect(await em(ESCOLA_A, () => consumo.daExecucao(EXECUCAO_A))).toEqual({ passos: 2, custoMicros: 5_400 })
  })

  it('a execução da escola B, lida no contexto da A, dá zero; no contexto da B, soma', async () => {
    const consumo = new InMemoryConsumo()
    await em(ESCOLA_B, async () => {
      await consumo.registrar(linha(EXECUCAO_A, { custoMicros: 700 }))
      await consumo.registrar(linha(EXECUCAO_A, { custoMicros: 300 }))
    })
    expect(await em(ESCOLA_A, () => consumo.daExecucao(EXECUCAO_A))).toEqual({ passos: 0, custoMicros: 0 })
    expect(await em(ESCOLA_B, () => consumo.daExecucao(EXECUCAO_A))).toEqual({ passos: 2, custoMicros: 1_000 })
  })
})
