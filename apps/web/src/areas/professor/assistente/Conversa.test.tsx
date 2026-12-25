// @vitest-environment jsdom
import { FERRAMENTAS, MENSAGENS_DE_ERRO, buildTime, type ChaveDeFuncao } from '@educa/shared'
import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Route, Router, Switch } from 'wouter'
import { memoryLocation } from 'wouter/memory-location'
import { setupScreen, fakeNetwork, renderScreen, type FakeNetwork, type FakeResponse } from '../../../__fixtures__/render-screen'
import { LIMIAR_DA_DEMORA_MS, type CicloDeExecucao } from '../../../api/ciclo-de-execucao'
import type * as Sessao from '../../../api/sessao'
import { MEDIA_MD } from '../../../components/ui/media-query'
import { caminhoDaConversaDoProfessor, caminhoDoArtefatoDoProfessor, PROFESSOR_ROUTES } from '../../../paths'
import { TEXTO_DA_SUSPENSAO, TEXTO_DO_PEDIDO_ANTERIOR_RECUSADO } from '../comum/avisos'
import type { PedidoDeFerramenta } from '../ferramentas/ferramentas'
import Home from '../inicio/Home'
import Conversa from './Conversa'
import { ESCOLHAS_DAS_PROPOSTAS, CONVERSA_APAGADA, TEXTO_PARA_O_INICIO, cartaoDaConversa, cicloDaConversa, geracaoDaFerramenta, openCartaoNaConversa, CONTEXTO_ESCOLHIDO, CONVERSA_NASCIDA, CONVERSA_NOVA, FOCAR_A_CAIXA, recusadoJaMexido, type PedidoDaConversa } from './memoria-do-professor'

/**
 * A conversa com o Assistente (telas do professor, 4.0; RF8, RF9 e RF22; chat-e-ferramentas-professor, 5.0): o endereço de cada uma, os estados, a pergunta da D18 com as duas
 * opções do mesmo peso, o cartão que só abre com o "sim", a Adaptação que não lê a caixa, a IA que assina cada resposta e
 * o foco que acompanha a professora. A rede é falsa; o cliente de consultas, a memória da aba, o roteador e a tela são os
 * de verdade. O tamanho nas duas larguras, a caixa a 24 px do pé, o recomeço pela pessoa seguinte e os eixos do axe são do
 * e2e (`e2e/professor-conversa.spec.ts`).
 */
setupScreen()

/** Os ouvintes de troca de sessão da memória da aba, para um caso os disparar sem encerrar a sessão do arquivo (como na escola trocada, em que ela segue aberta). */
const trocasDeSessao = vi.hoisted(() => new Set<() => void>())
vi.mock('../../../api/sessao', async (original) => {
  const real = await original<typeof Sessao>()
  return {
    ...real,
    aoTrocarDeSessao: (ouvinte: () => void) => {
      trocasDeSessao.add(ouvinte)
      return real.aoTrocarDeSessao(ouvinte)
    },
  }
})

const id = (n: number) => `0197a1c0-0000-7000-8000-${String(n).padStart(12, '0')}`
const QUIMICA = { id: id(500), nome: 'Química' }
const TURMA_A = { id: id(101), nome: '1º A' }
const VALOR_DA_TURMA_A = `${TURMA_A.id}:${QUIMICA.id}`
const vinculo = (n: number, estado = 'confirmado') => ({ id: id(400 + n), turma: TURMA_A, disciplina: QUIMICA, estado })
const UMA_TURMA: FakeResponse = { status: 200, corpo: { itens: [vinculo(1)] } }
const SEM_CONFIRMADA: FakeResponse = { status: 200, corpo: { itens: [vinculo(1, 'pendente')] } }
const erro = (status: number, codigo: string): FakeResponse => ({ status, corpo: { erro: { codigo, mensagem: 'x', requisicaoId: '0190f5a0-0000-7000-8000-000000000001' } } })
const NAO_ENCONTRADO = erro(404, 'NAO_ENCONTRADO')
const timeSem = (...suspensas: ChaveDeFuncao[]): FakeResponse => ({ status: 200, corpo: buildTime(new Set(suspensas)) })

const FRASE_DE_IA = 'O Assistente é uma IA e pode errar · Nada chega à turma sem você aprovar'
const PERGUNTA = 'Posso fazer isso com a ferramenta Atividade, ou só conversar.'
const PEDIDO_DELA = 'monta uma atividade de estequiometria, dez questões'

const dela = (n: number, texto: string) => ({ id: id(n), criadaEm: '2026-10-05T13:00:00.000Z', autor: 'usuario', tipo: 'texto', texto, turmaId: TURMA_A.id, disciplinaId: QUIMICA.id })
const doAgente = (n: number, texto: string) => ({ id: id(n), criadaEm: '2026-10-05T13:00:05.000Z', autor: 'agente', tipo: 'texto', texto, citacoes: [{ materialId: id(900), pagina: 142, trecho: 'Na combustão completa, cada mol de carbono forma um mol de dióxido de carbono.' }] })
const proposta = (n: number) => ({
  id: id(n),
  criadaEm: '2026-10-05T13:00:05.000Z',
  autor: 'agente',
  tipo: 'proposta_de_ferramenta',
  texto: PERGUNTA,
  proposta: { ferramenta: 'atividade_objetiva', parametros: { turmaId: TURMA_A.id, disciplinaId: QUIMICA.id, tema: 'Estequiometria', quantidade: 10 } },
})
const CONVERSA_COM_PERGUNTA = [dela(1, PEDIDO_DELA), proposta(2)]

/** A conversa em que a maioria dos casos está, e outras duas. */
const C = id(960)
const A = id(971)
const B = id(972)
// `nova` é o que o caso do endereço `/conversa/nova` guarda.
const CONVERSAS = [CONVERSA_NOVA, C, A, B, 'nova']
const TITULO = 'Monta uma atividade de estequiometria'
/** A conversa como a API a devolve, na leitura e no `PATCH`. */
const resumoDe = (conversaId: string = C, campos: { titulo?: string; somenteLeitura?: boolean } = {}) => ({
  id: conversaId,
  titulo: TITULO,
  atualizadaEm: '2026-10-05T13:00:05.000Z',
  anoLetivo: { id: id(2), ano: 2026 },
  somenteLeitura: false,
  ...campos,
})
/** A leitura de uma conversa pelo id, como a API a devolve. */
const conversaCom = (mensagens: readonly unknown[], conversaId: string = C, campos: Parameters<typeof resumoDe>[1] = {}): FakeResponse => ({ status: 200, corpo: { conversa: resumoDe(conversaId, campos), mensagens } })

/** Uma atividade objetiva já gerada: o que a Adaptação precisa ter para abrir o formulário. */
const ATIVIDADE = { id: id(700), tipo: 'atividade_objetiva', titulo: 'Atividade de estequiometria', turmaId: TURMA_A.id, disciplinaId: QUIMICA.id, origemId: null, adaptacao: null, entrega: null, criadoEm: '2026-10-05T13:00:00.000Z' }

interface Quem {
  /** A leitura de uma conversa pelo id; a função recebe o id pedido. Sem ela, toda conversa vem sem mensagem. */
  readonly conversa?: FakeResponse | ((conversaId: string) => FakeResponse | Promise<FakeResponse>)
  readonly vinculos?: FakeResponse
  readonly time?: FakeResponse
  readonly mensagens?: FakeResponse | (() => FakeResponse | Promise<FakeResponse>)
  /** O `PATCH` e o `DELETE` de uma conversa. Sem ele, gravam. */
  readonly gerir?: (metodo: string) => FakeResponse | Promise<FakeResponse>
  /** O `202` ou a recusa do gerar da atividade. */
  readonly gerar?: FakeResponse | (() => Promise<FakeResponse>)
  /** Como a execução termina. Sem ela, fica no ar, sem terminar. */
  readonly execucao?: FakeResponse | (() => FakeResponse)
}

function instalar(rede: FakeNetwork, quem: Quem = {}): void {
  const leitura = quem.conversa ?? ((conversaId: string) => conversaCom([], conversaId))
  rede.responderPor(/^\/v1\/assistente\/conversas\/[^/]+\/mensagens/, (caminho) => (typeof leitura === 'function' ? leitura(caminho.split('/')[4] as string) : leitura))
  rede.responderPor('/v1/meus-vinculos', quem.vinculos ?? UMA_TURMA)
  rede.responderPor('/v1/eu', NAO_ENCONTRADO)
  rede.responderPor('/v1/time', quem.time ?? timeSem())
  rede.responderPor('/v1/materiais', { status: 200, corpo: { itens: [] } })
  rede.responderPor('/v1/artefatos', { status: 200, corpo: { itens: [ATIVIDADE] } })
  // O pedido ao Assistente e a geração: a execução fica no ar, sem terminar.
  rede.responderPor('/v1/assistente/mensagens', quem.mensagens ?? { status: 202, corpo: { execucaoId: id(950), conversaId: C } })
  rede.responderPor('/v1/ferramentas/atividade_objetiva/gerar', quem.gerar ?? { status: 202, corpo: { execucaoId: id(951) } })
  rede.responderPor(/^\/v1\/assistente\/conversas\/[^/]+$/, (caminho) => {
    const metodo = rede.chamadas.at(-1)?.metodo ?? ''
    if (quem.gerir !== undefined) return quem.gerir(metodo)
    return metodo === 'DELETE' ? { status: 204 } : { status: 200, corpo: resumoDe(caminho.split('/')[4], { titulo: NOME_NOVO }) }
  })
  rede.responderPor(/^\/v1\/execucoes\//, quem.execucao ?? (() => new Promise<FakeResponse>(() => undefined)))
}

/** O Início e a conversa nas rotas de verdade, abertos no endereço dado. */
function montar(caminho: string = caminhoDaConversaDoProfessor(C)) {
  const localizacao = memoryLocation({ path: caminho, record: true })
  renderScreen(
    <Router hook={localizacao.hook}>
      <Switch>
        <Route path={PROFESSOR_ROUTES.novaConversa} component={Home} />
        <Route path={`${PROFESSOR_ROUTES.conversaAberta}?`}>{(parametros) => <Conversa conversaId={parametros.conversaId} />}</Route>
      </Switch>
    </Router>,
  )
  return { ...localizacao, ir: (destino: string) => act(() => localizacao.navigate(destino)) }
}

/** Os corpos dos `POST` a um caminho (sem ele, ao Assistente), na ordem: a rede falsa não os guarda. Chame depois de `instalar`. */
function corposEnviados(destino = '/v1/assistente/mensagens'): Record<string, unknown>[] {
  const corpos: Record<string, unknown>[] = []
  const daRede = globalThis.fetch
  vi.stubGlobal('fetch', (caminho: string, opcoes?: RequestInit) => {
    if (caminho === destino) corpos.push(JSON.parse(String(opcoes?.body)) as Record<string, unknown>)
    return daRede(caminho, opcoes)
  })
  return corpos
}

/** As respostas do `POST`, cada uma liberada pelo teste, na ordem em que os pedidos saíram. */
function respostasPresas() {
  const liberar: ((resposta: FakeResponse) => void)[] = []
  return { liberar, resposta: () => new Promise<FakeResponse>((resolver) => liberar.push(resolver)) }
}

async function escrever(texto: string): Promise<void> {
  const usuario = userEvent.setup()
  await usuario.type(await caixa(), texto)
  await usuario.click(screen.getByRole('button', { name: 'Enviar' }))
}

const aceito = (conversaId: string, execucao = 950): FakeResponse => ({ status: 202, corpo: { execucaoId: id(execucao), conversaId } })

let scrollIntoViewOriginal: Element['scrollIntoView'] | undefined
/** A janela da tela: larga (os dois botões no cabeçalho) ou a do celular (o "Mais ações"). */
let noCelular = false
const NOME_NOVO = 'Lista de estequiometria'

beforeEach(() => {
  // O `jsdom` não tem `matchMedia`: a caixa de pedido lê o ponteiro (dedo ou teclado) para decidir o que o Enter faz.
  noCelular = false
  vi.stubGlobal('matchMedia', (consulta: string) => ({ matches: consulta === MEDIA_MD && !noCelular, addEventListener: () => undefined, removeEventListener: () => undefined }))
  // A barra presa mede a si mesma para reservar o lugar do foco: o `jsdom` não tem `ResizeObserver`.
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe(): void {}
      unobserve(): void {}
      disconnect(): void {}
    },
  )
  // O `jsdom` não rola: a conversa vai ao fim com `scrollIntoView`. O original volta no `afterEach`.
  scrollIntoViewOriginal = Element.prototype.scrollIntoView
  Element.prototype.scrollIntoView = () => undefined
  // O `jsdom` não tem o `dialog` modal: o teste instala o `showModal` e o `close`.
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '')
  }
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    if (!this.hasAttribute('open')) return
    this.removeAttribute('open')
    this.dispatchEvent(new Event('close'))
  }
  for (const chave of CONVERSAS) {
    cartaoDaConversa(chave).guardar(undefined)
    cicloDaConversa(chave).guardar(undefined)
    recusadoJaMexido(chave).guardar(undefined)
  }
  CONTEXTO_ESCOLHIDO.guardar(undefined)
  ESCOLHAS_DAS_PROPOSTAS.guardar(undefined)
  CONVERSA_NASCIDA.guardar(undefined)
  FOCAR_A_CAIXA.guardar(undefined)
  CONVERSA_APAGADA.guardar(undefined)
  TEXTO_PARA_O_INICIO.guardar(undefined)
  for (const ferramenta of FERRAMENTAS) for (const chave of [undefined, ...CONVERSAS]) geracaoDaFerramenta(ferramenta, chave).guardar(undefined)
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  if (scrollIntoViewOriginal === undefined) delete (Element.prototype as Partial<Element>).scrollIntoView
  else Element.prototype.scrollIntoView = scrollIntoViewOriginal
})

const caixa = () => screen.findByRole('textbox', { name: 'Pedido ao Assistente de ensino' })
const conversa = () => screen.getByRole('log', { name: 'Conversa com o Assistente de ensino' })
const barra = () => screen.getByRole('group', { name: 'Novo pedido' })
const pergunta = () => screen.getByRole('group', { name: PERGUNTA })
const botoesDaPergunta = () => within(pergunta()).getAllByRole('button') as HTMLButtonElement[]
/** A frase de IA sob a caixa: um parágrafo só, com o trecho final em negrito, e por isso procurado pelo texto inteiro dele. */
const frasesDeIA = (dentro: HTMLElement = document.body) => within(dentro).queryAllByText((_texto, elemento) => elemento instanceof HTMLParagraphElement && elemento.textContent === FRASE_DE_IA)
const fraseDeIA = (dentro: HTMLElement = document.body) => within(dentro).getByText((_texto, elemento) => elemento instanceof HTMLParagraphElement && elemento.textContent === FRASE_DE_IA)
const cartoes = () => document.querySelectorAll('[data-cartao-de-ferramenta]')
const chamadasA = (rede: FakeNetwork, caminho: string) => rede.chamadas.filter((chamada) => chamada.caminho.split('?')[0] === caminho)

const gerado = (n: number, artefatoId: string | null, titulo: string) => ({ id: id(n), criadaEm: '2026-10-05T13:00:05.000Z', autor: 'agente', tipo: 'artefato_gerado', artefatoId, ferramenta: 'atividade_objetiva', titulo })
const GERAR_ATIVIDADE = '/v1/ferramentas/atividade_objetiva/gerar'
const CARTAO_DE_ATIVIDADE = { ferramenta: 'atividade_objetiva', iniciais: { turma: VALOR_DA_TURMA_A, tema: 'Estequiometria', quantidade: 10 } } as const
const gerarAtividade = () => screen.queryByRole('button', { name: 'Gerar atividade' })
const gerando = () => screen.queryByText(/Gerando…/)
const geracaoDe = (conversaId: string) => geracaoDaFerramenta('atividade_objetiva', conversaId)

describe('o que o cartão gerou', () => {
  it('com o id, o título, a ferramenta, o aviso de que foi feito pela IA e o caminho até a folha, assinado pela IA; sem o id, "Você não acompanha mais esta turma.", sem link', async () => {
    const rede = fakeNetwork()
    instalar(rede, { conversa: conversaCom([dela(1, PEDIDO_DELA), gerado(2, id(700), 'Atividade de estequiometria'), gerado(3, null, 'Atividade de outra turma')]) })
    montar()
    const linhaDe = async (titulo: string) => (await screen.findByText(`Criado em Criados: ${titulo}`)).closest('article') as HTMLElement
    const comLink = await linhaDe('Atividade de estequiometria')
    expect(within(comLink).getByRole('link', { name: 'Abrir em Criados: Atividade de estequiometria' }).getAttribute('href')).toBe(caminhoDoArtefatoDoProfessor(id(700)))
    expect(within(comLink).getByText('Feito pela IA: revise antes de usar com a turma.')).toBeTruthy()
    expect(within(comLink).getByText('Ferramenta: Atividade')).toBeTruthy()
    expect(within(comLink).queryByText('Você não acompanha mais esta turma.')).toBeNull()
    expect(comLink.textContent).toContain('IA')
    const semLink = await linhaDe('Atividade de outra turma')
    expect(within(semLink).getByText('Você não acompanha mais esta turma.')).toBeTruthy()
    expect(within(semLink).getByText('Ferramenta: Atividade')).toBeTruthy()
    expect(within(semLink).queryByRole('link')).toBeNull()
    expect(within(semLink).queryByText(/revise antes de usar/)).toBeNull()
    expect(document.body.textContent).not.toContain('rascunho')
  })
})

