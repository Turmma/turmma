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
import { caminhoDaConversaDoProfessor, caminhoDoArtefatoDoProfessor, PROFESSOR_ROUTES } from '../../../paths'
import { TEXTO_DA_SUSPENSAO } from '../comum/avisos'
import Home from '../inicio/Home'
import Conversa from './Conversa'
import { ESCOLHAS_DAS_PROPOSTAS, cartaoDaConversa, cicloDaConversa, geracaoDaFerramenta, openCartaoNaConversa, CONTEXTO_ESCOLHIDO, CONVERSA_NASCIDA, CONVERSA_NOVA, FOCAR_A_CAIXA, type PedidoDaConversa } from './memoria-do-professor'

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
/** A leitura de uma conversa pelo id, como a API a devolve. */
const conversaCom = (mensagens: readonly unknown[], conversaId: string = C): FakeResponse => ({
  status: 200,
  corpo: { conversa: { id: conversaId, titulo: TITULO, atualizadaEm: '2026-10-05T13:00:05.000Z', anoLetivo: { id: id(2), ano: 2026 }, somenteLeitura: false }, mensagens },
})

/** Uma atividade objetiva já gerada: o que a Adaptação precisa ter para abrir o formulário. */
const ATIVIDADE = { id: id(700), tipo: 'atividade_objetiva', titulo: 'Atividade de estequiometria', turmaId: TURMA_A.id, disciplinaId: QUIMICA.id, origemId: null, adaptacao: null, entrega: null, criadoEm: '2026-10-05T13:00:00.000Z' }

