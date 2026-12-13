import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { conteudoDeAtividadeSchema, descricaoParaOModelo, type ConteudoDeAtividade } from '@educa/shared'
import { chamar, type TestApi, type RespostaHttp } from './test-api.js'
import type { EscolaComAssistente } from './escola-assistente.fixture.js'
import type { SessaoFixtures, TestSessao } from './sessao.fixture.js'

/**
 * A bancada da atividade aplicada e da correção (MVP, A3). O artefato é gravado direto, com gabarito e habilidades que
 * o teste conhece: a correção é uma conta, e o teste precisa saber o resultado certo de antemão. Tudo sintético.
 */

/** O gabarito da atividade de teste, pelo índice da alternativa: questão 1 → A, 2 → B, 3 → C, 4 → D, 5 → A. */
export const GABARITO_DE_TESTE = [0, 1, 2, 3, 0] as const
const bncc = JSON.parse(readFileSync(join(import.meta.dirname, '../../../packages/core/src/db/bncc/dados-2026.08.json'), 'utf8')) as { habilidades: { codigo: string; descricao: string }[] }
/** A habilidade como a gravação a deixa: o código e o **texto da tabela `habilidade_bncc`** no tamanho do contrato, nunca uma paráfrase (classificacao-bncc, correção `descricao-oficial-da-habilidade`). */
const habilidadeOficial = (codigo: string): { codigo: string; descricao: string } => {
  const lida = bncc.habilidades.find((habilidade) => habilidade.codigo === codigo)
  if (lida === undefined) throw new Error(`o código ${codigo} não está na carga da BNCC`)
  return { codigo, descricao: descricaoParaOModelo(lida.descricao) }
}
export const HABILIDADE_DAS_TRES_PRIMEIRAS = habilidadeOficial('EM13CNT102')
export const HABILIDADE_DAS_DUAS_ULTIMAS = habilidadeOficial('EM13CNT103')
/** O texto que nunca pode chegar ao aluno antes da aprovação. */
export const EXPLICACAO_DE_TESTE = 'Explicação sintética do gabarito que só aparece depois da aprovação'

/** Uma atividade objetiva com o gabarito dado (o de teste, se nada for dito): três questões de uma habilidade e o resto de outra. */
export function conteudoDeTeste(materialId: string, titulo = 'Estequiometria: lista sintética', gabarito: readonly number[] = GABARITO_DE_TESTE): ConteudoDeAtividade {
  return conteudoDeAtividadeSchema.parse({
    tipo: 'atividade_objetiva',
    titulo,
    questoes: gabarito.map((correta, indice) => ({
      enunciado: `Enunciado sintético da questão ${String(indice + 1)}`,
      alternativas: ['Alternativa A', 'Alternativa B', 'Alternativa C', 'Alternativa D'],
      gabarito: correta,
      habilidade: indice < 3 ? HABILIDADE_DAS_TRES_PRIMEIRAS : HABILIDADE_DAS_DUAS_ULTIMAS,
      citacao: { materialId, pagina: indice + 1, trecho: 'Trecho sintético do material' },
      explicacao: `${EXPLICACAO_DE_TESTE} (questão ${String(indice + 1)})`,
    })),
  })
}

export interface TestArtefatoOptions {
  readonly turmaId?: string
  readonly disciplinaId?: string
  readonly conteudo?: ConteudoDeAtividade
  readonly anoLetivoId?: string
}

/** Um artefato de atividade objetiva da professora, gravado direto na turma e na disciplina dadas (o 2ºB e Química, se nada for dito). */
export async function criarAtividade(bancada: SessaoFixtures, escola: EscolaComAssistente, opcoes: TestArtefatoOptions = {}): Promise<string> {
  const conteudo = opcoes.conteudo ?? conteudoDeTeste(escola.materialId)
  const { rows } = await bancada.pool.query<{ id: string }>(
    `insert into artefato (escola_id, ano_letivo_id, turma_id, disciplina_id, tipo, titulo, conteudo, criado_por) values ($1, $2, $3, $4, 'atividade_objetiva', $5, $6, $7) returning id`,
    [escola.escolaId, opcoes.anoLetivoId ?? escola.anoLetivoId, opcoes.turmaId ?? escola.turma, opcoes.disciplinaId ?? escola.quimica, conteudo.titulo, JSON.stringify(conteudo), escola.professora.usuarioId],
  )
  const [criado] = rows
  if (criado === undefined) throw new Error('artefato de teste não criado')
  return criado.id
}

