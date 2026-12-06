import type { ConteudoDeAtividade, Discursiva } from '@educa/shared'
import { conteudoDeAtividadeSchema } from '@educa/shared'
import { createHash, randomUUID } from 'node:crypto'
import { aplicarAtividade, aprovarOLote, conteudoDeTeste, criarAtividade, encerrarAtividade, responderProva, type RotasDaAtividade } from './atividade.fixture.js'
import type { EscolaComAssistente } from './escola-assistente.fixture.js'
import type { SessaoFixtures, TestSessao } from './sessao.fixture.js'
import { chamar, type TestApi } from './test-api.js'

/**
 * A discursiva e a redação pelas rotas, para os testes de outros módulos que precisam de um lote de redação **aprovado** ao lado do que testam (discursiva-e-redacao, 10.0): o Tutor, o histórico do destaque, a governança
 * e a frase sentinela. Os testes da própria discursiva (`apps/api/src/atividade/discursiva/`) têm os seus ajudantes, com as corridas. Tudo sintético.
 */

const RUBRICA = {
  criterios: [
    { nome: 'Argumentação', niveis: [0, 1, 2].map((indice) => ({ nome: String(indice * 40), descricao: `Nível ${String(indice)} sintético.` })) },
    { nome: 'Coesão', niveis: [{ nome: '0', descricao: 'Sem coesão.' }, { nome: '1', descricao: 'Com coesão.' }] },
  ],
}

/** O nível escolhido em cada critério da rubrica de teste: o mais alto na argumentação, o mais baixo na coesão. */
export const NIVEIS_DE_TESTE = [2, 0]

export const REDACAO_DE_TESTE: Discursiva = { formato: 'redacao', enunciado: 'Tema sintético da redação', genero: 'Artigo de opinião', textoMotivador: 'Texto motivador sintético.', habilidade: null, limiteDeCaracteres: 5000, rubrica: RUBRICA }
export const DISCURSIVA_DE_TESTE: Discursiva = { formato: 'discursiva', enunciado: 'Enunciado sintético da discursiva', habilidade: null, limiteDeCaracteres: 1500, rubrica: RUBRICA }

/** A atividade com as cinco objetivas de teste e a discursiva (a questão 6). */
export function conteudoMisto(materialId: string, titulo: string): ConteudoDeAtividade {
  return conteudoDeAtividadeSchema.parse({ ...conteudoDeTeste(materialId, titulo), discursivas: [DISCURSIVA_DE_TESTE] })
}

/** A atividade mista gravada direto, como a lista de teste. */
export const criarMista = (bancada: SessaoFixtures, escola: EscolaComAssistente, titulo = `Mista sintética ${randomUUID().slice(0, 8)}`): Promise<string> =>
  criarAtividade(bancada, escola, { conteudo: conteudoMisto(escola.materialId, titulo) })

/** A redação escrita à mão pela professora, pela rota: só discursiva, sem objetiva (`total = 0`). Devolve o artefato. */
export async function escreverRedacaoAMao(api: TestApi, escola: EscolaComAssistente, titulo = `Redação sintética ${randomUUID().slice(0, 8)}`): Promise<string> {
  const escrita = await chamar(api.url, 'POST', '/v1/artefatos/a-mao', await escola.professora.tokenNovo(), { chaveEnvio: randomUUID(), turmaId: escola.turma, disciplinaId: escola.quimica, titulo, discursivas: [REDACAO_DE_TESTE] })
  if (escrita.status !== 201) throw new Error(`redação não escrita: ${String(escrita.status)} ${escrita.corpo.erro?.codigo ?? ''}`)
  return escrita.corpo['id'] as string
}

/** O `ref` que a professora vê no lugar do nome, na correção cega: o que a API calcula a partir da semente da aplicação e do aluno. */
export async function refDaResposta(bancada: SessaoFixtures, atividadeAplicadaId: string, aluno: TestSessao): Promise<string> {
  const { rows } = await bancada.pool.query<{ semente: string }>('select semente_da_cega::text as semente from atividade_aplicada where id = $1', [atividadeAplicadaId])
  return createHash('md5').update(`${rows[0]?.semente ?? ''}${aluno.usuarioId}`).digest('hex')
}

