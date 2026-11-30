import { folhasResponseSchema, MAXIMO_DE_ALUNOS_NA_LISTA_DA_PROVA, reimpressaoResponseSchema } from '@educa/shared'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { MedidorDeTeste } from '../../../../../tools/testes/metricas.ts'
import { subirApi, type TestApi, type RespostaHttp } from '../../../test/test-api.js'
import { alunosComSessao, conteudoDeTeste, criarAtividade, rotasDaAtividade, type RotasDaAtividade } from '../../../test/atividade.fixture.js'
import { montarEscolaComAssistente, type EscolaComAssistente } from '../../../test/escola-assistente.fixture.js'
import { SessaoFixtures, type TestSessao } from '../../../test/sessao.fixture.js'
import { TEST_APP_OPTIONS } from '../../../test/test-config.js'
import { esperarNaTrava, WriteBlockTrigger } from '../../../test/write-block-trigger.js'

/**
 * As folhas da prova no papel (prova-no-papel, 3.0; RF4 e RF14): a lista com a situação e as contagens, a reimpressão que troca o código na mesma versão, e a primeira folha de quem entrou depois, na versão de menos folhas. Os casos
 * de isolamento estão em `prova-no-papel-isolamento.int.test.ts`; os de 0071 e de versões distintas, em `aplicar-no-papel.int.test.ts` e `packages/core`.
 */
