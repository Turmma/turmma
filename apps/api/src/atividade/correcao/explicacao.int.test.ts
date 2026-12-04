import { runInContext, type RequestContext } from '@educa/core'
import { artefatoResponseSchema, conteudoDeAtividadeSchema, meuDiagnosticoResponseSchema, type PapelDeUsuario } from '@educa/shared'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { normalizarTexto } from '../../../../../tools/demonstracao/conteudo-estequiometria.ts'
import { extrairTextoPorPagina } from '../../../../../tools/demonstracao/extrair-texto.ts'
import { MedidorDeTeste } from '../../../../../tools/testes/metricas.ts'
import {
  alunosComSessao,
  aplicarAtividade,
  aprovarOLote,
  corrigirGabaritoNoBanco,
  criarAtividade,
  criarPlanoDeAula,
  criarVersaoAdaptada,
  encerrarAtividade,
  EXPLICACAO_DE_TESTE,
  GABARITO_DE_TESTE,
  responderProva,
  rotasDaAtividade,
  type RotasDaAtividade,
} from '../../../test/atividade.fixture.js'
import { dispararExecucao, execucaoTerminada, montarEscolaComAssistente, NOME_DA_PROFESSORA_DE_TESTE, type EscolaComAssistente } from '../../../test/escola-assistente.fixture.js'
import { FilaDeIa } from '../../../test/fila-de-ia.fixture.js'
import { SessaoFixtures, type TestSessao } from '../../../test/sessao.fixture.js'
import { type TestApi } from '../../../test/test-api.js'
import { ArtefatoRepository } from '../../artefato/artefato.repository.js'

/**
 * A explicação escrita pela IA não fica ao lado de um gabarito que um professor corrigiu (correcao-e-atencao, 9.0; Tech Spec, seções 5.7 e 7b; `cenarios.md`, RF2; regra 70, itens 3 e 6): onde o gabarito do lote que o aluno lê difere
 * do artefato, `meu-diagnostico` não traz a `explicacao` e traz `gabaritoCorrigidoEm`; o artefato, a visualização e o PDF dizem o gabarito **efetivo**. O gabarito corrigido é gravado por SQL (a rota é a 6.0), e o "depois de reaprovar"
 * também (a aprovação do recorrigido é a 5.0): o anterior vira `substituida` e o novo, `aprovada`, com o registro da validação. A questão 2 de cada caso vai de B (1) para C (2).
 */