describe('a geração é de cada conversa (14.0)', () => {
  it('o cartão de uma conversa gera com o id dela, e o de `/conversa` gera sem', async () => {
    const casos = [
      { caminho: caminhoDaConversaDoProfessor(A), chave: A, corpo: { conversaId: A } },
      { caminho: PROFESSOR_ROUTES.conversa, chave: CONVERSA_NOVA, corpo: {} },
    ]
    for (const { caminho, chave, corpo } of casos) {
      const rede = fakeNetwork()
      instalar(rede)
      const corpos = corposEnviados(GERAR_ATIVIDADE)
      cartaoDaConversa(chave).guardar(CARTAO_DE_ATIVIDADE)
      montar(caminho)
      await userEvent.setup().click(await screen.findByRole('button', { name: 'Gerar atividade' }))
      await waitFor(() => expect(corpos).toHaveLength(1))
      expect('conversaId' in (corpos[0] ?? {}) ? { conversaId: corpos[0]?.['conversaId'] } : {}).toEqual(corpo)
      cleanup()
    }
  })

  it('a rubrica da conversa também gera com o id dela', async () => {
    const rede = fakeNetwork()
    instalar(rede)
    rede.responderPor('/v1/ferramentas/rubrica/gerar', { status: 202, corpo: { execucaoId: id(952) } })
    const corpos = corposEnviados('/v1/ferramentas/rubrica/gerar')
    cartaoDaConversa(A).guardar({ ferramenta: 'rubrica', iniciais: { turma: VALOR_DA_TURMA_A } })
    montar(caminhoDaConversaDoProfessor(A))
    const usuario = userEvent.setup()
    await usuario.type(await screen.findByLabelText(/Enunciado da questão/), 'Explique o que é o reagente limitante.')
    await usuario.click(screen.getByRole('button', { name: 'Gerar rubrica' }))
    await waitFor(() => expect(corpos).toHaveLength(1))
    expect(corpos[0]?.['conversaId']).toBe(A)
  })

  it('a mesma ferramenta gerando numa conversa e aberta em outra: a outra mostra o formulário, e a primeira guarda o "Gerando…"', async () => {
    const rede = fakeNetwork()
    instalar(rede)
    const corpos = corposEnviados(GERAR_ATIVIDADE)
    cartaoDaConversa(A).guardar(CARTAO_DE_ATIVIDADE)
    cartaoDaConversa(B).guardar(CARTAO_DE_ATIVIDADE)
    const localizacao = montar(caminhoDaConversaDoProfessor(A))
    const usuario = userEvent.setup()
    await usuario.click(await screen.findByRole('button', { name: 'Gerar atividade' }))
    await waitFor(() => expect(gerando()).not.toBeNull())
    localizacao.ir(caminhoDaConversaDoProfessor(B))
    await usuario.click(await screen.findByRole('button', { name: 'Gerar atividade' }))
    await waitFor(() => expect(corpos).toHaveLength(2))
    expect(corpos.map((corpo) => corpo['conversaId'])).toEqual([A, B])
    localizacao.ir(caminhoDaConversaDoProfessor(A))
    await waitFor(() => expect(gerando()).not.toBeNull())
    expect(gerarAtividade()).toBeNull()
  })

  it('gerar numa conversa, sair e voltar antes de a leitura envelhecer: o que foi criado aparece', async () => {
    const rede = fakeNetwork()
    let terminou = false
    const execucao = () => ({
      status: 200,
      corpo: { id: id(951), tarefa: 'gerar_atividade_objetiva', estado: terminou ? 'concluida' : 'rodando', resultado: terminou ? { tipo: 'artefato', artefatoId: ATIVIDADE.id, entregaId: null } : null, erro: null },
    })
    instalar(rede, { execucao, conversa: (conversaId) => conversaCom([dela(1, PEDIDO_DELA), ...(terminou && conversaId === A ? [gerado(2, ATIVIDADE.id, ATIVIDADE.titulo)] : [])], conversaId) })
    cartaoDaConversa(A).guardar(CARTAO_DE_ATIVIDADE)
    const localizacao = montar(caminhoDaConversaDoProfessor(A))
    await screen.findByText(PEDIDO_DELA)
    await userEvent.setup().click(await screen.findByRole('button', { name: 'Gerar atividade' }))
    await waitFor(() => expect(geracaoDe(A).read()?.etapa).toBe('esperando'))
    localizacao.ir(caminhoDaConversaDoProfessor(B))
    await screen.findByText(PEDIDO_DELA)
    terminou = true
    localizacao.ir(caminhoDaConversaDoProfessor(A))
    expect(await screen.findByRole('link', { name: `Abrir em Criados: ${ATIVIDADE.titulo}` })).toBeTruthy()
    // Com o resultado pronto no cartão desta conversa, a caixa volta a aceitar pedido.
    await waitFor(async () => expect(((await caixa()) as HTMLTextAreaElement).disabled).toBe(false))
  })

  it('a linha do que o cartão gerou fica depois dele, também com os campos de volta; a de antes fica onde estava', async () => {
    const rede = fakeNetwork()
    let terminou = false
    const execucao = () => ({
      status: 200,
      corpo: { id: id(951), tarefa: 'gerar_atividade_objetiva', estado: terminou ? 'concluida' : 'rodando', resultado: terminou ? { tipo: 'artefato', artefatoId: ATIVIDADE.id, entregaId: null } : null, erro: null },
    })
    instalar(rede, { execucao, conversa: (conversaId) => conversaCom([dela(1, PEDIDO_DELA), gerado(2, id(701), 'Atividade de antes'), ...(terminou ? [gerado(3, ATIVIDADE.id, ATIVIDADE.titulo)] : [])], conversaId) })
    cartaoDaConversa(A).guardar(CARTAO_DE_ATIVIDADE)
    montar(caminhoDaConversaDoProfessor(A))
    await screen.findByText(PEDIDO_DELA)
    const usuario = userEvent.setup()
    await usuario.click(await screen.findByRole('button', { name: 'Gerar atividade' }))
    terminou = true
    const vemDepois = (antes: Node, depois: Node) => (antes.compareDocumentPosition(depois) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0
    const aNova = () => screen.getByRole('link', { name: `Abrir em Criados: ${ATIVIDADE.titulo}` })
    await waitFor(() => expect(aNova()).toBeTruthy(), { timeout: 5_000 })
    const cartao = screen.getByRole('region', { name: 'Ferramenta Atividade' })
    expect(vemDepois(cartao, aNova())).toBe(true)
    expect(vemDepois(screen.getByRole('link', { name: 'Abrir em Criados: Atividade de antes' }), cartao)).toBe(true)
    await usuario.click(screen.getByRole('button', { name: 'Editar os campos' }))
    await screen.findByRole('button', { name: 'Gerar atividade' })
    expect(vemDepois(cartao, aNova())).toBe(true)
  })

  it('a geração que sobrou de um cartão já fechado não abre cartão nenhum', async () => {
    const rede = fakeNetwork()
    instalar(rede)
    geracaoDe(A).guardar({
      etapa: 'concluida',
      pedido: { ferramenta: 'atividade_objetiva', parametros: { turmaId: TURMA_A.id, disciplinaId: QUIMICA.id, tema: 'Estequiometria', quantidade: 10, discursivas: 0 } },
      chaveEnvio: 'chave-1',
      execucaoId: id(951),
      resultado: { tipo: 'artefato', artefatoId: ATIVIDADE.id, entregaId: null },
    })
    montar(caminhoDaConversaDoProfessor(A))
    await caixa()
    expect(cartaoDaConversa(A).read()).toBeUndefined()
    expect(cartoes()).toHaveLength(0)
  })

  it('a geração que falhou dentro da conversa é repetida com o id dela', async () => {
    const rede = fakeNetwork()
    instalar(rede, { execucao: { status: 200, corpo: { id: id(951), tarefa: 'gerar_atividade_objetiva', estado: 'falhou', resultado: null, erro: 'IA_INDISPONIVEL' } } })
    const corpos = corposEnviados(GERAR_ATIVIDADE)
    cartaoDaConversa(A).guardar(CARTAO_DE_ATIVIDADE)
    montar(caminhoDaConversaDoProfessor(A))
    const usuario = userEvent.setup()
    await usuario.click(await screen.findByRole('button', { name: 'Gerar atividade' }))
    await usuario.click(await screen.findByRole('button', { name: 'Tentar de novo' }, { timeout: 5_000 }))
    await waitFor(() => expect(corpos).toHaveLength(2))
    expect(corpos.map((corpo) => corpo['conversaId'])).toEqual([A, A])
  })

  it('a geração que terminou é da conversa dela: abrir a ferramenta em outra não a apaga, e reaberta nela começa em branco e não volta', async () => {
    const rede = fakeNetwork()
    instalar(rede)
    cartaoDaConversa(A).guardar(CARTAO_DE_ATIVIDADE)
    geracaoDe(A).guardar({
      etapa: 'concluida',
      pedido: { ferramenta: 'atividade_objetiva', parametros: { turmaId: TURMA_A.id, disciplinaId: QUIMICA.id, tema: 'Estequiometria', quantidade: 10, discursivas: 0 } },
      chaveEnvio: 'chave-1',
      execucaoId: id(951),
      resultado: { tipo: 'artefato', artefatoId: ATIVIDADE.id, entregaId: null },
    })
    const localizacao = montar(caminhoDaConversaDoProfessor(A))
    await screen.findByRole('region', { name: 'Ferramenta Atividade' })
    localizacao.ir(caminhoDaConversaDoProfessor(B))
    await caixa()
    act(() => openCartaoNaConversa(B, CARTAO_DE_ATIVIDADE))
    expect(await screen.findByRole('button', { name: 'Gerar atividade' })).toBeTruthy()
    localizacao.ir(caminhoDaConversaDoProfessor(A))
    await screen.findByRole('region', { name: 'Ferramenta Atividade' })
    expect(geracaoDe(A).read()?.etapa).toBe('concluida')
    expect(gerarAtividade()).toBeNull()
    act(() => openCartaoNaConversa(A, CARTAO_DE_ATIVIDADE))
    expect(await screen.findByRole('button', { name: 'Gerar atividade' })).toBeTruthy()
    localizacao.ir(caminhoDaConversaDoProfessor(B))
    localizacao.ir(caminhoDaConversaDoProfessor(A))
    expect(await screen.findByRole('button', { name: 'Gerar atividade' })).toBeTruthy()
  })
})

describe('os estados da conversa', () => {
  it('carregando: a conversa ainda não veio, e a tela diz que está carregando', async () => {
    const rede = fakeNetwork()
    let liberar: (resposta: FakeResponse) => void = () => undefined
    instalar(rede, { conversa: () => new Promise<FakeResponse>((resolver) => (liberar = resolver)) })
    montar()
    expect(await screen.findByText('Carregando a conversa…')).toBeTruthy()
    expect(screen.queryByRole('log')).toBeNull()
    liberar(conversaCom([dela(1, PEDIDO_DELA)]))
    expect(await within(await screen.findByRole('log', { name: 'Conversa com o Assistente de ensino' })).findByText(PEDIDO_DELA)).toBeTruthy()
    expect(screen.queryByText('Carregando a conversa…')).toBeNull()
  })

  it('erro: a mensagem do catálogo, sem o código, e "Tentar de novo" lê de novo e traz a conversa', async () => {
    const rede = fakeNetwork()
    let leituras = 0
    instalar(rede, { conversa: () => (++leituras === 1 ? erro(429, 'LIMITE_EXCEDIDO') : conversaCom([dela(1, PEDIDO_DELA)])) })
    montar()
    const alerta = await screen.findByRole('alert')
    expect(alerta.textContent).toContain(MENSAGENS_DE_ERRO.LIMITE_EXCEDIDO)
    expect(alerta.textContent).not.toContain('LIMITE_EXCEDIDO')
    expect(screen.queryByRole('log')).toBeNull()
    await userEvent.setup().click(screen.getByRole('button', { name: 'Tentar de novo' }))
    expect(await within(await screen.findByRole('log', { name: 'Conversa com o Assistente de ensino' })).findByText(PEDIDO_DELA)).toBeTruthy()
    expect(screen.queryByRole('alert')).toBeNull()
    expect(leituras).toBe(2)
  })

  it('o pedido cortado no limite da execução: a mensagem do catálogo dentro da conversa, sem o código nem "Tentar de novo"; a falha que passa sozinha segue com o aviso da fila (agentes, 11.0)', async () => {
    const execucao = (codigo: string): FakeResponse => ({ status: 200, corpo: { id: id(950), tarefa: 'propor_ferramenta', estado: 'falhou', resultado: null, erro: codigo } })
    const pedir = async (codigo: string) => {
      const rede = fakeNetwork()
      instalar(rede, { execucao: execucao(codigo) })
      montar()
      const usuario = userEvent.setup()
      await usuario.type(await caixa(), 'me dá critérios pra uma questão sobre a queda livre')
      await usuario.click(within(barra()).getByRole('button', { name: 'Enviar' }))
      return usuario
    }
    await pedir('LIMITE_DA_EXECUCAO')
    const falha = await waitFor(() => {
      const achado = document.querySelector<HTMLElement>('[data-falha-do-pedido]')
      expect(achado).not.toBeNull()
      return achado as HTMLElement
    })
    expect(conversa().contains(falha)).toBe(true)
    expect(falha.getAttribute('role')).toBe('alert')
    expect(falha.textContent).toBe('Não deu para terminar este pedido. Tente de novo, com um pedido menor.')
    expect(falha.textContent).toBe(MENSAGENS_DE_ERRO.LIMITE_DA_EXECUCAO)
    // Sem código, sem gritar e sem culpar: nenhuma palavra em caixa alta com sublinhado, nenhum ponto de exclamação.
    expect(falha.textContent).not.toMatch(/[A-Z]{3,}_/)
    expect(falha.textContent).not.toContain('!')
    expect(document.body.textContent).not.toContain('LIMITE_DA_EXECUCAO')
    expect(document.querySelector('[data-aviso-fila]')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Tentar de novo' })).toBeNull()
    // O pedido cortado continua na conversa, e a caixa fica livre para um pedido menor.
    expect(within(conversa()).getByText('me dá critérios pra uma questão sobre a queda livre')).toBeTruthy()
    cleanup()

    await pedir('IA_INDISPONIVEL')
    await waitFor(() => expect(document.querySelector('[data-aviso-fila="falha"]')).not.toBeNull())
    expect(document.querySelector('[data-falha-do-pedido]')).toBeNull()
    expect(document.body.textContent).not.toContain(MENSAGENS_DE_ERRO.LIMITE_DA_EXECUCAO)
  })

  it('a conversa apagada, alheia ou inexistente: "Esta conversa não existe mais.", sem caixa, e "Começar uma nova" leva ao Início com o foco pedido', async () => {
    const rede = fakeNetwork()
    instalar(rede, { conversa: NAO_ENCONTRADO })
    const localizacao = montar()
    expect(await screen.findByText('Esta conversa não existe mais.')).toBeTruthy()
    expect(screen.queryByRole('textbox')).toBeNull()
    expect(screen.queryByRole('alert')).toBeNull()
    const comecar = screen.getByRole('button', { name: 'Começar uma nova' })
    await waitFor(() => expect(document.activeElement).toBe(comecar))
    await userEvent.setup().click(comecar)
    expect(localizacao.history.at(-1)).toBe(PROFESSOR_ROUTES.novaConversa)
    const campo = await caixa()
    await waitFor(() => expect(document.activeElement).toBe(campo))
  })

  it('`/conversa` sem pedido nem cartão vai ao Início no mesmo lugar do histórico, com o foco na caixa', async () => {
    const rede = fakeNetwork()
    instalar(rede)
    const localizacao = montar(PROFESSOR_ROUTES.conversa)
    await waitFor(() => expect(localizacao.history).toEqual([PROFESSOR_ROUTES.novaConversa]))
    const campo = await caixa()
    await waitFor(() => expect(document.activeElement).toBe(campo))
    expect(chamadasA(rede, '/v1/assistente/mensagens')).toHaveLength(0)
    // O foco é pedido uma vez: a volta seguinte ao Início não o leva.
    localizacao.ir(PROFESSOR_ROUTES.turmas)
    localizacao.ir(PROFESSOR_ROUTES.novaConversa)
    expect(document.activeElement).not.toBe(await caixa())
  })

  it('sem turma confirmada: diz o que falta, sem caixa nem frase de IA, e "Ir para Turmas" leva a Turmas', async () => {
    const rede = fakeNetwork()
    // A pendente não conta: a API a responderia como inexistente.
    instalar(rede, { vinculos: SEM_CONFIRMADA })
    const localizacao = montar()
    expect(await screen.findByText('Falta uma turma confirmada')).toBeTruthy()
    expect(screen.queryByRole('textbox')).toBeNull()
    expect(screen.queryByRole('group', { name: 'Novo pedido' })).toBeNull()
    expect(screen.queryByText(/O Assistente é uma IA e pode errar/)).toBeNull()
    await userEvent.setup().click(screen.getByRole('button', { name: 'Ir para Turmas' }))
    expect(localizacao.history.at(-1)).toBe(PROFESSOR_ROUTES.turmas)
  })

  it('função suspensa pela escola: o aviso que explica, a caixa desligada e o menu "Ferramenta" desligado, sem pedido', async () => {
    const rede = fakeNetwork()
    instalar(rede, { conversa: conversaCom(CONVERSA_COM_PERGUNTA), time: timeSem('conversa_e_ferramentas') })
    montar()
    const campo = (await caixa()) as HTMLTextAreaElement
    await waitFor(() => expect(document.querySelector('[data-funcao-suspensa="conversa_e_ferramentas"]')).not.toBeNull())
    expect(document.querySelector('[data-funcao-suspensa="conversa_e_ferramentas"]')?.textContent).toBe(TEXTO_DA_SUSPENSAO.conversa_e_ferramentas)
    expect(campo.disabled).toBe(true)
    expect((screen.getByRole('button', { name: 'Ferramenta' }) as HTMLButtonElement).disabled).toBe(true)
    // A pergunta que ficou aberta também não aceita resposta: as duas opções desligam juntas.
    expect(botoesDaPergunta().map((botao) => botao.disabled)).toEqual([true, true])
    expect(screen.queryByRole('alert')).toBeNull()
    expect(fraseDeIA(barra())).toBeTruthy()
  })

  it('com dado: o `log` com o nome de sempre, as mensagens na ordem, a caixa presa embaixo com o menu "Ferramenta" e a frase de IA depois dela', async () => {
    const rede = fakeNetwork()
    instalar(rede, { conversa: conversaCom([dela(1, 'o que é reagente limitante?'), doAgente(2, 'O reagente limitante é o que acaba primeiro.')]) })
    montar()
    const campo = await caixa()
    const falas = within(conversa()).getAllByRole('article')
    expect(falas.map((fala) => fala.textContent)).toEqual([expect.stringContaining('o que é reagente limitante?'), expect.stringContaining('O reagente limitante é o que acaba primeiro.')])
    // O título da conversa está à vista; a aba não o leva.
    expect(screen.getByRole('heading', { level: 1, name: TITULO }).className).not.toContain('sr-only')
    expect(document.title).toBe('Conversa com o Assistente · Turmma')
    // A caixa, o menu e a turma estão na barra presa; a frase vem depois da caixa, dentro da mesma barra.
    expect(within(barra()).getByRole('button', { name: 'Ferramenta' })).toBeTruthy()
    expect(barra().contains(campo)).toBe(true)
    const frase = fraseDeIA(barra())
    expect(frase.textContent).toBe(FRASE_DE_IA)
    expect(campo.compareDocumentPosition(frase) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    // Sem link: o trecho em negrito é texto.
    expect(frase.querySelector('a, button')).toBeNull()
    // A frase não está no `log`: não é uma fala do Assistente.
    expect(conversa().contains(frase)).toBe(false)
    expect(frasesDeIA()).toHaveLength(1)
  })
})

describe('a pergunta da D18', () => {
  it('o pedido sem ferramenta recebe a pergunta com "Usar a ferramenta…" e "Só conversar" do mesmo desenho e do mesmo tamanho, e nenhuma vem escolhida', async () => {
    const rede = fakeNetwork()
    instalar(rede, { conversa: conversaCom(CONVERSA_COM_PERGUNTA) })
    montar()
    await caixa()
    await waitFor(() => expect(document.querySelector('[data-escolha="aberta"]')).not.toBeNull())
    const [usar, soConversar] = botoesDaPergunta()
    expect(usar?.textContent).toContain('Usar a ferramenta Atividade')
    expect(soConversar?.textContent).toContain('Só conversar')
    // Mesmo desenho: a mesma classe, a mesma variante, e nenhuma com o estado de escolhida, de primária ou com o foco.
    expect(usar?.className).toBe(soConversar?.className)
    expect(usar?.getAttribute('aria-pressed')).toBe(soConversar?.getAttribute('aria-pressed'))
    expect(usar?.getAttribute('aria-pressed')).toBeNull()
    expect(botoesDaPergunta().map((botao) => botao === document.activeElement)).toEqual([false, false])
    expect(document.querySelector('[data-escolha="feita"]')).toBeNull()
    expect(ESCOLHAS_DAS_PROPOSTAS.read()).toBeUndefined()
  })
})

describe('nenhum cartão sem o "sim"', () => {
  it('enquanto a pergunta está aberta, não há cartão de ferramenta, nem a caixa o abre sozinha', async () => {
    const rede = fakeNetwork()
    instalar(rede, { conversa: conversaCom(CONVERSA_COM_PERGUNTA) })
    montar()
    await caixa()
    await waitFor(() => expect(document.querySelector('[data-escolha="aberta"]')).not.toBeNull())
    expect(cartoes()).toHaveLength(0)
    expect(cartaoDaConversa(C).read()).toBeUndefined()
    // Escrever e enviar sem escolher ferramenta manda o pedido ao Assistente e não abre cartão nenhum.
    const usuario = userEvent.setup()
    await usuario.type(await caixa(), 'e uma de equilíbrio químico')
    await usuario.click(screen.getByRole('button', { name: 'Enviar' }))
    await waitFor(() => expect(chamadasA(rede, '/v1/assistente/mensagens')).toHaveLength(1))
    expect(cartoes()).toHaveLength(0)
    expect(cartaoDaConversa(C).read()).toBeUndefined()
  })

  it('"Só conversar" manda o pedido ao Assistente e não abre cartão', async () => {
    const rede = fakeNetwork()
    instalar(rede, { conversa: conversaCom(CONVERSA_COM_PERGUNTA) })
    const corpos = corposEnviados()
    montar()
    await caixa()
    await waitFor(() => expect(document.querySelector('[data-escolha="aberta"]')).not.toBeNull())
    await userEvent.setup().click(within(pergunta()).getByRole('button', { name: /Só conversar/ }))
    await waitFor(() => expect(corpos).toHaveLength(1))
    expect(corpos[0]?.['conversaId']).toBe(C)
    expect(cartoes()).toHaveLength(0)
    expect(cartaoDaConversa(C).read()).toBeUndefined()
    // A escolha ficou marcada na linha que encolheu, e a pergunta não volta.
    expect(ESCOLHAS_DAS_PROPOSTAS.read()).toEqual({ [id(2)]: 'conversa' })
    expect(document.querySelector('[data-escolha="aberta"]')).toBeNull()
    expect(document.querySelector('[data-escolha="feita"]')?.textContent).toContain('Só conversar')
  })

  it('só "Usar a ferramenta" abre o cartão, com a turma e o que o Assistente entendeu do pedido', async () => {
    const rede = fakeNetwork()
    instalar(rede, { conversa: conversaCom(CONVERSA_COM_PERGUNTA) })
    montar()
    await caixa()
    await waitFor(() => expect(document.querySelector('[data-escolha="aberta"]')).not.toBeNull())
    await userEvent.setup().click(within(pergunta()).getByRole('button', { name: /Usar a ferramenta Atividade/ }))
    await waitFor(() => expect(cartoes()).toHaveLength(1))
    expect(cartaoDaConversa(C).read()).toEqual({ ferramenta: 'atividade_objetiva', iniciais: { turma: VALOR_DA_TURMA_A, tema: 'Estequiometria', quantidade: 10 } })
    // A escolha de "usar" não gasta um pedido ao Assistente.
    expect(chamadasA(rede, '/v1/assistente/mensagens')).toHaveLength(0)
    expect(((await screen.findByLabelText(/^Tema/)) as HTMLInputElement).value).toBe('Estequiometria')
  })

  it('a proposta sem `tema` (texto colado) abre o cartão com a turma e o tema em branco, sem nenhuma palavra do que foi colado', async () => {
    const rede = fakeNetwork()
    const colado = 'atividade: a água evapora quando esquenta e depois volta como chuva para o rio'
    const semTema = { ...proposta(2), proposta: { ferramenta: 'atividade_objetiva', parametros: { turmaId: TURMA_A.id, disciplinaId: QUIMICA.id } } }
    instalar(rede, { conversa: conversaCom([dela(1, colado), semTema]) })
    montar()
    await caixa()
    await waitFor(() => expect(document.querySelector('[data-escolha="aberta"]')).not.toBeNull())
    await userEvent.setup().click(within(pergunta()).getByRole('button', { name: /Usar a ferramenta Atividade/ }))
    await waitFor(() => expect(cartoes()).toHaveLength(1))
    expect(cartaoDaConversa(C).read()).toStrictEqual({ ferramenta: 'atividade_objetiva', iniciais: { turma: VALOR_DA_TURMA_A } })
    expect(((await screen.findByLabelText(/^Tema/)) as HTMLInputElement).value).toBe('')
  })

  it.each([
    ['sem `tema` (texto colado)', { turmaId: TURMA_A.id, disciplinaId: QUIMICA.id }, 'Sigo aqui, sem abrir; o texto colado continua sem ser lido.'],
    ['com o tema', { turmaId: TURMA_A.id, disciplinaId: QUIMICA.id, tema: 'Estequiometria' }, 'Sigo respondendo aqui, sem salvar nada.'],
  ])('na proposta %s, "Só conversar" diz o que vai fazer', async (_qual, parametros, descricao) => {
    const rede = fakeNetwork()
    instalar(rede, { conversa: conversaCom([dela(1, PEDIDO_DELA), { ...proposta(2), proposta: { ferramenta: 'atividade_objetiva', parametros } }]) })
    montar()
    await caixa()
    await waitFor(() => expect(document.querySelector('[data-escolha="aberta"]')).not.toBeNull())
    expect(botoesDaPergunta()[1]?.textContent).toBe(`Só conversar${descricao}`)
  })
})

describe('a proposta de rubrica (RF3)', () => {
  const FISICA = { id: id(501), nome: 'Física' }
  const PERGUNTA_DA_RUBRICA = 'Quer que eu abra a ferramenta Rubrica? Você escreve lá o enunciado ou o tema e escolhe os níveis antes de gerar.'
  /** A turma com duas disciplinas dela: a da proposta é a do Assistente, e não a primeira da lista. */
  const DUAS_DISCIPLINAS: FakeResponse = { status: 200, corpo: { itens: [vinculo(1), { id: id(402), turma: TURMA_A, disciplina: FISICA, estado: 'confirmado' }] } }
  const propostaDeRubrica = (n: number) => ({ id: id(n), criadaEm: '2026-10-05T13:00:05.000Z', autor: 'agente', tipo: 'proposta_de_ferramenta', texto: PERGUNTA_DA_RUBRICA, proposta: { ferramenta: 'rubrica', parametros: { turmaId: TURMA_A.id, disciplinaId: FISICA.id } } })
  const PEDIDO_DE_RUBRICA = 'me dá critérios pra uma questão sobre a queda livre'

  it('as duas opções têm o mesmo peso, e o sim abre o cartão vazio com a turma e a disciplina da proposta, que ela pode trocar, sem pedido nenhum', async () => {
    const rede = fakeNetwork()
    instalar(rede, { conversa: conversaCom([dela(1, PEDIDO_DE_RUBRICA), propostaDeRubrica(2)]), vinculos: DUAS_DISCIPLINAS })
    montar()
    await caixa()
    const escolha = await screen.findByRole('group', { name: PERGUNTA_DA_RUBRICA })
    const [usar, soConversar] = within(escolha).getAllByRole('button') as HTMLButtonElement[]
    expect(usar?.textContent).toContain('Usar a ferramenta Rubrica')
    expect(usar?.textContent).toContain('cita a página quando houver')
    expect(soConversar?.textContent).toContain('Só conversar')
    expect(soConversar?.textContent).toContain('Sigo aqui, sem abrir; a rubrica só se monta na ferramenta.')
    expect(usar?.className).toBe(soConversar?.className)
    expect(cartoes()).toHaveLength(0)

    await userEvent.setup().click(usar as HTMLButtonElement)
    await waitFor(() => expect(cartoes()).toHaveLength(1))
    expect(cartaoDaConversa(C).read()).toStrictEqual({ ferramenta: 'rubrica', iniciais: { turma: `${TURMA_A.id}:${FISICA.id}` } })
    const enunciado = (await screen.findByLabelText(/Enunciado da questão/)) as HTMLTextAreaElement
    expect(enunciado.value).toBe('')
    const turma = screen.getByLabelText(/^Turma e disciplina/, { selector: '[data-campo="turma"] select' }) as HTMLSelectElement
    expect(turma.value).toBe(`${TURMA_A.id}:${FISICA.id}`)
    await userEvent.setup().selectOptions(turma, VALOR_DA_TURMA_A)
    expect(turma.value).toBe(VALOR_DA_TURMA_A)
    expect(chamadasA(rede, '/v1/assistente/mensagens')).toHaveLength(0)
  })
})

describe('sem material da série (RF8)', () => {
  const FISICA = { id: id(501), nome: 'Física' }
  const DUAS_DISCIPLINAS: FakeResponse = { status: 200, corpo: { itens: [vinculo(1), { id: id(402), turma: TURMA_A, disciplina: FISICA, estado: 'confirmado' }] } }

  /** Manda um pedido pela caixa, com a API recusando com o código dado. */
  async function recusado(codigo: string, vinculos: FakeResponse = UMA_TURMA) {
    const rede = fakeNetwork()
    instalar(rede, { vinculos, mensagens: erro(422, codigo) })
    montar()
    const usuario = userEvent.setup()
    await usuario.type(await caixa(), 'me dá critérios pra uma questão sobre a queda livre')
    await usuario.click(within(barra()).getByRole('button', { name: 'Enviar' }))
    await within(conversa()).findByRole('alert')
    return { rede, usuario }
  }

  it('abaixo da recusa, a linha e o botão abrem o cartão Rubrica vazio, com a turma e a disciplina do pedido recusado, sem pedido nenhum', async () => {
    CONTEXTO_ESCOLHIDO.guardar(`${TURMA_A.id}:${FISICA.id}`)
    const { rede, usuario } = await recusado('SEM_MATERIAL_DA_SERIE', DUAS_DISCIPLINAS)
    expect(within(conversa()).getByRole('alert').textContent).toBe('Peça à coordenação o material desta série.')
    expect(within(conversa()).getByText('A rubrica não depende do material.')).toBeTruthy()
    // Ela troca a disciplina na caixa depois da recusa: o cartão é o do pedido, e não o do que a caixa mostra agora.
    act(() => CONTEXTO_ESCOLHIDO.guardar(VALOR_DA_TURMA_A))
    await usuario.click(within(conversa()).getByRole('button', { name: 'Abrir a rubrica' }))
    await waitFor(() => expect(cartoes()).toHaveLength(1))
    expect(cartaoDaConversa(C).read()).toStrictEqual({ ferramenta: 'rubrica', iniciais: { turma: `${TURMA_A.id}:${FISICA.id}` } })
    expect(((await screen.findByLabelText(/Enunciado da questão/)) as HTMLTextAreaElement).value).toBe('')
    expect(chamadasA(rede, '/v1/assistente/mensagens')).toHaveLength(1)
    expect(chamadasA(rede, '/v1/ferramentas/rubrica/gerar')).toHaveLength(0)
  })

  it('outra recusa não traz a linha nem o botão', async () => {
    await recusado('TEMA_FORA_DO_MATERIAL')
    expect(within(conversa()).queryByText('A rubrica não depende do material.')).toBeNull()
    expect(within(conversa()).queryByRole('button', { name: 'Abrir a rubrica' })).toBeNull()
  })
})

describe('a Adaptação', () => {
  it('o cartão da Adaptação abre pelo menu sem o texto da caixa (D35, D67): ele não chega ao cartão por caminho nenhum', async () => {
    const rede = fakeNetwork()
    instalar(rede)
    montar()
    const usuario = userEvent.setup()
    await usuario.type(await caixa(), 'prova adaptada para um aluno com laudo')
    await usuario.click(within(barra()).getByRole('button', { name: 'Ferramenta' }))
    await usuario.click(await screen.findByRole('menuitemradio', { name: /Adaptação/ }))
    await waitFor(() => expect(cartoes()).toHaveLength(1))
    expect(cartaoDaConversa(C).read()).toEqual({ ferramenta: 'adaptacao', iniciais: {} })
    const cartao = document.querySelector('[data-cartao-de-ferramenta="adaptacao"]') as HTMLElement
    expect(cartao.textContent).not.toContain('laudo')
    expect(within(cartao).queryAllByRole('textbox')).toHaveLength(0)
    expect(JSON.stringify(rede.chamadas)).not.toContain('laudo')
    expect(chamadasA(rede, '/v1/assistente/mensagens')).toHaveLength(0)
  })
})

describe('a Rubrica pelo menu', () => {
  it('o cartão da Rubrica abre pelo menu só com a turma: o que está na caixa não vira enunciado nem vai ao Assistente (RF3)', async () => {
    const rede = fakeNetwork()
    instalar(rede)
    montar()
    const usuario = userEvent.setup()
    await usuario.type(await caixa(), 'corrija a redação do meu aluno')
    await usuario.click(within(barra()).getByRole('button', { name: 'Ferramenta' }))
    await usuario.click(await screen.findByRole('menuitemradio', { name: /Rubrica/ }))
    await waitFor(() => expect(cartoes()).toHaveLength(1))
    const aberto = cartaoDaConversa(C).read()
    expect(aberto?.ferramenta).toBe('rubrica')
    expect(Object.keys(aberto?.iniciais ?? {}).filter((chave) => chave !== 'turma')).toEqual([])
    const enunciado = await screen.findByLabelText(/Enunciado da questão/)
    expect((enunciado as HTMLTextAreaElement).value).toBe('')
    expect(chamadasA(rede, '/v1/assistente/mensagens')).toHaveLength(0)
  })
})

describe('o cartão que abre é mostrado pelo começo (regra 50, item 11)', () => {
  /** Cada rolagem pedida: o alvo e onde ele para na janela. O original do `jsdom` volta no `afterEach` do arquivo. */
  function anotarRolagens(): { alvo: Element; bloco: ScrollLogicalPosition | undefined }[] {
    const rolagens: { alvo: Element; bloco: ScrollLogicalPosition | undefined }[] = []
    Element.prototype.scrollIntoView = function (this: Element, opcoes?: boolean | ScrollIntoViewOptions) {
      rolagens.push({ alvo: this, bloco: typeof opcoes === 'object' ? opcoes.block : undefined })
    }
    return rolagens
  }

  it('aberto pelo menu, a tela para no começo do cartão, e o foco não a rola de novo; fechado, nada rola', async () => {
    const rolagens = anotarRolagens()
    const rede = fakeNetwork()
    instalar(rede, { conversa: conversaCom([dela(1, 'o que é mol?'), doAgente(2, 'É uma quantidade de matéria.')]) })
    montar()
    const usuario = userEvent.setup()
    await caixa()
    await usuario.click(within(barra()).getByRole('button', { name: 'Ferramenta' }))
    const focar = vi.spyOn(HTMLElement.prototype, 'focus')
    await usuario.click(await screen.findByRole('menuitemradio', { name: /Rubrica/ }))
    const regiao = await screen.findByRole('region', { name: 'Ferramenta Rubrica' })
    await waitFor(() => expect(document.activeElement).toBe(regiao))
    expect(rolagens.at(-1)).toEqual({ alvo: regiao, bloco: 'start' })
    expect(focar.mock.calls.filter((_chamada, indice) => focar.mock.contexts[indice] === regiao)).toEqual([[{ preventScroll: true }]])
    focar.mockRestore()

    const antes = rolagens.length
    await usuario.click(await within(regiao).findByRole('button', { name: 'Cancelar' }))
    await waitFor(() => expect(cartoes()).toHaveLength(0))
    expect(rolagens).toHaveLength(antes)
  })

  it('quem chega com o cartão já pedido vê o começo dele também depois de a conversa ser lida', async () => {
    const rolagens = anotarRolagens()
    const rede = fakeNetwork()
    instalar(rede, { conversa: conversaCom([dela(1, 'o que é mol?'), doAgente(2, 'É uma quantidade de matéria.')]) })
    cartaoDaConversa(C).guardar({ ferramenta: 'rubrica', iniciais: { turma: VALOR_DA_TURMA_A } })
    montar()
    const regiao = await screen.findByRole('region', { name: 'Ferramenta Rubrica' })
    await waitFor(() => expect(document.activeElement).toBe(regiao))
    expect(rolagens.at(-1)).toEqual({ alvo: regiao, bloco: 'start' })
  })
})

describe('a IA se identifica', () => {
  it('cada resposta do Assistente tem o nome da função e o selo "IA" no mesmo bloco, a pergunta da D18 inclusive', async () => {
    const rede = fakeNetwork()
    instalar(rede, { conversa: conversaCom([dela(1, 'o que é reagente limitante?'), doAgente(2, 'O reagente limitante é o que acaba primeiro.'), dela(3, PEDIDO_DELA), proposta(4)]) })
    montar()
    await caixa()
    await waitFor(() => expect(within(conversa()).getAllByRole('article')).toHaveLength(4))
    const falas = within(conversa()).getAllByRole('article')
    const doAssistente = falas.filter((fala) => fala.querySelector('[data-assinatura]') !== null)
    expect(doAssistente).toHaveLength(2)
    for (const fala of doAssistente) {
      const assinaturas = fala.querySelectorAll('[data-assinatura]')
      expect(assinaturas).toHaveLength(1)
      const assinatura = assinaturas[0] as HTMLElement
      expect(within(assinatura).getByText('Assistente de ensino')).toBeTruthy()
      expect(assinatura.querySelectorAll('[data-selo-ia]')).toHaveLength(1)
    }
    // A fala dela não tem assinatura: só a IA assina.
    expect(falas.filter((fala) => fala.querySelector('[data-assinatura]') === null)).toHaveLength(2)
  })

  it('o cartão da ferramenta tem o ícone ilustrado e o nome da ferramenta no cabeçalho, dentro de uma região com o nome dela', async () => {
    const rede = fakeNetwork()
    instalar(rede)
    cartaoDaConversa(C).guardar({ ferramenta: 'plano_de_aula', iniciais: { turma: VALOR_DA_TURMA_A, tema: 'Estequiometria' } })
    montar()
    const regiao = await screen.findByRole('region', { name: 'Ferramenta Plano de aula' })
    const titulo = await within(regiao).findByRole('heading', { level: 2, name: 'Plano de aula' })
    const icone = titulo.querySelector('[data-icone-de-ferramenta="plano_de_aula"]')
    expect(icone).not.toBeNull()
    expect(icone?.getAttribute('width')).toBe('32')
    // O cartão está na conversa, e é o único cartão da tela.
    expect(conversa().contains(regiao)).toBe(true)
    expect(cartoes()).toHaveLength(1)
  })
})

describe('o foco acompanha a professora (regra 50, item 11)', () => {
  it('o cartão que abre recebe o foco, "Cancelar" o fecha e devolve o foco à caixa de pedido', async () => {
    const rede = fakeNetwork()
    instalar(rede, { conversa: conversaCom(CONVERSA_COM_PERGUNTA) })
    montar()
    await caixa()
    await waitFor(() => expect(document.querySelector('[data-escolha="aberta"]')).not.toBeNull())
    const usuario = userEvent.setup()
    await usuario.click(within(pergunta()).getByRole('button', { name: /Usar a ferramenta Atividade/ }))
    const regiao = await screen.findByRole('region', { name: 'Ferramenta Atividade' })
    await waitFor(() => expect(document.activeElement).toBe(regiao))
    // Com o cartão aberto, a ação da tela é a dele: a caixa espera.
    expect(((await caixa()) as HTMLTextAreaElement).disabled).toBe(true)
    await usuario.click(within(regiao).getByRole('button', { name: 'Cancelar' }))
    await waitFor(() => expect(cartoes()).toHaveLength(0))
    const campo = (await caixa()) as HTMLTextAreaElement
    expect(campo.disabled).toBe(false)
    await waitFor(() => expect(document.activeElement).toBe(campo))
  })

  it('quem chega à conversa com o pedido no ar continua na caixa, pronta para o pedido seguinte', async () => {
    const rede = fakeNetwork()
    instalar(rede)
    const pedido: PedidoDaConversa = { texto: PEDIDO_DELA, turmaId: TURMA_A.id, disciplinaId: QUIMICA.id }
    const noAr: CicloDeExecucao<PedidoDaConversa> = { etapa: 'esperando', pedido, chaveEnvio: 'chave-1', desde: Date.now(), execucaoId: id(950) }
    cicloDaConversa(C).guardar(noAr)
    montar()
    const campo = await caixa()
    await waitFor(() => expect(document.activeElement).toBe(campo))
    // O pedido que saiu da Home aparece na hora, com o "pensando".
    expect(await within(conversa()).findByText(PEDIDO_DELA)).toBeTruthy()
    expect(conversa().querySelector('[data-pensando]')).not.toBeNull()
  })

  it('o pedido enviado da própria conversa deixa o foco na caixa, limpa e pronta', async () => {
    const rede = fakeNetwork()
    instalar(rede)
    montar()
    const usuario = userEvent.setup()
    const campo = (await caixa()) as HTMLTextAreaElement
    await usuario.type(campo, 'o que é mol?')
    await usuario.click(screen.getByRole('button', { name: 'Enviar' }))
    await waitFor(() => expect(chamadasA(rede, '/v1/assistente/mensagens')).toHaveLength(1))
    expect(campo.value).toBe('')
    await waitFor(() => expect(document.activeElement).toBe(campo))
  })
})

describe('o pedido do Início, antes e depois do `202` (5.0)', () => {
  const DO_INICIO: PedidoDaConversa = { texto: 'o que é mol?', turmaId: TURMA_A.id, disciplinaId: QUIMICA.id }

  it('o `202` troca o endereço sem entrada nova no histórico, e o campo da caixa é o mesmo, com o foco', async () => {
    const rede = fakeNetwork()
    const presas = respostasPresas()
    instalar(rede, { mensagens: presas.resposta })
    const localizacao = montar(PROFESSOR_ROUTES.novaConversa)
    await escrever(DO_INICIO.texto)
    expect(localizacao.history).toEqual([PROFESSOR_ROUTES.novaConversa, PROFESSOR_ROUTES.conversa])
    const campo = await caixa()
    await waitFor(() => expect(document.activeElement).toBe(campo))
    expect(conversa().querySelector('[data-pensando]')).not.toBeNull()
    // A que não nasceu não tem o que ler, nem o que carregar.
    expect(screen.queryByText('Carregando a conversa…')).toBeNull()
    expect(rede.chamadas.filter((chamada) => chamada.caminho.startsWith('/v1/assistente/conversas/'))).toHaveLength(0)

    act(() => presas.liberar[0]?.(aceito(A)))
    await waitFor(() => expect(localizacao.history).toEqual([PROFESSOR_ROUTES.novaConversa, caminhoDaConversaDoProfessor(A)]))
    expect(await caixa()).toBe(campo)
    expect(document.activeElement).toBe(campo)
    expect(within(conversa()).getByText(DO_INICIO.texto)).toBeTruthy()
    expect(conversa().querySelector('[data-pensando]')).not.toBeNull()
    expect(screen.queryByText('Carregando a conversa…')).toBeNull()
    expect(cicloDaConversa(CONVERSA_NOVA).read()).toBeUndefined()

    // A marca do nascimento vale uma vez: `/conversa` de novo, sem pedido nem cartão, é o Início.
    localizacao.ir(PROFESSOR_ROUTES.conversa)
    await waitFor(() => expect(localizacao.history.at(-1)).toBe(PROFESSOR_ROUTES.novaConversa))
  })

  it('o cartão aberto em `/conversa` enquanto o pedido espera o `202` passa com ele à conversa que nasce, sem remontar, com o enunciado digitado', async () => {
    const rede = fakeNetwork()
    const presas = respostasPresas()
    instalar(rede, { mensagens: presas.resposta })
    rede.responderPor('/v1/ferramentas/rubrica/gerar', { status: 202, corpo: { execucaoId: id(952) } })
    const corpos = corposEnviados('/v1/ferramentas/rubrica/gerar')
    const localizacao = montar(PROFESSOR_ROUTES.novaConversa)
    await escrever(DO_INICIO.texto)
    const usuario = userEvent.setup()
    await usuario.click(await within(barra()).findByRole('button', { name: 'Ferramenta' }))
    await usuario.click(await screen.findByRole('menuitemradio', { name: /Rubrica/ }))
    const regiao = await screen.findByRole('region', { name: 'Ferramenta Rubrica' })
    const enunciado = (await screen.findByLabelText(/Enunciado da questão/)) as HTMLTextAreaElement
    await usuario.type(enunciado, 'Explique o que é o reagente limitante.')
    const rolagens: unknown[] = []
    Element.prototype.scrollIntoView = (opcoes?: unknown) => void rolagens.push(opcoes)
    // A linha do cartão que segura o endereço não passa pela tela, nem por um desenho.
    let linhaPassou = false
    const observador = new MutationObserver((registros) => {
      const entraram = registros.flatMap((registro) => [...registro.addedNodes])
      linhaPassou ||= entraram.some((no) => no instanceof HTMLElement && (no.matches('[data-conversa-do-pedido]') || no.querySelector('[data-conversa-do-pedido]') !== null))
    })
    observador.observe(document.body, { childList: true, subtree: true })

    act(() => presas.liberar[0]?.(aceito(A)))
    await waitFor(() => expect(localizacao.history).toEqual([PROFESSOR_ROUTES.novaConversa, caminhoDaConversaDoProfessor(A)]))
    expect(screen.getByRole('region', { name: 'Ferramenta Rubrica' })).toBe(regiao)
    expect(screen.getByLabelText(/Enunciado da questão/)).toBe(enunciado)
    expect(enunciado.value).toBe('Explique o que é o reagente limitante.')
    // Quem está no cartão não é levada ao fim da conversa pelo `202`, e o foco não sai do campo.
    expect(document.activeElement).toBe(enunciado)
    expect(rolagens).toEqual([])
    observador.disconnect()
    expect(linhaPassou).toBe(false)
    expect(cartaoDaConversa(CONVERSA_NOVA).read()).toBeUndefined()
    // E o que ele gerar daqui em diante é da conversa que nasceu.
    await usuario.click(screen.getByRole('button', { name: 'Gerar rubrica' }))
    await waitFor(() => expect(corpos).toHaveLength(1))
    expect(corpos[0]?.['conversaId']).toBe(A)
    localizacao.ir(PROFESSOR_ROUTES.novaConversa)
    await caixa()
    expect(screen.queryByRole('link', { name: 'Voltar ao pedido' })).toBeNull()
  })

  it('o tema digitado na Atividade continua quando o cartão sem gerar passa à conversa que nasce', async () => {
    const rede = fakeNetwork()
    const presas = respostasPresas()
    instalar(rede, { mensagens: presas.resposta })
    const corpos = corposEnviados(GERAR_ATIVIDADE)
    const localizacao = montar(PROFESSOR_ROUTES.novaConversa)
    await escrever(DO_INICIO.texto)
    await caixa()
    act(() => openCartaoNaConversa(CONVERSA_NOVA, CARTAO_DE_ATIVIDADE))
    const usuario = userEvent.setup()
    const tema = (await screen.findByLabelText(/Tema/)) as HTMLInputElement
    await usuario.clear(tema)
    await usuario.type(tema, 'Reagente limitante')

    act(() => presas.liberar[0]?.(aceito(A)))
    await waitFor(() => expect(localizacao.history.at(-1)).toBe(caminhoDaConversaDoProfessor(A)))
    expect(screen.getByLabelText(/Tema/)).toBe(tema)
    expect(tema.value).toBe('Reagente limitante')
    await usuario.click(screen.getByRole('button', { name: 'Gerar atividade' }))
    await waitFor(() => expect(corpos).toHaveLength(1))
    expect(corpos[0]).toMatchObject({ conversaId: A, tema: 'Reagente limitante' })
  })

  const LINHA = 'O pedido que você enviou abriu uma conversa, e a resposta aparece nela.'
  const linkDoPedido = () => screen.queryByRole('link', { name: 'Abrir a conversa do pedido' })
  const execucaoDoCartao = (estado: 'concluida' | 'falhou'): FakeResponse => ({
    status: 200,
    corpo: { id: id(951), tarefa: 'gerar_atividade_objetiva', estado, resultado: estado === 'concluida' ? { tipo: 'artefato', artefatoId: ATIVIDADE.id, entregaId: null } : null, erro: estado === 'falhou' ? 'IA_INDISPONIVEL' : null },
  })

  /** Em `/conversa`, com o pedido no ar e o cartão de atividade que já mandou gerar. `nascer` solta o `202`. */
  async function comOCartaoGerando(quem: Quem = {}) {
    const rede = fakeNetwork()
    const presas = respostasPresas()
    instalar(rede, { mensagens: presas.resposta, ...quem })
    const corpos = corposEnviados(GERAR_ATIVIDADE)
    const localizacao = montar(PROFESSOR_ROUTES.novaConversa)
    await escrever(DO_INICIO.texto)
    await caixa()
    act(() => openCartaoNaConversa(CONVERSA_NOVA, CARTAO_DE_ATIVIDADE))
    const usuario = userEvent.setup()
    await usuario.click(await screen.findByRole('button', { name: 'Gerar atividade' }))
    await waitFor(() => expect(geracaoDe(CONVERSA_NOVA).read()?.etapa).not.toBe('enviando'))
    const nascer = (conversaId: string = A, pedido = 0) => act(async () => presas.liberar[pedido]?.(aceito(conversaId)))
    return { rede, presas, corpos, usuario, localizacao, nascer }
  }

  it('o cartão que já mandou gerar em `/conversa` segura o endereço quando a conversa nasce: a linha e o link no lugar do pedido e do "pensando"', async () => {
    const { corpos, usuario, localizacao, nascer } = await comOCartaoGerando()
    expect(corpos[0]).not.toHaveProperty('conversaId')
    const regiao = screen.getByRole('region', { name: 'Ferramenta Atividade' })
    const foco = document.activeElement
    expect(regiao.contains(foco)).toBe(true)
    expect(screen.queryByText(LINHA)).toBeNull()

    await nascer()
    expect(await screen.findByText(LINHA)).toBeTruthy()
    expect(localizacao.history).toEqual([PROFESSOR_ROUTES.novaConversa, PROFESSOR_ROUTES.conversa])
    expect(screen.getByRole('region', { name: 'Ferramenta Atividade' })).toBe(regiao)
    expect(gerando()).not.toBeNull()
    expect(document.activeElement).toBe(foco)
    expect(conversa().querySelector('[data-pensando]')).toBeNull()
    expect(conversa().textContent).not.toContain(DO_INICIO.texto)
    // Sem assinatura de agente: quem fala é a tela.
    const linha = screen.getByText(LINHA).parentElement as HTMLElement
    expect(linha.closest('article')).toBeNull()
    expect(linha.textContent).toBe(`${LINHA}Abrir a conversa do pedido`)
    expect(linkDoPedido()?.getAttribute('href')).toBe(caminhoDaConversaDoProfessor(A))

    await usuario.click(linkDoPedido() as HTMLElement)
    expect(localizacao.history).toEqual([PROFESSOR_ROUTES.novaConversa, PROFESSOR_ROUTES.conversa, caminhoDaConversaDoProfessor(A)])
    expect(await within(conversa()).findByText(DO_INICIO.texto)).toBeTruthy()
    expect(screen.queryByText(LINHA)).toBeNull()
    expect(cartoes()).toHaveLength(0)
  })

  it.each([
    ['com o resultado no cartão', 'concluida'],
    ['com a geração em falha', 'falhou'],
  ] as const)('o `202` que chega %s não troca o endereço', async (_qual, estado) => {
    const { localizacao, nascer } = await comOCartaoGerando({ execucao: execucaoDoCartao(estado) })
    await waitFor(() => expect(geracaoDe(CONVERSA_NOVA).read()?.etapa).toBe(estado), { timeout: 5_000 })
    await nascer()
    expect(await screen.findByText(LINHA)).toBeTruthy()
    expect(localizacao.history.at(-1)).toBe(PROFESSOR_ROUTES.conversa)
    const regiao = screen.getByRole('region', { name: 'Ferramenta Atividade' })
    if (estado === 'falhou') expect(within(regiao).getByRole('button', { name: 'Tentar de novo' })).toBeTruthy()
    else expect(within(regiao).getByRole('button', { name: 'Editar os campos' })).toBeTruthy()
  })

  it('"Editar os campos" deixa a linha, e fechar o cartão leva à conversa que nasceu, no lugar de `/conversa`, com o foco na caixa', async () => {
    const { usuario, localizacao, nascer } = await comOCartaoGerando({ execucao: execucaoDoCartao('concluida') })
    await waitFor(() => expect(geracaoDe(CONVERSA_NOVA).read()?.etapa).toBe('concluida'), { timeout: 5_000 })
    await nascer()
    await usuario.click(await screen.findByRole('button', { name: 'Editar os campos' }))
    await screen.findByRole('button', { name: 'Gerar atividade' })
    expect(geracaoDe(CONVERSA_NOVA).read()).toBeUndefined()
    expect(screen.getByText(LINHA)).toBeTruthy()
    expect(localizacao.history.at(-1)).toBe(PROFESSOR_ROUTES.conversa)

    await usuario.click(screen.getByRole('button', { name: 'Cancelar' }))
    await waitFor(() => expect(localizacao.history).toEqual([PROFESSOR_ROUTES.novaConversa, caminhoDaConversaDoProfessor(A)]))
    const campo = await caixa()
    await waitFor(() => expect(document.activeElement).toBe(campo))
    expect(await within(conversa()).findByText(DO_INICIO.texto)).toBeTruthy()
    expect(cartoes()).toHaveLength(0)
    expect(screen.queryByText(LINHA)).toBeNull()
    expect(CONVERSA_NASCIDA.read()).toBeUndefined()
  })

  it('quem estava em Início quando o `202` chegou volta por "Voltar ao pedido" ao cartão, com a linha', async () => {
    const { usuario, localizacao, nascer } = await comOCartaoGerando()
    localizacao.ir(PROFESSOR_ROUTES.novaConversa)
    await caixa()
    await nascer()
    expect(localizacao.history.at(-1)).toBe(PROFESSOR_ROUTES.novaConversa)
    await usuario.click(await screen.findByRole('link', { name: 'Voltar ao pedido' }))
    expect(await screen.findByRole('region', { name: 'Ferramenta Atividade' })).toBeTruthy()
    expect(screen.getByText(LINHA)).toBeTruthy()
    expect(linkDoPedido()?.getAttribute('href')).toBe(caminhoDaConversaDoProfessor(A))
    expect(localizacao.history.at(-1)).toBe(PROFESSOR_ROUTES.conversa)
  })

  it.each([
    ['um pedido novo', () => escrever('segundo pedido sintético'), undefined],
    [
      'outro cartão',
      async () => {
        const usuario = userEvent.setup()
        await usuario.click(within(barra()).getByRole('button', { name: 'Ferramenta' }))
        await usuario.click(await screen.findByRole('menuitemradio', { name: /Rubrica/ }))
      },
      'Ferramenta Rubrica',
    ],
  ])('com a linha à vista, %s a tira', async (_qual, agir, cartao) => {
    const { localizacao, nascer } = await comOCartaoGerando({ execucao: execucaoDoCartao('concluida') })
    await nascer()
    expect(await screen.findByText(LINHA)).toBeTruthy()
    await waitFor(async () => expect(((await caixa()) as HTMLTextAreaElement).disabled).toBe(false), { timeout: 5_000 })

    await agir()
    await waitFor(() => expect(screen.queryByText(LINHA)).toBeNull())
    if (cartao !== undefined) expect(screen.getByRole('region', { name: cartao })).toBeTruthy()
    else expect(await within(conversa()).findByText('segundo pedido sintético')).toBeTruthy()
    expect(localizacao.history.at(-1)).toBe(PROFESSOR_ROUTES.conversa)
  })

  it('apagar a conversa do pedido tira a linha do cartão que ficou; apagar outra a mantém', async () => {
    const { usuario, localizacao, nascer } = await comOCartaoGerando()
    await nascer()
    expect(await screen.findByText(LINHA)).toBeTruthy()
    // Pela tela: abre a conversa, confirma o "Apagar" e volta ao cartão, que ficou em `/conversa`.
    const apagarEVoltar = async (conversaId: string) => {
      localizacao.ir(caminhoDaConversaDoProfessor(conversaId))
      await usuario.click(await screen.findByRole('button', { name: 'Apagar' }))
      await usuario.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: /^Apaga/ }))
      await screen.findByText('Conversa apagada.')
      localizacao.ir(PROFESSOR_ROUTES.conversa)
      expect(await screen.findByRole('region', { name: 'Ferramenta Atividade' })).toBeTruthy()
    }
    await apagarEVoltar(B)
    expect(screen.getByText(LINHA)).toBeTruthy()
    await apagarEVoltar(A)
    expect(screen.queryByText(LINHA)).toBeNull()
  })

  it.each([
    ['na conversa do pedido', A],
    ['numa terceira conversa', B],
  ])('com a linha em `/conversa`, um pedido %s não a tira', async (_qual, outra) => {
    const { rede, localizacao, nascer } = await comOCartaoGerando({ execucao: execucaoDoCartao('concluida') })
    await nascer()
    expect(await screen.findByText(LINHA)).toBeTruthy()

    localizacao.ir(caminhoDaConversaDoProfessor(outra))
    await screen.findByRole('button', { name: 'Enviar' })
    // Na conversa do pedido, a resposta dele já chegou: sem isso a caixa de lá não manda outro.
    act(() => cicloDaConversa(outra).guardar(undefined))
    await escrever('pedido sintético de outra conversa')
    await waitFor(() => expect(chamadasA(rede, '/v1/assistente/mensagens')).toHaveLength(2))
    localizacao.ir(PROFESSOR_ROUTES.conversa)
    expect(await screen.findByRole('region', { name: 'Ferramenta Atividade' })).toBeTruthy()
    expect(screen.getByText(LINHA)).toBeTruthy()
    expect(linkDoPedido()?.getAttribute('href')).toBe(caminhoDaConversaDoProfessor(A))
  })

  it.each([
    ['na conversa do pedido', A],
    ['numa terceira conversa', B],
  ])('com a linha em `/conversa`, outro cartão %s não a tira', async (_qual, outra) => {
    const { usuario, localizacao, nascer } = await comOCartaoGerando({ execucao: execucaoDoCartao('concluida') })
    await nascer()
    expect(await screen.findByText(LINHA)).toBeTruthy()

    localizacao.ir(caminhoDaConversaDoProfessor(outra))
    await screen.findByRole('button', { name: 'Enviar' })
    await usuario.click(within(barra()).getByRole('button', { name: 'Ferramenta' }))
    await usuario.click(await screen.findByRole('menuitemradio', { name: /Rubrica/ }))
    expect(await screen.findByRole('region', { name: 'Ferramenta Rubrica' })).toBeTruthy()
    localizacao.ir(PROFESSOR_ROUTES.conversa)
    expect(await screen.findByRole('region', { name: 'Ferramenta Atividade' })).toBeTruthy()
    expect(screen.getByText(LINHA)).toBeTruthy()
    expect(linkDoPedido()?.getAttribute('href')).toBe(caminhoDaConversaDoProfessor(A))
  })

  it.each([
    ['em que ela mexeu não traz nem o texto nem a frase', '{Backspace}', '', undefined],
    ['em que ela não mexeu traz o texto e a frase', '', 'a'.repeat(600), MENSAGENS_DE_ERRO.MENSAGEM_LONGA_DEMAIS],
  ] as const)('a conversa que nasce ao fechar o cartão, sem remontar a tela: a recusa dela %s', async (_qual, tecla, texto, frase) => {
    const { rede, presas, usuario, localizacao, nascer } = await comOCartaoGerando({ execucao: execucaoDoCartao('concluida') })
    await nascer()
    await usuario.click(await screen.findByRole('link', { name: 'Abrir a conversa do pedido' }))
    await screen.findByRole('button', { name: 'Enviar' })
    // Em A, a resposta do primeiro pedido já chegou, e o segundo é recusado por tamanho.
    act(() => cicloDaConversa(A).guardar(undefined))
    await usuario.click(await caixa())
    await usuario.paste('a'.repeat(600))
    await usuario.click(screen.getByRole('button', { name: 'Enviar' }))
    await waitFor(() => expect(chamadasA(rede, '/v1/assistente/mensagens')).toHaveLength(2))
    await act(async () => presas.liberar[1]?.(erro(422, 'MENSAGEM_LONGA_DEMAIS')))
    await waitFor(async () => expect(((await caixa()) as HTMLTextAreaElement).value).toBe('a'.repeat(600)))
    if (tecla !== '') await usuario.type(await caixa(), tecla)

    localizacao.ir(PROFESSOR_ROUTES.conversa)
    await usuario.click(await screen.findByRole('button', { name: 'Editar os campos' }))
    await usuario.click(await screen.findByRole('button', { name: 'Cancelar' }))
    await waitFor(() => expect(localizacao.history.at(-1)).toBe(caminhoDaConversaDoProfessor(A)))
    await waitFor(async () => expect(((await caixa()) as HTMLTextAreaElement).value).toBe(texto))
    expect(document.querySelector('[data-falha-do-pedido]')?.textContent).toBe(frase)
  })

  it('o pedido enviado com o cartão preso e já pronto vai sem `conversaId`, abre outra conversa e fecha o cartão', async () => {
    const { rede, localizacao, nascer } = await comOCartaoGerando({ execucao: execucaoDoCartao('concluida') })
    const mensagens = corposEnviados()
    await nascer()
    expect(await screen.findByText(LINHA)).toBeTruthy()
    await waitFor(async () => expect(((await caixa()) as HTMLTextAreaElement).disabled).toBe(false), { timeout: 5_000 })

    await escrever('segundo pedido sintético')
    await waitFor(() => expect(chamadasA(rede, '/v1/assistente/mensagens')).toHaveLength(2))
    expect(mensagens[0]).not.toHaveProperty('conversaId')
    expect(cartoes()).toHaveLength(0)
    await nascer(B, 1)
    await waitFor(() => expect(localizacao.history.at(-1)).toBe(caminhoDaConversaDoProfessor(B)))
    expect(screen.queryByText(LINHA)).toBeNull()
  })

  it('o pedido enviado do Início fecha o cartão que esperava em `/conversa`', async () => {
    const rede = fakeNetwork()
    instalar(rede, { mensagens: respostasPresas().resposta })
    cartaoDaConversa(CONVERSA_NOVA).guardar({ ferramenta: 'rubrica', iniciais: { turma: VALOR_DA_TURMA_A } })
    const localizacao = montar(PROFESSOR_ROUTES.novaConversa)
    await escrever(DO_INICIO.texto)
    await waitFor(() => expect(localizacao.history.at(-1)).toBe(PROFESSOR_ROUTES.conversa))
    expect(await within(conversa()).findByText(DO_INICIO.texto)).toBeTruthy()
    expect(cartoes()).toHaveLength(0)
  })

  it('recusado com `NAO_ENCONTRADO` antes de haver conversa: a frase, sem leitura nenhuma', async () => {
    const rede = fakeNetwork()
    instalar(rede, { mensagens: NAO_ENCONTRADO })
    montar(PROFESSOR_ROUTES.novaConversa)
    await escrever(DO_INICIO.texto)
    expect((await screen.findByRole('alert')).textContent).toBe(MENSAGENS_DE_ERRO.NAO_ENCONTRADO)
    expect(rede.chamadas.filter((chamada) => chamada.caminho.startsWith('/v1/assistente/conversas/'))).toHaveLength(0)
    expect(screen.queryByText('Esta conversa não existe mais.')).toBeNull()
  })

  it.each(['o do primeiro pedido', 'o do segundo pedido'])('segundo pedido antes do `202`, e chega primeiro o `202` %s: o primeiro não toma o lugar do segundo', async (primeiroAChegar) => {
    const rede = fakeNetwork()
    const presas = respostasPresas()
    instalar(rede, { mensagens: presas.resposta })
    const corpos = corposEnviados()
    const localizacao = montar(PROFESSOR_ROUTES.novaConversa)
    await escrever('primeiro pedido sintético')
    localizacao.ir(PROFESSOR_ROUTES.novaConversa)
    await escrever('segundo pedido sintético')
    await waitFor(() => expect(presas.liberar).toHaveLength(2))
    expect(corpos.map((corpo) => [corpo['texto'], corpo['conversaId']])).toEqual([
      ['primeiro pedido sintético', undefined],
      ['segundo pedido sintético', undefined],
    ])
    expect(corpos[0]?.['chaveEnvio']).not.toBe(corpos[1]?.['chaveEnvio'])

    const chegadas = [() => presas.liberar[0]?.(aceito(A, 950)), () => presas.liberar[1]?.(aceito(B, 951))]
    if (primeiroAChegar === 'o do segundo pedido') chegadas.reverse()
    for (const chegar of chegadas) await act(async () => chegar())

    await waitFor(() => expect(localizacao.history.at(-1)).toBe(caminhoDaConversaDoProfessor(B)))
    expect(localizacao.history).not.toContain(caminhoDaConversaDoProfessor(A))
    expect(await within(conversa()).findByText('segundo pedido sintético')).toBeTruthy()
    expect(document.body.textContent).not.toContain('primeiro pedido sintético')
    expect(cicloDaConversa(A).read()).toMatchObject({ etapa: 'esperando', execucaoId: id(950), pedido: { texto: 'primeiro pedido sintético' } })
    expect(cicloDaConversa(CONVERSA_NOVA).read()).toBeUndefined()
  })

  it('o `202` que chega depois de ela sair não muda o endereço, e o pedido passa à conversa que nasceu', async () => {
    const rede = fakeNetwork()
    const presas = respostasPresas()
    instalar(rede, { mensagens: presas.resposta })
    const localizacao = montar(PROFESSOR_ROUTES.novaConversa)
    await escrever(DO_INICIO.texto)
    localizacao.ir(PROFESSOR_ROUTES.novaConversa)
    expect(await screen.findByRole('link', { name: 'Voltar ao pedido' })).toBeTruthy()

    await act(async () => presas.liberar[0]?.(aceito(A)))
    await waitFor(() => expect(screen.queryByRole('link', { name: 'Voltar ao pedido' })).toBeNull())
    expect(localizacao.history.at(-1)).toBe(PROFESSOR_ROUTES.novaConversa)
    expect(cicloDaConversa(A).read()).toMatchObject({ etapa: 'esperando', execucaoId: id(950) })
  })

  it.each([
    ['um cartão aberto pelo atalho', async () => userEvent.setup().click(await screen.findByRole('button', { name: 'Rubrica' })), 'Ferramenta Rubrica'],
    ['um pedido novo', () => escrever('segundo pedido sintético'), undefined],
  ])('depois de o `202` chegar com ela fora, %s fica em `/conversa`, sem ser levado à conversa que nasceu', async (_qual, agir, cartao) => {
    const rede = fakeNetwork()
    const presas = respostasPresas()
    instalar(rede, { mensagens: presas.resposta })
    const localizacao = montar(PROFESSOR_ROUTES.novaConversa)
    await escrever(DO_INICIO.texto)
    localizacao.ir(PROFESSOR_ROUTES.novaConversa)
    await act(async () => presas.liberar[0]?.(aceito(A)))
    await waitFor(() => expect(screen.queryByRole('link', { name: 'Voltar ao pedido' })).toBeNull())

    await agir()
    expect(screen.queryByText('Carregando a conversa…')).toBeNull()
    if (cartao !== undefined) expect(await screen.findByRole('region', { name: cartao })).toBeTruthy()
    else expect(await within(conversa()).findByText('segundo pedido sintético')).toBeTruthy()
    expect(localizacao.history.at(-1)).toBe(PROFESSOR_ROUTES.conversa)
    expect(document.body.textContent).not.toContain(DO_INICIO.texto)
  })

  it('o `202` que chega depois de a sessão mudar não escreve nada na memória de quem vier depois', async () => {
    const rede = fakeNetwork()
    const presas = respostasPresas()
    instalar(rede, { mensagens: presas.resposta })
    const localizacao = montar(PROFESSOR_ROUTES.novaConversa)
    await escrever(DO_INICIO.texto)
    await waitFor(() => expect(presas.liberar).toHaveLength(1))
    act(() => trocasDeSessao.forEach((ouvinte) => ouvinte()))
    localizacao.ir(PROFESSOR_ROUTES.turmas)

    await act(async () => presas.liberar[0]?.(aceito(A)))
    await act(async () => new Promise((resolve) => setTimeout(resolve, 50)))
    expect(cicloDaConversa(A).read()).toBeUndefined()
    expect(CONVERSA_NASCIDA.read()).toBeUndefined()
  })

  it('o segundo toque no "Enviar" do Início não manda outro pedido', async () => {
    const rede = fakeNetwork()
    instalar(rede, { mensagens: respostasPresas().resposta })
    montar(PROFESSOR_ROUTES.novaConversa)
    const usuario = userEvent.setup()
    await usuario.type(await caixa(), DO_INICIO.texto)
    await usuario.dblClick(screen.getByRole('button', { name: 'Enviar' }))
    await waitFor(() => expect(conversa().querySelector('[data-pensando]')).not.toBeNull())
    expect(chamadasA(rede, '/v1/assistente/mensagens')).toHaveLength(1)
  })

  it('falha antes do `202`: o pedido à vista em `/conversa`, e "Tentar de novo" manda a mesma `chaveEnvio`, sem `conversaId`', async () => {
    const rede = fakeNetwork()
    let envios = 0
    instalar(rede, { mensagens: () => (++envios === 1 ? erro(503, 'IA_INDISPONIVEL') : aceito(B)) })
    const corpos = corposEnviados()
    const localizacao = montar(PROFESSOR_ROUTES.novaConversa)
    await escrever(DO_INICIO.texto)
    const repetir = await screen.findByRole('button', { name: 'Tentar de novo' })
    expect(localizacao.history.at(-1)).toBe(PROFESSOR_ROUTES.conversa)
    expect(within(conversa()).getByText(DO_INICIO.texto)).toBeTruthy()

    await userEvent.setup().click(repetir)
    await waitFor(() => expect(localizacao.history.at(-1)).toBe(caminhoDaConversaDoProfessor(B)))
    expect(corpos).toHaveLength(2)
    expect(corpos[1]?.['chaveEnvio']).toBe(corpos[0]?.['chaveEnvio'])
    expect(corpos[1]).not.toHaveProperty('conversaId')
  })

  it('falha depois do `202`: "Tentar de novo" continua na conversa dele, com chave nova, e nenhuma outra nasce', async () => {
    const rede = fakeNetwork()
    instalar(rede, { mensagens: aceito(B), execucao: { status: 200, corpo: { id: id(950), tarefa: 'propor_ferramenta', estado: 'falhou', resultado: null, erro: 'IA_INDISPONIVEL' } } })
    const corpos = corposEnviados()
    const localizacao = montar(PROFESSOR_ROUTES.novaConversa)
    await escrever(DO_INICIO.texto)
    const repetir = await screen.findByRole('button', { name: 'Tentar de novo' })
    expect(localizacao.history.at(-1)).toBe(caminhoDaConversaDoProfessor(B))

    await userEvent.setup().click(repetir)
    await waitFor(() => expect(corpos).toHaveLength(2))
    expect(corpos[1]?.['conversaId']).toBe(B)
    expect(corpos[1]?.['texto']).toBe(DO_INICIO.texto)
    expect(corpos[1]?.['chaveEnvio']).not.toBe(corpos[0]?.['chaveEnvio'])
    expect(localizacao.history).toEqual([PROFESSOR_ROUTES.novaConversa, caminhoDaConversaDoProfessor(B)])
  })

  it('a consulta da execução falha depois do `202`: "Tentar de novo" manda a mesma `chaveEnvio` e continua na conversa que nasceu', async () => {
    const rede = fakeNetwork()
    instalar(rede, { mensagens: aceito(B), execucao: erro(503, 'IA_INDISPONIVEL') })
    const corpos = corposEnviados()
    const localizacao = montar(PROFESSOR_ROUTES.novaConversa)
    await escrever(DO_INICIO.texto)
    const repetir = await screen.findByRole('button', { name: 'Tentar de novo' })
    expect(localizacao.history.at(-1)).toBe(caminhoDaConversaDoProfessor(B))

    await userEvent.setup().click(repetir)
    await waitFor(() => expect(corpos).toHaveLength(2))
    expect(corpos[1]?.['chaveEnvio']).toBe(corpos[0]?.['chaveEnvio'])
    expect(corpos[1]?.['texto']).toBe(DO_INICIO.texto)
    expect(within(conversa()).getByText(DO_INICIO.texto)).toBeTruthy()
    expect(localizacao.history).toEqual([PROFESSOR_ROUTES.novaConversa, caminhoDaConversaDoProfessor(B)])
  })

  it('quem volta ao pedido que falhou por "Voltar ao pedido" continua na caixa', async () => {
    const rede = fakeNetwork()
    instalar(rede, { mensagens: erro(503, 'IA_INDISPONIVEL') })
    const localizacao = montar(PROFESSOR_ROUTES.novaConversa)
    await escrever(DO_INICIO.texto)
    await screen.findByRole('button', { name: 'Tentar de novo' })
    localizacao.ir(PROFESSOR_ROUTES.novaConversa)
    await userEvent.setup().click(await screen.findByRole('link', { name: 'Voltar ao pedido' }))
    await screen.findByRole('button', { name: 'Tentar de novo' })
    const campo = await caixa()
    await waitFor(() => expect(document.activeElement).toBe(campo))
  })

  it('quem abre uma conversa sem pedido no ar nem falho não é levada à caixa', async () => {
    const rede = fakeNetwork()
    instalar(rede, { conversa: conversaCom([dela(1, PEDIDO_DELA)]) })
    montar()
    await screen.findByText(PEDIDO_DELA)
    await caixa()
    expect(document.activeElement).toBe(document.body)
  })

  it('com o pedido falho e o resultado de um cartão à vista, o foco fica no cartão', async () => {
    const rede = fakeNetwork()
    instalar(rede)
    cicloDaConversa(CONVERSA_NOVA).guardar({ etapa: 'falhou', pedido: DO_INICIO, chaveEnvio: 'chave-1', erro: 'IA_INDISPONIVEL' })
    cartaoDaConversa(CONVERSA_NOVA).guardar({ ferramenta: 'rubrica', iniciais: { turma: VALOR_DA_TURMA_A } })
    geracaoDaFerramenta('rubrica', CONVERSA_NOVA).guardar({ etapa: 'concluida', pedido: { ferramenta: 'rubrica', parametros: { turmaId: TURMA_A.id, disciplinaId: QUIMICA.id, formato: 'discursiva', enunciado: 'Explique o que é mol.', niveis: 3 } }, chaveEnvio: 'chave-2', execucaoId: id(951), resultado: { tipo: 'artefato', artefatoId: ATIVIDADE.id, entregaId: null } })
    montar(PROFESSOR_ROUTES.conversa)
    const cartao = await screen.findByRole('region', { name: 'Ferramenta Rubrica' })
    await caixa()
    await waitFor(() => expect(document.activeElement).toBe(cartao))
  })

  it('o "está demorando" conta de quando o pedido saiu, e não do `202`', async () => {
    const rede = fakeNetwork()
    const presas = respostasPresas()
    instalar(rede, { mensagens: presas.resposta })
    montar(PROFESSOR_ROUTES.novaConversa)
    const usuario = userEvent.setup()
    await usuario.type(await caixa(), DO_INICIO.texto)
    const enviar = screen.getByRole('button', { name: 'Enviar' })
    const demora = () => screen.queryByText(/Ainda preparando a resposta/)
    vi.useFakeTimers()
    try {
      fireEvent.click(enviar)
      await act(() => vi.advanceTimersByTimeAsync(LIMIAR_DA_DEMORA_MS - 5_000))
      // O `202` chega faltando 5 s para o limiar.
      await act(async () => {
        presas.liberar[0]?.(aceito(A))
        await vi.advanceTimersByTimeAsync(0)
      })
      expect(cicloDaConversa(A).read()?.etapa).toBe('esperando')
      await act(() => vi.advanceTimersByTimeAsync(4_999))
      expect(demora()).toBeNull()
      await act(() => vi.advanceTimersByTimeAsync(1))
      expect(demora()).not.toBeNull()
    } finally {
      vi.useRealTimers()
    }
  })

  it('o endereço `/conversa/nova` não alcança o pedido da conversa que não nasceu', async () => {
    const rede = fakeNetwork()
    instalar(rede, { conversa: () => new Promise<FakeResponse>(() => undefined) })
    cicloDaConversa(CONVERSA_NOVA).guardar({ etapa: 'esperando', pedido: DO_INICIO, chaveEnvio: 'chave-1', desde: Date.now(), execucaoId: id(950) })
    montar(caminhoDaConversaDoProfessor('nova'))
    expect(await screen.findByText('Carregando a conversa…')).toBeTruthy()
    expect(document.body.textContent).not.toContain(DO_INICIO.texto)
    cicloDaConversa('nova').guardar(undefined)
  })

  it('recusado antes do `202`, a conversa anterior volta pelo endereço dela como estava, sem pedido novo', async () => {
    const rede = fakeNetwork()
    instalar(rede, { conversa: (conversaId) => conversaCom([dela(1, 'PERGUNTA ANTIGA sobre mitose'), doAgente(2, 'RESPOSTA ANTIGA.')], conversaId), mensagens: erro(503, 'IA_INDISPONIVEL') })
    const localizacao = montar(caminhoDaConversaDoProfessor(A))
    await screen.findByText('PERGUNTA ANTIGA sobre mitose')
    localizacao.ir(PROFESSOR_ROUTES.novaConversa)
    await escrever(DO_INICIO.texto)
    await screen.findByRole('button', { name: 'Tentar de novo' })
    expect(document.body.textContent).not.toContain('PERGUNTA ANTIGA')

    localizacao.ir(caminhoDaConversaDoProfessor(A))
    expect(await screen.findByText('PERGUNTA ANTIGA sobre mitose')).toBeTruthy()
    expect(document.body.textContent).not.toContain(DO_INICIO.texto)
    expect(screen.queryByRole('button', { name: 'Tentar de novo' })).toBeNull()
    expect(chamadasA(rede, '/v1/assistente/mensagens')).toHaveLength(1)
  })
})

