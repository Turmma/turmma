import { randomUUID } from 'node:crypto'
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import pg from 'pg'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { urlDoBancoDeTeste } from '../../../../tools/testes/integracao.setup.ts'
import { createLogger, type LoggerBase } from '../log/logger.js'
import { migrate, PASTA_MIGRACOES, type MigrationConfig } from './migrate.js'

/**
 * A migration `0079_suspensao_pela_turmma` (agentes, tarefa 1.0; Tech Spec, seções 3 e 7c; regra 80, item 9) sobre dado que já existia: um banco só para este teste, migrado até a 0078 (o que o código
 * anterior conhece), com uma suspensão da coordenação, uma execução e as auditorias de antes, e depois migrado até a 0079 pelo mesmo `migrate` do serviço de migração. Prova que ela só expande (nenhuma coluna
 * sai, nenhuma linha some, e nem `auditoria` nem `execucao_agente` são reescritas), que o check da auditoria termina validado depois de varrer as linhas de antes, que o que o código anterior grava segue aceito, e que
 * ela desiste em 5 s, sem aplicar nada, quando outra transação segura a `auditoria` (a trava `ACCESS EXCLUSIVE` do check, justificada no cabeçalho da migration).
 */

const ULTIMA_DE_ANTES = '0078_tarefa_gerar_rubrica'
const A_DOS_AGENTES = '0079_suspensao_pela_turmma'

const logger = createLogger({ servico: 'migrar-agentes-teste', nivel: 'silent' })

/** O logger que guarda o que a migração avisa, para o caso da trava ler o SQLSTATE da falha (o `migrate` só devolve `migracao.falhou`). */
const avisos: Array<Record<string, unknown>> = []
const loggerQueGuarda = { ...logger, info: () => undefined, warn: (aviso: Record<string, unknown>) => void avisos.push(aviso) } as unknown as LoggerBase

