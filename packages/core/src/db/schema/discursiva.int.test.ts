import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { getTableName } from 'drizzle-orm'
import { getTableConfig, PgDialect, type PgTable } from 'drizzle-orm/pg-core'
import pg from 'pg'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { urlDoBancoDeTeste } from '../../../../../tools/testes/integracao.setup.ts'
import { createLogger } from '../../log/logger.js'
import { migrate, PASTA_MIGRACOES } from '../migrate.js'
import { atividadeAplicada } from './atividade-aplicada.js'
import { correcao } from './correcao.js'
import { correcaoDiscursiva, respostaDiscursiva } from './discursiva.js'
import { validacaoDoLote } from './validacao-do-lote.js'

/**
 * As invariantes da discursiva e da redação (migration 0075, discursiva-e-redacao 1.0; a do papel, 0077, assistente-e-papel-na-discursiva 1.0), provadas no banco, por fora do código: é o que segura um insert escrito à mão, um job ou um repository que esqueça a regra. O juízo
 * sobre o texto do aluno é de uma pessoa da equipe (D55), a versão aprovada não muda, o lote não se valida com discursiva por corrigir (D56), e tudo sai com a tentativa.
 */
describe('a discursiva e a redação no banco: o que a migration 0075 recusa', () => {
  /** Um banco só deste arquivo, construído pelas migrations da pasta **agora**: o que se muda na 0075 alcança os casos, e eles ficam vermelhos se uma restrição ou um gatilho dela some ou muda. */
  const nomeDoBanco = `discursiva_${String(Date.now())}`
  const urlDoScratch = new URL(urlDoBancoDeTeste())
  urlDoScratch.pathname = `/${nomeDoBanco}`
  const administrador = new pg.Client({ connectionString: urlDoBancoDeTeste() })
  const cliente = new pg.Client({ connectionString: urlDoScratch.toString() })
  /** A segunda conexão, para o que se prova em concorrência. */
  const outro = new pg.Client({ connectionString: urlDoScratch.toString() })

  interface Cenario {
    escolaId: string
    anoLetivoId: string
    turmaId: string
    disciplinaId: string
    professorId: string
    coordenadorId: string
    alunoId: string
    colegaId: string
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
    const contaId = papel === 'aluno' ? null : await id('insert into conta (email) values ($1) returning id', [`discursiva-${randomUUID()}@educa.invalid`])
    return id("insert into usuario (escola_id, conta_id, papel, nome) values ($1, $2, $3, 'Pessoa sintética') returning id", [escolaId, contaId, papel])
  }

  async function novoCenario(): Promise<Cenario> {
    const redeId = await id("insert into rede (nome, tipo) values ('Rede sintética da discursiva', 'independente') returning id", [])
    const escolaId = await id("insert into escola (rede_id, nome, slug) values ($1, 'Escola sintética da discursiva', $2) returning id", [redeId, `discursiva-${randomUUID()}`])
    const anoLetivoId = await id("insert into ano_letivo (escola_id, ano, inicio, fim, situacao) values ($1, 2026, '2026-02-01', '2026-12-15', 'em_curso') returning id", [escolaId])
    const serieId = await id("insert into serie (escola_id, etapa, ano) values ($1, 'em', 2) returning id", [escolaId])
    const turmaId = await id("insert into turma (escola_id, ano_letivo_id, serie_id, nome) values ($1, $2, $3, '2ºB') returning id", [escolaId, anoLetivoId, serieId])
    const disciplinaId = await id("insert into disciplina (escola_id, nome) values ($1, 'Português') returning id", [escolaId])
    return {
      escolaId,
      anoLetivoId,
      turmaId,
      disciplinaId,
      professorId: await novoUsuario(escolaId, 'professor'),
      coordenadorId: await novoUsuario(escolaId, 'coordenador'),
      alunoId: await novoUsuario(escolaId, 'aluno'),
      colegaId: await novoUsuario(escolaId, 'aluno'),
    }
  }

  function inserir(tabela: string, linha: Record<string, unknown>) {
    const colunas = Object.keys(linha)
    return cliente.query<{ id: string }>(`insert into ${tabela} (${colunas.join(', ')}) values (${colunas.map((_, i) => `$${String(i + 1)}`).join(', ')}) returning id`, Object.values(linha))
  }

  const inserido = async (tabela: string, linha: Record<string, unknown>): Promise<string> => (await inserir(tabela, linha)).rows[0]?.id ?? ''

  const tentativa = (c: Cenario, aplicacao: string, alunoId: string) => inserir('tentativa_atividade', { escola_id: c.escolaId, ano_letivo_id: c.anoLetivoId, atividade_aplicada_id: aplicacao, aluno_id: alunoId })

  /** Uma aplicação com a tentativa dos alunos pedidos (por padrão, o aluno e o colega). */
  async function aplicacaoCom(c: Cenario, alunos: readonly string[] = [c.alunoId, c.colegaId]): Promise<string> {
    const artefatoId = await id(
      `insert into artefato (escola_id, ano_letivo_id, turma_id, disciplina_id, tipo, titulo, conteudo, criado_por) values ($1, $2, $3, $4, 'atividade_objetiva', 'Redação sintética', '{"tipo":"atividade_objetiva","questoes":[]}'::jsonb, $5) returning id`,
      [c.escolaId, c.anoLetivoId, c.turmaId, c.disciplinaId, c.professorId],
    )
    const aplicacao = await inserido('atividade_aplicada', { escola_id: c.escolaId, ano_letivo_id: c.anoLetivoId, turma_id: c.turmaId, artefato_id: artefatoId, avaliativa: false, aplicada_por: c.professorId })
    for (const alunoId of alunos) await tentativa(c, aplicacao, alunoId)
    return aplicacao
  }

  const resposta = (c: Cenario, aplicacao: string, ajuste: Record<string, unknown> = {}) =>
    inserir('resposta_discursiva', { escola_id: c.escolaId, ano_letivo_id: c.anoLetivoId, atividade_aplicada_id: aplicacao, aluno_id: c.alunoId, numero: 1, texto: 'Resposta sintética do aluno.', ...ajuste })

  const linhaDaCorrecao = (c: Cenario, aplicacao: string, ajuste: Record<string, unknown> = {}) => ({
    escola_id: c.escolaId,
    ano_letivo_id: c.anoLetivoId,
    atividade_aplicada_id: aplicacao,
    aluno_id: c.alunoId,
    numero: 1,
    versao: 1,
    niveis: [1, 0],
    devolutiva: 'Devolutiva sintética da professora.',
    cega: true,
    corrigida_por: c.professorId,
    ...ajuste,
  })

  const corrigir = (c: Cenario, aplicacao: string, ajuste: Record<string, unknown> = {}) => inserir('correcao_discursiva', linhaDaCorrecao(c, aplicacao, ajuste))
  const corrigida = (c: Cenario, aplicacao: string, ajuste: Record<string, unknown> = {}) => inserido('correcao_discursiva', linhaDaCorrecao(c, aplicacao, ajuste))
  const APROVADA = { aprovada_em: '2026-12-04T12:00:00Z' }

  /** O lote de correção da aplicação, com a correção objetiva (`total = 0`, a atividade só discursiva) de cada aluno pedido. */
  async function lote(c: Cenario, aplicacao: string, alunos: readonly string[] = [c.alunoId, c.colegaId]): Promise<string> {
    const entregaId = await inserido('entrega', { escola_id: c.escolaId, ano_letivo_id: c.anoLetivoId, turma_id: c.turmaId, funcao: 'correcao_de_objetiva', tipo: 'lote_de_correcao', atividade_aplicada_id: aplicacao })
    for (const alunoId of alunos) await correcaoDoLote(c, aplicacao, entregaId, { aluno_id: alunoId })
    return entregaId
  }

  const correcaoDoLote = (c: Cenario, aplicacao: string, entregaId: string, ajuste: Record<string, unknown> = {}) =>
    inserir('correcao', { escola_id: c.escolaId, ano_letivo_id: c.anoLetivoId, entrega_id: entregaId, atividade_aplicada_id: aplicacao, aluno_id: c.alunoId, acertos: 0, total: 0, em_branco: 0, por_habilidade: '[]', ...ajuste })

  const rejeitar = (c: Cenario, entregaId: string) =>
    cliente.query("update entrega set estado = 'rejeitada', decidida_por = $2, decidida_em = now(), justificativa = 'Rejeitado para corrigir de novo' where id = $1", [entregaId, c.professorId])

  const SQL_DA_VALIDACAO = `insert into validacao_do_lote (escola_id, ano_letivo_id, entrega_id, atividade_aplicada_id, apresentado, aberto, confirmada_por)
    values ($1, $2, $3, $4, '{"resumo":{},"destaques":[]}', '[]', $5) returning id`
  const validar = (c: Cenario, aplicacao: string, entregaId: string) => cliente.query<{ id: string }>(SQL_DA_VALIDACAO, [c.escolaId, c.anoLetivoId, entregaId, aplicacao, c.professorId])
  const validacao = async (c: Cenario, aplicacao: string, entregaId: string): Promise<string> => (await validar(c, aplicacao, entregaId)).rows[0]?.id ?? ''

  /** Uma prova no papel com `objetivas` e `discursivas` no artefato e a tentativa dos alunos pedidos: a tentativa do papel é a que a leitura ou o lançamento criam. */
  async function aplicacaoNoPapel(c: Cenario, itens: { objetivas: number; discursivas?: number }, alunos: readonly string[] = [c.alunoId, c.colegaId]): Promise<string> {
    const vazias = (quantas: number) => Array.from({ length: quantas }, () => ({}))
    const conteudo = { tipo: 'atividade_objetiva', questoes: vazias(itens.objetivas), ...(itens.discursivas === undefined ? {} : { discursivas: vazias(itens.discursivas) }) }
    const artefatoId = await id(
      `insert into artefato (escola_id, ano_letivo_id, turma_id, disciplina_id, tipo, titulo, conteudo, criado_por) values ($1, $2, $3, $4, 'atividade_objetiva', 'Prova sintética', $5, $6) returning id`,
      [c.escolaId, c.anoLetivoId, c.turmaId, c.disciplinaId, JSON.stringify(conteudo), c.professorId],
    )
    const aplicacao = await inserido('atividade_aplicada', {
      escola_id: c.escolaId, ano_letivo_id: c.anoLetivoId, turma_id: c.turmaId, artefato_id: artefatoId, avaliativa: true, aplicada_por: c.professorId, modo: 'papel_foto', versoes: 1,
      abre_em: '2026-12-04T11:00:00Z', fecha_em: '2026-12-04T12:00:00Z',
    })
    for (const alunoId of alunos) {
      await inserir('tentativa_atividade', { escola_id: c.escolaId, ano_letivo_id: c.anoLetivoId, atividade_aplicada_id: aplicacao, aluno_id: alunoId, envio: 'papel', iniciada_em: '2026-12-04T11:00:00Z', enviada_em: '2026-12-04T11:00:00Z' })
    }
    return aplicacao
  }

  /** Espera a consulta que casa `padrao` parar numa trava deste banco, ou `terminou` ficar verdadeiro, sem esperar pelo relógio. */
  async function atePararNaTravaOuTerminar(padrao: string, terminou: () => boolean): Promise<void> {
    const prazo = performance.now() + 15_000
    for (;;) {
      if (terminou()) return
      const { rows } = await administrador.query("select 1 from pg_stat_activity where datname = $1 and wait_event_type = 'Lock' and query ilike $2", [nomeDoBanco, padrao])
      if (rows.length > 0) return
      if (performance.now() > prazo) throw new Error(`nada parou na trava nem terminou: ${padrao}`)
      await new Promise((pronto) => setTimeout(pronto, 20))
    }
  }

  const restantes = async (tabela: string, aplicacao: string): Promise<Array<{ aluno_id: string }>> =>
    (await cliente.query<{ aluno_id: string }>(`select aluno_id from ${tabela} where atividade_aplicada_id = $1 order by aluno_id`, [aplicacao])).rows

  beforeAll(async () => {
    await administrador.connect()
    await administrador.query(`create database ${nomeDoBanco}`)
    await migrate({ url: urlDoScratch.toString(), timeoutConexaoMs: 5_000, timeoutConsultaMs: 120_000 }, createLogger({ servico: 'migrar-discursiva-teste', nivel: 'silent' }))
    await cliente.connect()
    await outro.connect()
  }, 180_000)

  afterAll(async () => {
    await cliente.end()
    await outro.end()
    await administrador.query(`drop database if exists ${nomeDoBanco} with (force)`)
    await administrador.end()
  })

  describe('o schema do Drizzle e a migration 0075 dizem o mesmo', () => {
    const migration = readFileSync(join(PASTA_MIGRACOES, '0075_discursiva_e_redacao.sql'), 'utf8')
    const dialeto = new PgDialect({ casing: 'snake_case' })
    const texto = (valor: unknown): string => dialeto.sqlToQuery(valor as never).sql
    const tabelas: PgTable[] = [respostaDiscursiva, correcaoDiscursiva, atividadeAplicada, correcao, validacaoDoLote]
    const emSnake = (nome: string): string => nome.replace(/[A-Z]/g, (letra) => `_${letra.toLowerCase()}`)

    it('cada check que a migration cria está no schema com a mesma expressão', () => {
      const criados = [...migration.matchAll(/CONSTRAINT "([a-z0-9_]+)" CHECK \(/g)].map((achado) => achado[1] as string).sort()
      expect(criados).toEqual(['atividade_aplicada_semente_presente', 'correcao_contagem_valida', 'correcao_discursiva_devolutiva_valida', 'correcao_discursiva_numero_valido', 'resposta_discursiva_numero_valido', 'resposta_discursiva_texto_valido'])
      const novosNoSchema = tabelas.flatMap((tabela) => getTableConfig(tabela).checks).filter((check) => criados.includes(check.name))
      expect(novosNoSchema.map((check) => check.name).sort()).toEqual(criados)
      for (const check of novosNoSchema) expect(migration, check.name).toContain(`CONSTRAINT "${check.name}" CHECK (${texto(check.value)})`)
    })

    it('cada índice das tabelas novas está na migration com a mesma unicidade, as mesmas colunas e a mesma condição', () => {
      const indices = [respostaDiscursiva, correcaoDiscursiva].flatMap((tabela) => getTableConfig(tabela).indexes.map((indice) => ({ tabela: getTableName(tabela), ...indice.config })))
      expect(indices.map((config) => config.name).sort()).toEqual([...migration.matchAll(/INDEX "([a-z0-9_]+)"/g)].map((achado) => achado[1]).sort())
      for (const indice of indices) {
        const colunas = indice.columns.map((coluna) => ('name' in coluna ? `"${emSnake(String(coluna.name))}"` : texto(coluna))).join(',')
        const condicao = indice.where === undefined ? '' : ` WHERE ${texto(indice.where)}`
        const unico = indice.unique ? 'UNIQUE ' : ''
        expect(migration, indice.name).toContain(`CREATE ${unico}INDEX "${String(indice.name)}" ON "${indice.tabela}" USING btree (${colunas})${condicao};`)
      }
    })

    it('cada FK das tabelas novas, com o que faz ao apagar, e a unicidade nova da validação estão na migration como o schema as declara', () => {
      const lista = (colunas: ReadonlyArray<{ name: string }>): string => colunas.map((coluna) => `"${emSnake(coluna.name)}"`).join(',')
      const comandos = (padrao: RegExp): string[] => [...migration.matchAll(padrao)].map((achado) => achado[0]).sort()
      const chaves = [respostaDiscursiva, correcaoDiscursiva].flatMap((tabela) =>
        getTableConfig(tabela).foreignKeys.map((chave) => {
          const { columns, foreignColumns, foreignTable } = chave.reference()
          const alvo = `"public"."${getTableName(foreignTable)}"(${lista(foreignColumns)})`
          return `ALTER TABLE "${getTableName(tabela)}" ADD CONSTRAINT "${emSnake(chave.getName())}" FOREIGN KEY (${lista(columns)}) REFERENCES ${alvo} ON DELETE ${String(chave.onDelete)} ON UPDATE ${String(chave.onUpdate)};`
        }),
      )
      expect(chaves.sort()).toEqual(comandos(/ALTER TABLE "(?:resposta|correcao)_discursiva" ADD CONSTRAINT "[a-z0-9_]+" FOREIGN KEY [^;]+;/g))
      const unicas = getTableConfig(validacaoDoLote).uniqueConstraints.map((unica) => `ALTER TABLE "validacao_do_lote" ADD CONSTRAINT "${String(unica.getName())}" UNIQUE(${lista(unica.columns)});`)
      expect(unicas).toEqual(comandos(/ALTER TABLE "validacao_do_lote" ADD CONSTRAINT "[a-z0-9_]+" UNIQUE[^;]+;/g))
    })
  })

  it('pelo catálogo: cada tabela nova tem a FK da escola e a da tentativa, em cascata, e a correção, a da validação', async () => {
    const { rows } = await cliente.query<{ nome: string; ao_apagar: string }>(
      "select conname as nome, confdeltype as ao_apagar from pg_constraint where contype = 'f' and conrelid in ('resposta_discursiva'::regclass, 'correcao_discursiva'::regclass) order by conname",
    )
    expect(rows).toEqual([
      { nome: 'correcao_discursiva_escola_id_escola_id_fk', ao_apagar: 'a' },
      { nome: 'correcao_discursiva_tentativa_fk', ao_apagar: 'c' },
      { nome: 'correcao_discursiva_validacao_da_aplicacao_fk', ao_apagar: 'a' },
      { nome: 'resposta_discursiva_escola_id_escola_id_fk', ao_apagar: 'a' },
      { nome: 'resposta_discursiva_tentativa_fk', ao_apagar: 'c' },
    ])
  })

  describe('o texto do aluno', () => {
    it('o texto vai até 5.000 caracteres, contados como caracteres e não como bytes; 5.001 é recusado', async () => {
      const c = await novoCenario()
      const aplicacao = await aplicacaoCom(c)
      expect(await recusa(resposta(c, aplicacao, { texto: 'á'.repeat(5001) }))).toEqual({ codigo: '23514', restricao: 'resposta_discursiva_texto_valido' })
      await expect(resposta(c, aplicacao, { texto: 'á'.repeat(5000) })).resolves.toMatchObject({ rowCount: 1 })
    })

    it('o número vai de 1 a 20, na resposta e na correção: 0 e 21 são recusados', async () => {
      const c = await novoCenario()
      const aplicacao = await aplicacaoCom(c)
      for (const numero of [0, 21]) {
        expect(await recusa(resposta(c, aplicacao, { numero })), `resposta ${String(numero)}`).toEqual({ codigo: '23514', restricao: 'resposta_discursiva_numero_valido' })
        expect(await recusa(corrigir(c, aplicacao, { numero })), `correção ${String(numero)}`).toEqual({ codigo: '23514', restricao: 'correcao_discursiva_numero_valido' })
      }
      for (const numero of [1, 20]) {
        await expect(resposta(c, aplicacao, { numero })).resolves.toMatchObject({ rowCount: 1 })
        await expect(corrigir(c, aplicacao, { numero })).resolves.toMatchObject({ rowCount: 1 })
      }
    })

    it('a devolutiva vai até 3.000 caracteres e pode faltar; os níveis faltam na resposta em branco', async () => {
      const c = await novoCenario()
      const aplicacao = await aplicacaoCom(c)
      expect(await recusa(corrigir(c, aplicacao, { devolutiva: 'á'.repeat(3001) }))).toEqual({ codigo: '23514', restricao: 'correcao_discursiva_devolutiva_valida' })
      await expect(corrigir(c, aplicacao, { devolutiva: 'á'.repeat(3000) })).resolves.toMatchObject({ rowCount: 1 })
      await expect(corrigir(c, aplicacao, { numero: 2, devolutiva: null, niveis: null })).resolves.toMatchObject({ rowCount: 1 })
    })

    it('há uma linha de texto por aluno e número na aplicação; o número seguinte, o colega e outra aplicação passam', async () => {
      const c = await novoCenario()
      const [aplicacao, outraAplicacao] = [await aplicacaoCom(c), await aplicacaoCom(c)]
      await resposta(c, aplicacao)
      expect(await recusa(resposta(c, aplicacao))).toEqual({ codigo: '23505', restricao: 'resposta_discursiva_uma_por_numero' })
      for (const [onde, ajuste] of [[aplicacao, { numero: 2 }], [aplicacao, { aluno_id: c.colegaId }], [outraAplicacao, {}]] as const) await expect(resposta(c, onde, ajuste)).resolves.toMatchObject({ rowCount: 1 })
    })

    it('a resposta e a correção só existem sobre a tentativa do aluno na mesma escola: sem tentativa, ou com a escola trocada, são recusadas', async () => {
      const [c, deFora] = [await novoCenario(), await novoCenario()]
      const aplicacao = await aplicacaoCom(c, [c.alunoId])
      expect(await recusa(resposta(c, aplicacao, { aluno_id: c.colegaId }))).toEqual({ codigo: '23503', restricao: 'resposta_discursiva_tentativa_fk' })
      expect(await recusa(corrigir(c, aplicacao, { aluno_id: c.colegaId }))).toEqual({ codigo: '23503', restricao: 'correcao_discursiva_tentativa_fk' })
      expect(await recusa(resposta(c, aplicacao, { escola_id: deFora.escolaId }))).toEqual({ codigo: '23503', restricao: 'resposta_discursiva_tentativa_fk' })
      expect(await recusa(corrigir(c, aplicacao, { escola_id: deFora.escolaId, corrigida_por: deFora.professorId }))).toEqual({ codigo: '23503', restricao: 'correcao_discursiva_tentativa_fk' })
      await expect(resposta(c, aplicacao)).resolves.toMatchObject({ rowCount: 1 })
    })
  })

  describe('o juízo é de uma pessoa da equipe (D55)', () => {
    it('correção sem autor, com um aluno ou com o professor de outra escola é recusada, no insert e na troca do autor; o professor e a coordenação passam', async () => {
      const [c, deFora] = [await novoCenario(), await novoCenario()]
      const aplicacao = await aplicacaoCom(c)
      expect((await recusa(corrigir(c, aplicacao, { corrigida_por: null }))).codigo).toBe('23502')
      const semEquipe = { codigo: '23503', restricao: 'correcao_discursiva_corrigida_por_da_escola_fk' }
      expect(await recusa(corrigir(c, aplicacao, { corrigida_por: c.alunoId }))).toEqual(semEquipe)
      expect(await recusa(corrigir(c, aplicacao, { corrigida_por: deFora.professorId }))).toEqual(semEquipe)
      const doProfessor = await corrigida(c, aplicacao)
      await expect(corrigir(c, aplicacao, { numero: 2, corrigida_por: c.coordenadorId })).resolves.toMatchObject({ rowCount: 1 })
      expect(await recusa(cliente.query('update correcao_discursiva set corrigida_por = $2 where id = $1', [doProfessor, c.colegaId]))).toEqual(semEquipe)
    })
  })

  describe('as versões', () => {
    const IMUTAVEL = { codigo: '23514', restricao: 'correcao_discursiva_aprovada_imutavel' }

    it('a aprovada não muda nem sai enquanto a tentativa existe, nem para voltar a pendente; a pendente muda, é aprovada e sai', async () => {
      const c = await novoCenario()
      const aplicacao = await aplicacaoCom(c)
      const aprovada = await corrigida(c, aplicacao, APROVADA)
      expect(await recusa(cliente.query("update correcao_discursiva set devolutiva = 'Outra' where id = $1", [aprovada]))).toEqual(IMUTAVEL)
      expect(await recusa(cliente.query('update correcao_discursiva set aprovada_em = null where id = $1', [aprovada]))).toEqual(IMUTAVEL)
      expect(await recusa(cliente.query('delete from correcao_discursiva where id = $1', [aprovada]))).toEqual(IMUTAVEL)
      const pendente = await corrigida(c, aplicacao, { versao: 2 })
      expect((await cliente.query("update correcao_discursiva set devolutiva = 'Revista' where id = $1", [pendente])).rowCount).toBe(1)
      expect((await cliente.query('delete from correcao_discursiva where id = $1', [pendente])).rowCount).toBe(1)
      const outraPendente = await corrigida(c, aplicacao, { versao: 2 })
      expect((await cliente.query('update correcao_discursiva set aprovada_em = now() where id = $1', [outraPendente])).rowCount).toBe(1)
      const { rows } = await cliente.query('select versao, devolutiva from correcao_discursiva where atividade_aplicada_id = $1 order by versao', [aplicacao])
      expect(rows).toEqual([
        { versao: 1, devolutiva: 'Devolutiva sintética da professora.' },
        { versao: 2, devolutiva: 'Devolutiva sintética da professora.' },
      ])
    })

    it('apagar a tentativa leva o texto e as três versões, a aprovada também; as do colega e as do mesmo aluno em outra aplicação ficam', async () => {
      const c = await novoCenario()
      const [aplicacao, outraAplicacao] = [await aplicacaoCom(c), await aplicacaoCom(c)]
      for (const [onde, alunoId] of [[aplicacao, c.alunoId], [aplicacao, c.colegaId], [outraAplicacao, c.alunoId]] as const) {
        await resposta(c, onde, { aluno_id: alunoId })
        await corrigir(c, onde, { aluno_id: alunoId, ...APROVADA })
        await corrigir(c, onde, { aluno_id: alunoId, versao: 2, ...APROVADA })
        await corrigir(c, onde, { aluno_id: alunoId, versao: 3 })
      }
      expect((await cliente.query('delete from tentativa_atividade where atividade_aplicada_id = $1 and aluno_id = $2', [aplicacao, c.alunoId])).rowCount).toBe(1)
      expect(await restantes('resposta_discursiva', aplicacao)).toEqual([{ aluno_id: c.colegaId }])
      expect(await restantes('correcao_discursiva', aplicacao)).toEqual([{ aluno_id: c.colegaId }, { aluno_id: c.colegaId }, { aluno_id: c.colegaId }])
      expect(await restantes('resposta_discursiva', outraAplicacao)).toHaveLength(1)
      expect(await restantes('correcao_discursiva', outraAplicacao)).toHaveLength(3)
    })

    it('duas pendentes da mesma resposta não existem, nem gravadas ao mesmo tempo; duas aprovadas de versões diferentes e uma pendente convivem', async () => {
      const c = await novoCenario()
      const aplicacao = await aplicacaoCom(c)
      const linha = (versao: number) => linhaDaCorrecao(c, aplicacao, { versao })
      const gravar = (conexao: pg.Client, dados: Record<string, unknown>) =>
        conexao.query(`insert into correcao_discursiva (${Object.keys(dados).join(', ')}) values (${Object.keys(dados).map((_, i) => `$${String(i + 1)}`).join(', ')})`, Object.values(dados))
      const juntas = await Promise.allSettled([gravar(cliente, linha(1)), gravar(outro, linha(2))])
      expect(juntas.map((uma) => uma.status).sort()).toEqual(['fulfilled', 'rejected'])
      expect(juntas.flatMap((uma) => (uma.status === 'rejected' ? [(uma.reason as { code: string; constraint: string }).constraint] : []))).toEqual(['correcao_discursiva_uma_pendente'])
      expect(await recusa(corrigir(c, aplicacao, { versao: 3 }))).toEqual({ codigo: '23505', restricao: 'correcao_discursiva_uma_pendente' })
      for (const [numero, ajuste] of [[2, { versao: 1, ...APROVADA }], [2, { versao: 2, ...APROVADA }], [2, { versao: 3 }]] as const) await expect(corrigir(c, aplicacao, { numero, ...ajuste })).resolves.toMatchObject({ rowCount: 1 })
      // A pendente do colega no mesmo número é outra resposta.
      await expect(corrigir(c, aplicacao, { numero: 2, aluno_id: c.colegaId })).resolves.toMatchObject({ rowCount: 1 })
    })

    it('a versão é uma só por resposta, aprovada ou pendente', async () => {
      const c = await novoCenario()
      const aplicacao = await aplicacaoCom(c)
      await corrigir(c, aplicacao, APROVADA)
      expect(await recusa(corrigir(c, aplicacao))).toEqual({ codigo: '23505', restricao: 'correcao_discursiva_uma_por_versao' })
      await expect(corrigir(c, aplicacao, { versao: 2 })).resolves.toMatchObject({ rowCount: 1 })
    })

    it('a validação ligada à versão é a da mesma escola e da mesma aplicação: a de outra escola e a de outra aplicação são recusadas', async () => {
      const [c, deFora] = [await novoCenario(), await novoCenario()]
      const [aplicacao, outraAplicacao, aplicacaoDeFora] = [await aplicacaoCom(c), await aplicacaoCom(c), await aplicacaoCom(deFora)]
      const daAplicacao = await validacao(c, aplicacao, await lote(c, aplicacao))
      const daOutra = await validacao(c, outraAplicacao, await lote(c, outraAplicacao))
      const daOutraEscola = await validacao(deFora, aplicacaoDeFora, await lote(deFora, aplicacaoDeFora))
      const recusada = { codigo: '23503', restricao: 'correcao_discursiva_validacao_da_aplicacao_fk' }
      expect(await recusa(corrigir(c, aplicacao, { ...APROVADA, validacao_id: daOutraEscola }))).toEqual(recusada)
      expect(await recusa(corrigir(c, aplicacao, { ...APROVADA, validacao_id: daOutra }))).toEqual(recusada)
      await expect(corrigir(c, aplicacao, { ...APROVADA, validacao_id: daAplicacao })).resolves.toMatchObject({ rowCount: 1 })
    })
  })

  describe('o lote não se valida com discursiva por corrigir (D55, D56)', () => {
    const PENDENTE = { codigo: '23514', restricao: 'validacao_do_lote_discursivas_corrigidas' }

    it('resposta escrita sem correção segura a validação; só a correção daquele aluno, naquele número e naquela aplicação a libera, e a pendente basta', async () => {
      const c = await novoCenario()
      const [aplicacao, outraAplicacao] = [await aplicacaoCom(c), await aplicacaoCom(c)]
      await resposta(c, aplicacao, { numero: 2 })
      const entregaId = await lote(c, aplicacao)
      expect(await recusa(validar(c, aplicacao, entregaId))).toEqual(PENDENTE)
      await corrigir(c, aplicacao, { numero: 1 })
      await corrigir(c, aplicacao, { numero: 2, aluno_id: c.colegaId })
      await corrigir(c, outraAplicacao, { numero: 2 })
      expect(await recusa(validar(c, aplicacao, entregaId))).toEqual(PENDENTE)
      await corrigir(c, aplicacao, { numero: 2 })
      await expect(validar(c, aplicacao, entregaId)).resolves.toMatchObject({ rowCount: 1 })
    })

    it('sem linha, ou só com espaço, tabulação e quebra de linha, é em branco e não pede correção; a resposta de outra aplicação e a de quem não está no lote também não', async () => {
      const c = await novoCenario()
      const [aplicacao, outraAplicacao] = [await aplicacaoCom(c), await aplicacaoCom(c)]
      await resposta(c, aplicacao, { texto: '  \n\t \r\n' })
      await resposta(c, aplicacao, { numero: 2, texto: '' })
      await resposta(c, outraAplicacao)
      await resposta(c, aplicacao, { aluno_id: c.colegaId })
      // O colega está num lote rejeitado, e fora deste.
      await rejeitar(c, await lote(c, aplicacao, [c.colegaId]))
      await expect(validar(c, aplicacao, await lote(c, aplicacao, [c.alunoId]))).resolves.toMatchObject({ rowCount: 1 })
    })

    it('a conferência vale também para a validação mudada depois', async () => {
      const c = await novoCenario()
      const aplicacao = await aplicacaoCom(c)
      const entregaId = await lote(c, aplicacao)
      const registro = await validacao(c, aplicacao, entregaId)
      await resposta(c, aplicacao)
      expect(await recusa(cliente.query('update validacao_do_lote set entrega_id = entrega_id where id = $1', [registro]))).toEqual(PENDENTE)
    })

    it('a correção que liberou a validação fica travada até o commit: ninguém a apaga no meio', async () => {
      const c = await novoCenario()
      const aplicacao = await aplicacaoCom(c)
      await resposta(c, aplicacao)
      const pendente = await corrigida(c, aplicacao)
      const entregaId = await lote(c, aplicacao)
      await cliente.query('begin')
      try {
        await validar(c, aplicacao, entregaId)
        await outro.query("set lock_timeout = '500ms'")
        expect((await recusa(outro.query('delete from correcao_discursiva where id = $1', [pendente]))).codigo).toBe('55P03')
      } finally {
        await cliente.query('rollback')
        await outro.query('reset lock_timeout')
      }
      expect((await outro.query('delete from correcao_discursiva where id = $1', [pendente])).rowCount).toBe(1)
    })
  })

  describe('o lote no papel não se valida com discursiva sem lançamento (assistente-e-papel-na-discursiva, 0077; D55, D56)', () => {
    const PENDENTE = { codigo: '23514', restricao: 'validacao_do_lote_discursivas_corrigidas' }
    /** A mista do caso: as objetivas são 1 a 3, e as discursivas, 4 e 5. */
    const MISTA = { objetivas: 3, discursivas: 2 }
    const lancar = (c: Cenario, aplicacao: string, alunoId: string, numero: number) => corrigir(c, aplicacao, { aluno_id: alunoId, numero, cega: false })

    it('na mista, cada discursiva de cada aluno do lote pede o lançamento: faltando só a 5 de um colega, o banco recusa; com ela lançada, a validação entra', async () => {
      const c = await novoCenario()
      const aplicacao = await aplicacaoNoPapel(c, MISTA)
      const entregaId = await lote(c, aplicacao)
      await lancar(c, aplicacao, c.alunoId, 4)
      await lancar(c, aplicacao, c.alunoId, 5)
      await lancar(c, aplicacao, c.colegaId, 4)
      expect(await recusa(validar(c, aplicacao, entregaId))).toEqual(PENDENTE)
      await lancar(c, aplicacao, c.colegaId, 5)
      await expect(validar(c, aplicacao, entregaId)).resolves.toMatchObject({ rowCount: 1 })
    })

    it('na mista, a primeira discursiva também é pedida: faltando só a 4, o banco recusa; o número de uma objetiva não a substitui', async () => {
      const c = await novoCenario()
      const aplicacao = await aplicacaoNoPapel(c, MISTA, [c.alunoId])
      const entregaId = await lote(c, aplicacao, [c.alunoId])
      await lancar(c, aplicacao, c.alunoId, 3)
      await lancar(c, aplicacao, c.alunoId, 5)
      expect(await recusa(validar(c, aplicacao, entregaId))).toEqual(PENDENTE)
      await lancar(c, aplicacao, c.alunoId, 4)
      await expect(validar(c, aplicacao, entregaId)).resolves.toMatchObject({ rowCount: 1 })
    })

    it('com outras provas no papel na mesma escola, o ramo lê a aplicação e o artefato do lote: a mista com pendente é recusada entre duas só de objetivas, e a só de objetivas valida entre duas mistas', async () => {
      // A prova do lote fica no meio das outras de propósito: a leitura sem a chave pegaria uma das vizinhas, seja a primeira ou a última gravada.
      const soObjetivas = { objetivas: 3 }
      const comPendente = await novoCenario()
      await aplicacaoNoPapel(comPendente, soObjetivas)
      const mista = await aplicacaoNoPapel(comPendente, MISTA)
      await aplicacaoNoPapel(comPendente, soObjetivas)
      expect(await recusa(validar(comPendente, mista, await lote(comPendente, mista)))).toEqual(PENDENTE)

      const semDiscursiva = await novoCenario()
      await aplicacaoNoPapel(semDiscursiva, MISTA)
      const objetiva = await aplicacaoNoPapel(semDiscursiva, soObjetivas)
      await aplicacaoNoPapel(semDiscursiva, MISTA)
      await expect(validar(semDiscursiva, objetiva, await lote(semDiscursiva, objetiva))).resolves.toMatchObject({ rowCount: 1 })
    })

    it('na redação (nenhuma objetiva), a única discursiva bloqueia; a versão de outra aplicação não conta, e quem não está no lote não bloqueia', async () => {
      const c = await novoCenario()
      const redacao = { objetivas: 0, discursivas: 1 }
      const [aplicacao, outraAplicacao] = [await aplicacaoNoPapel(c, redacao), await aplicacaoNoPapel(c, redacao)]
      // O colega está num lote rejeitado, e fora deste.
      await rejeitar(c, await lote(c, aplicacao, [c.colegaId]))
      const entregaId = await lote(c, aplicacao, [c.alunoId])
      await lancar(c, outraAplicacao, c.alunoId, 1)
      expect(await recusa(validar(c, aplicacao, entregaId))).toEqual(PENDENTE)
      await lancar(c, aplicacao, c.alunoId, 1)
      await expect(validar(c, aplicacao, entregaId)).resolves.toMatchObject({ rowCount: 1 })
    })

    it('a prova no papel só de objetivas valida sem lançamento nenhum, e a online com discursiva que ninguém escreveu também', async () => {
      const c = await novoCenario()
      const soObjetivas = await aplicacaoNoPapel(c, { objetivas: 3 })
      await expect(validar(c, soObjetivas, await lote(c, soObjetivas))).resolves.toMatchObject({ rowCount: 1 })
      // A online com o mesmo artefato de duas discursivas: sem texto, não há o que corrigir.
      const online = await aplicacaoCom(c)
      await cliente.query(`update artefato set conteudo = '{"tipo":"atividade_objetiva","questoes":[],"discursivas":[{},{}]}'::jsonb where id = (select artefato_id from atividade_aplicada where id = $1)`, [online])
      await expect(validar(c, online, await lote(c, online))).resolves.toMatchObject({ rowCount: 1 })
    })

    it('a versão que liberou a validação fica travada até o commit: o descarte espera a aprovação e é recusado', async () => {
      const c = await novoCenario()
      const aplicacao = await aplicacaoNoPapel(c, { objetivas: 0, discursivas: 1 }, [c.alunoId])
      const entregaId = await lote(c, aplicacao, [c.alunoId])
      const pendente = await corrigida(c, aplicacao, { cega: false })
      let terminou = false
      let descarte: Promise<unknown> | undefined
      await cliente.query('begin')
      try {
        const registro = await validacao(c, aplicacao, entregaId)
        descarte = outro.query('delete from correcao_discursiva where id = $1', [pendente])
        void descarte.catch(() => undefined).finally(() => (terminou = true))
        await atePararNaTravaOuTerminar('delete from correcao_discursiva%', () => terminou)
        expect(terminou).toBe(false)
        await cliente.query('update correcao_discursiva set aprovada_em = now(), validacao_id = $2 where id = $1', [pendente, registro])
        await cliente.query('commit')
      } catch (erro) {
        await cliente.query('rollback')
        await descarte?.catch(() => undefined)
        throw erro
      }
      expect(await recusa(descarte)).toEqual({ codigo: '23514', restricao: 'correcao_discursiva_aprovada_imutavel' })
      expect(await restantes('correcao_discursiva', aplicacao)).toEqual([{ aluno_id: c.alunoId }])
    })
  })

  describe('a correção do lote', () => {
    it('aceita `total = 0`, a atividade só discursiva; total negativo, total 21 e acerto sem questão são recusados', async () => {
      const c = await novoCenario()
      const aplicacao = await aplicacaoCom(c)
      const entregaId = await lote(c, aplicacao, [])
      for (const ajuste of [{ total: -1 }, { total: 21 }, { total: 0, acertos: 1 }]) expect(await recusa(correcaoDoLote(c, aplicacao, entregaId, ajuste)), JSON.stringify(ajuste)).toEqual({ codigo: '23514', restricao: 'correcao_contagem_valida' })
      await expect(correcaoDoLote(c, aplicacao, entregaId, { total: 0 })).resolves.toMatchObject({ rowCount: 1 })
    })
  })
})