describe('o pedido escrito numa conversa (5.0)', () => {
  it('leva o `conversaId` do endereço com a conversa carregando e com a leitura em erro', async () => {
    const casos = [
      { rotulo: 'carregando', leitura: () => new Promise<FakeResponse>(() => undefined) },
      { rotulo: 'em erro', leitura: () => erro(429, 'LIMITE_EXCEDIDO') },
    ]
    for (const { rotulo, leitura } of casos) {
      const rede = fakeNetwork()
      instalar(rede, { conversa: leitura })
      const corpos = corposEnviados()
      montar(caminhoDaConversaDoProfessor(A))
      await screen.findByText(rotulo === 'carregando' ? 'Carregando a conversa…' : MENSAGENS_DE_ERRO.LIMITE_EXCEDIDO, { exact: false })
      await escrever('e a massa molar?')
      await waitFor(() => expect(corpos, rotulo).toHaveLength(1))
      expect(corpos[0]?.['conversaId'], rotulo).toBe(A)
      // O pedido aparece mesmo sem a leitura, no lugar do "Carregando".
      expect(within(conversa()).getByText('e a massa molar?'), rotulo).toBeTruthy()
      expect(screen.queryByText('Carregando a conversa…'), rotulo).toBeNull()
      cleanup()
      cicloDaConversa(A).guardar(undefined)
    }
  })

  it('o `202` de um pedido da conversa não muda o endereço dela', async () => {
    const rede = fakeNetwork()
    instalar(rede, { mensagens: aceito(A) })
    const localizacao = montar(caminhoDaConversaDoProfessor(A))
    await escrever('o que é mol?')
    await waitFor(() => expect(cicloDaConversa(A).read()?.etapa).toBe('esperando'))
    expect(localizacao.history).toEqual([caminhoDaConversaDoProfessor(A)])
  })

  it('o pedido no ar, o cartão e o texto da caixa de uma conversa não aparecem na outra', async () => {
    const rede = fakeNetwork()
    instalar(rede, { mensagens: aceito(A), conversa: (conversaId) => conversaCom([dela(1, conversaId === A ? 'pergunta da primeira' : 'pergunta da segunda')], conversaId) })
    const localizacao = montar(caminhoDaConversaDoProfessor(A))
    await screen.findByText('pergunta da primeira')
    await escrever('pedido sintético da primeira')
    await userEvent.setup().type(await caixa(), 'rascunho da primeira')
    await userEvent.setup().click(within(barra()).getByRole('button', { name: 'Ferramenta' }))
    await userEvent.setup().click(await screen.findByRole('menuitemradio', { name: /Rubrica/ }))
    await screen.findByRole('region', { name: 'Ferramenta Rubrica' })
    localizacao.ir(caminhoDaConversaDoProfessor(B))
    // Nem por um quadro, enquanto a dela não chega: a leitura guardada é de uma conversa só.
    expect(document.body.textContent).not.toContain('pergunta da primeira')
    expect(await screen.findByText('pergunta da segunda')).toBeTruthy()
    expect(((await caixa()) as HTMLTextAreaElement).value).toBe('')
    expect(document.body.textContent).not.toContain('pergunta da primeira')
    expect(document.body.textContent).not.toContain('pedido sintético da primeira')
    expect(conversa().querySelector('[data-pensando]')).toBeNull()
    expect(cartoes()).toHaveLength(0)

    localizacao.ir(caminhoDaConversaDoProfessor(A))
    expect(await screen.findByText('pedido sintético da primeira')).toBeTruthy()
    expect(await screen.findByRole('region', { name: 'Ferramenta Rubrica' })).toBeTruthy()
  })

  it('a execução que conclui lê a conversa de novo', async () => {
    const rede = fakeNetwork()
    let leituras = 0
    instalar(rede, {
      conversa: (conversaId) => (++leituras, conversaCom([dela(1, 'PERGUNTA ANTIGA')], conversaId)),
      mensagens: aceito(A),
      execucao: { status: 200, corpo: { id: id(950), tarefa: 'propor_ferramenta', estado: 'concluida', resultado: { tipo: 'mensagem', mensagem: doAgente(3, 'Resposta sintética.') }, erro: null } },
    })
    montar(caminhoDaConversaDoProfessor(A))
    await screen.findByText('PERGUNTA ANTIGA')
    await escrever('o que é mol?')
    await screen.findByText('Resposta sintética.')
    await waitFor(() => expect(leituras).toBe(2))
  })

  it('o envio recusado com `NAO_ENCONTRADO` relê a conversa antes de trocar a tela: turma perdida fica com a frase, conversa apagada vira "não existe"', async () => {
    for (const apagada of [false, true]) {
      const rede = fakeNetwork()
      let leituras = 0
      let envios = 0
      instalar(rede, { conversa: (conversaId) => (++leituras > 1 && apagada ? NAO_ENCONTRADO : conversaCom([dela(1, 'PERGUNTA ANTIGA')], conversaId)), mensagens: () => (++envios > 1 ? new Promise<FakeResponse>(() => undefined) : NAO_ENCONTRADO) })
      montar(caminhoDaConversaDoProfessor(A))
      await screen.findByText('PERGUNTA ANTIGA')
      expect(leituras).toBe(1)
      await escrever('o que é mol?')
      await waitFor(() => expect(leituras, String(apagada)).toBe(2))
      if (apagada) expect(await screen.findByText('Esta conversa não existe mais.')).toBeTruthy()
      else {
        expect((await within(conversa()).findByRole('alert')).textContent).toBe(MENSAGENS_DE_ERRO.NAO_ENCONTRADO)
        expect(screen.queryByText('Esta conversa não existe mais.')).toBeNull()
        // Uma releitura por recusa: o pedido seguinte, que sai do estado de falha, não relê de novo.
        await escrever('e a massa molar?')
        await waitFor(() => expect(envios).toBe(2))
        await act(async () => new Promise((resolve) => setTimeout(resolve, 50)))
        expect(leituras).toBe(2)
      }
      cleanup()
      cicloDaConversa(A).guardar(undefined)
    }
  })

  it('o envio recusado por outro motivo não relê a conversa', async () => {
    const rede = fakeNetwork()
    let leituras = 0
    instalar(rede, { conversa: (conversaId) => (++leituras, conversaCom([dela(1, 'PERGUNTA ANTIGA')], conversaId)), mensagens: erro(422, 'TEMA_FORA_DO_MATERIAL') })
    montar(caminhoDaConversaDoProfessor(A))
    await screen.findByText('PERGUNTA ANTIGA')
    await escrever('o que é mol?')
    await within(conversa()).findByRole('alert')
    expect(leituras).toBe(1)
    expect(screen.queryByRole('button', { name: 'Começar uma nova' })).toBeNull()
  })
})

