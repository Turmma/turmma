import { createDatabase, createPool, runInContext, type DatabasePool } from '@educa/core'
import { correcaoDoLoteResponseSchema, listaDeAtividadesAplicadasResponseSchema } from '@educa/shared'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { urlDoBancoDeTeste } from '../../../../../tools/testes/integracao.setup.ts'
import { MedidorDeTeste } from '../../../../../tools/testes/metricas.ts'
import { subirApi, type TestApi } from '../../../test/test-api.js'
import { aplicarAtividade, criarAtividade, rotasDaAtividade, semearLote, type EstadoSemeado, type RotasDaAtividade } from '../../../test/atividade.fixture.js'
import { montarEscolaComAssistente, vincularProfessor, type EscolaComAssistente } from '../../../test/escola-assistente.fixture.js'
import { SessaoFixtures, type TestSessao } from '../../../test/sessao.fixture.js'
import { semearVolumeDoPlano, tirarAsOutrasEscolas } from '../../../test/volume-do-plano.fixture.js'
import { AtividadeAplicadaRepository } from '../atividade-aplicada/atividade-aplicada.repository.js'
import { CorrecaoRepository } from './correcao.repository.js'

/**
 * O lote da tela (correcao-e-atencao, 2.0; Tech Spec 5.8): com mais de um lote na mesma aplicação, a correção, a lista da turma e (em `semana-itens.int.test.ts`) a Semana leem **um**: o pendente, senão o
 * aprovado, senão o rejeitado mais novo, nunca o substituído. Ninguém grava `substituida` pela rota até a 5.0, então os lotes são semeados por SQL (`semearLote`), com o id na ordem que o caso pede.
 */
