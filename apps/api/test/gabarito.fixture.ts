import { randomUUID } from 'node:crypto'
import { alunosComSessao, aplicarAtividade, conteudoDeTeste, criarAtividade, encerrarAtividade, responderProva, type RotasDaAtividade } from './atividade.fixture.js'
import { montarEscolaComAssistente, vincularProfessor, type EscolaComAssistente } from './escola-assistente.fixture.js'
import type { SessaoFixtures, TestSessao } from './sessao.fixture.js'
import { chamar, type TestApi } from './test-api.js'

/**
 * A mesma atividade em três turmas (correcao-e-atencao, 6.0; `cenarios.md`, RF2): a **7A** dos cenários é o 2ºB, da professora; a **7B** é o 2ºC e a **7C** é o 2ºD, aplicadas pelo regente, que tem vínculo de Química
 * nas três (a professora só no 2ºB). Alunos sintéticos: Caio e Ana no 2ºB, Davi e Eva no 2ºC, Gil no 2ºD. Gabarito de teste: A, B, C, D, A.
 */
export interface TresTurmas {
  readonly escola: EscolaComAssistente
  readonly regente: TestSessao
  readonly turmaD: string
  readonly caio: TestSessao
  readonly ana: TestSessao
  readonly davi: TestSessao
  readonly eva: TestSessao
  readonly gil: TestSessao
}

export async function montarTresTurmas(api: TestApi, bancada: SessaoFixtures): Promise<TresTurmas> {
  const escola = await montarEscolaComAssistente(api, bancada)
  const criada = await chamar(api.url, 'POST', '/v1/turmas', await escola.coordenacao.tokenNovo(), { serieId: escola.serieId, nome: '2ºD' })
  if (criada.status !== 201) throw new Error(`turma de teste não criada: ${String(criada.status)}`)
  const turmaD = criada.corpo['id'] as string
  const regente = await bancada.sessao(escola.escolaId, 'professor')
  for (const turmaId of [escola.turma, escola.outraTurma, turmaD]) await vincularProfessor(bancada, escola, regente.usuarioId, turmaId, escola.quimica)
  const [ana] = (await alunosComSessao(bancada, escola, escola.turma, ['Aluna Sintética Ana Lima'])) as [TestSessao]
  const [davi, eva] = (await alunosComSessao(bancada, escola, escola.outraTurma, ['Aluno Sintético Davi Rocha', 'Aluna Sintética Eva Nunes'])) as [TestSessao, TestSessao]
  const [gil] = (await alunosComSessao(bancada, escola, turmaD, ['Aluno Sintético Gil Prado'])) as [TestSessao]
  return { escola, regente, turmaD, caio: escola.aluno, ana, davi, eva, gil }
}

export interface AtividadeNasTresTurmas {
  readonly artefatoId: string
  /** A aplicação do 2ºB, encerrada, com o lote pendente. */
  readonly seteA: string
  /** A do 2ºC, encerrada, com o lote pendente. */
  readonly seteB: string
  /** A do 2ºD, aberta, com a resposta enviada do Gil. */
  readonly seteC: string
}

/**
 * Uma atividade nova nas três turmas. Antes de qualquer correção, os acertos são Caio 4, Ana 4 (marca C na questão 2), Davi 4 (marca C), Eva 5; com a questão 2 corrigida de B para C, passam a Caio 3, Ana 5,
 * Davi 5, Eva 4 e Gil (marca C) 5.
 */
export async function atividadeNasTresTurmas(rotas: RotasDaAtividade, bancada: SessaoFixtures, turmas: TresTurmas): Promise<AtividadeNasTresTurmas> {
  const { escola, regente } = turmas
  const artefatoId = await criarAtividade(bancada, escola, { conteudo: conteudoDeTeste(escola.materialId, `Lista sintética ${randomUUID()}`) })
  const seteA = await aplicarAtividade(rotas, escola.professora, artefatoId, escola.turma)
  await responderProva(rotas, turmas.caio, seteA, [0, 1, 2, 3, 1])
  await responderProva(rotas, turmas.ana, seteA, [0, 2, 2, 3, 0])
  await encerrarAtividade(rotas, escola.professora, seteA)
  const seteB = await aplicarAtividade(rotas, regente, artefatoId, escola.outraTurma)
  await responderProva(rotas, turmas.davi, seteB, [0, 2, 2, 3, 0])
  await responderProva(rotas, turmas.eva, seteB, [0, 1, 2, 3, 0])
  await encerrarAtividade(rotas, regente, seteB)
  const seteC = await aplicarAtividade(rotas, regente, artefatoId, turmas.turmaD)
  await responderProva(rotas, turmas.gil, seteC, [0, 2, 2, 3, 0])
  return { artefatoId, seteA, seteB, seteC }
}

/** Uma contestação gravada direto (a rota é a 7.0): aberta, ou já recusada pela professora. Devolve o id. */
export async function semearContestacao(bancada: SessaoFixtures, escola: EscolaComAssistente, aplicacaoId: string, aluno: TestSessao, questao: number, alternativa: number, estado: 'aberta' | 'recusada' = 'aberta'): Promise<string> {
  const recusada = estado === 'recusada'
  const { rows } = await bancada.pool.query<{ id: string }>(
    `insert into contestacao_de_questao (escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id, questao, alternativa, estado, decidida_por, decidida_em, justificativa)
     values ($1, $2, $3, $4, $5, $6, $7, $8, case when $9 then now() end, $10) returning id`,
    [escola.escolaId, escola.anoLetivoId, aplicacaoId, aluno.usuarioId, questao, alternativa, estado, recusada ? escola.professora.usuarioId : null, recusada, recusada ? 'Justificativa sintética da recusa' : null],
  )
  const [semeada] = rows
  if (semeada === undefined) throw new Error('contestação de teste não gravada')
  return semeada.id
}
