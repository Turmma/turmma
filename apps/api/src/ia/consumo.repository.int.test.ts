import { runInContext, turnoDoTutor, gerarAtividadeObjetiva, type ConsumoDeIa, type GenerationRequest, type LLMProvider } from '@educa/core'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { MedidorDeTeste } from '../../../../tools/testes/metricas.ts'
import { entradaDeAtividade, entradaDoTutor } from '../../../../packages/core/src/ia/__fixtures__/inputs.js'
import { montarEscolaComTurma, type EscolaComTurma } from '../../test/escola-turma.fixture.js'
import { FilaDeIa } from '../../test/fila-de-ia.fixture.js'
import { SessaoFixtures, type TestSessao } from '../../test/sessao.fixture.js'
import { ConsumoRepository } from './consumo.repository.js'
import { RegistroDeComandos } from './registro-de-comandos.js'

/**
 * O gasto que a execução já fez, lido do banco (agentes, 8.0; `techspec.md` §5 "Limite", item 2; `cenarios.md` §1, RF3): a soma de `tentativas` e de `custo_micros` das linhas
 * de `consumo_ia` da execução, na escola do contexto (regra 10, item 3), e os três lugares que montam o gateway com essa porta, provados pelo efeito: o gasto gravado no banco
 * corta o passo. Um falso de gasto zero deixaria a chamada sair em cada um deles.
 *
 * Cada caso de isolamento tem, na escola B, a linha que a consulta da escola A alcançaria se a cláusula de escola saísse do repository (regra 10, item 5).
 */
const bancada = new SessaoFixtures()
const medidor = new MedidorDeTeste()
const sql = (texto: string, valores: unknown[] = []) => bancada.pool.query(texto, valores)

interface Escola extends EscolaComTurma {
  readonly escolaId: string
  readonly aluno: TestSessao
}

const noContextoDe = <T>(escola: Escola, funcao: () => T): T => runInContext({ requisicaoId: randomUUID(), escolaId: escola.escolaId }, funcao)

/** Uma execução gravada à mão: a FK composta `(escola_id, execucao_id)` de `consumo_ia` exige a linha dela na escola. */
async function execucaoDe(escola: Escola, tarefa: 'gerar_atividade_objetiva' | 'turno_do_tutor' = 'gerar_atividade_objetiva'): Promise<string> {
  const funcao = tarefa === 'turno_do_tutor' ? 'tutor_com_o_aluno' : 'conversa_e_ferramentas'
  const { rows } = await sql('insert into execucao_agente (escola_id, ano_letivo_id, funcao, tarefa, solicitada_por, chave_envio, entrada) values ($1, $2, $3, $4, null, $5, $6) returning id', [
    escola.escolaId,
    escola.anoLetivoId,
    funcao,
    tarefa,
    randomUUID(),
    JSON.stringify({ tarefa }),
  ])
  return (rows as { id: string }[])[0]?.id ?? ''
}

const linhaDe = (execucaoId: string, extra: Record<string, unknown> = {}): ConsumoDeIa => ({
  tarefa: 'gerar_atividade_objetiva',
  funcao: 'conversa_e_ferramentas',
  perfil: 'padrao',
  origem: 'falso',
  modelo: 'falso-deterministico',
  promptVersao: '2026-10-04.1',
  tokensDeEntrada: 120,
  tokensDeSaida: 80,
  custoMicros: 0,
  duracaoMs: 15,
  envioExterno: false as const,
  provedorId: null,
  tentativas: 1,
  estado: 'concluida',
  entrada: { tema: 'estequiometria' },
  saida: { tipo: 'atividade_objetiva' },
  em: new Date(),
  execucaoId,
  ...extra,
}) as ConsumoDeIa