describe('o lote da tela (correcao-e-atencao, 2.0)', () => {
  const bancada = new SessaoFixtures()
  const medidor = new MedidorDeTeste()
  let api: TestApi
  let rotas: RotasDaAtividade
  let apoio: DatabasePool
  let a: EscolaComAssistente
  let b: EscolaComAssistente

  const contextoDe = (escola: EscolaComAssistente, sessao: TestSessao) => ({ requisicaoId: randomUUID(), escolaId: escola.escolaId, usuarioId: sessao.usuarioId, papel: 'professor' as const, sessaoId: sessao.sessaoId, anoLetivoId: escola.anoLetivoId })

  beforeAll(async () => {
    api = await subirApi(medidor.medidor, { ambiente: { LIMITE_REQ_USUARIO_MIN: '1000', LIMITE_REQ_ESCOLA_MIN: '1000' } })
    rotas = rotasDaAtividade(api)
    apoio = createPool({ url: urlDoBancoDeTeste(), maximoConexoes: 4, timeoutConexaoMs: 5_000, timeoutConsultaMs: 30_000 }, () => undefined)
    a = await montarEscolaComAssistente(api, bancada)
    b = await montarEscolaComAssistente(api, bancada)
  })

  afterAll(async () => {
    await api.app.close()
    await apoio.end()
    await bancada.fechar()
    await medidor.encerrar()
  })

  /** Uma aplicação nova de Química no 2ºB, ainda aberta: o lote da tela não depende do estado dela, e os lotes são semeados. */
  const aplicacaoNova = async (escola: EscolaComAssistente): Promise<string> => aplicarAtividade(rotas, escola.professora, await criarAtividade(bancada, escola), escola.turma)

  /** O que a correção e a lista da turma mostram da aplicação: o id e o estado do lote que cada uma lê. */
  async function oQueATelaMostra(escola: EscolaComAssistente, aplicacaoId: string) {
    const correcao = await rotas.correcao(escola.professora, aplicacaoId)
    expect(correcao.status).toBe(200)
    const lida = correcaoDoLoteResponseSchema.parse(correcao.corpo)
    const lista = listaDeAtividadesAplicadasResponseSchema.parse((await rotas.listar(escola.professora, `?turmaId=${escola.turma}&limite=100`)).corpo)
    const daLista = lista.itens.find((item) => item.id === aplicacaoId)?.entrega
    return { correcao: lida.entrega, lista: daLista }
  }

  async function semear(escola: EscolaComAssistente, aplicacaoId: string, lotes: readonly (readonly [EstadoSemeado, number])[]): Promise<string[]> {
    const ids: string[] = []
    for (const [estado, posicao] of lotes) ids.push(await semearLote(bancada, escola, aplicacaoId, estado, { posicao }))
    return ids
  }

  it('com o aprovado e o recorrigido pendente, a correção e a lista mostram o pendente, mesmo com um rejeitado mais novo na aplicação', async () => {
    const aplicacao = await aplicacaoNova(a)
    // O pendente (posição 2) é mais velho que o rejeitado (posição 3): a ordem só por id escolheria o rejeitado.
    const [aprovado, pendente, rejeitado] = await semear(a, aplicacao, [['aprovada', 1], ['pendente', 2], ['rejeitada', 3]]) as [string, string, string]
    const tela = await oQueATelaMostra(a, aplicacao)
    expect(tela.correcao).toEqual({ id: pendente, estado: 'pendente' })
    expect(tela.lista).toEqual({ id: pendente, estado: 'pendente' })
    expect([aprovado, rejeitado]).not.toContain(tela.correcao.id)
  })

  it('com o aprovado e o recorrigido rejeitado, a correção e a lista mostram o aprovado, e o rejeitado é o mais novo', async () => {
    const aplicacao = await aplicacaoNova(a)
    const [aprovado] = await semear(a, aplicacao, [['aprovada', 1], ['rejeitada', 2]]) as [string, string]
    const tela = await oQueATelaMostra(a, aplicacao)
    expect(tela.correcao).toEqual({ id: aprovado, estado: 'aprovada' })
    expect(tela.lista).toEqual({ id: aprovado, estado: 'aprovada' })
  })

  it('com o lote substituído e o novo aprovado, a correção e a lista mostram o novo, e o substituído é o mais novo por id', async () => {
    const aplicacao = await aplicacaoNova(a)
    // O substituído nasce na posição 5 e o aprovado novo na 4: o id maior é o do substituído, que a tela nunca lê. O aprovado novo substitui o outro (`substitui_id`), e a FK exige que ele exista antes.
    const substituido = await semearLote(bancada, a, aplicacao, 'substituida', { posicao: 5 })
    const novo = await semearLote(bancada, a, aplicacao, 'aprovada', { posicao: 4, substituiId: substituido })
    const tela = await oQueATelaMostra(a, aplicacao)
    expect(tela.correcao).toEqual({ id: novo, estado: 'aprovada' })
    expect(tela.lista).toEqual({ id: novo, estado: 'aprovada' })
  })

  it('sem pendente nem aprovado, a tela mostra o rejeitado mais novo, e não o mais velho', async () => {
    const aplicacao = await aplicacaoNova(a)
    const [, maisNovo] = await semear(a, aplicacao, [['rejeitada', 1], ['rejeitada', 2]]) as [string, string]
    const tela = await oQueATelaMostra(a, aplicacao)
    expect(tela.correcao).toEqual({ id: maisNovo, estado: 'rejeitada' })
    expect(tela.lista).toEqual({ id: maisNovo, estado: 'rejeitada' })
  })

  it('o pendente vale mais que o aprovado, também quando o aprovado é o mais novo por id', async () => {
    const aplicacao = await aplicacaoNova(a)
    const [pendente] = (await semear(a, aplicacao, [['pendente', 1], ['aprovada', 2]])) as [string, string]
    const tela = await oQueATelaMostra(a, aplicacao)
    expect(tela.correcao).toEqual({ id: pendente, estado: 'pendente' })
    expect(tela.lista).toEqual({ id: pendente, estado: 'pendente' })
  })

  it('o lote da tela é o da aplicação, e não o da turma: duas aplicações do 2ºB mostram cada uma o seu, pela correção e pela lista', async () => {
    const primeira = await aplicacaoNova(a)
    const segunda = await aplicacaoNova(a)
    const [aprovadoDaPrimeira] = (await semear(a, primeira, [['aprovada', 1]])) as [string]
    const [pendenteDaSegunda] = (await semear(a, segunda, [['pendente', 2], ['rejeitada', 3]])) as [string, string]
    expect(await oQueATelaMostra(a, primeira)).toEqual({ correcao: { id: aprovadoDaPrimeira, estado: 'aprovada' }, lista: { id: aprovadoDaPrimeira, estado: 'aprovada' } })
    expect(await oQueATelaMostra(a, segunda)).toEqual({ correcao: { id: pendenteDaSegunda, estado: 'pendente' }, lista: { id: pendenteDaSegunda, estado: 'pendente' } })
  })

  it('a lista traz só as aplicações da turma pedida, com o lote da tela de cada uma, mesmo com a professora em duas turmas da escola', async () => {
    const c = await montarEscolaComAssistente(api, bancada)
    await vincularProfessor(bancada, c, c.professora.usuarioId, c.outraTurma, c.quimica)
    const doSegundoB = await aplicarAtividade(rotas, c.professora, await criarAtividade(bancada, c), c.turma)
    const doSegundoC = await aplicarAtividade(rotas, c.professora, await criarAtividade(bancada, c, { turmaId: c.outraTurma }), c.outraTurma)
    const loteDoSegundoC = await semearLote(bancada, c, doSegundoC, 'pendente', { posicao: 1, turmaId: c.outraTurma })
    const idsDe = async (turmaId: string) => listaDeAtividadesAplicadasResponseSchema.parse((await rotas.listar(c.professora, `?turmaId=${turmaId}&limite=100`)).corpo).itens.map((item) => item.id)
    expect(await idsDe(c.turma)).toEqual([doSegundoB])
    const doC = listaDeAtividadesAplicadasResponseSchema.parse((await rotas.listar(c.professora, `?turmaId=${c.outraTurma}&limite=100`)).corpo).itens
    expect(doC.map((item) => [item.id, item.entrega?.id])).toEqual([[doSegundoC, loteDoSegundoC]])
  })

  it('a aplicação que só tem o lote substituído não tem lote da tela: a correção responde como inexistente e a lista traz `entrega: null`', async () => {
    const aplicacao = await aplicacaoNova(a)
    await semear(a, aplicacao, [['substituida', 1]])
    const semLote = await rotas.correcao(a.professora, aplicacao)
    const doInexistente = await rotas.correcao(a.professora, randomUUID())
    expect([semLote.status, semLote.corpo.erro?.codigo]).toEqual([doInexistente.status, doInexistente.corpo.erro?.codigo])
    expect(semLote.status).toBe(404)
    const lista = listaDeAtividadesAplicadasResponseSchema.parse((await rotas.listar(a.professora, `?turmaId=${a.turma}&limite=100`)).corpo)
    expect(lista.itens.find((item) => item.id === aplicacao)?.entrega).toBeNull()
  })

  it('o lote da escola A não é lido com a aplicação da B, nem pela rota nem pelo repository no contexto da A, e o da B (com os três estados) fica inteiro na B', async () => {
    const deB = await aplicacaoNova(b)
    const [, pendenteDaB] = (await semear(b, deB, [['aprovada', 1], ['pendente', 2], ['rejeitada', 3]])) as [string, string, string]
    const inexistente = randomUUID()

    // A rota: a aplicação da B e a que não existe respondem igual.
    const daB = await rotas.correcao(a.professora, deB)
    const doInexistente = await rotas.correcao(a.professora, inexistente)
    expect([daB.status, daB.corpo.erro?.codigo]).toEqual([doInexistente.status, doInexistente.corpo.erro?.codigo])
    expect(daB.status).toBe(404)
    expect(JSON.stringify(daB.corpo)).not.toContain(pendenteDaB)

    // O repository, no contexto da A, com a aplicação da B: nenhum lote, e a aplicação nem é achada.
    const noContextoDaA = runInContext(contextoDe(a, a.professora), async () => {
      const banco = createDatabase(apoio)
      return { lote: await new CorrecaoRepository(banco).loteDaAplicacao(deB), aplicacao: await new AtividadeAplicadaRepository(banco).porId(deB) }
    })
    expect(await noContextoDaA).toEqual({ lote: undefined, aplicacao: undefined })

    // E no contexto da B, o mesmo código acha o pendente: o vazio de cima é do escopo, e não de a aplicação não ter lote.
    const noContextoDaB = await runInContext(contextoDe(b, b.professora), async () => (await new CorrecaoRepository(createDatabase(apoio)).loteDaAplicacao(deB))?.entregaId)
    expect(noContextoDaB).toBe(pendenteDaB)
  })

  it('o `EXPLAIN` da lista da turma desce pelo índice da entrega que começa pela escola e pela turma, com o volume da escola', async () => {
    const cliente = await bancada.pool.connect()
    try {
      await cliente.query('begin')
      // O volume sem montar as FKs: só dentro desta transação, que termina em `rollback`.
      await cliente.query('set local session_replication_role = replica')
      const aplicacoes = await cliente.query(
        `insert into atividade_aplicada (escola_id, ano_letivo_id, turma_id, artefato_id, avaliativa, estado, aplicada_por, aplicada_em)
         select $1, $2, case when n % 40 = 0 then $3::uuid else gen_random_uuid() end, gen_random_uuid(), false, 'aberta', $4, now() - n * interval '1 minute' from generate_series(1, 4000) as n`,
        [a.escolaId, a.anoLetivoId, a.turma, a.professora.usuarioId],
      )
      const lotes = await cliente.query(
        `insert into entrega (escola_id, ano_letivo_id, turma_id, funcao, tipo, atividade_aplicada_id, estado, criada_em)
         select $1, $2, case when n % 40 = 0 then $3::uuid else gen_random_uuid() end, 'correcao_de_objetiva', 'lote_de_correcao', gen_random_uuid(), 'pendente', now() - n * interval '1 minute' from generate_series(1, 4000) as n`,
        [a.escolaId, a.anoLetivoId, a.turma],
      )
      expect([aplicacoes.rowCount, lotes.rowCount]).toEqual([4000, 4000])
      // As entregas das outras escolas saem da transação: o lote da tela tem de descer pela turma, e não pelo `entrega_ano_idx`.
      await tirarAsOutrasEscolas(cliente, a.escolaId, ['entrega'])
      // As outras tabelas que a lista da turma junta, na mesma transação.
      await semearVolumeDoPlano(cliente, { escolaId: a.escolaId, anoLetivoId: a.anoLetivoId, turmaId: a.turma, disciplinaId: a.quimica, autorId: a.professora.usuarioId }, ['usuario', 'vinculo', 'artefato', 'tentativa_atividade', 'tempo_adicional', 'contestacao_de_questao'])
      for (const tabela of ['atividade_aplicada', 'entrega']) await cliente.query(`analyze ${tabela}`)
      // Com o `seqscan` e o `bitmapscan` desligados o teste prova que há um caminho pelo índice com a escola e a turma, e não que o planejador o escolhe com as estatísticas reais.
      await cliente.query('set local enable_seqscan = off')
      await cliente.query('set local enable_bitmapscan = off')

      const consulta = runInContext(contextoDe(a, a.professora), () => new AtividadeAplicadaRepository(createDatabase(apoio)).consultaDaLista({ turmaId: a.turma, limite: 20 }))
      const { sql: texto, params } = consulta.toSQL()
      const { rows } = await cliente.query<{ 'QUERY PLAN': Array<{ Plan: Record<string, unknown> }> }>(`explain (format json) ${texto}`, params as unknown[])
      const nos: Array<Record<string, unknown>> = []
      const andar = (no: Record<string, unknown> | undefined): void => {
        if (no === undefined) return
        nos.push(no)
        for (const filho of (no['Plans'] as Array<Record<string, unknown>> | undefined) ?? []) andar(filho)
      }
      andar(rows[0]?.['QUERY PLAN'][0]?.Plan)
      const resumo = nos.map((no) => `${String(no['Node Type'])} ${String(no['Relation Name'] ?? '-')} ${String(no['Index Name'] ?? '-')} ${String(no['Index Cond'] ?? '')}`).join(' > ')
      const daEntrega = nos.filter((no) => no['Relation Name'] === 'entrega')
      // O lote da tela é uma subconsulta da lista: ela aparece, lê só o índice da entrega que começa pela escola e pela turma, e nunca varre a tabela.
      expect(daEntrega.length, resumo).toBeGreaterThan(0)
      for (const no of daEntrega) {
        expect(String(no['Index Name']), resumo).toBe('entrega_turma_idx')
        expect(String(no['Index Cond']), resumo).toMatch(/escola_id.*turma_id/)
        expect(no['Node Type'], resumo).not.toBe('Seq Scan')
      }
    } finally {
      await cliente.query('rollback')
      cliente.release()
    }
  })

  it('o `EXPLAIN` das duas leituras do lote no papel, com a escola fora da estatística, entra pela entrega e pela aplicação, na escola (assistente-e-papel-na-discursiva, 8.0; regra 80, item 8)', async () => {
    const cliente = await bancada.pool.connect()
    try {
      await cliente.query('begin')
      await cliente.query('set local session_replication_role = replica')
      // Mil escolas de fundo e o `analyze` antes de a escola medida ter linha: para o planejador ela é uma escola nova entre muitas, estimada pela média. Com poucas escolas na estatística ela valeria uma linha, todo índice que começa pela
      // escola empataria e o plano mudaria de uma execução para a outra (o caso de `entrega.int.test.ts`, que por isso mede a passada linear, e não o índice).
      const grupos = 'select gen_random_uuid() as escola, gen_random_uuid() as ano, gen_random_uuid() as entrega, gen_random_uuid() as aplicacao from generate_series(1, 1000)'
      const doLote = (origem: string, alunos: number) =>
        `insert into correcao (escola_id, ano_letivo_id, entrega_id, atividade_aplicada_id, aluno_id, acertos, total, em_branco, por_habilidade) select e.escola, e.ano, e.entrega, e.aplicacao, gen_random_uuid(), 0, 3, 3, '[]'::jsonb from ${origem}, generate_series(1, ${String(alunos)}) n`
      const dosLancamentos = (origem: string, lancamentos: number) =>
        `insert into correcao_discursiva (escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id, numero, versao, cega, corrigida_por) select e.escola, e.ano, e.aplicacao, gen_random_uuid(), 4 + n % 2, 1, false, gen_random_uuid() from ${origem}, generate_series(1, ${String(lancamentos)}) n`
      await cliente.query(doLote(`(${grupos}) e`, 40))
      await cliente.query(dosLancamentos(`(${grupos}) e`, 40))
      for (const tabela of ['correcao', 'correcao_discursiva']) await cliente.query(`analyze ${tabela}`)
      // A escola medida: o lote pedido e a aplicação pedida entre outros cem dela.
      const [entregaPedida, aplicacaoPedida] = [randomUUID(), randomUUID()]
      const daEscola = `(select '${a.escolaId}'::uuid as escola, '${a.anoLetivoId}'::uuid as ano, case when g = 1 then '${entregaPedida}'::uuid else gen_random_uuid() end as entrega, case when g = 1 then '${aplicacaoPedida}'::uuid else gen_random_uuid() end as aplicacao from generate_series(1, 101) g) e`
      expect([(await cliente.query(doLote(daEscola, 40))).rowCount, (await cliente.query(dosLancamentos(daEscola, 80))).rowCount]).toEqual([4040, 8080])
      await cliente.query('set local enable_seqscan = off')
      await cliente.query('set local enable_bitmapscan = off')

      const [alunos, versoes] = runInContext(contextoDe(a, a.professora), () => {
        const repository = new CorrecaoRepository(createDatabase(apoio))
        return [repository.consultaDosAlunosDosLotes([entregaPedida]).toSQL(), repository.corrigidasDasAplicacoes([aplicacaoPedida]).toSQL()]
      })
      for (const [{ sql: texto, params }, tabela, ancora, linhas] of [
        [alunos, 'correcao', 'entrega_id', 40],
        [versoes, 'correcao_discursiva', 'atividade_aplicada_id', 80],
      ] as const) {
        const { rows } = await cliente.query<{ 'QUERY PLAN': Array<{ Plan: Record<string, unknown> }> }>(`explain (analyze, format json) ${texto}`, params as unknown[])
        const nos: Array<Record<string, unknown>> = []
        const andar = (no: Record<string, unknown> | undefined): void => {
          if (no === undefined) return
          nos.push(no)
          for (const filho of (no['Plans'] as Array<Record<string, unknown>> | undefined) ?? []) andar(filho)
        }
        andar(rows[0]?.['QUERY PLAN'][0]?.Plan)
        const resumo = nos.map((no) => `${String(no['Node Type'])} ${String(no['Relation Name'] ?? '-')} ${String(no['Index Name'] ?? '-')} ${String(no['Index Cond'] ?? '')} linhas=${String(no['Actual Rows'])} descartadas=${String(no['Rows Removed by Filter'] ?? 0)}`).join(' > ')
        const daTabela = nos.filter((no) => no['Relation Name'] === tabela)
        expect(daTabela, resumo).toHaveLength(1)
        expect(String(daTabela[0]?.['Index Cond']), resumo).toContain('escola_id')
        expect(String(daTabela[0]?.['Index Cond']), resumo).toContain(ancora)
        expect(Number(daTabela[0]?.['Actual Rows']), resumo).toBe(linhas)
        expect(Number(daTabela[0]?.['Rows Removed by Filter'] ?? 0), resumo).toBe(0)
      }
    } finally {
      await cliente.query('rollback')
      cliente.release()
    }
  })
})
