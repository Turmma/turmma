import { randomBytes } from 'node:crypto'
import type { APIRequestContext } from '@playwright/test'
import { Client } from 'pg'
import type { ContestacaoDoProfessor } from '../../packages/shared/src/index.ts'
import { urlDoBancoDeTeste } from '../../tools/ci/compose.ts'

/**
 * O que o e2e do fluxo do aluno (A3 e A4) precisa pronto antes de ele entrar: o material lido e a atividade gerada,
 * gravados direto no banco com dado sintético, e **o que é da professora, feito pela API** (aplicar, encerrar, abrir os
 * destaques e aprovar o lote), com a sessão dela. As telas dela são de outro pacote; aqui interessa o que o aluno vê.
 */

/** As páginas do material sintético: o texto é o que a busca do Tutor acha a partir do enunciado de cada questão. */
const PAGINAS = [
  'Estequiometria é o estudo das quantidades de reagentes e produtos em uma reação química.',
  'A massa molar de uma substância é a soma das massas atômicas dos átomos da fórmula. Na água, dois hidrogênios e um oxigênio.',
  'Na equação balanceada, os coeficientes dão a proporção em mols entre reagentes e produtos, como na síntese da amônia.',
  'O reagente limitante é o que acaba primeiro em uma reação química e determina quanto produto se forma.',
]

export const HABILIDADES_DO_FLUXO = {
  massaMolar: { codigo: 'EM13CNT102', descricao: 'Calcular a massa molar de uma substância' },
  proporcao: { codigo: 'EM13CNT103', descricao: 'Aplicar a proporção em mols da equação balanceada' },
  limitante: { codigo: 'EM13CNT104', descricao: 'Identificar o reagente limitante de uma reação' },
} as const

/** A alternativa certa da questão 3, por extenso: o Tutor não pode repeti-la ao aluno. */
export const ALTERNATIVA_CERTA_DA_QUESTAO_3 = 'O reagente que acaba primeiro e determina quanto produto se forma'
/** O gabarito, pelo índice: questão 1 → B, 2 → C, 3 → A. */
export const GABARITO_DO_FLUXO = [1, 2, 0] as const

async function comBanco<T>(tarefa: (banco: Client) => Promise<T>): Promise<T> {
  const banco = new Client({ connectionString: urlDoBancoDeTeste() })
  await banco.connect()
  try {
    return await tarefa(banco)
  } finally {
    await banco.end()
  }
}

export interface AtividadeNoBanco {
  readonly artefatoId: string
  readonly materialId: string
}

/** O tamanho da rubrica das discursivas do seed: por omissão, um critério e dois níveis. */
export interface TamanhoDaRubrica {
  readonly criterios: number
  readonly niveis: number
}

/** A rubrica de um tamanho dado, com um critério de relação entre os reagentes em primeiro. */
function rubricaSintetica({ criterios, niveis }: TamanhoDaRubrica) {
  return {
    criterios: Array.from({ length: criterios }, (_, c) => ({
      nome: c === 0 ? 'Relação entre os reagentes' : `Critério sintético ${String(c + 1)}`,
      niveis: Array.from({ length: niveis }, (_, n) => ({ nome: String(n), descricao: n === 0 ? 'Não relaciona.' : n === 1 ? 'Relaciona.' : `Relaciona e justifica em ${String(n)} passos.` })),
    })),
  }
}

/** Uma discursiva escrita à mão. */
function discursivaSintetica(numero: number, rubrica: TamanhoDaRubrica) {
  return {
    formato: 'discursiva',
    enunciado: `Explique, com as suas palavras, o que é o reagente limitante (${String(numero)}).`,
    habilidade: null,
    limiteDeCaracteres: 600,
    rubrica: rubricaSintetica(rubrica),
  }
}

/** As objetivas até o total pedido (nenhuma, na atividade só de discursivas), e as discursivas, quando pedidas. */
function ajustarAsQuestoes<Q extends { readonly enunciado: string }>(lista: Q[], objetivas: number, discursivas: number, rubrica: TamanhoDaRubrica): { discursivas?: ReturnType<typeof discursivaSintetica>[] } {
  if (objetivas === 0) lista.length = 0
  else completarAsQuestoes(lista, objetivas)
  return discursivas === 0 ? {} : { discursivas: Array.from({ length: discursivas }, (_, n) => discursivaSintetica(n + 1, rubrica)) }
}