/** As linhas que fazem `passos` passos de um custo qualquer, gravadas na escola do contexto. */
async function gravarPassos(escola: Escola, execucaoId: string, passos: number, extra: Record<string, unknown> = {}): Promise<void> {
  const repositorio = new ConsumoRepository(bancada.banco)
  for (let passo = 0; passo < passos; passo += 1) await noContextoDe(escola, () => repositorio.registrar(linhaDe(execucaoId, extra)))
}

describe('ConsumoRepository.daExecucao: o gasto da execução, na escola de quem pede', () => {
  let fila: FilaDeIa
  let a: Escola
  let b: Escola

  async function montarEscola(): Promise<Escola> {
    const escola = await montarEscolaComTurma(fila.api, bancada)
    const { escolaId } = escola.coordenacao
    const aluno = await bancada.sessao(escolaId, 'aluno')
    await sql(`insert into vinculo (escola_id, ano_letivo_id, usuario_id, turma_id, papel, estado, criado_por, decidido_em) values ($1, $2, $3, $4, 'aluno', 'confirmado', $5, now())`, [escolaId, escola.anoLetivoId, aluno.usuarioId, escola.turma, escola.coordenacao.usuarioId])
    return { ...escola, escolaId, aluno }
  }

  beforeAll(async () => {
    fila = await FilaDeIa.subir(medidor.medidor, {}, undefined, { registro: new RegistroDeComandos(), semConsumir: true })
    a = await montarEscola()
    b = await montarEscola()
  })

  afterAll(async () => {
    await fila.fechar()
    for (const tabela of ['consumo_ia', 'mensagem_tutor', 'execucao_agente', 'configuracao_operacional_escola']) await sql(`delete from ${tabela} where escola_id = any($1::uuid[])`, [[a.escolaId, b.escolaId]])
    await bancada.fechar()
  })

  const leitura = (escola: Escola, execucaoId: string) => noContextoDe(escola, () => new ConsumoRepository(bancada.banco).daExecucao(execucaoId))

  it('soma os passos e o custo das linhas da execução, e a linha sem chamada (`tentativas` 0) não é passo: uma sem chamada e duas de custos 1.300 e 4.100 dão { 2, 5.400 }', async () => {
    const execucaoId = await execucaoDe(a)
    // A regra fixa e o corte do limite gravam sem chamada: nenhum passo, e custo zero.
    await gravarPassos(a, execucaoId, 1, { tentativas: 0, custoMicros: 0, origem: 'regra_fixa' })
    await gravarPassos(a, execucaoId, 1, { custoMicros: 1_300 })
    await gravarPassos(a, execucaoId, 1, { custoMicros: 4_100 })
    expect(await leitura(a, execucaoId)).toEqual({ passos: 2, custoMicros: 5_400 })
  })

  it('a execução sem linha não gastou nada, e as linhas de outra execução da mesma escola não entram na soma', async () => {
    const vazia = await execucaoDe(a)
    const outra = await execucaoDe(a)
    await gravarPassos(a, outra, 3, { custoMicros: 900 })
    expect(await leitura(a, vazia)).toEqual({ passos: 0, custoMicros: 0 })
    expect(await leitura(a, outra)).toEqual({ passos: 3, custoMicros: 2_700 })
  })

  it('a execução da escola B, lida no contexto da A, dá zero; no contexto da B, soma (regra 10, item 5)', async () => {
    const daB = await execucaoDe(b)
    await gravarPassos(b, daB, 2, { custoMicros: 1_000 })
    expect(await leitura(a, daB)).toEqual({ passos: 0, custoMicros: 0 })
    expect(await leitura(b, daB)).toEqual({ passos: 2, custoMicros: 2_000 })
  })

  it('sem escola no contexto, a leitura lança antes de consultar', async () => {
    const execucaoId = await execucaoDe(a)
    await expect(new ConsumoRepository(bancada.banco).daExecucao(execucaoId)).rejects.toThrow('consulta com escopo sem escola no contexto')
  })

  describe('o gateway que a bancada `FilaDeIa` monta lê o gasto do banco', () => {
    const pedidoDaAtividade = (escola: Escola, execucaoId: string): GenerationRequest<unknown, unknown> =>
      ({ tarefa: gerarAtividadeObjetiva, entrada: entradaDeAtividade(), escolaId: escola.escolaId, execucaoId, fila: 'ferramenta' }) as GenerationRequest<unknown, unknown>
    const gerarNoContexto = (provedor: LLMProvider, escola: Escola, pedido: GenerationRequest<unknown, unknown>) => noContextoDe(escola, () => provedor.generate(pedido))

    it('seis passos gravados cortam a atividade (limite 6): `LIMITE_DA_EXECUCAO`, sem linha nova; com cinco, o sexto sai', async () => {
      const cinco = await execucaoDe(a)
      await gravarPassos(a, cinco, 5)
      await expect(gerarNoContexto(fila.falso(), a, pedidoDaAtividade(a, cinco))).resolves.toBeDefined()
      const seis = await execucaoDe(a)
      await gravarPassos(a, seis, 6)
      await expect(gerarNoContexto(fila.falso(), a, pedidoDaAtividade(a, seis))).rejects.toMatchObject({ codigoDeIa: 'LIMITE_DA_EXECUCAO' })
      const { rows } = await sql('select count(*)::int as total from consumo_ia where execucao_id = $1 and tentativas > 0', [seis])
      expect(rows).toEqual([{ total: 6 }])
    })

    it('o custo gravado corta: uma linha de custo acima do limite da tarefa (um micro) não deixa nem a primeira chamada sair, ainda que o passo do adaptador falso custe zero', async () => {
      const gasta = await execucaoDe(a)
      await gravarPassos(a, gasta, 1, { custoMicros: gerarAtividadeObjetiva.limiteDaExecucao.custoMicros + 1 })
      await expect(gerarNoContexto(fila.falso(), a, pedidoDaAtividade(a, gasta))).rejects.toMatchObject({ codigoDeIa: 'LIMITE_DA_EXECUCAO' })
    })

    it('o Tutor (limite 4 passos) é cortado pelo gasto gravado', async () => {
      const execucaoId = await execucaoDe(a, 'turno_do_tutor')
      await gravarPassos(a, execucaoId, 4, { tarefa: 'turno_do_tutor', funcao: 'tutor_com_o_aluno', entrada: null, saida: null })
      const pedido = { tarefa: turnoDoTutor, entrada: entradaDoTutor('não entendi'), escolaId: a.escolaId, alunoId: a.aluno.usuarioId, execucaoId, fila: 'interativa' } as GenerationRequest<unknown, unknown>
      await expect(gerarNoContexto(fila.falso(), a, pedido)).rejects.toMatchObject({ codigoDeIa: 'LIMITE_DA_EXECUCAO' })
    })
  })

  describe('o provedor que o módulo do `main-worker` monta lê o gasto do banco (a fiação do módulo da IA do worker)', () => {
    it('seis passos gravados cortam a atividade no provedor do worker; a execução sem gasto sai', async () => {
      const worker = await FilaDeIa.subirOMainWorker()
      try {
        const gasta = await execucaoDe(a)
        await gravarPassos(a, gasta, 6)
        const pedido = (execucaoId: string) => ({ tarefa: gerarAtividadeObjetiva, entrada: entradaDeAtividade(), escolaId: a.escolaId, execucaoId, fila: 'ferramenta' }) as GenerationRequest<unknown, unknown>
        await expect(noContextoDe(a, () => worker.provedor.generate(pedido(gasta)))).rejects.toMatchObject({ codigoDeIa: 'LIMITE_DA_EXECUCAO' })
        const semGasto = await execucaoDe(a)
        await expect(noContextoDe(a, () => worker.provedor.generate(pedido(semGasto)))).resolves.toBeDefined()
      } finally {
        await worker.fechar()
      }
    })
  })
})
