import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { generateDrizzleJson, generateMigration } from 'drizzle-kit/api'
import pg from 'pg'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { raizRepositorio } from '../../../../tools/ci/executar.ts'
import { snapshotDoCodigo } from '../../../../tools/guardas/diario-de-migrations.ts'
import { urlDoBancoDeTeste } from '../../../../tools/testes/integracao.setup.ts'
import { createLogger } from '../log/logger.js'
import { migrate, PASTA_MIGRACOES } from './migrate.js'

/**
 * O banco das migrations é o banco do código (specs-em-paralelo, tarefa 8.0; Tech Spec §5.2, defesa 2). Duas specs juntam
 * migrations, e uma junção pode perder a restrição, o índice, o gatilho ou a função de uma delas sem o diário acusar: o
 * snapshot continua igual ao esquema. Aqui um banco nasce das migrations e outro do esquema, e os catálogos do Postgres se
 * comparam. O que é diferente de propósito (SQL escrito à mão, que o drizzle não declara) está em
 * `esquema-e-banco.diferencas.json`, uma linha por objeto; qualquer outra diferença, e a aceita que deixou de existir, reprova.
 */

const CAMINHO_DAS_ACEITAS = join(import.meta.dirname, 'esquema-e-banco.diferencas.json')

/** Uma consulta por tipo de objeto, cada uma devolvendo `objeto` (com a tabela) e o `texto` que o descreve. Só o `public`. */
const CONSULTAS = {
  coluna: `
    select c.relname || '.' || a.attname as objeto,
           concat_ws(' ', format_type(a.atttypid, a.atttypmod), case when a.attnotnull then 'not null' end,
                     'default ' || pg_get_expr(d.adbin, d.adrelid), 'gerada ' || nullif(a.attgenerated::text, ''),
                     'identidade ' || nullif(a.attidentity::text, '')) as texto
    from pg_attribute a
    join pg_class c on c.oid = a.attrelid
    join pg_namespace n on n.oid = c.relnamespace
    left join pg_attrdef d on d.adrelid = a.attrelid and d.adnum = a.attnum
    where n.nspname = 'public' and c.relkind in ('r', 'p', 'v', 'm') and a.attnum > 0 and not a.attisdropped`,
  // O `not null` já é da coluna (o Postgres 18 também o lista aqui), e a restrição do gatilho de restrição conta só como gatilho.
  restrição: `
    select c.relname || '.' || k.conname as objeto, pg_get_constraintdef(k.oid) as texto
    from pg_constraint k
    join pg_class c on c.oid = k.conrelid
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and k.contype not in ('n', 't')`,
  // O índice que sustenta chave ou exclusão já é comparado pela restrição. A chave estrangeira também aponta um índice, o do outro lado.
  índice: `
    select t.relname || '.' || i.relname as objeto, pg_get_indexdef(i.oid) as texto
    from pg_index x
    join pg_class i on i.oid = x.indexrelid
    join pg_class t on t.oid = x.indrelid
    join pg_namespace n on n.oid = t.relnamespace
    where n.nspname = 'public' and not exists (select 1 from pg_constraint k where k.conindid = i.oid and k.contype in ('p', 'u', 'x'))`,
  gatilho: `
    select c.relname || '.' || g.tgname as objeto,
           concat_ws(' ', pg_get_triggerdef(g.oid), case when g.tgenabled <> 'O' then 'desligado ' || g.tgenabled::text end) as texto
    from pg_trigger g
    join pg_class c on c.oid = g.tgrelid
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and not g.tgisinternal`,
  // Função de extensão (`citext`, `btree_gin`) não é nossa.
  função: `
    select p.proname || '(' || pg_get_function_identity_arguments(p.oid) || ')' as objeto, p.prosrc as texto
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and not exists (select 1 from pg_depend d where d.classid = 'pg_proc'::regclass and d.objid = p.oid and d.deptype = 'e')`,
}

type Catalogo = Map<string, string>

interface Aceita {
  migracoes: string | null
  esquema: string | null
  motivo: string
}

/** Banco sem coluna nenhuma reprova: comparar dois catálogos vazios passaria calado. */
async function lerCatalogo(cliente: pg.Client): Promise<Catalogo> {
  const catalogo: Catalogo = new Map()
  for (const [tipo, consulta] of Object.entries(CONSULTAS)) {
    const { rows } = await cliente.query<{ objeto: string; texto: string }>(consulta)
    for (const { objeto, texto } of rows) catalogo.set(`${tipo} ${objeto}`, texto)
  }
  if (![...catalogo.keys()].some((chave) => chave.startsWith('coluna '))) throw new Error('banco sem tabela nenhuma: não há o que comparar')
  return catalogo
}

function lerAceitas(caminho: string): Map<string, Aceita> {
  if (!existsSync(caminho)) throw new Error(`arquivo de diferenças aceitas ausente: ${caminho}`)
  return new Map(Object.entries(JSON.parse(readFileSync(caminho, 'utf8')) as Record<string, Aceita>))
}