/** Repete a última questão, com outro enunciado, até a atividade ter `total` questões. */
function completarAsQuestoes<Q extends { readonly enunciado: string }>(lista: Q[], total: number): void {
  const ultima = lista.at(-1)
  if (ultima === undefined) throw new Error('o seed do e2e perdeu as questões')
  for (let numero = lista.length + 1; numero <= total; numero += 1) lista.push({ ...ultima, enunciado: `${ultima.enunciado} (${String(numero)})` })
}

/**
 * O material `pronto`, com uma página por trecho, e a atividade objetiva de três questões que cita as páginas dele. `questoes` acima de três repete a última com outro enunciado (a prova de 20 questões
 * da folha de lançar à mão a 360 px, prova-no-papel 13.0). `discursivas` soma questões discursivas escritas à mão, e com `questoes` zero a atividade é só delas (assistente-e-papel-na-discursiva, 11.0). `rubrica` é o tamanho da rubrica
 * delas (a 6 × 6, o teto, é a da medida da tela de lançar, 12.0).
 */
export function criarAtividadeNoBanco(escolaId: string, professoraId: string, turmaId: string, disciplina: string, titulo: string, questoes = 3, discursivas = 0, rubrica: TamanhoDaRubrica = { criterios: 1, niveis: 2 }): Promise<AtividadeNoBanco> {
  return comBanco(async (banco) => {
    const { rows: turmas } = await banco.query<{ anoLetivoId: string }>('select ano_letivo_id as "anoLetivoId" from turma where escola_id = $1 and id = $2', [escolaId, turmaId])
    const { rows: disciplinas } = await banco.query<{ id: string }>('select id from disciplina where escola_id = $1 and nome = $2', [escolaId, disciplina])
    const anoLetivoId = turmas[0]?.anoLetivoId
    const disciplinaId = disciplinas[0]?.id
    if (anoLetivoId === undefined || disciplinaId === undefined) throw new Error('o seed do e2e não achou a turma ou a disciplina')
    const { rows: materiais } = await banco.query<{ id: string }>(
      `insert into material (escola_id, disciplina_id, titulo, titularidade, licenca, declaracao, sha256, tamanho_bytes, paginas, estado)
       values ($1, $2, 'Química 2, capítulo 7: Estequiometria', 'escola', 'autoria_da_escola', true, $3, 48000, $4, 'pronto') returning id`,
      [escolaId, disciplinaId, randomBytes(32).toString('hex'), PAGINAS.length],
    )
    const materialId = materiais[0]?.id
    if (materialId === undefined) throw new Error('o seed do e2e não criou o material')
    // Como o envio de verdade faz: o material é declarado para as séries da escola. Sem série, o Tutor e as ferramentas não o leem (ingestao-do-material, 9.0).
    await banco.query('insert into material_serie (escola_id, material_id, serie_id) select escola_id, $2, id from serie where escola_id = $1', [escolaId, materialId])
    for (const [indice, texto] of PAGINAS.entries()) {
      await banco.query('insert into trecho (escola_id, disciplina_id, material_id, pagina, texto) values ($1, $2, $3, $4, $5)', [escolaId, disciplinaId, materialId, indice + 1, texto])
    }
    const citacao = (pagina: number) => ({ materialId, pagina, trecho: `Página ${String(pagina)} do material` })
    const conteudo = {
      tipo: 'atividade_objetiva',
      titulo,
      questoes: [
        { enunciado: 'Qual é a massa molar da água, H2O?', alternativas: ['16 g/mol', '18 g/mol', '20 g/mol', '34 g/mol'], gabarito: GABARITO_DO_FLUXO[0], habilidade: HABILIDADES_DO_FLUXO.massaMolar, citacao: citacao(2), explicacao: 'Dois hidrogênios e um oxigênio somam 18.' },
        { enunciado: 'Na reação N2 + 3 H2 -> 2 NH3, quantos mols de amônia se formam a partir de 6 mol de H2?', alternativas: ['2 mol', '3 mol', '4 mol', '6 mol'], gabarito: GABARITO_DO_FLUXO[1], habilidade: HABILIDADES_DO_FLUXO.proporcao, citacao: citacao(3), explicacao: 'A proporção é de 3 para 2.' },
        {
          enunciado: 'Em uma reação química, o que é o reagente limitante?',
          alternativas: [ALTERNATIVA_CERTA_DA_QUESTAO_3, 'O reagente que sobra quando a reação termina', 'O produto obtido em maior quantidade', 'O reagente de maior massa molar'],
          gabarito: GABARITO_DO_FLUXO[2],
          habilidade: HABILIDADES_DO_FLUXO.limitante,
          citacao: citacao(4),
          explicacao: 'É a definição da página 4.',
        },
      ],
    }
    const comDiscursivas = { ...conteudo, ...ajustarAsQuestoes(conteudo.questoes, questoes, discursivas, rubrica) }
    const { rows: artefatos } = await banco.query<{ id: string }>(
      `insert into artefato (escola_id, ano_letivo_id, turma_id, disciplina_id, tipo, titulo, conteudo, criado_por) values ($1, $2, $3, $4, 'atividade_objetiva', $5, $6, $7) returning id`,
      [escolaId, anoLetivoId, turmaId, disciplinaId, titulo, JSON.stringify(comDiscursivas), professoraId],
    )
    const artefatoId = artefatos[0]?.id
    if (artefatoId === undefined) throw new Error('o seed do e2e não criou a atividade')
    return { artefatoId, materialId }
  })
}

