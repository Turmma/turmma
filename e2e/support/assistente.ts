import { randomUUID } from 'node:crypto'
import type { Page, Route } from '@playwright/test'
import type {
  AtividadeAplicada,
  Entrega,
  MensagemDaConversa,
  ArtefatoResponse,
  ContestacaoDoProfessor,
  CorrecaoDoLoteResponse,
  DesempenhoDaTurmaResponse,
  ExecucaoResponse,
  GabaritoLidoResponse,
  RecorrecaoDaTela,
  RespostasDiscursivasResponse,
  ResumoDaConversa,
  SinaisResponse,
  UsoDoTutorResponse,
  ResultadoDaExecucao,
} from '../../packages/shared/src/index.ts'
import { camposInvalidosDaProva } from '../../packages/shared/src/atividade/atividade-aplicada.ts'
import { recusarContestacaoRequestSchema } from '../../packages/shared/src/atividade/contestacao.ts'
import { corrigirGabaritoRequestSchema } from '../../packages/shared/src/atividade/gabarito.ts'
import type { ChaveDeFuncao } from '../../packages/shared/src/time/funcoes.ts'
import { buildTime } from '../../packages/shared/src/time/time.ts'

/**
 * A API das telas do Assistente (A2), **simulada na página** (`page.route`): time, conversa, ferramentas, artefatos,
 * entregas e execuções. As rotas de verdade são do pacote P, que nasce em paralelo; o contrato já existe
 * (`docs/mvp-contratos.md`), e é contra ele que estas respostas são escritas. O que é da A1 (a sessão, o `/v1/eu`, os
 * vínculos) continua vindo da API de verdade.
 *
 * O e2e do fluxo inteiro, contra a API real, é outro arquivo, da rodada em que o pacote P for integrado.
 */

export interface PedidoRegistrado {
  readonly metodo: string
  readonly caminho: string
  readonly corpo: unknown
}

interface Resposta {
  readonly status: number
  readonly corpo?: unknown
  /** O PDF do artefato: binário, com `Content-Disposition: attachment`. */
  readonly pdf?: string
}

type Rota =
  | 'time'
  | 'conversas'
  | 'conversa'
  | 'renomearConversa'
  | 'apagarConversa'
  | 'mensagens'
  | 'execucao'
  | 'gerar'
  | 'artefatos'
  | 'artefato'
  | 'renomear'
  | 'trocarHabilidade'
  | 'criarAMao'
  | 'escreverDiscursivas'
  | 'habilidadesBncc'
  | 'pdf'
  | 'adaptar'
  | 'entregas'
  | 'decidir'
  | 'materiais'
  | 'aplicadas'
  | 'aplicar'
  | 'mudarJanela'
  | 'encerrar'
  | 'correcao'
  | 'abrirDestaque'
  | 'aprovarLote'
  | 'lerGabarito'
  | 'corrigirGabarito'
  | 'contestacoes'
  | 'respostasDiscursivas'
  | 'corrigirDiscursiva'
  | 'recusar'
  | 'desempenho'
  | 'sinais'
  | 'uso'

const ROTAS: readonly { readonly rota: Rota; readonly metodo: string; readonly caminho: RegExp }[] = [
  { rota: 'time', metodo: 'GET', caminho: /^\/v1\/time$/ },
  { rota: 'conversas', metodo: 'GET', caminho: /^\/v1\/assistente\/conversas$/ },
  { rota: 'conversa', metodo: 'GET', caminho: /^\/v1\/assistente\/conversas\/([^/]+)\/mensagens$/ },
  { rota: 'renomearConversa', metodo: 'PATCH', caminho: /^\/v1\/assistente\/conversas\/([^/]+)$/ },
  { rota: 'apagarConversa', metodo: 'DELETE', caminho: /^\/v1\/assistente\/conversas\/([^/]+)$/ },
  { rota: 'mensagens', metodo: 'POST', caminho: /^\/v1\/assistente\/mensagens$/ },
  { rota: 'execucao', metodo: 'GET', caminho: /^\/v1\/execucoes\/([^/]+)$/ },
  { rota: 'gerar', metodo: 'POST', caminho: /^\/v1\/ferramentas\/([^/]+)\/gerar$/ },
  { rota: 'artefatos', metodo: 'GET', caminho: /^\/v1\/artefatos$/ },
  { rota: 'pdf', metodo: 'GET', caminho: /^\/v1\/artefatos\/([^/]+)\/pdf$/ },
  { rota: 'adaptar', metodo: 'POST', caminho: /^\/v1\/artefatos\/([^/]+)\/adaptar$/ },
  { rota: 'trocarHabilidade', metodo: 'PATCH', caminho: /^\/v1\/artefatos\/([^/]+)\/questoes\/(\d+)\/habilidade$/ },
  { rota: 'criarAMao', metodo: 'POST', caminho: /^\/v1\/artefatos\/a-mao$/ },
  { rota: 'escreverDiscursivas', metodo: 'PUT', caminho: /^\/v1\/artefatos\/([^/]+)\/discursivas$/ },
  { rota: 'habilidadesBncc', metodo: 'GET', caminho: /^\/v1\/habilidades-bncc$/ },
  { rota: 'artefato', metodo: 'GET', caminho: /^\/v1\/artefatos\/([^/]+)$/ },
  { rota: 'renomear', metodo: 'PATCH', caminho: /^\/v1\/artefatos\/([^/]+)$/ },
  { rota: 'entregas', metodo: 'GET', caminho: /^\/v1\/entregas$/ },
  { rota: 'decidir', metodo: 'POST', caminho: /^\/v1\/entregas\/([^/]+)\/decidir$/ },
  { rota: 'materiais', metodo: 'GET', caminho: /^\/v1\/materiais$/ },
  // A3 e A4: a atividade aplicada, a correção, o desempenho, os sinais e o uso do Tutor.
  { rota: 'aplicadas', metodo: 'GET', caminho: /^\/v1\/atividades-aplicadas$/ },
  { rota: 'aplicar', metodo: 'POST', caminho: /^\/v1\/atividades-aplicadas$/ },
  { rota: 'mudarJanela', metodo: 'PATCH', caminho: /^\/v1\/atividades-aplicadas\/([^/]+)\/janela$/ },
  { rota: 'encerrar', metodo: 'POST', caminho: /^\/v1\/atividades-aplicadas\/([^/]+)\/encerrar$/ },
  { rota: 'correcao', metodo: 'GET', caminho: /^\/v1\/atividades-aplicadas\/([^/]+)\/correcao$/ },
  { rota: 'abrirDestaque', metodo: 'POST', caminho: /^\/v1\/atividades-aplicadas\/([^/]+)\/correcao\/destaques\/([^/]+)\/abrir$/ },
  { rota: 'aprovarLote', metodo: 'POST', caminho: /^\/v1\/entregas\/([^/]+)\/aprovar-lote$/ },
  { rota: 'lerGabarito', metodo: 'GET', caminho: /^\/v1\/atividades-aplicadas\/([^/]+)\/gabarito$/ },
  { rota: 'corrigirGabarito', metodo: 'POST', caminho: /^\/v1\/atividades-aplicadas\/([^/]+)\/gabarito$/ },
  { rota: 'respostasDiscursivas', metodo: 'GET', caminho: /^\/v1\/atividades-aplicadas\/([^/]+)\/discursivas\/(\d+)\/respostas$/ },
  { rota: 'corrigirDiscursiva', metodo: 'PUT', caminho: /^\/v1\/atividades-aplicadas\/([^/]+)\/discursivas\/(\d+)\/respostas\/([0-9a-f]{32})$/ },
  { rota: 'contestacoes', metodo: 'GET', caminho: /^\/v1\/atividades-aplicadas\/([^/]+)\/contestacoes$/ },
  { rota: 'recusar', metodo: 'POST', caminho: /^\/v1\/contestacoes\/([^/]+)\/recusar$/ },
  { rota: 'desempenho', metodo: 'GET', caminho: /^\/v1\/turmas\/([^/]+)\/desempenho$/ },
  { rota: 'sinais', metodo: 'GET', caminho: /^\/v1\/sinais$/ },
  { rota: 'uso', metodo: 'GET', caminho: /^\/v1\/tutor\/uso$/ },
]