/** O que reprova, com o nome do objeto. Lista vazia: os dois bancos só diferem no que o arquivo aceita. */
function problemas(migracoes: Catalogo, esquema: Catalogo, aceitas: ReadonlyMap<string, Aceita>): string[] {
  const diferentes = new Set([...migracoes.keys(), ...esquema.keys()].filter((chave) => migracoes.get(chave) !== esquema.get(chave)))
  const foraDoArquivo = [...diferentes].filter((chave) => {
    const aceita = aceitas.get(chave)
    return aceita === undefined || aceita.migracoes !== (migracoes.get(chave) ?? null) || aceita.esquema !== (esquema.get(chave) ?? null)
  })
  return [
    ...foraDoArquivo.map((chave) => `${chave}: diferente, e fora das aceitas`),
    ...[...aceitas.keys()].filter((chave) => !diferentes.has(chave)).map((chave) => `${chave}: diferença aceita que deixou de existir`),
    ...[...aceitas].filter(([, aceita]) => aceita.motivo.trim() === '').map(([chave]) => `${chave}: diferença aceita sem motivo`),
  ]
}

describe('o banco das migrations contra o banco do esquema do código', () => {
  const sufixo = String(Date.now())
  const nomes = { migracoes: `esquema_migracoes_${sufixo}`, codigo: `esquema_codigo_${sufixo}`, semFk: `esquema_sem_fk_${sufixo}`, vazio: `esquema_vazio_${sufixo}` }
  const urlDo = (nome: string): string => {
    const url = new URL(urlDoBancoDeTeste())
    url.pathname = `/${nome}`
    return url.toString()
  }
  const administrador = new pg.Client({ connectionString: urlDoBancoDeTeste() })
  const clientes: pg.Client[] = []
  const pastas: string[] = []
  let migracoes: pg.Client
  let esquema: Catalogo
  let aceitas: Map<string, Aceita>

  async function conectar(nome: string): Promise<pg.Client> {
    const cliente = new pg.Client({ connectionString: urlDo(nome) })
    await cliente.connect()
    clientes.push(cliente)
    return cliente
  }

  async function bancoMigrado(nome: string, pasta: string): Promise<pg.Client> {
    await administrador.query(`create database ${nome}`)
    await migrate({ url: urlDo(nome), timeoutConexaoMs: 5_000, timeoutConsultaMs: 60_000, pasta }, createLogger({ servico: 'migrar-esquema-teste', nivel: 'silent' }))
    return conectar(nome)
  }

  /** O banco do código: o `drizzle-kit` escreve, do esquema, o SQL que o criaria do zero. As extensões são as das migrations. */
  async function bancoDoCodigo(): Promise<Catalogo> {
    await administrador.query(`create database ${nomes.codigo}`)
    const cliente = await conectar(nomes.codigo)
    const { rows } = await migracoes.query<{ extname: string }>("select extname from pg_extension where extname <> 'plpgsql'")
    for (const { extname } of rows) await cliente.query(`create extension ${extname}`)
    const doCodigo = snapshotDoCodigo(raizRepositorio) as unknown as Parameters<typeof generateMigration>[1]
    for (const comando of await generateMigration(generateDrizzleJson({}), doCodigo)) await cliente.query(comando)
    return lerCatalogo(cliente)
  }

  /** Estraga o banco das migrations, compara e desfaz: o caso seguinte parte do banco inteiro. */
  async function comOEstrago(...comandos: string[]): Promise<string[]> {
    await migracoes.query('begin')
    try {
      for (const comando of comandos) await migracoes.query(comando)
      return problemas(await lerCatalogo(migracoes), esquema, aceitas)
    } finally {
      await migracoes.query('rollback')
    }
  }

  beforeAll(async () => {
    await administrador.connect()
    migracoes = await bancoMigrado(nomes.migracoes, PASTA_MIGRACOES)
    esquema = await bancoDoCodigo()
    aceitas = lerAceitas(CAMINHO_DAS_ACEITAS)
  })

  afterAll(async () => {
    for (const cliente of clientes) await cliente.end()
    for (const nome of Object.values(nomes)) await administrador.query(`drop database if exists ${nome} with (force)`)
    await administrador.end()
    for (const pasta of pastas) rmSync(pasta, { recursive: true, force: true })
  })

  it('os dois bancos só diferem no que o arquivo aceita, cada diferença com o motivo', async () => {
    expect(problemas(await lerCatalogo(migracoes), esquema, aceitas)).toEqual([])
  })

  it('RF9.11: a chave composta com `escola_id` que o esquema declara e nenhum `.sql` cria fica vermelha, com o snapshot em dia', async () => {
    const restricao = 'entrega_substitui_da_aplicacao_fk'
    const pasta = mkdtempSync(join(tmpdir(), 'educa-esquema-'))
    pastas.push(pasta)
    cpSync(PASTA_MIGRACOES, pasta, { recursive: true })
    const { entries } = JSON.parse(readFileSync(join(pasta, 'meta', '_journal.json'), 'utf8')) as { entries: { tag: string }[] }
    const arquivo = entries.map(({ tag }) => join(pasta, `${tag}.sql`)).find((caminho) => readFileSync(caminho, 'utf8').includes(`ADD CONSTRAINT "${restricao}"`))
    expect(arquivo).toBeDefined()
    const instrucoes = readFileSync(String(arquivo), 'utf8').split('--> statement-breakpoint')
    writeFileSync(String(arquivo), instrucoes.filter((instrucao) => !instrucao.includes(`ADD CONSTRAINT "${restricao}"`)).join('--> statement-breakpoint'))

    // O snapshot que o `juntar` deixa: o do esquema inteiro, com a chave. Comparar snapshot com código não veria nada.
    const ultimo = entries.at(-1)?.tag.slice(0, 4) ?? ''
    expect(readFileSync(join(pasta, 'meta', `${ultimo}_snapshot.json`), 'utf8')).toContain(restricao)
    const banco = await bancoMigrado(nomes.semFk, pasta)
    expect(problemas(await lerCatalogo(banco), esquema, aceitas)).toEqual([`restrição entrega.${restricao}: diferente, e fora das aceitas`])
  })

  it('RF9.12: o check refeito sem um dos valores fica vermelho', async () => {
    const doEstrago = await comOEstrago(
      'alter table consumo_ia drop constraint consumo_ia_funcao_valida',
      "alter table consumo_ia add constraint consumo_ia_funcao_valida check (funcao in ('conversa_e_ferramentas'))",
    )
    expect(doEstrago).toEqual(['restrição consumo_ia.consumo_ia_funcao_valida: diferente, e fora das aceitas'])
  })

  it('RF9.12: a coluna que perdeu o `not null` fica vermelha', async () => {
    expect(await comOEstrago('alter table turma alter column nome drop not null')).toEqual(['coluna turma.nome: diferente, e fora das aceitas'])
  })

  it('RF9.12: o índice único que sumiu fica vermelho', async () => {
    expect(await comOEstrago('drop index turma_nome_no_ano_unico')).toEqual(['índice turma.turma_nome_no_ano_unico: diferente, e fora das aceitas'])
  })

  it('RF9.13: a função de gatilho refeita sem a linha nas diferenças aceitas fica vermelha', async () => {
    const doEstrago = await comOEstrago('create or replace function exigir_equipe_da_escola() returns trigger language plpgsql as $$ begin return new; end $$')
    expect(doEstrago).toEqual(['função exigir_equipe_da_escola(): diferente, e fora das aceitas'])
  })

  it('RF9.13: o gatilho desligado fica vermelho', async () => {
    expect(await comOEstrago('alter table auditoria disable trigger auditoria_autor_da_escola')).toEqual(['gatilho auditoria.auditoria_autor_da_escola: diferente, e fora das aceitas'])
  })

  it('RF9.13: a diferença aceita que deixou de existir fica vermelha', async () => {
    expect(await comOEstrago('drop trigger auditoria_autor_da_escola on auditoria')).toEqual(['gatilho auditoria.auditoria_autor_da_escola: diferença aceita que deixou de existir'])
  })

  it('a diferença aceita sem motivo escrito fica vermelha', () => {
    const catalogo: Catalogo = new Map([['gatilho turma.so_nas_migracoes', 'create trigger']])
    const semMotivo = new Map([['gatilho turma.so_nas_migracoes', { migracoes: 'create trigger', esquema: null, motivo: ' ' }]])
    expect(problemas(catalogo, new Map(), semMotivo)).toEqual(['gatilho turma.so_nas_migracoes: diferença aceita sem motivo'])
  })

  it.each([
    { lado: 'das migrations', aceita: { migracoes: 'outro', esquema: 'b' } },
    { lado: 'do esquema', aceita: { migracoes: 'a', esquema: 'outro' } },
  ])('a diferença aceita só vale com os dois textos: o $lado mudou e ela fica vermelha', ({ aceita }) => {
    const aceitas = new Map([['restrição turma.mudou', { ...aceita, motivo: 'SQL à mão' }]])
    expect(problemas(new Map([['restrição turma.mudou', 'a']]), new Map([['restrição turma.mudou', 'b']]), aceitas)).toEqual(['restrição turma.mudou: diferente, e fora das aceitas'])
  })

  it('banco sem tabela nenhuma reprova, e não compara vazio com vazio', async () => {
    await administrador.query(`create database ${nomes.vazio}`)
    await expect(lerCatalogo(await conectar(nomes.vazio))).rejects.toThrow('banco sem tabela nenhuma')
  })

  it('arquivo de diferenças ausente reprova', () => {
    expect(() => lerAceitas(join(import.meta.dirname, 'nao-existe.json'))).toThrow('arquivo de diferenças aceitas ausente')
  })
})