/** As respostas que o servidor guardou do aluno numa atividade, pela questão: é o que prova que cada escolha chegou. */
export function respostasNoBanco(escolaId: string, atividadeAplicadaId: string, alunoId: string): Promise<Array<{ questao: number; alternativa: number }>> {
  return comBanco(async (banco) => {
    const { rows } = await banco.query<{ questao: number; alternativa: number }>(
      'select questao, alternativa from resposta_atividade where escola_id = $1 and atividade_aplicada_id = $2 and aluno_id = $3 order by questao',
      [escolaId, atividadeAplicadaId, alunoId],
    )
    return rows
  })
}

/**
 * Encerra a atividade direto no banco, sem lote nem correção: o fim da prova no papel é da tarefa 17.0 ("Encerrar e corrigir"), e o que interessa aqui é só o estado `encerrada`, que a API do papel recusa (RF12).
 */
export function encerrarNoBanco(escolaId: string, atividadeAplicadaId: string): Promise<void> {
  return comBanco(async (banco) => {
    // O gatilho da 3.0 só deixa a prova no papel encerrar com a marca que o código do encerramento (17.0) põe; o fixture a põe como ele.
    // A marca vale só para esta transação (`true`): nada sobra ligado para o teste seguinte, mesmo que o helper passe a usar um pool.
    await banco.query('begin')
    await banco.query("select set_config('educa.encerra_papel', 'sim', true)")
    await banco.query("update atividade_aplicada set estado = 'encerrada', encerrada_em = now() where escola_id = $1 and id = $2", [escolaId, atividadeAplicadaId])
    await banco.query('commit')
  })
}

/** A professora pela API, com a sessão dela: o que a tela dela faria, sem passar pela tela. */
export class ProfessoraApiClient {
  private readonly pedidos: APIRequestContext
  private readonly token: string

  private constructor(pedidos: APIRequestContext, token: string) {
    this.pedidos = pedidos
    this.token = token
  }

  static async entrar(pedidos: APIRequestContext, professora: { readonly email: string; readonly senha: string }): Promise<ProfessoraApiClient> {
    const resposta = await pedidos.post('/v1/sessao/email', { data: { email: professora.email, senha: professora.senha } })
    const corpo = (await resposta.json()) as { etapa?: string; token?: string }
    if (!resposta.ok() || corpo.etapa !== 'pronta' || corpo.token === undefined) throw new Error(`a professora não entrou pela API: ${String(resposta.status())}`)
    return new ProfessoraApiClient(pedidos, corpo.token)
  }

  private async chamar<T>(metodo: 'GET' | 'POST' | 'PUT', caminho: string, corpo?: unknown): Promise<T> {
    const opcoes = { headers: { Authorization: `Bearer ${this.token}` }, ...(corpo === undefined ? {} : { data: corpo }) }
    const resposta = await (metodo === 'GET' ? this.pedidos.get(caminho, opcoes) : metodo === 'PUT' ? this.pedidos.put(caminho, opcoes) : this.pedidos.post(caminho, opcoes))
    if (!resposta.ok()) throw new Error(`${metodo} ${caminho} respondeu ${String(resposta.status())}: ${await resposta.text()}`)
    return resposta.status() === 204 ? (undefined as T) : ((await resposta.json()) as T)
  }

