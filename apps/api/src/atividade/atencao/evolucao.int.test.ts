import { createPool, type Database } from '@educa/core'
import { atencaoDaTurmaResponseSchema, evolucaoDaTurmaResponseSchema, type ConteudoDeAtividade, type EvolucaoDaTurmaResponse, type HabilidadeNaEvolucao, type PontoDaEvolucao } from '@educa/shared'
import { drizzle } from 'drizzle-orm/node-postgres'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { urlDoBancoDeTeste } from '../../../../../tools/testes/integracao.setup.ts'
import { MedidorDeTeste } from '../../../../../tools/testes/metricas.ts'
import { alunosComSessao, aplicarAtividade, aprovarOLote, conteudoDeTeste, criarAtividade, criarVersaoAdaptada, encerrarAtividade, GABARITO_DE_TESTE, HABILIDADE_DAS_DUAS_ULTIMAS, HABILIDADE_DAS_TRES_PRIMEIRAS, responderProva, rotasDaAtividade, semearLote, type EstadoSemeado, type RotasDaAtividade } from '../../../test/atividade.fixture.js'
import { comoPessoa, montarEscolaComAssistente, vincularProfessor, type EscolaComAssistente } from '../../../test/escola-assistente.fixture.js'
import { SessaoFixtures, type TestSessao } from '../../../test/sessao.fixture.js'
import { subirApi, type TestApi } from '../../../test/test-api.js'
import { EvolucaoService } from './evolucao.service.js'

/**
 * `GET /v1/turmas/:id/evolucao` (atencao-na-turma, 7.0; RF3, RF4, RF5; D88): o acerto da turma por habilidade e atividade a atividade, sem nome e com o piso de 3. Cada caso monta a **própria turma**, com a professora do arquivo em Química, e as asserções
 * comparam o corpo inteiro. Os corrigidos são semeados por SQL (o lote por `semearLote`), sem passar pela prova; o caso da segunda chamada e da versão adaptada vai pelas rotas. O isolamento e o alcance estão em `atencao-isolamento.int.test.ts`.
 */