/** A contestação guardada no mock leva a aplicação de que é: a lista filtra por ela, como a API, e a resposta sai sem o campo (o contrato é estrito). */
export type ContestacaoSimulada = ContestacaoDoProfessor & { readonly atividadeAplicadaId: string }

const comoAApiResponde = ({ atividadeAplicadaId: _daAplicacao, ...contestacao }: ContestacaoSimulada): ContestacaoDoProfessor => contestacao

export function apiError(status: number, codigo: string): Resposta {
  return { status, corpo: { erro: { codigo, mensagem: 'x', requisicaoId: randomUUID() } } }
}

/** Uma porta que segura a resposta até o teste abrir: é como o teste vê o estado "carregando" e o clique duplo. */
export function gate(): { readonly aberta: Promise<void>; readonly abrir: () => void } {
  let abrir: () => void = () => undefined
  const aberta = new Promise<void>((resolver) => {
    abrir = resolver
  })
  return { aberta, abrir }
}

export const MATERIAL = randomUUID()
export const TITULO_DO_MATERIAL = 'Química 2, cap. 7 — Estequiometria'
/** A professora que decide, nas respostas simuladas: nome inventado, de ninguém. */
export const QUEM_DECIDE = { id: randomUUID(), nome: 'Camila Souza sintética' }
const ANO_LETIVO_SIMULADO = randomUUID()

export class AssistenteApiMock {
  conversa: MensagemDaConversa[] = []
  /** A lista das conversas (`GET /v1/assistente/conversas`), numa página só. Vazia, a não ser que o teste a preencha. */
  conversas: ResumoDaConversa[] = []
  /** A conversa que a leitura de qualquer id devolve: `conversa` são as mensagens dela. */
  readonly conversaId: string = randomUUID()
  /** O título que a API dá à conversa: inventado, de ninguém. */
  tituloDaConversa = 'Atividade sobre reagente limitante'
  /** A conversa lida é de ano encerrado: a API a marca como só de leitura. */
  somenteLeitura = false
  /** As conversas apagadas pela tela: a leitura delas responde como inexistente. */
  readonly apagadas = new Set<string>()
  /** As mensagens das conversas que não são a de `conversa`, pelo id. */
  readonly outrasConversas = new Map<string, MensagemDaConversa[]>()
  /** As mensagens anteriores às de `conversa`: a API as entrega em outra página, por `?antes=`. */
  conversaAnterior: MensagemDaConversa[] = []
  /** Com ele, as listas de artefatos e de entregas saem paginadas, deste tamanho, com `proxima`. */
  porPagina: number | undefined
  /** As atividades aplicadas às turmas da professora. */
  aplicadas: AtividadeAplicada[] = []
  /** O lote de correção de cada atividade aplicada, pelo id dela. Sem lote, a rota responde como inexistente. */
  readonly correcoes = new Map<string, CorrecaoDoLoteResponse>()
  /**
   * A leitura de cada questão discursiva da aplicação encerrada, por `<aplicação>:<número>` (discursiva-e-redacao, 13.0). O `aluno` de cada resposta fica guardado aqui e só sai com a correção que não é cega ou com o lote corrigido, como a API
   * (`revelada`: nenhuma resposta escrita da aplicação sem correção).
   */
  readonly discursivas = new Map<string, RespostasDiscursivasResponse>()
  /** O lote que nasce quando a atividade encerra. Sem ele, a atividade encerra sem corrigir (função suspensa, ou ninguém respondeu). */
  loteAoEncerrar: ((aplicada: AtividadeAplicada) => CorrecaoDoLoteResponse) | undefined
  desempenho: DesempenhoDaTurmaResponse | undefined
  /** O nome da turma na leitura do gabarito. */
  nomeDaTurmaNoGabarito = 'Turma sintética'
  /** As contestações abertas que a leitura do gabarito conta, por questão e alternativa marcada. */
  contestacoesDoGabarito: { questao: number; alternativa: number; quantidade: number }[] = []
  /** As contestações da aplicação, como o professor da turma as lê. */
  contestacoes: ContestacaoSimulada[] = []
  /** Quem muda de acerto quando o gabarito é corrigido sobre um lote aprovado. */
  mudamAoCorrigir: NonNullable<RecorrecaoDaTela['alunosQueMudaram']> = []
  sinais: SinaisResponse = { itens: [], grupos: [] }
  uso: UsoDoTutorResponse | undefined
  entregas: Entrega[] = []
  artefatos: ArtefatoResponse[] = []
  /** As habilidades que a troca da questão oferece (`GET /v1/habilidades-bncc?artefatoId=`, classificacao-bncc, 11.0), na ordem do código. */
  candidatas: { codigo: string; descricao: string }[] = [
    { codigo: 'EM13CNT101', descricao: 'Analisar e representar as transformações e conservações em sistemas.' },
    { codigo: 'EM13CNT102', descricao: 'Realizar previsões em situações cotidianas que envolvam transformações.' },
    { codigo: 'EM13CNT103', descricao: 'Utilizar o conhecimento sobre as radiações e suas origens.' },
    { codigo: 'EM13CNT104', descricao: 'Avaliar potenciais prejuízos de substâncias e radiações.' },
  ]
  /** A disciplina não tem componente da BNCC: a lista vem vazia, e a troca só aceita "nenhuma". */
  semComponente = false
  suspensas = new Set<ChaveDeFuncao>()
  /** As atividades escritas à mão, pela `chaveEnvio`: a mesma chave devolve a mesma atividade, como a API. */
  private readonly criadasAMao = new Map<string, ArtefatoResponse>()
  readonly execucoes = new Map<string, ExecucaoResponse>()
  /** Todo `POST` e `PATCH` que a tela mandou, na ordem. */
  readonly pedidos: PedidoRegistrado[] = []
  /** Quantas vezes a tela consultou cada execução. */
  readonly consultasDeExecucao: string[] = []
  private readonly trocadas = new Map<Rota, (pedido: { corpo: unknown; url: URL; ids: readonly string[] }) => Resposta | Promise<Resposta>>()

  /** Troca a resposta de uma rota: o erro, a resposta segurada. Sem função, volta a de sempre. */
  trocar(rota: Rota, resposta?: (pedido: { corpo: unknown; url: URL; ids: readonly string[] }) => Resposta | Promise<Resposta>): void {
    if (resposta === undefined) this.trocadas.delete(rota)
    else this.trocadas.set(rota, resposta)
  }

  /** Os pedidos de uma rota, pelo caminho. */
  pedidosEm(caminho: RegExp): PedidoRegistrado[] {
    return this.pedidos.filter((pedido) => caminho.test(pedido.caminho))
  }

