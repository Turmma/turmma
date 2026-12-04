import { runInContext, ExpurgoDeAcessoRepository, sessao } from '@educa/core'
import { ContaGlobalRepository } from '@educa/core/conta-global'
import { and, eq, isNull, sql } from 'drizzle-orm'
import { randomBytes, randomUUID } from 'node:crypto'
import pg from 'pg'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { urlDoBancoDeTeste } from '../../../../../tools/testes/integracao.setup.ts'
import { SessaoFixtures } from '../../../test/sessao.fixture.js'
import { TenantResolutionRepository } from './tenant-resolution.repository.js'

interface NoDoPlano {
  'Index Name'?: string
  'Node Type'?: string
  Plans?: NoDoPlano[]
}

function nosDoPlano(no: NoDoPlano | undefined): NoDoPlano[] {
  return no === undefined ? [] : [no, ...(no.Plans ?? []).flatMap(nosDoPlano)]
}

describe('ResolucaoDeTenantRepository: a resolução antes de haver escola devolve só o mínimo', () => {
  const bancada = new SessaoFixtures()
  let repositorio: TenantResolutionRepository

  beforeAll(() => {
    repositorio = new TenantResolutionRepository(bancada.banco)
  })

  afterAll(async () => {
    await bancada.fechar()
  })

  it('sessão pelo hash atual ou pelo anterior: acha a sessão e a escola dela, diz por qual achou, e traz só ids, estado, datas, papel e a inatividade', async () => {
    const professorEmA = await bancada.escolaComSessao('professor')
    const [atual, anterior] = [randomUUID(), randomUUID()]
    await bancada.pool.query('update sessao set refresh_hash = $1, refresh_hash_anterior = $2 where escola_id = $3 and id = $4', [atual, anterior, professorEmA.escolaId, professorEmA.sessaoId])

    const pelaAtual = await repositorio.sessaoParaRenovar(atual)
    expect(pelaAtual).toMatchObject({
      id: professorEmA.sessaoId,
      escolaId: professorEmA.escolaId,
      usuarioId: professorEmA.usuarioId,
      pelo: 'atual',
      papel: 'professor',
      atualApresentado: false,
      encerradaEm: null,
      desativadoEm: null,
      inatividadeAlunoMin: 30,
      inatividadeEquipeMin: 120,
    })
    expect(Object.keys(pelaAtual ?? {}).sort()).toEqual([
      'agora',
      'atualApresentado',
      'desativadoEm',
      'eliminacaoAgendadaEm',
      'encerradaEm',
      'escolaId',
      'expiraEm',
      'familia',
      'id',
      'inatividadeAlunoMin',
      'inatividadeEquipeMin',
      'motivo',
      'papel',
      'pelo',
      'rotacionadoEm',
      'ultimoUsoEm',
      'usuarioId',
    ])
    expect(await repositorio.sessaoParaRenovar(anterior)).toMatchObject({ id: professorEmA.sessaoId, pelo: 'anterior' })
    expect(await repositorio.sessaoParaRenovar(randomUUID())).toBeUndefined()
  })

  it('concorrência: a sessão fica travada até o fim da transação de quem a achou, e a segunda leitura espera', async () => {
    const aluno = await bancada.escolaComSessao()
    const atual = randomUUID()
    await bancada.pool.query('update sessao set refresh_hash = $1 where escola_id = $2 and id = $3', [atual, aluno.escolaId, aluno.sessaoId])
    const ordem: string[] = []
    let liberar: () => void = () => undefined
    const travada = new Promise<void>((resolver) => (liberar = resolver))
    const primeira = bancada.banco.transaction(async (tx) => {
      await new TenantResolutionRepository(tx).sessaoParaRenovar(atual)
      ordem.push('primeira travou')
      await travada
      ordem.push('primeira terminou')
    })
    await expect.poll(() => ordem.length).toBe(1)
    const segunda = bancada.banco.transaction(async (tx) => {
      await new TenantResolutionRepository(tx).sessaoParaRenovar(atual)
      ordem.push('segunda leu')
    })
    await new Promise((resolver) => setTimeout(resolver, 300))
    liberar()
    await Promise.all([primeira, segunda])
    expect(ordem).toEqual(['primeira travou', 'primeira terminou', 'segunda leu'])
  })

  it('usuários ativos da conta: os de cada escola, só id, escola e papel, e nunca o desativado nem o de outra conta', async () => {
    const professorEmA = await bancada.escolaComSessao('professor')
    const escolaB = await bancada.escola()
    const professorEmB = await bancada.sessao(escolaB, 'professor')
    const { rows } = await bancada.pool.query<{ conta_id: string }>('select conta_id from usuario where id = $1', [professorEmA.usuarioId])
    const contaId = rows[0]?.conta_id ?? ''
    // A mesma conta passa a ter usuário também na escola B, e um coordenador desativado nela.
    const { rows: novos } = await bancada.pool.query<{ id: string }>(
      "insert into usuario (escola_id, conta_id, papel, nome) values ($1, $2, 'professor', 'Pessoa sintética'), ($1, $2, 'coordenador', 'Pessoa sintética') returning id, papel",
      [escolaB, contaId],
    )
    try {
      const [professorDaContaEmB, coordenadorDesativado] = novos.map((linha) => linha.id)
      await bancada.pool.query('update usuario set desativado_em = now() where id = $1', [coordenadorDesativado])

      const ativos = await repositorio.usuariosAtivosDaConta(contaId)
      expect(ativos).toEqual(
        expect.arrayContaining([
          { usuarioId: professorEmA.usuarioId, escolaId: professorEmA.escolaId, papel: 'professor' },
          { usuarioId: professorDaContaEmB, escolaId: escolaB, papel: 'professor' },
        ]),
      )
      expect(ativos).toHaveLength(2)
      expect(ativos.map((ativo) => ativo.usuarioId)).not.toContain(professorEmB.usuarioId)
      for (const ativo of ativos) expect(Object.keys(ativo).sort()).toEqual(['escolaId', 'papel', 'usuarioId'])
    } finally {
      await bancada.pool.query('delete from usuario where id = any($1::uuid[])', [novos.map((linha) => linha.id)])
    }
  })

  it('contaPorEmail acha a conta sem diferença de caixa e devolve só id, hash e se o MFA está ativo; e-mail que não existe dá nada', async () => {
    const email = `Sintetico-${randomUUID()}@educa.invalid`
    const [contaId] = await repositorio.createContas([email])
    try {
      expect(await repositorio.contaPorEmail(email.toLowerCase())).toEqual({ id: contaId, senhaHash: null, mfaAtivo: false })
      await bancada.pool.query("update conta set senha_hash = 'hash-sintetico', mfa_ativado_em = now() where id = $1", [contaId])
      expect(await repositorio.contaPorEmail(email.toUpperCase())).toEqual({ id: contaId, senhaHash: 'hash-sintetico', mfaAtivo: true })
      expect(await repositorio.contaPorEmail(`outro-${email}`)).toBeUndefined()
    } finally {
      await bancada.pool.query('delete from conta where id = $1', [contaId])
    }
  })

  it('gravarFalhaDeLoginPorEmail grava login_falho sem escola e sem usuário, só com o IP', async () => {
    const ip = `10.${String(Math.floor(Math.random() * 250))}.${String(Math.floor(Math.random() * 250))}.7`
    await repositorio.saveFalhaDeLoginPorEmail(ip)
    const { rows } = await bancada.pool.query<{ escola_id: string | null; usuario_id: string | null; evento: string }>(
      "select escola_id, usuario_id, evento from registro_acesso where ip = $1::inet and em > now() - interval '1 minute'",
      [ip],
    )
    expect(rows).toEqual([{ escola_id: null, usuario_id: null, evento: 'login_falho' }])
  })

  it('criarContas grava só o e-mail e devolve só os ids; o mesmo e-mail com outra caixa é recusado', async () => {
    const email = `Sintetico-${randomUUID()}@educa.invalid`
    const [contaId] = await repositorio.createContas([email])
    try {
      expect(contaId).toMatch(/^[0-9a-f-]{36}$/)
      await expect(repositorio.createContas([email.toLowerCase()])).rejects.toMatchObject({ cause: { code: '23505' } })
    } finally {
      await bancada.pool.query('delete from conta where id = $1', [contaId])
    }
    expect(await repositorio.createContas([])).toEqual([])
  })
  it('ativarMfa só ativa com o segredo que foi conferido: se outra aba configurou um segredo novo no meio, nada é ativado e nenhum código é gravado', async () => {
    const { rows } = await bancada.pool.query<{ id: string }>('insert into conta (email) values ($1) returning id', [`ativacao-${randomUUID()}@escola.invalid`])
    const contaId = rows[0]?.id ?? ''
    try {
      const gravado = Buffer.from('segredo-cifrado-sintetico-gravado')
      await bancada.pool.query('update conta set mfa_segredo_cifrado = $1, mfa_chave_versao = 1 where id = $2', [gravado, contaId])
      const hmacs = Array.from({ length: 10 }, (_, indice) => `${String(indice).padStart(2, '0')}${'h'.repeat(41)}`)
      const conferidoAntes = Buffer.from('segredo-cifrado-sintetico-anterior')
      expect(await bancada.banco.transaction((tx) => new TenantResolutionRepository(tx).ativarMfa(contaId, conferidoAntes, 100, hmacs))).toBe(false)
      const { rows: depois } = await bancada.pool.query<{ ativo: boolean; codigos: string }>(
        'select mfa_ativado_em is not null as ativo, (select count(*) from codigo_recuperacao where conta_id = $1) as codigos from conta where id = $1',
        [contaId],
      )
      expect(depois).toEqual([{ ativo: false, codigos: '0' }])
      // Com o segredo gravado, ativa.
      expect(await bancada.banco.transaction((tx) => new TenantResolutionRepository(tx).ativarMfa(contaId, gravado, 100, hmacs))).toBe(true)
    } finally {
      await bancada.pool.query('delete from conta where id = $1', [contaId])
    }
  })

  it('rede por IP de saída (15.2): devolve só o número de escolas da rede daquele IP; IP de rede nenhuma dá 0; o mesmo IP em duas redes fica com a maior', async () => {
    // IPs da faixa de documentação, sorteados: a rede de uma execução anterior não responde por esta.
    const sorteado = () => `2001:db8:15:${randomUUID().slice(0, 4)}::${randomUUID().slice(0, 4)}`
    const [daRede, deOutroEndereco, deNinguem, deDuasRedes] = [sorteado(), sorteado(), sorteado(), sorteado()]
    await bancada.redeComEscolas(3, [deOutroEndereco, daRede])
    await bancada.redeComEscolas(1, [deDuasRedes])
    await bancada.redeComEscolas(2, [deDuasRedes])
    expect(await repositorio.escolasDaRedeDoIpDeSaida(daRede)).toBe(3)
    expect(await repositorio.escolasDaRedeDoIpDeSaida(deOutroEndereco)).toBe(3)
    expect(await repositorio.escolasDaRedeDoIpDeSaida(deNinguem)).toBe(0)
    expect(await repositorio.escolasDaRedeDoIpDeSaida(deDuasRedes)).toBe(2)
    // A escola avulsa da bancada, numa rede sem IP de saída, não empresta escola a IP nenhum.
    await bancada.escola()
    expect(await repositorio.escolasDaRedeDoIpDeSaida('192.0.2.77')).toBe(0)
  })

  it('encerrar as sessões abertas de uma conta desce pelo índice parcial de conta, sem varrer a tabela, e só encerra as dela', async () => {
    const professor = await bancada.escolaComSessao('professor')
    const outro = await bancada.escolaComSessao('professor')
    const { rows } = await bancada.pool.query<{ conta_id: string }>('select conta_id from usuario where id = $1', [professor.usuarioId])
    const contaId = rows[0]?.conta_id ?? ''
    await bancada.pool.query('update sessao set conta_id = $1 where id = $2', [contaId, professor.sessaoId])

    const { sql: texto, params } = bancada.banco
      .update(sessao)
      .set({ encerradaEm: sql`now()`, motivo: 'mfa_redefinido' })
      .where(and(eq(sessao.contaId, contaId), isNull(sessao.encerradaEm)))
      .toSQL()
    const cliente = await bancada.pool.connect()
    try {
      await cliente.query('begin')
      // O volume, sem montar as FKs e só nesta transação: as sessões abertas de outras contas. Com a tabela quase vazia, o plano dependeria do que as outras suítes deixaram no banco.
      await cliente.query('set local session_replication_role = replica')
      const abertas = await cliente.query(
        `insert into sessao (escola_id, conta_id, usuario_id, metodo, familia, refresh_hash, expira_em)
         select gen_random_uuid(), gen_random_uuid(), gen_random_uuid(), 'email', gen_random_uuid(), 'volume-' || gen_random_uuid(), now() + interval '1 day' from generate_series(1, 4000)`,
      )
      // O volume só prova se existe.
      expect(abertas.rowCount).toBe(4000)
      await cliente.query('analyze sessao')
      await cliente.query('set local enable_seqscan = off')
      const { rows: plano } = await cliente.query<{ 'QUERY PLAN': Array<{ Plan: NoDoPlano }> }>(`explain (format json) ${texto}`, params)
      const nos = nosDoPlano(plano[0]?.['QUERY PLAN'][0]?.Plan)
      expect(nos.map((no) => no['Index Name']).filter(Boolean)).toContain('sessao_conta_aberta_idx')
      expect(nos.map((no) => no['Node Type'])).not.toContain('Seq Scan')
    } finally {
      await cliente.query('rollback')
      cliente.release()
    }

    expect(await new ContaGlobalRepository(bancada.banco).encerrarSessoesDaConta(contaId, 'mfa_redefinido')).toBe(1)
    const { rows: sessoes } = await bancada.pool.query<{ id: string; motivo: string | null }>('select id, motivo from sessao where id = any($1::uuid[]) order by id', [[professor.sessaoId, outro.sessaoId]])
    expect(sessoes).toEqual(expect.arrayContaining([{ id: professor.sessaoId, motivo: 'mfa_redefinido' }, { id: outro.sessaoId, motivo: null }]))
    expect(await new ContaGlobalRepository(bancada.banco).encerrarSessoesDaConta(contaId, 'mfa_redefinido')).toBe(0)
  })

  describe('concorrência (17.0): a limpeza da conta sem uso e o convite para o mesmo e-mail ao mesmo tempo', () => {
    /** Uma conta com e-mail e senha cujo único usuário, professor em A, já foi desativado: é o que a limpeza procura. */
    async function contaSemUso(): Promise<{ contaId: string; email: string; escolaId: string }> {
      const escolaId = await bancada.escola()
      const email = `equipe-${randomUUID()}@escola.invalid`
      const { rows } = await bancada.pool.query<{ id: string }>("insert into conta (email, senha_hash) values ($1, 'hash-sintetico') returning id", [email])
      const contaId = rows[0]?.id ?? ''
      await bancada.pool.query("insert into usuario (escola_id, conta_id, papel, nome, desativado_em) values ($1, $2, 'professor', 'Pessoa sintética', now())", [escolaId, contaId])
      return { contaId, email, escolaId }
    }

    const emailDaConta = async (contaId: string) => (await bancada.pool.query<{ email: string | null }>('select email from conta where id = $1', [contaId])).rows[0]?.email

    it('o convite trava a conta primeiro: o lote da madrugada, rodando no meio, pula a conta e não apaga o e-mail', async () => {
      const { contaId, email, escolaId } = await contaSemUso()
      let liberar = (): void => undefined
      const segura = new Promise<void>((resolver) => {
        liberar = resolver
      })
      let travou = (): void => undefined
      const travada = new Promise<void>((resolver) => {
        travou = resolver
      })
      const convite = runInContext({ requisicaoId: randomUUID(), escolaId }, () =>
        bancada.banco.transaction(async (tx) => {
          const achada = await new ContaGlobalRepository(tx).contaParaConvite(email)
          travou()
          await segura
          return achada
        }),
      )
      await travada
      try {
        await new ExpurgoDeAcessoRepository(bancada.banco).clearLoteDeContasSemUso(new Date(), 5_000)
        expect(await emailDaConta(contaId)).toBe(email)
      } finally {
        // Também quando a asserção cai: sem soltar a transação do convite, o caso ficaria pendurado até o prazo.
        liberar()
      }
      expect(await convite).toEqual({ id: contaId, nova: false })
      expect(await emailDaConta(contaId)).toBe(email)
    })

    it('a limpeza trava a conta primeiro: o convite espera o commit dela, não acha mais o e-mail e cria outra conta com ele', async () => {
      const { contaId, email } = await contaSemUso()
      const limpeza = new pg.Client({ connectionString: urlDoBancoDeTeste() })
      await limpeza.connect()
      try {
        // A limpeza no meio da transação: a conta travada e o e-mail já apagado, sem commit.
        await limpeza.query('begin')
        await limpeza.query('select id from conta where id = $1 for update', [contaId])
        await limpeza.query('update conta set email = null, senha_hash = null where id = $1', [contaId])
        const convite = runInContext({ requisicaoId: randomUUID() }, () => bancada.banco.transaction((tx) => new ContaGlobalRepository(tx).contaParaConvite(email)))
        const antesDoCommit = await Promise.race([convite.then(() => 'terminou'), new Promise<string>((resolver) => setTimeout(() => resolver('esperando'), 300))])
        expect(antesDoCommit).toBe('esperando')
        await limpeza.query('commit')
        const achada = await convite
        expect(achada.nova).toBe(true)
        expect(achada.id).not.toBe(contaId)
        expect(await emailDaConta(achada.id)).toBe(email)
        expect(await emailDaConta(contaId)).toBeNull()
      } finally {
        await limpeza.end()
      }
    })
  })
  describe('a posse do e-mail (acesso-e-convites, 7.0) é lida da conta do convite', () => {
    const contaComUsuarioEm = async (escolaId: string, verificada: boolean) => {
      const email = `posse-${randomUUID()}@escola.invalid`
      const { rows } = await bancada.pool.query<{ id: string }>(`insert into conta (email, email_verificado_em) values ($1, ${verificada ? 'now()' : 'null'}) returning id`, [email])
      const contaId = rows[0]?.id ?? ''
      await bancada.pool.query("insert into usuario (escola_id, conta_id, papel, nome, desativado_em) values ($1, $2, 'professor', 'Pessoa sintética', now())", [escolaId, contaId])
      return { email, contaId }
    }

    it('duas contas no banco: cada uma devolve a própria posse, o próprio cruzamento e o próprio e-mail, e a conta que não existe devolve nada', async () => {
      const [escolaA, escolaB] = [await bancada.escola(), await bancada.escola()]
      const verificada = await contaComUsuarioEm(escolaA, true)
      const pendente = await contaComUsuarioEm(escolaA, false)

      // O usuário em A, mesmo inativo, é "outra escola" para o convite de B; para o convite de A não há outra.
      expect(await repositorio.posseDaConta(verificada.contaId, escolaB)).toEqual({ emailVerificado: true, cruzaEscolas: true })
      expect(await repositorio.posseDaConta(pendente.contaId, escolaB)).toEqual({ emailVerificado: false, cruzaEscolas: true })
      expect(await repositorio.posseDaConta(pendente.contaId, escolaA)).toEqual({ emailVerificado: false, cruzaEscolas: false })
      expect(await repositorio.posseDaConta(randomUUID(), escolaB)).toBeUndefined()
      expect(await repositorio.emailDaConta(verificada.contaId)).toBe(verificada.email)
      expect(await repositorio.emailDaConta(pendente.contaId)).toBe(pendente.email)
      expect(await repositorio.emailDaConta(randomUUID())).toBeUndefined()
    })

    it('contaEmUso: usuário ativo serve; usuário desativado só serve esperando convite válido (não usado, não revogado, no prazo); sem nada, a conta não serve', async () => {
      const escola = await bancada.escola()
      // Cada estado do convite é uma coluna a mais: o vencido nasce no prazo (o check do convite pede prazo no futuro) e é vencido depois.
      const estados = {
        valido: { usado: 'null', revogado: 'null', vencido: false, serve: true },
        usado: { usado: 'now()', revogado: 'null', vencido: false, serve: false },
        revogado: { usado: 'null', revogado: 'now()', vencido: false, serve: false },
        vencido: { usado: 'null', revogado: 'null', vencido: true, serve: false },
      } as const
      for (const [nome, estado] of Object.entries(estados)) {
        const { contaId } = await contaComUsuarioEm(escola, false)
        const { rows } = await bancada.pool.query<{ id: string }>('select id from usuario where conta_id = $1 and escola_id = $2', [contaId, escola])
        const usuarioId = rows[0]?.id ?? ''
        await bancada.pool.query(
          `insert into convite (escola_id, token_hash, tipo, usuario_id, expira_em, usado_em, revogado_em) values ($1, $2, 'professor', $3, now() + interval '7 days', ${estado.usado}, ${estado.revogado})`,
          [escola, randomBytes(32).toString('hex'), usuarioId],
        )
        if (estado.vencido) await bancada.pool.query("update convite set expira_em = now() - interval '1 second' where usuario_id = $1", [usuarioId])
        expect(await repositorio.contaEmUso(contaId), nome).toBe(estado.serve)
      }
      const semConvite = await contaComUsuarioEm(escola, false)
      expect(await repositorio.contaEmUso(semConvite.contaId)).toBe(false)
      const ativa = await contaComUsuarioEm(escola, false)
      await bancada.pool.query('update usuario set desativado_em = null where conta_id = $1', [ativa.contaId])
      expect(await repositorio.contaEmUso(ativa.contaId)).toBe(true)
      expect(await repositorio.contaEmUso(randomUUID())).toBe(false)
    })
  })
})