/** Um plano de aula da professora no 2ºB, gravado direto: o artefato que não se aplica. */
export async function criarPlanoDeAula(bancada: SessaoFixtures, escola: EscolaComAssistente): Promise<string> {
  const conteudo = {
    tipo: 'plano_de_aula',
    titulo: 'Plano sintético',
    objetivos: ['Objetivo sintético'],
    habilidades: [HABILIDADE_DAS_TRES_PRIMEIRAS],
    duracaoMinutos: 50,
    etapas: [{ titulo: 'Etapa', minutos: 50, descricao: 'Descrição sintética' }],
    avaliacao: 'Avaliação sintética',
    citacoes: [{ materialId: escola.materialId, pagina: 1, trecho: 'Trecho sintético' }],
  }
  const { rows } = await bancada.pool.query<{ id: string }>(
    `insert into artefato (escola_id, ano_letivo_id, turma_id, disciplina_id, tipo, titulo, conteudo, criado_por) values ($1, $2, $3, $4, 'plano_de_aula', $5, $6, $7) returning id`,
    [escola.escolaId, escola.anoLetivoId, escola.turma, escola.quimica, conteudo.titulo, JSON.stringify(conteudo), escola.professora.usuarioId],
  )
  const [criado] = rows
  if (criado === undefined) throw new Error('plano de teste não criado')
  return criado.id
}

/** A versão adaptada de uma atividade do 2ºB, com a entrega dela no estado pedido, gravadas direto. O conteúdo é o de `base` (a atividade de teste, se nada for dito), com a marca da adaptação. */
export async function criarVersaoAdaptada(bancada: SessaoFixtures, escola: EscolaComAssistente, origemId: string, estado: 'pendente' | 'aprovada' | 'rejeitada', base: ConteudoDeAtividade = conteudoDeTeste(escola.materialId)): Promise<string> {
  const conteudo = { ...base, titulo: 'Estequiometria: versão adaptada sintética', adaptacao: { tipos: ['fonte_ampliada'] } }
  const { rows } = await bancada.pool.query<{ id: string }>(
    `insert into artefato (escola_id, ano_letivo_id, turma_id, disciplina_id, tipo, titulo, conteudo, origem_id, criado_por) values ($1, $2, $3, $4, 'atividade_objetiva', $5, $6, $7, $8) returning id`,
    [escola.escolaId, escola.anoLetivoId, escola.turma, escola.quimica, conteudo.titulo, JSON.stringify(conteudo), origemId, escola.professora.usuarioId],
  )
  const [criado] = rows
  if (criado === undefined) throw new Error('versão adaptada de teste não criada')
  await bancada.pool.query(
    `insert into entrega (escola_id, ano_letivo_id, turma_id, funcao, tipo, artefato_id, estado, decidida_por, decidida_em, justificativa)
     values ($1, $2, $3, 'adaptacao', 'versao_adaptada', $4, $5, case when $5 <> 'pendente' then $6::uuid end, case when $5 <> 'pendente' then now() end, case when $5 = 'rejeitada' then 'Justificativa sintética da rejeição' end)`,
    [escola.escolaId, escola.anoLetivoId, escola.turma, criado.id, estado, escola.professora.usuarioId],
  )
  return criado.id
}

/** Alunos sintéticos com sessão e vínculo `confirmado` na turma, cada um com o nome dado. Voltam na ordem dos nomes. */
export async function alunosComSessao(bancada: SessaoFixtures, escola: EscolaComAssistente, turmaId: string, nomes: readonly string[]): Promise<TestSessao[]> {
  const alunos = await bancada.sessoes(escola.escolaId, { papel: 'aluno', quantidade: nomes.length })
  for (const [posicao, aluno] of alunos.entries()) {
    await bancada.pool.query('update usuario set nome = $1 where id = $2', [nomes[posicao], aluno.usuarioId])
    await bancada.pool.query(
      `insert into vinculo (escola_id, ano_letivo_id, usuario_id, turma_id, papel, estado, criado_por, decidido_em) values ($1, $2, $3, $4, 'aluno', 'confirmado', $5, now())`,
      [escola.escolaId, escola.anoLetivoId, aluno.usuarioId, turmaId, escola.coordenacao.usuarioId],
    )
  }
  return alunos
}

