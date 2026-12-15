import { loteApresentadoSchema, meuDiagnosticoResponseSchema } from '@educa/shared'
import { Client } from 'pg'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { urlDoBancoDeTeste } from '../../../tools/ci/compose.ts'
import { montarVitrine, type Vitrine } from '../../../tools/vitrine/escola.ts'
import { DEVOLUTIVA_DA_VITRINE } from '../../../tools/vitrine/prova-no-papel.ts'
import { MedidorDeTeste } from '../../../tools/testes/metricas.ts'
import { chamar, subirApi, type TestApi } from './test-api.js'

// A prova no papel da escola cheia da vitrine (`tools/vitrine/prova-no-papel.ts`; assistente-e-papel-na-discursiva, 13.0) é feita pelas rotas da professora, e por isso a
// vitrine é montada contra uma API de verdade, em processo: o que se prova é o que o aluno lê no `meu-diagnostico` dela, o mesmo que a tela `/aluno/atividades/:id` mostra.
// O resto da vitrine (os logins, a escola vazia, a sala) é de `tools/vitrine/escola.int.test.ts`, que só tem o banco.

async function consultar<T extends object>(instrucao: string, parametros: unknown[]): Promise<T[]> {
  const banco = new Client({ connectionString: urlDoBancoDeTeste() })
  await banco.connect()
  try {
    return (await banco.query<T>(instrucao, parametros)).rows
  } finally {
    await banco.end()
  }
}

describe('a prova no papel da escola cheia da vitrine', () => {
  const medidor = new MedidorDeTeste()
  let api: TestApi
  let vitrine: Vitrine
  let falhaDaMontagem: unknown

  beforeAll(async () => {
    api = await subirApi(medidor.medidor)
    // A montagem que quebra reprova cada caso, em vez de derrubar a suíte: é o que faz da falha da semente um caso vermelho (e das mutações da semente, uma prova).
    try {
      vitrine = await montarVitrine({ ativarMfa: false, url: api.url })
    } catch (erro) {
      falhaDaMontagem = erro
    }
  })

  beforeEach(() => {
    if (falhaDaMontagem !== undefined) throw falhaDaMontagem
  })

  afterAll(async () => {
    await api.app.close()
    await medidor.encerrar()
  })

  /** O que o aluno da vitrine recebe do `meu-diagnostico` da prova no papel: o mesmo que a tela dele mostra. */
  async function diagnosticoDoAluno() {
    const entrada = await chamar(api.url, 'POST', '/v1/sessao/matricula', undefined, { slug: vitrine.escola.slug, matricula: vitrine.aluno.matricula, senha: vitrine.aluno.senha })
    expect(entrada.status).toBe(200)
    const resposta = await chamar(api.url, 'GET', `/v1/atividades-aplicadas/${vitrine.provaNoPapel?.atividadeAplicadaId ?? ''}/meu-diagnostico`, entrada.corpo['token'] as string)
    expect(resposta.status).toBe(200)
    return meuDiagnosticoResponseSchema.parse(resposta.corpo)
  }

  it('a escola cheia tem a prova no papel aprovada, só de discursivas: o aluno da vitrine lê uma com nível e devolutiva da professora e outra em branco, sem texto', async () => {
    expect(vitrine.provaNoPapel).toBeDefined()
    const diagnostico = await diagnosticoDoAluno()
    expect(diagnostico.titulo).toBe(vitrine.provaNoPapel?.titulo)
    // Sem objetiva, o resultado do aluno não tem "0 de 0" para dizer: o total é zero e só as discursivas contam.
    expect(diagnostico.total).toBe(0)
    // Na prova no papel o texto fica na folha: nenhuma das duas guarda o que o aluno escreveu.
    const lidas = (diagnostico.discursivas ?? []).map((discursiva) => ({ texto: discursiva.texto, emBranco: discursiva.emBranco, niveis: discursiva.correcao?.niveis ?? null }))
    expect(lidas).toEqual([
      { texto: null, emBranco: false, niveis: [2, 1] },
      { texto: null, emBranco: true, niveis: null },
    ])
    // A devolutiva e quem corrigiu são da professora da escola: o que o aluno lê é o que ela escreveu.
    const correcao = diagnostico.discursivas?.[0]?.correcao
    expect(correcao?.devolutiva).toBe(DEVOLUTIVA_DA_VITRINE)
    expect(correcao?.corrigidaPor?.nome).toBe(vitrine.professora.nome)
  })

  it('a escola cheia tem a prova no papel aprovada, e a única discursiva corrigida do lote é a do aluno da vitrine', async () => {
    const [aluno] = await consultar<{ id: string }>('select usuario_id as id from credencial_matricula where escola_id = $1 and matricula = $2', [vitrine.escola.id, vitrine.aluno.matricula])
    const linhas = await consultar<{ alunoId: string; numero: number; niveis: number[] | null; devolutiva: string | null }>(
      'select aluno_id as "alunoId", numero, niveis, devolutiva from correcao_discursiva where escola_id = $1 and atividade_aplicada_id = $2',
      [vitrine.escola.id, vitrine.provaNoPapel?.atividadeAplicadaId],
    )
    // A em branco também grava linha (`niveis` e `devolutiva` nulos), por isso o filtro: só a corrigida de verdade conta. Hoje a turma da vitrine (2ºB) tem um aluno só, e a cláusula dos outros alunos não tem alcance; com um colega, a linha dele com nível e devolutiva derrubaria este caso.
    const corrigidas = linhas.filter((linha) => linha.niveis !== null || linha.devolutiva !== null)
    expect(corrigidas).toEqual([{ alunoId: aluno?.id, numero: 1, niveis: [2, 1], devolutiva: DEVOLUTIVA_DA_VITRINE }])
  })

  it('a escola vazia não tem prova no papel nem aplicação nenhuma', async () => {
    expect(vitrine.vazia.provaNoPapel).toBeUndefined()
    const naVazia = await consultar<{ total: number }>('select count(*)::int as total from atividade_aplicada where escola_id = $1', [vitrine.vazia.escola.id])
    expect(naVazia[0]?.total).toBe(0)
  })

  it('o lote da prova no papel é o sétimo da escola cheia, e o apresentado dele é o que o contrato lê: a tela Aprovar não responde 500 na vitrine', async () => {
    const linhas = await consultar<{ apresentado: unknown }>('select v.apresentado from validacao_do_lote v where v.escola_id = $1 and v.atividade_aplicada_id = $2', [vitrine.escola.id, vitrine.provaNoPapel?.atividadeAplicadaId])
    expect(linhas).toHaveLength(1)
    const lido = loteApresentadoSchema.parse(linhas[0]?.apresentado)
    // Só de discursivas: nenhuma questão objetiva no resumo.
    expect(lido.resumo.questoes).toBe(0)
    const todos = await consultar<{ total: number }>('select count(*)::int as total from validacao_do_lote where escola_id = $1', [vitrine.escola.id])
    expect(todos[0]?.total).toBe(7)
  })
})
