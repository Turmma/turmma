import { runInContext, type RequestContext } from '@educa/core'
import { atividadeAplicadaResponseSchema, loteAprovadoResponseSchema } from '@educa/shared'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { MedidorDeTeste } from '../../../../../tools/testes/metricas.ts'
import { aprovarOLote, alunosComSessao, criarAtividade, rotasDaAtividade, type RotasDaAtividade } from '../../../test/atividade.fixture.js'
import { montarEscolaComAssistente, type EscolaComAssistente } from '../../../test/escola-assistente.fixture.js'
import { SessaoFixtures, type TestSessao } from '../../../test/sessao.fixture.js'
import { subirApi, type RespostaHttp, type TestApi } from '../../../test/test-api.js'
import { TEST_APP_OPTIONS } from '../../../test/test-config.js'
import { esperarNaTrava, WriteBlockTrigger } from '../../../test/write-block-trigger.js'
import type { Sorteador } from '../minha-atividade/ordem-da-prova.js'
import { generateCadernosEmPdf } from './cadernos-em-pdf.js'
import { FolhasRepository } from './folhas.repository.js'
import type { GeradorDeCadernos } from './prova-no-papel.service.js'

/**
 * A segunda chamada da prova no papel (prova-no-papel, 9.0; RF18; Tech Spec §2, §5 passo 1, §6 e §7c): com a original no papel encerrada, `POST /segunda-chamada` convoca só quem não tem tentativa (a folha lida e o lançamento à mão contam como enviados), copia
 * o `modo` e as `versoes`, sorteia as versões de novo, cria folha **só para os convocados**, e as rotas do papel recusam o aluno da turma que não foi convocado. O lote aprovado da original não muda.
 *
 * A original de cada caso nasce pelas rotas e termina assim: Ana teve a folha lida; Bia, as respostas lançadas à mão; Caio, Dani e Edu faltaram. A turma tem ainda o aluno de teste da escola, que também faltou: a turma tem mais de cinco alunos, e só os convocados
 * têm folha na segunda chamada.
 */