/** A professora corrige a resposta do aluno na discursiva `numero`: os níveis e a devolutiva. */
export async function corrigirDiscursiva(
  rotas: RotasDaAtividade,
  bancada: SessaoFixtures,
  professora: TestSessao,
  atividadeAplicadaId: string,
  numero: number,
  aluno: TestSessao,
  corpo: { niveis?: number[] | null; devolutiva?: string | null } = {},
): Promise<void> {
  const resposta = await rotas.pedir(professora, 'PUT', `/v1/atividades-aplicadas/${atividadeAplicadaId}/discursivas/${String(numero)}/respostas/${await refDaResposta(bancada, atividadeAplicadaId, aluno)}`, { niveis: NIVEIS_DE_TESTE, devolutiva: null, ...corpo })
  if (resposta.status !== 200) throw new Error(`correção não gravada: ${String(resposta.status)} ${resposta.corpo.erro?.codigo ?? ''}`)
}

/** A aplicação da redação até o aluno escrever e a professora encerrar: o lote de `total = 0` nasce pendente. */
export async function redacaoEncerrada(rotas: RotasDaAtividade, api: TestApi, escola: EscolaComAssistente, aluno: TestSessao, texto: string): Promise<{ id: string; entregaId: string }> {
  const id = await aplicarAtividade(rotas, escola.professora, await escreverRedacaoAMao(api, escola), escola.turma)
  if ((await rotas.comecar(aluno, id)).status !== 200) throw new Error('a redação não foi começada')
  const salva = await rotas.escrever(aluno, id, 1, texto, 1)
  if (salva.status !== 200) throw new Error(`o texto não foi gravado: ${String(salva.status)}`)
  const entregaId = await encerrarAtividade(rotas, escola.professora, id)
  if (entregaId === null) throw new Error('a redação não criou o lote')
  return { id, entregaId }
}

/** A redação inteira: escrita, encerrada, corrigida às cegas e aprovada pela professora, pelas rotas. */
export async function redacaoAprovada(
  rotas: RotasDaAtividade,
  api: TestApi,
  bancada: SessaoFixtures,
  escola: EscolaComAssistente,
  aluno: TestSessao,
  texto: string,
  devolutiva: string | null = null,
): Promise<{ id: string; entregaId: string }> {
  const { id, entregaId } = await redacaoEncerrada(rotas, api, escola, aluno, texto)
  await corrigirDiscursiva(rotas, bancada, escola.professora, id, 1, aluno, { devolutiva })
  await aprovarOLote(rotas, escola.professora, id)
  return { id, entregaId }
}

/**
 * A atividade mista (as cinco objetivas e a discursiva, a questão 6) do aluno ao lote aprovado, pelas rotas: ele marca as objetivas sem enviar, escreve a discursiva, a professora encerra, corrige às cegas e aprova.
 * O lote tem `total = 5`: a função corrigiu as objetivas, e é o lote que a governança conta como gerado por IA.
 */
export async function mistaAprovada(rotas: RotasDaAtividade, bancada: SessaoFixtures, escola: EscolaComAssistente, aluno: TestSessao, texto: string): Promise<{ id: string; entregaId: string }> {
  const id = await aplicarAtividade(rotas, escola.professora, await criarMista(bancada, escola), escola.turma)
  await responderProva(rotas, aluno, id, [1, 1, 0, 0, 1], false)
  const salva = await rotas.escrever(aluno, id, 6, texto, 1)
  if (salva.status !== 200) throw new Error(`o texto não foi gravado: ${String(salva.status)}`)
  const entregaId = await encerrarAtividade(rotas, escola.professora, id)
  if (entregaId === null) throw new Error('a mista não criou o lote')
  await corrigirDiscursiva(rotas, bancada, escola.professora, id, 6, aluno)
  await aprovarOLote(rotas, escola.professora, id)
  return { id, entregaId }
}