/** As chamadas da atividade, como a tela as faz, cada uma com um token novo da sessão. */
export function rotasDaAtividade(api: TestApi) {
  const pedir = async (sessao: TestSessao, metodo: string, caminho: string, corpo?: unknown): Promise<RespostaHttp> => chamar(api.url, metodo, caminho, await sessao.tokenNovo(), corpo)
  return {
    pedir,
    aplicar: (sessao: TestSessao, corpo: unknown) => pedir(sessao, 'POST', '/v1/atividades-aplicadas', corpo),
    listar: (sessao: TestSessao, consulta: string) => pedir(sessao, 'GET', `/v1/atividades-aplicadas${consulta}`),
    encerrar: (sessao: TestSessao, id: string) => pedir(sessao, 'POST', `/v1/atividades-aplicadas/${id}/encerrar`, {}),
    mudarJanela: (sessao: TestSessao, id: string, corpo: unknown) => pedir(sessao, 'PATCH', `/v1/atividades-aplicadas/${id}/janela`, corpo),
    segundaChamada: (sessao: TestSessao, id: string, corpo: unknown) => pedir(sessao, 'POST', `/v1/atividades-aplicadas/${id}/segunda-chamada`, corpo),
    minhas: (sessao: TestSessao, consulta = '') => pedir(sessao, 'GET', `/v1/minhas-atividades${consulta}`),
    prova: (sessao: TestSessao, id: string) => pedir(sessao, 'GET', `/v1/atividades-aplicadas/${id}/prova`),
    comecar: (sessao: TestSessao, id: string) => pedir(sessao, 'POST', `/v1/atividades-aplicadas/${id}/comecar`, {}),
    tempo: (sessao: TestSessao, id: string) => pedir(sessao, 'GET', `/v1/atividades-aplicadas/${id}/tempo`),
    responder: (sessao: TestSessao, id: string, questao: number | string, alternativa: number) => pedir(sessao, 'PUT', `/v1/atividades-aplicadas/${id}/respostas/${String(questao)}`, { alternativa }),
    escrever: (sessao: TestSessao, id: string, numero: number | string, texto: string, sequencia: number) => pedir(sessao, 'PUT', `/v1/atividades-aplicadas/${id}/discursivas/${String(numero)}`, { texto, sequencia }),
    enviar: (sessao: TestSessao, id: string) => pedir(sessao, 'POST', `/v1/atividades-aplicadas/${id}/enviar`, {}),
    saidaDaAba: (sessao: TestSessao, id: string, corpo: unknown) => pedir(sessao, 'POST', `/v1/atividades-aplicadas/${id}/saidas-da-aba`, corpo),
    diagnostico: (sessao: TestSessao, id: string) => pedir(sessao, 'GET', `/v1/atividades-aplicadas/${id}/meu-diagnostico`),
    correcao: (sessao: TestSessao, id: string) => pedir(sessao, 'GET', `/v1/atividades-aplicadas/${id}/correcao`),
    abrirDestaque: (sessao: TestSessao, id: string, alunoId: string) => pedir(sessao, 'POST', `/v1/atividades-aplicadas/${id}/correcao/destaques/${alunoId}/abrir`, {}),
    aprovarLote: (sessao: TestSessao, entregaId: string, corpo: unknown = {}) => pedir(sessao, 'POST', `/v1/entregas/${entregaId}/aprovar-lote`, corpo),
    rejeitar: (sessao: TestSessao, entregaId: string) => pedir(sessao, 'POST', `/v1/entregas/${entregaId}/decidir`, { decisao: 'rejeitar', justificativa: 'Justificativa sintética da rejeição' }),
    desempenho: (sessao: TestSessao, turmaId: string, consulta = '') => pedir(sessao, 'GET', `/v1/turmas/${turmaId}/desempenho${consulta}`),
  }
}
export type RotasDaAtividade = ReturnType<typeof rotasDaAtividade>

/**
 * A janela de uma avaliativa de teste: aberta desde uma hora atrás até daqui a um dia. A avaliativa nova exige janela (avaliacao-e-correcao, 10.0),
 * e o teste que não trata da janela só precisa de uma que não atrapalhe. O teste da janela manda a dele em `prova`.
 */
export function janelaAberta(): { abreEm: string; fechaEm: string } {
  const agora = Date.now()
  return { abreEm: new Date(agora - 60 * 60_000).toISOString(), fechaEm: new Date(agora + 24 * 60 * 60_000).toISOString() }
}

/**
 * Aplica a atividade pela rota e devolve o id da aplicação. `prova` leva o que a prova online acrescenta ao corpo (a janela, a duração, o embaralhamento e o
 * tempo adicional por aluno); sem ele, o corpo é o de antes da F6.
 */