describe('a segunda chamada da prova no papel', () => {
  const bancada = new SessaoFixtures()
  const medidor = new MedidorDeTeste()
  let api: TestApi
  let rotas: RotasDaAtividade
  let a: EscolaComAssistente
  let b: EscolaComAssistente
  let ana: TestSessao
  let bia: TestSessao
  let caio: TestSessao
  let dani: TestSessao
  let edu: TestSessao

  /** O sorteio da API: o que sobra anda de um em um (0, 1, 2…), e as ordens das versões saem distintas (Tech Spec §5, passo 1). */
  let passo = 0
  const sorteador: Sorteador = (limite) => passo++ % limite
  /** O que o PDF recebeu em cada chamada: o nome e o código de quem entrou. O gerador é o de verdade. */
  const pdfs: Array<Array<{ nome: string; codigo: string }>> = []
  const gerador: GeradorDeCadernos = (prova, alunos, ceder) => {
    pdfs.push(alunos.map((aluno) => ({ nome: aluno.nome, codigo: aluno.codigo })))
    return generateCadernosEmPdf(prova, alunos, ceder)
  }

  const MIN = 60_000
  const NAO_E_DESTA_PROVA = { status: 404, codigo: 'FOLHA_NAO_E_DESTA_PROVA' }
  const ENTRADA_INVALIDA = { status: 400, codigo: 'ENTRADA_INVALIDA' }
  const CONFLITO = { status: 409, codigo: 'CONFLITO' }
  const MARCAS = ['A', 'B', 'C', 'D', 'A'].map((marca, indice) => ({ posicao: indice + 1, marca }))

  const sql = async <Registro extends Record<string, unknown>>(texto: string, valores: unknown[] = []): Promise<Registro[]> => (await bancada.pool.query(texto, valores)).rows as Registro[]
  const erro = (resposta: RespostaHttp) => ({ status: resposta.status, codigo: resposta.corpo.erro?.codigo })
  const contar = async (tabela: string, filtro: string, valores: unknown[]): Promise<number> => Number((await sql<{ total: string }>(`select count(*) as total from ${tabela} where ${filtro}`, valores))[0]?.total)

  /** O dia da prova: amanhã, de 90 minutos. */
  const janelaDeAmanha = (): { abreEm: string; fechaEm: string } => {
    const abre = new Date(Date.now() + 24 * 60 * MIN)
    return { abreEm: abre.toISOString(), fechaEm: new Date(abre.getTime() + 90 * MIN).toISOString() }
  }

  const codigoDe = async (id: string, aluno: TestSessao): Promise<string> => {
    const [folha] = await sql<{ codigo: string }>('select codigo from folha_resposta where atividade_aplicada_id = $1 and aluno_id = $2 and substituida_em is null', [id, aluno.usuarioId])
    if (folha === undefined) throw new Error('aluno sem folha ativa')
    return folha.codigo
  }
  const ler = async (id: string, aluno: TestSessao): Promise<void> => {
    const lida = await rotas.pedir(a.professora, 'PUT', `/v1/atividades-aplicadas/${id}/papel/leituras/${await codigoDe(id, aluno)}`, { marcas: MARCAS.map((marca) => ({ ...marca, conferida: false })) })
    if (lida.status !== 200) throw new Error(`folha não lida: ${String(lida.status)} ${lida.corpo.erro?.codigo ?? ''}`)
  }
  const lancar = async (id: string, aluno: TestSessao): Promise<void> => {
    const lancada = await rotas.pedir(a.professora, 'PUT', `/v1/atividades-aplicadas/${id}/papel/alunos/${aluno.usuarioId}/respostas`, { marcas: MARCAS })
    if (lancada.status !== 204) throw new Error(`respostas não lançadas: ${String(lancada.status)} ${lancada.corpo.erro?.codigo ?? ''}`)
  }
  /** A leitura da folha pelo código, sem exigir o `200`: o caso que a recusa quer o status e o código do erro. */
  const lerPeloCodigo = (id: string, codigo: string) => rotas.pedir(a.professora, 'PUT', `/v1/atividades-aplicadas/${id}/papel/leituras/${codigo}`, { marcas: MARCAS.map((marca) => ({ ...marca, conferida: false })) })
  const reimprimir = (id: string, aluno: TestSessao) => rotas.pedir(a.professora, 'POST', `/v1/atividades-aplicadas/${id}/papel/folhas/${aluno.usuarioId}/reimpressao`, {})
  const lista = (id: string) => rotas.pedir(a.professora, 'GET', `/v1/atividades-aplicadas/${id}/papel/folhas`)
  /** O PDF não é JSON: o status e, quando é erro, o código do envelope. */
  const baixar = async (id: string, consulta = ''): Promise<{ status: number; codigo?: string }> => {
    const resposta = await fetch(`${api.url}/v1/atividades-aplicadas/${id}/papel/cadernos.pdf${consulta}`, { headers: { Authorization: `Bearer ${await a.professora.tokenNovo()}` }, signal: AbortSignal.timeout(20_000) })
    const corpo = (resposta.headers.get('content-type') ?? '').includes('json') ? ((await resposta.json()) as { erro?: { codigo?: string } }) : undefined
    return { status: resposta.status, ...(corpo?.erro?.codigo === undefined ? {} : { codigo: corpo.erro.codigo }) }
  }

  /** Aplica no papel, com 2 versões e o embaralhamento inteiro (as ordens saem distintas), de um artefato novo. */
  async function aplicarNoPapel(): Promise<string> {
    const resposta = await rotas.aplicar(a.professora, {
      artefatoId: await criarAtividade(bancada, a),
      turmaId: a.turma,
      avaliativa: true,
      modo: 'papel_foto',
      versoes: 2,
      janela: janelaDeAmanha(),
      embaralhar: { questoes: true, alternativas: true },
    })
    if (resposta.status !== 201) throw new Error(`prova no papel não aplicada: ${String(resposta.status)} ${resposta.corpo.erro?.codigo ?? ''}`)
    return resposta.corpo['id'] as string
  }

  /** A original encerrada: Ana lida, Bia lançada à mão, e os outros da turma sem tentativa. */
  async function montarOriginal(): Promise<string> {
    const id = await aplicarNoPapel()
    await ler(id, ana)
    await lancar(id, bia)
    const encerrada = await rotas.encerrar(a.professora, id)
    if (encerrada.status !== 200) throw new Error(`original não encerrada: ${String(encerrada.status)}`)
    return id
  }

  const segundaChamada = (original: string, alunos: readonly TestSessao[], extra: Record<string, unknown> = {}): Promise<RespostaHttp> =>
    rotas.segundaChamada(a.professora, original, { alunoIds: alunos.map((aluno) => aluno.usuarioId), janela: janelaDeAmanha(), ...extra })
  async function abrirSegundaChamada(original: string, alunos: readonly TestSessao[]): Promise<string> {
    const resposta = await segundaChamada(original, alunos)
    expect(erro(resposta)).toEqual({ status: 201, codigo: undefined })
    return resposta.corpo['id'] as string
  }

  const folhasDe = (id: string) => sql<{ aluno_id: string; versao: number; codigo: string }>('select aluno_id, versao, codigo from folha_resposta where atividade_aplicada_id = $1 and substituida_em is null order by aluno_id', [id])
  const versoesDe = (id: string) => sql<{ numero: number; ordem: unknown }>('select numero, ordem from versao_da_prova where atividade_aplicada_id = $1 order by numero', [id])
  const segundasDe = (original: string) => contar('atividade_aplicada', 'segunda_chamada_de = $1', [original])
  const pulsar = () => sql('update pulso_da_api set ultimo_em = now()')
  const idsEmOrdem = (...sessoes: TestSessao[]): string[] => sessoes.map((sessao) => sessao.usuarioId).sort()

  beforeAll(async () => {
    api = await subirApi(medidor.medidor, { ambiente: { LIMITE_REQ_USUARIO_MIN: '2000', LIMITE_REQ_ESCOLA_MIN: '2000' } }, undefined, { ...TEST_APP_OPTIONS, sorteadorDaProva: sorteador, pdfDoPapel: { gerador } })
    rotas = rotasDaAtividade(api)
    a = await montarEscolaComAssistente(api, bancada)
    b = await montarEscolaComAssistente(api, bancada)
    ;[ana, bia, caio, dani, edu] = (await alunosComSessao(bancada, a, a.turma, ['Aluna Sintética Ana', 'Aluna Sintética Bia', 'Aluno Sintético Caio', 'Aluna Sintética Dani', 'Aluno Sintético Edu'])) as [
      TestSessao,
      TestSessao,
      TestSessao,
      TestSessao,
      TestSessao,
    ]
  })

  afterAll(async () => {
    await api.app.close()
    await bancada.fechar()
  })

  describe('quem é convocado e o que a segunda chamada herda', () => {
    it('só quem não tem tentativa: a folha lida e o lançamento à mão contam como enviados, e o pedido com um deles é `ENTRADA_INVALIDA` sem gravar nada; quem faltou é convocado, no papel e com as versões da original', async () => {
      const original = await montarOriginal()
      expect(erro(await segundaChamada(original, [ana]))).toEqual(ENTRADA_INVALIDA)
      expect(erro(await segundaChamada(original, [bia]))).toEqual(ENTRADA_INVALIDA)
      // Um convocado válido com um que já enviou: o pedido inteiro cai, e ninguém é convocado pela metade.
      expect(erro(await segundaChamada(original, [caio, ana]))).toEqual(ENTRADA_INVALIDA)
      expect(await segundasDe(original)).toBe(0)
      const resposta = await segundaChamada(original, [caio, dani])
      expect(erro(resposta)).toEqual({ status: 201, codigo: undefined })
      const criada = atividadeAplicadaResponseSchema.parse(resposta.corpo)
      expect(criada).toMatchObject({ modo: 'papel_foto', versoes: 2, segundaChamadaDe: original, estado: 'aberta', duracaoMin: null, embaralhar: { questoes: true, alternativas: true } })
      expect(await segundasDe(original)).toBe(1)
    })

    it('quem tem tentativa na original e leu a folha da segunda chamada não é convocado de uma terceira: o `papel` da segunda chamada também conta', async () => {
      const original = await montarOriginal()
      const segunda = await abrirSegundaChamada(original, [caio])
      await ler(segunda, caio)
      expect((await rotas.encerrar(a.professora, segunda)).status).toBe(200)
      // Uma segunda chamada de uma segunda chamada não existe (RF10): quem chega aqui é a original, e Caio já enviou a prova pela segunda.
      expect(erro(await segundaChamada(original, [caio]))).toEqual(ENTRADA_INVALIDA)
      expect(await segundasDe(original)).toBe(1)
    })

    it('no papel não há duração nem tempo adicional: o pedido que os traz é `ENTRADA_INVALIDA`, e nada nasce', async () => {
      const original = await montarOriginal()
      expect(erro(await segundaChamada(original, [caio], { duracaoMin: 40 }))).toEqual(ENTRADA_INVALIDA)
      expect(erro(await segundaChamada(original, [caio], { duracaoMin: 40, tempoAdicional: [{ alunoId: caio.usuarioId, percentual: 25 }] }))).toEqual(ENTRADA_INVALIDA)
      expect(await segundasDe(original)).toBe(0)
    })
  })

  describe('as versões e as folhas', () => {
    it('as versões saem sorteadas de novo: mesmo número de versões, ordens distintas entre si e diferentes das da original', async () => {
      // O sorteador é de arquivo inteiro: zerá-lo aqui deixa a asserção das ordens independente de quais casos rodaram antes e do `-t`.
      passo = 0
      const original = await montarOriginal()
      const sorteiosAntes = passo
      const segunda = await abrirSegundaChamada(original, [caio, dani])
      // O sorteio é o que a API recebeu (o injetado pelo módulo), e não o de produção: o contador do teste andou.
      expect(passo).toBeGreaterThan(sorteiosAntes)
      const daOriginal = await versoesDe(original)
      const dela = await versoesDe(segunda)
      expect(dela.map((versao) => versao.numero)).toEqual([1, 2])
      expect(dela[0]?.ordem).not.toEqual(dela[1]?.ordem)
      for (const versao of dela) {
        expect(daOriginal.map((outra) => outra.ordem)).not.toContainEqual(versao.ordem)
        // A ordem tem uma posição por questão da prova (5), não a de uma prova menor.
        expect((versao.ordem as { questoes: number[] }).questoes).toHaveLength(5)
      }
    })

    it('só os convocados têm folha: de uma turma com mais de cinco alunos, dois convocados, dois códigos novos e nenhum da original; quem tem folha na original não ganha outra', async () => {
      const original = await montarOriginal()
      const daTurma = await contar('vinculo', "turma_id = $1 and papel = 'aluno' and estado = 'confirmado'", [a.turma])
      expect(daTurma).toBeGreaterThan(5)
      const codigosDaOriginal = (await folhasDe(original)).map((folha) => folha.codigo)
      const segunda = await abrirSegundaChamada(original, [dani, edu])
      const folhas = await folhasDe(segunda)
      expect(folhas.map((folha) => folha.aluno_id)).toEqual(idsEmOrdem(dani, edu))
      expect(folhas.every((folha) => folha.versao === 1 || folha.versao === 2)).toBe(true)
      expect(new Set(folhas.map((folha) => folha.codigo)).size).toBe(2)
      for (const folha of folhas) expect(codigosDaOriginal).not.toContain(folha.codigo)
      // A original segue como estava: uma folha por aluno da turma, e nenhuma nova.
      expect(await folhasDe(original)).toHaveLength(daTurma)
    })

    it('o PDF sem `alunoId` traz só os convocados', async () => {
      const original = await montarOriginal()
      const segunda = await abrirSegundaChamada(original, [dani, edu])
      pdfs.length = 0
      const resposta = await baixar(segunda)
      expect(resposta.status).toBe(200)
      expect(pdfs).toHaveLength(1)
      expect(pdfs[0]?.map((aluno) => aluno.nome).sort()).toEqual(['Aluna Sintética Dani', 'Aluno Sintético Edu'])
    })

    it('`GET /papel/folhas` traz só os convocados, cada um com o código e a situação `falta`: o aluno da turma que não foi convocado não aparece como sem folha', async () => {
      const original = await montarOriginal()
      const segunda = await abrirSegundaChamada(original, [dani, edu])
      const resposta = await lista(segunda)
      expect(resposta.status).toBe(200)
      const alunos = resposta.corpo['alunos'] as Array<{ alunoId: string; codigo?: string; situacao: string }>
      expect(alunos.map((aluno) => aluno.alunoId).sort()).toEqual(idsEmOrdem(dani, edu))
      expect(alunos.map((aluno) => aluno.situacao)).toEqual(['falta', 'falta'])
      expect(resposta.corpo['contagens']).toMatchObject({ alunos: 2, faltam: 2, semFolha: 0 })
      const folhas = await folhasDe(segunda)
      expect(alunos.map((aluno) => aluno.codigo).sort()).toEqual(folhas.map((folha) => folha.codigo).sort())
    })

    it('`GET /papel/folhas` da segunda chamada traz `questoes`, o número de questões do artefato da aplicação dos convocados', async () => {
      const original = await montarOriginal()
      const segunda = await abrirSegundaChamada(original, [dani, edu])
      const questoesNoBanco = async (id: string): Promise<number> =>
        Number((await sql<{ total: number }>("select jsonb_array_length(r.conteudo -> 'questoes') as total from atividade_aplicada x join artefato r on r.escola_id = x.escola_id and r.ano_letivo_id = x.ano_letivo_id and r.id = x.artefato_id where x.id = $1", [id]))[0]?.total)
      const daSegunda = await lista(segunda)
      expect(daSegunda.status).toBe(200)
      const total = await questoesNoBanco(segunda)
      expect(total).toBeGreaterThan(1)
      expect(total).toBe(5)
      expect(daSegunda.corpo['questoes']).toBe(total)
      const daOriginal = await lista(original)
      expect(daOriginal.status).toBe(200)
      expect(daOriginal.corpo['questoes']).toBe(total)
    })

    it('o convocado que ficou sem folha ganha a primeira na reimpressão: a convocação vale como a turma na primeira chamada', async () => {
      const original = await montarOriginal()
      const segunda = await abrirSegundaChamada(original, [dani, edu])
      await sql('delete from folha_resposta where atividade_aplicada_id = $1 and aluno_id = $2', [segunda, dani.usuarioId])
      const resposta = await reimprimir(segunda, dani)
      expect(resposta.status).toBe(201)
      expect(resposta.corpo['codigo']).toBe(await codigoDe(segunda, dani))
      expect((await folhasDe(segunda)).map((folha) => folha.aluno_id)).toEqual(idsEmOrdem(dani, edu))
    })
  })

  describe('o aluno da turma que não foi convocado', () => {
    /**
     * Caio tem folha na original e não foi convocado; Dani e Edu foram. **Caio é convocado de outra segunda chamada** (de outra prova da turma): a convocação é desta aplicação, e não do aluno em qualquer uma.
     */
    async function umaSegundaSemCaio(): Promise<string> {
      await abrirSegundaChamada(await montarOriginal(), [caio])
      return abrirSegundaChamada(await montarOriginal(), [dani, edu])
    }

    it('`reimpressao`: `404`, e nenhuma folha nasce para ele', async () => {
      const segunda = await umaSegundaSemCaio()
      expect(erro(await reimprimir(segunda, caio))).toEqual(NAO_E_DESTA_PROVA)
      expect(await contar('folha_resposta', 'atividade_aplicada_id = $1 and aluno_id = $2', [segunda, caio.usuarioId])).toBe(0)
      expect(await folhasDe(segunda)).toHaveLength(2)
    })

    it('`PUT` das respostas: `404`, e nenhuma tentativa nem resposta', async () => {
      const segunda = await umaSegundaSemCaio()
      const lancada = await rotas.pedir(a.professora, 'PUT', `/v1/atividades-aplicadas/${segunda}/papel/alunos/${caio.usuarioId}/respostas`, { marcas: MARCAS })
      expect(erro(lancada)).toEqual(NAO_E_DESTA_PROVA)
      expect(await contar('tentativa_atividade', 'atividade_aplicada_id = $1', [segunda])).toBe(0)
      expect(await contar('resposta_atividade', 'atividade_aplicada_id = $1', [segunda])).toBe(0)
    })

    it('`DELETE` das respostas: `404`, e nada é auditado', async () => {
      const segunda = await umaSegundaSemCaio()
      const desfeita = await rotas.pedir(a.professora, 'DELETE', `/v1/atividades-aplicadas/${segunda}/papel/alunos/${caio.usuarioId}/respostas`)
      expect(erro(desfeita)).toEqual(NAO_E_DESTA_PROVA)
      expect(await contar('auditoria', "acao = 'prova_papel.respostas_desfeitas' and entidade_id = $1", [caio.usuarioId])).toBe(0)
    })

    it('`cadernos.pdf?alunoId=`: `404`, e o gerador nem é chamado', async () => {
      const segunda = await umaSegundaSemCaio()
      pdfs.length = 0
      expect(await baixar(segunda, `?alunoId=${caio.usuarioId}`)).toEqual(NAO_E_DESTA_PROVA)
      expect(pdfs).toEqual([])
    })

    it('`PUT /papel/leituras/:codigo` na segunda chamada com o código da folha da original de quem não foi convocado: `404`, e nenhuma tentativa', async () => {
      const original = await montarOriginal()
      const segunda = await abrirSegundaChamada(original, [dani, edu])
      expect(erro(await lerPeloCodigo(segunda, await codigoDe(original, caio)))).toEqual(NAO_E_DESTA_PROVA)
      expect(await contar('tentativa_atividade', 'atividade_aplicada_id = $1', [segunda])).toBe(0)
      expect(await contar('resposta_atividade', 'atividade_aplicada_id = $1', [segunda])).toBe(0)
    })

    it('o código da folha da segunda chamada lido na original encerrada: `404`, e nenhuma tentativa de quem faltou', async () => {
      const original = await montarOriginal()
      const segunda = await abrirSegundaChamada(original, [dani, edu])
      expect(erro(await lerPeloCodigo(original, await codigoDe(segunda, dani)))).toEqual(NAO_E_DESTA_PROVA)
      expect(await contar('tentativa_atividade', 'atividade_aplicada_id = $1 and aluno_id = $2', [original, dani.usuarioId])).toBe(0)
    })
  })

  describe('dois pedidos ao mesmo tempo', () => {
    it('dois `POST /segunda-chamada` sobre a original no papel: um `201` e um `CONFLITO`, e uma segunda chamada só, com um conjunto de versões e de folhas', async () => {
      const original = await montarOriginal()
      const parada = new WriteBlockTrigger(bancada.pool, { tabela: 'atividade_aplicada', evento: 'insert', quando: `new.segunda_chamada_de = '${original}'` })
      await parada.armar()
      let primeira: Promise<RespostaHttp> | undefined
      let segunda: Promise<RespostaHttp> | undefined
      try {
        await pulsar()
        primeira = segundaChamada(original, [caio])
        await parada.esperarParadas()
        segunda = segundaChamada(original, [dani])
        // A segunda fica na fila da trava do artefato, que a primeira também tomou: não passou antes por outro caminho.
        await esperarNaTrava(bancada.pool, '%from "artefato" left join "entrega"%')
        await parada.soltar()
        expect(erro(await primeira)).toEqual({ status: 201, codigo: undefined })
        expect(erro(await segunda)).toEqual(CONFLITO)
      } finally {
        await parada.desarmar()
        await Promise.allSettled([primeira, segunda])
      }
      expect(await segundasDe(original)).toBe(1)
      const dela = "atividade_aplicada_id in (select id from atividade_aplicada where segunda_chamada_de = $1)"
      expect(await contar('versao_da_prova', dela, [original])).toBe(2)
      expect((await sql<{ aluno_id: string }>(`select aluno_id from folha_resposta where ${dela}`, [original])).map((folha) => folha.aluno_id)).toEqual([caio.usuarioId])
      expect(await contar('convocado_da_segunda_chamada', 'atividade_aplicada_id in (select id from atividade_aplicada where segunda_chamada_de = $1)', [original])).toBe(1)
    })
  })

  describe('o isolamento da convocação', () => {
    const contexto = (escola: EscolaComAssistente): RequestContext => ({ requisicaoId: randomUUID(), escolaId: escola.escolaId, usuarioId: escola.professora.usuarioId, papel: 'professor', sessaoId: escola.professora.sessaoId, anoLetivoId: escola.anoLetivoId })
    const podeGanhar = (contextoDaChamada: RequestContext, aplicacao: string, aluno: TestSessao) => runInContext(contextoDaChamada, () => new FolhasRepository(bancada.banco).canGanharAPrimeiraFolha(aplicacao, aluno.usuarioId))

    it('o repository só reconhece a convocação no contexto da dona: na primeira chamada qualquer aluno, na segunda só o convocado, e a escola ou o ano trocados respondem `false` nas duas', async () => {
      const original = await montarOriginal()
      const segunda = await abrirSegundaChamada(original, [dani])
      // No contexto da dona: a primeira chamada vale para qualquer aluno da turma, e a segunda só para o convocado.
      expect(await podeGanhar(contexto(a), original, caio)).toBe(true)
      expect(await podeGanhar(contexto(a), segunda, dani)).toBe(true)
      expect(await podeGanhar(contexto(a), segunda, caio)).toBe(false)
      // A escola trocada e o ano trocado, cada um sozinho, não alcançam nem a primeira chamada nem a convocação da segunda.
      const escolaDeB = contexto(b)
      const escolaDeBComOAnoDeA = { ...escolaDeB, anoLetivoId: a.anoLetivoId }
      const escolaDeAComOAnoDeB = { ...contexto(a), anoLetivoId: b.anoLetivoId }
      for (const trocado of [escolaDeB, escolaDeBComOAnoDeA, escolaDeAComOAnoDeB]) {
        expect(await podeGanhar(trocado, original, caio)).toBe(false)
        expect(await podeGanhar(trocado, segunda, dani)).toBe(false)
      }
    })
  })

  describe('o lote aprovado da original', () => {
    /** O que a original tem gravado da correção: o lote, a validação e as correções, linha a linha. */
    const retratoDoLote = async (id: string) => ({
      entregas: await sql('select to_jsonb(e) as linha from entrega e where e.atividade_aplicada_id = $1 order by e.id', [id]),
      validacoes: await sql('select to_jsonb(v) as linha from validacao_do_lote v where v.atividade_aplicada_id = $1 order by v.id', [id]),
      correcoes: await sql('select to_jsonb(c) as linha from correcao c where c.atividade_aplicada_id = $1 order by c.aluno_id', [id]),
      tentativas: await sql('select to_jsonb(t) as linha from tentativa_atividade t where t.atividade_aplicada_id = $1 order by t.aluno_id', [id]),
    })

    it('com o lote aprovado, a segunda chamada aberta, lida e encerrada, com o lote dela, não muda o registro da validação nem a correção da original', async () => {
      const original = await montarOriginal()
      const aprovado = loteAprovadoResponseSchema.parse((await aprovarOLote(rotas, a.professora, original)).corpo)
      expect(aprovado.validacao.apresentado.origemDasRespostas).toEqual({ lidas: 1, conferidas: 0, manuais: 1 })
      const antes = await retratoDoLote(original)
      expect(antes.validacoes).toHaveLength(1)
      const segunda = await abrirSegundaChamada(original, [caio])
      await ler(segunda, caio)
      expect((await rotas.encerrar(a.professora, segunda)).status).toBe(200)
      expect(await retratoDoLote(original)).toEqual(antes)
      // O lote da segunda chamada é outro, pendente, só do convocado.
      expect(await sql('select e.estado from entrega e where e.atividade_aplicada_id = $1', [segunda])).toEqual([{ estado: 'pendente' }])
      expect((await sql<{ aluno_id: string }>('select aluno_id from correcao where atividade_aplicada_id = $1', [segunda])).map((linha) => linha.aluno_id)).toEqual([caio.usuarioId])
    })

    it('o lote da segunda chamada aprovado registra a origem só do convocado: o `modo` herdado chega ao registro da validação', async () => {
      const original = await montarOriginal()
      const segunda = await abrirSegundaChamada(original, [caio, dani])
      await ler(segunda, caio)
      expect((await rotas.encerrar(a.professora, segunda)).status).toBe(200)
      const aprovado = loteAprovadoResponseSchema.parse((await aprovarOLote(rotas, a.professora, segunda)).corpo)
      // Caio teve a folha lida; Dani faltou; Ana e Bia, da original, não entram na conta da segunda chamada.
      expect(aprovado.validacao.apresentado.origemDasRespostas).toEqual({ lidas: 1, conferidas: 0, manuais: 0 })
      expect(await contar('validacao_do_lote', 'atividade_aplicada_id = $1', [segunda])).toBe(1)
    })
  })
})
