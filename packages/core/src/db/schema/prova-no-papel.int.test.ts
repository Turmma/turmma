import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { getTableConfig, PgDialect, type PgTable } from 'drizzle-orm/pg-core'
import pg from 'pg'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { urlDoBancoDeTeste } from '../../../../../tools/testes/integracao.setup.ts'
import { runInContext } from '../../context/context.js'
import { CorrecaoDeObjetivaRepository } from '../../atividade/correcao-de-objetiva.repository.js'
import { createDatabase } from '../database.js'
import { createPool } from '../pool.js'
import { createLogger } from '../../log/logger.js'
import { migrate, PASTA_MIGRACOES } from '../migrate.js'
import { atividadeAplicada } from './atividade-aplicada.js'
import { folhaResposta, versaoDaProva } from './prova-no-papel.js'
import { respostaAtividade } from './resposta-atividade.js'
import { tentativaAtividade } from './tentativa-atividade.js'

/**
 * As invariantes da prova no papel (migration 0070, prova-no-papel 1.0), provadas no banco, por fora do código: é o que segura um insert escrito à mão, o código anterior da prova online (que não conhece o papel) e o
 * repository de outro pacote que esqueça a regra. O modo e as versões ficam na aplicação; o envio e a origem, na tentativa e na resposta; a versão da prova e a folha, nas tabelas novas.
 */