  resumoDaConversa(id: string): ResumoDaConversa {
    return { id, titulo: this.tituloDaConversa, atualizadaEm: new Date().toISOString(), anoLetivo: { id: ANO_LETIVO_SIMULADO, ano: 2026 }, somenteLeitura: this.somenteLeitura }
  }

  /** A última execução que a tela pediu. */
  ultimaExecucao(): string {
    const id = [...this.execucoes.keys()].at(-1)
    if (id === undefined) throw new Error('a tela ainda não pediu nenhuma execução')
    return id
  }

  concluir(execucaoId: string, resultado: ResultadoDaExecucao): void {
    const atual = this.execucoes.get(execucaoId)
    if (atual === undefined) throw new Error('execução desconhecida')
    this.execucoes.set(execucaoId, { ...atual, estado: 'concluida', resultado, erro: null })
  }

  falhar(execucaoId: string, erro: NonNullable<ExecucaoResponse['erro']>): void {
    const atual = this.execucoes.get(execucaoId)
    if (atual === undefined) throw new Error('execução desconhecida')
    this.execucoes.set(execucaoId, { ...atual, estado: 'falhou', resultado: null, erro })
  }

  private gabaritoDe(atividadeId: string, lote: CorrecaoDoLoteResponse): GabaritoLidoResponse {
    return {
      atividadeAplicadaId: atividadeId,
      questoes: lote.resumo.porQuestao.map((questao) => ({
        numero: questao.numero,
        gabaritoDoArtefato: questao.gabarito,
        gabaritoEfetivo: questao.gabarito,
        correcoes: [],
        abertas: this.contestacoesDoGabarito.filter((item) => item.questao === questao.numero).map(({ alternativa, quantidade }) => ({ alternativa, quantidade })),
      })),
      aplicacoes: [{ atividadeAplicadaId: atividadeId, turmaId: this.aplicadas.find((item) => item.id === atividadeId)?.turmaId ?? randomUUID(), turmaNome: this.nomeDaTurmaNoGabarito, estadoDoLote: lote.entrega.estado }],
      abertasDeOutrasTurmas: [],
    }
  }

  /** Uma página da lista, como a API a entrega: `proxima` é o id do último item, e `?pagina=` continua depois dele. */
  private pagina<Item extends { readonly id: string }>(itens: readonly Item[], url: URL): { itens: Item[]; proxima?: string } {
    if (this.porPagina === undefined) return { itens: [...itens] }
    const depoisDe = url.searchParams.get('pagina')
    const inicio = depoisDe === null ? 0 : itens.findIndex((item) => item.id === depoisDe) + 1
    const fatia = itens.slice(inicio, inicio + this.porPagina)
    const ultimo = fatia.at(-1)
    return { itens: fatia, ...(inicio + this.porPagina < itens.length && ultimo !== undefined ? { proxima: ultimo.id } : {}) }
  }

  private aceitar(tarefa: ExecucaoResponse['tarefa']): Resposta {
    const id = randomUUID()
    this.execucoes.set(id, { id, tarefa, estado: 'pendente', resultado: null, erro: null })
    return { status: 202, corpo: { execucaoId: id } }
  }