const metodos = (rede: FakeNetwork, metodo: string) => rede.chamadas.filter((chamada) => chamada.metodo === metodo && /^\/v1\/assistente\/conversas\/[^/]+$/.test(chamada.caminho))
const leiturasDe = (rede: FakeNetwork, conversaId: string) => chamadasA(rede, `/v1/assistente/conversas/${conversaId}/mensagens`).length
const titulo = () => screen.getByRole('heading', { level: 1 }).textContent
const botao = (nome: string) => screen.getByRole('button', { name: nome })
const semBotao = (nome: string | RegExp) => expect(screen.queryByRole('button', { name: nome }), String(nome)).toBeNull()
const campoDoNome = () => screen.getByLabelText<HTMLInputElement>('Nome da conversa')
const semCampoDoNome = () => expect(screen.queryByLabelText('Nome da conversa')).toBeNull()
const NOME_INVALIDO = 'Escreva um nome de 1 a 80 letras.'
const FALHA_DO_NOME = 'Não foi possível renomear. Tente de novo.'
const FALHA_DE_APAGAR = 'Não foi possível apagar. Tente de novo.'
const FRASE_DO_ANO = 'Esta conversa é de 2026. Para continuar, comece uma nova.'
const FALHA_INTERNA = erro(500, 'ERRO_INTERNO')
const esperar = () => act(async () => new Promise((resolve) => setTimeout(resolve, 50)))

