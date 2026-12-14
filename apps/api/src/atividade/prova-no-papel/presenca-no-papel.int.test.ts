import { conteudoDeAtividadeSchema, correcaoDoLoteResponseSchema, folhasResponseSchema, type CorrecaoDoLoteResponse, type FolhasResponse } from '@educa/shared'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { MedidorDeTeste } from '../../../../../tools/testes/metricas.ts'
import { alunosComSessao, conteudoDeTeste, criarAtividade, rotasDaAtividade, type RotasDaAtividade } from '../../../test/atividade.fixture.js'
import { montarEscolaComAssistente, vincularProfessor, type EscolaComAssistente } from '../../../test/escola-assistente.fixture.js'
import { SessaoFixtures, type TestSessao } from '../../../test/sessao.fixture.js'
import { subirApi, type RespostaHttp, type TestApi } from '../../../test/test-api.js'
import { TEST_APP_OPTIONS } from '../../../test/test-config.js'
import { esperarNaTrava, WriteBlockTrigger } from '../../../test/write-block-trigger.js'

/**
 * "Marcar presente" na prova sem objetiva (assistente-e-papel-na-discursiva, 6.0; RF5; Tech Spec §5, item 4; `cenarios.md` §1, §2 e §3): o lançamento à mão com `marcas: []` cria a tentativa do papel sem resposta nenhuma, o `DELETE` a desfaz, e o
 * encerramento leva ao lote só quem tem tentativa. No papel com discursiva ninguém é destacado como em branco: o texto não entra no sistema. As três corridas vão em ordem forçada. Tudo sintético.
 */