  private deSempre(rota: Rota, { corpo, url, ids }: { corpo: unknown; url: URL; ids: readonly string[] }): Resposta {
    const id = ids[0] ?? ''
    if (rota === 'time') return { status: 200, corpo: buildTime(this.suspensas) }
    if (rota === 'conversas') return { status: 200, corpo: { conversas: this.conversas } }
    if (rota === 'renomearConversa') {
      this.tituloDaConversa = (corpo as { titulo: string }).titulo
      return { status: 200, corpo: this.resumoDaConversa(id) }
    }
    if (rota === 'apagarConversa') {
      this.apagadas.add(id)
      return { status: 204 }
    }
    if (rota === 'conversa') {
      if (this.apagadas.has(id)) return apiError(404, 'NAO_ENCONTRADO')
      const conversa = this.resumoDaConversa(id)
      if (url.searchParams.get('antes') !== null) return { status: 200, corpo: { conversa, mensagens: this.conversaAnterior } }
      const mensagens = this.outrasConversas.get(id) ?? this.conversa
      const primeira = mensagens[0]
      return { status: 200, corpo: { conversa, mensagens, ...(this.conversaAnterior.length > 0 && primeira !== undefined ? { anterior: primeira.id } : {}) } }
    }
    // Só o envio ao Assistente leva a conversa no `202`: o contrato das outras rotas de IA é estrito.
    if (rota === 'mensagens') {
      const aceita = this.aceitar('propor_ferramenta')
      // Como a API: o pedido sem conversa abre uma, e o `202` diz qual.
      const conversaId = (corpo as { conversaId?: string }).conversaId ?? this.conversaId
      return { ...aceita, corpo: { ...(aceita.corpo as { execucaoId: string }), conversaId } }
    }
    if (rota === 'gerar') return this.aceitar(id === 'plano_de_aula' ? 'gerar_plano_de_aula' : id === 'rubrica' ? 'gerar_rubrica' : 'gerar_atividade_objetiva')
    if (rota === 'adaptar') return this.aceitar('adaptar_atividade')
    if (rota === 'execucao') {
      this.consultasDeExecucao.push(id)
      const execucao = this.execucoes.get(id)
      return execucao === undefined ? apiError(404, 'NAO_ENCONTRADO') : { status: 200, corpo: execucao }
    }
    if (rota === 'artefatos') {
      // Como a API: `?turmaId=` só restringe a lista (telas do professor, 5.0). Turma que não é da professora devolve a página vazia.
      const turma = url.searchParams.get('turmaId')
      const daTurma = turma === null ? this.artefatos : this.artefatos.filter((item) => item.turmaId === turma)
      return { status: 200, corpo: this.pagina(daTurma.map(({ conteudo: _conteudo, versoesAdaptadas: _versoes, aplicacoes: _aplicacoes, fontes: _fontes, secoesDasQuestoes: _secoes, classificacaoSuspensa: _suspensa, ...resumido }) => resumido), url) }
    }
    if (rota === 'habilidadesBncc') return { status: 200, corpo: { itens: this.semComponente ? [] : this.candidatas, semComponente: this.semComponente } }
    if (rota === 'criarAMao') {
      // Como a API (discursiva-e-redacao, 5.0): o artefato nasce escrito à mão, só com discursivas; a mesma `chaveEnvio` devolve o que já foi gravado.
      const pedido = corpo as { chaveEnvio: string; turmaId: string; disciplinaId: string; titulo: string; discursivas: NonNullable<Extract<ArtefatoResponse['conteudo'], { tipo: 'atividade_objetiva' }>['discursivas']> }
      const jaGravado = this.criadasAMao.get(pedido.chaveEnvio)
      if (jaGravado !== undefined) return { status: 200, corpo: jaGravado }
      const criado: ArtefatoResponse = {
        ...atividadeSintetica(pedido.turmaId, pedido.disciplinaId, { id: randomUUID(), titulo: pedido.titulo, escritoAMao: true }),
        conteudo: { tipo: 'atividade_objetiva', titulo: pedido.titulo, questoes: [], discursivas: pedido.discursivas },
        secoesDasQuestoes: [],
        fontes: [],
      }
      this.criadasAMao.set(pedido.chaveEnvio, criado)
      this.artefatos = [criado, ...this.artefatos]
      return { status: 201, corpo: criado }
    }
    if (rota === 'escreverDiscursivas') {
      const artefato = this.artefatos.find((item) => item.id === id)
      if (artefato === undefined || artefato.conteudo.tipo !== 'atividade_objetiva') return apiError(404, 'NAO_ENCONTRADO')
      // Como a API: aplicada, com versão adaptada ou versão adaptada, é `CONFLITO`; a lista inteira substitui a anterior.
      if (artefato.origemId !== null || artefato.aplicacoes.length > 0 || artefato.versoesAdaptadas.length > 0) return apiError(409, 'CONFLITO')
      const lista = (corpo as { discursivas: NonNullable<Extract<ArtefatoResponse['conteudo'], { tipo: 'atividade_objetiva' }>['discursivas']> }).discursivas
      const gravado = { ...artefato, conteudo: { ...artefato.conteudo, discursivas: lista } }
      this.artefatos = this.artefatos.map((item) => (item.id === id ? gravado : item))
      return { status: 200, corpo: gravado }
    }
    if (rota === 'trocarHabilidade') {
      const artefato = this.artefatos.find((item) => item.id === id)
      if (artefato === undefined) return apiError(404, 'NAO_ENCONTRADO')
      // Como a API: aplicado, com versão adaptada ou versão adaptada, é `CONFLITO`; a troca muda só a questão pedida e traz o texto da tabela.
      if (artefato.origemId !== null || artefato.aplicacoes.length > 0 || artefato.versoesAdaptadas.length > 0) return apiError(409, 'CONFLITO')
      const codigo = typeof corpo === 'object' && corpo !== null && 'codigo' in corpo && typeof corpo.codigo === 'string' ? corpo.codigo : null
      const candidata = this.candidatas.find((item) => item.codigo === codigo)
      if (codigo !== null && candidata === undefined) return apiError(400, 'ENTRADA_INVALIDA')
      const indice = Number(ids[1])
      if (artefato.conteudo.tipo !== 'atividade_objetiva' || indice >= artefato.conteudo.questoes.length) return apiError(400, 'ENTRADA_INVALIDA')
      const questoes = artefato.conteudo.questoes.map((questao, posicao) => (posicao === indice ? { ...questao, habilidade: candidata === undefined ? null : { codigo: candidata.codigo, descricao: candidata.descricao } } : questao))
      const trocado = { ...artefato, conteudo: { ...artefato.conteudo, questoes } }
      this.artefatos = this.artefatos.map((item) => (item.id === id ? trocado : item))
      return { status: 200, corpo: trocado }
    }
    if (rota === 'artefato' || rota === 'renomear' || rota === 'pdf') {
      const artefato = this.artefatos.find((item) => item.id === id)
      if (artefato === undefined) return apiError(404, 'NAO_ENCONTRADO')
      if (rota === 'pdf') return { status: 200, pdf: 'atividade-sintetica.pdf' }
      if (rota === 'artefato') return { status: 200, corpo: artefato }
      const titulo = typeof corpo === 'object' && corpo !== null && 'titulo' in corpo && typeof corpo.titulo === 'string' ? corpo.titulo : artefato.titulo
      const renomeado = { ...artefato, titulo, conteudo: { ...artefato.conteudo, titulo } }
      this.artefatos = this.artefatos.map((item) => (item.id === id ? renomeado : item))
      return { status: 200, corpo: renomeado }
    }
    if (rota === 'entregas') {
      const estado = url.searchParams.get('estado')
      const turma = url.searchParams.get('turmaId')
      const filtradas = this.entregas.filter((entrega) => (estado === null || entrega.estado === estado) && (turma === null || entrega.turmaId === turma))
      // Só a lista inteira do Seu time é paginada aqui: a de pendentes e a da turma pedem a página maior.
      return { status: 200, corpo: estado === null && turma === null ? this.pagina(filtradas, url) : { itens: filtradas } }
    }
    if (rota === 'aplicadas') return { status: 200, corpo: { itens: this.aplicadas.filter((aplicada) => aplicada.turmaId === url.searchParams.get('turmaId')) } }
    if (rota === 'aplicar') {
      const pedido = corpo as { artefatoId: string; turmaId: string; avaliativa: boolean; janela?: { abreEm: string; fechaEm: string }; duracaoMin?: number; embaralhar?: { questoes: boolean; alternativas: boolean }; tempoAdicional?: unknown[] }
      const artefato = this.artefatos.find((item) => item.id === pedido.artefatoId)
      if (artefato === undefined || artefato.conteudo.tipo !== 'atividade_objetiva') return apiError(404, 'NAO_ENCONTRADO')
      if (artefato.entrega !== null && artefato.entrega.estado !== 'aprovada') return apiError(409, 'VERSAO_ADAPTADA_NAO_APROVADA')
      // A API de verdade: a avaliativa nova exige a janela, e a prática não a tem (avaliacao-e-correcao, 10.0).
      if (pedido.avaliativa !== (pedido.janela !== undefined)) return apiError(400, 'ENTRADA_INVALIDA')
      if (this.aplicadas.some((aplicada) => aplicada.artefatoId === artefato.id && aplicada.estado === 'aberta')) return apiError(409, 'CONFLITO')
      const aplicada: AtividadeAplicada = {
        id: randomUUID(),
        artefatoId: artefato.id,
        turmaId: pedido.turmaId,
        titulo: artefato.titulo,
        avaliativa: pedido.avaliativa,
        estado: 'aberta',
        // Como a API: `questoes` da aplicação é o `jsonb_array_length` das objetivas (`folhas.repository.ts`); a discursiva não entra na conta.
        questoes: artefato.conteudo.questoes.length,
        aplicadaEm: new Date().toISOString(),
        encerradaEm: null,
        janela: pedido.janela ?? null,
        duracaoMin: pedido.duracaoMin ?? null,
        embaralhar: pedido.embaralhar ?? { questoes: false, alternativas: false },
        segundaChamadaDe: null,
        comTempoAdicional: pedido.tempoAdicional?.length ?? 0,
        participacao: { alunos: 30, iniciaram: 0, enviaram: 0 },
        entrega: null,
      }
      this.aplicadas = [aplicada, ...this.aplicadas]
      return { status: 201, corpo: aplicada }
    }
    if (rota === 'mudarJanela') {
      const aplicada = this.aplicadas.find((item) => item.id === id)
      if (aplicada === undefined) return apiError(404, 'NAO_ENCONTRADO')
      // A API de verdade, na ordem dela: aplicação aberta, ninguém começou, e a prova que sai da mudança passa pela mesma conferência do aplicar
      // (fora de avaliativa não há janela; avaliativa tem janela). O tempo adicional não é conferido aqui: o mock guarda só a contagem.
      if (aplicada.estado !== 'aberta') return apiError(409, 'ATIVIDADE_ENCERRADA')
      if (aplicada.participacao.iniciaram > 0) return apiError(409, 'PROVA_JA_COMECOU')
      const pedido = corpo as { janela?: { abreEm: string; fechaEm: string }; duracaoMin?: number }
      const janela = pedido.janela ?? aplicada.janela ?? undefined
      const duracaoMin = pedido.duracaoMin ?? aplicada.duracaoMin ?? undefined
      const invalidos = camposInvalidosDaProva({ avaliativa: aplicada.avaliativa, janela, duracaoMin, embaralhar: aplicada.embaralhar ?? { questoes: false, alternativas: false }, tempoAdicional: [] })
      if (invalidos.length > 0) return apiError(400, 'ENTRADA_INVALIDA')
      const mudada: AtividadeAplicada = { ...aplicada, janela: janela ?? null, duracaoMin: duracaoMin ?? null }
      this.aplicadas = this.aplicadas.map((item) => (item.id === id ? mudada : item))
      return { status: 200, corpo: mudada }
    }
    if (rota === 'encerrar') {
      const aplicada = this.aplicadas.find((item) => item.id === id)
      if (aplicada === undefined) return apiError(404, 'NAO_ENCONTRADO')
      const lote = this.loteAoEncerrar?.(aplicada)
      const encerrada: AtividadeAplicada = { ...aplicada, estado: 'encerrada', encerradaEm: aplicada.encerradaEm ?? new Date().toISOString(), entrega: lote === undefined ? null : lote.entrega }
      if (lote !== undefined) {
        this.correcoes.set(aplicada.id, lote)
        this.entregas = [entregaDoLote(lote, aplicada.turmaId), ...this.entregas.filter((entrega) => entrega.id !== lote.entrega.id)]
      }
      this.aplicadas = this.aplicadas.map((item) => (item.id === id ? encerrada : item))
      return { status: 200, corpo: { atividade: encerrada, execucaoId: null } }
    }
    if (rota === 'correcao') {
      const lote = this.correcoes.get(id)
      return lote === undefined ? apiError(404, 'NAO_ENCONTRADO') : { status: 200, corpo: lote }
    }
    if (rota === 'respostasDiscursivas') {
      const lida = this.discursivas.get(`${id}:${ids[1] ?? ''}`)
      return lida === undefined ? apiError(404, 'NAO_ENCONTRADO') : { status: 200, corpo: this.comoALeitura(id, lida) }
    }
    if (rota === 'corrigirDiscursiva') {
      const chave = `${id}:${ids[1] ?? ''}`
      const lida = this.discursivas.get(chave)
      const resposta = lida?.respostas.find((item) => item.ref === ids[2])
      if (lida === undefined || resposta === undefined) return apiError(404, 'NAO_ENCONTRADO')
      const pedido = corpo as { niveis: number[] | null; devolutiva: string | null }
      const criterios = lida.questao.rubrica.criterios
      const confere = resposta.emBranco ? pedido.niveis === null : pedido.niveis !== null && pedido.niveis.length === criterios.length && pedido.niveis.every((nivel, indice) => nivel >= 0 && nivel < (criterios[indice]?.niveis.length ?? 0))
      if (!confere) return apiError(422, 'NIVEL_INVALIDO')
      const correcao = { niveis: pedido.niveis, devolutiva: pedido.devolutiva === null || pedido.devolutiva.trim() === '' ? null : pedido.devolutiva, corrigidaEm: new Date().toISOString(), aprovada: false }
      this.discursivas.set(chave, { ...lida, respostas: lida.respostas.map((item) => (item.ref === resposta.ref ? { ...item, correcao } : item)) })
      const revelado = this.comoALeitura(id, this.discursivas.get(chave) ?? lida).respostas.find((item) => item.ref === resposta.ref)?.aluno
      return { status: 200, corpo: { ref: resposta.ref, correcao, ...(revelado === undefined ? {} : { aluno: revelado }) } }
    }
    if (rota === 'abrirDestaque') {
      const lote = this.correcoes.get(id)
      const destaque = lote?.destaques.find((item) => item.alunoId === ids[1])
      if (lote === undefined || destaque === undefined) return apiError(404, 'NAO_ENCONTRADO')
      if (destaque.abertoEm === null && lote.entrega.estado !== 'pendente') return apiError(409, 'ENTREGA_JA_DECIDIDA')
      // Abrir de novo devolve o mesmo, com a primeira hora.
      const aberto = { ...destaque, abertoEm: destaque.abertoEm ?? new Date().toISOString() }
      const destaques = lote.destaques.map((item) => (item.alunoId === aberto.alunoId ? aberto : item))
      const destaquesAbertos = destaques.filter((item) => item.abertoEm !== null).length
      this.correcoes.set(id, { ...lote, destaques, destaquesAbertos, podeAprovar: lote.entrega.estado === 'pendente' && destaquesAbertos === destaques.length })
      return {
        status: 200,
        corpo: {
          destaque: aberto,
          respostas: lote.resumo.porQuestao.map((questao) => ({ questao: questao.numero, alternativa: aberto.emBranco > 0 ? null : 0, gabarito: questao.gabarito, correta: aberto.emBranco === 0 && questao.gabarito === 0 })),
          historico: [{ titulo: 'Atividade de balanceamento', acertos: 4, total: 5 }],
        },
      }
    }
    if (rota === 'aprovarLote') {
      const achado = [...this.correcoes].find(([, lote]) => lote.entrega.id === id)
      if (achado === undefined) return apiError(404, 'NAO_ENCONTRADO')
      const [atividadeId, lote] = achado
      if (lote.entrega.estado !== 'pendente') return apiError(409, 'ENTREGA_JA_DECIDIDA')
      if (!lote.podeAprovar) return apiError(409, 'DESTAQUES_NAO_ABERTOS')
      const confirmadaEm = new Date().toISOString()
      const validacao = {
        id: randomUUID(),
        apresentado: { resumo: lote.resumo, destaques: lote.destaques.map((destaque) => ({ alunoId: destaque.alunoId, motivos: destaque.motivos })) },
        aberto: lote.destaques.map((destaque) => ({ alunoId: destaque.alunoId, abertoEm: destaque.abertoEm ?? confirmadaEm })),
        confirmadaPor: QUEM_DECIDE,
        confirmadaEm,
      }
      this.correcoes.set(atividadeId, { ...lote, entrega: { ...lote.entrega, estado: 'aprovada' }, podeAprovar: false, validacao })
      const anterior = this.entregas.find((entrega) => entrega.id === id)
      const aprovada: Entrega = { ...(anterior ?? entregaDoLote(lote, '')), estado: 'aprovada', decididaEm: confirmadaEm, decididaPor: QUEM_DECIDE }
      this.entregas = this.entregas.map((entrega) => (entrega.id === id ? aprovada : entrega))
      this.aplicadas = this.aplicadas.map((aplicada) => (aplicada.id === atividadeId ? { ...aplicada, entrega: { id, estado: 'aprovada' } } : aplicada))
      return { status: 200, corpo: { entrega: aprovada, validacao } }
    }
    if (rota === 'lerGabarito') {
      const lote = this.correcoes.get(id)
      if (lote === undefined) return apiError(404, 'NAO_ENCONTRADO')
      return { status: 200, corpo: this.gabaritoDe(id, lote) }
    }
    // A correção do gabarito, como a API: o lote vira outro, pendente, com os destaques por abrir; sobre um aprovado, diz quem mudou.
    if (rota === 'corrigirGabarito') {
      const lote = this.correcoes.get(id)
      if (lote === undefined) return apiError(404, 'NAO_ENCONTRADO')
      // O corpo, como a API o recebe: um campo a mais (a escola, por exemplo) é recusado.
      const pedido = corrigirGabaritoRequestSchema.safeParse(corpo)
      if (!pedido.success) return apiError(400, 'ENTRADA_INVALIDA')
      const { questao, alternativa } = pedido.data
      const anterior = lote.resumo.porQuestao.find((item) => item.numero === questao)?.gabarito
      if (anterior === undefined) return apiError(400, 'ENTRADA_INVALIDA')
      if (anterior === alternativa) return apiError(409, 'GABARITO_JA_E_ESTE')
      const turmaId = this.aplicadas.find((item) => item.id === id)?.turmaId ?? randomUUID()
      const entrega = { id: randomUUID(), estado: 'pendente' as const }
      const recorrecao: RecorrecaoDaTela = {
        questoes: [{ numero: questao, de: anterior, para: alternativa, corrigidoPor: { nome: QUEM_DECIDE.nome }, corrigidoEm: new Date().toISOString() }],
        ...(lote.entrega.estado === 'aprovada' ? { substitui: lote.entrega.id, alunosQueMudaram: this.mudamAoCorrigir } : {}),
      }
      const novo: CorrecaoDoLoteResponse = {
        ...lote,
        entrega,
        resumo: { ...lote.resumo, porQuestao: lote.resumo.porQuestao.map((item) => (item.numero === questao ? { ...item, gabarito: alternativa } : item)) },
        destaques: lote.destaques.map((destaque) => ({ ...destaque, abertoEm: null })),
        destaquesAbertos: 0,
        podeAprovar: lote.destaques.length === 0,
        validacao: null,
        recorrecao,
      }
      this.correcoes.set(id, novo)
      this.entregas = [entregaDoLote(novo, turmaId), ...this.entregas.filter((item) => item.id !== lote.entrega.id)]
      this.aplicadas = this.aplicadas.map((item) => (item.id === id ? { ...item, entrega } : item))
      const aceitas = this.contestacoesDoGabarito.filter((item) => item.questao === questao && item.alternativa === alternativa).reduce((soma, item) => soma + item.quantidade, 0)
      this.contestacoesDoGabarito = this.contestacoesDoGabarito.filter((item) => item.questao !== questao || item.alternativa !== alternativa)
      return { status: 200, corpo: { questao, alternativa, aplicacoes: [{ atividadeAplicadaId: id, turmaId, resultado: 'recorrigida' }], contestacoesAceitas: aceitas } }
    }
    if (rota === 'contestacoes') {
      const daAplicacao = this.contestacoes.filter((item) => item.atividadeAplicadaId === id).map(comoAApiResponde)
      return this.correcoes.has(id) ? { status: 200, corpo: { atividadeAplicadaId: id, contestacoes: daAplicacao } } : apiError(404, 'NAO_ENCONTRADO')
    }
    // A recusa, como a API: só a aberta se recusa, e o corpo é estrito.
    if (rota === 'recusar') {
      const contestacao = this.contestacoes.find((item) => item.id === id)
      if (contestacao === undefined) return apiError(404, 'NAO_ENCONTRADO')
      const pedido = recusarContestacaoRequestSchema.safeParse(corpo)
      if (!pedido.success) return apiError(400, 'ENTRADA_INVALIDA')
      if (contestacao.estado !== 'aberta') return apiError(409, 'CONTESTACAO_JA_DECIDIDA')
      const recusada: ContestacaoSimulada = { ...contestacao, estado: 'recusada', justificativa: pedido.data.justificativa, decididaEm: new Date().toISOString() }
      this.contestacoes = this.contestacoes.map((item) => (item.id === id ? recusada : item))
      return { status: 200, corpo: comoAApiResponde(recusada) }
    }
    if (rota === 'desempenho') return { status: 200, corpo: this.desempenho ?? { turmaId: id, lotesAprovados: 0, porHabilidade: [], alunos: [] } }
    if (rota === 'sinais') return { status: 200, corpo: this.sinais }
    if (rota === 'uso') return { status: 200, corpo: this.uso ?? { turmaId: url.searchParams.get('turmaId') ?? randomUUID(), limiteDoDia: 60, trocasDaTurmaNoMes: 0, pacoteDaTurmaNoMes: 9000, alunos: [] } }
    if (rota === 'decidir') {
      const entrega = this.entregas.find((item) => item.id === id)
      if (entrega === undefined) return apiError(404, 'NAO_ENCONTRADO')
      if (entrega.estado !== 'pendente') return apiError(409, 'ENTREGA_JA_DECIDIDA')
      const rejeitar = typeof corpo === 'object' && corpo !== null && 'decisao' in corpo && corpo.decisao === 'rejeitar'
      // Como a API (agentes, 6.0): com a função suspensa só se rejeita, e a decidida responde que já foi decidida antes de a suspensão falar.
      if (!rejeitar && this.suspensas.has(entrega.funcao)) return apiError(409, 'FUNCAO_SUSPENSA')
      const justificativa = rejeitar && typeof corpo === 'object' && corpo !== null && 'justificativa' in corpo && typeof corpo.justificativa === 'string' ? corpo.justificativa : null
      const estadoDecidido = rejeitar ? ('rejeitada' as const) : ('aprovada' as const)
      const decidida: Entrega = { ...entrega, estado: estadoDecidido, decididaEm: new Date().toISOString(), decididaPor: QUEM_DECIDE, justificativa }
      this.entregas = this.entregas.map((item) => (item.id === id ? decidida : item))
      // O lote rejeitado continua sendo o que a rota da correção mostra, agora decidido.
      for (const [atividadeId, lote] of this.correcoes) if (lote.entrega.id === id) this.correcoes.set(atividadeId, { ...lote, entrega: { ...lote.entrega, estado: estadoDecidido }, podeAprovar: false })
      return { status: 200, corpo: decidida }
    }
    return {
      status: 200,
      corpo: {
        itens: [
          { id: MATERIAL, titulo: TITULO_DO_MATERIAL, disciplinaId: randomUUID(), titularidade: 'escola', licenciante: null, licencaId: null, edicao: null, substitui: null, serieIds: [], licenca: 'autoria_da_escola', estado: 'pronto', falha: null, paginas: 6, trechos: 6, enviadoEm: '2026-10-01T12:00:00.000Z' },
        ],
      },
    }
  }