describe('a explicação da IA e o gabarito corrigido', () => {
  const bancada = new SessaoFixtures()
  const medidor = new MedidorDeTeste()
  let fila: FilaDeIa
  let api: TestApi
  let rotas: RotasDaAtividade

  const NAO_ENCONTRADO = { status: 404, codigo: 'NAO_ENCONTRADO' }

  const sql = async <Row extends Record<string, unknown>>(texto: string, valores: unknown[] = []): Promise<Row[]> => (await bancada.pool.query(texto, valores)).rows as Row[]
  const contexto = (escola: EscolaComAssistente): RequestContext => ({ requisicaoId: randomUUID(), escolaId: escola.escolaId, usuarioId: escola.professora.usuarioId, papel: 'professor' satisfies PapelDeUsuario, sessaoId: escola.professora.sessaoId, anoLetivoId: escola.anoLetivoId })
  const lerDiagnostico = async (aluno: TestSessao, id: string) => meuDiagnosticoResponseSchema.parse((await rotas.diagnostico(aluno, id)).corpo)
  const lerArtefato = async (sessao: TestSessao, id: string) => artefatoResponseSchema.parse((await rotas.pedir(sessao, 'GET', `/v1/artefatos/${id}`)).corpo)
  const dataDaCorrecao = async (gabaritoCorrigidoId: string): Promise<string> => (await sql<{ corrigido_em: Date }>('select corrigido_em from gabarito_corrigido where id = $1', [gabaritoCorrigidoId]))[0]?.corrigido_em.toISOString() ?? ''
  const estadosDoLote = async (aplicacaoId: string) => sql<{ id: string; estado: string; gabarito: number[] | null }>(`select id, estado, gabarito from entrega where atividade_aplicada_id = $1 and tipo = 'lote_de_correcao' order by id`, [aplicacaoId])

  /** O que a aprovação do recorrigido deixa (a rota é a 5.0): o aprovado de antes passa a `substituida` e o pendente, a `aprovada`, com o registro da validação (D56), na mesma transação. */
  async function reaprovarPorSql(escola: EscolaComAssistente, aplicacaoId: string): Promise<void> {
    const lotes = await estadosDoLote(aplicacaoId)
    const anterior = lotes.find((lote) => lote.estado === 'aprovada')
    const novo = lotes.find((lote) => lote.estado === 'pendente')
    if (anterior === undefined || novo === undefined) throw new Error('não há o aprovado e o recorrigido pendente')
    const cliente = await bancada.pool.connect()
    try {
      await cliente.query('begin')
      await cliente.query(`update entrega set estado = 'substituida' where escola_id = $1 and id = $2`, [escola.escolaId, anterior.id])
      await cliente.query(`update entrega set estado = 'aprovada', decidida_por = $3, decidida_em = now() where escola_id = $1 and id = $2`, [escola.escolaId, novo.id, escola.professora.usuarioId])
      await cliente.query('insert into validacao_do_lote (escola_id, ano_letivo_id, entrega_id, atividade_aplicada_id, apresentado, aberto, confirmada_por) values ($1, $2, $3, $4, $5, $6, $7)', [
        escola.escolaId,
        escola.anoLetivoId,
        novo.id,
        aplicacaoId,
        JSON.stringify({ resumo: { alunosDaTurma: 1, corrigidos: 1, questoes: 1, mediaDeAcertos: 1, distribuicao: [{ de: 1, ate: 1, alunos: 1 }], porHabilidade: [], porQuestao: [{ numero: 1, habilidade: null, gabarito: 0, acertos: 1, porAlternativa: [1, 0, 0, 0], emBranco: 0 }] }, destaques: [] }),
        '[]',
        escola.professora.usuarioId,
      ])
      await cliente.query('commit')
    } catch (erro) {
      await cliente.query('rollback')
      throw erro
    } finally {
      cliente.release()
    }
  }

  interface Turma {
    readonly escola: EscolaComAssistente
    readonly caio: TestSessao
    readonly ana: TestSessao
  }
  async function turmaNova(): Promise<Turma> {
    const escola = await montarEscolaComAssistente(api, bancada)
    const [ana] = (await alunosComSessao(bancada, escola, escola.turma, ['Aluna Sintética Ana Lima'])) as [TestSessao]
    return { escola, caio: escola.aluno, ana }
  }

  /** A atividade (ou a versão adaptada dela) aplicada, respondida por Caio e Ana e encerrada, com o lote **aprovado**: Ana marca C na questão 2 (o gabarito é B). */
  async function aprovada(turma: Turma, artefatoId: string): Promise<string> {
    const { escola } = turma
    const id = await aplicarAtividade(rotas, escola.professora, artefatoId, escola.turma)
    await responderProva(rotas, turma.caio, id, [0, 1, 2, 3, 1])
    await responderProva(rotas, turma.ana, id, [0, 2, 2, 3, 0])
    await encerrarAtividade(rotas, escola.professora, id)
    await aprovarOLote(rotas, escola.professora, id)
    return id
  }

  beforeAll(async () => {
    fila = await FilaDeIa.subir(medidor.medidor, { ambiente: { LIMITE_REQ_USUARIO_MIN: '2000', LIMITE_REQ_ESCOLA_MIN: '2000' } })
    api = fila.api
    rotas = rotasDaAtividade(api)
  })

  afterAll(async () => {
    await fila.ociosa()
    await fila.fechar()
    await bancada.fechar()
  })

  describe('o que o aluno lê (`meu-diagnostico`)', () => {
    it('reaprovado: a questão corrigida sai sem `explicacao` e com `gabaritoCorrigidoEm`, a citação fica, e as outras questões trazem a explicação e nenhuma data', async () => {
      const turma = await turmaNova()
      const { escola } = turma
      const artefatoId = await criarAtividade(bancada, escola)
      const id = await aprovada(turma, artefatoId)
      const antes = await lerDiagnostico(turma.ana, id)
      expect(antes.questoes.map((questao) => questao.explicacao)).toEqual([1, 2, 3, 4, 5].map((numero) => `${EXPLICACAO_DE_TESTE} (questão ${String(numero)})`))
      expect(antes.questoes.some((questao) => questao.gabaritoCorrigidoEm !== undefined)).toBe(false)

      const corrigidoId = await corrigirGabaritoNoBanco(bancada, escola, artefatoId, 2, 2)
      expect((await rotas.encerrar(escola.professora, id)).status).toBe(200)
      await reaprovarPorSql(escola, id)

      const depois = await lerDiagnostico(turma.ana, id)
      const [primeira, corrigida, ...resto] = depois.questoes
      // A questão 2 está no gabarito do lote novo (C), sem a explicação escrita para B, com a data da correção, e com a citação.
      expect(corrigida).toMatchObject({ numero: 2, gabarito: 2, alternativa: 2, correta: true, gabaritoCorrigidoEm: await dataDaCorrecao(corrigidoId), citacao: antes.questoes[1]?.citacao })
      expect(corrigida).not.toHaveProperty('explicacao')
      expect(JSON.stringify(corrigida)).not.toContain(EXPLICACAO_DE_TESTE)
      // O aluno lê que um professor corrigiu, nunca quem (`aprovadoPor` traz o nome da mesma professora de propósito, e fica fora desta conta).
      expect(JSON.stringify(depois.questoes)).not.toContain(NOME_DA_PROFESSORA_DE_TESTE)
      // As outras seguem como estavam: a explicação e nenhuma data.
      for (const questao of [primeira, ...resto]) {
        expect(questao?.explicacao).toBe(`${EXPLICACAO_DE_TESTE} (questão ${String(questao?.numero)})`)
        expect(questao).not.toHaveProperty('gabaritoCorrigidoEm')
      }
    })

    it('a versão adaptada aplicada também: a questão corrigida no original sai sem a explicação, e a outra a traz', async () => {
      const turma = await turmaNova()
      const { escola } = turma
      const artefatoId = await criarAtividade(bancada, escola)
      const adaptadaId = await criarVersaoAdaptada(bancada, escola, artefatoId, 'aprovada')
      const id = await aprovada(turma, adaptadaId)
      expect((await lerDiagnostico(turma.ana, id)).questoes[1]?.explicacao).toContain(EXPLICACAO_DE_TESTE)

      // A correção é do original, e a aplicação da adaptada a lê pelo `origem_id`.
      const corrigidoId = await corrigirGabaritoNoBanco(bancada, escola, artefatoId, 2, 2)
      expect((await rotas.encerrar(escola.professora, id)).status).toBe(200)
      await reaprovarPorSql(escola, id)

      const depois = await lerDiagnostico(turma.ana, id)
      expect(depois.questoes[1]).toMatchObject({ numero: 2, gabarito: 2, gabaritoCorrigidoEm: await dataDaCorrecao(corrigidoId) })
      expect(depois.questoes[1]).not.toHaveProperty('explicacao')
      expect(depois.questoes[0]?.explicacao).toContain(EXPLICACAO_DE_TESTE)
    })

    it('com o recorrigido ainda pendente nada muda para o aluno: a explicação fica e não há `gabaritoCorrigidoEm`, mesmo com o efetivo diferente', async () => {
      const turma = await turmaNova()
      const { escola } = turma
      const artefatoId = await criarAtividade(bancada, escola)
      const id = await aprovada(turma, artefatoId)
      const antes = await lerDiagnostico(turma.ana, id)

      await corrigirGabaritoNoBanco(bancada, escola, artefatoId, 2, 2)
      expect((await rotas.encerrar(escola.professora, id)).status).toBe(200)
      // O pendente já está no efetivo (C), o aprovado segue em B: é o aprovado que o aluno lê.
      expect((await estadosDoLote(id)).map((lote) => [lote.estado, lote.gabarito?.[1]]).sort()).toEqual([['aprovada', 1], ['pendente', 2]])
      const depois = await lerDiagnostico(turma.ana, id)
      expect(depois).toEqual(antes)
      expect(depois.questoes[1]).toMatchObject({ gabarito: 1, correta: false })
      expect(depois.questoes[1]?.explicacao).toContain(EXPLICACAO_DE_TESTE)
      expect(depois.questoes[1]).not.toHaveProperty('gabaritoCorrigidoEm')
    })

    it('a data é a da correção que o lote leu: uma correção posterior à aprovação, que volta à mesma alternativa, não a muda', async () => {
      const turma = await turmaNova()
      const { escola } = turma
      const artefatoId = await criarAtividade(bancada, escola)
      const id = await aprovada(turma, artefatoId)
      const primeira = await corrigirGabaritoNoBanco(bancada, escola, artefatoId, 2, 2)
      expect((await rotas.encerrar(escola.professora, id)).status).toBe(200)
      await reaprovarPorSql(escola, id)
      const datada = await dataDaCorrecao(primeira)
      expect((await lerDiagnostico(turma.ana, id)).questoes[1]?.gabaritoCorrigidoEm).toBe(datada)

      // Depois da aprovação: C → D e D → C. O efetivo volta a ser C, o lote lido (C) é o mesmo, e há duas linhas com a alternativa C: só a primeira, de antes da aprovação, é a que o lote leu.
      await corrigirGabaritoNoBanco(bancada, escola, artefatoId, 2, 3)
      const volta = await corrigirGabaritoNoBanco(bancada, escola, artefatoId, 2, 2)
      expect(await dataDaCorrecao(volta)).not.toBe(datada)
      const depois = await lerDiagnostico(turma.ana, id)
      expect(depois.questoes[1]).toMatchObject({ gabarito: 2, gabaritoCorrigidoEm: datada })
      expect(depois.questoes[1]).not.toHaveProperty('explicacao')
    })

    it('a data é a da última correção para a alternativa que o lote tem: B → C e C → D antes de aprovar, o lote em D, a data da segunda', async () => {
      const turma = await turmaNova()
      const { escola } = turma
      const artefatoId = await criarAtividade(bancada, escola)
      const id = await aprovada(turma, artefatoId)
      const paraC = await corrigirGabaritoNoBanco(bancada, escola, artefatoId, 2, 2)
      const paraD = await corrigirGabaritoNoBanco(bancada, escola, artefatoId, 2, 3)
      // As duas datas são do `now()` de cada insert e podem cair no mesmo milissegundo: a de B → C recua um minuto, por construção, para a asserção distinguir as duas.
      await sql(`update gabarito_corrigido set corrigido_em = corrigido_em - interval '1 minute' where id = $1`, [paraC])
      expect((await rotas.encerrar(escola.professora, id)).status).toBe(200)
      await reaprovarPorSql(escola, id)
      const lido = (await lerDiagnostico(turma.ana, id)).questoes[1]
      expect(lido).toMatchObject({ gabarito: 3, gabaritoCorrigidoEm: await dataDaCorrecao(paraD) })
      expect(lido?.gabaritoCorrigidoEm).not.toBe(await dataDaCorrecao(paraC))
    })
  })

  describe('o que a professora lê (`GET /v1/artefatos/:id` e o PDF)', () => {
    it('o artefato traz o gabarito efetivo e as correções (quem e quando), o conteúdo segue com o que o modelo escreveu, e a versão adaptada lê as do original', async () => {
      const { escola } = await turmaNova()
      const artefatoId = await criarAtividade(bancada, escola)
      const adaptadaId = await criarVersaoAdaptada(bancada, escola, artefatoId, 'aprovada')
      const intocadoId = await criarAtividade(bancada, escola)
      const paraC = await corrigirGabaritoNoBanco(bancada, escola, artefatoId, 2, 2)
      const paraD = await corrigirGabaritoNoBanco(bancada, escola, artefatoId, 2, 3)
      const quinta = await corrigirGabaritoNoBanco(bancada, escola, artefatoId, 5, 1)

      const original = await lerArtefato(escola.professora, artefatoId)
      // O artefato ainda está em B: o que o modelo escreveu não muda. O efetivo é o último registro de cada questão (D na 2).
      expect(original.conteudo.tipo === 'atividade_objetiva' ? original.conteudo.questoes.map((questao) => questao.gabarito) : []).toEqual([...GABARITO_DE_TESTE])
      expect(original.gabaritoEfetivo).toEqual([0, 3, 2, 3, 1])
      expect(original.correcoesDoGabarito).toEqual([
        { questao: 2, anterior: 1, alternativa: 2, corrigidoPor: { nome: NOME_DA_PROFESSORA_DE_TESTE }, corrigidoEm: await dataDaCorrecao(paraC) },
        { questao: 2, anterior: 2, alternativa: 3, corrigidoPor: { nome: NOME_DA_PROFESSORA_DE_TESTE }, corrigidoEm: await dataDaCorrecao(paraD) },
        { questao: 5, anterior: 0, alternativa: 1, corrigidoPor: { nome: NOME_DA_PROFESSORA_DE_TESTE }, corrigidoEm: await dataDaCorrecao(quinta) },
      ])
      // A versão adaptada nasceu em B e lê as correções do original.
      const adaptada = await lerArtefato(escola.professora, adaptadaId)
      expect(adaptada.gabaritoEfetivo).toEqual([0, 3, 2, 3, 1])
      expect(adaptada.correcoesDoGabarito).toEqual(original.correcoesDoGabarito)
      // O artefato sem correção: o efetivo é o do conteúdo, e nenhuma correção.
      const intocado = await lerArtefato(escola.professora, intocadoId)
      expect(intocado.gabaritoEfetivo).toEqual([...GABARITO_DE_TESTE])
      expect(intocado.correcoesDoGabarito).toEqual([])
    })

    it('o plano de aula não tem gabarito: a resposta não traz o efetivo nem as correções', async () => {
      const { escola } = await turmaNova()
      const plano = await lerArtefato(escola.professora, await criarPlanoDeAula(bancada, escola))
      expect(plano).not.toHaveProperty('gabaritoEfetivo')
      expect(plano).not.toHaveProperty('correcoesDoGabarito')
    })

    it('a correção de quem foi eliminado da escola vem sem nome, e continua na lista', async () => {
      const { escola } = await turmaNova()
      const artefatoId = await criarAtividade(bancada, escola)
      const corrigidoId = await corrigirGabaritoNoBanco(bancada, escola, artefatoId, 3, 0)
      // O autor eliminado: a linha fica e o `corrigido_por` não acha mais ninguém (sem FK, e o gatilho de equipe é desligado só nesta transação).
      const cliente = await bancada.pool.connect()
      try {
        await cliente.query('begin')
        await cliente.query('set local session_replication_role = replica')
        await cliente.query('update gabarito_corrigido set corrigido_por = $2 where id = $1', [corrigidoId, randomUUID()])
        await cliente.query('commit')
      } finally {
        cliente.release()
      }
      expect((await lerArtefato(escola.professora, artefatoId)).correcoesDoGabarito).toEqual([{ questao: 3, anterior: 2, alternativa: 0, corrigidoPor: null, corrigidoEm: await dataDaCorrecao(corrigidoId) }])
    })

    it('o nome de quem corrigiu só sai se a pessoa é da escola do artefato: um `corrigido_por` que aponta para outra escola (sem FK) vem sem nome', async () => {
      const { escola } = await turmaNova()
      const { escola: outra } = await turmaNova()
      await sql(`update usuario set nome = 'Professora da outra escola sintética' where escola_id = $1 and id = $2`, [outra.escolaId, outra.professora.usuarioId])
      const artefatoId = await criarAtividade(bancada, escola)
      const corrigidoId = await corrigirGabaritoNoBanco(bancada, escola, artefatoId, 2, 2)
      // O gatilho do banco já recusa o autor de outra escola; o desligamento é só desta transação, para provar que a leitura também não o devolve (defesa em duas camadas).
      const cliente = await bancada.pool.connect()
      try {
        await cliente.query('begin')
        await cliente.query('set local session_replication_role = replica')
        await cliente.query('update gabarito_corrigido set corrigido_por = $2 where id = $1', [corrigidoId, outra.professora.usuarioId])
        await cliente.query('commit')
      } finally {
        cliente.release()
      }
      const resposta = await rotas.pedir(escola.professora, 'GET', `/v1/artefatos/${artefatoId}`)
      expect(JSON.stringify(resposta.corpo)).not.toContain('Professora da outra escola sintética')
      expect((await lerArtefato(escola.professora, artefatoId)).correcoesDoGabarito).toEqual([{ questao: 2, anterior: 1, alternativa: 2, corrigidoPor: null, corrigidoEm: await dataDaCorrecao(corrigidoId) }])
    })

    it('o PDF diz o gabarito efetivo na página do gabarito, nas duas versões, e nenhuma explicação sai nele', async () => {
      const { escola } = await turmaNova()
      const artefatoId = await criarAtividade(bancada, escola)
      const adaptadaId = await criarVersaoAdaptada(bancada, escola, artefatoId, 'aprovada')
      await corrigirGabaritoNoBanco(bancada, escola, artefatoId, 2, 2)
      const baixar = async (id: string) => {
        const resposta = await fetch(`${api.url}/v1/artefatos/${id}/pdf`, { headers: { Authorization: `Bearer ${await escola.professora.tokenNovo()}` } })
        expect(resposta.status).toBe(200)
        return (await extrairTextoPorPagina(new Uint8Array(await resposta.arrayBuffer()))).map(normalizarTexto)
      }
      for (const id of [artefatoId, adaptadaId]) {
        const paginas = await baixar(id)
        const gabarito = paginas.at(-1) ?? ''
        // A 2 era B no conteúdo e agora é C; a 1 e a 3 seguem.
        expect(gabarito).toContain(normalizarTexto('2. C — EM13CNT102'))
        expect(gabarito).not.toContain(normalizarTexto('2. B — EM13CNT102'))
        expect(gabarito).toContain(normalizarTexto('1. A — EM13CNT102'))
        expect(gabarito).toContain(normalizarTexto('3. C — EM13CNT102'))
        expect(paginas.join(' ')).not.toContain(normalizarTexto(EXPLICACAO_DE_TESTE))
      }
    })
  })

  describe('a versão adaptada pedida depois da correção (correção 2026-12-04-explicacao-na-adaptada)', () => {
    // A frase é repetida por extenso de propósito, e não importada: o teste prende o texto que se grava e que o aluno lê.
    const EXPLICACAO_RETIRADA = 'O gabarito desta questão foi corrigido por um professor da escola, e a explicação escrita pela IA para o gabarito anterior foi retirada.'
    const doOriginal = (numero: number): string => `${EXPLICACAO_DE_TESTE} (questão ${String(numero)})`
    const questoesDo = async (sessao: TestSessao, artefatoId: string) => conteudoDeAtividadeSchema.parse((await lerArtefato(sessao, artefatoId)).conteudo).questoes

    /** A adaptação pela rota da professora, com o modelo falso: devolve a versão que nasceu e a entrega dela, ainda pendente. */
    async function pedirAdaptada(escola: EscolaComAssistente, artefatoId: string): Promise<{ adaptadaId: string; entregaId: string }> {
      const execucao = await execucaoTerminada(api, escola.professora, await dispararExecucao(api, escola.professora, `/v1/artefatos/${artefatoId}/adaptar`, { tipos: ['fonte_ampliada'] }))
      expect(execucao).toMatchObject({ estado: 'concluida' })
      return { adaptadaId: execucao.resultado?.artefatoId ?? '', entregaId: execucao.resultado?.entregaId ?? '' }
    }

    it('pedida depois da correção, a versão adaptada nasce sem a explicação escrita para o gabarito anterior: nem a professora nem o aluno a leem ao lado do novo', async () => {
      const turma = await turmaNova()
      const { escola } = turma
      const artefatoId = await criarAtividade(bancada, escola)
      await corrigirGabaritoNoBanco(bancada, escola, artefatoId, 2, 2)

      const { adaptadaId, entregaId } = await pedirAdaptada(escola, artefatoId)

      // O que a professora lê ao aprovar a versão: a questão corrigida no gabarito novo (C), com o aviso no lugar da explicação de B; as outras com a delas.
      const daAdaptada = await questoesDo(escola.professora, adaptadaId)
      expect(daAdaptada.map((questao) => questao.gabarito)).toEqual([0, 2, 2, 3, 0])
      expect(daAdaptada.map((questao) => questao.explicacao)).toEqual([doOriginal(1), EXPLICACAO_RETIRADA, doOriginal(3), doOriginal(4), doOriginal(5)])
      // O original não muda: o que o modelo escreveu fica.
      expect((await questoesDo(escola.professora, artefatoId)).map((questao) => questao.explicacao)).toEqual([1, 2, 3, 4, 5].map(doOriginal))

      expect((await rotas.pedir(escola.professora, 'POST', `/v1/entregas/${entregaId}/decidir`, { decisao: 'aprovar' })).status).toBe(200)
      const id = await aprovada(turma, adaptadaId)
      const lido = await lerDiagnostico(turma.ana, id)
      expect(lido.questoes[1]).toMatchObject({ numero: 2, gabarito: 2, correta: true, explicacao: EXPLICACAO_RETIRADA, citacao: daAdaptada[1]?.citacao })
      expect(JSON.stringify(lido.questoes[1])).not.toContain(EXPLICACAO_DE_TESTE)
      // A questão 2 da versão não leva a marca de "escrita para o gabarito anterior": o efetivo que a tela da professora compara é o dela, e o aluno não recebe data de correção.
      expect((await lerArtefato(escola.professora, adaptadaId)).gabaritoEfetivo?.[1]).toBe(daAdaptada[1]?.gabarito)
      expect(lido.questoes[1]).not.toHaveProperty('gabaritoCorrigidoEm')
      expect(lido.questoes[0]?.explicacao).toBe(doOriginal(1))
    })

    it('a questão que a professora corrigiu e devolveu ao gabarito do modelo fica com a explicação: ela foi escrita para ele', async () => {
      const turma = await turmaNova()
      const { escola } = turma
      const artefatoId = await criarAtividade(bancada, escola)
      // B → C → B na 2, e A → B na 5, que continua corrigida.
      await corrigirGabaritoNoBanco(bancada, escola, artefatoId, 2, 2)
      await corrigirGabaritoNoBanco(bancada, escola, artefatoId, 2, 1)
      await corrigirGabaritoNoBanco(bancada, escola, artefatoId, 5, 1)

      const { adaptadaId } = await pedirAdaptada(escola, artefatoId)

      expect((await questoesDo(escola.professora, adaptadaId)).map((questao) => [questao.gabarito, questao.explicacao])).toEqual([
        [0, doOriginal(1)],
        [1, doOriginal(2)],
        [2, doOriginal(3)],
        [3, doOriginal(4)],
        [1, EXPLICACAO_RETIRADA],
      ])
    })
  })

  describe('isolamento entre escolas', () => {
    it('o artefato da B responde `NAO_ENCONTRADO` à professora da A, e as correções da B não entram no artefato da A', async () => {
      const a = await turmaNova()
      const b = await turmaNova()
      const daA = await criarAtividade(bancada, a.escola)
      const daB = await criarAtividade(bancada, b.escola)
      await corrigirGabaritoNoBanco(bancada, a.escola, daA, 2, 2)
      // A B corrige a mesma questão do artefato dela: a da A não deve mostrar essa linha.
      await corrigirGabaritoNoBanco(bancada, b.escola, daB, 2, 3)
      await corrigirGabaritoNoBanco(bancada, b.escola, daB, 4, 0)

      const resposta = await rotas.pedir(a.escola.professora, 'GET', `/v1/artefatos/${daB}`)
      expect({ status: resposta.status, codigo: resposta.corpo.erro?.codigo }).toEqual(NAO_ENCONTRADO)
      expect(JSON.stringify(resposta.corpo)).not.toContain(NOME_DA_PROFESSORA_DE_TESTE)
      const doA = await lerArtefato(a.escola.professora, daA)
      expect(doA.gabaritoEfetivo).toEqual([0, 2, 2, 3, 0])
      expect(doA.correcoesDoGabarito?.map((correcao) => [correcao.questao, correcao.alternativa])).toEqual([[2, 2]])
      const doB = await lerArtefato(b.escola.professora, daB)
      expect(doB.correcoesDoGabarito?.map((correcao) => [correcao.questao, correcao.alternativa])).toEqual([[2, 3], [4, 0]])
    })

    it('o repository lê as correções do artefato no contexto da dona, e nada com o id da outra escola, com a escola trocada ou com o ano trocado', async () => {
      const a = await turmaNova()
      const b = await turmaNova()
      const daA = await criarAtividade(bancada, a.escola)
      const daB = await criarAtividade(bancada, b.escola)
      await corrigirGabaritoNoBanco(bancada, a.escola, daA, 2, 2)
      await corrigirGabaritoNoBanco(bancada, b.escola, daB, 2, 3)
      const ler = (contextoDe: RequestContext, artefatoId: string) => runInContext(contextoDe, () => new ArtefatoRepository(bancada.banco).correcoesDoGabarito(artefatoId))
      expect((await ler(contexto(a.escola), daA)).map((correcao) => [correcao.questao, correcao.alternativa, correcao.corrigidoPorNome])).toEqual([[2, 2, NOME_DA_PROFESSORA_DE_TESTE]])
      // O id da B no contexto da A; a escola trocada (a B, com o ano da A); o ano trocado.
      expect(await ler(contexto(a.escola), daB)).toEqual([])
      expect(await ler({ ...contexto(a.escola), escolaId: b.escola.escolaId }, daA)).toEqual([])
      expect(await ler({ ...contexto(a.escola), anoLetivoId: randomUUID() }, daA)).toEqual([])
    })
  })
})