/** Abre a conversa e espera o cabeçalho dela, que só existe depois da leitura. */
async function abrirConversa(quem: Quem = {}, caminho: string = caminhoDaConversaDoProfessor(C)) {
  const rede = fakeNetwork()
  instalar(rede, quem)
  const localizacao = montar(caminho)
  await screen.findByRole('heading', { level: 1, name: TITULO })
  return { rede, usuario: userEvent.setup(), ...localizacao }
}

async function escreverONome(usuario: ReturnType<typeof userEvent.setup>, nome: string): Promise<void> {
  await usuario.clear(campoDoNome())
  await usuario.type(campoDoNome(), nome)
}

/** O corpo dos `PATCH`, que a rede falsa não guarda. Chame depois de abrir a conversa. */
const corposDoNome = () => corposEnviados(`/v1/assistente/conversas/${C}`)

describe('renomear a conversa (10.0)', () => {
  it('o campo no lugar do título traz o nome atual; Enter grava uma vez e Esc desiste sem pedido, com o foco de volta ao "Renomear"', async () => {
    const lido = { titulo: TITULO }
    const { usuario, rede } = await abrirConversa({ conversa: (conversaId) => conversaCom([], conversaId, lido) })
    const corpos = corposDoNome()
    await usuario.click(botao('Renomear'))
    expect(campoDoNome().value).toBe(TITULO)
    expect(document.activeElement).toBe(campoDoNome())
    // O título segue no `h1`, só para o leitor de tela, e os dois botões saem.
    expect(screen.getByRole('heading', { level: 1 }).className).toBe('sr-only')
    semBotao('Apagar')
    await escreverONome(usuario, `  ${NOME_NOVO}  `)
    lido.titulo = NOME_NOVO
    await usuario.keyboard('{Enter}')
    await waitFor(() => expect(titulo()).toBe(NOME_NOVO))
    semCampoDoNome()
    expect(screen.getByRole('heading', { level: 1 }).className).not.toContain('sr-only')
    expect(corpos).toEqual([{ titulo: NOME_NOVO }])
    expect(document.title).toBe('Conversa com o Assistente · Turmma')
    await waitFor(() => expect(document.activeElement).toBe(botao('Renomear')))

    await usuario.click(botao('Renomear'))
    await escreverONome(usuario, 'outro nome')
    await usuario.keyboard('{Escape}')
    semCampoDoNome()
    expect(titulo()).toBe(NOME_NOVO)
    await waitFor(() => expect(document.activeElement).toBe(botao('Renomear')))
    expect(metodos(rede, 'PATCH')).toHaveLength(1)
  })

  it('"Salvar" grava e "Cancelar" desiste, e o título novo vale antes de a releitura voltar', async () => {
    let leituras = 0
    const { usuario, rede } = await abrirConversa({ conversa: (conversaId) => (++leituras > 1 ? new Promise<FakeResponse>(() => undefined) : conversaCom([], conversaId)) })
    await usuario.click(botao('Renomear'))
    await usuario.click(botao('Cancelar'))
    semCampoDoNome()
    await waitFor(() => expect(document.activeElement).toBe(botao('Renomear')))
    expect(metodos(rede, 'PATCH')).toHaveLength(0)

    await usuario.click(botao('Renomear'))
    await escreverONome(usuario, NOME_NOVO)
    await usuario.click(botao('Salvar'))
    await waitFor(() => expect(titulo()).toBe(NOME_NOVO))
    // A conversa é lida de novo pela chave das conversas, que a lista também usa.
    await waitFor(() => expect(leiturasDe(rede, C)).toBe(2))
    expect(metodos(rede, 'PATCH')).toHaveLength(1)
  })

  it('só espaços e 81 letras mostram a frase, sem pedido; 80 letras passam', async () => {
    const { usuario, rede } = await abrirConversa()
    const corpos = corposDoNome()
    await usuario.click(botao('Renomear'))
    for (const nome of ['   ', 'a'.repeat(81)]) {
      await usuario.clear(campoDoNome())
      await usuario.type(campoDoNome(), nome)
      await usuario.keyboard('{Enter}')
      expect(screen.getByText(NOME_INVALIDO), nome).toBeTruthy()
      expect(campoDoNome().getAttribute('aria-invalid'), nome).toBe('true')
    }
    expect(metodos(rede, 'PATCH')).toHaveLength(0)
    await escreverONome(usuario, 'b'.repeat(80))
    expect(screen.queryByText(NOME_INVALIDO)).toBeNull()
    await usuario.keyboard('{Enter}')
    await waitFor(() => expect(metodos(rede, 'PATCH')).toHaveLength(1))
    expect(corpos).toEqual([{ titulo: 'b'.repeat(80) }])
  })

  it('o campo aberto não acusa nada antes de ela tentar salvar', async () => {
    const { usuario } = await abrirConversa()
    await usuario.click(botao('Renomear'))
    await usuario.clear(campoDoNome())
    expect(screen.queryByText(NOME_INVALIDO)).toBeNull()
    expect(screen.getByText('Não escreva nome nem condição de aluno.')).toBeTruthy()
  })

  it('a falha ao salvar fica na tela com o texto mantido, e não volta quando o campo abre de novo', async () => {
    const { usuario } = await abrirConversa({ gerir: () => FALHA_INTERNA })
    await usuario.click(botao('Renomear'))
    expect(screen.queryByText(FALHA_DO_NOME)).toBeNull()
    await escreverONome(usuario, NOME_NOVO)
    await usuario.keyboard('{Enter}')
    expect(await screen.findByText(FALHA_DO_NOME)).toBeTruthy()
    expect(campoDoNome().value).toBe(NOME_NOVO)
    expect(titulo()).toBe(TITULO)
    await usuario.click(botao('Cancelar'))
    await usuario.click(botao('Renomear'))
    expect(screen.queryByText(FALHA_DO_NOME)).toBeNull()
    expect(campoDoNome().value).toBe(TITULO)
  })

  it('o segundo Enter com o pedido preso não manda outro, e o fim do pedido abandonado não destrava o seguinte nem tira o foco', async () => {
    const preso = respostasPresas()
    const { usuario, rede } = await abrirConversa({ gerir: preso.resposta })
    const atrasada = { status: 200, corpo: resumoDe(C, { titulo: NOME_NOVO }) }
    await usuario.click(botao('Renomear'))
    // A região do anúncio já existe, vazia, antes do envio.
    const anuncio = campoDoNome().closest('form')?.querySelector('[role="status"]')
    expect(anuncio?.textContent).toBe('')
    await escreverONome(usuario, NOME_NOVO)
    await usuario.keyboard('{Enter}{Enter}')
    expect(await screen.findByRole('button', { name: 'Salvando…' })).toBeTruthy()
    expect(anuncio?.textContent).toBe('Salvando…')
    await usuario.keyboard('{Enter}')
    expect(metodos(rede, 'PATCH')).toHaveLength(1)

    // Desistindo com o primeiro ainda preso, o pedido seguinte sai.
    await usuario.click(botao('Cancelar'))
    await usuario.click(botao('Renomear'))
    await usuario.keyboard('{Enter}')
    await waitFor(() => expect(metodos(rede, 'PATCH')).toHaveLength(2))
    // O fim do primeiro, abandonado, não destrava o segundo, ainda no ar.
    await act(async () => preso.liberar[0]?.(atrasada))
    await esperar()
    await usuario.click(campoDoNome())
    await usuario.keyboard('{Enter}')
    expect(metodos(rede, 'PATCH')).toHaveLength(2)

    await usuario.click(botao('Cancelar'))
    const campo = await caixa()
    await usuario.click(campo)
    await act(async () => preso.liberar[1]?.(atrasada))
    await esperar()
    expect(document.activeElement).toBe(campo)
  })

  it('o `PATCH` que responde `NAO_ENCONTRADO` relê a conversa: apagada, a tela diz que não existe; existindo, fica a falha do nome', async () => {
    for (const apagada of [true, false]) {
      let leituras = 0
      const { usuario, rede } = await abrirConversa({ conversa: (conversaId) => (++leituras > 1 && apagada ? NAO_ENCONTRADO : conversaCom([], conversaId)), gerir: () => NAO_ENCONTRADO })
      await usuario.click(botao('Renomear'))
      await usuario.keyboard('{Enter}')
      await waitFor(() => expect(leiturasDe(rede, C), String(apagada)).toBe(2))
      if (apagada) expect(await screen.findByText('Esta conversa não existe mais.')).toBeTruthy()
      else {
        expect(await screen.findByText(FALHA_DO_NOME)).toBeTruthy()
        expect(screen.queryByText('Esta conversa não existe mais.')).toBeNull()
      }
      cleanup()
    }
  })

  it('a falha que não é `NAO_ENCONTRADO` não relê a conversa', async () => {
    const { usuario, rede } = await abrirConversa({ gerir: () => FALHA_INTERNA })
    await usuario.click(botao('Renomear'))
    await usuario.keyboard('{Enter}')
    expect(await screen.findByText(FALHA_DO_NOME)).toBeTruthy()
    await esperar()
    expect(leiturasDe(rede, C)).toBe(1)
    // Depois da falha, o segundo Enter manda de novo.
    await usuario.click(campoDoNome())
    await usuario.keyboard('{Enter}')
    await waitFor(() => expect(metodos(rede, 'PATCH')).toHaveLength(2))
  })

  it('o envio e o gerar que falham por outro motivo não releem a conversa', async () => {
    openCartaoNaConversa(C, CARTAO_DE_ATIVIDADE)
    const gerando = await abrirConversa({ gerar: erro(422, 'SEM_MATERIAL_DA_SERIE') })
    await gerando.usuario.click(await screen.findByRole('button', { name: 'Gerar atividade' }))
    expect(await within(conversa()).findByText(MENSAGENS_DE_ERRO.SEM_MATERIAL_DA_SERIE)).toBeTruthy()
    await esperar()
    expect(leiturasDe(gerando.rede, C)).toBe(1)
    cleanup()
    cartaoDaConversa(C).guardar(undefined)
    geracaoDe(C).guardar(undefined)

    const enviando = await abrirConversa({ mensagens: erro(422, 'SEM_MATERIAL_DA_SERIE') })
    await escrever('o que é mol?')
    expect(await within(conversa()).findByText(MENSAGENS_DE_ERRO.SEM_MATERIAL_DA_SERIE)).toBeTruthy()
    await esperar()
    expect(leiturasDe(enviando.rede, C)).toBe(1)
  })

  it('em `/conversa`, o gerar recusado com `NAO_ENCONTRADO` não lê conversa nenhuma nem diz que ela não existe, e o título segue só para o leitor', async () => {
    const rede = fakeNetwork()
    instalar(rede, { gerar: NAO_ENCONTRADO })
    openCartaoNaConversa(CONVERSA_NOVA, CARTAO_DE_ATIVIDADE)
    montar(PROFESSOR_ROUTES.conversa)
    const usuario = userEvent.setup()
    await usuario.click(await screen.findByRole('button', { name: 'Gerar atividade' }))
    expect(await within(conversa()).findByText(MENSAGENS_DE_ERRO.NAO_ENCONTRADO)).toBeTruthy()
    await esperar()
    expect(rede.chamadas.filter((chamada) => chamada.caminho.startsWith('/v1/assistente/conversas'))).toHaveLength(0)
    expect(screen.queryByText('Esta conversa não existe mais.')).toBeNull()
    expect(screen.getByRole('heading', { level: 1 }).className).toBe('sr-only')
  })

  it('voltar a uma conversa já lida não move o foco para o "Renomear"', async () => {
    const { ir, rede } = await abrirConversa()
    ir(caminhoDaConversaDoProfessor(B))
    ir(caminhoDaConversaDoProfessor(C))
    await screen.findByRole('heading', { level: 1, name: TITULO })
    await esperar()
    expect(document.activeElement).not.toBe(botao('Renomear'))
    // Nem a lê de novo por conta própria: só o pedido recusado relê.
    expect(leiturasDe(rede, C)).toBe(1)
  })

  it('no celular, as duas ações ficam em "Mais ações", e o foco volta a ele', async () => {
    noCelular = true
    const { usuario } = await abrirConversa()
    semBotao('Renomear')
    semBotao('Apagar')
    await usuario.click(botao('Mais ações'))
    expect(screen.getAllByRole('menuitem').map((item) => item.textContent)).toEqual(['Renomear', 'Apagar'])
    await usuario.click(screen.getByRole('menuitem', { name: 'Renomear' }))
    await usuario.click(botao('Cancelar'))
    await waitFor(() => expect(document.activeElement).toBe(botao('Mais ações')))
    await usuario.click(botao('Mais ações'))
    await usuario.click(screen.getByRole('menuitem', { name: 'Apagar' }))
    expect(screen.getByRole('alertdialog', { name: `Apagar “${TITULO}”?` })).toBeTruthy()
  })

  it('`/conversa`, que ainda não nasceu, não tem "Renomear" nem "Apagar", nem a conversa antes de ser lida', async () => {
    const rede = fakeNetwork()
    instalar(rede, { conversa: () => new Promise<FakeResponse>(() => undefined) })
    openCartaoNaConversa(CONVERSA_NOVA, CARTAO_DE_ATIVIDADE)
    const { ir } = montar(PROFESSOR_ROUTES.conversa)
    await waitFor(() => expect(cartoes()).toHaveLength(1))
    semBotao('Renomear')
    semBotao('Apagar')
    ir(caminhoDaConversaDoProfessor(C))
    expect(await screen.findByText('Carregando a conversa…')).toBeTruthy()
    semBotao('Renomear')
    semBotao('Apagar')
  })
})