  private async atender(route: Route): Promise<void> {
    const pedido = route.request()
    const url = new URL(pedido.url())
    const metodo = pedido.method()
    const achada = ROTAS.map((rota) => ({ ...rota, ids: rota.caminho.exec(url.pathname) })).find((rota) => rota.metodo === metodo && rota.ids !== null)
    if (achada === undefined || achada.ids === null) {
      // Rota destas telas que o teste não conhece: falha alto, em vez de bater numa API que ainda não a tem.
      await route.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify(apiError(500, 'ERRO_INTERNO').corpo) })
      return
    }
    const corpo: unknown = metodo === 'GET' ? undefined : pedido.postDataJSON()
    if (metodo !== 'GET') this.pedidos.push({ metodo, caminho: url.pathname, corpo })
    const entrada = { corpo, url, ids: achada.ids.slice(1) }
    const resposta = await (this.trocadas.get(achada.rota)?.(entrada) ?? this.deSempre(achada.rota, entrada))
    if (resposta.pdf !== undefined) {
      await route.fulfill({ status: resposta.status, contentType: 'application/pdf', headers: { 'Content-Disposition': `attachment; filename="${resposta.pdf}"` }, body: '%PDF-1.7 sintetico' })
      return
    }
    await route.fulfill({ status: resposta.status, contentType: 'application/json', body: resposta.corpo === undefined ? '' : JSON.stringify(resposta.corpo) })
  }

  /** A leitura como a API a manda: `revelada` é por lote (nenhuma resposta escrita da aplicação, em nenhuma discursiva, sem correção), e o nome só vai com ela, ou sem a cega. */
  private comoALeitura(atividadeId: string, lida: RespostasDiscursivasResponse): RespostasDiscursivasResponse {
    const daAplicacao = [...this.discursivas].filter(([chave]) => chave.startsWith(`${atividadeId}:`)).flatMap(([, outra]) => outra.respostas)
    const revelada = daAplicacao.every((resposta) => resposta.emBranco || resposta.correcao !== undefined)
    const comNome = !lida.cega || revelada
    return { ...lida, revelada, respostas: lida.respostas.map(({ aluno, ...resto }) => (comNome && aluno !== undefined ? { ...resto, aluno } : resto)) }
  }

  /** A resposta de sempre de uma rota, para o teste que troca a rota só por um tempo (segura e depois responde). */
  responder(rota: Rota, pedido: { corpo: unknown; url: URL; ids: readonly string[] }): Resposta {
    return this.deSempre(rota, pedido)
  }

  async ligar(page: Page): Promise<void> {
    await page.route(/\/v1\/(time|assistente|execucoes|ferramentas|artefatos|entregas|materiais|atividades-aplicadas|contestacoes|sinais|tutor\/uso|habilidades-bncc)(\/|\?|$)/, (route) => this.atender(route))
    // Das turmas, só o desempenho é simulado: a turma aberta, o acesso e os pedidos são os da A1, de verdade.
    await page.route(/\/v1\/turmas\/[^/]+\/desempenho(\?|$)/, (route) => this.atender(route))
  }
}