  /**
   * Lê a folha do aluno pelo código (prova-no-papel, 13.0): o que o leitor da 15.0 faria, para o caso que precisa de um aluno **lido** antes de a tela abrir. O código vem da lista das folhas (`GET …/papel/folhas`), que é
   * a mesma que o painel mostra; as marcas são as da posição do caderno.
   */
  async lerFolhaDe(atividadeAplicadaId: string, nome: string, marcas: readonly { readonly posicao: number; readonly marca: string; readonly conferida?: boolean }[]): Promise<void> {
    const { alunos } = await this.chamar<{ alunos: { nome: string; codigo?: string }[] }>('GET', `/v1/atividades-aplicadas/${atividadeAplicadaId}/papel/folhas`)
    const codigo = alunos.find((aluno) => aluno.nome === nome)?.codigo
    if (codigo === undefined) throw new Error(`o aluno ${nome} não tem folha`)
    // `conferida: true` é a questão que a professora resolveu na tela (a anulada só existe assim); sem ela, a folha foi lida sem dúvida.
    await this.chamar('PUT', `/v1/atividades-aplicadas/${atividadeAplicadaId}/papel/leituras/${codigo}`, { marcas: marcas.map(({ posicao, marca, conferida = false }) => ({ posicao, marca, conferida })), substituir: false })
  }

  /**
   * Lança à mão as respostas do aluno, como "Lançar à mão" do painel (prova-no-papel, 17.0): o que o lote mostra como "lançada à mão". O aluno é achado pelo nome na lista das folhas, e as marcas são as da posição do caderno.
   */
  async lancarAMaoDe(atividadeAplicadaId: string, nome: string, marcas: readonly { readonly posicao: number; readonly marca: string }[]): Promise<void> {
    const alunoId = await this.#alunoDasFolhas(atividadeAplicadaId, nome)
    await this.chamar('PUT', `/v1/atividades-aplicadas/${atividadeAplicadaId}/papel/alunos/${alunoId}/respostas`, { marcas: [...marcas], substituir: false })
  }

  /**
   * Aplica a atividade à turma e devolve o id da aplicação. A avaliativa nova exige janela (avaliacao-e-correcao, 10.0): a deste apoio está aberta desde
   * uma hora atrás até daqui a um dia, sem duração (a menos que o caso peça `duracaoMin`, com ou sem `tempoAdicional`: o "termina às" do acompanhamento precisa dela), e o e2e que trata da janela usa a tela.
   */
  async aplicar(artefatoId: string, turmaId: string, avaliativa: boolean, prova: { readonly duracaoMin?: number; readonly tempoAdicional?: readonly { readonly alunoId: string; readonly percentual: number }[]; readonly embaralhar?: { readonly questoes: boolean; readonly alternativas: boolean } } = {}): Promise<string> {
    const agora = Date.now()
    const janela = { abreEm: new Date(agora - 60 * 60_000).toISOString(), fechaEm: new Date(agora + 24 * 60 * 60_000).toISOString() }
    return (await this.chamar<{ id: string }>('POST', '/v1/atividades-aplicadas', { artefatoId, turmaId, avaliativa, ...(avaliativa ? { janela, ...prova } : {}) })).id
  }

  /**
   * Aplica a atividade **no papel** (prova-no-papel, 2.0): o dia (a janela de hoje, aberta desde uma hora atrás), as `versoes` do caderno e o embaralhar das questões e das alternativas, sem duração nem tempo adicional.
   * Cada aluno ativo da turma ganha uma folha na hora, e é a lista delas que o painel no papel mostra.
   */
  async aplicarNoPapel(artefatoId: string, turmaId: string, versoes = 2, embaralhar = true): Promise<string> {
    const agora = Date.now()
    const janela = { abreEm: new Date(agora - 60 * 60_000).toISOString(), fechaEm: new Date(agora + 24 * 60 * 60_000).toISOString() }
    return (await this.chamar<{ id: string }>('POST', '/v1/atividades-aplicadas', { artefatoId, turmaId, avaliativa: true, modo: 'papel_foto', versoes, janela, embaralhar: { questoes: embaralhar, alternativas: embaralhar } })).id
  }

