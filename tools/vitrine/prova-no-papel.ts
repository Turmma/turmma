import assert from 'node:assert/strict'
import { Client } from 'pg'
import { criarAtividadeNoBanco } from '../../e2e/support/atividade-db.ts'
import { urlDoBancoDeTeste } from '../ci/compose.ts'

// A prova no papel da escola cheia da vitrine (assistente-e-papel-na-discursiva, 13.0): só de discursivas, aprovada, para o Validador fotografar o
// resultado do aluno (`/aluno/atividades/:id`) com os dois estados que a tela tem de saber mostrar: a discursiva com nível e devolutiva da professora e a que
// ficou em branco. É feita **pelas rotas da API**, na ordem em que a professora a faria na tela (aplicar no papel, marcar a presença de cada aluno,
// encerrar, lançar as discursivas pela folha e aprovar o lote; a prova só de discursivas não tem destaque a abrir): o banco tem gatilhos que só deixam a prova no papel encerrar e aprovar assim, e escrever as linhas à mão
// provaria o que a semente grava, e não o que a tela recebe. Tudo sintético (regra 20, item 17); o que a professora escreve ao aluno é texto de pessoa sobre o
// trabalho dele, nunca de modelo (D55), e nenhum texto de aluno existe: no papel a resposta fica na folha.

export const TITULO_DA_PROVA_NO_PAPEL = 'Prova de estequiometria no papel'

/** A devolutiva da professora à discursiva respondida: texto sintético sobre o trabalho, sem nota nem juízo sobre a pessoa. */
export const DEVOLUTIVA_DA_VITRINE = 'Você relacionou bem os dois reagentes. Na próxima, mostre o passo da conta que identifica o limitante.'

/** Os níveis da discursiva respondida, um por critério da rubrica de dois critérios e três níveis que a semente cria. */
export const NIVEIS_DA_DISCURSIVA_RESPONDIDA = [2, 1] as const

export interface ProvaNoPapel {
  readonly atividadeAplicadaId: string
  readonly titulo: string
}

/** O que a semente precisa saber da escola cheia: quem aplica, em que turma, e qual aluno é o da vitrine (o que entra e fotografa). */
export interface EscolaDaProva {
  readonly escolaId: string
  readonly professora: { readonly email: string; readonly senha: string }
  readonly turma: string
  readonly disciplina: string
  /** A matrícula do aluno da vitrine: é por ela que a semente o reconhece (o id sai da credencial dele), e não pelo nome, que dois alunos da turma podem repartir. */
  readonly matriculaDoAluno: string
}

async function consultarId(instrucao: string, parametros: unknown[]): Promise<string> {
  const banco = new Client({ connectionString: urlDoBancoDeTeste() })
  await banco.connect()
  try {
    const { rows } = await banco.query<{ id: string }>(instrucao, parametros)
    const id = rows[0]?.id
    assert(id !== undefined, `a prova no papel da vitrine não achou a linha: ${instrucao}`)
    return id
  } finally {
    await banco.end()
  }
}

/** A API como a professora a chama, com o token dela. A resposta de erro entra na mensagem: sem ela, o 409 de um gatilho não diz qual passo falhou. */
class ProfessoraDaVitrine {
  readonly #url: string
  readonly #token: string

  private constructor(url: string, token: string) {
    this.#url = url
    this.#token = token
  }

  static async entrar(url: string, professora: EscolaDaProva['professora']): Promise<ProfessoraDaVitrine> {
    const resposta = await fetch(`${url}/v1/sessao/email`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(professora),
      signal: AbortSignal.timeout(20_000),
    })
    const corpo = (await resposta.json()) as { etapa?: string; token?: string }
    if (corpo.etapa !== 'pronta' || corpo.token === undefined) throw new Error(`a professora da vitrine não entrou pela API: ${String(resposta.status)}`)
    return new ProfessoraDaVitrine(url, corpo.token)
  }

  async chamar<T>(metodo: 'GET' | 'POST' | 'PUT', caminho: string, corpo?: unknown): Promise<T> {
    const resposta = await fetch(`${this.#url}${caminho}`, {
      method: metodo,
      headers: { authorization: `Bearer ${this.#token}`, ...(corpo === undefined ? {} : { 'content-type': 'application/json' }) },
      ...(corpo === undefined ? {} : { body: JSON.stringify(corpo) }),
      signal: AbortSignal.timeout(30_000),
    })
    const texto = await resposta.text()
    assert(resposta.ok, `${metodo} ${caminho} respondeu ${String(resposta.status)}: ${texto}`)
    return resposta.status === 204 ? (undefined as T) : (JSON.parse(texto) as T)
  }
}

/**
 * Aplica no papel uma prova de duas discursivas à turma da professora, lança as duas do aluno da vitrine (a primeira com nível e devolutiva; a segunda em branco), deixa os outros alunos da turma
 * com as duas em branco (a aprovação exige a folha de todos lançada) e aprova o lote. Devolve o id da aplicação, que é o endereço do aluno: `/aluno/atividades/<id>`.
 * Pede a API de pé em `url` (a web a alcança por `/v1`, e a integração a sobe em processo).
 */