/** Liga a API simulada na página, antes de a professora entrar: nenhuma tela chega a pedir a rota que ainda não existe. */
export async function mockAssistenteApi(page: Page): Promise<AssistenteApiMock> {
  const api = new AssistenteApiMock()
  await api.ligar(page)
  return api
}

const citacao = (pagina: number, trecho: string) => ({ materialId: MATERIAL, pagina, trecho })

/**
 * O que o cartão Rubrica grava (assistente-e-papel-na-discursiva, 9.0; RF2): nenhuma objetiva e uma discursiva, com a página do material quando há trecho dele. A rubrica tem `lado` critérios e `lado` níveis.
 */
export function rubricaSintetica(turmaId: string, disciplinaId: string, { lado = 2, comPagina = true }: { lado?: number; comPagina?: boolean } = {}): ArtefatoResponse {
  const titulo = 'Questão discursiva de Química'
  const niveis = Array.from({ length: lado }, (_, n) => ({ nome: String(n * 40), descricao: `O texto apresenta o que o nível ${String(n + 1)} pede, com a relação entre os reagentes.` }))
  const discursiva = {
    formato: 'discursiva' as const,
    enunciado: 'Explique o que é o reagente limitante e como ele decide quanto produto se forma.',
    habilidade: null,
    limiteDeCaracteres: 800,
    rubrica: { criterios: Array.from({ length: lado }, (_, n) => ({ nome: `Critério sintético ${String(n + 1)}`, niveis })) },
    ...(comPagina ? { citacao: citacao(145, 'O reagente limitante é o que acaba primeiro e determina quanto produto se forma.') } : {}),
  }
  return {
    ...atividadeSintetica(turmaId, disciplinaId, { titulo }),
    conteudo: { tipo: 'atividade_objetiva', titulo, questoes: [], discursivas: [discursiva] },
    secoesDasQuestoes: [],
    ...(comPagina ? {} : { fontes: [] }),
  }
}