describe('a evolução da turma', () => {
  const bancada = new SessaoFixtures()
  const medidor = new MedidorDeTeste()
  let api: TestApi
  let rotas: RotasDaAtividade
  let a: EscolaComAssistente
  /** A posição do próximo lote semeado (a ordem do id dele). */
  let lotes = 0

  const TRES = HABILIDADE_DAS_TRES_PRIMEIRAS
  const DUAS = HABILIDADE_DAS_DUAS_ULTIMAS

  const sql = async <Registro extends Record<string, unknown>>(texto: string, valores: unknown[] = []): Promise<Registro[]> => (await bancada.pool.query(texto, valores)).rows as Registro[]
  const em = (minutos: number): Date => new Date(Date.now() + minutos * 60_000)
  const janelaEm = (abreMin: number, fechaMin: number) => ({ abreEm: em(abreMin).toISOString(), fechaEm: em(fechaMin).toISOString() })
  /** O pulso de agora: o banco de teste não tem a API pulsando. */
  const pulsar = () => sql('update pulso_da_api set ultimo_em = now()')

  beforeAll(async () => {
    api = await subirApi(medidor.medidor, { ambiente: { LIMITE_REQ_USUARIO_MIN: '2000', LIMITE_REQ_ESCOLA_MIN: '4000' } })
    rotas = rotasDaAtividade(api)
    a = await montarEscolaComAssistente(api, bancada)
  })

  afterAll(async () => {
    await api.app.close()
    await bancada.fechar()
  })

  interface Turma {
    readonly id: string
    readonly alunos: TestSessao[]
  }

  /** Uma turma nova da escola, com a professora em Química e `quantos` alunos de nomes sintéticos, já na turma. */
  async function novaTurma(quantos: number): Promise<Turma> {
    const [criada] = await sql<{ id: string }>('insert into turma (escola_id, ano_letivo_id, serie_id, nome) values ($1, $2, $3, $4) returning id', [a.escolaId, a.anoLetivoId, a.serieId, `Turma sintética ${randomUUID().slice(0, 8)}`])
    if (criada === undefined) throw new Error('turma de teste não criada')
    await vincularProfessor(bancada, a, a.professora.usuarioId, criada.id, a.quimica)
    const nomes = Array.from({ length: quantos }, (_, indice) => `Aluno Sintético ${String(indice + 1).padStart(2, '0')} ${randomUUID().slice(0, 8)}`)
    return { id: criada.id, alunos: quantos === 0 ? [] : await alunosComSessao(bancada, a, criada.id, nomes) }
  }

  interface Aplicacao {
    readonly id: string
    readonly artefatoId: string
    readonly titulo: string
    readonly aplicadaEm: string
  }

  const conteudoNovo = (): ConteudoDeAtividade => conteudoDeTeste(a.materialId, `Lista sintética ${randomUUID().slice(0, 8)}`)

  /** Uma atividade nova, de título próprio, já aplicada à turma e encerrada, gravada por SQL, com a aplicação há `haMin` minutos. */
  async function atividade(turma: Turma, opcoes: { readonly haMin?: number; readonly disciplinaId?: string } = {}): Promise<Aplicacao> {
    const conteudo = conteudoNovo()
    const artefatoId = await criarAtividade(bancada, a, { turmaId: turma.id, conteudo, ...(opcoes.disciplinaId === undefined ? {} : { disciplinaId: opcoes.disciplinaId }) })
    const [aplicada] = await sql<{ id: string; aplicada_em: Date }>(
      `insert into atividade_aplicada (escola_id, ano_letivo_id, turma_id, artefato_id, avaliativa, estado, aplicada_por, aplicada_em, encerrada_em) values ($1, $2, $3, $4, false, 'encerrada', $5, now() - make_interval(mins => $6::int), now()) returning id, aplicada_em`,
      [a.escolaId, a.anoLetivoId, turma.id, artefatoId, a.professora.usuarioId, opcoes.haMin ?? 60],
    )
    if (aplicada === undefined) throw new Error('aplicação de teste não criada')
    return { id: aplicada.id, artefatoId, titulo: conteudo.titulo, aplicadaEm: aplicada.aplicada_em.toISOString() }
  }

  /** O acerto de um aluno numa habilidade (`null`, as questões sem habilidade). */
  type Parte = readonly [codigo: string | null, acertos: number, total: number]
  type Corrigido = readonly [aluno: TestSessao, partes: readonly Parte[]]

  const cada = (alunos: readonly TestSessao[], ...partes: Parte[]): Corrigido[] => alunos.map((aluno) => [aluno, partes])

  /** Um lote da aplicação (aprovado, se nada for dito) com a correção de cada aluno dado. A evolução lê só o `por_habilidade` dela: as contagens da linha são fixas. */
  async function corrigir(turma: Turma, aplicacao: Aplicacao, corrigidos: readonly Corrigido[], estado: EstadoSemeado = 'aprovada', substituiId?: string): Promise<string> {
    const alunos = corrigidos.map(([aluno]) => aluno.usuarioId)
    await sql(
      `insert into tentativa_atividade (escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id, iniciada_em, enviada_em, envio) select $1, $2, $3, aluno, now(), now(), 'aluno' from unnest($4::uuid[]) as aluno on conflict do nothing`,
      [a.escolaId, a.anoLetivoId, aplicacao.id, alunos],
    )
    lotes += 1
    const lote = await semearLote(bancada, a, aplicacao.id, estado, { posicao: lotes, turmaId: turma.id, ...(substituiId === undefined ? {} : { substituiId }) })
    const lidas = corrigidos.map(([aluno, partes]) => ({ aluno: aluno.usuarioId, partes: partes.map(([codigo, acertos, total]) => ({ codigo, acertos, total })) }))
    await sql(
      `insert into correcao (escola_id, ano_letivo_id, entrega_id, atividade_aplicada_id, aluno_id, acertos, total, em_branco, por_habilidade) select $1, $2, $3, $4, lista.aluno, 0, 20, 0, lista.partes from jsonb_to_recordset($5::jsonb) as lista(aluno uuid, partes jsonb)`,
      [a.escolaId, a.anoLetivoId, lote, aplicacao.id, JSON.stringify(lidas)],
    )
    return lote
  }

  /** Uma atividade nova com o lote aprovado dos alunos dados. */
  async function corrigida(turma: Turma, corrigidos: readonly Corrigido[], opcoes: { readonly haMin?: number; readonly disciplinaId?: string } = {}): Promise<Aplicacao> {
    const aplicacao = await atividade(turma, opcoes)
    await corrigir(turma, aplicacao, corrigidos)
    return aplicacao
  }

  /** O corpo de `/evolucao` como a rota o devolve, conferido com o contrato. */
  async function evolucao(turma: Turma, sessao: TestSessao = a.professora): Promise<EvolucaoDaTurmaResponse> {
    const resposta = await rotas.pedir(sessao, 'GET', `/v1/turmas/${turma.id}/evolucao`)
    expect({ status: resposta.status, codigo: resposta.corpo.erro?.codigo }).toEqual({ status: 200, codigo: undefined })
    evolucaoDaTurmaResponseSchema.parse(resposta.corpo)
    return resposta.corpo as unknown as EvolucaoDaTurmaResponse
  }

  /** Um ponto: a atividade, com a contagem de corrigidos e, quando ela mostra, os acertos e o total. */
  const ponto = (aplicacao: Aplicacao, alunosCorrigidos: PontoDaEvolucao['alunosCorrigidos'], numeros?: readonly [acertos: number, total: number]): PontoDaEvolucao => ({
    id: aplicacao.artefatoId,
    titulo: aplicacao.titulo,
    data: aplicacao.aplicadaEm,
    alunosCorrigidos,
    ...(numeros === undefined ? {} : { acertos: numeros[0], total: numeros[1] }),
  })

  const resposta = (lotesAprovados: number, ...porHabilidade: HabilidadeNaEvolucao[]): EvolucaoDaTurmaResponse => ({ lotesAprovados, porHabilidade, truncada: false })

  describe('a soma dos alunos na turma agora', () => {
    it('a original, a segunda chamada e a versão adaptada somam num ponto só, com o título do original e a data dele', async () => {
      const turma = await novaTurma(4)
      const [primeiro, segundo, convocado, daAdaptada] = turma.alunos as [TestSessao, TestSessao, TestSessao, TestSessao]
      const conteudo = conteudoNovo()
      const artefatoId = await criarAtividade(bancada, a, { turmaId: turma.id, conteudo })
      await pulsar()
      const original = await aplicarAtividade(rotas, a.professora, artefatoId, turma.id, true, { janela: janelaEm(-5, 60), duracaoMin: 40 })
      for (const aluno of [primeiro, segundo]) await responderProva(rotas, aluno, original, GABARITO_DE_TESTE)
      await encerrarAtividade(rotas, a.professora, original)
      await pulsar()
      const chamada = await rotas.segundaChamada(a.professora, original, { alunoIds: [convocado.usuarioId], janela: janelaEm(-5, 120), duracaoMin: 40 })
      expect({ status: chamada.status, codigo: chamada.corpo.erro?.codigo }).toEqual({ status: 201, codigo: undefined })
      const segunda = chamada.corpo['id'] as string
      await responderProva(rotas, convocado, segunda, GABARITO_DE_TESTE)
      await encerrarAtividade(rotas, a.professora, segunda)
      const adaptada = await aplicarAtividade(rotas, a.professora, await criarVersaoAdaptada(bancada, { ...a, turma: turma.id }, artefatoId, 'aprovada'), turma.id)
      await responderProva(rotas, daAdaptada, adaptada, [1, 2, 3, 0, 1])
      await encerrarAtividade(rotas, a.professora, adaptada)
      for (const aplicacao of [original, segunda, adaptada]) await aprovarOLote(rotas, a.professora, aplicacao)
      // A original há 5 dias; a segunda chamada e a adaptada com outras datas, a da segunda chamada a mais antiga.
      for (const [aplicacao, dias] of [[original, 5], [segunda, 9], [adaptada, 2]] as const) await sql('update atividade_aplicada set aplicada_em = now() - make_interval(days => $2::int) where id = $1', [aplicacao, dias])
      const [lida] = await sql<{ aplicada_em: Date }>('select aplicada_em from atividade_aplicada where id = $1', [original])
      const aAtividade: Aplicacao = { id: original, artefatoId, titulo: conteudo.titulo, aplicadaEm: lida?.aplicada_em.toISOString() ?? '' }

      expect(await evolucao(turma)).toEqual(
        resposta(
          3,
          { habilidade: TRES, alunosCorrigidos: 4, alunosAbaixoDaMetade: 0, acertos: 9, total: 12, atividades: [ponto(aAtividade, 4, [9, 12])] },
          { habilidade: DUAS, alunosCorrigidos: 4, alunosAbaixoDaMetade: 0, acertos: 6, total: 8, atividades: [ponto(aAtividade, 4, [6, 8])] },
        ),
      )
    })

    it('os pontos saem em ordem de data, e não na de criação; o aluno corrigido em três pontos conta uma vez na habilidade; o lote pendente não entra em número nenhum', async () => {
      const turma = await novaTurma(3)
      // A mais nova é criada primeiro: nem a ordem de criação nem a dos ids dá a ordem de data.
      const nova = await corrigida(turma, cada(turma.alunos, [TRES.codigo, 2, 2]), { haMin: 10 })
      const antiga = await corrigida(turma, cada(turma.alunos, [TRES.codigo, 0, 2]), { haMin: 30 })
      const doMeio = await corrigida(turma, cada(turma.alunos, [TRES.codigo, 1, 2]), { haMin: 20 })
      await corrigir(turma, await atividade(turma, { haMin: 5 }), cada(turma.alunos, [TRES.codigo, 0, 20]), 'pendente')

      expect(await evolucao(turma)).toEqual(
        resposta(3, { habilidade: TRES, alunosCorrigidos: 3, alunosAbaixoDaMetade: 0, acertos: 9, total: 18, atividades: [ponto(antiga, 3, [0, 6]), ponto(doMeio, 3, [3, 6]), ponto(nova, 3, [6, 6])] }),
      )
    })

    it('o transferido, com acerto aprovado na turma, e o desativado ficam fora dos pontos, da soma e dos abaixo da metade; o lote só deles conta em lotesAprovados e não vira ponto', async () => {
      const turma = await novaTurma(5)
      const [primeiro, segundo, terceiro, transferido, desativado] = turma.alunos as [TestSessao, TestSessao, TestSessao, TestSessao, TestSessao]
      const ficam = [primeiro, segundo, terceiro]
      const corrigidos = [...cada(ficam, [TRES.codigo, 2, 2]), ...cada([transferido, desativado], [TRES.codigo, 0, 2])]
      const antes = await corrigida(turma, corrigidos, { haMin: 20 })
      const depois = await corrigida(turma, corrigidos, { haMin: 10 })
      await corrigida(turma, cada([transferido, desativado], [TRES.codigo, 0, 2], [DUAS.codigo, 0, 2]), { haMin: 5 })
      await sql(`update vinculo set estado = 'encerrado', motivo_encerramento = 'realocacao', encerrado_em = now() where turma_id = $1 and usuario_id = $2`, [turma.id, transferido.usuarioId])
      await sql(`insert into vinculo (escola_id, ano_letivo_id, usuario_id, turma_id, papel, estado, criado_por, decidido_em) values ($1, $2, $3, $4, 'aluno', 'confirmado', $5, now())`, [a.escolaId, a.anoLetivoId, transferido.usuarioId, a.outraTurma, a.coordenacao.usuarioId])
      await sql('update usuario set desativado_em = now() where id = $1', [desativado.usuarioId])

      expect(await evolucao(turma)).toEqual(resposta(3, { habilidade: TRES, alunosCorrigidos: 3, alunosAbaixoDaMetade: 0, acertos: 12, total: 12, atividades: [ponto(antes, 3, [6, 6]), ponto(depois, 3, [6, 6])] }))
    })

    it('a nota alterada depois de lançada: só o lote aprovado em vigor entra; o substituído, o rejeitado e o recorrigido que ainda espera ficam fora', async () => {
      const turma = await novaTurma(3)
      const recorrigida = await atividade(turma, { haMin: 30 })
      const anterior = await corrigir(turma, recorrigida, cada(turma.alunos, [TRES.codigo, 0, 2]), 'substituida')
      await corrigir(turma, recorrigida, cada(turma.alunos, [TRES.codigo, 2, 2]), 'aprovada', anterior)
      const esperando = await atividade(turma, { haMin: 20 })
      const emVigor = await corrigir(turma, esperando, cada(turma.alunos, [TRES.codigo, 1, 2]))
      await corrigir(turma, esperando, cada(turma.alunos, [TRES.codigo, 2, 2]), 'pendente', emVigor)
      await corrigir(turma, await atividade(turma, { haMin: 10 }), cada(turma.alunos, [TRES.codigo, 0, 20]), 'rejeitada')

      expect(await evolucao(turma)).toEqual(resposta(2, { habilidade: TRES, alunosCorrigidos: 3, alunosAbaixoDaMetade: 0, acertos: 9, total: 12, atividades: [ponto(recorrigida, 3, [6, 6]), ponto(esperando, 3, [3, 6])] }))
    })

    it('quem saiu e voltou à turma conta com todo acerto aprovado nela, o de antes da saída também', async () => {
      const turma = await novaTurma(3)
      const voltou = turma.alunos[0] as TestSessao
      // A turma inteira já estava nela há um mês: só o vínculo de quem sai e volta muda.
      await sql(`update vinculo set criado_em = now() - interval '30 days', decidido_em = now() - interval '30 days' where turma_id = $1 and papel = 'aluno'`, [turma.id])
      const antes = await corrigida(turma, cada(turma.alunos, [TRES.codigo, 0, 2]), { haMin: 3 * 24 * 60 })
      await sql(`update vinculo set estado = 'encerrado', motivo_encerramento = 'realocacao', encerrado_em = now() - interval '2 days' where turma_id = $1 and usuario_id = $2`, [turma.id, voltou.usuarioId])
      await sql(`insert into vinculo (escola_id, ano_letivo_id, usuario_id, turma_id, papel, estado, criado_por, decidido_em) values ($1, $2, $3, $4, 'aluno', 'confirmado', $5, now() - interval '1 day')`, [a.escolaId, a.anoLetivoId, voltou.usuarioId, turma.id, a.coordenacao.usuarioId])
      const depois = await corrigida(turma, cada(turma.alunos, [TRES.codigo, 0, 2]), { haMin: 10 })

      expect(await evolucao(turma)).toEqual(resposta(2, { habilidade: TRES, alunosCorrigidos: 3, alunosAbaixoDaMetade: 3, acertos: 0, total: 12, atividades: [ponto(antes, 3, [0, 6]), ponto(depois, 3, [0, 6])] }))
    })

    it('o corpo não leva id nem nome de nenhum aluno da turma, nem do que saiu dela', async () => {
      const turma = await novaTurma(5)
      const [transferido, desativado] = turma.alunos.slice(3) as [TestSessao, TestSessao]
      const antes = await corrigida(turma, cada(turma.alunos, [TRES.codigo, 0, 2], [null, 0, 2]))
      await corrigida(turma, cada(turma.alunos, [TRES.codigo, 0, 2]))
      await sql(`update vinculo set estado = 'encerrado', motivo_encerramento = 'realocacao', encerrado_em = now() where turma_id = $1 and usuario_id = $2`, [turma.id, transferido.usuarioId])
      await sql('update usuario set desativado_em = now() where id = $1', [desativado.usuarioId])
      const nomes = await sql<{ id: string; nome: string }>('select id, nome from usuario where id = any($1::uuid[])', [turma.alunos.map((aluno) => aluno.usuarioId)])
      expect(nomes).toHaveLength(5)

      const texto = JSON.stringify(await evolucao(turma))
      // O controle: a resposta tem o dado destes alunos (a atividade deles e os três abaixo da metade).
      expect(texto).toContain(antes.artefatoId)
      expect(texto).toContain('"alunosAbaixoDaMetade":3')
      for (const { id, nome } of nomes) {
        expect(texto).not.toContain(id)
        expect(texto).not.toContain(nome)
      }
    })

    it('as questões sem habilidade são uma linha própria, a última, com acertos e o piso, sem alunosAbaixoDaMetade, e nunca somadas a uma habilidade', async () => {
      const turma = await novaTurma(3)
      const dois = turma.alunos.slice(0, 2)
      const comAsDuas = await corrigida(turma, cada(turma.alunos, [null, 0, 2], [TRES.codigo, 2, 2]), { haMin: 30 })
      const outraVez = await corrigida(turma, cada(turma.alunos, [null, 0, 3], [TRES.codigo, 2, 2]), { haMin: 20 })
      const soSemHabilidade = await corrigida(turma, cada(dois, [null, 1, 1]), { haMin: 10 })

      expect(await evolucao(turma)).toEqual(
        resposta(
          3,
          { habilidade: TRES, alunosCorrigidos: 3, alunosAbaixoDaMetade: 0, acertos: 12, total: 12, atividades: [ponto(comAsDuas, 3, [6, 6]), ponto(outraVez, 3, [6, 6])] },
          { habilidade: null, alunosCorrigidos: 3, acertos: 0, total: 15, atividades: [ponto(comAsDuas, 3, [0, 6]), ponto(outraVez, 3, [0, 9]), ponto(soSemHabilidade, 'menos_de_3')] },
        ),
      )
    })
  })

  describe('o piso de 3', () => {
    it('o ponto com 2 corrigidos sai menos_de_3 e sem acertos, fora da soma; o de 3 sai com os números', async () => {
      const turma = await novaTurma(3)
      const comDois = await corrigida(turma, cada(turma.alunos.slice(0, 2), [TRES.codigo, 1, 2]), { haMin: 20 })
      const comTres = await corrigida(turma, cada(turma.alunos, [TRES.codigo, 2, 3]), { haMin: 10 })

      expect(await evolucao(turma)).toEqual(resposta(2, { habilidade: TRES, alunosCorrigidos: 3, alunosAbaixoDaMetade: 0, acertos: 6, total: 9, atividades: [ponto(comDois, 'menos_de_3'), ponto(comTres, 3, [6, 9])] }))
    })

    it('a habilidade com um ponto só, de 2 corrigidos: sem acertos e com alunosCorrigidos 0', async () => {
      const turma = await novaTurma(3)
      const comDois = await corrigida(turma, cada(turma.alunos.slice(0, 2), [TRES.codigo, 2, 2]))

      expect(await evolucao(turma)).toEqual(resposta(1, { habilidade: TRES, alunosCorrigidos: 0, alunosAbaixoDaMetade: 0, atividades: [ponto(comDois, 'menos_de_3')] }))
    })

    it('dois pontos de 2 alunos diferentes cada, quatro ao todo: a habilidade segue sem acertos e com alunosCorrigidos 0', async () => {
      const turma = await novaTurma(4)
      const primeiros = await corrigida(turma, cada(turma.alunos.slice(0, 2), [TRES.codigo, 2, 2]), { haMin: 20 })
      const outros = await corrigida(turma, cada(turma.alunos.slice(2), [TRES.codigo, 2, 2]), { haMin: 10 })

      expect(await evolucao(turma)).toEqual(resposta(2, { habilidade: TRES, alunosCorrigidos: 0, alunosAbaixoDaMetade: 0, atividades: [ponto(primeiros, 'menos_de_3'), ponto(outros, 'menos_de_3')] }))
    })

    it('um ponto de 25 corrigidos e um de 2 outros alunos: acertos, total e alunosCorrigidos da habilidade são os do ponto de 25', async () => {
      const turma = await novaTurma(27)
      const grande = await corrigida(turma, cada(turma.alunos.slice(0, 25), [TRES.codigo, 2, 3]), { haMin: 20 })
      const pequeno = await corrigida(turma, cada(turma.alunos.slice(25), [TRES.codigo, 3, 3]), { haMin: 10 })

      expect(await evolucao(turma)).toEqual(resposta(2, { habilidade: TRES, alunosCorrigidos: 25, alunosAbaixoDaMetade: 0, acertos: 50, total: 75, atividades: [ponto(grande, 25, [50, 75]), ponto(pequeno, 'menos_de_3')] }))
    })

    it('2 alunos abaixo da metade na habilidade: alunosAbaixoDaMetade é menos_de_3', async () => {
      const turma = await novaTurma(3)
      const corrigidos = [...cada(turma.alunos.slice(0, 2), [TRES.codigo, 0, 2]), ...cada(turma.alunos.slice(2), [TRES.codigo, 2, 2])]
      const primeira = await corrigida(turma, corrigidos, { haMin: 20 })
      const segunda = await corrigida(turma, corrigidos, { haMin: 10 })

      expect(await evolucao(turma)).toEqual(resposta(2, { habilidade: TRES, alunosCorrigidos: 3, alunosAbaixoDaMetade: 'menos_de_3', acertos: 4, total: 12, atividades: [ponto(primeira, 3, [2, 6]), ponto(segunda, 3, [2, 6])] }))
    })

    it('um ponto de 25 e um de 2, com os dois do ponto pequeno abaixo da metade só somando os dois: alunosAbaixoDaMetade conta sobre todos os pontos, e os acertos são os do ponto de 25', async () => {
      const turma = await novaTurma(25)
      const dois = turma.alunos.slice(0, 2)
      const demais = turma.alunos.slice(2)
      const grande = await corrigida(turma, [...cada(dois, [TRES.codigo, 0, 2]), ...cada(demais, [TRES.codigo, 2, 2])], { haMin: 20 })
      const pequeno = await corrigida(turma, cada(dois, [TRES.codigo, 0, 2]), { haMin: 10 })

      expect(await evolucao(turma)).toEqual(resposta(2, { habilidade: TRES, alunosCorrigidos: 25, alunosAbaixoDaMetade: 'menos_de_3', acertos: 46, total: 50, atividades: [ponto(grande, 25, [46, 50]), ponto(pequeno, 'menos_de_3')] }))
    })

    it('3 que cumprem a regra, um exatamente na metade e um com uma atividade só: alunosAbaixoDaMetade 3, os mesmos de /atencao, e cada habilidade conta os dela', async () => {
      const turma = await novaTurma(5)
      const abaixo = turma.alunos.slice(0, 3)
      const [naMetade, deUmaSo] = turma.alunos.slice(3) as [TestSessao, TestSessao]
      const dosQuatro: Corrigido[] = [...cada(abaixo, [TRES.codigo, 0, 2], [DUAS.codigo, 2, 2]), ...cada([naMetade], [TRES.codigo, 1, 2], [DUAS.codigo, 2, 2])]
      const primeira = await corrigida(turma, [...dosQuatro, ...cada([deUmaSo], [TRES.codigo, 0, 4], [DUAS.codigo, 2, 2])], { haMin: 20 })
      const segunda = await corrigida(turma, dosQuatro, { haMin: 10 })

      expect(await evolucao(turma)).toEqual(
        resposta(
          2,
          { habilidade: TRES, alunosCorrigidos: 5, alunosAbaixoDaMetade: 3, acertos: 2, total: 20, atividades: [ponto(primeira, 5, [1, 12]), ponto(segunda, 4, [1, 8])] },
          { habilidade: DUAS, alunosCorrigidos: 5, alunosAbaixoDaMetade: 0, acertos: 18, total: 18, atividades: [ponto(primeira, 5, [10, 10]), ponto(segunda, 4, [8, 8])] },
        ),
      )
      const daLista = await rotas.pedir(a.professora, 'GET', `/v1/turmas/${turma.id}/atencao`)
      expect(atencaoDaTurmaResponseSchema.parse(daLista.corpo).alunos.map((aluno) => aluno.alunoId).sort()).toEqual(abaixo.map((aluno) => aluno.usuarioId).sort())
    })

    it('o triângulo, três pontos de 2 corrigidos com os três alunos abaixo da metade: alunosCorrigidos 0, sem acertos, e alunosAbaixoDaMetade 3', async () => {
      const turma = await novaTurma(3)
      const [x, y, z] = turma.alunos as [TestSessao, TestSessao, TestSessao]
      const par = async (um: TestSessao, outro: TestSessao, haMin: number) => corrigida(turma, cada([um, outro], [TRES.codigo, 0, 2]), { haMin })
      const pontos = [await par(x, y, 30), await par(y, z, 20), await par(x, z, 10)]

      expect(await evolucao(turma)).toEqual(resposta(3, { habilidade: TRES, alunosCorrigidos: 0, alunosAbaixoDaMetade: 3, atividades: pontos.map((aplicacao) => ponto(aplicacao, 'menos_de_3')) }))
    })
  })

  describe('os tetos', () => {
    /** Sem as estatísticas das tabelas que a semeadura encheu, o planejador pode escolher um plano que, com a máquina carregada, estoura o `statement_timeout` de 2 s da API. */
    async function analisar(): Promise<void> {
      for (const tabela of ['artefato', 'atividade_aplicada', 'tentativa_atividade', 'entrega', 'correcao', 'validacao_do_lote']) await sql(`analyze ${tabela}`)
    }

    it('200 atividades cabem; com 201, ficam as 200 mais recentes, truncada, e os acertos e as contagens da habilidade são os de antes do corte', async () => {
      const turma = await novaTurma(4)
      const [abaixo, soNaAntiga, outro, deSempre] = turma.alunos as [TestSessao, TestSessao, TestSessao, TestSessao]
      // 199 pontos de um corrigido só, que não entram na soma, e o mais novo de todos com três, um deles abaixo da metade.
      const pequenas: Aplicacao[] = []
      for (let haMin = 300; haMin > 101; haMin -= 1) pequenas.push(await corrigida(turma, cada([deSempre], [TRES.codigo, 2, 2]), { haMin }))
      const recente = await corrigida(turma, [...cada([abaixo], [TRES.codigo, 0, 2]), ...cada([deSempre, outro], [TRES.codigo, 2, 2])], { haMin: 100 })
      const recentes = [...pequenas, recente].map((aplicacao) => aplicacao.artefatoId)
      expect(recentes).toHaveLength(200)
      await analisar()
      const noTeto = await evolucao(turma)
      expect([noTeto.truncada, noTeto.porHabilidade[0]?.atividades.map((atividade) => atividade.id)]).toEqual([false, recentes])

      // A mais antiga: três corrigidos, a segunda atividade de quem está abaixo da metade, e a única de um deles.
      const antiga = await corrigida(turma, [...cada([abaixo, soNaAntiga], [TRES.codigo, 0, 2]), ...cada([outro], [TRES.codigo, 2, 2])], { haMin: 1000 })
      await analisar()
      const cheia = await evolucao(turma)
      expect(cheia.truncada).toBe(true)
      expect(cheia.porHabilidade[0]?.atividades.map((atividade) => atividade.id)).toEqual(recentes)
      expect(cheia.porHabilidade[0]?.atividades.map((atividade) => atividade.id)).not.toContain(antiga.artefatoId)
      expect(cheia.porHabilidade[0]).toMatchObject({ alunosCorrigidos: 4, alunosAbaixoDaMetade: 'menos_de_3', acertos: 6, total: 12 })
    }, 90_000)

    it('60 habilidades cabem; com 61, semeadas fora da ordem do código, ficam as 60 primeiras por código, truncada', async () => {
      const turma = await novaTurma(1)
      const codigo = (numero: number) => `TETO-${String(numero).padStart(2, '0')}`
      const deDoisA = (ultimo: number) => Array.from({ length: ultimo - 1 }, (_, indice) => codigo(indice + 2))
      await corrigida(turma, cada(turma.alunos, ...deDoisA(61).reverse().map((qual): Parte => [qual, 0, 1])), { haMin: 20 })
      const lidos = async () => {
        const lida = await evolucao(turma)
        return { codigos: lida.porHabilidade.map((parte) => parte.habilidade?.codigo), truncada: lida.truncada }
      }
      expect(await lidos()).toEqual({ codigos: deDoisA(61), truncada: false })

      // A 61ª entra por último, no banco e no tempo, e é a primeira pelo código: quem sai é a última do código.
      await corrigida(turma, cada(turma.alunos, [codigo(1), 0, 1]), { haMin: 10 })
      expect(await lidos()).toEqual({ codigos: [codigo(1), ...deDoisA(60)], truncada: true })
    })
  })

  describe('RF5: cada professor vê só a disciplina dele', () => {
    it('o lote aprovado de Química não aparece, nem na contagem de lotes, para a professora só de Física; a das duas vê', async () => {
      const turma = await novaTurma(3)
      const dasDuas = await bancada.sessao(a.escolaId, 'professor')
      await vincularProfessor(bancada, a, a.deFisica.usuarioId, turma.id, a.fisica)
      await vincularProfessor(bancada, a, dasDuas.usuarioId, turma.id, a.quimica)
      await vincularProfessor(bancada, a, dasDuas.usuarioId, turma.id, a.fisica)
      const quimica = await corrigida(turma, cada(turma.alunos, [TRES.codigo, 2, 2]))

      expect(await evolucao(turma, a.deFisica)).toEqual(resposta(0))
      expect(await evolucao(turma, dasDuas)).toEqual(resposta(1, { habilidade: TRES, alunosCorrigidos: 3, alunosAbaixoDaMetade: 0, acertos: 6, total: 6, atividades: [ponto(quimica, 3, [6, 6])] }))
    })
  })

  describe('a resposta e a leitura', () => {
    it('a resposta sai com Cache-Control: no-store', async () => {
      const turma = await novaTurma(0)
      const lida = await fetch(`${api.url}/v1/turmas/${turma.id}/evolucao`, { headers: { authorization: `Bearer ${await a.professora.tokenNovo()}` } })
      expect([lida.status, lida.headers.get('cache-control')]).toEqual([200, 'no-store'])
    })

    it('os fatos são lidos numa transação repeatable read, read only', async () => {
      const turma = await novaTurma(3)
      await corrigida(turma, cada(turma.alunos, [TRES.codigo, 2, 2]))
      const consultas: string[] = []
      // Com uma conexão só, a consulta que saísse da transação esperaria a conexão que a transação segura, e o pedido cairia.
      const pool = createPool({ url: urlDoBancoDeTeste(), maximoConexoes: 1, timeoutConexaoMs: 1_000, timeoutConsultaMs: 15_000 }, () => undefined)
      try {
        const banco = drizzle({ client: pool, casing: 'snake_case', logger: { logQuery: (consulta) => consultas.push(consulta) } }) as unknown as Database
        await expect(comoPessoa(a, a.professora, 'professor', () => new EvolucaoService(banco).read(turma.id))).resolves.toMatchObject({ lotesAprovados: 1 })
      } finally {
        await pool.end()
      }

      expect([consultas[0], consultas.at(-1)]).toEqual(['begin isolation level repeatable read read only', 'commit'])
    })
  })
})