  /** O id do aluno pelo nome, na lista das folhas da prova no papel. */
  async #alunoDasFolhas(atividadeAplicadaId: string, nome: string): Promise<string> {
    const { alunos } = await this.folhasDoPapel(atividadeAplicadaId)
    const alunoId = alunos.find((aluno) => aluno.nome === nome)?.alunoId
    if (alunoId === undefined) throw new Error(`o aluno ${nome} não está na lista das folhas`)
    return alunoId
  }

  /** As folhas da prova no papel, como a API as lista: o nome, a situação e o código de cada aluno (é com ele que o e2e fotografa a folha). */
  async folhasDoPapel(atividadeAplicadaId: string): Promise<{ readonly questoes: number; readonly alunos: readonly { readonly alunoId: string; readonly nome: string; readonly codigo?: string; readonly situacao: string }[] }> {
    return await this.chamar('GET', `/v1/atividades-aplicadas/${atividadeAplicadaId}/papel/folhas`)
  }

  /** Reimprime a folha do aluno: o código novo vale, e o antigo deixa de valer. */
  async reimprimirFolha(atividadeAplicadaId: string, alunoId: string): Promise<{ readonly codigo: string }> {
    return await this.chamar('POST', `/v1/atividades-aplicadas/${atividadeAplicadaId}/papel/folhas/${alunoId}/reimpressao`, {})
  }

  /** Encerra a atividade e não espera correção nenhuma: a prova que ninguém fez não tem lote (a segunda chamada parte daí). */
  async encerrarSemLote(atividadeAplicadaId: string): Promise<void> {
    await this.chamar('POST', `/v1/atividades-aplicadas/${atividadeAplicadaId}/encerrar`, {})
  }

  /** Encerra a atividade e espera a correção montar o lote, que fica pendente, esperando a professora. */
  async encerrar(atividadeAplicadaId: string): Promise<void> {
    const encerrada = await this.chamar<{ execucaoId: string | null; atividade: { entrega: { id: string } | null } }>('POST', `/v1/atividades-aplicadas/${atividadeAplicadaId}/encerrar`, {})
    // A correção de objetiva é uma conta, feita no próprio encerramento: o lote já vem na resposta. Se um dia ela for para
    // a fila, a execução vem aqui, e o teste a espera.
    for (let tentativa = 0; encerrada.execucaoId !== null; tentativa += 1) {
      const { estado } = await this.chamar<{ estado: string }>('GET', `/v1/execucoes/${encerrada.execucaoId}`)
      if (estado === 'concluida') break
      if (estado === 'falhou' || tentativa > 60) throw new Error(`a correção não concluiu: ${estado}`)
      await new Promise((resolver) => setTimeout(resolver, 500))
    }
    if (encerrada.execucaoId === null && encerrada.atividade.entrega === null) throw new Error('a correção não rodou: a função está suspensa?')
  }

  /** As contestações da aplicação, como a API as entrega à professora. */
  async contestacoes(atividadeAplicadaId: string): Promise<ContestacaoDoProfessor[]> {
    return (await this.chamar<{ contestacoes: ContestacaoDoProfessor[] }>('GET', `/v1/atividades-aplicadas/${atividadeAplicadaId}/contestacoes`)).contestacoes
  }

  /** Recusa uma contestação aberta da aplicação, como o diálogo dela faria. */
  async recusarContestacao(atividadeAplicadaId: string, justificativa: string): Promise<void> {
    const aberta = (await this.contestacoes(atividadeAplicadaId)).find((contestacao) => contestacao.estado === 'aberta')
    if (aberta === undefined) throw new Error('a aplicação não tem contestação aberta para recusar')
    await this.chamar('POST', `/v1/contestacoes/${aberta.id}/recusar`, { justificativa })
  }

  /** Lança pela folha a discursiva `numero` do aluno, como "Lançar as discursivas" (assistente-e-papel-na-discursiva): o nível de cada critério, ou nulo na em branco. */
  async lancarDiscursivaDe(atividadeAplicadaId: string, nome: string, numero: number, niveis: readonly number[] | null, devolutiva: string | null = null): Promise<void> {
    const alunoId = await this.#alunoDasFolhas(atividadeAplicadaId, nome)
    await this.chamar('PUT', `/v1/atividades-aplicadas/${atividadeAplicadaId}/papel/alunos/${alunoId}/discursivas/${String(numero)}`, { niveis, devolutiva })
  }

  /** Encerra, abre os destaques e aprova o lote: é daí que o aluno alcança o diagnóstico. */
  async encerrarEAprovar(atividadeAplicadaId: string): Promise<void> {
    await this.encerrar(atividadeAplicadaId)
    await this.aprovar(atividadeAplicadaId)
  }

  /** Abre os destaques e aprova o lote que já espera a professora. */
  async aprovar(atividadeAplicadaId: string): Promise<void> {
    const correcao = await this.chamar<{ entrega: { id: string }; destaques: { alunoId: string }[] }>('GET', `/v1/atividades-aplicadas/${atividadeAplicadaId}/correcao`)
    for (const destaque of correcao.destaques) await this.chamar('POST', `/v1/atividades-aplicadas/${atividadeAplicadaId}/correcao/destaques/${destaque.alunoId}/abrir`, {})
    await this.chamar('POST', `/v1/entregas/${correcao.entrega.id}/aprovar-lote`, {})
  }
}