describe('as folhas da prova no papel', () => {
  const bancada = new SessaoFixtures()
  const medidor = new MedidorDeTeste()
  let api: TestApi
  let rotas: RotasDaAtividade
  let a: EscolaComAssistente
  let ana: TestSessao
  let bia: TestSessao
  let caio: TestSessao

  const sql = async <Registro extends Record<string, unknown>>(texto: string, valores: unknown[] = []): Promise<Registro[]> => (await bancada.pool.query(texto, valores)).rows as Registro[]
  const contar = async (tabela: string, filtro: string, valores: unknown[]): Promise<number> => Number((await sql<{ total: string }>(`select count(*) as total from ${tabela} where ${filtro}`, valores))[0]?.total)
  const erro = (resposta: RespostaHttp) => ({ status: resposta.status, codigo: resposta.corpo.erro?.codigo })
  const NAO_ENCONTRADO = { status: 404, codigo: 'NAO_ENCONTRADO' }
  const NAO_E_DESTA_PROVA = { status: 404, codigo: 'FOLHA_NAO_E_DESTA_PROVA' }
  const MIN = 60_000

  const janelaDe = (): { abreEm: string; fechaEm: string } => {
    const abre = new Date(Date.now() + 24 * 60 * MIN)
    return { abreEm: abre.toISOString(), fechaEm: new Date(abre.getTime() + 90 * MIN).toISOString() }
  }

  /** Aplica no papel (de um artefato novo) com `versoes` versões e embaralhando as questões, e devolve o id da aplicação. */
  async function aplicarNoPapel(versoes = 2): Promise<string> {
    const resposta = await rotas.aplicar(a.professora, { artefatoId: await criarAtividade(bancada, a), turmaId: a.turma, avaliativa: true, modo: 'papel_foto', versoes, janela: janelaDe(), embaralhar: { questoes: true, alternativas: false } })
    if (resposta.status !== 201) throw new Error(`prova no papel não aplicada: ${String(resposta.status)} ${resposta.corpo.erro?.codigo ?? ''}`)
    return resposta.corpo['id'] as string
  }

  const lista = (id: string, sessao: TestSessao = a.professora) => rotas.pedir(sessao, 'GET', `/v1/atividades-aplicadas/${id}/papel/folhas`)
  const reimprimir = (id: string, alunoId: string, sessao: TestSessao = a.professora) => rotas.pedir(sessao, 'POST', `/v1/atividades-aplicadas/${id}/papel/folhas/${alunoId}/reimpressao`, {})
  const folhasDe = (id: string, alunoId: string) =>
    sql<{ id: string; versao: number; codigo: string; substituida_em: Date | null }>('select id, versao, codigo, substituida_em from folha_resposta where atividade_aplicada_id = $1 and aluno_id = $2 order by criada_em, id', [id, alunoId])
  const ativaDe = async (id: string, alunoId: string) => (await folhasDe(id, alunoId)).filter((folha) => folha.substituida_em === null)
  const itemDe = (corpo: RespostaHttp['corpo'], alunoId: string) => (corpo['alunos'] as Array<Record<string, unknown>>).find((aluno) => aluno['alunoId'] === alunoId)

  /** A tentativa que a leitura criará (5.0) e as respostas dela, por SQL: `origem` `leitura` ou `manual`. */
  async function lerPorSql(id: string, aluno: TestSessao, origem: 'leitura' | 'manual' = 'leitura'): Promise<void> {
    await sql("insert into tentativa_atividade (escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id, enviada_em, envio) values ($1, $2, $3, $4, now(), 'papel')", [a.escolaId, a.anoLetivoId, id, aluno.usuarioId])
    for (const questao of [1, 2]) {
      await sql(
        'insert into resposta_atividade (escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id, questao, alternativa, origem, registrada_por) values ($1, $2, $3, $4, $5, 0, $6, $7)',
        [a.escolaId, a.anoLetivoId, id, aluno.usuarioId, questao, origem, a.professora.usuarioId],
      )
    }
  }

  /** Encerra a prova do papel por SQL, com a marca que o gatilho da 0070 exige (o encerrar do papel é da 7.0). */
  async function encerrarPorSql(id: string): Promise<void> {
    const conexao = await bancada.pool.connect()
    try {
      await conexao.query('begin')
      await conexao.query("select set_config('educa.encerra_papel', 'sim', true)")
      await conexao.query("update atividade_aplicada set estado = 'encerrada', encerrada_em = now() where id = $1", [id])
      await conexao.query('commit')
    } finally {
      conexao.release()
    }
  }

  /** Todo nome de chave, em qualquer fundo do JSON. */
  function chaves(valor: unknown): string[] {
    if (Array.isArray(valor)) return valor.flatMap(chaves)
    if (valor !== null && typeof valor === 'object') return Object.entries(valor).flatMap(([chave, dentro]) => [chave, ...chaves(dentro)])
    return []
  }
  const PROIBIDAS = ['versao', 'versoes', 'ordem', 'gabarito', 'explicacao']

  beforeAll(async () => {
    api = await subirApi(medidor.medidor, { ambiente: { LIMITE_REQ_USUARIO_MIN: '2000', LIMITE_REQ_ESCOLA_MIN: '2000' } }, undefined, TEST_APP_OPTIONS)
    rotas = rotasDaAtividade(api)
    a = await montarEscolaComAssistente(api, bancada)
    ;[ana, bia, caio] = (await alunosComSessao(bancada, a, a.turma, ['Aluna Sintética Ana', 'Aluna Sintética Bia', 'Aluno Sintético Caio'])) as [TestSessao, TestSessao, TestSessao]
  })

  afterAll(async () => {
    await api.app.close()
    await bancada.fechar()
  })

  describe('GET /papel/folhas', () => {
    it('um item por aluno, com o código da folha ativa e a situação: falta, lida, manual e sem folha; quem entrou depois vem sem código, e a ordem é alfabética', async () => {
      const id = await aplicarNoPapel()
      await lerPorSql(id, ana)
      await lerPorSql(id, bia, 'manual')
      const [depois, primeiroDaLista] = await alunosComSessao(bancada, a, a.turma, ['Aluno Sintético Depois', 'Aluna Sintética Aba'])
      const resposta = await lista(id)
      expect(resposta.status).toBe(200)
      const lido = folhasResponseSchema.parse(resposta.corpo)
      const codigoDe = async (aluno: TestSessao) => (await ativaDe(id, aluno.usuarioId))[0]?.codigo
      expect(itemDe(resposta.corpo, ana.usuarioId)).toEqual({ alunoId: ana.usuarioId, nome: 'Aluna Sintética Ana', codigo: await codigoDe(ana), situacao: 'lida' })
      expect(itemDe(resposta.corpo, bia.usuarioId)).toEqual({ alunoId: bia.usuarioId, nome: 'Aluna Sintética Bia', codigo: await codigoDe(bia), situacao: 'manual' })
      expect(itemDe(resposta.corpo, caio.usuarioId)).toEqual({ alunoId: caio.usuarioId, nome: 'Aluno Sintético Caio', codigo: await codigoDe(caio), situacao: 'falta' })
      // Sem folha: nem a chave `codigo`.
      expect(itemDe(resposta.corpo, (depois as TestSessao).usuarioId)).toEqual({ alunoId: (depois as TestSessao).usuarioId, nome: 'Aluno Sintético Depois', situacao: 'sem_folha' })
      const nomes = lido.alunos.map((aluno) => aluno.nome)
      expect(nomes).toEqual([...nomes].sort((x, y) => x.localeCompare(y, 'pt-BR')))
      // "Aba" entrou depois de "Ana" e vem antes dela: a ordem é a do nome, e não a da criação nem a do id.
      const posicao = (aluno: TestSessao) => lido.alunos.findIndex((item) => item.alunoId === aluno.usuarioId)
      expect(posicao(primeiroDaLista as TestSessao)).toBeLessThan(posicao(ana))
    })

    it('`questoes` é o número de questões do artefato de cada aplicação (as linhas da folha), lido por SQL, e não o de outra aplicação da turma nem o teto', async () => {
      const completo = conteudoDeTeste(a.materialId, 'Atividade curta sintética')
      const curto = { ...completo, questoes: completo.questoes.slice(0, 3) }
      const comTodas = await aplicarNoPapel()
      const aplicada = await rotas.aplicar(a.professora, { artefatoId: await criarAtividade(bancada, a, { conteudo: curto }), turmaId: a.turma, avaliativa: true, modo: 'papel_foto', versoes: 1, janela: janelaDe() })
      expect(aplicada.status).toBe(201)
      const comTres = aplicada.corpo['id'] as string
      const noBanco = async (id: string): Promise<number> =>
        Number((await sql<{ total: number }>('select jsonb_array_length(r.conteudo -> \'questoes\') as total from atividade_aplicada x join artefato r on r.escola_id = x.escola_id and r.id = x.artefato_id where x.id = $1', [id]))[0]?.total)
      expect([await noBanco(comTodas), await noBanco(comTres)]).toEqual([completo.questoes.length, 3])
      expect((await lista(comTodas)).corpo['questoes']).toBe(completo.questoes.length)
      expect((await lista(comTres)).corpo['questoes']).toBe(3)
      // A prova encerrada também diz as linhas da folha: a tela de leitura não olha o estado da prova e abre, e a leitura que ela manda volta "Esta folha não é desta prova."; o painel relê a mesma lista.
      await encerrarPorSql(comTres)
      expect((await lista(comTres)).corpo['questoes']).toBe(3)
    })

    it('as contagens batem com as tentativas e as folhas ativas lidas por SQL: lidas, lançadas à mão, que faltam e sem folha', async () => {
      const id = await aplicarNoPapel()
      await lerPorSql(id, ana)
      await lerPorSql(id, bia, 'manual')
      await alunosComSessao(bancada, a, a.turma, ['Aluno Sintético Que Chegou'])
      const { corpo } = await lista(id)
      const ativas = await contar('folha_resposta', 'atividade_aplicada_id = $1 and substituida_em is null', [id])
      const tentativas = await contar('tentativa_atividade', 'atividade_aplicada_id = $1', [id])
      const lancadas = await contar('tentativa_atividade t', "t.atividade_aplicada_id = $1 and exists (select 1 from resposta_atividade r where r.atividade_aplicada_id = t.atividade_aplicada_id and r.aluno_id = t.aluno_id and r.origem = 'manual')", [id])
      const semFolha = await contar(
        'vinculo v join usuario u on u.escola_id = v.escola_id and u.id = v.usuario_id',
        `v.escola_id = $1 and v.turma_id = $2 and v.papel = 'aluno' and v.estado = 'confirmado' and u.desativado_em is null
         and not exists (select 1 from folha_resposta f where f.atividade_aplicada_id = $3 and f.aluno_id = v.usuario_id and f.substituida_em is null)`,
        [a.escolaId, a.turma, id],
      )
      expect(semFolha).toBeGreaterThan(0)
      expect(corpo['contagens']).toEqual({ alunos: ativas + semFolha, lidas: tentativas - lancadas, manuais: lancadas, faltam: ativas - tentativas, semFolha })
      expect(lancadas).toBe(1)
    })

    it('a folha substituída conta uma vez: reimprimir não muda as contagens, e a lista tem o aluno uma vez só, com o código novo', async () => {
      const id = await aplicarNoPapel()
      const antes = (await lista(id)).corpo
      expect((await reimprimir(id, caio.usuarioId)).status).toBe(201)
      const depois = (await lista(id)).corpo
      expect(depois['contagens']).toEqual(antes['contagens'])
      expect((depois['alunos'] as unknown[]).length).toBe((antes['alunos'] as unknown[]).length)
      expect(await contar('folha_resposta', 'atividade_aplicada_id = $1 and aluno_id = $2', [id, caio.usuarioId])).toBe(2)
      expect(itemDe(depois, caio.usuarioId)?.['codigo']).toBe((await ativaDe(id, caio.usuarioId))[0]?.codigo)
    })

    it('a saída não tem versão, ordem, gabarito nem explicação, em nenhum fundo (a lista e a reimpressão)', async () => {
      const id = await aplicarNoPapel()
      await lerPorSql(id, ana)
      const folhas = await lista(id)
      const reimpressao = await reimprimir(id, caio.usuarioId)
      for (const resposta of [folhas, reimpressao]) {
        expect(chaves(resposta.corpo).filter((chave) => PROIBIDAS.includes(chave))).toEqual([])
        expect(JSON.stringify(resposta.corpo)).not.toMatch(/gabarito|explica/i)
      }
      expect(Object.keys(reimpressao.corpo)).toEqual(['codigo'])
    })

    it('a lista de uma aplicação mais antiga da mesma turma traz os códigos dela, e o código substituído não volta mesmo quando a linha dele é a última do disco', async () => {
      const antiga = await aplicarNoPapel()
      const nova = await aplicarNoPapel()
      await reimprimir(antiga, ana.usuarioId)
      // Reescrever a linha substituída a põe depois das outras na leitura sequencial: se a lista a deixasse entrar, o código velho venceria.
      await sql('update folha_resposta set criada_em = criada_em where atividade_aplicada_id = $1 and aluno_id = $2 and substituida_em is not null', [antiga, ana.usuarioId])
      // A leitura de ana é da aplicação nova: na antiga ela continua sem tentativa, e a situação é a da antiga.
      await lerPorSql(nova, ana)
      const { corpo } = await lista(antiga)
      expect(itemDe(corpo, ana.usuarioId)).toMatchObject({ situacao: 'falta' })
      for (const aluno of [ana, bia, caio]) {
        const daAntiga = (await ativaDe(antiga, aluno.usuarioId))[0]?.codigo
        expect([aluno.usuarioId, itemDe(corpo, aluno.usuarioId)?.['codigo']]).toEqual([aluno.usuarioId, daAntiga])
        expect(daAntiga).not.toBe((await ativaDe(nova, aluno.usuarioId))[0]?.codigo)
      }
    })

    it('duas "Ana Souza" na turma: cada uma com o seu `alunoId` e o seu código, e a reimpressão de uma não mexe na outra', async () => {
      const [primeira, segunda] = (await alunosComSessao(bancada, a, a.turma, ['Ana Souza', 'Ana Souza'])) as [TestSessao, TestSessao]
      const id = await aplicarNoPapel()
      const { corpo } = await lista(id)
      const mesmoNome = (corpo['alunos'] as Array<Record<string, unknown>>).filter((aluno) => aluno['nome'] === 'Ana Souza')
      // Mesmo nome: o desempate é o `alunoId`, na ordem da lista, e não a que o banco devolver.
      expect(mesmoNome.map((aluno) => aluno['alunoId'])).toEqual([primeira.usuarioId, segunda.usuarioId].sort())
      expect(new Set(mesmoNome.map((aluno) => aluno['codigo'])).size).toBe(2)
      const daSegunda = (await ativaDe(id, segunda.usuarioId))[0]
      await reimprimir(id, primeira.usuarioId)
      expect((await ativaDe(id, segunda.usuarioId))[0]).toEqual(daSegunda)
    })

    it('o transferido depois da prova (vínculo encerrado na turma, aberto noutra) e o que saiu antes do dia, com folha do aplicar, continuam na lista, com o código', async () => {
      const [transferido, saiu] = (await alunosComSessao(bancada, a, a.turma, ['Aluno Sintético Transferido', 'Aluno Sintético Que Saiu'])) as [TestSessao, TestSessao]
      const id = await aplicarNoPapel()
      await sql(`update vinculo set estado = 'encerrado', motivo_encerramento = 'desligamento', encerrado_em = now() where escola_id = $1 and usuario_id = any($2::uuid[]) and turma_id = $3`, [a.escolaId, [transferido.usuarioId, saiu.usuarioId], a.turma])
      await sql(
        `insert into vinculo (escola_id, ano_letivo_id, usuario_id, turma_id, papel, estado, criado_por, decidido_em) values ($1, $2, $3, $4, 'aluno', 'confirmado', $5, now())`,
        [a.escolaId, a.anoLetivoId, transferido.usuarioId, a.outraTurma, a.coordenacao.usuarioId],
      )
      const { corpo } = await lista(id)
      for (const aluno of [transferido, saiu]) expect(itemDe(corpo, aluno.usuarioId)).toMatchObject({ situacao: 'falta', codigo: (await ativaDe(id, aluno.usuarioId))[0]?.codigo })
      // E a reimpressão dele vale: quem tem folha ativa vale por ela, não pelo vínculo.
      const nova = await reimprimir(id, transferido.usuarioId)
      expect(nova.status).toBe(201)
      expect(nova.corpo['codigo']).toBe((await ativaDe(id, transferido.usuarioId))[0]?.codigo)
    })

    it('quem não é aluno confirmado da turma de agora (vínculo pendente, vínculo encerrado, conta desativada) não entra na lista nem ganha a primeira folha: `404` e nada gravado; o confirmado ganha', async () => {
      const id = await aplicarNoPapel()
      const [pendente, encerrado, desativado, confirmado] = (await alunosComSessao(bancada, a, a.turma, ['Aluno Sintético Pendente', 'Aluno Sintético Encerrado', 'Aluno Sintético Desativado', 'Aluno Sintético Confirmado'])) as [TestSessao, TestSessao, TestSessao, TestSessao]
      await sql("update vinculo set estado = 'pendente', decidido_em = null where escola_id = $1 and usuario_id = $2 and turma_id = $3", [a.escolaId, pendente.usuarioId, a.turma])
      await sql(`update vinculo set estado = 'encerrado', motivo_encerramento = 'desligamento', encerrado_em = now() where escola_id = $1 and usuario_id = $2 and turma_id = $3`, [a.escolaId, encerrado.usuarioId, a.turma])
      await sql('update usuario set desativado_em = now() where id = $1', [desativado.usuarioId])
      const { corpo } = await lista(id)
      for (const aluno of [pendente, encerrado, desativado]) expect([aluno.usuarioId, itemDe(corpo, aluno.usuarioId)]).toEqual([aluno.usuarioId, undefined])
      expect(itemDe(corpo, confirmado.usuarioId)).toEqual({ alunoId: confirmado.usuarioId, nome: 'Aluno Sintético Confirmado', situacao: 'sem_folha' })
      for (const aluno of [pendente, encerrado, desativado]) expect([aluno.usuarioId, erro(await reimprimir(id, aluno.usuarioId))]).toEqual([aluno.usuarioId, NAO_E_DESTA_PROVA])
      expect(await contar('folha_resposta', 'atividade_aplicada_id = $1 and aluno_id = any($2::uuid[])', [id, [pendente.usuarioId, encerrado.usuarioId, desativado.usuarioId]])).toBe(0)
      expect((await reimprimir(id, confirmado.usuarioId)).status).toBe(201)
    })

    it('a prova encerrada ainda tem lista; a aplicação online com a rota do papel é `404`', async () => {
      const id = await aplicarNoPapel()
      await encerrarPorSql(id)
      expect((await lista(id)).status).toBe(200)
      const online = await rotas.aplicar(a.professora, { artefatoId: await criarAtividade(bancada, a), turmaId: a.turma, avaliativa: false })
      expect(online.status).toBe(201)
      const idOnline = online.corpo['id'] as string
      expect(erro(await lista(idOnline))).toEqual(NAO_ENCONTRADO)
      expect(erro(await reimprimir(idOnline, ana.usuarioId))).toEqual(NAO_ENCONTRADO)
      expect(await contar('folha_resposta', 'atividade_aplicada_id = $1', [idOnline])).toBe(0)
    })
  })

  describe('a lista acima do teto', () => {
    it('a turma com mais alunos que `MAXIMO_DE_ALUNOS_NA_LISTA_DA_PROVA`: erro curto e tipado, sem o `ZodError` nem o texto do esquema no corpo', async () => {
      // Escola à parte: duzentos alunos a mais na turma de `a` quebrariam a lista dos outros casos.
      const grande = await montarEscolaComAssistente(api, bancada)
      const aplicada = await rotas.aplicar(grande.professora, { artefatoId: await criarAtividade(bancada, grande), turmaId: grande.turma, avaliativa: true, modo: 'papel_foto', versoes: 2, janela: janelaDe(), embaralhar: { questoes: true, alternativas: false } })
      expect(aplicada.status).toBe(201)
      const id = aplicada.corpo['id'] as string
      await alunosComSessao(bancada, grande, grande.turma, Array.from({ length: MAXIMO_DE_ALUNOS_NA_LISTA_DA_PROVA + 1 }, (_, posicao) => `Aluno Sintético Do Teto ${String(posicao)}`))
      const resposta = await rotas.pedir(grande.professora, 'GET', `/v1/atividades-aplicadas/${id}/papel/folhas`)
      expect(erro(resposta)).toEqual({ status: 500, codigo: 'ERRO_INTERNO' })
      expect(Object.keys(resposta.corpo)).toEqual(['erro'])
      expect(Object.keys(resposta.corpo.erro ?? {}).sort()).toEqual(['codigo', 'mensagem', 'requisicaoId'])
      expect(JSON.stringify(resposta.corpo)).not.toMatch(/zod|issues|too_big|alunos/i)
    })
  })

  describe('a reimpressão', () => {
    it('em sequência, o código é novo a cada vez, na mesma versão, e o aluno da versão 2 continua nela; só a última folha fica ativa', async () => {
      const id = await aplicarNoPapel(3)
      // Um aluno que não está na versão 1: a reimpressão que gravasse a versão fixa 1 o trocaria de caderno.
      const [daVersao2ouMais] = await sql<{ aluno_id: string }>('select aluno_id from folha_resposta where atividade_aplicada_id = $1 and versao > 1 and substituida_em is null order by aluno_id limit 1', [id])
      const alunoId = daVersao2ouMais?.aluno_id as string
      expect(alunoId).toBeDefined()
      const [original] = await ativaDe(id, alunoId)
      expect(original?.versao).toBeGreaterThan(1)
      const codigos = [original?.codigo]
      for (let vez = 0; vez < 3; vez += 1) {
        const resposta = await reimprimir(id, alunoId)
        expect(resposta.status).toBe(201)
        codigos.push(reimpressaoResponseSchema.parse(resposta.corpo).codigo)
      }
      expect(new Set(codigos).size).toBe(4)
      const todas = await folhasDe(id, alunoId)
      expect(todas.map((folha) => folha.versao)).toEqual([original?.versao, original?.versao, original?.versao, original?.versao])
      expect(todas.map((folha) => folha.codigo)).toEqual(codigos)
      expect(todas.filter((folha) => folha.substituida_em === null).map((folha) => folha.codigo)).toEqual([codigos[3]])
    })

    it('a folha antiga fica marcada `substituida_em` e deixa de ser ativa; o código dela segue único na escola', async () => {
      const id = await aplicarNoPapel()
      const [antiga] = await ativaDe(id, ana.usuarioId)
      await reimprimir(id, ana.usuarioId)
      const [linha] = await sql<{ substituida_em: Date | null }>('select substituida_em from folha_resposta where id = $1', [antiga?.id])
      expect(linha?.substituida_em).toBeInstanceOf(Date)
      expect(await ativaDe(id, ana.usuarioId)).toHaveLength(1)
      expect(await contar('folha_resposta', 'escola_id = $1 and codigo = $2', [a.escolaId, antiga?.codigo])).toBe(1)
    })

    it('com a tentativa já gravada, a reimpressão a deixa como está: a tentativa e as respostas ficam', async () => {
      const id = await aplicarNoPapel()
      await lerPorSql(id, ana)
      const antes = await sql('select id, envio, iniciada_em, enviada_em from tentativa_atividade where atividade_aplicada_id = $1', [id])
      const respostas = await sql('select id, questao, alternativa, origem from resposta_atividade where atividade_aplicada_id = $1 order by questao', [id])
      expect((await reimprimir(id, ana.usuarioId)).status).toBe(201)
      expect(await sql('select id, envio, iniciada_em, enviada_em from tentativa_atividade where atividade_aplicada_id = $1', [id])).toEqual(antes)
      expect(await sql('select id, questao, alternativa, origem from resposta_atividade where atividade_aplicada_id = $1 order by questao', [id])).toEqual(respostas)
      expect(itemDe((await lista(id)).corpo, ana.usuarioId)).toMatchObject({ situacao: 'lida' })
    })

    it('o aluno sem folha ganha a primeira na versão de menos folhas, e no empate na de menor número: com as versões em 2, 2, 1, 1 a primeira é na 3, e a seguinte, na 4', async () => {
      // Seis alunos com folha além dos dois: o caso roda sozinho, sem depender dos alunos que outros casos criaram.
      await alunosComSessao(bancada, a, a.turma, ['Aluno Sintético Enche Um', 'Aluno Sintético Enche Dois', 'Aluno Sintético Enche Três', 'Aluno Sintético Enche Quatro', 'Aluno Sintético Enche Cinco', 'Aluno Sintético Enche Seis'])
      const [primeiro, segundo] = (await alunosComSessao(bancada, a, a.turma, ['Aluno Sintético Sem Folha Um', 'Aluno Sintético Sem Folha Dois'])) as [TestSessao, TestSessao]
      const id = await aplicarNoPapel(4)
      // Fica a folha de seis alunos, nas versões 1, 1, 2, 2, 3, 4; as dos demais saem (esses alunos ficam sem folha).
      const ativas = await sql<{ id: string }>('select id from folha_resposta where atividade_aplicada_id = $1 and aluno_id <> all($2::uuid[]) order by id limit 6', [id, [primeiro.usuarioId, segundo.usuarioId]])
      expect(ativas).toHaveLength(6)
      await sql('delete from folha_resposta where atividade_aplicada_id = $1 and id <> all($2::uuid[])', [id, ativas.map((folha) => folha.id)])
      for (const [posicao, versao] of [1, 1, 2, 2, 3, 4].entries()) await sql('update folha_resposta set versao = $2 where id = $1', [ativas[posicao]?.id, versao])
      expect(itemDe((await lista(id)).corpo, primeiro.usuarioId)).toEqual({ alunoId: primeiro.usuarioId, nome: 'Aluno Sintético Sem Folha Um', situacao: 'sem_folha' })
      const primeira = await reimprimir(id, primeiro.usuarioId)
      expect(primeira.status).toBe(201)
      expect((await ativaDe(id, primeiro.usuarioId)).map((folha) => [folha.codigo, folha.versao])).toEqual([[primeira.corpo['codigo'], 3]])
      expect((await reimprimir(id, segundo.usuarioId)).status).toBe(201)
      expect((await ativaDe(id, segundo.usuarioId)).map((folha) => folha.versao)).toEqual([4])
      expect(itemDe((await lista(id)).corpo, primeiro.usuarioId)).toMatchObject({ situacao: 'falta', codigo: primeira.corpo['codigo'] })
    })

    it('o empate é da versão de menor número, em todo par de versões, e a conta é da aplicação: as folhas de outra aplicação da turma não entram', async () => {
      await alunosComSessao(bancada, a, a.turma, ['Aluno Sintético Do Par Um', 'Aluno Sintético Do Par Dois', 'Aluno Sintético Do Par Três', 'Aluno Sintético Do Par Quatro', 'Aluno Sintético Do Par Cinco', 'Aluno Sintético Do Par Seis'])
      // A isca: outra aplicação da mesma turma com todas as folhas na versão 1. Se a conta juntasse as aplicações, a versão 1 nunca seria a de menos folhas.
      const isca = await aplicarNoPapel(4)
      await sql('update folha_resposta set versao = 1 where atividade_aplicada_id = $1', [isca])
      const pares: Array<[number, number]> = [[1, 2], [1, 3], [1, 4], [2, 3], [2, 4], [3, 4]]
      for (const [menor, maior] of pares) {
        const [novo] = (await alunosComSessao(bancada, a, a.turma, [`Aluno Sintético Do Par ${String(menor)} e ${String(maior)}`])) as [TestSessao]
        const id = await aplicarNoPapel(4)
        // Folhas ativas: uma na versão `menor`, uma na `maior` e duas em cada uma das outras; o `novo` entrou depois e não tem folha.
        const contagens = new Map([1, 2, 3, 4].map((versao) => [versao, versao === menor || versao === maior ? 1 : 2]))
        const folhas = await sql<{ id: string }>('select id from folha_resposta where atividade_aplicada_id = $1 and aluno_id <> $2 order by id', [id, novo.usuarioId])
        expect(folhas.length).toBeGreaterThanOrEqual(6)
        const sorteadas = [...contagens.entries()].flatMap(([versao, quantas]) => Array.from({ length: quantas }, () => versao))
        for (const [posicao, versao] of sorteadas.entries()) await sql('update folha_resposta set versao = $2 where id = $1', [folhas[posicao]?.id, versao])
        await sql('delete from folha_resposta where atividade_aplicada_id = $1 and id <> all($2::uuid[])', [id, folhas.slice(0, sorteadas.length).map((folha) => folha.id)])
        expect((await reimprimir(id, novo.usuarioId)).status).toBe(201)
        expect([[menor, maior], (await ativaDe(id, novo.usuarioId)).map((folha) => folha.versao)]).toEqual([[menor, maior], [menor]])
      }
    })

    it('a folha substituída não conta para a versão de menos folhas', async () => {
      const [novo] = (await alunosComSessao(bancada, a, a.turma, ['Aluno Sintético Para A Conta'])) as [TestSessao]
      const id = await aplicarNoPapel(2)
      await sql('delete from folha_resposta where atividade_aplicada_id = $1 and id <> all($2::uuid[])', [id, (await sql<{ id: string }>('select id from folha_resposta where atividade_aplicada_id = $1 and aluno_id <> $2 order by id limit 2', [id, novo.usuarioId])).map((folha) => folha.id)])
      const duas = await sql<{ id: string }>('select id from folha_resposta where atividade_aplicada_id = $1 order by id', [id])
      await sql('update folha_resposta set versao = 1 where id = $1', [duas[0]?.id])
      await sql('update folha_resposta set versao = 2, substituida_em = now() where id = $1', [duas[1]?.id])
      // A versão 2 só tem uma folha substituída: conta zero, e a versão 1 tem uma. Quem entrou depois vai para a 2.
      await reimprimir(id, novo.usuarioId)
      expect((await ativaDe(id, novo.usuarioId)).map((folha) => folha.versao)).toEqual([2])
    })

    it('depois de encerrar a prova: `404`, e nada é gravado (a folha ativa fica a mesma)', async () => {
      const id = await aplicarNoPapel()
      await lerPorSql(id, ana)
      const antes = await folhasDe(id, ana.usuarioId)
      const respostasAntes = await sql('select questao, alternativa, origem, registrada_por from resposta_atividade where atividade_aplicada_id = $1 and aluno_id = $2 order by questao', [id, ana.usuarioId])
      expect(respostasAntes).toHaveLength(2)
      await encerrarPorSql(id)
      expect(erro(await reimprimir(id, ana.usuarioId))).toEqual(NAO_ENCONTRADO)
      expect(await folhasDe(id, ana.usuarioId)).toEqual(antes)
      expect(await sql('select questao, alternativa, origem, registrada_por from resposta_atividade where atividade_aplicada_id = $1 and aluno_id = $2 order by questao', [id, ana.usuarioId])).toEqual(respostasAntes)
    })
  })

  describe('corridas', () => {
    it('reimpressão × reimpressão: a primeira segura a folha já substituída, a segunda espera e devolve o mesmo código; fica uma folha ativa e uma substituída a mais', async () => {
      const id = await aplicarNoPapel()
      const [original] = await ativaDe(id, caio.usuarioId)
      const parada = new WriteBlockTrigger(bancada.pool, { tabela: 'folha_resposta', evento: 'update', quando: `new.aluno_id = '${caio.usuarioId}' and new.substituida_em is not null and new.atividade_aplicada_id = '${id}'` })
      await parada.armar()
      try {
        const primeira = reimprimir(id, caio.usuarioId)
        await parada.esperarParadas(1)
        const segunda = reimprimir(id, caio.usuarioId)
        // Dois na trava: a primeira, parada no `UPDATE`, e a segunda. O padrão não traz o `for update` que a mutação tira: sem ele a segunda segue até o `UPDATE`, espera ali, e o vermelho é o do `500`.
        await esperarNaTrava(bancada.pool, '%folha_resposta%', 2)
        await parada.soltar()
        const [um, outro] = await Promise.all([primeira, segunda])
        expect([um.status, outro.status]).toEqual([201, 201])
        expect(um.corpo['codigo']).toBe(outro.corpo['codigo'])
        const todas = await folhasDe(id, caio.usuarioId)
        expect(todas).toHaveLength(2)
        expect(todas.filter((folha) => folha.substituida_em === null).map((folha) => folha.codigo)).toEqual([um.corpo['codigo']])
        expect(todas[0]?.codigo).toBe(original?.codigo)
      } finally {
        await parada.desarmar()
      }
    })

    it('primeira folha × primeira folha (aluno sem folha): a primeira segura o `INSERT`, a segunda espera e devolve o mesmo código; uma folha só, nenhum `23505`', async () => {
      const id = await aplicarNoPapel()
      const [novo] = (await alunosComSessao(bancada, a, a.turma, ['Aluno Sintético Corrida Da Primeira'])) as [TestSessao]
      const parada = new WriteBlockTrigger(bancada.pool, { tabela: 'folha_resposta', evento: 'insert', quando: `new.aluno_id = '${novo.usuarioId}' and new.atividade_aplicada_id = '${id}'` })
      await parada.armar()
      try {
        const primeira = reimprimir(id, novo.usuarioId)
        await parada.esperarParadas(1)
        const segunda = reimprimir(id, novo.usuarioId)
        // O `INSERT` parado no gatilho também espera numa trava (a do teste): a segunda é a que faz duas.
        await esperarNaTrava(bancada.pool, '%insert into "folha_resposta"%', 2)
        await parada.soltar()
        const [um, outro] = await Promise.all([primeira, segunda])
        expect([um.status, outro.status]).toEqual([201, 201])
        expect(um.corpo['codigo']).toBe(outro.corpo['codigo'])
        expect(await folhasDe(id, novo.usuarioId)).toHaveLength(1)
      } finally {
        await parada.desarmar()
      }
    })

    it('reimpressão × reimpressão do aluno transferido (folha ativa, fora da turma): a segunda espera e devolve o código da primeira, não `404`', async () => {
      const [transferido] = (await alunosComSessao(bancada, a, a.turma, ['Aluno Sintético Transferido Na Corrida'])) as [TestSessao]
      const id = await aplicarNoPapel()
      await sql(`update vinculo set estado = 'encerrado', motivo_encerramento = 'desligamento', encerrado_em = now() where escola_id = $1 and usuario_id = $2 and turma_id = $3`, [a.escolaId, transferido.usuarioId, a.turma])
      const parada = new WriteBlockTrigger(bancada.pool, { tabela: 'folha_resposta', evento: 'update', quando: `new.aluno_id = '${transferido.usuarioId}' and new.substituida_em is not null and new.atividade_aplicada_id = '${id}'` })
      await parada.armar()
      try {
        const primeira = reimprimir(id, transferido.usuarioId)
        await parada.esperarParadas(1)
        const segunda = reimprimir(id, transferido.usuarioId)
        // Dois na trava: a primeira, parada no `UPDATE`, e a segunda. O padrão não traz o `for update` que a mutação tira: sem ele a segunda segue até o `UPDATE`, espera ali, e o vermelho é o do `500`.
        await esperarNaTrava(bancada.pool, '%folha_resposta%', 2)
        await parada.soltar()
        const [um, outro] = await Promise.all([primeira, segunda])
        expect([um.status, outro.status]).toEqual([201, 201])
        expect(um.corpo['codigo']).toBe(outro.corpo['codigo'])
        expect((await ativaDe(id, transferido.usuarioId)).map((folha) => folha.codigo)).toEqual([um.corpo['codigo']])
      } finally {
        await parada.desarmar()
      }
    })

    it('encerrar × reimpressão: o encerrar segura a aplicação, a reimpressão espera e responde `404` depois, sem gravar', async () => {
      const id = await aplicarNoPapel()
      const antes = await folhasDe(id, bia.usuarioId)
      const conexao = await bancada.pool.connect()
      let pedido: Promise<RespostaHttp> | undefined
      try {
        await conexao.query('begin')
        await conexao.query("select set_config('educa.encerra_papel', 'sim', true)")
        await conexao.query("update atividade_aplicada set estado = 'encerrada', encerrada_em = now() where id = $1", [id])
        pedido = reimprimir(id, bia.usuarioId)
        await esperarNaTrava(bancada.pool, '%atividade_aplicada%for share%')
        await conexao.query('commit')
      } finally {
        conexao.release()
      }
      expect(erro(await (pedido as Promise<RespostaHttp>))).toEqual(NAO_ENCONTRADO)
      expect(await folhasDe(id, bia.usuarioId)).toEqual(antes)
    })
  })
})