interface Quem {
  /** A leitura de uma conversa pelo id; a função recebe o id pedido. Sem ela, toda conversa vem sem mensagem. */
  readonly conversa?: FakeResponse | ((conversaId: string) => FakeResponse | Promise<FakeResponse>)
  readonly vinculos?: FakeResponse
  readonly time?: FakeResponse
  readonly mensagens?: FakeResponse | (() => FakeResponse | Promise<FakeResponse>)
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
  rede.responderPor('/v1/ferramentas/atividade_objetiva/gerar', { status: 202, corpo: { execucaoId: id(951) } })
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

beforeEach(() => {
  // O `jsdom` não tem `matchMedia`: a caixa de pedido lê o ponteiro (dedo ou teclado) para decidir o que o Enter faz.
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => undefined, removeEventListener: () => undefined }))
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
  for (const chave of CONVERSAS) {
    cartaoDaConversa(chave).guardar(undefined)
    cicloDaConversa(chave).guardar(undefined)
  }
  CONTEXTO_ESCOLHIDO.guardar(undefined)
  ESCOLHAS_DAS_PROPOSTAS.guardar(undefined)
  CONVERSA_NASCIDA.guardar(undefined)
  FOCAR_A_CAIXA.guardar(undefined)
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
  it('com o id, o título, a ferramenta, o aviso de rascunho e o caminho até a folha, assinado pela IA; sem o id, "Você não acompanha mais esta turma.", sem link', async () => {
    const rede = fakeNetwork()
    instalar(rede, { conversa: conversaCom([dela(1, PEDIDO_DELA), gerado(2, id(700), 'Atividade de estequiometria'), gerado(3, null, 'Atividade de outra turma')]) })
    montar()
    const linhaDe = async (titulo: string) => (await screen.findByText(`Criado em Criados: ${titulo}`)).closest('article') as HTMLElement
    const comLink = await linhaDe('Atividade de estequiometria')
    expect(within(comLink).getByRole('link', { name: 'Abrir em Criados: Atividade de estequiometria' }).getAttribute('href')).toBe(caminhoDoArtefatoDoProfessor(id(700)))
    expect(within(comLink).getByText('É um rascunho: revise antes de usar com a turma.')).toBeTruthy()
    expect(within(comLink).getByText('Ferramenta: Atividade')).toBeTruthy()
    expect(within(comLink).queryByText('Você não acompanha mais esta turma.')).toBeNull()
    expect(comLink.textContent).toContain('IA')
    const semLink = await linhaDe('Atividade de outra turma')
    expect(within(semLink).getByText('Você não acompanha mais esta turma.')).toBeTruthy()
    expect(within(semLink).getByText('Ferramenta: Atividade')).toBeTruthy()
    expect(within(semLink).queryByRole('link')).toBeNull()
    expect(within(semLink).queryByText(/rascunho/)).toBeNull()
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

  it('o cartão aberto em `/conversa` enquanto o pedido espera o `202` passa com ele à conversa que nasce', async () => {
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
    await screen.findByRole('region', { name: 'Ferramenta Rubrica' })

    act(() => presas.liberar[0]?.(aceito(A)))
    await waitFor(() => expect(localizacao.history.at(-1)).toBe(caminhoDaConversaDoProfessor(A)))
    expect(screen.getByRole('region', { name: 'Ferramenta Rubrica' })).toBeTruthy()
    // E o que ele gerar daqui em diante é da conversa que nasceu.
    await usuario.type(await screen.findByLabelText(/Enunciado da questão/), 'Explique o que é o reagente limitante.')
    await usuario.click(screen.getByRole('button', { name: 'Gerar rubrica' }))
    await waitFor(() => expect(corpos).toHaveLength(1))
    expect(corpos[0]?.['conversaId']).toBe(A)
    localizacao.ir(PROFESSOR_ROUTES.novaConversa)
    await caixa()
    expect(screen.queryByRole('link', { name: 'Voltar ao pedido' })).toBeNull()
  })

  it('o cartão que já mandou gerar em `/conversa` fica lá quando a conversa nasce: a geração dele saiu sem conversa', async () => {
    const rede = fakeNetwork()
    const presas = respostasPresas()
    instalar(rede, { mensagens: presas.resposta })
    const corpos = corposEnviados(GERAR_ATIVIDADE)
    const localizacao = montar(PROFESSOR_ROUTES.novaConversa)
    await escrever(DO_INICIO.texto)
    await caixa()
    act(() => openCartaoNaConversa(CONVERSA_NOVA, CARTAO_DE_ATIVIDADE))
    const usuario = userEvent.setup()
    await usuario.click(await screen.findByRole('button', { name: 'Gerar atividade' }))
    await waitFor(() => expect(geracaoDe(CONVERSA_NOVA).read()?.etapa).toBe('esperando'))
    expect(corpos[0]).not.toHaveProperty('conversaId')

    act(() => presas.liberar[0]?.(aceito(A)))
    await waitFor(() => expect(localizacao.history.at(-1)).toBe(caminhoDaConversaDoProfessor(A)))
    expect(cartoes()).toHaveLength(0)
    localizacao.ir(PROFESSOR_ROUTES.novaConversa)
    await usuario.click(await screen.findByRole('link', { name: 'Voltar ao pedido' }))
    await screen.findByRole('region', { name: 'Ferramenta Atividade' })
    await waitFor(() => expect(gerando()).not.toBeNull())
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

  it('a conversa de um ano que acabou: a frase vem com "Começar uma nova", que leva ao Início', async () => {
    const rede = fakeNetwork()
    instalar(rede, { mensagens: erro(409, 'CONVERSA_DE_ANO_ENCERRADO') })
    const localizacao = montar(caminhoDaConversaDoProfessor(A))
    await escrever('o que é mol?')
    const alerta = await within(conversa()).findByRole('alert')
    expect(alerta.textContent).toBe(MENSAGENS_DE_ERRO.CONVERSA_DE_ANO_ENCERRADO)
    await userEvent.setup().click(within(conversa()).getByRole('button', { name: 'Começar uma nova' }))
    expect(localizacao.history.at(-1)).toBe(PROFESSOR_ROUTES.novaConversa)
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