/** Uma atividade objetiva sintética, com a página citada em cada questão. */
export function atividadeSintetica(turmaId: string, disciplinaId: string, campos: Partial<ArtefatoResponse> = {}): ArtefatoResponse {
  const titulo = campos.titulo ?? 'Atividade de estequiometria'
  return {
    id: randomUUID(),
    tipo: 'atividade_objetiva',
    titulo,
    turmaId,
    disciplinaId,
    origemId: null,
    adaptacao: null,
    entrega: null,
    criadoEm: '2026-10-05T13:00:00.000Z',
    conteudo: {
      tipo: 'atividade_objetiva',
      titulo,
      questoes: [
        {
          enunciado: 'Qual a massa de CO₂ formada na queima completa de 24 g de carbono?',
          alternativas: ['44 g', '88 g', '24 g', '12 g'],
          gabarito: 1,
          habilidade: { codigo: 'EM13CNT101', descricao: 'Usar a proporção da equação balanceada para calcular massa, volume ou quantidade de matéria.' },
          citacao: citacao(142, 'Na combustão completa, cada mol de carbono forma um mol de dióxido de carbono.'),
          explicacao: '24 g de carbono são 2 mol, que formam 2 mol de CO₂, ou 88 g.',
        },
        {
          enunciado: 'Em uma reação com 2 mol de H₂ e 2 mol de O₂, qual é o reagente limitante?',
          alternativas: ['O oxigênio', 'A água', 'O hidrogênio', 'Nenhum dos dois'],
          gabarito: 2,
          habilidade: { codigo: 'EM13CNT102', descricao: 'Identificar o reagente limitante e o reagente em excesso.' },
          citacao: citacao(145, 'O reagente limitante é o que acaba primeiro e determina quanto produto se forma.'),
          explicacao: 'São precisos 2 mol de H₂ para cada mol de O₂: o hidrogênio acaba primeiro.',
        },
      ],
    },
    versoesAdaptadas: [],
    aplicacoes: [],
    // As `fontes` do artefato (ingestao-do-material, 10.0): o título do material vem daqui, e não da lista de materiais.
    fontes: [{ materialId: MATERIAL, titulo: TITULO_DO_MATERIAL, edicao: null, substituido: false }],
    // A seção de cada questão (classificacao-bncc, 11.0): sem seção, o artefato não mostra capítulo nenhum.
    secoesDasQuestoes: [null, null],
    classificacaoSuspensa: false,
    ...campos,
  }
}

/** A versão adaptada de uma atividade, com a entrega dela no estado dado. */
export function versaoAdaptada(origem: ArtefatoResponse, estado: Entrega['estado'] = 'pendente'): { artefato: ArtefatoResponse; entrega: Entrega } {
  const decidida = estado !== 'pendente'
  const decididaEm = decidida ? '2026-10-05T13:42:00.000Z' : null
  const entregaId = randomUUID()
  const artefato: ArtefatoResponse = {
    ...origem,
    id: randomUUID(),
    titulo: `${origem.titulo} (versão adaptada)`,
    origemId: origem.id,
    adaptacao: { tipos: ['fonte_ampliada', 'tempo_adicional'], tempoExtraPercentual: 50 },
    entrega: { id: entregaId, estado, decididaEm },
    conteudo: origem.conteudo.tipo === 'atividade_objetiva' ? { ...origem.conteudo, titulo: `${origem.titulo} (versão adaptada)`, adaptacao: { tipos: ['fonte_ampliada', 'tempo_adicional'], tempoExtraPercentual: 50 } } : origem.conteudo,
    versoesAdaptadas: [],
    aplicacoes: [],
  }
  const entrega: Entrega = {
    id: entregaId,
    tipo: 'versao_adaptada',
    funcao: 'adaptacao',
    estado,
    turmaId: origem.turmaId,
    // Como a API real: o título da entrega de adaptação é o da própria versão adaptada.
    titulo: artefato.titulo,
    artefatoId: artefato.id,
    atividadeAplicadaId: null,
    criadaEm: '2026-10-05T13:40:00.000Z',
    decididaEm,
    decididaPor: decidida ? QUEM_DECIDE : null,
    justificativa: estado === 'rejeitada' ? 'A questão 2 perdeu o enunciado.' : null,
  }
  return { artefato, entrega }
}