describe('a migration da suspensão pela Turmma sobre dado de antes', () => {
  const nomeDoBanco = `agentes_migracao_${String(Date.now())}`
  const urlDoTeste = new URL(urlDoBancoDeTeste())
  const urlDoScratch = new URL(urlDoTeste)
  urlDoScratch.pathname = `/${nomeDoBanco}`
  const administrador = new pg.Client({ connectionString: urlDoTeste.toString() })
  const scratch = new pg.Client({ connectionString: urlDoScratch.toString() })
  const segurador = new pg.Client({ connectionString: urlDoScratch.toString() })
  const pastas: string[] = []
  let escolaId = ''
  let coordenadorId = ''
  let antes: Awaited<ReturnType<typeof retrato>>
  let arquivoDaAuditoriaAntes = ''
  let arquivoDaExecucaoAntes = ''
  let falhaComTrava: unknown
  let existiaComTrava = true
  let falha: unknown

  const configuracao = (pasta: string, extras: Partial<MigrationConfig> = {}): MigrationConfig => ({ url: urlDoScratch.toString(), timeoutConexaoMs: 5_000, timeoutConsultaMs: 120_000, pasta, ...extras })

  /** A pasta de migrations só até `tag` (inclusive): copia a do repositório e tira do diário, e da pasta, o que vem depois. */
  function pastaAte(tag: string): string {
    const pasta = mkdtempSync(join(tmpdir(), 'educa-migrar-agentes-'))
    pastas.push(pasta)
    cpSync(PASTA_MIGRACOES, pasta, { recursive: true })
    const diario = JSON.parse(readFileSync(join(pasta, 'meta', '_journal.json'), 'utf8')) as { entries: Array<{ tag: string }> }
    const indice = diario.entries.findIndex((entrada) => entrada.tag === tag)
    expect(indice, `${tag} está no diário`).toBeGreaterThan(0)
    writeFileSync(join(pasta, 'meta', '_journal.json'), JSON.stringify({ ...diario, entries: diario.entries.slice(0, indice + 1) }))
    for (const entrada of diario.entries.slice(indice + 1)) rmSync(join(pasta, `${entrada.tag}.sql`))
    return pasta
  }

  const inserir = async (consulta: string, parametros: unknown[] = []): Promise<string> => (await scratch.query<{ id: string }>(consulta, parametros)).rows[0]?.id ?? ''

  /** As colunas de toda tabela do banco, `tabela.coluna`, e quantas linhas cada tabela tem. */
  async function retrato(): Promise<{ colunas: string[]; linhas: Record<string, number> }> {
    const { rows } = await scratch.query<{ table_name: string; column_name: string }>("select table_name, column_name from information_schema.columns where table_schema = 'public' order by table_name, ordinal_position")
    const linhas: Record<string, number> = {}
    for (const tabela of new Set(rows.map((linha) => linha.table_name))) linhas[tabela] = Number((await scratch.query<{ total: string }>(`select count(*) as total from "${tabela}"`)).rows[0]?.total)
    return { colunas: rows.map((linha) => `${linha.table_name}.${linha.column_name}`), linhas }
  }

  /** O arquivo da tabela no disco: muda quando um comando a reescreve inteira. */
  const arquivoDaTabela = async (tabela: string): Promise<string> => (await scratch.query<{ arquivo: string }>('select pg_relation_filenode($1::regclass)::text as arquivo', [tabela])).rows[0]?.arquivo ?? ''

  const auditar = (escola: string | null, autorUsuario: string | null, autorOperador: string | null, acao: string, entidade: string) =>
    scratch.query('insert into auditoria (escola_id, autor_usuario_id, autor_operador, acao, entidade, entidade_id, requisicao_id) values ($1, $2, $3, $4, $5, $6, $7)', [escola, autorUsuario, autorOperador, acao, entidade, randomUUID(), randomUUID()])

  beforeAll(async () => {
    await administrador.connect()
    await administrador.query(`create database ${nomeDoBanco}`)
    await migrate(configuracao(pastaAte(ULTIMA_DE_ANTES)), logger)
    await scratch.connect()
    await segurador.connect()
    const rede = await inserir("insert into rede (nome, tipo) values ('Rede da migração dos agentes', 'independente') returning id")
    escolaId = await inserir("insert into escola (rede_id, nome, slug) values ($1, 'Escola dos agentes', $2) returning id", [rede, `agentes-${randomUUID()}`])
    const anoLetivoId = await inserir("insert into ano_letivo (escola_id, ano, inicio, fim, situacao) values ($1, 2026, '2026-02-01', '2026-12-15', 'em_curso') returning id", [escolaId])
    const conta = await inserir("insert into conta (email) values ($1) returning id", [`agentes-${randomUUID()}@educa.invalid`])
    coordenadorId = await inserir("insert into usuario (escola_id, conta_id, papel, nome) values ($1, $2, 'coordenador', 'Coordenação') returning id", [escolaId, conta])
    // O dado de antes: a suspensão da coordenação, uma execução e as auditorias da escola e da operação (sem escola) que a 0052 e a 0058 já aceitam.
    await scratch.query("insert into suspensao_de_funcao (escola_id, funcao, motivo, suspensa_por) values ($1, 'adaptacao', 'incidente', $2)", [escolaId, coordenadorId])
    await scratch.query(
      "insert into execucao_agente (escola_id, ano_letivo_id, funcao, tarefa, solicitada_por, chave_envio, entrada) values ($1, $2, 'conversa_e_ferramentas', 'gerar_atividade_objetiva', null, gen_random_uuid(), $3::jsonb)",
      [escolaId, anoLetivoId, JSON.stringify({ tarefa: 'gerar_atividade_objetiva' })],
    )
    await auditar(escolaId, coordenadorId, null, 'funcao.suspensa', 'suspensao_de_funcao')
    await auditar(null, null, 'operador-teste', 'rede.criada', 'rede')
    antes = await retrato()
    arquivoDaAuditoriaAntes = await arquivoDaTabela('auditoria')
    arquivoDaExecucaoAntes = await arquivoDaTabela('execucao_agente')
    // Outra transação segura a `auditoria`: a migration tem de desistir por `lock_timeout` sem aplicar nada, e por conta própria (`SET LOCAL`, 5 s): o do cliente é de 60 s e o da consulta, de 20 s,
    // então sem ele a falha seria `statement_timeout`, em outro SQLSTATE. Uma tentativa só. Depois a trava sai e ela roda.
    await segurador.query('begin')
    await segurador.query('lock table auditoria in access share mode')
    falhaComTrava = await migrate(configuracao(pastaAte(A_DOS_AGENTES), { lockTimeoutMs: 60_000, timeoutConsultaMs: 20_000, tentativas: 1 }), loggerQueGuarda).then(
      () => undefined,
      (erro: unknown) => erro,
    )
    existiaComTrava = (await scratch.query<{ existe: boolean }>("select to_regclass('suspensao_pela_turmma') is not null as existe")).rows[0]?.existe ?? true
    await segurador.query('rollback')
    // A falha fica guardada para o caso seguinte: a migration que não roda sobre dado é um caso vermelho, não um erro de preparo.
    falha = await migrate(configuracao(pastaAte(A_DOS_AGENTES)), logger).then(
      () => undefined,
      (erro: unknown) => erro,
    )
  }, 240_000)

  afterAll(async () => {
    await segurador.end()
    await scratch.end()
    await administrador.query(`drop database if exists ${nomeDoBanco} with (force)`)
    await administrador.end()
    for (const pasta of pastas) rmSync(pasta, { recursive: true, force: true })
  })

  it('com a `auditoria` travada por outra transação, a migration desiste por `lock_timeout` (SQLSTATE 55P03, o `SET LOCAL` dela) e não aplica nada', () => {
    expect(falhaComTrava).toMatchObject({ message: 'migracao.falhou' })
    expect(avisos).toEqual([expect.objectContaining({ evento: 'migracao.tentativa_falhou', erro: expect.objectContaining({ sqlstate: '55P03' }) as unknown })])
    expect(existiaComTrava).toBe(false)
  })

  it('a migration roda sobre o dado de antes, depois que a trava sai', () => {
    expect(falha).toBeUndefined()
  })

  it('só expande: nenhuma coluna sai, nenhuma linha some, e nem a `auditoria` nem a `execucao_agente` são reescritas', async () => {
    const depois = await retrato()
    expect(antes.colunas.filter((coluna) => !depois.colunas.includes(coluna))).toEqual([])
    expect(depois.colunas.filter((coluna) => !antes.colunas.includes(coluna))).toEqual([
      'suspensao_pela_turmma.id',
      'suspensao_pela_turmma.escola_id',
      'suspensao_pela_turmma.funcao',
      'suspensao_pela_turmma.motivo',
      'suspensao_pela_turmma.suspensa_por',
      'suspensao_pela_turmma.suspensa_em',
      'suspensao_pela_turmma.retomada_por',
      'suspensao_pela_turmma.retomada_em',
    ])
    expect(Object.entries(antes.linhas).filter(([tabela, total]) => depois.linhas[tabela] !== total)).toEqual([])
    expect(depois.linhas['suspensao_pela_turmma']).toBe(0)
    expect(await arquivoDaTabela('auditoria')).toBe(arquivoDaAuditoriaAntes)
    expect(await arquivoDaTabela('execucao_agente')).toBe(arquivoDaExecucaoAntes)
  })

  it('o check da auditoria termina validado, e as linhas de antes (da escola e da operação) estavam dentro dele', async () => {
    const { rows } = await scratch.query<{ convalidated: boolean }>("select convalidated from pg_constraint where conname = 'auditoria_escola_ou_operacao_global'")
    expect(rows).toEqual([{ convalidated: true }])
    const { rows: auditorias } = await scratch.query<{ entidade: string }>('select entidade from auditoria order by entidade')
    expect(auditorias.map((linha) => linha.entidade)).toEqual(['rede', 'suspensao_de_funcao'])
  })

  it('o que o código de antes grava segue aceito: a suspensão da coordenação da outra função, e as auditorias da escola e da operação', async () => {
    await expect(scratch.query("insert into suspensao_de_funcao (escola_id, funcao, motivo, suspensa_por) values ($1, 'correcao_de_objetiva', 'erro_recorrente', $2)", [escolaId, coordenadorId])).resolves.toMatchObject({ rowCount: 1 })
    await expect(auditar(escolaId, coordenadorId, null, 'funcao.suspensa', 'suspensao_de_funcao')).resolves.toMatchObject({ rowCount: 1 })
    await expect(auditar(null, null, 'operador-teste', 'suboperador.cadastrado', 'suboperador')).resolves.toMatchObject({ rowCount: 1 })
    // E o que só a 0079 aceita: a entidade nova, sem escola, com operador; e a coordenação, sem escola, continua recusada.
    await expect(auditar(null, null, 'operador-teste', 'funcao.suspensa_pela_turmma', 'suspensao_pela_turmma')).resolves.toMatchObject({ rowCount: 1 })
    await expect(auditar(null, null, 'operador-teste', 'funcao.suspensa', 'suspensao_de_funcao')).rejects.toMatchObject({ code: '23514', constraint: 'auditoria_escola_ou_operacao_global' })
  })
})