export async function aplicarAtividade(rotas: RotasDaAtividade, sessao: TestSessao, artefatoId: string, turmaId: string, avaliativa = false, prova: Record<string, unknown> = {}): Promise<string> {
  const resposta = await rotas.aplicar(sessao, { artefatoId, turmaId, avaliativa, ...(avaliativa ? { janela: janelaAberta() } : {}), ...prova })
  if (resposta.status !== 201) throw new Error(`atividade não aplicada: ${String(resposta.status)} ${resposta.corpo.erro?.codigo ?? ''}`)
  return resposta.corpo['id'] as string
}

/** O aluno começa a prova e marca as alternativas dadas, na ordem das questões (`null` deixa em branco), pela rota. */
export async function responderProva(rotas: RotasDaAtividade, aluno: TestSessao, atividadeAplicadaId: string, marcadas: readonly (number | null)[], enviar = true): Promise<void> {
  const prova = await rotas.comecar(aluno, atividadeAplicadaId)
  if (prova.status !== 200) throw new Error(`prova não começada: ${String(prova.status)}`)
  for (const [indice, alternativa] of marcadas.entries()) {
    if (alternativa === null) continue
    const salva = await rotas.responder(aluno, atividadeAplicadaId, indice + 1, alternativa)
    if (salva.status !== 200) throw new Error(`resposta não salva: ${String(salva.status)} ${salva.corpo.erro?.codigo ?? ''}`)
  }
  if (enviar) {
    const enviada = await rotas.enviar(aluno, atividadeAplicadaId)
    if (enviada.status !== 200) throw new Error(`atividade não enviada: ${String(enviada.status)}`)
  }
}

/** Encerra pela rota e devolve o id da entrega do lote (nulo quando a correção não rodou). */
export async function encerrarAtividade(rotas: RotasDaAtividade, sessao: TestSessao, atividadeAplicadaId: string): Promise<string | null> {
  const resposta = await rotas.encerrar(sessao, atividadeAplicadaId)
  if (resposta.status !== 200) throw new Error(`atividade não encerrada: ${String(resposta.status)} ${resposta.corpo.erro?.codigo ?? ''}`)
  const atividade = resposta.corpo['atividade'] as { entrega: { id: string } | null }
  return atividade.entrega?.id ?? null
}

/** A professora lê a correção, abre todos os destaques e aprova o lote, pelas rotas. Devolve o corpo da aprovação. */
export async function aprovarOLote(rotas: RotasDaAtividade, sessao: TestSessao, atividadeAplicadaId: string): Promise<RespostaHttp> {
  const correcao = await rotas.correcao(sessao, atividadeAplicadaId)
  if (correcao.status !== 200) throw new Error(`correção não lida: ${String(correcao.status)}`)
  for (const destaque of correcao.corpo['destaques'] as { alunoId: string }[]) await rotas.abrirDestaque(sessao, atividadeAplicadaId, destaque.alunoId)
  const entrega = correcao.corpo['entrega'] as { id: string }
  const aprovado = await rotas.aprovarLote(sessao, entrega.id)
  if (aprovado.status !== 200) throw new Error(`lote não aprovado: ${String(aprovado.status)} ${aprovado.corpo.erro?.codigo ?? ''}`)
  return aprovado
}

/** O estado de um lote semeado por SQL, na ordem em que a tela o prefere (o pendente, o aprovado, o rejeitado); `substituida` nunca é o da tela. */
export type EstadoSemeado = 'pendente' | 'aprovada' | 'rejeitada' | 'substituida'

/**
 * O id de um lote semeado, **na ordem que o caso pede**: o `uuidv7` carrega o instante nos 48 primeiros bits, e `posicao` o põe `posicao` segundos depois de uma hora à frente de agora, para vir depois de qualquer lote que a rota
 * tenha criado no mesmo teste. A parte do fim é sorteada: duas chamadas na mesma posição não colidem. O teste que confia na ordem de criação passa sem a regra; este põe a ordem na mão do caso.
 */
/** O instante-base dos ids semeados, tomado uma vez: a ordem entre duas posições não depende de quanto tempo o `insert` de uma delas levou. */
const INSTANTE_BASE_DOS_LOTES = Date.now() + 3_600_000

export function idDeLoteNaPosicao(posicao: number): string {
  const instante = (INSTANTE_BASE_DOS_LOTES + posicao * 1_000).toString(16).padStart(12, '0')
  const sorteio = randomUUID().replaceAll('-', '')
  return `${instante.slice(0, 8)}-${instante.slice(8)}-7${sorteio.slice(0, 3)}-8${sorteio.slice(3, 6)}-${sorteio.slice(6, 18)}`
}