export async function semearProvaNoPapel(url: string, escola: EscolaDaProva): Promise<ProvaNoPapel> {
  const professoraId = await consultarId("select u.id from usuario u join conta c on c.id = u.conta_id where u.escola_id = $1 and c.email = $2 and u.papel = 'professor'", [escola.escolaId, escola.professora.email])
  const turmaId = await consultarId('select id from turma where escola_id = $1 and nome = $2', [escola.escolaId, escola.turma])
  const alunoDaVitrineId = await consultarId('select usuario_id as id from credencial_matricula where escola_id = $1 and matricula = $2', [escola.escolaId, escola.matriculaDoAluno])
  // Sem objetiva (`questoes` zero): o resultado do aluno é só de discursivas, o caso que a 13.0 corrige na tela ("0 de 0" nunca). Rubrica de dois critérios e três níveis, que cabe na tela.
  const { artefatoId } = await criarAtividadeNoBanco(escola.escolaId, professoraId, turmaId, escola.disciplina, TITULO_DA_PROVA_NO_PAPEL, 0, 2, { criterios: 2, niveis: 3 })

  const dela = await ProfessoraDaVitrine.entrar(url, escola.professora)
  const agora = Date.now()
  const janela = { abreEm: new Date(agora - 60 * 60_000).toISOString(), fechaEm: new Date(agora + 24 * 60 * 60_000).toISOString() }
  const { id: atividadeAplicadaId } = await dela.chamar<{ id: string }>('POST', '/v1/atividades-aplicadas', {
    artefatoId,
    turmaId,
    avaliativa: true,
    modo: 'papel_foto',
    // Sem objetiva não há caderno para trocar de versão: uma só.
    versoes: 1,
    janela,
    // Sem efeito numa prova sem questão objetiva: é o corpo que a tela manda ao aplicar no papel (o mesmo do e2e), e a semente não o muda.
    embaralhar: { questoes: true, alternativas: true },
  })
  const base = `/v1/atividades-aplicadas/${atividadeAplicadaId}`

  const { alunos } = await dela.chamar<{ alunos: { alunoId: string }[] }>('GET', `${base}/papel/folhas`)
  assert(alunos.map((aluno) => aluno.alunoId).includes(alunoDaVitrineId), 'o aluno da vitrine não tem folha na prova no papel')
  // Três chamadas por aluno da turma, em sequência, com a sessão da professora: umas cem requisições em poucos segundos, dentro dos limites por usuário e por escola (regra 80). Se um limite mais
  // apertado ou uma turma maior da vitrine fizer a montagem quebrar com 429, a causa é esta, e a resposta tratada é esperar e repetir o passo, e não afrouxar o limite.
  // A folha sem objetiva: lançar as respostas sem nenhuma marca é o que marca a presença do aluno, como "Lançar à mão" na tela.
  for (const { alunoId } of alunos) await dela.chamar('PUT', `${base}/papel/alunos/${alunoId}/respostas`, { marcas: [], substituir: false })

  // O encerramento monta o lote (e o lote é o que recebe as discursivas lançadas): por isso as discursivas vêm depois dele e antes da aprovação.
  const encerrada = await dela.chamar<{ execucaoId: string | null }>('POST', `${base}/encerrar`, {})
  // A correção de objetiva é uma conta feita no próprio encerramento, e a prova só de discursivas não tem execução. Se ela um dia for para a fila, a vitrine para aqui, em vez de aprovar um lote que ainda não existe.
  assert(encerrada.execucaoId === null, 'o encerramento da prova no papel da vitrine passou a enfileirar a correção: a semente precisa esperar a execução')
  for (const { alunoId } of alunos) {
    const respondeu = alunoId === alunoDaVitrineId
    await dela.chamar('PUT', `${base}/papel/alunos/${alunoId}/discursivas/1`, respondeu ? { niveis: [...NIVEIS_DA_DISCURSIVA_RESPONDIDA], devolutiva: DEVOLUTIVA_DA_VITRINE } : { niveis: null, devolutiva: null })
    await dela.chamar('PUT', `${base}/papel/alunos/${alunoId}/discursivas/2`, { niveis: null, devolutiva: null })
  }
  const correcao = await dela.chamar<{ entrega: { id: string }; destaques: { alunoId: string }[] }>('GET', `${base}/correcao`)
  // O destaque é da correção de objetiva (o aluno fora da curva): a prova só de discursivas não tem. Se passar a ter, a vitrine para aqui, em vez de aprovar o que a professora ainda não abriu.
  assert(correcao.destaques.length === 0, 'a prova no papel da vitrine passou a ter destaque: a semente precisa abri-lo antes de aprovar o lote')
  // A aprovação do lote é feita aqui por script, com a sessão da professora sintética: o registro de validação que ela grava é sintético e só existe no `educa-teste`. Em produção a aprovação em lote é
  // sempre de uma pessoa que abriu os fora da curva (D56, regra 70): este padrão não é modelo de aprovação sem humano fora da vitrine.
  await dela.chamar('POST', `/v1/entregas/${correcao.entrega.id}/aprovar-lote`, {})
  return { atividadeAplicadaId, titulo: TITULO_DA_PROVA_NO_PAPEL }
}