describe('apagar a conversa (10.0)', () => {
  const dialogo = () => screen.getByRole('alertdialog')
  const semDialogo = () => expect(screen.queryByRole('alertdialog')).toBeNull()
  const confirmar = () => within(dialogo()).getByRole('button', { name: /^Apaga/ })

  it('o diálogo diz o que sai e o que fica, com o foco no texto; "Cancelar" não manda nada; "Apagar" leva ao Início com o aviso e o foco na caixa', async () => {
    const { usuario, rede, history, ir } = await abrirConversa()
    await usuario.click(botao('Apagar'))
    expect(screen.getByRole('alertdialog', { name: `Apagar “${TITULO}”?` })).toBe(dialogo())
    const descricao = document.getElementById(dialogo().getAttribute('aria-describedby') ?? '')
    expect(descricao?.textContent).toBe('Não dá para desfazerAs mensagens saem do sistema nas próximas noites.O que você criou nela continua em Criados.')
    expect(document.activeElement).toBe(descricao)
    await usuario.click(within(dialogo()).getByRole('button', { name: 'Cancelar' }))
    semDialogo()
    expect(metodos(rede, 'DELETE')).toHaveLength(0)

    await usuario.click(botao('Apagar'))
    await usuario.click(confirmar())
    expect(await screen.findByText('Conversa apagada.')).toBeTruthy()
    expect(history.at(-1)).toBe(PROFESSOR_ROUTES.novaConversa)
    expect(history).not.toContain(caminhoDaConversaDoProfessor(C))
    const campo = await caixa()
    await waitFor(() => expect(document.activeElement).toBe(campo))
    expect(metodos(rede, 'DELETE')).toHaveLength(1)
    // O aviso é desta chegada: a visita seguinte ao Início não o repete.
    ir(caminhoDaConversaDoProfessor(B))
    ir(PROFESSOR_ROUTES.novaConversa)
    await caixa()
    await esperar()
    expect(screen.queryByText('Conversa apagada.')).toBeNull()
  })

  const GERACAO: CicloDeExecucao<PedidoDeFerramenta> = { etapa: 'falhou', pedido: { ferramenta: 'atividade_objetiva', parametros: { turmaId: TURMA_A.id, disciplinaId: QUIMICA.id, tema: 'Estequiometria', quantidade: 10 } }, chaveEnvio: id(991), erro: 'ERRO_INTERNO' }
  const guardarDaApagada = () => {
    cicloDaConversa(C).guardar({ etapa: 'falhou', pedido: { texto: 'pedido da apagada', turmaId: TURMA_A.id, disciplinaId: QUIMICA.id }, chaveEnvio: id(990), erro: 'SEM_MATERIAL_DA_SERIE' })
    openCartaoNaConversa(C, CARTAO_DE_ATIVIDADE)
    recusadoJaMexido(C).guardar(id(990))
    for (const ferramenta of FERRAMENTAS) geracaoDaFerramenta(ferramenta, C).guardar(GERACAO)
  }
  const semNadaDaApagada = () => {
    expect(cicloDaConversa(C).read()).toBeUndefined()
    expect(cartaoDaConversa(C).read()).toBeUndefined()
    expect(recusadoJaMexido(C).read()).toBeUndefined()
    for (const ferramenta of FERRAMENTAS) expect(geracaoDaFerramenta(ferramenta, C).read(), ferramenta).toBeUndefined()
  }

  it('o último pedido, o cartão e as gerações da apagada saem da memória da aba, sem a conversa ser lida de novo', async () => {
    guardarDaApagada()
    geracaoDaFerramenta('atividade_objetiva', B).guardar(GERACAO)
    const { usuario, rede } = await abrirConversa()
    await usuario.click(botao('Apagar'))
    await usuario.click(confirmar())
    await screen.findByText('Conversa apagada.')
    await esperar()
    semNadaDaApagada()
    expect(geracaoDaFerramenta('atividade_objetiva', B).read()).toBe(GERACAO)
    expect(leiturasDe(rede, C)).toBe(1)
  })

  it('a resposta do apagar que chega com ela já em outra conversa tira a apagada da memória e do cache assim mesmo', async () => {
    guardarDaApagada()
    const preso = respostasPresas()
    let apagada = false
    // Depois de apagada, a leitura dela fica no ar: o que a tela mostrar ao voltar só pode ter vindo do cache.
    const { usuario, rede, ir } = await abrirConversa({ gerir: preso.resposta, conversa: (conversaId) => (apagada && conversaId === C ? new Promise<FakeResponse>(() => undefined) : conversaCom([dela(1, 'PERGUNTA ANTIGA')], conversaId)) })
    await usuario.click(botao('Apagar'))
    await usuario.click(confirmar())
    ir(caminhoDaConversaDoProfessor(B))
    apagada = true
    await act(async () => preso.liberar[0]?.({ status: 204 }))
    await esperar()
    semNadaDaApagada()
    ir(caminhoDaConversaDoProfessor(C))
    await waitFor(() => expect(leiturasDe(rede, C)).toBe(2))
    expect(screen.queryByText('PERGUNTA ANTIGA')).toBeNull()
    expect(screen.getByText('Carregando a conversa…')).toBeTruthy()
  })

  it('o 202 que chega depois de apagar não devolve o pedido à memória, e o do Início ainda no ar vai para a conversa que nasceu', async () => {
    const preso = respostasPresas()
    const rede = fakeNetwork()
    instalar(rede, { mensagens: preso.resposta })
    const { ir } = montar(PROFESSOR_ROUTES.novaConversa)
    const usuario = userEvent.setup()
    await escrever('pergunta de uma conversa nova')
    ir(caminhoDaConversaDoProfessor(C))
    await screen.findByRole('heading', { level: 1, name: TITULO })
    await escrever('pergunta ainda no ar')
    await usuario.click(botao('Apagar'))
    await usuario.click(confirmar())
    await screen.findByText('Conversa apagada.')
    await act(async () => preso.liberar[1]?.(aceito(C)))
    await act(async () => preso.liberar[0]?.(aceito(A, 952)))
    await esperar()
    expect(cicloDaConversa(C).read()).toBeUndefined()
    expect(cicloDaConversa(A).read()).toMatchObject({ etapa: 'esperando', execucaoId: id(952) })
  })

  it('o 202 da geração do cartão que chega depois de apagar não devolve o tema à memória', async () => {
    const preso = respostasPresas()
    openCartaoNaConversa(C, CARTAO_DE_ATIVIDADE)
    const { usuario } = await abrirConversa({ gerar: preso.resposta })
    await usuario.click(await screen.findByRole('button', { name: 'Gerar atividade' }))
    expect(geracaoDe(C).read()).toMatchObject({ etapa: 'enviando' })
    await usuario.click(botao('Apagar'))
    await usuario.click(confirmar())
    await screen.findByText('Conversa apagada.')
    await act(async () => preso.liberar[0]?.({ status: 202, corpo: { execucaoId: id(951) } }))
    await esperar()
    expect(geracaoDe(C).read()).toBeUndefined()
  })

  it('sair da conversa e voltar a ela com o apagar no ar, sem nada guardado na aba: a resposta a tira da tela, com uma leitura só', async () => {
    const preso = respostasPresas()
    let apagada = false
    const { usuario, rede, ir } = await abrirConversa({ gerir: preso.resposta, conversa: (conversaId) => (apagada && conversaId === C ? NAO_ENCONTRADO : conversaCom([dela(1, 'PERGUNTA ANTIGA')], conversaId)) })
    await usuario.click(botao('Apagar'))
    await usuario.click(confirmar())
    ir(caminhoDaConversaDoProfessor(B))
    ir(caminhoDaConversaDoProfessor(C))
    await screen.findByRole('button', { name: 'Apagar' })
    await esperar()
    apagada = true
    expect(leiturasDe(rede, C)).toBe(1)
    await act(async () => preso.liberar[0]?.({ status: 204 }))
    await esperar()
    expect(screen.getByText('Esta conversa não existe mais.')).toBeTruthy()
    expect(leiturasDe(rede, C)).toBe(2)
  })

  it('a troca de escola com o apagar no ar: a resposta não mexe na memória da sessão nova', async () => {
    const preso = respostasPresas()
    const { usuario, ir } = await abrirConversa({ gerir: preso.resposta })
    await usuario.click(botao('Apagar'))
    await usuario.click(confirmar())
    act(() => trocasDeSessao.forEach((ouvinte) => ouvinte()))
    ir(PROFESSOR_ROUTES.turmas)
    const pedido = { etapa: 'falhou', pedido: { texto: 'pedido da sessão nova', turmaId: TURMA_A.id, disciplinaId: QUIMICA.id }, chaveEnvio: id(993), erro: 'SEM_MATERIAL_DA_SERIE' } as const
    cicloDaConversa(B).guardar(pedido)
    openCartaoNaConversa(B, CARTAO_DE_ATIVIDADE)
    geracaoDaFerramenta('atividade_objetiva', B).guardar(GERACAO)

    await act(async () => preso.liberar[0]?.({ status: 204 }))
    await esperar()
    expect(cicloDaConversa(B).read()).toBe(pedido)
    expect(cartaoDaConversa(B).read()).toBe(CARTAO_DE_ATIVIDADE)
    expect(geracaoDaFerramenta('atividade_objetiva', B).read()).toBe(GERACAO)
    expect(CONVERSA_APAGADA.read()).toBeUndefined()
    expect(FOCAR_A_CAIXA.read()).toBeUndefined()
  })

  it('no Início, a região do aviso existe vazia antes de o texto entrar', async () => {
    const rede = fakeNetwork()
    instalar(rede)
    CONVERSA_APAGADA.guardar(true)
    montar(PROFESSOR_ROUTES.novaConversa)
    const regiao = screen.getAllByRole('status').find((estado) => estado.className === 'empty:hidden')
    expect(regiao?.textContent).toBe('')
    await waitFor(() => expect(regiao?.textContent).toBe('Conversa apagada.'))
  })

  it('a mesma conta que troca de escola com o texto e o aviso por entregar abre o Início da outra com a caixa vazia e sem o aviso', async () => {
    const rede = fakeNetwork()
    instalar(rede)
    TEXTO_PARA_O_INICIO.guardar('o que ela escreveu na escola de antes')
    CONVERSA_APAGADA.guardar(true)
    act(() => trocasDeSessao.forEach((ouvinte) => ouvinte()))
    montar(PROFESSOR_ROUTES.novaConversa)
    expect((await caixa() as HTMLTextAreaElement).value).toBe('')
    await esperar()
    expect(screen.queryByText('Conversa apagada.')).toBeNull()
  })

  it('a apagada sai do cache, e as outras são lidas de novo', async () => {
    const { usuario, rede, ir } = await abrirConversa({}, caminhoDaConversaDoProfessor(B))
    ir(caminhoDaConversaDoProfessor(C))
    await waitFor(() => expect(leiturasDe(rede, C)).toBe(1))
    await screen.findByRole('heading', { level: 1, name: TITULO })
    await usuario.click(await screen.findByRole('button', { name: 'Apagar' }))
    await usuario.click(confirmar())
    await screen.findByText('Conversa apagada.')
    ir(caminhoDaConversaDoProfessor(C))
    await waitFor(() => expect(leiturasDe(rede, C)).toBe(2))
    ir(caminhoDaConversaDoProfessor(B))
    await waitFor(() => expect(leiturasDe(rede, B)).toBe(2))
  })

  it('o clique duplo manda um pedido só, também fechando e abrindo o diálogo com ele no ar', async () => {
    const preso = respostasPresas()
    const { usuario, rede } = await abrirConversa({ gerir: preso.resposta })
    await usuario.click(botao('Apagar'))
    fireEvent.click(confirmar())
    fireEvent.click(confirmar())
    await waitFor(() => expect(confirmar().textContent).toBe('Apagando…'))
    await usuario.click(within(dialogo()).getByRole('button', { name: 'Cancelar' }))
    await usuario.click(botao('Apagar'))
    expect(confirmar().textContent).toBe('Apagando…')
    expect((confirmar() as HTMLButtonElement).disabled).toBe(true)
    expect(metodos(rede, 'DELETE')).toHaveLength(1)
  })

  it('a falha deixa o diálogo aberto com a frase, que não volta quando ele abre de novo', async () => {
    const { usuario, rede, history } = await abrirConversa({ gerir: () => FALHA_INTERNA })
    await usuario.click(botao('Apagar'))
    expect(screen.queryByText(FALHA_DE_APAGAR)).toBeNull()
    await usuario.click(confirmar())
    expect(await within(dialogo()).findByText(FALHA_DE_APAGAR)).toBeTruthy()
    expect(history.at(-1)).toBe(caminhoDaConversaDoProfessor(C))
    await usuario.click(within(dialogo()).getByRole('button', { name: 'Cancelar' }))
    await usuario.click(botao('Apagar'))
    expect(screen.queryByText(FALHA_DE_APAGAR)).toBeNull()
    // Depois da falha, o segundo pedido sai.
    await usuario.click(confirmar())
    await waitFor(() => expect(metodos(rede, 'DELETE')).toHaveLength(2))
  })

  it('o `DELETE` que responde `NAO_ENCONTRADO` vale como apagada: Início, com o aviso e sem alerta', async () => {
    const { usuario, history } = await abrirConversa({ gerir: () => NAO_ENCONTRADO })
    await usuario.click(botao('Apagar'))
    await usuario.click(confirmar())
    expect(await screen.findByText('Conversa apagada.')).toBeTruthy()
    expect(history.at(-1)).toBe(PROFESSOR_ROUTES.novaConversa)
    expect(screen.queryByText(FALHA_DE_APAGAR)).toBeNull()
  })

  it('a resposta que chega depois de ela abrir outra conversa não a tira de lá', async () => {
    const preso = respostasPresas()
    const { usuario, history, ir } = await abrirConversa({ gerir: preso.resposta })
    await usuario.click(botao('Apagar'))
    await usuario.click(confirmar())
    ir(caminhoDaConversaDoProfessor(B))
    await act(async () => preso.liberar[0]?.({ status: 204 }))
    await esperar()
    expect(history.at(-1)).toBe(caminhoDaConversaDoProfessor(B))
    expect(CONVERSA_APAGADA.read()).toBeUndefined()
    semDialogo()
  })
})

