import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { getTableConfig, PgDialect, type PgTable } from 'drizzle-orm/pg-core'
import pg from 'pg'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { urlDoBancoDeTeste } from '../../../../../tools/testes/integracao.setup.ts'
import { createLogger } from '../../log/logger.js'
import { migrate, PASTA_MIGRACOES } from '../migrate.js'
import { atividadeAplicada } from './atividade-aplicada.js'
import { contestacaoDeQuestao } from './contestacao-de-questao.js'
import { entrega } from './entrega.js'
import { gabaritoCorrigido } from './gabarito-corrigido.js'

/**
 * As invariantes da correção do gabarito (migration 0073, correcao-e-atencao 1.0), provadas no banco, por fora do código: é o que segura um insert escrito à mão e o código das tarefas seguintes que esqueça a regra. O gabarito corrigido e a
 * contestação são tabelas novas; a entrega ganha o estado `substituida`, o `gabarito`, o `substitui_id` e dois índices únicos parciais no lugar de um. Ninguém grava `substituida` pelo código ainda: aqui ela entra por SQL.
 */
describe('a correção do gabarito no banco: o que a migration 0073 recusa', () => {
  /** Um banco só deste arquivo, construído pelas migrations da pasta **agora**: o que a migration cria é o que os casos exercitam, e o caso fica vermelho se uma restrição dela some ou muda. */
  const nomeDoBanco = `correcao_atencao_${String(Date.now())}`
  const urlDoScratch = new URL(urlDoBancoDeTeste())
  urlDoScratch.pathname = `/${nomeDoBanco}`
  const administrador = new pg.Client({ connectionString: urlDoBancoDeTeste() })
  const cliente = new pg.Client({ connectionString: urlDoScratch.toString() })

  interface Cenario {
    escolaId: string
    anoLetivoId: string
    turmaId: string
    disciplinaId: string
    professorId: string
    alunoId: string
  }

  const id = async (instrucao: string, valores: unknown[]): Promise<string> => {
    const { rows } = await cliente.query<{ id: string }>(instrucao, valores)
    const linha = rows[0]
    if (linha === undefined) throw new Error('insert sem linha')
    return linha.id
  }

  /** O que o banco devolve ao recusar: o código SQL e o nome da restrição (ou o do gatilho, que o `raise` dá em `constraint`). */
  async function recusa(consulta: Promise<unknown>): Promise<{ codigo: string; restricao: string | undefined }> {
    try {
      await consulta
    } catch (erro) {
      const { code, constraint } = erro as { code: string; constraint?: string }
      return { codigo: code, restricao: constraint }
    }
    throw new Error('o banco deveria ter recusado')
  }

  async function novoUsuario(escolaId: string, papel: 'coordenador' | 'professor' | 'aluno'): Promise<string> {
    const contaId = papel === 'aluno' ? null : await id('insert into conta (email) values ($1) returning id', [`gabarito-${randomUUID()}@educa.invalid`])
    return id("insert into usuario (escola_id, conta_id, papel, nome) values ($1, $2, $3, 'Pessoa sintética') returning id", [escolaId, contaId, papel])
  }

  async function novoCenario(): Promise<Cenario> {
    const redeId = await id("insert into rede (nome, tipo) values ('Rede sintética do gabarito', 'independente') returning id", [])
    const escolaId = await id("insert into escola (rede_id, nome, slug) values ($1, 'Escola sintética do gabarito', $2) returning id", [redeId, `gabarito-${randomUUID()}`])
    const anoLetivoId = await id("insert into ano_letivo (escola_id, ano, inicio, fim, situacao) values ($1, 2026, '2026-02-01', '2026-12-15', 'em_curso') returning id", [escolaId])
    const serieId = await id("insert into serie (escola_id, etapa, ano) values ($1, 'em', 2) returning id", [escolaId])
    const turmaId = await id("insert into turma (escola_id, ano_letivo_id, serie_id, nome) values ($1, $2, $3, '2ºB') returning id", [escolaId, anoLetivoId, serieId])
    const disciplinaId = await id("insert into disciplina (escola_id, nome) values ($1, 'Química') returning id", [escolaId])
    return { escolaId, anoLetivoId, turmaId, disciplinaId, professorId: await novoUsuario(escolaId, 'professor'), alunoId: await novoUsuario(escolaId, 'aluno') }
  }

  const novoArtefato = (c: Cenario) =>
    id(
      `insert into artefato (escola_id, ano_letivo_id, turma_id, disciplina_id, tipo, titulo, conteudo, criado_por) values ($1, $2, $3, $4, 'atividade_objetiva', 'Atividade sintética', '{"tipo":"atividade_objetiva","questoes":[]}'::jsonb, $5) returning id`,
      [c.escolaId, c.anoLetivoId, c.turmaId, c.disciplinaId, c.professorId],
    )

  const novaAplicacao = async (c: Cenario): Promise<string> =>
    id('insert into atividade_aplicada (escola_id, ano_letivo_id, turma_id, artefato_id, avaliativa, aplicada_por) values ($1, $2, $3, $4, false, $5) returning id', [
      c.escolaId,
      c.anoLetivoId,
      c.turmaId,
      await novoArtefato(c),
      c.professorId,
    ])

  const novaTentativa = (c: Cenario, aplicacao: string, alunoId = c.alunoId) =>
    id('insert into tentativa_atividade (escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id) values ($1, $2, $3, $4) returning id', [c.escolaId, c.anoLetivoId, aplicacao, alunoId])

  function inserir(tabela: string, linha: Record<string, unknown>): Promise<string> {
    const colunas = Object.keys(linha)
    return id(`insert into ${tabela} (${colunas.join(', ')}) values (${colunas.map((_, i) => `$${String(i + 1)}`).join(', ')}) returning id`, Object.values(linha))
  }

  const DECIDIDA = (c: Cenario) => ({ decidida_por: c.professorId, decidida_em: '2026-12-01T12:00:00Z' })

  /** Um lote de correção da aplicação, no estado e com o que o caso acrescenta em `ajuste` (colunas em snake_case). Os estados decididos levam quem decidiu e quando. */
  function lote(c: Cenario, aplicacao: string, ajuste: Record<string, unknown> = {}): Promise<string> {
    const decidido = ajuste['estado'] !== undefined && ajuste['estado'] !== 'pendente' ? DECIDIDA(c) : {}
    const justificativa = ajuste['estado'] === 'rejeitada' ? { justificativa: 'Gabarito errado na questão 2.' } : {}
    return inserir('entrega', { escola_id: c.escolaId, ano_letivo_id: c.anoLetivoId, turma_id: c.turmaId, funcao: 'correcao_de_objetiva', tipo: 'lote_de_correcao', atividade_aplicada_id: aplicacao, ...decidido, ...justificativa, ...ajuste })
  }

  /** O registro da validação do lote (D56): o que foi apresentado, o que foi aberto e quem confirmou. */
  const validacaoDoLote = (c: Cenario, entregaId: string, aplicacao: string) =>
    cliente.query('insert into validacao_do_lote (escola_id, ano_letivo_id, entrega_id, atividade_aplicada_id, apresentado, aberto, confirmada_por) values ($1, $2, $3, $4, $5, $6, $7)', [
      c.escolaId,
      c.anoLetivoId,
      entregaId,
      aplicacao,
      JSON.stringify({ resumo: { alunosDaTurma: 1, corrigidos: 1, questoes: 1, mediaDeAcertos: 0, distribuicao: [], porHabilidade: [], porQuestao: [] }, destaques: [] }),
      '[]',
      c.professorId,
    ])

  /** O lote aprovado como o código o grava: pendente, aprovado e com o registro da validação, na mesma transação (o gatilho adiado confere no commit). */
  async function loteAprovado(c: Cenario, aplicacao: string, ajuste: Record<string, unknown> = {}): Promise<string> {
    await cliente.query('begin')
    try {
      const entregaId = await lote(c, aplicacao, ajuste)
      await cliente.query("update entrega set estado = 'aprovada', decidida_por = $3, decidida_em = now() where escola_id = $1 and id = $2", [c.escolaId, entregaId, c.professorId])
      await validacaoDoLote(c, entregaId, aplicacao)
      await cliente.query('commit')
      return entregaId
    } catch (erro) {
      await cliente.query('rollback')
      throw erro
    }
  }

  /** O lote que uma correção nova substituiu: já foi aprovado, e por isso leva o registro da validação, na mesma transação (o gatilho adiado o exige nos dois estados). */
  async function loteSubstituido(c: Cenario, aplicacao: string, ajuste: Record<string, unknown> = {}): Promise<string> {
    await cliente.query('begin')
    try {
      const entregaId = await lote(c, aplicacao, { estado: 'substituida', ...ajuste })
      await validacaoDoLote(c, entregaId, aplicacao)
      await cliente.query('commit')
      return entregaId
    } catch (erro) {
      await cliente.query('rollback')
      throw erro
    }
  }

  /** Um segundo ano letivo da mesma escola, com uma turma e um artefato dele: o artefato é da escola do cenário, mas não do ano dele. */
  async function artefatoDeOutroAno(c: Cenario): Promise<string> {
    const outroAno = await id("insert into ano_letivo (escola_id, ano, inicio, fim, situacao) values ($1, 2027, '2027-02-01', '2027-12-15', 'planejado') returning id", [c.escolaId])
    const { rows } = await cliente.query<{ serie_id: string }>('select serie_id from turma where escola_id = $1 and id = $2', [c.escolaId, c.turmaId])
    const turmaDoOutroAno = await id("insert into turma (escola_id, ano_letivo_id, serie_id, nome) values ($1, $2, $3, '2ºB') returning id", [c.escolaId, outroAno, rows[0]?.serie_id])
    return id(
      `insert into artefato (escola_id, ano_letivo_id, turma_id, disciplina_id, tipo, titulo, conteudo, criado_por) values ($1, $2, $3, $4, 'atividade_objetiva', 'Atividade do outro ano', '{"tipo":"atividade_objetiva","questoes":[]}'::jsonb, $5) returning id`,
      [c.escolaId, outroAno, turmaDoOutroAno, c.disciplinaId, c.professorId],
    )
  }

  const gabarito = (c: Cenario, artefatoId: string, ajuste: Record<string, unknown> = {}) =>
    inserir('gabarito_corrigido', { escola_id: c.escolaId, ano_letivo_id: c.anoLetivoId, artefato_id: artefatoId, questao: 2, alternativa: 2, anterior: 1, corrigido_por: c.professorId, ...ajuste })

  const contestacao = (c: Cenario, aplicacao: string, ajuste: Record<string, unknown> = {}) =>
    inserir('contestacao_de_questao', { escola_id: c.escolaId, ano_letivo_id: c.anoLetivoId, atividade_aplicada_id: aplicacao, aluno_id: c.alunoId, questao: 3, alternativa: 2, ...ajuste })

  /** A contestação decidida como a aceita: ligada ao gabarito corrigido, com quem decidiu e quando. */
  const ACEITA = (c: Cenario, gabaritoCorrigidoId: string) => ({ estado: 'aceita', gabarito_corrigido_id: gabaritoCorrigidoId, ...DECIDIDA(c) })
  const RECUSADA = (c: Cenario, justificativa: string) => ({ estado: 'recusada', justificativa, ...DECIDIDA(c) })

  beforeAll(async () => {
    await administrador.connect()
    await administrador.query(`create database ${nomeDoBanco}`)
    await migrate({ url: urlDoScratch.toString(), timeoutConexaoMs: 5_000, timeoutConsultaMs: 120_000 }, createLogger({ servico: 'migrar-correcao-e-atencao-teste', nivel: 'silent' }))
    await cliente.connect()
  }, 180_000)

  afterAll(async () => {
    await cliente.end()
    await administrador.query(`drop database if exists ${nomeDoBanco} with (force)`)
    await administrador.end()
  })

  describe('o schema do Drizzle e a migration 0073 dizem o mesmo', () => {
    /** O banco de teste sai das migrations, não do schema: aqui o espelho em TypeScript tem de ser o mesmo texto que o `drizzle-kit` levou ao SQL. */
    const migration = readFileSync(join(PASTA_MIGRACOES, '0073_gabarito_corrigido.sql'), 'utf8')
    const dialeto = new PgDialect({ casing: 'snake_case' })
    const texto = (valor: unknown): string => dialeto.sqlToQuery(valor as never).sql
    const tabelas: Array<[string, PgTable]> = [
      ['entrega', entrega],
      ['atividade_aplicada', atividadeAplicada],
      ['gabarito_corrigido', gabaritoCorrigido],
      ['contestacao_de_questao', contestacaoDeQuestao],
    ]

    it('cada check que a migration cria está no schema com a mesma expressão, e o schema não declara check que ela não cria', () => {
      const criados = [...migration.matchAll(/CONSTRAINT "([a-z0-9_]+)" CHECK \(/g)].map((achado) => achado[1] as string).sort()
      const doSchema = tabelas.flatMap(([, tabela]) => getTableConfig(tabela).checks)
      // Os checks que já existiam antes da 0073 ficam de fora: só os que ela cria (o do estado da entrega é recriado, com `substituida`).
      const novosNoSchema = doSchema.filter((check) => criados.includes(check.name))
      expect(novosNoSchema.map((check) => check.name).sort()).toEqual(criados)
      for (const check of novosNoSchema) expect(migration, check.name).toContain(`CONSTRAINT "${check.name}" CHECK (${texto(check.value)})`)
      // E o schema da entrega não declara check novo que a migration não cria: os que a 0073 não cita já existiam, e são só os de antes.
      expect(getTableConfig(entrega).checks.map((check) => check.name).filter((nome) => !criados.includes(nome)).sort()).toEqual([
        'entrega_alvo_do_tipo',
        'entrega_decisao_registrada',
        'entrega_funcao_do_tipo',
        'entrega_justificativa_preenchida',
        'entrega_rejeitada_com_justificativa',
        'entrega_tipo_valido',
      ])
    })

    it('cada índice que a migration cria está no schema, com as mesmas colunas e a mesma condição', () => {
      const indices = tabelas.flatMap(([, tabela]) => getTableConfig(tabela).indexes.map((indice) => indice.config)).filter((config) => migration.includes(`INDEX "${config.name}"`))
      expect(indices.map((config) => config.name).sort()).toEqual([
        'atividade_aplicada_artefato_idx',
        'contestacao_de_questao_aluno_idx',
        'contestacao_de_questao_aplicacao_idx',
        'entrega_um_aprovado_por_aplicacao',
        'entrega_um_pendente_por_aplicacao',
        'gabarito_corrigido_questao_idx',
      ])
      for (const indice of indices) {
        const colunas = indice.columns.map((coluna) => ('name' in coluna ? `"${String(coluna.name).replace(/[A-Z]/g, (letra) => `_${letra.toLowerCase()}`)}"` : texto(coluna))).join(',')
        const condicao = indice.where === undefined ? '' : ` WHERE ${texto(indice.where)}`
        expect(migration, indice.name).toContain(`USING btree (${colunas})${condicao};`)
      }
    })
  })

  describe('a migration só expande', () => {
    it('os dois índices parciais são criados antes de o antigo sair, e nenhuma coluna sai', () => {
      const migration = readFileSync(join(PASTA_MIGRACOES, '0073_gabarito_corrigido.sql'), 'utf8')
      const sai = migration.indexOf('DROP INDEX "entrega_um_lote_por_aplicacao"')
      expect(sai).toBeGreaterThan(-1)
      expect(migration.indexOf('CREATE UNIQUE INDEX "entrega_um_pendente_por_aplicacao"')).toBeGreaterThan(-1)
      expect(migration.indexOf('CREATE UNIQUE INDEX "entrega_um_pendente_por_aplicacao"')).toBeLessThan(sai)
      expect(migration.indexOf('CREATE UNIQUE INDEX "entrega_um_aprovado_por_aplicacao"')).toBeGreaterThan(-1)
      expect(migration.indexOf('CREATE UNIQUE INDEX "entrega_um_aprovado_por_aplicacao"')).toBeLessThan(sai)
      expect(migration).not.toContain('DROP COLUMN')
    })

    it('o lote que o código anterior grava (sem gabarito nem substitui_id) continua passando, e as colunas novas aceitam nulo', async () => {
      const c = await novoCenario()
      const entregaId = await lote(c, await novaAplicacao(c))
      const { rows } = await cliente.query('select estado, gabarito, substitui_id from entrega where id = $1', [entregaId])
      expect(rows).toEqual([{ estado: 'pendente', gabarito: null, substitui_id: null }])
      const { rows: colunas } = await cliente.query<{ column_name: string; is_nullable: string }>(
        "select column_name, is_nullable from information_schema.columns where table_name = 'entrega' and column_name in ('gabarito', 'substitui_id') order by column_name",
      )
      expect(colunas).toEqual([
        { column_name: 'gabarito', is_nullable: 'YES' },
        { column_name: 'substitui_id', is_nullable: 'YES' },
      ])
    })

    it('os três checks que a migration cria como NOT VALID ficam validados no fim dela: nenhum fica à espera de um VALIDATE que ninguém roda', async () => {
      const migration = readFileSync(join(PASTA_MIGRACOES, '0073_gabarito_corrigido.sql'), 'utf8')
      const criados = [...migration.matchAll(/ADD CONSTRAINT "([a-z0-9_]+)" CHECK .* NOT VALID;/g)].map((achado) => achado[1] as string)
      expect(criados.sort()).toEqual(['entrega_estado_valido', 'entrega_gabarito_so_no_lote', 'entrega_substitui_so_no_lote'])
      const { rows } = await cliente.query<{ conname: string; convalidated: boolean }>('select conname, convalidated from pg_constraint where conname = any($1::text[])', [criados])
      expect(rows.map((linha) => linha.conname).sort()).toEqual([...criados].sort())
      expect(rows.filter((linha) => !linha.convalidated)).toEqual([])
    })
  })

  describe('o lote por aplicação: um pendente e um aprovado', () => {
    it('o segundo pendente e o segundo aprovado da mesma aplicação dão 23505; um pendente e um aprovado juntos passam; dois rejeitados e dois substituídos passam', async () => {
      const c = await novoCenario()
      const aplicacao = await novaAplicacao(c)
      await loteAprovado(c, aplicacao)
      // O segundo aprovado: nasce pendente (livre, ainda não há pendente) e cai ao ser aprovado.
      expect(await recusa(loteAprovado(c, aplicacao))).toEqual({ codigo: '23505', restricao: 'entrega_um_aprovado_por_aplicacao' })
      // O aprovado e o pendente convivem: é o lote recorrigido esperando a aprovação.
      await lote(c, aplicacao)
      expect(await recusa(lote(c, aplicacao))).toEqual({ codigo: '23505', restricao: 'entrega_um_pendente_por_aplicacao' })
      // Fora dos dois índices: quantos rejeitados e quantos substituídos houver.
      await lote(c, aplicacao, { estado: 'rejeitada' })
      await lote(c, aplicacao, { estado: 'rejeitada' })
      await loteSubstituido(c, aplicacao)
      await loteSubstituido(c, aplicacao)
      const { rows } = await cliente.query<{ estado: string; total: string }>('select estado, count(*) as total from entrega where atividade_aplicada_id = $1 group by estado order by estado', [aplicacao])
      expect(rows).toEqual([
        { estado: 'aprovada', total: '1' },
        { estado: 'pendente', total: '1' },
        { estado: 'rejeitada', total: '2' },
        { estado: 'substituida', total: '2' },
      ])
      // Outra aplicação da mesma escola tem os seus.
      const outra = await novaAplicacao(c)
      await expect(loteAprovado(c, outra)).resolves.toMatch(/^[0-9a-f-]{36}$/)
      await expect(lote(c, outra)).resolves.toMatch(/^[0-9a-f-]{36}$/)
    })

    it('o estado substituida aceita só com quem aprovou e quando; sem eles, ou com estado fora da lista, o banco recusa', async () => {
      const c = await novoCenario()
      const aplicacao = await novaAplicacao(c)
      expect(await recusa(lote(c, aplicacao, { estado: 'substituida', decidida_por: null, decidida_em: null }))).toEqual({ codigo: '23514', restricao: 'entrega_decisao_registrada' })
      expect(await recusa(lote(c, aplicacao, { estado: 'substituida', decidida_em: null }))).toEqual({ codigo: '23514', restricao: 'entrega_decisao_registrada' })
      expect(await recusa(lote(c, aplicacao, { estado: 'anulada' }))).toEqual({ codigo: '23514', restricao: 'entrega_estado_valido' })
      await expect(loteSubstituido(c, aplicacao)).resolves.toMatch(/^[0-9a-f-]{36}$/)
    })

    it('o lote substituida só existe com o registro da validação, como o aprovado (D56): sem ele o banco recusa no insert e no update a partir de pendente, e com ele passa', async () => {
      const c = await novoCenario()
      const aplicacao = await novaAplicacao(c)
      const semValidacao = { codigo: '23514', restricao: 'entrega_lote_aprovado_com_validacao' }
      // O insert direto, fora de transação: o gatilho adiado confere no fim do comando.
      expect(await recusa(lote(c, aplicacao, { estado: 'substituida' }))).toEqual(semValidacao)
      // O update a partir do pendente, que é como a aprovação do recorrigido o gravaria.
      const pendente = await lote(c, aplicacao)
      expect(await recusa(cliente.query("update entrega set estado = 'substituida', decidida_por = $3, decidida_em = now() where escola_id = $1 and id = $2", [c.escolaId, pendente, c.professorId]))).toEqual(semValidacao)
      const { rows: antes } = await cliente.query<{ estado: string }>('select estado from entrega where id = $1', [pendente])
      expect(antes).toEqual([{ estado: 'pendente' }])
      // Com a validação na mesma transação, o insert e o update passam.
      await expect(loteSubstituido(c, aplicacao)).resolves.toMatch(/^[0-9a-f-]{36}$/)
      await cliente.query('begin')
      await cliente.query("update entrega set estado = 'substituida', decidida_por = $3, decidida_em = now() where escola_id = $1 and id = $2", [c.escolaId, pendente, c.professorId])
      await validacaoDoLote(c, pendente, aplicacao)
      await cliente.query('commit')
      const { rows: depois } = await cliente.query<{ estado: string }>('select estado from entrega where id = $1', [pendente])
      expect(depois).toEqual([{ estado: 'substituida' }])
    })

    it('o gabarito e o substitui_id só no lote de correção: a versão adaptada com qualquer um é recusada, e o lote com os dois passa', async () => {
      const c = await novoCenario()
      const aplicacao = await novaAplicacao(c)
      const anterior = await loteAprovado(c, aplicacao)
      const adaptada = await id(
        `insert into artefato (escola_id, ano_letivo_id, turma_id, disciplina_id, tipo, titulo, conteudo, criado_por, origem_id) values ($1, $2, $3, $4, 'atividade_objetiva', 'Adaptada', '{"tipo":"atividade_objetiva","questoes":[],"adaptacao":{"tipos":["fonte_ampliada"]}}'::jsonb, $5, $6) returning id`,
        [c.escolaId, c.anoLetivoId, c.turmaId, c.disciplinaId, c.professorId, await novoArtefato(c)],
      )
      const daAdaptacao = (ajuste: Record<string, unknown>) =>
        inserir('entrega', { escola_id: c.escolaId, ano_letivo_id: c.anoLetivoId, turma_id: c.turmaId, funcao: 'adaptacao', tipo: 'versao_adaptada', artefato_id: adaptada, ...ajuste })
      expect(await recusa(daAdaptacao({ gabarito: [0, 1, 2] }))).toEqual({ codigo: '23514', restricao: 'entrega_gabarito_so_no_lote' })
      expect(await recusa(daAdaptacao({ substitui_id: anterior }))).toEqual({ codigo: '23514', restricao: 'entrega_substitui_so_no_lote' })
      // A versão adaptada sem nenhum dos dois passa: os dois checks só recusam o que está no tipo errado.
      await expect(daAdaptacao({})).resolves.toMatch(/^[0-9a-f-]{36}$/)
      await expect(lote(c, aplicacao, { gabarito: [0, 1, 2], substitui_id: anterior })).resolves.toMatch(/^[0-9a-f-]{36}$/)
      const { rows } = await cliente.query<{ gabarito: number[] }>('select gabarito from entrega where atividade_aplicada_id = $1 and substitui_id = $2', [aplicacao, anterior])
      expect(rows).toEqual([{ gabarito: [0, 1, 2] }])
    })

    it('o substitui_id aponta um lote da mesma escola e da mesma aplicação: o de outra aplicação e o de outra escola são recusados, e o da aplicação certa passa', async () => {
      const c = await novoCenario()
      const aplicacao = await novaAplicacao(c)
      const doutraAplicacao = await loteAprovado(c, await novaAplicacao(c))
      const b = await novoCenario()
      const deOutraEscola = await loteAprovado(b, await novaAplicacao(b))
      const daAplicacao = await loteAprovado(c, aplicacao)
      expect(await recusa(lote(c, aplicacao, { substitui_id: doutraAplicacao }))).toEqual({ codigo: '23503', restricao: 'entrega_substitui_da_aplicacao_fk' })
      // O de outra escola é recusado também pela aplicação, que é de outra escola: o `escola_id` da FK não se isola sozinho, porque o id é um UUID que nenhuma outra escola repete (regra 10, item 7) e a linha que
      // acertasse a aplicação da escola B e errasse só a escola não existe. O `escola_id` está na FK porque a escola entra em toda chave composta da casa; a recusa que o caso prova é a de quem aponta para fora.
      expect(await recusa(lote(c, aplicacao, { substitui_id: deOutraEscola }))).toEqual({ codigo: '23503', restricao: 'entrega_substitui_da_aplicacao_fk' })
      await expect(lote(c, aplicacao, { substitui_id: daAplicacao })).resolves.toMatch(/^[0-9a-f-]{36}$/)
    })
  })

  describe('o gabarito corrigido', () => {
    it('a questão vai de 1 a 20 e a alternativa e a anterior, de 0 a 3: os dois lados de cada limite', async () => {
      const c = await novoCenario()
      const artefatoId = await novoArtefato(c)
      for (const questao of [0, 21]) expect(await recusa(gabarito(c, artefatoId, { questao })), `questão ${String(questao)}`).toEqual({ codigo: '23514', restricao: 'gabarito_corrigido_questao_valida' })
      for (const alternativa of [-1, 4]) expect(await recusa(gabarito(c, artefatoId, { alternativa })), `alternativa ${String(alternativa)}`).toEqual({ codigo: '23514', restricao: 'gabarito_corrigido_alternativa_valida' })
      for (const anterior of [-1, 4]) expect(await recusa(gabarito(c, artefatoId, { anterior })), `anterior ${String(anterior)}`).toEqual({ codigo: '23514', restricao: 'gabarito_corrigido_anterior_valido' })
      for (const [questao, alternativa, anterior] of [
        [1, 0, 3],
        [20, 3, 0],
      ] as const) {
        await expect(gabarito(c, artefatoId, { questao, alternativa, anterior })).resolves.toMatch(/^[0-9a-f-]{36}$/)
      }
    })

    it('quem corrige é professor ou coordenação da escola: o aluno e a pessoa de outra escola são recusados; o professor e a coordenação passam', async () => {
      const c = await novoCenario()
      const artefatoId = await novoArtefato(c)
      const b = await novoCenario()
      const recusado = { codigo: '23503', restricao: 'gabarito_corrigido_corrigido_por_da_escola_fk' }
      expect(await recusa(gabarito(c, artefatoId, { corrigido_por: c.alunoId }))).toEqual(recusado)
      expect(await recusa(gabarito(c, artefatoId, { corrigido_por: b.professorId }))).toEqual(recusado)
      await expect(gabarito(c, artefatoId, { corrigido_por: c.professorId })).resolves.toMatch(/^[0-9a-f-]{36}$/)
      await expect(gabarito(c, artefatoId, { corrigido_por: await novoUsuario(c.escolaId, 'coordenador') })).resolves.toMatch(/^[0-9a-f-]{36}$/)
    })

    it('o artefato é da escola e do ano da linha: o de outra escola e o de outro ano da mesma escola são recusados, e o da escola e do ano certos passa', async () => {
      const c = await novoCenario()
      const b = await novoCenario()
      const deB = await novoArtefato(b)
      const recusado = { codigo: '23503', restricao: 'gabarito_corrigido_artefato_do_ano_da_escola_fk' }
      // O de outra escola é recusado também pelo ano, que é de outra escola: o id é um UUID que nenhuma outra escola repete, e o `escola_id` da FK não se isola sozinho.
      expect(await recusa(gabarito(c, deB))).toEqual(recusado)
      // O de outro ano da mesma escola: a escola e o id existem, e só o ano da linha (o do cenário) difere do do artefato. É o que a virada de ano letivo exige (regra 10, item 2).
      expect(await recusa(gabarito(c, await artefatoDeOutroAno(c)))).toEqual(recusado)
      await expect(gabarito(c, await novoArtefato(c))).resolves.toMatch(/^[0-9a-f-]{36}$/)
    })
  })

  describe('a contestação de questão', () => {
    it('a aceita sem gabarito corrigido e a recusada sem justificativa são recusadas, e a aberta com um dos dois também; a aceita ligada e a recusada com justificativa passam', async () => {
      const c = await novoCenario()
      const aplicacao = await novaAplicacao(c)
      await novaTentativa(c, aplicacao)
      const corrigido = await gabarito(c, await novoArtefato(c))
      expect(await recusa(contestacao(c, aplicacao, { estado: 'aceita', ...DECIDIDA(c) }))).toEqual({ codigo: '23514', restricao: 'contestacao_de_questao_aceita_com_gabarito' })
      expect(await recusa(contestacao(c, aplicacao, { estado: 'recusada', ...DECIDIDA(c) }))).toEqual({ codigo: '23514', restricao: 'contestacao_de_questao_recusada_com_justificativa' })
      expect(await recusa(contestacao(c, aplicacao, { gabarito_corrigido_id: corrigido }))).toEqual({ codigo: '23514', restricao: 'contestacao_de_questao_aceita_com_gabarito' })
      expect(await recusa(contestacao(c, aplicacao, { justificativa: 'A resposta certa é a do gabarito.' }))).toEqual({ codigo: '23514', restricao: 'contestacao_de_questao_recusada_com_justificativa' })
      await expect(contestacao(c, aplicacao, { questao: 4 })).resolves.toMatch(/^[0-9a-f-]{36}$/)
      await expect(contestacao(c, aplicacao, { questao: 5, ...ACEITA(c, corrigido) })).resolves.toMatch(/^[0-9a-f-]{36}$/)
      await expect(contestacao(c, aplicacao, { questao: 6, ...RECUSADA(c, 'A resposta certa é a do gabarito.') })).resolves.toMatch(/^[0-9a-f-]{36}$/)
    })

    it('a decisão registrada: a aberta não tem quem decidiu nem data, e a decidida tem os dois; o estado fora da lista é recusado', async () => {
      const c = await novoCenario()
      const aplicacao = await novaAplicacao(c)
      await novaTentativa(c, aplicacao)
      const corrigido = await gabarito(c, await novoArtefato(c))
      const decisao = { codigo: '23514', restricao: 'contestacao_de_questao_decisao_registrada' }
      expect(await recusa(contestacao(c, aplicacao, DECIDIDA(c)))).toEqual(decisao)
      expect(await recusa(contestacao(c, aplicacao, { ...ACEITA(c, corrigido), decidida_por: null }))).toEqual(decisao)
      expect(await recusa(contestacao(c, aplicacao, { ...ACEITA(c, corrigido), decidida_em: null }))).toEqual(decisao)
      expect(await recusa(contestacao(c, aplicacao, { estado: 'cancelada', ...DECIDIDA(c) }))).toEqual({ codigo: '23514', restricao: 'contestacao_de_questao_estado_valido' })
    })

    it('a justificativa tem de 8 a 500 caracteres, sem contar os espaços das pontas: 7 e 501 são recusados, 8 e 500 passam', async () => {
      const c = await novoCenario()
      const aplicacao = await novaAplicacao(c)
      await novaTentativa(c, aplicacao)
      const limite = { codigo: '23514', restricao: 'contestacao_de_questao_justificativa_preenchida' }
      expect(await recusa(contestacao(c, aplicacao, RECUSADA(c, 'a'.repeat(7))))).toEqual(limite)
      expect(await recusa(contestacao(c, aplicacao, RECUSADA(c, `   ${'a'.repeat(7)}   `)))).toEqual(limite)
      expect(await recusa(contestacao(c, aplicacao, RECUSADA(c, 'a'.repeat(501))))).toEqual(limite)
      await expect(contestacao(c, aplicacao, { questao: 1, ...RECUSADA(c, 'a'.repeat(8)) })).resolves.toMatch(/^[0-9a-f-]{36}$/)
      await expect(contestacao(c, aplicacao, { questao: 2, ...RECUSADA(c, 'a'.repeat(500)) })).resolves.toMatch(/^[0-9a-f-]{36}$/)
    })

    it('a questão vai de 1 a 20 e a alternativa, de 0 a 3', async () => {
      const c = await novoCenario()
      const aplicacao = await novaAplicacao(c)
      await novaTentativa(c, aplicacao)
      for (const questao of [0, 21]) expect(await recusa(contestacao(c, aplicacao, { questao })), `questão ${String(questao)}`).toEqual({ codigo: '23514', restricao: 'contestacao_de_questao_questao_valida' })
      for (const alternativa of [-1, 4]) expect(await recusa(contestacao(c, aplicacao, { alternativa })), `alternativa ${String(alternativa)}`).toEqual({ codigo: '23514', restricao: 'contestacao_de_questao_alternativa_valida' })
      await expect(contestacao(c, aplicacao, { questao: 1, alternativa: 0 })).resolves.toMatch(/^[0-9a-f-]{36}$/)
      await expect(contestacao(c, aplicacao, { questao: 20, alternativa: 3 })).resolves.toMatch(/^[0-9a-f-]{36}$/)
    })

    it('uma por aluno, aplicação e questão: a segunda do mesmo aluno na mesma questão dá 23505, e outra questão, outro aluno e outra aplicação passam', async () => {
      const c = await novoCenario()
      const aplicacao = await novaAplicacao(c)
      await novaTentativa(c, aplicacao)
      const colega = await novoUsuario(c.escolaId, 'aluno')
      await novaTentativa(c, aplicacao, colega)
      const outraAplicacao = await novaAplicacao(c)
      await novaTentativa(c, outraAplicacao)
      await contestacao(c, aplicacao, { questao: 3 })
      expect(await recusa(contestacao(c, aplicacao, { questao: 3, alternativa: 1 }))).toEqual({ codigo: '23505', restricao: 'contestacao_de_questao_uma_por_aluno_na_questao' })
      await expect(contestacao(c, aplicacao, { questao: 4 })).resolves.toMatch(/^[0-9a-f-]{36}$/)
      await expect(contestacao(c, aplicacao, { questao: 3, aluno_id: colega })).resolves.toMatch(/^[0-9a-f-]{36}$/)
      await expect(contestacao(c, outraAplicacao, { questao: 3 })).resolves.toMatch(/^[0-9a-f-]{36}$/)
    })

    it('a tentativa do aluno na aplicação é obrigatória, e o gabarito corrigido é da escola e do ano: o de outra escola é recusado, e na escola certa passa', async () => {
      const c = await novoCenario()
      const aplicacao = await novaAplicacao(c)
      expect(await recusa(contestacao(c, aplicacao))).toEqual({ codigo: '23503', restricao: 'contestacao_de_questao_tentativa_fk' })
      await novaTentativa(c, aplicacao)
      const b = await novoCenario()
      const deB = await gabarito(b, await novoArtefato(b))
      expect(await recusa(contestacao(c, aplicacao, ACEITA(c, deB)))).toEqual({ codigo: '23503', restricao: 'contestacao_de_questao_gabarito_corrigido_fk' })
      await expect(contestacao(c, aplicacao, ACEITA(c, await gabarito(c, await novoArtefato(c))))).resolves.toMatch(/^[0-9a-f-]{36}$/)
    })

    it('quem decide é professor ou coordenação da escola: o aluno e a pessoa de outra escola são recusados, e a aberta, sem autor, passa', async () => {
      const c = await novoCenario()
      const aplicacao = await novaAplicacao(c)
      await novaTentativa(c, aplicacao)
      const b = await novoCenario()
      const recusado = { codigo: '23503', restricao: 'contestacao_de_questao_decidida_por_da_escola_fk' }
      const recusada = (decididaPor: string, questao: number) => contestacao(c, aplicacao, { questao, ...RECUSADA(c, 'A resposta certa é a do gabarito.'), decidida_por: decididaPor })
      expect(await recusa(recusada(c.alunoId, 1))).toEqual(recusado)
      expect(await recusa(recusada(b.professorId, 1))).toEqual(recusado)
      await expect(recusada(c.professorId, 1)).resolves.toMatch(/^[0-9a-f-]{36}$/)
      await expect(contestacao(c, aplicacao, { questao: 2 })).resolves.toMatch(/^[0-9a-f-]{36}$/)
    })

    it('a aceita é assinada por quem fez a correção ligada, desde a 0074: outro professor da escola, o registro de outro autor e a troca só do registro dão 23514; quem corrigiu passa', async () => {
      const c = await novoCenario()
      const aplicacao = await novaAplicacao(c)
      await novaTentativa(c, aplicacao)
      const artefatoId = await novoArtefato(c)
      const colega = await novoUsuario(c.escolaId, 'professor')
      const doProfessor = await gabarito(c, artefatoId)
      const doColega = await gabarito(c, artefatoId, { questao: 4, corrigido_por: colega })
      const recusado = { codigo: '23514', restricao: 'contestacao_de_questao_aceita_pelo_autor_da_correcao' }
      // O colega é da equipe da escola: o que o recusa é não ter sido ele a corrigir.
      expect(await recusa(contestacao(c, aplicacao, { ...ACEITA(c, doProfessor), decidida_por: colega }))).toEqual(recusado)
      // O professor corrigiu um registro, mas não o que a linha liga.
      expect(await recusa(contestacao(c, aplicacao, ACEITA(c, doColega)))).toEqual(recusado)
      const aceita = await contestacao(c, aplicacao, ACEITA(c, doProfessor))
      expect(await recusa(cliente.query('update contestacao_de_questao set decidida_por = $2 where id = $1', [aceita, colega]))).toEqual(recusado)
      expect(await recusa(cliente.query('update contestacao_de_questao set gabarito_corrigido_id = $2 where id = $1', [aceita, doColega]))).toEqual(recusado)
      // A aberta que passa a aceita (a correção do gabarito) também é conferida, e a assinada por quem corrigiu entra.
      const aberta = await contestacao(c, aplicacao, { questao: 4 })
      const aceitar = (decididaPor: string) => cliente.query("update contestacao_de_questao set estado = 'aceita', decidida_por = $2, decidida_em = now(), gabarito_corrigido_id = $3 where id = $1", [aberta, decididaPor, doColega])
      expect(await recusa(aceitar(c.professorId))).toEqual(recusado)
      await expect(aceitar(colega)).resolves.toMatchObject({ rowCount: 1 })
    })

    it('o autor da correção que saiu do cadastro continua assinando a aceita, desde a 0074; a recusada assinada por ele, não', async () => {
      const c = await novoCenario()
      const aplicacao = await novaAplicacao(c)
      await novaTentativa(c, aplicacao)
      const eliminado = await novoUsuario(c.escolaId, 'professor')
      const dele = await gabarito(c, await novoArtefato(c), { corrigido_por: eliminado })
      await cliente.query('delete from usuario where escola_id = $1 and id = $2', [c.escolaId, eliminado])
      await expect(contestacao(c, aplicacao, { questao: 1, ...ACEITA(c, dele), decidida_por: eliminado })).resolves.toMatch(/^[0-9a-f-]{36}$/)
      expect(await recusa(contestacao(c, aplicacao, { questao: 2, ...RECUSADA(c, 'A resposta certa é a do gabarito.'), decidida_por: eliminado }))).toEqual({ codigo: '23503', restricao: 'contestacao_de_questao_decidida_por_da_escola_fk' })
    })

    it('apagar a tentativa leva a contestação, e a de outro aluno na mesma aplicação fica', async () => {
      const c = await novoCenario()
      const aplicacao = await novaAplicacao(c)
      await novaTentativa(c, aplicacao)
      const colega = await novoUsuario(c.escolaId, 'aluno')
      await novaTentativa(c, aplicacao, colega)
      await contestacao(c, aplicacao)
      await contestacao(c, aplicacao, { aluno_id: colega })
      await cliente.query('delete from tentativa_atividade where escola_id = $1 and atividade_aplicada_id = $2 and aluno_id = $3', [c.escolaId, aplicacao, c.alunoId])
      const { rows } = await cliente.query<{ aluno_id: string }>('select aluno_id from contestacao_de_questao where atividade_aplicada_id = $1', [aplicacao])
      expect(rows).toEqual([{ aluno_id: colega }])
    })
  })
})