/** O resumo de um artefato, como ele aparece na lista de versões da origem. */
export function resumoDoArtefato({ conteudo: _conteudo, versoesAdaptadas: _versoes, aplicacoes: _aplicacoes, fontes: _fontes, secoesDasQuestoes: _secoes, classificacaoSuspensa: _suspensa, ...resumido }: ArtefatoResponse): ArtefatoResponse['versoesAdaptadas'][number] {
  return resumido
}

/** Uma mensagem da professora e a resposta do Assistente, como a conversa as devolve. */
export function mensagemDela(texto: string, turmaId: string, disciplinaId: string): MensagemDaConversa {
  return { id: randomUUID(), criadaEm: new Date().toISOString(), autor: 'usuario', tipo: 'texto', texto, turmaId, disciplinaId }
}

/** A linha do que o cartão gerou, como a leitura da conversa a devolve: `artefatoId` nulo é a turma que ela não acompanha mais. */
export function linhaDoArtefato(titulo: string, artefatoId: string | null): Extract<MensagemDaConversa, { tipo: 'artefato_gerado' }> {
  return { id: randomUUID(), criadaEm: new Date().toISOString(), autor: 'agente', tipo: 'artefato_gerado', artefatoId, ferramenta: 'atividade_objetiva', titulo }
}

export function respostaComPagina(texto: string): Extract<MensagemDaConversa, { autor: 'agente'; tipo: 'texto' }> {
  return { id: randomUUID(), criadaEm: new Date().toISOString(), autor: 'agente', tipo: 'texto', texto, citacoes: [citacao(142, 'Na combustão completa, cada mol de carbono forma um mol de dióxido de carbono.')] }
}

export function propostaDeAtividade(turmaId: string, disciplinaId: string): Extract<MensagemDaConversa, { tipo: 'proposta_de_ferramenta' }> {
  return {
    id: randomUUID(),
    criadaEm: new Date().toISOString(),
    autor: 'agente',
    tipo: 'proposta_de_ferramenta',
    texto: 'Posso fazer isso com a ferramenta Atividade, ou só conversar.',
    proposta: { ferramenta: 'atividade_objetiva', parametros: { turmaId, disciplinaId, tema: 'Estequiometria', quantidade: 10 } },
  }
}

/** A proposta que o Assistente faz sem modelo ao pedido de rubrica (assistente-e-papel-na-discursiva, 10.0): só a turma e a disciplina. */
export function propostaDeRubrica(turmaId: string, disciplinaId: string): Extract<MensagemDaConversa, { tipo: 'proposta_de_ferramenta' }> {
  return {
    id: randomUUID(),
    criadaEm: new Date().toISOString(),
    autor: 'agente',
    tipo: 'proposta_de_ferramenta',
    texto: 'Quer que eu abra a ferramenta Rubrica? Você escreve lá o enunciado ou o tema e escolhe os níveis antes de gerar.',
    proposta: { ferramenta: 'rubrica', parametros: { turmaId, disciplinaId } },
  }
}

/** A entrega de um lote de correção, como o Seu time a recebe. */
export function entregaDoLote(lote: CorrecaoDoLoteResponse, turmaId: string): Entrega {
  return {
    id: lote.entrega.id,
    tipo: 'lote_de_correcao',
    funcao: 'correcao_de_objetiva',
    estado: lote.entrega.estado,
    turmaId,
    titulo: lote.titulo,
    artefatoId: null,
    atividadeAplicadaId: lote.atividadeAplicadaId,
    criadaEm: '2026-10-05T14:00:00.000Z',
    decididaEm: null,
    decididaPor: null,
    justificativa: null,
  }
}

const HABILIDADE_04 = { codigo: 'EM13CNT101', descricao: 'Usar a proporção da equação balanceada para calcular massa, volume ou quantidade de matéria.' }
const HABILIDADE_05 = { codigo: 'EM13CNT102', descricao: 'Identificar o reagente limitante e o reagente em excesso.' }

/** Os alunos sintéticos do lote: nomes inventados, de ninguém. */
export const ALUNOS_DO_LOTE = ['Ana Sintética', 'Bruno Sintético', 'Caio Sintético', 'Dora Sintética'].map((nome) => ({ alunoId: randomUUID(), nome }))

/**
 * O lote de correção de uma atividade de duas questões: 28 correções numa turma de 30, dois destaques fechados (um em
 * branco, um fora do histórico) e duas das outras correções. Só número e nome inventado.
 */
export function loteSintetico(aplicada: Pick<AtividadeAplicada, 'id' | 'titulo'>): CorrecaoDoLoteResponse {
  const [ana, bruno, caio, dora] = ALUNOS_DO_LOTE
  if (ana === undefined || bruno === undefined || caio === undefined || dora === undefined) throw new Error('faltou aluno sintético')
  return {
    atividadeAplicadaId: aplicada.id,
    titulo: aplicada.titulo,
    entrega: { id: randomUUID(), estado: 'pendente' },
    resumo: {
      alunosDaTurma: 30,
      corrigidos: 28,
      questoes: 2,
      mediaDeAcertos: 1.25,
      distribuicao: [
        { de: 0, ate: 0, alunos: 5 },
        { de: 1, ate: 1, alunos: 11 },
        { de: 2, ate: 2, alunos: 12 },
      ],
      porHabilidade: [
        { habilidade: HABILIDADE_04, acertos: 20, total: 28 },
        { habilidade: HABILIDADE_05, acertos: 15, total: 28 },
      ],
      porQuestao: [
        { numero: 1, habilidade: HABILIDADE_04, gabarito: 1, acertos: 20, porAlternativa: [3, 20, 2, 2], emBranco: 1 },
        { numero: 2, habilidade: HABILIDADE_05, gabarito: 2, acertos: 15, porAlternativa: [8, 2, 15, 2], emBranco: 1 },
      ],
    },
    destaques: [
      { ...ana, acertos: 0, total: 2, emBranco: 2, motivos: ['em_branco'], abertoEm: null },
      { ...bruno, acertos: 0, total: 2, emBranco: 0, motivos: ['fora_do_historico'], abertoEm: null },
    ],
    outras: [
      { ...caio, acertos: 2, total: 2, emBranco: 0 },
      { ...dora, acertos: 1, total: 2, emBranco: 0 },
    ],
    destaquesAbertos: 0,
    podeAprovar: false,
    validacao: null,
  }
}

/** O desempenho da turma depois de um lote aprovado: por habilidade e por aluno, em ordem de nome. */
export function desempenhoSintetico(turmaId: string): DesempenhoDaTurmaResponse {
  return {
    turmaId,
    lotesAprovados: 1,
    porHabilidade: [
      { habilidade: HABILIDADE_04, acertos: 20, total: 28, alunosAbaixoDaMetade: 8 },
      { habilidade: HABILIDADE_05, acertos: 15, total: 28, alunosAbaixoDaMetade: 0 },
    ],
    alunos: ALUNOS_DO_LOTE.map((aluno, indice) => ({
      alunoId: aluno.alunoId,
      nome: aluno.nome,
      acertos: indice === 3 ? 0 : indice % 3,
      total: indice === 3 ? 0 : 2,
      porHabilidade: indice === 3 ? [] : [{ habilidade: HABILIDADE_04, acertos: indice % 2, total: 1 }],
    })),
  }
}