describe('a prova no papel no banco: o que a migration 0070 recusa', () => {
  /**
   * Um banco só deste arquivo, construído pelas migrations da pasta **agora**: o do teste já tem a 0070 aplicada, e o que se muda nela depois não o alcança. Assim, o que a migration cria é o que os casos abaixo
   * exercitam, e o caso fica vermelho se uma restrição dela some ou muda.
   */
  const nomeDoBanco = `prova_papel_${String(Date.now())}`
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
    let contaId: string | null = null
    if (papel !== 'aluno') {
      contaId = await id('insert into conta (email) values ($1) returning id', [`papel-${randomUUID()}@educa.invalid`])
    }
    return id("insert into usuario (escola_id, conta_id, papel, nome) values ($1, $2, $3, 'Pessoa sintética') returning id", [escolaId, contaId, papel])
  }

  async function novoCenario(): Promise<Cenario> {
    const redeId = await id("insert into rede (nome, tipo) values ('Rede sintética do papel', 'independente') returning id", [])
    const escolaId = await id("insert into escola (rede_id, nome, slug) values ($1, 'Escola sintética do papel', $2) returning id", [redeId, `papel-${randomUUID()}`])
    const anoLetivoId = await id("insert into ano_letivo (escola_id, ano, inicio, fim, situacao) values ($1, 2026, '2026-02-01', '2026-12-15', 'em_curso') returning id", [escolaId])
    const serieId = await id("insert into serie (escola_id, etapa, ano) values ($1, 'em', 2) returning id", [escolaId])
    const turmaId = await id("insert into turma (escola_id, ano_letivo_id, serie_id, nome) values ($1, $2, $3, '2ºB') returning id", [escolaId, anoLetivoId, serieId])
    const disciplinaId = await id("insert into disciplina (escola_id, nome) values ($1, 'Química') returning id", [escolaId])
    return { escolaId, anoLetivoId, turmaId, disciplinaId, professorId: await novoUsuario(escolaId, 'professor'), alunoId: await novoUsuario(escolaId, 'aluno') }
  }

  const novoArtefato = (c: Cenario) =>
    id(
      `insert into artefato (escola_id, ano_letivo_id, turma_id, disciplina_id, tipo, titulo, conteudo, criado_por) values ($1, $2, $3, $4, 'atividade_objetiva', 'Prova sintética', '{"tipo":"atividade_objetiva","questoes":[]}'::jsonb, $5) returning id`,
      [c.escolaId, c.anoLetivoId, c.turmaId, c.disciplinaId, c.professorId],
    )

  /** Uma aplicação, com o que a prova acrescenta em `ajuste` (colunas em snake_case). */
  async function aplicar(c: Cenario, artefatoId: string, ajuste: Record<string, unknown> = {}): Promise<string> {
    const linha = { escola_id: c.escolaId, ano_letivo_id: c.anoLetivoId, turma_id: c.turmaId, artefato_id: artefatoId, avaliativa: true, aplicada_por: c.professorId, ...ajuste }
    const colunas = Object.keys(linha)
    return id(`insert into atividade_aplicada (${colunas.join(', ')}) values (${colunas.map((_, i) => `$${String(i + 1)}`).join(', ')}) returning id`, Object.values(linha))
  }

  const JANELA = { abre_em: '2026-12-01T10:00:00Z', fecha_em: '2026-12-01T12:00:00Z' }
  /** A prova no papel válida: avaliativa, com janela, sem duração e com uma versão. */
  const PAPEL = { modo: 'papel_foto', ...JANELA, versoes: 1 }
  /** A tentativa que a leitura cria: já iniciada e enviada, com o envio `papel`. */
  const DO_PAPEL = { iniciada_em: '2026-12-01T10:00:00Z', enviada_em: '2026-12-01T10:30:00Z', envio: 'papel' }

  async function aplicarNoPapel(c: Cenario, ajuste: Record<string, unknown> = {}): Promise<string> {
    return aplicar(c, await novoArtefato(c), { ...PAPEL, ...ajuste })
  }

  function inserir(tabela: string, linha: Record<string, unknown>) {
    const colunas = Object.keys(linha)
    return cliente.query(`insert into ${tabela} (${colunas.join(', ')}) values (${colunas.map((_, i) => `$${String(i + 1)}`).join(', ')})`, Object.values(linha))
  }

  const tentativa = (c: Cenario, aplicacao: string, alunoId: string, ajuste: Record<string, unknown> = {}) =>
    inserir('tentativa_atividade', { escola_id: c.escolaId, ano_letivo_id: c.anoLetivoId, atividade_aplicada_id: aplicacao, aluno_id: alunoId, ...ajuste })

  const resposta = (c: Cenario, aplicacao: string, alunoId: string, questao: number, ajuste: Record<string, unknown> = {}) =>
    inserir('resposta_atividade', { escola_id: c.escolaId, ano_letivo_id: c.anoLetivoId, atividade_aplicada_id: aplicacao, aluno_id: alunoId, questao, alternativa: 1, ...ajuste })

  /** Uma aplicação do papel com a tentativa do aluno já lida. */
  async function papelComTentativa(c: Cenario): Promise<string> {
    const aplicacao = await aplicarNoPapel(c)
    await tentativa(c, aplicacao, c.alunoId, DO_PAPEL)
    return aplicacao
  }

  /** Uma aplicação online com a tentativa do aluno comecada, como o `comecar` anterior à 0070 a cria. */
  async function onlineComTentativa(c: Cenario): Promise<string> {
    const aplicacao = await aplicar(c, await novoArtefato(c), JANELA)
    await tentativa(c, aplicacao, c.alunoId)
    return aplicacao
  }

  beforeAll(async () => {
    await administrador.connect()
    await administrador.query(`create database ${nomeDoBanco}`)
    await migrate({ url: urlDoScratch.toString(), timeoutConexaoMs: 5_000, timeoutConsultaMs: 120_000 }, createLogger({ servico: 'migrar-prova-no-papel-teste', nivel: 'silent' }))
    await cliente.connect()
  }, 180_000)

  afterAll(async () => {
    await cliente.end()
    await administrador.query(`drop database if exists ${nomeDoBanco} with (force)`)
    await administrador.end()
  })

  describe('o schema do Drizzle e a migration 0070 dizem o mesmo', () => {
    /** O banco de teste sai das migrations, não do schema: o que esta migration cria é provado nos casos abaixo, e aqui o espelho em TypeScript tem de ser o mesmo texto que o `drizzle-kit` levou ao SQL. */
    const migration = readFileSync(join(PASTA_MIGRACOES, '0070_prova_no_papel.sql'), 'utf8')
    const dialeto = new PgDialect({ casing: 'snake_case' })
    const texto = (valor: unknown): string => dialeto.sqlToQuery(valor as never).sql
    const tabelas: Array<[string, PgTable]> = [
      ['atividade_aplicada', atividadeAplicada],
      ['tentativa_atividade', tentativaAtividade],
      ['resposta_atividade', respostaAtividade],
      ['versao_da_prova', versaoDaProva],
      ['folha_resposta', folhaResposta],
    ]

    it('cada check que a migration cria está no schema com a mesma expressão, e o schema não declara check que ela não cria', () => {
      const criados = [...migration.matchAll(/CONSTRAINT "([a-z0-9_]+)" CHECK \(/g)].map((achado) => achado[1] as string).sort()
      const doSchema = tabelas.flatMap(([, tabela]) => getTableConfig(tabela).checks)
      // Os checks que já existiam antes da 0070 ficam de fora: só os que ela cria (o do envio é recriado, com `papel`).
      const novosNoSchema = doSchema.filter((check) => criados.includes(check.name))
      expect(novosNoSchema.map((check) => check.name).sort()).toEqual(criados)
      for (const check of novosNoSchema) expect(migration, check.name).toContain(`CONSTRAINT "${check.name}" CHECK (${texto(check.value)})`)
    })

    it('cada índice que a migration cria está no schema, com as mesmas colunas e a mesma condição', () => {
      const indices = tabelas.flatMap(([, tabela]) => getTableConfig(tabela).indexes.map((indice) => indice.config)).filter((config) => migration.includes(`INDEX "${config.name}`))
      expect(indices.map((config) => config.name).sort()).toEqual(['folha_resposta_aluno_idx', 'folha_resposta_uma_ativa_por_aluno'])
      for (const indice of indices) {
        const colunas = indice.columns.map((coluna) => ('name' in coluna ? `"${String(coluna.name).replace(/[A-Z]/g, (letra) => `_${letra.toLowerCase()}`)}"` : texto(coluna))).join(',')
        const condicao = indice.where === undefined ? '' : ` WHERE ${texto(indice.where)}`
        expect(migration, indice.name).toContain(`USING btree (${colunas})${condicao};`)
      }
    })
  })

  describe('a migration só expande', () => {
    it('as colunas novas têm padrão constante ou aceitam nulo, e a aplicação de antes é online, sem versões', async () => {
      const { rows } = await cliente.query<{ table_name: string; column_name: string; is_nullable: string; column_default: string | null }>(
        `select table_name, column_name, is_nullable, column_default from information_schema.columns
         where (table_name, column_name) in (('atividade_aplicada', 'modo'), ('atividade_aplicada', 'versoes'), ('resposta_atividade', 'alternativa'), ('resposta_atividade', 'origem'), ('resposta_atividade', 'registrada_por'), ('resposta_atividade', 'anulada'))
         order by table_name, column_name`,
      )
      const coluna = Object.fromEntries(rows.map((linha) => [`${linha.table_name}.${linha.column_name}`, linha]))
      expect(coluna['atividade_aplicada.modo']).toMatchObject({ is_nullable: 'NO', column_default: "'online_objetiva'::text" })
      expect(coluna['resposta_atividade.anulada']).toMatchObject({ is_nullable: 'NO', column_default: 'false' })
      for (const nome of ['atividade_aplicada.versoes', 'resposta_atividade.alternativa', 'resposta_atividade.origem', 'resposta_atividade.registrada_por']) expect(coluna[nome], nome).toMatchObject({ is_nullable: 'YES' })
      // A aplicação que o código anterior grava (sem `modo` nem `versoes`) nasce online, sem versões.
      const c = await novoCenario()
      const antiga = await aplicar(c, await novoArtefato(c), JANELA)
      const { rows: lidas } = await cliente.query('select modo, versoes from atividade_aplicada where id = $1', [antiga])
      expect(lidas).toEqual([{ modo: 'online_objetiva', versoes: null }])
    })

    it('os onze checks que a migration cria `NOT VALID` ficam validados no fim dela: nenhum fica à espera de um `VALIDATE` que ninguém roda', async () => {
      const migration = readFileSync(join(PASTA_MIGRACOES, '0070_prova_no_papel.sql'), 'utf8')
      const criados = [...migration.matchAll(/ADD CONSTRAINT "([a-z0-9_]+)" CHECK .* NOT VALID;/g)].map((achado) => achado[1] as string)
      expect(criados).toHaveLength(11)
      const { rows } = await cliente.query<{ conname: string; convalidated: boolean }>('select conname, convalidated from pg_constraint where conname = any($1::text[])', [criados])
      expect(rows.map((linha) => linha.conname).sort()).toEqual([...criados].sort())
      expect(rows.filter((linha) => !linha.convalidated)).toEqual([])
    })
  })

  describe('a aplicação no papel', () => {
    it('o modo é `online_objetiva` ou `papel_foto`', async () => {
      const c = await novoCenario()
      expect(await recusa(aplicar(c, await novoArtefato(c), { ...JANELA, modo: 'presencial' }))).toEqual({ codigo: '23514', restricao: 'atividade_aplicada_modo_valido' })
      await aplicar(c, await novoArtefato(c), { ...JANELA, modo: 'online_objetiva' })
      await aplicar(c, await novoArtefato(c), PAPEL)
    })

    it('o papel é avaliativo e tem janela; a online sem as duas passa como antes', async () => {
      const c = await novoCenario()
      expect(await recusa(aplicar(c, await novoArtefato(c), { ...PAPEL, abre_em: null, fecha_em: null }))).toEqual({ codigo: '23514', restricao: 'atividade_aplicada_papel_avaliativa_com_janela' })
      // Cada termo se prova sozinho: o papel com janela e não avaliativo, e o avaliativo sem janela.
      expect(await recusa(aplicar(c, await novoArtefato(c), { ...PAPEL, avaliativa: false }))).toEqual({ codigo: '23514', restricao: 'atividade_aplicada_papel_avaliativa_com_janela' })
      // O mesmo sem a janela, na online (a avaliativa de antes da F6 e a não avaliativa), passa.
      await aplicar(c, await novoArtefato(c))
      await aplicar(c, await novoArtefato(c), { avaliativa: false })
      await aplicar(c, await novoArtefato(c), PAPEL)
    })

    it('o papel não tem duração; a online com duração passa', async () => {
      const c = await novoCenario()
      expect(await recusa(aplicar(c, await novoArtefato(c), { ...PAPEL, duracao_min: 40 }))).toEqual({ codigo: '23514', restricao: 'atividade_aplicada_papel_sem_duracao' })
      await aplicar(c, await novoArtefato(c), { ...JANELA, duracao_min: 40 })
    })

    it('as versões vão de 1 a 4 e só no papel: o papel sem versões, com 0 ou com 5, e a online com versões, são recusados; 1 e 4 passam', async () => {
      const c = await novoCenario()
      const embaralha = { embaralhar_questoes: true }
      const recusadas: Array<[string, Record<string, unknown>]> = [
        ['papel sem versões', { ...PAPEL, versoes: null }],
        ['papel com 0 versões', { ...PAPEL, versoes: 0, ...embaralha }],
        ['papel com 5 versões', { ...PAPEL, versoes: 5, ...embaralha }],
        ['online com versões', { ...JANELA, versoes: 1 }],
      ]
      for (const [caso, ajuste] of recusadas) expect(await recusa(aplicar(c, await novoArtefato(c), ajuste)), caso).toEqual({ codigo: '23514', restricao: 'atividade_aplicada_versoes_do_modo' })
      await aplicar(c, await novoArtefato(c), { ...PAPEL, versoes: 1 })
      await aplicar(c, await novoArtefato(c), { ...PAPEL, versoes: 4, embaralhar_alternativas: true })
    })

    it('mais de uma versão só com algum embaralhamento: sem ele, as versões seriam a mesma prova', async () => {
      const c = await novoCenario()
      for (const versoes of [2, 4]) expect(await recusa(aplicar(c, await novoArtefato(c), { ...PAPEL, versoes })), String(versoes)).toEqual({ codigo: '23514', restricao: 'atividade_aplicada_versoes_embaralham' })
      await aplicar(c, await novoArtefato(c), { ...PAPEL, versoes: 2, embaralhar_questoes: true })
      await aplicar(c, await novoArtefato(c), { ...PAPEL, versoes: 3, embaralhar_alternativas: true })
      await aplicar(c, await novoArtefato(c), { ...PAPEL, versoes: 1 })
    })
  })

  describe('a tentativa no papel', () => {
    it('o envio `papel` só com a hora de envio e sem limite; a iniciada e o envio vêm da leitura', async () => {
      const c = await novoCenario()
      const aplicacao = await aplicarNoPapel(c)
      const { enviada_em, ...semEnvio } = DO_PAPEL
      expect(enviada_em).toBeDefined()
      expect(await recusa(tentativa(c, aplicacao, await novoUsuario(c.escolaId, 'aluno'), semEnvio))).toEqual({ codigo: '23514', restricao: 'tentativa_atividade_envio_valido' })
      expect(await recusa(tentativa(c, aplicacao, await novoUsuario(c.escolaId, 'aluno'), { ...DO_PAPEL, limite_base_em: '2026-12-01T11:00:00Z' }))).toEqual({ codigo: '23514', restricao: 'tentativa_atividade_papel_sem_limite' })
      const { iniciada_em, ...semInicio } = DO_PAPEL
      expect(iniciada_em).toBeDefined()
      expect(await recusa(tentativa(c, aplicacao, await novoUsuario(c.escolaId, 'aluno'), { ...semInicio, iniciada_em: null }))).toEqual({ codigo: '23502', restricao: undefined })
      await tentativa(c, aplicacao, c.alunoId, DO_PAPEL)
      // A online com limite base, como o `comecar` a grava, passa: a restrição é só do envio `papel`.
      await tentativa(c, await aplicar(c, await novoArtefato(c), JANELA), c.alunoId, { limite_base_em: '2026-12-01T11:00:00Z' })
    })

    it('na aplicação do papel só nasce tentativa com `envio` papel, no INSERT e no UPDATE do envio; na online, o `comecar` anterior e o envio do aluno passam', async () => {
      const c = await novoCenario()
      const papel = await aplicarNoPapel(c)
      // O `comecar` do código anterior cria a tentativa sem envio, e o envio do aluno a grava com `aluno`.
      expect(await recusa(tentativa(c, papel, c.alunoId))).toEqual({ codigo: '23514', restricao: 'tentativa_atividade_envio_do_modo' })
      expect(await recusa(tentativa(c, papel, c.alunoId, { iniciada_em: DO_PAPEL.iniciada_em, enviada_em: DO_PAPEL.enviada_em, envio: 'aluno' }))).toEqual({ codigo: '23514', restricao: 'tentativa_atividade_envio_do_modo' })
      await tentativa(c, papel, c.alunoId, DO_PAPEL)
      expect(await recusa(cliente.query("update tentativa_atividade set envio = 'aluno' where atividade_aplicada_id = $1 and aluno_id = $2", [papel, c.alunoId]))).toEqual({ codigo: '23514', restricao: 'tentativa_atividade_envio_do_modo' })
      const { rows } = await cliente.query<{ envio: string }>('select envio from tentativa_atividade where atividade_aplicada_id = $1 and aluno_id = $2', [papel, c.alunoId])
      expect(rows).toEqual([{ envio: 'papel' }])
      // A aplicação do papel de **outra escola** não se confirma por este gatilho: o `BEFORE` responde antes da FK composta, e o erro é o mesmo de um id que não existe (regra 10, item 6).
      const outra = await novoCenario()
      const daOutra = await aplicarNoPapel(outra)
      const doAluno = { iniciada_em: DO_PAPEL.iniciada_em, enviada_em: DO_PAPEL.enviada_em, envio: 'aluno' }
      const inexistente = await recusa(tentativa(c, randomUUID(), c.alunoId, doAluno))
      expect(inexistente.codigo).toBe('23503')
      expect(await recusa(tentativa(c, daOutra, c.alunoId, doAluno))).toEqual(inexistente)
      // A online passa pelos dois caminhos: nasce sem envio e é enviada pelo aluno.
      const online = await onlineComTentativa(c)
      await cliente.query("update tentativa_atividade set envio = 'aluno', enviada_em = now() where atividade_aplicada_id = $1 and aluno_id = $2", [online, c.alunoId])
      await tentativa(c, await aplicar(c, await novoArtefato(c), JANELA), c.alunoId, { iniciada_em: DO_PAPEL.iniciada_em, enviada_em: DO_PAPEL.enviada_em, envio: 'limite' })
    })
  })

  describe('o envio do modo nos dois sentidos e o modo que não muda (migration 0071)', () => {
    const ENVIO_DO_MODO = { codigo: '23514', restricao: 'tentativa_atividade_envio_do_modo' }
    const MODO_IMUTAVEL = { codigo: '23514', restricao: 'atividade_aplicada_modo_imutavel' }

    it('na aplicação online não nasce tentativa com `envio` papel, no INSERT e no UPDATE do envio; a de outra escola dá o erro da FK, o mesmo do id que não existe', async () => {
      const c = await novoCenario()
      const online = await aplicar(c, await novoArtefato(c), JANELA)
      expect(await recusa(tentativa(c, online, c.alunoId, DO_PAPEL))).toEqual(ENVIO_DO_MODO)
      await tentativa(c, online, c.alunoId)
      expect(await recusa(cliente.query("update tentativa_atividade set envio = 'papel', enviada_em = now() where atividade_aplicada_id = $1 and aluno_id = $2", [online, c.alunoId]))).toEqual(ENVIO_DO_MODO)
      const { rows } = await cliente.query<{ envio: string | null }>('select envio from tentativa_atividade where atividade_aplicada_id = $1 and aluno_id = $2', [online, c.alunoId])
      expect(rows).toEqual([{ envio: null }])
      // A aplicação do papel de outra escola não se confirma por este gatilho: o erro é o da FK composta, o mesmo de um id que não existe (regra 10, item 6).
      const outra = await novoCenario()
      const daOutra = await aplicarNoPapel(outra)
      const inexistente = await recusa(tentativa(c, randomUUID(), c.alunoId, DO_PAPEL))
      expect(inexistente.codigo).toBe('23503')
      expect(await recusa(tentativa(c, daOutra, c.alunoId, DO_PAPEL))).toEqual(inexistente)
      // Os dois sentidos da recusa também não alcançam a aplicação de outra escola: a online dela com `envio` papel e a do papel dela sem ele dão o erro da FK, não o do gatilho.
      const onlineDaOutra = await aplicar(outra, await novoArtefato(outra), JANELA)
      expect(await recusa(tentativa(c, onlineDaOutra, c.alunoId, DO_PAPEL))).toEqual(inexistente)
      expect(await recusa(tentativa(c, daOutra, c.alunoId))).toEqual(inexistente)
    })

    it('o `modo` não muda depois do INSERT, nos dois sentidos, e as `versoes` também não; o UPDATE que repete o valor e o que muda o dia passam', async () => {
      const c = await novoCenario()
      const papel = await aplicarNoPapel(c)
      const online = await aplicar(c, await novoArtefato(c), JANELA)
      expect(await recusa(cliente.query("update atividade_aplicada set modo = 'online_objetiva', versoes = null where id = $1", [papel]))).toEqual(MODO_IMUTAVEL)
      expect(await recusa(cliente.query("update atividade_aplicada set modo = 'papel_foto', versoes = 1 where id = $1", [online]))).toEqual(MODO_IMUTAVEL)
      // Só as versões, com o embaralhar que o check exige: o erro é do gatilho, que roda antes dos checks.
      expect(await recusa(cliente.query('update atividade_aplicada set versoes = 2, embaralhar_questoes = true where id = $1', [papel]))).toEqual(MODO_IMUTAVEL)
      // Só o `modo`, com as versões iguais: o gatilho dispara pela mudança do modo, antes do check que pede as versões no papel.
      expect(await recusa(cliente.query("update atividade_aplicada set modo = 'papel_foto' where id = $1", [online]))).toEqual(MODO_IMUTAVEL)
      // De nulo para um número é mudança, mesmo sem o `modo` mudar (o `<>` do SQL daria nulo e deixaria passar).
      expect(await recusa(cliente.query('update atividade_aplicada set versoes = 1 where id = $1', [online]))).toEqual(MODO_IMUTAVEL)
      await cliente.query("update atividade_aplicada set modo = 'papel_foto', versoes = 1 where id = $1", [papel])
      await cliente.query("update atividade_aplicada set modo = 'online_objetiva', versoes = null where id = $1", [online])
      await cliente.query("update atividade_aplicada set abre_em = '2026-12-02T10:00:00Z', fecha_em = '2026-12-02T12:00:00Z' where id = $1", [papel])
      const { rows } = await cliente.query('select modo, versoes, abre_em from atividade_aplicada where id = any($1::uuid[]) order by modo', [[papel, online]])
      expect(rows).toEqual([
        { modo: 'online_objetiva', versoes: null, abre_em: new Date(JANELA.abre_em) },
        { modo: 'papel_foto', versoes: 1, abre_em: new Date('2026-12-02T10:00:00Z') },
      ])
    })
  })

  describe('a resposta no papel', () => {
    // Os checks valem em qualquer modo, e o gatilho da origem (BEFORE) roda antes deles no papel: os casos de check usam a tentativa online, onde ele não interfere.
    it('a origem é leitura, conferida ou manual, e nasce com quem a registrou: as duas juntas ou nenhuma', async () => {
      const c = await novoCenario()
      const aplicacao = await onlineComTentativa(c)
      expect(await recusa(resposta(c, aplicacao, c.alunoId, 1, { origem: 'foto', registrada_por: c.professorId }))).toEqual({ codigo: '23514', restricao: 'resposta_atividade_origem_valida' })
      expect(await recusa(resposta(c, aplicacao, c.alunoId, 1, { origem: 'leitura' }))).toEqual({ codigo: '23514', restricao: 'resposta_atividade_origem_e_autor_juntos' })
      expect(await recusa(resposta(c, aplicacao, c.alunoId, 1, { registrada_por: c.professorId }))).toEqual({ codigo: '23514', restricao: 'resposta_atividade_origem_e_autor_juntos' })
      for (const [questao, origem] of [
        [1, 'leitura'],
        [2, 'conferida'],
        [3, 'manual'],
      ] as const) {
        await resposta(c, aplicacao, c.alunoId, questao, { origem, registrada_por: c.professorId })
      }
    })

    it('a questão em branco tem linha só com origem: o branco lido passa; sem origem, não', async () => {
      const c = await novoCenario()
      const aplicacao = await onlineComTentativa(c)
      expect(await recusa(resposta(c, aplicacao, c.alunoId, 1, { alternativa: null }))).toEqual({ codigo: '23514', restricao: 'resposta_atividade_alternativa_nula_so_com_origem' })
      await resposta(c, aplicacao, c.alunoId, 1, { alternativa: null, origem: 'leitura', registrada_por: c.professorId })
      await resposta(c, aplicacao, c.alunoId, 2, { alternativa: null, origem: 'conferida', registrada_por: c.professorId })
      // No papel, o branco lido tem a linha com a origem, e passa pelo gatilho.
      await resposta(c, await papelComTentativa(c), c.alunoId, 1, { alternativa: null, origem: 'leitura', registrada_por: c.professorId })
    })

    it('a anulada conta como erro e só com origem conferida ou manual: a leitura sozinha não a produz, e ela não tem letra', async () => {
      const c = await novoCenario()
      const aplicacao = await onlineComTentativa(c)
      const anulada = { anulada: true, alternativa: null, registrada_por: c.professorId }
      expect(await recusa(resposta(c, aplicacao, c.alunoId, 1, { ...anulada, origem: 'leitura' }))).toEqual({ codigo: '23514', restricao: 'resposta_atividade_anulada_valida' })
      expect(await recusa(resposta(c, aplicacao, c.alunoId, 1, { ...anulada, alternativa: 2, origem: 'conferida' }))).toEqual({ codigo: '23514', restricao: 'resposta_atividade_anulada_valida' })
      await resposta(c, aplicacao, c.alunoId, 1, { ...anulada, origem: 'conferida' })
      await resposta(c, aplicacao, c.alunoId, 2, { ...anulada, origem: 'manual' })
    })

    it('a resposta da online não muda: letra, sem origem e sem autor, e o limite de 0 a 3 continua', async () => {
      const c = await novoCenario()
      const aplicacao = await onlineComTentativa(c)
      await resposta(c, aplicacao, c.alunoId, 1)
      expect(await recusa(resposta(c, aplicacao, c.alunoId, 2, { alternativa: 4 }))).toEqual({ codigo: '23514', restricao: 'resposta_atividade_alternativa_valida' })
    })

    it('a resposta de tentativa com envio `papel` exige origem, inclusive o `upsert` do código anterior, que o gatilho barra antes do `on conflict`; a online sem origem passa', async () => {
      const c = await novoCenario()
      const papel = await papelComTentativa(c)
      expect(await recusa(resposta(c, papel, c.alunoId, 1))).toEqual({ codigo: '23514', restricao: 'resposta_atividade_origem_no_papel' })
      await resposta(c, papel, c.alunoId, 1, { origem: 'leitura', registrada_por: c.professorId })
      // O `PUT` anterior à 0070 grava por cima com `on conflict do update` e sem origem: o INSERT proposto já é recusado.
      const upsertAnterior = cliente.query(
        `insert into resposta_atividade (escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id, questao, alternativa, sequencia) values ($1, $2, $3, $4, 1, 3, 1)
         on conflict (escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id, questao) do update set alternativa = excluded.alternativa`,
        [c.escolaId, c.anoLetivoId, papel, c.alunoId],
      )
      expect(await recusa(upsertAnterior)).toEqual({ codigo: '23514', restricao: 'resposta_atividade_origem_no_papel' })
      const { rows } = await cliente.query<{ alternativa: number }>('select alternativa from resposta_atividade where atividade_aplicada_id = $1 and aluno_id = $2', [papel, c.alunoId])
      expect(rows).toEqual([{ alternativa: 1 }])
      // Tirar a origem de uma resposta que a tem também é recusado.
      expect(await recusa(cliente.query('update resposta_atividade set origem = null, registrada_por = null where atividade_aplicada_id = $1 and aluno_id = $2', [papel, c.alunoId]))).toEqual({ codigo: '23514', restricao: 'resposta_atividade_origem_no_papel' })
      // A online responde sem origem, como antes.
      await resposta(c, await onlineComTentativa(c), c.alunoId, 1)
    })

    it('quem registra é professor ou coordenação da escola, no INSERT e no UPDATE: o aluno e a pessoa de outra escola são recusados, o professor e a coordenação passam', async () => {
      const c = await novoCenario()
      const outra = await novoCenario()
      const coordenador = await novoUsuario(c.escolaId, 'coordenador')
      const aplicacao = await papelComTentativa(c)
      const RECUSADA = { codigo: '23503', restricao: 'resposta_atividade_registrada_por_da_escola_fk' }
      const por = (registradaPor: string, questao: number) => resposta(c, aplicacao, c.alunoId, questao, { origem: 'manual', registrada_por: registradaPor })
      // O lançamento por cima (a 7.0 em diante) reescreve `registrada_por` de uma linha que já existe: o UPDATE passa pelo mesmo gatilho.
      const trocar = (registradaPor: string, questao: number) =>
        cliente.query('update resposta_atividade set registrada_por = $1 where atividade_aplicada_id = $2 and aluno_id = $3 and questao = $4', [registradaPor, aplicacao, c.alunoId, questao])
      expect(await recusa(por(c.alunoId, 1))).toEqual(RECUSADA)
      expect(await recusa(por(outra.professorId, 1))).toEqual(RECUSADA)
      await por(c.professorId, 1)
      await por(coordenador, 2)
      expect(await recusa(trocar(c.alunoId, 1))).toEqual(RECUSADA)
      expect(await recusa(trocar(outra.professorId, 1))).toEqual(RECUSADA)
      await trocar(coordenador, 1)
      await trocar(c.professorId, 2)
      const { rows } = await cliente.query<{ questao: number; registrada_por: string }>('select questao, registrada_por from resposta_atividade where atividade_aplicada_id = $1 and aluno_id = $2 order by questao', [aplicacao, c.alunoId])
      expect(rows).toEqual([
        { questao: 1, registrada_por: coordenador },
        { questao: 2, registrada_por: c.professorId },
      ])
    })
  })

  describe('o encerramento da prova no papel', () => {
    /** Uma transação com a marca que o `encerrarProva` novo põe (7.0), ou sem ela. */
    async function encerrar(aplicacao: string, comMarca: boolean): Promise<void> {
      await cliente.query('begin')
      try {
        if (comMarca) await cliente.query("select set_config('educa.encerra_papel', 'sim', true)")
        await cliente.query("update atividade_aplicada set estado = 'encerrada', encerrada_em = now() where id = $1", [aplicacao])
        await cliente.query('commit')
      } catch (erro) {
        await cliente.query('rollback')
        throw erro
      }
    }
    const estado = async (aplicacao: string) => (await cliente.query<{ estado: string }>('select estado from atividade_aplicada where id = $1', [aplicacao])).rows[0]?.estado

    it('a aplicação do papel só passa de aberta a encerrada com a marca na transação; a marca de uma transação não vale na seguinte; a online encerra sem ela', async () => {
      const c = await novoCenario()
      const papel = await aplicarNoPapel(c)
      expect(await recusa(encerrar(papel, false))).toEqual({ codigo: '23514', restricao: 'atividade_aplicada_encerrar_papel' })
      expect(await estado(papel)).toBe('aberta')
      // Mexer no que não é o estado não precisa da marca.
      await cliente.query("update atividade_aplicada set fecha_em = fecha_em + interval '1 day' where id = $1", [papel])
      // Só a passagem de aberta a encerrada pede a marca: o `estado` regravado com o mesmo valor, antes e depois, passa sem ela.
      await cliente.query("update atividade_aplicada set estado = 'aberta' where id = $1", [papel])
      await encerrar(papel, true)
      expect(await estado(papel)).toBe('encerrada')
      await cliente.query("update atividade_aplicada set estado = 'encerrada' where id = $1", [papel])
      // A marca é da transação: a próxima prova do papel, sem ela, é recusada de novo.
      const outra = await aplicarNoPapel(c)
      expect(await recusa(encerrar(outra, false))).toEqual({ codigo: '23514', restricao: 'atividade_aplicada_encerrar_papel' })
      const online = await aplicar(c, await novoArtefato(c), JANELA)
      await encerrar(online, false)
      expect(await estado(online)).toBe('encerrada')
    })
  })

  describe('a versão da prova e a folha de resposta', () => {
    const versao = (c: Cenario, aplicacao: string, numero: number) =>
      inserir('versao_da_prova', { escola_id: c.escolaId, ano_letivo_id: c.anoLetivoId, atividade_aplicada_id: aplicacao, numero, ordem: JSON.stringify({ questoes: [0, 1], alternativas: [[0, 1, 2, 3], [0, 1, 2, 3]] }) })
    const folha = (c: Cenario, aplicacao: string, alunoId: string, codigo: string, ajuste: Record<string, unknown> = {}) =>
      inserir('folha_resposta', { escola_id: c.escolaId, ano_letivo_id: c.anoLetivoId, atividade_aplicada_id: aplicacao, aluno_id: alunoId, versao: 1, codigo, ...ajuste })
    const codigo = () => randomUUID().replaceAll('-', '').slice(0, 12).toUpperCase()

    /** Uma aplicação do papel com duas versões (1 e 2), pronta para receber folhas. */
    async function comVersoes(c: Cenario): Promise<string> {
      const aplicacao = await aplicarNoPapel(c, { versoes: 2, embaralhar_questoes: true })
      await versao(c, aplicacao, 1)
      await versao(c, aplicacao, 2)
      return aplicacao
    }

    it('a versão vai de 1 a 4 e não se repete na aplicação; a mesma numeração em outra aplicação passa', async () => {
      const c = await novoCenario()
      const aplicacao = await aplicarNoPapel(c)
      for (const numero of [0, 5]) expect(await recusa(versao(c, aplicacao, numero)), String(numero)).toEqual({ codigo: '23514', restricao: 'versao_da_prova_numero_valido' })
      await versao(c, aplicacao, 1)
      await versao(c, aplicacao, 4)
      expect(await recusa(versao(c, aplicacao, 1))).toEqual({ codigo: '23505', restricao: 'versao_da_prova_numero_unico' })
      await versao(c, await aplicarNoPapel(c), 1)
    })

    it('a folha é de aluno da escola e de versão que a prova tem: o aluno da outra escola e a versão inexistente são recusados', async () => {
      const c = await novoCenario()
      const outra = await novoCenario()
      const aplicacao = await comVersoes(c)
      expect(await recusa(folha(c, aplicacao, outra.alunoId, codigo()))).toEqual({ codigo: '23503', restricao: 'folha_resposta_aluno_da_escola_fk' })
      expect(await recusa(folha(c, aplicacao, c.alunoId, codigo(), { versao: 3 }))).toEqual({ codigo: '23503', restricao: 'folha_resposta_versao_da_prova_fk' })
      await folha(c, aplicacao, c.alunoId, codigo(), { versao: 2 })
    })

    it('a folha e a versão são do ano da aplicação: o ano de outro ano letivo da escola é recusado nas duas', async () => {
      const c = await novoCenario()
      const outroAno = await id("insert into ano_letivo (escola_id, ano, inicio, fim, situacao) values ($1, 2027, '2027-02-01', '2027-12-15', 'planejado') returning id", [c.escolaId])
      const aplicacao = await comVersoes(c)
      expect(await recusa(folha(c, aplicacao, c.alunoId, codigo(), { ano_letivo_id: outroAno }))).toEqual({ codigo: '23503', restricao: 'folha_resposta_aplicacao_do_ano_da_escola_fk' })
      expect(await recusa(inserir('versao_da_prova', { escola_id: c.escolaId, ano_letivo_id: outroAno, atividade_aplicada_id: aplicacao, numero: 3, ordem: '{}' }))).toEqual({ codigo: '23503', restricao: 'versao_da_prova_aplicacao_do_ano_da_escola_fk' })
    })

    it('só uma folha ativa por aluno e aplicação: a segunda é recusada, e passa quando a primeira foi substituída (a reimpressão)', async () => {
      const c = await novoCenario()
      const aplicacao = await comVersoes(c)
      await folha(c, aplicacao, c.alunoId, codigo())
      expect(await recusa(folha(c, aplicacao, c.alunoId, codigo()))).toEqual({ codigo: '23505', restricao: 'folha_resposta_uma_ativa_por_aluno' })
      await cliente.query('update folha_resposta set substituida_em = now() where atividade_aplicada_id = $1 and aluno_id = $2', [aplicacao, c.alunoId])
      await folha(c, aplicacao, c.alunoId, codigo())
      // Outro aluno da mesma aplicação, e o mesmo aluno em outra aplicação, têm a sua.
      await folha(c, aplicacao, await novoUsuario(c.escolaId, 'aluno'), codigo())
      const outraAplicacao = await comVersoes(c)
      await folha(c, outraAplicacao, c.alunoId, codigo())
    })

    it('o código é único na escola, inclusive o da folha substituída; o mesmo código em outra escola passa', async () => {
      const c = await novoCenario()
      const outra = await novoCenario()
      const aplicacao = await comVersoes(c)
      const repetido = codigo()
      await folha(c, aplicacao, c.alunoId, repetido)
      await cliente.query('update folha_resposta set substituida_em = now() where atividade_aplicada_id = $1 and aluno_id = $2', [aplicacao, c.alunoId])
      expect(await recusa(folha(c, aplicacao, await novoUsuario(c.escolaId, 'aluno'), repetido))).toEqual({ codigo: '23505', restricao: 'folha_resposta_codigo_unico' })
      await folha(outra, await comVersoes(outra), outra.alunoId, repetido)
    })

    it('eliminar o aluno apaga a folha dele em cascata, e não a do colega nem a versão da prova', async () => {
      const c = await novoCenario()
      const colega = await novoUsuario(c.escolaId, 'aluno')
      const aplicacao = await comVersoes(c)
      for (const aluno of [c.alunoId, colega]) await folha(c, aplicacao, aluno, codigo())
      const contar = async (tabela: string) => Number((await cliente.query<{ total: string }>(`select count(*) as total from ${tabela} where atividade_aplicada_id = $1`, [aplicacao])).rows[0]?.total)
      expect([await contar('folha_resposta'), await contar('versao_da_prova')]).toEqual([2, 2])
      await cliente.query('delete from usuario where escola_id = $1 and id = $2', [c.escolaId, c.alunoId])
      expect([await contar('folha_resposta'), await contar('versao_da_prova')]).toEqual([1, 2])
    })
  })

  describe('quem lê a resposta sem letra', () => {
    it('a correção não conta o branco lido como resposta: a linha sem alternativa não entra nas respostas do aluno', async () => {
      const c = await novoCenario()
      const aplicacao = await papelComTentativa(c)
      await resposta(c, aplicacao, c.alunoId, 1, { alternativa: 2, origem: 'leitura', registrada_por: c.professorId })
      await resposta(c, aplicacao, c.alunoId, 2, { alternativa: null, origem: 'leitura', registrada_por: c.professorId })
      const pool = createPool({ url: urlDoScratch.toString(), maximoConexoes: 2, timeoutConexaoMs: 5_000, timeoutConsultaMs: 30_000 }, () => undefined)
      try {
        const banco = createDatabase(pool)
        const porAluno = await runInContext({ requisicaoId: randomUUID(), escolaId: c.escolaId, anoLetivoId: c.anoLetivoId }, () => new CorrecaoDeObjetivaRepository(banco).respostasPorAluno(aplicacao))
        expect([...(porAluno.get(c.alunoId) ?? [])]).toEqual([[1, 2]])
      } finally {
        await pool.end()
      }
    })
  })
})
