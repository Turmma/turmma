import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import pg from 'pg'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { urlDoBancoDeTeste } from '../../../../tools/testes/integracao.setup.ts'
import { createLogger } from '../log/logger.js'
import { migrate, PASTA_MIGRACOES, type MigrationConfig } from './migrate.js'

/**
 * A migration `0080_conversas_do_professor` (chat-e-ferramentas-professor, F7, tarefa 1.0; Tech Spec, seções 3 e 7c) sobre dado que já existia: um banco só para este teste, migrado até a 0079, com threads com mensagens, sem
 * mensagem e de outra escola, e depois migrado até a 0080 pelo mesmo `migrate` do serviço de migração. Prova que ela só expande, que a thread antiga ganha o título padrão e a `atualizada_em` da última mensagem dela, que o
 * `insert` do código anterior passa, o check do título, os índices e que, na 0080, o índice único continua.
 *
 * Depois leva o mesmo banco à 0082 (tarefa 2.0): sai o índice único, o check do conteúdo passa a aceitar o `artefato_gerado` do agente e fica validado.
 */

const ANTERIOR = '0079_suspensao_pela_turmma'
const DA_TAREFA = '0080_conversas_do_professor'
const VARIAS_CONVERSAS = '0082_valida_conteudo_da_mensagem'
const TITULO_PADRAO = 'Conversa com o Assistente'

const logger = createLogger({ servico: 'migrar-conversas-teste', nivel: 'silent' })