describe('a presença na prova no papel sem objetiva', () => {
  const bancada = new SessaoFixtures()
  const medidor = new MedidorDeTeste()
  let api: TestApi
  let rotas: RotasDaAtividade
  let a: EscolaComAssistente
  let b: EscolaComAssistente
  let ana: TestSessao
  let bia: TestSessao
  let caio: TestSessao
  let doC: TestSessao
  let daB: TestSessao
  let segundoProfessor: TestSessao
  const MIN = 60_000

  const RUBRICA = { criterios: [{ nome: 'Argumentação', niveis: [{ nome: 'Ausente', descricao: 'Sem argumento sintético.' }, { nome: 'Presente', descricao: 'Com argumento sintético.' }] }] }
  const REDACAO = { formato: 'redacao', enunciado: 'Tema sintético da redação', genero: 'Artigo de opinião', habilidade: null, limiteDeCaracteres: 3000, rubrica: RUBRICA }
  const DISCURSIVA = { formato: 'discursiva', enunciado: 'Explique o reagente limitante.', habilidade: null, limiteDeCaracteres: 800, rubrica: RUBRICA }
  const NAO_ENCONTRADO = { status: 404, codigo: 'NAO_ENCONTRADO' }
  const NAO_E_DESTA_PROVA = { status: 404, codigo: 'FOLHA_NAO_E_DESTA_PROVA' }
  const ENTRADA_INVALIDA = { status: 400, codigo: 'ENTRADA_INVALIDA' }
  /** O começo do `select` do `lock` do encerrar (o `pg_stat_activity` corta a consulta em 1 kB, e o `for update` fica no fim dela). */
  const LOCK_DA_APLICACAO = '%select "atividade_aplicada"."id", "atividade_aplicada"."turma_id", "atividade_aplicada"."estado"%'

  const sql = async <Registro extends Record<string, unknown>>(texto: string, valores: unknown[] = []): Promise<Registro[]> => (await bancada.pool.query(texto, valores)).rows as Registro[]
  const erro = (resposta: RespostaHttp) => ({ status: resposta.status, codigo: resposta.corpo.erro?.codigo })

  /** Aplica no papel uma atividade com as objetivas dos gabaritos dados (nenhuma, na prova só de discursiva) e as discursivas. */
  async function aplicar({ discursivas = [REDACAO], gabaritos = [], escola = a }: { discursivas?: readonly unknown[]; gabaritos?: readonly number[]; escola?: EscolaComAssistente } = {}): Promise<string> {
    const titulo = `Prova sintética ${randomUUID()}`
    const questoes = gabaritos.length === 0 ? [] : conteudoDeTeste(escola.materialId, titulo, gabaritos).questoes
    const conteudo = conteudoDeAtividadeSchema.parse({ tipo: 'atividade_objetiva', titulo, questoes, ...(discursivas.length === 0 ? {} : { discursivas }) })
    const abre = new Date(Date.now() + 24 * 60 * MIN)
    const resposta = await rotas.aplicar(escola.professora, {
      artefatoId: await criarAtividade(bancada, escola, { turmaId: escola.turma, conteudo }),
      turmaId: escola.turma,
      avaliativa: true,
      modo: 'papel_foto',
      versoes: 1,
      janela: { abreEm: abre.toISOString(), fechaEm: new Date(abre.getTime() + 90 * MIN).toISOString() },
      embaralhar: { questoes: false, alternativas: false },
    })
    if (resposta.status !== 201) throw new Error(`prova no papel não aplicada: ${String(resposta.status)} ${resposta.corpo.erro?.codigo ?? ''}`)
    return resposta.corpo['id'] as string
  }

  const lancar = (sessao: TestSessao, id: string, alunoId: string, corpo: unknown = { marcas: [] }) => rotas.pedir(sessao, 'PUT', `/v1/atividades-aplicadas/${id}/papel/alunos/${alunoId}/respostas`, corpo)
  const desfazer = (sessao: TestSessao, id: string, alunoId: string) => rotas.pedir(sessao, 'DELETE', `/v1/atividades-aplicadas/${id}/papel/alunos/${alunoId}/respostas`)
  const marcarPresente = async (id: string, ...alunos: TestSessao[]): Promise<void> => {
    for (const aluno of alunos) expect((await lancar(a.professora, id, aluno.usuarioId)).status).toBe(204)
  }
  const folhas = async (id: string): Promise<FolhasResponse> => folhasResponseSchema.parse((await rotas.pedir(a.professora, 'GET', `/v1/atividades-aplicadas/${id}/papel/folhas`)).corpo)
  const lerCorrecao = async (id: string): Promise<CorrecaoDoLoteResponse> => {
    const resposta = await rotas.correcao(a.professora, id)
    if (resposta.status !== 200) throw new Error(`correção não lida: ${String(resposta.status)} ${resposta.corpo.erro?.codigo ?? ''}`)
    return correcaoDoLoteResponseSchema.parse(resposta.corpo)
  }
  const tentativasDe = (id: string) =>
    sql<{ aluno_id: string; envio: string; iniciada_em: Date; enviada_em: Date | null }>('select aluno_id, envio, iniciada_em, enviada_em from tentativa_atividade where atividade_aplicada_id = $1 order by aluno_id', [id])
  const alunosComTentativa = async (id: string): Promise<string[]> => (await tentativasDe(id)).map((tentativa) => tentativa.aluno_id)
  const respostasDe = (id: string) => sql('select 1 from resposta_atividade where atividade_aplicada_id = $1', [id])
  const correcoesDe = (id: string) =>
    sql<{ aluno_id: string; acertos: number; total: number; em_branco: number; destaques: string[] }>('select aluno_id, acertos, total, em_branco, destaques from correcao where atividade_aplicada_id = $1 order by aluno_id', [id])
  const auditoriasDe = async (id: string): Promise<{ acao: string; entidade_id: string }[]> =>
    sql<{ acao: string; entidade_id: string }>(`select acao, entidade_id from auditoria where escola_id = $1 and acao like 'prova_papel.%' and depois->>'atividadeAplicadaId' = $2 order by em`, [a.escolaId, id])
  const idsEmOrdem = (...sessoes: TestSessao[]): string[] => sessoes.map((sessao) => sessao.usuarioId).sort()

  beforeAll(async () => {
    api = await subirApi(medidor.medidor, { ambiente: { LIMITE_REQ_USUARIO_MIN: '2000', LIMITE_REQ_ESCOLA_MIN: '2000' } }, [], TEST_APP_OPTIONS)
    rotas = rotasDaAtividade(api)
    a = await montarEscolaComAssistente(api, bancada)
    b = await montarEscolaComAssistente(api, bancada)
    ;[ana, bia, caio] = (await alunosComSessao(bancada, a, a.turma, ['Aluna Sintética Ana', 'Aluna Sintética Bia', 'Aluno Sintético Caio'])) as [TestSessao, TestSessao, TestSessao]
    ;[doC] = (await alunosComSessao(bancada, a, a.outraTurma, ['Aluno Sintético do 2ºC'])) as [TestSessao]
    ;[daB] = (await alunosComSessao(bancada, b, b.turma, ['Aluna Sintética da B'])) as [TestSessao]
    segundoProfessor = await bancada.sessao(a.escolaId, 'professor')
    await vincularProfessor(bancada, a, segundoProfessor.usuarioId, a.turma, a.quimica)
  })

  afterAll(async () => {
    await api.app.close()
    await bancada.fechar()
  })

  // Nenhum caso depende da ordem dos outros: cada um aplica a sua prova, e os alunos que um caso cria a mais ficam na turma sem entrar nas asserções dos outros. Asserção sobre a turma toda (as contagens das folhas) passaria a depender da ordem.
  describe('marcar presente, desfazer e o lote', () => {
    it('na redação, a lista de marcas vazia cria a tentativa do papel sem resposta; encerrada, o lote tem só os presentes, sem destaque, e aprova sem o que faltou', async () => {
      const id = await aplicar()
      await marcarPresente(id, ana, bia)
      const tentativas = await tentativasDe(id)
      expect(tentativas.map((tentativa) => tentativa.aluno_id)).toEqual(idsEmOrdem(ana, bia))
      for (const tentativa of tentativas) expect(tentativa).toMatchObject({ envio: 'papel', iniciada_em: expect.any(Date) as Date, enviada_em: expect.any(Date) as Date })
      expect(await respostasDe(id)).toEqual([])
      // Na lista, a presença é um lançamento à mão: não diz que uma folha foi lida.
      const lista = await folhas(id)
      const situacaoDe = (aluno: TestSessao) => lista.alunos.find((linha) => linha.alunoId === aluno.usuarioId)?.situacao
      expect([situacaoDe(ana), situacaoDe(bia), situacaoDe(caio)]).toEqual(['manual', 'manual', 'falta'])

      const encerrada = await rotas.encerrar(a.professora, id)
      expect(encerrada.status).toBe(200)
      expect(await correcoesDe(id)).toEqual(idsEmOrdem(ana, bia).map((alunoId) => ({ aluno_id: alunoId, acertos: 0, total: 0, em_branco: 0, destaques: [] })))
      const lote = await lerCorrecao(id)
      expect(lote.destaques).toEqual([])
      // O lançamento das discursivas pela rota é de outra tarefa: as duas versões entram por SQL, e a aprovação sai sem abrir destaque nenhum e sem nada do que faltou.
      for (const aluno of [ana, bia]) {
        await sql('insert into correcao_discursiva (escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id, numero, versao, niveis, cega, corrigida_por) values ($1, $2, $3, $4, 1, 1, $5, false, $6)', [a.escolaId, a.anoLetivoId, id, aluno.usuarioId, [1], a.professora.usuarioId])
      }
      const lido = await lerCorrecao(id)
      expect(lido.podeAprovar).toBe(true)
      expect((await rotas.aprovarLote(a.professora, lido.entrega.id)).status).toBe(200)
    })

    it('na mista, a aluna com as objetivas todas em branco não é destacada como em branco', async () => {
      // Alunos sem histórico: nenhum outro motivo de destaque entra no caso.
      const [dani] = (await alunosComSessao(bancada, a, a.turma, ['Aluna Sintética Dani'])) as [TestSessao]
      const id = await aplicar({ discursivas: [DISCURSIVA], gabaritos: [0, 1, 2] })
      expect((await lancar(a.professora, id, dani.usuarioId, { marcas: [1, 2, 3].map((posicao) => ({ posicao, marca: 'branco' })) })).status).toBe(204)
      expect((await rotas.encerrar(a.professora, id)).status).toBe(200)
      expect(await correcoesDe(id)).toEqual([{ aluno_id: dani.usuarioId, acertos: 0, total: 3, em_branco: 3, destaques: [] }])
    })

    it('com objetiva, a lista de marcas vazia é `400` e nada é gravado; na prova sem objetiva, a letra é `400`', async () => {
      for (const [nome, prova] of [['só objetiva', { discursivas: [], gabaritos: [0, 1, 2] }], ['mista', { discursivas: [DISCURSIVA], gabaritos: [0, 1, 2] }]] as const) {
        const id = await aplicar(prova)
        expect([nome, erro(await lancar(a.professora, id, ana.usuarioId))]).toEqual([nome, ENTRADA_INVALIDA])
        expect([nome, erro(await lancar(a.professora, id, ana.usuarioId, { marcas: [], substituir: true }))]).toEqual([nome, ENTRADA_INVALIDA])
        expect([nome, await tentativasDe(id)]).toEqual([nome, []])
        expect([nome, await auditoriasDe(id)]).toEqual([nome, []])
      }
      const semObjetiva = await aplicar()
      expect(erro(await lancar(a.professora, semObjetiva, ana.usuarioId, { marcas: [{ posicao: 1, marca: 'A' }] }))).toEqual(ENTRADA_INVALIDA)
      expect(await tentativasDe(semObjetiva)).toEqual([])
    })

    it('marcar, desfazer e marcar de novo dá uma tentativa; o desfazer é auditado, e quem foi desfeito fica fora do lote', async () => {
      const id = await aplicar()
      await marcarPresente(id, ana, bia)
      expect((await desfazer(a.professora, id, ana.usuarioId)).status).toBe(204)
      expect(await alunosComTentativa(id)).toEqual([bia.usuarioId])
      await marcarPresente(id, ana, ana)
      expect((await lancar(a.professora, id, ana.usuarioId, { marcas: [], substituir: true })).status).toBe(204)
      expect(await alunosComTentativa(id)).toEqual(idsEmOrdem(ana, bia))
      // Marcar de novo quem já está presente não troca nada: a única ação auditada é o desfazer.
      expect(await auditoriasDe(id)).toEqual([{ acao: 'prova_papel.respostas_desfeitas', entidade_id: ana.usuarioId }])
      expect((await desfazer(a.professora, id, bia.usuarioId)).status).toBe(204)
      expect((await rotas.encerrar(a.professora, id)).status).toBe(200)
      expect((await correcoesDe(id)).map((correcao) => correcao.aluno_id)).toEqual([ana.usuarioId])
    })

    it('com o Assistente suspenso na escola, o "Marcar presente" segue', async () => {
      const id = await aplicar()
      await sql('insert into suspensao_de_funcao (escola_id, funcao, suspensa_por) values ($1, $2, $3)', [a.escolaId, 'conversa_e_ferramentas', a.coordenacao.usuarioId])
      try {
        await marcarPresente(id, ana)
        expect(await alunosComTentativa(id)).toEqual([ana.usuarioId])
      } finally {
        await sql('update suspensao_de_funcao set retomada_em = greatest(now(), suspensa_em), retomada_por = $2 where escola_id = $1 and retomada_em is null', [a.escolaId, a.coordenacao.usuarioId])
      }
    })
  })

  describe('quem marca presente, e quem pode ser marcado (os casos do lançamento da F6b com `marcas: []`)', () => {
    it('a colega sem vínculo, o vínculo encerrado nela e aberto noutra, a outra disciplina, a outra turma, a coordenação, o aluno, a professora da B e a aplicação da B: o `404` do inexistente, e nada é gravado nem apagado', async () => {
      const id = await aplicar()
      const daEscolaB = await aplicar({ escola: b })
      const semVinculo = await bancada.sessao(a.escolaId, 'professor')
      const encerradoNela = await bancada.sessao(a.escolaId, 'professor')
      await vincularProfessor(bancada, a, encerradoNela.usuarioId, a.turma, a.quimica)
      await sql(`update vinculo set estado = 'encerrado', motivo_encerramento = 'desligamento', encerrado_em = now() where escola_id = $1 and usuario_id = $2 and turma_id = $3`, [a.escolaId, encerradoNela.usuarioId, a.turma])
      await vincularProfessor(bancada, a, encerradoNela.usuarioId, a.outraTurma, a.quimica)
      for (const [nome, sessao, aplicacao, aluno] of [
        ['sem vínculo', semVinculo, id, ana],
        ['vínculo encerrado nela e aberto noutra', encerradoNela, id, ana],
        ['noutra disciplina (Física no 2ºB)', a.deFisica, id, ana],
        ['a professora de Química da outra turma', a.colega, id, ana],
        ['a coordenação', a.coordenacao, id, ana],
        ['a aluna', ana, id, ana],
        ['a professora da B', b.professora, id, ana],
        ['a aplicação da B', a.professora, daEscolaB, daB],
        ['a aplicação inexistente', a.professora, randomUUID(), ana],
      ] as const) {
        expect([nome, erro(await lancar(sessao, aplicacao, aluno.usuarioId))]).toEqual([nome, NAO_ENCONTRADO])
      }
      expect(await tentativasDe(id)).toEqual([])
      expect(await tentativasDe(daEscolaB)).toEqual([])
      // O controle: a dona da aplicação marca. E a professora da B não desfaz essa presença.
      await marcarPresente(id, ana)
      expect(erro(await desfazer(b.professora, id, ana.usuarioId))).toEqual(NAO_ENCONTRADO)
      expect(await alunosComTentativa(id)).toEqual([ana.usuarioId])
    })

    it('escola sem ano letivo em curso (a virada do ano com a prova aberta): `404`, e nada é gravado', async () => {
      const id = await aplicar()
      const situacao = (await sql<{ situacao: string }>('select situacao from ano_letivo where id = $1', [a.anoLetivoId]))[0]?.situacao
      await sql("update ano_letivo set situacao = 'encerrado' where id = $1", [a.anoLetivoId])
      try {
        expect(erro(await lancar(a.professora, id, ana.usuarioId))).toEqual(NAO_ENCONTRADO)
      } finally {
        await sql('update ano_letivo set situacao = $2 where id = $1', [a.anoLetivoId, situacao])
      }
      expect(await tentativasDe(id)).toEqual([])
    })

    it('o aluno de outra turma, o da escola B, o que entrou depois da aplicação, a professora e o inexistente: o `404` de "não é desta prova", e nada é gravado', async () => {
      const id = await aplicar()
      const [tardio] = (await alunosComSessao(bancada, a, a.turma, ['Aluna Sintética que entrou depois'])) as [TestSessao]
      for (const [nome, alunoId] of [
        ['de outra turma', doC.usuarioId],
        ['da escola B', daB.usuarioId],
        ['entrou depois', tardio.usuarioId],
        ['a professora', a.professora.usuarioId],
        ['inexistente', randomUUID()],
      ] as const) {
        expect([nome, erro(await lancar(a.professora, id, alunoId))]).toEqual([nome, NAO_E_DESTA_PROVA])
      }
      expect(await tentativasDe(id)).toEqual([])
    })

    it('o aluno transferido depois da aplicação é marcado: vale a folha dele nesta prova', async () => {
      const [transferida] = (await alunosComSessao(bancada, a, a.turma, ['Aluna Sintética Transferida'])) as [TestSessao]
      const id = await aplicar()
      await sql(`update vinculo set estado = 'encerrado', motivo_encerramento = 'desligamento', encerrado_em = now() where escola_id = $1 and usuario_id = $2 and turma_id = $3`, [a.escolaId, transferida.usuarioId, a.turma])
      await sql(`insert into vinculo (escola_id, ano_letivo_id, usuario_id, turma_id, papel, estado, criado_por, decidido_em) values ($1, $2, $3, $4, 'aluno', 'confirmado', $5, now())`, [a.escolaId, a.anoLetivoId, transferida.usuarioId, a.outraTurma, a.coordenacao.usuarioId])
      await marcarPresente(id, transferida)
      expect(await alunosComTentativa(id)).toEqual([transferida.usuarioId])
    })
  })

  describe('as corridas (`cenarios.md` §3)', () => {
    async function parar(tabela: string, evento: 'insert' | 'update' | 'delete', quando: string): Promise<WriteBlockTrigger> {
      const parada = new WriteBlockTrigger(bancada.pool, { tabela, evento, quando })
      await parada.armar()
      return parada
    }
    const paradaNoEncerrar = (id: string) => parar('atividade_aplicada', 'update', `new.id = '${id}' and new.estado = 'encerrada'`)

    /** `primeira` para no gatilho com as travas dela na mão; `segunda` chega, espera na consulta que casa `esperaDaSegunda`, e só então a primeira segue. */
    async function emOrdem(parada: WriteBlockTrigger, primeira: () => Promise<RespostaHttp>, segunda: () => Promise<RespostaHttp>, esperaDaSegunda: string): Promise<[RespostaHttp, RespostaHttp]> {
      let daPrimeira: Promise<RespostaHttp> | undefined
      let daSegunda: Promise<RespostaHttp> | undefined
      try {
        daPrimeira = primeira()
        await parada.esperarParadas(1)
        daSegunda = segunda()
        await esperarNaTrava(bancada.pool, esperaDaSegunda)
      } finally {
        await parada.desarmar()
      }
      return [await daPrimeira, await daSegunda]
    }

    it('presença × encerrar, o encerrar primeiro: o "Marcar presente" espera e responde `404`, e a aluna fica fora do lote', async () => {
      const id = await aplicar()
      await marcarPresente(id, bia)
      const [encerrada, presenca] = await emOrdem(await paradaNoEncerrar(id), () => rotas.encerrar(a.professora, id), () => lancar(segundoProfessor, id, ana.usuarioId), '%for share%')
      expect(encerrada.status).toBe(200)
      expect(erro(presenca)).toEqual(NAO_ENCONTRADO)
      expect(await alunosComTentativa(id)).toEqual([bia.usuarioId])
      expect((await correcoesDe(id)).map((correcao) => correcao.aluno_id)).toEqual([bia.usuarioId])
    })

    it('encerrar × presença, a presença primeiro: o encerrar espera, e a aluna entra no lote', async () => {
      const id = await aplicar()
      await marcarPresente(id, bia)
      const parada = await parar('tentativa_atividade', 'insert', `new.atividade_aplicada_id = '${id}'`)
      const [presenca, encerrada] = await emOrdem(parada, () => lancar(segundoProfessor, id, ana.usuarioId), () => rotas.encerrar(a.professora, id), LOCK_DA_APLICACAO)
      expect(presenca.status).toBe(204)
      expect(encerrada.status).toBe(200)
      expect((await correcoesDe(id)).map((correcao) => correcao.aluno_id)).toEqual(idsEmOrdem(ana, bia))
    })

    it('desfazer × encerrar, o encerrar primeiro: o desfazer espera e responde `404`, e a aluna segue no lote', async () => {
      const id = await aplicar()
      await marcarPresente(id, ana)
      const [encerrada, desfeita] = await emOrdem(await paradaNoEncerrar(id), () => rotas.encerrar(a.professora, id), () => desfazer(segundoProfessor, id, ana.usuarioId), '%for share%')
      expect(encerrada.status).toBe(200)
      expect(erro(desfeita)).toEqual(NAO_ENCONTRADO)
      expect(await alunosComTentativa(id)).toEqual([ana.usuarioId])
      expect((await correcoesDe(id)).map((correcao) => correcao.aluno_id)).toEqual([ana.usuarioId])
    })

    it('encerrar × desfazer, o desfazer primeiro: o encerrar espera, e a aluna sai do lote', async () => {
      const id = await aplicar()
      await marcarPresente(id, ana, bia)
      const parada = await parar('tentativa_atividade', 'delete', `old.atividade_aplicada_id = '${id}'`)
      const [desfeita, encerrada] = await emOrdem(parada, () => desfazer(segundoProfessor, id, ana.usuarioId), () => rotas.encerrar(a.professora, id), LOCK_DA_APLICACAO)
      expect(desfeita.status).toBe(204)
      expect(encerrada.status).toBe(200)
      expect((await correcoesDe(id)).map((correcao) => correcao.aluno_id)).toEqual([bia.usuarioId])
    })

    it('presença dupla, as duas transações abertas juntas: `204` nas duas e uma tentativa', async () => {
      const id = await aplicar()
      const parada = await parar('tentativa_atividade', 'insert', `new.atividade_aplicada_id = '${id}'`)
      let juntas: Promise<RespostaHttp[]> | undefined
      try {
        juntas = Promise.all([lancar(a.professora, id, ana.usuarioId), lancar(segundoProfessor, id, ana.usuarioId)])
        // Uma está parada dentro do `insert`; a outra, na leitura da folha ativa, que a primeira travou.
        await parada.esperarParadas(1)
        await esperarNaTrava(bancada.pool, '%from "folha_resposta"%')
      } finally {
        await parada.desarmar()
      }
      expect((await juntas).map((resposta) => resposta.status)).toEqual([204, 204])
      expect(await alunosComTentativa(id)).toEqual([ana.usuarioId])
    })
  })
})
