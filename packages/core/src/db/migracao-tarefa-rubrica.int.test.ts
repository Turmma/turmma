import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { getTableConfig, PgDialect } from 'drizzle-orm/pg-core'
import pg from 'pg'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { urlDoBancoDeTeste } from '../../../../tools/testes/integracao.setup.ts'
import { createLogger } from '../log/logger.js'
import { migrate, PASTA_MIGRACOES } from './migrate.js'
import { consumoIa } from './schema/consumo-ia.js'
import { execucaoAgente } from './schema/execucao-agente.js'

/**
 * A `0078_tarefa_gerar_rubrica` (assistente-e-papel-na-discursiva, 3.0; Tech Spec, seção 3): as duas listas de `execucao_agente` passam a aceitar a tarefa da rubrica do cartão, e `consumo_ia` recusa guardar a entrada e a saída dela. O banco é
 * só deste arquivo, construído pelas migrations da pasta **agora**: o que se muda na 0078 alcança os casos.
 */
describe('a migration da tarefa da rubrica do cartão', () => {
  const nomeDoBanco = `rubrica_migracao_${String(Date.now())}`
  const urlDoTeste = new URL(urlDoBancoDeTeste())
  const urlDoScratch = new URL(urlDoTeste)
  urlDoScratch.pathname = `/${nomeDoBanco}`
  const administrador = new pg.Client({ connectionString: urlDoTeste.toString() })
  const scratch = new pg.Client({ connectionString: urlDoScratch.toString() })
  let escolaId = ''
  let anoLetivoId = ''

  const inserir = async (consulta: string, parametros: unknown[] = []): Promise<string> => (await scratch.query<{ id: string }>(consulta, parametros)).rows[0]?.id ?? ''
  /** A restrição que recusou o insert, ou `aceitou`. */
  const recusa = (promessa: Promise<unknown>): Promise<string> =>
    promessa.then(
      () => 'aceitou',
      (erro: unknown) => (erro as { constraint?: string }).constraint ?? (erro as Error).message,
    )
  const gravarExecucao = (tarefa: string, funcao: string) =>
    scratch.query('insert into execucao_agente (escola_id, ano_letivo_id, funcao, tarefa, solicitada_por, chave_envio, entrada) values ($1, $2, $3, $4, null, gen_random_uuid(), $5::jsonb)', [escolaId, anoLetivoId, funcao, tarefa, JSON.stringify({ tarefa })])
  const gravarConsumo = (tarefa: string, entrada: object | null, saida: object | null) =>
    scratch.query(
      `insert into consumo_ia (escola_id, tarefa, funcao, perfil, origem, modelo, prompt_versao, tokens_de_entrada, tokens_de_saida, duracao_ms, envio_externo, tentativas, estado, entrada, saida)
       values ($1, $2, 'conversa_e_ferramentas', 'padrao', 'openai_compat', 'modelo-de-teste', '2026-12-13.1', 120, 80, 35, false, 1, 'concluida', $3::jsonb, $4::jsonb)`,
      [escolaId, tarefa, entrada === null ? null : JSON.stringify(entrada), saida === null ? null : JSON.stringify(saida)],
    )

  beforeAll(async () => {
    await administrador.connect()
    await administrador.query(`create database ${nomeDoBanco}`)
    await migrate({ url: urlDoScratch.toString(), timeoutConexaoMs: 5_000, timeoutConsultaMs: 120_000 }, createLogger({ servico: 'migrar-rubrica-teste', nivel: 'silent' }))
    await scratch.connect()
    const rede = await inserir("insert into rede (nome, tipo) values ('Rede da migração da rubrica', 'independente') returning id")
    escolaId = await inserir("insert into escola (rede_id, nome, slug) values ($1, 'Escola da rubrica', 'rubrica-a') returning id", [rede])
    anoLetivoId = await inserir("insert into ano_letivo (escola_id, ano, inicio, fim, situacao) values ($1, 2026, '2026-02-01', '2026-12-15', 'em_curso') returning id", [escolaId])
  }, 180_000)

  afterAll(async () => {
    await scratch.end()
    await administrador.query(`drop database if exists ${nomeDoBanco} with (force)`)
    await administrador.end()
  })

  it('os três checks da 0078 estão no schema do Drizzle com a mesma expressão, e entram `NOT VALID`', () => {
    const migration = readFileSync(join(PASTA_MIGRACOES, '0078_tarefa_gerar_rubrica.sql'), 'utf8')
    const dialeto = new PgDialect({ casing: 'snake_case' })
    const criados = [...migration.matchAll(/CONSTRAINT "([a-z0-9_]+)" CHECK \(/g)].map((achado) => achado[1] as string).sort()
    expect(criados).toEqual(['consumo_ia_rubrica_sem_conversa', 'execucao_agente_tarefa_da_funcao', 'execucao_agente_tarefa_valida'])
    const noSchema = [execucaoAgente, consumoIa].flatMap((tabela) => getTableConfig(tabela).checks).filter((check) => criados.includes(check.name))
    expect(noSchema.map((check) => check.name).sort()).toEqual(criados)
    for (const check of noSchema) expect(migration, check.name).toContain(`CONSTRAINT "${check.name}" CHECK (${dialeto.sqlToQuery(check.value).sql}) NOT VALID;`)
  })

  it('a execução `gerar_rubrica` entra na conversa e nas ferramentas; outra função e tarefa fora da lista não entram', async () => {
    expect(await recusa(gravarExecucao('gerar_rubrica', 'conversa_e_ferramentas'))).toBe('aceitou')
    expect(await recusa(gravarExecucao('gerar_rubrica', 'adaptacao'))).toBe('execucao_agente_tarefa_da_funcao')
    // A tarefa inventada viola a lista e o par, e o Postgres acusa um dos dois.
    expect(await recusa(gravarExecucao('tarefa_inventada', 'conversa_e_ferramentas'))).toMatch(/^execucao_agente_tarefa_(valida|da_funcao)$/u)
  })

  it('na rubrica do cartão `consumo_ia` recusa a entrada e a saída, e a linha sem elas entra; outra tarefa as guarda', async () => {
    expect(await recusa(gravarConsumo('gerar_rubrica', { enunciado: 'texto do professor' }, null))).toBe('consumo_ia_rubrica_sem_conversa')
    expect(await recusa(gravarConsumo('gerar_rubrica', null, { criterios: [] }))).toBe('consumo_ia_rubrica_sem_conversa')
    expect(await recusa(gravarConsumo('gerar_rubrica', null, null))).toBe('aceitou')
    expect(await recusa(gravarConsumo('gerar_atividade_objetiva', { tema: 'estequiometria' }, { tipo: 'atividade_objetiva' }))).toBe('aceitou')
  })
})
