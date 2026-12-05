import { randomUUID } from 'node:crypto'
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import pg from 'pg'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { urlDoBancoDeTeste } from '../../../../tools/testes/integracao.setup.ts'
import { createLogger } from '../log/logger.js'
import { migrate, PASTA_MIGRACOES, type MigrationConfig } from './migrate.js'

/**
 * A migration `0075_discursiva_e_redacao` sobre dado que já existia (discursiva-e-redacao, tarefa 1.0; Tech Spec, seções 3 e 7c; regra 80, item 9): um banco só para este teste, migrado até a 0074, com aplicações, tentativa
 * e correção de lote, e depois migrado até a 0075 pelo mesmo `migrate` do serviço de migração. Prova que ela só expande, sem reescrever a tabela das aplicações, que cada aplicação de antes ganha a sua semente da correção
 * cega e segue encerrando e mudando de janela, e que o insert do código anterior continua gravando.
 */

const ULTIMA_DE_ANTES = '0074_contestacao_aceita_pelo_autor_da_correcao'
const A_DA_F6C = '0075_discursiva_e_redacao'

const logger = createLogger({ servico: 'migrar-f6c-teste', nivel: 'silent' })

describe('a migration da discursiva sobre dado de antes', () => {
  const nomeDoBanco = `f6c_migracao_${String(Date.now())}`
  const urlDoTeste = new URL(urlDoBancoDeTeste())
  const urlDoScratch = new URL(urlDoTeste)
  urlDoScratch.pathname = `/${nomeDoBanco}`
  const administrador = new pg.Client({ connectionString: urlDoTeste.toString() })
  const scratch = new pg.Client({ connectionString: urlDoScratch.toString() })
  const pastas: string[] = []

  const configuracao = (pasta: string): MigrationConfig => ({ url: urlDoScratch.toString(), timeoutConexaoMs: 5_000, timeoutConsultaMs: 120_000, pasta })

  /** A pasta de migrations só até `tag` (inclusive): copia a do repositório e tira do diário, e da pasta, o que vem depois. */
  function pastaAte(tag: string): string {
    const pasta = mkdtempSync(join(tmpdir(), 'educa-migrar-f6c-'))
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

  /** As colunas de toda tabela do banco, `tabela.coluna`, e quantas linhas cada tabela tem. */
  async function retrato(): Promise<{ colunas: string[]; linhas: Record<string, number> }> {
    const { rows } = await scratch.query<{ table_name: string; column_name: string }>("select table_name, column_name from information_schema.columns where table_schema = 'public' order by table_name, ordinal_position")
    const tabelas = [...new Set(rows.map((linha) => linha.table_name))]
    const linhas: Record<string, number> = {}
    for (const tabela of tabelas) linhas[tabela] = Number((await scratch.query<{ total: string }>(`select count(*) as total from "${tabela}"`)).rows[0]?.total)
    return { colunas: rows.map((linha) => `${linha.table_name}.${linha.column_name}`), linhas }
  }

  /** O arquivo da tabela no disco: muda quando um comando a reescreve inteira. */
  const arquivoDaTabela = async (tabela: string): Promise<string> => (await scratch.query<{ arquivo: string }>('select pg_relation_filenode($1::regclass)::text as arquivo', [tabela])).rows[0]?.arquivo ?? ''

  interface Semeado {
    readonly escolaId: string
    readonly anoLetivoId: string
    readonly turmaId: string
    readonly professorId: string
    readonly alunoId: string
    readonly disciplinaId: string
    readonly aberta: string
    readonly outraAberta: string
    readonly entregaId: string
  }

  /** Uma atividade nova aplicada como o código anterior a grava: sem semente e sem as duas escolhas. */
  async function aplicar(c: Pick<Semeado, 'escolaId' | 'anoLetivoId' | 'turmaId' | 'disciplinaId' | 'professorId'>): Promise<string> {
    const artefatoId = await id(
      `insert into artefato (escola_id, ano_letivo_id, turma_id, disciplina_id, tipo, titulo, conteudo, criado_por) values ($1, $2, $3, $4, 'atividade_objetiva', 'Lista sintética', '{"tipo":"atividade_objetiva","questoes":[]}'::jsonb, $5) returning id`,
      [c.escolaId, c.anoLetivoId, c.turmaId, c.disciplinaId, c.professorId],
    )
    return id(
      `insert into atividade_aplicada (escola_id, ano_letivo_id, turma_id, artefato_id, avaliativa, aplicada_por, abre_em, fecha_em)
       values ($1, $2, $3, $4, true, $5, '2026-12-04T10:00:00Z', '2026-12-04T12:00:00Z') returning id`,
      [c.escolaId, c.anoLetivoId, c.turmaId, artefatoId, c.professorId],
    )
  }

  async function semear(): Promise<Semeado> {
    const rede = await id("insert into rede (nome, tipo) values ('Rede da migração', 'independente') returning id", [])
    const escolaId = await id('insert into escola (rede_id, nome, slug) values ($1, $2, $3) returning id', [rede, 'Escola da migração', `f6c-${randomUUID()}`])
    const anoLetivoId = await id("insert into ano_letivo (escola_id, ano, inicio, fim, situacao) values ($1, 2026, '2026-02-01', '2026-12-15', 'em_curso') returning id", [escolaId])
    const serieId = await id("insert into serie (escola_id, etapa, ano) values ($1, 'em', 2) returning id", [escolaId])
    const turmaId = await id("insert into turma (escola_id, ano_letivo_id, serie_id, nome) values ($1, $2, $3, '2ºB') returning id", [escolaId, anoLetivoId, serieId])
    const disciplinaId = await id("insert into disciplina (escola_id, nome) values ($1, 'Química') returning id", [escolaId])
    const contaId = await id('insert into conta (email) values ($1) returning id', [`f6c-${randomUUID()}@educa.invalid`])
    const professorId = await id("insert into usuario (escola_id, conta_id, papel, nome) values ($1, $2, 'professor', 'Professora sintética') returning id", [escolaId, contaId])
    const alunoId = await id("insert into usuario (escola_id, papel, nome) values ($1, 'aluno', 'Aluno sintético') returning id", [escolaId])
    const base = { escolaId, anoLetivoId, turmaId, disciplinaId, professorId }
    const aberta = await aplicar(base)
    const outraAberta = await aplicar(base)
    await scratch.query('insert into tentativa_atividade (escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id) values ($1, $2, $3, $4)', [escolaId, anoLetivoId, aberta, alunoId])
    const entregaId = await id("insert into entrega (escola_id, ano_letivo_id, turma_id, funcao, tipo, atividade_aplicada_id) values ($1, $2, $3, 'correcao_de_objetiva', 'lote_de_correcao', $4) returning id", [escolaId, anoLetivoId, turmaId, aberta])
    await scratch.query("insert into correcao (escola_id, ano_letivo_id, entrega_id, atividade_aplicada_id, aluno_id, acertos, total, em_branco, por_habilidade) values ($1, $2, $3, $4, $5, 1, 2, 0, '[]')", [escolaId, anoLetivoId, entregaId, aberta, alunoId])
    return { ...base, alunoId, aberta, outraAberta, entregaId }
  }

  let dado: Semeado
  let antes: Awaited<ReturnType<typeof retrato>>
  let arquivoAntes: string
  let arquivoDaCorrecaoAntes: string
  let falha: unknown

  beforeAll(async () => {
    await administrador.connect()
    await administrador.query(`create database ${nomeDoBanco}`)
    await migrate(configuracao(pastaAte(ULTIMA_DE_ANTES)), logger)
    await scratch.connect()
    dado = await semear()
    antes = await retrato()
    arquivoAntes = await arquivoDaTabela('atividade_aplicada')
    arquivoDaCorrecaoAntes = await arquivoDaTabela('correcao')
    // A falha fica guardada para o primeiro caso: a migration que não roda sobre dado é um caso vermelho, não um erro de preparo.
    falha = await migrate(configuracao(pastaAte(A_DA_F6C)), logger).then(
      () => undefined,
      (erro: unknown) => erro,
    )
  }, 180_000)

  afterAll(async () => {
    await scratch.end()
    await administrador.query(`drop database if exists ${nomeDoBanco} with (force)`)
    await administrador.end()
    for (const pasta of pastas) rmSync(pasta, { recursive: true, force: true })
  })

  it('a migration roda sobre o dado de antes', () => {
    expect(falha).toBeUndefined()
  })

  it('só expande: nenhuma coluna sai, nenhuma linha some, e nem a tabela das aplicações nem a das correções é reescrita', async () => {
    const depois = await retrato()
    expect(antes.colunas.filter((coluna) => !depois.colunas.includes(coluna))).toEqual([])
    expect(depois.colunas.filter((coluna) => !antes.colunas.includes(coluna) && coluna.startsWith('atividade_aplicada.'))).toEqual(['atividade_aplicada.mostrar_rubrica', 'atividade_aplicada.correcao_cega', 'atividade_aplicada.semente_da_cega'])
    expect(Object.entries(antes.linhas).filter(([tabela, total]) => depois.linhas[tabela] !== total)).toEqual([])
    expect(await arquivoDaTabela('atividade_aplicada')).toBe(arquivoAntes)
    expect(await arquivoDaTabela('correcao')).toBe(arquivoDaCorrecaoAntes)
  })

  it('cada aplicação de antes ganha a sua semente, diferente uma da outra, com a rubrica à mostra e a correção cega ligadas; e segue mudando de janela e encerrando', async () => {
    const { rows } = await scratch.query<{ semente: string | null; mostrar_rubrica: boolean; correcao_cega: boolean }>('select semente_da_cega as semente, mostrar_rubrica, correcao_cega from atividade_aplicada where id = any($1::uuid[])', [[dado.aberta, dado.outraAberta]])
    expect(rows.map(({ mostrar_rubrica, correcao_cega }) => ({ mostrar_rubrica, correcao_cega }))).toEqual([
      { mostrar_rubrica: true, correcao_cega: true },
      { mostrar_rubrica: true, correcao_cega: true },
    ])
    for (const { semente } of rows) expect(semente).toMatch(/^[0-9a-f-]{36}$/)
    expect(new Set(rows.map((linha) => linha.semente)).size).toBe(2)
    expect((await scratch.query("update atividade_aplicada set fecha_em = '2026-12-04T13:00:00Z' where id = $1", [dado.aberta])).rowCount).toBe(1)
    expect((await scratch.query("update atividade_aplicada set estado = 'encerrada', encerrada_em = '2026-12-04T13:00:00Z' where id = $1", [dado.aberta])).rowCount).toBe(1)
  })

  it('a aplicação que o código anterior grava, sem semente nem escolhas, herda as três; a semente apagada à mão é recusada', async () => {
    const nova = await aplicar(dado)
    const { rows } = await scratch.query<{ semente: string | null; mostrar_rubrica: boolean; correcao_cega: boolean }>('select semente_da_cega as semente, mostrar_rubrica, correcao_cega from atividade_aplicada where id = $1', [nova])
    expect(rows).toEqual([{ semente: expect.stringMatching(/^[0-9a-f-]{36}$/) as unknown, mostrar_rubrica: true, correcao_cega: true }])
    await expect(scratch.query('update atividade_aplicada set semente_da_cega = null where id = $1', [nova])).rejects.toMatchObject({ code: '23514', constraint: 'atividade_aplicada_semente_presente' })
  })

  it('os checks que a migration cria `NOT VALID` ficam validados no fim dela', async () => {
    const migration = readFileSync(join(PASTA_MIGRACOES, `${A_DA_F6C}.sql`), 'utf8')
    const criados = [...migration.matchAll(/ADD CONSTRAINT "([a-z0-9_]+)" CHECK .* NOT VALID;/g)].map((achado) => achado[1] as string).sort()
    expect(criados).toEqual(['atividade_aplicada_semente_presente', 'correcao_contagem_valida'])
    const { rows } = await scratch.query<{ conname: string; convalidated: boolean }>('select conname, convalidated from pg_constraint where conname = any($1::text[]) order by conname', [criados])
    expect(rows).toEqual(criados.map((conname) => ({ conname, convalidated: true })))
  })

  it('a correção de lote de antes continua como estava', async () => {
    const { rows } = await scratch.query('select acertos, total, em_branco from correcao where entrega_id = $1', [dado.entregaId])
    expect(rows).toEqual([{ acertos: 1, total: 2, em_branco: 0 }])
  })
})