describe('a migration das conversas sobre a thread única do professor', () => {
  const nomeDoBanco = `conversas_migracao_${Date.now()}`
  const urlDoTeste = new URL(urlDoBancoDeTeste())
  const urlDoScratch = new URL(urlDoTeste)
  urlDoScratch.pathname = `/${nomeDoBanco}`
  const administrador = new pg.Client({ connectionString: urlDoTeste.toString() })
  const scratch = new pg.Client({ connectionString: urlDoScratch.toString() })
  const pastas: string[] = []

  const configuracao = (pasta: string): MigrationConfig => ({ url: urlDoScratch.toString(), timeoutConexaoMs: 5_000, timeoutConsultaMs: 120_000, pasta })

  /** A pasta de migrations só até `tag` (inclusive): copia a do repositório e tira do diário, e da pasta, o que vem depois. */
  function pastaAte(tag: string): string {
    const pasta = mkdtempSync(join(tmpdir(), 'educa-migrar-conversas-'))
    pastas.push(pasta)
    cpSync(PASTA_MIGRACOES, pasta, { recursive: true })
    const diario = JSON.parse(readFileSync(join(pasta, 'meta', '_journal.json'), 'utf8')) as { entries: Array<{ tag: string }> }
    const indice = diario.entries.findIndex((entrada) => entrada.tag === tag)
    expect(indice, `${tag} está no diário`).toBeGreaterThan(0)
    const depoisDela = diario.entries.slice(indice + 1)
    writeFileSync(join(pasta, 'meta', '_journal.json'), JSON.stringify({ ...diario, entries: diario.entries.slice(0, indice + 1) }))
    for (const entrada of depoisDela) rmSync(join(pasta, `${entrada.tag}.sql`))
    expect(readdirSync(pasta).filter((arquivo) => arquivo.endsWith('.sql')).at(-1)).toBe(`${tag}.sql`)
    return pasta
  }

  async function id(instrucao: string, valores: unknown[]): Promise<string> {
    const { rows } = await scratch.query<{ id: string }>(instrucao, valores)
    const linha = rows[0]
    if (linha === undefined) throw new Error('insert sem linha')
    return linha.id
  }

  /** As colunas de toda tabela do banco, `tabela.coluna`, e o conteúdo das duas tabelas da conversa. */
  async function retrato(): Promise<{ colunas: string[]; threads: unknown[]; mensagens: unknown[] }> {
    const colunas = await scratch.query<{ table_name: string; column_name: string }>("select table_name, column_name from information_schema.columns where table_schema = 'public' order by table_name, ordinal_position")
    const threads = await scratch.query('select id, escola_id, ano_letivo_id, usuario_id, agente, criada_em from thread_agente order by id')
    const mensagens = await scratch.query('select * from mensagem_agente order by id')
    return { colunas: colunas.rows.map((linha) => `${linha.table_name}.${linha.column_name}`), threads: threads.rows, mensagens: mensagens.rows }
  }

  interface Pessoa {
    readonly escolaId: string
    readonly anoLetivoId: string
    readonly usuarioId: string
    readonly turmaId: string
    readonly disciplinaId: string
  }

  async function professor(escolaId: string, anoLetivoId: string, turmaId: string, disciplinaId: string): Promise<Pessoa> {
    const contaId = await id('insert into conta (email) values ($1) returning id', [`conversa-${String(contador++)}@teste.invalid`])
    const usuarioId = await id("insert into usuario (escola_id, papel, nome, conta_id) values ($1, 'professor', 'Professora Sintética', $2) returning id", [escolaId, contaId])
    return { escolaId, anoLetivoId, usuarioId, turmaId, disciplinaId }
  }

  async function escola(slug: string): Promise<{ escolaId: string; anoLetivoId: string; turmaId: string; disciplinaId: string }> {
    const rede = await id("insert into rede (nome, tipo) values ('Rede das conversas', 'independente') returning id", [])
    const escolaId = await id('insert into escola (rede_id, nome, slug) values ($1, $2, $3) returning id', [rede, `Escola ${slug}`, slug])
    const anoLetivoId = await id("insert into ano_letivo (escola_id, ano, inicio, fim, situacao) values ($1, 2026, '2026-02-01', '2026-12-15', 'em_curso') returning id", [escolaId])
    const serieId = await id("insert into serie (escola_id, etapa, ano) values ($1, 'em', 2) returning id", [escolaId])
    const turmaId = await id("insert into turma (escola_id, ano_letivo_id, serie_id, nome) values ($1, $2, $3, '2ºB') returning id", [escolaId, anoLetivoId, serieId])
    const disciplinaId = await id("insert into disciplina (escola_id, nome) values ($1, 'Química') returning id", [escolaId])
    return { escolaId, anoLetivoId, turmaId, disciplinaId }
  }

  const thread = (pessoa: Pessoa, criadaEm: string): Promise<string> =>
    id("insert into thread_agente (escola_id, ano_letivo_id, usuario_id, agente, criada_em) values ($1, $2, $3, 'assistente_de_ensino', $4) returning id", [pessoa.escolaId, pessoa.anoLetivoId, pessoa.usuarioId, criadaEm])

  async function mensagem(pessoa: Pessoa, threadId: string, criadaEm: string): Promise<void> {
    const execucaoId = await id(
      `insert into execucao_agente (escola_id, ano_letivo_id, funcao, tarefa, solicitada_por, chave_envio, entrada) values ($1, $2, 'conversa_e_ferramentas', 'propor_ferramenta', $3, gen_random_uuid(), '{"tarefa":"propor_ferramenta"}') returning id`,
      [pessoa.escolaId, pessoa.anoLetivoId, pessoa.usuarioId],
    )
    await scratch.query(
      `insert into mensagem_agente (escola_id, ano_letivo_id, thread_id, execucao_id, autor, conteudo, turma_id, disciplina_id, criada_em) values ($1, $2, $3, $4, 'usuario', '{"tipo":"texto","texto":"pergunta sintética"}', $5, $6, $7)`,
      [pessoa.escolaId, pessoa.anoLetivoId, threadId, execucaoId, pessoa.turmaId, pessoa.disciplinaId, criadaEm],
    )
  }

  let contador = 0
  let comMensagens: string
  let outraComMensagem: string
  let vazia: string
  let daEscolaB: string
  let donaDaVazia: Pessoa
  let pessoaSemThread: Pessoa
  let antes: Awaited<ReturnType<typeof retrato>>
  let depois: Awaited<ReturnType<typeof retrato>>

  const lerThread = async (threadId: string): Promise<{ titulo: string; atualizada_em: Date; criada_em: Date; apagada_em: Date | null }> => {
    const { rows } = await scratch.query<{ titulo: string; atualizada_em: Date; criada_em: Date; apagada_em: Date | null }>('select titulo, atualizada_em, criada_em, apagada_em from thread_agente where id = $1', [threadId])
    const linha = rows[0]
    if (linha === undefined) throw new Error('thread não encontrada')
    return linha
  }

  beforeAll(async () => {
    await administrador.connect()
    await administrador.query(`create database ${nomeDoBanco}`)
    await migrate(configuracao(pastaAte(ANTERIOR)), logger)
    await scratch.connect()

    const a = await escola('conversas-a')
    const b = await escola('conversas-b')
    const ana = await professor(a.escolaId, a.anoLetivoId, a.turmaId, a.disciplinaId)
    const bia = await professor(a.escolaId, a.anoLetivoId, a.turmaId, a.disciplinaId)
    const caio = await professor(a.escolaId, a.anoLetivoId, a.turmaId, a.disciplinaId)
    donaDaVazia = caio
    const davi = await professor(b.escolaId, b.anoLetivoId, b.turmaId, b.disciplinaId)
    pessoaSemThread = await professor(a.escolaId, a.anoLetivoId, a.turmaId, a.disciplinaId)

    // A mensagem vem dias depois da criação da thread, e a mais recente não é a última inserida.
    comMensagens = await thread(ana, '2026-03-01T12:00:00Z')
    await mensagem(ana, comMensagens, '2026-03-20T09:30:00Z')
    await mensagem(ana, comMensagens, '2026-03-05T10:00:00Z')
    // A thread de outra pessoa, com mensagem mais nova: a data dela não pode passar para a primeira.
    outraComMensagem = await thread(bia, '2026-03-02T12:00:00Z')
    await mensagem(bia, outraComMensagem, '2026-04-30T08:00:00Z')
    vazia = await thread(caio, '2026-02-10T12:00:00Z')
    daEscolaB = await thread(davi, '2026-02-11T12:00:00Z')
    await mensagem(davi, daEscolaB, '2026-05-15T08:00:00Z')

    antes = await retrato()
    await migrate(configuracao(pastaAte(DA_TAREFA)), logger)
    depois = await retrato()
  }, 240_000)

  afterAll(async () => {
    await scratch.end()
    await administrador.query(`drop database if exists ${nomeDoBanco} with (force)`)
    await administrador.end()
    for (const pasta of pastas) rmSync(pasta, { recursive: true, force: true })
  })

  it('só expande: nenhuma coluna nem mensagem some, as linhas continuam como eram e as três colunas novas são a única diferença', () => {
    for (const coluna of antes.colunas) expect(depois.colunas, coluna).toContain(coluna)
    expect(depois.colunas.filter((coluna) => !antes.colunas.includes(coluna)).sort()).toEqual(['thread_agente.apagada_em', 'thread_agente.atualizada_em', 'thread_agente.titulo'])
    expect(depois.threads).toEqual(antes.threads)
    expect(depois.mensagens).toEqual(antes.mensagens)
  })

  it('a thread antiga ganha o título padrão, e nenhuma nasce apagada', async () => {
    for (const threadId of [comMensagens, outraComMensagem, vazia, daEscolaB]) {
      expect(await lerThread(threadId)).toMatchObject({ titulo: TITULO_PADRAO, apagada_em: null })
    }
  })

  it('`atualizada_em` é a da última mensagem da própria thread, dias depois de `criada_em`', async () => {
    expect((await lerThread(comMensagens)).atualizada_em.toISOString()).toBe('2026-03-20T09:30:00.000Z')
    expect((await lerThread(outraComMensagem)).atualizada_em.toISOString()).toBe('2026-04-30T08:00:00.000Z')
    expect((await lerThread(daEscolaB)).atualizada_em.toISOString()).toBe('2026-05-15T08:00:00.000Z')
  })

  it('a thread sem mensagem fica com `atualizada_em` igual a `criada_em`, sem nulo', async () => {
    const { atualizada_em, criada_em } = await lerThread(vazia)
    expect(atualizada_em.toISOString()).toBe(criada_em.toISOString())
    expect(atualizada_em.toISOString()).toBe('2026-02-10T12:00:00.000Z')
  })

  it('o `insert` do código anterior, sem `titulo`, passa e ganha os padrões', async () => {
    const nova = await id("insert into thread_agente (escola_id, ano_letivo_id, usuario_id, agente) values ($1, $2, $3, 'assistente_de_ensino') returning id", [pessoaSemThread.escolaId, pessoaSemThread.anoLetivoId, pessoaSemThread.usuarioId])
    const linha = await lerThread(nova)
    expect(linha).toMatchObject({ titulo: TITULO_PADRAO, apagada_em: null })
    expect(linha.atualizada_em.toISOString()).toBe(linha.criada_em.toISOString())
  })

  it('o título aceita 1 e 80 letras, e recusa 0 e 81, pelo check', async () => {
    const titular = async (titulo: string): Promise<string | undefined> => {
      try {
        await scratch.query('update thread_agente set titulo = $2 where id = $1', [vazia, titulo])
        return undefined
      } catch (erro) {
        return (erro as { constraint?: string }).constraint
      }
    }
    expect(await titular('a')).toBeUndefined()
    // 80 pontos de código, e não 80 bytes: a letra acentuada conta um.
    expect(await titular('é'.repeat(80))).toBeUndefined()
    expect(await titular('')).toBe('thread_agente_titulo_valido')
    expect(await titular('é'.repeat(81))).toBe('thread_agente_titulo_valido')
  })

  it('o índice da lista é parcial e na ordem da consulta, o da troca de nome começa pela escola, e o único por pessoa continua', async () => {
    const { rows } = await scratch.query<{ indexname: string; indexdef: string }>("select indexname, indexdef from pg_indexes where schemaname = 'public' and tablename = 'thread_agente' and indexname not like '%_pkey' order by indexname")
    const definicao = Object.fromEntries(rows.map((linha) => [linha.indexname, linha.indexdef]))
    expect(definicao['thread_agente_lista_idx']).toMatch(/\(escola_id, usuario_id, atualizada_em DESC, id DESC\) WHERE \(\(agente = 'assistente_de_ensino'::text\) AND \(apagada_em IS NULL\)\)$/)
    expect(definicao['thread_agente_escola_id_idx']).toMatch(/\(escola_id, id\)$/)
    expect(definicao['thread_agente_uma_por_pessoa']).toBeDefined()
  })

  describe('depois, a 0081 e a 0082 (F7, 2.0)', () => {
    beforeAll(async () => {
      await migrate(configuracao(pastaAte(VARIAS_CONVERSAS)), logger)
    }, 240_000)

    /** Grava uma mensagem na thread vazia do Caio e devolve o nome da restrição que a recusou, se recusou. */
    async function gravar(autor: 'usuario' | 'agente', tipo: string): Promise<string | undefined> {
      const execucaoId = await id(
        `insert into execucao_agente (escola_id, ano_letivo_id, funcao, tarefa, solicitada_por, chave_envio, entrada) values ($1, $2, 'conversa_e_ferramentas', 'propor_ferramenta', $3, gen_random_uuid(), '{"tarefa":"propor_ferramenta"}') returning id`,
        [donaDaVazia.escolaId, donaDaVazia.anoLetivoId, donaDaVazia.usuarioId],
      )
      try {
        await scratch.query(
          `insert into mensagem_agente (escola_id, ano_letivo_id, thread_id, execucao_id, autor, conteudo, turma_id, disciplina_id) values ($1, $2, $3, $4, $5, jsonb_build_object('tipo', $6::text), $7, $8)`,
          [donaDaVazia.escolaId, donaDaVazia.anoLetivoId, vazia, execucaoId, autor, tipo, autor === 'usuario' ? donaDaVazia.turmaId : null, autor === 'usuario' ? donaDaVazia.disciplinaId : null],
        )
        return undefined
      } catch (erro) {
        return (erro as { constraint?: string }).constraint
      }
    }

    it('a mesma pessoa passa a ter duas threads do Assistente no mesmo ano, e o índice único saiu', async () => {
      const segunda = await thread(donaDaVazia, '2026-06-01T12:00:00Z')
      expect(segunda).not.toBe(vazia)
      const { rows } = await scratch.query('select 1 from thread_agente where escola_id = $1 and ano_letivo_id = $2 and usuario_id = $3 and agente = $4', [donaDaVazia.escolaId, donaDaVazia.anoLetivoId, donaDaVazia.usuarioId, 'assistente_de_ensino'])
      expect(rows).toHaveLength(2)
      const indices = await scratch.query<{ indexname: string }>("select indexname from pg_indexes where schemaname = 'public' and indexname = 'thread_agente_uma_por_pessoa'")
      expect(indices.rows).toEqual([])
    })

    it('o check do conteúdo aceita `artefato_gerado` do agente e o recusa do professor, segue recusando tipo de fora, e está validado', async () => {
      expect(await gravar('agente', 'artefato_gerado')).toBeUndefined()
      expect(await gravar('usuario', 'artefato_gerado')).toBe('mensagem_agente_conteudo_do_autor')
      expect(await gravar('usuario', 'proposta_de_ferramenta')).toBe('mensagem_agente_conteudo_do_autor')
      expect(await gravar('agente', 'proposta_de_ferramenta')).toBeUndefined()
      expect(await gravar('agente', 'nota')).toBe('mensagem_agente_conteudo_do_autor')
      const { rows } = await scratch.query("select convalidated from pg_constraint where conname = 'mensagem_agente_conteudo_do_autor'")
      expect(rows).toEqual([{ convalidated: true }])
    })
  })
})