describe('a conversa de ano encerrado (10.0)', () => {
  const ENCERRADA = { somenteLeitura: true }
  const HISTORICO = [dela(1, PEDIDO_DELA), proposta(2), gerado(3, id(701), 'Atividade do ano passado'), proposta(4)]
  const comecarNova = () => screen.findByRole('button', { name: 'Começar uma nova' })

  it('só se lê: a frase com o ano, sem caixa, proposta e cartão sem botão, o artefato com o ano e sem link; "Começar uma nova" leva ao Início sem texto', async () => {
    openCartaoNaConversa(C, CARTAO_DE_ATIVIDADE)
    const { usuario, history } = await abrirConversa({ conversa: conversaCom(HISTORICO, C, ENCERRADA), vinculos: SEM_CONFIRMADA, time: timeSem('conversa_e_ferramentas') })
    expect(screen.getByText(FRASE_DO_ANO)).toBeTruthy()
    // As respostas seguem ali para ler, e o aviso de IA com elas: cada uma das três do Assistente com o selo "IA" (D58).
    expect(frasesDeIA()).toHaveLength(1)
    expect(conversa().querySelectorAll('[data-selo-ia]')).toHaveLength(3)
    expect(screen.queryByRole('textbox')).toBeNull()
    expect(cartoes()).toHaveLength(0)
    semBotao(/Usar a ferramenta/)
    semBotao(/Só conversar/)
    expect(within(conversa()).getAllByText(PERGUNTA)).toHaveLength(2)
    const linha = within(conversa()).getByText('Atividade do ano passado').parentElement as HTMLElement
    expect(linha.textContent).toBe('Atividade do ano passadoFerramenta: Atividade · 2026')
    expect(within(conversa()).queryByRole('link')).toBeNull()
    expect(screen.queryByText('Falta uma turma confirmada')).toBeNull()
    expect(screen.queryByText(TEXTO_DA_SUSPENSAO.conversa_e_ferramentas ?? '')).toBeNull()
    const nova = await comecarNova()
    expect(document.activeElement).not.toBe(nova)
    await usuario.click(nova)
    expect(history.at(-1)).toBe(PROFESSOR_ROUTES.novaConversa)
  })

  it('voltar a uma de ano encerrado já lida não move o foco para "Começar uma nova"', async () => {
    const { ir } = await abrirConversa({ conversa: (conversaId) => conversaCom([], conversaId, ENCERRADA) })
    await comecarNova()
    ir(caminhoDaConversaDoProfessor(B))
    ir(caminhoDaConversaDoProfessor(C))
    const nova = await comecarNova()
    await esperar()
    expect(document.activeElement).not.toBe(nova)
  })

  it('a leitura das turmas que falha diz e oferece tentar de novo, sem a caixa', async () => {
    const rede = fakeNetwork()
    instalar(rede, { vinculos: erro(422, 'SEM_MATERIAL_DA_SERIE') })
    montar()
    expect(await screen.findByRole('button', { name: 'Tentar de novo' })).toBeTruthy()
    expect(screen.queryByRole('textbox')).toBeNull()
  })

  it('a resposta que ainda está no ar aparece pensando; o pedido que falhou antes da virada some, sem "Tentar de novo" nem atalho da rubrica', async () => {
    const pedido: PedidoDaConversa = { texto: 'pedido sem resposta', turmaId: TURMA_A.id, disciplinaId: QUIMICA.id }
    cicloDaConversa(C).guardar({ etapa: 'esperando', pedido, chaveEnvio: id(990), desde: Date.now(), execucaoId: id(950) })
    await abrirConversa({ conversa: conversaCom([], C, ENCERRADA) })
    expect(document.querySelector('[data-pensando]')).not.toBeNull()
    expect(within(conversa()).getByText(pedido.texto)).toBeTruthy()
    act(() => cicloDaConversa(C).guardar({ etapa: 'falhou', pedido, chaveEnvio: id(990), erro: 'SEM_MATERIAL_DA_SERIE' }))
    expect(screen.queryByText(pedido.texto)).toBeNull()
    semBotao('Tentar de novo')
    semBotao('Abrir a rubrica')
    expect(within(conversa()).queryByRole('alert')).toBeNull()
    // A falha de outro motivo não leva texto ao Início.
    await userEvent.setup().click(await comecarNova())
    expect((await caixa() as HTMLTextAreaElement).value).toBe('')
  })

  it.each([
    ['do ano em curso', {}],
    ['de ano encerrado', ENCERRADA],
  ])('com a função suspensa, renomear e apagar continuam valendo na conversa %s', async (_qual, campos) => {
    const { usuario, rede } = await abrirConversa({ conversa: conversaCom([], C, campos), time: timeSem('conversa_e_ferramentas') })
    await usuario.click(botao('Renomear'))
    await usuario.keyboard('{Enter}')
    await waitFor(() => expect(metodos(rede, 'PATCH')).toHaveLength(1))
    await usuario.click(await screen.findByRole('button', { name: 'Apagar' }))
    await usuario.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Apagar' }))
    await waitFor(() => expect(metodos(rede, 'DELETE')).toHaveLength(1))
  })

  it('o 409 do envio troca a tela, relê a conversa, põe o foco em "Começar uma nova", e o texto vai à caixa do Início, fora do endereço', async () => {
    // A releitura demora a dizer que é só leitura: é o 409 que troca a tela.
    const { usuario, rede, history, ir } = await abrirConversa({ conversa: (conversaId) => conversaCom([dela(1, 'PERGUNTA ANTIGA')], conversaId), mensagens: erro(409, 'CONVERSA_DE_ANO_ENCERRADO') })
    await escrever('o que é mol?')
    const nova = await comecarNova()
    expect(screen.getByText(FRASE_DO_ANO)).toBeTruthy()
    await waitFor(() => expect(document.activeElement).toBe(nova))
    await waitFor(() => expect(leiturasDe(rede, C)).toBe(2))
    expect(screen.queryByRole('textbox')).toBeNull()
    expect(screen.queryByText('o que é mol?')).toBeNull()
    expect(screen.queryByRole('alert')).toBeNull()
    await usuario.click(nova)
    expect(history.at(-1)).toBe(PROFESSOR_ROUTES.novaConversa)
    await waitFor(async () => expect((await caixa() as HTMLTextAreaElement).value).toBe('o que é mol?'))
    // O texto é desta chegada: a visita seguinte ao Início começa com a caixa vazia.
    ir(caminhoDaConversaDoProfessor(B))
    ir(PROFESSOR_ROUTES.novaConversa)
    expect((await caixa() as HTMLTextAreaElement).value).toBe('')
  })

  it('o 409 que chega antes de a conversa ser lida mostra a frase do catálogo', async () => {
    const rede = fakeNetwork()
    instalar(rede, { conversa: () => new Promise<FakeResponse>(() => undefined), mensagens: erro(409, 'CONVERSA_DE_ANO_ENCERRADO') })
    montar()
    await escrever('o que é mol?')
    await comecarNova()
    expect(screen.getByText(MENSAGENS_DE_ERRO.CONVERSA_DE_ANO_ENCERRADO)).toBeTruthy()
  })

  it('a fala de "Só conversar" recusada pelo ano não vai à caixa do Início', async () => {
    const { usuario } = await abrirConversa({ conversa: conversaCom(CONVERSA_COM_PERGUNTA), mensagens: erro(409, 'CONVERSA_DE_ANO_ENCERRADO') })
    await usuario.click(botao(botoesDaPergunta()[1]?.textContent ?? ''))
    await usuario.click(await comecarNova())
    expect((await caixa() as HTMLTextAreaElement).value).toBe('')
  })

  const gerarNoCartao = async (quem: Quem) => {
    openCartaoNaConversa(C, CARTAO_DE_ATIVIDADE)
    const tela = await abrirConversa(quem)
    await tela.usuario.click(await screen.findByRole('button', { name: 'Gerar atividade' }))
    return tela
  }

  it('o gerar do cartão recusado pelo ano tira o cartão e a caixa, sem levar texto', async () => {
    const { usuario, rede } = await gerarNoCartao({ gerar: erro(409, 'CONVERSA_DE_ANO_ENCERRADO') })
    const nova = await comecarNova()
    await waitFor(() => expect(document.activeElement).toBe(nova))
    expect(cartoes()).toHaveLength(0)
    expect(screen.queryByRole('textbox')).toBeNull()
    await waitFor(() => expect(leiturasDe(rede, C)).toBe(2))
    await usuario.click(nova)
    expect((await caixa() as HTMLTextAreaElement).value).toBe('')
  })

  it('a recusa que vale é a da ferramenta do cartão aberto: a da rubrica também troca a tela', async () => {
    const rede = fakeNetwork()
    instalar(rede)
    rede.responderPor('/v1/ferramentas/rubrica/gerar', erro(409, 'CONVERSA_DE_ANO_ENCERRADO'))
    cartaoDaConversa(C).guardar({ ferramenta: 'rubrica', iniciais: { turma: VALOR_DA_TURMA_A } })
    montar()
    const usuario = userEvent.setup()
    await usuario.type(await screen.findByLabelText(/Enunciado da questão/), 'Explique o que é o reagente limitante.')
    await usuario.click(screen.getByRole('button', { name: 'Gerar rubrica' }))
    expect(await comecarNova()).toBeTruthy()
    expect(screen.queryByRole('textbox')).toBeNull()
  })

  it('o gerar do cartão numa conversa apagada em outra aba diz que ela não existe; com a conversa de pé, a falha fica no cartão', async () => {
    for (const apagada of [true, false]) {
      let leituras = 0
      const { rede } = await gerarNoCartao({ conversa: (conversaId) => (++leituras > 1 && apagada ? NAO_ENCONTRADO : conversaCom([], conversaId)), gerar: NAO_ENCONTRADO })
      await waitFor(() => expect(leiturasDe(rede, C), String(apagada)).toBe(2))
      if (apagada) expect(await screen.findByText('Esta conversa não existe mais.')).toBeTruthy()
      else {
        expect(await within(conversa()).findByText(MENSAGENS_DE_ERRO.NAO_ENCONTRADO)).toBeTruthy()
        expect(screen.queryByText('Esta conversa não existe mais.')).toBeNull()
        expect(cartoes()).toHaveLength(1)
      }
      cleanup()
      cartaoDaConversa(C).guardar(undefined)
      geracaoDe(C).guardar(undefined)
    }
  })
})