/**
 * Um lote de correção da aplicação, gravado por SQL no estado pedido (a rota só grava `substituida` ao aprovar o recorrigido, 5.0; aqui ele nasce por SQL, na ordem que o caso pede). O aprovado e o substituído levam o registro da validação (D56) na mesma transação, que o gatilho
 * adiado confere no commit; o rejeitado leva a justificativa. `substituiId` marca o recorrigido, e `posicao` decide a ordem do id (`idDeLoteNaPosicao`).
 */
export async function semearLote(
  bancada: SessaoFixtures,
  escola: EscolaComAssistente,
  aplicacaoId: string,
  estado: EstadoSemeado,
  opcoes: { readonly posicao: number; readonly substituiId?: string; readonly turmaId?: string; readonly decididaEm?: Date },
): Promise<string> {
  const id = idDeLoteNaPosicao(opcoes.posicao)
  const turmaId = opcoes.turmaId ?? escola.turma
  const pendente = estado === 'pendente'
  const cliente = await bancada.pool.connect()
  try {
    await cliente.query('begin')
    await cliente.query(
      `insert into entrega (id, escola_id, ano_letivo_id, turma_id, funcao, tipo, atividade_aplicada_id, estado, decidida_por, decidida_em, justificativa, substitui_id)
       values ($1, $2, $3, $4, 'correcao_de_objetiva', 'lote_de_correcao', $5, $6, $7, $8, $9, $10)`,
      [id, escola.escolaId, escola.anoLetivoId, turmaId, aplicacaoId, estado, pendente ? null : escola.professora.usuarioId, pendente ? null : (opcoes.decididaEm ?? new Date()), estado === 'rejeitada' ? 'Gabarito errado na questão 2.' : null, opcoes.substituiId ?? null],
    )
    if (estado === 'aprovada' || estado === 'substituida') {
      await cliente.query('insert into validacao_do_lote (escola_id, ano_letivo_id, entrega_id, atividade_aplicada_id, apresentado, aberto, confirmada_por) values ($1, $2, $3, $4, $5, $6, $7)', [
        escola.escolaId,
        escola.anoLetivoId,
        id,
        aplicacaoId,
        JSON.stringify({ resumo: { alunosDaTurma: 1, corrigidos: 1, questoes: 1, mediaDeAcertos: 1, distribuicao: [{ de: 1, ate: 1, alunos: 1 }], porHabilidade: [], porQuestao: [{ numero: 1, habilidade: null, gabarito: 0, acertos: 1, porAlternativa: [1, 0, 0, 0], emBranco: 0 }] }, destaques: [] }),
        '[]',
        escola.professora.usuarioId,
      ])
    }
    await cliente.query('commit')
  } catch (erro) {
    await cliente.query('rollback')
    throw erro
  } finally {
    cliente.release()
  }
  return id
}

/**
 * O gabarito corrigido de uma questão do artefato **original**, gravado por SQL (a rota é a 6.0): a alternativa nova vira o último registro da questão (o `id` é `uuidv7`) e a `anterior` é a que valia até então, o último registro dela ou o do conteúdo.
 * Devolve o id da linha. O autor é a professora da escola, que o gatilho `exigir_equipe_da_escola` aceita.
 */
export async function corrigirGabaritoNoBanco(bancada: SessaoFixtures, escola: EscolaComAssistente, artefatoId: string, questao: number, alternativa: number): Promise<string> {
  const { rows } = await bancada.pool.query<{ id: string }>(
    `insert into gabarito_corrigido (escola_id, ano_letivo_id, artefato_id, questao, alternativa, anterior, corrigido_por)
     select $1, $2, a.id, $4, $5,
            coalesce((select g.alternativa from gabarito_corrigido g where g.escola_id = a.escola_id and g.artefato_id = a.id and g.questao = $4 order by g.id desc limit 1),
                     (a.conteudo -> 'questoes' -> ($4::int - 1) ->> 'gabarito')::smallint),
            $6
       from artefato a where a.escola_id = $1 and a.id = $3
     returning id`,
    [escola.escolaId, escola.anoLetivoId, artefatoId, questao, alternativa, escola.professora.usuarioId],
  )
  const [corrigido] = rows
  if (corrigido === undefined) throw new Error('gabarito corrigido de teste não gravado')
  return corrigido.id
}