describe('o pedido longo que a API recusa (F7; RF7)', () => {
  // 600 caracteres: a caixa deixa sair, e é o servidor que recusa.
  const LONGO = `monta uma atividade ${'a'.repeat(580)}`
  // Outro pedido, também de 600: o texto que volta diz qual das duas recusas o devolveu.
  const SEGUNDO = `monta um plano de aula ${'b'.repeat(577)}`
  const FRASE = MENSAGENS_DE_ERRO.MENSAGEM_LONGA_DEMAIS
  const colar = async (texto: string = LONGO) => {
    const usuario = userEvent.setup()
    await usuario.click(await caixa())
    await usuario.paste(texto)
    await usuario.click(screen.getByRole('button', { name: 'Enviar' }))
  }

  it('na conversa: a mesma frase em `role="alert"`, o texto volta à caixa e o pedido não fica na conversa como enviado', async () => {
    const rede = fakeNetwork()
    instalar(rede, { conversa: conversaCom(CONVERSA_COM_PERGUNTA), mensagens: erro(422, 'MENSAGEM_LONGA_DEMAIS') })
    montar()
    await screen.findByText(PEDIDO_DELA)
    await colar()
    expect((await screen.findByRole('alert')).textContent).toBe(FRASE)
    expect(((await caixa()) as HTMLTextAreaElement).value).toBe(LONGO)
    expect(within(conversa()).queryByText(LONGO)).toBeNull()
  })

  it('saindo do Início: o endereço fica em `/conversa`, com a frase e o texto na caixa', async () => {
    const rede = fakeNetwork()
    instalar(rede, { mensagens: erro(422, 'MENSAGEM_LONGA_DEMAIS') })
    const tela = montar(PROFESSOR_ROUTES.novaConversa)
    await colar()
    expect((await screen.findByRole('alert')).textContent).toBe(FRASE)
    expect(tela.history.at(-1)).toBe(PROFESSOR_ROUTES.conversa)
    expect(((await caixa()) as HTMLTextAreaElement).value).toBe(LONGO)
    expect(screen.queryByText(LONGO, { selector: 'p, div' })).toBeNull()
  })

  const valorDaCaixa = async () => ((await caixa()) as HTMLTextAreaElement).value
  /** Sai da conversa C e volta a ela, com a conversa lida de novo na tela. */
  const sairEVoltar = async (tela: ReturnType<typeof montar>) => {
    await tela.ir(caminhoDaConversaDoProfessor(A))
    await tela.ir(caminhoDaConversaDoProfessor(C))
    await screen.findByText(PEDIDO_DELA)
    await caixa()
  }
  /** Em C, com o recusado de volta na caixa e a frase na conversa. */
  async function comORecusado() {
    const rede = fakeNetwork()
    instalar(rede, { conversa: conversaCom(CONVERSA_COM_PERGUNTA), mensagens: erro(422, 'MENSAGEM_LONGA_DEMAIS') })
    const tela = montar()
    await screen.findByText(PEDIDO_DELA)
    await colar()
    await screen.findByRole('alert')
    return { rede, tela, usuario: userEvent.setup() }
  }
  const escolherNoMenu = async (nome: RegExp) => {
    const usuario = userEvent.setup()
    await usuario.click(within(barra()).getByRole('button', { name: /Ferramenta/ }))
    await usuario.click(await screen.findByRole('menuitemradio', { name: nome }))
  }
  /** No Início, com o recusado de `/conversa` na caixa dele: é de lá que os atalhos partem. */
  const comORecusadoNoInicio = async () => {
    const rede = fakeNetwork()
    instalar(rede, { mensagens: erro(422, 'MENSAGEM_LONGA_DEMAIS') })
    const tela = montar(PROFESSOR_ROUTES.novaConversa)
    await colar()
    await screen.findByRole('alert')
    await tela.ir(PROFESSOR_ROUTES.novaConversa)
    await waitFor(async () => expect(await valorDaCaixa()).toBe(LONGO))
    return { tela, usuario: userEvent.setup() }
  }
  const voltarAoPedido = () => screen.queryByRole('link', { name: 'Voltar ao pedido' })
  /** A frase da falha do pedido na conversa: com um cartão aberto, a tela tem também a região de erro vazia dele. */
  const falhaNaConversa = () => document.querySelector('[data-falha-do-pedido]')?.textContent

  it('uma letra a mais e sair: na volta, nem o texto nem a frase', async () => {
    const { tela, usuario } = await comORecusado()
    await usuario.type(await caixa(), 'b')
    await sairEVoltar(tela)
    expect(await valorDaCaixa()).toBe('')
    expect(screen.queryByRole('alert')).toBeNull()
    // Escrever outra coisa na volta não desfaz a marca.
    await usuario.type(await caixa(), 'outro pedido')
    await sairEVoltar(tela)
    expect(await valorDaCaixa()).toBe('')
  })

  it.each(['Atividade', 'Plano de aula'])('usado num cartão de %s pelo menu e pelo enviar, sem mudar letra, não volta', async (ferramenta) => {
    const { tela, usuario } = await comORecusado()
    await escolherNoMenu(new RegExp(ferramenta))
    await usuario.click(screen.getByRole('button', { name: 'Enviar' }))
    expect(await screen.findByRole('region', { name: `Ferramenta ${ferramenta}` })).toBeTruthy()
    await sairEVoltar(tela)
    expect(await valorDaCaixa()).toBe('')
    expect(falhaNaConversa()).toBeUndefined()
  })

  it.each(['Atividade', 'Plano de aula'])('usado num cartão de %s pelo atalho do Início, sem mudar letra, não volta, e o cartão fica em `/conversa`', async (ferramenta) => {
    const { tela, usuario } = await comORecusadoNoInicio()
    await usuario.click(within(screen.getByRole('group', { name: 'Atalhos de ferramenta' })).getByRole('button', { name: ferramenta }))
    expect(await screen.findByRole('region', { name: `Ferramenta ${ferramenta}` })).toBeTruthy()
    expect(tela.history.at(-1)).toBe(PROFESSOR_ROUTES.conversa)
    expect(await valorDaCaixa()).toBe('')
    expect(falhaNaConversa()).toBeUndefined()
  })

  it('o atalho da Adaptação não leva o texto: o recusado volta', async () => {
    const { tela, usuario } = await comORecusadoNoInicio()
    await usuario.click(within(screen.getByRole('group', { name: 'Atalhos de ferramenta' })).getByRole('button', { name: 'Adaptação' }))
    expect(await screen.findByRole('region', { name: 'Ferramenta Adaptação' })).toBeTruthy()
    expect(tela.history.at(-1)).toBe(PROFESSOR_ROUTES.conversa)
    expect(await valorDaCaixa()).toBe(LONGO)
    expect(falhaNaConversa()).toBe(FRASE)
  })

  it('a Rubrica pelo menu não leva o texto: o recusado volta', async () => {
    const { tela } = await comORecusado()
    await escolherNoMenu(/Rubrica/)
    expect(await screen.findByRole('region', { name: 'Ferramenta Rubrica' })).toBeTruthy()
    await sairEVoltar(tela)
    expect(await valorDaCaixa()).toBe(LONGO)
    expect(falhaNaConversa()).toBe(FRASE)
  })

  it('mexer só no texto mais novo não é mexer no recusado: ele volta', async () => {
    const rede = fakeNetwork()
    const presas = respostasPresas()
    instalar(rede, { conversa: conversaCom(CONVERSA_COM_PERGUNTA), mensagens: presas.resposta })
    const tela = montar()
    await screen.findByText(PEDIDO_DELA)
    await colar()
    const usuario = userEvent.setup()
    await usuario.type(await caixa(), 'outro texto')
    await act(async () => presas.liberar[0]?.(erro(422, 'MENSAGEM_LONGA_DEMAIS')))
    await usuario.type(await caixa(), ' e mais um pouco')
    await sairEVoltar(tela)
    await waitFor(async () => expect(await valorDaCaixa()).toBe(LONGO))
    expect(screen.getByRole('alert').textContent).toBe(FRASE)
  })

  it('a primeira tecla no recusado em `/conversa` não tira a frase nem a tela', async () => {
    const rede = fakeNetwork()
    instalar(rede, { mensagens: erro(422, 'MENSAGEM_LONGA_DEMAIS') })
    const tela = montar(PROFESSOR_ROUTES.novaConversa)
    await colar()
    await screen.findByRole('alert')
    await userEvent.setup().type(await caixa(), '{Backspace}')
    expect(await valorDaCaixa()).toBe(LONGO.slice(0, -1))
    expect(screen.getByRole('alert').textContent).toBe(FRASE)
    expect(tela.history.at(-1)).toBe(PROFESSOR_ROUTES.conversa)
  })

  it('o 422 que chega com ela no Início põe o texto no Início e em `/conversa`, sem ela mexer', async () => {
    const rede = fakeNetwork()
    const presas = respostasPresas()
    instalar(rede, { mensagens: presas.resposta })
    const tela = montar(PROFESSOR_ROUTES.novaConversa)
    await colar()
    await tela.ir(PROFESSOR_ROUTES.novaConversa)
    await act(async () => presas.liberar[0]?.(erro(422, 'MENSAGEM_LONGA_DEMAIS')))
    await waitFor(async () => expect(await valorDaCaixa()).toBe(LONGO))
    await userEvent.setup().click(voltarAoPedido() as HTMLElement)
    expect((await screen.findByRole('alert')).textContent).toBe(FRASE)
    expect(await valorDaCaixa()).toBe(LONGO)
    await tela.ir(PROFESSOR_ROUTES.novaConversa)
    expect(await valorDaCaixa()).toBe(LONGO)
    expect(voltarAoPedido()).not.toBeNull()
  })

  it('mexido no Início, o "Voltar ao pedido" sai na hora, e `/conversa` vai ao Início com o foco na caixa', async () => {
    const { tela, usuario } = await comORecusadoNoInicio()
    expect(voltarAoPedido()).not.toBeNull()
    await usuario.type(await caixa(), '{Backspace}')
    expect(voltarAoPedido()).toBeNull()
    // A linha do link guarda a altura: a caixa em que ela digita não muda de lugar.
    expect(document.querySelector('[data-linha-do-pedido]')?.classList.contains('min-h-11')).toBe(true)
    await tela.ir(PROFESSOR_ROUTES.conversa)
    expect(tela.history.at(-1)).toBe(PROFESSOR_ROUTES.novaConversa)
    const campo = await caixa()
    await waitFor(() => expect(document.activeElement).toBe(campo))
    expect(await valorDaCaixa()).toBe('')
    expect(voltarAoPedido()).toBeNull()
  })

  it('no Início sem pedido nenhum, a linha do link não reserva altura', async () => {
    const rede = fakeNetwork()
    instalar(rede)
    montar(PROFESSOR_ROUTES.novaConversa)
    await caixa()
    expect(document.querySelector('[data-linha-do-pedido]')?.classList.contains('min-h-11')).toBe(false)
  })

  it('com um cartão aberto em `/conversa`, a recusa mexida não tira a tela, e não traz a frase', async () => {
    const { tela, usuario } = await comORecusadoNoInicio()
    await usuario.type(await caixa(), '{Backspace}')
    act(() => openCartaoNaConversa(CONVERSA_NOVA, CARTAO_DE_ATIVIDADE))
    await tela.ir(PROFESSOR_ROUTES.conversa)
    expect(await screen.findByRole('region', { name: 'Ferramenta Atividade' })).toBeTruthy()
    expect(tela.history.at(-1)).toBe(PROFESSOR_ROUTES.conversa)
    expect(falhaNaConversa()).toBeUndefined()
    expect(await valorDaCaixa()).toBe('')
  })

  it('apagado por ela com a tela aberta, o recusado não é posto de novo, e a frase fica', async () => {
    const rede = fakeNetwork()
    instalar(rede, { mensagens: erro(422, 'MENSAGEM_LONGA_DEMAIS') })
    montar()
    await colar()
    expect((await screen.findByRole('alert')).textContent).toBe(FRASE)
    const usuario = userEvent.setup()
    await usuario.clear(await caixa())
    expect(((await caixa()) as HTMLTextAreaElement).value).toBe('')
    // O recusado que já voltou e ela apagou não vira "pedido anterior", nem com ela escrevendo outro.
    await usuario.type(await caixa(), 'outro texto')
    expect(screen.getByRole('alert').textContent).toBe(FRASE)
  })

  it('montada de novo depois de ela apagar o recusado, a caixa não o recebe, e a frase some', async () => {
    const { tela, usuario } = await comORecusado()
    await usuario.clear(await caixa())
    // Duas idas e voltas: a marca vale para toda caixa montada depois, e não só para a primeira.
    for (const vez of [1, 2]) {
      await sairEVoltar(tela)
      expect(screen.queryByRole('alert'), `volta ${vez}`).toBeNull()
      expect(await valorDaCaixa(), `volta ${vez}`).toBe('')
    }
  })

  it('a recusa que chegou com ela fora da conversa devolve o texto quando a caixa monta, e de novo enquanto ela não mexe', async () => {
    const rede = fakeNetwork()
    const presas = respostasPresas()
    instalar(rede, { conversa: conversaCom(CONVERSA_COM_PERGUNTA), mensagens: presas.resposta })
    const tela = montar()
    await screen.findByText(PEDIDO_DELA)
    await colar()
    await tela.ir(caminhoDaConversaDoProfessor(A))
    await act(async () => presas.liberar[0]?.(erro(422, 'MENSAGEM_LONGA_DEMAIS')))
    await tela.ir(caminhoDaConversaDoProfessor(C))
    await waitFor(async () => expect(await valorDaCaixa()).toBe(LONGO))
    for (const vez of [1, 2]) {
      await sairEVoltar(tela)
      expect(await valorDaCaixa(), `volta ${vez}`).toBe(LONGO)
      expect(screen.getByRole('alert').textContent, `volta ${vez}`).toBe(FRASE)
    }
  })

  it('o recusado que não voltou, porque ela já escrevia outro, chega quando a caixa monta vazia, com a frase de sempre', async () => {
    const rede = fakeNetwork()
    const presas = respostasPresas()
    instalar(rede, { conversa: conversaCom(CONVERSA_COM_PERGUNTA), mensagens: presas.resposta })
    const tela = montar()
    await screen.findByText(PEDIDO_DELA)
    await colar()
    await userEvent.setup().type(await caixa(), 'outro texto')
    await act(async () => presas.liberar[0]?.(erro(422, 'MENSAGEM_LONGA_DEMAIS')))
    expect(screen.getByRole('alert').textContent).toBe(TEXTO_DO_PEDIDO_ANTERIOR_RECUSADO)
    await tela.ir(caminhoDaConversaDoProfessor(A))
    await tela.ir(caminhoDaConversaDoProfessor(C))
    await waitFor(async () => expect(((await caixa()) as HTMLTextAreaElement).value).toBe(LONGO))
    expect(screen.getByRole('alert').textContent).toBe(FRASE)
  })

  it('com o pedido no ar não há `role="alert"` nenhum: a falha só é dita quando existe', async () => {
    const rede = fakeNetwork()
    const presas = respostasPresas()
    instalar(rede, { conversa: conversaCom(CONVERSA_COM_PERGUNTA), mensagens: presas.resposta })
    montar()
    await screen.findByText(PEDIDO_DELA)
    await colar()
    await within(conversa()).findByText(LONGO)
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('depois da recusa, passar de 600 deixa a frase num `role="alert"` só, o da caixa, e apagar o excesso não a traz de volta', async () => {
    const rede = fakeNetwork()
    instalar(rede, { conversa: conversaCom(CONVERSA_COM_PERGUNTA), mensagens: erro(422, 'MENSAGEM_LONGA_DEMAIS') })
    montar()
    await screen.findByText(PEDIDO_DELA)
    await colar()
    await screen.findByRole('alert')
    fireEvent.change(await caixa(), { target: { value: `${LONGO}b` } })
    const alertas = screen.getAllByRole('alert')
    expect(alertas).toHaveLength(1)
    expect(alertas[0]?.textContent).toBe(FRASE)
    expect(barra().contains(alertas[0] as HTMLElement)).toBe(true)
    // Ela corrigiu o tamanho: a recusa do texto anterior não volta a ser anunciada.
    fireEvent.change(await caixa(), { target: { value: LONGO } })
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('passar de 600, encurtar e sair: a frase antiga não volta', async () => {
    const { tela } = await comORecusado()
    fireEvent.change(await caixa(), { target: { value: `${LONGO}b` } })
    fireEvent.change(await caixa(), { target: { value: LONGO } })
    await sairEVoltar(tela)
    expect(screen.queryByRole('alert')).toBeNull()
    expect(await valorDaCaixa()).toBe('')
  })

  it.each(['antes', 'depois'])('o texto novo que passa de 600 %s do 422 deixa duas frases: a do pedido anterior na conversa e a do RF7 na caixa', async (quando) => {
    const rede = fakeNetwork()
    const presas = respostasPresas()
    instalar(rede, { conversa: conversaCom(CONVERSA_COM_PERGUNTA), mensagens: presas.resposta })
    montar()
    await screen.findByText(PEDIDO_DELA)
    await colar()
    const passar = async () => fireEvent.change(await caixa(), { target: { value: `${LONGO}b` } })
    const recusar = () => act(async () => presas.liberar[0]?.(erro(422, 'MENSAGEM_LONGA_DEMAIS')))
    if (quando === 'antes') {
      await passar()
      await recusar()
    } else {
      await userEvent.setup().type(await caixa(), 'outro texto')
      await recusar()
      await passar()
    }
    const alertas = screen.getAllByRole('alert')
    expect(alertas.map((alerta) => [barra().contains(alerta), alerta.textContent])).toEqual([
      [false, TEXTO_DO_PEDIDO_ANTERIOR_RECUSADO],
      [true, FRASE],
    ])
    expect(((await caixa()) as HTMLTextAreaElement).value).toBe(`${LONGO}b`)
  })

  it('enviar o texto novo tira a frase do pedido anterior', async () => {
    const rede = fakeNetwork()
    const presas = respostasPresas()
    instalar(rede, { conversa: conversaCom(CONVERSA_COM_PERGUNTA), mensagens: presas.resposta })
    montar()
    await screen.findByText(PEDIDO_DELA)
    await colar()
    const usuario = userEvent.setup()
    await usuario.type(await caixa(), 'outro texto')
    await act(async () => presas.liberar[0]?.(erro(422, 'MENSAGEM_LONGA_DEMAIS')))
    expect(screen.getByRole('alert').textContent).toBe(TEXTO_DO_PEDIDO_ANTERIOR_RECUSADO)

    await usuario.click(screen.getByRole('button', { name: 'Enviar' }))
    await act(async () => presas.liberar[1]?.(aceito(C)))
    expect(await within(conversa()).findByText('outro texto')).toBeTruthy()
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('a falha do envio seguinte é a dela, e não a frase do pedido anterior', async () => {
    const rede = fakeNetwork()
    const presas = respostasPresas()
    instalar(rede, { conversa: conversaCom(CONVERSA_COM_PERGUNTA), mensagens: presas.resposta })
    montar()
    await screen.findByText(PEDIDO_DELA)
    await colar()
    const usuario = userEvent.setup()
    await usuario.type(await caixa(), 'outro texto')
    await act(async () => presas.liberar[0]?.(erro(422, 'MENSAGEM_LONGA_DEMAIS')))
    await usuario.click(screen.getByRole('button', { name: 'Enviar' }))
    // Falha que se diz no mesmo parágrafo da recusa: o teto de IA da escola acabou entre um envio e o outro.
    await act(async () => presas.liberar[1]?.(erro(429, 'IA_ORCAMENTO_ESGOTADO')))
    expect((await screen.findByRole('alert')).textContent).toBe(MENSAGENS_DE_ERRO.IA_ORCAMENTO_ESGOTADO)
  })

  it('a recusa seguinte, de um pedido novo, devolve o texto dele e volta a ser dita na conversa', async () => {
    const rede = fakeNetwork()
    instalar(rede, { conversa: conversaCom(CONVERSA_COM_PERGUNTA), mensagens: erro(422, 'MENSAGEM_LONGA_DEMAIS') })
    montar()
    await screen.findByText(PEDIDO_DELA)
    await colar()
    await screen.findByRole('alert')
    fireEvent.change(await caixa(), { target: { value: `${LONGO}b` } })
    fireEvent.change(await caixa(), { target: { value: SEGUNDO } })
    await userEvent.setup().click(screen.getByRole('button', { name: 'Enviar' }))
    const alerta = await screen.findByRole('alert')
    expect(alerta.textContent).toBe(FRASE)
    expect(barra().contains(alerta)).toBe(false)
    expect(((await caixa()) as HTMLTextAreaElement).value).toBe(SEGUNDO)
  })

  it('a marca de um envio não esconde a recusa do seguinte: depois de sair e voltar, o pedido novo devolve o texto e a frase dele', async () => {
    const { tela, usuario } = await comORecusado()
    await usuario.clear(await caixa())
    await sairEVoltar(tela)
    await colar(SEGUNDO)
    await waitFor(async () => expect(await valorDaCaixa()).toBe(SEGUNDO))
    expect(screen.getByRole('alert').textContent).toBe(FRASE)
  })

  it('a mesma conta que troca de escola depois da recusa abre o Início da outra com a caixa vazia, sem o pedido nem a marca', async () => {
    const rede = fakeNetwork()
    instalar(rede, { mensagens: erro(422, 'MENSAGEM_LONGA_DEMAIS') })
    const tela = montar(PROFESSOR_ROUTES.novaConversa)
    await colar()
    await screen.findByRole('alert')
    await userEvent.setup().type(await caixa(), '{Backspace}')
    expect(cicloDaConversa(CONVERSA_NOVA).read()?.pedido.texto).toBe(LONGO)
    expect(recusadoJaMexido(CONVERSA_NOVA).read()).toBeDefined()
    act(() => trocasDeSessao.forEach((ouvinte) => ouvinte()))
    await tela.ir(PROFESSOR_ROUTES.novaConversa)
    expect(((await caixa()) as HTMLTextAreaElement).value).toBe('')
    expect(screen.queryByRole('alert')).toBeNull()
    expect(cicloDaConversa(CONVERSA_NOVA).read()).toBeUndefined()
    expect(recusadoJaMexido(CONVERSA_NOVA).read()).toBeUndefined()
  })

  it('outra falha não devolve o texto à caixa, e o pedido continua na conversa', async () => {
    const rede = fakeNetwork()
    instalar(rede, { conversa: conversaCom(CONVERSA_COM_PERGUNTA), mensagens: erro(503, 'IA_INDISPONIVEL') })
    montar()
    await screen.findByText(PEDIDO_DELA)
    await colar()
    expect((await screen.findByRole('alert')).textContent).not.toBe(FRASE)
    expect(((await caixa()) as HTMLTextAreaElement).value).toBe('')
    expect(within(conversa()).getByText(LONGO)).toBeTruthy()
  })

  it('o que ela escreveu enquanto o pedido estava no ar não é trocado pelo recusado', async () => {
    const rede = fakeNetwork()
    const presas = respostasPresas()
    instalar(rede, { mensagens: presas.resposta })
    montar()
    await colar()
    const usuario = userEvent.setup()
    await usuario.type(await caixa(), 'outro texto')
    await act(async () => presas.liberar[0]?.(erro(422, 'MENSAGEM_LONGA_DEMAIS')))
    expect((await screen.findByRole('alert')).textContent).toBe(
      'O pedido anterior não foi enviado: passou de 600 caracteres. O que você escreveu depois continua na caixa.',
    )
    expect(((await caixa()) as HTMLTextAreaElement).value).toBe('outro texto')
  })

  it('a tela vai até o fim já com a frase do pedido anterior', async () => {
    const rede = fakeNetwork()
    const presas = respostasPresas()
    instalar(rede, { mensagens: presas.resposta })
    montar()
    await colar()
    const usuario = userEvent.setup()
    await usuario.type(await caixa(), 'outro texto')
    // O que o alerta dizia em cada rolagem: a última é a que decide o que fica acima da caixa presa.
    const noFim: (string | undefined)[] = []
    Element.prototype.scrollIntoView = () => void noFim.push(screen.queryByRole('alert')?.textContent)
    await act(async () => presas.liberar[0]?.(erro(422, 'MENSAGEM_LONGA_DEMAIS')))
    await screen.findByRole('alert')
    expect(noFim.at(-1)).toMatch(/^O pedido anterior não foi enviado/)
  })
})

describe('o pedido com o acento escrito à parte (F7; RF7)', () => {
  const ESCRITO = 'monta uma atividade de equação química'.normalize('NFD')
  const GRAVADO = ESCRITO.normalize('NFC')
  // As falas com o pedido, em qualquer das duas formas: o indicador de quem está preparando também é uma fala.
  const falasDela = () => [...conversa().querySelectorAll('article')].map((fala) => fala.textContent.replace(/^Você: /u, '')).filter((texto) => texto.normalize('NFC') === GRAVADO)

  it.each([
    ['com a execução no ar', undefined],
    ['com a execução que falhou', { status: 200, corpo: { id: id(950), tarefa: 'propor_ferramenta', estado: 'falhou', resultado: null, erro: 'IA_INDISPONIVEL' } }],
  ] as const)('%s, a conversa lida em NFC mostra o pedido uma vez só', async (_quando, execucao) => {
    const rede = fakeNetwork()
    instalar(rede, { mensagens: aceito(B), conversa: (conversaId) => conversaCom([dela(1, GRAVADO)], conversaId), ...(execucao === undefined ? {} : { execucao }) })
    montar(PROFESSOR_ROUTES.novaConversa)
    const usuario = userEvent.setup()
    await usuario.click(await caixa())
    await usuario.paste(ESCRITO)
    await usuario.click(screen.getByRole('button', { name: 'Enviar' }))
    if (execucao !== undefined) await screen.findByRole('button', { name: 'Tentar de novo' })
    await waitFor(() => expect(falasDela()).toEqual([GRAVADO]))
  })
})
